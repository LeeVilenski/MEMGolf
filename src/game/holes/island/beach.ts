// Holes 1 to 3: the beach you wash up on, the rock pools and the lagoon. (See
// plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, Piece, Vec2, Vec3, WallPiece } from "../types";
import { polyFloor, walls } from "../build";
import { hill } from "../contours";
import { AT, LAGOON, bank, mitre, place } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], roll?: number): FloorPiece => ({ ...f, surface, ...(roll ? { roll } : {}) });
const hiddenWall = (from: Vec2, to: Vec2, height: number, thickness: number): WallPiece => ({ kind: "wall", from, to, y: 0, height, thickness, hidden: true });

// ------------------------------------------------------------------ 1. Washed Up

const LANE1 = 4.6;
const DRY: Vec2[] = [
  [0.7, 10.3], [0.7, 5.7], [7.7, 5.7], [7.7, 0.7], [21.3, 0.7], [21.3, 5.7], [25.8, 5.7], [25.8, 10.3],
  [16.7, 10.3], [16.7, 5.3], [12.3, 5.3], [12.3, 10.3],
];
const WET: Vec2[] = [[0.7, 10.3], [7.9, 10.3], [9, 11.2], [20, 11.2], [21.1, 10.3], [25.8, 10.3], [25.8, 14.4], [0.7, 14.4]];

const washedUp: HoleDef = {
  id: "island-1",
  course: "island",
  number: 1,
  name: "Washed Up",
  catches: 1.5,
  // Dunes: one on the way round, two above the cup.
  contours: {
    y: 0,
    shapes: [
      hill([14.5, 3.6], [2.2, 1.6], 0.3),
      hill([22.6, 7], [1.6, 1.7], 0.33),
      hill([25.5, 7.2], [1.3, 1.3], 0.18),
    ],
  },
  par: 3,
  tee: [3, 0, 8],
  cup: [24.4, 0, 9.2],
  teeAim: [10, 0, 8],
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [[9.8, 0, 7.8], [10.2, 0, 3.2], [18.8, 0, 3], [19.2, 0, 7.8]],
  parSign: { at: [5, -1.2, 4.2], rotation: -1.2 },
  shortcutHint: "Go between the wreck and the sea, and meet a wave as it comes in: it pushes the ball along the shore and up to the cup. Meet one going out, or hit it too hard, and it's out to sea.",
  pieces: [
    as(polyFloor(DRY), "beach"),
    as(polyFloor(WET), "wetsand"),
    ...walls([[0.7, 14.4], [0.7, 5.7], [7.7, 5.7], [7.7, 0.7], [21.3, 0.7], [21.3, 5.7], [25.8, 5.7], [25.8, 14.4]]),
    // Round the boat.
    ...walls([[7.9, 10.3], [12.3, 10.3], [12.3, 5.3], [16.7, 5.3], [16.7, 10.3], [21.1, 10.3], [20, 11.2], [9, 11.2]], { closed: true }),
    ...bank([12.3, 10.3], -1, -1, mitre(LANE1), "driftwood"),
    ...bank([7.7, 0.7], 1, 1, mitre(LANE1), "nest"),
    ...bank([21.3, 0.7], -1, 1, mitre(LANE1), "driftwood"),
    ...bank([16.7, 10.3], 1, -1, mitre(LANE1), "nest"),
    { kind: "isleprop", item: "boat", at: [14.5, 0, 8.1] },
    { kind: "wave", wet: [0.7, 10.3, 25.8, 14.4], lee: [7.9, 5.3, 21.1, 11.2], cove: [24.4, 9.55], soak: [0.7, 7, 25.8, 14.4], drag: [2.2, 9.2] },
    { kind: "buoy", at: [24.6, 0, 13.1], radius: 0.42 },
    { kind: "post", at: [24.6, 0, 13.1], radius: 0.42, height: 1, style: "bumper", hidden: true },
  ],
};

// ------------------------------------------------------------------ 2. The Shell Game

const LANE2 = 4.6;
/** The rock pool the crabs live in, off the first bend. */
const POOL: Vec2[] = [[3.3, 7.7], [2.6, 6.8], [2.6, 2.6], [9, 2.6], [9, 6.8], [8.2, 7.7]];
const REST: Vec2[] = [[14.2, 7.7], [14.2, 0.7], [25.3, 0.7], [25.3, 5.3], [18.8, 5.3], [18.8, 12.3], [5.6, 12.3], [5.6, 20.3]];
const POOLS: Vec2[] = [[0.2, 20.3], [0.2, 7.7], ...REST];
const pt = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
const corner = (hole: number, x: number, z: number): Vec2 => [x + AT[hole][0], z + AT[hole][1]];

const castle = (x: number, z: number): Piece[] => [
  { kind: "post", at: pt(2, x, z), radius: 0.8, height: 0.8, style: "rock", hidden: true },
  { kind: "isleprop", item: "castle", at: pt(2, x, z) },
];

