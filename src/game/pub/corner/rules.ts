// What the games corner's contraptions do to a ball. Called from the shared
// ball rules every physics step (so the CPU's practice putts feel them too).
// Everything here keeps time off the physics clock (`ctx.time`), so a practice
// putt sees exactly what the real one will.
import { CatmullRomCurve3, Vector3 } from "three";
import { GRAVITY_SCALE } from "../../constants";
import type { FruitMachinePiece, JukeboxPiece, ReelSymbol, SkittleBowlPiece } from "../../holes/pubCornerTypes";

type V = { x: number; y: number; z: number };
interface Body {
  translation(): V;
  linvel(): V;
  setTranslation(p: V, wake: boolean): void;
  setLinvel(v: V, wake: boolean): void;
  setAngvel(v: V, wake: boolean): void;
}

export type CornerEvent = "jackpot" | "binned" | "lemons" | "bell" | "thump" | "bowled" | null;

/**
 * The middle reel's strip. It steps round at a steady rate, so a sharp player
 * can time their putt. A bell turns up once a lap.
 */
export const REEL: ReelSymbol[] = ["bars", "cherries", "bars", "lemons", "bars", "cherries", "lemons", "lemons", "bars", "cherries", "bars", "bell"];

/** The symbol on the middle reel's payline at time t (and how far through showing it, 0..1). */
export function reelAt(p: FruitMachinePiece, t: number): { symbol: ReelSymbol; index: number; frac: number } {
  const s = t / p.step;
  const i = ((Math.floor(s) % REEL.length) + REEL.length) % REEL.length;
  return { symbol: REEL[i], index: i, frac: s - Math.floor(s) };
}

/** Is the ball in the coin slot? */
export function inSlot(p: FruitMachinePiece, pos: V, r: number) {
  return Math.hypot(pos.x - p.slot[0], pos.z - p.slot[2]) < 0.24 && Math.abs(pos.y - r - p.slot[1]) < 0.22;
}

/** Seconds a jackpot is held in the machine while the reels spin, then how long it takes down the chute and into the cup. */
export const PAYOUT = { hold: 1.1, roll: 2.5, drop: 0.28 };

const chutes = new WeakMap<FruitMachinePiece, CatmullRomCurve3>();
/** The line along the bottom of the payout chute. */
export function chuteCurve(p: FruitMachinePiece) {
  let c = chutes.get(p);
  if (!c) chutes.set(p, (c = new CatmullRomCurve3(p.chute.map((q) => new Vector3(...q)))));
  return c;
}

/**
 * Where something paid out is, `t` seconds after it leaves the machine: it
 * picks up pace down the chute, slows as that levels off, and drops off the end
 * to `to`. `lift` is how far its middle is above what it's rolling on.
 */
export function paidOutAt(p: FruitMachinePiece, t: number, to: V, lift: number): V {
  const c = chuteCurve(p);
  if (t < PAYOUT.roll) {
    const u = Math.max(0, t / PAYOUT.roll);
    const q = c.getPointAt(0.3 * u + 0.7 * u * u * (3 - 2 * u));
    return { x: q.x, y: q.y + lift, z: q.z };
  }
  const k = Math.min(1, (t - PAYOUT.roll) / PAYOUT.drop);
  const q = c.getPointAt(1);
  return { x: q.x + (to.x - q.x) * k, y: q.y + lift + (to.y - q.y - lift) * k * k, z: q.z + (to.z - q.z) * k };
}

/** How hard the jukebox is thumping at time t (0..1). */
export function thumpAt(p: JukeboxPiece, t: number) {
  const u = ((t / p.beat) % 1 + 1) % 1;
  const k = u * p.beat;
  return k < THUMP ? 1 - k / THUMP : 0;
}
/** Seconds each thump lasts. */
export const THUMP = 0.16;

