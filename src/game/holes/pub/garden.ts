// The Pub course, holes 16 to 18: the beer garden at dusk, the lock-in after
// last orders, and the long walk home from the far end of the bar to the
// doormat where the round began.
//
// Coordinates as everywhere else: x = east, y = up, z = south (towards the tee).
import type { HoleDef, Piece, Vec2, Vec3, WallPiece } from "../types";
import { bumper, door, floor, kicker, polyFloor, sand, wall, walls } from "../build";

const course = "pub" as const;

/** Collision-only walls round a footprint (furniture drawn by its own prop). */
function solidBox(x1: number, z1: number, x2: number, z2: number, height: number, y = 0): WallPiece[] {
  return walls(
    [
      [x1, z1],
      [x2, z1],
      [x2, z2],
      [x1, z2],
    ],
    { closed: true, height, y, thickness: 0.12 },
  ).map((w) => ({ ...w, hidden: true }));
}

/** A rectangle of half-size (hw, hd) centred on (cx, cz), turned by `rot` (radians about y). */
function rotRect(cx: number, cz: number, hw: number, hd: number, rot: number): Vec2[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return (
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ] as Vec2[]
  ).map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c] as Vec2);
}

// ---------------------------------------------------------------- 16
function beerGarden(): HoleDef {
  const tee: Vec3 = [-2.1, 0, 10.7];
  const cup: Vec3 = [2.2, 0, -8.6];
  // The shortcut line: the Spring crate on the patio, the wall, then the
  // picnic table pointing straight at the cup.
  const crate: Vec3 = [-1.7, 0, 8.7];
  const ang = Math.atan2(cup[0] - crate[0], -(cup[2] - crate[2])); // turn from due north
  const tableC: Vec2 = [crate[0] + Math.sin(ang) * 5.8, crate[2] - Math.cos(ang) * 5.8];
  const tableTop = rotRect(tableC[0], tableC[1], 0.62, 2.7, -ang);
  const benchL = rotRect(tableC[0] - Math.cos(ang) * 1.05, tableC[1] - Math.sin(ang) * 1.05, 0.26, 2.7, -ang);
  const benchR = rotRect(tableC[0] + Math.cos(ang) * 1.05, tableC[1] + Math.sin(ang) * 1.05, 0.26, 2.7, -ang);
  const around = rotRect(tableC[0], tableC[1], 1.36, 2.75, -ang);
  // The duck pond bites into the west side of the lawn.
  const pondC: Vec2 = [-7.4, -5.6];
  const pondR = 3.4;
  const bite: Vec2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + 0.25 + ((Math.PI - 0.5) * i) / 14;
    bite.push([pondC[0] + Math.cos(a) * pondR, pondC[1] - Math.sin(a) * pondR]);
  }
  const zBite = (z: number) => Math.sqrt(Math.max(0, pondR * pondR - (z - pondC[1]) ** 2));
  void zBite;
  const lawn: Vec2[] = [
    [-7, 6.4],
    [7, 6.4],
    [7, -14],
    [-7, -14],
    ...bite.reverse().filter(([x]) => x >= -7.05).map(([x, z]) => [Math.max(-7, x), z] as Vec2),
  ];
  return {
    id: "pub-16",
    course,
    number: 16,
    name: "The Beer Garden",
    par: 4,
    tee,
    cup,
    teeAim: [5.8, 0, 6.4],
    noScenery: true,
    shortcutHint: "Pick up the Spring crate on the patio and hop the garden wall onto the picnic table, which runs straight at the cup",
    fixedPowerups: [{ at: crate, kind: "spring" }],
    powerups: [],
    pieces: [
      // The patio outside the back door.
      { ...floor(-7, 6.4, 7, 12), surface: "boards" },
      // The lawn, with the pond cut out of it.
      polyFloor(lawn),
      // Pub back wall, patio sides.
      ...walls(
        [
          [-7, 6.4],
          [-7, 12],
          [7, 12],
          [7, 6.4],
        ],
        { chamfer: 0.6 },
      ),
      // The tall garden wall, and the gate through it.
      ...wall([-7, 6.4], [4.5, 6.4], { height: 0.8, thickness: 0.3 }),
      door([4.5, 0, 6.4], 2.45, [1, 0], -1.5, 5.5),
      // Hedges round the lawn (not along the pond, which is open water).
      ...walls(
        [
          [-7, -14 + 0.01],
          [7, -14],
          [7, 6.4],
        ],
        { chamfer: 0.8, height: 0.55 },
      ),
      ...wall([-7, 6.4], [-7, pondC[1] + pondR * Math.sin(Math.PI / 2 - 0.25) + 0.2], { height: 0.55 }),
      ...wall([-7, -14], [-7, pondC[1] - pondR * Math.sin(Math.PI / 2 - 0.25) - 0.2], { height: 0.55 }),
      // The picnic table: its top is playable, benches either side.
      { ...polyFloor(tableTop, 0.74), surface: "boards" },
      { ...polyFloor(benchL, 0.42), surface: "boards" },
      { ...polyFloor(benchR, 0.42), surface: "boards" },
      ...walls(around, { closed: true, height: 0.42, thickness: 0.12 }).map((w) => ({ ...w, hidden: true })),
      // A second picnic table and the flower tubs.
      ...solidBox(3.6, -4.6, 6.2, -2.4, 0.75),
      bumper(-2.6, -1.0, 0, 0.42),
      bumper(4.6, 1.6, 0, 0.38),
      bumper(-1.2, -11.8, 0, 0.42),
      // The pub dog, loose on the lawn.
      { kind: "chaser", home: [5.6, 0, -11.6], yard: [-1.4, -13.2, 6.4, 3.6], speed: 2.4, style: "dog" },
    ],
  };
}

