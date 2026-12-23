// Holes 16 to 18: the belfry, inside the clock, and out on the roof at daybreak.
// (See plan.ts.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3 } from "../types";
import { arcPoints, channel, floor, path, polyFloor, walls } from "../build";
import { bank } from "./bank";
import { HIGH } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], more: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...more });
const at3 = (x: number, z: number, y: number): Vec3 => [x, y, z];
const disc = (x: number, z: number, r: number, y: number, n = 28) => polyFloor(arcPoints(x, z, r, 0, Math.PI * 2 * (1 - 1 / n), n - 1), y);
const INDOORS = { course: "haunted", noScenery: true, setting: "manor", throughRoom: true, wallStyle: "ebony" } as const;
/** Somewhere for a wall to leave a gap. */
const gap = (from: Vec3, to: Vec3, width: number): StripPiece => ({ kind: "strip", from, to, width });

// ------------------------------------------------------------------ 16. The Belfry

const B = HIGH.belfry;
const BEAMS = channel([[8, 30], [8, 19.4], [17, 19.4], [17, 27.6], [27, 27.6], [27, 7], [9.6, 7]], 3);
const bells = { period: 13, on: 4, phase: 0.35 };
const corner = (x: number, z: number, sx: number, sz: number): Piece[] =>
  walls([[x + sx * 1.5, z - sz * 2.2], [x + sx * 1.5, z + sz * 1.5], [x - sx * 2.2, z + sz * 1.5]], { y: B, height: 0.4, style: "ebony", chamfer: 1.7 });

const belfry: HoleDef = {
  ...INDOORS,
  id: "haunted-16",
  number: 16,
  name: "The Belfry",
  par: 5,
  tee: at3(8, 29.4, B),
  cup: at3(8, 6.8, B),
  teeAim: at3(8, 20, B),
  storey: 5,
  lostBelow: B - 7,
  flyover: [at3(9, 19.6, B), at3(17, 20, B), at3(17, 27.4, B), at3(26.6, 27.4, B), at3(27, 8, B)],
  parSign: { at: at3(11.4, 31.2, B - 0.6), rotation: -0.3 },
  powerups: [at3(17.6, 27, B), at3(27, 17, B)],
  shortcutHint: "Straight on, along the foot-wide beam, between one swing of each bell and the next. Too hard and it's off the far end.",
  pieces: [
    as(polyFloor(BEAMS, B), "attic", { thickness: 0.45 }),
    as(disc(8, 29, 2.3, B), "attic", { thickness: 0.45 }),
    as(disc(8, 7, 2.5, B), "attic", { thickness: 0.45 }),
    as(floor(7.45, 9.36, 8.55, 17.9, B), "boards", { thickness: 0.3 }),
    ...corner(17, 19.4, 1, -1),
    ...corner(17, 27.6, -1, 1),
    ...corner(27, 27.6, 1, 1),
    ...corner(27, 7, 1, -1),
    { kind: "bell", at: at3(8, 16.4, B), swing: 2.4, cycles: 3, strike: bells },
    { kind: "bell", at: at3(8, 13.4, B), swing: 2.4, cycles: 4, strike: bells },
    { kind: "bell", at: at3(8, 10.6, B), swing: 2.4, cycles: 2, strike: bells },
  ],
};

// ------------------------------------------------------------------ 17. Clockwork

const E = HIGH.clock;
const UP = E + 1;
const works = { period: 12, on: 4, phase: 0.4 };
const rails = (pts: Vec2[], y: number) => walls(pts, { y, height: 0.4, style: "ebony" });
export const GEARS: { at: Vec3; r: number; dir: 1 | -1 }[] = [
  { at: at3(9.6, 23.6, E), r: 4.8, dir: 1 },
  { at: at3(24.4, 26.2, E), r: 5.2, dir: -1 },
  { at: at3(25.4, 9.2, UP), r: 5, dir: -1 },
];
const RISE: StripPiece = { kind: "strip", from: at3(29.4, 22.6, E), to: at3(29.4, 12, UP), width: 3, style: "plank", flat: 1.3 };

