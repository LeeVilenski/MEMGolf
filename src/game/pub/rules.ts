// Ball rules for the Pub's own pieces. stepBallRules calls stepPubRules once a
// physics step for a ball on a Pub hole; anything that changes the ball's
// velocity must call clearImpact so the wall-knock check doesn't undo it.
import type { CatFlapPiece, PopperPiece } from "../holes/pubTypes";
import { clearImpact, surfaceOf, type RuleBody, type RuleCtx, type RuleState } from "../ballRules";
import { GRAVITY_SCALE } from "../constants";
import { tubeEntry } from "./yard";

export type PubRuleEvent = "slapped" | "popped" | "tube";

/** A cat flap's swing (radians) at physics time t: + swings one way, - the other. */
export function flapAngle(p: CatFlapPiece, t: number) {
  const u = t / p.period + (p.phase ?? 0);
  // Mostly hanging shut, with a gust now and then that blows it right open.
  const s = Math.sin(u * Math.PI * 2);
  return (p.swing ?? 1.2) * Math.sign(s) * Math.pow(Math.abs(s), 3);
}

/** Is the flap swung far enough for a ball to roll underneath? */
export function flapOpen(p: CatFlapPiece, t: number) {
  return Math.abs(flapAngle(p, t)) > (p.openAngle ?? 0.75);
}

function catFlap(p: CatFlapPiece, b: RuleBody, st: RuleState, ctx: RuleCtx): PubRuleEvent | null {
  const pos = b.translation();
  const r = ctx.radius;
  const l = Math.hypot(p.along[0], p.along[1]) || 1;
  const ax = p.along[0] / l;
  const az = p.along[1] / l;
  const dx = pos.x - p.at[0];
  const dz = pos.z - p.at[2];
  const u = dx * ax + dz * az;
  // Normal to the wall (either side).
  const n = -dx * az + dz * ax;
  if (Math.abs(u) > p.width / 2 || Math.abs(n) > r + 0.05) return null;
  if (pos.y - r > p.at[1] + (p.height ?? 0.6) || pos.y < p.at[1] - 0.2) return null;
  if (flapOpen(p, ctx.time)) return null;
  const v = b.linvel();
  const vn = -v.x * az + v.z * ax;
  // Only a ball heading through it (from either side) gets slapped.
  if (Math.abs(vn) < 0.05 || Math.sign(vn) === Math.sign(n)) return null;
  const back = -Math.sign(vn);
  const slap = p.slap ?? 3.2;
  const vu = (v.x * ax + v.z * az) * 0.3;
  const nx = -az * back * slap + ax * vu;
  const nz = ax * back * slap + az * vu;
  b.setLinvel({ x: nx, y: Math.max(0, v.y), z: nz }, true);
  b.setAngvel({ x: nz / r, y: 0, z: -nx / r }, true);
  // Put it back on its own side of the flap.
  b.setTranslation({ x: pos.x - az * back * 0.02, y: pos.y, z: pos.z + ax * back * 0.02 }, true);
  clearImpact(st);
  return "slapped";
}

function popper(p: PopperPiece, b: RuleBody, st: RuleState, ctx: RuleCtx): PubRuleEvent | null {
  if (st.padCooldown > 0) return null;
  const pos = b.translation();
  const r = ctx.radius;
  const dx = pos.x - p.at[0];
  const dz = pos.z - p.at[2];
  const d = Math.hypot(dx, dz);
  if (d > p.radius + r + 0.14 || pos.y - r > p.at[1] + 0.5 || pos.y < p.at[1] - 0.1) return null;
  const fl = Math.hypot(p.facing[0], p.facing[1]) || 1;
  const fx = p.facing[0] / fl;
  const fz = p.facing[1] / fl;
  // Must strike its face, not graze its side.
  if ((dx * fx + dz * fz) / (d || 1) < 0.6) return null;
  const v = b.linvel();
  const into = -(v.x * fx + v.z * fz);
  if (into < (p.minSpeed ?? 2)) return null;
  const ol = Math.hypot(p.out[0], p.out[1]) || 1;
  // Off-centre hits glance off at an angle: only a strike dead in the middle goes along `out`.
  const side = (dx * -fz + dz * fx) / (d || 1);
  const turn = side * (p.spin ?? 0.9);
  const ox = p.out[0] / ol;
  const oz = p.out[1] / ol;
  const c = Math.cos(turn);
  const sn = Math.sin(turn);
  const h = into * p.gain;
  const vx = (ox * c - oz * sn) * h;
  const vz = (ox * sn + oz * c) * h;
  b.setLinvel({ x: vx, y: into * p.loft * Math.sqrt(GRAVITY_SCALE), z: vz }, true);
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
  st.air = 2;
  st.padCooldown = 0.6;
  clearImpact(st);
  return "popped";
}

/**
 * Soft furnishings swallow a landing: a ball dropping onto a cushion (or a
 * rug) loses most of its pace instead of skipping on across it.
 */
function softLanding(b: RuleBody, st: RuleState, ctx: RuleCtx) {
  const pv = st.pv;
  if (!pv || pv.y > -1.2) return;
  const v = b.linvel();
  if (v.y < pv.y * 0.5) return; // still falling: hasn't landed yet
  const pos = b.translation();
  for (const p of ctx.hole.pieces) {
    if (p.kind !== "floor" || (p.surface !== "cushion" && p.surface !== "rug")) continue;
    const y = surfaceOf(p, pos.x, pos.z);
    if (y === null || Math.abs(pos.y - ctx.radius - y) > 0.08) continue;
    const k = p.surface === "cushion" ? 0.4 : 0.6;
    b.setLinvel({ x: v.x * k, y: Math.min(v.y, 0.2), z: v.z * k }, true);
    b.setAngvel({ x: (v.z * k) / ctx.radius, y: 0, z: (-v.x * k) / ctx.radius }, true);
    clearImpact(st);
    return;
  }
}

export function stepPubRules(b: RuleBody, st: RuleState, ctx: RuleCtx, _dt: number): PubRuleEvent | null {
  softLanding(b, st, ctx);
  for (const p of ctx.hole.pieces) {
    if (p.kind === "catflap") {
      const e = catFlap(p, b, st, ctx);
      if (e) return e;
    } else if (p.kind === "popper") {
      const e = popper(p, b, st, ctx);
      if (e) return e;
    } else if (p.kind === "tube") {
      // The yard of ale: into the funnel and away along the glass (Ball.tsx does the ride).
      if (!ctx.riding && tubeEntry(p, b.translation(), b.linvel(), ctx.radius)) return "tube";
    }
  }
  return null;
}
