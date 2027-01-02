// Holes 10 to 12: down the grand staircase to the cellars, through the crypt
// under the churchyard, and over the river that runs beneath it all.
// (See plan.ts for where they stand. These holes go south: +z.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, WallPiece } from "../types";
import { floor, path, polyFloor, walls } from "../build";
import { hill } from "../contours";
import { bank } from "./bank";
import { BELOW, FLOOR_Y as Y, TOP } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], more: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...more });
const solid = (from: Vec2, to: Vec2, height: number, thickness: number): WallPiece => ({ kind: "wall", from, to, y: Y, height, thickness, hidden: true, style: "ebony" });
/** A gap to leave in a wall that runs along x, about (x, z). */
const gapAt = (x: number, z: number, width: number): StripPiece => ({ kind: "strip", from: [x, Y, z - 1], to: [x, Y, z + 1], width });

// ------------------------------------------------------------------ 10. The Grand Staircase

const RISE = (TOP - Y) / 27;
const MID = TOP - RISE * 16;
const W = 3.2;
const slide = { period: 15, on: 5, phase: 0.35 };
const rail = (pts: Vec2[], y: number, height = 0.6) => walls(pts, { y, height, style: "ebony" });

const staircase: HoleDef = {
  id: "haunted-10",
  course: "haunted",
  number: 10,
  name: "The Grand Staircase",
  par: 4,
  tee: [6.3, TOP, 32.8],
  cup: [29, Y, 11],
  teeAim: [8, 7, 10],
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  storey: -1,
  wallStyle: "ebony",
  flyover: [[8, TOP, 28], [8, MID, 11.5], [8.6, MID, 6], [13, MID, 6], [24, Y, 6], [28, Y, 7]],
  parSign: { at: [4.9, TOP + 0.6, 26.6], rotation: 0.6, post: 1.5 },
  powerups: [[9.6, MID, 5.2], [27.4, Y, 5.8]],
  shortcutHint: "Hop on to the brass banister at the top and ride it all the way down, round the bend and into the skull on the last post: he swallows the ball and it drops out by the cup.",
  pieces: [
    as(floor(8 - W, 28, 8 + W, 34.4, TOP), "hall", { thickness: 0.6 }),
    ...rail([[8 - W, 28], [8 - W, 34.4], [8 + W, 34.4], [8 + W, 30.4]], TOP),
    { kind: "stairs", from: [8, TOP, 28], to: [8, MID, 12], width: W * 2, steps: 16, slide },
    { kind: "wall", from: [8 - W, 28], to: [8 - W, 12], y: TOP, y2: MID, height: 0.7, style: "ebony" },
    // (High enough that nothing flies off the landing on to the banister half way down: it's hopped on to at the top.)
    { kind: "wall", from: [8 + W, 28], to: [8 + W, 12], y: TOP, y2: MID, height: 1.5, thickness: 0.2, style: "ebony" },
    as(floor(8 - W, 6 - W, 13, 12, MID), "hall", { thickness: 0.6 }),
    ...walls([[8 - W, 12], [8 - W, 6 - W], [13, 6 - W]], { y: MID, height: 0.7, style: "ebony", chamfer: 3.4 }),
    ...rail([[8 + W, 12], [13, 12], [13, 6 + W]], MID, 0.45),
    { kind: "stairs", from: [13, MID, 6], to: [24, Y, 6], width: W * 2, steps: 11, slide },
    { kind: "wall", from: [13, 6 - W], to: [24, 6 - W], y: MID, y2: Y, height: 0.7, style: "ebony" },
    { kind: "wall", from: [13, 6 + W], to: [24, 6 + W], y: MID, y2: Y, height: 0.45, thickness: 0.2, style: "ebony" },
    as(floor(24, 6 - W, 31.2, 16.4, Y), "flags"),
    ...walls([[24, 6 - W], [31.2, 6 - W], [31.2, 16.4], [24, 16.4], [24, 6 + W]], { y: Y, height: 0.6, style: "ebony", chamfer: 1.4 }),
    ...bank([31.2, 6 - W], -1, 1, 3.3, "bones"),
    // The banister.
    path(
      [
        [10.7, TOP + 0.003, 30.6],
        [11.75, TOP + 0.003, 29.2],
        [11.75, TOP + 0.003, 28.2],
        [11.75, MID + 0.75, 12],
        [11.95, MID + 0.62, 10.6],
        [13.2, MID + 0.6, 9.75],
        [24.3, Y + 0.85, 9.75],
      ],
      0.7,
      { style: "banister", grip: true, lip: 0.07, widths: [0.22, 0.32, 0.27, 0.27, 0.27, 0.27, 0.27] },
    ),
    { kind: "newel", at: [25.1, Y, 9.75], mouth: 0.9 },
    { kind: "post", at: [25.1, Y, 9.75], radius: 0.36, height: 1.7, style: "pump", hidden: true },
    { kind: "crashpiano", from: [7.6, TOP, 36], over: [6.7, TOP, 28], to: [6, MID, 4.2], after: [21, MID + 1] },
  ],
};

