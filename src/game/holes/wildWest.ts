// The Wild West course: 18 holes. Every hole has a normal route and (on most)
// a risky shortcut that can give you a hole-in-one if you pull it off.
import type { HoleDef, Piece, Vec3 } from "./types";
import {
  atX,
  atZ,
  barrel,
  cactus,
  extend,
  floor,
  minecart,
  mineShaft,
  plank,
  ramp,
  rampWalls,
  sign,
  spinner,
  wall,
  walls,
} from "./build";
import { wildWest01 } from "./wildWest01";

const course = "wild-west" as const;

// ---------------------------------------------------------------- 2
function barrelRun(): HoleDef {
  return {
    id: "ww-02",
    course,
    number: 2,
    name: "Barrel Run",
    par: 2,
    tee: [0, 0, 6.5],
    cup: [0, 0, -5.5],
    shortcutHint: "Thread the needle between the two front barrels",
    pieces: [
      floor(-2, -8, 2, 8),
      ...walls(
        [
          [-2, -8],
          [2, -8],
          [2, 8],
          [-2, 8],
        ],
        { closed: true },
      ),
      barrel(-0.55, 0),
      barrel(0.55, 0),
      barrel(-1.35, -2.6),
      barrel(1.35, -2.6),
    ],
  };
}

// ---------------------------------------------------------------- 3
function upTheMesa(): HoleDef {
  const tee: Vec3 = [1, 0, 9.5];
  const cup: Vec3 = [1, 1, -7];
  const main = ramp([-4, 0, 2], [-4, 1, -3], 3);
  const narrow = plank([1, 0, 2], [1, 1, -3], 0.8);
  return {
    id: "ww-03",
    course,
    number: 3,
    name: "Up the Mesa",
    par: 3,
    tee,
    cup,
    shortcutHint: "The narrow plank climbs straight to the flag",
    pieces: [
      floor(-6, 2, 2, 11),
      floor(-6, -9, 3, -3, 1),
      main,
      narrow,
      ...walls([
        [-6, 2],
        [-6, 11],
        [2, 11],
        [2, 2],
      ]),
      ...wall([-6, 2], [2, 2], { cut: [main, narrow] }),
      ...walls(
        [
          [-6, -3],
          [-6, -9],
          [3, -9],
          [3, -3],
        ],
        { y: 1 },
      ),
      ...wall([-6, -3], [3, -3], { y: 1, cut: [main, narrow] }),
      ...rampWalls(main),
      barrel(-2.2, -7, 1),
      cactus(-1.2, -4.6, 1, 0.3, 1.1),
      sign(2.9, 3.2, "SHORTCUT!", -0.4),
    ],
  };
}

// ---------------------------------------------------------------- 4
function rattlesnakePass(): HoleDef {
  const tee: Vec3 = [0, 0, 8.5];
  const cup: Vec3 = [8, 0, -8];
  const p1 = extend(plank(atX(tee, cup, 2), atZ(tee, cup, 2), 0.9));
  const p2 = extend(plank(atZ(tee, cup, -2), atX(tee, cup, 6), 0.9));
  return {
    id: "ww-04",
    course,
    number: 4,
    name: "Rattlesnake Pass",
    par: 3,
    tee,
    cup,
    teeAim: [0, 0, 0],
    shortcutHint: "Two planks, one perfect line",
    pieces: [
      floor(-2, 2, 2, 10),
      floor(-2, -2, 10, 2),
      floor(6, -10, 10, -2),
      p1,
      p2,
      ...wall([-2, 10], [-2, -2]),
      ...wall([-2, 10], [2, 10]),
      ...wall([2, 10], [2, 2], { cut: [p1] }),
      ...wall([2, 2], [10, 2], { cut: [p1] }),
      ...wall([10, 2], [10, -10]),
      ...wall([10, -10], [6, -10]),
      ...wall([6, -10], [6, -2], { cut: [p2] }),
      ...wall([6, -2], [-2, -2], { cut: [p2] }),
      cactus(8.6, 0.4),
      cactus(-0.9, -0.6, 0, 0.28, 1.1),
      barrel(7.2, -5.2),
    ],
  };
}

