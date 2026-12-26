// Holes 13 to 15: the laboratory, the hall of mirrors up in the attic, and the
// chapel with its organ. Each is a room of its own. (See plan.ts.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3 } from "../types";
import { arcPoints, channel, floor, polyFloor, walls } from "../build";
import { hill } from "../contours";
import { bank } from "./bank";
import { FLOOR_Y as Y } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], more: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...more });
const at3 = (x: number, z: number, y = Y): Vec3 => [x, y, z];
const wall = (pts: Vec2[], height = 0.6, more: object = {}) => walls(pts, { y: Y, height, style: "ebony", ...more });
const INDOORS = { course: "haunted", noScenery: true, setting: "manor", throughRoom: true, wallStyle: "ebony" } as const;

// ------------------------------------------------------------------ 13. The Laboratory

/** The way round the benches. */
const LANES: Vec2[] = [[29.2, 28.6], [10, 28.6], [10, 19], [27, 19], [27, 8], [11, 8]];
const WAY = channel(LANES, 4.4);
/** The vat, sunk between the first lane and the second. */
export const VAT = { x1: 12.2, z1: 21.2, x2: 31.9, z2: 26.4 };
export const TABLE = { x: 16, z: 24.05, w: 2.6, d: 2.5, y: Y + 0.8 };
const plank: StripPiece = { kind: "strip", from: at3(23.1, 26.92), to: [TABLE.x + TABLE.w / 2, TABLE.y, 24.42], width: 1.5, style: "plank" };

const laboratory: HoleDef = {
  ...INDOORS,
  id: "haunted-13",
  number: 13,
  name: "The Laboratory",
  par: 5,
  tee: at3(27, 28.6),
  cup: at3(14.6, 8),
  teeAim: at3(16, 25.5),
  storey: -3,
  flyover: [at3(12, 28.4), at3(10, 26), at3(10.2, 19.4), at3(26, 19), at3(27, 9)],
  parSign: { at: at3(23.6, 26.4, Y + 0.58), rotation: 1.1, post: 1.5 },
  powerups: [at3(9.4, 28.8), at3(27.6, 17.6)],
  shortcutHint: "Up the plank and stop dead on the operating table. The lightning does the rest: it throws the ball right over the room to the cup.",
  pits: [[[VAT.x1 - 0.1, VAT.z1 - 0.1], [VAT.x2 + 0.5, VAT.z1 - 0.1], [VAT.x2 + 0.5, VAT.z2 + 0.1], [VAT.x1 - 0.1, VAT.z2 + 0.1]]],
  pieces: [
    as(polyFloor(WAY, Y), "lab"),
    ...wall(WAY, 0.6, { closed: true, cut: [plank] }),
    plank,
    ...bank([7.8, 30.8], 1, -1, 3.3, "lab"),
    ...bank([7.8, 16.8], 1, 1, 3.3, "lab"),
    ...bank([29.2, 21.2], -1, -1, 3.3, "lab"),
    ...bank([29.2, 5.8], -1, 1, 3.3, "lab"),
    as(floor(TABLE.x - TABLE.w / 2, TABLE.z - TABLE.d / 2, TABLE.x + TABLE.w / 2, TABLE.z + TABLE.d / 2, TABLE.y), "steel", { thickness: 0.2, roll: 2.6 }),
    { kind: "machine", at: [TABLE.x, TABLE.y, TABLE.z], size: [TABLE.w * 0.32, TABLE.d * 0.32], maxSpeed: 0.3 },
    { kind: "acid", rect: [VAT.x1, VAT.z1, VAT.x2, VAT.z2], y: Y - 0.55 },
    { kind: "arc", a: at3(7.75, 23.9), b: at3(12.25, 23.9), period: 4.2, on: 1.7 },
    { kind: "arc", a: at3(19.4, 16.75), b: at3(19.4, 21.25), period: 3.6, on: 1.5, phase: 0.4 },
    { kind: "arc", a: at3(24.75, 13.4), b: at3(29.25, 13.4), period: 4.8, on: 2, phase: 0.7 },
  ],
};

