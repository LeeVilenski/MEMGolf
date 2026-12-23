// Where everything is on Mulligan's Island. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import type { Piece, Vec2, WallPiece } from "../types";
import type { IslandBankLook } from "../islandTypes";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [29, -3], 3: [34, 19] };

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
  [30.5, 23], [33.2, 28], [33.4, 38.8], [44, 40.2], [57.5, 39.8], [59, 28], [64, 19], [78, 9], [104, 2], [140, -20], [175, -70], [180, -140], [140, -215], [30, -235],
]);

/** The lagoon the third goes round. */
export const LAGOON: Vec2[] = [[40, 21.6], [42.4, 20.2], [48.6, 20], [51, 22.4], [51, 33], [40, 33]];

const to = (hole: number, [x, z]: Vec2): Vec2 => [x + AT[hole][0], z + AT[hole][1]];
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
export function bank([x, z]: Vec2, sx: 1 | -1, sz: 1 | -1, size: number, look: IslandBankLook): Piece[] {
  // (Drawn for a corner whose walls run off along -x and -z.)
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  const face: WallPiece = { kind: "wall", from: [x + sx * size, z], to: [x, z + sz * size], y: 0, height: 0.9, thickness: 0.2, hidden: true, style: "shield" };
  return [face, { kind: "isleprop", item: "bank", at: [x, 0, z], rotation: (turns * Math.PI) / 2, size, look }];
}