// ---------------------------------------------------------------- 5
function runawayMinecart(): HoleDef {
  return {
    id: "ww-05",
    course,
    number: 5,
    name: "Runaway Minecart",
    par: 2,
    tee: [0, 0, 7.5],
    cup: [0, 0, -7],
    shortcutHint: "Time your putt between the carts",
    pieces: [
      floor(-2.5, -9, 2.5, 9),
      ...walls(
        [
          [-2.5, -9],
          [2.5, -9],
          [2.5, 9],
          [-2.5, 9],
        ],
        { closed: true },
      ),
      minecart([-1.75, 0, 1], [1.75, 0, 1], 3.2),
      minecart([1.75, 0, -3], [-1.75, 0, -3], 2.5, 0.3),
    ],
  };
}

// ---------------------------------------------------------------- 6
function bankJob(): HoleDef {
  return {
    id: "ww-06",
    course,
    number: 6,
    name: "Bank Job",
    par: 3,
    tee: [-2, 0, 5.5],
    cup: [-2, 0, -5],
    shortcutHint: "Crack the vault: a narrow slot straight to the cup",
    pieces: [
      floor(-4, -7, 4, 7),
      ...walls(
        [
          [-4, -7],
          [4, -7],
          [4, 7],
          [-4, 7],
        ],
        { closed: true },
      ),
      // The vault wall, with a ball-and-a-bit slot in line with tee and cup.
      ...wall([-4, 0], [-2.4, 0]),
      ...wall([-1.6, 0], [2.2, 0]),
      cactus(1.1, -3.4),
      barrel(3, 2.5),
    ],
  };
}

// ---------------------------------------------------------------- 7
function canyonLeap(): HoleDef {
  const kicker = ramp([0, 0, 5.3], [0, 0.4, 4], 1.2);
  return {
    id: "ww-07",
    course,
    number: 7,
    name: "Canyon Leap",
    par: 3,
    tee: [0, 0, 8.5],
    cup: [0, 0, -7],
    shortcutHint: "Hit the kicker hard enough to clear the canyon",
    pieces: [
      floor(-2, 4, 5, 10),
      floor(2, 0, 5, 4),
      floor(-2, -10, 5, 0),
      kicker,
      ...wall([-2, 4], [-2, 10]),
      ...wall([-2, 10], [5, 10]),
      ...wall([5, 10], [5, -10]),
      ...wall([-2, 4], [-0.85, 4]),
      ...wall([0.85, 4], [2, 4]),
      ...wall([2, 4], [2, 0]),
      ...wall([-2, 0], [-2, -10]),
      ...wall([-2, -10], [5, -10]),
      cactus(3.6, -4),
      barrel(-1, -8.6),
    ],
  };
}

// ---------------------------------------------------------------- 8
function tumbleweedAlley(): HoleDef {
  return {
    id: "ww-08",
    course,
    number: 8,
    name: "Tumbleweed Alley",
    par: 3,
    tee: [0, 0, 9.5],
    cup: [0, 0, -9.5],
    shortcutHint: "Straight down the middle — if the wheels let you",
    pieces: [
      floor(-2.2, -11, 2.2, 11),
      ...walls(
        [
          [-2.2, -11],
          [2.2, -11],
          [2.2, 11],
          [-2.2, 11],
        ],
        { closed: true },
      ),
      spinner(-0.9, 4.5, 1.1, 1.3),
      spinner(0.9, -0.5, 1.1, -1.5),
      spinner(-0.9, -5.5, 1.1, 1.7),
    ],
  };
}

// ---------------------------------------------------------------- 9
function highNoon(): HoleDef {
  const tee: Vec3 = [-4, 0, 8.5];
  const cup: Vec3 = [4, 1.2, -9];
  const main = ramp([-4.5, 0, 0], [-4.5, 1.2, -5], 3);
  const pk = plank(atZ(tee, cup, 0, 0), atZ(tee, cup, -5, 1.2), 0.9);
  return {
    id: "ww-09",
    course,
    number: 9,
    name: "High Noon",
    par: 4,
    tee,
    cup,
    shortcutHint: "The plank climbs straight to the flag",
    pieces: [
      floor(-6, 0, 6, 10),
      floor(-6, -12, 6, -5, 1.2),
      main,
      pk,
      ...walls([
        [-6, 0],
        [-6, 10],
        [6, 10],
        [6, 0],
      ]),
      ...wall([-6, 0], [6, 0], { cut: [main, pk] }),
      ...walls(
        [
          [-6, -5],
          [-6, -12],
          [6, -12],
          [6, -5],
        ],
        { y: 1.2 },
      ),
      ...wall([-6, -5], [6, -5], { y: 1.2, cut: [main, pk] }),
      ...rampWalls(main),
      spinner(0.5, -8.5, 1.5, 1.2, 4, 1.2),
      cactus(2, 5),
      cactus(-3, 3, 0, 0.3, 1.1),
      barrel(4.5, 2),
    ],
  };
}

