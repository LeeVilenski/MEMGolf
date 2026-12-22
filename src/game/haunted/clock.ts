// The clock strikes: every `period` seconds, for `on` seconds, something in the
// house changes. All on physics time, so the game, the CPU's practice putts and
// the drawing agree about when.
import type { DancePiece, Strike } from "../holes/hauntedTypes";

/** The clock whirrs for this long before it strikes. */
export const WHIRR = 2;

/** Seconds since it last struck (it's still striking while this is under `on`). */
export function sinceStrike(s: Strike, t: number) {
  const u = (((t / s.period + (s.phase ?? 0)) % 1) + 1) % 1;
  return u * s.period;
}
export const striking = (s: Strike, t: number) => sinceStrike(s, t) < s.on;
export const untilStrike = (s: Strike, t: number) => s.period - sinceStrike(s, t);

/** How long the ghosts have been dancing for by time t (they stop while it strikes). */
function danced(s: Strike, t: number) {
  const c = t / s.period + (s.phase ?? 0);
  const n = Math.floor(c);
  return n * (s.period - s.on) + Math.max(0, (c - n) * s.period - s.on);
}

/** Where couple i of a ring is: its angle, place, and the way it's going (x, z). */
export function dancerAt(p: DancePiece, ring: number, i: number, t: number) {
  const g = p.rings[ring];
  const a = (i / g.n + (g.phase ?? 0) + (g.dir * danced(p.strike, t)) / g.period) * Math.PI * 2;
  return { a, x: p.at[0] + Math.cos(a) * g.r, z: p.at[2] + Math.sin(a) * g.r, dx: -Math.sin(a) * g.dir, dz: Math.cos(a) * g.dir };
}
