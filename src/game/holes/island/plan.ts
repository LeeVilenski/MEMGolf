// Where everything is on Mulligan's Island. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import type { Piece, Vec2, WallPiece } from "../types";
import type { IslandBankLook } from "../islandTypes";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [29, -3], 3: [34, 19], 4: [66, 16], 5: [92, -2], 6: [88, 44], 7: [100, -38], 8: [100, -68], 9: [96, -108] };

/** Round the corners off a closed outline, leaving those between `keep` pairs of points alone. */
function smooth(pts: Vec2[], passes = 2): Vec2[] {
  let line = pts;
  for (let i = 0; i < passes; i++)
    line = line.flatMap((a, k): Vec2[] => {
      const b = line[(k + 1) % line.length];
      return [0.25, 0.75].map((u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    });
  return line;
}

/** The shore. Everything outside it is sea. (The straight bit is the wet sand on the first.) */
export const COAST: Vec2[] = smooth([
  [-70, -190], [-85, -110], [-60, -50], [-34, -12], [-20, 8], [-8, 14.45], [-2, 14.45], [6, 14.45], [16, 14.45], [24, 14.45], [27.2, 14.45], [27.9, 19.5],
  [30.5, 23], [33.2, 28], [33.4, 38.8], [44, 40.2], [57.5, 39.8], [58.6, 30], [60.5, 21.5], [64, 19], [70, 19], [78, 19], [86, 19.2], [89, 24], [93, 27.5], [104, 28.5], [116, 28],
  [124, 24], [130, 12], [141, -10], [158, -45], [166, -90], [160, -140], [140, -215], [30, -235],
]);

/** The lagoon the third goes round. */
export const LAGOON: Vec2[] = [[40, 21.6], [42.4, 20.2], [48.6, 20], [51, 22.4], [51, 33], [40, 33]];

/** Where the volcano stands, and how far its skirts reach. */
export const VOLCANO = { x: 25, z: -130, r: 64 };
/** The river, from the volcano to the sea: its middle line (the ninth is played across the straight part). */
export const RIVER: Vec2[] = [[66, -112], [78, -102], [88, -96.6], [96, -95.7], [120, -95.7], [134, -95.7], [146, -92], [158, -82], [176, -74]];
export const RIVER_WIDTH = 8;

const to = (hole: number, [x, z]: Vec2): Vec2 => [x + AT[hole][0], z + AT[hole][1]];
/** One of them, with a height. */
export const spot = (hole: number, x: number, z: number, y = 0): [number, number, number] => [x + AT[hole][0], y, z + AT[hole][1]];
export const flat = (hole: number, x: number, z: number): Vec2 => to(hole, [x, z]);
/** A hole's own points, on the island. */
export const place = (hole: number, pts: Vec2[]) => pts.map((p) => to(hole, p));

/**
 * How far back along the walls to cut a corner off, for a ball played down the
 * middle of a lane this wide to come off it down the middle of the next.
 * (0.243: half the bank's thickness and the ball's radius, square to a 45° face.)
 */
export const mitre = (lane: number) => lane - 0.243;

/**
 * A bank across the corner at (x, z). The hole lies towards `sx`, `sz` (1 or
 * -1) from it. It gives nearly all of a ball's pace back, both ways, so it
 * comes off at the angle it went on: a plain wall would send it wide.
 */
export function bank([x, z]: Vec2, sx: 1 | -1, sz: 1 | -1, size: number, look: IslandBankLook, y = 0): Piece[] {
  // (Drawn for a corner whose walls run off along -x and -z.)
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  const face: WallPiece = { kind: "wall", from: [x + sx * size, z], to: [x, z + sz * size], y, height: 0.9, thickness: 0.2, hidden: true, style: "shield" };
  return [face, { kind: "isleprop", item: "bank", at: [x, y, z], rotation: (turns * Math.PI) / 2, size, look }];
}
