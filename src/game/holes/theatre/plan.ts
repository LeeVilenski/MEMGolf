// Where everything is in The Royal Albatross. The whole theatre is one place: the
// street's to the south, the foyer behind the glass doors, the box office off to
// the west of it, and each hole is drawn where it really stands.
import type { FloorPiece, Piece, StripPiece, Vec2, Vec3, WallPiece } from "../types";
import { floor } from "../build";

/** The street's at 0; the foyer and the terrace outside its doors are one up, and the circle landing five above that. */
export const FOYER = 1;
export const CIRCLE = 6;

/** The pit's on the ground, the front of the stalls and the stage are above it, and the dress circle's above everybody. */
export const [PIT, STALLS, STAGE, BALCONY] = [0, 2, 3, 12];

/** The cellar under the stage, the catwalks, and the lowest of the thunder gantries. */
export const [CELLAR, FLIES, GANTRY] = [0, 22, 9];

/** Where each hole's own drawing starts, on the map of the theatre. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [-27, -24], 3: [-1, -27],
  // North of the foyer, all in one: the circle's horseshoe, the stalls in front of it, the pit and the stage.
  4: [-3, -87.5], 5: [-0.75, -56], 6: [-5, -109.5],
  // Three acts on the one stage.
  7: [-3, -139.5], 8: [-5, -136], 9: [-3, -140.5],
  // Through the stage door: the dressing rooms, wardrobe, the paint shop and the cellar, each a room of its own.
  10: [-4, -175], 11: [-4, -215], 12: [-9, -262], 13: [-6, -310],
  // Act two, back on the stage. (The chariots need more of it than there is: the back wall's been moved.)
  14: [-4, -149], 15: [-6, -142.1],
  // Over it, up in the flies; the gantries down the side of the tower; and the whole house for the finale.
  16: [-6, -145], 17: [-8.5, -360], 18: [-9.5, -134.6] };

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

/** Shiny brass let into a wall that runs along x at z, facing `faces` (1: south): the ball comes off it as it went on. */
export function mirrorRail(hole: number, x1: number, x2: number, z: number, faces: 1 | -1, y: number): Piece[] {
  const at = z + faces * 0.08;
  return [
    { kind: "wall", from: at2(hole, x1, at), to: at2(hole, x2, at), y, height: 0.7, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "houseprop", item: "kickplate", at: at3(hole, (x1 + x2) / 2, z, y), rotation: Math.PI / 2, size: x2 - x1 },
  ];
}
