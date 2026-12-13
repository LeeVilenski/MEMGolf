import type { HoleDef } from "./types";

/**
 * Wild West — Hole 1 "Dead Man's Plank" (test hole).
 *
 * Safe route: an L-shaped dogleg — up the fairway, bank round the corner,
 * time the wagon wheel, then putt out. Par 3.
 *
 * Risky shortcut: a single narrow mine-cart plank with no rails, lined up
 * exactly from the tee to the cup. Hit it dead straight with the right power
 * and it's a hole-in-one. Fall off and it's +1 stroke back where you were.
 */

// The shortcut plank sits on the straight line from tee (0,10) to cup (10,-1).
const TEE: [number, number, number] = [0, 0, 10];
const CUP: [number, number, number] = [10, 0, -1];

export const wildWest01: HoleDef = {
  id: "ww-01",
  course: "wild-west",
  number: 1,
  name: "Dead Man's Plank",
  par: 3,
  tee: TEE,
  cup: CUP,
  shortcutHint: "Brave the mine plank for a straight shot at the cup",
  parSign: { at: [-3.1, -1.2, 9.2], rotation: 0.35 },
  pieces: [
    // --- Surfaces ---
    { kind: "floor", center: [0, 0, 4], size: [4, 14] }, // tee box + fairway (x -2..2, z -3..11)
    { kind: "floor", center: [7, 0, -1], size: [10, 4] }, // east leg + green (x 2..12, z -3..1)

    // Shortcut plank, extended slightly into each floor so the joins are flush.
    { kind: "strip", from: [1.73, 0, 8.1], to: [8.45, 0, 0.7], width: 1.1, style: "plank" },

    // --- Walls ---
    { kind: "wall", from: [-2, -3], to: [-2, 11] }, // west
    { kind: "wall", from: [-2, 11], to: [2, 11] }, // south (behind tee)
    { kind: "wall", from: [2, 1], to: [2, 6.8] }, // fairway east, below plank gap
    { kind: "wall", from: [2, 8.8], to: [2, 11] }, // fairway east, above plank gap
    { kind: "wall", from: [-2, -3], to: [12, -3] }, // north
    { kind: "wall", from: [12, -3], to: [12, 1] }, // far east
    { kind: "wall", from: [2, 1], to: [7.3, 1] }, // east leg south, before plank gap
    { kind: "wall", from: [9.1, 1], to: [12, 1] }, // east leg south, after plank gap

    // --- Obstacles ---
    { kind: "post", at: [-0.9, 0, 0.2], radius: 0.35, height: 1.3, style: "cactus" },
    { kind: "post", at: [1.2, 0, -2.2], radius: 0.3, height: 0.6, style: "barrel" },
    { kind: "spinner", at: [6, 0, -1], radius: 1.7, arms: 4, speed: 1.1 },

    // --- Decoration ---
    { kind: "decor", at: [-30, -1.2, -24], item: "mesa", scale: 3.5 },
    { kind: "decor", at: [14, -1.2, -30], item: "mesa", scale: 4.5, rotation: 0.6 },
    { kind: "decor", at: [32, -1.2, -8], item: "mesa", scale: 3, rotation: 1.4 },
    { kind: "decor", at: [-6, -1.2, 6], item: "cactus", scale: 1.4 },
    { kind: "decor", at: [6, -1.2, 9], item: "cactus", scale: 1.1, rotation: 1 },
    { kind: "decor", at: [15, -1.2, 3], item: "cactus", scale: 1.6, rotation: 2 },
    { kind: "decor", at: [3.0, -1.2, 9.4], item: "sign", text: "SHORTCUT!", rotation: -0.5 },
    { kind: "decor", at: [10.6, -1.2, -1], item: "arch", rotation: Math.PI / 2 },
    { kind: "decor", at: [-14, -1.19, -2], item: "water", size: [9, 60], rotation: 0.25 },
    { kind: "decor", at: [-22, -1.2, -30], item: "dune", scale: 9 },
    { kind: "decor", at: [26, -1.2, -34], item: "dune", scale: 12 },
    { kind: "decor", at: [40, -1.2, 10], item: "dune", scale: 8 },
  ],
};
