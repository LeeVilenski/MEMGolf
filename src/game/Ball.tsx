"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { useGame } from "./store";
import { ballInCart, gameRefs, runtime } from "./refs";
import { PALETTE, toon } from "./materials";
import { BALL_GROUPS, GHOST_BALL_GROUPS } from "./groups";
import {
  BALL_LINEAR_DAMPING,
  BALL_RADIUS,
  CUP_RADIUS,
  MAX_SHOT_SPEED,
  POWER_CURVE,
  OUT_OF_BOUNDS_Y,
  REST_SPEED,
  REST_TIME,
  ROLLING_RESISTANCE,
  CUP_DEPTH,
  CUP_PULL_ACCEL,
  CUP_PULL_DRAG,
  CUP_PULL_RADIUS,
  PHYSICS_STEP,
} from "./constants";
import type { HoleDef, Piece, Vec3 } from "./holes/types";

/** A ball counts as "set moving" (e.g. knocked by another ball) above this speed. */
const WAKE_SPEED = 0.2;
const PARKED: Vec3 = [0, -50, 0];

/** Is (x, z) on top of a plank (e.g. a log across a river)? */
function onBridge(pieces: Piece[], x: number, z: number) {
  for (const p of pieces) {
    if (p.kind !== "strip" || p.style !== "plank") continue;
    const ax = p.from[0];
    const az = p.from[2];
    const dx = p.to[0] - ax;
    const dz = p.to[2] - az;
    const l2 = dx * dx + dz * dz;
    const t = ((x - ax) * dx + (z - az) * dz) / l2;
    if (t < 0 || t > 1) continue;
    const px = ax + dx * t - x;
    const pz = az + dz * t - z;
    if (px * px + pz * pz < (p.width / 2) * (p.width / 2)) return true;
  }
  return false;
}

function scaleSpin(body: RapierRigidBody, k: number) {
  const w = body.angvel();
  body.setAngvel({ x: w.x * k, y: w.y, z: w.z * k }, true);
}

