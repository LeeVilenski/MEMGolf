// Ball rules for the Pub's own pieces. stepBallRules calls stepPubRules once a
// physics step for a ball on a Pub hole; anything that changes the ball's
// velocity must call clearImpact so the wall-knock check doesn't undo it.
import type { CatFlapPiece, CobwebPiece, FlapPiece, PopperPiece, SlickPiece } from "../holes/pubTypes";
import type { HoleDef } from "../holes/types";
import { clearImpact, type RuleBody, type RuleCtx, type RuleState } from "../ballRules";
import { GRAVITY_SCALE } from "../constants";

export type PubRuleEvent = "slapped" | "popped" | "web" | "burn";

/** A cat flap's swing (radians) at physics time t: + swings one way, - the other. */
export function flapAngle(p: CatFlapPiece, t: number) {
  const u = t / p.period + (p.phase ?? 0);
  // Mostly hanging shut, with a gust now and then that blows it right open.
  const s = Math.sin(u * Math.PI * 2);
  return (p.swing ?? 1.2) * Math.sign(s) * Math.pow(Math.abs(s), 0.6);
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
  if (d > p.radius + r + 0.06 || pos.y - r > p.at[1] + 0.5 || pos.y < p.at[1] - 0.1) return null;
  const fl = Math.hypot(p.facing[0], p.facing[1]) || 1;
  const fx = p.facing[0] / fl;
  const fz = p.facing[1] / fl;
  // Must strike its face, not graze its side.
  if ((dx * fx + dz * fz) / (d || 1) < 0.35) return null;
  const v = b.linvel();
  const into = -(v.x * fx + v.z * fz);
  if (into < (p.minSpeed ?? 2)) return null;
  const ol = Math.hypot(p.out[0], p.out[1]) || 1;
  const h = into * p.gain;
  const vx = (p.out[0] / ol) * h;
  const vz = (p.out[1] / ol) * h;
  b.setLinvel({ x: vx, y: into * p.loft * Math.sqrt(GRAVITY_SCALE), z: vz }, true);
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
  st.air = 2;
  st.padCooldown = 0.6;
  clearImpact(st);
  return "popped";
}

// ---------------------------------------------------------------- cellar and kitchen (holes 13-15)

/** Local coordinates of (x, z) in a patch turned by `rotation` about y (the same turn three.js gives a group). */
function patchLocal(at: [number, number, number], rotation: number | undefined, x: number, z: number) {
  const c = Math.cos(rotation ?? 0);
  const s = Math.sin(rotation ?? 0);
  const dx = x - at[0];
  const dz = z - at[2];
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}

function onSlick(p: SlickPiece, x: number, z: number) {
  const { lx, lz } = patchLocal(p.at, p.rotation, x, z);
  if (p.rect) return Math.abs(lx) <= p.radii[0] && Math.abs(lz) <= p.radii[1];
  return (lx / p.radii[0]) ** 2 + (lz / p.radii[1]) ** 2 <= 1;
}

/** Is there a slick patch (drips, an oily board) on the floor at this height under (x, z)? */
export function slickPatchAt(hole: HoleDef, x: number, z: number, ground: number) {
  for (const p of hole.pieces) if (p.kind === "slick" && Math.abs(p.at[1] - ground) < 0.03 && onSlick(p, x, z)) return true;
  return false;
}

export function inWeb(p: CobwebPiece, x: number, y: number, z: number, r: number) {
  const { lx, lz } = patchLocal(p.at, p.rotation, x, z);
  return Math.abs(lx) <= p.half[0] + r && Math.abs(lz) <= p.half[1] + r && y - r < p.at[1] + (p.height ?? 0.5) && y + r > p.at[1] - 0.05;
}

/** Cobwebs: drag (per second) and extra resistance on a ball pushing through, and the speed below which it's held fast. */
const WEB_DRAG = 7;
const WEB_RESIST = 6;
const WEB_GRAB = 1.1;

/** Cobwebs grab a ball and hold it fast, unless it's Lightning-charged: then they burn away. */
function cobwebs(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  const was = st.inWeb;
  const pos = b.translation();
  const r = ctx.radius;
  let event: PubRuleEvent | null = null;
  const pieces = ctx.hole.pieces;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.kind !== "cobweb" || ctx.burnt?.has(i) || !inWeb(p, pos.x, pos.y, pos.z, r)) continue;
    if (ctx.charged) {
      ctx.burn?.(i);
      event = "burn";
      continue;
    }
    const v = b.linvel();
    const h = Math.hypot(v.x, v.z);
    const nh = Math.max(0, h * Math.exp(-WEB_DRAG * dt) - WEB_RESIST * dt);
    const held = nh < WEB_GRAB;
    const k = held || h < 1e-6 ? 0 : nh / h;
    b.setLinvel({ x: v.x * k, y: held ? Math.min(v.y, 0) : v.y, z: v.z * k }, true);
    const w = b.angvel();
    b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true);
    clearImpact(st);
    if (held) {
      // Counts as stopped, like a ball held by a bunker.
      st.inSand = true;
      if (!was) event = "web";
    }
    st.inWeb = held;
    return event;
  }
  st.inWeb = false;
  return event;
}

