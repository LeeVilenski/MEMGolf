import type { HoleDef, Vec3 } from "./types";
import { atX, atZ, barrel, cactus, extend, floor, plank, spinner, wall } from "./build";

/**
 * Wild West — Hole 1 "Dead Man's Plank".
 *
 * Safe route: an L-shaped dogleg — up the fairway, bank round the corner,
 * time the wagon wheel, then putt out. Par 3.
 *
 * Risky shortcut: a single narrow mine-cart plank with no rails, lined up
 * exactly from the tee to the cup. Fall off and it's +1 back where you were.
 */
const TEE: Vec3 = [0, 0, 10];
const CUP: Vec3 = [10, 0, -1];
const PLANK = extend(plank(atX(TEE, CUP, 2), atZ(TEE, CUP, 1), 0.5), 0.3);

export const wildWest01: HoleDef = {
  id: "ww-01",
  course: "wild-west",
  number: 1,
  name: "Dead Man's Plank",
  par: 3,
  tee: TEE,
  cup: CUP,
  shortcutHint: "Brave the mine plank for a straight shot at the cup",
  pieces: [
    floor(-2, -3, 2, 11), // tee box + fairway
    floor(2, -3, 12, 1), // east leg + green
    PLANK,

    ...wall([-2, -3], [-2, 11]),
    ...wall([-2, 11], [2, 11]),
    ...wall([2, 1], [2, 11], { cut: [PLANK] }),
    ...wall([-2, -3], [12, -3]),
    ...wall([12, -3], [12, 1]),
    ...wall([2, 1], [12, 1], { cut: [PLANK] }),

    cactus(-0.9, 0.2, 0, 0.35, 1.3),
    barrel(1.2, -2.2),
    spinner(6, -1, 1.7, 1.1),

    { kind: "decor", at: [3.0, -1.2, 9.4], item: "sign", text: "SHORTCUT!", rotation: -0.5 },
    { kind: "decor", at: [10.6, -1.2, -1], item: "arch", rotation: Math.PI / 2 },
  ],
};
