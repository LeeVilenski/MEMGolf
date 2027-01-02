// The Pub, holes 13-15: the cellar and the kitchen (evening).
// 13 Down the Hatch: down the barrel slide with the beer, thrown down by the trapdoor, or down the cellar steps.
// 14 Cobwebs: an S through the barrel racks (or burn straight through with Lightning).
// 15 Sunday Roast: a U of kitchen counters (or two kickers across the island).
import type { HoleDef, Piece, Vec2, Vec3, WallPiece } from "../types";
import type { CellarSpec } from "../../pub/CellarProps";
import { barrel, current, floor, path, wall, walls } from "../build";
import { hill } from "../contours";

const course = "pub" as const;

/** Dressing for each hole (drawn by pub/areas/cellar.tsx), kept beside the holes so they never drift apart. */
export const CELLAR_DRESSING: Record<number, CellarSpec[]> = {};
const pubDecor = (item: CellarSpec["item"], at: Vec3, opts: Partial<CellarSpec> = {}): CellarSpec => ({ item, at, ...opts });
/** Pieces, with any dressing in among them filed under the hole's number instead. */
function split(n: number, all: (Piece | CellarSpec)[]): Piece[] {
  CELLAR_DRESSING[n] = all.filter((p): p is CellarSpec => !("kind" in p));
  return all.filter((p): p is Piece => "kind" in p);
}
const hidden = (ws: WallPiece[]): WallPiece[] => ws.map((w) => ({ ...w, hidden: true }));
/** A square block standing on a surface (under a pot, a crate...): collision only. */
const block = (x: number, z: number, y: number, size: number, height = 0.6): WallPiece => ({
  kind: "wall",
  from: [x - size / 2, z],
  to: [x + size / 2, z],
  y,
  height,
  thickness: size,
  hidden: true,
});
const stone = <T extends Piece>(p: T): T => ({ ...p, surface: "stone" }) as T;
const steel = <T extends Piece>(p: T): T => ({ ...p, surface: "steel" }) as T;

// ---------------------------------------------------------------- 13
/** Where the keg that leaks is, and how its beer comes: a flood every time the trapdoor goes up. */
const LEAK_Z = -1.55;
const BEER = { period: 7, on: 2.6, drag: 1.1, look: "beer" as const };
/**
 * The empties, racked like skittles with the head one just left of the slide's
 * line: a ball too quick for the beer to carry clips it, and one that's carried goes by.
 */
