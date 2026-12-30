// The auditorium: the stalls, the dress circle and the orchestra pit.
import type { Contour, HoleDef, Piece, Vec2, Vec3 } from "../types";
import type { PromptPiece, HousePropPiece, RowsPiece } from "../theatreTypes";
import { landRise } from "../contours";
import { AT, BALCONY, PIT, STALLS, at2, at3, bank, lay, rail } from "./plan";

/** A post that something else is drawn round. */
export const thing = (item: HousePropPiece["item"], hole: number, x: number, z: number, y: number, radius: number, rotation = 0, style: "pump" | "bumper" | "rock" = "pump"): Piece[] => [
  { kind: "post", at: at3(hole, x, z, y), radius, height: 1.1, style, hidden: true },
  { kind: "houseprop", item, at: at3(hole, x, z, y), size: radius, rotation },
];
export const cue = (does: PromptPiece["does"], hole: number, x: number, z: number, y: number, radius: number, to?: Vec3): Piece[] => [
  { kind: "post", at: at3(hole, x, z, y), radius, height: 1.1, style: "pump", hidden: true },
  { kind: "prompt", does, at: at3(hole, x, z, y), radius, to },
];

/** A wall running south, with something of its own let into it at each of `gaps` (z), `half` either side: it's as solid there, but drawn by whatever's in it. */
const letInto = (hole: number, x: number, z1: number, z2: number, y: number, half: number, ...gaps: number[]): Piece[] =>
  [z1, ...gaps].flatMap((z, i) => [
    ...(i ? rail(hole, [[x, z - half], [x, z + half]], y, { hidden: true, height: 0.7 }) : []),
    ...rail(hole, [[x, i ? z + half : z], [x, i < gaps.length ? gaps[i] - half : z2]], y),
  ]);

// ---------------------------------------------------------------- 4: Standing Ovation

/** The rake: up from the front rows to the back. */
const RAKE = 1.1;
const rake: Contour[] = [{ shape: "bank", from: at2(4, 14, 5), to: at2(4, 14, 27), rise: RAKE }];
const cup4 = at3(4, 20, 3, STALLS);
const up4 = (x: number, z: number): number => STALLS + landRise({ contours: rake, cup: [cup4[0], cup4[2]] }, ...at2(4, x, z));
const on4 = (x: number, z: number): Vec3 => at3(4, x, z, up4(x, z));
/** Rows (z), the back block and then the front one, and when each stands: a wave that keeps time with a well-hit ball, and stays up long enough that it needn't be an exact one. (Go as the back row gets up.) */
const ROWS: { z: number; at: number }[] = [
  { z: 24, at: 1.67 },
  { z: 21.5, at: 1.9 },
  { z: 19, at: 2.13 },
  { z: 13.5, at: 2.75 },
  { z: 11, at: 3.08 },
  { z: 8.5, at: 3.47 },
];
const rows: RowsPiece = {
  kind: "rows",
  period: 9,
  up: 1.8,
  rows: ROWS.map(({ z, at }) => {
    const back = z > 16;
    const [x1, x2] = back ? [5, 27] : [1, 23];
    return { x1: x1 + AT[4][0], x2: x2 + AT[4][0], z: z + AT[4][1], y: up4(back ? 16 : 12, z), at, aisle: (back ? 3 : 25) + AT[4][0] };
  }),
};

