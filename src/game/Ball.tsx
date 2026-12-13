"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BallCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { useGame, scoreName } from "./store";
import { gameRefs } from "./refs";
import { PALETTE, toon } from "./materials";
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
import type { Vec3 } from "./holes/types";

function scaleSpin(body: RapierRigidBody, k: number) {
  const w = body.angvel();
  body.setAngvel({ x: w.x * k, y: w.y, z: w.z * k }, true);
}

function placeAt(body: RapierRigidBody, p: Vec3) {
  body.setTranslation({ x: p[0], y: p[1] + BALL_RADIUS + 0.02, z: p[2] }, true);
  body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  body.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

export default function Ball() {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<THREE.Group>(null);
  const restTimer = useRef(0);
  const rollTime = useRef(0);

  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);

  // Register the shoot function so the aim controls can fire the ball.
  useEffect(() => {
    gameRefs.ball = body.current;
    gameRefs.shoot = (dx, dz, power) => {
      const b = body.current;
      const g = useGame.getState();
      if (!b || g.phase === "rolling" || g.phase === "sunk") return;
      const speed = Math.pow(power, POWER_CURVE) * MAX_SHOT_SPEED;
      b.wakeUp();
      b.setLinvel({ x: dx * speed, y: 0, z: dz * speed }, true);
      // Launch it already rolling (no skid), so soft putts don't lose a third of their pace.
      b.setAngvel({ x: (dz * speed) / BALL_RADIUS, y: 0, z: (-dx * speed) / BALL_RADIUS }, true);
      g.addStroke();
      g.setPhase("rolling");
      restTimer.current = 0;
      rollTime.current = 0;
    };
    return () => {
      gameRefs.ball = null;
      gameRefs.shoot = null;
    };
  }, []);

  // Restart / first load: put the ball on the tee.
  useEffect(() => {
    const b = body.current;
    if (!b) return;
    placeAt(b, hole.tee);
  }, [resetId, hole]);

  // Ball rules run on the fixed physics step, so they behave the same on every
  // device regardless of frame rate (important for online play later).
  useBeforePhysicsStep(() => {
    const delta = PHYSICS_STEP;
    const b = body.current;
    if (!b) return;
    const g = useGame.getState();
    if (g.phase !== "rolling") return;
    rollTime.current += delta;

    const pos = b.translation();
    const v = b.linvel();
    const speed = Math.hypot(v.x, v.y, v.z);

    // Rolling resistance: constant deceleration on the horizontal velocity.
    const hSpeed = Math.hypot(v.x, v.z);
    if (hSpeed > 0.0001 && Math.abs(v.y) < 1.5) {
      const newH = Math.max(0, hSpeed - ROLLING_RESISTANCE * delta);
      const k = newH / hSpeed;
      b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
      scaleSpin(b, k);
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
      if (dist < CUP_PULL_RADIUS && onGreen && g.cupPull > 0) {
        const w = (1 - dist / CUP_PULL_RADIUS) * g.cupPull;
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
      g.addStroke();
      g.showToast("Out of bounds  +1");
      placeAt(b, g.lastRest);
      g.setPhase("ready");
      return;
    }

    // In the cup: the ball has physically dropped below the green inside the hole.
    const dx = pos.x - hole.cup[0];
    const dz = pos.z - hole.cup[2];
    if (Math.hypot(dx, dz) < CUP_RADIUS && pos.y < hole.cup[1] - BALL_RADIUS * 0.6) {
      g.setPhase("sunk");
      g.showToast(scoreName(g.strokes, hole.par));
      return;
    }

    // Come to rest.
    if (speed < REST_SPEED && rollTime.current > 0.2) {
      restTimer.current += delta;
      if (restTimer.current > REST_TIME) {
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        g.setLastRest([pos.x, pos.y - BALL_RADIUS, pos.z]);
        g.setPhase("ready");
      }
    } else {
      restTimer.current = 0;
    }
  });

  return (
    <>
      <RigidBody
        ref={body}
        colliders={false}
        position={[hole.tee[0], hole.tee[1] + BALL_RADIUS + 0.02, hole.tee[2]]}
        ccd
        linearDamping={BALL_LINEAR_DAMPING}
        angularDamping={0.4}
        canSleep={false}
      >
        <BallCollider args={[BALL_RADIUS]} friction={0.7} restitution={0.45} density={2} />
        <group ref={visual}>
          <mesh material={toon(PALETTE.ball)} castShadow>
            <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
          </mesh>
          {/* A dimple stripe so you can see it roll. */}
          <mesh material={toon("#d33")} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[BALL_RADIUS * 0.98, 0.018, 6, 24]} />
          </mesh>
        </group>
      </RigidBody>

    </>
  );
}
