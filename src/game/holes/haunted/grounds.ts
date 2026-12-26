// Holes 1 to 3: the gates, the graveyard and the front porch. (See plan.ts for
// how they fit together.)
import type { FloorPiece, HoleDef, Piece, Vec2, WallPiece } from "../types";
import { door, floor, polyFloor, ramp, rampWalls, wall, walls } from "../build";
import { hill } from "../contours";
import { bank } from "./bank";
import { FLOOR_Y, FRONT_Z, HOUSE_X } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"]): FloorPiece => ({ ...f, surface });
const hiddenWall = (from: Vec2, to: Vec2, height: number, thickness: number, y = 0): WallPiece => ({ kind: "wall", from, to, y, height, thickness, hidden: true, style: "stone" });

/** The outline of an oblong, `size` across and along, turned by `rotation`. */
const oblong = ([x, z]: Vec2, [w, d]: Vec2, rotation = 0): Vec2[] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Vec2[]).map(([a, b]) => {
    const lx = (a * w) / 2;
    const lz = (b * d) / 2;
    return [x + lx * Math.cos(rotation) + lz * Math.sin(rotation), z - lx * Math.sin(rotation) + lz * Math.cos(rotation)];
  });

// ------------------------------------------------------------------ 1. The Gates

const GATES_OUT: Vec2[] = [
  [9.5, 22.5],
  [9.5, 9.5],
  [17.9, 9.5],
  [17.9, 2.5],
  [22.9, 2.5],
  [22.9, 14.5],
  [14.5, 14.5],
  [14.5, 22.5],
];

/** A pair of iron gates that swing open and shut together. */
const gatePair = (a: Vec2, b: Vec2, period: number, phase: number): Piece[] => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l = Math.hypot(dx, dz);
  const leaf = l / 2 - 0.05;
  return [
    door([a[0], 0, a[1]], leaf, [dx / l, dz / l], Math.PI / 2, period, { phase, style: "iron", height: 1.15 }),
    door([b[0], 0, b[1]], leaf, [-dx / l, -dz / l], -Math.PI / 2, period, { phase, style: "iron", height: 1.15 }),
  ];
};

const gates: HoleDef = {
  id: "haunted-1",
  course: "haunted",
  number: 1,
  name: "The Gates",
  par: 3,
  tee: [12, 0, 20.5],
  cup: [20.4, 0, 5],
  teeAim: [12, 0, 10],
  noScenery: true,
  wallStyle: "graveyard",
  // Outside the gates, with the house up at the end of the drive.
  parSign: { at: [16.2, -1.2, 17], rotation: -0.35 },
  shortcutHint: "Bank off the right-hand kerb, past the stone angel, and stop on the grave slab: its skeleton knocks the ball over the wall to the cup.",
  pieces: [
    { ...as(polyFloor(GATES_OUT), "drive"), cuts: [oblong([12, 11], [0.44, 0.56])] },
    ...walls(GATES_OUT, { closed: true, chamfer: 0.9 }),
    ...bank([9.5, 9.5], 1, 1, 2, "bed", 0),
    ...bank([22.9, 14.5], -1, -1, 3, "bed", 0),
    { kind: "post", at: [12, 0, 15.6], radius: 1.1, height: 0.7, style: "tombstone", hidden: true },
    { kind: "hauntprop", item: "angel", at: [12, 0, 15.6] },
    { kind: "slab", at: [12, 0, 11], size: [0.46, 0.58], maxSpeed: 0.4 },
    ...gatePair([16.6, 14.3], [16.6, 9.7], 5.2, 0),
    ...gatePair([18.1, 7.8], [22.7, 7.8], 6.4, 0.45),
  ],
};

// ------------------------------------------------------------------ 2. Grave Mistake

