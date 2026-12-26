// Ball rules for the Pub's own pieces. stepBallRules calls stepPubRules once a
// physics step for a ball on a Pub hole; anything that changes the ball's
// velocity must call clearImpact so the wall-knock check doesn't undo it.
import type { CatFlapPiece, ChutePiece, CobwebPiece, CuePiece, FlapPiece, KegPinPiece, PocketPiece, PopperPiece, ShutterPiece, SlickPiece } from "../holes/pubTypes";
import type { HoleDef } from "../holes/types";
import { clearImpact, courseBelow, surfaceOf, type RuleBody, type RuleCtx, type RuleState } from "../ballRules";
import { GRAVITY, GRAVITY_SCALE } from "../constants";
import { cornerRule, type CornerEvent } from "./corner/rules";
import { shutterDown } from "./clock";
import { tubeEntry } from "./yard";

export type PubRuleEvent = "shut" | "slapped" | "popped" | "pocket" | "cue" | "cueWait" | "chute" | "web" | "burn" | "tube" | "rattle" | "tossed" | "strike" | Exclude<CornerEvent, null>;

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
  // (The frame round it, 0.1 wide, counts as well.)
  if (Math.abs(u) > p.width / 2 + 0.1 || Math.abs(n) > r + 0.05) return null;
  if (pos.y - r > p.at[1] + (p.height ?? 0.6) || pos.y < p.at[1] - 0.2) return null;
  if (ctx.ghost || flapOpen(p, ctx.time)) return null;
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
  const hit = -(v.x * fx + v.z * fz);
  if (hit < (p.minSpeed ?? 2)) return null;
  const into = p.steady ? hit + (p.steady[0] - hit) * p.steady[1] : hit;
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
    if (p.kind === "dartboard" && p.soft && Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.soft && Math.abs(pos.y - ctx.radius - p.at[1]) < 0.08) {
      b.setLinvel({ x: v.x * 0.3, y: Math.min(v.y, 0.2), z: v.z * 0.3 }, true);
      b.setAngvel({ x: (v.z * 0.3) / ctx.radius, y: 0, z: (-v.x * 0.3) / ctx.radius }, true);
      clearImpact(st);
      return;
    }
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

// ——— the games room: pockets, the regular's cue, the ball return ———

/** Pockets draw in a ball rolling within this many pocket radii of their centre... */
export const POCKET_PULL_REACH = 2;
/** ...this hard (units/s², at the centre). */
export const POCKET_PULL = 6;

/** How long a cue's jab lasts (seconds): a ball on the chalk mark in that time is struck. */
export const CUE_STRIKE = 0.2;
/** How far either side of the cue's line still counts as square on the tip. */
export const CUE_SWEET = 0.05;
/** The chalk mark: a circle this big, centred this far ahead of where the tip stops. */
export const CUE_ZONE = 0.3;
export const CUE_ZONE_AHEAD = 0.1;
/** The cloth is worn into a dip round the mark (he always plays from there): a slow ball this near is drawn in and settles. */
export const CUE_DIP = 0.5;
const CUE_DIP_PULL = 2.4;

/**
 * Where a cue is in its stroke at physics time t: `draw` 0..1 as the elbow
 * draws back (the tell), negative as it punches through and recovers, and
 * `striking` while the tip is through the mark.
 */
export function cueAt(p: CuePiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const s = u * p.period;
  const tell = Math.min(1.1, p.period * 0.4);
  const striking = s < CUE_STRIKE;
  let draw = 0;
  if (s > p.period - tell) draw = (s - (p.period - tell)) / tell;
  else if (striking) draw = -(s / CUE_STRIKE);
  else if (s < CUE_STRIKE + 0.5) draw = -(1 - (s - CUE_STRIKE) / 0.5);
  return { draw, striking, untilStrike: p.period - s };
}

