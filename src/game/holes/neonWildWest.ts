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

// 10 — Sheriff's Switchback: a proper dogleg with two bank-shot corners.
function wantedMan(): HoleDef {
  return lane("Sheriff's Switchback", 10, [-3.8, 0, 7.2], [3.7, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 3.2], [1.6, 3.2]),
    ...wall([1.6, 3.2], [1.6, -2.0]),
    ...wall([-1.5, -2.0], [4.8, -2.0]),
    ...wall([-1.5, -2.0], [-1.5, -6.2]),
    ...wall([-4.8, 1.0], [-2.8, 1.0]),
    ...wall([-2.8, 1.0], [-2.8, -4.4]),
    barrel(3.0, 5.1), barrel(-3.7, -5.6),
    bumper(0.2, -4.4, 0, 0.55),
    sign(-3.7, 8.1, "SHERIFF'S OFFICE"),
  ], "Use the right-hand bank to turn the first corner, then feed the ball down the long alley.");
}

// 11 — Bandit Cannon: a split-level launch across a genuine gap.
function banditAmbush(): HoleDef {
  const launch = ramp([-2.7, 0, 3.5], [-0.2, 1.0, 0.2], 1.8);
  const landing = ramp([0.4, 0.72, -0.6], [3.1, 0, -3.8], 2.0);
  return lane("The Bandit's Cannon", 11, [-3.4, 0, 7.2], [3.5, 0, -7.2], [
    floor(-5, 1.4, -1.0, 9),
    floor(1.0, -9, 5, -3.8),
    floor(-1.0, -3.8, 1.0, 1.4),
    ...wall([-5, 9], [-5, -9]), ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-1.0, 9]), ...wall([1.0, 9], [5, 9]),
    ...wall([-5, -9], [5, -9]),
    launch, landing,
    ...wall([-1.0, 1.4], [-1.0, -3.8], { height: 0.3 }),
    ...wall([1.0, 1.4], [1.0, -3.8], { height: 0.3 }),
    bumper(-3.8, 4.7), bumper(-2.0, 5.8),
    rock(3.9, -5.7),
    sign(3.7, 8.1, "BANDIT CANNON"),
  ], "Build speed up the cannon ramp and carry it across the broken canyon. The side ledge is safer but longer.");
}

// 12 — Jailbreak: three cell bays force a deliberate left-right-left route.
function jailbreak(): HoleDef {
  return lane("The Jailbreak", 12, [0, 0, 7.2], [0, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-1.6, 6.1], [-1.6, 2.0]),
    ...wall([1.6, 4.0], [1.6, -0.4]),
    ...wall([-1.6, 1.2], [-1.6, -3.2]),
    ...wall([1.6, -2.0], [1.6, -6.1]),
    ...wall([-4.8, 4.0], [-2.8, 4.0]),
    ...wall([2.8, 1.2], [4.8, 1.2]),
    ...wall([-4.8, -2.0], [-2.8, -2.0]),
    ...wall([2.8, -5.0], [4.8, -5.0]),
    barrel(-3.1, 6.0), barrel(3.1, -0.6), barrel(-3.1, -6.2),
    spinner(0, -4.5, 1.0, 1.35, 3),
    sign(-3.7, 8.1, "CELL BLOCK 12"),
  ], "Thread each cell doorway in sequence; the centre openings alternate sides.");
}

// 13 — Big Top: concentric rings and a central moving gate, no diagonal plank.
function ringmaster(): HoleDef {
  return lane("The Ringmaster's Challenge", 13, [0, 0, 7.2], [0, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 4.8], [-1.8, 4.8]),
    ...wall([1.8, 4.8], [4.8, 4.8]),
    ...wall([-3.2, 1.8], [-0.9, 1.8]),
    ...wall([0.9, 1.8], [3.2, 1.8]),
    ...wall([-4.8, -1.6], [-1.8, -1.6]),
    ...wall([1.8, -1.6], [4.8, -1.6]),
    bumper(-2.8, 3.2, 0, 0.58), bumper(2.8, 3.2, 0, 0.58),
    bumper(-2.8, -3.4, 0, 0.58), bumper(2.8, -3.4, 0, 0.58),
    spinner(0, 0, 1.85, 1.15, 5),
    sign(0, 8.1, "THE BIG TOP"),
  ], "Pick a gate, wait for the rotating centre arms, and use the gaps in the circus rings.");
}

// 14 — Ferris Wheel: a spiral approach around the wheel hub and spokes.
function ferrisWheel(): HoleDef {
  const bridge = plank([-3.5, 0, 5.2], [3.5, 0, -5.0], 0.9);
  return lane("The Ferris Wheel", 14, [-3.8, 0, 7.2], [3.7, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 4.5], [-2.0, 4.5]),
    ...wall([-2.0, 4.5], [-2.0, -0.5]),
    ...wall([-2.0, -0.5], [2.2, -0.5]),
    ...wall([2.2, -0.5], [2.2, -5.8]),
    ...wall([-2.2, 2.5], [0.3, 2.5]),
    ...wall([0.3, 2.5], [0.3, 6.4]),
    bumper(-3.2, -3.2, 0, 0.7), bumper(3.1, 2.8, 0, 0.7),
    spinner(0, -2.5, 1.65, -0.9, 6),
    bridge,
    sign(-3.7, 8.1, "MIDWAY WHEEL"),
  ], "Follow the outer spiral for control, or risk the narrow illuminated spoke across the hub.");
}

