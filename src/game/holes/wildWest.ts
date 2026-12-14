// The Wild West course: 18 holes that get longer as the round goes on. Every
// hole has a normal route and a risky line that can give you a hole-in-one —
// nothing on the course tells you where it is.
import type { HoleDef, Piece, StripPiece, Vec2, Vec3 } from "./types";
import {
  arcPoints,
  atZ,
  barrel,
  building,
  bumper,
  cactus,
  channel,
  current,
  decor,
  door,
  dustDevil,
  extend,
  floor,
  jumpPad,
  kicker,
  mineShaft,
  minecart,
  path,
  plank,
  polyFloor,
  ramp,
  rampWalls,
  rideCart,
  rock,
  sand,
  scorpion,
  sign,
  snake,
  spinner,
  tumbleweed,
  wall,
  walls,
} from "./build";
import { pointInPoly } from "../ballRules";

const course = "wild-west" as const;
/** How far back the outside corners of a hole are cut off, for clean bank shots. */
const CH = 0.9;

/** Planks bridging every gap where the straight line a→b leaves the outline `poly`. */
function bridgeLine(poly: Vec2[], a: Vec3, b: Vec3, width: number): StripPiece[] {
  const out: StripPiece[] = [];
  const n = 200;
  let start = -1;
  const at = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= n; i++) {
    const p = at(i / n);
    const on = pointInPoly(poly, p[0], p[2]);
    if (!on && start < 0) start = i;
    if (on && start >= 0) {
      out.push(extend(plank(at((start - 1) / n), at(i / n), width), 0.35));
      start = -1;
    }
  }
  return out;
}

// ---------------------------------------------------------------- 1
function deadMansPlank(): HoleDef {
  const tee: Vec3 = [0, 0, 11];
  const cup: Vec3 = [12.6, 0, -0.3];
  // A curving, banked mine plank: take it at the right pace or it throws you off.
  const trail = path(
    [
      [0.9, 0, 9.6],
      [3.0, 0, 7.25],
      [5.3, 0, 5.2],
      [7.9, 0, 3.2],
    ],
    0.9,
    { bank: -0.03 },
  );
  return {
    id: "ww-01",
    course,
    number: 1,
    name: "Dead Man's Plank",
    par: 3,
    tee,
    cup,
    teeAim: [0, 0, 0],
    shortcutHint: "The curving mine plank runs straight to the green — if your pace is right",
    pieces: [
      floor(-2, -3, 2, 12.5),
      floor(2, -3, 14.5, 1.5),
      floor(6.8, 1.5, 14.5, 4),
      trail,
      ...walls(
        [
          [2, 1.5],
          [2, 12.5],
          [-2, 12.5],
          [-2, -3],
          [14.5, -3],
          [14.5, 4],
          [6.8, 4],
          [6.8, 1.5],
          [2, 1.5],
        ],
        { chamfer: CH, closed: true, cut: [trail] },
      ),
      cactus(-0.9, 0.4, 0, 0.35, 1.3),
      barrel(1.2, -2.2),
      spinner(6.6, -0.8, 1.7, 1.1),
      rock(11.2, -2.3, 0, 0.35),
      decor("skull", 4.5, 8.5, -1.2, 0.6),
    ],
  };
}

// ---------------------------------------------------------------- 2
function barrelRun(): HoleDef {
  return {
    id: "ww-02",
    course,
    number: 2,
    name: "Barrel Run",
    par: 2,
    tee: [0, 0, 8.5],
    cup: [0, 0, -8],
    shortcutHint: "A barrel blocks the straight line: bank it off the right-hand wall",
    pieces: [
      floor(-2.2, -10, 2.2, 10),
      ...walls(
        [
          [-2.2, -10],
          [2.2, -10],
          [2.2, 10],
          [-2.2, 10],
        ],
        { closed: true, chamfer: 0.8 },
      ),
      // Dead on the line to the cup.
      barrel(0, 0, 0, 0.34),
      barrel(1.5, 5.4),
      barrel(-1.4, 4.0),
      barrel(-1.0, -4.6),
      barrel(1.7, -5.7, 0, 0.26),
      barrel(-1.6, -8.6, 0, 0.26),
      decor("wagon", -4.2, 3, -1.2, 0.3),
    ],
  };
}

