// The Pub, holes 4–6: up on the long mahogany bar of the Crooked Pheasant at
// the lunchtime rush. No walls, warped wood, drops on both sides, and the
// staff busy all around you. Your ball is tiny: a beer mat is the size of a
// green, and a pint glass is a tower.
//
// Coordinates as everywhere: x = east, y = up, z = south (towards the tee).
// The bar top is at y = 9 (about a metre up, at the Pub's 12 cm to a unit);
// the pub floor below is out of bounds, so anything that rolls off the
// furniture is out. The room round it is dressed in pub/areas/bar.tsx, and
// the things on the bar are drawn in pub/BarPieces.tsx.
import type { FloorPiece, HoleDef, MoverPiece, PostPiece, Vec2, Vec3 } from "../types";
import { current, floor, polyFloor, rideCart } from "../build";

const course = "pub" as const;

/** Height of the bar top. */
export const BAR_Y = 9;
/** Seat of the long bench on Round of Drinks, and the table top beside it. */
export const BENCH_Y = 7.2;
export const TABLE_Y = 7.6;

/** A floor with a surface (and, for furniture, a slab thickness rather than a plinth to the ground). */
const top = (x1: number, z1: number, x2: number, z2: number, y: number, surface: FloorPiece["surface"], thickness?: number): FloorPiece => ({
  ...floor(x1, z1, x2, z2, y),
  surface,
  ...(thickness ? { thickness } : {}),
});

/** A little stack of springy cork beer mats (they bounce a ball off line). */
export const beerMat = (x: number, z: number, y = BAR_Y, radius = 0.42): PostPiece => ({ kind: "post", at: [x, y, z], radius, height: 0.12, style: "beermat" });
/** A pint of bitter: a tall glass tower to putt round. */
export const pint = (x: number, z: number, y = BAR_Y, radius = 0.36): PostPiece => ({ kind: "post", at: [x, y, z], radius, height: 1.3, style: "pint" });
/** A bowl of peanuts. */
export const peanuts = (x: number, z: number, y = BAR_Y, radius = 0.45): PostPiece => ({ kind: "post", at: [x, y, z], radius, height: 0.34, style: "peanuts" });
/** A hand pump's brass-and-porcelain base. */
export const pumpBase = (x: number, z: number, y = BAR_Y): PostPiece => ({ kind: "post", at: [x, y, z], radius: 0.2, height: 0.6, style: "pump" });