const YARD_OUT: Vec2[] = [
  [32.5, 0.5],
  [27.5, 0.5],
  [15.5, -10.5],
  [15.5, -17],
  [32.5, -17],
];
/** The graves all lie the same way, heads to the north. */
const LIE = 0.47;
const headOf = (x: number, z: number, d: number): Vec2 => [x - Math.sin(LIE) * d, z - Math.cos(LIE) * d];
const acrossOf = (p: Vec2, d: number): Vec2 => [p[0] + Math.cos(LIE) * d, p[1] - Math.sin(LIE) * d];
/** Where the wrong graves put you out: at the far corner, on the long way round. */
const LONG_WAY = { out: [31.1, 0, -12.2] as [number, number, number], push: [-0.4, -1.4] as Vec2 };

const headstone = (x: number, z: number, text: string): Piece[] => {
  const h = headOf(x, z, 1.95);
  return [hiddenWall(acrossOf(h, -0.42), acrossOf(h, 0.42), 0.9, 0.2), { kind: "hauntprop", item: "headstone", at: [h[0], 0, h[1]], rotation: LIE, text }];
};

const NAMED: Vec2 = [24.1, -10.15];
const THROWER: Vec2 = [21.5, -7.75];

const graveMistake: HoleDef = {
  id: "haunted-2",
  course: "haunted",
  number: 2,
  name: "Grave Mistake",
  // Old burial mounds, with no stones on them any more.
  contours: {
    y: 0,
    shapes: [
      hill([20.6, -15.4], [1.9, 1.5], 0.33),
      hill([24.2, -15.2], [1.7, 1.6], 0.3),
      hill([16.9, -11.9], [1.4, 1.4], 0.24),
    ],
  },
  par: 2,
  tee: [30, 0, -1.5],
  cup: [18, 0, -14],
  teeAim: [25.5, 0, -10],
  noScenery: true,
  wallStyle: "graveyard",
  flyover: [
    [31, 0, -8],
    [30, 0, -14.4],
    [24, 0, -15],
  ],
  parSign: { at: [25.4, -1.2, -0.6], rotation: 0.5 },
  shortcutHint: "Roll the ball very softly into the railed grave with your own name on it. Too hard, or in the other graves, and it's shoved off to the long way round.",
  pieces: [
    { ...as(polyFloor(YARD_OUT), "moss"), cuts: [oblong([28.2, -8.2], [1.5, 3], LIE), oblong(THROWER, [1.5, 3], LIE), oblong(NAMED, [1.3, 3], LIE)] },
    ...walls(YARD_OUT, { closed: true, chamfer: 0.8 }),
    ...bank([32.5, -17], -1, 1, 2.6, "bed", 0),
    { kind: "grave", at: [28.2, 0, -8.2], size: [1.5, 3], rotation: LIE, maxSpeed: 6, ...LONG_WAY, epitaph: "Lady Ermintrude" },
    ...headstone(28.2, -8.2, "Lady Ermintrude"),
    { kind: "grave", at: [THROWER[0], 0, THROWER[1]], size: [1.5, 3], rotation: LIE, maxSpeed: 6, ...LONG_WAY, epitaph: "Old Mr Crisp" },
    ...headstone(THROWER[0], THROWER[1], "Old Mr Crisp"),
    // One in the west corner, across the way round off the back wall.
    ...headstone(17.88, -8.56, "Sir Loin Shanks"),
    { kind: "grave", at: [NAMED[0], 0, NAMED[1]], size: [1.3, 3], rotation: LIE, maxSpeed: 1.2, named: true, out: [THROWER[0], 0, THROWER[1]] },
    ...headstone(NAMED[0], NAMED[1], "@"),
    // A low iron rail round it, open at the foot.
    ...[-0.86, 0.86].map((s) => {
      const c = acrossOf(NAMED, s);
      return hiddenWall(headOf(c[0], c[1], 1.75), headOf(c[0], c[1], -1.5), 0.42, 0.1);
    }),
    { kind: "hauntprop", item: "graverail", at: [NAMED[0], 0, NAMED[1]], rotation: LIE },
    // The family tomb, square across the straight line to the cup.
    ...[-0.25, 0.25].map((o): Piece => hiddenWall([19.1 - o * 0.72, -10.5 - o * 0.69], [21.1 - o * 0.72, -12.6 - o * 0.69], 1, 0.55)),
    { kind: "hauntprop", item: "tomb", at: [20.1, 0, -11.55], rotation: 0.81, text: "THE BOGEYS" },
    { kind: "hauntprop", item: "yard", at: [0, 0, 0] },
  ],
};

