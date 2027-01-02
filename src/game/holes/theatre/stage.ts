// Act one, all three scenes of it on the same stage: the enchanted forest, the storm at sea and the magician.
import type { Contour, HoleDef, Vec2, Vec3 } from "../types";
import { landRise } from "../contours";
import { arcPoints, polyFloor } from "../build";
import { STAGE, at2, at3, bank, lay, rail } from "./plan";
import { cue, thing } from "./house";

const Y = STAGE;

// ---------------------------------------------------------------- 7: He's Behind You!

const TREES: Vec2[] = [[13.08, 17.19], [13.08, 13.5], [13.08, 9.81]];

/** The forest runs downhill, from the footlights to the back: a ball let go in the glade settles to one easy pace. */
const HILL = 1.6;
const down: Contour[] = [{ shape: "bank", from: at2(7, 13, 6), to: at2(7, 13, 22), rise: HILL }];
const cup7 = at3(7, 16, 4.4, Y);
const up7 = (x: number, z: number) => Y + landRise({ contours: down, cup: [cup7[0], cup7[2]] }, ...at2(7, x, z));
const on7 = (x: number, z: number): Vec3 => at3(7, x, z, up7(x, z));

const behindYou: HoleDef = {
  id: "theatre-7",
  course: "theatre",
  number: 7,
  name: "He's Behind You!",
  catches: 1.8,
  par: 4,
  tee: at3(7, 5, 25.5, Y + HILL),
  cup: cup7,
  teeAim: on7(20, 25.2),
  inSight: [on7(16, 19.5)],
  contours: { y: Y, shapes: down },
  wallStyle: "hedge",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [on7(10, 27.6), on7(25.6, 19), on7(23.6, 3)],
  parSign: { at: at3(7, 0.4, 23.6, Y + HILL), rotation: 0.35 },
  shortcutHint: "Off the fallen log into the glade just as the baron turns his back, rolling from one tree's shadow to the next as he looks round",
  pieces: [
    lay(7, 1, 22, 20, 29, Y, "stage"),
    lay(7, 20, 1, 27, 29, Y, "stage"),
    lay(7, 7, 1, 20, 6, Y, "stage"),
    lay(7, 7, 6, 20, 22, Y, "forest", { risky: true }),
    ...rail(7, [[7, 22], [1, 22], [1, 29], [27, 29], [27, 1], [7, 1], [7, 22]], Y),
    ...rail(7, [[7, 22], [14.9, 22]], Y),
    ...rail(7, [[17.1, 22], [20, 22], [20, 6], [17.1, 6]], Y),
    ...rail(7, [[14.9, 6], [7, 6]], Y),
    ...bank(7, 27, 29, -1, -1, Y),
    ...bank(7, 27, 1, -1, 1, Y),
    { kind: "wall", from: at2(7, 15.44, 24.64), to: at2(7, 16.56, 23.36), y: Y, height: 0.7, thickness: 0.3, hidden: true, style: "shield" },
    { kind: "houseprop", item: "log", at: at3(7, 16, 24, Y), rotation: Math.atan2(24.64 - 23.36, 16.56 - 15.44), size: 1.7 },
    ...TREES.flatMap(([x, z]) => thing("plytree", 7, x, z, Y, 0.6)),
    { kind: "post", at: at3(7, 8.4, 13.5, Y), radius: 0.5, height: 1.2, style: "pump", hidden: true },
    { kind: "baron", at: at3(7, 8.4, 13.5, Y), trees: TREES.map(([x, z]) => at2(7, x, z)), wide: 1.05, glade: { x1: 7 - 3, x2: 20 - 3, z1: 6 - 139.5, z2: 22 - 139.5 }, period: 10, looks: [2.26, 3.61, 5.19], look: 0.22, stare: 7.4 },
    { kind: "mover", from: at3(7, 21.7, 15, Y), to: at3(7, 25.3, 15, Y), period: 5.5, dwell: 0.5, style: "panto", size: [2, 1.4, 0.8] },
    ...thing("toadstool", 7, 24.8, 8.4, Y, 0.55, 0, "bumper"),
    ...thing("toadstool", 7, 22, 6.2, Y, 0.55, 0, "bumper"),
    ...cue("booted", 7, 11.5, 27.9, Y, 0.45),
  ],
};

// ---------------------------------------------------------------- 8: Storm at Sea

