// The stairs that flatten into a slide when the clock strikes: where each step
// is at any moment. Shared by the drawing, the physics and the ball rules.
import type { StairsPiece } from "../holes/hauntedTypes";

/** How long the steps take to tip (seconds), and how long the clock whirrs beforehand. */
export const TIP = 0.45;
export const WHIRR = 2;

/** 0 = a flight of steps, 1 = a smooth slope. */
export function slideAt(p: StairsPiece, t: number) {
  const s = p.slide;
  if (!s) return 0;
  const u = (((t / s.period + (s.phase ?? 0)) % 1) + 1) % 1;
  const at = u * s.period;
  const k = Math.min(at / TIP, (s.on - at) / TIP);
  if (at > s.on) return 0;
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
}

/** Seconds until the steps next tip. */
export function untilSlide(p: StairsPiece, t: number) {
  const s = p.slide;
  if (!s) return Infinity;
  const u = (((t / s.period + (s.phase ?? 0)) % 1) + 1) % 1;
  return (1 - u) * s.period;
}

export function flight(p: StairsPiece) {
  const dx = p.to[0] - p.from[0];
  const dz = p.to[2] - p.from[2];
  const length = Math.hypot(dx, dz);
  const run = length / p.steps;
  const rise = (p.from[1] - p.to[1]) / p.steps;
  return { ux: dx / length, uz: dz / length, length, run, rise, angle: Math.atan2(rise, run), tread: Math.hypot(run, rise) };
}

/** The middle of step i's tread (half a step down from the floor above, so both ends meet their floors when it's a slide). */
export function stepAt(p: StairsPiece, i: number): [number, number, number] {
  const f = flight(p);
  const d = (i + 0.5) * f.run;
  return [p.from[0] + f.ux * d, p.from[1] - f.rise * (i + 0.5), p.from[2] + f.uz * d];
}

/** The physics time the rules last ran at: how far the steps have tipped as far as `surfaceOf` is concerned. */
export const stairClock = { t: 0 };

export function stairsSurface(p: StairsPiece, x: number, z: number): number | null {
  const f = flight(p);
  const rx = x - p.from[0];
  const rz = z - p.from[2];
  const d = rx * f.ux + rz * f.uz;
  if (d < 0 || d > f.length || Math.abs(rz * f.ux - rx * f.uz) > p.width / 2) return null;
  const k = slideAt(p, stairClock.t);
  // Each tread sticks out a little over the one below.
  const nose = ((f.tread - f.run) / 2) * (1 - k);
  const i = Math.max(0, Math.min(p.steps - 1, Math.floor((d - nose) / f.run)));
  return p.from[1] - f.rise * (i + 0.5) - k * f.rise * (d / f.run - i - 0.5);
}