const clockwork: HoleDef = {
  ...INDOORS,
  id: "haunted-17",
  number: 17,
  name: "Clockwork",
  par: 5,
  tee: at3(5, 32.2, E),
  cup: at3(7.2, 7, UP),
  teeAim: at3(8, 24, E),
  storey: 6,
  flyover: [at3(9.6, 23.6, E), at3(16, 23.4, E), at3(24, 26.4, E), at3(29.4, 22, E), at3(29, 11, UP), at3(20, 7.6, UP)],
  parSign: { at: at3(9.6, 32.4, E - 0.6), rotation: -0.3 },
  powerups: [at3(17, 23.5, E), at3(17, 7.4, UP)],
  shortcutHint: "Over the first gear and off the little spout at the far side, just as the pendulum gets there (it's easiest while the works are stopped): it carries the ball past the clock face and tips it out by the cup.",
  pieces: [
    as(floor(4, 24.6, 8, 34, E), "attic", { thickness: 0.4 }),
    ...rails([[4, 25.6], [4, 34], [8, 34], [8, 28.3]], E),
    as(polyFloor(channel([[12.4, 22.4], [21, 24.6]], 2.6), E), "attic", { thickness: 0.4 }),
    ...rails([[14.6, 21.6], [19.4, 22.83]], E),
    ...rails([[14, 24.15], [18.8, 25.38]], E),
    ...GEARS.map((g): Piece => as(disc(g.at[0], g.at[2], g.r, g.at[1]), "attic", { invisible: true, thickness: 0.4 })),
    ...GEARS.map((g): Piece => ({ kind: "gear", ...g, speed: 0.62, strike: works })),
    // The spout: over the edge of the first gear, and out toward the pendulum.
    as(polyFloor([[10.2, 18], [11.1, 18.2], [10.85, 19.3], [9.95, 19.1]], E), "boards", { thickness: 0.25 }),
    RISE,
    ...walls([[27.9, 21.4], [27.9, 14]], { y: E, height: 1.5, style: "ebony" }),
    ...walls([[30.9, 22], [30.9, 11]], { y: E, height: 1.5, style: "ebony" }),
    as(polyFloor(channel([[21.8, 7.4], [9.6, 7.4]], 3), UP), "attic", { thickness: 0.4 }),
    ...rails([[20.4, 5.9], [10.6, 5.9]], UP),
    ...rails([[20.4, 8.9], [10.6, 8.9]], UP),
    as(disc(8, 7.4, 3.2, UP), "attic", { thickness: 0.4 }),
    ...rails(arcPoints(8, 7.4, 3.1, 0.95, Math.PI * 2 - 0.55, 14), UP),
    { kind: "pendulum", a: at3(10.8, 17.35, E - 0.12), b: at3(8.8, 11, UP + 0.35), period: 4, dwell: 0.95, reach: 0.62, maxSpeed: 11 },
    { kind: "catcher", below: E - 0.9, to: at3(15.4, 23.2, E) },
  ],
};

// ------------------------------------------------------------------ 18. Daybreak

const R = HIGH.roof;
export const RIDGE: Vec2[] = [[30, 32.4], [9, 32.4], [9, 24], [27, 24], [27, 15.4], [9, 15.4], [9, 6.4], [25.4, 6.4]];
const SLATES = channel(RIDGE, 4);
const PUFFERS = [
  { x: 17.4, z: 28.4, edge: 34.4, period: 4.6, phase: 0 },
  { x: 16, z: 20, edge: 26, period: 4.2, phase: 0.45 },
  { x: 20, z: 11, edge: 17.4, period: 3.9, phase: 0.8 },
];
const GUTTER: Vec3[] = [
  [28.9, R + 0.003, 31.9],
  [30.2, R + 0.003, 31.35],
  [31.35, R - 0.02, 30],
  [31.7, R - 0.08, 28],
  [31.7, R - 0.45, 11.6],
  [31.3, R - 0.5, 10],
  [30.2, R - 0.52, 9],
];

const daybreak: HoleDef = {
  ...INDOORS,
  id: "haunted-18",
  number: 18,
  name: "Daybreak",
  par: 6,
  tee: at3(25.6, 33.3, R),
  cup: at3(22, 6.4, R),
  teeAim: at3(18, 32.6, R),
  storey: 9,
  lostBelow: R - 2.4,
  outdoors: true,
  wallStyle: "graveyard",
  flyover: [at3(10, 32, R), at3(9.4, 24.4, R), at3(26, 24, R), at3(26.6, 15.6, R), at3(9.6, 15.2, R), at3(9.4, 7, R)],
  parSign: { at: at3(22.4, 35.2, R - 0.8), rotation: 0.2 },
  powerups: [at3(9, 28, R), at3(27, 20, R), at3(9, 11, R)],
  shortcutHint: "The other way: into the brass gutter and all along the edge of the roof. Quick enough to get to the gargoyle at the end, slow enough to hold the bends, and he spits it over the gap to the cup.",
  pieces: [
    as(polyFloor(SLATES, R), "slates", { thickness: 0.5 }),
    ...walls(SLATES, {
      y: R,
      height: 0.5,
      style: "graveyard",
      closed: true,
      cut: [...PUFFERS.map((p) => gap(at3(p.x, p.edge - 1, R), at3(p.x, p.edge + 1, R), 3.2)), gap(at3(28.6, 32.05, R), at3(31, 31.05, R), 0.9)],
    }),
    ...bank([7, 34.4], 1, -1, 3, "roof", R),
    ...bank([7, 22], 1, 1, 3, "roof", R),
    ...bank([29, 26], -1, -1, 3, "roof", R),
    ...bank([29, 13.4], -1, 1, 3, "roof", R),
    ...bank([7, 17.4], 1, -1, 3, "roof", R),
    ...bank([7, 4.4], 1, 1, 3, "roof", R),
    path(GUTTER, 0.8, { style: "banister", lip: 0.06, widths: [0.44, 0.6, 0.74, 0.74, 0.74, 0.74, 0.74] }),
    { kind: "gargoyle", at: at3(29.55, 8.55, R - 0.52), reach: 0.8, maxSpeed: 4.6 },
    ...PUFFERS.map((p): Piece => ({ kind: "puffer", at: at3(p.x, p.z, R), reach: p.edge + 0.6 - p.z, half: 1.15, period: p.period, on: 1.5, phase: p.phase, push: 9 })),
  ],
};

export const HIGH_HOLES: HoleDef[] = [belfry, clockwork, daybreak];