/** How far off line (radians) the shot he's playing at time t is: he's good, but he's had a few. */
export function cueWaver(p: CuePiece, t: number) {
  return (p.waver ?? 0) * Math.sin(Math.floor(t / p.period + (p.phase ?? 0)) * 2.4);
}

/** Into a shutter that's down and locked? (It's a stroke, and back where you played from.) */
function shutOut(p: ShutterPiece, b: RuleBody, ctx: RuleCtx): PubRuleEvent | null {
  if (!p.costs || ctx.ghost || shutterDown(p, ctx.time) < 0.6) return null;
  const pos = b.translation();
  const x1 = Math.min(p.from[0], p.to[0]);
  const x2 = Math.max(p.from[0], p.to[0]);
  if (pos.x < x1 || pos.x > x2 || pos.y < p.y - 0.1 || pos.y > p.y + p.open + 0.3) return null;
  return Math.abs(pos.z - p.from[1]) < ctx.radius + 0.09 ? "shut" : null;
}

/** A pocket: its jaws funnel a nearby ball in; drop in and you're out (unless it's open). */
function pocket(p: PocketPiece, b: RuleBody, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  const pos = b.translation();
  const r = ctx.radius;
  const pdx = p.at[0] - pos.x;
  const pdz = p.at[2] - pos.z;
  const pd = Math.hypot(pdx, pdz);
  const reach = p.reach ?? p.radius * POCKET_PULL_REACH;
  const v = b.linvel();
  // (Only a rolling ball: one that has come to rest by the jaws stays put. A worn, dished pocket takes a slower one still.)
  if (pd < reach && pd > 1e-4 && Math.abs(pos.y - r - p.at[1]) < 0.05 && Math.hypot(v.x, v.z) > (p.reach ? 0.12 : 0.3)) {
    const w = 1 - pd / reach;
    const a = ((p.pull ?? POCKET_PULL) * w * dt) / pd;
    b.setLinvel({ x: v.x + pdx * a, y: v.y, z: v.z + pdz * a }, true);
  }
  if (p.open) return null;
  if (pd < p.radius && pos.y < p.at[1] - r * 0.4 && pos.y > p.at[1] - 1.5) return "pocket";
  return null;
}

/** Is the ball on the chalk mark in front of the cue (in reach of the tip)? */
export function onCueSpot(p: CuePiece, pos: { x: number; y: number; z: number }, r: number) {
  const l = Math.hypot(p.dir[0], p.dir[1]) || 1;
  const ux = p.dir[0] / l;
  const uz = p.dir[1] / l;
  const along = (pos.x - p.spot[0]) * ux + (pos.z - p.spot[2]) * uz;
  const side = -(pos.x - p.spot[0]) * uz + (pos.z - p.spot[2]) * ux;
  const on = Math.hypot(along - CUE_ZONE_AHEAD, side) < CUE_ZONE && Math.abs(pos.y - r - p.spot[1]) < 0.12;
  return { on, along, side, ux, uz };
}

/**
 * The regular's cue: be on the chalk mark as he strikes and you're fired up
 * the table. A ball that stops on the mark waits there for his next shot
 * ("cueWait": the turn doesn't end until he's played it).
 */
