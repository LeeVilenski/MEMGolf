// The Wild West course: 18 holes that get longer as the round goes on. Every
// hole has a normal route and a risky line that can give you a hole-in-one —
// nothing on the course tells you where it is.
import type { DecorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3, WestDecorPiece } from "./types";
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
  keg,
  kickHorse,
  upturnedTable,
  windyTumbleweed,
  kicker,
  mineShaft,
  path,
  plank,
  polyFloor,
  post,
  rollingBarrel,
  cannon,
  revolver,
  ramp,
  rampWalls,
  rideCart,
  rock,
  sand,
  scorpion,
  sign,
  snake,
  spinner,
  stagecoach,
  tumbleweed,
  wall,
  walls,
  squareCorners,
} from "./build";
import { contoured, hill } from "./contours";
import { pointInPoly } from "../ballRules";

const course = "wild-west" as const;
/** How far back the outside corners of a hole are cut off, for clean bank shots. */
const CH = 0.9;

/** A ravine under a plank: its footprint, `pad` wider on each side. */
function pitUnder(s: StripPiece, pad: number): Vec2[] {
  const dx = s.to[0] - s.from[0];
  const dz = s.to[2] - s.from[2];
  const l = Math.hypot(dx, dz) || 1;
  const nx = (-dz / l) * (s.width / 2 + pad);
  const nz = (dx / l) * (s.width / 2 + pad);
  return [
    [s.from[0] + nx, s.from[2] + nz],
    [s.to[0] + nx, s.to[2] + nz],
    [s.to[0] - nx, s.to[2] - nz],
    [s.from[0] - nx, s.from[2] - nz],
  ];
}

/** Something for the eye only (see west/Decor.tsx). */
const west = (item: WestDecorPiece["item"], at: Vec3, opts: Partial<Omit<WestDecorPiece, "kind" | "item" | "at">> = {}): WestDecorPiece => ({ kind: "west", item, at, ...opts });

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
  const cup: Vec3 = [12.6, 0.6, -0.3];
  // The long way climbs a ramp onto the raised green.
  const climb = ramp([2, 0, -0.75], [5, 0.6, -0.75], 4.5);
  // A curving, steeply banked mine plank over the ravine: it needs a firm putt,
  // or the ball runs down off its low side. It flares out wide at the top, so a
  // ball that makes it up there has room to run on round towards the cup.
  // It levels out at green height before it reaches the green, so it runs on without a lip.
  const trail = path(
    [
      [0.9, 0, 9.6],
      [2.45, 0, 7.9],
      [3.4, 0.17, 6.95],
      [4.7, 0.42, 5.65],
      [6.1, 0.6, 4.55],
      [7.0, 0.6, 3.85],
      [7.9, 0.6, 3.2],
    ],
    1.1,
    // Untilted while it lies on the tee box and the green, so it meets both flush.
    { bank: -0.15, unbanked: [2.3, 1.6], widths: [1.3, 1.3, 1.3, 1.35, 1.6, 2.0, 2.1] },
  );
  return {
    id: "ww-01",
    course,
    number: 1,
    name: "Dead Man's Plank",
    catches: 2.2,
    wallStyle: "planks",
    par: 3,
    tee,
    cup,
    teeAim: [0, 0, 0],
    shortcutHint: "The curving mine plank runs straight to the green — if your pace is right",
    pits: [
      [
        [2.25, 12.3],
        [2.25, 1.8],
        [6.55, 1.8],
        [6.55, 4.3],
        [11, 4.3],
        [11, 9.5],
        [5.5, 12.3],
      ],
    ],
    pieces: [
      floor(-2, -3, 2, 12.5),
      climb,
      { ...floor(5, -3, 14.5, 1.5, 0.6), trued: true },
      floor(6.8, 1.5, 14.5, 4, 0.6),
      trail,
      ...walls(
        [
          [2, -3],
          [-2, -3],
          [-2, 12.5],
          [2, 12.5],
          [2, 1.5],
        ],
        { chamfer: CH, cut: [trail] },
      ),
      ...rampWalls(climb),
      ...walls(
        [
          [5, 1.5],
          [6.8, 1.5],
          [6.8, 4],
          [14.5, 4],
          [14.5, -3],
          [5, -3],
        ],
        { y: 0.6, chamfer: CH, cut: [trail] },
      ),
      cactus(-0.9, 0.4, 0, 0.35, 1.3),
      barrel(1.2, -2.2),
      spinner(8.6, -0.8, 1.6, 1.1, 4, 0.6),
      rock(11.2, -2.3, 0.6, 0.35),
      decor("skull", 4.5, 8.5, -1.2, 0.6),
      decor("pickaxe", 3.2, -5.4, -1.2, 0.4),
      // Rope rails either side, planks that didn't hold, and a lantern left burning at the far end.
      west("rope", [0, 0, 0], { points: [[0.95, 0, 8.4], [2.3, 0.05, 6.75], [3.6, 0.3, 5.5], [5.2, 0.5, 4.3]] }),
      west("rope", [0, 0, 0], { points: [[2.4, 0, 9.4], [3.9, 0.15, 8.1], [5.5, 0.45, 6.5], [6.9, 0.6, 5.5]] }),
      west("snapped", [4.6, -1.15, 8.6], { rotation: 0.8 }),
      west("snapped", [3.4, -1.15, 4.4], { rotation: 2.1, scale: 0.8 }),
      west("lamppost", [6.55, 0.6, 5.0], { rotation: -0.8, scale: 0.9 }),
      sign(-2.9, 9.4, "DEAD MAN'S PLANK", 0.35),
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
    catches: 1.6,
    wallStyle: "logs",
    par: 2,
    tee: [0, 0, 8.5],
    cup: [0, 0, -8],
    shortcutHint: "A barrel blocks the straight line: bank it off the left-hand wall and then the right, or off the right past the gap, while the loose barrel's away",
    pits: [
      [
        [2.37, 2.4],
        [3.9, 2.0],
        [4.2, 4.9],
        [2.37, 4.6],
      ],
    ],
    pieces: [
      floor(-2.2, -10, 2.2, 10),
      // The right-hand wall is down for a stretch just short of the spot to bank off.
      ...walls(
        [
          [2.2, 2.6],
          [2.2, -10],
          [-2.2, -10],
          [-2.2, 10],
          [2.2, 10],
          [2.2, 4.4],
        ],
        { chamfer: 0.8 },
      ),
      // One's got loose, and rolls from side to side.
      rollingBarrel([-1.7, 0, -2], [1.7, 0, -2], 5),
      // Dead on the line to the cup.
      barrel(0, 0, 0, 0.34),
      barrel(1.5, 5.4),
      barrel(-1.4, 4.0),
      // (By the tee, so nobody banks it round backwards; and a pair the bank has to go between.)
      barrel(1.35, 9.2),
      barrel(-1.35, 9.2),
      barrel(0.62, -4.4, 0, 0.26),
      barrel(1.62, -4.4, 0, 0.26),
      // (And no coming back off the end wall.)
      barrel(0.5, -9.35, 0, 0.24),
      barrel(-1.0, -4.6),
      barrel(1.7, -5.7, 0, 0.26),
      barrel(-1.6, -8.6, 0, 0.26),
      decor("wagon", -4.2, 3, -1.2, 0.3),
      // The loading yard.
      west("dock", [-4.6, -0.07, -1.5], { rotation: 0.1 }),
      west("dock", [4.7, -0.07, -5.5], { rotation: Math.PI }),
      west("straw", [0, 0, 6.4], { size: [3.6, 5], n: 26 }),
      west("straw", [0, 0, -5.5], { size: [3.6, 6], n: 26 }),
      west("snapped", [2.9, -1.1, 3.5], { rotation: 1.4 }),
      west("stakes", [0, 0, 0], { points: [[2.55, 0, 2.45], [2.55, 0, 4.55]] }),
    ],
  };
}

