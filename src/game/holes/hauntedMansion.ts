// Haunted Mansion — eighteen hand-built holes with a rising difficulty curve.
// The course uses the shared deterministic physics pieces: floors, strips,
// walls, posts, spinners, movers and tunnels. Decorative props are non-colliding.
import type { HoleDef, Piece, Vec3 } from "./types";
import { floor, wall, walls, ramp, rampWalls, plank, spinner, minecart, mineShaft, sign } from "./build";

const course = "haunted-mansion" as const;
const felt = (x1: number, z1: number, x2: number, z2: number, color = "#586b58", y = 0) => ({
  ...floor(x1, z1, x2, z2, y), color,
});
const stone = (x: number, z: number, scale = 1): Piece => ({
  kind: "decor", item: "tombstone", at: [x, -1.2, z], scale,
});
const ghost = (x: number, z: number, scale = 1): Piece => ({
  kind: "decor", item: "ghost", at: [x, -1.2, z], scale,
});
const tree = (x: number, z: number, scale = 1): Piece => ({
  kind: "decor", item: "dead-tree", at: [x, -1.2, z], scale,
});
const coffin = (x: number, z: number, rotation = 0): Piece => ({
  kind: "decor", item: "coffin", at: [x, -1.2, z], rotation,
});
const border = (x1: number, z1: number, x2: number, z2: number) =>
  walls([[x1, z1], [x2, z1], [x2, z2], [x1, z2]], { closed: true });
const hole = (
  number: number, name: string, par: number, tee: Vec3, cup: Vec3,
  pieces: Piece[], shortcutHint: string, teeAim?: Vec3,
): HoleDef => ({
  id: `hm-${String(number).padStart(2, "0")}`, course, number, name, par, tee, cup,
  pieces, shortcutHint, teeAim, noScenery: true,
});

// 1 — A welcoming straight putt, with a simple moving gate to teach timing.
function candlelitHall(): HoleDef {
  return hole(1, "Candlelit Hall", 2, [0, 0, 8.5], [0, 0, -8.5], [
    felt(-2.8, -10, 2.8, 10, "#53664f"), ...border(-2.8, -10, 2.8, 10),
    { kind: "mover", from: [-1.9, 0, 2], to: [1.9, 0, 2], period: 4.2, size: [0.45, 0.9, 0.65] },
    { kind: "mover", from: [1.9, 0, -3.5], to: [-1.9, 0, -3.5], period: 3.4, phase: 0.45, size: [0.45, 0.9, 0.65] },
    stone(-4.1, 7, 1.1), stone(4.1, 2, 1), ghost(3.8, -6, 0.8),
    coffin(-4.1, -7, 0.3),
  ], "Slip between the two sliding doors");
}

// 2 — An L-shaped corridor; bank off the inside corner or take the longer dogleg.
function CoffinCorner(): HoleDef {
  const a = plank([1.7, 0, 7.2], [7.2, 0, 1.7], 0.85);
  return hole(2, "Coffin Corner", 3, [-0.8, 0, 8.5], [8, 0, -0.8], [
    felt(-3, 1, 3, 10, "#5b7056"), felt(0, -3, 10, 3, "#53664f"),
    a,
    ...wall([-3, 1], [-3, 10]), ...wall([-3, 10], [3, 10]),
    ...wall([3, 10], [3, 1], { cut: [a] }),
    ...wall([3, 1], [10, 1]), ...wall([10, 1], [10, -3]),
    ...wall([10, -3], [0, -3]), ...wall([0, -3], [0, 1], { cut: [a] }),
    stone(-1.8, 3), stone(1.9, 7), coffin(7.8, 2.1, Math.PI / 2),
    ghost(5.5, -1.8, 0.7),
  ], "A narrow coffin lid bridges the inside corner");
}

