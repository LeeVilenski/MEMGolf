// The Wild West course: 18 holes. Every hole has a normal route and (on most)
// a risky shortcut that can give you a hole-in-one if you pull it off.
import type { HoleDef, Piece, Vec3 } from "./types";
import {
  atX,
  bumper,
  current,
  rideCart,
  rock,
  tumbleweed,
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
  const narrow = plank([1, 0, 2], [1, 1, -3], 0.5);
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
  const p1 = extend(plank(atX(tee, cup, 2), atZ(tee, cup, 2), 0.45));
  const p2 = extend(plank(atZ(tee, cup, -2), atX(tee, cup, 6), 0.45));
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
function minecartExpress(): HoleDef {
  // Two ride-on carts at course height: putt into the cart, ride, get tipped
  // out onto the next ledge. Miss the cart and it's a long way down.
  return {
    id: "ww-05",
    course,
    number: 5,
    name: "Minecart Express",
    par: 4,
    tee: [-3, 0, 5],
    cup: [-2.5, 0, -12],
    teeAim: [-3, 0, 0],
    setting: "mine",
    shortcutHint: "Drop it in the cart — it'll tip you onto the next ledge",
    pieces: [
      // Ledge 1 (tee)
      floor(-5, 0.52, -1.2, 7),
      ...wall([-5, 7], [-1.2, 7]),
      ...wall([-5, 0.69], [-5, 7]),
      ...wall([-1.2, 0.69], [-1.2, 7]),
      ...wall([-5, 0.69], [-3.85, 0.69]),
      ...wall([-2.15, 0.69], [-1.2, 0.69]),
      rideCart([-3, 0, 0], [3, 0, 0], [0, -1], 2.4, 1.4),

      // Ledge 2
      floor(1.2, -7, 7.5, -0.52),
      ...wall([1.2, -0.69], [2.15, -0.69]),
      ...wall([3.85, -0.69], [7.5, -0.69]),
      ...wall([1.2, -0.69], [1.2, -6.83]),
      ...wall([7.5, -0.69], [7.5, -6.83]),
      ...wall([1.2, -6.83], [4.65, -6.83]),
      ...wall([6.35, -6.83], [7.5, -6.83]),
      barrel(3.2, -4.2),
      rideCart([5.5, 0, -7.52], [-1, 0, -7.52], [0, -1], 2.6, 1.4),

      // Ledge 3 (green)
      floor(-4.5, -14, 1.5, -8.04),
      ...wall([-4.5, -14], [1.5, -14]),
      ...wall([-4.5, -14], [-4.5, -8.21]),
      ...wall([1.5, -14], [1.5, -8.21]),
      ...wall([-4.5, -8.21], [-1.85, -8.21]),
      ...wall([-0.15, -8.21], [1.5, -8.21]),
      barrel(-0.4, -11.6),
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
    tee: [-3.5, 0, 7.5],
    cup: [3, 0, -7],
    shortcutHint: "Dodge the tumbleweeds on the long diagonal",
    pieces: [
      floor(-5, -9, 5, 9),
      ...walls(
        [
          [-5, -9],
          [5, -9],
          [5, 9],
          [-5, 9],
        ],
        { closed: true },
      ),
      tumbleweed([-4.2, 0, 3.4], [4.2, 0, 1.2], 4.2),
      tumbleweed([4.2, 0, -1.2], [-4.2, 0, -3.2], 3.4, 0.4, 1.0),
      tumbleweed([-4, 0, -6.2], [3.8, 0, -4.8], 5, 0.7, 0.8),
      tumbleweed([1.5, 0, 7.6], [1.5, 0, 4.4], 2.6, 0.2, 0.7),
      cactus(2.6, 5.2),
      cactus(-2.4, -0.6, 0, 0.3, 1.1),
      barrel(-3.8, -7.6),
      barrel(4, 7.6),
    ],
  };
}

// ---------------------------------------------------------------- 9
function highNoon(): HoleDef {
  const tee: Vec3 = [-4, 0, 8.5];
  const cup: Vec3 = [4, 1.2, -9];
  const main = ramp([-4.5, 0, 0], [-4.5, 1.2, -5], 3);
  const pk = plank(atZ(tee, cup, 0, 0), atZ(tee, cup, -5, 1.2), 0.5);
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
  const spur = plank(atX(tee, entrance, -2.3), entrance, 0.45);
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
function theRapids(): HoleDef {
  const tee: Vec3 = [2.5, 0, 7];
  const cup: Vec3 = [-3, 0, -6.5];
  const log = extend(plank(atZ(tee, cup, 1.5, 0.012), atZ(tee, cup, -1.5, 0.012), 0.4), 0.3);
  return {
    id: "ww-13",
    course,
    number: 13,
    name: "The Rapids",
    par: 3,
    tee,
    cup,
    shortcutHint: "Walk the log across — the river takes everything else",
    pieces: [
      floor(-6, 1.5, 6, 9),
      { ...floor(-6, -1.5, 6, 1.5), surface: "water" },
      floor(-6, -10, 6, -1.5),
      current(-6, -1.5, 6, 1.5, 0, [1, 0], 2.5),
      log,
      ...wall([-6, 9], [6, 9]),
      ...wall([-6, 9], [-6, -10]),
      ...wall([-6, -10], [6, -10]),
      ...wall([6, 9], [6, 1.5]),
      ...wall([6, -1.5], [6, -10]),
      // (the river's east end is open — over the waterfall)
      rock(-3.6, 0.5),
      rock(0.8, -0.6, 0, 0.35),
      rock(3.8, 0.6, 0, 0.45),
      cactus(-4.6, 5.5),
      barrel(4.2, -7.5),
      { kind: "decor", item: "water", at: [9, -1.19, 0], size: [5, 7] },
      sign(7, 4.5, "WATERFALL", -0.6),
    ],
  };
}

// ---------------------------------------------------------------- 14
function horseshoe(): HoleDef {
  const tee: Vec3 = [-3.5, 0, 6.5];
  const cup: Vec3 = [3.5, 0, 6];
  const pl = extend(plank(atX(tee, cup, -2), atX(tee, cup, 2), 0.4));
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
function saloonBrawl(): HoleDef {
  return {
    id: "ww-15",
    course,
    number: 15,
    name: "Saloon Brawl",
    par: 3,
    tee: [0, 0, 6.5],
    cup: [0, 0, -5.6],
    shortcutHint: "Bounce it off the bumpers",
    pieces: [
      { ...floor(-5, -8, 5, 8), surface: "boards" },
      ...walls(
        [
          [-5, -8],
          [5, -8],
          [5, 8],
          [-5, 8],
        ],
        { closed: true },
      ),
      bumper(0, 1.8, 0, 0.5),
      bumper(-2.6, 2.8),
      bumper(2.6, 2.8),
      bumper(-1.6, -0.6),
      bumper(1.6, -0.6),
      bumper(0, -2.4, 0, 0.4),
      // Slingshot walls guarding the cup
      ...wall([-2.4, -3.6], [-0.9, -4.7]),
      ...wall([2.4, -3.6], [0.9, -4.7]),
      barrel(-4.2, -7.2),
      barrel(4.2, -7.2),
      barrel(-4.2, 7.2),
    ],
  };
}

// ---------------------------------------------------------------- 16
function ghostTown(): HoleDef {
  const tee: Vec3 = [-4, 0, 8.5];
  const entrance: Vec3 = [-1, 0, -4.4];
  const rampC = ramp([4, 0, -2], [4, 0.6, -5], 4);
  const spur = plank(atZ(tee, entrance, -1.7), entrance, 0.45);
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
function dustBowl(): HoleDef {
  const down = ramp([0, 0.8, 6], [0, 0, 2], 5);
  const up = ramp([0, 0, -4], [0, 0.8, -8], 5);
  return {
    id: "ww-17",
    course,
    number: 17,
    name: "Dust Bowl",
    par: 3,
    tee: [0, 0.8, 9.5],
    cup: [1.1, 0, -2],
    shortcutHint: "Too hard and the bowl sends it back — use that",
    pieces: [
      floor(-2.5, 6, 2.5, 11, 0.8),
      down,
      floor(-2.5, -4, 2.5, 2),
      up,
      floor(-2.5, -10, 2.5, -8, 0.8),
      ...wall([-2.5, 11], [2.5, 11], { y: 0.8 }),
      ...wall([-2.5, 6], [-2.5, 11], { y: 0.8 }),
      ...wall([2.5, 6], [2.5, 11], { y: 0.8 }),
      ...rampWalls(down),
      ...wall([-2.5, 2], [-2.5, -4]),
      ...wall([2.5, 2], [2.5, -4]),
      ...rampWalls(up),
      ...wall([-2.5, -8], [-2.5, -10], { y: 0.8 }),
      ...wall([2.5, -8], [2.5, -10], { y: 0.8 }),
      ...wall([-2.5, -10], [2.5, -10], { y: 0.8 }),
      cactus(-1.2, 0.4, 0, 0.3, 1.1),
      rock(0.2, -0.5, 0, 0.3),
      barrel(-1.6, -3.1),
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
