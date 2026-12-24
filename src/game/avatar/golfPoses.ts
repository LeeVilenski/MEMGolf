import * as THREE from 'three';
import type { FreeAngles, Puppet } from './golfRig';
import { HIP, SEAT_DROP, SHIN, SHOULDER_Y, THIGH } from './dimensions';

/**
 * MEMGolf: the golfer's poses, as Puppets for GolfRig. Written for a right-hander in the
 * character's frame: metres, facing −z, right hand at +x, so a putt goes toward −x.
 *
 * - address(): standing over the ball, both hands on the putter, swinging it as a pendulum
 *   from the shoulders.
 * - celebrations: a few short routines after holing out, picked by the score (pickCelebration).
 */

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (k: number) => {
  const t = Math.min(1, Math.max(0, k));
  return t * t * (3 - 2 * t);
};
/** 0→1 between times a and b (eased). */
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** A hop: up and down between a and b, `h` high at the top. */
const hop = (t: number, a: number, b: number, h: number) => (t > a && t < b ? Math.sin(((t - a) / (b - a)) * Math.PI) * h : 0);

/**
 * The putter (m): from the middle of the lower hand's grip down to its head, above the lower
 * hand to the end of the grip, and the head's length. The shaft joins the head at its heel (the
 * end nearest the golfer), `heel` from the middle. `lie`: the head's tilt on the shaft (rad), so
 * its sole lies flat at address.
 */
export const PUTTER = { low: 0.73, top: 0.2, head: 0.13, heel: 0.065, lie: 0.3 };
/** How far up the grip the top hand holds, above the bottom hand (m). */
const GRIP_GAP = 0.09;
/** Where the ball sits at address, in front of the feet (m). */
export const BALL_AT = { x: 0, z: -0.585 };

