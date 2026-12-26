// Front of house: the steps on opening night, the box office and the grand foyer.
import type { HoleDef, Piece } from "../types";
import { extend, rampWalls } from "../build";
import { AT, CIRCLE, FOYER, at3, bank, flight, lay, rail } from "./plan";

const Y = FOYER;

// ---------------------------------------------------------------- 1: The Red Carpet

const luggage = flight(1, 17, 21, 11, 8, 0, Y, "runner");
const steps = flight(1, 9.4, 12.6, 11, 8, 0, Y, "hidden");
/** The carpet's middle line; the leaning playbill sends a ball up it. */
const CARPET = 11;

const redCarpet: HoleDef = {
  id: "theatre-1",
  course: "theatre",
  number: 1,
  name: "The Red Carpet",
  catches: 0,
  par: 3,
  tee: [3, 0, 16.5],
  cup: [CARPET, Y, 3.5],
  teeAim: [19, 0, 17.4],
  inSight: [[CARPET, 1, 9.5]],
  wallStyle: "stone",
  noScenery: true,
  powerups: [[7, 0, 13], [19, Y, 6], [5, Y, 4.5]],
  parSign: { at: [0, 0, 12.4], rotation: 0.35 },
  shortcutHint: "Off the leaning playbill and up the steps right behind the red carpet as it's kicked out",
  pieces: [
    lay(1, 1, 11, 21, 19, 0, "paving"),
    lay(1, 1, 1, 21, 8, Y, "terrace"),
    extend(luggage),
    { ...extend(steps), risky: true },
    { kind: "carpet", x: CARPET, width: 2.2, from: 13.1, to: 2.3, foot: 11, top: 8, low: 0, high: Y, stepsWidth: 3.2, period: 8 },
    ...rail(1, [[1, 11], [1, 19]], 0),
    ...rail(1, [[1, 19], [21, 19]], 0, { height: 0.24 }),
    ...rail(1, [[21, 19], [21, 11]], 0),
    ...rail(1, [[1, 11], [9.4, 11]], 0),
    ...rail(1, [[12.6, 11], [17, 11]], 0),
    ...rampWalls(luggage),
    ...rampWalls(steps, 0.4),
    ...rail(1, [[9.4, 8], [1, 8], [1, 1], [21, 1], [21, 8]], Y),
    ...rail(1, [[12.6, 8], [17, 8]], Y),
    ...bank(1, 21, 19, -1, -1, 0),
    ...bank(1, 21, 1, -1, 1, Y),
    // The playbill, leaning on its easel across the way up.
    { kind: "wall", from: [10.542, 14.994], to: [11.458, 13.806], y: 0, height: 0.9, thickness: 0.16, hidden: true, style: "shield" },
    { kind: "houseprop", item: "playbill", at: [CARPET, 0, 14.4], rotation: Math.atan2(11.458 - 10.542, 13.806 - 14.994) },
    // A porter, with somebody's trunks: from the cab at the kerb to the foot of the luggage ramp, and back for more.
    { kind: "mover", from: [14.6, 0, 17.6], to: [18, 0, 12.6], period: 9, dwell: 1.1, style: "porter", size: [2.1, 1.3, 0.9] },
    { kind: "mover", from: [18, 0.5, 9.5], to: [20, 0.5, 9.5], period: 4.4, style: "paperboy", size: [0.6, 1.3, 0.6] },
    { kind: "post", at: [15, Y, 5.4], radius: 0.4, height: 1, style: "post", hidden: true },
    { kind: "tripod", at: [15, Y, 5.4], radius: 0.4 },
  ],
};

// ---------------------------------------------------------------- 2: Ka-Ching!

const SLOT: [number, number] = [11.3, 12.7];
const COUNTER = 12;
const bollard = (x: number, z: number): Piece[] => [
  { kind: "post", at: at3(2, x, z, Y), radius: 0.45, height: 0.9, style: "pump", hidden: true },
  { kind: "houseprop", item: "bollard", at: at3(2, x, z, Y) },
];

const kaChing: HoleDef = {
  id: "theatre-2",
  course: "theatre",
  number: 2,
  name: "Ka-Ching!",
  par: 3,
  tee: at3(2, 3.4, 18, Y),
  cup: at3(2, 21, COUNTER, Y),
  teeAim: at3(2, 3.2, 4, Y),
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(2, 2.2, 8, Y), at3(2, 14.2, 3, Y), at3(2, 22, 5, Y)],
  parSign: { at: at3(2, 6.6, 14.6, -0.05), rotation: -0.35 },
  shortcutHint: "Ring the No Sale key hard enough to come back and die in front of the till as its drawer flies out",
  pieces: [
    lay(2, 1, 2, 5, 20, Y, "plush"),
    lay(2, 5, 2, 19, 6, Y, "plush"),
    lay(2, 19, 2, 23, 16, Y, "plush"),
    lay(2, 5, SLOT[0], 19, SLOT[1], Y, "counter", { thickness: 0.3, risky: true }),
    ...rail(2, [[1, 10.6], [1, 2], [3.4, 2]], Y),
    ...rail(2, [[4.4, 2], [23, 2], [23, 16], [19, 16], [19, SLOT[1]]], Y),
    // The No Sale key, and the front of the till: their own pictures are drawn there.
    ...rail(2, [[3.4, 2], [4.4, 2]], Y, { hidden: true }),
    ...rail(2, [[1, 13.4], [1, 10.6]], Y, { hidden: true }),
    ...rail(2, [[1, 13.4], [1, 20], [5, 20], [5, SLOT[1]]], Y),
    ...rail(2, [[5, SLOT[0]], [5, 6], [19, 6], [19, SLOT[0]]], Y),
    ...bank(2, 1, 2, 1, 1, Y),
    ...bank(2, 23, 2, -1, 1, Y),
    { kind: "till", key: { x1: 3.4 + AT[2][0], x2: 4.4 + AT[2][0], z: 2.17 + AT[2][1] }, at: at3(2, 1.12, COUNTER, Y), reach: 3.4, half: 1.3, true: 0.3, firm: 6, delay: 3.2 },
    ...bollard(9, 5),
    ...bollard(12.5, 3.9),
    ...bollard(16, 5),
    { kind: "spinner", at: at3(2, 21, 8.2, Y), radius: 1.35, speed: 1.15, arms: 3, look: "tickets" },
    { kind: "sand", at: at3(2, 21, 14.6, Y), radii: [0.95, 0.75], depth: 0, look: "popcorn" },
    { kind: "houseprop", item: "popcorn", at: at3(2, 21, 14.6, Y) },
  ],
};