/** A flap's angle (radians, 0 = flat, pointing `out`) at physics time t. */
export function hingeAngle(p: FlapPiece, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  if (p.motion === "pendulum") {
    const mid = (p.open + p.shut) / 2;
    return mid + ((p.open - p.shut) / 2) * Math.sin(u * Math.PI * 2);
  }
  // Door: at `shut`, a quick swing to `open`, held there for `openFor`, a quick swing back.
  const f = p.openFor ?? 0.5;
  const swing = Math.min(0.12, (1 - f) / 3);
  let k: number;
  if (u < swing) k = u / swing;
  else if (u < swing + f) k = 1;
  else if (u < 2 * swing + f) k = 1 - (u - swing - f) / swing;
  else k = 0;
  k = k * k * (3 - 2 * k);
  return p.shut + (p.open - p.shut) * k;
}

/** Height of a flap's top face over (x, z) at time t, while it lies roughly flat (else null). */
export function flapTop(p: FlapPiece, t: number, x: number, z: number): number | null {
  const a = hingeAngle(p, t);
  if (Math.abs(a) > 0.35) return null;
  const l = Math.hypot(p.out[0], p.out[1]) || 1;
  const ox = p.out[0] / l;
  const oz = p.out[1] / l;
  const u = (x - p.hinge[0]) * ox + (z - p.hinge[2]) * oz;
  const w = (x - p.hinge[0]) * -oz + (z - p.hinge[2]) * ox;
  if (u < 0 || u > p.length * Math.cos(a) || Math.abs(w) > p.width / 2) return null;
  return p.hinge[1] + u * Math.tan(a);
}

/** Resting on a trapdoor that's shut? It counts as the course (the rest check would otherwise call it out of bounds). */
export function onFlap(hole: HoleDef, pos: { x: number; y: number; z: number }, r: number, t: number) {
  if (hole.course !== "pub") return false;
  for (const p of hole.pieces) {
    if (p.kind !== "flap" || p.style !== "trapdoor") continue;
    const y = flapTop(p, t, pos.x, pos.z);
    if (y !== null && Math.abs(pos.y - r - y) < 0.08) return true;
  }
  return false;
}

/** Near a flap's sweep and rising fast? That's the flap flicking it, not a glitch: let it fly. */
function flapFlick(b: RuleBody, st: RuleState, ctx: RuleCtx) {
  const pos = b.translation();
  // A ball caught on a lifting trapdoor slides back to the hinge: tip it down into the hatch
  // rather than leave it wedged against the beam.
  for (const p of ctx.hole.pieces) {
    if (p.kind !== "flap" || p.style !== "trapdoor" || hingeAngle(p, ctx.time) < 0.35) continue;
    const l = Math.hypot(p.out[0], p.out[1]) || 1;
    const ox = p.out[0] / l;
    const oz = p.out[1] / l;
    const u = (pos.x - p.hinge[0]) * ox + (pos.z - p.hinge[2]) * oz;
    const w = (pos.x - p.hinge[0]) * -oz + (pos.z - p.hinge[2]) * ox;
    if (u > -0.3 && u < 0.35 && Math.abs(w) < p.width / 2 && pos.y > p.hinge[1] - 0.05 && pos.y < p.hinge[1] + 0.6) {
      const v = b.linvel();
      b.setLinvel({ x: v.x * 0.5 + ox * 1.2, y: Math.min(v.y, 0) - 0.5, z: v.z * 0.5 + oz * 1.2 }, true);
      b.setTranslation({ x: pos.x + ox * 0.02, y: pos.y, z: pos.z + oz * 0.02 }, true);
      st.air = Math.max(st.air, 0.25);
      clearImpact(st);
      return;
    }
  }
  if (b.linvel().y < 0.35) return;
  for (const p of ctx.hole.pieces) {
    if (p.kind !== "flap") continue;
    const l = Math.hypot(p.out[0], p.out[1]) || 1;
    const ox = p.out[0] / l;
    const oz = p.out[1] / l;
    const u = (pos.x - p.hinge[0]) * ox + (pos.z - p.hinge[2]) * oz;
    const w = (pos.x - p.hinge[0]) * -oz + (pos.z - p.hinge[2]) * ox;
    if (Math.abs(u) < p.length + 0.3 && Math.abs(w) < p.width / 2 + 0.3 && Math.abs(pos.y - p.hinge[1]) < p.length + 0.3) {
      st.air = Math.max(st.air, 0.25);
      return;
    }
  }
}

export function stepPubRules(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  flapFlick(b, st, ctx);
  const web = cobwebs(b, st, ctx, dt);
  if (web) return web;
  for (const p of ctx.hole.pieces) {
    if (p.kind === "catflap") {
      const e = catFlap(p, b, st, ctx);
      if (e) return e;
    } else if (p.kind === "popper") {
      const e = popper(p, b, st, ctx);
      if (e) return e;
    }
  }
  return null;
}
