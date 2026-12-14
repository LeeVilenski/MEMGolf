import type { HoleDef, Piece, Vec3 } from "./types";
import {
  arch, barrel, bumper, cactus, floor, minecart, mineShaft,
  plank, ramp, rock, rideCart, sign, spinner, tumbleweed, wall, walls,
} from "./build";

const course = "neon-frontier" as const;
const boundary = (x = 5, z = 9) => walls([[-x, -z], [x, -z], [x, z], [-x, z]], { closed: true });
const lane = (name: string, number: number, tee: Vec3, cup: Vec3, pieces: Piece[], hint: string, par = 3): HoleDef => ({
  id: `neon-ww-${String(number).padStart(2, "0")}`, course, number, name, par, tee, cup,
  shortcutHint: hint, pieces,
});
const base = (extra: Piece[], x = 5, z = 9) => [floor(-x, -z, x, z), ...boundary(x, z), ...extra];

// 1 — a forgiving opening with a visible direct line through the saloon.
function welcome(): HoleDef {
  const tee: Vec3 = [0, 0, 7.2], cup: Vec3 = [3.2, 0, -7];
  const cut = plank([-0.1, 0, 5.8], [2.2, 0, -5.4], 0.78);
  return lane("The Welcome Mat", 1, tee, cup, [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 2.5], [1.0, 2.5]), ...wall([1.0, 2.5], [1.0, -1.8]),
    ...wall([1.0, -1.8], [4.8, -1.8], { cut: [cut] }),
    cut, barrel(-2.5, 0.6), barrel(-2.5, -1.1), cactus(3.3, 1.2),
    spinner(-1.2, -4.4, 1.25, 1.1), sign(0, 8.1, "DUSTY GULCH"),
    arch(3.7, -7.5, Math.PI / 2),
  ], "Slip through the saloon's open side door on the diagonal.");
}

// 2 — a broad slalom, with a narrow lane behind the bar.
function tipsySaloon(): HoleDef {
  const cut = plank([-3.8, 0, 6.2], [3.7, 0, -6.4], 0.62);
  return lane("The Tipsy Saloon", 2, [0, 0, 7.2], [0, 0, -7.2], [
    ...base([cut, barrel(-2.8, 3), barrel(2.8, 3), barrel(-2.8, -0.5), barrel(2.8, -0.5),
      barrel(-2.8, -4), barrel(2.8, -4), bumper(0, 0.8, 0, 0.65),
      ...wall([-4.9, -6], [-1.1, -6]), ...wall([1.1, -6], [4.9, -6])]),
    sign(-3.6, 8.1, "THE SALOON"),
  ], "A narrow polished-bar lane cuts between the barrels.");
}

// 3 — L-shaped stable yard, with a jump over the pen.
function greatEscape(): HoleDef {
  const jump = ramp([-1.0, 0, 3.5], [2.5, 0.65, -2.8], 1.65);
  return lane("The Great Escape", 3, [-2.8, 0, 7.2], [2.8, 0, -7], [
    floor(-5, -9, 5, 9), ...boundary(),
    ...wall([-1.2, 5.5], [-1.2, -1.5]), ...wall([-1.2, -1.5], [4.8, -1.5]),
    ...wall([-4.8, 2], [-2.5, 2]), ...wall([-2.5, 2], [-2.5, -5]),
    jump, barrel(-3.7, 4.2), barrel(3.7, 4.2), cactus(3.8, -4.4),
    spinner(0.5, -5.1, 1.0, -1.25), sign(-3.7, 8, "STABLE YARD"),
  ], "Launch over the horse pen and land on the lower green.");
}

// 4 — cactus slalom with a clear, narrow threading line.
function pricklyBusiness(): HoleDef {
  const cut = plank([-3.7, 0, 6.3], [3.6, 0, -6.2], 0.58);
  return lane("Prickly Business", 4, [-3.7, 0, 7.2], [3.6, 0, -7.2], [
    ...base([cactus(-2.3, 4.0), cactus(0.1, 2.0), cactus(2.5, 0.1),
      cactus(-1.8, -2.0), cactus(0.5, -4.3), cactus(3.5, -5.1),
      rock(-3.8, -5.5), tumbleweed([-4, 0, 0.4], [4, 0, -0.8], 5.2, 0.1, 0.8), cut]),
    sign(-3.7, 8.1, "CACTUS CANYON"),
  ], "Thread the single-plank shortcut through the cactus garden.");
}

