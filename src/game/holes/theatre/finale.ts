// Over the stage and all over it: the catwalks, the thunder runs and the curtain call.
import type { HoleDef, Piece, Vec2 } from "../types";
import { hill } from "../contours";
import { AT, FLIES, GANTRY, STAGE, STALLS, at2, at3, bank, lay, mirrorRail, rail } from "./plan";
import { cue, thing } from "./house";

// ---------------------------------------------------------------- 16: The Flying Albatrosses

const F = FLIES;
/** Half the width of a catwalk. */
const WALK = 1.7;
/** Where the springboard ends. */
const BOARD = 23.4;
/** How high the first flyer's hands are: a sprung ball's just about stopped going up. */
const HANDS = F + 1.35;
const walk = (x1: number, z1: number, x2: number, z2: number, risky = false): Piece => lay(16, x1, z1, x2, z2, F, "catwalk", { thickness: 0.25, ...(risky ? { risky } : {}) });

const flying: HoleDef = {
  id: "theatre-16",
  course: "theatre",
  number: 16,
  name: "The Flying Albatrosses",
  catches: 0,
  par: 6,
  tee: at3(16, 12, 33, F),
  cup: at3(16, 9, 4, F),
  teeAim: at3(16, 24, 32.4, F),
  inSight: [at3(16, 5, 24, F)],
  wallStyle: "planks",
  noScenery: true,
  lostBelow: F - 6,
  powerups: [at3(16, 24, 33.6, F), at3(16, 21, 21.2, F), at3(16, 28, 7.4, F)],
  fixedPowerups: [{ at: at3(16, 5, 28.6, F), kind: "spring", keep: true }],
  parSign: { at: at3(16, 13.6, 34.3, F), rotation: -0.4 },
  shortcutHint: "Round the corner on to the springboard, through the Spring crate, and jump off the end as the first flyer swings in on the one swing in four when her brother's there to catch",
  pieces: [
    walk(5 - WALK, 33 - WALK, 29 + WALK, 33 + WALK),
    walk(5 - WALK, BOARD, 5 + WALK, 33 - WALK, true),
    walk(29 - WALK, 22 + WALK, 29 + WALK, 33 - WALK),
    walk(17 - WALK, 22 - WALK, 29 + WALK, 22 + WALK),
    walk(17 - WALK, 12.5 + WALK, 17 + WALK, 22 - WALK),
    walk(17 - WALK, 12.5 - WALK, 29 + WALK, 12.5 + WALK),
    walk(29 - WALK, 4 + WALK, 29 + WALK, 12.5 - WALK),
    walk(9 - WALK, 4 - WALK, 29 + WALK, 4 + WALK),
    // Rails round the bends, and the ends, but not along the straights.
    ...rail(16, [[9, 33 + WALK], [5 - WALK, 33 + WALK], [5 - WALK, 27.5]], F),
    ...([[29, 33, 1, 1], [29, 22, 1, -1], [17, 22, -1, 1], [17, 12.5, -1, -1], [29, 12.5, 1, 1], [29, 4, 1, -1]] as const).flatMap(([x, z, sx, sz]) => {
      const [cx, cz] = [x + sx * WALK, z + sz * WALK];
      return [...rail(16, [[cx - sx * 4.4, cz], [cx, cz], [cx, cz - sz * 4.4]], F), ...bank(16, cx, cz, -sx as 1 | -1, -sz as 1 | -1, F, 1.5)];
    }),
    ...rail(16, [[29 + WALK - 4.4, 4 - WALK], [9 - WALK, 4 - WALK], [9 - WALK, 4 + WALK], [13, 4 + WALK]], F),
    // (The first and last straights have a rail down the outside. The ones in the middle have nothing.)
    ...rail(16, [[9, 33 + WALK], [29 + WALK - 4.4, 33 + WALK]], F),
    // The pin rail that turns a ball on to the springboard. (A hair off square: it keeps a little of what hits it.)
    { kind: "wall", from: at2(16, 3.080, 31.277), to: at2(16, 6.677, 34.966), y: F, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "houseprop", item: "bank", at: at3(16, 5 - WALK - 0.243, 33 + WALK + 0.243, F), rotation: Math.PI, size: 2 * WALK + 0.243 },
    {
      kind: "trapeze",
      first: { near: at3(16, 5, 22.3, HANDS), far: at3(16, 6.6, 14.6, HANDS + 0.7), period: 3 },
      second: { near: at3(16, 7.4, 12.4, HANDS + 0.7), far: at3(16, 9, 6.4, HANDS), period: 4 },
      back: at3(16, 5, 26.6, F),
    },
    { kind: "mover", from: at3(16, 27.9, 27.6, F), to: at3(16, 30.1, 27.6, F), period: 3.8, dwell: 0.2, style: "sandbag", size: [0.9, 1.1, 0.9] },
    { kind: "mover", from: at3(16, 23.6, 23.1, F), to: at3(16, 23.6, 20.9, F), period: 4.4, dwell: 0.2, style: "sandbag", size: [0.9, 1.1, 0.9] },
    { kind: "mover", from: at3(16, 13.2, 17.2, F), to: at3(16, 17.4, 17.2, F), period: 6.4, dwell: 1, style: "flown", size: [2.6, 2.2, 0.3] },
    { kind: "tipplank", at: at3(16, 22.8, 12.5, F), size: [1.2, 2 * WALK] },
    ...thing("pinrail", 16, 19, 4.4, F, 0.5),
    ...cue("sandbagged", 16, 25.4, 5, F, 0.3),
  ],
};