/** The barman's hand and cloth, wiping to and fro along the bar. */
export const barCloth = (from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece => ({
  kind: "mover",
  from,
  to,
  period,
  phase,
  style: "barcloth",
  size: [0.75, 0.16, 0.5],
});

// ---------------------------------------------------------------- 4
function beerMatAlley(): HoleDef {
  // The bar top runs north, 4.7 wide, open down both sides (only a brass rail at the far end). Its warp crowns along a
  // line from the tee to the flag, which sits near the right-hand edge, and a
  // pint has been spilt right along the crown. Either side of it the old wood
  // falls away (gently to the wide west, sharply to the narrow east).
  const tee: Vec3 = [0.2, BAR_Y, 6.7];
  const cup: Vec3 = [1.3, BAR_Y, -6.9];
  // The crown (and the spill along it) runs dead straight from the tee to the cup.
  const lean = (cup[0] - tee[0]) / (cup[2] - tee[2]);
  const crownAt = (z: number) => tee[0] + (z - tee[2]) * lean;
  const streak = (z1: number, z2: number, half: number): Vec2[] => [
    [crownAt(z1) - half, z1],
    [crownAt(z1) + half, z1],
    [crownAt(z2) + half, z2],
    [crownAt(z2) - half, z2],
  ];
  return {
    id: "pub-04",
    course,
    number: 4,
    name: "Beer Mat Alley",
    par: 3,
    tee,
    cup,
    shortcutHint: "The spilt-beer streak on the crown runs straight to the flag: one soft, dead-straight putt",
    pieces: [
      { ...top(-2.3, -8.2, 2.4, 8.0, BAR_Y, "bar", 0.35), camber: { crown: crownAt(0), lean, flat: 0.3, left: 0.006, right: 0.045, zRange: [-4.6, 8.0], fade: 1.6 } },
      // A brass rail across the far end, where the bar meets the wall: a run-on putt stays on.
      { kind: "wall", from: [-2.3, -8.2], to: [2.4, -8.2], y: BAR_Y, height: 0.3, thickness: 0.2, style: "brass" },
      // The spill: a gleaming streak along the crown (laid on its level band), from just ahead of the tee to a putt's length short of the cup.
      { ...polyFloor(streak(6.1, -6.25, 0.3), BAR_Y), surface: "slick" },
      // The drip tray at the far end on the left (slow), on the level end of the bar.
      top(-2.1, -7.7, -0.8, -6.6, BAR_Y, "driptray"),
      // Clutter up the middle of the bar.
      beerMat(-1.05, 3.1),
      beerMat(-0.15, 0.7),
      beerMat(-1.5, -1.3),
      pint(-0.35, -2.9),
      peanuts(-1.45, -4.9),
      beerMat(0.15, -5.35, BAR_Y, 0.34),
    ],
  };
}

// ---------------------------------------------------------------- 5
function pullAPint(): HoleDef {
  // The bar turns a corner: up the long run past the till and the peanuts,
  // left at the pumps, and along the back of the bar to the cup. A brass foot
  // rail runs up the outside on the right, from the flap by the tee to the
  // drip tray under the pumps. When the barman pulls a pint, beer floods the
  // tray and gushes along the gutter at the back of the bar towards the cup.
  const tee: Vec3 = [4.95, BAR_Y, 6.25];
  const cup: Vec3 = [-3.5, BAR_Y, -5.7];
  const surge = {
    ...current(-2.9, -6.25, 5.35, -5.05, BAR_Y, [-1, 0], 2.8),
    drag: 5,
    period: 9,
    on: 4.6,
    phase: 0.35,
    look: "beer" as const,
  };
  return {
    id: "pub-05",
    course,
    number: 5,
    name: "Pull a Pint",
    par: 4,
    tee,
    cup,
    teeAim: [2.4, 0, -2],
    shortcutHint: "Ride the brass rail up the right into the drip tray just as the barman pulls a pint",
    pieces: [
      // The hinged flap end of the bar, where you tee off (wide enough to reach the rail).
      top(0.9, 5.25, 5.35, 7.0, BAR_Y, "bar", 0.35),
      // The long run up.
      top(0.9, -3.6, 4.3, 5.25, BAR_Y, "bar", 0.35),
      // The brass foot rail, beyond a gap off the right-hand edge.
      { kind: "strip", from: [4.95, BAR_Y, 5.3], to: [4.95, BAR_Y, -4.6], width: 0.5, style: "brass" },
      // Along the back: the top of the bar running west, with the pump corner on the right.
      top(-4.4, -6.6, 5.35, -3.6, BAR_Y, "bar", 0.35),
      // Drip tray under the pumps: a steel grille, as quick as the bar (the beer runs through it).
      top(3.35, -6.05, 5.25, -4.75, BAR_Y, "driptray"),
      surge,
      // Pumps along the back edge (the rail's line runs clear past their end, off the back).
      pumpBase(3.55, -6.35),
      pumpBase(4.2, -6.35),
      // The till, and a bowl of peanuts on the way up.
      { kind: "post", at: [1.75, BAR_Y, 0.2], radius: 0.6, height: 1.1, style: "till" },
      peanuts(3.4, 2.6),
      beerMat(2.3, -2.4),
      // The barman wiping the bar along the back.
      barCloth([-2.4, BAR_Y, -4.3], [2.0, BAR_Y, -4.3], 6.5, 0.2),
      pint(-1.0, -6.05),
    ],
  };
}

// ---------------------------------------------------------------- 6
function roundOfDrinks(): HoleDef {
  // Start at the end of the bar. The long way: the length of the bar, down a
  // breadboard leaning off its end onto a long bench, along the bench, then
  // across a walking stick laid as a bridge onto the table with the cup. The
  // short way: the barmaid's tray. She walks between the bar and the table
  // every few seconds: putt softly onto the tray as she waits at the bar and
  // she carries you over and tips you out by the cup.
  const tee: Vec3 = [4.1, BAR_Y, 5.3];
  const cup: Vec3 = [2.7, TABLE_Y, -3.45];
  return {
    id: "pub-06",
    course,
    number: 6,
    name: "Round of Drinks",
    par: 4,
    tee,
    cup,
    teeAim: [-3, 0, 4.6],
    shortcutHint: "Putt softly onto the barmaid's tray while she waits at the bar: she tips you out by the cup",
    pieces: [
      // The bar.
      top(-4.8, 3.85, 5.0, 6.7, BAR_Y, "bar", 0.35),
      // A brass end rail at the far end of the bar stops a ball rolling off it.
      { kind: "wall", from: [-4.8, 3.85], to: [-4.8, 6.7], y: BAR_Y, height: 0.35, thickness: 0.2, style: "brass" },
      // The breadboard leaning off the end of the bar down onto the bench.
      { kind: "strip", from: [-3.85, BAR_Y, 4.1], to: [-3.85, BENCH_Y, 0.85], width: 1.35, style: "board", flat: 0.5 },
      // The long high-backed bench, with a seat pad down its length (it slows the ball off the breadboard).
      top(-4.75, -5.0, -2.95, 1.35, BENCH_Y, "rug", 0.3),
      // Its high arm at the far end stops a ball running off the end.
      { kind: "wall", from: [-4.75, -5.0], to: [-2.95, -5.0], y: BENCH_Y, height: 0.6, thickness: 0.3, style: "planks" },
      // The walking stick bridge, up onto the table.
      { kind: "strip", from: [-3.4, BENCH_Y, -4.0], to: [0.35, TABLE_Y, -4.0], width: 0.6, style: "stick", flat: 0.45 },
      // The table.
      top(-0.1, -6.7, 5.0, -2.65, TABLE_Y, "oak", 0.35),
      pint(0.9, -5.9, TABLE_Y),
      pint(4.3, -5.6, TABLE_Y),
      pint(1.4, -3.3, TABLE_Y),
      beerMat(3.9, -4.4, TABLE_Y),
      // The barmaid's tray: picks up beside the bar's front edge, sets down by the cup.
      { ...rideCart([1.55, BAR_Y, 3.22], [2.7, TABLE_Y + 0.04, -2.05], [0, -1], 2.4, 1.8), style: "tray", pour: 1.15 },
      // Things on the bar.
      beerMat(0.9, 6.25),
      peanuts(-2.2, 6.15),
    ],
  };
}

export const BAR: HoleDef[] = [beerMatAlley(), pullAPint(), roundOfDrinks()];