// ---------------------------------------------------------------- 3
function upTheMesa(): HoleDef {
  const tee: Vec3 = [-2.5, 0, 10];
  const cup: Vec3 = [2.5, 1.2, -9];
  const rampA = ramp([3.3, 0, 5], [3.3, 0.6, 2], 2.6);
  const rampB = ramp([-3.3, 0.6, -1], [-3.3, 1.2, -4], 2.6);
  // A guarded goat trail round the east face of the mesa, from the middle tier
  // straight to the top: hit it too soft and it rolls all the way back down.
  const trail = path(
    [
      [4.3, 0.6, 0.4],
      [5.75, 0.64, -0.7],
      [6.05, 0.95, -3.0],
      [5.3, 1.2, -5.0],
      [4.1, 1.2, -6.0],
    ],
    0.62,
    { lip: 0.1 },
  );
  return {
    id: "ww-03",
    course,
    number: 3,
    name: "Up the Mesa",
    par: 3,
    tee,
    cup,
    teeAim: [3.3, 0, 4],
    shortcutHint: "A goat trail round the side of the mesa skips the second ramp",
    pieces: [
      floor(-5, 5, 5, 12),
      floor(-5, -1, 5, 2, 0.6),
      floor(-5, -12, 5, -4, 1.2),
      rampA,
      rampB,
      trail,
      // Bottom tier
      ...walls(
        [
          [-5, 5],
          [-5, 12],
          [5, 12],
          [5, 5],
        ],
        { chamfer: CH },
      ),
      ...wall([-5, 5], [5, 5], { cut: [rampA] }),
      ...rampWalls(rampA),
      // Middle tier
      ...wall([-5, -1], [-5, 2], { y: 0.6 }),
      ...wall([5, -1], [5, 2], { y: 0.6, cut: [trail] }),
      ...wall([-5, 2], [5, 2], { y: 0.6, cut: [rampA] }),
      ...wall([-5, -1], [5, -1], { y: 0.6, cut: [rampB] }),
      ...rampWalls(rampB),
      // Mesa top
      ...walls(
        [
          [-5, -4],
          [-5, -12],
          [5, -12],
          [5, -4],
        ],
        { y: 1.2, chamfer: CH, cut: [trail] },
      ),
      ...wall([-5, -4], [5, -4], { y: 1.2, cut: [rampB] }),
      cactus(-2.5, 8.2, 0, 0.3, 1.2),
      barrel(0.5, 0.5, 0.6),
      rock(-1.2, 0.9, 0.6, 0.3),
      sand(-1.8, -8.6, 1.3, 0.9, 1.2),
      scorpion([0.2, 1.2, -6.2], [3.6, 1.2, -6.2], 5.5),
      barrel(3.6, -11, 1.2),
    ],
  };
}

// ---------------------------------------------------------------- 4
function rattlesnakePass(): HoleDef {
  const tee: Vec3 = [0, 0, 11.5];
  const cup: Vec3 = [3.8, 0, -11.2];
  const pass = channel(
    [
      [0, 13],
      [0, 6],
      [6, 1],
      [0.5, -5],
      [4.5, -12.8],
    ],
    3.6,
  );
  // Planks over every drop on the dead-straight line from tee to cup.
  const planks = bridgeLine(pass, tee, cup, 0.42);
  return {
    id: "ww-04",
    course,
    number: 4,
    name: "Rattlesnake Pass",
    par: 3,
    tee,
    cup,
    teeAim: [0, 0, 5],
    shortcutHint: "Planks span the drops on the dead-straight line — mind the snakes",
    pieces: [
      polyFloor(pass),
      ...planks,
      ...walls(pass, { closed: true, chamfer: 1.0, cut: planks }),
      // Rattlers slither across the pass.
      snake([-1.3, 0, 8], [1.3, 0, 8], 3.2),
      snake([1.9, 0, -1.7], [3.8, 0, -3.4], 2.8, 0.4),
      snake([2.2, 0, -9.2], [4.6, 0, -8.0], 3.6, 0.7),
      rock(4.4, 2.6, 0, 0.45),
      rock(0.9, -4.3, 0, 0.4),
      rock(-1.1, 4.4, 0, 0.35),
      cactus(1.3, 12, 0, 0.28, 1.1),
      decor("skull", -3, 0, -1.2, 0.4),
    ],
  };
}

// ---------------------------------------------------------------- 5
function minecartExpress(): HoleDef {
  // A ride-on cart at course height: drop the ball in, ride across the pit,
  // and it carries on out of the far side with the speed and line it came in with.
  return {
    id: "ww-05",
    course,
    number: 5,
    name: "Minecart Express",
    par: 3,
    tee: [-4, 0, 5.6],
    cup: [4, 0, -5],
    teeAim: [-3, 0, 0],
    setting: "mine",
    shortcutHint: "Bank it into the cart at the right angle and it rolls out towards the cup",
    pieces: [
      // Tee ledge
      floor(-6, 0.52, -1.5, 7.5),
      ...walls(
        [
          [-6, 0.69],
          [-6, 7.5],
          [-1.5, 7.5],
          [-1.5, 0.69],
        ],
        { chamfer: 0.7 },
      ),
      ...wall([-6, 0.69], [-3.85, 0.69]),
      ...wall([-2.15, 0.69], [-1.5, 0.69]),
      rideCart([-3, 0, 0], [2, 0, 0], [0, -1], 2.2, 1.6),

      // Green ledge
      floor(0, -8.5, 7, -0.52),
      ...wall([0, -0.69], [1.15, -0.69]),
      ...wall([2.85, -0.69], [7, -0.69]),
      ...walls(
        [
          [0, -0.69],
          [0, -8.5],
          [7, -8.5],
          [7, -0.69],
        ],
        { chamfer: CH },
      ),
      sand(1.5, -6.6, 0.9, 1.1),
      sand(5.8, -3.2, 0.6, 1.0),
      barrel(1.4, -3.6),
      rock(5.6, -7.4, 0, 0.35),
    ],
  };
}