// ---------------------------------------------------------------- 10
function mineShaftHole(): HoleDef {
  const tee: Vec3 = [-4, 0, 6.5];
  const entrance: Vec3 = [0.2, 0, 5.2];
  const spur = plank(atX(tee, entrance, -2.3), entrance, 0.8);
  const inDir: [number, number] = [entrance[0] - tee[0], entrance[2] - tee[2]];
  const l = Math.hypot(inDir[0], inDir[1]);
  return {
    id: "ww-10",
    course,
    number: 10,
    name: "The Mine Shaft",
    par: 3,
    tee,
    cup: [4, 0, 6],
    teeAim: [-4, 0, -6],
    shortcutHint: "Roll into the mine shaft and see where it comes out",
    pieces: [
      floor(-6, -6, -2, 8),
      floor(-6, -10, 6, -6),
      floor(2, -6, 6, 8),
      spur,
      mineShaft(entrance, [inDir[0] / l, inDir[1] / l], [2.6, 0, 4.1], [4, 0, 6], 0.75),
      ...wall([-6, 8], [-6, -10]),
      ...wall([-6, -10], [6, -10]),
      ...wall([6, -10], [6, 8]),
      ...wall([-6, 8], [-2, 8]),
      ...wall([2, 8], [6, 8]),
      ...wall([-2, 8], [-2, -6], { cut: [spur] }),
      ...wall([2, -6], [2, 8]),
      ...wall([-2, -6], [2, -6]),
      spinner(0, -8, 1.6, 1.2),
      cactus(-4.6, -2),
      barrel(4.6, -2.5),
    ],
  };
}

// ---------------------------------------------------------------- 11
function pricklyPear(): HoleDef {
  const tee: Vec3 = [-3.5, 0, 5.5];
  const cup: Vec3 = [3.5, 0, -5.5];
  const cacti: Piece[] = [];
  // A garden of cacti with exactly one clear diagonal line through it.
  const dx = cup[0] - tee[0];
  const dz = cup[2] - tee[2];
  const len = Math.hypot(dx, dz);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = -3.6; x <= 3.9; x += 2.1) {
    for (let z = -5.6; z <= 5.9; z += 2.0) {
      if (rnd() < 0.25) continue;
      const px = x + (rnd() - 0.5) * 0.7;
      const pz = z + (rnd() - 0.5) * 0.7;
      const dist = Math.abs((px - tee[0]) * dz - (pz - tee[2]) * dx) / len;
      if (dist < 0.62) continue;
      if (Math.hypot(px - tee[0], pz - tee[2]) < 1.5 || Math.hypot(px - cup[0], pz - cup[2]) < 1.4) continue;
      cacti.push(cactus(px, pz, 0, 0.26 + rnd() * 0.08, 0.9 + rnd() * 0.6));
    }
  }
  return {
    id: "ww-11",
    course,
    number: 11,
    name: "Prickly Pear",
    par: 3,
    tee,
    cup,
    shortcutHint: "There's one clear line through the cacti",
    pieces: [
      floor(-5, -7, 5, 7),
      ...walls(
        [
          [-5, -7],
          [5, -7],
          [5, 7],
          [-5, 7],
        ],
        { closed: true },
      ),
      ...cacti,
    ],
  };
}

// ---------------------------------------------------------------- 12
function bootHill(): HoleDef {
  const up = ramp([0, 0, 3], [0, 0.8, 0.5], 4);
  const down = ramp([0, 0.8, -0.5], [0, 0, -3], 4);
  return {
    id: "ww-12",
    course,
    number: 12,
    name: "Boot Hill",
    par: 2,
    tee: [0, 0, 8.5],
    cup: [0, 0, -7.5],
    shortcutHint: "Judge the pace over the hill",
    pieces: [
      floor(-2, 3, 2, 10),
      floor(-2, -0.5, 2, 0.5, 0.8),
      floor(-2, -10, 2, -3),
      up,
      down,
      ...walls([
        [-2, 3],
        [-2, 10],
        [2, 10],
        [2, 3],
      ]),
      ...rampWalls(up),
      ...wall([-2, 0.5], [-2, -0.5], { y: 0.8 }),
      ...wall([2, 0.5], [2, -0.5], { y: 0.8 }),
      ...rampWalls(down),
      ...walls([
        [-2, -3],
        [-2, -10],
        [2, -10],
        [2, -3],
      ]),
      barrel(-1, -5.2),
      barrel(1.1, -6.1),
    ],
  };
}