// ---------------------------------------------------------------- 3: The Chandelier

const [FOOT, TOP] = [20, 8];
const west = flight(3, 1, 5, FOOT, TOP, Y, CIRCLE, "runner");
const east = flight(3, 19, 23, FOOT, TOP, Y, CIRCLE, "runner");
/** Part of the way up a staircase (z is its own). */
const onStairs = (x: number, z: number) => at3(3, x, z, Y + ((FOOT - z) / (FOOT - TOP)) * (CIRCLE - Y));

const chandelier: HoleDef = {
  id: "theatre-3",
  course: "theatre",
  number: 3,
  name: "The Chandelier",
  par: 3,
  tee: at3(3, 12, 22, Y),
  cup: at3(3, 12, 3.6, CIRCLE),
  teeAim: at3(3, 5, 21.4, Y),
  inSight: [at3(3, 12, 13, 2)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(3, 6.4, 12, Y), at3(3, 17, 22.4, Y), at3(3, 20.6, 5, CIRCLE)],
  parSign: { at: at3(3, 15.4, 23, Y), rotation: -0.4 },
  shortcutHint: "Off the brass kick plate on the right, and stop on the chandelier's platform while it's down",
  pieces: [
    lay(3, 5, 10, 19, 24, Y, "marble"),
    lay(3, 1, FOOT, 5, 24, Y, "marble"),
    lay(3, 19, FOOT, 23, 24, Y, "marble"),
    lay(3, 1, 1, 23, TOP, CIRCLE, "plush"),
    extend(west),
    extend(east),
    ...rail(3, [[1, FOOT], [1, 24], [23, 24], [23, FOOT]], Y),
    // (Thin along the stairs and just inside them, so that nobody can stand on top.)
    ...rail(3, [[5.09, FOOT], [5.09, 10]], Y, { thickness: 0.16 }),
    ...rail(3, [[5, 10], [19, 10]], Y),
    ...rail(3, [[18.91, 10], [18.91, 16.2]], Y, { thickness: 0.16 }),
    ...rail(3, [[18.91, 16.2], [18.91, 18.8]], Y, { thickness: 0.16, style: "shield", hidden: true }),
    ...rail(3, [[18.91, 18.8], [18.91, FOOT]], Y, { thickness: 0.16 }),
    { kind: "houseprop", item: "kickplate", at: at3(3, 19, 17.5, Y), size: 2.6 },
    { kind: "houseprop", item: "stairs", at: at3(3, 3, FOOT, Y) },
    { kind: "houseprop", item: "stairs", at: at3(3, 21, FOOT, Y) },
    ...rampWalls(west),
    ...rampWalls(east),
    ...rail(3, [[1, TOP], [1, 1], [23, 1], [23, TOP]], CIRCLE),
    ...rail(3, [[5, TOP], [19, TOP]], CIRCLE),
    ...bank(3, 1, 24, 1, -1, Y),
    ...bank(3, 1, 1, 1, 1, CIRCLE),
    ...bank(3, 23, 24, -1, -1, Y),
    ...bank(3, 23, 1, -1, 1, CIRCLE),
    { kind: "chandelier", at: at3(3, 12, 13, Y), radius: 0.55, off: at3(3, 12, 6.6, CIRCLE), period: 9, down: 1.7, gentle: 0.6, handle: at3(3, 18.2, 11, Y) },
    { kind: "post", at: at3(3, 18.2, 11, Y), radius: 0.3, height: 1, style: "pump", hidden: true },
    { kind: "post", at: at3(3, 12, 17.6, Y), radius: 1.2, height: 1.6, style: "rock", hidden: true },
    { kind: "houseprop", item: "bust", at: at3(3, 12, 17.6, Y) },
    { kind: "mover", from: onStairs(2.1, 17.4), to: onStairs(3.9, 10.6), period: 7, style: "latecomer", size: [0.6, 1.4, 0.6] },
    { kind: "mover", from: onStairs(21, 9), to: onStairs(21, 18.6), period: 7.5, dwell: 0.8, style: "carpetroll", size: [0.7, 0.7, 2.3] },
    { kind: "post", at: at3(3, 7, 5.1, CIRCLE), radius: 0.65, height: 1, style: "pump", hidden: true },
    { kind: "houseprop", item: "tricycle", at: at3(3, 7, 5.1, CIRCLE), rotation: 0.5 },
  ],
};

export const FRONT_HOLES: HoleDef[] = [redCarpet, kaChing, chandelier];
