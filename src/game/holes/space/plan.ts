// Where everything is on Eagle Station. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import type { Piece, Vec2, Vec3 } from "../types";
import type { SpaceBankLook } from "../spaceTypes";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [18, -6], 3: [39, -13] };

export const flat = (hole: number, x: number, z: number): Vec2 => [x + AT[hole][0], z + AT[hole][1]];
export const spot = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
export const place = (hole: number, pts: Vec2[]) => pts.map(([x, z]) => flat(hole, x, z));

/** The floor of the arrivals hall. Everything outside it is space. */
export const DECK: Vec2[] = [[-9, -11], [-3, -17], [56, -21], [66, -21], [70, -16], [70, 11], [64, 17], [-3, 21], [-9, 15]];

/** The Moon: a long way down, and in line with the shaft on the third. */
export const MOON = { at: [44, -118, -150] as Vec3, r: 84 };

/**
 * How far back along the walls to cut a corner off, for a ball played down the
 * middle of a lane this wide to come off it down the middle of the next.
 * (0.243: half the bank's thickness and the ball's radius, square to a 45° face.)
 */
export const mitre = (lane: number) => lane - 0.243;

/**
 * A bank across the corner at (x, z). The hole lies towards `sx`, `sz` (1 or
 * -1) from it. It gives nearly all of a ball's pace back, both ways, so it
 * comes off at the angle it went on.
 */
export function bank([x, z]: Vec2, sx: 1 | -1, sz: 1 | -1, size: number, look: SpaceBankLook): Piece[] {
  // (Drawn for a corner whose walls run off along -x and -z.)
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  return [
    { kind: "wall", from: [x + sx * size, z], to: [x, z + sz * size], y: 0, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "spaceprop", item: "bank", at: [x, 0, z], rotation: (turns * Math.PI) / 2, size, look },
  ];
}