function cue(p: CuePiece, b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  if (st.shotCooldown > 0) return null;
  const pos = b.translation();
  const r = ctx.radius;
  const { on, along, side, ux, uz } = onCueSpot(p, pos, r);
  // The worn dip: a slow ball near the mark is drawn into it, and slowed once there.
  const dc = Math.hypot(along - CUE_ZONE_AHEAD, side);
  const v0 = b.linvel();
  const sp = Math.hypot(v0.x, v0.z);
  if (dc < CUE_DIP && sp < 2.6 && Math.abs(pos.y - r - p.spot[1]) < 0.05 && !cueAt(p, ctx.time).striking) {
    const cx = p.spot[0] + ux * CUE_ZONE_AHEAD - pos.x;
    const cz = p.spot[2] + uz * CUE_ZONE_AHEAD - pos.z;
    const k = (CUE_DIP_PULL * (1 - dc / CUE_DIP) * dt) / (dc || 1);
    const damp = on ? Math.max(0, 1 - 2.5 * dt) : 1;
    b.setLinvel({ x: (v0.x + cx * k) * damp, y: v0.y, z: (v0.z + cz * k) * damp }, true);
  }
  if (!on) return null;
  if (!cueAt(p, ctx.time).striking) {
    const v = b.linvel();
    return Math.hypot(v.x, v.z) < 0.6 ? "cueWait" : null;
  }
  // Square on the tip, it goes dead straight; catch the edge of it and it's sent off line.
  const off = Math.sign(side) * Math.max(0, Math.abs(side) - CUE_SWEET);
  const a = Math.atan2(uz, ux) - (off / 0.1) * (p.spin ?? 0.25) + cueWaver(p, ctx.time);
  const nx = Math.cos(a) * p.speed;
  const nz = Math.sin(a) * p.speed;
  b.setTranslation({ x: pos.x - along * ux, y: pos.y, z: pos.z - along * uz }, true);
  b.setLinvel({ x: nx, y: 0, z: nz }, true);
  b.setAngvel({ x: nz / r, y: 0, z: -nx / r }, true);
  st.shotCooldown = 0.6;
  clearImpact(st);
  return "cue";
}

/** Dropped into a pocket with a ball return under it? */
function chute(p: ChutePiece, b: RuleBody, ctx: RuleCtx): PubRuleEvent | null {
  const pos = b.translation();
  const [ex, ey, ez] = p.entrance;
  if ((pos.x - ex) ** 2 + (pos.z - ez) ** 2 < p.radius * p.radius && pos.y < ey - ctx.radius * 0.3 && pos.y > ey - 1) return "chute";
  return null;
}

/** The chute whose pocket the ball at (x, z) has just dropped into. */
export function chuteAtPocket(hole: RuleCtx["hole"], x: number, z: number) {
  for (const p of hole.pieces) if (p.kind === "chute" && Math.hypot(x - p.entrance[0], z - p.entrance[2]) < p.radius + 0.2) return p;
  return undefined;
}

/** Length of a chute's line, and where along it (0..1) a ball is after `d` units. */
export function chuteAt(p: ChutePiece, d: number) {
  const pts = p.points;
  let left = d;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (left <= l || i + 2 === pts.length) {
      const k = l > 0 ? Math.min(1, left / l) : 1;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, done: left >= l && i + 2 === pts.length };
    }
    left -= l;
  }
  const e = pts[pts.length - 1];
  return { x: e[0], y: e[1], z: e[2], done: true };
}

/** Where a chute lets the ball out, and how fast. */
export function chuteExit(p: ChutePiece) {
  const n = p.points.length;
  const a = p.points[n - 2];
  const b = p.points[n - 1];
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const l = Math.hypot(dx, dz) || 1;
  return { pos: { x: b[0], y: b[1], z: b[2] }, vel: { x: (dx / l) * p.exitSpeed, y: 0, z: (dz / l) * p.exitSpeed } };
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

/** Cobwebs: drag (per second) and extra resistance on a ball pushing through, and the speed below which it's held fast. (Enough to stop even a full-power putt: only Lightning gets through.) */
const WEB_DRAG = 40;
const WEB_RESIST = 6;
const WEB_GRAB = 1.1;
/** What's left of the drag (per second) on a putt struck from inside the web: it clings a bit, but it lets go. */
const TORN_DRAG = 4;

/** Cobwebs grab a ball and hold it fast, unless it's Lightning-charged (then they burn away) or it was hit from in there (then it tears loose). */
function cobwebs(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  const was = st.inWeb;
  const fresh = was === undefined;
  if (fresh) st.torn = undefined;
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
    // Stuck in here, and hit again: out it comes.
    if (fresh) st.torn = i;
    if (st.torn === i) {
      const k = Math.exp(-TORN_DRAG * dt);
      b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
      const w = b.angvel();
      b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true);
      st.inWeb = false;
      return event;
    }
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
  // (Once it's clear of the web it was in, that one's as sticky as the rest.)
  st.inWeb = false;
  st.torn = undefined;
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
  const snap = p.snap ?? swing;
  let k: number;
  if (u < snap) k = u / snap;
  else if (u < snap + f) k = 1;
  else if (u < snap + swing + f) k = 1 - (u - snap - f) / swing;
  else k = 0;
  k = k * k * (3 - 2 * k);
  return p.shut + (p.open - p.shut) * k;
}