// ---------------------------------------------------------------- 6
function bankJob(): HoleDef {
  const vault = door([-0.9, 0, -5], 1.75, [1, 0], -Math.PI / 2 * 0.95, 4.2, { style: "vault", height: 0.5 });
  return {
    id: "ww-06",
    course,
    number: 6,
    name: "Bank Job",
    par: 3,
    tee: [0, 0, 11],
    cup: [0, 0, -8.5],
    shortcutHint: "Time the vault door — or find the dynamite hole in the vault's side",
    pieces: [
      floor(-6, 6, 6, 13),
      { ...floor(-6, -11, 6, 6), surface: "boards" },
      ...walls(
        [
          [-6, -11],
          [6, -11],
          [6, 13],
          [-6, 13],
        ],
        { closed: true, chamfer: 0.8 },
      ),
      // Front of the bank, with its door.
      ...wall([-6, 6], [-1.2, 6]),
      ...wall([1.2, 6], [6, 6]),
      // Teller counter with three windows.
      ...wall([-6, 0.5], [-3.4, 0.5]),
      ...wall([-2.6, 0.5], [-0.45, 0.5]),
      ...wall([0.45, 0.5], [2.6, 0.5]),
      ...wall([3.4, 0.5], [6, 0.5]),
      // The vault: a door that swings open and shut, and a dynamite hole in the east wall.
      ...wall([-3.2, -11], [-3.2, -5]),
      ...wall([3.2, -11], [3.2, -10.3]),
      ...wall([3.2, -9.55], [3.2, -5]),
      ...wall([-3.2, -5], [-0.9, -5]),
      ...wall([0.9, -5], [3.2, -5]),
      vault,
      barrel(-2.4, -10.2, 0, 0.26),
      barrel(2.4, -6, 0, 0.24),
      barrel(-4.8, -3, 0, 0.3),
      barrel(4.6, 3.4, 0, 0.3),
      cactus(-4.4, 10.5, 0, 0.3, 1.2),
      building(0, -2.5, [12, 3.2, 17], { y: 0, open: true, sign: "BANK", colour: "#8f6b4a" }),
    ],
  };
}

// ---------------------------------------------------------------- 7
function canyonLeap(): HoleDef {
  const kick = kicker([0, 0, 9.4], [0, 0.62, 8.0], 1.3);
  return {
    id: "ww-07",
    course,
    number: 7,
    name: "Canyon Leap",
    par: 3,
    tee: [0, 0, 13],
    cup: [0.5, 0, -4.5],
    shortcutHint: "Hit the kicker to land on the little ledge across the canyon",
    pieces: [
      floor(-3, 8, 7, 15),
      floor(4, 1, 7, 8),
      // The landing ledge: small, with a long drop all round the front.
      floor(-1.2, 1, 1.2, 4.5),
      floor(-4, -9, 7, 1),
      kick,
      ...walls(
        [
          [-3, 8],
          [-3, 15],
          [7, 15],
          [7, -9],
          [-4, -9],
          [-4, 1],
          [-1.2, 1],
        ],
        { chamfer: CH },
      ),
      ...wall([-1.2, 1], [-1.2, 4.5]),
      ...wall([1.2, 4.5], [1.2, 1]),
      ...wall([1.2, 1], [4, 1]),
      ...wall([4, 1], [4, 8]),
      ...wall([-3, 8], [-0.8, 8]),
      ...wall([0.8, 8], [4, 8]),
      // Bunkers all round the flag.
      sand(-1.7, -4.4, 0.9, 1.5),
      sand(2.7, -4.6, 0.9, 1.5),
      sand(0.5, -7.4, 1.8, 0.7),
      sand(-0.75, -1.9, 0.6, 0.45),
      sand(1.75, -1.9, 0.6, 0.45),
      cactus(5.5, 4.5, 0, 0.3, 1.1),
      barrel(-3.2, -8.2),
      rock(5.8, -7.6, 0, 0.4),
    ],
  };
}

