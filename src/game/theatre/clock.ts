// When things happen in the theatre, as plain functions of physics time: the
// game, the computer players' practice putts and the drawing all go by these.
import type { CarpetPiece, ChandelierPiece } from "../holes/theatreTypes";

const wrap = (t: number, period: number) => ((t % period) + period) % period;
const smooth = (u: number) => u * u * (3 - 2 * u);

// ------------------------------------------------------------------ the red carpet

export const CARPET = { unroll: 1.8, lie: 0.6, roll: 2.2, carry: 1.8, tell: 0.9, thick: 0.34 };

export interface CarpetNow {
  phase: "unroll" | "lie" | "roll" | "carry" | "wait";
  /** The stretch of it that's lying flat: from `tail` (the street end) up to `front`. */
  tail: number;
  front: number;
  /** Where the roll is, how fat (1: all of it's on the roll), and which way it's going (z per second). */
  at: number;
  fat: number;
  going: number;
  /** While it's carried: how far down. While they wait: how far they've drawn back to kick it (0 to 1). */
  u: number;
}

export function carpetAt(p: Pick<CarpetPiece, "from" | "to" | "period">, time: number): CarpetNow {
  let t = wrap(time, p.period);
  const len = p.from - p.to;
  if (t < CARPET.unroll) {
    // Kicked hard, and slowing up as it runs out.
    const s = t / CARPET.unroll;
    const at = p.from - len * (1 - Math.pow(1 - s, 1.6));
    return { phase: "unroll", tail: p.from, front: at, at, fat: (at - p.to) / len, going: (-len * 1.6 * Math.pow(1 - s, 0.6)) / CARPET.unroll, u: s };
  }
  t -= CARPET.unroll;
  if (t < CARPET.lie) return { phase: "lie", tail: p.from, front: p.to, at: p.to, fat: 0, going: 0, u: t / CARPET.lie };
  t -= CARPET.lie;
  if (t < CARPET.roll) {
    const s = t / CARPET.roll;
    const at = p.from - len * s;
    return { phase: "roll", tail: at, front: p.to, at, fat: s, going: -len / CARPET.roll, u: s };
  }
  t -= CARPET.roll;
  if (t < CARPET.carry) {
    const u = smooth(t / CARPET.carry);
    return { phase: "carry", tail: p.from, front: p.from, at: p.to + len * u, fat: 1, going: 0, u };
  }
  const left = p.period - (CARPET.unroll + CARPET.lie + CARPET.roll + CARPET.carry) - (t - CARPET.carry);
  return { phase: "wait", tail: p.from, front: p.from, at: p.from, fat: 1, going: 0, u: Math.max(0, 1 - left / CARPET.tell) };
}
/** How thick the roll is (its radius). */
export const rollRadius = (c: CarpetNow) => 0.1 + (CARPET.thick - 0.1) * Math.sqrt(Math.max(0, c.fat));

// ------------------------------------------------------------------ the till

export const DRAWER = { out: 0.09, open: 0.7, shut: 0.6 };
/** How far out the drawer is (0 to 1), this long after it went. */
export function drawerAt(since: number) {
  if (since < 0 || since > DRAWER.out + DRAWER.open + DRAWER.shut) return 0;
  if (since < DRAWER.out) return since / DRAWER.out;
  return 1 - smooth(Math.max(0, (since - DRAWER.out - DRAWER.open) / DRAWER.shut));
}

// ------------------------------------------------------------------ the chandelier

export const WINCH = { lower: 1.1, raise: 1.7, high: 8.5 };
/** Is it down, and how high its platform is off the floor. */
export function ringAt(p: Pick<ChandelierPiece, "period" | "down">, time: number): { down: boolean; h: number; left: number; /** On its way down. */ coming?: boolean } {
  const t = wrap(time, p.period);
  if (t < p.down) return { down: true, h: 0, left: p.down - t };
  if (t < p.down + WINCH.raise) return { down: false, h: WINCH.high * smooth((t - p.down) / WINCH.raise), left: 0 };
  if (t > p.period - WINCH.lower) return { down: false, h: WINCH.high * (1 - smooth((t - p.period + WINCH.lower) / WINCH.lower)), left: 0, coming: true };
  return { down: false, h: WINCH.high, left: 0 };
}