/** Where the regular's skittle ball is at time t (null while it's being fetched back). */
export function bowlAt(p: SkittleBowlPiece, t: number): { x: number; y: number; z: number; k: number } | null {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  const s = u * p.period;
  if (s > p.roll) return null;
  const k = s / p.roll;
  return {
    x: p.from[0] + (p.to[0] - p.from[0]) * k,
    y: p.from[1] + (p.to[1] - p.from[1]) * k + p.radius,
    z: p.from[2] + (p.to[2] - p.from[2]) * k,
    k,
  };
}

/** Rule-state fields the games corner needs (kept on the ball's rule state). */
export interface CornerState {
  shotCooldown: number;
  air: number;
}

export function cornerRule(
  p: FruitMachinePiece | JukeboxPiece | SkittleBowlPiece,
  b: Body,
  st: CornerState,
  time: number,
  r: number,
  dt: number,
): CornerEvent {
  const pos = b.translation();
  if (p.kind === "fruitmachine") {
    if (!inSlot(p, pos, r)) return null;
    const { symbol } = reelAt(p, time);
    if (symbol === "cherries") return "jackpot";
    if (symbol === "bars") return "binned";
    // Lemons (and the bell): spat out of the side chute onto the fairway.
    const [dx, dz] = p.lemons.dir;
    const l = Math.hypot(dx, dz) || 1;
    const vx = (dx / l) * p.lemons.speed;
    const vz = (dz / l) * p.lemons.speed;
    b.setTranslation({ x: p.lemons.at[0], y: p.lemons.at[1] + r + 0.02, z: p.lemons.at[2] }, true);
    b.setLinvel({ x: vx, y: 0, z: vz }, true);
    b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
    st.air = 0.3;
    return symbol === "bell" ? "bell" : "lemons";
  }
  if (p.kind === "jukebox") {
    const w = thumpAt(p, time);
    if (w <= 0) return null;
    const dx = pos.x - p.at[0];
    const dz = pos.z - p.at[2];
    const d = Math.hypot(dx, dz);
    // Only a ball on the floor feels it (not one in the air).
    if (d > p.reach || d < 1e-3 || Math.abs(pos.y - r - p.at[1]) > 0.04) return null;
    // A short shove outwards, strongest close in: the whole thump adds about
    // `strength` to the ball's speed right by the cabinet.
    const fall = 1 - d / p.reach;
    const a = ((p.strength * (0.25 + 0.75 * fall)) / THUMP) * 2 * w * dt;
    const v = b.linvel();
    const nx = v.x + (dx / d) * a;
    const nz = v.z + (dz / d) * a;
    b.setLinvel({ x: nx, y: v.y, z: nz }, true);
    b.setAngvel({ x: nz / r, y: 0, z: -nx / r }, true);
    return "thump";
  }
  if (p.kind === "skittlebowl") {
    if (st.shotCooldown > 0) return null;
    const c = bowlAt(p, time);
    if (!c) return null;
    if (Math.hypot(pos.x - c.x, pos.z - c.z) > p.radius + r + 0.02 || pos.y - r > c.y + p.radius) return null;
    // Knocked back the way the big ball is rolling (towards the tee), and a little aside.
    const lx = p.to[0] - p.from[0];
    const lz = p.to[2] - p.from[2];
    const l = Math.hypot(lx, lz) || 1;
    const side = Math.sign(-(pos.x - c.x) * lz + (pos.z - c.z) * lx) || 1;
    const nx = (lx / l) * p.knock + (-lz / l) * side * 0.9;
    const nz = (lz / l) * p.knock + (lx / l) * side * 0.9;
    b.setLinvel({ x: nx, y: 1.6 * Math.sqrt(GRAVITY_SCALE), z: nz }, true);
    b.setAngvel({ x: nz / r, y: 0, z: -nx / r }, true);
    st.air = 0.25;
    st.shotCooldown = 0.6;
    return "bowled";
  }
  return null;
}
