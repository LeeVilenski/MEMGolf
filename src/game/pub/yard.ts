// The yard of ale (Pub hole 18): a long glass tube that carries the ball the
// length of the pub. Pure rules, shared by the real ball (which rides it, so
// you watch it rattle along) and the CPU's practice putts (which skip to the end).
import type { TubePiece } from "../holes/pubTypes";

/** Is the ball rolling into the funnel's mouth? */
export function tubeEntry(p: TubePiece, pos: { x: number; y: number; z: number }, v: { x: number; z: number }, r: number) {
  const [mx, my, mz] = p.points[0];
  if (Math.hypot(pos.x - mx, pos.z - mz) > p.mouth) return false;
  if (pos.y - r > my + 0.25 || pos.y - r < my - 0.1) return false;
  // Coming in through the mouth, not just brushing past its back.
  return v.x * p.inDir[0] + v.z * p.inDir[1] > 0.2;
}

/** Total length of the tube's centre line. */
export function tubeLength(p: TubePiece) {
  let l = 0;
  for (let i = 1; i < p.points.length; i++) {
    const [a, b] = [p.points[i - 1], p.points[i]];
    l += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return l;
}

/** Point `s` units along the centre line. */
export function tubePoint(p: TubePiece, s: number) {
  let left = Math.max(0, s);
  for (let i = 1; i < p.points.length; i++) {
    const [a, b] = [p.points[i - 1], p.points[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (left <= l || i === p.points.length - 1) {
      const k = l > 0 ? Math.min(1, left / l) : 1;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k };
    }
    left -= l;
  }
  const e = p.points[p.points.length - 1];
  return { x: e[0], y: e[1], z: e[2] };
}

/** Speed a ball that was too slow rolls back out of the funnel at. */
const BACK_OUT = 1.6;

export interface TubeOutcome {
  /** It hadn't the pace: out of the funnel again, the way it came. */
  back: boolean;
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
}

/** What happens to a ball that went in at `speed`: rolls back out, or leaves the bulb (where, how fast). */
export function tubeExit(p: TubePiece, speed: number, r: number): TubeOutcome {
  const back = speed < p.minSpeed;
  const end = back ? p.points[0] : p.points[p.points.length - 1];
  const [dx, dz] = back ? [-p.inDir[0], -p.inDir[1]] : p.exitDir;
  // The climb soaks up the first `minSpeed` of pace.
  const out = back ? BACK_OUT : (p.keep ?? 2) * (speed - p.minSpeed);
  const l = Math.hypot(dx, dz) || 1;
  return {
    back,
    pos: { x: end[0] + (dx / l) * 0.12, y: end[1] + r, z: end[2] + (dz / l) * 0.12 },
    vel: { x: (dx / l) * out, y: 0, z: (dz / l) * out },
  };
}

/** How fast the ball appears to travel through the glass (purely for show). */
export function tubeRideSpeed(speed: number) {
  return Math.max(4, Math.min(11, speed * 1.4));
}
