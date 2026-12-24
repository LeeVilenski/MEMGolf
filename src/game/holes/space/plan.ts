// Where everything is on Eagle Station. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import type { FloorPiece, Piece, Vec2, Vec3 } from "../types";
import type { SpaceBankLook, SpacePropPiece } from "../spaceTypes";
import { polyFloor } from "../build";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [18, -6], 3: [39, -13], 4: [86, -8], 5: [112, -9], 6: [140, -9], 7: [88, 34], 8: [118, 34], 9: [146, 31],
  // (Nowhere near the station: the Moon, somebody else's spaceship, an asteroid, the edge of a black hole, and the bridge.)
  10: [0, 600], 11: [44, 606], 12: [86, 604], 13: [0, -600], 14: [42, -598], 15: [82, -600], 16: [0, 900], 17: [300, 600], 18: [400, 900],
};

export const flat = (hole: number, x: number, z: number): Vec2 => [x + AT[hole][0], z + AT[hole][1]];
export const spot = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
export const place = (hole: number, pts: Vec2[]) => pts.map(([x, z]) => flat(hole, x, z));

/** The floor of the arrivals hall. Everything outside it is space. */
export const DECK: Vec2[] = [[-9, -11], [-3, -17], [56, -21], [66, -21], [70, -16], [70, 11], [64, 17], [-3, 21], [-9, 15]];

/** The ring: the canteen, the farm and the freezer. */
export const RING: Vec2[] = [[78, -14], [82, -18], [164, -18], [168, -14], [168, 14], [164, 18], [82, 18], [78, 14]];
/** Outside, on top of the hull. There's nothing round the edge of this one. */
export const HULL: Vec2[] = [[82, 32], [86, 28], [174, 28], [178, 32], [178, 63], [174, 67], [86, 67], [82, 63]];
const disc = (x: number, z: number, r: number, n = 48, wob = 0): Vec2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = r * (1 + wob * (Math.sin(a * 3 + 1) * 0.6 + Math.sin(a * 7) * 0.4));
    return [x + Math.cos(a) * k, z + Math.sin(a) * k] as Vec2;
  });
/** As much of the Moon as you can see. */
export const MOONLAND = disc(58, 614, 175, 64);
/** The deck of the saucer. */
export const SAUCER = disc(56, -585, 66, 72);
/** The asteroid. */
export const ROCK = disc(17.2, 916, 27.5, 44, 0.05);
/** What's left of space round the black hole. */
export const BRINK: Vec2[] = [[297, 597], [333.5, 597], [333.5, 634], [297, 634]];
export const BRIDGE: Vec2[] = [[393, 896], [397, 892], [437, 892], [441, 896], [441, 932], [437, 936], [397, 936], [393, 932]];

/** The ground a hole's on. (None of the last nine's anywhere near the rest.) */
export const decksOf = (n: number) => (n < 10 ? [DECK, RING, HULL] : n < 13 ? [MOONLAND] : n < 16 ? [SAUCER] : n === 16 ? [ROCK] : n === 17 ? [BRINK] : [BRIDGE]);

export const as = (hole: number, pts: Vec2[], surface: FloorPiece["surface"]): FloorPiece => ({ ...polyFloor(place(hole, pts)), surface });
export const box = (x1: number, z1: number, x2: number, z2: number): Vec2[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
export const solid = (hole: number, x: number, z: number, radius: number, height: number): Piece => ({ kind: "post", at: spot(hole, x, z), radius, height, style: "pump", hidden: true });

/** A trough of plants (or whatever they've got round here) across a lane, to go round. */
export const planter = (hole: number, a: Vec2, b: Vec2, item: SpacePropPiece["item"] = "planter"): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y: 0, height: 0.7, thickness: 0.5, hidden: true },
  { kind: "spaceprop", item, at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];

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

/** A padded rail that gives a ball its pace back, like a bank, wherever it's needed. */
export const buffer = (hole: number, a: Vec2, b: Vec2): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y: 0, height: 0.6, thickness: 0.2, hidden: true, style: "shield" },
  { kind: "spaceprop", item: "buffer", at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];
/** Something round and flat on the floor. */
export const patch = (x: number, z: number, rx: number, rz = rx, n = 20): Vec2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, z + Math.sin((i / n) * Math.PI * 2) * rz] as Vec2);
