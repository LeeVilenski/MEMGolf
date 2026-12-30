// Where everything is at The Grand Bogey. All the holes share one set of
// coordinates (x east, z south, in feet), so what you can see of one from
// another is where it really is.
import { polyFloor } from "../build";
import type { HotelBankLook, HotelPropPiece, Oblong } from "../hotelTypes";
import type { FloorPiece, Piece, Vec2, Vec3 } from "../types";

/** Where each hole's own 0, 0 is. */
export const AT: Record<number, Vec2> = { 1: [0, 0], 2: [31, 1], 3: [61, 1], 4: [32, 100], 5: [64, 100], 6: [0, 100], 7: [0, 200], 8: [32, 200], 9: [62, 200], 10: [0, 300], 11: [35, 302], 12: [66, 300], 13: [0, 400], 14: [0, 500], 15: [33, 400], 16: [0, 600], 17: [0, 700], 18: [0, 800] };

export const flat = (hole: number, x: number, z: number): Vec2 => [x + AT[hole][0], z + AT[hole][1]];
export const spot = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
export const place = (hole: number, pts: Vec2[]) => pts.map(([x, z]) => flat(hole, x, z));
export const oblong = (hole: number, [x1, z1, x2, z2]: Oblong): Oblong => [...flat(hole, x1, z1), ...flat(hole, x2, z2)];

const rect = (x1: number, z1: number, x2: number, z2: number): Vec2[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
/** Seconds from one go at parking the bread van to the next. */
export const VAN = 7;

/** Round the back: the yard, the laundry and the kitchens, side by side. */
export const YARD = rect(-7, -7, 28, 28);
export const LAUNDRY = rect(28, -7, 58, 28);
export const KITCHEN = rect(58, -7, 88, 28);
/** On the front of the hotel: breakfast, reception, the hall inside the front door, and the pavement outside it. */
export const BREAKFAST = rect(-5, 94, 30.5, 130);
export const RECEPTION = rect(30.5, 94, 62.5, 130);
/** The front wall, at the revolving door. */
export const FRONT = 118.4;
export const HALL = rect(62.5, 94, 97, FRONT);
export const PAVEMENT = rect(62.5, FRONT, 97, 130);
/** Up on the second floor: the corridor (and number 7), the family room next door, and the one with the minibar. */
export const CORRIDOR = rect(-4, 194, 30.5, 231);
export const FAMILY = rect(30.5, 194, 60.5, 231);
export const SINGLE = rect(60.5, 194, 92, 231);
/** Leisure, in the west wing: the pool (under glass), the spa and the ballroom. */
export const POOL = rect(-5, 294, 34, 334);
export const SPA = rect(34, 294, 65, 334);
export const BALLROOM = rect(65, 294, 101, 334);
/** The upper floors: the landing between 12 and 14, and the corridor (and back stairs) along from it. */
export const LANDING = rect(-3, 395, 32, 433);
export const WING = rect(32, 395, 67, 433);
/** Under the window of room 14: the promenade, the beach and the sea. The same again from the roof. */
export const FRONTAGE = rect(-8, 494, 44, 540);
export const PENTHOUSE = rect(-3, 595, 35, 635);
export const BELOW_ROOF = rect(-10, 692, 50, 744);
export const STAIRCASE = rect(-3, 794, 41, 843);
/** The rooms on the same floor as a hole (the first one's north-west corner and the last one's south-east are the whole floor's). */
export const roomsOf = (hole: number) => (hole < 4 ? [YARD, LAUNDRY, KITCHEN] : hole < 7 ? [BREAKFAST, RECEPTION, HALL, PAVEMENT] : hole < 10 ? [CORRIDOR, FAMILY, SINGLE] : hole < 13 ? [POOL, SPA, BALLROOM] : hole === 14 ? [FRONTAGE] : hole < 16 ? [LANDING, WING] : hole === 16 ? [PENTHOUSE] : hole === 17 ? [BELOW_ROOF] : [STAIRCASE]);

/** The room each hole's in. (Number 5's both sides of the front door.) */
const ROOM_OF: Record<number, Vec2[]> = { 1: YARD, 2: LAUNDRY, 3: KITCHEN, 4: RECEPTION, 5: HALL, 6: BREAKFAST, 7: CORRIDOR, 8: FAMILY, 9: SINGLE, 10: POOL, 11: SPA, 12: BALLROOM, 13: LANDING, 14: FRONTAGE, 15: WING, 16: PENTHOUSE, 17: BELOW_ROOF, 18: STAIRCASE };
/** The middle of it. */
export const middleOf = (hole: number): Vec2 => [(ROOM_OF[hole][0][0] + ROOM_OF[hole][2][0]) / 2, (ROOM_OF[hole][0][1] + ROOM_OF[hole][2][1]) / 2];
/** Which rooms you can see into from each hole's, through an open door. (From indoors, the door to the yard's shut. And 13's not on the same floor as 15, or any other.) */
const OPEN: Record<number, number[]> = { 1: [2], 2: [3], 3: [2], 4: [5, 6], 5: [4], 6: [4], 7: [8], 8: [7, 9], 9: [8], 10: [11], 11: [10, 12], 12: [11] };
/** Can you see room `n` from hole `from`'s? */
export const opensOn = (from: number, n: number) => from === n || !!OPEN[from]?.includes(n);
/** The only ones with any sky: the yard, the pavement, the ledge and the roof. Everything else is indoors. */
export const underSky = (hole: number) => hole === 1 || hole === 5 || hole === 14 || hole === 17;

/** A floor in a hole's own coordinates. */
export const lay = (hole: number, pts: Vec2[], surface: FloorPiece["surface"], y = 0): FloorPiece => ({ ...polyFloor(place(hole, pts), y), surface, ...(hole > 12 && { trued: true }) });
export const box = (x1: number, z1: number, x2: number, z2: number): Vec2[] => rect(x1, z1, x2, z2);

/** Something round to go round. */
export const thing = (hole: number, item: HotelPropPiece["item"], x: number, z: number, radius: number, height: number, rotation = 0, y = 0): Piece[] => [
  { kind: "post", at: spot(hole, x, z, y), radius, height, style: "pump", hidden: true },
  { kind: "hotelprop", item, at: spot(hole, x, z, y), rotation },
];

/** Something across a lane, so that a hard putt round all the banks doesn't run straight on into the cup. */
export const across = (hole: number, a: Vec2, b: Vec2, item: HotelPropPiece["item"], y = 0): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y, height: 0.7, thickness: 0.5, hidden: true },
  { kind: "hotelprop", item, at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];