// ------------------------------------------------------------------ 14. The Hall of Mirrors

const A = { x1: 7, z1: 4, x2: 27, z2: 28.6 };
const strike = { period: 16, on: 4, phase: 0.45 };
const T14: Vec2 = [10, 26.4];
const CUP14: Vec2 = [16.8, 6.8];
const R = 0.072;
/** The faces the ball comes off, true, when they're lined up. */
const M1: Vec2 = [20.4 + R, 16];
const M2: Vec2 = [14 - R, 9.6];
/** A looking glass on a wall with nothing behind it. */
const empty = (x: number, z: number, nx: number, nz: number, width = 1.9): Piece => ({ kind: "mirror", at: at3(x + nx * 0.19, z + nz * 0.19), yaw: Math.atan2(nx, nz), width, empty: true });

/** Something under a dust sheet, right in the way up the east side. */
export const WARDROBE = { x: 25.4, z: 19.4, r: 0.72 };

const mirrors: HoleDef = {
  ...INDOORS,
  id: "haunted-14",
  number: 14,
  name: "The Hall of Mirrors",
  // The attic floor's bowed up over the beams, and sagged beyond them.
  contours: {
    y: Y,
    shapes: [
      hill([19.6, 7], [2, 2], 0.3),
      hill([22.9, 7.8], [1.8, 2], -0.22),
      hill([16.3, 10], [1.5, 1.3], 0.21),
    ],
  },
  par: 4,
  tee: at3(...T14),
  cup: at3(...CUP14),
  teeAim: at3(16, 26.4),
  storey: 3,
  flyover: [at3(17, 26.4), at3(25.2, 26), at3(25.2, 14.6), at3(15.4, 14.2), at3(15.2, 7.6)],
  parSign: { at: at3(14.2, 24.2, Y + 0.58), rotation: -1.1, post: 1.5 },
  powerups: [at3(23.6, 22), at3(9, 19.4)],
  shortcutHint: "Not down the corridor but through the hall of mirrors: when the clock strikes, the two that turn stop in line. Off the one the moonlight falls on, on to the other, and in.",
  pieces: [
    as(floor(A.x1, A.z1, A.x2, A.z2, Y), "attic"),
    ...wall([[A.x1, A.z1], [A.x2, A.z1], [A.x2, A.z2], [A.x1, A.z2]], 0.6, { closed: true }),
    // The way round: east, north, west and north again, with a bank to play off at every turn.
    ...wall([[13.4, 24.2], [22.4, 24.2], [22.4, 17], [20.6, 17]]),
    ...wall([[7, 17], [18.5, 17]]),
    ...wall([[13.2, 17], [13.2, 4]]),
    ...wall([[13.2, 11], [14, 11]]),
    ...wall([[17, 11], [27, 11]]),
    ...bank([27, 28.6], -1, -1, 3.8, "trunk"),
    ...bank([27, 11], -1, 1, 4.8, "trunk"),
    ...bank([13.2, 17], 1, -1, 4.6, "trunk"),
    ...bank([13.2, 4], 1, 1, 4.6, "trunk"),
    { kind: "mirror", at: at3(...M1), yaw: -Math.PI / 2, width: 0.18, turns: 1, strike },
    { kind: "mirror", at: at3(...M2), yaw: Math.PI / 2, width: 0.18, turns: -1, strike, focus: CUP14 },
    // These ones have nobody in them.
    empty(9.6, 17, 0, 1, 2.2),
    empty(15, 17, 0, 1, 2.2),
    empty(7, 21.6, 1, 0, 2.2),
    empty(22.4, 20.6, -1, 0, 2.2),
    empty(17.6, 24.2, 0, -1, 2.2),
    empty(19.4, 28.6, 0, -1, 2.2),
    empty(21.6, 11, 0, 1, 2.2),
    empty(22, 4, 0, 1, 2.2),
    ...walls(arcPoints(WARDROBE.x, WARDROBE.z, WARDROBE.r, 0, Math.PI * 1.75, 7), { closed: true, y: Y, height: 1.6, style: "ebony" }).map((w): Piece => ({ ...w, hidden: true })),
    // Just enough moonlight to make you wonder about the first of them.
    { kind: "moonbeam", points: [at3(M1[0], M1[1], Y + 1.1)], strike, show: strike.on },
  ],
};

