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
  // The bar top runs north, 4.7 wide, open down both sides (only a brass rail
  // at the far end). The old wood is crowned and falls away to both edges,
  // more sharply to the east. The cup is at the far end on the left, and the
  // straight line to it is cluttered with beer mats and pints.
  //
  // Out on the right, someone has spilt a pint: a puddle halfway up and a
  // trail of beer running from it to the cup. A regular sitting at the bar
  // fans herself with a paper fan, and the draught slides anything lying in
  // the beer up the trail and into the cup. The trick is the weight: stop
  // the ball dead in the puddle. Too firm and it skates straight through.
  const tee: Vec3 = [0.3, BAR_Y, 6.7];
  const cup: Vec3 = [-1.3, BAR_Y, -6.6];
  const pool: Vec3 = [1.15, BAR_Y, 0.0];
  // The trail of beer from the puddle to the cup.
  const t1: Vec2 = [pool[0], pool[2]];
  const t2: Vec2 = [cup[0], cup[2]];
  const tl = Math.hypot(t2[0] - t1[0], t2[1] - t1[1]);
  const trailYaw = Math.atan2(t2[0] - t1[0], t2[1] - t1[1]);
  // Drips along the trail: uneven widths, a wobble across the way and a little turn each.
  const widths = [0.5, 0.38, 0.47, 0.36, 0.44, 0.4, 0.5, 0.42];
  const wobble = [0.06, -0.08, 0.04, 0.1, -0.05, 0.07, -0.09, 0.03];
  const trail = widths.map((w, i) => {
    const t = (i + 0.5) / widths.length;
    const nx = (t2[1] - t1[1]) / tl;
    const nz = -(t2[0] - t1[0]) / tl;
    return {
      x: t1[0] + (t2[0] - t1[0]) * t + nx * wobble[i],
      z: t1[1] + (t2[1] - t1[1]) * t + nz * wobble[i],
      w,
      l: (tl / widths.length) * 0.8,
      turn: wobble[i] * 1.5,
    };
  });
  return {
    id: "pub-04",
    course,
    number: 4,
    name: "Beer Mat Alley",
    catches: 2.2,
    par: 2,
    tee,
    cup,
    shortcutHint: "Stop the ball dead in the spilt beer on the right: her fan blows it up the trail and into the cup",
    pieces: [
      { ...top(-2.3, -8.2, 2.4, 8.0, BAR_Y, "bar", 0.35), camber: { crown: 0.3, flat: 1.2, left: 0.012, right: 0.07, zRange: [-5.0, 8.0], fade: 1.2 } },
      // (The far end, round the cup, is level: a ball that stops there stays put.)
      // A brass rail across the far end, where the bar meets the wall.
      { kind: "wall", from: [-2.3, -8.2], to: [2.4, -8.2], y: BAR_Y, height: 0.3, thickness: 0.2, style: "brass" },
      // The spill: a puddle on the right (a big splash and two lobes), and the
      // trail it has run in up to the cup, a string of overlapping drips.
      { kind: "slick", at: pool, radii: [0.72, 1.65], rotation: 0.12, look: "beer" },
      { kind: "slick", at: [pool[0] + 0.45, BAR_Y, pool[2] + 0.75], radii: [0.42, 0.6], rotation: -0.5, look: "beer" },
      { kind: "slick", at: [pool[0] - 0.4, BAR_Y, pool[2] - 0.55], radii: [0.4, 0.75], rotation: 0.7, look: "beer" },
      ...trail.map((d) => ({ kind: "slick" as const, at: [d.x, BAR_Y, d.z] as Vec3, radii: [d.w, d.l] as Vec2, rotation: trailYaw + d.turn, look: "beer" as const })),
      // The draught from her fan, along the puddle and the trail to the cup.
      {
        kind: "wind",
        from: [1.4, BAR_Y, 1.8],
        to: [cup[0], BAR_Y, cup[2]],
        width: 2.2,
        overhang: 0.3,
        period: 3,
        pulse: 0.98,
        strength: 2.2,
        fans: [[2.1, BAR_Y + 1.8, 2.2]],
        look: "handfan",
        slickOnly: true,
      },
      // Clutter up the middle, right across the straight line to the cup.
      beerMat(-1.2, 3.3),
      beerMat(-0.45, 0.6),
      pint(-0.6, -1.7),
      pint(-1.15, -3.7),
      peanuts(1.75, -4.9),
    ],
  };
}

// ---------------------------------------------------------------- 5
/** Hole 5's bar top leans down to the west along the back, so the beer runs to the cup. */
const H5_LEAN = { from: 0.9, to: -2.4, drop: 0.22 };
const h5y = (x: number) => BAR_Y - H5_LEAN.drop * Math.min(1, Math.max(0, (x - H5_LEAN.from) / (H5_LEAN.to - H5_LEAN.from)));