/** The putter's turn: y down the shaft (from the grip to the head), z the face's direction (toward the target, −x), x across. */
function putterQ(down: THREE.Vector3, face = V(-1, 0, 0)) {
  const y = down.clone().normalize();
  const z = face.clone().addScaledVector(y, -face.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

const STANCE: [THREE.Vector3, THREE.Vector3] = [V(-0.21, 0, 0.03), V(0.21, 0, 0.03)];
/** Standing: knees soft, bent well over from the hips, the hips back. */
const STAND = { bend: 0.28, lean: 0.5, back: 0.05 };
/** Seated (a wheelchair): side-on, the chair turned toward the target, leaning less (the shoulders are lower). */
const SIT = { lean: 0.3, chairYaw: 1.25 };

/**
 * Standing over the ball. `swing`: the putter's swing (rad; − back, away from the target,
 * + through), `ballR`: the ball's radius (m), `gaze`: what to look at (the ball), `steps`: how far
 * up each foot is standing (m), with the ball close by a wall.
 */
export function address(swing: number, ballR: number, gaze: THREE.Vector3 | null, seated = false, steps: readonly [number, number] = [0, 0]): Puppet {
  const lean = seated ? SIT.lean : STAND.lean;
  const hipY = seated ? HIP - SEAT_DROP : HIP - (THIGH + SHIN) * (1 - Math.cos(STAND.bend));
  const back = seated ? 0 : STAND.back;
  // The swing turns about the middle of the shoulders.
  const up = SHOULDER_Y - HIP;
  const pivot = V(0, hipY + up * Math.cos(lean), back - up * Math.sin(lean));
  // At address: the middle of the head behind the ball (toward +x), its sole on the floor, so
  // the shaft comes down to the heel, nearer the feet; the hands above it, a little ahead of
  // the ball and in toward the body.
  const head0 = V(BALL_AT.x + ballR + 0.05, 0.03, BALL_AT.z + PUTTER.heel);
  const sole = V(0, -0.006, 0);
  const shaftEnd = head0.clone().add(sole);
  const grip0 = V(BALL_AT.x - 0.05, 0, -0.3);
  // Put the grip up the shaft, PUTTER.low from the head (keeping its x and z).
  const dxz = Math.hypot(shaftEnd.x - grip0.x, shaftEnd.z - grip0.z);
  grip0.y = shaftEnd.y + Math.sqrt(Math.max(0.01, PUTTER.low * PUTTER.low - dxz * dxz));
  const down0 = shaftEnd.clone().sub(grip0).normalize();
  // The pendulum: everything turns about the pivot, in the plane of the shaft and the target line.
  const axis = new THREE.Vector3(1, 0, 0).cross(down0).normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(axis, swing);
  const grip = grip0.clone().sub(pivot).applyQuaternion(q).add(pivot);
  const down = down0.clone().applyQuaternion(q);
  return {
    bend: STAND.bend,
    jump: 0,
    shift: V(0, 0, back),
    lean,
    chairYaw: seated ? SIT.chairYaw : 0,
    // The shoulders rock with the stroke.
    twist: swing * 0.12,
    side: -swing * 0.22,
    feet: [STANCE[0].clone().setY(steps[0]), STANCE[1].clone().setY(steps[1])],
    bat: { at: grip, q: putterQ(down) },
    free: { above: GRIP_GAP },
    gaze,
  };
}

// ---- Celebrations ----------------------------------------------------------------

/** Holding the putter: down at the side, overhead, or up in front (a salute). */
const PUTTER_AT_SIDE = { at: V(0.27, 0.8, -0.12), q: putterQ(V(0.08, -1, -0.35), V(0, 0, -1)) };
const PUTTER_OVERHEAD = { at: V(0.2, 2.02, -0.08), q: putterQ(V(-0.15, 1, 0.05), V(0, 0, -1)) };
const PUTTER_SALUTE = { at: V(0.16, 1.32, -0.36), q: putterQ(V(-0.05, 1, 0.12), V(-1, 0, 0)) };
const PUTTER_TRAIL = { at: V(0.24, 0.72, -0.05), q: putterQ(V(0.15, -1, -0.6), V(0, 0, -1)) };

const ARM_DOWN: FreeAngles = { x: 0.08, z: 0.12, elbow: 0.25 };
const ARM_UP: FreeAngles = { x: 2.85, z: 0.35, elbow: 0.15 };
const ARM_FIST: FreeAngles = { x: 1.0, z: 0.75, elbow: 1.9 };
const ARM_SHRUG: FreeAngles = { x: 0.45, z: 0.75, elbow: 1.6 };

const lerpArm = (a: FreeAngles, b: FreeAngles, k: number): FreeAngles => ({ x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), elbow: mix(a.elbow, b.elbow, k) });
const lerpHold = (a: { at: THREE.Vector3; q: THREE.Quaternion }, b: { at: THREE.Vector3; q: THREE.Quaternion }, k: number) => ({
  at: a.at.clone().lerp(b.at, k),
  q: a.q.clone().slerp(b.q, k),
});

/** Standing, facing the camera, the putter at the side: what the routines start from. */
function standing(gaze: THREE.Vector3 | null): Puppet {
  return {
    bend: 0.08,
    jump: 0,
    shift: V(0, 0, 0),
    lean: 0.02,
    twist: 0,
    side: 0,
    feet: [V(-0.13, 0, 0), V(0.13, 0, 0)],
    bat: { ...PUTTER_AT_SIDE },
    free: { ...ARM_DOWN },
    gaze,
  };
}

/** A pose for a celebration at time t (s), and an extra turn on the spot (rad). */
export type Routine = (t: number, gaze: THREE.Vector3 | null, ground: THREE.Vector3 | null) => { pose: Puppet; spin: number };

/** Hole in one: crouch, leap with both arms up, a spin on the spot with little hops, a last leap. */
const leapAndSpin: Routine = (t, gaze) => {
  const p = standing(gaze);
  const crouch = ramp(t, 0, 0.3) * (1 - ramp(t, 0.35, 0.45));
  const up = ramp(t, 0.35, 0.55);
  p.bend = mix(0.08, 0.7, crouch);
  p.lean = mix(0.02, 0.25, crouch) - 0.1 * up;
  p.jump = hop(t, 0.42, 0.98, 0.42) + hop(t, 1.1, 1.35, 0.1) + hop(t, 1.4, 1.65, 0.1) + hop(t, 1.7, 1.95, 0.1) + hop(t, 2.15, 2.75, 0.38);
  p.bat = lerpHold(PUTTER_AT_SIDE, PUTTER_OVERHEAD, up);
  p.free = lerpArm(ARM_DOWN, ARM_UP, up);
  // Legs tuck a little in the air.
  const air = Math.min(1, p.jump * 6);
  p.feet = [V(-0.13, air * 0.08, 0.05 * air), V(0.13, air * 0.08, 0.05 * air)];
  const spin = ramp(t, 1.05, 2.0) * Math.PI * 2;
  return { pose: p, spin };
};

/** Under par: a hop, then three fist pumps, the putter down at the side. */
const fistPump: Routine = (t, gaze) => {
  const p = standing(gaze);
  const k = ramp(t, 0.05, 0.3);
  p.jump = hop(t, 0.05, 0.45, 0.14);
  p.bend = 0.08 + 0.25 * k;
  const pump = t > 0.45 && t < 1.95 ? Math.sin((t - 0.45) * Math.PI * 2) : 0;
  p.free = lerpArm(ARM_DOWN, { x: ARM_FIST.x + pump * 0.3, z: ARM_FIST.z, elbow: ARM_FIST.elbow - pump * 0.35 }, k);
  p.lean = mix(0.02, 0.12, k) + Math.max(0, pump) * 0.08;
  p.twist = -0.15 * k;
  return { pose: p, spin: 0 };
};

/** Under par: the putter raised high, the other fist up too, two hops. */
const putterHigh: Routine = (t, gaze) => {
  const p = standing(gaze);
  const k = ramp(t, 0.1, 0.45);
  p.bat = lerpHold(PUTTER_AT_SIDE, PUTTER_OVERHEAD, k);
  p.free = lerpArm(ARM_DOWN, { x: 2.6, z: 0.55, elbow: 1.2 }, k);
  p.jump = hop(t, 0.5, 0.85, 0.16) + hop(t, 0.95, 1.3, 0.16);
  p.lean = -0.08 * k;
  p.bend = 0.12 + 0.15 * (hop(t, 0.42, 0.55, 1) + hop(t, 0.88, 0.98, 1));
  return { pose: p, spin: 0 };
};

/** Par: the putter brought up in front like a salute, and a small bow. */
const salute: Routine = (t, gaze) => {
  const p = standing(gaze);
  const k = ramp(t, 0.1, 0.5) * (1 - ramp(t, 1.7, 2.1));
  p.bat = lerpHold(PUTTER_AT_SIDE, PUTTER_SALUTE, k);
  const bow = ramp(t, 0.6, 0.9) * (1 - ramp(t, 1.1, 1.45));
  p.lean = 0.02 + bow * 0.35;
  p.free = lerpArm(ARM_DOWN, { x: 0.25, z: 0.05, elbow: 0.9 }, bow);
  return { pose: p, spin: 0 };
};

/** One over par: a shrug, palm up, head on one side. */
const shrug: Routine = (t, gaze) => {
  const p = standing(gaze);
  const k = ramp(t, 0.1, 0.45) * (1 - ramp(t, 1.6, 2.0));
  p.free = lerpArm(ARM_DOWN, ARM_SHRUG, k);
  p.bat = lerpHold(PUTTER_AT_SIDE, { at: V(0.34, 0.95, -0.2), q: PUTTER_AT_SIDE.q }, k);
  p.side = 0.08 * k;
  p.lean = 0.02 - 0.05 * k;
  return { pose: p, spin: 0 };
};

/** Two or more over: a slump, head down, the putter dragging, a slow shake of the head. */
const slump: Routine = (t, _gaze, ground) => {
  const p = standing(ground);
  const k = ramp(t, 0.1, 0.6);
  p.lean = mix(0.02, 0.4, k);
  p.bend = mix(0.08, 0.2, k);
  p.twist = Math.sin(t * 5) * 0.15 * k * (1 - ramp(t, 1.2, 2.0));
  p.bat = lerpHold(PUTTER_AT_SIDE, PUTTER_TRAIL, k);
  p.free = lerpArm(ARM_DOWN, { x: -0.05, z: 0.05, elbow: 0.15 }, k);
  return { pose: p, spin: 0 };
};

export const CELEBRATIONS = { leapAndSpin, fistPump, putterHigh, salute, shrug, slump };
export type CelebrationName = keyof typeof CELEBRATIONS;

/** Which routine for a score: a hole in one, under par (two to pick from), par, one over, worse. */
export function pickCelebration(strokes: number, par: number, roll = Math.random()): CelebrationName {
  if (strokes === 1) return 'leapAndSpin';
  if (strokes < par) return roll < 0.5 ? 'fistPump' : 'putterHigh';
  if (strokes === par) return roll < 0.7 ? 'salute' : 'fistPump';
  if (strokes === par + 1) return 'shrug';
  return 'slump';
}