// ------------------------------------------------------------------ 3. The Knocker

/** Drawn round x = 18 with the door at z = 12.4: this puts it on the front of the house. */
const DX = HOUSE_X - 18;
const DZ = FRONT_Z - 12.4;
const at = (x: number, z: number): Vec2 => [x + DX, z + DZ];
const at3 = (x: number, y: number, z: number): [number, number, number] => [x + DX, y, z + DZ];
const rect = (x1: number, z1: number, x2: number, z2: number, y: number) => floor(x1 + DX, z1 + DZ, x2 + DX, z2 + DZ, y);

const Y = FLOOR_Y;
const steps = { ...ramp(at3(18, 0, 20.4), at3(18, Y, 16.9), 5), style: "runner" as const };
const up = { y: Y };

const knocker: HoleDef = {
  id: "haunted-3",
  course: "haunted",
  number: 3,
  name: "The Knocker",
  par: 3,
  tee: at3(18, 0, 22.4),
  cup: at3(18, Y, 5.6),
  teeAim: at3(18, 0, 14),
  noScenery: true,
  wallStyle: "graveyard",
  flyover: [at3(17.5, Y, 15), at3(11.7, Y, 14), at3(11.5, Y, 6.4)],
  parSign: { at: [HOUSE_X + 4.6, -1.2, FRONT_Z + 9.4], rotation: -0.3 },
  shortcutHint: "Bank off the boot scraper, along the porch, and ring the doorbell good and hard. The knocker wakes up, swallows the ball and coughs it into the cup.",
  pieces: [
    // The end of the drive, the steps with their runner, and the porch.
    as(rect(15.5, 20.4, 20.5, 25, 0), "drive"),
    ...walls([at(15.5, 20.4), at(15.5, 25), at(20.5, 25), at(20.5, 20.4)], { chamfer: 0.6 }),
    steps,
    ...rampWalls(steps, 0.45),
    as(rect(9.5, 12.4, 26.5, 16.9, Y), "porch"),
    ...walls([at(15.5, 16.9), at(9.5, 16.9), at(9.5, 12.4), at(10, 12.4)], { ...up, style: "ebony" }),
    ...walls([at(20.5, 16.9), at(26.5, 16.9), at(26.5, 12.4)], { ...up, style: "ebony" }),
    ...wall(at(13, 12.4), at(26.5, 12.4), { ...up, style: "ebony", thickness: 0.3 }),
    // (The house goes on up: a ball that takes off up the steps hits the front of it.)
    hiddenWall(at(13, 12.4), at(26.5, 12.4), 4.5, 0.26, Y),
    { kind: "knocker", at: at3(18, Y, 12.4), width: 3.2, bell: at3(26.5, Y, 14.75), bellHalf: 0.13, minRing: 4 },
    { ...hiddenWall(at(15.7, 13.775), at(16.52, 13.045), 0.62, 0.12, Y), style: "iron" },
    { kind: "hauntprop", item: "scraper", at: at3(16.11, Y, 13.41), rotation: 0.7245 },
    // In at the coal hatch, along the passage and round into the hall.
    as(polyFloor([at(10, 12.4), at(10, 4.5), at(14, 4.5), at(14, 7.5), at(13, 7.5), at(13, 12.4)], Y), "porch"),
    ...walls([at(10, 12.4), at(10, 4.5), at(14, 4.5), at(14, 3), at(22.5, 3), at(22.5, 11.5), at(14, 11.5), at(14, 7.5), at(13, 7.5), at(13, 12.4)], { ...up, style: "ebony", chamfer: 0.9 }),
    as(rect(14, 3, 22.5, 11.5, Y), "hall"),
    ...bank(at(9.5, 16.9), 1, -1, 2.4, "bed"),
    ...bank(at(10, 4.5), 1, 1, 2.3, "urn"),
  ],
};

export const GROUNDS_HOLES: HoleDef[] = [gates, graveMistake, knocker];