/** Seconds until a flap next starts to swing open. */
export const untilOpen = (p: FlapPiece, t: number) => (1 - ((((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1)) * p.period;
/** How long a throwing trapdoor rattles before it goes (seconds). */
export const RATTLE = 1.1;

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

/** How fast a ball dropping through the hatch is steered clear of its edges (units/s). */
const HATCH_STEER = 1.5;
/** A ball that stopped on the trapdoor still rolls off this fast towards the way down. */
const HATCH_ROLL = 0.6;

/**
 * The trapdoor catching a ball that's just rolling on to its edge as it lifts
 * (or any ball, if it isn't one that throws them): there's no room for the ball between
 * the lid and the beam behind it, so the lid would fling it at the ceiling.
 * Instead it drops through the hatch, on to the steps or the slide (whichever
 * it was over), and the lid goes up without it. Is it dropping?
 */
function dropThrough(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number) {
  const r = ctx.radius;
  for (const p of ctx.hole.pieces) {
    if (p.kind !== "flap" || p.style !== "trapdoor") continue;
    const a = hingeAngle(p, ctx.time);
    const opening = a > 0.01 && hingeAngle(p, ctx.time + dt) > a;
    const l = Math.hypot(p.out[0], p.out[1]) || 1;
    const ox = p.out[0] / l;
    const oz = p.out[1] / l;
    const thick = p.thickness ?? 0.06;
    /** Along the leaf from the hinge, and out from its top face. */
    const onLeaf = (q: { x: number; y: number; z: number }) => {
      const u = (q.x - p.hinge[0]) * ox + (q.z - p.hinge[2]) * oz;
      const up = q.y - p.hinge[1];
      return { along: u * Math.cos(a) + up * Math.sin(a), off: up * Math.cos(a) - u * Math.sin(a) };
    };
    if (!st.hatch) {
      const pos = b.translation();
      const at = onLeaf(pos);
      const w = (pos.x - p.hinge[0]) * -oz + (pos.z - p.hinge[2]) * ox;
      const v = b.linvel();
      // (Or rolling on over the edge of it as it comes up, which would hoist it just the same.)
      const boarding = at.along > p.length - r && v.x * ox + v.z * oz < -0.05;
      if (!opening || a > 0.5 || at.along < 0 || at.along > p.length + (boarding ? r : 0) || at.off < (boarding ? -thick : 0) || at.off > r + 0.06 || Math.abs(w) > p.width / 2) continue;
      st.hatch = { x: pos.x, y: pos.y, z: pos.z, vx: v.x, vy: 0, vz: v.z };
    }
    const h = st.hatch;
    h.vy += GRAVITY * dt;
    h.x += h.vx * dt;
    h.z += h.vz * dt;
    // Clear of the hinge, the edge of the floor, and (either side of the slide) the slide's own edge.
    const steer = (now: number, to: number) => now + Math.max(-HATCH_STEER * dt, Math.min(HATCH_STEER * dt, to - now));
    const u = (h.x - p.hinge[0]) * ox + (h.z - p.hinge[2]) * oz;
    const du = steer(u, Math.max(thick + r + 0.05, Math.min(p.length - r - 0.05, u))) - u;
    const w = (h.x - p.hinge[0]) * -oz + (h.z - p.hinge[2]) * ox;
    const edge = p.width / 2 - r - 0.12;
    let to = Math.max(-edge, Math.min(edge, w));
    if (p.under) {
      const mid = (p.under.at - p.hinge[0]) * -oz;
      const s = w - mid;
      const inside = Math.max(0.02, p.under.half - r - 0.08);
      const outside = p.under.half + r + 0.13;
      to = Math.abs(s) < (inside + outside) / 2 + 0.05 || Math.abs(mid + Math.sign(s) * outside) > edge ? mid + Math.max(-inside, Math.min(inside, s)) : mid + Math.sign(s) * Math.max(outside, Math.abs(s));
      to = Math.max(-edge, Math.min(edge, to));
    }
    const dw = steer(w, to) - w;
    // Up against an edge: it stops going that way (or it'd hop the side of the slide).
    const vw = h.vx * -oz + h.vz * ox;
    if (vw * (to - w) < 0) {
      h.vx += oz * vw;
      h.vz -= ox * vw;
    }
    h.x += ox * du - oz * dw;
    h.z += oz * du + ox * dw;
    h.y += h.vy * dt;
    const ground = courseBelow(ctx.hole, h.x, h.z, p.hinge[1] + 0.01);
    if (ground !== null && h.y < ground + r) {
      h.y = ground + r;
      h.vy = 0;
    }
    // The lid's gone past: it's an ordinary ball again.
    const clear = onLeaf(h).off < -(thick + r) || !opening;
    if (clear) {
      const roll = -(h.vx * ox + h.vz * oz);
      if (roll < HATCH_ROLL) {
        h.vx -= ox * (HATCH_ROLL - roll);
        h.vz -= oz * (HATCH_ROLL - roll);
      }
      st.hatch = undefined;
    }
    b.setTranslation({ x: h.x, y: h.y, z: h.z }, true);
    b.setLinvel({ x: h.vx, y: h.vy, z: h.vz }, true);
    b.setAngvel({ x: h.vz / r, y: 0, z: -h.vx / r }, true);
    st.air = 0;
    st.perched = !clear;
    clearImpact(st);
    return true;
  }
  return false;
}

/** A thrown ball lands with a thump: this much of its pace is left to roll on with. */
const TOSS_KEEP = 0.3;

/**
 * The trapdoor that throws: a ball on it stays "in play" until the lid goes
 * (rattling first, as a warning), then it's up, over the beam and down in the
 * cellar. The nearer the front edge it lay, the further it goes.
 */
function tossUp(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): PubRuleEvent | null {
  const r = ctx.radius;
  for (const p of ctx.hole.pieces) {
    if (p.kind !== "flap" || !p.toss) continue;
    const pos = b.translation();
    const v = b.linvel();
    const f = st.tossed;
    if (f) {
      f.left -= dt;
      f.vy += GRAVITY * dt;
      // Something in the way (a barrel, a wall), or down: the rest is up to it.
      const down = f.left <= 0 || (f.vy < 0 && pos.y - r < p.toss.y + 0.03);
      if (down) {
        st.tossed = undefined;
        b.setLinvel({ x: v.x * TOSS_KEEP, y: Math.min(0, f.vy) * 0.5, z: v.z * TOSS_KEEP }, true);
        b.setAngvel({ x: (v.z * TOSS_KEEP) / r, y: 0, z: (-v.x * TOSS_KEEP) / r }, true);
        clearImpact(st);
        return null;
      }
      f.over ||= pos.y - r > p.hinge[1] + 0.45;
      const left = Math.max(dt, f.left);
      b.setLinvel({ x: f.over ? (f.x - pos.x) / left : 0, y: f.vy, z: f.over ? (f.z - pos.z) / left : 0 }, true);
      st.air = 0.5;
      st.perched = true;
      clearImpact(st);
      return null;
    }
    const a = hingeAngle(p, ctx.time);
    const l = Math.hypot(p.out[0], p.out[1]) || 1;
    const u = ((pos.x - p.hinge[0]) * p.out[0] + (pos.z - p.hinge[2]) * p.out[1]) / l;
    const w = ((pos.x - p.hinge[0]) * -p.out[1] + (pos.z - p.hinge[2]) * p.out[0]) / l;
    const up = pos.y - r - p.hinge[1];
    if (st.hatch || u < 0 || u > p.length - r || Math.abs(w) > p.width / 2 || up < -0.03 || up > 0.12 || a > 0.15) {
      st.rattled = false;
      continue;
    }
    if (a > 0.004 && hingeAngle(p, ctx.time + dt) > a) {
      const k = Math.min(1, u / (p.length - r));
      const z = p.toss.near + (p.toss.far - p.toss.near) * k;
      const drop = pos.y - r - p.toss.y;
      const vy = (-drop - 0.5 * GRAVITY * p.toss.secs ** 2) / p.toss.secs;
      st.tossed = { x: pos.x, z, left: p.toss.secs, vy, over: false };
      st.rattled = false;
      st.perched = true;
      b.setLinvel({ x: 0, y: vy, z: 0 }, true);
      clearImpact(st);
      return "tossed";
    }
    // It can't be left there: the turn's not over till the lid goes.
    if (a < 0.004) {
      st.perched = true;
      if (!st.rattled && untilOpen(p, ctx.time) < RATTLE) {
        st.rattled = true;
        return "rattle";
      }
    }
  }
  return null;
}

/** A barrel goes over if it's hit at least this hard; the ball carries on with this much of what it hit it with. */
const PIN_SPEED = 1.6;
const PIN_THROUGH = 0.3;
/** One barrel going over takes the next with it, if that's this close (middle to middle) and the hit was at least this hard. */
const PIN_CHAIN = 0.95;
const PIN_CHAIN_SPEED = 4;

/** The barrels stood about the cellar: bowled over by a firm hit, and a soft one just bounces off. */
function kegPins(b: RuleBody, st: RuleState, ctx: RuleCtx): PubRuleEvent | null {
  const pieces = ctx.hole.pieces;
  const r = ctx.radius;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.kind !== "kegpin" || ctx.ghost || ctx.burnt?.has(i)) continue;
    const pos = b.translation();
    const dx = pos.x - p.at[0];
    const dz = pos.z - p.at[2];
    const d = Math.hypot(dx, dz) || 1e-4;
    const reach = p.radius + r;
    if (d > reach || pos.y - r > p.at[1] + p.height || pos.y < p.at[1] - 0.1) continue;
    const v = b.linvel();
    const [nx, nz] = [dx / d, dz / d];
    const into = -(v.x * nx + v.z * nz);
    // Dropping on to its lid counts as well.
    const onTop = v.y < -1.5 && pos.y - r > p.at[1] + p.height * 0.7;
    const hit = Math.max(into, onTop ? -v.y : 0);
    st.tossed = undefined;
    clearImpact(st);
    if (hit > PIN_SPEED) {
      bowl(ctx, i, hit, [-nx, -nz]);
      const k = into > 0 ? into * (1 - PIN_THROUGH) : 0;
      b.setLinvel({ x: v.x + nx * k, y: onTop ? 1 : v.y, z: v.z + nz * k }, true);
      const q = b.linvel();
      b.setAngvel({ x: q.z / r, y: 0, z: -q.x / r }, true);
      return "strike";
    }
    const k = into > 0 ? into * 1.5 : 0;
    b.setTranslation({ x: p.at[0] + nx * (reach + 0.002), y: pos.y, z: p.at[2] + nz * (reach + 0.002) }, true);
    b.setLinvel({ x: v.x + nx * k, y: v.y, z: v.z + nz * k }, true);
    if (into > 0.1) ctx.onWall?.(into);
  }
  return null;
}

/** Over it goes, and into the next one behind it if it's hit hard enough. */
function bowl(ctx: RuleCtx, i: number, hit: number, way: [number, number]) {
  ctx.burn?.(i);
  if (hit < PIN_CHAIN_SPEED) return;
  const from = ctx.hole.pieces[i] as KegPinPiece;
  ctx.hole.pieces.forEach((q, j) => {
    if (q.kind !== "kegpin" || j === i || ctx.burnt?.has(j)) return;
    const dx = q.at[0] - from.at[0];
    const dz = q.at[2] - from.at[2];
    const d = Math.hypot(dx, dz);
    if (d < PIN_CHAIN && (dx * way[0] + dz * way[1]) / d > 0.6) bowl(ctx, j, hit * 0.7, [dx / d, dz / d]);
  });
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
    const go = p.under;
    if (go && hingeAngle(p, ctx.time) > 1.1 && Math.abs(pos.x - go.at) < go.half && u > 0 && u < 0.45 && Math.abs(pos.y - ctx.radius - p.hinge[1]) < 0.25) {
      const v = b.linvel();
      const fast = -(v.x * ox + v.z * oz);
      if (fast > 2.2) {
        const vz = fast * go.keep;
        b.setTranslation({ x: pos.x - ox * (u + 0.35), y: p.hinge[1] - go.drop + ctx.radius, z: pos.z - oz * (u + 0.35) }, true);
        b.setLinvel({ x: v.x * 0.8 - ox * vz, y: -vz * 0.32, z: -oz * vz }, true);
        b.setAngvel({ x: (-oz * vz) / ctx.radius, y: 0, z: 0 }, true);
        clearImpact(st);
        return;
      }
    }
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

export function stepPubRules(b: RuleBody, st: RuleState, ctx: RuleCtx, _dt: number): PubRuleEvent | null {
  const thrown = tossUp(b, st, ctx, _dt);
  if (thrown) return thrown;
  const struck = kegPins(b, st, ctx);
  if (struck) return struck;
  if (st.tossed) return null;
  if (dropThrough(b, st, ctx, _dt)) return null;
  softLanding(b, st, ctx);
  flapFlick(b, st, ctx);
  const web = cobwebs(b, st, ctx, _dt);
  if (web) return web;
  for (const p of ctx.hole.pieces) {
    if (p.kind === "catflap") {
      const e = catFlap(p, b, st, ctx);
      if (e) return e;
    } else if (p.kind === "popper") {
      const e = popper(p, b, st, ctx);
      if (e) return e;
    } else if (p.kind === "pocket") {
      const e = pocket(p, b, ctx, _dt);
      if (e) return e;
    } else if (p.kind === "cue") {
      const e = cue(p, b, st, ctx, _dt);
      if (e) return e;
    } else if (p.kind === "chute") {
      const e = chute(p, b, ctx);
      if (e) return e;
    } else if (p.kind === "fruitmachine" || p.kind === "jukebox" || p.kind === "skittlebowl") {
      // Holes 10 to 12: see corner/rules.ts. A thump from the jukebox is just a shove (no event).
      const e = cornerRule(p, b, st, ctx.time, ctx.radius, _dt);
      if (e && e !== "thump") {
        clearImpact(st);
        return e;
      }
      if (e) clearImpact(st);
    } else if (p.kind === "tube") {
      // The yard of ale: into the funnel and away along the glass (Ball.tsx does the ride).
      if (ctx.riding || st.padCooldown > 0 || !tubeEntry(p, b.translation(), b.linvel(), ctx.radius)) continue;
      return "tube";
    } else if (p.kind === "shutter") {
      const e = shutOut(p, b, ctx);
      if (e) return e;
    }
  }
  return null;
}