// 3 — Open graveyard, with a slalom of headstones and a direct threading line.
function GraveyardSlalom(): HoleDef {
  return hole(3, "Graveyard Slalom", 3, [-3.5, 0, 7.5], [3.5, 0, -7.5], [
    felt(-5, -9, 5, 9, "#65734d"), ...border(-5, -9, 5, 9),
    ...[[-2, 4], [1.2, 2], [-1.2, -1], [2, -4], [-1, -6]].map(([x, z]) => ({
      kind: "post" as const, at: [x, 0, z] as Vec3, radius: 0.38, height: 0.7, style: "barrel" as const,
    })),
    stone(-4.2, 5, 0.9), stone(4.1, 4, 1.2), stone(-4.1, -4, 1.1), tree(4.3, -6, 1.1),
    ghost(0, 0, 0.9),
  ], "Thread the single straight gap through the headstones");
}

// 4 — Climb the chapel ramp; the narrow stair rail is a high-risk ace line.
function ChapelSteps(): HoleDef {
  const safe = ramp([-1.5, 0, 1.5], [-4.5, 1.1, -4], 2.2);
  const ace = plank([0, 0, 2.5], [0, 1.1, -4.4], 0.72);
  return hole(4, "Chapel Steps", 3, [0, 0, 8.5], [0, 1.1, -7], [
    felt(-2.2, 1, 2.2, 10, "#596b58"), felt(-6, -9, 2.2, -3.8, "#596b58", 1.1),
    safe, ace,
    ...wall([-2.2, 1], [-2.2, 10]), ...wall([-2.2, 10], [2.2, 10]),
    ...wall([2.2, 10], [2.2, 1]), ...wall([-2.2, 1], [-2.2, -3.8], { cut: [safe, ace] }),
    ...walls([[-6, -3.8], [-6, -9], [-2.4, -9], [-2.4, -3.8]], { y: 1.1 }),
    ...rampWalls(safe), stone(-5.1, -7.5, 1.3), ghost(1.5, 5),
    coffin(2.7, 0.1, 0.2),
  ], "Take the steep coffin-plank staircase straight to the upper green");
}

// 5 — Mirror maze: staggered partitions create three possible routes.
function MirrorMaze(): HoleDef {
  return hole(5, "Mirror Maze", 4, [0, 0, 9], [0, 0, -9], [
    felt(-5, -11, 5, 11, "#4d655e"), ...border(-5, -11, 5, 11),
    ...wall([-5, 5], [2.1, 5]), ...wall([-2.1, 1], [5, 1]),
    ...wall([-5, -3], [2.1, -3]), ...wall([-2.1, -7], [5, -7]),
    ...wall([-1.8, 5], [-1.8, 3]), ...wall([1.8, 1], [1.8, -1]),
    ...wall([-1.8, -3], [-1.8, -5]),
    stone(-4, 8, 0.8), stone(4, 3, 0.8), stone(-4, -5, 0.9), stone(4, -9, 0.9),
    ghost(3.7, -1, 0.7),
  ], "A barely visible straight lane cuts through the mirror partitions");
}

// 6 — Ballroom with a rotating chandelier represented by a low sweeping spinner.
function TheGrandBallroom(): HoleDef {
  return hole(6, "The Grand Ballroom", 3, [-4, 0, 7], [4, 0, -7], [
    felt(-6, -9, 6, 9, "#665c70"), ...border(-6, -9, 6, 9),
    spinner(0, 0, 3.1, 0.85, 6),
    spinner(-3.5, -4.5, 1.1, -1.4, 3),
    stone(-5, 6, 0.8), stone(5, 6, 0.8), ghost(0, 6, 0.9),
    coffin(-4.5, -7, 0.6), coffin(4.8, -7, -0.5),
  ], "Bank around the ballroom's outer edge while the chandelier sweeps");
}

