"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame, type Phase } from "./store";
import { ballInCart, gameRefs } from "./refs";
import { courseBelow, inCupHole } from "./ballRules";
import { BALL_RADIUS, CUP_RADIUS } from "./constants";
import { replayFocus } from "./Replay";
import { underSky } from "./holes/hotel/plan";
import type { HoleDef } from "./holes/types";
import { play, shake } from "./sfx";
import { chuteExit } from "./pub/rules";
import { MeshList } from "./sightlines";
import { flyoverRoute, type FlyRoute } from "./flyover";

type Orbit = (THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; update: () => void }) | null;

function holeBounds(hole: HoleDef) {
  const box = new THREE.Box3();
  for (const p of hole.pieces) {
    if (p.kind === "floor") {
      const [x, y, z] = p.center;
      box.expandByPoint(new THREE.Vector3(x - p.size[0] / 2, y, z - p.size[1] / 2));
      box.expandByPoint(new THREE.Vector3(x + p.size[0] / 2, y, z + p.size[1] / 2));
    } else if (p.kind === "strip" || p.kind === "stairs") {
      box.expandByPoint(new THREE.Vector3(...p.from));
      box.expandByPoint(new THREE.Vector3(...p.to));
    } else if (p.kind === "path") {
      for (const q of p.points) box.expandByPoint(new THREE.Vector3(...q));
    }
  }
  return box;
}

// Behind-the-golfer framing, like the original: low, behind the ball, looking down the line.
const BEHIND = 5.6;
const HEIGHT = 2.5;
const LOOK_AHEAD = 1.4;
/** Fallback poses when a wall is in the way: closer in and higher up, same heading. */
const POSES: [number, number][] = [
  [BEHIND, HEIGHT],
  [4.6, 3.0],
  [3.6, 3.5],
  [2.7, 3.9],
  [1.9, 4.3],
  [1.2, 4.8],
];

/** Does this object block the view? (Ignores glass, smoke, the golfer and small props.) */
function solid(o: THREE.Object3D) {
  const m = o as THREE.Mesh;
  if (!m.isMesh || !m.geometry) return false;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  if (mats.every((x) => x.transparent && x.opacity < 0.8)) return false;
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
  const s = m.getWorldScale(new THREE.Vector3());
  if ((m.geometry.boundingSphere?.radius ?? 0) * Math.max(s.x, s.y, s.z) < 0.3) return false;
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    if (!p.visible || p.userData.noCam) return false;
  }
  return true;
}

/** The group tagged as swinging about (`userData.flyThrough`) that this mesh is part of: the flyover sees through it rather than ducking under it (it may have moved by then). */
function flyThrough(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.flyThrough) return p;
  return null;
}

/**
 * Default view for a new shot: towards the cup (or the hole's intended line),
 * but turned a little off it so the camera never lines the shot up for you.
 * Fixed for the turn (the same turn always gets the same offset).
 */
function offsetLook(dx: number, dz: number, turnId: number, player: number) {
  let seed = (turnId * 7919 + player * 104729 + 13) % 2147483647;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  rnd();
  const deg = 7 + rnd() * 11; // 7° – 18°
  const a = ((rnd() < 0.5 ? -1 : 1) * deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [dx * c - dz * s, dx * s + dz * c] as const;
}

/**
 * The flyover: how high above the route and how far behind the point it's over
 * (m), and how far ahead it looks. Outdoors, a bird's-eye view; inside the pub,
 * where the furniture and the regulars tower over the course, low along it.
 */
const FLY_HIGH = { height: 9.5, back: 6 };
const FLY_LOW = { height: 3.2, back: 5 };
const FLY_AHEAD = 2.2;
/** (At the hotel, number 5 ends up indoors.) */
const flyHeight = (hole: HoleDef) => ((hole.course === "hotel" && (!underSky(hole.number) || hole.number === 5)) || (hole.course === "pub" && !hole.outdoors) || hole.setting === "manor" ? FLY_LOW : FLY_HIGH);
/** Its pace: a moment to get going, then this many m/s on average. */
const FLY_SPEED = 5.5;
const FLY_START = 1.4;
/** How long it stays on the pin first, close in. */
const FLY_PIN = 0.9;
const FLY_CLOSE = 0.45;
const flyClose = (hole: HoleDef) => hole.flyClose ?? FLY_CLOSE;
/** From this far out (m of route), it settles in behind the ball. */
const FLY_SETTLE = 8;

/** How far in to pull the flyover camera (its height and distance behind together) when the full height is blocked: the first that's clear. */
const FLY_SCALES = [1, 0.8, 0.62, 0.48, 0.36, 0.26];

/**
 * Where the camera is and what it looks at, `s` metres along a flyover route,
 * pulled in by `scale` (1: the full height).
 */
function flyPose(r: FlyRoute, h: { height: number; back: number }, s: number, cam: THREE.Vector3, target: THREE.Vector3, scale = 1) {
  const a = r.at(s - 3);
  const b = r.at(s + 3);
  let dx = b.x - a.x;
  let dz = b.z - a.z;
  const l = Math.hypot(dx, dz);
  if (l < 1e-3) {
    // A route too short to have a heading: look up the hole from the tee side.
    const e = r.at(r.length);
    const t = r.at(0);
    dx = e.x - t.x;
    dz = e.z - t.z;
  }
  const n = Math.hypot(dx, dz) || 1;
  r.at(s, cam);
  cam.x -= (dx / n) * h.back * scale;
  cam.z -= (dz / n) * h.back * scale;
  cam.y += h.height * scale;
  // Coming down a hill it's back over higher ground: clear of that, too.
  cam.y = Math.max(cam.y, r.at(s - h.back * scale, target).y + h.height * scale * 0.8);
  r.at(s + FLY_AHEAD, target);
}

/** The point the flyover is over right now (or null): SeeThrough fades whatever stands between it and the camera. */
let flyFocus: THREE.Vector3 | null = null;
export const flyoverFocus = () => flyFocus;

/**
 * Following a rolling ball. It swings round behind the ball's direction of travel
 * (slowly, and only once it's been going a moment, so short putts don't spin the
 * view), looks ahead of it and pulls back as it speeds up, and near the cup frames
 * the ball and the cup together, looking along the line between them.
 */
const FOLLOW = {
  /** Seconds of rolling before it starts to swing round, and how fast it turns (per second, at speed). */
  swingAfter: 0.5,
  swingRate: 1.1,
  /** Speeds (m/s) below which it doesn't swing, and at which it swings at full rate. */
  swingMin: 0.6,
  swingFull: 2.5,
  /** Look ahead along the ball's travel: this many seconds of it, up to this far (m). */
  leadTime: 0.35,
  leadMax: 2.2,
  /** Pull back with speed: this much farther and higher per m/s, up to these limits (m). */
  backPerSpeed: 0.45,
  backMax: 3.5,
  upPerSpeed: 0.3,
  upMax: 2.2,
  /** Near the cup (within this, m, and no faster than this, m/s): frame the ball and the cup. */
  cupNear: 4.5,
  cupSpeed: 4.5,
};

/**
 * Special shots while the ball rolls. A jump or a launch (a kicker, a jump pad,
 * the giant gun, a powder keg, a horse's kick) is watched side-on; a ride (a
 * minecart, the barmaid's tray, the yard of ale) from high up behind; and a ball
 * heading into the cup at speed in slow motion, from down low beside the cup.
 */
const SHOTS = {
  /** Off the ground by this much (m) counts as a jump; back down to this, landed. */
  jumpUp: 0.35,
  jumpDown: 0.12,
  /** How long after landing (s) the side-on view holds. */
  jumpHold: 0.45,
  /** Side-on: this far out to the side, plus this much per m/s, up to this (m). */
  jumpSide: 3.2,
  jumpSidePerSpeed: 0.45,
  jumpSideMax: 8,
  /** Rides: this far behind and this high above the ball (m), held this long (s) after. */
  rideBack: 6,
  rideUp: 4.2,
  /** The same in the yard of ale: closer in, to see the ball through the glass. */
  glassBack: 3,
  glassUp: 1.5,
  rideHold: 0.7,
  /** Into the cup: no slower than this (m/s), from as far as it rolls in this long (s), between these (m). */
  cupSpeed: 0.7,
  cupLead: 0.28,
  cupFrom: [0.35, 1.1] as const,
  /** The longest it stays in slow motion (s, real time), and how long the close-up holds after. */
  slowFor: 1.9,
  cupHold: 1,
};

type Shot =
  | { kind: "jump"; dx: number; dz: number; side: number; t: number; landed: number }
  | { kind: "ride"; t: number; off: number }
  | { kind: "cup"; dx: number; dz: number; side: number; t: number; slow: boolean; closest: number; after: number; holed: number };

/**
 * The celebration: once the player's ball drops, the golfer pops up behind the
 * cup facing the camera. Frame all of them (they're about 3 m tall, in scale with
 * the ball): pull back along the same bearing
 * (so they still face it) to this far, this high, looking at their middle.
 */
const CELEBRATE = { dist: 6.3, up: 2.2, look: 1 };
/** If something solid's in the way: how far back and how high to try, and how far round the cup (radians), in this order. */
const CELEBRATE_POSES = [[6.3, 2.2], [5.4, 3.1], [4.4, 3.4], [3.4, 3.2], [2.8, 4.2]];
const CELEBRATE_TURNS = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI];