const ovation: HoleDef = {
  id: "theatre-4",
  course: "theatre",
  number: 4,
  name: "Standing Ovation",
  catches: 0,
  par: 4,
  tee: at3(4, 10, 28, STALLS + RAKE),
  cup: cup4,
  teeAim: on4(3, 27.6),
  inSight: [on4(17, 11)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: STALLS - 0.1,
  contours: { y: STALLS, shapes: rake },
  powerups: [on4(3, 16.3), on4(20, 16.3), on4(25, 9)],
  parSign: { at: at3(4, 15.4, 29.4, STALLS + RAKE), rotation: -0.3 },
  shortcutHint: "Off the back wall to miss the man in the tall hat, just as the back row gets up, and keep pace with the applause",
  pieces: [
    lay(4, 1, 1, 27, 31, STALLS, "plush"),
    ...rail(4, [[1, 1], [27, 1], [27, 31]], STALLS),
    ...rail(4, [[1, 31], [1, 1]], STALLS),
    ...rail(4, [[1, 31], [27, 31]], STALLS, { bounce: 0.9 }),
    ...bank(4, 1, 31, 1, -1, STALLS),
    ...bank(4, 27, 1, -1, 1, STALLS),
    rows,
    ...thing("tallhat", 4, 13.1, 20.2, STALLS, 0.6),
    ...thing("footstool", 4, 22.6, 5.2, STALLS, 0.55, 0.4),
    ...thing("footstool", 4, 24.9, 6.6, STALLS, 0.55, 1.2),
    // Two more in the way of the putt that's come all the way down the rows: there's a gap between them, and not much of one.
    ...thing("footstool", 4, 18.51, 7.13, STALLS, 0.4, 0.2),
    ...thing("footstool", 4, 17.41, 6.87, STALLS, 0.4, 0.9),
    { kind: "mover", from: at3(4, 3, 26, STALLS), to: at3(4, 3, 18.5, STALLS), period: 8, dwell: 0.6, style: "usher", size: [0.6, 1.4, 0.6] },
    { kind: "mover", from: at3(4, 8.8, 14.6, STALLS), to: at3(4, 8.8, 17.9, STALLS), period: 5, dwell: 0.5, style: "icecream", size: [0.8, 1.4, 1.3] },
    ...cue("encore", 4, 17, 16.25, STALLS, 0.35),
  ],
};

// ---------------------------------------------------------------- 5: The Wrong End

const wrongEnd: HoleDef = {
  id: "theatre-5",
  course: "theatre",
  number: 5,
  name: "The Wrong End",
  par: 4,
  tee: at3(5, 2.9, 4, BALCONY),
  cup: at3(5, 26.6, 22.5, BALCONY),
  teeAim: at3(5, 4, 20, BALCONY),
  inSight: [at3(5, 12.5, 23.3, BALCONY + 1)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: BALCONY - 0.1,
  powerups: [at3(5, 5.4, 14, BALCONY), at3(5, 19.7, 18, BALCONY), at3(5, 26.7, 15, BALCONY)],
  parSign: { at: at3(5, 0.9, 6, BALCONY), rotation: 0.3 },
  shortcutHint: "Off the brass corner and in at the big end of the opera glasses as they swing into line: out tiny, and under the door of the royal box",
  pieces: [
    lay(5, 1.5, 2, 6.5, 25, BALCONY, "circle", { thickness: 0.9 }),
    lay(5, 6.5, 20, 22, 25, BALCONY, "circle", { thickness: 0.9 }),
    lay(5, 17.5, 8, 22, 20, BALCONY, "circle", { thickness: 0.9 }),
    lay(5, 22, 8, 29, 12.5, BALCONY, "circle", { thickness: 0.9 }),
    lay(5, 24.5, 12.5, 29, 20, BALCONY, "circle", { thickness: 0.9 }),
    lay(5, 22, 20, 29, 25, BALCONY, "circle", { thickness: 0.9 }),
    ...rail(5, [[6.5, 20], [6.5, 2], [1.5, 2], [1.5, 25], [29, 25], [29, 8], [17.5, 8], [17.5, 20], [6.5, 20]], BALCONY),
    ...rail(5, [[22, 20], [22, 12.5], [24.5, 12.5], [24.5, 20], [22, 20]], BALCONY),
    ...letInto(5, 22, 20, 25, BALCONY, 0.75, 23.1),
    { kind: "houseprop", item: "boxdoor", at: at3(5, 22, 23.1, BALCONY), size: 1.5 },
    ...bank(5, 1.5, 25, 1, -1, BALCONY, 2.6),
    { kind: "wall", from: at2(5, 19.9, 25), to: at2(5, 22, 22.9), y: BALCONY, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "houseprop", item: "couch", at: at3(5, 22, 25, BALCONY), size: 2.1 },
    ...bank(5, 17.5, 8, 1, 1, BALCONY),
    ...bank(5, 29, 8, -1, 1, BALCONY),
    { kind: "glasses", at: at3(5, 12.5, 23.3, BALCONY), period: 5, swing: 0.75, true: 0.06, grown: at3(5, 24.4, 23.1, BALCONY), roll: 3.2, aim: at3(5, 2.9, 23.7, BALCONY) },
    { kind: "mover", from: at3(5, 18.5, 15.7, BALCONY), to: at3(5, 21, 15.7, BALCONY), period: 5.5, dwell: 0.7, style: "champagne", size: [1.6, 1.1, 0.8] },
    ...thing("cherub", 5, 23.8, 10.2, BALCONY, 0.6),
    ...cue("pelted", 5, 5.6, 9, BALCONY, 0.3),
  ],
};

// ---------------------------------------------------------------- 6: The Pit

const pit: HoleDef = {
  id: "theatre-6",
  course: "theatre",
  number: 6,
  name: "The Pit",
  par: 5,
  tee: at3(6, 4.5, 4, PIT),
  cup: at3(6, 28, 7.35, PIT),
  teeAim: at3(6, 4.6, 17, PIT),
  inSight: [at3(6, 5, 12, PIT + 0.6)],
  wallStyle: "gilt",
  noScenery: true,
  powerups: [at3(6, 11.4, 5, PIT), at3(6, 20.5, 18.6, PIT), at3(6, 26, 16, PIT)],
  parSign: { at: at3(6, 7.8, 2.6, PIT), rotation: -0.4 },
  shortcutHint: "Off the left-hand wall and onto the arrows in front of the trombone: stop there, or be crossing them as its slide shoots out through the music desks",
  pieces: [
    lay(6, 1, 1, 31, 21, PIT, "pitboards"),
    ...rail(6, [[1, 1], [31, 1], [31, 21], [1, 21], [1, 1]], PIT),
    ...letInto(6, 9, 1, 14, PIT, 0.55, 11.57),
    ...letInto(6, 17, 8, 21, PIT, 0.55, 10.22),
    ...letInto(6, 24, 1, 14, PIT, 0.55, 9.02),
    { kind: "houseprop", item: "desks", at: at3(6, 9, 1, PIT), size: 13 },
    { kind: "houseprop", item: "desks", at: at3(6, 17, 8, PIT), size: 13 },
    { kind: "houseprop", item: "desks", at: at3(6, 24, 1, PIT), size: 13 },
    ...bank(6, 1, 21, 1, -1, PIT),
    ...bank(6, 17, 21, -1, -1, PIT),
    ...bank(6, 9, 1, 1, 1, PIT),
    ...bank(6, 24, 1, -1, 1, PIT),
    ...bank(6, 17, 21, 1, -1, PIT),
    ...bank(6, 31, 21, -1, -1, PIT),
    { kind: "slide", from: at3(6, 6.2, 12.05, PIT), to: at3(6, 25, 8.872, PIT), period: 8, flaps: ([[9, 11.57], [17, 10.22], [24, 9.02]] as Vec2[]).map(([x, z]) => at2(6, x, z)) },
    ...thing("drum", 6, 14.4, 7.8, PIT, 0.9, 0, "bumper"),
    ...thing("drum", 6, 20.5, 15.8, PIT, 0.9, 0, "bumper"),
    { kind: "mover", from: at3(6, 19.6, 12.2, PIT), to: at3(6, 21.4, 12.2, PIT), period: 3.6, style: "bow", size: [3.4, 0.35, 0.24] },
    ...thing("conductor", 6, 28.6, 12.6, PIT, 0.6),
    ...cue("cymbals", 6, 12.9, 19.6, PIT, 0.4),
  ],
};

export const HOUSE_HOLES: HoleDef[] = [ovation, wrongEnd, pit];