// ------------------------------------------------------------------ 15. The Organ

export const KEYS = { x1: 4.6, z1: 14.6, x2: 31.6, z2: 22.6 };
const AISLE = { x1: 15.7, x2: 20.3, z2: 34.8 };
export const PIPES = [12.4, 15.2, 18, 20.8, 23.6];
const chimes = { period: 14, on: 3.5, phase: 0.55 };
const around: Vec2[] = [[4.8, KEYS.z1], [4.8, 2.6], [31.4, 2.6], [31.4, 12.6], [21.6, 12.6], [21.6, 8.6], [27.4, 8.6], [27.4, 6.6], [8.8, 6.6], [8.8, KEYS.z1]];

const organ: HoleDef = {
  ...INDOORS,
  id: "haunted-15",
  number: 15,
  name: "The Organ",
  par: 5,
  tee: at3(18, 33.4),
  cup: at3(23.4, 10.6),
  teeAim: at3(18, 18),
  storey: 4,
  flyover: [at3(18, 18), at3(7.6, 17.4), at3(6.8, 14), at3(6.8, 5), at3(29, 4.8)],
  parSign: { at: at3(21.4, 30.6, Y - 0.6), rotation: -0.5 },
  powerups: [at3(29.6, 17.2), at3(6.8, 9.4)],
  shortcutHint: "When the clock strikes, one of the two pipes on the ends breathes in: watch the dust. You can't see either from the tee, so play it off the wall of the aisle, and it's blown out over the wall to the cup. The others breathe out.",
  pieces: [
    as(floor(AISLE.x1, KEYS.z2, AISLE.x2, AISLE.z2, Y), "aisle"),
    as(floor(KEYS.x1, KEYS.z1, KEYS.x2, KEYS.z2, Y), "oak", { invisible: true }),
    as(polyFloor(around, Y), "flags"),
    ...wall([[AISLE.x1, KEYS.z2], [AISLE.x1, AISLE.z2], [AISLE.x2, AISLE.z2], [AISLE.x2, KEYS.z2]]),
    ...wall([[AISLE.x1, KEYS.z2], [KEYS.x1, KEYS.z2], [KEYS.x1, KEYS.z1], [4.8, KEYS.z1]]),
    ...wall([[AISLE.x2, KEYS.z2], [KEYS.x2, KEYS.z2], [KEYS.x2, KEYS.z1], [8.8, KEYS.z1]], 0.8),
    ...wall([[4.8, KEYS.z1], [4.8, 2.6], [31.4, 2.6], [31.4, 12.6], [21.6, 12.6], [21.6, 8.6], [27.4, 8.6], [27.4, 6.6], [8.8, 6.6], [8.8, KEYS.z1]]),
    ...bank([4.8, 2.6], 1, 1, 3, "candles"),
    ...bank([31.4, 2.6], -1, 1, 3, "candles"),
    ...bank([31.4, 12.6], -1, -1, 3, "candles"),
    ...bank([KEYS.x1, KEYS.z2], 1, -1, 3.8, "candles"),
    { kind: "keys", rect: [KEYS.x1, KEYS.z1, KEYS.x2, KEYS.z2], y: Y, n: 14 },
    { kind: "pipes", xs: PIPES, z: KEYS.z1 + 0.17, y: Y, half: 0.11, strike: chimes },
  ],
};

export const HIDDEN_HOLES: HoleDef[] = [laboratory, mirrors, organ];