const EMPTIES: Vec2[] = [
  [2.13, -4.2],
  [1.62, -4.75],
  [1.52, -3.95],
  [1.02, -5.3],
  [0.87, -4.45],
  [0.82, -3.65],
];
function downTheHatch(): HoleDef {
  const bar = 1.4; // the floor behind the bar
  const step = 0.35;
  const slideX = 2.4;
  const tee: Vec3 = [slideX, bar, 9.4];
  // Off to the right of the slide: the water running across the flags has to carry the ball there.
  const cup: Vec3 = [slideX + 0.6, 0, -5.7];
  const hatchN = 3.75; // far edge of the hatch (the lid's hinge)
  const hatchS = 4.9; // near edge (where the bar floor stops)
  // The draymen's barrel slide: a polished steel chute from the hatch straight down to the cellar floor.
  const slide = path(
    [
      [slideX, bar, hatchS + 0.4],
      [slideX, bar, hatchS],
      [slideX, bar - 0.1, 4.3],
      [slideX, bar - 0.45, 3.2],
      [slideX, 0.45, 2.0],
      [slideX, 0.12, 1.0],
      [slideX, 0, 0.3],
      [slideX, 0, -0.6],
    ],
    0.62,
    { lip: 0.14, slick: true, style: "steel" },
  );
  return {
    id: "pub-13",
    course,
    number: 13,
    name: "Down the Hatch",
    catches: 1.3,
    par: 3,
    tee,
    cup,
    teeAim: [-0.6, 0.7, 2],
    noScenery: true,
    wallStyle: "stone",
    pubArea: "cellar",
    parSign: { at: [-5.2, bar, 12.5], rotation: 0.4 },
    // At the foot of the steps: the long way round has something to be said for it.
    powerups: [[-0.9, 0, -0.35]],
    shortcutHint: "Down the steel barrel slide while the hatch is open, just as the keg bursts: the beer carries a well-judged ball past the empties to the cup, and a fast one into the drain. Or stop on the trapdoor and let it throw you",
    pieces: split(13, [
      // Behind the bar (floorboards), with a ledge either side of the hatch.
      { ...floor(-6, hatchS, 6, 15, bar), surface: "boards" },
      { ...floor(-6, hatchN - 0.15, -2.3, hatchS, bar), surface: "boards" },
      { ...floor(2.8, hatchN - 0.15, 6, hatchS, bar), surface: "boards" },
      ...walls(
        [
          [-6, hatchN - 0.15],
          [-6, 15],
          [6, 15],
          [6, hatchN - 0.15],
        ],
        { y: bar, style: "planks" },
      ),
      // The beam across the far side of the hatch (the stairs run on underneath it).
      ...wall([-6, hatchN - 0.15], [6, hatchN - 0.15], { y: bar, height: 0.4, thickness: 0.3, style: "planks" }),
      // The trapdoor lid: flat (shut) most of the time, then up on end while the landlord's down there.
      {
        kind: "flap",
        hinge: [0.25, bar, hatchN],
        out: [0, 1],
        length: hatchS - hatchN,
        width: 5.1,
        thickness: 0.08,
        shut: 0,
        open: Math.PI / 2 - 0.06,
        period: 7,
        openFor: 0.21,
        phase: 0.15,
        style: "trapdoor",
        // It bangs open, and throws whatever's lying on it down the cellar: from the front edge, nearly to the cup.
        snap: 0.06,
        toss: { near: -1.2, far: -4.3, y: 0, secs: 0.95 },
        // Over the slide, the ball ducks under the propped-up lid with nearly all the pace it came with.
        under: { at: slideX, half: 0.35, drop: 0.36, keep: 0.8 },
      },
      // Stone steps: each tread catches a slow ball.
      stone(floor(-2.3, 2.5, 1.92, hatchS, bar - step)),
      stone(floor(-2.3, 1.3, 1.92, 2.5, bar - 2 * step)),
      stone(floor(-2.3, 0.1, 1.92, 1.3, bar - 3 * step)),
      // Low parapets either side of the steps (the dark is beyond them).
      ...wall([-2.3, hatchS], [-2.3, 0.1], { y: 0, height: bar - step + 0.25, thickness: 0.22, style: "stone" }),
      ...wall([2.0, hatchS], [2.0, 0.1], { y: 0, height: bar - step + 0.25, thickness: 0.16, style: "stone" }),
      slide,
      // The leaking keg: beer floods across the floor as the trapdoor opens, past the foot of the slide, then away down the right to the drain.
      ...hidden(wall([-5.7, LEAK_Z], [-4.9, LEAK_Z], { y: 0, height: 0.9, thickness: 0.8 })),
      { ...current(-4.7, -2.4, 5.0, -0.7, 0, [1, 0], 2.2), ...BEER, phase: 0.06 },
      { ...current(4.2, -6.6, 6, -2.4, 0, [0, -1], 2.0), ...BEER, phase: 0.17 },
      // The cellar floor, with the drain gully along the back wall (out of bounds).
      stone(floor(-6, -6.6, 6, 0.1, 0)),
      ...walls(
        [
          [-6, 0.1],
          [-6, -7.6],
        ],
        { style: "stone" },
      ),
      ...walls(
        [
          [6, 0.1],
          [6, -7.6],
        ],
        { style: "stone" },
      ),
      // The wall under the bar floor, either side of the steps and the slide.
      ...wall([-6, 0.1], [-2.4, 0.1], { style: "stone" }),
      ...wall([3.0, 0.1], [6, 0.1], { style: "stone" }),
      // Full barrels, waiting to go up: these don't budge.
      barrel(-3.9, -3.6, 0, 0.38),
      barrel(-3.1, -4.2, 0, 0.34),
      barrel(-4.8, -5.7, 0, 0.4),
      // The empties, stood in a rack between everything and the cup: bowl one over and it's out of the way for good.
      ...EMPTIES.map(([x, z], i): Piece => ({ kind: "kegpin", at: [x, 0, z], radius: 0.28, height: 0.6, to: [x - 1.1 - (i % 3) * 0.35, -0.12, -7.1] })),
      pubDecor("drain", [0, 0.0, -7.1], { size: [12, 1.0] }),

      // ---- dressing
      pubDecor("pubroom", [0, -0.065, 2.5], { size: [30, 40], height: 20, variant: "cellar" }),
      pubDecor("barcounter", [0, bar, 15.3], { size: [12, 0], height: 2.6 }),
      pubDecor("bulb", [0.4, 0, 3.0], { height: 6.5 }),
      pubDecor("bulb", [-1.5, 0, -3.5], { height: 6.5 }),
      pubDecor("bulb", [3.5, 0, 7.5], { height: 6.5, variant: "#ffe0a8" }),
      pubDecor("landlordlegs", [-4.0, -0.06, 2.4], { rotation: 0.5, scale: 0.75 }),
      pubDecor("sidebarrel", [-4.4, -0.06, 0.9], { rotation: 1.2, size: [1.2, 0.5] }),
      pubDecor("gascylinders", [7.0, 0, -1.0], { rotation: -Math.PI / 2 }),
      pubDecor("beerlines", [6.2, 0, -3.0], { rotation: -Math.PI / 2, size: [7, 2.8] }),
      pubDecor("chalkboard", [-6.2, 1.9, -4.5], { rotation: Math.PI / 2 }),
      pubDecor("winerack", [-6.3, 0, -1.4], { rotation: Math.PI / 2, size: [3.2, 1.8] }),
      pubDecor("steelslide", [slideX, 0, -0.35], { rotation: Math.PI, size: [5.3, 0], height: bar }),
    ]),
  };
}