// ---------------------------------------------------------------- 8
function tumbleweedAlley(): HoleDef {
  const up = ramp([0, 0, 6], [0, 0.7, 3], 7);
  const down = ramp([0, 0.7, -5], [0, 0, -8], 7);
  return {
    id: "ww-08",
    course,
    number: 8,
    name: "Tumbleweed Alley",
    par: 3,
    tee: [-1.8, 0, 13],
    cup: [1.8, 0, -12.5],
    shortcutHint: "Dodge the tumbleweeds on the long diagonal over the rise",
    pieces: [
      floor(-3.5, 6, 3.5, 15),
      up,
      floor(-3.5, -5, 3.5, 3, 0.7),
      down,
      floor(-3.5, -16, 3.5, -8),
      ...walls(
        [
          [-3.5, 6],
          [-3.5, 15],
          [3.5, 15],
          [3.5, 6],
        ],
        { chamfer: 0.8 },
      ),
      ...rampWalls(up),
      ...wall([-3.5, 3], [-3.5, -5], { y: 0.7 }),
      ...wall([3.5, 3], [3.5, -5], { y: 0.7 }),
      ...rampWalls(down),
      ...walls(
        [
          [-3.5, -8],
          [-3.5, -16],
          [3.5, -16],
          [3.5, -8],
        ],
        { chamfer: 0.8 },
      ),
      // Lanes stop well short of the walls so a ball can't get pinned and batted back and forth.
      tumbleweed([-2.3, 0, 9.6], [2.3, 0, 8.4], 3.4, 0.2, 0.8),
      tumbleweed([2.3, 0.7, 0.9], [-2.3, 0.7, -0.7], 3.0, 0.5, 0.9),
      tumbleweed([-2.3, 0.7, -3.4], [2.3, 0.7, -2.6], 4.0, 0.1, 0.8),
      tumbleweed([2.3, 0, -10.2], [-2.3, 0, -11.2], 3.6, 0.7, 0.8),
      cactus(2.6, 11.8, 0, 0.28, 1.1),
      barrel(-2.8, -15.2),
      barrel(2.8, 14.2),
      // The town either side of the alley.
      building(-6.6, 11, [4, 3, 4], { rotation: Math.PI / 2, sign: "HOTEL" }),
      building(-6.6, 3, [4, 3.4, 5], { rotation: Math.PI / 2, sign: "SALOON" }),
      building(-6.6, -6, [4, 2.8, 4], { rotation: Math.PI / 2, sign: "BARBER" }),
      building(6.6, 9, [4, 3.2, 5], { rotation: -Math.PI / 2, sign: "GENERAL STORE" }),
      building(6.6, -1, [4, 2.6, 4], { rotation: -Math.PI / 2, sign: "SHERIFF" }),
      building(6.6, -10, [4, 3, 4], { rotation: -Math.PI / 2, sign: "JAIL" }),
    ],
  };
}

// ---------------------------------------------------------------- 9
function highNoon(): HoleDef {
  const tee: Vec3 = [-3.5, 0, 11];
  const cup: Vec3 = [3.5, 1.2, -11];
  const main = ramp([-4.5, 0, 1], [-4.5, 1.2, -5], 3);
  // Two ball-widths wide: walk it, don't run it.
  const pk = extend(plank(atZ(tee, cup, 1, 0), atZ(tee, cup, -5, 1.2), 0.36), 0.3);
  return {
    id: "ww-09",
    course,
    number: 9,
    name: "High Noon",
    par: 4,
    tee,
    cup,
    shortcutHint: "A plank two balls wide climbs straight to the flag",
    // Hand-placed crates, both on open felt you can roll to.
    powerups: [
      [2.2, 0, 7],
      [-2.4, 1.2, -9.6],
    ],
    pieces: [
      floor(-6, 1, 6, 13),
      floor(-6, -15, 6, -5, 1.2),
      main,
      pk,
      ...walls(
        [
          [-6, 1],
          [-6, 13],
          [6, 13],
          [6, 1],
        ],
        { chamfer: CH },
      ),
      ...wall([-6, 1], [6, 1], { cut: [main, pk] }),
      ...walls(
        [
          [-6, -5],
          [-6, -15],
          [6, -15],
          [6, -5],
        ],
        { y: 1.2, chamfer: CH },
      ),
      ...wall([-6, -5], [6, -5], { y: 1.2, cut: [main, pk] }),
      ...rampWalls(main),
      spinner(0.3, -10, 1.5, 1.2, 4, 1.2),
      sand(4.4, -7.2, 0.9, 0.7, 1.2),
      cactus(3, 6, 0, 0.3, 1.3),
      cactus(-3.2, 4, 0, 0.3, 1.1),
      barrel(4.5, 2.5),
      // The clock strikes twelve over the mesa.
      building(0, -18.5, [5, 4.2, 3], { y: -1.2, sign: "HIGH NOON" }),
    ],
  };
}