function placeAt(body: RapierRigidBody, p: Vec3) {
  body.setTranslation({ x: p[0], y: p[1] + BALL_RADIUS + 0.02, z: p[2] }, true);
  body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  body.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

function inCup(hole: HoleDef, p: { x: number; y: number; z: number }) {
  return Math.hypot(p.x - hole.cup[0], p.z - hole.cup[2]) < CUP_RADIUS && p.y < hole.cup[1] - BALL_RADIUS * 0.6;
}

/** Tee position for a player, nudged sideways if another ball is already sitting there. */
function teeSpot(hole: HoleDef, player: number): Vec3 {
  const aim = hole.teeAim ?? hole.cup;
  let ax = aim[0] - hole.tee[0];
  let az = aim[2] - hole.tee[2];
  const l = Math.hypot(ax, az) || 1;
  ax /= l;
  az /= l;
  const offsets = [0, 0.4, -0.4, 0.8, -0.8];
  for (const o of offsets) {
    const p: Vec3 = [hole.tee[0] - az * o, hole.tee[1], hole.tee[2] + ax * o];
    let clear = true;
    for (const [other, r] of gameRefs.balls) {
      if (other === player || !r.body || !r.body.isEnabled()) continue;
      const t = r.body.translation();
      if (Math.hypot(t.x - p[0], t.z - p[2]) < 0.3) clear = false;
    }
    if (clear) return p;
  }
  return hole.tee;
}

/** Fire the current player's ball. */
function shootCurrent(dx: number, dz: number, power: number) {
  const g = useGame.getState();
  const rt = gameRefs.balls.get(g.current);
  const b = rt?.body;
  if (!rt || !b || !b.isEnabled() || g.phase === "rolling" || g.phase === "holeDone") return;
  const t = b.translation();
  g.setPrevShot(g.current, [t.x, t.y - BALL_RADIUS, t.z]);
  // Frozen: half power at most.
  const p = g.effects[g.current]?.frozen ? Math.min(power, 0.5) : power;
  const speed = Math.pow(p, POWER_CURVE) * MAX_SHOT_SPEED;
  b.wakeUp();
  b.setLinvel({ x: dx * speed, y: 0, z: dz * speed }, true);
  // Launch it already rolling (no skid), so soft putts don't lose a third of their pace.
  b.setAngvel({ x: (dz * speed) / BALL_RADIUS, y: 0, z: (-dx * speed) / BALL_RADIUS }, true);
  rt.moving = true;
  rt.restTimer = 0;
  rt.rollTime = 0;
  g.shotTaken();
}

/**
 * One player's ball. Every ball is a real physics body, so balls knock each
 * other about. Rules (rolling friction, water, mine shafts, cup, out of
 * bounds, resting) run on the fixed physics step for every moving ball.
 */
export default function Ball({ player }: { player: number }) {
  const body = useRef<RapierRigidBody>(null);
  const marker = useRef<THREE.Group>(null);
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const teed = useGame((s) => s.balls[player]?.teed ?? false);
  const holed = useGame((s) => s.balls[player]?.holed ?? false);
  const pickedUp = useGame((s) => s.balls[player]?.pickedUp ?? false);
  const colour = useGame((s) => s.players[player]?.colour ?? "#d33");
  const fx = useGame((s) => s.effects[player]);
  const big = !!fx?.big;
  const radius = big ? BALL_RADIUS * 2.4 : BALL_RADIUS;
  const holedAt = useRef<number | null>(null);

  // Register this ball.
  useEffect(() => {
    const rt = runtime(player);
    rt.body = body.current;
    return () => {
      gameRefs.balls.delete(player);
    };
  }, [player]);

  // New hole / restart: park the ball until it's this player's first turn.
  useEffect(() => {
    const b = body.current;
    if (!b) return;
    const rt = runtime(player);
    rt.moving = false;
    holedAt.current = null;
    placeAt(b, PARKED);
    b.setEnabled(false);
  }, [resetId, hole, player]);

  // Tee up on the player's first turn.
  useEffect(() => {
    const b = body.current;
    if (!b || !teed || holed || pickedUp) return;
    if (b.isEnabled()) return;
    b.setEnabled(true);
    const spot = teeSpot(hole, player);
    placeAt(b, spot);
    useGame.getState().setRest(player, spot);
  }, [teed, holed, pickedUp, hole, player, resetId]);

  // Ballgrow: lift the ball so the bigger collider doesn't start inside the floor.
  useEffect(() => {
    const b = body.current;
    if (!b || !b.isEnabled() || !big) return;
    const t = b.translation();
    b.setTranslation({ x: t.x, y: t.y + BALL_RADIUS * 1.4 + 0.02, z: t.z }, true);
  }, [big]);

  // Picked up after max strokes: take it off the course.
  useEffect(() => {
    const b = body.current;
    if (b && pickedUp) {
      placeAt(b, PARKED);
      b.setEnabled(false);
    }
  }, [pickedUp]);

  useBeforePhysicsStep(() => {
    const delta = PHYSICS_STEP;
    const b = body.current;
    if (!b || !b.isEnabled()) return;
    const g = useGame.getState();
    const rt = runtime(player);
    const state = g.balls[player];
    if (!state) return;

    // Holed balls sit in the cup for a moment, then leave so the cup is clear for others.
    if (state.holed) {
      holedAt.current = (holedAt.current ?? 0) + delta;
      if (holedAt.current > 0.9) {
        placeAt(b, PARKED);
        b.setEnabled(false);
      }
      rt.moving = false;
      return;
    }

    const pos = b.translation();
    const v = b.linvel();
    const speed = Math.hypot(v.x, v.y, v.z);

    // Any ball dropping into the cup is holed — even one knocked in by somebody else,
    // or one that stopped on the lip and toppled in afterwards.
    if (inCup(hole, pos)) {
      if (player === g.current && (g.phase === "aiming" || g.phase === "swinging")) gameRefs.aim = null;
      g.ballHoled(player);
      rt.moving = false;
      return;
    }

    // Rolled over a power-up crate?
    for (let i = 0; i < g.crates.length; i++) {
      const c = g.crates[i];
      if (!c.available) continue;
      if (Math.hypot(pos.x - c.at[0], pos.z - c.at[2]) < 0.42 && Math.abs(pos.y - c.at[1]) < 0.6) {
        g.collectCrate(i, player);
      }
    }

    // Woken up by another ball (or a spinner / minecart)?
    if (!rt.moving) {
      if (speed > WAKE_SPEED || ballInCart(player)) {
        rt.moving = true;
        rt.restTimer = 0;
        rt.rollTime = 0;
      } else {
        return;
      }
    }
    rt.rollTime += delta;

    // Whoever's ball leaves the course pays the penalty — even if someone else knocked it off.
    const isShooter = player === g.current;
    const sendBack = (text: string) => {
      const who = isShooter || g.players.length === 1 ? "" : `${g.players[player].name}'s ball: `;
      g.penalty(player, 1, `${who}${text}  +1`);
      placeAt(b, state.lastRest);
      rt.moving = false;
      rt.stuckInWater = 0;
    };

    // Rolling resistance: constant deceleration on the horizontal velocity.
    const hSpeed = Math.hypot(v.x, v.z);
    const riding = ballInCart(player);
    if (hSpeed > 0.0001 && Math.abs(v.y) < 1.5 && !riding) {
      const newH = Math.max(0, hSpeed - ROLLING_RESISTANCE * delta);
      const k = newH / hSpeed;
      b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
      scaleSpin(b, k);
    }

    // Flowing water: drag the ball towards the current's speed and direction.
    for (const piece of hole.pieces) {
      if (piece.kind !== "current") continue;
      const [x1, z1] = piece.from;
      const [x2, z2] = piece.to;
      if (pos.x < Math.min(x1, x2) || pos.x > Math.max(x1, x2) || pos.z < Math.min(z1, z2) || pos.z > Math.max(z1, z2)) continue;
      if (pos.y > piece.y + BALL_RADIUS + 0.03) continue; // airborne / above the water
      if (onBridge(hole.pieces, pos.x, pos.z)) continue; // on the log
      const vv = b.linvel();
      const k = Math.min(1, (piece.drag ?? 1.4) * delta);
      const nx = vv.x + (piece.dir[0] * piece.speed - vv.x) * k;
      const nz = vv.z + (piece.dir[1] * piece.speed - vv.z) * k;
      b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
      b.setAngvel({ x: nz / BALL_RADIUS, y: 0, z: -nx / BALL_RADIUS }, true);
      rt.restTimer = 0;
      rt.rollTime = 0.1; // never "at rest" while drifting
      // Pinned against a rock or the log by the current? Count it as washed away.
      if (Math.hypot(vv.x, vv.z) < 0.35) rt.stuckInWater += delta;
      else rt.stuckInWater = 0;
      if (rt.stuckInWater > 1.2) {
        sendBack("Washed away");
        return;
      }
    }

    // Mine shafts: roll into the entrance, pop out of the exit.
    for (const piece of hole.pieces) {
      if (piece.kind !== "tunnel") continue;
      const [ex, ey, ez] = piece.entrance;
      if (Math.hypot(pos.x - ex, pos.z - ez) < 0.32 && Math.abs(pos.y - (ey + BALL_RADIUS)) < 0.3) {
        const sp = Math.max(1.2, Math.hypot(v.x, v.z) * (piece.speedFactor ?? 0.8));
        const [dx, dz] = piece.exitDir;
        b.setTranslation(
          { x: piece.exit[0] + dx * 0.35, y: piece.exit[1] + BALL_RADIUS + 0.02, z: piece.exit[2] + dz * 0.35 },
          true,
        );
        b.setLinvel({ x: dx * sp, y: 0, z: dz * sp }, true);
        b.setAngvel({ x: (dz * sp) / BALL_RADIUS, y: 0, z: (-dx * sp) / BALL_RADIUS }, true);
        g.showToast("Down the mine shaft!");
        return;
      }
    }

    // Cup suck: slow the ball and nudge it in as it rolls over/near the hole.
    {
      const cdx = hole.cup[0] - pos.x;
      const cdz = hole.cup[2] - pos.z;
      const dist = Math.hypot(cdx, cdz);
      const onGreen = pos.y < hole.cup[1] + BALL_RADIUS + 0.06 && pos.y > hole.cup[1] - CUP_DEPTH;
      const pullMul = g.cupPull[player] ?? 1;
      if (dist < CUP_PULL_RADIUS && onGreen && pullMul > 0) {
        const w = (1 - dist / CUP_PULL_RADIUS) * pullMul;
        const vv = b.linvel();
        const k = Math.exp(-CUP_PULL_DRAG * w * delta);
        const pull = dist > 1e-4 ? (CUP_PULL_ACCEL * w * delta) / dist : 0;
        b.setLinvel({ x: vv.x * k + cdx * pull, y: vv.y, z: vv.z * k + cdz * pull }, true);
        // Bleed off spin too, or the leftover spin grips the felt and speeds the ball back up.
        scaleSpin(b, k);
      }
    }

    // Out of bounds: fell off the course.
    if (pos.y < OUT_OF_BOUNDS_Y) {
      sendBack("Out of bounds");
      return;
    }

    // Come to rest (not while riding in a minecart).
    if (speed < REST_SPEED && rt.rollTime > 0.2 && !riding) {
      rt.restTimer += delta;
      if (rt.restTimer > REST_TIME) {
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        rt.moving = false;
        g.setRest(player, [pos.x, pos.y - BALL_RADIUS, pos.z]);
      }
    } else {
      rt.restTimer = 0;
    }
  });

  const ghostMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, opacity: 0.45, depthWrite: false }),
    [],
  );

  // Little colour marker floating over other players' balls so you can tell them apart.
  const markerMat = useMemo(() => toon(colour), [colour]);
  useFrame(({ clock }) => {
    const m = marker.current;
    const b = body.current;
    if (!m || !b) return;
    const g = useGame.getState();
    const show = b.isEnabled() && g.players.length > 1 && player !== g.current && !g.balls[player]?.holed;
    m.visible = show;
    if (!show) return;
    const t = b.translation();
    m.position.set(t.x, t.y + 0.55 + Math.sin(clock.elapsedTime * 3 + player) * 0.05, t.z);
    m.rotation.y = clock.elapsedTime * 1.5;
  });

  return (
    <>
      <RigidBody
        ref={body}
        colliders={false}
        position={PARKED}
        ccd
        linearDamping={BALL_LINEAR_DAMPING}
        angularDamping={0.4}
        canSleep={false}
      >
        <BallCollider
          key={big ? "big" : "small"}
          args={[radius]}
          friction={0.7}
          restitution={0.3}
          density={2}
          collisionGroups={fx?.ghost ? GHOST_BALL_GROUPS : BALL_GROUPS}
        />
        <group scale={radius / BALL_RADIUS}>
          <mesh material={fx?.ghost ? ghostMat : toon(PALETTE.ball)} castShadow={!fx?.ghost}>
            <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
          </mesh>
          {/* Player-coloured stripe (also shows the ball rolling). */}
          <mesh material={toon(colour)} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[BALL_RADIUS * 0.98, 0.022, 6, 24]} />
          </mesh>
        </group>
      </RigidBody>
      <BallStatus player={player} radius={radius} />
      <group ref={marker} visible={false}>
        <mesh material={markerMat} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.1, 0.22, 4]} />
        </mesh>
      </group>
    </>
  );
}

