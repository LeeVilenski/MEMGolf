// The Pub's timed things, worked out from the physics clock alone, so the ball
// rules (and the CPU's practice putts) can read them as well as the drawing.
import type { DimPiece, ShutterPiece } from "../holes/pubTypes";

/** How far down the shutter is at time t: 0 = up (open), 1 = all the way down. */
export function shutterDown(p: ShutterPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const shut = p.shut ?? 0.4;
  // The cycle starts open; it slides down over the first fifth of the shut
  // spell, stays down, then rolls back up over the last fifth.
  const start = 1 - shut;
  if (u < start) return 0;
  const k = (u - start) / shut;
  const e = (x: number) => x * x * (3 - 2 * x);
  if (k < 0.2) return e(k / 0.2);
  if (k > 0.8) return e((1 - k) / 0.2);
  return 1;
}

/** Seconds until the shutter next starts to come down. */
export function shutterWarning(p: ShutterPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const start = 1 - (p.shut ?? 0.4);
  return u < start ? (start - u) * p.period : Infinity;
}

/** How dark it is at time t (0 = lights up, 1 = lights down). */
export function dimAt(p: DimPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const s = u * p.period;
  if (s > p.length) return 0;
  // Snap off, flicker, and fade back.
  const fadeIn = Math.min(1, s / 0.25);
  const fadeOut = Math.min(1, (p.length - s) / 0.6);
  return Math.min(fadeIn, fadeOut);
}