// ---------------------------------------------------------------- 10
function mineShaftHole(): HoleDef {
  const mouth: Vec3 = [-3.9, 0, 6.2];
  const entrance: Vec3 = [1.2, 0, 3.4];
  const dx = entrance[0] - mouth[0];
  const dz = entrance[2] - mouth[2];
  const l = Math.hypot(dx, dz);
  // A long, narrow, lipless chute (under two ball widths) into the shaft: line it up or fall off.
  const chute = path([mouth, [mouth[0] + dx * 0.5, 0, mouth[2] + dz * 0.5], entrance], 0.34);
  const tee: Vec3 = [mouth[0] - (dx / l) * 1.8, 0, mouth[2] - (dz / l) * 1.8];
  return {
    id: "ww-10",
    course,
    number: 10,
    name: "The Mine Shaft",
    par: 3,
    tee,
    cup: [5, 0, 6.5],
    teeAim: [-5, 0, -6],
    shortcutHint: "Line up perfectly with the long chute into the mine shaft",
    pieces: [
      floor(-7, -6, -3, 9),
      floor(-7, -10, 7, -6),
      floor(3, -6, 7, 9),
      chute,
      mineShaft(entrance, [dx / l, dz / l], [3.8, 0, 4.2], [5, 0, 6.5], 0.7),
      ...walls(
        [
          [-3, 9],
          [-7, 9],
          [-7, -10],
          [7, -10],
          [7, 9],
          [3, 9],
        ],
        { chamfer: CH },
      ),
      ...wall([-3, 9], [-3, -6], { cut: [chute] }),
      ...wall([-3, -6], [3, -6]),
      ...wall([3, -6], [3, 9]),
      spinner(0, -8, 1.6, 1.2),
      scorpion([3.6, 0, -2], [6.4, 0, -3.5], 4.2),
      cactus(-5.6, -2),
      barrel(5.6, -4.5),
      sand(5, 1.2, 0.8, 1.1),
      { kind: "decor", item: "timber", at: [0, -1.2, -12], size: [3, 0], height: 2.4 },
    ],
  };
}

// ---------------------------------------------------------------- 11
function pricklyPear(): HoleDef {
  const outline: Vec2[] = [
    [-3, 13.5],
    [3, 13.5],
    [5.5, 9],
    [6.5, 2],
    [5, -5],
    [3.5, -10],
    [0.5, -13],
    [-3.5, -10.5],
    [-6, -4],
    [-6.5, 3],
    [-5.5, 9],
  ];
  const c = (x: number, z: number, r = 0.3, h = 1.2) => cactus(x, z, 0, r, h);
  return {
    id: "ww-11",
    course,
    number: 11,
    name: "Prickly Pear",
    par: 3,
    tee: [0, 0, 11.5],
    cup: [1, 0, -9.5],
    shortcutHint: "The cacti block the straight line: find a gap and bank it",
    pieces: [
      polyFloor(outline),
      ...walls(outline, { closed: true, chamfer: 0.8 }),
      // Right on the line to the cup.
      c(0.2, 5.4, 0.32, 1.3),
      c(0.5, 0.6, 0.4, 1.6),
      c(-0.5, 1.9, 0.3, 1.1),
      c(1.4, -0.7, 0.3, 1.2),
      c(0.75, -5.0, 0.34, 1.4),
      // ...and all over the garden.
      c(-3.4, 6.4),
      c(3.6, 6.8, 0.3, 1.4),
      c(-2.2, 2.6, 0.28, 1.0),
      c(2.8, 2.3),
      c(-4.2, -0.8, 0.3, 1.3),
      c(4.3, -1.6),
      c(-1.9, -3.6, 0.3, 1.1),
      c(3.4, -4.3, 0.28, 1.0),
      c(2.5, -7.4),
      c(-2.4, -7.6, 0.3, 1.3),
      c(-1.4, 8.8, 0.28, 1.0),
      c(2.0, 9.4),
      sand(-0.9, -8.0, 0.8, 0.55),
      scorpion([-1.6, 0, -11.2], [2.4, 0, -11.6], 4.6),
    ],
  };
}

// ---------------------------------------------------------------- 12
function bootHill(): HoleDef {
  const up = ramp([0, 0, 9], [0, 0.6, 6], 7);
  // "The boot": a little kicker in front of an open grave.
  const boot = kicker([0, 0.6, 5.7], [0, 0.88, 4.4], 1.2);
  const climb = ramp([0, 0.6, 0], [0, 1.4, -4.5], 7);
  return {
    id: "ww-12",
    course,
    number: 12,
    name: "Boot Hill",
    par: 3,
    tee: [0, 0, 12],
    cup: [0, 1.4, -5.9],
    shortcutHint: "Jump the open grave with just enough pace to stop on the summit",
    pieces: [
      floor(-3.5, 9, 3.5, 14),
      up,
      // Burial ground, with an open grave in the middle.
      floor(-3.5, 0, -1.2, 6, 0.6),
      floor(1.2, 0, 3.5, 6, 0.6),
      floor(-1.2, 4.2, 1.2, 6, 0.6),
      floor(-1.2, 0, 1.2, 3.0, 0.6),
      boot,
      climb,
      // Summit: falls away behind the flag.
      floor(-3.5, -7.2, 3.5, -4.5, 1.4),
      ...walls(
        [
          [-3.5, 9],
          [-3.5, 14],
          [3.5, 14],
          [3.5, 9],
        ],
        { chamfer: 0.8 },
      ),
      ...rampWalls(up),
      ...wall([-3.5, 6], [-3.5, 0], { y: 0.6 }),
      ...wall([3.5, 6], [3.5, 0], { y: 0.6 }),
      ...rampWalls(climb),
      ...wall([-3.5, -4.5], [-3.5, -7.2], { y: 1.4 }),
      ...wall([3.5, -4.5], [3.5, -7.2], { y: 1.4 }),
      rock(-2.4, 1.6, 0.6, 0.3),
      rock(2.3, 3.4, 0.6, 0.3),
      // Headstones and crosses on the hill.
      decor("tombstone", -5, 3, -1.2, 0.3),
      decor("tombstone", 5.2, 1.5, -1.2, -0.2),
      decor("cross", -5.4, -1, -1.2, 0.1),
      decor("cross", 5.6, 4.5, -1.2, -0.3),
      decor("tombstone", -5.2, -6, -1.2, 0.2, 1.2),
      decor("cross", 5.5, -6.5, -1.2, 0),
      decor("skull", 0, 3.4, -1.2, 0.4, 1.2),
      sign(-5, 10, "BOOT HILL", 0.4),
    ],
  };
}