// ---------------------------------------------------------------- 14
function cobwebs(): HoleDef {
  const tee: Vec3 = [-4.9, 0, 7.42];
  const cup: Vec3 = [4.2, 0, -6.3];
  const W = 6.3;
  const N = -8.4;
  const S = 8.5;
  // The straight line from the tee to the cup, through both racks.
  const dx = cup[0] - tee[0];
  const dz = cup[2] - tee[2];
  const L = Math.hypot(dx, dz);
  const ux = dx / L;
  const uz = dz / L;
  const xAtZ = (z: number) => tee[0] + ((z - tee[2]) / uz) * ux;
  const across = 0.37 / Math.abs(uz); // the barrel's half-width, measured along x
  /** A barrel rack (z1..z2, x1..x2) with an empty barrel through it on the line: two solid blocks either side of the barrel. */
  const rack = (x1: number, x2: number, zFront: number, zBack: number): (Piece | CellarSpec)[] => {
    const xf = xAtZ(zFront);
    const xb = xAtZ(zBack);
    const left: Vec2[] = [
      [x1, zFront],
      [xf - across, zFront],
      [xb - across, zBack],
      [x1, zBack],
    ];
    const right: Vec2[] = [
      [xf + across, zFront],
      [x2, zFront],
      [x2, zBack],
      [xb + across, zBack],
    ];
    const mid = (zFront + zBack) / 2;
    const gx = xAtZ(mid);
    const yaw = Math.atan2(ux, uz);
    // A web just inside the mouth of the barrel, across the way.
    const webZ = zFront + uz * 0.35;
    return [
      ...hidden(walls(left, { closed: true, thickness: 0.12, height: 1.0 })),
      ...hidden(walls(right, { closed: true, thickness: 0.12, height: 1.0 })),
      pubDecor("barrelrack", [(x1 + x2) / 2, 0, mid], { size: [x2 - x1, Math.abs(zFront - zBack)], height: 1.05, variant: `gap:${gx - (x1 + x2) / 2}` }),
      pubDecor("sidebarrel", [gx, 0, mid], { rotation: yaw, size: [Math.abs(zFront - zBack) / Math.abs(uz) + 0.1, 0.5] }),
      { kind: "cobweb", at: [xAtZ(webZ), 0, webZ], half: [0.38, 0.3], rotation: yaw, height: 0.85 },
    ];
  };
  const crate: Vec3 = [xAtZ(5.46), 0, 5.46];
  // The drain grate beside the crate: a hair off line and you're down it.
  const drain: [number, number, number, number] = [-3.15, 4.95, -2.5, 6.05];
  const outer: Vec2[] = [
    [-W, N],
    [W, N],
    [W, S],
    [-W, S],
  ];
  return {
    id: "pub-14",
    course,
    number: 14,
    name: "Cobwebs",
    catches: 2,
    // The flagstones have heaved up in two humps, before the cup and beside it.
    contours: {
      y: 0,
      shapes: [
        hill([1.9, -7], [1.7, 1.7], 0.27),
        hill([5, -4.4], [1.4, 1.4], 0.22),
      ],
    },
    par: 4,
    tee,
    cup,
    teeAim: [4.5, 0, 6.2],
    noScenery: true,
    wallStyle: "stone",
    pubArea: "cellar",
    parSign: { at: [-5.7, 0, 8.0], rotation: 0.6 },
    fixedPowerups: [{ at: crate, kind: "lightning", keep: true }],
    powerups: [],
    shortcutHint: "Grab the Lightning crate on the straight line, use it before the first web, and the charged ball burns through both cobwebbed barrels to the cup",
    pieces: split(14, [
      // The cellar floor, round the drain grate.
      stone(floor(-W, N, W, drain[1])),
      stone(floor(-W, drain[3], W, S)),
      stone(floor(-W, drain[1], drain[0], drain[3])),
      stone(floor(drain[2], drain[1], W, drain[3])),
      pubDecor("drain", [(drain[0] + drain[2]) / 2, 0, (drain[1] + drain[3]) / 2], { size: [drain[2] - drain[0], drain[3] - drain[1]] }),
      ...walls(outer, { closed: true, style: "stone", chamfer: 0.7 }),
      // Two barrel racks, open at alternate ends.
      ...rack(-W, 3.5, 3.78, 2.38),
      ...rack(-3.5, W, -1.54, -2.94),
      // A loose barrel rolling to and fro across the middle aisle.
      { kind: "mover", from: [-5.6, 0, 0.42], to: [5.6, 0, 0.42], period: 7.5, phase: 0.1, style: "barrel" },
      // Mice along the bottom and top aisles.
      { kind: "mover", from: [-1.2, 0, 6.6], to: [4.6, 0, 6.6], period: 5.2, style: "mouse" },
      { kind: "mover", from: [3.0, 0, 5.0], to: [5.4, 0, 5.0], period: 3.4, phase: 0.4, style: "mouse" },
      { kind: "mover", from: [-4.6, 0, -4.4], to: [1.4, 0, -4.4], period: 5.8, phase: 0.6, style: "mouse" },
      // Drips from the beer lines leave slick puddles.
      { kind: "slick", at: [2.0, 0, -5.6], radii: [0.7, 0.45], rotation: 0.3, look: "water" },
      { kind: "slick", at: [-4.6, 0, 0.9], radii: [0.55, 0.38], rotation: -0.4, look: "water" },
      // Two pegs to go between on the way from the second web to the cup.
      { kind: "post", at: [3.38, 0, -4.45], radius: 0.18, height: 0.8, style: "post" },
      { kind: "post", at: [2.82, 0, -4.83], radius: 0.18, height: 0.8, style: "post" },
      // Gas cylinders in the corner by the cup.
      block(5.5, -7.6, 0, 0.7),
      // The barrel the cat sits on, in the other one.
      { kind: "post", at: [-5.55, 0, -7.6], radius: 0.46, height: 1.05, style: "post", hidden: true },

      // ---- dressing
      pubDecor("pubroom", [0, -0.065, 0], { size: [32, 38], height: 18, variant: "cellar" }),
      pubDecor("gascylinders", [5.5, 0, -7.65], { rotation: Math.PI, scale: 0.6 }),
      pubDecor("sleepycat", [-5.55, 0, -7.6], { rotation: 0.7 }),
      pubDecor("spider", [xAtZ(-1.54), 1.25, -1.6], { scale: 0.9 }),
      pubDecor("winerack", [-W - 0.15, 0, -5.2], { rotation: Math.PI / 2, size: [3.6, 2.4] }),
      pubDecor("winerack", [W + 0.15, 0, 5.6], { rotation: -Math.PI / 2, size: [3.6, 2.0] }),
      pubDecor("beerlines", [0, 0, N - 0.15], { size: [12, 2.6] }),
      pubDecor("bulb", [-2, 0, 5.8], { height: 5.5 }),
      pubDecor("bulb", [1.5, 0, 0.4], { height: 5.5 }),
      pubDecor("bulb", [2.5, 0, -5.6], { height: 5.5 }),
      pubDecor("chalkboard", [-2, 1.8, S + 0.15], { rotation: Math.PI, text: "MIND THE|SPIDERS|- Management" }),
    ]),
  };
}