// 7 — A crypt tunnel carries the ball from the entrance to the far side.
function TheFamilyCrypt(): HoleDef {
  const entrancePlank = plank([-4, 0, 7], [-0.8, 0, 5.6], 0.85);
  const exitPlank = plank([0.8, 0, -5.6], [4, 0, -7], 0.85);
  return hole(7, "The Family Crypt", 3, [-4, 0, 7], [4, 0, -7], [
    felt(-6, -9, -2, 9, "#52665b"), felt(2, -9, 6, 9, "#52665b"),
    felt(-2, -9, 2, -5, "#52665b"), felt(-2, 5, 2, 9, "#52665b"),
    ...wall([-6, 9], [-6, -9]), ...wall([-6, 9], [-2, 9]),
    ...wall([-2, 9], [-2, 5], { cut: [entrancePlank] }), ...wall([-2, -5], [-2, -9]),
    ...wall([-2, -9], [6, -9]), ...wall([6, -9], [6, 9]),
    ...wall([6, 9], [2, 9]), ...wall([2, 9], [2, 5]),
    ...wall([2, -5], [2, -9], { cut: [exitPlank] }),
    entrancePlank, exitPlank,
    { kind: "tunnel", entrance: [-0.8, 0, 5.6], entranceDir: [0.916, -0.401], exit: [0.8, 0, -5.6], exitDir: [0.916, -0.401], speedFactor: 0.82 },
    stone(-4.9, 6, 1.2), stone(4.8, -6, 1.2), ghost(0, 7.2, 0.8),
  ], "Find the crypt entrance: it spits you out beside the cup");
}

// 8 — A long bridge over the moat, with a safe winding route around the edge.
function TheMoatBridge(): HoleDef {
  const bridge = plank([-3.5, 0, 7], [3.5, 0, -7], 0.9);
  return hole(8, "The Moat Bridge", 3, [-4, 0, 8], [4, 0, -8], [
    felt(-6, 3, -2, 10, "#53664f"), felt(2, -10, 6, -3, "#53664f"),
    felt(-2, -10, 2, -6, "#53664f"), felt(-2, 6, 2, 10, "#53664f"),
    bridge,
    ...wall([-6, 10], [-6, 3]), ...wall([-6, 10], [-2, 10]),
    ...wall([-2, 10], [-2, 6], { cut: [bridge] }),
    ...wall([2, 10], [2, 6], { cut: [bridge] }), ...wall([2, 10], [6, 10]),
    ...wall([6, 10], [6, -10]), ...wall([6, -10], [2, -10]),
    ...wall([-6, 3], [-6, -10]), ...wall([-6, -10], [-2, -10]),
    ...wall([-2, -10], [-2, -6], { cut: [bridge] }), ...wall([2, -6], [2, -10], { cut: [bridge] }),
    { kind: "decor", item: "water", at: [0, -1.18, 0], size: [8, 25], rotation: 0.1 },
    ghost(-4.5, -5, 1), stone(4.5, 6, 1),
  ], "The narrow bridge crosses the moat in one shot");
}

// 9 — A short but exacting shot through the organ pipes.
function OrganPipes(): HoleDef {
  return hole(9, "The Organ Pipes", 2, [0, 0, 8], [0, 0, -8], [
    felt(-3.2, -10, 3.2, 10, "#65566c"), ...border(-3.2, -10, 3.2, 10),
    ...[-6, -3, 0, 3, 6].map((z, i) => ({
      kind: "post" as const, at: [i % 2 ? 1.45 : -1.45, 0, z] as Vec3,
      radius: 0.42, height: 2.2, style: "post" as const,
    })),
    stone(-4.5, 5, 0.8), stone(4.5, -5, 0.8),
    ghost(0, 1, 0.7),
  ], "A dead-straight putt threads all five organ pipes");
}