function pullAPint(): HoleDef {
  // The bar turns a corner: up the long run past the till and the peanuts,
  // left at the pumps, and along the back of the bar to the cup. The back of
  // the bar leans (the old floor has sunk at that end), so anything there
  // runs downhill to the cup, and a brass end rail stops it running off.
  //
  // A brass foot rail runs up the outside on the right, from the flap by the
  // tee to the drip tray under the pumps. A regular on a stool beyond it keeps
  // setting his pint down on it between sups. On a ledge at the top of the
  // gutter his mate's glass rocks and topples every few seconds: the beer
  // floods the drip tray and gushes down the gutter to the cup. Ride the rail
  // past the pint and into the tray while it gushes, and it carries you all
  // the way.
  const tee: Vec3 = [4.95, BAR_Y, 6.25];
  const low = h5y(-10);
  const cup: Vec3 = [-3.5, low, -5.7];
  const surge = {
    ...current(-2.9, -6.25, 5.35, -5.05, BAR_Y, [-1, 0], 2.8),
    drag: 5,
    period: 7,
    on: 3.7,
    phase: 0.35,
    look: "beer" as const,
    glass: [5.95, BAR_Y + 1.0, -5.65] as Vec3,
  };
  return {
    id: "pub-05",
    course,
    number: 5,
    name: "Pull a Pint",
    catches: 1.9,
    par: 4,
    tee,
    cup,
    teeAim: [2.7, 0, -3.4],
    shortcutHint: "Ride the brass rail up the right, past the regular's pint, into the drip tray just as his mate knocks the glass over",
    pieces: [
      // The wide end of the bar, where you tee off: it runs out as far as the rail's line.
      top(0.9, 2.0, 5.35, 7.0, BAR_Y, "bar", 0.35),
      // The long run up, with a brass lip down its right-hand side so a putt up it can't drop into the gap by the rail.
      top(0.9, -3.6, 4.3, 2.0, BAR_Y, "bar", 0.35),
      { kind: "wall", from: [4.68, 2.45], to: [4.3, 1.4], y: BAR_Y, height: 0.25, thickness: 0.14, style: "brass" },
      { kind: "wall", from: [4.3, 1.4], to: [4.3, -3.6], y: BAR_Y, height: 0.25, thickness: 0.14, style: "brass" },
      // And down its left-hand side (the customers' side), to the corner.
      { kind: "wall", from: [0.9, 7.0], to: [0.9, -3.6], y: BAR_Y, height: 0.25, thickness: 0.14, style: "brass" },
      // The brass foot rail, carrying on from the wide end beyond a gap off the run's right-hand edge.
      { kind: "strip", from: [4.95, BAR_Y, 2.05], to: [4.95, BAR_Y, -4.6], width: 0.5, style: "brass" },
      // Along the back: the top of the bar running west and leaning down that way, with the pump corner on the right.
      { ...top(-2.4, -6.6, 6.4, -3.6, BAR_Y, "bar", 0.35), camber: { crown: 0, left: 0, right: 0, tilt: H5_LEAN } },
      // The low end by the cup, and its brass end rail.
      top(-4.4, -6.6, -2.4, -3.6, low, "bar", 0.35),
      { kind: "wall", from: [-4.4, -6.6], to: [-4.4, -3.6], y: low, height: 0.3, thickness: 0.2, style: "brass" },
      // A low brass gallery rail along the back edge, short of the drip tray (arrive there early and you still go off the back).
      { kind: "wall", from: [-4.4, -6.6], to: [-2.4, -6.6], y: low, height: 0.25, thickness: 0.16, style: "brass" },
      { kind: "wall", from: [-2.4, -6.6], to: [3.0, -6.6], y: low, height: 0.25 + (BAR_Y - low), thickness: 0.16, style: "brass" },
      // Drip tray under the pumps: a steel grille, as quick as the bar (the beer runs through it).
      top(3.35, -6.05, 5.25, -4.75, BAR_Y, "driptray"),
      surge,
      // The gutter's brass lip: from the tray's end it keeps the beer in, and a putt up the middle out.
      { kind: "wall", from: [4.4, -4.97], to: [0.9, -4.97], y: BAR_Y, height: 0.13, thickness: 0.09, style: "brass" },
      { kind: "wall", from: [0.9, -4.97], to: [-2.2, -4.97], y: BAR_Y, y2: h5y(-2.2), height: 0.13, thickness: 0.09, style: "brass" },
      // The ledge the big glass stands on, past the end of the rail.
      { kind: "wall", from: [5.95, -6.6], to: [5.95, -4.95], y: BAR_Y, height: 1.0, thickness: 0.9, style: "planks" },
      // Pumps along the back edge (the rail's line runs clear past their end, off the back).
      pumpBase(3.55, -6.35),
      pumpBase(4.2, -6.35),
      // The till, and a bowl of peanuts on the way up.
      // (Both over on the left, clear of the line up the middle.)
      { kind: "post", at: [1.6, BAR_Y, 0.2], radius: 0.55, height: 1.1, style: "till" },
      peanuts(1.45, 3.6),
      // A regular's big pint, set down on the rail and lifted again (twice for every glass).
      { kind: "mover", from: [6.6, BAR_Y, 0.6], to: [4.95, BAR_Y, 0.6], period: 3.5, phase: 0.1, style: "pintarm", size: [0.75, 1.3, 0.75] },
      // The barman wiping the bar along the back.
      barCloth([-2.4, h5y(-2.4), -4.3], [2.0, h5y(2.0), -4.3], 6.5, 0.2),
      pint(-1.0, -6.05, h5y(-1.0)),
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
    inSight: [cup, [1.55, BAR_Y, 3.22], [-1.5, TABLE_Y, -4], [-3.85, BENCH_Y, -2.6]],
    // The long way deserves something too.
    fixedPowerups: [{ at: [-3.85, BENCH_Y, -2.6], kind: "shield" }],
    shortcutHint: "Putt softly onto the barmaid's tray while she waits at the bar: she tips you out by the cup",
    pieces: [
      // The bar.
      top(-4.8, 3.85, 5.0, 6.7, BAR_Y, "bar", 0.35),
      // A brass end rail at the far end of the bar, angled across the corner
      // so a putt down the bar is turned onto the breadboard.
      { kind: "wall", from: [-4.8, 3.85], to: [-4.8, 4.45], y: BAR_Y, height: 0.35, thickness: 0.2, style: "brass" },
      { kind: "wall", from: [-4.8, 4.45], to: [-2.91, 6.7], y: BAR_Y, height: 0.35, thickness: 0.2, style: "brass" },
      // The breadboard leaning off the end of the bar down onto the bench.
      { kind: "strip", from: [-3.85, BAR_Y, 4.1], to: [-3.85, BENCH_Y, 0.85], width: 1.6, style: "board", flat: 0.5 },
      // The long high-backed bench, with a seat pad down its length (it slows the ball off the breadboard).
      top(-4.75, -5.0, -2.95, 1.35, BENCH_Y, "rug", 0.3),
      // Its high back (west) and arm (far end) keep a ball on it; the carpet side is open.
      { kind: "wall", from: [-4.75, 1.35], to: [-4.75, -5.0], y: BENCH_Y, height: 0.8, thickness: 0.3, style: "planks" },
      { kind: "wall", from: [-4.75, -5.0], to: [-2.95, -5.0], y: BENCH_Y, height: 0.6, thickness: 0.3, style: "planks" },
      // The walking stick bridge, up onto the table.
      { kind: "strip", from: [-3.4, BENCH_Y, -4.0], to: [0.35, TABLE_Y, -4.0], width: 1.1, style: "stick", flat: 0.45 },
      // The table.
      top(-0.1, -6.7, 5.0, -2.65, TABLE_Y, "oak", 0.35),
      pint(0.9, -5.9, TABLE_Y),
      pint(4.3, -5.6, TABLE_Y),
      // (Clear of the stick: from the bench there's a straight putt over it to the cup.)
      pint(1.7, -4.95, TABLE_Y),
      beerMat(3.9, -4.4, TABLE_Y),
      // A low brass rail round the far corner, so a putt that runs past the cup, or comes
      // off the beer mat, stays on the table. (The tray's side is open.)
      { kind: "wall", from: [5.0, -6.7], to: [5.0, -2.65], y: TABLE_Y, height: 0.25, thickness: 0.16, style: "brass" },
      { kind: "wall", from: [5.0, -2.65], to: [3.7, -2.65], y: TABLE_Y, height: 0.25, thickness: 0.16, style: "brass" },
      // The barmaid's tray: picks up beside the bar's front edge, sets down by the cup.
      { ...rideCart([1.55, BAR_Y, 3.22], [2.7, TABLE_Y + 0.04, -2.05], [0, -1], 2.4, 1.4), style: "tray", stand: -3.2, stride: 0.5, small: 0.85 },
      // Things on the bar.
      beerMat(0.9, 6.25),
      peanuts(-1.0, 6.2),
    ],
  };
}

export const BAR: HoleDef[] = [beerMatAlley(), pullAPint(), roundOfDrinks()];