/** The angle from a to b, the short way round (rad). */
const angleTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const smoothstep = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** How long after the player last touched the camera we leave it alone at the start of a turn. */
const HANDS_OFF = 1.2;

/**
 * Camera director:
 * - flyover (a new hole): starts close in on the pin and draws back along the hole's
 *   route, looking up the hole all the way, until it settles behind the ball.
 * - "intro": starts high over the hole, then swoops down behind the ball.
 * - playing the same hole again: straight to behind the ball on the tee.
 * - "frame": glides behind the ball, facing the cup, ready for the next shot.
 * - "track": keeps the ball centred, preserving however the player orbited.
 * Touching the screen to orbit cancels any automatic move.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as Orbit;
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const mode = useRef<"intro" | "frame" | "track">("intro");
  const introTimer = useRef(0);
  const prevPhase = useRef<Phase>("ready");
  const savedOffset = useRef<THREE.Vector3 | null>(null);
  /** The ball return being watched, and until when (physics time: a little after the ball drops out). */
  const chuteCam = useRef<{ piece: Parameters<typeof chuteExit>[0]; until: number } | null>(null);
  /** The flyover in progress, and for how long. */
  const fly = useRef<{ state: "off" | "flying"; t: number; smooth?: number; wait?: number }>({ state: "off", t: 0 });
  /** The flyover's pull-in (see FLY_SCALES): as it is now, and the clear one found for each metre of the route. */
  const flyScale = useRef({ now: 1, at: new Map<number, number>(), hole: null as HoleDef | null });

  const overviewPose = useMemo(() => {
    const box = holeBounds(hole);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const h = Math.max(size.x, size.z) * 1.05 + 4;
    return { target: center, position: center.clone().add(new THREE.Vector3(0, h, h * 0.35)) };
  }, [hole]);

  /** Same hole again: cut to behind the ball once it's back on the tee (seconds left to wait for it; 0: not cutting). */
  const cut = useRef(0);
  const lastStart = useRef<{ hole: HoleDef; resetId: number } | null>(null);

  // New hole: start on the pin for a flyover, or from the overview, and swoop in.
  // The same hole again: no view from above, straight back to the tee.
  useEffect(() => {
    if (!controls) return;
    const last = lastStart.current;
    lastStart.current = { hole, resetId };
    cut.current = 0;
    const g = useGame.getState();
    if (!g.flyover && g.phase !== "menu" && last?.hole === hole && last.resetId !== resetId) {
      fly.current = { state: "off", t: 0 };
      mode.current = "frame";
      savedOffset.current = null;
      cut.current = 0.5;
      return;
    }
    if (useGame.getState().flyover) {
      const r = flyoverRoute(hole);
      flyPose(r, flyHeight(hole), r.length, camera.position, controls.target, flyClose(hole));
      fly.current = { state: "flying", t: 0 };
      flyScale.current.now = flyClose(hole);
    } else {
      camera.position.copy(overviewPose.position);
      controls.target.copy(overviewPose.target);
      fly.current = { state: "off", t: 0 };
    }
    controls.update();
    mode.current = "intro";
    introTimer.current = 0;
    savedOffset.current = null;
  }, [controls, camera, hole, overviewPose, resetId]);

  // Player grabbed the camera: stop any automatic move (and remember they did,
  // so a turn that starts while they're turning it doesn't snap it back).
  const touch = useRef({ down: false, last: -Infinity });
  useEffect(() => {
    const c = controls as unknown as (THREE.EventDispatcher<{ start: object; end: object }> & { target: THREE.Vector3 }) | null;
    if (!c) return;
    const start = () => {
      if (mode.current !== "track") mode.current = "track";
      touch.current = { down: true, last: performance.now() / 1000 };
    };
    const end = () => {
      touch.current = { down: false, last: performance.now() / 1000 };
    };
    c.addEventListener("start", start);
    c.addEventListener("end", end);
    return () => {
      c.removeEventListener("start", start);
      c.removeEventListener("end", end);
    };
  }, [controls]);
  const handsOn = () => touch.current.down || performance.now() / 1000 - touch.current.last < HANDS_OFF;
  const wasReplaying = useRef(false);
  const menuAngle = useRef(0.6);
  const inMenu = useRef(false);
  const menuHole = useRef<HoleDef | null>(null);

  const ballPos = useMemo(() => new THREE.Vector3(), []);
  const delta = useMemo(() => new THREE.Vector3(), []);
  const goalCam = useMemo(() => new THREE.Vector3(), []);
  const goalTarget = useMemo(() => new THREE.Vector3(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  /**
   * Following the rolling ball: how long it's rolled, where it was last frame, its
   * smoothed velocity, the camera's distance and height when the putt began (the
   * player's own zoom, which the speed pull-back is added to), and how much the
   * cup framing has taken over (0–1).
   */
  const follow = useRef({ turn: -1, seen: 0, t: 0, prev: new THREE.Vector3(), vel: new THREE.Vector3(), dist: 0, height: 0, cup: 0, ground: 0 });
  /** The celebration being framed: which drop, the bearing from the cup, and the camera's height and distance. */
  const celebrate = useRef({ id: -1, bx: 0, bz: 1, up: CELEBRATE.up, dist: CELEBRATE.dist });
  /** The special shot playing, if any (see SHOTS). */
  const shot = useRef<Shot | null>(null);
  const scene = useThree((s) => s.scene);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const plan = useRef<{ key: string; pose: number }>({ key: "", pose: 0 });

  /** Is there anything solid on the line between the ball and a camera spot? */
  const solids = useMemo(() => new MeshList(solid, 2), []);
  const blocked = (from: THREE.Vector3, to: THREE.Vector3, flying = false) => {
    const dir = to.clone().sub(from);
    const len = dir.length();
    raycaster.set(from, dir.divideScalar(len));
    raycaster.near = 0.25;
    raycaster.far = len + 0.3;
    return raycaster.intersectObjects(solids.get(scene, hole, performance.now() / 1000), false).some((h) => solid(h.object) && !(flying && flyThrough(h.object)));
  };

  /**
   * Plays a special shot (see SHOTS) if the ball is jumping, riding or heading
   * into the cup: moves the camera and returns true, or returns false to leave
   * it to the ordinary follow.
   */
  const specialShot = (g: ReturnType<typeof useGame.getState>, fo: typeof follow.current, speed: number, dt: number, off: THREE.Vector3) => {
    const rt = gameRefs.balls.get(g.current);
    if (!rt || !controls) return false;
    const vx = speed > 1e-3 ? fo.vel.x / speed : 0;
    const vz = speed > 1e-3 ? fo.vel.z / speed : 0;
    // Which side of the ball's line the camera's on now (+1 left, -1 right), to stay on that side.
    const sideNow = (dx: number, dz: number) => (off.x * -dz + off.z * dx >= 0 ? 1 : -1);
    let sh = shot.current;

    // --- What's happening? ---
    const hauntArc = rt.haunt?.script.legs[rt.haunt.leg]?.arc;
    const riding = !!rt.tube || (!!rt.haunt && !hauntArc) || !!rt.pour || ballInCart(g.current);
    const ground = courseBelow(hole, ballPos.x, ballPos.z, ballPos.y + 0.05);
    if (ground !== null && ballPos.y - BALL_RADIUS - ground < SHOTS.jumpUp) fo.ground = ground;
    const up = ballPos.y - BALL_RADIUS - (ground ?? fo.ground);
    const flying = (rt.cannon && rt.cannon.t >= 0) || !!hauntArc || (!riding && fo.t > 0.1 && up > SHOTS.jumpUp);
    const cx = hole.cup[0] - ballPos.x;
    const cz = hole.cup[2] - ballPos.z;
    const cupD = Math.hypot(cx, cz);

    if (riding && sh?.kind !== "ride") {
      sh = shot.current = { kind: "ride", t: 0, off: 0 };
    } else if (flying && sh?.kind !== "jump" && sh?.kind !== "ride") {
      const dx = speed > 0.3 ? vx : -off.x / (Math.hypot(off.x, off.z) || 1);
      const dz = speed > 0.3 ? vz : -off.z / (Math.hypot(off.x, off.z) || 1);
      sh = shot.current = { kind: "jump", dx, dz, side: sideNow(dx, dz), t: 0, landed: 0 };
      // The side with a clear view of the ball.
      goalCam.set(ballPos.x - dz * sh.side * SHOTS.jumpSide, ballPos.y + 1, ballPos.z + dx * sh.side * SHOTS.jumpSide);
      if (blocked(ballPos, goalCam)) sh.side = -sh.side;
    } else if (!sh && speed > SHOTS.cupSpeed && Math.abs(hole.cup[1] - ballPos.y) < 0.25) {
      // Heading for the cup: close, coming in, and its line passes over the hole.
      const toward = (vx * cx + vz * cz) / (cupD || 1);
      const miss = Math.abs(vx * cz - vz * cx);
      const from = Math.min(SHOTS.cupFrom[1], Math.max(SHOTS.cupFrom[0], speed * SHOTS.cupLead));
      if (cupD < from && cupD > CUP_RADIUS && toward > 0.6 && miss < CUP_RADIUS + BALL_RADIUS * 2) {
        sh = shot.current = { kind: "cup", dx: vx, dz: vz, side: sideNow(vx, vz), t: 0, slow: true, closest: cupD, after: 0, holed: 0 };
        const cup = new THREE.Vector3(hole.cup[0], hole.cup[1] + 0.1, hole.cup[2]);
        goalCam.set(cup.x - vz * sh.side * 1, cup.y + 0.25, cup.z + vx * sh.side * 1);
        if (blocked(cup, goalCam)) sh.side = -sh.side;
        g.setSlowMo(true);
      }
    }
    if (!sh) return false;
    sh.t += dt;

    // --- Is it over? ---
    if (sh.kind === "ride") {
      sh.off = riding ? 0 : sh.off + dt;
      if (sh.off > SHOTS.rideHold) sh = shot.current = null;
    } else if (sh.kind === "jump") {
      sh.landed = flying || up > SHOTS.jumpDown ? 0 : sh.landed + dt;
      if (sh.landed > SHOTS.jumpHold || sh.t > 6) sh = shot.current = null;
    } else {
      // Once it's dropped it's parked out of sight: stay on the cup, and back to full speed after a moment.
      const holed = !!g.balls[g.current]?.holed;
      if (holed) sh.holed += dt;
      else sh.closest = Math.min(sh.closest, cupD);
      if (sh.slow && (sh.holed > 0.35 || sh.t > SHOTS.slowFor || (!holed && cupD > CUP_RADIUS + 0.3 && sh.closest < cupD - 0.1) || (!holed && speed < 0.05))) {
        sh.slow = false;
        g.setSlowMo(false);
        // Over the hole and well out again: a lip-out. (One still hanging on the edge is on its way in.)
        if (!holed && cupD > CUP_RADIUS + BALL_RADIUS * 1.2) {
          g.showToast(sh.closest < CUP_RADIUS + BALL_RADIUS * 0.5 ? "Lipped out!" : "So close!", "event");
          play("gasp");
        }
      }
      if (!sh.slow) {
        sh.after += dt;
        if (sh.after > SHOTS.cupHold) sh = shot.current = null;
      }
    }
    if (!sh || handsOn()) return false;

    // --- Where to look from ---
    let rate = 4;
    const view = rt.haunt?.script.legs[rt.haunt.leg]?.view;
    if (view) {
      goalTarget.set(...view.look);
      goalCam.set(...view.from);
      if (view.along) {
        goalTarget.add(ballPos);
        goalCam.add(ballPos);
      }
      rate = view.along ? 9 : 5;
    } else if (sh.kind === "ride") {
      // High up behind, swinging round behind the way it's going.
      let yaw = Math.atan2(off.x, off.z);
      if (speed > 0.3) yaw += angleTo(yaw, Math.atan2(-vx, -vz)) * (1 - Math.exp(-dt * 1.4));
      goalTarget.set(ballPos.x + vx * 1.5, ballPos.y, ballPos.z + vz * 1.5);
      const [back, up] = hole.pieces.some((p) => p.kind === "tube") ? [SHOTS.glassBack, SHOTS.glassUp] : [SHOTS.rideBack, SHOTS.rideUp];
      goalCam.set(ballPos.x + Math.sin(yaw) * back, ballPos.y + up, ballPos.z + Math.cos(yaw) * back);
      rate = back < SHOTS.rideBack ? 4 : 2.5;
    } else if (sh.kind === "jump") {
      // Side-on to the line it took off along, far enough out to see the arc.
      const v3 = Math.hypot(fo.vel.x, fo.vel.y, fo.vel.z);
      const d = Math.min(SHOTS.jumpSideMax, SHOTS.jumpSide + v3 * SHOTS.jumpSidePerSpeed);
      goalTarget.set(ballPos.x + sh.dx * 0.8, ballPos.y, ballPos.z + sh.dz * 0.8);
      goalCam.set(goalTarget.x - sh.dz * sh.side * d - sh.dx * d * 0.25, ballPos.y + 0.8 + d * 0.15, goalTarget.z + sh.dx * sh.side * d - sh.dz * d * 0.25);
    } else {
      // Low beside the cup, square on to the ball's line; then on to the ball as it rolls away.
      const k = sh.slow || sh.holed > 0 ? 0 : Math.min(1, sh.after / 0.6);
      goalTarget.set(hole.cup[0] + (ballPos.x - hole.cup[0]) * k, hole.cup[1] + 0.05, hole.cup[2] + (ballPos.z - hole.cup[2]) * k);
      goalCam.set(hole.cup[0] - sh.dz * sh.side * 1 - sh.dx * 0.25, hole.cup[1] + 0.32, hole.cup[2] + sh.dx * sh.side * 1 - sh.dz * 0.25);
      rate = 6;
    }
    const k = 1 - Math.exp(-dt * rate);
    controls.target.lerp(goalTarget, k);
    camera.position.lerp(goalCam, k);
    return true;
  };

  // Testing aid: ?freecam=x,y,z,tx,ty,tz pins the camera (and window.__freecam, the same six numbers and optionally a field of view, moves it).
  const freecam = useMemo(() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search).get("freecam");
    const v = q?.split(",").map(Number);
    return v && v.length === 6 && v.every(Number.isFinite) ? v : null;
  }, []);

  /** Where the camera goes for the next shot (goalCam, goalTarget): behind the ball at `ballPos`, looking up the hole. */
  const behindBall = (g: ReturnType<typeof useGame.getState>) => {
    // First shot looks down the hole's intended line; after that, at the cup.
    const look = (g.balls[g.current]?.strokes ?? 0) === 0 && hole.teeAim ? hole.teeAim : hole.cup;
    let dx = look[0] - ballPos.x;
    let dz = look[2] - ballPos.z;
    const l = Math.hypot(dx, dz) || 1;
    [dx, dz] = offsetLook(dx / l, dz / l, g.turnId, g.current);
    goalTarget.set(ballPos.x + dx * LOOK_AHEAD, ballPos.y + 0.9, ballPos.z + dz * LOOK_AHEAD);
    // Keep a wall from filling the screen: move in closer and higher until the ball is in view.
    const key = `${ballPos.x.toFixed(1)},${ballPos.y.toFixed(1)},${ballPos.z.toFixed(1)},${look[0]},${look[2]}`;
    if (plan.current.key !== key) {
      const eye = ballPos.clone().add(new THREE.Vector3(0, 0.12, 0));
      let pick = POSES.length - 1;
      for (let i = 0; i < POSES.length; i++) {
        const [d, h] = POSES[i];
        const spot = new THREE.Vector3(ballPos.x - dx * d, ballPos.y + h, ballPos.z - dz * d);
        if (!blocked(eye, spot)) {
          pick = i;
          break;
        }
      }
      plan.current = { key, pose: pick };
    }
    const [dist, height] = POSES[plan.current.pose];
    goalCam.set(ballPos.x - dx * dist, ballPos.y + height, ballPos.z - dz * dist);
  };

  useFrame((_, dtRaw) => {
    if (!controls) return;
    const fc = (window as unknown as { __freecam?: number[] }).__freecam ?? freecam;
    if (fc) {
      camera.position.set(fc[0], fc[1], fc[2]);
      controls.target.set(fc[3], fc[4], fc[5]);
      controls.update();
      const pc = camera as THREE.PerspectiveCamera;
      if (fc[6] && pc.fov !== fc[6]) {
        pc.fov = fc[6];
        pc.updateProjectionMatrix();
      }
      return;
    }
    const dt = Math.min(dtRaw, 1 / 20);
    const g = useGame.getState();

    // Menu backdrop: drift slowly round the hole, framed to the right of the menu.
    const cam = camera as THREE.PerspectiveCamera;
    if (g.phase === "menu") {
      menuAngle.current += dt * 0.09;
      const box = holeBounds(hole);
      const c = box.getCenter(new THREE.Vector3());
      const sz = box.getSize(new THREE.Vector3());
      const r = Math.max(sz.x, sz.z) * 0.62 + 6;
      const a = menuAngle.current;
      goalCam.set(c.x + Math.sin(a) * r, c.y + r * 0.62, c.z + Math.cos(a) * r);
      goalTarget.set(c.x, c.y, c.z);
      if (!inMenu.current || menuHole.current !== hole) {
        menuHole.current = hole;
        camera.position.copy(goalCam);
        controls.target.copy(goalTarget);
      } else {
        const k = 1 - Math.exp(-dt * 1.5);
        camera.position.lerp(goalCam, k);
        controls.target.lerp(goalTarget, k);
      }
      inMenu.current = true;
      // Wide screens: the menu sits on the left, so push the view's centre right.
      const wide = size.width / size.height > 1.2;
      if (wide) cam.setViewOffset(size.width, size.height, -size.width * 0.24, 0, size.width, size.height);
      else if (cam.view?.enabled) cam.clearViewOffset();
      controls.update();
      return;
    }
    if (inMenu.current) {
      inMenu.current = false;
      if (cam.view?.enabled) cam.clearViewOffset();
    }

    // The flyover: a moment on the pin, then back along the route to the tee and down
    // behind the ball. Skipped (the flag cleared early): straight down to the ball.
    if (g.flyover && fly.current.state === "off") {
      fly.current = { state: "flying", t: 0 };
      flyScale.current.now = flyClose(hole);
    }
    if (!g.flyover && fly.current.state !== "off") {
      fly.current.state = "off";
      flyFocus = null;
      mode.current = "frame";
    }
    if (fly.current.state !== "off") {
      const f = fly.current;
      // Hold still while the hole is still loading (long frames): start once a few
      // frames in a row come smoothly, so the start isn't missed or misjudged.
      // (A slow device may never manage that: it doesn't wait for ever.)
      f.smooth = dtRaw < 0.1 ? (f.smooth ?? 0) + 1 : 0;
      f.wait = (f.wait ?? 0) + Math.min(dtRaw, 0.25);
      if (f.t > 0 || f.smooth >= 6 || f.wait > 2.5) f.t += dt;
      prevPhase.current = g.phase;
      const r = flyoverRoute(hole);
      const T = FLY_START + r.length / FLY_SPEED;
      const along = r.length * (1 - smoothstep((f.t - FLY_PIN) / T));
      // Pull in under anything in the way (a pub's giant tables and regulars): the
      // first pull-in that sees the route clearly, looking a metre or two ahead.
      const fs = flyScale.current;
      if (fs.hole !== hole || f.t === 0) {
        fs.hole = hole;
        fs.at.clear();
      }
      const clearAt = (m: number) => {
        let c = fs.at.get(m);
        if (c === undefined) {
          const eye = r.at(m).add(new THREE.Vector3(0, 0.3, 0));
          c = FLY_SCALES[FLY_SCALES.length - 1];
          for (const k of FLY_SCALES) {
            flyPose(r, flyHeight(hole), m, goalCam, goalTarget, k);
            if (!blocked(eye, goalCam, true)) {
              c = k;
              break;
            }
          }
          fs.at.set(m, c);
        }
        return c;
      };
      const m = Math.round(along);
      const want = Math.min(clearAt(m), clearAt(Math.max(0, m - 1)), clearAt(Math.max(0, m - 2)));
      // Down quickly, back up slowly.
      fs.now += (want - fs.now) * (1 - Math.exp(-dt * (want < fs.now ? 4 : 1.1)));
      flyPose(r, flyHeight(hole), along, goalCam, goalTarget, fs.now);
      const settle = smoothstep(1 - along / Math.min(FLY_SETTLE, r.length * 0.6));
      if (settle > 0) {
        const [c, l] = [goalCam.clone(), goalTarget.clone()];
        ballPos.set(hole.tee[0], hole.tee[1] + BALL_RADIUS, hole.tee[2]);
        behindBall(g);
        goalCam.lerpVectors(c, goalCam, settle);
        goalTarget.lerpVectors(l, goalTarget, settle);
        // Up and over the golfer's head on the way.
        goalCam.y += Math.sin(settle * Math.PI) * 1.3;
      }
      flyFocus = r.at(along, flyFocus ?? new THREE.Vector3());
      const k = 1 - Math.exp(-dt * 5);
      camera.position.lerp(goalCam, k);
      controls.target.lerp(goalTarget, k);
      if (f.t > FLY_PIN + T + 0.2) {
        fly.current.state = "off";
        flyFocus = null;
        mode.current = "frame";
        g.endFlyover();
      }
      controls.update();
      return;
    }

    // Phase changes drive the camera — unless the player is already turning it.
    if (g.phase !== prevPhase.current) {
      if ((g.phase === "ready" || g.phase === "handover") && prevPhase.current !== "aiming" && !handsOn()) mode.current = "frame";
      if (g.phase === "rolling") mode.current = "track";
      prevPhase.current = g.phase;
    }

    // Replay: follow the shooter's replay ball; the player can look around freely.
    if (g.replaying) {
      const f = replayFocus();
      if (f) {
        ballPos.set(f.x, Math.max(f.y, -0.2), f.z);
        if (!wasReplaying.current) {
          // Jump to the start of the shot, keeping the current viewing angle.
          delta.copy(ballPos).sub(controls.target);
          controls.target.add(delta);
          camera.position.add(delta);
        } else {
          delta.copy(ballPos).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 6));
          controls.target.add(delta);
          camera.position.add(delta);
        }
      }
      wasReplaying.current = true;
      mode.current = "track";
      controls.update();
      return;
    }
    if (wasReplaying.current) {
      wasReplaying.current = false;
      mode.current = "frame";
    }

    if (g.overview) {
      if (!savedOffset.current) savedOffset.current = camera.position.clone().sub(controls.target);
      const k = 1 - Math.exp(-dt * 4);
      controls.target.lerp(overviewPose.target, k);
      camera.position.lerp(overviewPose.position, k);
      controls.update();
      return;
    }
    if (savedOffset.current) {
      // Back from the overview: re-frame behind the ball.
      savedOffset.current = null;
      mode.current = "frame";
    }

    // The current player's ball has dropped: frame the golfer celebrating at the cup
    // (the ball itself is parked out of sight, so there's nothing else to follow).
    const lh = g.lastHoled;
    if (lh && lh.player === g.current && g.balls[g.current]?.holed && g.phase !== "ready" && g.phase !== "aiming") {
      shot.current = null;
      (window as unknown as { __camShot?: string }).__camShot = "";
      if (g.slowMo) g.setSlowMo(false);
      if (!handsOn()) {
        const cup = new THREE.Vector3(hole.cup[0], hole.cup[1], hole.cup[2]);
        if (celebrate.current.id !== lh.id) {
          // Keep the bearing the camera has now; the golfer turns to face it.
          let bx = camera.position.x - cup.x;
          let bz = camera.position.z - cup.z;
          const l = Math.hypot(bx, bz);
          if (l < 0.3) {
            camera.getWorldDirection(fwd);
            bx = -fwd.x;
            bz = -fwd.z;
          }
          const n = Math.hypot(bx, bz) || 1;
          celebrate.current = { id: lh.id, bx: bx / n, bz: bz / n, up: CELEBRATE.up, dist: CELEBRATE.dist };
          // Something solid in the way: look from another side, or from higher up and closer.
          const chest = cup.clone().setY(cup.y + CELEBRATE.look);
          const c = celebrate.current;
          search: for (const [dist, up] of CELEBRATE_POSES) {
            for (const turn of CELEBRATE_TURNS) {
              const [s, k] = [Math.sin(turn), Math.cos(turn)];
              c.bx = (bx * k + bz * s) / n;
              c.bz = (bz * k - bx * s) / n;
              c.dist = dist;
              c.up = up;
              goalCam.set(cup.x + c.bx * dist, cup.y + up, cup.z + c.bz * dist);
              if (!blocked(chest, goalCam)) break search;
            }
          }
          // A wall between here and there? Cut to it, rather than flying through.
          if (blocked(goalCam, camera.position)) {
            camera.position.copy(goalCam);
            controls.target.set(cup.x, cup.y + CELEBRATE.look, cup.z);
          }
        }
        const c = celebrate.current;
        goalTarget.set(cup.x, cup.y + CELEBRATE.look, cup.z);
        goalCam.set(cup.x + c.bx * c.dist, cup.y + c.up, cup.z + c.bz * c.dist);
        const k = 1 - Math.exp(-dt * 3);
        controls.target.lerp(goalTarget, k);
        camera.position.lerp(goalCam, k);
      }
      controls.update();
      return;
    }

    const b = gameRefs.ball;
    if (!b || !b.isEnabled()) return;
    const t = b.translation();
    ballPos.set(t.x, Math.max(t.y, -0.2), t.z);

    if (mode.current === "intro") {
      introTimer.current += dt;
      if (introTimer.current > 1.1) mode.current = "frame";
      controls.update();
      return;
    }

    if (cut.current > 0 && Math.hypot(ballPos.x - hole.tee[0], ballPos.z - hole.tee[2]) > 1.5) {
      // Hold the view still until the ball has been put back on the tee.
      cut.current -= dt;
      return;
    }

    if (mode.current === "frame") {
      behindBall(g);
      const k = cut.current > 0 ? 1 : 1 - Math.exp(-dt * 2.6);
      cut.current = 0;
      controls.target.lerp(goalTarget, k);
      camera.position.lerp(goalCam, k);
      if (camera.position.distanceTo(goalCam) < 0.05 && controls.target.distanceTo(goalTarget) < 0.05) {
        mode.current = "track";
      }
      controls.update();
      return;
    }

    // Track: chase the ball smoothly, keeping the player's chosen angle.
    const riding = g.phase === "rolling" ? gameRefs.balls.get(g.current)?.chute : undefined;
    if (riding) chuteCam.current = { piece: riding.piece, until: gameRefs.physTime + 1.6 };
    if (chuteCam.current && (g.phase !== "rolling" || gameRefs.physTime > chuteCam.current.until)) chuteCam.current = null;
    if (chuteCam.current) {
      // Down a ball return (inside a pool table): watch from just outside the
      // window it comes out of, looking in through the see-through table, and
      // on as it drops out.
      const e = chuteExit(chuteCam.current.piece);
      const l = Math.hypot(e.vel.x, e.vel.z) || 1;
      const ox = e.vel.x / l;
      const oz = e.vel.z / l;
      goalCam.set(e.pos.x + ox * 3.4 - oz * 1.6, e.pos.y + 1.1, e.pos.z + oz * 3.4 + ox * 1.6);
      const k = 1 - Math.exp(-dt * 5);
      camera.position.lerp(goalCam, k);
      controls.target.lerp(ballPos, k);
    } else if (g.phase === "rolling") {
      const fo = follow.current;
      const off = camera.position.clone().sub(controls.target);
      const now = performance.now() / 1000;
      if (fo.turn !== g.turnId || now - fo.seen > 0.4) {
        // A new putt: start from the view the player lined it up with.
        fo.turn = g.turnId;
        fo.t = 0;
        fo.prev.copy(ballPos);
        fo.vel.set(0, 0, 0);
        fo.dist = Math.max(2.5, Math.hypot(off.x, off.z));
        fo.height = Math.max(1.2, off.y);
        fo.cup = 0;
        fo.ground = ballPos.y - BALL_RADIUS;
        shot.current = null;
      }
      fo.seen = now;
      fo.t += dt;
      // The ball's velocity from its movement (works on rides too); a jump (a mine
      // shaft) isn't movement.
      const step = ballPos.clone().sub(fo.prev);
      fo.prev.copy(ballPos);
      if (dt > 0 && step.length() < 2) fo.vel.lerp(step.divideScalar(dt), 1 - Math.exp(-dt * 6));
      const speed = Math.hypot(fo.vel.x, fo.vel.z);
      const taken = specialShot(g, fo, speed, dt, off);

      if (!taken) {
      // Near the cup and slowing: frame the ball and the cup together.
      const cx = hole.cup[0] - ballPos.x;
      const cz = hole.cup[2] - ballPos.z;
      const cupD = Math.hypot(cx, cz);
      const cupWant = cupD < FOLLOW.cupNear && speed < FOLLOW.cupSpeed && Math.abs(hole.cup[1] - ballPos.y) < 1.5 ? smoothstep(1.2 - cupD / FOLLOW.cupNear) : 0;
      fo.cup += (cupWant - fo.cup) * (1 - Math.exp(-dt * 2.5));

      // What to look at: ahead of the ball, and (near the cup) toward the cup.
      const lead = Math.min(FOLLOW.leadMax, speed * FOLLOW.leadTime);
      const vx = speed > 1e-3 ? fo.vel.x / speed : 0;
      const vz = speed > 1e-3 ? fo.vel.z / speed : 0;
      goalTarget.set(ballPos.x + vx * lead, ballPos.y, ballPos.z + vz * lead);
      goalTarget.x += (ballPos.x + cx * 0.5 - goalTarget.x) * fo.cup;
      goalTarget.z += (ballPos.z + cz * 0.5 - goalTarget.z) * fo.cup;
      goalTarget.y += (Math.min(ballPos.y, hole.cup[1]) - goalTarget.y) * fo.cup;
      delta.copy(goalTarget).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
      controls.target.add(delta);

      // Where to look from: the player's angle, swung round behind the ball, or
      // (near the cup) behind the ball looking at the cup.
      let yaw = Math.atan2(off.x, off.z);
      if (!handsOn()) {
        if (fo.t > FOLLOW.swingAfter && speed > FOLLOW.swingMin) {
          const w = Math.min(1, (speed - FOLLOW.swingMin) / (FOLLOW.swingFull - FOLLOW.swingMin));
          yaw += angleTo(yaw, Math.atan2(-vx, -vz)) * (1 - Math.exp(-dt * FOLLOW.swingRate * w)) * (1 - fo.cup);
        }
        if (fo.cup > 0.01 && cupD > 0.05) yaw += angleTo(yaw, Math.atan2(-cx, -cz)) * (1 - Math.exp(-dt * 2.2 * fo.cup));
        // Farther and higher with speed; near the cup, far enough back to see both, and lower.
        const fast = Math.min(FOLLOW.backMax, speed * FOLLOW.backPerSpeed);
        const wantDist = fo.dist + fast * (1 - fo.cup) + fo.cup * Math.max(0, cupD * 0.6 + 1.5 - fo.dist * 0.4);
        const wantUp = fo.height + Math.min(FOLLOW.upMax, speed * FOLLOW.upPerSpeed) * (1 - fo.cup) - fo.cup * fo.height * 0.25;
        const nowDist = Math.hypot(off.x, off.z);
        const k = 1 - Math.exp(-dt * 1.6);
        const dist = nowDist + (wantDist - nowDist) * k;
        const up = Math.max(1.1, off.y + (wantUp - off.y) * k);
        off.set(Math.sin(yaw) * dist, up, Math.cos(yaw) * dist);
      }
      camera.position.copy(controls.target).add(off);
      }
    }
    // Slow motion is only ever for the ball going into the cup.
    if (g.slowMo && !(g.phase === "rolling" && shot.current?.kind === "cup" && shot.current.slow)) g.setSlowMo(false);
    if (g.phase !== "rolling") shot.current = null;
    // Testing aid: which special shot is playing (jump, ride, cup or cup-slow).
    const sh = shot.current;
    (window as unknown as { __camShot?: string }).__camShot = sh ? sh.kind + (sh.kind === "cup" && sh.slow ? "-slow" : "") : "";
    if (g.phase === "ready" || g.phase === "aiming" || g.phase === "swinging") {
      // Lining up a shot: however the player turns the view, it turns about the
      // ball. The point it orbits is kept just ahead of the ball along the line
      // the camera faces, so the ball stays dead centre-bottom and the shot
      // (which goes the way the camera faces) runs straight up the screen
      // from it, with the golfer facing the same way.
      camera.getWorldDirection(fwd);
      const l = Math.hypot(fwd.x, fwd.z);
      if (l > 1e-3) {
        goalTarget.set(ballPos.x + (fwd.x / l) * LOOK_AHEAD, ballPos.y + 0.9, ballPos.z + (fwd.z / l) * LOOK_AHEAD);
        delta.copy(goalTarget).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 10));
        controls.target.add(delta);
        camera.position.add(delta);
      }
    }
    controls.update();
  });

  return null;
}