// ---------------------------------------------------------------- 17: Cue Thunder

const G = GANTRY;
const HIGH = [G + 3, G + 2, G + 1, G];
const deck = (x1: number, z1: number, x2: number, z2: number, y: number) => lay(17, x1, z1, x2, z2, y, "catwalk", { thickness: 0.3 });
const slope = (x1: number, x2: number, a: number, b: number, low: number, high: number): Piece[] => [
  { kind: "strip", from: at3(17, (x1 + x2) / 2, a, high), to: at3(17, (x1 + x2) / 2, b, low), width: x2 - x1, style: "board", sided: true },
  ...[x1, x2].flatMap((x) => rail(17, [[x, a], [x, b]], high, { y2: low })),
];
/** The mouth of the thunder run, in the wall. */
const MOUTH = 26;

const thunder: HoleDef = {
  id: "theatre-17",
  course: "theatre",
  number: 17,
  name: "Cue Thunder",
  // This catwalk hangs a bit crooked: it falls away from the back rail.
  contours: { y: G, shapes: [hill([21, -359], [7, 5], 0.175)], tilted: 1 },
  par: 6,
  tee: at3(17, 20, 33, HIGH[0]),
  cup: at3(17, 31, 3.5, G),
  teeAim: at3(17, 8, 33, HIGH[0]),
  inSight: [at3(17, MOUTH, 31, HIGH[0])],
  wallStyle: "planks",
  noScenery: true,
  lostBelow: G - 0.4,
  powerups: [at3(17, 11, 33.6, HIGH[0]), at3(17, 5.2, 19.6, HIGH[1]), at3(17, 12.4, 2.6, G)],
  parSign: { at: at3(17, 20.6, 34.3, HIGH[0]), rotation: -0.3 },
  shortcutHint: "Off the skirting into the mouth of the thunder run, behind the cannonball that leaves both sets of points the right way: one gap in four",
  pieces: [
    deck(1, 31, 28, 35, HIGH[0]),
    deck(1, 27, 6.5, 31, HIGH[0]),
    ...slope(1, 6.5, 27, 23, HIGH[1], HIGH[0]),
    deck(1, 18, 15, 23, HIGH[1]),
    ...slope(10, 15, 18, 14, HIGH[2], HIGH[1]),
    deck(1, 9, 15, 14, HIGH[2]),
    ...slope(1, 6.5, 9, 6, HIGH[3], HIGH[2]),
    deck(1, 1, 34, 6, HIGH[3]),
    ...rail(17, [[MOUTH - 0.95, 31], [6.5, 31], [6.5, 27]], HIGH[0]),
    ...rail(17, [[MOUTH + 0.95, 31], [28, 31], [28, 35], [1, 35], [1, 27]], HIGH[0]),
    ...rail(17, [[1, 23], [1, 18], [10, 18]], HIGH[1]),
    ...rail(17, [[6.5, 23], [15, 23], [15, 18]], HIGH[1]),
    ...rail(17, [[10, 14], [1, 14], [1, 9]], HIGH[2]),
    ...rail(17, [[15, 14], [15, 9], [6.5, 9]], HIGH[2]),
    ...rail(17, [[1, 6], [1, 1], [34, 1], [34, 6], [6.5, 6]], HIGH[3]),
    ...mirrorRail(17, 20.4, 24, 35, -1, HIGH[0]),
    ...bank(17, 1, 35, 1, -1, HIGH[0]),
    ...bank(17, 1, 18, 1, 1, HIGH[1]),
    ...bank(17, 15, 23, -1, -1, HIGH[1]),
    ...bank(17, 15, 9, -1, 1, HIGH[2]),
    ...bank(17, 1, 14, 1, -1, HIGH[2]),
    ...bank(17, 1, 1, 1, 1, HIGH[3]),
    { kind: "thunder", way: [at3(17, MOUTH, 31, HIGH[0]), at3(17, 33, 24, G + 2.3), at3(17, 25, 15, G + 1.5), at3(17, 31, 7, G + 0.7), at3(17, 31, 5.3, G)], net: at3(17, 37, 19.5, G + 1.2), bucket: at3(17, 19, 9.5, G - 0.4), every: 2.5, ride: 5, mouth: 0.3, gentle: 4.5, behind: 0.57 },
    { kind: "spinner", at: at3(17, 3.75, 29.4, HIGH[0]), radius: 1.5, arms: 4, speed: -1.2, look: "drum" },
    { kind: "mover", from: at3(17, 8.4, 19.2, HIGH[1]), to: at3(17, 8.4, 21.8, HIGH[1]), period: 4.6, dwell: 0.3, style: "rainbox", size: [1.8, 0.8, 0.9] },
    { kind: "mover", from: at3(17, 8.4, 10.1, HIGH[2]), to: at3(17, 8.4, 12.9, HIGH[2]), period: 3.8, dwell: 0.2, style: "cradle", size: [1.8, 0.7, 0.9] },
    ...thing("coil", 17, 17, 3.9, G, 0.55, 0, "bumper"),
    ...thing("coil", 17, 23.4, 3, G, 0.55, 0, "bumper"),
    ...cue("rumbled", 17, 13.4, 32, HIGH[0], 0.35),
  ],
};

