// Where everything is in The Royal Albatross. The whole theatre is one place: the
// street's to the south, the foyer behind the glass doors, the box office off to
// the west of it, and each hole is drawn where it really stands.
import type { FloorPiece, Piece, StripPiece, Vec2, Vec3, WallPiece } from "../types";
import { floor } from "../build";

/** The street's at 0; the foyer and the terrace outside its doors are one up, and the circle landing five above that. */
export const FOYER = 1;
export const CIRCLE = 6;

/** Where each hole's own drawing starts, on the map of the theatre. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [-27, -24], 3: [-1, -27] };

export const at3 = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
export const at2 = (hole: number, x: number, z: number): Vec2 => [x + AT[hole][0], z + AT[hole][1]];

export function lay(hole: number, x1: number, z1: number, x2: number, z2: number, y: number, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece {
  const [ox, oz] = AT[hole];
  return { ...floor(x1 + ox, z1 + oz, x2 + ox, z2 + oz, y), surface, ...extra };
}

/** Walls along a line of a hole's own points. */
export function rail(hole: number, points: Vec2[], y: number, opts: Partial<WallPiece> = {}): WallPiece[] {
  return points.slice(1).map((b, i) => ({ kind: "wall" as const, from: at2(hole, ...points[i]), to: at2(hole, ...b), y, ...opts }));
}

/** The slope of a flight of stairs, running north. */
export function flight(hole: number, x1: number, x2: number, foot: number, top: number, low: number, high: number, style: StripPiece["style"]): StripPiece {
  const x = (x1 + x2) / 2;
  return { kind: "strip", from: at3(hole, x, foot, low), to: at3(hole, x, top, high), width: x2 - x1, style };
}

/**
 * A small brass bank tucked into the corner at (x, z), `size` along each wall. The hole lies
 * towards `sx`, `sz` (1 or -1) from it. It's there to be used, or passed on the inside.
 */
export const BANK = 2.1;
export function bank(hole: number, x: number, z: number, sx: 1 | -1, sz: 1 | -1, y: number, size = BANK): Piece[] {
  const [cx, cz] = at2(hole, x, z);
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  return [
    { kind: "wall", from: [cx + sx * size, cz], to: [cx, cz + sz * size], y, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "houseprop", item: "bank", at: [cx, y, cz], rotation: (turns * Math.PI) / 2, size },
  ];
}