/** Shield bubble and ice block that follow a ball around. */
function BallStatus({ player, radius }: { player: number; radius: number }) {
  const group = useRef<THREE.Group>(null);
  const shield = useGame((s) => !!s.effects[player]?.shield);
  const frozen = useGame((s) => !!s.effects[player]?.frozen);
  const bubbleMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({ color: "#7fd3ff", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    [],
  );
  const iceMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#bfefff", transparent: true, opacity: 0.55, depthWrite: false }),
    [],
  );
  useFrame(({ clock }) => {
    const g = group.current;
    const b = gameRefs.balls.get(player)?.body;
    if (!g) return;
    if (!b || !b.isEnabled()) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const t = b.translation();
    g.position.set(t.x, t.y, t.z);
    g.rotation.y = clock.elapsedTime * 0.8;
  });
  if (!shield && !frozen) return null;
  return (
    <group ref={group}>
      {shield && (
        <mesh material={bubbleMat}>
          <icosahedronGeometry args={[radius * 2.6, 2]} />
        </mesh>
      )}
      {frozen && (
        <mesh material={iceMat} rotation={[0.3, 0.5, 0.1]}>
          <boxGeometry args={[radius * 2.8, radius * 2.8, radius * 2.8]} />
        </mesh>
      )}
    </group>
  );
}

