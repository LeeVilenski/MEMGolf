// The yard of ale (Pub hole 18): a long glass tube that carries the ball the
// length of the pub. Pure rules, shared by the real ball (which rides it, so
// you watch it roll along: rideTube.ts) and the CPU's practice putts (which skip to the end).
import type { TubePiece } from "../holes/pubTypes";

/** Is the ball rolling into the funnel's mouth? */
export function tubeEntry(p: TubePiece, pos: { x: number; y: number; z: number }, v: { x: number; z: number }, r: number) {
  const [mx, my, mz] = p.points[0];
  if (Math.hypot(pos.x - mx, pos.z - mz) > p.mouth) return false;
  if (pos.y - r > my + 0.25 || pos.y - r < my - 0.1) return false;
  // Coming in through the mouth, not just brushing past its back.
  return v.x * p.inDir[0] + v.z * p.inDir[1] > 0.2;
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