// ------------------------------------------------------------------ 11. The Crypt

const C = BELOW.crypt;
/** Half the width of the way round. */
const HALF = 2.3;
/** The crack: its north and south lips, and how far east it runs. */
const LIP = { n: 29.4 + HALF, s: 40.9 - HALF, x: 47.4 - HALF };
const LANE = 28.4;
/** The lids, and the tee and cup in line with them: over to the right, so there's a corner to play off on the left. */
const OVER = 29.3;
const coffin = (x: number, z: number, rotation: number, who: "vampire" | "shut" = "shut"): Piece[] => {
  const c = Math.cos(rotation) * 0.9;
  const s = Math.sin(rotation) * 0.9;
  return [{ ...solid([x - s, z - c], [x + s, z + c], 1.2, 1), style: "ebony" }, { kind: "coffin", at: [x, Y, z], rotation, who }];
};

const crypt: HoleDef = {
  id: "haunted-11",
  course: "haunted",
  number: 11,
  name: "The Crypt",
  catches: 1.8,
  // The floor has heaved up in places, and sunk in between.
  contours: {
    y: Y,
    shapes: [
      hill([32.2, 41.9], [1.9, 1.5], 0.3),
      hill([35.8, 40.6], [1.9, 1.6], -0.24),
      hill([27.3, 42.2], [1.3, 1.4], 0.18),
    ],
  },
  par: 4,
  tee: [OVER, Y, 19.6],
  cup: [OVER, Y, 41],
  teeAim: [OVER, Y, 34],
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  storey: -1,
  wallStyle: "graveyard",
  flyover: [[28.6, Y, 29.4], [36, Y, 30.4], [41.2, Y, 28.6], [47.2, Y, 30.4], [47.2, Y, 40], [38, Y, 41]],
  parSign: { at: [26.1, Y + 0.58, 23.4], rotation: 2.6, post: 1.5, side: -1 },
  powerups: [[47.6, Y, 29], [42, Y, 41.4]],
  shortcutHint: "When the clock strikes, three coffin lids slide out over the crack, one after another. Hit straight across while they're out: they go back one after another, too.",
  pits: [[[LANE - HALF - 0.2, LIP.n - 0.2], [LIP.x + 0.2, LIP.n - 0.2], [LIP.x + 0.2, LIP.s + 0.2], [LANE - HALF - 0.2, LIP.s + 0.2]]],
  pieces: [
    as(polyFloor([[LANE - HALF, C.z1 + 0.1], [LANE + HALF, C.z1 + 0.1], [LANE + HALF, 29.4 - HALF], [47.4 + HALF, 29.4 - HALF], [47.4 + HALF, 40.9 + HALF], [LANE - HALF, 40.9 + HALF], [LANE - HALF, LIP.s], [LIP.x, LIP.s], [LIP.x, LIP.n], [LANE - HALF, LIP.n]], Y), "tombs"),
    ...walls([[LANE - HALF, LIP.n], [LANE - HALF, C.z1 + 0.1], [LANE + HALF, C.z1 + 0.1], [LANE + HALF, 29.4 - HALF], [47.4 + HALF, 29.4 - HALF], [47.4 + HALF, 40.9 + HALF], [LANE - HALF, 40.9 + HALF], [LANE - HALF, LIP.s]], { y: Y, height: 0.6, style: "graveyard" }),
    ...walls([[LANE - HALF, LIP.n], [LIP.x, LIP.n], [LIP.x, LIP.s], [LANE - HALF, LIP.s]], { y: Y, height: 0.4, thickness: 0.26, style: "graveyard", cut: [gapAt(OVER, LIP.n, 1.7), gapAt(OVER, LIP.s, 1.7)] }),
    { kind: "lids", x: OVER, z1: LIP.n, z2: LIP.s, width: 1.7, n: 3, strike: { period: 14, on: 6, phase: 0.3 }, first: 0.45, step: 0.4, stay: 4.2 },
    ...bank([LANE - HALF, LIP.n], 1, -1, 1.95, "bones"),
    ...bank([47.4 + HALF, 29.4 - HALF], -1, 1, 3.4, "bones"),
    ...bank([47.4 + HALF, 40.9 + HALF], -1, -1, 3.4, "bones"),
    // (Either side: a ball off the corner can slip between them.)
    ...coffin(36, 28.25, 0),
    ...coffin(41.2, 30.55, 0),
    ...coffin(48.55, 35.4, 0, "vampire"),
    ...coffin(40.2, 42.05, 0),
  ],
};