// 15 — Bumper Ball Boulevard: broad arena with moving hazards and banked pockets.
function bumperBoulevard(): HoleDef {
  return lane("Bumper Ball Boulevard", 15, [0, 0, 7.2], [0, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 5.8], [-2.0, 5.8]),
    ...wall([2.0, 5.8], [4.8, 5.8]),
    ...wall([-4.8, -5.8], [-2.0, -5.8]),
    ...wall([2.0, -5.8], [4.8, -5.8]),
    bumper(-2.4, 3.4, 0, 0.72), bumper(2.4, 3.4, 0, 0.72),
    bumper(-2.4, -3.4, 0, 0.72), bumper(2.4, -3.4, 0, 0.72),
    bumper(0, 0, 0, 0.8),
    tumbleweed([-3.6, 0, 0.2], [3.6, 0, 0.2], 4.4, 0.2, 0.9),
    spinner(0, -5.0, 1.15, 1.1, 4),
    sign(0, 8.1, "BUMPER BALLS"),
  ], "Bank off the side cushions to skirt the central bumper and moving ball.");
}

// 16 — Last Train: switchback platform, with a moving carriage crossing the track.
function allAboard(): HoleDef {
  const cart = minecart([-3.2, 0, -0.2], [3.2, 0, -0.2], 4.8, 0.25);
  return lane("All Aboard!", 16, [-3.8, 0, 7.2], [3.8, 0, -7.2], [
    floor(-5, 3.0, -1.2, 9),
    floor(1.2, -9, 5, -3.0),
    floor(-1.2, -3.0, 1.2, 3.0),
    ...wall([-5, 9], [-5, -9]), ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-1.2, 9]), ...wall([1.2, 9], [5, 9]),
    ...wall([-1.2, 3.0], [-1.2, -3.0]),
    ...wall([1.2, -3.0], [1.2, 3.0]),
    ...wall([-5, -9], [5, -9]),
    cart,
    ...wall([-5, 3.0], [-2.5, 3.0]),
    ...wall([2.5, -3.0], [5, -3.0]),
    barrel(-3.8, 5.0), barrel(3.8, -5.0),
    sign(-3.7, 8.1, "LAST TRAIN"),
  ], "Take the switchback station platforms and time your crossing behind the moving locomotive.");
}

// 17 — Trestle of Terror: separate high ledges connected by a narrow, rising trestle.
function trestle(): HoleDef {
  const bridge = ramp([-1.1, 0, 3.0], [1.1, 0.85, -3.0], 1.25);
  return lane("The Trestle of Terror", 17, [-3.6, 0, 7.2], [3.6, 0, -7.2], [
    floor(-5, 2.8, -1.1, 9),
    floor(1.1, -9, 5, -2.8),
    floor(-5, -0.5, -1.1, 2.8),
    floor(1.1, -2.8, 5, 0.5),
    ...wall([-5, 9], [-5, -9]), ...wall([5, 9], [5, -9]),
    ...wall([-5, 9], [-1.1, 9]), ...wall([1.1, 9], [5, 9]),
    ...wall([-5, -9], [5, -9]),
    ...wall([-1.1, 2.8], [-1.1, -0.5]),
    ...wall([1.1, 0.5], [1.1, -2.8]),
    bridge,
    rock(-3.7, 1.1), rock(3.7, -1.1),
    sign(0, 8.1, "HIGH TRESTLE"),
  ], "Cross the narrow rising trestle, or use the two lower ledges to line up a careful approach.");
}

// 18 — Sunset Showdown: a final S-bend with a pair of timed hazards.
function sunsetShowdown(): HoleDef {
  return lane("Sunset Showdown", 18, [-3.8, 0, 7.2], [3.8, 0, -7.2], [
    floor(-4.8, -9, 4.8, 9), ...boundary(4.8, 9),
    ...wall([-4.8, 4.8], [0.8, 4.8]),
    ...wall([0.8, 4.8], [0.8, 1.0]),
    ...wall([-0.8, 1.0], [4.8, 1.0]),
    ...wall([-0.8, 1.0], [-0.8, -3.0]),
    ...wall([-4.8, -3.0], [1.0, -3.0]),
    ...wall([1.0, -3.0], [1.0, -6.0]),
    bumper(-3.4, 5.9, 0, 0.55), bumper(3.4, -4.8, 0, 0.55),
    spinner(0.2, 2.9, 1.0, 1.4, 3),
    minecart([-3.6, 0, -4.8], [3.6, 0, -4.8], 4.2),
    sign(0, 8.1, "SUNSET SHOWDOWN"),
    arch(3.7, -7.5, Math.PI / 2, 1.25),
  ], "Master the final S-bend, then time the last straight past the moving train.");
}

export const WILD_WEST: HoleDef[] = [
  welcome(), tipsySaloon(), greatEscape(),
  pricklyBusiness(), wobblyCrossing(), lastChanceWaterfall(),
  mineShaftHole(), foolsGold(), goldRushExpress(),
  wantedMan(), banditAmbush(), jailbreak(),
  ringmaster(), ferrisWheel(), bumperBoulevard(),
  allAboard(), trestle(), sunsetShowdown(),
];