// ---------------------------------------------------------------- 13
function railroadCrossing(): HoleDef {
  return {
    id: "ww-13",
    course,
    number: 13,
    name: "Railroad Crossing",
    par: 3,
    tee: [0, 0, 8.5],
    cup: [0, 0, -8.5],
    shortcutHint: "Three carts, one gap — time it perfectly",
    pieces: [
      floor(-2.5, -10, 2.5, 10),
      ...walls(
        [
          [-2.5, -10],
          [2.5, -10],
          [2.5, 10],
          [-2.5, 10],
        ],
        { closed: true },
      ),
      minecart([-1.75, 0, 4], [1.75, 0, 4], 2.6),
      minecart([1.75, 0, 0], [-1.75, 0, 0], 3.3, 0.4),
      minecart([-1.75, 0, -4], [1.75, 0, -4], 2.9, 0.75),
    ],
  };
}

// ---------------------------------------------------------------- 14
function horseshoe(): HoleDef {
  const tee: Vec3 = [-3.5, 0, 6.5];
  const cup: Vec3 = [3.5, 0, 6];
  const pl = extend(plank(atX(tee, cup, -2), atX(tee, cup, 2), 0.7));
  return {
    id: "ww-14",
    course,
    number: 14,
    name: "Horseshoe",
    par: 3,
    tee,
    cup,
    shortcutHint: "Walk the plank straight across the gap",
    pieces: [
      floor(-5, -4, -2, 8),
      floor(-5, -8, 5, -4),
      floor(2, -4, 5, 8),
      pl,
      ...wall([-5, 8], [-5, -8]),
      ...wall([-5, -8], [5, -8]),
      ...wall([5, -8], [5, 8]),
      ...wall([-5, 8], [-2, 8]),
      ...wall([2, 8], [5, 8]),
      ...wall([-2, 8], [-2, -4], { cut: [pl] }),
      ...wall([2, -4], [2, 8], { cut: [pl] }),
      ...wall([-2, -4], [2, -4]),
      spinner(0, -6, 1.5, 1.2),
      cactus(-3.5, -1),
      cactus(3.5, -1.5, 0, 0.3, 1.1),
    ],
  };
}

// ---------------------------------------------------------------- 15
function stampede(): HoleDef {
  return {
    id: "ww-15",
    course,
    number: 15,
    name: "Stampede",
    par: 3,
    tee: [0, 0, 8.5],
    cup: [0, 0, -8],
    shortcutHint: "Find the gap in the stampede",
    pieces: [
      floor(-3, -10, 3, 10),
      ...walls(
        [
          [-3, -10],
          [3, -10],
          [3, 10],
          [-3, 10],
        ],
        { closed: true },
      ),
      spinner(-1.4, 3, 1.25, 1.6),
      spinner(1.4, 3, 1.25, -1.6),
      spinner(0, -2.5, 1.6, 1.2),
      barrel(-1.9, -5.5),
      barrel(1.9, -5.5),
    ],
  };
}