// 10 — A central rotating staircase: loop around it or take the narrow inner ramp.
function SpiralStaircase(): HoleDef {
  const rampIn = ramp([-4.8, 0, 4], [-1, 0.9, 0], 2.1);
  const rampOut = ramp([1, 0.9, 0], [4.8, 0, -4], 2.1);
  const shortcut = plank([-1.2, 0, 4], [1.2, 0.9, -4], 0.72);
  return hole(10, "Spiral Staircase", 4, [-4.8, 0, 7], [4.8, 0, -7], [
    felt(-6, 2, -2, 9, "#5d685d"), felt(2, -9, 6, -2, "#5d685d"),
    felt(-2, -2, 2, 2, "#5d685d", 0.9),
    rampIn, rampOut, shortcut,
    ...wall([-6, 2], [-6, 9]), ...wall([-6, 9], [-2, 9]),
    ...wall([-2, 9], [-2, 2], { cut: [rampIn, shortcut] }),
    ...wall([2, 2], [2, -2], { cut: [rampOut, shortcut] }),
    ...wall([2, -2], [6, -2]), ...wall([6, -2], [6, -9]),
    ...wall([6, -9], [2, -9]), ...wall([2, -9], [2, -2], { cut: [rampOut] }),
    ...rampWalls(rampIn), ...rampWalls(rampOut),
    spinner(0, 0, 1.3, 1.5, 5, 0.9),
    ghost(0, 0, 1.1), coffin(-5, 4, 0.5), stone(5, -6, 1),
  ], "The inner stair rail is narrow, but it skips the whole spiral");
}

// 11 — Pumpkin patch: staggered pumpkins are obstacles, not just decoration.
function PumpkinPatch(): HoleDef {
  const pumpkins: Piece[] = [];
  const coords: [number, number][] = [[-2, 4], [1, 3], [-1, 0], [2, -2], [-2, -5], [1, -7]];
  coords.forEach(([x, z], i) => pumpkins.push({
    kind: "post", at: [x, 0, z], radius: 0.48, height: 0.8, style: "barrel",
  }));
  return hole(11, "Pumpkin Patch", 3, [-3.8, 0, 8], [3.8, 0, -8], [
    felt(-5, -10, 5, 10, "#687247"), ...border(-5, -10, 5, 10),
    ...pumpkins, stone(-4.3, 6), stone(4.3, 4), tree(-4.3, -6), ghost(4.2, -6),
  ], "A diagonal gap between the pumpkins is just wide enough for the ball");
}

// 12 — Flooded lower crypt; a raised stepping route avoids the water.
function FloodedCrypt(): HoleDef {
  const step1 = plank([-4, 0, 3], [-1.6, 0.55, -1], 1.2);
  const step2 = plank([1.6, 0.55, -1], [4, 0, -5], 1.2);
  return hole(12, "The Flooded Crypt", 4, [-4, 0, 7], [4, 0, -7], [
    felt(-6, 3, -2, 9, "#4d625d"), felt(2, -9, 6, -3, "#4d625d"),
    felt(-2, -3, 2, 1, "#4d625d", 0.55), step1, step2,
    ...wall([-6, 9], [-6, 3]), ...wall([-6, 9], [-2, 9]),
    ...wall([-2, 9], [-2, 3], { cut: [step1] }),
    ...wall([2, 1], [2, -3], { cut: [step2] }), ...wall([2, -3], [6, -3]),
    ...wall([6, -3], [6, -9]), ...wall([6, -9], [2, -9]),
    { kind: "decor", item: "water", at: [0, -1.18, 0], size: [8, 18] },
    ...rampWalls(step1), ...rampWalls(step2),
    stone(-4.8, 6, 1.1), ghost(0, 0, 0.8), coffin(4.8, -6, 0.3),
  ], "The stepping planks cross the flooded floor; miss and take the long way");
}