// ---------------------------------------------------------------- 17
function lockIn(): HoleDef {
  const tee: Vec3 = [1.9, 0, 11];
  const cup: Vec3 = [-7.3, 0, -7.25];
  const counterY = 0.85;
  // The tipped-up beer crate in the bottom aisle, lined up over both settles at the bar.
  const k0: Vec3 = [1.25, 0, 9.1];
  const dir: Vec2 = [-0.33, -0.944];
  const kick = kicker(k0, [k0[0] + dir[0] * 0.95, 0.66, k0[2] + dir[1] * 0.95], 0.9);
  return {
    id: "pub-17",
    course,
    number: 17,
    name: "The Lock-In",
    par: 5,
    tee,
    cup,
    teeAim: [-6, 0, 9],
    noScenery: true,
    shortcutHint: "Hit the tipped-up beer crate hard on the cup's line: over both settles, under the roller shutter and down behind the bar",
    powerups: [],
    pieces: [
      // The bar room.
      { ...floor(-8.1, -4.4, 8.1, 12.2), surface: "boards" },
      // The counter (top is playable), with the bar flap open at the east end.
      { ...floor(-8.1, -6.0, 5.6, -4.4, counterY), surface: "boards" },
      // Behind the bar: the serving aisle, open to the room through the flap.
      { ...floor(-8.1, -8.0, 8.1, -6.0), surface: "boards" },
      { ...floor(5.6, -6.0, 8.1, -4.4), surface: "boards" },
      // Counter front and back faces.
      // (Thick, so a ball slammed into them can't squeeze through into the counter.)
      ...wall([-8.1, -4.6], [5.4, -4.6], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      ...wall([-8.1, -5.8], [5.4, -5.8], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      ...wall([5.4, -5.8], [5.4, -4.6], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      // Room walls, and the back-bar shelves.
      ...walls(
        [
          [-8.1, -4.4],
          [-8.1, 12.2],
          [8.1, 12.2],
          [8.1, -8.0],
          [-8.1, -8.0],
          [-8.1, -6.0],
        ],
        { chamfer: 0.6, height: 0.7 },
      ),
      // Two long, high-backed settles: you can only go round them.
      ...wall([-3.4, 6.2], [8.1, 6.2], { height: 1.15, thickness: 0.42 }),
      ...wall([-8.1, 0.6], [3.4, 0.6], { height: 1.15, thickness: 0.42 }),
      kick,
      // Run-off: the glass washer at the foot of the counter, where short balls drop.
      { ...sand(-3.6, -3.4, 1.8, 0.92, 0, 0), depth: 0.2, look: "glasswasher" },
      // The roller shutter over the counter, and the bell that dims the lights.
      { kind: "shutter", from: [-8.1, -5.45], to: [5.6, -5.45], y: counterY, open: 1.5, period: 7, shut: 0.38, lamp: [-0.2, 3.3, -5.45] },
      { kind: "dim", period: 16, length: 3.2, phase: 0.55, bell: [6.8, 2.6, -6.4] },
      // Tables with the chairs up on them.
      ...solidBox(-5.6, 8.0, -4.0, 9.6, 0.75),
      ...solidBox(-1.2, 2.6, 0.4, 4.2, 0.75),
      ...solidBox(4.4, -2.6, 6.0, -1.0, 0.75),
      ...solidBox(-6.6, -2.6, -5.0, -1.0, 0.75),
      // The landlord, mopping the top aisle.
      { kind: "mover", from: [4.6, 0, -2.6], to: [7.4, 0, -2.6], period: 6, size: [0.6, 1.4, 0.5], style: "cow" },
      // Kegs and the till behind the bar.
      bumper(-1.2, -7.3, 0, 0.32),
      bumper(2.6, -6.7, 0, 0.32),
    ],
  };
}

// ---------------------------------------------------------------- 18
function timeGentlemen(): HoleDef {
  const barY = 0.9;
  const tee: Vec3 = [-7.5, barY, -9.7];
  const cup: Vec3 = [5.0, 0, 11.0];
  return {
    id: "pub-18",
    course,
    number: 18,
    name: "Time, Gentlemen, Please",
    par: 5,
    tee,
    cup,
    teeAim: [6, barY, -9.7],
    noScenery: true,
    shortcutHint: "Putt into the yard of ale's funnel beside the tee at just the right pace: it carries you the length of the pub to the doormat",
    powerups: [],
    pieces: [
      // The bar top, the tee at its far end.
      { ...floor(-8.4, -10.8, 6.2, -8.6, barY), surface: "boards" },
      // Brass rail along the front of the bar; the back drops away behind the bar.
      ...wall([-8.4, -8.6], [4.6, -8.6], { y: barY, height: 0.2, thickness: 0.1 }),
      ...wall([-8.4, -10.8], [-8.4, -8.6], { y: barY, height: 0.2, thickness: 0.1 }),
      // Crate steps down at the east end.
      { ...floor(4.6, -8.6, 7.4, -7.4, 0.6), surface: "boards" },
      { ...floor(4.6, -7.4, 7.4, -6.2, 0.3), surface: "boards" },
      // The floor of the pub.
      { ...floor(-8.6, -8.6, 8.6, 9.4), surface: "boards" },
      // The entrance flagstones and the doormat.
      { ...floor(1.8, 9.4, 8.6, 12.6) },
      ...walls(
        [
          [4.6, -8.6],
          [-8.6, -8.6],
          [-8.6, 9.4],
          [1.8, 9.4],
          [1.8, 12.6],
          [3.6, 12.6],
        ],
        { chamfer: 0.6, height: 0.6 },
      ),
      ...walls(
        [
          [6.4, 12.6],
          [8.6, 12.6],
          [8.6, -8.6],
          [7.4, -8.6],
        ],
        { chamfer: 0.6, height: 0.6 },
      ),
      // Pool table, fireplace, chairs and the sleeping dog.
      ...solidBox(-4.5, -3.0, 0.9, 0.6, 0.8),
      ...solidBox(-8.6, 0.4, -7.2, 6.2, 0.5),
      ...solidBox(2.5, -1.4, 4.7, 0.6, 0.75),
      bumper(-4.7, 7.4, 0, 0.45),
      // The last-orders bell's clapper, swinging across the bar.
      { kind: "mover", from: [-0.4, barY, -10.5], to: [-0.4, barY, -8.9], period: 2.6, size: [0.3, 0.5, 0.3], style: "minecart" },
      // The yard of ale (placeholder: a tunnel from the funnel to the doormat).
      {
        kind: "tube",
        points: [
          [-6.4, barY, -10.3],
          [-6.2, barY + 0.5, -10.9],
          [-5.4, 2.6, -10.6],
          [-2.0, 2.9, -7.0],
          [2.6, 2.4, 1.0],
          [4.7, 1.4, 5.6],
          [5.08, 0.25, 7.3],
          [5.1, 0.12, 8.0],
        ],
        mouth: 0.3,
        inDir: [0, -1],
        exitDir: [0, 1],
        minSpeed: 4.6,
        keep: 2.2,
      },
    ] as Piece[],
  };
}

export const PUB_GARDEN: HoleDef[] = [beerGarden(), lockIn(), timeGentlemen()];