/** See-through copies of materials (one per original), for things standing between the camera and the ball. */
const fadedCache = new WeakMap<THREE.Material, THREE.Material>();
/** Whole pieces of furniture are many layers deep: they need to go fainter, or they're a coloured fog. */
const faintCache = new WeakMap<THREE.Material, THREE.Material>();
function faded(m: THREE.Material, faint = false) {
  const cache = faint ? faintCache : fadedCache;
  let f = cache.get(m);
  if (!f) {
    f = m.clone();
    f.transparent = true;
    f.opacity = faint ? 0.05 : 0.22;
    f.depthWrite = false;
    cache.set(m, f);
  }
  return f;
}

/** The group tagged to fade when it blocks the view ahead of the ball (`userData.fadeAhead`) that this mesh is part of. */
function fadesAhead(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.fadeAhead) return p;
  return null;
}

/** The group tagged to fade all together (`userData.fadeWhole`) that this mesh is part of: a lamp whose post fades mustn't leave its lantern hanging in mid-air. */
function fadesWhole(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.userData.fadeWhole) return p;
  return null;
}

/** Should this mesh fade when it's in the way? (Not the golfer, balls, glass or the ground under the ball.) */
function fadeable(o: THREE.Object3D) {
  const m = o as THREE.Mesh;
  if (!m.isMesh || !m.geometry || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return false;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  if (mats.some((x) => x.transparent && !x.userData.fadedFrom)) return false;
  let fade = false;
  for (let p: THREE.Object3D | null = o; p; p = p.parent) {
    if (!p.visible || p.userData.noFade) return false;
    if (p.userData.fade || p.userData.fadeAhead) fade = true;
    if (p.userData.noCam && !fade) return false;
  }
  return true;
}

/**
 * Anything between the camera and the ball (a wall, a building, a roof beam)
 * turns see-through, so the camera can never be stuck looking at the inside
 * of a saloon.
 */
export function SeeThrough() {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const faded_ = useRef(new Map<THREE.Mesh, THREE.Material | THREE.Material[]>());
  /** When each faded mesh was last in the way (so it doesn't flicker as the view moves). */
  const lastHit = useRef(new Map<THREE.Mesh, number>());
  const frame = useRef(0);
  const ball = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const aimAt = useMemo(() => new THREE.Vector3(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);
  // What could get in the way, and the big furniture that fades beyond the ball too (listed afresh now and then).
  const inTheWay = useMemo(() => new MeshList(fadeable, 1.5), []);
  const beyond = useMemo(() => new MeshList((m) => fadeable(m) && !!fadesAhead(m), 1.5), []);
  /** Where the camera, ball and aim were at the last look, and when that was. */
  const lastLook = useRef({ at: -1, seen: [] as number[] });

  useFrame(({ clock }) => {
    if (++frame.current % 3) return;
    const t = clock.elapsedTime;
    const g = useGame.getState();
    // Nothing moved since the last look? Then only look again now and then, for things passing by.
    const at = g.replaying ? replayFocus() : g.flyover ? flyFocus : gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    const c = camera.position;
    const seen = [c.x, c.y, c.z, at?.x ?? 0, at?.y ?? 0, at?.z ?? 0, gameRefs.aimDir.x, gameRefs.aimDir.z, g.overview ? 1 : 0, at ? 1 : 0, g.hole.number, g.phase === "menu" ? 1 : 0];
    const look = lastLook.current;
    if (t - look.at < 0.25 && look.seen.length && seen.every((v, i) => Math.abs(v - look.seen[i]) < 0.004)) return;
    lastLook.current = { at: t, seen };
    const now = new Set<THREE.Mesh>();
    /** Only in the way of something to keep in sight from the tee: those fade, but not to nothing. */
    const mild = new Set<THREE.Mesh>();
    const focus = g.replaying ? replayFocus() : g.flyover ? flyFocus : gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    if (focus && !g.overview && g.phase !== "menu") {
      ball.set(focus.x, focus.y, focus.z);
      // Being passed along under the ground: look at the ground over it, don't see through that.
      if (!g.replaying && !g.flyover && gameRefs.balls.get(g.current)?.haunt) {
        const top = courseBelow(g.hole, ball.x, ball.z, ball.y + 1);
        if (top !== null) ball.y = Math.max(ball.y, top + BALL_RADIUS);
      }
      // Down in the cup: look at the top of it. The cup's sides are part of the green,
      // so looking right down at the ball would turn the whole green see-through.
      if (inCupHole(g.hole, ball)) ball.y = Math.max(ball.y, g.hole.cup[1] + BALL_RADIUS);
      const cast = (to: THREE.Vector3, ahead = false, gently = false) => {
        dir.subVectors(to, camera.position);
        const len = dir.length();
        if (len < 0.3) return;
        raycaster.set(camera.position, dir.divideScalar(len));
        raycaster.near = 0.05;
        raycaster.far = len - 0.12;
        for (const h of raycaster.intersectObjects((ahead ? beyond : inTheWay).get(scene, g.hole, t), false)) {
          const m = h.object as THREE.Mesh;
          if (now.has(m) || !fadeable(m)) continue;
          if (ahead) {
            // A whole piece of furniture fades together, not just the bit the ray caught.
            const grp = fadesAhead(m);
            if (!grp) continue;
            grp.traverse((c) => {
              if (!fadeable(c)) return;
              if (gently && !now.has(c as THREE.Mesh)) mild.add(c as THREE.Mesh);
              now.add(c as THREE.Mesh);
            });
            continue;
          }
          // Only things standing up between us and the ball: never the floor,
          // ramps or planks the ball is rolling on.
          if (h.point.y < ball.y + 0.1) continue;
          const swinging = g.flyover ? flyThrough(m) : null;
          if (h.face && !swinging) {
            normal.copy(h.face.normal).transformDirection(m.matrixWorld);
            if (Math.abs(normal.y) > 0.6) continue;
          }
          const whole = fadesWhole(m) ?? swinging;
          if (whole)
            whole.traverse((c) => {
              if (fadeable(c)) now.add(c as THREE.Mesh);
            });
          else now.add(m);
        }
      };
      // Rays to the ball, and just above and either side of it.
      dir.subVectors(ball, camera.position).setY(0).normalize();
      const sx = -dir.z;
      const sz = dir.x;
      for (const [ox, oy] of [
        [0, 0],
        [0, 0.3],
        [0.3, 0.15],
        [-0.3, 0.15],
      ]) {
        aimAt.set(ball.x + sx * ox, ball.y + oy, ball.z + sz * ox);
        cast(aimAt);
      }
      // Big furniture just beyond the ball (an armchair on the fairway) fades
      // too, so you can see the line you're playing past it.
      const al = Math.hypot(gameRefs.aimDir.x, gameRefs.aimDir.z) || 1;
      const ax = gameRefs.aimDir.x / al;
      const az = gameRefs.aimDir.z / al;
      for (const [k, oy] of [
        [2.5, 0.3],
        [4, 0.35],
        [5.5, 0.4],
        [8, 0.5],
      ]) {
        for (const side of [-0.6, 0, 0.6]) {
          aimAt.set(ball.x + ax * k - az * side, ball.y + oy, ball.z + az * k + ax * side);
          cast(aimAt, true);
        }
      }
      // From the tee, whatever the hole wants kept in sight.
      if (g.hole.inSight && !g.replaying && !g.flyover && (g.balls[g.current]?.strokes ?? 0) === 0)
        for (const [x, y, z] of g.hole.inSight)
          for (const side of [-0.8, 0, 0.8])
            for (const up of [0.2, 1.1]) {
              aimAt.set(x + sx * side, y + up, z + sz * side);
              cast(aimAt, true, true);
            }
    }
    for (const m of now) lastHit.current.set(m, t);
    const was = faded_.current;
    // Put back anything that's been out of the way for a moment.
    for (const [m, orig] of was) {
      if (now.has(m)) continue;
      if (t - (lastHit.current.get(m) ?? 0) < 0.6 && focus) {
        now.add(m);
        continue;
      }
      m.material = orig;
      was.delete(m);
      lastHit.current.delete(m);
    }
    for (const m of now) {
      if (was.has(m)) continue;
      was.set(m, m.material);
      const f = (x: THREE.Material) => {
        const c = faded(x, !!fadesAhead(m) && !mild.has(m));
        c.userData.fadedFrom = true;
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material);
    }
  });
  return null;
}

/**
 * A quick shake for big moments (bombs, the giant gun). The offset goes on
 * after the camera rig has placed the camera and comes off again before the
 * orbit controls next read it, so it never drifts the view.
 */
export function CameraShake() {
  const camera = useThree((s) => s.camera);
  const applied = useMemo(() => new THREE.Vector3(), []);
  // Take last frame's shake off before the orbit controls (priority -1) update.
  useFrame(() => {
    camera.position.sub(applied);
    applied.set(0, 0, 0);
  }, -2);
  useFrame(({ clock }, dt) => {
    const a = shake.amount;
    if (a < 0.002) {
      shake.amount = 0;
      return;
    }
    const t = clock.elapsedTime * 45;
    applied.set(Math.sin(t * 1.3) * a, Math.sin(t * 1.7 + 1) * a * 0.7, Math.cos(t * 1.1 + 2) * a);
    camera.position.add(applied);
    shake.amount *= Math.exp(-Math.min(dt, 0.05) * 7);
  });
  return null;
}