/** A rope to queue behind, between two posts. */
export const rope = (hole: number, a: Vec2, b: Vec2): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y: 0, height: 0.6, thickness: 0.24, hidden: true },
  { kind: "hotelprop", item: "queuerope", at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];

/** Half a bank's thickness and the ball's radius, square to a 45° face. */
const FAT = 0.243;
/**
 * A bank across the corner at (x, z). The hole lies towards `sx`, `sz` (1 or -1)
 * from it. A ball `a` in from the wall along z, coming off it, goes on its way
 * `b` in from the wall along x (and the other way round), with nearly all its pace.
 */
export function bank(hole: number, [x, z]: Vec2, sx: 1 | -1, sz: 1 | -1, a: number, b: number, look: HotelBankLook, y = 0): Piece[] {
  const size = a + b - FAT;
  // (Drawn for a corner whose walls run off along -x and -z.)
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  return [
    { kind: "wall", from: flat(hole, x + sx * size, z), to: flat(hole, x, z + sz * size), y, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "hotelprop", item: "bank", at: spot(hole, x, z, y), rotation: (turns * Math.PI) / 2, size, look },
  ];
}

/** A padded kerb that gives a ball its pace back, like a bank, wherever it's needed. */
export const buffer = (hole: number, a: Vec2, b: Vec2, y = 0): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y, height: 0.6, thickness: 0.2, hidden: true, style: "shield" },
  { kind: "hotelprop", item: "buffer", at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, y), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];
/** How far off the middle of a buffer the middle of a ball is as it comes off it. */
export const OFF = 0.172;

/** Where a ball from `a` to `b` comes off a line at z = w, or x = w. */
export const offZ = (a: Vec2, b: Vec2, w: number): Vec2 => [a[0] + ((b[0] - a[0]) * Math.abs(w - a[1])) / (Math.abs(w - a[1]) + Math.abs(w - b[1])), w];
export const offX = (a: Vec2, b: Vec2, w: number): Vec2 => [w, a[1] + ((b[1] - a[1]) * Math.abs(w - a[0])) / (Math.abs(w - a[0]) + Math.abs(w - b[0]))];
/** Where the line from `a` to `b` crosses z. */
export const atZ = (a: Vec2, b: Vec2, z: number) => a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]);