const shellGame: HoleDef = {
  id: "island-2",
  course: "island",
  number: 2,
  name: "The Shell Game",
  par: 3,
  tee: pt(2, 2.5, 18),
  cup: pt(2, 23.2, 4.1),
  teeAim: pt(2, 2.9, 5),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [pt(2, 2, 9.6), pt(2, 9, 9), pt(2, 16.2, 9.6), pt(2, 16.6, 3.2)],
  parSign: { at: pt(2, 8.2, 14.2, -1.2), rotation: -0.4 },
  shortcutHint: "One of the three crabs lifts its shell to show a pipe, then they shuffle. Follow it, and once they've stopped, roll gently into the right one: the pipe comes out at the cup. Rush it, or come back at it off the rocks, and it jumps and carries your ball home.",
  pieces: [
    as(polyFloor(place(2, POOLS)), "beach"),
    as(polyFloor(place(2, POOL)), "wetsand"),
    ...walls(place(2, [[0.2, 20.3], [0.2, 7.7], ...POOL, ...REST]), { closed: true }),
    // (As big as there's room for beside the pool: straight up from the tee comes off it square.)
    ...bank(corner(2, 0.2, 7.7), 1, 1, 3.1, "castle"),
    // (These two are a little over, for a ball that's come past the castle on the pool side.)
    ...bank(corner(2, 18.8, 12.3), -1, -1, mitre(LANE2) + 0.7, "castle"),
    ...bank(corner(2, 14.2, 0.7), 1, 1, mitre(LANE2) + 0.5, "nest"),
    ...castle(10.6, 10.3),
    // (So nobody rolls in off all the banks in one.)
    { kind: "post", at: pt(2, 20, 3.75), radius: 0.25, height: 0.6, style: "barrel" },
    // (14 seconds to putt in once they've stopped: a gentle roll from the tee takes a good few of them.)
    { kind: "shells", at: pt(2, 5.8, 4.4), gap: 1.7, radius: 0.34, period: 18.8, show: 1.1, shuffle: 3.7, moves: 11, gentle: 2.8, back: place(2, [[5, 7.4], [3.4, 11], [2.7, 15]]) },
    { kind: "isleprop", item: "pipe", at: pt(2, 24.3, 1.7), rotation: -0.6 },
    { kind: "isleprop", item: "starfish", at: pt(2, 8.1, 6.2), rotation: 0.4 },
  ],
};

// ------------------------------------------------------------------ 3. Skipping Stones

const LANE3 = 4.4;
const BAR: Vec2[] = [[1.8, 0.8], [6.2, 0.8], [6.2, 13.8], [16.8, 13.8], [16.8, 6.4], [21.2, 6.4], [21.2, 18.2], [1.8, 18.2]];
/** The line from the tee, over the flat rock, to the surfboard. */
const SKIM: Vec2 = [0.846, 0.534];
const along = (d: number): Vec2 => [4 + SKIM[0] * d, 3 + SKIM[1] * d];
const ROCK = { from: along(2.5), to: along(4.3) };
const BOARD = along(19.7);

const skippingStones: HoleDef = {
  id: "island-3",
  course: "island",
  number: 3,
  name: "Skipping Stones",
  catches: 0,
  // Dunes along the bar.
  contours: {
    y: 0,
    shapes: [
      hill(corner(3, 10.5, 16), [2, 1.8], 0.3),
      hill(corner(3, 18.2, 10.2), [1.6, 1.6], 0.27),
      hill(corner(3, 18.5, 7.3), [1.4, 1.4], 0.18),
    ],
  },
  par: 3,
  tee: pt(3, 4, 3),
  cup: pt(3, 20.1, 8.7),
  teeAim: pt(3, 4.6, 12),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [pt(3, 4.2, 15.4), pt(3, 11, 16), pt(3, 18.6, 15.6)],
  parSign: { at: pt(3, 0.2, 8.6, -1.2), rotation: 2.8 },
  shortcutHint: "Hit it hard off the flat rock and it skips over the lagoon like a stone, on to the surfboard and into the cup. Too soft and it sinks, too hard and it's over the board and into the bay.",
  pieces: [
    as(polyFloor(place(3, BAR)), "beach"),
    ...walls(place(3, [[6.2, 0.8], [1.8, 0.8], [1.8, 18.2], [21.2, 18.2], [21.2, 6.4], [16.8, 6.4]])),
    // (So nobody rolls in the long way round in one.)
    { kind: "post", at: pt(3, 18.9, 10.5), radius: 0.36, height: 0.6, style: "barrel" },
    ...bank(corner(3, 1.8, 18.2), 1, -1, mitre(LANE3), "reef"),
    ...bank(corner(3, 21.2, 18.2), -1, -1, mitre(LANE3), "driftwood"),
    { kind: "lagoon", outline: LAGOON },
    { kind: "strip", from: pt(3, ...ROCK.from), to: pt(3, ...ROCK.to, 0.16), width: 1.5, launch: true, hidden: true },
    { kind: "isleprop", item: "flatrock", at: pt(3, ...ROCK.from), rotation: Math.atan2(SKIM[0], SKIM[1]) },
    // (The gamble is in how hard: it has to get there with hardly any skip left in it.)
    { kind: "surfboard", at: pt(3, ...BOARD), facing: [-SKIM[0], -SKIM[1]], width: 0.7, skips: 2, maxSpeed: 12.5, bay: pt(3, 30, 17.6, -0.1) },
    hiddenWall(corner(3, BOARD[0] - SKIM[1] * 0.45, BOARD[1] + SKIM[0] * 0.45), corner(3, BOARD[0] + SKIM[1] * 0.45, BOARD[1] - SKIM[0] * 0.45), 1.3, 0.12),
  ],
};

export const BEACH_HOLES: HoleDef[] = [washedUp, shellGame, skippingStones];
