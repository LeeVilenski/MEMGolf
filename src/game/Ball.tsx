"use client";

import { lostText } from "./misses";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, RigidBody, useBeforePhysicsStep, useRapier, type RapierRigidBody } from "@react-three/rapier";
import { useGame } from "./store";
import { KEG_GONE, ballInCart, gameRefs, runtime } from "./refs";
import { toon } from "./materials";
import { ballMaterial } from "./ballDesigns";
import BallTrail from "./BallTrail";
import { BALL_GROUPS, GHOST_BALL_GROUPS, SHADOW_RAY_GROUPS, obstacleAhead, obstacleNormal } from "./groups";
import {
  BALL_LINEAR_DAMPING,
  BALL_RADIUS,
  MAX_ROLL_TIME,
  MAX_SHOT_SPEED,
  POWER_CURVE,
  CUP_RADIUS,
  REST_SPEED,
  REST_TIME,
  PHYSICS_STEP,
} from "./constants";
import { stepTrails } from "./powerFx";
import { chuteAt, chuteAtPocket, chuteExit, onFlap } from "./pub/rules";
import { ballCollisions, clearImpact, courseBelow, currentFlowing, fellOff, inCup, onBridge, onCourse, onCourseSurface, onSpringWall, restingSpeed, stepBallRules, unsink, WALL_TOUCH, type RuleCtx } from "./ballRules";
import type { HoleDef, Vec3 } from "./holes/types";
import { addShake, buzz } from "./sfx";
import { play, watching } from "./online/role";
import { drive, follow, mirrorBall } from "./online/sync";
import { benchable } from "./benched";
import { SLICK, TWIST_FROM, ballOf, breezeOf } from "./twists";
import { KICKED_UP, burst, splash, stuffOf } from "./bursts";
import { landedOn, whatHit } from "./impact";
import { strike } from "./strikes";
import { PAYOUT, paidOutAt } from "./pub/corner/rules";
import { cornerFx, dropBellCrate } from "./pub/corner/state";
import { enterTube, rideTube } from "./pub/rideTube";
import { hauntScript, inJaws, isCarried } from "./haunted/rules";
import { hauntFx, sinceHaunt } from "./haunted/fx";
import { SPIKED_CAP, fuseLeft, lockedIn } from "./west/rules";
import { theatreFx } from "./theatre/fx";
import { theatreCarry, theatreKnock } from "./theatre/mess";
import { isTheatreCarried, isTheatreKnock, theatreScript } from "./theatre/rules";
import { islandFx, splashAt } from "./island/fx";
import { islandCarry, islandKnock, islandPutt } from "./island/mess";
import { islandScript, isIslandCarried, isIslandMess } from "./island/rules";
import { hotelFx } from "./hotel/fx";
import { hotelKnock } from "./hotel/mess";
import { hotelScript, isHotelCarried, isHotelKnock } from "./hotel/rules";
import { spaceFx } from "./space/fx";
import { spaceKnock } from "./space/mess";
import { isSpaceCarried, isSpaceKnock, spaceScript } from "./space/rules";

/** In flowing water (so the ball keeps drifting rather than coming to rest)? */
function stuckInCurrent(hole: HoleDef, pos: { x: number; y: number; z: number }, r: number) {
  for (const p of hole.pieces) {
    if (p.kind !== "current" || !currentFlowing(p, gameRefs.physTime)) continue;
    const [x1, z1] = p.from;
    const [x2, z2] = p.to;
    if (pos.x < Math.min(x1, x2) || pos.x > Math.max(x1, x2) || pos.z < Math.min(z1, z2) || pos.z > Math.max(z1, z2)) continue;
    if (pos.y > p.y + r + 0.03 || onBridge(hole.pieces, pos.x, pos.z)) continue;
    return true;
  }
  return false;
}

/** Seconds the giant gun takes to load before it fires, and the flight to the cup. */
const CANNON_LOAD = 1.0;
const CANNON_FLIGHT = 2.3;
/** How high over the straight line the gun lobs the ball. */
const CANNON_ARC = 7;