// ------------------------------------------------------------------ 12. The Ferryman

const R = BELOW.river;
const BANK = { n: 58.7, s: 66.8 };
/** (Over to the left of the lane, so there's a corner to play off on the right.) */
const JETTY = 27.7;
const BRIDGE = 6.5;
const near: Vec2[] = [[26.3, R.z1 + 0.2], [30.7, R.z1 + 0.2], [30.7, BANK.n], [4.3, BANK.n], [4.3, 54.3], [26.3, 54.3]];
const far: Vec2[] = [[4.3, BANK.s], [25.2, BANK.s], [25.2, 71.2], [4.3, 71.2]];

const ferry: HoleDef = {
  id: "haunted-12",
  course: "haunted",
  number: 12,
  name: "The Ferryman",
  par: 4,
  tee: [JETTY, Y, 47],
  cup: [21.5, Y, 69.3],
  teeAim: [JETTY, Y, 60],
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  storey: -1,
  wallStyle: "graveyard",
  flyover: [[28.2, Y, 56.5], [18, Y, 56.5], [6.5, Y, 57], [6.5, Y, 67.6], [13, Y, 69]],
  parSign: { at: [25.7, Y - 0.6, 52.6], rotation: 2.6 },
  powerups: [[16.4, Y, 55.2], [8, Y, 69.8]],
  shortcutHint: "Roll down the jetty and into the ferry while it's in. Keep right to the middle of the boat and he tips the ball out into the cup on the far bank. Too near the side and it's in the river.",
  pits: [[[R.x1, BANK.n - 0.2], [R.x2, BANK.n - 0.2], [R.x2, R.z2], [25, R.z2], [25, BANK.s + 0.2], [R.x1, BANK.s + 0.2]]],
  pieces: [
    as(polyFloor(near, Y), "tombs"),
    as(polyFloor(far, Y), "tombs", { trued: true }),
    ...walls(near, { y: Y, height: 0.6, style: "graveyard", closed: true, cut: [gapAt(JETTY, BANK.n, 1.5), gapAt(BRIDGE, BANK.n, 2.4)] }),
    ...walls(far, { y: Y, height: 0.6, style: "graveyard", closed: true, cut: [gapAt(BRIDGE, BANK.s, 2.4)] }),
    { kind: "strip", from: [JETTY, Y, BANK.n - 0.1], to: [JETTY, Y, BANK.n + 1.9], width: 1.5, style: "plank" },
    as(floor(BRIDGE - 1.2, BANK.n, BRIDGE + 1.2, BANK.s, Y), "tombs", { thickness: 0.4 }),
    {
      kind: "ferry",
      dock: [JETTY, Y - 0.5, BANK.n + 3.35],
      land: [21.5, Y - 0.5, BANK.s - 1.5],
      size: [1.5, 2.9],
      wait: 4.4,
      cross: 3,
      phase: 0.1,
      maxSpeed: 9,
      middle: 0.07,
      steady: 0.36,
      water: [R.x1, BANK.n, R.x2, BANK.s],
      ashore: [9.4, Y, 56.6],
    },
    ...bank([30.7, BANK.n], -1, -1, 1.95, "rock"),
    ...bank([4.3, 54.3], 1, 1, 3.3, "candles"),
    ...bank([4.3, 71.2], 1, -1, 3.3, "rock"),
    // Stalagmites along the far bank.
    { kind: "post", at: [11.6, Y, 68], radius: 0.42, height: 1.6, style: "rock" },
    { kind: "post", at: [14.6, Y, 70], radius: 0.5, height: 1.9, style: "rock" },
    { kind: "post", at: [18, Y, 55.4], radius: 0.45, height: 1.8, style: "rock" },
    { kind: "post", at: [13.4, Y, 57.4], radius: 0.4, height: 1.5, style: "rock" },
  ],
};

export const BELOW_HOLES: HoleDef[] = [staircase, crypt, ferry];
/** For Cellars.tsx: where things are. */
export const CRACK = { ...LIP, x1: LANE - HALF, lane: LANE };
export const RIVER = { ...BANK, jetty: JETTY, bridge: BRIDGE };
