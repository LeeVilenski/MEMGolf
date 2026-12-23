// Where everything is on Mulligan's Island. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import { channel, polyFloor } from "../build";
import type { FloorPiece, Piece, Vec2, Vec3, WallPiece } from "../types";
import type { IslandBankLook } from "../islandTypes";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [29, -3], 3: [34, 19], 4: [66, 16], 5: [92, -2], 6: [88, 44], 7: [100, -38], 8: [100, -68], 9: [96, -108], 10: [92, -152], 11: [92, -192], 12: [46, -232], 13: [-76, -268], 14: [-124, -190], 15: [-112, -102], 16: [-44, -70], 17: [10, -66], 18: [-28.4, -31.6] };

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
  [-84, -196], [-92, -160], [-120, -122], [-120, -64], [-80, -50], [-62, -30], [-54, -12], [-46, 4], [-34, 12], [-20, 14.45], [-8, 14.45], [-2, 14.45], [6, 14.45], [16, 14.45], [24, 14.45], [27.2, 14.45], [27.9, 19.5],
  [30.5, 23], [33.2, 28], [33.4, 38.8], [44, 40.2], [57.5, 39.8], [58.6, 30], [60.5, 21.5], [64, 19], [70, 19], [78, 19], [86, 19.2], [89, 24], [93, 27.5], [104, 28.5], [116, 28],
  [124, 24], [130, 12], [141, -10], [158, -45], [166, -90], [168, -140], [165, -215], [120, -262], [20, -262], [-50, -236],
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
export const spot = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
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

/** An oblong: x1, z1, x2, z2. */
export type Box = [number, number, number, number];

/** Walls all the way round an outline, except where they pass through one of `gaps`. */
export function rails(hole: number, outline: Vec2[], gaps: Box[] = [], y = 0): WallPiece[] {
  const out: WallPiece[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const cuts = gaps
      .map(([x1, z1, x2, z2]): Vec2 => {
        // How much of this side is inside the gap.
        let [u, v] = [0, 1];
        for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], x1, x2], [a[1], b[1] - a[1], z1, z2]]) {
          if (Math.abs(d) < 1e-6) {
            if (p < lo || p > hi) return [0, 0];
            continue;
          }
          const [m, n] = [(lo - p) / d, (hi - p) / d];
          u = Math.max(u, Math.min(m, n));
          v = Math.min(v, Math.max(m, n));
        }
        return u < v ? [u, v] : [0, 0];
      })
      .filter(([u, v]) => v > u)
      .sort((p, q) => p[0] - q[0]);
    let at = 0;
    const point = (u: number): Vec2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    for (const [u, v] of [...cuts, [1, 1]]) {
      if ((u - at) * l > 0.1) out.push({ kind: "wall", from: to(hole, point(at)), to: to(hole, point(u)), y });
      at = Math.max(at, v);
    }
  });
  return out;
}

/** A lane of constant width along a line of points: its floor, its walls (with gaps), and a bank across the outside of every bend. */
export function lane(
  hole: number,
  line: Vec2[],
  width: number,
  opts: { surface: FloorPiece["surface"]; look: IslandBankLook; y?: number; gaps?: Box[]; rock?: string; color?: string; plain?: number[] },
): Piece[] {
  const y = opts.y ?? 0;
  const outline = channel(line, width);
  const banks = line.slice(1, -1).flatMap((p, i): Piece[] => {
    if (opts.plain?.includes(i + 1)) return [];
    const dir = (a: Vec2, b: Vec2): Vec2 => [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    const d1 = dir(line[i], p);
    const d2 = dir(p, line[i + 2]);
    const out: Vec2 = [d1[0] - d2[0], d1[1] - d2[1]];
    return bank(flat(hole, p[0] + (out[0] * width) / 2, p[1] + (out[1] * width) / 2), -out[0] as 1 | -1, -out[1] as 1 | -1, mitre(width), opts.look, y);
  });
  return [{ ...polyFloor(place(hole, outline), y), surface: opts.surface, rock: opts.rock, color: opts.color }, ...rails(hole, outline, opts.gaps, y), ...banks];
}