// ---------------------------------------------------------------- 15
function sundayRoast(): HoleDef {
  const top = 0.9; // counter height
  const tee: Vec3 = [-4.2, top, 7.0];
  const cup: Vec3 = [4.2, top, -0.2];
  const dx = cup[0] - tee[0];
  const dz = cup[2] - tee[2];
  const L = Math.hypot(dx, dz);
  const ux = dx / L;
  const uz = dz / L;
  const zAtX = (x: number) => tee[2] + ((x - tee[0]) / ux) * uz;
  const lip = { y: top, height: 0.17, thickness: 0.08, style: "iron" as const };
  // Ladle on the edge of the left counter, frying-pan handle on the edge of the island: two kickers on the line.
  const ladleA: Vec3 = [-3.55, top, zAtX(-3.55)];
  const ladleB: Vec3 = [-2.8, top + 0.28, zAtX(-2.8)];
  const panA: Vec3 = [0.75, top, zAtX(0.75)];
  const panB: Vec3 = [1.4, top + 0.27, zAtX(1.4)];
  const yaw = Math.atan2(ux, uz);
  /** The hanging pans cross the line square on, over the middle of the island: half their length, how far their bottoms are off the board, and from there up to the rail. */
  const rack = { half: 1.9, bottom: 0.74, height: 1.3 };
  const rackEnd = (d: number): Vec2 => [-0.2 - uz * d, zAtX(-0.2) + ux * d];
  return {
    id: "pub-15",
    course,
    number: 15,
    name: "Sunday Roast",
    catches: 1.5,
    par: 4,
    tee,
    cup,
    teeAim: [-4.2, top, -4],
    // Any closer and the flyover starts with the camera up against the cleaver.
    flyClose: 1,
    noScenery: true,
    wallStyle: "iron",
    parSign: { at: [-6.6, 0, 7.6], rotation: 0.5 },
    powerups: [[-4.2, top, -2.5]],
    shortcutHint: "The ladle on the counter edge kicks you onto the oily chopping board; the frying-pan handle kicks you on to the pass and the cup",
    pieces: split(15, [
      // A U of steel counters round the island. The kitchen floor is out of bounds.
      steel(floor(-5.6, -5.0, -2.8, 7.84, top)),
      steel(floor(-5.6, -7.84, 5.6, -5.0, top)),
      steel(floor(2.8, -5.0, 5.6, 2.24, top)),
      // The pass sticks out over the edge, to catch a ball that comes up a bit short.
      steel(floor(2.3, -0.9, 2.8, 2.24, top)),
      steel(floor(-1.6, -1.96, 1.4, 4.4, top)),
      // The oily chopping board on the island.
      { kind: "slick", at: [-0.1, top, 1.22], radii: [1.4, 3.0], rect: true, look: "oil" },
      // Tiled kitchen walls behind the counters.
      ...hidden(
        walls(
          [
            [-5.6, 7.84],
            [-5.6, -7.84],
            [5.6, -7.84],
            [5.6, 2.24],
          ],
          { y: top, height: 0.8, chamfer: 0.6 },
        ),
      ),
      ...hidden(wall([-5.6, 7.84], [-2.8, 7.84], { y: top, height: 0.8 })),
      // Low steel lips on the inside edges, except by the ladle, along the hob, and at the pass.
      ...wall([-2.8, 7.84], [-2.8, ladleB[2] + 0.55], lip),
      ...wall([-2.8, ladleB[2] - 0.45], [-2.8, -5.0], lip),
      ...wall([-2.8, -5.0], [-1.6, -5.0], lip),
      ...wall([1.0, -5.0], [2.8, -5.0], lip),
      ...wall([2.8, -5.0], [2.8, -0.9], lip),
      { kind: "strip", from: ladleA, to: ladleB, width: 0.8, style: "hidden", launch: true },
      { kind: "strip", from: panA, to: panB, width: 0.8, style: "hidden", launch: true },
      // The gas rings on the hob flare up and shove a rolling ball off the front of the counter.
      {
        kind: "wind",
        from: [-0.3, top, -7.4],
        to: [-0.3, top, -5.0],
        width: 1.8,
        overhang: 0.6,
        period: 3.6,
        phase: 0.2,
        pulse: 0.4,
        strength: 9,
        fans: [[-0.3, top, -6.25]],
        look: "flame",
      },
      // Pots on the back burners.
      block(-1.45, -7.25, top, 0.95),
      block(0.95, -7.25, top, 0.95),
      // The pub cat strolling along the top counter.
      { kind: "mover", from: [1.6, top, -6.95], to: [4.9, top, -6.95], period: 9, phase: 0.3, style: "cat" },
      // The chef's cleaver: up, then CHOP across the right-hand counter.
      {
        kind: "flap",
        hinge: [4.2, top + 1.12, -2.55],
        out: [0, 1],
        length: 1.04,
        width: 2.75,
        thickness: 0.07,
        shut: 0.55,
        open: -Math.PI / 2,
        period: 3.2,
        openFor: 0.28,
        phase: 0.5,
        style: "cleaver",
      },
      // The chef's pans, hung low over the island: hit the ladle too hard and the ball clangs into them.
      ...hidden(wall(rackEnd(-rack.half), rackEnd(rack.half), { y: top + rack.bottom, height: rack.height, thickness: 0.12 })),
      pubDecor("panrack", [-0.2, top, zAtX(-0.2)], { rotation: yaw, size: [rack.half * 2, rack.height], height: rack.bottom }),
      // A bowl of potatoes on the island (in the way of a lazy approach).
      block(0.6, -1.25, top, 0.95, 0.5),

      // ---- dressing
      pubDecor("pubroom", [0, -0.065, 0], { size: [30, 36], height: 18, variant: "kitchen" }),
      pubDecor("splash", [-5.6, top, 0], { rotation: Math.PI / 2, size: [15.7, 0], height: 3.2 }),
      pubDecor("splash", [0, top, -7.84], { size: [11.2, 0], height: 3.2 }),
      pubDecor("splash", [5.6, top, -2.8], { rotation: -Math.PI / 2, size: [10.1, 0], height: 3.2 }),
      pubDecor("hob", [-0.25, top + 0.002, -6.3], { size: [3.6, 2.3] }),
      pubDecor("pans", [-1.45, top, -7.25], { variant: "pot" }),
      pubDecor("pans", [0.95, top, -7.25], { variant: "pot", scale: 0.85 }),
      pubDecor("ladle", [(ladleA[0] + ladleB[0]) / 2, top, (ladleA[2] + ladleB[2]) / 2], { rotation: yaw }),
      pubDecor("fryingpan", [(panA[0] + panB[0]) / 2 - ux * 0.25, top, (panA[2] + panB[2]) / 2 - uz * 0.25], { rotation: yaw }),
      pubDecor("choppingboard", [-0.1, top, 1.22], { size: [2.8, 6.0] }),
      pubDecor("potatoes", [0.6, top, -1.25], { scale: 0.8 }),
      pubDecor("sinkunit", [4.2, -0.065, 4.3], { size: [2.8, 2.6], height: top + 0.065 }),
      pubDecor("heatlamps", [4.2, top, -0.2], { rotation: Math.PI / 2, size: [2.6, 0], height: 1.5 }),
      pubDecor("tickets", [5.5, top + 1.25, -0.2], { rotation: -Math.PI / 2, size: [2.2, 0] }),
      pubDecor("chefhat", [8.4, 3.5, -0.5], { scale: 0.9 }),
      pubDecor("yorkshire", [-4.3, top + 1.5, -7.95], { scale: 0.55 }),
      pubDecor("cupboards", [-4.2, top + 1.45, -7.6], { size: [2.6, 0] }),
      pubDecor("cupboards", [3.4, top + 1.45, -7.6], { size: [4.0, 0] }),
      pubDecor("radio", [-5.25, top + 1.5, 2.5], { rotation: Math.PI / 2, scale: 0.8 }),
      pubDecor("cupboards", [-5.35, top + 1.45, 4.8], { rotation: Math.PI / 2, size: [3.6, 0] }),
      pubDecor("bulb", [0, 0, 1.5], { height: 6, variant: "#fff4dc" }),
    ]),
  };
}

export const CELLAR: HoleDef[] = [downTheHatch(), cobwebs(), sundayRoast()];