// 13 — Two sliding coffin-lids create a moving chicane.
function CoffinConveyor(): HoleDef {
  return hole(13, "Coffin Conveyor", 3, [0, 0, 8.5], [0, 0, -8.5], [
    felt(-4, -10, 4, 10, "#596b58"), ...border(-4, -10, 4, 10),
    { kind: "mover", from: [-2.7, 0, 3], to: [2.7, 0, 3], period: 4.8, size: [1.2, 0.5, 1.9] },
    { kind: "mover", from: [2.7, 0, -2.5], to: [-2.7, 0, -2.5], period: 3.8, phase: 0.5, size: [1.2, 0.5, 1.9] },
    spinner(0, -6, 1.4, 1.1, 4),
    coffin(-4.9, 6), stone(4.9, 1), ghost(-4.9, -6, 0.9),
  ], "Wait for both coffin lids to slide apart, then take the centre line");
}

// 14 — Bell tower: spiral round a raised bell platform, or a risky direct ramp.
function BellTower(): HoleDef {
  const direct = ramp([0, 0, 5], [0, 1.4, -4], 1.05);
  const sideA = ramp([-1.5, 0, 4], [-3.5, 0.7, 0], 2);
  const sideB = ramp([-3.5, 0.7, 0], [0, 1.4, -4], 2);
  return hole(14, "The Bell Tower", 4, [0, 0, 8], [0, 1.4, -6], [
    felt(-2, 2, 2, 9, "#5c655b"), felt(-5, -1, -2, 3, "#5c655b", 0.7),
    felt(-2, -8, 2, -4, "#5c655b", 1.4),
    direct, sideA, sideB,
    ...wall([-2, 2], [-2, 9], { cut: [sideA] }), ...wall([-2, 9], [2, 9]), ...wall([2, 9], [2, 2]),
    ...wall([-5, 3], [-5, -1]), ...wall([-5, -1], [-2, -1], { cut: [sideA] }),
    ...wall([-2, -1], [-2, 2], { cut: [sideA] }),
    ...walls([[-2, -4], [-2, -8], [2, -8], [2, -4]], { y: 1.4 }),
    ...rampWalls(direct), ...rampWalls(sideA), ...rampWalls(sideB),
    spinner(0, -6.8, 1.1, 1.7, 4, 1.4),
    ghost(0, -3, 1.1), stone(-4, 1, 1),
  ], "The bell's central ramp is a one-shot climb if you hit it cleanly");
}

// 15 — Catacombs: the surface route bends around pillars; a tunnel is the shortcut.
function Catacombs(): HoleDef {
  return hole(15, "The Catacombs", 3, [-4, 0, 7], [4, 0, -7], [
    felt(-6, 2, -2, 9, "#4c625d"), felt(-6, -9, 6, -2, "#4c625d"),
    felt(2, -2, 6, 9, "#4c625d"),
    ...wall([-6, 9], [-6, -9]), ...wall([-6, 9], [-2, 9]),
    ...wall([-2, 9], [-2, 2]), ...wall([-2, 2], [6, 2]),
    ...wall([6, 2], [6, -9]), ...wall([6, -9], [-6, -9]),
    ...wall([-6, -2], [2, -2]),
    { kind: "tunnel", entrance: [-3.4, 0, -3.2], entranceDir: [1, 0], exit: [3.4, 0, -3.2], exitDir: [1, 0], speedFactor: 0.75 },
    ...[-4.5, 0, 4.5].map((x) => ({ kind: "post" as const, at: [x, 0, 5] as Vec3, radius: 0.38, height: 1.8, style: "post" as const })),
    stone(-4.8, 7), stone(4.8, -7), ghost(0, -4, 0.8),
  ], "A hidden catacomb passage crosses the central wall");
}

// 16 — A graveyard carousel with rotating arms and a tight safe pocket.
function TheGraveyardCarousel(): HoleDef {
  return hole(16, "The Graveyard Carousel", 4, [0, 0, 9], [0, 0, -9], [
    felt(-5, -11, 5, 11, "#65724d"), ...border(-5, -11, 5, 11),
    spinner(0, 0, 3.6, 0.65, 8),
    spinner(0, -6.2, 1.25, -1.5, 4),
    ...[-3.8, 3.8].map((x) => stone(x, 5, 0.9)),
    tree(-4.1, -7, 1.2), ghost(4.2, -7, 0.9), coffin(0, 7, Math.PI / 2),
  ], "A narrow lane runs between two rotating arms on the same beat");
}