// ---------------------------------------------------------------- 13
function theRapids(): HoleDef {
  return {
    id: "ww-13",
    course,
    number: 13,
    name: "The Rapids",
    par: 3,
    tee: [0, 0, 14.5],
    cup: [-1.5, 0, -0.5],
    shortcutHint: "The green is an island between two streams that both run towards it",
    pieces: [
      floor(-6, 6, 6, 16.5),
      { ...floor(-6, 2, 6, 6), surface: "water" },
      floor(-6, -3, 6, 2),
      { ...floor(-6, -7.5, 6, -3), surface: "water" },
      // Both streams sweep towards the island green (and off the waterfall to the east).
      current(-6, 2, 6, 6, 0, [0.42, -0.91], 2.4),
      current(-6, -7.5, 6, -3, 0, [0.42, 0.91], 2.4),
      ...walls(
        [
          [6, 6],
          [6, 16.5],
          [-6, 16.5],
          [-6, -7.5],
          [6, -7.5],
        ],
        { chamfer: CH },
      ),
      ...wall([6, 2], [6, -3]),
      rock(-3, 4, 0, 0.4),
      rock(2.2, 3.2, 0, 0.35),
      rock(-2.2, -5.6, 0, 0.4),
      rock(3, -4.6, 0, 0.35),
      sand(2.6, -0.6, 1.0, 0.7),
      cactus(-4.6, 0.6),
      cactus(-4.4, 11, 0, 0.3, 1.1),
      barrel(4.2, 14.6),
      { kind: "decor", item: "water", at: [9.5, -1.19, -0.8], size: [6, 12] },
      sign(8, 9, "WATERFALL", -0.6),
    ],
  };
}

// ---------------------------------------------------------------- 14
function horseshoe(): HoleDef {
  const ring = arcPoints(0, 0, 9.5, 0, Math.PI * 2, 32).slice(0, 32);
  const deg = Math.PI / 180;
  // The horseshoe: open to the north, with a ball-and-a-bit gap at the toe facing the tee.
  const shoeA = arcPoints(0, -0.2, 3.3, -65 * deg, 84 * deg, 10);
  const shoeB = arcPoints(0, -0.2, 3.3, 96 * deg, 245 * deg, 10);
  return {
    id: "ww-14",
    course,
    number: 14,
    name: "Horseshoe",
    par: 3,
    tee: [0, 0, 8.2],
    cup: [0, 0, -0.4],
    shortcutHint: "Thread the slot in the toe of the horseshoe — past the wheel",
    pieces: [
      polyFloor(ring),
      ...walls(ring, { closed: true }),
      ...walls(shoeA, { thickness: 0.4 }),
      ...walls(shoeB, { thickness: 0.4 }),
      spinner(0, 4.9, 0.95, 1.6, 3),
      sand(-1.5, -0.7, 0.55, 0.85),
      sand(1.5, -0.7, 0.55, 0.85),
      scorpion([-2.4, 0, -6], [2.4, 0, -6], 4.4),
      rock(-6.4, 3.4, 0, 0.45),
      rock(6.2, -4.0, 0, 0.4),
      barrel(5.6, 5.4),
      cactus(-5.4, -5.6, 0, 0.3, 1.2),
      decor("fence", -11.5, 6, -1.2, 0.8),
      decor("wagon", 12, 2, -1.2, 1.2),
    ],
  };
}