// ---------------------------------------------------------------- 16
function ghostTown(): HoleDef {
  const tee: Vec3 = [-4, 0, 8.5];
  const entrance: Vec3 = [-1, 0, -4.4];
  const rampC = ramp([4, 0, -2], [4, 0.6, -5], 4);
  const spur = plank(atZ(tee, entrance, -1.7), entrance, 0.8);
  const inDir: [number, number] = [entrance[0] - tee[0], entrance[2] - tee[2]];
  const l = Math.hypot(inDir[0], inDir[1]);
  return {
    id: "ww-16",
    course,
    number: 16,
    name: "Ghost Town",
    par: 4,
    tee,
    cup: [4, 0.6, -10],
    teeAim: [-4, 0, -2],
    shortcutHint: "The old mine runs right under the town",
    pieces: [
      floor(-6, 2, -2, 10),
      floor(-6, -2, 6, 2),
      floor(2, -12, 6, -5, 0.6),
      rampC,
      spur,
      mineShaft(entrance, [inDir[0] / l, inDir[1] / l], [2.5, 0.6, -11.2], [4, 0.6, -10], 0.6),
      ...wall([-6, 10], [-6, -2]),
      ...wall([-6, 10], [-2, 10]),
      ...wall([-2, 10], [-2, 2]),
      ...wall([-2, 2], [6, 2]),
      ...wall([6, 2], [6, -2]),
      ...wall([-6, -2], [2, -2], { cut: [spur] }),
      ...rampWalls(rampC),
      ...walls(
        [
          [2, -5],
          [2, -12],
          [6, -12],
          [6, -5],
        ],
        { y: 0.6 },
      ),
      minecart([0.8, 0, 1.3], [0.8, 0, -1.3], 3),
      spinner(4, -7, 1.2, 1.4, 4, 0.6),
      cactus(-4.8, 4),
      barrel(-3, 0.8),
    ],
  };
}

// ---------------------------------------------------------------- 17
function goldPan(): HoleDef {
  return {
    id: "ww-17",
    course,
    number: 17,
    name: "Gold Pan",
    par: 3,
    tee: [0, 0, 8.5],
    cup: [0, 0, -9.2],
    shortcutHint: "Straight through the wagon wheel and down the pan",
    pieces: [
      floor(-4, -6, 4, 10),
      floor(-1, -11, 1, -6),
      ...wall([-4, 10], [4, 10]),
      ...wall([-4, 10], [-4, -2]),
      ...wall([4, 10], [4, -2]),
      ...wall([-4, -2], [-0.8, -6]),
      ...wall([4, -2], [0.8, -6]),
      ...wall([-0.8, -6], [-0.8, -11]),
      ...wall([0.8, -6], [0.8, -11]),
      ...wall([-0.8, -11], [0.8, -11]),
      spinner(0, 0, 1.7, 1.3),
      cactus(-2.6, 5),
      cactus(2.7, 4.2, 0, 0.3, 1.1),
    ],
  };
}

// ---------------------------------------------------------------- 18
function showdown(): HoleDef {
  const kick1 = ramp([0, 0, 7.2], [0, 0.4, 6], 1.2);
  const kick2 = ramp([0, 0, -1.8], [0, 0.4, -3], 1.2);
  return {
    id: "ww-18",
    course,
    number: 18,
    name: "Showdown",
    par: 4,
    tee: [0, 0, 10.5],
    cup: [1, 0, -10],
    shortcutHint: "Two leaps of faith over the canyon",
    pieces: [
      floor(-4, 6, 4, 12),
      floor(-8, -7, -4, 12),
      floor(-2, -3, 2, 2),
      floor(-8, -12, 4, -7),
      kick1,
      kick2,
      ...wall([-8, 12], [4, 12]),
      ...wall([4, 12], [4, 6]),
      ...wall([4, 6], [0.85, 6]),
      ...wall([-0.85, 6], [-4, 6]),
      ...wall([-8, 12], [-8, -12]),
      ...wall([-4, 6], [-4, -7]),
      ...wall([-8, -12], [4, -12]),
      ...wall([4, -12], [4, -7]),
      ...wall([-4, -7], [-2.2, -7]),
      ...wall([2.2, -7], [4, -7]),
      ...wall([-2, 2], [-2, -3]),
      ...wall([2, 2], [2, -3]),
      ...wall([-2, -3], [-0.85, -3]),
      ...wall([0.85, -3], [2, -3]),
      spinner(-6, 0, 1.6, 1.4),
      spinner(-6, -4.5, 1.4, -1.2),
      barrel(-5, 8.5),
      cactus(-2.8, -10.4),
    ],
  };
}

export const WILD_WEST: HoleDef[] = [
  wildWest01,
  barrelRun(),
  upTheMesa(),
  rattlesnakePass(),
  runawayMinecart(),
  bankJob(),
  canyonLeap(),
  tumbleweedAlley(),
  highNoon(),
  mineShaftHole(),
  pricklyPear(),
  bootHill(),
  railroadCrossing(),
  horseshoe(),
  stampede(),
  ghostTown(),
  goldPan(),
  showdown(),
];