// ---------------------------------------------------------------- 3
function upTheMesa(): HoleDef {
  const tee: Vec3 = [-2.5, 0, 10];
  const cup: Vec3 = [2.5, 1.8, -9];
  const rampA = ramp([3.1, 0, 5], [3.1, 0.9, 2], 3.2);
  const rampB = ramp([-3.1, 0.9, -1], [-3.1, 1.8, -4], 3.2);
  // The goat trail: a lipped wooden pipe that leaves the bottom tier through a
  // gap in its east wall, swings north round the outside of the mesa and
  // climbs all the way to the top, coming out pointed just past the cup's edge.
  // Its mouth is narrow, so it takes a true line to get in; then the ball hugs
  // the lip round the bends. Pace decides the rest: too soft and it runs all
  // the way back down, too hard and it runs on past the cup and
  // off the crumbled back of the mesa.
  const trail = path(
    [
      [3.9, 0, 9.05],
      [5.2, 0, 8.85],
      [6.05, 0.02, 8.2],
      [6.35, 0.25, 6.6],
      [6.4, 0.75, 3.4],
      [6.35, 1.3, -0.4],
      [6.25, 1.72, -3.6],
      [6.05, 1.8, -5.3],
      [5.45, 1.8, -6.45],
      [4.6, 1.8, -7.28],
      [3.75, 1.8, -8.01],
    ],
    0.62,
    { lip: 0.1, slick: true, widths: [0.32, 0.32, 0.5, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 0.62] },
  );
  // The back of the mesa has crumbled away behind the cup, with no wall, right
  // on the line out of the trail: come out too hard and you're over the cliff.
  const crumbled: Vec2[] = [
    [2.7, -12],
    [2.2, -10.4],
    [-0.7, -10.4],
    [-1.6, -12],
  ];
  return {
    id: "ww-03",
    course,
    number: 3,
    name: "Up the Mesa",
    catches: 1.2,
    wallStyle: "sandstone",
    par: 4,
    tee,
    cup,
    teeAim: [3.3, 0, 4],
    // A knoll between the top of the ramp and the flag, and a dip beside it.
    contours: {
      y: 1.8,
      shapes: [
        hill([0.5, -8.3], [1.9, 1.9], 0.3),
        hill([-1.2, -5.9], [2.6, 1.7], -0.24),
      ],
    },
    shortcutHint: "A goat trail with wooden lips: in at the east wall of the tee tier, round the mesa and out by the cup — it needs a true line and just the right pace",
    pits: [
      [
        [5.25, 9.8],
        [7.4, 9.8],
        [7.4, -7.6],
        [5.25, -7.6],
      ],
    ],
    pieces: [
      floor(-5, 5, 5, 12),
      floor(-5, -1, 5, 2, 0.9),
      polyFloor([[-5, -4], [5, -4], [5, -12], ...crumbled, [-5, -12]], 1.8),
      rampA,
      rampB,
      trail,
      // Not quite enough to get round? A flap stops it running all the way home.
      { kind: "oneway", at: [6.36, 0.33, 6.1], dir: [0, -1], width: 0.62 },
      // A rock against the wall behind the tee: no bouncing it in the back way.
      rock(-0.4, 11.6, 0, 0.35),
      // Bottom tier
      ...walls(
        [
          [-5, 5],
          [-5, 12],
          [5, 12],
          [5, 5],
        ],
        { chamfer: CH, cut: [trail] },
      ),
      ...wall([-5, 5], [5, 5], { cut: [rampA] }),
      ...rampWalls(rampA),
      // Middle tier
      // (Two of its corners are cut off, to bank a ball round from one ramp to the next.)
      ...wall([-5, -1], [-5, 0.7], { y: 0.9 }),
      ...wall([-5, 0.7], [-3.7, 2], { y: 0.9 }),
      ...wall([5, 0.3], [5, 2], { y: 0.9 }),
      ...wall([3.7, -1], [5, 0.3], { y: 0.9 }),
      ...wall([-3.7, 2], [5, 2], { y: 0.9, cut: [rampA] }),
      ...wall([-5, -1], [3.7, -1], { y: 0.9, cut: [rampB] }),
      ...rampWalls(rampB),
      // Mesa top
      ...walls(
        [
          [-5, -4],
          [-5, -12],
          crumbled[3],
        ],
        { y: 1.8, chamfer: CH },
      ),
      ...walls([crumbled[0], [5, -12], [5, -4]], { y: 1.8, chamfer: CH, cut: [trail] }),
      ...wall([-5, -4], [5, -4], { y: 1.8, cut: [rampB] }),
      cactus(-2.5, 8.2, 0, 0.3, 1.8),
      // Sand at the top of the first ramp soaks up an over-hit shot.
      sand(2.4, -0.45, 1.0, 0.45, 0.9),
      barrel(0.2, -0.45, 0.9),
      sand(-1.8, -8.6, 1.3, 0.9, 1.8),
      scorpion([0.2, 1.8, -6.2], [3.0, 1.8, -6.2], 5.5),
      barrel(3.6, -11, 1.8),
      decor("skull", 0.4, -11.5, -0.07, 0.3),
      west("pebbles", [6.35, 0.02, 9.7], { size: [1.6, 0.8], n: 16 }),
      west("pebbles", [0.9, 1.8, -10.0], { size: [2.4, 0.7], n: 14 }),
      west("stakes", [0, 0, 0], { points: [[-1.0, 1.8, -10.6], [2.45, 1.8, -10.6]] }),
      west("scrub", [-4.0, 0, 6.2], { size: [1, 1.4], n: 6 }),
      west("scrub", [4.1, 1.8, -5.2], { size: [0.9, 1.4], n: 5 }),
      west("scrub", [-4.2, 0.9, 0.4], { size: [0.8, 1.4], n: 5 }),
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
  const straight = bridgeLine(pass, tee, cup, 0.7);
  // A short cut across the last bend for those who've gone the long way: it saves a putt, and drops you by the last snake.
  const short = extend(plank([4.45, 0, -3.35], [3.6, 0, -7.1], 0.7), 0.3);
  const planks = [...straight, short];
  return {
    id: "ww-04",
    course,
    number: 4,
    name: "Rattlesnake Pass",
    catches: 2,
    wallStyle: "stone",
    par: 4,
    tee,
    cup,
    teeAim: [0, 0, 5],
    shortcutHint: "Planks span the drops on the dead-straight line — mind the snakes",
    pits: planks.map((p) => pitUnder(p, 0.9)),
    pieces: [
      polyFloor(pass),
      ...planks,
      ...walls(pass, { closed: true, chamfer: 1.0, cut: planks }),
      // Rattlers slither across the pass, all to one beat: putt as the first gets to its left-hand
      // wall, and the other two are out of the way by the time the ball reaches them.
      snake([-1.3, 0, 8], [1.3, 0, 8], 3.6, 0.944),
      snake([1.9, 0, -1.7], [3.8, 0, -3.4], 3.6, 0.2),
      snake([2.2, 0, -9.2], [4.6, 0, -8.0], 3.6, 0.514),
      rock(4.4, 2.6, 0, 0.45),
      rock(0.9, -4.3, 0, 0.4),
      rock(-1.1, 4.4, 0, 0.35),
      cactus(1.3, 12, 0, 0.28, 1.1),
      decor("skull", -3, 0, -1.2, 0.4),
      west("strata", [2.0, -1.2, 3.4], { size: [2.2, 0], rotation: 0.6 }),
      west("pebbles", [1.2, 0, 7], { size: [1, 4], n: 14 }),
      west("scrub", [-1.2, 0, 10.6], { size: [0.8, 1.6], n: 5 }),
      west("warning", [-1.45, 0, 9.6], { text: "SNAKES", rotation: 0.3, scale: 0.9 }),
      west("scrub", [4.9, 0, 0.4], { size: [0.8, 1], n: 4 }),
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
    catches: 1.5,
    wallStyle: "iron",
    par: 4,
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
          [-1.5, 6.2],
        ],
        { chamfer: 0.7 },
      ),
      ...wall([-1.5, 4.6], [-1.5, 0.69]),
      ...wall([-6, 0.69], [-3.75, 0.69]),
      ...wall([-2.25, 0.69], [-1.5, 0.69]),
      rideCart([-3, 0, 0], [2, 0, 0], [0, -1], 1.7, 1.2),
      // (No banking it in round the back.)
      rock(-5.45, 6.0, 0, 0.36),
      // The miners' walkway round the pit: slow, and through a turnstile, but it doesn't leave without you.
      { ...floor(-1.5, 4.6, 6.2, 6.2), surface: "boards" },
      { ...floor(4.6, -0.52, 6.2, 4.6), surface: "boards" },
      ...walls(
        [
          [-1.5, 6.2],
          [6.2, 6.2],
          [6.2, -0.69],
        ],
        { chamfer: 0.7 },
      ),
      ...walls([
        [-1.5, 4.6],
        [4.6, 4.6],
        [4.6, -0.69],
      ]),
      // Loose spoil on the corner, so nobody gets round in one.
      sand(5.35, 5.35, 0.68, 0.66),
      sand(5.4, 3.3, 0.66, 0.5),
      spinner(5.4, 1.6, 0.66, 0.9, 3),

      // Green ledge
      { ...floor(0, -8.5, 7, -0.52), trued: true },
      ...wall([0, -0.69], [1.15, -0.69]),
      ...wall([2.85, -0.69], [4.6, -0.69]),
      ...wall([6.2, -0.69], [7, -0.69]),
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
      west("lamppost", [-1.75, 0, 0.95], { rotation: Math.PI, scale: 0.85 }),
      west("lamppost", [0.35, 0, -1.0], { scale: 0.85 }),
      west("lamppost", [6.0, 0, 5.95], { rotation: Math.PI, scale: 0.85 }),
      west("nuggets", [-6.6, -1.1, 3], { size: [0.7, 4], n: 14 }),
      west("nuggets", [2.2, -1.15, 2.2], { size: [3.4, 2.4], n: 18 }),
      west("nuggets", [7.6, -1.1, -5], { size: [0.7, 4], n: 12 }),
    ],
  };
}

// ---------------------------------------------------------------- 6
function bankJob(): HoleDef {
  // Two vault doors, one behind the other, the inner one opening just after the outer:
  // a ball through the first at a fair pace finds the second open too.
  const vault = door([-0.9, 0, -5], 1.75, [1, 0], -Math.PI / 2 * 0.95, 4.2, { style: "vault", height: 0.5 });
  const inner = door([0.75, 0, -7], 1.45, [-1, 0], (Math.PI / 2) * 0.95, 4.2, { style: "vault", height: 0.5, phase: 0.89 });
  return {
    id: "ww-06",
    course,
    number: 6,
    name: "Bank Job",
    catches: 1.5,
    wallStyle: "adobe",
    par: 4,
    tee: [0, 0, 11],
    cup: [0, 0, -8.5],
    shortcutHint: "Time both vault doors, find the dynamite hole in the vault's side — or hit the powder keg between the doors",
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
      // The inner strongroom wall and its door.
      ...wall([-3.2, -7], [-0.75, -7]),
      ...wall([0.75, -7], [3.2, -7]),
      inner,
      barrel(-2.4, -10.2, 0, 0.26),
      // A powder keg between the vault doors: knock it and it blows you over
      // the strongroom wall into the cup.
      keg(2.3, -6, 0, 0.14),
      // Stop between the two doors and you're locked in: out of the front you go.
      { kind: "lockup", from: [-3.03, -6.83], to: [3.03, -5.17], y: 0, out: [0, 0, -3.6] },
      barrel(-4.8, -3, 0, 0.3),
      barrel(4.6, 3.4, 0, 0.3),
      cactus(-4.4, 10.5, 0, 0.3, 1.2),
      building(0, -2.5, [12, 3.2, 17], { y: 0, open: true, sign: "BANK", colour: "#8f6b4a" }),
      west("scorch", [3.75, 0, -9.9], { size: [1.7, 1.9], n: 9 }),
      west("warning", [2.75, 0, -6.55], { text: "TNT", scale: 0.75, rotation: -0.3 }),
      west("coins", [-1.7, 0, -9.6], { size: [1.5, 1.2], n: 16 }),
      west("coins", [2.2, 0, -8.3], { size: [1.0, 0.8], n: 10 }),
      west("coins", [4.6, 0, -8.6], { size: [0.9, 1.6], n: 7 }),
      // Each clock's hand is in the green while the door under it is open.
      west("vaultclock", [-1.55, 0.85, -5], { period: 4.2 }),
      west("vaultclock", [1.45, 0.85, -7], { period: 4.2, phase: 0.89 }),
    ],
  };
}