// ---------------------------------------------------------------- 15
function saloonBrawl(): HoleDef {
  const q = (Math.PI / 2) * 0.9;
  return {
    id: "ww-15",
    course,
    number: 15,
    name: "Saloon Brawl",
    par: 3,
    tee: [0, 0, 12.2],
    cup: [0, 0, -6.6],
    shortcutHint: "Time the batwing doors, then thread the tables",
    pieces: [
      floor(-6.5, 8, 6.5, 14),
      { ...floor(-6.5, -9, 6.5, 8), surface: "boards" },
      ...walls(
        [
          [-6.5, -9],
          [6.5, -9],
          [6.5, 14],
          [-6.5, 14],
        ],
        { closed: true, chamfer: 0.8 },
      ),
      // Saloon front: the only way in is through the swinging batwing doors.
      ...wall([-6.5, 8], [-0.8, 8]),
      ...wall([0.8, 8], [6.5, 8]),
      door([-0.8, 0, 8], 0.78, [1, 0], q, 3, { style: "batwing" }),
      door([0.8, 0, 8], 0.78, [-1, 0], -q, 3, { style: "batwing" }),
      // The bar along the west wall, and the piano in the corner.
      ...wall([-4.6, 5.8], [-4.6, -3.2], { thickness: 0.5, height: 0.5 }),
      ...wall([4.4, -7.4], [6.3, -7.4], { thickness: 0.7, height: 0.6 }),
      // Tables (bumpers).
      bumper(-1.8, 3.6, 0, 0.55),
      bumper(2.2, 2.9, 0, 0.55),
      bumper(0, 0.3, 0, 0.5),
      bumper(-2.5, -2.1, 0, 0.45),
      bumper(2.6, -2.5, 0, 0.45),
      // Slingshots guarding the cup.
      ...wall([-2.2, -4.6], [-0.8, -5.8]),
      ...wall([2.2, -4.6], [0.8, -5.8]),
      barrel(-5.6, -8.1, 0, 0.3),
      barrel(5.6, 6.6, 0, 0.3),
      building(0, -0.5, [13, 3.2, 17], { y: 0, open: true, sign: "SALOON", colour: "#a0522d" }),
      decor("wagon", -9, 11.5, -1.2, 1.4),
    ],
  };
}

// ---------------------------------------------------------------- 16
function ghostTown(): HoleDef {
  const tee: Vec3 = [-5, 0, 10.5];
  const entrance: Vec3 = [-1.6, 0, -6.4];
  const rampC = ramp([5, 0, -2], [5, 0.6, -6], 4);
  // A long, narrow plank off the main street to the old mine: no margin for error.
  const spur = extend(plank(atZ(tee, entrance, -1.2), entrance, 0.3), 0.1);
  const inDir: [number, number] = [entrance[0] - tee[0], entrance[2] - tee[2]];
  const l = Math.hypot(inDir[0], inDir[1]);
  return {
    id: "ww-16",
    course,
    number: 16,
    name: "Ghost Town",
    par: 4,
    tee,
    cup: [5, 0.6, -12.5],
    teeAim: [-5, 0, -2],
    shortcutHint: "A long, thin plank to the old mine runs right under the town",
    pieces: [
      floor(-7, 2, -3, 12),
      floor(-7, -2, 7, 2),
      floor(3, -15, 7, -6, 0.6),
      rampC,
      spur,
      mineShaft(entrance, [inDir[0] / l, inDir[1] / l], [3.6, 0.6, -14.2], [5, 0.6, -12.5], 0.55),
      ...walls(
        [
          [-3, 2],
          [-3, 12],
          [-7, 12],
          [-7, -2],
        ],
        { chamfer: CH },
      ),
      ...wall([-3, 2], [7, 2]),
      ...wall([7, 2], [7, -2]),
      ...wall([-7, -2], [3, -2], { cut: [spur] }),
      ...rampWalls(rampC),
      ...walls(
        [
          [3, -6],
          [3, -15],
          [7, -15],
          [7, -6],
        ],
        { y: 0.6, chamfer: 0.8 },
      ),
      minecart([1.4, 0, 1.3], [1.4, 0, -1.3], 3),
      tumbleweed([-6.2, 0, -0.6], [-2.6, 0, 0.9], 2.6, 0.3, 0.75),
      spinner(5, -9.5, 1.2, 1.4, 4, 0.6),
      cactus(-6, 5),
      barrel(-4, 0.9),
      // The deserted town.
      building(-1, 6, [4, 3, 4], { sign: "SALOON", rotation: Math.PI, colour: "#6f6a62" }),
      building(4, 6, [4, 2.6, 4], { sign: "BANK", rotation: Math.PI, colour: "#7a6f60" }),
      building(10.5, -8, [4, 3.2, 4], { sign: "HOTEL", rotation: -Math.PI / 2, colour: "#6a625a" }),
      building(-6, -9, [4, 2.8, 4], { sign: "UNDERTAKER", rotation: Math.PI / 2, colour: "#5e5850" }),
      decor("skull", 0.8, -4, -1.2),
      decor("tombstone", -3, -10.5, -1.2, 0.4),
    ],
  };
}