const storm: HoleDef = {
  id: "theatre-8",
  course: "theatre",
  number: 8,
  name: "Storm at Sea",
  catches: 1.4,
  par: 5,
  tee: at3(8, 3, 22, Y),
  cup: at3(8, 7, 3.4, Y),
  teeAim: at3(8, 20, 22.4, Y),
  inSight: [at3(8, 12.5, 18.4, Y)],
  wallStyle: "planks",
  noScenery: true,
  lostBelow: Y - 1.2,
  powerups: [at3(8, 17, 24.2, Y), at3(8, 29.6, 15, Y), at3(8, 24, 2.4, Y)],
  parSign: { at: at3(8, 0.4, 20.4, Y), rotation: 0.35 },
  shortcutHint: "Off the harbour wall, and into the middle of the rowing boat while it waits at the gap in the quay",
  pieces: [
    lay(8, 1, 19.5, 31, 25.5, Y, "quay"),
    lay(8, 26.5, 6.5, 31, 19.5, Y, "quay"),
    // (Without the even triangles, a slow ball was pushed back from the cup.)
    lay(8, 1, 1, 31, 6.5, Y, "quay", { trued: true }),
    ...rail(8, [[1, 19.5], [1, 25.5]], Y),
    ...rail(8, [[1, 25.5], [31, 25.5]], Y, { bounce: 0.8 }),
    ...rail(8, [[31, 25.5], [31, 1], [1, 1], [1, 6.5], [5, 6.5]], Y),
    ...rail(8, [[1, 19.5], [11, 19.5]], Y),
    ...rail(8, [[14, 19.5], [26.5, 19.5], [26.5, 6.5], [9, 6.5]], Y),
    ...bank(8, 31, 25.5, -1, -1, Y),
    ...bank(8, 31, 1, -1, 1, Y),
    {
      kind: "boat",
      sea: { x1: 1 - 5, x2: 26.5 - 5, z1: 6.5 - 136, z2: 19.5 - 136, y: Y },
      way: [
        { at: at2(8, 12.5, 18.2), secs: 1.5 },
        { at: at2(8, 12.5, 18.2), secs: 2.1 },
        { at: at2(8, 23, 18.2), secs: 1.5 },
        { at: at2(8, 23, 8), secs: 2.5 },
        { at: at2(8, 7, 8), secs: 0.9 },
        { at: at2(8, 7, 8), secs: 1.6 },
        { at: at2(8, 5.5, 17), secs: 1.4 },
      ],
      quay: 0,
      steps: 4,
      off: at3(8, 7, 5.9, Y),
      roll: 4.3,
    },
    { kind: "mover", from: at3(8, 21.6, 11.5, Y), to: at3(8, 28, 11.5, Y), period: 6.5, dwell: 0.9, style: "bowsprit", size: [4.6, 0.6, 0.5] },
    ...thing("lighthouse", 8, 15, 3.4, Y, 1),
    ...thing("pots", 8, 20.5, 5, Y, 0.6),
    ...cue("gale", 8, 22.6, 20.8, Y, 0.45),
  ],
};

// ---------------------------------------------------------------- 9: Sawn in Half

const HIGH = 0.6;
const [MX, MZ] = [11.5, 15.5];
/** Which way the feet have to point for the cup. */
const CUPWARDS = Math.atan2(4.5 - MZ, 5 - MX) + 2 * Math.PI;

const sawn: HoleDef = {
  id: "theatre-9",
  course: "theatre",
  number: 9,
  name: "Sawn in Half",
  catches: 1.8,
  par: 4,
  tee: at3(9, 4, 27, Y),
  cup: at3(9, 5, 4.5, Y),
  teeAim: at3(9, 20, 26.6, Y),
  inSight: [at3(9, 12.5, 20, Y + 1)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(9, 18, 28.4, Y), at3(9, 26, 20, Y), at3(9, 17, 6.6, Y)],
  parSign: { at: at3(9, 0.4, 24, Y), rotation: 0.35 },
  shortcutHint: "Off the footlight rail and up into the head half of the box, just before the feet are wheeled round to face the cup",
  pieces: [
    lay(9, 1, 23, 27, 30, Y, "stage"),
    lay(9, 21.5, 8, 27, 23, Y, "stage"),
    lay(9, 1, 1, 27, 8, Y, "stage"),
    { ...polyFloor(arcPoints(...at2(9, MX, MZ), 5.4, 0, Math.PI * 2 * (31 / 32), 31), Y + HIGH), surface: "stars", thickness: 0.35, risky: true },
    { kind: "strip", from: at3(9, 12, 23.1, Y), to: at3(9, 12, 20.7, Y + HIGH), width: 4.4, style: "plank", sided: true, risky: true },
    ...rail(9, [[1, 23], [1, 30]], Y),
    ...rail(9, [[1, 30], [27, 30]], Y, { bounce: 0.9 }),
    ...rail(9, [[27, 30], [27, 1], [1, 1], [1, 8], [21.5, 8], [21.5, 23], [14.2, 23]], Y),
    ...rail(9, [[9.8, 23], [1, 23]], Y),
    ...bank(9, 27, 30, -1, -1, Y),
    ...bank(9, 27, 1, -1, 1, Y),
    // The head half: open at this end.
    ...rail(9, [[11.55, 20.2], [11.55, 18.4], [13.45, 18.4], [13.45, 20.2]], Y + HIGH, { hidden: true, height: 0.9, thickness: 0.12 }),
    {
      kind: "sawbox",
      head: at3(9, 12.5, 20, Y + HIGH),
      half: 0.2,
      middle: at3(9, MX, MZ, Y + HIGH),
      orbit: 4.3,
      lands: 10.4,
      floor: Y,
      stops: [
        { a: Math.PI / 2, wait: 1.8, move: 2.5 },
        // (No stopping here: post it as she comes past.)
        { a: CUPWARDS, wait: 0, move: 2 },
        { a: Math.PI * 2, wait: 1, move: 1.5 },
      ],
    },
    { kind: "mover", from: at3(9, 22.9, 17.6, Y), to: at3(9, 25.6, 17.6, Y), period: 5, dwell: 0.4, style: "cards", size: [2, 1, 0.5] },
    { kind: "spinner", at: at3(9, 24.2, 11.6, Y), radius: 1.3, arms: 2, speed: 1.3, look: "rings" },
    ...thing("tophat", 9, 14, 4.5, Y, 0.6),
    ...thing("tophat", 9, 19, 3, Y, 0.6),
    ...cue("wand", 9, 19, 25, Y, 0.35, at3(9, 25, 26, Y)),
  ],
};

export const STAGE_HOLES: HoleDef[] = [behindYou, storm, sawn];