// ---------------------------------------------------------------- 7
function canyonLeap(): HoleDef {
  const kick = kicker([0, 0, 9.4], [0, 0.62, 8.0], 1.3);
  // From the ledge a narrow plank crosses a second gully to the green. Too soft
  // and you're in the canyon, too hard and you sail over the ledge into the
  // gully or off the back of the green: only the right pace pays off.
  // (On the line from the tee to the cup.)
  const walk = extend(plank([0.3, 0, 1.0], [0.37, 0, -1.8], 0.8), 0.25);
  // Too soft, but not by much: a shelf below the edge, and a way back up to the long route.
  const shelfUp = ramp([1.6, -0.4, 6.9], [4, 0, 6.9], 1.4);
  // The long way round is a rollercoaster: up onto a mesa shelf past a
  // turning wagon wheel, and down the other side.
  const up = ramp([5.5, 0, 6], [5.5, 0.6, 4], 3);
  const down = ramp([5.5, 0.6, 0.6], [5.5, 0, -1.6], 3);
  // A ridge across the front of the green: the plank and the long way both
  // have to get over it, and it turns away anything without the pace.
  const ridgeUp = ramp([1.5, 0, -1.95], [1.5, 0.19, -2.75], 11);
  const ridgeDown = ramp([1.5, 0.19, -2.75], [1.5, 0, -3.65], 11);
  return {
    id: "ww-07",
    course,
    number: 7,
    name: "Canyon Leap",
    catches: 1.6,
    wallStyle: "sandstone",
    par: 4,
    tee: [0, 0, 13],
    cup: [0.5, 0, -4.7],
    shortcutHint: "Hit the kicker at just the right pace to land on the little ledge, then down the plank and over the ridge",
    pits: [
      // The canyon in front of the ledge and the gully behind it (the ledge stands up out of it)...
      [
        [-3.8, 7.8],
        [3.8, 7.8],
        [3.8, -1.95],
        [-3.8, -1.95],
      ],
      // ...and the drop off the back of the green.
      [
        [-4.2, -7.15],
        [3.8, -7.15],
        [3.8, -11],
        [-4.2, -11],
      ],
    ],
    pieces: [
      floor(-3, 8, 7, 15),
      // The long way round, down the east side: over the shelf.
      floor(4, 6, 7, 8),
      up,
      floor(4, 0.6, 7, 4, 0.6),
      down,
      floor(4, -2, 7, -1.6),
      // The landing ledge: small, with a long drop all round.
      floor(-1.6, 1, 1.6, 5.4),
      walk,
      floor(-1.4, 5.6, 1.6, 7.6, -0.4),
      shelfUp,
      ...rampWalls(shelfUp, 0.3),
      ...walls([[1.6, 6.2], [1.6, 5.6], [-1.4, 5.6], [-1.4, 7.6]], { y: -0.4, height: 0.3, thickness: 0.2 }),
      // The green, with a drop off the back behind the flag.
      { ...floor(-4, -7, 7, -2), trued: true },
      ridgeUp,
      ridgeDown,
      kick,
      ...walls(
        [
          [-3, 8],
          [-3, 15],
          [7, 15],
          [7, 6],
        ],
        { chamfer: CH },
      ),
      ...rampWalls(up),
      ...wall([7, 4], [7, 0.6], { y: 0.6 }),
      ...wall([4, 4], [4, 0.6], { y: 0.6 }),
      ...rampWalls(down),
      ...wall([7, -1.6], [7, -7]),
      ...walls(
        [
          [-1.5, -7],
          [-4, -7],
          [-4, -3],
        ],
        { chamfer: CH },
      ),
      // Square at the near corner: the ridge fills it right out to the walls.
      ...wall([-4, -3], [-4, -2]),
      ...wall([-4, -2], [-0.33, -2]),
      ...wall([1.07, -2], [4, -2]),
      ...wall([4, 8], [4, 7.6]),
      ...wall([4, 6.2], [4, 6]),
      ...wall([4, -1.6], [4, -2]),
      ...wall([-3, 8], [-0.8, 8]),
      ...wall([0.8, 8], [4, 8]),
      // A low kerb round the ledge, open towards the plank.
      ...wall([-1.6, 1], [-1.6, 5.4], { height: 0.3, thickness: 0.2 }),
      ...wall([1.6, 5.4], [1.6, 1], { height: 0.3, thickness: 0.2 }),
      // Just enough of a lip at the front to stop a ball that's bounced off the far kerb trickling back over.
      ...wall([-1.5, 5.32], [1.5, 5.32], { height: 0.18, thickness: 0.12 }),
      ...wall([-1.6, 1], [-0.25, 1], { height: 0.3, thickness: 0.2 }),
      ...wall([0.85, 1], [1.6, 1], { height: 0.3, thickness: 0.2 }),
      // Walled at the back corner the long way comes in; open behind the flag.
      ...wall([7, -7], [2.6, -7]),
      // The wagon wheel on the shelf.
      spinner(5.5, 2.3, 1.25, 1.3, 3, 0.6),
      // Bunkers round the flag.
      sand(-1.9, -4.95, 0.8, 1.2),
      sand(2.8, -4.9, 0.8, 1.2),
      cactus(5.5, 7.2, 0, 0.25, 1.0),
      barrel(-3.2, -6.2),
      rock(5.8, -6.2, 0, 0.4),
      decor("skull", -2.6, 3.2, -1.2, 0.5),
      decor("wagon", -2.2, -0.2, -1.2, 0.6, 0.8),
      west("creek", [0, 0, 0], { points: [[-3.9, -1.17, 5.2], [-1.6, -1.17, 5.0], [0.6, -1.17, 5.4], [3.9, -1.17, 4.7]], size: [0.7, 0] }),
      west("creek", [0, 0, 0], { points: [[-3.9, -1.17, -0.3], [-0.8, -1.17, -0.6], [3.9, -1.17, -0.1]], size: [0.55, 0] }),
      west("strata", [0, -1.2, 0.97], { size: [3.2, 0], rotation: Math.PI }),
      west("strata", [0, -1.2, 7.7], { size: [7.6, 0], rotation: Math.PI }),
      west("strata", [0, -1.2, -1.85], { size: [7.6, 0] }),
      west("scrub", [6.4, 0, 14.2], { size: [0.8, 0.8], n: 4 }),
    ],
  };
}

// ---------------------------------------------------------------- 8
function tumbleweedAlley(): HoleDef {
  const up = ramp([0, 0, 6], [0, 0.45, 3], 7);
  const climb = ramp([0, 0.45, -5], [0, 0.9, -8], 7);
  // Behind the raised green the hill drops away to a gully: too much pace and down you go,
  // with a tumbleweed blowing across the slope.
  const runoff = ramp([0.95, 0.9, -13], [0.95, 0.2, -17], 5.1);
  return {
    id: "ww-08",
    course,
    number: 8,
    name: "Tumbleweed Alley",
    catches: 1.8,
    wallStyle: "planks",
    par: 3,
    tee: [-1.8, 0, 11.4],
    cup: [1.8, 0.9, -11.4],
    // Two humps, with the way to the flag between them.
    contours: {
      y: 0.9,
      shapes: [
        hill([0, -11.2], [1.7, 1.7], 0.3),
        hill([2.7, -9.4], [1.4, 1.35], 0.21),
      ],
    },
    shortcutHint: "The long diagonal over both rises, timing the gusts — stop it on the raised green or it runs off the back",
    pits: [
      [
        [-3.6, -13.3],
        [5.6, -13.3],
        [5.6, -16.8],
        [-3.6, -16.8],
      ],
    ],
    pieces: [
      floor(-3.5, 6, 3.5, 15),
      up,
      floor(-3.5, -5, 3.5, 3, 0.45),
      climb,
      floor(-3.5, -13, 3.5, -8, 0.9),
      runoff,
      floor(-1.8, -20, 3.8, -17, 0.2),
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
      ...wall([-3.5, 3], [-3.5, -5], { y: 0.45 }),
      ...wall([3.5, 3], [3.5, -5], { y: 0.45 }),
      ...rampWalls(climb),
      // The green: walled at the sides, open at the back over the run-off.
      ...walls(
        [
          [-3.5, -8],
          [-3.5, -13],
          [-1.6, -13],
        ],
        { y: 0.9, chamfer: 0.6 },
      ),
      ...wall([3.5, -8], [3.5, -13], { y: 0.9 }),
      // (Nothing behind the flag: a touch firm down the alley and there's no missing the drop.)
      ...walls(
        [
          [-1.8, -17],
          [-1.8, -20],
          [3.8, -20],
          [3.8, -17],
        ],
        { y: 0.2, chamfer: 0.6 },
      ),
      // Why so much tumbleweed? The town's big fans. Each lane has a fan at
      // either end, taking turns to gust: the tumbleweed rolls whichever way
      // the wind blows, and so does a ball caught in the gust. (Lanes stop
      // well short of the walls so a ball can't get pinned and batted about.)
      // (All to one beat, each lane dropping calm just after the one before it, so a ball sent off as the
      // first goes quiet rolls through all three in the calm.)
      ...windyTumbleweed([-2.3, 0, 9.6], [2.3, 0, 8.4], 6.0, 0.98, { size: 0.72, calm: 0.7, strength: 4.5 }),
      ...windyTumbleweed([2.3, 0.45, 0.9], [-2.3, 0.45, -0.45], 6.0, 0.91, { size: 0.72, calm: 0.7, strength: 4.5 }),
      ...windyTumbleweed([-2.3, 0.45, -3.4], [2.3, 0.45, -2.6], 6.0, 0.85, { size: 0.72, calm: 0.7, strength: 4.5 }),
      tumbleweed([-1.2, 0.58, -15], [4.2, 0.58, -15], 2.6, 0.3, 0.75),
      cactus(2.6, 11.8, 0, 0.28, 1.1),
      barrel(-2.8, -12.2, 0.9),
      barrel(2.8, 14.2),
      sand(-1.6, -9.6, 0.9, 0.6, 0.9),
      // The town either side of the alley.
      building(-7.8, 11, [4, 3, 4], { rotation: Math.PI / 2, sign: "HOTEL" }),
      building(-7.8, 3, [4, 3.4, 5], { rotation: Math.PI / 2, sign: "SALOON" }),
      building(-7.8, -6, [4, 2.8, 4], { rotation: Math.PI / 2, sign: "BARBER" }),
      building(7.8, 9, [4, 3.2, 5], { rotation: -Math.PI / 2, sign: "GENERAL STORE" }),
      building(7.8, -1, [4, 2.6, 4], { rotation: -Math.PI / 2, sign: "SHERIFF" }),
      building(7.8, -10, [4, 3, 4], { rotation: -Math.PI / 2, sign: "JAIL" }),
      decor("hitch", -4.6, 7.5, -1.2, Math.PI / 2),
      decor("wanted", 4.6, 4.6, -1.2, -Math.PI / 2),
      // Shutters bang and signs swing just before each gust.
      west("hangsign", [-5.55, 1.7, 9.4], { rotation: Math.PI / 2, text: "ROOMS", period: 6, phase: 0.98 }),
      west("hangsign", [5.55, 1.7, 7.6], { rotation: -Math.PI / 2, text: "FEED", period: 6, phase: 0.98 }),
      west("hangsign", [-5.55, 1.9, 0.4], { rotation: Math.PI / 2, text: "BEER", period: 6, phase: 0.91 }),
      west("shutters", [5.72, 0.9, -1.0], { rotation: -Math.PI / 2, size: [0.8, 0.7], period: 6, phase: 0.91 }),
      west("shutters", [-5.72, 1.0, -4.6], { rotation: Math.PI / 2, size: [0.8, 0.7], period: 6, phase: 0.85 }),
    ],
  };
}