/**
 * Turn referee: keeps `gameRefs.ball` pointing at the current player's ball,
 * provides `shoot`, and ends the turn once every ball has settled.
 */
export function TurnReferee() {
  const quiet = useRef(0);
  useEffect(() => {
    gameRefs.shoot = shootCurrent;
    return () => {
      gameRefs.shoot = null;
    };
  }, []);

  useBeforePhysicsStep(() => {
    gameRefs.physTime += PHYSICS_STEP;
    const g = useGame.getState();
    gameRefs.ball = gameRefs.balls.get(g.current)?.body ?? null;
    if (g.phase !== "rolling" && g.phase !== "effect") {
      quiet.current = 0;
      return;
    }
    let anyMoving = false;
    for (const [p, rt] of gameRefs.balls) {
      if (rt.moving || ballInCart(p)) anyMoving = true;
    }
    quiet.current = anyMoving ? 0 : quiet.current + PHYSICS_STEP;
    // Give a just-holed ball time for its celebration before moving on.
    const celebrating = g.lastHoled && g.lastHoled.player === g.current && g.balls[g.current].holed;
    if (g.phase === "effect") {
      // Power-up blast: once everything has settled it's still your shot.
      if (quiet.current > 0.35 && !gameRefs.fxBusy) {
        quiet.current = 0;
        g.setPhase("ready");
      }
      return;
    }
    if (quiet.current > (celebrating ? 1.8 : 0.35)) {
      quiet.current = 0;
      g.endTurn();
    }
  });
  return null;
}