/** Giant gun: hold the ball in the breech, then fly it along an arc that ends in the cup. */
function flyCannon(b: RapierRigidBody, rt: ReturnType<typeof runtime>, hole: HoleDef, radius: number, dt: number) {
  const c = rt.cannon!;
  c.t += dt;
  if (c.t < 0) {
    // Loading: sit in the breech.
    b.setTranslation(c.breech, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    return;
  }
  const flight = c.flight ?? CANNON_FLIGHT;
  const arc = c.arc ?? CANNON_ARC;
  if (c.t === dt || c.t - dt < 0) {
    useGame.getState().showToast(c.toast ?? (c.kick ? "KICKED!" : c.keg ? "KABOOM!" : "BANG!"), "event");
    if (!c.keg && !c.kick && !c.toast) gameRefs.cannonFired = gameRefs.physTime;
    play(c.sound ?? (c.kick ? "whinny" : "bang"));
    addShake(c.toast ? 0.08 : c.kick ? 0.2 : c.keg ? 0.4 : 0.3);
    buzz([40, 30, 60]);
  }
  const end = c.land ?? { x: hole.cup[0], y: hole.cup[1] + radius * 0.2, z: hole.cup[2] };
  const u = Math.min(1, c.t / flight);
  const at = (k: number) =>
    c.path?.(k * flight) ?? {
      x: c.from.x + (end.x - c.from.x) * k,
      y: c.from.y + (end.y - c.from.y) * k + arc * 4 * k * (1 - k),
      z: c.from.z + (end.z - c.from.z) * k,
    };
  const p = at(u);
  const q = at(Math.min(1, u + 0.01));
  const k = 1 / (0.01 * flight);
  b.setTranslation(p, true);
  b.setLinvel({ x: (q.x - p.x) * k, y: (q.y - p.y) * k, z: (q.z - p.z) * k }, true);
  if (c.path) b.setAngvel({ x: ((q.z - p.z) * k) / radius, y: 0, z: (-(q.x - p.x) * k) / radius }, true);
  if (u >= 1 && c.land) {
    // Seen off: down with a bump, and it rolls on a little.
    rt.cannon = undefined;
    b.setTranslation({ x: c.land.x, y: c.land.y + radius + 0.02, z: c.land.z }, true);
    b.setLinvel({ x: 0, y: -1, z: -0.8 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    rt.restTimer = 0;
    rt.rollTime = 0.1;
    clearImpact(rt);
    play("thud", 0.6);
    return;
  }
  if (u >= 1) {
    // Straight down the hole.
    rt.cannon = undefined;
    b.setTranslation({ x: hole.cup[0], y: hole.cup[1] - radius * 1.2, z: hole.cup[2] }, true);
    b.setLinvel({ x: 0, y: -1.5, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    clearImpact(rt);
  }
}

/** Carried off by something in the mansion: through its script a leg at a time. Returns where that ends, once it does. */
function rideHaunt(b: RapierRigidBody, rt: ReturnType<typeof runtime>, hole: HoleDef, radius: number, dt: number) {
  const h = rt.haunt!;
  const leg = h.script.legs[h.leg];
  if (leg && h.t === 0) {
    if (leg.toast) useGame.getState().showToast(leg.toast, "event");
    if (leg.sound) play(leg.sound);
    if (leg.shake) addShake(leg.shake);
    if (leg.arc) buzz([30, 20, 40]);
  }
  if (leg) {
    h.t += dt;
    const at = (k: number) => {
      if (!leg.path) return straight(k);
      const [x, y, z] = leg.path(k);
      return { x, y, z };
    };
    const straight = (k: number) => ({
      x: h.from.x + (leg.to[0] - h.from.x) * k,
      y: h.from.y + (leg.to[1] - h.from.y) * k + (leg.arc ?? 0) * 4 * k * (1 - k),
      z: h.from.z + (leg.to[2] - h.from.z) * k,
    });
    const u = Math.min(1, h.t / leg.dur);
    const p = at(u);
    const w = Math.min(1, u + 0.01);
    const q = at(w);
    const k = 1 / (Math.max(1e-3, w - u) * leg.dur);
    b.setTranslation(p, true);
    b.setLinvel({ x: (q.x - p.x) * k, y: (q.y - p.y) * k, z: (q.z - p.z) * k }, true);
    if (u < 1) return null;
    h.leg++;
    h.t = 0;
    h.from = p;
    if (h.leg < h.script.legs.length) return null;
  }
  rt.haunt = undefined;
  clearImpact(rt);
  const end = h.script.end;
  if (end === "cup") {
    b.setTranslation({ x: hole.cup[0], y: hole.cup[1] - radius * 1.2, z: hole.cup[2] }, true);
    b.setLinvel({ x: 0, y: -1.5, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  } else if (end !== "tee" && end !== "lost") {
    b.setLinvel({ x: end[0], y: 0, z: end[1] }, true);
    b.setAngvel({ x: end[1] / radius, y: 0, z: -end[0] / radius }, true);
  }
  return end;
}

/** Rolling down the ball return inside a table: along the chute's line, then out of the end. */
function rideChute(b: RapierRigidBody, rt: ReturnType<typeof runtime>, radius: number, dt: number) {
  const c = rt.chute!;
  const speed = c.piece.speed ?? 3;
  const prev = chuteAt(c.piece, c.d);
  c.d += speed * dt;
  const p = chuteAt(c.piece, c.d);
  b.setTranslation({ x: p.x, y: p.y, z: p.z }, true);
  const vx = (p.x - prev.x) / dt;
  const vy = (p.y - prev.y) / dt;
  const vz = (p.z - prev.z) / dt;
  b.setLinvel({ x: vx, y: vy, z: vz }, true);
  b.setAngvel({ x: vz / radius, y: 0, z: -vx / radius }, true);
  if (p.done) {
    const e = chuteExit(c.piece);
    rt.chute = undefined;
    b.setTranslation(e.pos, true);
    b.setLinvel(e.vel, true);
    b.setAngvel({ x: e.vel.z / radius, y: 0, z: -e.vel.x / radius }, true);
    rt.air = 0.2;
    clearImpact(rt);
  }
}

/** Seconds a ball takes to hop out over a tipping minecart's rim. */
const POUR_TIME = 0.42;

/** Tipped out of a minecart: hop up out of the cart and over the rim, then roll away. */
function pourOut(b: RapierRigidBody, rt: ReturnType<typeof runtime>, radius: number, dt: number) {
  const c = rt.pour!;
  c.t += dt;
  const u = Math.min(1, c.t / POUR_TIME);
  const h = 0.32 + Math.max(0, c.to.y - c.from.y);
  const at = (k: number) => ({
    x: c.from.x + (c.to.x - c.from.x) * k,
    y: c.from.y + (c.to.y - c.from.y) * k + h * 4 * k * (1 - k),
    z: c.from.z + (c.to.z - c.from.z) * k,
  });
  const p = at(u);
  const q = at(Math.min(1, u + 0.02));
  const k = 1 / (0.02 * POUR_TIME);
  b.setTranslation(p, true);
  b.setLinvel({ x: (q.x - p.x) * k, y: (q.y - p.y) * k, z: (q.z - p.z) * k }, true);
  b.setAngvel({ x: c.vel.z / radius, y: 0, z: -c.vel.x / radius }, true);
  if (u >= 1) {
    rt.pour = undefined;
    b.setTranslation(c.to, true);
    b.setLinvel(c.vel, true);
    clearImpact(rt);
  }
}

/** A ball counts as "set moving" (e.g. knocked by another ball) above this speed. */
const WAKE_SPEED = 0.2;
/** A stopped ball going slower than this is only being pulled at by the slope it's on. */
const CREEP_SPEED = 0.15;
/** ...and it hasn't gone further than this. */
const CREEP = 0.03;

/** Hold a stopped ball where it is if it's on a slope (but let it topple into the cup). Is it held? */
function stayPut(hole: HoleDef, b: RapierRigidBody, rt: ReturnType<typeof runtime>, pos: { x: number; y: number; z: number }, v: { x: number; y: number; z: number }, radius: number) {
  if (Math.hypot(v.x, v.y, v.z) > CREEP_SPEED) return false;
  const at = rt.held;
  if (!at || Math.hypot(pos.x - at.x, pos.y - at.y, pos.z - at.z) > CREEP) {
    const ground = (x: number, z: number) => courseBelow(hole, x, z, pos.y);
    const here = ground(pos.x, pos.z);
    // (Not down yet?)
    if (here === null || pos.y - radius - here > 0.03) return false;
    const by = (x: number, z: number) => Math.abs((ground(pos.x + x, pos.z + z) ?? here) - here);
    const lip = Math.hypot(pos.x - hole.cup[0], pos.z - hole.cup[2]) < CUP_RADIUS + radius;
    rt.held = { x: pos.x, y: pos.y, z: pos.z, sloping: !lip && Math.max(by(0.05, 0), by(-0.05, 0), by(0, 0.05), by(0, -0.05)) > 0.0002 };
  }
  if (!rt.held?.sloping) return false;
  b.setTranslation(rt.held, true);
  b.setLinvel({ x: 0, y: 0, z: 0 }, true);
  b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  return true;
}
const PARKED: Vec3 = [0, -50, 0];
/** Balls closer than this to the tee spot are in the way of the next tee shot. */
const TEE_CLEAR = 0.34;

/** Which hole a ball is on and how many strokes it has taken there. */
function strokesKey(player: number) {
  const s = useGame.getState();
  return `${s.holeIndex}:${s.balls[player]?.strokes}`;
}

function placeAt(body: RapierRigidBody, p: Vec3, radius = BALL_RADIUS) {
  body.setTranslation({ x: p[0], y: p[1] + radius + 0.02, z: p[2] }, true);
  body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  body.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

/**
 * Everyone tees off from exactly the same spot. Any ball sitting on it is
 * lifted off (its owner gets a fresh ball on the tee at their next turn).
 */
function teeUp(player: number, b: RapierRigidBody) {
  const g = useGame.getState();
  const tee = g.hole.tee;
  for (const [other, r] of gameRefs.balls) {
    if (other === player || !r.body || !r.body.isEnabled() || g.balls[other]?.holed) continue;
    const t = r.body.translation();
    if (Math.hypot(t.x - tee[0], t.z - tee[2]) < TEE_CLEAR && Math.abs(t.y - BALL_RADIUS - tee[1]) < 0.3) {
      placeAt(r.body, PARKED);
      r.body.setEnabled(false);
      r.moving = false;
      g.setLifted(other, true);
    }
  }
  b.setEnabled(true);
  placeAt(b, tee);
  const rt = runtime(player);
  rt.moving = false;
  rt.air = 0;
  g.setLifted(player, false);
  g.setRest(player, tee);
}

/** Fire the current player's ball. */
function shootCurrent(dx: number, dz: number, power: number) {
  const g = useGame.getState();
  const rt = gameRefs.balls.get(g.current);
  const b = rt?.body;
  if (!rt || !b || !b.isEnabled() || g.phase === "rolling" || g.phase === "holeDone") return;
  const t = b.translation();
  g.setPrevShot(g.current, [t.x, t.y - BALL_RADIUS, t.z]);
  const fx = g.effects[g.current];
  const p = Math.min(power, fx?.spiked ? SPIKED_CAP : 1);
  const speed = Math.pow(p, POWER_CURVE) * MAX_SHOT_SPEED;
  b.wakeUp();
  b.setLinvel({ x: dx * speed, y: 0, z: dz * speed }, true);
  // Launch it already rolling (no skid), so soft putts don't lose a third of their pace.
  b.setAngvel({ x: (dz * speed) / BALL_RADIUS, y: 0, z: (-dx * speed) / BALL_RADIUS }, true);
  rt.moving = true;
  rt.restTimer = 0;
  rt.rollTime = 0;
  rt.air = 0;
  rt.isle = undefined;
  rt.house = undefined;
  rt.space = undefined;
  rt.hotel = undefined;
  rt.inWeb = undefined;
  rt.hatch = undefined;
  rt.tossed = undefined;
  rt.rattled = undefined;
  if (g.hole.course === "island") islandPutt(g.hole, [t.x, t.y - BALL_RADIUS, t.z]);
  clearImpact(rt);
  play("putt", p);
  buzz(8 + Math.round(p * 22));
  g.shotTaken();
}

/**
 * One player's ball. Every ball is a real physics body, so balls knock each
 * other about. Rules (rolling friction, water, mine shafts, cup, out of
 * bounds, resting) run on the fixed physics step for every moving ball.
 */
/** Courses with bare ground round them, for a lost ball to raise the dust. */
const OPEN_AIR = new Set<HoleDef["course"]>(["wild-west", "island"]);

export default function Ball({ player }: { player: number }) {
  const body = useRef<RapierRigidBody>(null);
  const marker = useRef<THREE.Group>(null);
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const turnId = useGame((s) => s.turnId);
  const current = useGame((s) => s.current);
  const lifted = useGame((s) => s.balls[player]?.lifted ?? false);
  const teed = useGame((s) => s.balls[player]?.teed ?? false);
  const holed = useGame((s) => s.balls[player]?.holed ?? false);
  const pickedUp = useGame((s) => s.balls[player]?.pickedUp ?? false);
  const colour = useGame((s) => s.players[player]?.colour ?? "#d33");
  const fx = useGame((s) => s.effects[player]);
  const big = !!fx?.big;
  const twist = useGame((s) => s.twist);
  const radius = BALL_RADIUS * (big ? 3 : ballOf(twist));
  const holedAt = useRef<number | null>(null);
  const { world } = useRapier();
  /** How fast it was falling a step ago (to hear it land). */
  const falling = useRef(0);
  /** Over the cup just now? (Then if it comes out again, it caught the rim.) */
  const overCup = useRef(false);
  /** Is the ball touching a wall, post, door or cart (rather than just the floor)? Which way does its face point? */
  const nearObstacle = useMemo(
    () => (p: { x: number; y: number; z: number }, r: number) => obstacleNormal(world as never, p, r, body.current ?? undefined),
    [world],
  );
  /** What a fast ball is about to run into (see meetWall). */
  const ahead = useMemo<RuleCtx["obstacleAhead"]>(() => (p, dir, reach) => obstacleAhead(world as never, p, dir, reach, body.current ?? undefined), [world]);

  /** Off walls, posts and doors: the sound of whatever it hit, louder the harder it hits. */
  const onWall = (speed: number) => {
    if (speed < WALL_TOUCH) return;
    // Knocked into a wall on somebody else's turn doesn't count against you.
    const at = body.current?.translation();
    // (Nor does a cushion: they're what a pool table's for.)
    if (useGame.getState().current === player && !(at && onSpringWall(hole, at.x, at.z, radius, "cushion"))) useGame.getState().touchedWall(player);
    if (at) {
      const { sound, piece } = whatHit(hole, at, radius);
      play(sound, speed / 12);
      strike(piece, speed);
      const stuff = speed > 1.6 ? stuffOf(sound, hole) : null;
      if (stuff) {
        // Off the face of it, back the way the ball's come.
        const n = nearObstacle(at, radius);
        const [nx, nz] = n ? [n.x, n.z] : [0, 0];
        burst(stuff, { x: at.x - nx * radius, y: at.y, z: at.z - nz * radius }, 3 + speed, Math.min(1.3, speed / 14), { x: nx * 0.8, y: 0.8, z: nz * 0.8 });
      }
    }
    if (speed > 9) buzz(12);
  };

  // Register this ball.
  useEffect(() => {
    runtime(player).radius = radius;
  }, [player, radius]);
  useEffect(() => {
    const rt = runtime(player);
    rt.body = body.current;
    if (body.current) benchable(body.current, [player * 3, PARKED[1], PARKED[2]]);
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
    rt.cannon = undefined;
    rt.pour = undefined;
    rt.chute = undefined;
    rt.tube = undefined;
    rt.haunt = undefined;
    holedAt.current = null;
    // (Carrying on with a saved round: back where it lay.)
    const back = useGame.getState().putBack?.[player];
    placeAt(b, back ?? PARKED);
    b.setEnabled(!!back);
  }, [resetId, hole, player]);

  // Tee up at the start of the player's turn: their first turn of the hole,
  // or after their ball was lifted off the tee to make way for someone else.
  useEffect(() => {
    const b = body.current;
    if (!b || !teed || holed || pickedUp || current !== player) return;
    // (Online, whoever's turn it is puts their own ball down.)
    if (watching(useGame.getState())) return;
    if (b.isEnabled() && !lifted) return;
    teeUp(player, b);
  }, [teed, holed, pickedUp, lifted, current, turnId, hole, player, resetId]);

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
    if (!b) return;
    const g = useGame.getState();
    const rt = runtime(player);
    // Watching somebody else's turn online: the ball goes where their device says.
    if (watching(g)) return mirrorBall(player, b, rt);
    if (!b.isEnabled()) return;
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

    let pos = b.translation();
    let v = b.linvel();
    let speed = Math.hypot(v.x, v.y, v.z);

    // Dropped onto something: a pat on the carpet, a knock on the boards.
    const drop = falling.current;
    falling.current = Math.max(0, -v.y);
    if (drop > 1.8 && falling.current < drop * 0.4 && !state.holed && !inCup(hole, pos)) {
      const s = landedOn(hole, pos, radius);
      if (s) {
        play(s.sound, drop / 12);
        const up = KICKED_UP[s.ground];
        if (up === "water") splash({ x: pos.x, y: pos.y - radius, z: pos.z }, Math.min(1, drop / 7));
        else if (up) burst(up, { x: pos.x, y: pos.y - radius * 0.7, z: pos.z }, 4 + drop, drop / 9);
      }
    }

    // Any ball dropping into the cup is holed — even one knocked in by somebody else,
    // or one that stopped on the lip and toppled in afterwards.
    if (inCup(hole, pos)) {
      if (player === g.current && (g.phase === "aiming" || g.phase === "swinging")) gameRefs.aim = null;
      g.ballHoled(player);
      rt.moving = false;
      play("cup", speed / 6);
      buzz([25, 60, 40]);
      overCup.current = false;
      // A hole-in-one: the works. Under par: a little chime. Otherwise, just a couple of notes.
      const st = useGame.getState().balls[player];
      if (st?.strokes === 1) {
        play("ace");
        buzz([40, 60, 40, 60, 40, 60, 200]);
      } else if (st) play(st.strokes < g.hole.par ? "birdie" : st.strokes === g.hole.par ? "par" : "bogey");
      return;
    }

    // Over the edge of the cup and out the other side: it's heard on the rim.
    const off = Math.hypot(pos.x - hole.cup[0], pos.z - hole.cup[2]);
    if (off < CUP_RADIUS) {
      // (Not flying over the top. It may well hop as it comes out, though.)
      if (Math.abs(pos.y - radius - hole.cup[1]) < 0.12) overCup.current = true;
    } else if (overCup.current && off > CUP_RADIUS + radius * 0.5) {
      overCup.current = false;
      play("rim", speed / 8);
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
      clearImpact(rt);
      if (!ballInCart(player)) unsink(b, hole, radius);
      // A ball that stopped in a bunker stays put (sand doesn't let it slide down the bowl).
      if (rt.inSand && speed < 0.8 && !ballInCart(player)) {
        b.setLinvel({ x: 0, y: Math.min(v.y, 0), z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        return;
      }
      // Nor does one that stopped on a slope: only a rolling ball has rolling resistance, so
      // left to itself it would creep off down the hill (and could go right off the course).
      if (stayPut(hole, b, rt, pos, v, radius) && !ballInCart(player)) return;
      // (Bobbing up and down where it lies isn't being set moving: it'd never be let rest, and the turn would never end.)
      const bobbing = Math.hypot(v.x, v.z) < WAKE_SPEED && Math.abs(pos.y - radius - state.lastRest[1]) < 0.06 && Math.hypot(pos.x - state.lastRest[0], pos.z - state.lastRest[2]) < 0.06;
      if ((speed > WAKE_SPEED && !bobbing) || ballInCart(player)) {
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
      const who = isShooter || g.players.length === 1 ? "" : `${g.players[player].name}'s ball`;
      // Sent straight back off the spot it was just put on? That spot is no
      // good: go to the tee instead, and don't charge again for it.
      // Or it was put back on a spot that wouldn't hold it (the very edge of a
      // slope) and rolled off again without being hit: no second charge either.
      const again =
        gameRefs.physTime - rt.sentBackAt < 0.5 || strokesKey(player) === rt.sentBackStrokes;
      rt.sentBackAt = gameRefs.physTime;
      if (!again) g.penalty(player, 1, text, who);
      rt.sentBackStrokes = strokesKey(player);
      // (Never back onto a spot that's off the course itself: that would loop.)
      const [rx, ry, rz] = state.lastRest;
      const back = !again && onCourseSurface(hole, { x: rx, y: ry + radius, z: rz }, radius) ? state.lastRest : hole.tee;
      if (again) g.setRest(player, hole.tee);
      placeAt(b, back, radius);
      rt.moving = false;
      rt.stuckInWater = 0;
      rt.air = 0;
      rt.cannon = undefined;
      rt.pour = undefined;
      rt.chute = undefined;
      rt.tube = undefined;
    rt.haunt = undefined;
      rt.space = undefined;
      rt.hotel = undefined;
      rt.hatch = undefined;
      rt.tossed = undefined;
      rt.rattled = undefined;
      clearImpact(rt);
    };

    // Inside the giant gun: loading, then flying in a huge arc into the cup.
    if (rt.pour) {
      pourOut(b, rt, radius, delta);
      rt.rollTime = Math.min(rt.rollTime, 0.1);
      rt.restTimer = 0;
      return;
    }
    if (rt.chute) {
      rideChute(b, rt, radius, delta);
      rt.rollTime = Math.min(rt.rollTime, 0.1);
      rt.restTimer = 0;
      return;
    }
    if (rt.tube) {
      const ride = rideTube(b, rt, hole, radius, delta, (hard) => play("glass", Math.min(0.35, hard * 0.2)));
      rt.rollTime = Math.min(rt.rollTime, 0.1);
      rt.restTimer = 0;
      if (ride === "back") {
        clearImpact(rt);
        g.showToast("Too slow! Back down the glass", "event");
        play("glass", 0.5);
      } else if (ride === "out") {
        clearImpact(rt);
        g.showToast("Out of the bulb!", "event");
        play("whoosh", 0.7);
      }
      return;
    }
    if (rt.haunt) {
      const lost = rt.haunt.script.lost;
      const end = rideHaunt(b, rt, hole, radius, delta);
      rt.rollTime = Math.min(rt.rollTime, 0.1);
      rt.restTimer = 0;
      if (end === "lost") sendBack(lost ? lost : hauntFx.event === "swallowed" ? "Down the crack!" : hauntFx.event === "choked" ? "Mouth shut! Off the roof!" : hauntFx.event === "dissolved" ? "Dissolved!" : "Through the trapdoor!");
      if (end === "tee") {
        // Back where you started, but nothing to pay: the putt itself was the price.
        placeAt(b, hole.tee, radius);
        rt.moving = false;
        g.setRest(player, hole.tee);
      }
      return;
    }
    if (rt.cannon) {
      flyCannon(b, rt, hole, radius, delta);
      rt.rollTime = Math.min(rt.rollTime, 0.1);
      rt.restTimer = 0;
      return;
    }

    const riding = ballInCart(player);
    // A twist that leans on a rolling ball (twists.ts): not one that's nearly stopped, nor in the sand or at the cup.
    if (g.twist && !riding && !rt.inSand && speed > TWIST_FROM && off > 0.5) {
      const wind = breezeOf(g.twist, g.holeIndex);
      const slick = g.twist.id === "slick" ? SLICK / speed : 0;
      if (wind || slick) b.setLinvel({ x: v.x * (1 + slick * delta) + (wind?.x ?? 0) * delta, y: v.y, z: v.z * (1 + slick * delta) + (wind?.z ?? 0) * delta }, true);
    }
    // Another ball close by? Then a sudden change of direction may be a ball-on-ball knock.
    let nearBall = false;
    for (const [other, ort] of gameRefs.balls) {
      if (other === player || !ort.body || !ort.body.isEnabled()) continue;
      const o = ort.body.translation();
      if (Math.hypot(o.x - pos.x, o.y - pos.y, o.z - pos.z) < (radius + ort.radius) * 1.8 + 0.05) nearBall = true;
    }
    const event = stepBallRules(
      b,
      rt,
      {
        hole,
        radius,
        cupPull: g.cupPull[player] ?? 1,
        riding,
        time: gameRefs.physTime,
        nearObstacle,
        obstacleAhead: g.effects[player]?.ghost ? undefined : ahead,
        nearBall,
        onWall,
        kegReady: gameRefs.physTime - gameRefs.kegBlown > KEG_GONE,
        gravesShut: (g.balls[player]?.strokes ?? 0) > 1,
        charged: !!g.effects[player]?.charged,
        fire: !!g.effects[player]?.fire,
        bomb: !!g.effects[player]?.bomb,
        ghost: !!g.effects[player]?.ghost,
        burnt: gameRefs.websBurnt,
        burn: (i) => void gameRefs.websBurnt.add(i),
      },
      delta,
    );
    if (event === "kicked") {
      const t = b.translation();
      hauntFx.kick = { at: gameRefs.physTime, x: t.x, z: t.z };
      g.showToast("Mind the dancers!", "event");
      play("boing", 0.9);
      play("thud", 1);
      addShake(0.12);
      buzz([30, 20, 40]);
    }
    if (event === "zapped") {
      g.showToast("Zapped!", "event");
      play("zap", 0.9);
      addShake(0.1);
      buzz([20, 20, 30]);
    }
    if (event === "belled") {
      g.showToast("BONG!", "event");
      play("bell", 1, 196);
      addShake(0.15);
      buzz([40, 30, 60]);
    }
    if (event === "mirrored") play("glass", 0.8);
    if (event === "hushed") {
      g.showToast("Shhhh!", "event");
      play("whoosh", 0.4);
      buzz(20);
    }
    if (event === "latched") {
      hauntFx.latch = gameRefs.physTime;
      play("stone", 0.6);
    }
    if (isCarried(event)) {
      const t = b.translation();
      hauntFx.event = event;
      hauntFx.at = gameRefs.physTime;
      hauntFx.from = [t.x, t.y, t.z];
      rt.haunt = { script: hauntScript(hole, event, t, radius), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
      return;
    }
    if (event === "skimmed") {
      const t = b.translation();
      splashAt(t.x, t.z, gameRefs.physTime);
      g.showToast(`Skip${"!".repeat(Math.min(3, rt.skips ?? 1))}`, "event");
      play("splash", 0.6);
      buzz(12);
    }
    if (event === "waved") {
      g.showToast("Surf's up!", "event");
      const t = b.translation();
      splashAt(t.x, t.z, gameRefs.physTime);
      play("splash", 0.5);
      buzz(15);
    }
    if (event === "buoyed") {
      // A big wave, at once, right up on to the dry sand, for everybody else's ball.
      islandFx.buoy = gameRefs.physTime;
      g.showToast("Ding! Here comes a big one", "event");
      play("bell", 0.8, 392);
      play("whoosh", 0.8);
      const wet = hole.pieces.find((p) => p.kind === "wave")?.soak;
      for (const [other, ort] of gameRefs.balls) {
        if (!wet || other === player || !ort.body?.isEnabled() || ort.haunt || g.balls[other]?.holed) continue;
        const o = ort.body.translation();
        if (o.x < wet[0] || o.x > wet[2] || o.z < wet[1] || o.z > wet[3]) continue;
        if (g.effects[other]?.shield) continue;
        ort.haunt = { script: islandScript(hole, "dragged", o, ort.radius), leg: 0, t: 0, from: { x: o.x, y: o.y, z: o.z } };
        ort.moving = true;
        ort.restTimer = ort.rollTime = 0;
      }
    }
    if (isIslandMess(event)) {
      const t = b.translation();
      islandKnock(event, hole, player, [t.x, t.y, t.z]);
    }
    if (isIslandCarried(event)) {
      const t = b.translation();
      islandFx.event = event;
      islandFx.at = gameRefs.physTime;
      islandFx.from = [t.x, t.y, t.z];
      if (event === "sunk" || event === "beached") splashAt(t.x, t.z, gameRefs.physTime, true);
      islandCarry(event, hole, player, [t.x, t.y, t.z]);
      rt.haunt = { script: islandScript(hole, event, t, radius), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
      return;
    }
    if (isTheatreKnock(event)) {
      const t = b.translation();
      theatreKnock(event, hole, player, [t.x, t.y, t.z]);
    }
    if (isTheatreCarried(event)) {
      const t = b.translation();
      theatreFx.event = event;
      theatreFx.at = gameRefs.physTime;
      theatreFx.from = [t.x, t.y, t.z];
      theatreFx.v = Math.hypot(b.linvel().x, b.linvel().z);
      rt.haunt = { script: theatreScript(hole, event, t, radius, { t: gameRefs.physTime, v: theatreFx.v }), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
      theatreCarry(event);
      return;
    }
    if (isSpaceKnock(event)) spaceKnock(event, hole, player);
    if (isSpaceCarried(event)) {
      const t = b.translation();
      spaceFx.event = event;
      spaceFx.at = gameRefs.physTime;
      spaceFx.from = [t.x, t.y, t.z];
      rt.space = undefined;
      // (That's the bomb gone off.)
      if (event === "cracked") g.setEffect(player, { bomb: false });
      rt.haunt = { script: spaceScript(hole, event, t, radius, gameRefs.physTime), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
      return;
    }
    if (isHotelKnock(event)) hotelKnock(event, hole, player);
    if (isHotelCarried(event)) {
      const t = b.translation();
      const q = b.linvel();
      hotelFx.event = event;
      hotelFx.at = gameRefs.physTime;
      hotelFx.from = [t.x, t.y, t.z];
      hotelFx.v = [q.x, q.z];
      rt.hotel = undefined;
      rt.haunt = { script: hotelScript(hole, event, t, radius, { t: gameRefs.physTime, v: hotelFx.v }), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
      return;
    }
    if (event === "washed") {
      play("splash");
      splash(b.translation());
      buzz(30);
      sendBack("Washed away!");
      return;
    }
    if (event === "desert") {
      play("thud");
      if (OPEN_AIR.has(hole.course)) burst("sand", b.translation(), 16, 0.6);
      buzz(30);
      sendBack(lostText(hole.id));
      return;
    }
    if (event === "pocket") {
      play("thud");
      buzz(30);
      sendBack("Pocketed!");
      return;
    }
    if (event === "shut") {
      play("bang", 0.4);
      buzz(30);
      sendBack("Shutter's down! We're closed");
      return;
    }
    if (event === "chute") {
      const ch = chuteAtPocket(hole, pos.x, pos.z);
      if (ch) {
        rt.chute = { d: 0, piece: ch };
        g.showToast("Down the ball return!", "event");
        play("whoosh", 0.7);
        return;
      }
    }
    if (event === "cue") {
      g.showToast("Struck by the cue!", "event");
      play("bang", 0.35);
      addShake(0.08);
      buzz(25);
    }
    // Holes 10 to 12: the fruit machine and the regular's skittle ball.
    if (event === "binned" || event === "jackpot" || event === "lemons" || event === "bell") {
      cornerFx.slotAt = gameRefs.physTime;
      cornerFx.symbol = event === "binned" ? "bars" : event === "jackpot" ? "cherries" : event === "bell" ? "bell" : "lemons";
    }
    if (event === "binned") {
      play("thud");
      buzz(30);
      sendBack("In the bin!");
      return;
    }
    if (event === "jackpot") {
      // Held in the machine while the reels spin, then paid out down the chute to the cup.
      const fm = hole.pieces.find((p) => p.kind === "fruitmachine");
      if (fm && fm.kind === "fruitmachine") {
        const t = b.translation();
        const [x, y, z] = fm.chute[0];
        const cup = { x: hole.cup[0], y: hole.cup[1] + radius * 0.2, z: hole.cup[2] };
        rt.cannon = { t: -PAYOUT.hold, from: { x, y, z }, breech: { x: t.x, y: t.y, z: t.z - 0.6 }, flight: PAYOUT.roll + PAYOUT.drop, path: (s) => paidOutAt(fm, s, cup, radius), toast: "JACKPOT!", sound: "coins" };
        g.showToast("Spinning...", "event");
        return;
      }
    }
    if (event === "lemons" || event === "bell") {
      g.showToast(event === "bell" ? "Three bells! A crate drops out too" : "Lemons: out you pop", "event");
      play("whoosh", 0.7);
      if (event === "bell") dropBellCrate(hole);
      rt.restTimer = 0;
      rt.rollTime = Math.min(rt.rollTime, 0.1);
    }
    if (event === "bowled") {
      cornerFx.bowledAt = gameRefs.physTime;
      g.showToast("Flattened by the skittle ball!", "event");
      play("thud", 0.9);
      addShake(0.12);
      buzz(40);
    }
    if (event === "tunnel") {
      g.showToast("Down the mine shaft!", "event");
      play("whoosh");
    }
    if (event === "tunnelBack") g.showToast("Wrong way! Back up the shaft", "event");
    if (event === "slapped") {
      play("knock", 0.9);
      buzz(25);
    }
    if (event === "popped") {
      play("boing", 1);
      addShake(0.06);
      buzz(20);
    }
    if (event === "shot") {
      g.showToast("Shot down!", "event");
      play("gunshot");
      addShake(0.15);
      buzz(40);
    }
    if (event === "stung") {
      g.showToast("Stung! Sent packing", "event");
      play("rattle");
      addShake(0.12);
      buzz(40);
    }
    if (event === "grazed") {
      g.showToast("Took a bullet — still rolling!", "event");
      play("ricochet");
      buzz(20);
    }
    if (event === "spiked") {
      g.spike(player, true);
      g.showToast("Ouch! Stuck on the spines: a gentle putt to get off", "event");
      play("soft", 0.9);
      buzz(35);
    }
    if (event === "caught" && isShooter) play("wood", 0.5);
    if (event === "swish") {
      gameRefs.horseSwished = gameRefs.physTime;
      g.showToast("Not bothered. Hit it harder!", "event");
      play("soft", 0.5);
    }
    if (event === "cannon") {
      const gun = hole.pieces.find((p) => p.kind === "cannon");
      if (gun && gun.kind === "cannon") {
        const t = b.translation();
        const wait = fuseLeft(gun, gameRefs.physTime, CANNON_LOAD);
        gameRefs.gunLoaded = gameRefs.physTime + wait;
        rt.cannon = { t: -wait, from: { x: gun.muzzle[0], y: gun.muzzle[1], z: gun.muzzle[2] }, breech: { x: t.x, y: t.y, z: t.z } };
        g.showToast("Loaded...", "event");
        return;
      }
    }
    if (event === "tube") {
      enterTube(b, rt);
      g.showToast("Down the yard of ale...", "event");
      play("glug");
      return;
    }
    if (event === "keg") {
      // Up goes the keg, and the ball with it: a short, high lob into the cup.
      const t = b.translation();
      gameRefs.kegBlown = gameRefs.physTime;
      rt.cannon = { t: -0.06, from: { x: t.x, y: t.y + 0.1, z: t.z }, breech: { x: t.x, y: t.y, z: t.z }, flight: 1.5, arc: 3.4, keg: true };
      return;
    }
    if (event === "kick") {
      // The horse bucks: a beat to wind up, then the ball is booted in a high arc into the cup.
      const t = b.translation();
      gameRefs.horseKicked = gameRefs.physTime;
      g.showToast("Whoa there...", "event");
      rt.cannon = { t: -0.3, from: { x: t.x, y: t.y + 0.15, z: t.z }, breech: { x: t.x, y: t.y, z: t.z }, flight: 1.7, arc: 3.2, kick: true };
      return;
    }
    if (event === "rattle") play("rattle", 0.7);
    if (event === "tossed") {
      g.showToast("Heave-ho!", "event");
      play("bang", 0.6);
      play("whoosh", 0.7);
      addShake(0.1);
      buzz([30, 20, 40]);
    }
    if (event === "strike") {
      play("wood", 1);
      play("rumble", 0.4);
      buzz(20);
    }
    if (event === "web" && isShooter) {
      g.showToast("Stuck in a cobweb!", "event");
      play("thud", 0.3);
    }
    if (event === "burn") {
      g.showToast("Burnt through the cobweb!", "event");
      play("bang", 0.35);
      addShake(0.08);
    }
    if (event === "pad") {
      g.showToast("Boing!", "event");
      play("boing");
      buzz(15);
    }
    if (event === "tunnel" || event === "cueWait" || stuckInCurrent(hole, b.translation(), radius)) {
      rt.restTimer = 0;
      rt.rollTime = Math.min(rt.rollTime, 0.1); // never "at rest" while drifting
    }

    pos = b.translation();
    v = b.linvel();
    speed = Math.hypot(v.x, v.y, v.z);

    // Out of bounds: fell off the course.
    if (fellOff(hole, pos.x, pos.y, pos.z, BALL_RADIUS)) {
      play("thud", 0.6);
      sendBack(lostText(hole.id));
      return;
    }

    // Come to rest (not while riding in a minecart). A ball that somehow never
    // settles (pinned against something that keeps moving) is stopped where it is.
    const stuck = rt.rollTime > MAX_ROLL_TIME && !riding;
    if ((restingSpeed(rt, speed, REST_SPEED) && rt.rollTime > 0.2 && !riding) || stuck) {
      rt.restTimer += delta;
      if (rt.restTimer > REST_TIME || stuck) {
        // Stopped somewhere that isn't the course (inside a raised floor's
        // plinth, on top of a wall or a building...): out of bounds, not a lie.
        if (!onCourseSurface(hole, pos, radius) && !onFlap(hole, pos, radius, gameRefs.physTime)) {
          play("thud", 0.6);
          sendBack(lostText(hole.id));
          return;
        }
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        rt.moving = false;
        // Locked up: let out of the cell's back way.
        const cell = lockedIn(hole, pos.x, pos.y, pos.z);
        if (cell?.by === "horse") {
          // His corral, not yours: booted back out onto the shoe. (It isn't at rest until it's down.)
          gameRefs.horseKicked = gameRefs.physTime;
          rt.moving = true;
          rt.restTimer = 0;
          rt.cannon = { t: -0.3, from: { x: pos.x, y: pos.y + 0.15, z: pos.z }, breech: { x: pos.x, y: pos.y, z: pos.z }, flight: 1.5, arc: 3, toast: "Out of my corral!", sound: "whinny", land: { x: cell.out[0], y: cell.out[1], z: cell.out[2] } };
          return;
        }
        if (cell) {
          const { out } = cell;
          b.setTranslation({ x: out[0], y: out[1] + radius, z: out[2] }, true);
          play("creak", 0.8);
          g.showToast("Locked in! The clerk lets you out of the back of the vault", "event");
          g.setRest(player, out);
          return;
        }
        g.setRest(player, [pos.x, pos.y - radius, pos.z]);
      }
    } else {
      rt.restTimer = 0;
    }
  });

  // A golf ball with hundreds of dimples, in the player's colour or an unlocked design.
  const design = useGame((s) => s.players[player]?.ball);
  const ballMat = useMemo(() => ballMaterial(colour, design), [colour, design]);
  useEffect(() => () => ballMat.dispose(), [ballMat]);
  const ghostMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, opacity: 0.45, depthWrite: false }),
    [],
  );

  // Little colour marker floating over other players' balls so you can tell them apart.
  const markerMat = useMemo(() => toon(colour), [colour]);
  const look = useRef<THREE.Group>(null);
  // An unlocked trail follows the ball as it's drawn, while it's on the course.
  const trail = useGame((s) => s.players[player]?.trail);
  const drawnAt = useCallback((at: THREE.Vector3) => {
    if (!look.current?.visible || !body.current?.isEnabled()) return false;
    look.current.getWorldPosition(at);
    return true;
  }, []);
  useFrame(({ clock }) => {
    // The real ball steps aside while a replay plays, and while the hound has it (he draws it in his teeth).
    const carried = player === useGame.getState().current && !!runtime(player).haunt && inJaws(sinceHaunt("fetched", gameRefs.physTime));
    if (look.current) look.current.visible = !useGame.getState().replaying && !carried;
    if (look.current) {
      // (Something that's carrying it may have shrunk it.)
      const h = runtime(player).haunt;
      const [was, will] = h ? [h.script.legs[h.leg - 1]?.size ?? 1, h.script.legs[h.leg]?.size ?? 1] : [1, 1];
      const u = h ? Math.min(1, h.t / (h.script.legs[h.leg]?.dur || 1)) : 1;
      look.current.scale.setScalar((radius / BALL_RADIUS) * (was + (will - was) * u));
    }
    const m = marker.current;
    const b = body.current;
    if (!m || !b) return;
    const g = useGame.getState();
    const show = b.isEnabled() && g.players.length > 1 && player !== g.current && !g.balls[player]?.holed && !g.replaying;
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
        // Soft (predictive) CCD rather than full CCD: full CCD clamps a fast
        // ball at its "impact" with the ground it is rolling on, so quick putts
        // lost half their pace in a step and stuttered up slopes.
        softCcdPrediction={0.3}
        linearDamping={BALL_LINEAR_DAMPING}
        angularDamping={0.4}
        canSleep={false}
      >
        <BallCollider
          key={radius}
          args={[radius]}
          friction={0.7}
          restitution={0.3}
          density={2}
          collisionGroups={fx?.ghost ? GHOST_BALL_GROUPS : BALL_GROUPS}
        />
        <group ref={look} scale={radius / BALL_RADIUS}>
          <mesh material={fx?.ghost ? ghostMat : ballMat} castShadow={!fx?.ghost}>
            <sphereGeometry args={[BALL_RADIUS, 32, 20]} />
          </mesh>
        </group>
      </RigidBody>
      <BallStatus player={player} radius={radius} />
      <BlobShadow source={look} radius={radius} />
      {trail && <BallTrail trail={trail} radius={radius * TRAIL_SIZE} where={drawnAt} />}
      <group ref={marker} visible={false}>
        <mesh material={markerMat} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.1, 0.22, 4]} />
        </mesh>
      </group>
    </>
  );
}

/** Trails are drawn bigger than the ball would have them, to show up from the camera. */
const TRAIL_SIZE = 1.8;

let blobTexture: THREE.Texture | null = null;
/** Soft-edged dark disc. */
function blobMap() {
  if (blobTexture) return blobTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.55, "rgba(0,0,0,0.85)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  blobTexture = new THREE.CanvasTexture(c);
  return blobTexture;
}

/** How far down the shadow looks for something to land on. */
const SHADOW_REACH = 12;
const UP = new THREE.Vector3(0, 0, 1);

/**
 * A dark spot straight under the ball, on whatever it would land on. The sun
 * casts its shadow off to one side, so on its own you can't tell where a ball
 * flying off a kicker or a spring is going to come down; this shows it.
 */
function BlobShadow({ source, radius }: { source: React.RefObject<THREE.Object3D | null>; radius: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const { world, rapier } = useRapier();
  const ray = useMemo(() => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), [rapier]);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: blobMap(),
        color: "#000000",
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    [],
  );
  const pos = useMemo(() => new THREE.Vector3(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const m = mesh.current;
    const src = source.current;
    if (!m) return;
    m.visible = false;
    if (!src || !src.visible || !src.parent?.visible) return;
    src.getWorldPosition(pos);
    if (pos.y < -10) return; // parked
    ray.origin = { x: pos.x, y: pos.y, z: pos.z };
    const hit = world.castRayAndGetNormal(ray, SHADOW_REACH, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS, SHADOW_RAY_GROUPS);
    if (!hit) return;
    const height = Math.max(0, hit.timeOfImpact - radius);
    normal.set(hit.normal.x, hit.normal.y, hit.normal.z);
    if (normal.y < 0.2) return; // a wall face: no sensible spot to show
    m.visible = true;
    m.position.set(pos.x, pos.y - hit.timeOfImpact, pos.z).addScaledVector(normal, 0.006);
    m.quaternion.setFromUnitVectors(UP, normal);
    // Crisp and dark close to the ground; a little wider and lighter the higher it flies.
    m.scale.setScalar(radius * (1.35 + Math.min(height, 4) * 0.08));
    mat.opacity = 0.55 * Math.max(0.45, 1 - height / 5);
  });
  return (
    <mesh ref={mesh} material={mat} visible={false} renderOrder={1}>
      <circleGeometry args={[1, 20]} />
    </mesh>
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
    () => new THREE.MeshBasicMaterial({ color: "#bfefff", transparent: true, opacity: 0.6, depthWrite: false }),
    [],
  );
  const iceEdge = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffffff", wireframe: true, transparent: true, opacity: 0.8 }),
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
        <group>
          <mesh material={iceMat} rotation={[0.3, 0.5, 0.1]} position={[0, radius * 0.6, 0]}>
            <boxGeometry args={[radius * 4.6, radius * 4.6, radius * 4.6]} />
          </mesh>
          <mesh material={iceEdge} rotation={[0.3, 0.5, 0.1]} position={[0, radius * 0.6, 0]}>
            <boxGeometry args={[radius * 4.7, radius * 4.7, radius * 4.7]} />
          </mesh>
          {/* icicles / frost shards */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} material={iceMat} position={[Math.cos(i) * radius * 2.6, radius * 2.9, Math.sin(i) * radius * 2.6]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[radius * 0.5, radius * 1.8, 5]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function onKnock(speed: number) {
  if (speed < 0.3) return;
  play("knock", speed / 8);
  if (speed > 4) buzz(10);
}

/**
 * Turn referee: keeps `gameRefs.ball` pointing at the current player's ball,
 * provides `shoot`, and ends the turn once every ball has settled.
 */
export function TurnReferee() {
  const { world, rapier } = useRapier();
  /** Is the ball rolling on solid ground (not in the air, nor on a ferry or a turning gear)? */
  const onGround = (b: RapierRigidBody, radius: number) => {
    const ray = new rapier.Ray(b.translation(), { x: 0, y: -1, z: 0 });
    // (Straight down to a slope is a little further than the radius.)
    const hit = world.castRay(ray, radius * 1.2 + 0.03, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS, SHADOW_RAY_GROUPS);
    return !!hit && !hit.collider.parent()?.isKinematic();
  };
  const quiet = useRef(0);
  useEffect(() => {
    gameRefs.shoot = shootCurrent;
    return () => {
      gameRefs.shoot = null;
    };
  }, []);

  useBeforePhysicsStep(() => {
    if (watching(useGame.getState())) {
      follow();
      const s = useGame.getState();
      gameRefs.ball = gameRefs.balls.get(s.current)?.body ?? null;
      if (s.phase !== "menu") stepTrails(PHYSICS_STEP, onGround);
      quiet.current = 0;
      return;
    }
    gameRefs.physTime += PHYSICS_STEP;
    drive();
    // Livelier ball-on-ball knocks.
    const all: { body: RapierRigidBody; radius: number }[] = [];
    for (const rt of gameRefs.balls.values()) if (rt.body && rt.body.isEnabled()) all.push({ body: rt.body, radius: rt.radius });
    if (all.length > 1) ballCollisions(all, PHYSICS_STEP, undefined, onKnock);
    const g = useGame.getState();
    gameRefs.ball = gameRefs.balls.get(g.current)?.body ?? null;
    // Fire and glue trails: lay new patches, scorch / stick anyone who rolls into one.
    if (g.phase !== "menu") stepTrails(PHYSICS_STEP, onGround);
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
    if (quiet.current > (celebrating ? (g.lastHoled?.strokes === 1 ? 4 : 1.8) : 0.35)) {
      quiet.current = 0;
      g.endTurn();
    }
  });
  return null;
}