// 5 — a properly connected suspension bridge with a wide safe deck and a risky jump.
function wobblyCrossing(): HoleDef {
  const bridge = plank([-1.15, 0, 3.8], [1.15, 0, -3.8], 2.45);
  const jump = ramp([-1.65, 0, 1.65], [1.65, 1.6, -1.65], 0.95);
  return lane("The Wobbly Crossing", 5, [-3.2, 0, 7.1], [3.2, 0, -7.1], [
    floor(-5, -9, -0.95, 9),
    floor(0.95, -9, 5, 9),
    floor(-1.15, -3.8, 1.15, 3.8),
    ...wall([-5, 9], [-5, -9]),
    ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-0.95, 9]),
    ...wall([0.95, 9], [5, 9]),
    ...wall([-5, -9], [5, -9]),
    // Low kerbs guide the ball onto the bridge without blocking its entrance.
    ...wall([-0.95, 5.0], [-0.95, 4.1], { height: 0.25 }),
    ...wall([0.95, -4.1], [0.95, -5.0], { height: 0.25 }),
    bridge,
    jump,
    rock(-3.8, 1.4, 0, 0.38),
    rock(3.8, -1.4, 0, 0.38),
    spinner(0, 0, 0.95, 0.8, 3, 0.08),
    sign(-3.6, 8.1, "SKYBRIDGE"),
  ], "Take the wide bridge around the sweeper, or launch over it on the raised neon kicker.");
}

// 6 — waterfall dogleg and cave tunnel.
function lastChanceWaterfall(): HoleDef {
  const entrance: Vec3 = [-3.5, 0, 1.5], exit: Vec3 = [2.8, 0, -5.8];
  const tunnel = mineShaft(entrance, [0, -1], exit, [3.5, 0, -7.2], 0.82);
  return lane("The Last Chance Waterfall", 6, [-3.5, 0, 7.2], [3.5, 0, -7.2], [
    floor(-5, -9, 5, 9), ...boundary(),
    ...wall([-1.0, 9], [-1.0, 1.5]), ...wall([-1.0, 1.5], [4.8, 1.5]),
    ...wall([-4.8, -2.8], [0.9, -2.8]), ...wall([0.9, -2.8], [0.9, -9]),
    tunnel, rock(-2.5, -0.5), rock(2.8, 3.4), cactus(-3.8, -5.6),
    sign(0, 8.1, "WATERFALL CAVE"),
  ], "Find the cave mouth behind the waterfall for a direct tunnel to the green.");
}

// 7 — mine shaft drop with a long safe switchback and a narrow chute.
function mineShaftHole(): HoleDef {
  const chute = plank([-3.8, 0, 6.2], [3.8, 0, -5.8], 0.62);
  return lane("The Mine Shaft", 7, [-3.8, 0, 7.2], [3.7, 0, -7.2], [
    ...base([chute, ...wall([-1.5, 6], [-1.5, -2], { cut: [chute] }), ...wall([-1.5, -2], [4.8, -2]),
      ...wall([-4.8, 1], [-2.5, 1]), ...wall([-2.5, 1], [-2.5, -6]),
      minecart([-3.7, 0, -0.8], [3.6, 0, -0.8], 4.4),
      barrel(2.8, 4.1), rock(-3.4, -4.8)]),
    sign(-3.7, 8.1, "GOLD RUSH MINE"),
  ], "Take the narrow timber chute straight to the lower level.");
}

// 8 — gold sorting floor with a hidden tunnel through the rock.
function foolsGold(): HoleDef {
  const tunnel = mineShaft([-3.4, 0, 0.8], [1, 0], [3.5, 0, -4.5], [3.5, 0, -7.2], 0.78);
  return lane("Fool's Gold", 8, [0, 0, 7.2], [0, 0, -7.2], [
    ...base([rock(-2.5, 1.8), rock(2.5, 1.8), rock(-2.5, -2.1), rock(2.5, -2.1),
      barrel(0, 3.5), barrel(0, -4.3), spinner(0, -0.1, 2.0, 1.05), tunnel,
      sign(3.6, 8.1, "FOOL'S GOLD")]),
  ], "A concealed mine tunnel bypasses the sorting wheel.");
}