// ---------------------------------------------------------------- 17
function dustBowl(): HoleDef {
  const down = ramp([0, 1.0, 11], [0, 0, 6], 6);
  const basin: Vec2[] = [
    [3, 6],
    [7, 2],
    [7, -8],
    [3, -12.5],
    [-3, -12.5],
    [-7, -8],
    [-7, 2],
    [-3, 6],
  ];
  return {
    id: "ww-17",
    course,
    number: 17,
    name: "Dust Bowl",
    par: 3,
    tee: [0, 1.0, 14.5],
    cup: [2.4, 0, -9],
    shortcutHint: "Straight down into the bowl — the dust devils decide the rest",
    pieces: [
      floor(-3, 11, 3, 16.5, 1.0),
      down,
      polyFloor(basin),
      ...walls(
        [
          [-3, 11],
          [-3, 16.5],
          [3, 16.5],
          [3, 11],
        ],
        { y: 1.0, chamfer: 0.8 },
      ),
      ...rampWalls(down),
      ...walls(basin, { chamfer: CH }),
      // Whirlwinds wander the bowl and fling balls about.
      dustDevil([-4.5, 0, 0], [4, 0, -4.5], 7, 1.1, 3.4, 0),
      dustDevil([4.5, 0, -1.5], [-4, 0, -7.5], 9, 1.1, 3.4, 0.5),
      sand(-3.6, -6.2, 1.3, 1.0),
      sand(4.9, -3.4, 1.0, 1.4),
      sand(0.2, -5.6, 1.1, 0.6),
      scorpion([-5, 0, -9.2], [-1, 0, -11.2], 5),
      rock(-5.4, 1, 0, 0.4),
      cactus(5.4, 0.4, 0, 0.3, 1.1),
      decor("skull", 8.8, -4, -1.2, 1.2, 1.3),
      decor("windmill", -9.5, 9, -1.2, 0.5),
    ],
  };
}

// ---------------------------------------------------------------- 18
function showdown(): HoleDef {
  const kick = kicker([0, 0, 11.4], [0, 0.5, 10.1], 1.3);
  return {
    id: "ww-18",
    course,
    number: 18,
    name: "Showdown",
    par: 4,
    tee: [0, 0, 15],
    cup: [0, 0, -11.5],
    shortcutHint: "Kicker onto the knife-edge ledge, then the springboard to the green",
    // A Spring on the ledge, for the brave.
    fixedPowerups: [{ at: [0, 0, 3.4], kind: "spring" }],
    pieces: [
      floor(-9, 10, 4, 17),
      floor(-9, -5, -5, 10),
      // Knife-edge ledge between the two canyons, with a springboard at the end.
      floor(-0.45, -2, 0.45, 5.5),
      floor(-9, -17, 4, -5),
      kick,
      jumpPad(0, -1.3, 0, 9, 12, [0, -1]),
      ...walls(
        [
          [0.8, 10],
          [4, 10],
          [4, 17],
          [-9, 17],
          [-9, -17],
          [4, -17],
          [4, -5],
          [1.2, -5],
        ],
        { chamfer: CH },
      ),
      ...walls([
        [-1.2, -5],
        [-5, -5],
        [-5, 10],
        [-0.8, 10],
      ]),
      spinner(-7, 4, 1.6, 1.4),
      spinner(-7, -1.5, 1.4, -1.2),
      sand(-2.2, -12, 0.8, 1.2),
      sand(2.2, -10, 0.7, 1.0),
      barrel(-5, 14),
      cactus(-3, -15.6),
      building(8, 13, [4, 3.4, 5], { rotation: -Math.PI / 2, sign: "SALOON" }),
      building(8, -13, [4, 3, 4], { rotation: -Math.PI / 2, sign: "SHERIFF" }),
      sign(-11, 13, "SHOWDOWN", 0.6),
    ],
  };
}

export const WILD_WEST: HoleDef[] = [
  deadMansPlank(),
  barrelRun(),
  upTheMesa(),
  rattlesnakePass(),
  minecartExpress(),
  bankJob(),
  canyonLeap(),
  tumbleweedAlley(),
  highNoon(),
  mineShaftHole(),
  pricklyPear(),
  bootHill(),
  theRapids(),
  horseshoe(),
  saloonBrawl(),
  ghostTown(),
  dustBowl(),
  showdown(),
];

/** Rough length of each hole (tee to cup along its bounding box), for checks. */
export function holeLength(h: HoleDef) {
  let x1 = Infinity;
  let x2 = -Infinity;
  let z1 = Infinity;
  let z2 = -Infinity;
  for (const p of h.pieces as Piece[]) {
    if (p.kind !== "floor") continue;
    x1 = Math.min(x1, p.center[0] - p.size[0] / 2);
    x2 = Math.max(x2, p.center[0] + p.size[0] / 2);
    z1 = Math.min(z1, p.center[2] - p.size[1] / 2);
    z2 = Math.max(z2, p.center[2] + p.size[1] / 2);
  }
  return Math.max(x2 - x1, z2 - z1);
}