// ---------------------------------------------------------------- 9
function highNoon(): HoleDef {
  const tee: Vec3 = [-3.5, 0, 11];
  const cup: Vec3 = [-3.2, 1.2, -10.5];
  // The long way: along Main Street (mind the stagecoach), up the ramp, back along the mesa.
  const climb = ramp([3.8, 0, 1], [3.8, 1.2, -4.5], 3.4);
  // A ball and a half wide across the canyon, and tilted: it wants a firm,
  // dead-straight putt, or it runs off the low side.
  // (Its tilt eases out where it rests on the floors at either end.)
  const pk = path([atZ(tee, cup, 1.3, 0), atZ(tee, cup, 1, 0), atZ(tee, cup, -4.5, 1.2), atZ(tee, cup, -4.8, 1.2)], 0.22, {
    bank: 0.07,
    unbanked: [0.3, 0.3],
  });
  // The set piece: a lipped gully whose mouth opens on Main Street, a good
  // putt down from the tee. It swings out through the west wall, runs down
  // behind the tee past four six-shooters and round to a giant gun that fires
  // the ball clean across town into the cup. Get into it with plenty of pace:
  // a fast ball is past the guns before they can draw a bead, and shrugs off a
  // stray bullet; a slow one gets shot off.
  const gully = path(
    [
      [-4.25, 0, 5.75],
      [-4.4, 0, 4.75],
      [-4.75, 0, 3.95],
      [-5.15, 0, 3.45],
      [-5.6, 0, 3.25],
      [-6.6, -0.08, 3.0],
      [-7.6, -0.15, 3.35],
      [-8.35, -0.23, 4.6],
      [-8.6, -0.32, 7.0],
      [-8.6, -0.43, 10.0],
      [-8.5, -0.53, 12.6],
      [-8.0, -0.62, 14.6],
      [-6.8, -0.7, 16.0],
      [-5.0, -0.78, 16.6],
      [-2.6, -0.9, 16.8],
      [0.4, -1.02, 16.7],
      [2.4, -1.1, 16.6],
      [3.4, -1.1, 16.6],
    ],
    0.7,
    // A narrow mouth: line it up, or it rattles off the lips back onto the street.
    { lip: 0.16, slick: true, widths: [0.22, 0.25, 0.43, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7] },
  );
  const breech: Vec3 = [3.0, -1.1, 16.6];
  // The barrel points at the cup, tilted up.
  const toCup = [cup[0] - breech[0], cup[2] - breech[2]];
  const tl = Math.hypot(toCup[0], toCup[1]);
  const muzzle: Vec3 = [breech[0] + (toCup[0] / tl) * 3.6, breech[1] + 2.7, breech[2] + (toCup[1] / tl) * 3.6];
  return {
    id: "ww-09",
    course,
    number: 9,
    name: "High Noon",
    catches: 0.3,
    wallStyle: "adobe",
    par: 4,
    tee,
    cup,
    shortcutHint:
      "A firm putt into the gully's mouth on Main Street, then round past the six-shooters into the giant gun — or the narrow, tilted plank over the canyon",
    // Hand-placed crates, both on open felt you can roll to.
    powerups: [
      [0.6, 0, 2.2],
      [3.2, 1.2, -11.6],
    ],
    pits: [
      [
        [-5.3, 0.8],
        [1.9, 0.8],
        [1.9, -4.3],
        [-5.3, -4.3],
      ],
      // The gully's ravine, down the west side and round the back of the tee.
      [
        [-5.55, 1.6],
        [-9.9, 1.6],
        [-9.9, 19.6],
        [4.8, 19.6],
        [4.8, 13.05],
        [-5.55, 13.05],
      ],
    ],
    pieces: [
      floor(-5.5, 6, -1.5, 13),
      gully,
      // (In the way of a bank off the left-hand wall into the gully, which was easier than going straight at it.)
      barrel(-5.05, 7.9),
      // (They fire one after another, like a drill: a firm ball that gets by the first gets by them all.
      // Anything under about 60% gets shot clean off.)
      ...[
        revolver([-9.55, -0.36, 8.0], [1, 0], 1.9, 2, 0.9, 0.7),
        revolver([-7.6, -0.52, 12.2], [-1, 0], 1.9, 2, 0.73, 0.7),
        revolver([-2.6, -0.9, 17.65], [0, -1], 1.7, 2, 0, 0.7),
        revolver([0.9, -1.02, 15.85], [0, 1], 1.6, 2, 0.75, 0.7),
      ].map((g) => ({ ...g, tough: [7, 11] as [number, number] })),
      // Its fuse burns down every four seconds. Dawdle in, or take a bullet on
      // the way, and it fires you onto the far side of the mesa instead.
      { ...cannon(breech, [1, 0], muzzle), fuse: 4, clean: 6.3, wide: [3.0, 1.2, -7.2] },
      floor(-5.5, 1, 5.5, 6),
      climb,
      floor(-5.5, -14, 5.5, -4.5, 1.2),
      pk,
      ...walls(
        [
          [5.5, 1],
          [5.5, 6],
          [-1.5, 6],
          [-1.5, 13],
          [-5.5, 13],
          [-5.5, 1],
          [2.1, 1],
        ],
        { chamfer: CH, cut: [pk, gully] },
      ),
      ...rampWalls(climb),
      ...walls(
        [
          [2.1, -4.5],
          [-5.5, -4.5],
          [-5.5, -14],
          [5.5, -14],
          [5.5, -4.5],
        ],
        { y: 1.2, chamfer: CH, cut: [pk] },
      ),
      stagecoach([-2.0, 0, 4.7], [3.6, 0, 4.7], 6.2),
      barrel(-0.8, 2.0, 0, 0.28),
      rock(2.6, 3.0, 0, 0.32),
      // On the mesa: a gun-slinger's spinner and bunkers round the flag.
      spinner(0.4, -9.4, 1.5, 1.2, 4, 1.2),
      sand(-1.2, -12.4, 0.9, 0.6, 1.2),
      sand(-4.4, -7.6, 0.7, 0.9, 1.2),
      barrel(4.4, -6.2, 1.2, 0.28),
      // The clock strikes twelve over the mesa.
      building(0, -17.5, [5, 4.2, 3], { y: -1.2, sign: "HIGH NOON" }),
      decor("well", 8, 3.5, -1.2),
      decor("hitch", -11, 3.5, -1.2, Math.PI / 2),
      // The gang behind the guns, and the town clock: it strikes noon as the big gun goes off.
      west("gunslinger", [-11.3, -0.07, 8.0], { rotation: Math.PI / 2 }),
      west("gunslinger", [-5.95, -1.2, 12.3], { rotation: -Math.PI / 2 }),
      west("gunslinger", [-2.6, -1.2, 19.35], { rotation: Math.PI }),
      west("gunslinger", [1.2, -1.2, 14.1], { rotation: 0 }),
      west("townclock", [0, 4.4, -15.9], { period: 4 }),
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
  // A long, narrow, lipless rock ledge across the ravine into the shaft: line it up or fall off.
  const chute = path([mouth, [mouth[0] + dx * 0.5, 0, mouth[2] + dz * 0.5], entrance], 0.5, {
    bank: 0.05,
    unbanked: [1.2, 0],
    style: "rock",
  });
  // The tee isn't in line with it: the only way on in one is off the angled
  // corner of the course behind the tee, which sends a well-judged ball
  // straight down the ledge. The corner runs along the bank line
  // (-5.22, 7.76) → (-6.36, 6.96), carried on to the edges of the course.
  const bankA: Vec2 = [-3.453, 9];
  const bankB: Vec2 = [-7, 6.511];
  const tee: Vec3 = [-5.2, 0, 4.0];
  // The ravine fills the whole gap between the two arms and runs out into the
  // desert past the foot of the course, with a ragged, rocky edge.
  const ravine: Vec2[] = [
    [-2.35, -5.35],
    [-1.3, -5.55],
    [-0.2, -5.25],
    [0.9, -5.5],
    [1.9, -5.4],
    [2.5, -4.6],
    [2.3, -3.4],
    [2.55, -2.2],
    [2.35, -0.9],
    [2.55, 0.5],
    [2.3, 1.8],
    [2.55, 3.1],
    [2.4, 4.6],
    [2.55, 6.1],
    [2.35, 7.5],
    [2.6, 8.8],
    [3.3, 9.9],
    [4.1, 10.7],
    [3.8, 11.8],
    [2.6, 12.6],
    [1.2, 12.3],
    [0, 13.1],
    [-1.5, 12.7],
    [-2.9, 12.9],
    [-3.8, 12.0],
    [-3.5, 10.9],
    [-2.65, 10.0],
    [-2.4, 8.6],
    [-2.55, 7.2],
    [-2.3, 5.8],
    [-2.55, 4.3],
    [-2.35, 2.9],
    [-2.55, 1.4],
    [-2.3, 0],
    [-2.55, -1.5],
    [-2.35, -2.9],
    [-2.55, -4.2],
  ];
  return {
    id: "ww-10",
    course,
    number: 10,
    name: "The Mine Shaft",
    catches: 0,
    wallStyle: "sleepers",
    par: 3,
    tee,
    cup: [5, 0, 6.5],
    teeAim: [-5, 0, -6],
    shortcutHint: "Bank it off the angled corner behind the tee and straight down the long, tilted rock ledge into the mine shaft",
    pits: [ravine],
    pieces: [
      polyFloor([[-7, -6], [-3, -6], [-3, 9], bankA, bankB]),
      floor(-7, -10, 7, -6),
      floor(3, -6, 7, 9),
      chute,
      mineShaft(entrance, [dx / l, dz / l], [3.8, 0, 4.2], [5, 0, 6.5], 0.7),
      // The bank is part of the outside wall: no stray wall standing on its own.
      ...wall([-3, 9], bankA),
      ...wall(bankA, bankB),
      ...walls(
        [
          bankB,
          [-7, -10],
          [7, -10],
          [7, 9],
          [3, 9],
        ],
        // (Big corners: a firm putt down either arm of the U banks round into the next.)
        { chamfer: 1.75 },
      ),
      ...wall([-3, 9], [-3, -6], { cut: [chute] }),
      ...wall([-3, -6], [3, -6]),
      ...wall([3, -6], [3, 9]),
      spinner(0, -8, 1.6, 1.2),
      scorpion([3.6, 0, -2], [6.4, 0, -3.5], 4.2),
      cactus(-5.6, -2),
      // Shuts off the direct way onto the ledge.
      rock(-4.3, 4.8, 0, 0.36),
      barrel(-4.0, -3.9),
      sand(-6.0, -4.6, 0.6, 0.9),
      barrel(5.6, -4.5),
      sand(5, 1.2, 0.8, 1.1),
      { kind: "decor", item: "timber", at: [0, -1.2, -12], size: [3, 0], height: 2.4 },
      // Down in the ravine: fallen rock, old mine timbers and a lost cart.
      decor("rocks", -1.4, -3.6, -1.2, 0.4, 1.3),
      decor("rocks", 1.5, -1.2, -1.2, 2.1, 1.1),
      decor("rocks", -1.2, 9.6, -1.2, 1.2, 1.5),
      decor("rocks", 2.2, 11.4, -1.2, 0.3, 1.2),
      decor("minecartdecor", -0.6, 0.6, -1.2, 0.9),
      decor("pickaxe", 1.3, 7.6, -1.2, 2.4),
      { kind: "decor", item: "timber", at: [0.6, -1.2, -4.2], size: [2.2, 0], height: 1.6, rotation: 0.3 },
      // An old claim: somebody's painted an arrow on the bank they used, and left a lamp over the shaft.
      west("marker", [-5.7, 0, 7.17], { rotation: Math.PI - 0.612 }),
      west("stakes", [0, 0, 0], { points: [[-6.5, 0, 6.45], [-4.2, 0, 8.0]] }),
      west("shaftlamp", [1.55, 0.35, 3.2], { rotation: 1.0 }),
      west("lamppost", [-3.4, 0, -6.6], { rotation: 0.6, scale: 0.9 }),
      west("pebbles", [-5, 0, -7.6], { size: [3, 2], n: 16 }),
      west("nuggets", [1.9, 0.02, 3.6], { size: [0.6, 0.6], n: 6 }),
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
  // Hit one hard and the ball sticks on its spines.
  const c = (x: number, z: number, r = 0.3, h = 1.2, style: "cactus" | "pricklypear" | "barrelcactus" = "cactus") => ({ ...cactus(x, z, 0, r, h), style, spines: true });
  return {
    id: "ww-11",
    course,
    number: 11,
    name: "Prickly Pear",
    catches: 1.3,
    wallStyle: "stone",
    par: 3,
    tee: [0, 0, 11.5],
    cup: [1, 0, -9.5],
    shortcutHint: "The cacti block the straight line: find a gap, bank it, and time it past the scorpion guarding the cup",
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
      c(-3.4, 6.4, 0.34, 0.8, "pricklypear"),
      c(3.6, 6.8, 0.3, 1.4),
      c(-2.2, 2.6, 0.3, 0.55, "barrelcactus"),
      c(3.15, 2.4, 0.36, 0.8, "pricklypear"),
      c(-4.2, -0.8, 0.3, 1.3),
      c(4.3, -1.6, 0.32, 0.6, "barrelcactus"),
      c(-1.9, -3.6, 0.34, 0.8, "pricklypear"),
      c(3.1, -4.3, 0.28, 1.0),
      c(2.5, -7.4, 0.3, 0.55, "barrelcactus"),
      // On the way round by the left-hand wall.
      c(-4.0, 8.3, 0.3, 0.55, "barrelcactus"),
      c(-2.4, -7.6, 0.3, 1.3),
      c(-1.4, 8.8, 0.28, 1.0),
      c(2.0, 9.4),
      sand(-0.9, -7.8, 0.8, 0.5),
      // A big desert scorpion patrols right across the front of the cup: touch
      // it and you're stung, flung back down among the cacti.
      { ...scorpion([-3.2, 0, -8.85], [3.1, 0, -8.85], 6.4), size: [0.95, 0.3, 0.62], sting: 5.5 },
      west("sandpath", [0, 0.004, 0], { points: [[0.2, 0, 11], [1.6, 0, 7.6], [2.0, 0, 4.4], [3.7, 0, 0.4], [1.9, 0, -3], [1.2, 0, -7.4]], size: [0.7, 0] }),
      west("sandpath", [0, 0.004, 0], { points: [[-0.4, 0, 11], [-2.2, 0, 7.6], [-1.6, 0, 4.4], [-3.2, 0, 1], [-3.2, 0, -5], [-0.6, 0, -8.6]], size: [0.7, 0] }),
      west("flowers", [-4.6, 0, 3.8], { size: [1.4, 3], n: 12 }),
      west("flowers", [4.9, 0, 4.6], { size: [1.2, 3], n: 12 }),
      west("flowers", [0.2, 0, -11.2], { size: [3, 1.4], n: 12 }),
      west("flowers", [-4.2, 0, -5.4], { size: [1.6, 2.4], n: 10 }),
    ],
  };
}

// ---------------------------------------------------------------- 12
function bootHill(): HoleDef {
  const up = ramp([0, 0, 18], [0, 0.6, 15], 7);
  // "The boot": a little kicker in front of an open grave.
  const boot = kicker([0, 0.6, 5.1], [0, 0.88, 3.8], 1.7);
  const climb = ramp([0, 0.6, 0], [0, 1.4, -4.5], 7);
  const y = 0.6;
  // The graveyard itself: bare, packed earth (slower than felt), wider than the ramps.
  const dirt = (x1: number, z1: number, x2: number, z2: number) => ({ ...floor(x1, z1, x2, z2, y), surface: "dirt" as const });
  const stone = (x: number, z: number, rot = 0): Piece => ({ kind: "post", at: [x, y, z], radius: 0.3, height: 0.78, style: "tombstone", rotation: rot });
  return {
    id: "ww-12",
    course,
    number: 12,
    name: "Boot Hill",
    catches: 1.9,
    // A burial mound either side of the flag, and the summit falls away behind it.
    contours: {
      y: 1.4,
      shapes: [
        hill([-2.1, -6.7], [1.8, 1.8], 0.3),
        hill([2.2, -6], [1.5, 1.5], 0.24),
        { shape: "bank", from: [0, -7.35], to: [0, -9], rise: -0.12 },
      ],
    },
    wallStyle: "planks",
    par: 4,
    tee: [0, 0, 22],
    cup: [0, 1.4, -6.4],
    // The open grave goes all the way down.
    pits: [
      [
        [-1.2, 2.4],
        [1.2, 2.4],
        [1.2, 3.6],
        [-1.2, 3.6],
      ],
    ],
    shortcutHint: "Straight up the middle: between the headstones, behind the hearse, off the boot and over the open grave, with just enough pace to stop on the summit",
    pieces: [
      floor(-3.5, 18, 3.5, 24),
      up,
      // Burial ground, with an open grave in the middle.
      dirt(-5, 3.6, 5, 15),
      dirt(-5, 0, -1.2, 3.6),
      dirt(1.2, 0, 5, 3.6),
      dirt(-1.2, 0, 1.2, 2.4),
      boot,
      climb,
      // Summit: falls away behind the flag, towards the chapel.
      floor(-3.5, -9.0, 3.5, -4.5, 1.4),
      sand(0, -8.1, 1.3, 0.42, 1.4),
      // The churchyard gate, just past the flag.
      ...wall([-0.7, -7.25], [0.7, -7.25], { y: 1.4, height: 0.2, thickness: 0.14, style: "planks" }),
      ...walls(
        [
          [-3.5, 18],
          [-3.5, 24],
          [3.5, 24],
          [3.5, 18],
        ],
        { chamfer: 0.8 },
      ),
      ...rampWalls(up),
      ...walls(
        [
          [-3.5, 15],
          [-5, 15],
          [-5, 0],
          [-3.5, 0],
        ],
        { y, chamfer: 0.8 },
      ),
      ...walls(
        [
          [3.5, 15],
          [5, 15],
          [5, 0],
          [3.5, 0],
        ],
        { y, chamfer: 0.8 },
      ),
      ...rampWalls(climb),
      ...wall([-3.5, -4.5], [-3.5, -9.0], { y: 1.4 }),
      ...wall([3.5, -4.5], [3.5, -9.0], { y: 1.4 }),
      // Two rows of headstones to thread.
      stone(-3.5, 11.8, 0.1),
      stone(-1.15, 12.1, -0.08),
      stone(1.15, 12.1, 0.06),
      stone(3.5, 11.8, -0.12),
      stone(-3.7, 6.3, -0.05),
      stone(-2.0, 6.5, 0.12),
      stone(2.0, 6.5, -0.1),
      stone(3.7, 6.3, 0.07),
      // The set piece: the undertaker's hearse rolls across the burial ground.
      { kind: "mover", from: [-3.2, y, 8.9], to: [3.2, y, 8.9], period: 8.5, phase: 0.15, dwell: 1.3, style: "hearse" },
      rock(-2.6, 1.5, y, 0.3),
      rock(2.5, 1.3, y, 0.3),
      // The chapel on the far side of the hill, and the rest of Boot Hill around it.
      building(0, -12.4, [5, 3.4, 3.6], { sign: "CHAPEL", colour: "#e6dcc4" }),
      decor("cross", 0, -14.6, -1.2, 0, 1.6),
      decor("tombstone", -6.6, 3, -1.2, 0.3),
      decor("tombstone", 6.6, 1.5, -1.2, -0.2),
      decor("cross", -6.8, -1, -1.2, 0.1),
      decor("cross", 6.9, 4.5, -1.2, -0.3),
      decor("tombstone", -6.8, 9, -1.2, 0.2, 1.2),
      decor("cross", 6.8, 10.5, -1.2, 0),
      decor("tombstone", -5.6, -6.5, -1.2, 0.2, 1.2),
      decor("cross", 5.5, -7, -1.2, 0),
      decor("skull", 0, 3.0, -1.2, 0.4, 1.2),
      sign(-5, 20, "BOOT HILL", 0.4),
      west("mist", [0, 0.6, 8.5], { size: [10, 11], n: 9 }),
      west("crow", [-1.15, 1.42, 12.1], { rotation: 0.4 }),
      west("crow", [2.0, 1.42, 6.5], { rotation: -0.6 }),
      west("coffinlid", [0, 0.746, 4.45], { size: [1.6, 1.26], phase: 0.212 }),
      west("roots", [0, 0.6, 3.0], { size: [2.4, 1.2], n: 9 }),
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
    catches: 2,
    // Two big smooth boulders under the turf, and the flag in the dip between them.
    contours: {
      y: 0,
      shapes: [
        hill([0.6, -0.6], [1.8, 1.9], 0.3),
        hill([-3.6, -0.9], [1.7, 1.7], 0.24),
      ],
    },
    wallStyle: "logs",
    par: 3,
    tee: [0, 0, 14.5],
    cup: [-1.5, 0, -0.5],
    shortcutHint: "The green is an island: the first stream runs right, the second runs left — both off the edge",
    // Each stream pours off an open end into a gorge.
    pits: [
      [
        [6.05, 6.3],
        [12, 6.3],
        [12, 1.7],
        [6.05, 1.7],
      ],
      [
        [-12, -2.75],
        [-6.05, -2.75],
        [-6.05, -5.25],
        [-12, -5.25],
      ],
    ],
    pieces: [
      floor(-6, 6, 6, 16.5),
      { ...floor(-6, 2, 6, 6), surface: "water" },
      floor(-6, -3, 6, 2),
      { ...floor(-6, -5, 6, -3), surface: "water" },
      // Fast water: the first stream sweeps east, the second west, and both run off the course.
      current(-6, 2, 6, 6, 0, [1, 0], 5.5),
      current(-6, -5, 6, -3, 0, [-1, 0], 6),
      ...walls(
        [
          [6, 6],
          [6, 16.5],
          [-6, 16.5],
          [-6, -3],
        ],
        { chamfer: CH },
      ),
      ...wall([6, 2], [6, -5]),
      // A thin log rail along the back of the second stream.
      ...wall([-6, -5], [6, -5], { thickness: 0.16, height: 0.32 }),
      rock(-3, 4.2, 0, 0.35),
      rock(2.2, 3.4, 0, 0.3),
      rock(-1.4, -4, 0, 0.25),
      sand(2.6, -0.6, 1.0, 0.7),
      // A second trap just past the cup: a firm putt at the flag finishes in sand, not the river.
      sand(-1.5, -2.42, 0.85, 0.36),
      cactus(-3.7, 1.1),
      // (In the way of a full-blooded bank off the left-hand wall.)
      cactus(-4.55, 8.0, 0, 0.3, 1.1),
      barrel(4.2, 14.6),
      // Both streams pour over the edge into the gorge.
      // They fill the gorge from wall to wall, and plunge into deep pools below.
      { kind: "decor", item: "waterfall", at: [6.0, 0, 4], size: [4.5, 0], height: 1.1, rotation: Math.PI / 2 },
      { kind: "decor", item: "waterfall", at: [-6.0, 0, -4], size: [2.4, 0], height: 1.1, rotation: -Math.PI / 2 },
      { kind: "decor", item: "pool", at: [9.03, -1.1, 4], size: [4.6, 5.95], rotation: Math.PI / 2 },
      { kind: "decor", item: "pool", at: [-9.03, -1.1, -4], size: [2.5, 5.95], rotation: -Math.PI / 2 },
      sign(8, 9, "WATERFALL", -0.6),
      decor("goldpan", -8.5, 1.5, -1.2, 0.3),
      west("foam", [0, 0.004, 4], { size: [12, 3.6], n: 22, period: 3.4 }),
      west("foam", [0, 0.004, -4], { size: [12, 1.7], n: 14, period: 3.8, rotation: Math.PI }),
      west("drift", [0, 0.02, 4], { size: [12, 2.2], n: 2, period: 1.9 }),
      west("spray", [6.1, -0.3, 4], { size: [1, 4], n: 12 }),
      west("spray", [-6.1, -0.3, -4], { size: [1, 2], n: 8, rotation: Math.PI }),
    ],
  };
}

// ---------------------------------------------------------------- 14
function horseshoe(): HoleDef {
  const deg = Math.PI / 180;
  const R = 6.5;
  const r = 3;
  // The course IS the horseshoe: open to the south, tee on one heel, cup on the other.
  const shoe: Vec2[] = [...arcPoints(0, 0, R, 125 * deg, 415 * deg, 30), ...arcPoints(0, 0, r, 415 * deg, 125 * deg, 16)];
  const mid = (R + r) / 2;
  // The tee sits towards the outside of its heel, so the plank into the corral clears the inner wall.
  const tee: Vec3 = [5.4 * Math.cos(131 * deg), 0, 5.4 * Math.sin(131 * deg)];
  const cup: Vec3 = [mid * Math.cos(47 * deg), 0, mid * Math.sin(47 * deg)];
  // Inside the shoe is a corral, fenced off from the gap between the heels.
  const corral: Vec2[] = arcPoints(0, 0, r, 55 * deg, -235 * deg, 40);
  const [gateE, gateW]: Vec2[] = [corral[0], corral[corral.length - 1]];
  // The shortcut: a plank from the tee heel over the gap and into the corral...
  const entry: Vec3 = [0, 0, 2.0];
  const way = [entry[0] - tee[0], entry[2] - tee[2]];
  const wl = Math.hypot(way[0], way[1]);
  const plankIn = plank([tee[0] + (way[0] / wl) * 0.45, 0, tee[2] + (way[1] / wl) * 0.45], [entry[0] + (way[0] / wl) * 0.3, 0, entry[2] + (way[1] / wl) * 0.3], 0.75);
  // ...where springy rubber rails ricochet it round to a ranch gate (time it),
  // and behind the gate a bad-tempered horse stands with its back to you.
  // Roll it into his hind hooves and he'll kick it all the way into the cup.
  const fenceZ = -0.45;
  const fenceX = Math.sqrt(r * r - fenceZ * fenceZ);
  const gap = 0.42;
  // Tickle him and he only flicks his tail. Startle him and he boots it clean over the cup, into the gap.
  const horse = { ...kickHorse(0, -1.65, [0, -1], 0.55), temper: [2.7, 6.6] as [number, number], over: [0.9, 0, 5.4] as Vec3 };
  const nails = [165, 200, 235, 270, 305, 340, 15].map((a) => rock(mid * Math.cos(a * deg), mid * Math.sin(a * deg), 0, 0.3));
  const spring = { style: "spring" as const, thickness: 0.22, height: 0.4, hidden: true };
  return {
    id: "ww-14",
    course,
    number: 14,
    name: "Horseshoe",
    catches: 0.5,
    wallStyle: "iron",
    par: 3,
    tee,
    cup,
    teeAim: [mid * Math.cos(180 * deg), 0, mid * Math.sin(180 * deg) - 1.5],
    // Crates out on the shoe (not in the corral, where they'd get in the way of the bank shot).
    powerups: [182, 252, 322].map((a) => [mid * Math.cos(a * deg), 0, mid * Math.sin(a * deg)] as Vec3),
    shortcutHint: "Over the plank into the corral, bank off the springy rails through the gate, and into the horse's hind hooves",
    pits: [
      [
        [2.8 * Math.cos(53 * deg), 2.8 * Math.sin(53 * deg)],
        [9 * Math.cos(53 * deg), 9 * Math.sin(53 * deg)],
        [9 * Math.cos(127 * deg), 9 * Math.sin(127 * deg)],
        [2.8 * Math.cos(127 * deg), 2.8 * Math.sin(127 * deg)],
      ],
    ],
    pieces: [
      polyFloor(shoe),
      polyFloor(corral),
      plankIn,
      ...walls(shoe, { closed: true, cut: [plankIn] }),
      // The corral's south rail, along the edge of the gap.
      ...wall(gateW, gateE, { cut: [plankIn], style: "planks" }),
      // Springy rails: the one facing the plank sends the ball back across to
      // the far one, which turns it up towards the gate.
      // (Tight-packed bales, as it happens.)
      ...wall([1.72, 1.6], [1.98, 0.3], spring),
      ...wall([-2.35, 0.7], [-1.75, -0.1], spring),
      west("bales", [1.85, 0, 0.95], { rotation: Math.PI - 0.197, size: [1.45, 0.3] }),
      west("bales", [-2.05, 0, 0.3], { rotation: 2.498, size: [1.1, 0.3] }),
      post("tyre", -0.6, 0.75, 0.22, 0.4),
      // The fence across the corral, and the gate in it.
      ...wall([-fenceX, fenceZ], [-gap, fenceZ], { style: "planks", thickness: 0.16, height: 0.42 }),
      ...wall([gap, fenceZ], [fenceX, fenceZ], { style: "planks", thickness: 0.16, height: 0.42 }),
      door([-gap, 0, fenceZ], gap * 2 - 0.04, [1, 0], -(Math.PI / 2) * 0.95, 3.2, { style: "ranch", height: 0.42 }),
      horse,
      decor("hay", -1.6, -1.9, 0, 0.6, 0.55),
      decor("hay", 1.7, -1.7, 0, -0.3, 0.5),
      ...nails,
      sand(0, -mid, 0.9, 0.55),
      decor("hay", 8.5, -4, -1.2, -0.4),
      decor("anvil", 9.5, 2.5, -1.2, 0.3),
      decor("campfire", -9.2, 3.5, -1.2),
      west("straw", [0, 0, -1.4], { size: [2.6, 2], n: 26 }),
      west("scrub", [9.8, -0.07, -1], { size: [1, 3], n: 6 }),
    ],
  };
}

// ---------------------------------------------------------------- 15
/** Timber legs under a raised plank, from a to b (top-surface points): a wall just below its surface. */
function trestle(a: Vec3, b: Vec3): Piece {
  return { kind: "wall", from: [a[0], a[2]], to: [b[0], b[2]], y: a[1] - 0.52, y2: b[1] - 0.52, height: 0.5, thickness: 0.28, style: "planks" };
}

function saloonBrawl(): HoleDef {
  const q = (Math.PI / 2) * 0.9;
  // The hole-in-one: in through the window the brawl smashed, slide it all
  // the way down the polished bar top, and roll it off the far end into the
  // cup. Too soft and it stalls on the bar; too firm and it races past.
  const bar: Vec3[] = [
    [-1.7, 0, 11.45],
    [-2.9, 0.2, 10.95],
    [-4.0, 0.44, 10.45],
    [-4.7, 0.5, 9.95],
    [-4.92, 0.5, 9.2],
    [-4.95, 0.5, 8.0],
    [-4.95, 0.5, 6.5],
    [-4.95, 0.5, -2.6],
    [-4.95, 0.3, -3.9],
    [-4.95, 0.005, -4.95],
    [-4.95, 0, -5.5],
  ];
  // A narrow plank to start with (aim matters), and a tight turn at the top:
  // putt it too firmly and it jumps the lip there.
  // Halfway along, the fight's taken the edge off on the customers' side: too quick, and off it slides.
  const barTop = path(bar, 0.46, { lip: 0.11, lipGap: { side: "right", from: 0.43, to: 0.49 }, slick: true, style: "plank", widths: [0.3, 0.34, 0.42, 0.46, 0.46, 0.46, 0.46, 0.46, 0.46, 0.46, 0.46] });
  // At the bottom a lipped plank on the floor turns it towards the cup, and it runs out across the boards.
  const runOut = path(
    [
      [-4.95, 0, -5.35],
      [-4.85, 0, -6.05],
      [-4.45, 0, -6.5],
      [-3.8, 0, -6.62],
      [-3.1, 0, -6.62],
      [-2.4, 0, -6.61],
    ],
    0.46,
    { lip: 0.07, style: "plank" },
  );
  const legs = [0, 1, 2, 3, 4, 7, 8].map((i) => trestle(bar[i], bar[i + 1]));
  const table = (x: number, z: number, rot: number) => upturnedTable(x, z, rot);
  const at = (item: DecorPiece["item"], x: number, z: number, rot = 0, scale = 1): DecorPiece => decor(item, x, z, 0, rot, scale);
  return {
    id: "ww-15",
    course,
    number: 15,
    name: "Saloon Brawl",
    catches: 1.6,
    wallStyle: "planks",
    par: 3,
    tee: [0, 0, 12.2],
    cup: [0, 0, -6.6],
    shortcutHint: "Up the plank through the smashed window and slide it down the bar: the far end rolls it on to the cup",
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
      // Saloon front: the way in for most is through the swinging batwing doors.
      ...wall([-6.5, 8], [-0.8, 8]),
      ...wall([0.8, 8], [6.5, 8]),
      door([-0.8, 0, 8], 0.78, [1, 0], q, 3, { style: "batwing" }),
      door([0.8, 0, 8], 0.78, [-1, 0], -q, 3, { style: "batwing" }),
      // The bar along the west wall, its polished top running out through the smashed window.
      // (Narrower than its top: any wider and a ball that slips off the edge of the track settles on the counter beside it, out of bounds.)
      ...wall([-4.95, 7.75], [-4.95, -2.7], { thickness: 0.4, height: 0.47 }),
      barTop,
      runOut,
      ...legs,
      // The piano in the corner.
      ...wall([4.4, -7.4], [6.3, -7.4], { thickness: 0.7, height: 0.6 }),
      // The tables still standing (bumpers), and the ones knocked over in the fight.
      post("table", -1.8, 3.6, 0.55, 0.5),
      post("table", 0, 0.3, 0.5, 0.5),
      post("table", 2.6, -2.5, 0.45, 0.5),
      // Knocked over so as to leave two lanes down the room.
      ...table(1.6, 3.4, Math.PI / 2 - 0.35),
      ...table(-1.9, -2.0, Math.PI / 2 + 0.3),
      ...table(4.6, -4.9, 1.1),
      // Somebody's drink, sliding to and fro across the bar.
      { kind: "mover", from: [-5.2, 0.5, 3.4], to: [-4.7, 0.5, 3.4], period: 3.4, dwell: 0.5, style: "whiskey", size: [0.15, 0.2, 0.15] },
      // Slingshots guarding the cup.
      ...wall([-2.2, -4.6], [-0.8, -5.8]),
      ...wall([2.2, -4.6], [0.8, -5.8]),
      barrel(-5.6, -8.1, 0, 0.3),
      barrel(5.6, 6.6, 0, 0.3),
      // The aftermath: chairs everywhere, smashed bottles, a lost hat and a dropped hand of cards.
      at("backbar", -6.35, 2.6, Math.PI / 2, 2.2),
      at("chair", -1.0, 5.3, 0.4),
      at("chair", 3.7, 5.6, 2.2),
      at("chair", -3.0, 1.0, -1.1),
      at("chair", 4.0, -0.7, 3.4),
      at("chair", 1.3, -4.0, 1.9),
      at("brokenchair", 0.9, 1.9, 0.3),
      at("brokenchair", -3.3, -4.4, 2.0),
      at("bottles", -4.1, 3.2, 0.2),
      at("bottles", -4.0, -1.4, 1.7),
      at("bottles", 1.8, -1.1, 0.9),
      at("bottles", 3.3, 4.6, 2.6),
      at("bottles", -0.9, -7.8, 0.5),
      at("bottles", -4.4, 10.9, 0.3),
      at("hat", 0.8, 4.7, 0.7),
      at("cards", -1.4, 2.5, 0.2),
      at("cards", 2.9, -3.7, 1.3),
      building(0, -0.5, [13, 3.2, 17], { y: 0, open: true, sign: "SALOON", colour: "#a0522d", brokenWindow: { x: -4.85, y: 0.3, w: 1.0, h: 0.85 } }),
      decor("wagon", -9, 11.5, -1.2, 1.4),
      west("ghostpiano", [5.35, 0, -7.55], {}),
      west("coins", [0.4, 0, 2.6], { size: [1.6, 1.4], n: 8 }),
    ],
  };
}

// ---------------------------------------------------------------- 16
function ghostTown(): HoleDef {
  const tee: Vec3 = [-5, 0, 10.5];
  const rampC = ramp([5, 0, -2], [5, 0.6, -6], 4);
  // The old mine shaft, sunk into a boarded ledge right behind the street's
  // back wall. Only a ghost gets through the wall, and only through the right
  // spot does it drop down the shaft (anywhere else it rolls off into the gulch).
  const shaft: Vec3 = [-2.9, 0, -2.6];
  const short = path([[1.1, 0, -1.7], [1.1, 0, -3.0], [1.1, 0.25, -5.2], [1.2, 0.58, -7.6], [1.8, 0.6, -8.9], [2.7, 0.6, -9.4], [3.4, 0.6, -9.5]], 0.7);
  return {
    id: "ww-16",
    course,
    number: 16,
    name: "Ghost Town",
    catches: 1.4,
    wallStyle: "sleepers",
    par: 4,
    tee,
    cup: [5, 0.6, -12.5],
    teeAim: [-5, 0, -2],
    shortcutHint: "Roll over the Ghost crate, use it before the back wall, and pass through at the right spot to drop down the mine shaft",
    // The Ghost crate, on the street just in front of the wall. The other crates
    // are set by hand so no second Ghost turns up earlier on the line.
    fixedPowerups: [
      { at: [-3.8, 0, 3.0], kind: "ghost", keep: true },
      { at: [-6.2, 0, 6.5], kind: "bomb" },
      { at: [2.4, 0, -1.4], kind: "rewind" },
      { at: [5.9, 0, -1.5], kind: "magnet" },
    ],
    powerups: [],
    pits: [
      [
        [-3.6, -3.1],
        [0.4, -3.1],
        [0.4, -5.6],
        [-3.6, -5.6],
      ],
      [
        [0.4, -2.2],
        [2.83, -2.2],
        [2.83, -10.2],
        [0.4, -10.2],
      ],
    ],
    pieces: [
      floor(-7, 2, -3, 12),
      floor(-7, -2, 7, 2),
      floor(3, -15, 7, -6, 0.6),
      // The mine's boarded ledge behind the wall, over the gulch.
      { ...floor(-3.6, -3.1, 0.4, -2), surface: "boards" },
      rampC,
      { ...mineShaft(shaft, [0, -1], [3.6, 0.6, -14.2], [5, 0.6, -12.5], 0.8), shaft: true, mouth: 0.2, drift: { by: 0.35, period: 13 } },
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
      ...wall([-7, -2], [0.4, -2]),
      // This bit isn't always there. There's a plank to the green behind it.
      { kind: "phantom", from: [0.4, -2], to: [1.8, -2], period: 6, gone: 2.2 },
      ...wall([1.8, -2], [3, -2]),
      short,
      ...rampWalls(rampC),
      ...walls(
        [
          [3, -6],
          [3, -15],
          [7, -15],
          [7, -6],
        ],
        { y: 0.6, chamfer: 0.8, cut: [short] },
      ),
      // The old stagecoach still runs down Main Street.
      stagecoach([-4.2, 0, 0.2], [4.6, 0, 0.2], 6.5),
      spinner(5, -9.5, 1.2, 1.4, 4, 0.6),
      cactus(-6, 5),
      barrel(-4, 0.9),
      // The deserted town.
      building(-0.6, 9, [4, 2.2, 4], { sign: "SALOON", rotation: Math.PI, colour: "#6f6a62" }),
      building(4.4, 9, [4, 2.0, 4], { sign: "BANK", rotation: Math.PI, colour: "#7a6f60" }),
      building(10.5, -8, [4, 3.2, 4], { sign: "HOTEL", rotation: -Math.PI / 2, colour: "#6a625a" }),
      building(-6, -9, [4, 2.8, 4], { sign: "UNDERTAKER", rotation: Math.PI / 2, colour: "#5e5850" }),
      decor("skull", 2, -4, -1.2),
      decor("minecartdecor", -0.6, -2.6, 0, 1.4, 0.8),
      decor("pickaxe", -0.2, -2.9, 0, 0.6),
      decor("miner", -5.2, -7.6, -1.2, 2.4),
      decor("tombstone", -3, -10.5, -1.2, 0.4),
      west("mist", [0, 0, 0], { size: [14, 6], n: 10 }),
      west("mist", [5, 0.6, -10.5], { size: [5, 8], n: 5 }),
      west("windowlight", [3.3, 0.35, 6.9], { rotation: Math.PI }),
      west("hangsign", [-0.6, 1.2, 6.8], { rotation: Math.PI, text: "SALOON" }),
      west("ghostpiano", [-1.9, -0.07, 6.2], { rotation: Math.PI, scale: 0.9, n: 11 }),
    ],
  };
}

// ---------------------------------------------------------------- 17
function dustBowl(): HoleDef {
  // The basin's rim stands this much proud of the desert, so the bowl can dip and still be above it.
  const RIM = 0.16;
  const down = ramp([0, 1.0, 11], [0, RIM, 6], 6);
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
  // An old mine vent, its cover long gone, just past the flag.
  const [vx1, vx2, vz1, vz2] = [2.2, 3.0, -11.2, -10.4];
  // Bare sand where the twisters have stripped the grass (slows the ball, no lip).
  const patch = (x: number, z: number, rx: number, rz: number, rot = 0) => ({ ...sand(x, z, rx, rz, RIM, rot), depth: 0 });
  return {
    id: "ww-17",
    course,
    number: 17,
    name: "Dust Bowl",
    catches: 1.6,
    wallStyle: "adobe",
    par: 3,
    tee: [0, 1.0, 14.5],
    cup: [2.4, RIM, -9],
    // A real bowl, its bottom just short of the flag, with dunes blown up in it.
    contours: {
      y: RIM,
      shapes: [
        hill([1.7, -7.4], [6.5, 6.5], -0.09),
        hill([4.2, -8.6], [1.6, 1.6], 0.3),
        hill([0.1, -8.85], [1.9, 1.5], 0.3),
        hill([3.7, -4.9], [1.8, 1.7], 0.3),
      ],
    },
    shortcutHint: "Straight down into the bowl — the dust devils decide the rest, and there's an open vent behind the flag",
    pits: [[[vx1, vz1], [vx2, vz1], [vx2, vz2], [vx1, vz2]]],
    pieces: [
      floor(-3, 11, 3, 16.5, 1.0),
      down,
      // (The bowl in four pieces, to leave the vent open.)
      polyFloor([[3, 6], [7, 2], [7, -8], [4.867, vz2], [-4.867, vz2], [-7, -8], [-7, 2], [-3, 6]], RIM),
      polyFloor([[-4.867, vz2], [vx1, vz2], [vx1, -12.5], [-3, -12.5]], RIM),
      polyFloor([[vx1, vz1], [vx2, vz1], [vx2, -12.1], [vx1, -12.46]], RIM),
      polyFloor([[vx2, vz2], [4.867, vz2], [3.6, -11.83], [vx2, -12.1]], RIM),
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
      ...walls(basin, { y: RIM, chamfer: CH }),
      // Three big whirlwinds, each on its own way across the bowl.
      dustDevil([-4.8, RIM, 2.2], [4.8, RIM, 0.6], 8, 1.5, 6, 0),
      dustDevil([4.8, RIM, -3.2], [-4.8, RIM, -4.8], 8, 1.5, 6, 0.1),
      dustDevil([-5.2, RIM, -8.2], [4.6, RIM, -9.6], 8, 1.4, 9, 0.3),
      // Patchy ground.
      patch(-3.6, 3.6, 1.6, 0.9, 0.4),
      patch(3.4, 3.4, 1.3, 0.8, -0.5),
      patch(-0.4, 0.4, 1.4, 1.0, 0.9),
      patch(-5.0, -2.4, 1.0, 1.6, 0.2),
      patch(4.9, -1.2, 1.0, 1.2, -0.3),
      patch(0.6, -3.6, 1.6, 0.8, 0.1),
      patch(-3.2, -10.4, 1.4, 0.8, -0.4),
      patch(5.2, -6.4, 0.8, 1.0, 0.6),
      // Proper bunkers by the flag.
      sand(-3.6, -6.6, 1.3, 1.0, RIM),
      sand(0.2, -7.2, 1.1, 0.6, RIM),
      scorpion([-5, RIM, -9.2], [-1, RIM, -11.2], 5),
      rock(-5.4, 1, RIM, 0.4),
      // (Behind the tee, so nobody banks it round backwards.)
      rock(-1.15, 15.7, 1.0, 0.32),
      rock(1.15, 15.7, 1.0, 0.32),
      cactus(5.4, 0.4, RIM, 0.3, 1.1),
      decor("skull", 8.8, -4, -1.2, 1.2, 1.3),
      decor("windmill", -9.5, 9, -1.2, 0.5),
      decor("hay", 9.4, 6, -1.2, 0.4),
      west("stakes", [0, 0, 0], { points: [[2.1, RIM, -10.3], [3.1, RIM, -10.3], [2.1, RIM, -11.3], [3.1, RIM, -11.3]] }),
      west("snapped", [3.4, RIM, -10.9], { rotation: 0.3, scale: 0.6 }),
      west("scrub", [-6, RIM, -3], { size: [1, 5], n: 7 }),
    ],
  };
}

// ---------------------------------------------------------------- 18
function showdown(): HoleDef {
  const kick = kicker([0, 0, 11.4], [0, 0.5, 10.1], 1.3);
  // The green sits at the bottom of a hill, with the horse trough behind the cup.
  const street = ramp([1.25, 0.45, -4.2], [1.25, 0, -8], 5.5);
  return {
    id: "ww-18",
    course,
    number: 18,
    name: "Showdown",
    catches: 2.2,
    // Two humps in the street, one each side of the way down to the flag.
    contours: {
      y: 0,
      shapes: [
        hill([-1.4, -9.7], [1.5, 1.5], 0.27),
        hill([2.4, -11.6], [1.6, 1.6], 0.27),
      ],
    },
    wallStyle: "stone",
    par: 4,
    tee: [0, 0, 15],
    cup: [0.05, 0, -11.1],
    shortcutHint: "Kicker onto the knife-edge ledge, springboard onto the hill — time it past the fan and judge the pace down to the cup",
    // A second chance on the ledge, for the brave.
    fixedPowerups: [{ at: [0, 0, 3.4], kind: "rewind" }],
    pits: [
      [
        [-4.8, 9.8],
        [3.9, 9.8],
        [3.9, -4.0],
        [-1.3, -4.0],
        [-1.3, -4.8],
        [-4.8, -4.8],
      ],
      // The horse trough outside the sheriff's office: run past the cup and you're in it.
      [
        [-1.5, -13.5],
        [4, -13.5],
        [4, -14.6],
        [-1.5, -14.6],
      ],
    ],
    pieces: [
      floor(-9, 10, 4, 17),
      floor(-9, -5, -5, 10),
      // Knife-edge ledge between the canyons, with a springboard at the end.
      floor(-0.7, -2, 0.7, 6.6),
      kick,
      jumpPad(0, -1.3, 0, 8.5, 0, [0, -1]),
      street,
      floor(-9, -8, -1.5, -5),
      floor(-9, -13.5, 4, -8),
      ...walls(
        [
          [0.8, 10],
          [4, 10],
          [4, 17],
          [-9, 17],
          [-9, -13.5],
          [-1.5, -13.5],
        ],
        { chamfer: CH },
      ),
      ...wall([4, -8], [4, -13.5]),
      // The trough, with the sheriff's hitching rail behind it.
      { kind: "decor", item: "trough", at: [1.25, 0, -14.05], size: [5.5, 1.1] },
      ...walls([
        [-1.5, -13.5],
        [-1.5, -14.8],
        [4, -14.8],
        [4, -13.5],
      ]),
      decor("hitch", 1.25, -15.6, -1.2),
      decor("horse", -0.4, -16.3, -1.2, Math.PI / 2),
      ...rampWalls(street),
      // A big fan beside the hill that kicks on and off, blowing a rolling ball off its line.
      {
        kind: "wind",
        from: [4, 0.25, -6.3],
        to: [-1.5, 0.25, -6.3],
        width: 2.6,
        overhang: 0.1,
        period: 3.2,
        pulse: 0.7,
        strength: 12,
        fans: [[6.3, 0, -6.3]],
      },
      // A pair of posts to go between, just over the top.
      { kind: "post", at: [-0.55, 0, -9.2], radius: 0.2, height: 0.6, style: "post" },
      { kind: "post", at: [0.6, 0, -9.2], radius: 0.2, height: 0.6, style: "post" },
      ...walls([
        [-0.8, 10],
        [-5, 10],
        [-5, -5],
        [-1.5, -5],
      ]),
      spinner(-7, 4, 1.6, 1.4),
      spinner(-7, -1.5, 1.4, -1.2),
      stagecoach([-7, 0, 13.2], [-7, 0, 6.2], 6.5),
      // The long way round has to wait for the corral gate.
      ...wall([-9, -8.3], [-5.3, -8.3], { style: "planks", thickness: 0.18 }),
      ...wall([-3.7, -8.3], [-1.5, -8.3], { style: "planks", thickness: 0.18 }),
      door([-5.3, 0, -8.3], 1.54, [1, 0], (Math.PI / 2) * 0.95, 4.4, { style: "ranch", height: 0.42 }),
      sand(-2.6, -11.6, 0.8, 1.0),
      barrel(-8, -12.4),
      cactus(-3, -9.6),
      building(8, 13, [4, 3.4, 5], { rotation: -Math.PI / 2, sign: "SALOON" }),
      building(8, -13, [4, 3, 4], { rotation: -Math.PI / 2, sign: "SHERIFF" }),
      sign(-11, 13, "SHOWDOWN", 0.6),
      decor("wanted", -11, 6, -1.2, Math.PI / 2),
      // The whole town's turned out. The two in the street have been waiting for this.
      west("lowsun", [-11, 1.2, -62], { scale: 4.2 }),
      west("duellist", [-3.4, -0.07, -15.6], { rotation: Math.PI / 2, scale: 1.05 }),
      west("duellist", [5.3, -0.07, -15.0], { rotation: -Math.PI / 2, scale: 1.05 }),
      west("balcony", [5.55, 1.5, 13], { rotation: -Math.PI / 2, n: 4 }),
      west("balcony", [5.55, 1.3, -13], { rotation: -Math.PI / 2, n: 3 }),
    ],
  };
}

export const WILD_WEST: HoleDef[] = ([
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
] as HoleDef[]).map((h) => contoured({ ...h, pieces: squareCorners(h.pieces) }));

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