// ---------------------------------------------------------------- 18: Curtain Call

const [Y, LOW] = [STAGE, STALLS];
/** The line of the footlights, and the nest at the end of it. */
const LINE = 23.3;
const lap = (points: [number, number, number][]) => points.map(([x, y, z]) => at3(18, x, z, y));

const curtainCall: HoleDef = {
  id: "theatre-18",
  course: "theatre",
  number: 18,
  name: "Curtain Call",
  // The stalls run down towards the stage, so nothing across them goes straight.
  contours: { y: LOW, shapes: [hill([10.5, -89], [8, 6.5], 0.24)], tilted: 1.7 },
  par: 7,
  tee: at3(18, 4.5, 4.5, Y),
  cup: at3(18, 20, 42, LOW),
  teeAim: at3(18, 4.5, 16, Y),
  inSight: [at3(18, 4.5, 16, Y)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: LOW - 0.1,
  powerups: [at3(18, 28, 3, Y), at3(18, 24, 14.6, Y), at3(18, 34, 34.4, LOW)],
  fixedPowerups: [{ at: at3(18, 4.5, 6.4, Y), kind: "fire", keep: true }],
  parSign: { at: at3(18, 1.8, 2.6, Y), rotation: 0.5 },
  shortcutHint: "Down the prompter's plank with the Fire crate, off the brass desk and dead straight along the footlights: light all twelve and the Royal Albatross flies the ball to the cup",
  pieces: [
    lay(18, 1, 1.5, 37, 7.5, Y, "stage"),
    lay(18, 30.5, 7.5, 37, 10, Y, "stage"),
    lay(18, 8.5, 10, 37, 16, Y, "quay"),
    lay(18, 8.5, 16, 14.5, 18.5, Y, "stars"),
    lay(18, 1, 18.5, 37, 24.5, Y, "stage"),
    lay(18, 9, 32, 37, 45, LOW, "plush"),
    lay(18, 4, 7.5, 5, 18.5, Y, "boards", { risky: true, thickness: 0.15 }),
    { kind: "strip", from: at3(18, 34.25, 24.5, Y), to: at3(18, 34.25, 32, LOW), width: 5.5, style: "runner" },
    ...rail(18, [[3.8, 7.5], [1, 7.5], [1, 1.5], [37, 1.5], [37, 16], [14.5, 16], [14.5, 18.5], [37, 18.5], [37, 24.5]], Y),
    ...rail(18, [[5.2, 7.5], [30.5, 7.5], [30.5, 10], [8.5, 10], [8.5, 22.3], [28, 22.3]], Y),
    ...rail(18, [[3.8, 18.5], [1, 18.5], [1, 24.5], [31.5, 24.5]], Y),
    ...rail(18, [[5.2, 18.5], [8.5, 18.5]], Y),
    ...[31.5, 37].flatMap((x) => rail(18, [[x, 24.5], [x, 32]] as Vec2[], Y, { y2: LOW })),
    ...rail(18, [[31.5, 32], [9, 32], [9, 45], [37, 45], [37, 32]], LOW),
    { kind: "wall", from: at2(18, 3.045, 22.115), to: at2(18, 5.475, 24.485), y: Y, height: 0.9, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "houseprop", item: "bank", at: at3(18, 3.06, 24.5, Y), rotation: Math.PI, size: 2.4 },
    ...bank(18, 37, 1.5, -1, 1, Y),
    ...bank(18, 37, 16, -1, -1, Y),
    ...bank(18, 8.5, 10, 1, 1, Y),
    ...bank(18, 37, 18.5, -1, 1, Y),
    ...bank(18, 37, 45, -1, -1, LOW),
    {
      kind: "finale",
      lights: { x1: 7.2 + AT[18][0], x2: 26 + AT[18][0], z: 24.1 + AT[18][1], y: Y, count: 12 },
      line: LINE + AT[18][1],
      reach: 0.18,
      nest: at3(18, 27.4, LINE, Y),
      gentle: 6,
      lap: lap([[27.4, Y + 1.5, LINE], [29, 9, 34], [31, 14, 52], [20, 17, 68], [9, 14, 56], [10, 7, 48], [20, LOW + 0.9, 42]]),
    },
    { kind: "mover", from: at3(18, 4.5, 13, Y + 0.02), to: at3(18, 4.5, 13, Y + 2.4), period: 5, dwell: 1.2, style: "weight", size: [1, 0.9, 0.9] },
    { kind: "mover", from: at3(18, 15, 2.8, Y), to: at3(18, 15, 6.2, Y), period: 5.4, dwell: 0.5, style: "company", size: [0.8, 1.4, 1.2] },
    { kind: "mover", from: at3(18, 23, 6.2, Y), to: at3(18, 23, 2.8, Y), period: 6.2, dwell: 0.5, style: "company", size: [0.8, 1.4, 1.2] },
    { kind: "mover", from: at3(18, 22, 11.4, Y), to: at3(18, 22, 14.6, Y), period: 5, dwell: 0.3, style: "waves", size: [1.8, 0.7, 1.4] },
    { kind: "spinner", at: at3(18, 18.4, 20.4, Y), radius: 1.35, arms: 2, speed: 0.9, look: "sawnbox" },
    { kind: "mover", from: at3(18, 25.4, 19.4, Y), to: at3(18, 25.4, 21.4, Y), period: 7, dwell: 1.4, style: "curtain", size: [1.8, 2.4, 0.4] },
    ...thing("bouquet", 18, 30.6, 39.6, LOW, 0.5, 0, "bumper"),
    ...thing("bouquet", 18, 25, 43, LOW, 0.5, 1, "bumper"),
    ...cue("curtained", 18, 35.8, 9.4, Y, 0.35),
  ],
};

export const FINALE_HOLES: HoleDef[] = [flying, thunder, curtainCall];
