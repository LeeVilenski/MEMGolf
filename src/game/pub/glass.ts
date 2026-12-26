// The shape of the yard of ale's glass, worked out once and shared by the glass
// you see (gardenPieces.tsx) and the ball rolling along inside it (rideTube.ts),
// so the one can't stray out of the other.
import * as THREE from "three";
import type { TubePiece } from "../holes/pubTypes";

/** Radius of the glass pipe (m). */
export const GLASS_R = 0.13;
/** The pipe's centre line is this far above the piece's points: the ball rolls in off the bar along its bottom. */
const LIFT = 0.11;
/** The bulb: its radius, and its middle above the last of the piece's points. */
export const BULB_R = 0.36;
export const BULB_UP = 0.2;

export interface GlassPath {
  /** Centre line of the pipe, as far as the back of the bulb. */
  pipe: THREE.CatmullRomCurve3;
  /** Once round the inside of the bulb and out of the front of it: where the ball's middle goes. */
  bulb: THREE.CatmullRomCurve3;
  pipeLength: number;
  bulbLength: number;
  /** Highest point of the pipe's centre line, above where it starts. */
  rise: number;
}

const made = new WeakMap<TubePiece, Map<number, GlassPath>>();

/** The glass, and the way through it for a ball of this radius. */
export function glassPath(p: TubePiece, ballR: number): GlassPath {
  let byRadius = made.get(p);
  if (!byRadius) made.set(p, (byRadius = new Map()));
  const known = byRadius.get(ballR);
  if (known) return known;

  const [ex, ey, ez] = p.points[p.points.length - 1];
  const l = Math.hypot(p.exitDir[0], p.exitDir[1]) || 1;
  const [fx, fz] = [p.exitDir[0] / l, p.exitDir[1] / l];
  /** A spot in the bulb: this far forward of its middle, this far to the right, this high above the course. */
  const at = (forward: number, right: number, up: number) => new THREE.Vector3(ex + fx * forward + fz * right, ey + up, ez + fz * forward - fx * right);

  const back = at(-0.29, 0, LIFT + 0.09);
  const pipe = new THREE.CatmullRomCurve3([...p.points.slice(0, -1).map(([x, y, z]) => new THREE.Vector3(x, y + LIFT, z)), back], false, "centripetal");
  pipe.arcLengthDivisions = 1200;
  const low = back.y - ey - Math.max(0, GLASS_R - ballR);
  const bulb = new THREE.CatmullRomCurve3(
    [
      at(-0.29, 0, low),
      at(-0.12, 0.1, 0.12),
      at(0.05, 0.2, 0.14),
      at(0.19, 0.08, 0.14),
      at(0.17, -0.11, 0.13),
      at(0.02, -0.19, 0.12),
      at(-0.14, -0.13, 0.1),
      at(-0.12, -0.02, ballR + 0.01),
      at(0, 0, ballR),
      // (Where yard.ts lets it go.)
      at(0.12, 0, ballR),
    ],
    false,
    "centripetal",
  );
  let top = -Infinity;
  for (let i = 0; i <= 200; i++) top = Math.max(top, pipe.getPoint(i / 200).y);
  const path = { pipe, bulb, pipeLength: pipe.getLength(), bulbLength: bulb.getLength(), rise: top - pipe.points[0].y };
  byRadius.set(ballR, path);
  return path;
}