// 17 — The portrait gallery: zig-zag around portraits, or use the high-risk plank.
function PortraitGallery(): HoleDef {
  const ace = plank([-3.8, 0, 7], [3.8, 0, -7], 0.78);
  return hole(17, "Portrait Gallery", 3, [-4, 0, 8], [4, 0, -8], [
    felt(-6, 2, -2, 10, "#65596d"), felt(-2, -2, 2, 2, "#65596d"),
    felt(2, -10, 6, -2, "#65596d"), ace,
    ...wall([-6, 10], [-6, 2]), ...wall([-6, 10], [-2, 10]),
    ...wall([-2, 10], [-2, 2], { cut: [ace] }),
    ...wall([-2, 2], [2, 2]), ...wall([2, 2], [2, -2], { cut: [ace] }),
    ...wall([2, -2], [6, -2]), ...wall([6, -2], [6, -10]),
    ...wall([6, -10], [2, -10]), ...wall([2, -10], [2, -2], { cut: [ace] }),
    stone(-5, 8, 0.8), stone(-5, 4, 0.8), stone(5, -4, 0.8), ghost(4.8, -8, 0.8),
    coffin(0, 0, Math.PI / 4),
  ], "The portrait rail is a straight, very narrow line to the cup");
}

// 18 — Grand finale: a multi-level route through the mansion's great hall.
function TheHauntedManor(): HoleDef {
  const first = ramp([0, 0, 8], [0, 0.8, 5], 3.2);
  const bridge = plank([0, 0.8, 5], [0, 1.5, 0], 0.9);
  const last = ramp([0, 1.5, 0], [3.8, 0.8, -4], 2.4);
  const drop = ramp([3.8, 0.8, -4], [3.8, 0, -8], 2.4);
  return hole(18, "The Haunted Manor", 5, [0, 0, 10], [3.8, 0, -10], [
    felt(-4, 5, 4, 11, "#65596d"), felt(-5, -2, 5, 5, "#65596d", 0.8),
    felt(-1, -5, 5, -1, "#65596d", 1.5), felt(1, -5, 6, -1, "#65596d", 0.8), felt(1, -11, 6, -5, "#65596d"),
    first, bridge, last, drop,
    ...wall([-4, 5], [-4, 11]), ...wall([-4, 11], [4, 11]), ...wall([4, 11], [4, 5]),
    ...wall([-5, 5], [-5, -2]), ...wall([-5, -2], [-1, -2], { cut: [first, bridge] }),
    ...wall([-1, -2], [-1, -5]), ...wall([-1, -5], [5, -5], { cut: [last] }),
    ...wall([5, -5], [5, -11]), ...wall([5, -11], [1, -11]),
    ...rampWalls(first), ...rampWalls(bridge), ...rampWalls(last), ...rampWalls(drop),
    spinner(0, 2.2, 1.5, 1.2, 6, 0.8), spinner(3.8, -7, 1.2, -1.3, 4),
    ghost(0, -1.5, 1.2), tree(-6, 8, 1.6), stone(6, -9, 1.4),
    coffin(-5.5, -1, 0.4),
  ], "The narrow elevated bridge skips the great hall's switchbacks");
}

export const HAUNTED_MANSION: HoleDef[] = [
  candlelitHall(), CoffinCorner(), GraveyardSlalom(), ChapelSteps(), MirrorMaze(),
  TheGrandBallroom(), TheFamilyCrypt(), TheMoatBridge(), OrganPipes(), SpiralStaircase(),
  PumpkinPatch(), FloodedCrypt(), CoffinConveyor(), BellTower(), Catacombs(),
  TheGraveyardCarousel(), PortraitGallery(), TheHauntedManor(),
];