// 9 — conveyor / ride-cart transfer across the pit.
function goldRushExpress(): HoleDef {
  const ride = rideCart([-2.5, 0, 1.2], [2.7, 0, -2.2], [0, -1], 2.5, 1.1);
  const jump = ramp([-2.8, 0, 3.1], [2.7, 0, -2.2], 1.05);
  return lane("The Gold Rush Express", 9, [-2.8, 0, 7.2], [2.7, 0, -7.2], [
    floor(-5, 1.2, -1.5, 9), floor(1.5, -9, 5, -2.2),
    ...wall([-5, 9], [-5, -9]), ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-1.5, 9]), ...wall([-5, 1.2], [-5, 9]),
    ...wall([1.5, -2.2], [5, -2.2]), ...wall([5, -2.2], [5, -9]),
    ...wall([-5, -9], [5, -9]), ride, jump,
    barrel(-3.8, 4.5), sign(-3.7, 8.1, "ORE PROCESSING"),
  ], "Skip the cart transfer with a clean jump onto the far platform.");
}

// 10 — wanted posters and sheriff's office bank shot.
function wantedMan(): HoleDef {
  const cut = plank([-3.7, 0, 5.8], [3.6, 0, -5.7], 0.65);
  return lane("The Wanted Man", 10, [-3.7, 0, 7.2], [3.6, 0, -7.2], [
    ...base([cut, ...wall([-1.2, 6], [-1.2, -1], { cut: [cut] }), ...wall([-1.2, -1], [4.8, -1], { cut: [cut] }),
      ...wall([-4.8, 2], [-2.5, 2]), ...wall([-2.5, 2], [-2.5, -6]),
      barrel(2.5, 3.8), barrel(2.5, -4.2), spinner(0, -5.2, 1.1, -1.4)]),
    sign(-3.7, 8.1, "SHERIFF'S OFFICE"),
  ], "Shoot through the office window on the straight diagonal.");
}

// 11 — cannon launch, with a predictable perimeter route.
function banditAmbush(): HoleDef {
  const cannon = ramp([-2.5, 0, 2.5], [2.5, 1.0, -3.5], 1.35);
  return lane("The Bandit's Ambush", 11, [-3.5, 0, 7.2], [3.5, 0, -7.2], [
    ...base([cannon, bumper(-2.6, 1.8), bumper(2.6, 1.8), barrel(-2.6, -2.4),
      barrel(2.6, -2.4), rock(0, -5.1), cactus(-4, -4.5)]),
    sign(3.7, 8.1, "BANDIT CAMP"),
  ], "Use the cannon ramp to fly over the bandits' barricades.");
}

// 12 — jail cell zig-zag and a narrow wall opening.
function jailbreak(): HoleDef {
  const cut = plank([-3.5, 0, 6.0], [3.5, 0, -6.0], 0.58);
  return lane("The Jailbreak", 12, [-3.5, 0, 7.2], [3.5, 0, -7.2], [
    ...base([cut, ...wall([-1.5, 6], [-1.5, -2], { cut: [cut] }), ...wall([-1.5, -2], [4.8, -2], { cut: [cut] }),
      ...wall([-4.8, 2], [-2.6, 2]), ...wall([-2.6, 2], [-2.6, -6]),
      barrel(2.5, 4.0), barrel(-3.5, -4.2), spinner(0, -4.8, 1.1, 1.2)]),
    sign(-3.7, 8.1, "JAIL — NO ESCAPE"),
  ], "Escape through the narrow gap in the cell wall.");
}

// 13 — circus rings: three offset gates and a high-risk direct line.
function ringmaster(): HoleDef {
  const cut = plank([-3.5, 0, 6.0], [3.5, 0, -6.0], 0.58);
  return lane("The Ringmaster's Challenge", 13, [-3.5, 0, 7.2], [3.5, 0, -7.2], [
    ...base([cut, bumper(-2.2, 3.2, 0, 0.48), bumper(2.2, 0.2, 0, 0.48),
      bumper(-2.2, -3.0, 0, 0.48), spinner(0, 1.4, 1.35, 1.3),
      barrel(3.8, 4.5), barrel(-3.8, -5.2)]),
    sign(0, 8.1, "THE BIG TOP"),
  ], "Thread the elevated centre ring instead of weaving through the gates.");
}

// 14 — Ferris wheel transfer using ride-cart; direct centre route is risky.
function ferrisWheel(): HoleDef {
  const ride = rideCart([0, 0, 2.2], [0, 0, -3.0], [0, -1], 3.0, 1.3);
  const cut = plank([-0.55, 0, 5.8], [0.55, 0, -5.6], 0.58);
  return lane("The Ferris Wheel", 14, [0, 0, 7.2], [0, 0, -7.2], [
    ...base([ride, cut, spinner(0, -0.5, 2.1, 0.85, 6),
      bumper(-3.1, 0, 0, 0.55), bumper(3.1, 0, 0, 0.55),
      barrel(-3.7, -5.2), barrel(3.7, 5.2)]),
    sign(-3.7, 8.1, "MIDWAY"),
  ], "A very narrow centre line slips through the Ferris wheel supports.");
}

