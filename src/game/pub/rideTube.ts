// The real ball's ride along the yard of ale: it rolls along inside the glass
// under its own weight, slowing on the climb and picking up speed down the far
// side, and swinging up the wall on the bends. Then once round the bulb and
// out; or, short of pace, all the way back out of the funnel.
// How it ends is settled as it goes in (tubeExit, which the CPU's practice
// putts use too): the ride only ever fills in the way there.
import type { RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { GRAVITY } from "../constants";
import type { HoleDef } from "../holes/types";
import type { TubePiece } from "../holes/pubTypes";
import type { BallRuntime } from "../refs";
import { GLASS_R, glassPath } from "./glass";
import { tubeExit } from "./yard";

/** Pull along the glass on a ball rolling down it (some of its weight goes into spinning it up). */
const ROLL = (-GRAVITY * 5) / 7;
/** Rolling drag: the share of its speed it loses each second. */
const DRAG = 0.3;
/** It never quite stalls going over the top (m/s). */
const CREEP = 1.4;
/** How much bounce there is off the glass, and how fast a swing from side to side dies down (per second). */
const BOUNCE = 0.35;
const SETTLE = 2.2;
/** Knocks on the glass harder than this (m/s) can be heard. */
const CLINK = 0.35;
/** How fast the little step into the pipe, or the bulb, is smoothed over (per second). */
const EASE = 14;

const here = new THREE.Vector3();
const along = new THREE.Vector3();
const before = new THREE.Vector3();
const bend = new THREE.Vector3();
const push = new THREE.Vector3();
const out = new THREE.Vector3();
const spin = new THREE.Vector3();

/** Start a ride (the ball has just dropped into the funnel). */
export function enterTube(b: RapierRigidBody, rt: BallRuntime) {
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  rt.tube = { s: 0, speed, back: false, v: speed };
}

/**
 * One physics step of the ride. Returns "out" when the ball leaves the bulb
 * (it's a normal rolling ball again), "back" when it has rolled back out of
 * the funnel (likewise), or null while it's still in the glass. `clink` is
 * called with how hard it knocks against the glass.
 */
export function rideTube(b: RapierRigidBody, rt: BallRuntime, hole: HoleDef, radius: number, dt: number, clink?: (hard: number) => void): "out" | "back" | null {
  const t = rt.tube!;
  const p = hole.pieces.find((q): q is TubePiece => q.kind === "tube");
  if (!p) {
    rt.tube = undefined;
    return "out";
  }
  const { pipe, bulb, pipeLength, bulbLength, rise } = glassPath(p, radius);
  const end = tubeExit(p, t.speed, radius);
  let v = t.v ?? t.speed;
  /** Out of one end or the other: a normal rolling ball again. */
  const leave = () => {
    rt.tube = undefined;
    b.setTranslation(end.pos, true);
    b.setLinvel(end.vel, true);
    b.setAngvel({ x: end.vel.z / radius, y: 0, z: -end.vel.x / radius }, true);
    return end.back ? ("back" as const) : ("out" as const);
  };

  if (t.s < pipeLength) {
    // --- Along the pipe ---
    pipe.getTangentAt(t.s / pipeLength, along);
    // The climb's a gentle one: a ball going in at `minSpeed` only just makes it over the top.
    // (From there on, and all the way back down again, it's got its full weight.)
    const climbing = !t.back && along.y > 0;
    const pull = climbing ? (p.minSpeed * p.minSpeed) / (2 * rise) : ROLL;
    v += -pull * along.y * dt;
    if (!climbing) v *= Math.exp(-DRAG * dt);
    if (!end.back) v = Math.max(CREEP, v);
    else if (!t.back && v <= 0.02) t.back = true;
    // (Back down onto the bar no faster than it's let go at.)
    if (t.back) v = Math.max(-Math.hypot(end.vel.x, end.vel.z) - t.s * 1.5, Math.min(-0.05, v));
    t.s += v * dt;
    if (t.back && t.s <= 0) {
      // Out over the lip of the funnel, and onto the bar.
      const pos = b.translation();
      here.set(end.pos.x - pos.x, end.pos.y - pos.y, end.pos.z - pos.z);
      const step = -v * dt;
      if (here.length() <= step) return leave();
      here.normalize();
      b.setLinvel({ x: here.x * -v, y: here.y * -v, z: here.z * -v }, true);
      b.setTranslation({ x: pos.x + here.x * step, y: pos.y + here.y * step, z: pos.z + here.z * step }, true);
      t.s = 0;
      t.v = v;
      return null;
    }
    t.s = Math.max(0, t.s);
    const u = Math.min(1, t.s / pipeLength);
    pipe.getPointAt(u, here);
    pipe.getTangentAt(u, along);

    // --- From side to side in it: loose in there, held in by the glass ---
    const room = Math.max(0, GLASS_R - radius);
    const pos = b.translation();
    const off = (t.off ??= new THREE.Vector3(pos.x, pos.y, pos.z).sub(here));
    const slip = (t.slip ??= new THREE.Vector3());
    const first = !t.ease;
    // Its weight, and being flung to the outside of the bend.
    const d = Math.min(0.05, pipeLength / 4) / pipeLength;
    const [u0, u1] = [Math.max(0, u - d), Math.min(1, u + d)];
    pipe.getTangentAt(u0, before);
    pipe.getTangentAt(u1, bend).sub(before).divideScalar((u1 - u0) * pipeLength);
    push.set(0, GRAVITY, 0).addScaledVector(bend, -v * v);
    slip.addScaledVector(push, dt).multiplyScalar(Math.exp(-SETTLE * dt));
    slip.addScaledVector(along, -slip.dot(along));
    off.addScaledVector(slip, dt);
    off.addScaledVector(along, -off.dot(along));
    if (off.length() > room) {
      out.copy(off).normalize();
      off.copy(out).multiplyScalar(room);
      const hit = slip.dot(out);
      if (hit > 0) {
        if (hit > CLINK) clink?.(hit);
        slip.addScaledVector(out, -hit * (hit > CLINK ? 1 + BOUNCE : 1));
      }
    }
    here.add(off);
    if (first) t.ease = new THREE.Vector3(pos.x, pos.y, pos.z).sub(here);
    here.add(t.ease!.multiplyScalar(Math.exp(-EASE * dt)));
    // Which way's down to the glass, for the spin.
    if (room > 0 && off.lengthSq() > 1e-8) out.copy(off).normalize();
    else out.set(0, -1, 0);
    if (t.s >= pipeLength) {
      // Into the bulb.
      t.ease!.copy(here).sub(bulb.getPointAt(0, before));
      t.into = v;
      t.s = pipeLength;
    }
  } else {
    // --- Once round the bulb, down to the speed it leaves at ---
    const into = t.into ?? v;
    const leaving = Math.hypot(end.vel.x, end.vel.z);
    const k = Math.min(1, (t.s - pipeLength) / bulbLength);
    v = Math.max(0.5, Math.sqrt(into * into + (leaving * leaving - into * into) * k));
    t.s += v * dt;
    const u = (t.s - pipeLength) / bulbLength;
    if (u >= 1) return leave();
    bulb.getPointAt(u, here);
    bulb.getTangentAt(u, along);
    if (t.ease) here.add(t.ease.multiplyScalar(Math.exp(-EASE * dt)));
    out.set(0, -1, 0);
  }

  t.v = v;
  b.setTranslation(here, true);
  b.setLinvel({ x: along.x * v, y: along.y * v, z: along.z * v }, true);
  // Rolling on whichever side of the glass it's against.
  spin.crossVectors(along, out).multiplyScalar(v / radius);
  b.setAngvel(spin, true);
  return null;
}
