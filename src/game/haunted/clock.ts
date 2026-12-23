// The clock strikes: every `period` seconds, for `on` seconds, something in the
// house changes. All on physics time, so the game, the CPU's practice putts and
// the drawing agree about when.
import type { BookdoorPiece, DancePiece, JackPiece, Strike, TrainPiece } from "../holes/hauntedTypes";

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

/** How far round a swinging bookcase is (radians about y). It opens and shuts gently: there may be a ball behind it. */
export function bookdoorAngle(p: BookdoorPiece, t: number) {
  const s = sinceStrike(p.strike, t);
  const k = Math.max(0, Math.min(1, s / 1.1, (p.strike.on - s) / 1.1));
  return (p.flip ? Math.PI : 0) + p.open * k * k * (3 - 2 * k);
}

/** Seconds since Jack last sprang up. */
export const sinceJack = (p: JackPiece, t: number) => ((t % p.period) + p.period) % p.period;

/** Where car i of the train is, and its heading (a yaw: 0 is +z). */
export function carAt(p: TrainPiece, i: number, t: number) {
  // Evenly spaced along the track, near enough.
  const a = (t / p.period) * Math.PI * 2 - i * 0.36;
  const dx = -Math.sin(a) * p.rx;
  const dz = Math.cos(a) * p.rz;
  return { x: p.at[0] + Math.cos(a) * p.rx, z: p.at[2] + Math.sin(a) * p.rz, yaw: Math.atan2(dx, dz) };
}