// 15 — bumper-car arena, with perimeter protected route.
function bumperBoulevard(): HoleDef {
  const cut = plank([-4.0, 0, 6.0], [4.0, 0, -6.0], 0.62);
  return lane("Bumper Ball Boulevard", 15, [-4.0, 0, 7.2], [4.0, 0, -7.2], [
    ...base([cut, bumper(-2.2, 3.0), bumper(2.2, 2.0), bumper(-2.2, -1.0),
      bumper(2.2, -2.0), bumper(0, -4.5), spinner(0, 0.5, 1.4, -1.2)]),
    sign(0, 8.1, "BUMPER BALLS"),
  ], "Go straight through the bumper arena before the cars deflect you.");
}

// 16 — railway station: moving carriage and a roofline shortcut.
function allAboard(): HoleDef {
  const cart = minecart([-3.6, 0, -0.4], [3.6, 0, -0.4], 5.5);
  const cut = plank([-3.8, 0, 5.8], [3.8, 0, -5.8], 0.7);
  return lane("All Aboard!", 16, [-3.8, 0, 7.2], [3.8, 0, -7.2], [
    ...base([cart, cut, ...wall([-4.8, 2], [-1.0, 2]), ...wall([1.0, 2], [4.8, 2]),
      barrel(-3.6, 4.4), barrel(3.6, 4.4), spinner(0, -4.8, 1.2, 1.0)]),
    sign(-3.7, 8.1, "LAST TRAIN"),
  ], "Ride the carriage roofline via the direct plank.");
}

// 17 — trestle over a canyon: safe switchbacks, spectacular jump.
function trestle(): HoleDef {
  const jump = ramp([-0.4, 0, 3.1], [0.4, 0.35, -3.1], 1.3);
  const bridge = plank([-2.2, 0, 5.5], [2.2, 0, -5.5], 0.9);
  return lane("The Trestle of Terror", 17, [-2.8, 0, 7.2], [2.8, 0, -7.2], [
    floor(-5, 3, -1.4, 9), floor(1.4, -9, 5, -3), floor(-5, -0.5, -1.4, 0.5),
    floor(1.4, -0.5, 5, 0.5), ...wall([-5, 9], [-5, -9]), ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-1.4, 9]), ...wall([1.4, 3], [5, 3]),
    ...wall([-1.4, 9], [-1.4, 3]), ...wall([1.4, 3], [1.4, -9]),
    ...wall([-5, -9], [5, -9]), bridge, jump,
    rock(-3.4, 1.0), rock(3.4, -1.2), sign(0, 8.1, "HIGH TRESTLE"),
  ], "The central kicker clears the ravine if you judge the power.");
}

// 18 — finale combines a dogleg, moving train and two-stage launch.
function sunsetShowdown(): HoleDef {
  const kick1 = ramp([-2.6, 0, 4.0], [-0.8, 0.45, 1.0], 1.5);
  const kick2 = ramp([0.2, 0, -1.8], [2.4, 0.55, -5.2], 1.45);
  const cut = plank([-3.7, 0, 6.0], [3.7, 0, -6.0], 0.72);
  return lane("Sunset Showdown", 18, [-3.7, 0, 7.2], [3.5, 0, -7.2], [
    ...base([kick1, kick2, cut, minecart([-3.6, 0, -0.2], [3.6, 0, -0.2], 5.8),
      cactus(-3.7, -4.8), barrel(3.7, 4.5), spinner(0, -5.8, 1.1, -1.1)]),
    sign(0, 8.1, "SUNSET SHOWDOWN"),
    arch(3.7, -7.5, Math.PI / 2, 1.25),
  ], "The long diagonal plank is the one-shot shortcut — commit to the line.");
}

export const WILD_WEST: HoleDef[] = [
  welcome(), tipsySaloon(), greatEscape(),
  pricklyBusiness(), wobblyCrossing(), lastChanceWaterfall(),
  mineShaftHole(), foolsGold(), goldRushExpress(),
  wantedMan(), banditAmbush(), jailbreak(),
  ringmaster(), ferrisWheel(), bumperBoulevard(),
  allAboard(), trestle(), sunsetShowdown(),
];
