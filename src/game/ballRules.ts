// Ball rules shared by the real game (Ball.tsx) and the CPU's practice putts
// (ai/planner.ts), so both behave identically: rolling resistance, sand,
// flowing water, mine shafts, jump pads, dust devils, cup suck, and the guard
// that stops the ball hopping into the air for no reason.
import { FLOOR_Y } from "./holes/haunted/plan";
import { stairClock, stairsSurface } from "./haunted/stairs";
import { stepTheatreRules, type TheatreEvent, type TheatreKnock } from "./theatre/rules";
import { stepIslandRules, type IslandEvent, type IslandKnock } from "./island/rules";
import { BUNDLED, hotelDrag, stepHotelRules, type HotelEvent, type HotelKnock } from "./hotel/rules";
import { SHOVED, spaceDrag, stepSpaceRules, type SpaceEvent, type SpaceKnock } from "./space/rules";
import { stepHauntedRules, type HauntEvent, type HauntKnock } from "./haunted/rules";
import * as THREE from "three";
import type { Camber, CurrentPiece, FloorPiece, HoleDef, PathPiece, Piece, RideCartPiece, StripPiece, Vec2 } from "./holes/types";
import { hoofSpot } from "./holes/build";
import { landRise } from "./holes/contours";
import { lipHeight } from "./holes/pubCornerTypes";
import { slickPatchAt, stepPubRules, type PubRuleEvent } from "./pub/rules";
import { SPIKE_SPEED, cannonSays, flapStops, horseSays, shaftAt, shuttle, spinesAt } from "./west/rules";
import {
  ACE_SUCK,
  BALL_LINEAR_DAMPING,
  BALL_RADIUS,
  CUP_DEPTH,
  CUP_SUCK,
  cupCatch,
  MAGNET_ACCEL,
  MAGNET_RADIUS,
  MAGNET_STEER,
  CUP_RADIUS,
  DESERT_Y,
  GRAVITY_SCALE,
  GROUND_Y,
  OUT_OF_BOUNDS_Y,
  ROLLING_RESISTANCE,
  SAND_DRAG,
  SAND_GRAB_SPEED,
  SAND_RESISTANCE,
  WALL_GLANCE_KEEP,
  WALL_POP_SPEED,
  WALL_RESTITUTION,
} from "./constants";

/** The bits of a Rapier rigid body the rules need. */
export interface RuleBody {
  translation(): { x: number; y: number; z: number };
  linvel(): { x: number; y: number; z: number };
  angvel(): { x: number; y: number; z: number };
  setLinvel(v: { x: number; y: number; z: number }, wake: boolean): void;
  setAngvel(v: { x: number; y: number; z: number }, wake: boolean): void;
  setTranslation(v: { x: number; y: number; z: number }, wake: boolean): void;
  mass(): number;
  isEnabled(): boolean;
}

/** Per-ball state the rules keep between steps. */
export interface RuleState {
  /** Seconds the ball may still fly (after a kicker, spring, bomb, jump pad...). */
  air: number;
  /** Being carried round on a gear, or just slung off one. */
  gear?: "riding" | "slung";
  /** How fast it's being carried. */
  pace?: number;
  /** Seconds before a jump pad can fire again. */
  padCooldown: number;
  /** Seconds spent pinned in flowing water. */
  stuckInWater: number;
  /** Velocity and position at the end of the previous step (for spotting knocks off walls). */
  pv: { x: number; y: number; z: number } | null;
  pp: { x: number; y: number; z: number } | null;
  /** Climb rate recently given by the slope under the ball (so it can fly off the top of a rise). */
  climb: number;
  /** Held fast by a bunker this step (counts as stopped). */
  inSand: boolean;
  /** Seconds before a revolver can knock this ball again. */
  shotCooldown: number;
  /** Held fast in a cobweb (last step). (Not known yet on a fresh putt: that's how it tells one struck from inside a web.) */
  inWeb?: boolean;
  /** Which web this putt was struck from inside of (its index in hole.pieces): it tears loose of that one. */
  torn?: number;
  /** Dropping through the cellar hatch as the trapdoor lifts from under it: where it's got to, and how it's moving. */
  /** Sat on the trapdoor, and it's started to rattle. */
  rattled?: boolean;
  /** Thrown by the trapdoor: where it's coming down, how long it has left in the air (seconds), and whether it's over the beam yet. */
  tossed?: { x: number; z: number; left: number; vy: number; over: boolean };
  hatch?: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  /** On something that's about to be pulled out from under it (a coffin lid over the crack), so it can't be left there: it hasn't stopped. */
  perched?: boolean;
  /** Came into an open grave too fast to be welcome. */
  ducked?: boolean;
  /** Come off a wall (or anything else) since it left the tee: the bride only takes one rolled straight to her. */
  banked?: boolean;
  /** When it last knocked the bust that works the door in the gallery. */
  latch?: number;
  /** Just run onto a cactus's spines (this step). */
  spiked?: boolean;
  /** Took a bullet this shot (cleared when it's fired out of the giant gun, or stops). */
  nicked?: boolean;
  /** The island: how many times it's skipped off the water. */
  skips?: number;
  /** ...and the last wave to catch it. */
  wave?: number;
  /** ...and this putt, on the later holes: seconds in the fish crate, when the coconut lands, how much bamboo it's rattled, when it last set something off, when it lit the fuse on the big thing here, the last tile it was on, and how far round the crater it's been. */
  isle?: { held?: number; nut?: number; rattles?: number; tapped?: number; lit?: number; last?: number; turned?: number; stirs?: number; frayed?: boolean };
  /** The theatre, this putt: when it rang the till, and when it last set something off, or gave a cue; how long it's been out of the limelight (seconds), whether the chorus line's parted for it, and which footlights it's lit (a bit each). */
  house?: { rung?: number; tapped?: number; cued?: number; dark?: number; lit?: number; star?: boolean };
  /** The hotel: before it can set the same thing off again. */
  hotel?: { wait?: number; /** How often it's been knocked by something going past, and what it was lying under when it was hit (that steps over it). */ bumps?: number; under?: Set<string>; /** It's touched the side by the dumb waiter's plates. */ spilt?: boolean; /** It's left the front of the reception desk. */ strayed?: boolean; /** It's been in at number 7. */ tiptoe?: boolean; /** How long it's been balanced on something in there. */ perched?: number; /** It's had a miniature over. */ broke?: boolean; /** It's rung the masseur's gong. */ gong?: boolean; /** Gone cold (it'll go through a wall), or alight. */ cold?: boolean; lit?: boolean; /** When the smoke alarm went off. */ alarm?: number; /** How many rings of bodyguards it's past. */ past?: number; /** When it was hit. */ since?: number };
  /** The space station: seconds of floating left, and before it can set the same thing off again. */
  space?: { float?: number; over?: boolean; heavy?: boolean; wait?: number; out?: boolean; ice?: number; rolled?: number; leap?: [number, number]; oily?: boolean; tune?: number; alarm?: number; warp?: number };
  /** Seconds before a ghost can kick it again. */
  kicked?: number;
  /** Knights' shields rung one after another up the hall: how many, where the last was, and when. */
  rung?: { n: number; z: number; t: number };
}

/** How much more rolling resistance bare dirt has than felt. */
const DIRT_RESISTANCE = 1.6;
/** Impulse per unit of the ball's speed given to something loose it runs into (a skittle). */
const LOOSE_SHOVE = 0.0012;
/**
 * Rolling resistance of each floor surface, relative to felt. Add a surface
 * here (and its look in Pieces' Floor) to give a floor its own pace.
 */
export const SURFACE_RESISTANCE: Partial<Record<NonNullable<FloorPiece["surface"]>, number>> = {
  dirt: DIRT_RESISTANCE,
  carpet: 1,
  rug: 3.2,
  cushion: 2.1,
  mat: 2.2,
  stone: 1.05,
  oak: 0.85,
  slick: 0.2,
  bar: 0.9,
  driptray: 2.6,
  towel: 3.4,
  baize: 0.75,
  maple: 0.3,
  steel: 0.8,
  lawn: 1.25,
  wetsand: 1,
  mud: 1.15,
  deck: 0.9,
  basalt: 1.05,
  crust: 0.95,
  paving: 1.05,
  counter: 0.85,
  grip: 9,
  coir: 7,
  wetblue: 0.15,
  wetred: 4,
  blackglass: 0.8,
  shopfloor: 0.3,
  treadmill: 0.6,
  regolith: 1.1,
  dust: 3.2,
  pasture: 1.2,
  goo: 7,
  matting: 9,
  compost: 9,
};

/** How much of the body's air drag spilt beer gives back (1 = none left). */
const SLICK_DRAG_BACK = 0.85;

/** Is a surge current (beer from a pump) flowing at time t? A steady current always is. */
export function currentFlowing(p: CurrentPiece, t: number) {
  if (!p.period || p.on === undefined) return true;
  const m = (((t / p.period - (p.phase ?? 0)) % 1) + 1) % 1;
  return m * p.period < p.on;
}

/** Seconds until a surge current next starts flowing (0 while it is). */
export function currentUntilNext(p: CurrentPiece, t: number) {
  if (!p.period || p.on === undefined) return 0;
  const m = (((t / p.period - (p.phase ?? 0)) % 1) + 1) % 1;
  return m * p.period < p.on ? 0 : p.period - m * p.period;
}

export const newRuleState = (): RuleState => ({ air: 0, padCooldown: 0, stuckInWater: 0, pv: null, pp: null, climb: 0, inSand: false, shotCooldown: 0 });

/** Is the ball slow enough to count as stopped? (A ball held by a bunker always is; one on a lid that's about to slide away never is.) */
export const restingSpeed = (st: RuleState, speed: number, restSpeed: number) => !st.perched && (speed < restSpeed || st.inSand);

/** Forget the last step's velocity (after a teleport, a reset or a power-up shove). */
export function clearImpact(st: RuleState) {
  st.pv = null;
  st.pp = null;
  st.climb = 0;
}

// ---------------------------------------------------------------- geometry

const pathCache = new WeakMap<PathPiece, { pts: THREE.Vector3[]; right: THREE.Vector2[]; slope: number[]; half: number[] }>();

/** Monotone cubic interpolation (Fritsch–Carlson) through (xs, ys): no overshoot. */
function monotoneCurve(xs: number[], ys: number[]) {
  const n = xs.length;
  const d: number[] = [];
  for (let k = 0; k + 1 < n; k++) d.push((ys[k + 1] - ys[k]) / Math.max(1e-6, xs[k + 1] - xs[k]));
  const m = ys.map((_, k) => (k === 0 ? d[0] : k === n - 1 ? d[n - 2] : d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2));
  for (let k = 0; k + 1 < n; k++) {
    if (Math.abs(d[k]) < 1e-9) {
      m[k] = 0;
      m[k + 1] = 0;
      continue;
    }
    const a = m[k] / d[k];
    const b = m[k + 1] / d[k];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[k] = t * a * d[k];
      m[k + 1] = t * b * d[k];
    }
  }
  return (x: number) => {
    let k = 0;
    while (k < n - 2 && x > xs[k + 1]) k++;
    const h = Math.max(1e-6, xs[k + 1] - xs[k]);
    const t = Math.max(0, Math.min(1, (x - xs[k]) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
  };
}

/**
 * Evenly spaced samples along a curved path, with the right-hand vector and
 * cross-slope (tan of the bank) at each. The bank fades in and out over the
 * first and last stretch so the path meets flat floors without a step.
 */
export function pathSamples(p: PathPiece) {
  let hit = pathCache.get(p);
  if (hit) return hit;
  // The line on the ground is a smooth curve through the points; the height
  // along it is a monotone curve (it never dips below or rises above the
  // heights it's given), so a path laid level on a floor stays level right up
  // to where it starts to climb, instead of sagging under the felt or lifting off it.
  const curve = new THREE.CatmullRomCurve3(
    p.points.map((q) => new THREE.Vector3(q[0], 0, q[2])),
    false,
    "centripetal",
  );
  const n = Math.max(8, Math.ceil(curve.getLength() / 0.12));
  const pts = curve.getSpacedPoints(n);
  const total = curve.getLength();
  let from = 0;
  const knots = p.points.map((q, j) => {
    if (j === 0) return 0;
    if (j === p.points.length - 1) return total;
    let best = from;
    for (let i = from; i <= n; i++) if ((pts[i].x - q[0]) ** 2 + (pts[i].z - q[2]) ** 2 < (pts[best].x - q[0]) ** 2 + (pts[best].z - q[2]) ** 2) best = i;
    from = best;
    return (best / n) * total;
  });
  const height = monotoneCurve(knots, p.points.map((q) => q[1]));
  pts.forEach((q, i) => (q.y = height((i / n) * total)));
  const right = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const l = Math.hypot(dx, dz) || 1;
    return new THREE.Vector2(-dz / l, dx / l);
  });
  const tb = Math.tan(p.bank ?? 0);
  // The bank eases in from each end (over a fifth of the path by default), after
  // any untilted run where the path lies on a floor.
  const L = curve.getLength();
  const [u0, u1] = p.unbanked ?? [0, 0];
  const ease = p.unbanked ? Math.min(1, 0.2 * L) : 0.2 * L;
  const slope = pts.map((_, i) => {
    const s = (i / (pts.length - 1)) * L;
    const e = Math.max(0, Math.min(1, (s - u0) / ease, (L - s - u1) / ease));
    return tb * e * e * (3 - 2 * e);
  });
  // Half-width at each sample (a flared path eases between the widths it's given).
  const ws = p.widths;
  const half = pts.map((_, i) => {
    if (!ws || ws.length !== p.points.length) return p.width / 2;
    const s = (i / n) * total;
    let k = 0;
    while (k < knots.length - 2 && s > knots[k + 1]) k++;
    const u = Math.max(0, Math.min(1, (s - knots[k]) / Math.max(1e-6, knots[k + 1] - knots[k])));
    const e = u * u * (3 - 2 * u);
    return (ws[k] + (ws[k + 1] - ws[k]) * e) / 2;
  });
  hit = { pts, right, slope, half };
  pathCache.set(p, hit);
  return hit;
}

export function pointInPoly(poly: Vec2[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** A strip that climbs or drops (rather than a flat plank or felt bridge). */
export function stripSloped(p: StripPiece) {
  return Math.abs(p.to[1] - p.from[1]) > 0.02;
}

/**
 * How far up a sloped strip (0..1) at fraction t of its length. The ends are
 * rounded off so the ball rolls onto it smoothly instead of hitting a crease
 * (a kicker keeps its sharp lip at the top so it still launches).
 */
export function stripRise(p: StripPiece, t: number) {
  if (!stripSloped(p)) return t;
  const full = Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]) || 1;
  // Level run-outs at the ends (see StripPiece.flat): the climb happens in between.
  const f = Math.min(p.flat ?? 0, full * 0.45);
  const len = full - 2 * f;
  if (f > 0) t = Math.max(0, Math.min(1, (t * full - f) / len));
  const b = Math.min(0.3, 1.1 / len);
  if (p.launch) {
    const m = 1 / (1 - b / 2);
    return t < b ? (m * t * t) / (2 * b) : m * (b / 2 + t - b);
  }
  const m = 1 / (1 - b);
  if (t < b) return (m * t * t) / (2 * b);
  if (t > 1 - b) return 1 - (m * (1 - t) * (1 - t)) / (2 * b);
  return m * (b / 2 + t - b);
}

/** How far out a bowl is level, round the cup. */
const BOWL_LEVEL = 0.7;
/** How far a cambered surface has fallen below its crown height at (x, z). */
export function camberDrop(c: Camber, x: number, z: number) {
  let tilt = 0;
  if (c.tilt) {
    const { from, to, drop } = c.tilt;
    tilt = drop * Math.min(1, Math.max(0, (x - from) / (to - from)));
  }
  if (c.bowl) {
    const u = Math.min(1, Math.max(0, Math.hypot(x - c.bowl.at[0], z - c.bowl.at[1]) - BOWL_LEVEL) / (c.bowl.radius - BOWL_LEVEL));
    tilt -= c.bowl.rise * u * u * (3 - 2 * u);
  }
  return tilt + crownDrop(c, x, z);
}

function crownDrop(c: Camber, x: number, z: number) {
  const flat = c.flat ?? 0;
  const off = x - (c.crown + (c.lean ?? 0) * z);
  const d = Math.max(0, Math.abs(off) - flat);
  if (d <= 0) return 0;
  let k = 1;
  if (c.zRange) {
    const fade = c.fade ?? 1.5;
    const [a, b] = c.zRange[0] < c.zRange[1] ? c.zRange : [c.zRange[1], c.zRange[0]];
    const out = z < a ? a - z : z > b ? z - b : 0;
    const e = Math.max(0, 1 - out / Math.max(1e-6, fade));
    k = e * e * (3 - 2 * e);
  }
  return k * (off < 0 ? c.left : c.right) * d * d;
}

/** Height of the playing surface of one piece at (x, z), or null if not over it. */
export function surfaceOf(p: Piece, x: number, z: number): number | null {
  if (p.kind === "floor") {
    if (p.holes) for (const [hx, hz, hr] of p.holes) if ((x - hx) ** 2 + (z - hz) ** 2 < hr * hr) return null;
    const y = p.center[1] - (p.camber ? camberDrop(p.camber, x, z) : 0) + landRise(p.land, x, z);
    if (p.shape) return pointInPoly(p.shape, x, z) ? y : null;
    if (Math.abs(x - p.center[0]) <= p.size[0] / 2 && Math.abs(z - p.center[2]) <= p.size[1] / 2) return y;
    return null;
  }
  if (p.kind === "stairs") return stairsSurface(p, x, z);
  if (p.kind === "wirelip") {
    const a = Math.atan2(z - p.at[2], x - p.at[0]) - p.a0;
    const d = Math.hypot(x - p.at[0], z - p.at[2]);
    const h = lipHeight(p, d, a - Math.floor(a / (Math.PI * 2)) * Math.PI * 2);
    // (Where it fades out, the wire sticks up through it: that's a wall there, not ground.)
    return h === null || (d < p.crest - 0.02 && h < p.wire) ? null : p.at[1] + h;
  }
  // (Always there to roll on: whether there was a lid under the ball is for the rules to say.)
  if (p.kind === "lids") return Math.abs(x - p.x) <= p.width / 2 && z >= p.z1 - 0.2 && z <= p.z2 + 0.2 ? FLOOR_Y : null;
  if (p.kind === "strip") {
    const dx = p.to[0] - p.from[0];
    const dz = p.to[2] - p.from[2];
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-9) return null;
    const t = ((x - p.from[0]) * dx + (z - p.from[2]) * dz) / l2;
    if (t < 0 || t > 1) return null;
    const l = Math.sqrt(l2);
    // Offset to the right of the centre line.
    const off = ((x - p.from[0]) * -dz + (z - p.from[2]) * dx) / l;
    if (Math.abs(off) > p.width / 2) return null;
    return p.from[1] + (p.to[1] - p.from[1]) * stripRise(p, t) + Math.tan(p.bank ?? 0) * off;
  }
  if (p.kind === "path") {
    const { pts, right, slope, half } = pathSamples(p);
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best < 0) return null;
    if ((best === 0 || best === pts.length - 1) && bd > 0.04) return null;
    const c = pts[best];
    const off = (x - c.x) * right[best].x + (z - c.z) * right[best].y;
    if (Math.abs(off) > half[best] || Math.sqrt(bd) > half[best] + 0.1) return null;
    return c.y + slope[best] * off;
  }
  return null;
}

/** Highest course surface at (x, z) that isn't above `maxY`, or null if there's none. */
export function courseBelow(hole: HoleDef, x: number, z: number, maxY: number): number | null {
  let g: number | null = null;
  for (const p of hole.pieces) {
    let y = surfaceOf(p, x, z);
    if (y === null) continue;
    // Bunkers are dug into the floor: the ground in one is the bottom of the bowl.
    if (p.kind === "floor") y -= bunkerAt(hole, p.land ? p.center[1] : y, x, z);
    if (y <= maxY && (g === null || y > g)) g = y;
  }
  return g;
}

/** How deep a bunker dug into a floor whose top is at `top` dips at (x, z). */
function bunkerAt(hole: HoleDef, top: number, x: number, z: number) {
  for (const p of hole.pieces) {
    if (p.kind !== "sand" || Math.abs(p.at[1] - top) > 0.02) continue;
    const d = bunkerDip(p, x, z);
    if (d > 0) return d;
  }
  return 0;
}

/** Highest playing surface at (x, z) that isn't above `maxY` (the desert if none). */
export function groundAt(hole: HoleDef, x: number, z: number, maxY: number) {
  return courseBelow(hole, x, z, maxY) ?? DESERT_Y;
}

/**
 * Is the ball sitting on the course itself? Not just over it: a raised floor
 * is drawn as a solid plinth but only its top is solid, so a ball can end up
 * inside one, on the desert underneath the green. Nor perched on top of a
 * wall, a building or a cart, with the course far below.
 */
export function onCourseSurface(hole: HoleDef, pos: { x: number; y: number; z: number }, r: number) {
  if (inCupHole(hole, pos, r)) return true;
  const g = courseBelow(hole, pos.x, pos.z, pos.y - r + 0.05);
  return g !== null && g > pos.y - r - 0.12;
}

/**
 * Is the ball inside the cup's hole: within its circle, anywhere from resting
 * on the rim down to the cup's floor? The course surfaces don't know about the
 * hole in the green, so a ball partway down looks like it has nothing under it
 * (and, on a green at ground level, like it's on the desert). It's on its way
 * into the cup, not out of bounds.
 */
export function inCupHole(hole: HoleDef, p: { x: number; y: number; z: number }, r = BALL_RADIUS) {
  if (Math.hypot(p.x - hole.cup[0], p.z - hole.cup[2]) >= CUP_RADIUS) return false;
  return p.y <= hole.cup[1] + r + 0.02 && p.y > hole.cup[1] - CUP_DEPTH - r * 2;
}

/**
 * Has the ball dropped into the cup? Inside the cup's circle, below the rim and
 * no deeper than the cup's floor — so a ball rolling underneath a raised green
 * doesn't count as holed.
 */
export function inCup(hole: HoleDef, p: { x: number; y: number; z: number }, r = BALL_RADIUS) {
  if (Math.hypot(p.x - hole.cup[0], p.z - hole.cup[2]) >= CUP_RADIUS) return false;
  return p.y < hole.cup[1] - r * 0.6 && p.y > hole.cup[1] - CUP_DEPTH - r * 2;
}

/**
 * Fallen off the course: below the out-of-bounds line with no course surface
 * just underneath (a sunken gully still counts as course). With no course
 * underneath at all, it's out whether still falling or already lying on the
 * floor of a ravine (a ball that drops only a little, off a low gully, lands
 * there before it has fallen far enough to count as falling).
 */
export function fellOff(hole: HoleDef, x: number, y: number, z: number, r: number) {
  if (hole.lostBelow !== undefined && y < hole.lostBelow) return true;
  if (y >= OUT_OF_BOUNDS_Y || inCupHole(hole, { x, y, z }, r)) return false;
  const g = courseBelow(hole, x, z, y);
  return g === null || g < y - r - 0.25;
}

/**
 * Hopping over a bunker dug into a ground-level floor: the ground there has
 * been dug away, so a ball in the air above the bowl isn't on the desert.
 */
function overSunkenCourse(hole: HoleDef, pos: { x: number; y: number; z: number }, r: number) {
  const g = courseBelow(hole, pos.x, pos.z, pos.y - r + 0.05);
  return g !== null && g < GROUND_Y - 0.01;
}

/** Is there any course surface at all under (x, z)? */
export function onCourse(hole: HoleDef, x: number, z: number) {
  for (const p of hole.pieces) if (surfaceOf(p, x, z) !== null) return true;
  return false;
}

/** Does this hole sit in level desert (rather than floating over an open-pit mine)? */
export const hasGround = (hole: HoleDef) => hole.setting !== "mine";

/** Is (x, z) over one of the hole's ravines? */
export function inPit(hole: HoleDef, x: number, z: number) {
  for (const p of hole.pits ?? []) if (pointInPoly(p, x, z)) return true;
  return false;
}

/** Height of the bare desert (not the course) at (x, z). */
export function terrainY(hole: HoleDef, x: number, z: number) {
  return hasGround(hole) && !inPit(hole, x, z) ? GROUND_Y : DESERT_Y;
}

/** How far a bunker dips below its floor at (x, z) (0 outside it). */
export function bunkerDip(p: Extract<Piece, { kind: "sand" }>, x: number, z: number) {
  const depth = sandDepth(p);
  if (depth <= 0) return 0;
  const c = Math.cos(-(p.rotation ?? 0));
  const s = Math.sin(-(p.rotation ?? 0));
  const lx = (x - p.at[0]) * c - (z - p.at[2]) * s;
  const lz = (x - p.at[0]) * s + (z - p.at[2]) * c;
  const q = (lx / p.radii[0]) ** 2 + (lz / p.radii[1]) ** 2;
  if (q >= 1) return 0;
  const u = 1 - q;
  return depth * u * u;
}

/** Bunker depth (bowls are shallower on small bunkers). */
export function sandDepth(p: Extract<Piece, { kind: "sand" }>) {
  const want = p.depth ?? 0.14;
  return Math.max(0, Math.min(want, Math.min(p.radii[0], p.radii[1]) * 0.28));
}

/** Is (x, z) on top of a plank or path (e.g. a log across a river)? */
export function onBridge(pieces: Piece[], x: number, z: number) {
  for (const p of pieces) {
    if ((p.kind === "strip" && p.style === "plank") || p.kind === "path") {
      if (surfaceOf(p, x, z) !== null) return true;
    }
  }
  return false;
}

/** Is the lip on this side of a path (right = positive offset) broken off, a fraction t of the way along? */
export const inLipGap = (p: PathPiece, t: number, right: boolean) => !!p.lipGap && (p.lipGap.side === "right") === right && t >= p.lipGap.from && t <= p.lipGap.to;

/**
 * A ball running along the lip of a lipped trail hugs it: whatever speed it
 * had into the lip is turned to run along the trail, with a gentle drift back
 * off the lip, so a firm putt along the outside edge follows the bends round
 * like a ball in a pipe rather than rattling from side to side.
 */
function hugLips(hole: HoleDef, b: RuleBody, r: number) {
  const pos = b.translation();
  for (const p of hole.pieces) {
    if (p.kind !== "path" || !((p.lip ?? 0) > 0)) continue;
    const y = surfaceOf(p, pos.x, pos.z);
    if (y === null || pos.y - r > y + 0.06 || pos.y - r < y - 0.08) continue;
    const { pts, right, half } = pathSamples(p);
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const d = (pts[i].x - pos.x) ** 2 + (pts[i].z - pos.z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    const rt = right[best];
    const off = (pos.x - pts[best].x) * rt.x + (pos.z - pts[best].z) * rt.y;
    if (Math.abs(off) < half[best] - r - 0.06) return;
    if (inLipGap(p, best / (pts.length - 1), off > 0)) return;
    const v = b.linvel();
    const side = Math.sign(off);
    const lat = (v.x * rt.x + v.z * rt.y) * side;
    if (lat <= 0) return;
    // Along the trail, whichever way the ball is going.
    let tx = rt.y;
    let tz = -rt.x;
    if (v.x * tx + v.z * tz < 0) {
      tx = -tx;
      tz = -tz;
    }
    const along = v.x * tx + v.z * tz;
    // Keeps its pace along the trail; what it had into the lip turns into a
    // gentle drift back off it, so it glides round the bend instead of
    // rattling across the trail (or scrubbing along the lip).
    const back = -Math.max(0.3, Math.min(lat * 0.3, 0.8)) * side;
    const nx = tx * Math.hypot(along, lat * 0.4) + rt.x * back;
    const nz = tz * Math.hypot(along, lat * 0.4) + rt.y * back;
    b.setLinvel({ x: nx, y: v.y, z: nz }, true);
    rollWith(b, nx, nz, r);
    return;
  }
}

/** On a curved plank or trail with lips along its edges? */
function onLippedPath(hole: HoleDef, x: number, z: number) {
  for (const p of hole.pieces) if (p.kind === "path" && (p.lip ?? 0) > 0 && surfaceOf(p, x, z) !== null) return true;
  return false;
}

/** A knight's shield: rings like a bell and gives nearly all of it back. */
const SHIELD_RESTITUTION = 0.95;
/** Ring three on the trot and the third knight tilts his shield, and bats it at the cup this fast: off the middle of his shield, dead at it, and further round (radians) for every foot it's off. */
const SHIELD_BAT = { from: 9, to: 12, askew: 0.12 };
/** Spring wall speed: how hard a padded rubber rail kicks the ball back out (units/s on top of its bounce). */
export const SPRING_KICK = 1.8;

/** Cushion speed: a pool table cushion's extra kick (much gentler than a spring rail). */
export const CUSHION_KICK = 0.35;
/** How much of its into-the-cushion speed a ball keeps off a pool table cushion. */
export const CUSHION_RESTITUTION = 0.86;

/** Up against a springy rubber rail (or, with `style`, a pool table cushion)? */
export function onSpringWall(hole: HoleDef, x: number, z: number, r: number, style: "spring" | "cushion" | "shield" = "spring") {
  for (const p of hole.pieces) {
    if (p.kind !== "wall" || p.style !== style) continue;
    const [x1, z1] = p.from;
    const dx = p.to[0] - x1;
    const dz = p.to[1] - z1;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
    if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) < (p.thickness ?? 0.34) / 2 + r + 0.08) return true;
  }
  return false;
}

/**
 * The deadest wall the ball is touching that sets its own restitution (a
 * snooker pocket's leather back and its facings), or null if none is.
 */
export function deadWallBounce(hole: HoleDef, x: number, z: number, r: number): number | null {
  let best: number | null = null;
  for (const p of hole.pieces) {
    if (p.kind !== "wall" || p.bounce === undefined) continue;
    const [x1, z1] = p.from;
    const dx = p.to[0] - x1;
    const dz = p.to[1] - z1;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
    if (Math.hypot(x - x1 - dx * t, z - z1 - dz * t) < (p.thickness ?? 0.34) / 2 + r + 0.04) best = Math.min(best ?? Infinity, p.bounce);
  }
  return best;
}

/** Inside a kicker's take-off zone? */
function onKicker(hole: HoleDef, x: number, z: number) {
  for (const p of hole.pieces) {
    if (p.kind !== "strip" || !p.launch) continue;
    const dx = p.to[0] - p.from[0];
    const dz = p.to[2] - p.from[2];
    const l = Math.hypot(dx, dz) || 1;
    const t = ((x - p.from[0]) * dx + (z - p.from[2]) * dz) / (l * l);
    const off = ((x - p.from[0]) * -dz + (z - p.from[2]) * dx) / l;
    if (t > 0.3 && t < 1 + 0.8 / l && Math.abs(off) < p.width / 2 + 0.2) return true;
  }
  return false;
}

/** Where a dust devil is at time t. */
export function devilAt(p: Extract<Piece, { kind: "dustdevil" }>, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  const k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
  return {
    x: p.from[0] + (p.to[0] - p.from[0]) * k,
    y: p.from[1] + (p.to[1] - p.from[1]) * k,
    z: p.from[2] + (p.to[2] - p.from[2]) * k,
  };
}

function scaleSpin(b: RuleBody, k: number) {
  const w = b.angvel();
  b.setAngvel({ x: w.x * k, y: w.y, z: w.z * k }, true);
}

function rollWith(b: RuleBody, vx: number, vz: number, r: number) {
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
}

// ---------------------------------------------------------------- the rules

export interface RuleCtx {
  hole: HoleDef;
  radius: number;
  /** Cup-pull multiplier (Magnet raises it, Ballgrow sets 0). */
  cupPull: number;
  /** Riding in a minecart: no friction, no jump guard. */
  riding: boolean;
  /** Physics clock (for dust devils). */
  time: number;
  /**
   * Is there a wall, post, door or other obstacle touching a ball of radius r
   * at p? Returns the obstacle's surface normal on the ground plane (pointing
   * out towards the ball), {x: 0, z: 0} if touching but the normal is unknown,
   * or null if nothing is there.
   */
  nearObstacle?: (p: { x: number; y: number; z: number }, r: number) => { x: number; z: number; loose?: boolean; bowl?: (ix: number, iz: number, lift: number) => void } | null;
  /** The first obstacle on the way from p along the unit vector dir, within reach: how far, and its face's normal. */
  obstacleAhead?: (p: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, reach: number) => { d: number; n: { x: number; y: number; z: number } } | null;
  /** Another ball is close enough that a velocity change may be a ball-on-ball knock. */
  nearBall?: boolean;
  /** Is the powder keg (if the hole has one) standing, rather than just blown up? Default yes. */
  kegReady?: boolean;
  /** Told when the ball bounces off a wall or obstacle, with its into-the-wall speed (real balls only: sounds). */
  onWall?: (speed: number) => void;
  /** Lightning-charged this shot: burns through cobwebs. */
  charged?: boolean;
  /** On fire this shot. */
  fire?: boolean;
  /** Carrying a Bomb that's about to go off. */
  bomb?: boolean;
  /** Not this player's first putt: the open graves have been filled in (and the cup's less forgiving). */
  gravesShut?: boolean;
  /** A computer player's practice putt, which mustn't find out what a player couldn't know (which shell it is). */
  blind?: boolean;
  /** A Ghost ball: slips through the cat flap as it does through walls. */
  ghost?: boolean;
  /** Cobwebs burnt away this turn, and barrels bowled over this hole (indices into hole.pieces). */
  burnt?: ReadonlySet<number>;
  /** Called when a charged ball burns a web, or any ball bowls a barrel over. */
  burn?: (index: number) => void;
}

export type RuleEvent = "spiked" | "caught" | "swish" | "kickOver" | "cannonWide" | "tunnel" | "tunnelBack" | "washed" | "pad" | "desert" | "shot" | "grazed" | "stung" | "cannon" | "keg" | "kick" | PubRuleEvent | HauntEvent | HauntKnock | IslandEvent | IslandKnock | TheatreEvent | TheatreKnock | SpaceEvent | SpaceKnock | HotelEvent | HotelKnock | null;

/** A scorpion's size (length along its lane, height, width) unless the hole gives one. */
export const SCORPION_SIZE: [number, number, number] = [0.6, 0.2, 0.42];

/**
 * Where something shuttling along a lane is at physics time t (the same
 * easing the course uses to move it), and which way it's heading.
 */
export function moverAt(p: Extract<Piece, { kind: "mover" }>, t: number) {
  const { k, forward } = shuttle(p, t);
  const x = p.from[0] + (p.to[0] - p.from[0]) * k;
  const z = p.from[2] + (p.to[2] - p.from[2]) * k;
  return { x, y: p.from[1] + (p.to[1] - p.from[1]) * k + landRise(p.land, x, z), z, forward };
}

/**
 * The wind along a gusty lane at time t: which way it blows (+1 from→to, -1
 * back) and how hard (0..1). It follows the tumbleweed on the same lane, which
 * rolls fastest in mid-lane: the gust is strongest then and dies away as the
 * tumbleweed slows to turn round.
 */
export function windAt(p: Extract<Piece, { kind: "wind" }>, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  if (p.pulse) {
    // One fan, on then off: spins up and down over a fifth of a second.
    const s = u * p.period;
    const on = p.pulse * p.period;
    const k = s < on ? Math.min(1, s / 0.2, (on - s) / 0.2) : 0;
    return { sign: 1, gust: k * k * (3 - 2 * k) };
  }
  const s = Math.abs(Math.sin(u * Math.PI * 2));
  const calm = p.calm ?? 0;
  return { sign: u < 0.5 ? 1 : -1, gust: Math.min(1, Math.max(0, (s - calm) / (1 - calm)) * 1.25) };
}

/** Out of the wind (it's blowing along ux, uz), behind something? */
export const sheltered = (lee: { at: Vec2; r: number; long: number }[], ux: number, uz: number, x: number, z: number) =>
  lee.some(({ at, r, long }) => {
    const [dx, dz] = [x - at[0], z - at[1]];
    const down = dx * ux + dz * uz;
    return down > 0 && down < long && Math.abs(dx * uz - dz * ux) < r;
  });

/** A ball on spilt beer moving faster than this is past being steered by a fan's draught. */
const WIND_HERD_MAX = 1.0;

/** Is this revolver mid-volley at physics time t? */
export function revolverFiring(p: Extract<Piece, { kind: "revolver" }>, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  return u * p.period < (p.volley ?? 0.75);
}

/** Seconds until this revolver's next volley starts (0 while it's firing). */
export function revolverUntilNext(p: Extract<Piece, { kind: "revolver" }>, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  const s = u * p.period;
  return s < (p.volley ?? 0.75) ? 0 : p.period - s;
}

/** Seconds into the current volley (or -1 when it isn't firing). */
export function revolverVolleyTime(p: Extract<Piece, { kind: "revolver" }>, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  const s = u * p.period;
  return s < (p.volley ?? 0.75) ? s : -1;
}

/**
 * Lively knocks. Compares the ball's velocity with the end of the last step:
 * a sudden sideways change means it hit something.
 * - Off a wall, post, door or cart: bounce off it properly (Rapier alone lets a
 *   rolling ball's spin drive it back into the wall, so it dies or slides along),
 *   re-spin it to match, and pop it up a little off a really hard hit.
 * - Off nothing but the floor (a seam between two floor pieces, the edge of a
 *   plank): that's not a real knock, so carry on as before.
 */
function knockResponse(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number) {
  const pv = st.pv;
  const pp = st.pp;
  if (!pv || !pp) return;
  const v = b.linvel();
  const p = b.translation();
  // Teleported (shaft, reset, swap)? Not a knock.
  const moved = Math.hypot(p.x - pp.x, p.y - pp.y, p.z - pp.z);
  if (moved > (Math.hypot(v.x, v.y, v.z) + Math.hypot(pv.x, pv.y, pv.z)) * dt * 1.5 + 0.03) return;
  const dvx = v.x - pv.x;
  const dvz = v.z - pv.z;
  const dh = Math.hypot(dvx, dvz);
  const oldH = Math.hypot(pv.x, pv.z);
  if (dh < 0.35 || dh < oldH * 0.12) return;
  // A landing (mostly vertical change) is the floor's business.
  if (Math.abs(v.y - pv.y) > dh) return;
  let nx = dvx / dh;
  let nz = dvz / dh;
  if (pv.x * nx + pv.z * nz > -0.25) return;
  // Another ball right there: a ball-on-ball knock, which ballCollisions has already dealt with.
  if (ctx.nearBall) return;
  const hit = ctx.nearObstacle ? ctx.nearObstacle(p, ctx.radius) : { x: 0, z: 0 };
  // Knocked into something loose (a skittle): bowl it over and carry on
  // through, a little slower, rather than bouncing off it like a wall.
  if (hit?.loose) {
    const keep = Math.hypot(pv.x, pv.z) > 1.2 ? 0.72 : 0.3;
    b.setLinvel({ x: pv.x * keep, y: Math.min(v.y, Math.max(pv.y, 0)), z: pv.z * keep }, true);
    rollWith(b, pv.x * keep, pv.z * keep, ctx.radius);
    hit.bowl?.(pv.x * LOOSE_SHOVE, pv.z * LOOSE_SHOVE, 0.45);
    ctx.onWall?.(oldH);
    return;
  }
  if (!hit) {
    // Floor seam: keep going the way it was.
    b.setLinvel({ x: pv.x, y: Math.min(v.y, Math.max(pv.y, 0)), z: pv.z }, true);
    rollWith(b, pv.x, pv.z, ctx.radius);
    return;
  }
  // Bounce off the wall's real face. (The change in velocity alone is a poor
  // guide: friction at the contact drags it back along the wall, which tilts
  // it by 20°+ and sends the ball back the way it came, a dead "bump".)
  const hl = Math.hypot(hit.x, hit.z);
  if (hl > 0.5) {
    nx = hit.x / hl;
    nz = hit.z / hl;
  }
  bounceOff(b, st, ctx, pv, nx, nz);
}

/** Bounce the ball off a face with ground-plane normal (nx, nz) that it ran into at velocity pv. */
function bounceOff(b: RuleBody, st: RuleState, ctx: RuleCtx, pv: { x: number; y: number; z: number }, nx: number, nz: number) {
  const v = b.linvel();
  const p = b.translation();
  const vn = pv.x * nx + pv.z * nz; // < 0: it was heading into whatever it hit
  if (vn > -0.05) return;
  // Straight onto a cactus's spines: stuck fast.
  if (-vn > SPIKE_SPEED && spinesAt(ctx.hole, p.x, p.y, p.z, ctx.radius)) {
    b.setLinvel({ x: nx * 0.05, y: Math.min(v.y, 0), z: nz * 0.05 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    st.spiked = true;
    return;
  }
  // Bounce: keep the along-the-wall speed, send the into-the-wall speed back out.
  const tx = pv.x - vn * nx;
  const tz = pv.z - vn * nz;
  const outNow = v.x * nx + v.z * nz;
  // The low lips of a plank or gully are a gutter: glance off them and run on,
  // rather than ricocheting from side to side.
  const lipped = onLippedPath(ctx.hole, p.x, p.z);
  // Like a golf ball off a bank: angle in ≈ angle out (a touch flatter, as it
  // gives up some of its into-the-wall pace), and a glancing ball keeps
  // nearly all its speed along the wall. (Something that kicked it harder
  // than it came in, a bumper or a swinging door, keeps its kick.)
  // A dead wall (a pocket's leather back) soaks up the pace: the ball drops.
  const dead = lipped ? null : deadWallBounce(ctx.hole, p.x, p.z, ctx.radius);
  if (dead !== null) {
    const dx = tx * 0.5 + nx * -vn * dead;
    const dz = tz * 0.5 + nz * -vn * dead;
    b.setLinvel({ x: dx, y: Math.min(v.y, 0), z: dz }, true);
    rollWith(b, dx, dz, ctx.radius);
    ctx.onWall?.(-vn);
    return;
  }
  const e = lipped ? 0.3 : WALL_RESTITUTION;
  // A springy rubber rail fires it back out harder than it came in.
  const spring = !lipped && onSpringWall(ctx.hole, p.x, p.z, ctx.radius);
  const shield = !lipped && !spring && onSpringWall(ctx.hole, p.x, p.z, ctx.radius, "shield");
  const cushion = !lipped && !spring && onSpringWall(ctx.hole, p.x, p.z, ctx.radius, "cushion");
  const out = spring
    ? Math.max(outNow, -vn * 1.05 + SPRING_KICK)
    : cushion
      ? Math.max(outNow, -vn * CUSHION_RESTITUTION + CUSHION_KICK)
      : shield
        ? -vn * SHIELD_RESTITUTION
        : outNow > -vn * 1.05
        ? outNow
        : -vn * e;
  const keep = lipped || shield ? 1 : WALL_GLANCE_KEEP;
  let ox = tx * keep + nx * out;
  let oz = tz * keep + nz * out;
  if (shield) {
    const last = st.rung;
    const on = last && ctx.time - last.t < 3 && last.z - p.z > 4;
    // (Rattling about on the same one doesn't count.)
    if (!last || on || ctx.time - last.t > 0.3) st.rung = { n: on ? last.n + 1 : 1, z: p.z, t: ctx.time };
    if (on && st.rung!.n === 3 && ctx.hole.course === "haunted") {
      const cx = ctx.hole.cup[0] - p.x;
      const cz = ctx.hole.cup[2] - p.z;
      const speed = Math.max(SHIELD_BAT.from, Math.min(SHIELD_BAT.to, Math.hypot(ox, oz)));
      const off = ctx.hole.pieces.reduce((m, q) => (q.kind === "armour" && Math.abs(p.z - q.at[2]) < Math.abs(m) ? p.z - q.at[2] : m), 9);
      const a = Math.atan2(cz, cx) + off * SHIELD_BAT.askew;
      ox = Math.cos(a) * speed;
      oz = Math.sin(a) * speed;
    }
  }
  // The wall decides the hop, not the spin scraping up it: a really hard hit
  // pops the ball up a little, anything else stays on the ground.
  let oy = Math.min(v.y, Math.max(pv.y, 0));
  const smack = -vn - WALL_POP_SPEED;
  // (Not off the low lips of a plank: that would pop it straight out.)
  if (smack > 0 && !lipped && !shield) {
    oy = Math.max(oy, Math.min(1.6, 0.6 + smack * 0.1));
    st.air = Math.max(st.air, 0.3);
  }
  b.setLinvel({ x: ox, y: oy, z: oz }, true);
  rollWith(b, ox, oz, ctx.radius);
  ctx.onWall?.(-vn);
}

/**
 * Safety net: a ball whose centre has sunk well into the surface under it
 * (the physics engine can occasionally let one slip into a floor's mesh) is
 * lifted back on top. Not at the cup, where dropping in is the point.
 */
export function unsink(b: RuleBody, hole: HoleDef, r: number) {
  const p = b.translation();
  if (Math.hypot(p.x - hole.cup[0], p.z - hole.cup[2]) < CUP_RADIUS + r) return false;
  if (!onCourse(hole, p.x, p.z)) return false;
  const g = groundAt(hole, p.x, p.z, p.y + r * 0.5);
  if (g <= p.y - r * 0.6) return false;
  b.setTranslation({ x: p.x, y: g + r + 0.004, z: p.z }, true);
  const v = b.linvel();
  if (v.y < 0) b.setLinvel({ x: v.x, y: 0, z: v.z }, true);
  return true;
}

/** Bouncing off something at least this hard (units/s, into it) counts as hitting it: you can hear it. */
export const WALL_TOUCH = 0.6;

/** Nothing in the game sends a ball anywhere near this fast (the hardest putt is 26). */
export const IMPOSSIBLE_SPEED = 60;
/** How fast a squeezed ball pops free instead. */
const SQUEEZE_SPEED = 4;

/**
 * Pinned between something moving and a wall (a stagecoach, say), a ball can
 * be shot out by the physics engine at hundreds of units a second, right
 * across the course. Put it back where it was and let it pop out gently.
 */
function calmSqueeze(b: RuleBody, st: RuleState, r: number) {
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.y, v.z);
  if (speed < IMPOSSIBLE_SPEED) return;
  if (st.pp) b.setTranslation({ ...st.pp }, true);
  const k = SQUEEZE_SPEED / speed;
  b.setLinvel({ x: v.x * k, y: Math.min(v.y * k, 0), z: v.z * k }, true);
  rollWith(b, v.x * k, v.z * k, r);
  clearImpact(st);
}

/**
 * A really fast ball covers more than its own width in a step: enough to sink
 * past the middle of a thin wall, which then pushes it out of the far side. So
 * if its centre is about to reach a wall, set it against the face and bounce
 * it there and then, before the physics engine can lose track of it.
 */
function meetWall(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number) {
  if (!ctx.obstacleAhead) return;
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.y, v.z);
  if (speed * dt < ctx.radius) return;
  const dir = { x: v.x / speed, y: v.y / speed, z: v.z / speed };
  const p = b.translation();
  const hit = ctx.obstacleAhead(p, dir, speed * dt);
  // (Already in it? Then it's being pushed out: leave it be.)
  if (!hit || hit.d <= 0) return;
  // The top of a wall is something to land on, not to bounce off.
  const nh = Math.hypot(hit.n.x, hit.n.z);
  if (nh < 0.5) return;
  const nx = hit.n.x / nh;
  const nz = hit.n.z / nh;
  const into = -(dir.x * nx + dir.z * nz);
  if (into < 0.02) return;
  // How far along its path it touches the face (a step back if it already overlaps it).
  const s = Math.max(-ctx.radius, hit.d - ctx.radius / into);
  b.setTranslation({ x: p.x + dir.x * s, y: p.y, z: p.z + dir.z * s }, true);
  // (Nothing has pushed it back yet, so the bounce is all ours.)
  b.setLinvel({ x: 0, y: v.y, z: 0 }, true);
  bounceOff(b, st, ctx, { x: v.x, y: v.y, z: v.z }, nx, nz);
}

/**
 * One physics step of ball rules for a moving ball. Returns an event the
 * caller may want to react to (toast, penalty).
 */
/**
 * A ball on a rail with `grip` stays on it: where the rail tips over, so does
 * the way the ball's going, instead of it taking off and bouncing down.
 */
function hugRail(b: RuleBody, hole: HoleDef, r: number) {
  for (const p of hole.pieces) {
    if (p.kind !== "path" || !p.grip) continue;
    const pos = b.translation();
    if (surfaceOf(p, pos.x, pos.z) === null) continue;
    const { pts } = pathSamples(p);
    let i = 0;
    for (let k = 1; k < pts.length; k++) if ((pts[k].x - pos.x) ** 2 + (pts[k].z - pos.z) ** 2 < (pts[i].x - pos.x) ** 2 + (pts[i].z - pos.z) ** 2) i = k;
    const a = pts[Math.max(0, i - 1)];
    const c = pts[Math.min(pts.length - 1, i + 1)];
    const run = Math.hypot(c.x - a.x, c.z - a.z) || 1;
    const fall = (c.y - a.y) / run;
    const tilt = Math.hypot(1, fall);
    const y = pts[i].y + fall * (((pos.x - pts[i].x) * (c.x - a.x) + (pos.z - pts[i].z) * (c.z - a.z)) / run);
    const gap = pos.y - y - r * tilt;
    if (gap < -0.06 || gap > 0.3) continue;
    const v = b.linvel();
    // Along the rail (downhill and all), across it, and up off it.
    const tx = (c.x - a.x) / run;
    const tz = (c.z - a.z) / run;
    const flat = v.x * tx + v.z * tz;
    const off = (v.y - flat * fall) / tilt;
    if (off <= 0.02 && gap < 0.012) continue;
    const along = (flat + v.y * fall) / tilt;
    const side = -v.x * tz + v.z * tx;
    b.setLinvel({ x: (tx * along) / tilt - tz * side, y: (fall * along) / tilt, z: (tz * along) / tilt + tx * side }, true);
    if (gap > 0.004) b.setTranslation({ x: pos.x, y: y + r * tilt + 0.002, z: pos.z }, true);
  }
}

export function stepBallRules(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): RuleEvent {
  const { hole, radius: r } = ctx;
  stairClock.t = ctx.time;
  if (!ctx.riding) calmSqueeze(b, st, r);
  if (!ctx.riding && unsink(b, hole, r)) clearImpact(st);
  if (!ctx.riding) knockResponse(b, st, ctx, dt);
  else clearImpact(st);
  if (!ctx.riding) hugRail(b, hole, r);
  if (st.spiked) {
    st.spiked = false;
    clearImpact(st);
    return "spiked";
  }
  let pos = b.translation();
  let v = b.linvel();
  st.air = Math.max(0, st.air - dt);
  st.padCooldown = Math.max(0, st.padCooldown - dt);
  st.shotCooldown = Math.max(0, st.shotCooldown - dt);
  const bottom = pos.y - r;
  const ground = groundAt(hole, pos.x, pos.z, bottom + 0.2);
  const onGround = bottom < ground + 0.04;
  let event: RuleEvent = null;

  st.inSand = false;
  st.perched = false;
  // Rolling resistance (and sand) on the horizontal velocity.
  const hSpeed = Math.hypot(v.x, v.z);
  if (hSpeed > 0.0001 && Math.abs(v.y) < 1.5 && !ctx.riding) {
    let resist = ROLLING_RESISTANCE;
    let damp = 1;
    let grabbed = false;
    if (onGround) {
      for (const p of hole.pieces) {
        if (p.kind !== "path" || !p.slick) continue;
        const y = surfaceOf(p, pos.x, pos.z);
        if (y !== null && Math.abs(y - ground) < 0.03) {
          resist *= 0.2;
          // And hardly any drag: give back most of the body's air damping.
          damp = Math.exp(BALL_LINEAR_DAMPING * dt);
        }
        break;
      }
      // Bare dirt, rugs and cushions drag more than felt; spilt beer hardly at all.
      // (Later floors win where they overlap, so a rug can lie on the boards.)
      let surfaceK = 0;
      let slick = false;
      for (const p of hole.pieces) {
        if (p.kind !== "floor" || !p.surface) continue;
        const k = p.roll ?? SURFACE_RESISTANCE[p.surface];
        if (k === undefined) continue;
        const y = surfaceOf(p, pos.x, pos.z);
        if (y !== null && Math.abs(y - ground) < 0.03) {
          surfaceK = k;
          slick = p.surface === "slick";
        }
      }
      if (surfaceK) resist *= surfaceK;
      // Spilt beer barely slows a ball at all: hardly any air drag either.
      if (slick) damp = Math.exp(BALL_LINEAR_DAMPING * SLICK_DRAG_BACK * dt);
      // Drip puddles and oily boards lying on a floor (the Pub cellar and kitchen).
      if (hole.course === "pub" && slickPatchAt(hole, pos.x, pos.z, ground)) {
        resist *= 0.15;
        damp = Math.exp(BALL_LINEAR_DAMPING * 0.85 * dt);
      }
      for (const p of hole.pieces) {
        if (p.kind !== "sand") continue;
        const rim = p.at[1] + landRise(p.land, pos.x, pos.z);
        if (ground > rim + 0.02 || ground < rim - sandDepth(p) - 0.05) continue;
        const c = Math.cos(-(p.rotation ?? 0));
        const s = Math.sin(-(p.rotation ?? 0));
        const lx = (pos.x - p.at[0]) * c - (pos.z - p.at[2]) * s;
        const lz = (pos.x - p.at[0]) * s + (pos.z - p.at[2]) * c;
        if ((lx / p.radii[0]) ** 2 + (lz / p.radii[1]) ** 2 <= 1) {
          resist += SAND_RESISTANCE;
          damp = Math.exp(-SAND_DRAG * dt);
          // Sand swallows a slow ball: no creeping back and forth in the bowl.
          grabbed = hSpeed < SAND_GRAB_SPEED;
          break;
        }
      }
    }
    // Adrift with the gravity off: nothing slows it at all.
    // (Or frozen solid, in the corn, or on something somebody's spilt.)
    const drag = hole.course === "space" ? spaceDrag(st, hole, pos) : hole.course === "hotel" && onGround ? hotelDrag(hole, pos) : null;
    if (drag) {
      resist = drag.resist;
      damp = Math.exp(drag.back * dt);
    }
    const newH = grabbed ? 0 : Math.max(0, hSpeed * damp - resist * dt);
    const k = newH / hSpeed;
    b.setLinvel({ x: v.x * k, y: grabbed ? Math.min(v.y, 0) : v.y, z: v.z * k }, true);
    if (grabbed) b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    else scaleSpin(b, k);
    st.inSand = grabbed;
  }

  if (!ctx.riding && onGround) hugLips(hole, b, r);

  // The Pub's own pieces (cat flaps, poppers...): see pub/rules.ts.
  if (hole.course === "pub" && !ctx.riding) {
    const e = stepPubRules(b, st, ctx, dt);
    if (e) return e;
  }

  if (hole.course === "haunted" && !ctx.riding) {
    const e = stepHauntedRules(b, st, ctx, onGround, dt);
    if (e) {
      // (Or the next step would take the change of direction for a bad bounce, and put it right.)
      if (e === "kicked" || e === "zapped" || e === "mirrored" || e === "belled" || e === "hushed") clearImpact(st);
      return e;
    }
  }

  if (hole.course === "island" && !ctx.riding) {
    const e = stepIslandRules(b, st, ctx, onCourse(hole, pos.x, pos.z), onGround, dt);
    if (e) {
      if (e === "skimmed" || e === "snaked" || e === "clunked" || e === "toppled") clearImpact(st);
      return e;
    }
  }

  if (hole.course === "theatre" && !ctx.riding) {
    const before = b.linvel();
    const e = stepTheatreRules(b, st, ctx, onGround, dt);
    const after = b.linvel();
    // (Shoved about by something: not a bad bounce to be put right.)
    if (Math.hypot(after.x - before.x, after.z - before.z) > 0.5) clearImpact(st);
    if (e) return e;
  }

  if (hole.course === "space" && !ctx.riding) {
    const e = stepSpaceRules(b, st, ctx, onGround, dt);
    if (e) {
      if (SHOVED.has(e)) clearImpact(st);
      return e;
    }
  }

  if (hole.course === "hotel" && !ctx.riding) {
    const e = stepHotelRules(b, st, ctx, dt);
    if (e) {
      if (BUNDLED.has(e)) clearImpact(st);
      return e;
    }
  }

  for (const p of hole.pieces) {
    // Flowing water: drag the ball towards the current's speed and direction.
    if (p.kind === "current") {
      if (!currentFlowing(p, ctx.time)) continue;
      const [x1, z1] = p.from;
      const [x2, z2] = p.to;
      if (pos.x < Math.min(x1, x2) || pos.x > Math.max(x1, x2) || pos.z < Math.min(z1, z2) || pos.z > Math.max(z1, z2)) continue;
      if (pos.y > p.y + r + 0.03) continue; // airborne / above the water
      if (onBridge(hole.pieces, pos.x, pos.z)) continue;
      const vv = b.linvel();
      // A surge only catches a ball on the move: one already lying in the
      // channel (someone else's, from an earlier turn) is left where it is.
      if (p.period && Math.hypot(vv.x, vv.z) < 0.2 && st.stuckInWater === 0) continue;
      const k = Math.min(1, (p.drag ?? 1.4) * dt);
      const nx = vv.x + (p.dir[0] * p.speed - vv.x) * k;
      const nz = vv.z + (p.dir[1] * p.speed - vv.z) * k;
      b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
      rollWith(b, nx, nz, r);
      if (Math.hypot(vv.x, vv.z) < 0.35) st.stuckInWater += dt;
      else st.stuckInWater = 0;
      if (st.stuckInWater > 1.2) return "washed";
      continue;
    }
    // Mine shafts: roll into the entrance, pop out of the exit.
    if (p.kind === "tunnel") {
      const [ex, ey, ez] = shaftAt(p, ctx.time);
      if (Math.hypot(pos.x - ex, pos.z - ez) < (p.mouth ?? 0.32) && Math.abs(pos.y - (ey + r)) < 0.3) {
        const vv = b.linvel();
        const sp = Math.max(1.2, Math.hypot(vv.x, vv.z) * (p.speedFactor ?? 0.8));
        const [dx, dz] = p.exitDir;
        b.setTranslation({ x: p.exit[0] + dx * 0.35, y: p.exit[1] + r + 0.02, z: p.exit[2] + dz * 0.35 }, true);
        b.setLinvel({ x: dx * sp, y: 0, z: dz * sp }, true);
        rollWith(b, dx * sp, dz * sp, r);
        st.air = 0.3;
        clearImpact(st);
        return "tunnel";
      }
      // Into the exit the wrong way: back out of the entrance you came in by.
      if (p.twoWay) {
        const [dx, dz] = p.exitDir;
        const hx = p.exit[0] - dx * 0.05;
        const hz = p.exit[2] - dz * 0.05;
        const vv = b.linvel();
        const heading = vv.x * dx + vv.z * dz;
        if (Math.hypot(pos.x - hx, pos.z - hz) < 0.3 && Math.abs(pos.y - (p.exit[1] + r)) < 0.3 && heading < 0) {
          const sp = Math.max(1.2, Math.hypot(vv.x, vv.z) * (p.speedFactor ?? 0.8));
          const [ix, iz] = p.entranceDir;
          const l = Math.hypot(ix, iz) || 1;
          const ox = -ix / l;
          const oz = -iz / l;
          b.setTranslation({ x: p.entrance[0] + ox * 0.45, y: p.entrance[1] + r + 0.02, z: p.entrance[2] + oz * 0.45 }, true);
          b.setLinvel({ x: ox * sp, y: 0, z: oz * sp }, true);
          rollWith(b, ox * sp, oz * sp, r);
          st.air = 0.3;
          clearImpact(st);
          return "tunnelBack";
        }
      }
      continue;
    }
    // Six-shooters: a ball in the line of fire mid-volley is knocked up and away.
    if (p.kind === "revolver") {
      if (st.shotCooldown > 0 || !revolverFiring(p, ctx.time)) continue;
      const along = (pos.x - p.at[0]) * p.dir[0] + (pos.z - p.at[2]) * p.dir[1];
      const side = -(pos.x - p.at[0]) * p.dir[1] + (pos.z - p.at[2]) * p.dir[0];
      if (along < -0.1 || along > p.reach || Math.abs(side) > 0.17 + r || Math.abs(pos.y - (p.at[1] + r)) > 0.35) continue;
      const vv = b.linvel();
      // A fast ball takes a bullet in its stride (a glancing knock it rides
      // out in the gully); a slow one is knocked clean out of it.
      const [soft, hard] = p.tough ?? [4, 9];
      const tough = Math.max(0, Math.min(1, (Math.hypot(vv.x, vv.z) - soft) / (hard - soft)));
      st.nicked = true;
      const kick = 5 * (1 - 0.8 * tough);
      const keep = 0.35 + 0.6 * tough;
      const nx = vv.x * keep + p.dir[0] * kick;
      const nz = vv.z * keep + p.dir[1] * kick;
      b.setLinvel({ x: nx, y: 5 * Math.sqrt(GRAVITY_SCALE) * (1 - 0.9 * tough), z: nz }, true);
      rollWith(b, nx, nz, r);
      st.air = 0.6 * (1 - 0.8 * tough);
      st.shotCooldown = 0.6;
      clearImpact(st);
      event = tough > 0.6 ? "grazed" : "shot";
      continue;
    }
    // A scorpion with a sting: touch it and the ball is flung back away from the cup.
    if (p.kind === "mover" && p.sting) {
      if (st.shotCooldown > 0) continue;
      const c = moverAt(p, ctx.time);
      const [w, h, d] = p.size ?? SCORPION_SIZE;
      const lx = p.to[0] - p.from[0];
      const lz = p.to[2] - p.from[2];
      const l = Math.hypot(lx, lz) || 1;
      const rx = pos.x - c.x;
      const rz = pos.z - c.z;
      const along = (rx * lx + rz * lz) / l;
      const side = (-rx * lz + rz * lx) / l;
      if (Math.abs(along) > w / 2 + r + 0.04 || Math.abs(side) > d / 2 + r + 0.04) continue;
      if (pos.y - r > c.y + Math.max(h, 0.16) + 0.1 || pos.y < c.y - 0.2) continue;
      let ax = pos.x - hole.cup[0];
      let az = pos.z - hole.cup[2];
      if (Math.hypot(ax, az) < 0.25) {
        ax = hole.tee[0] - hole.cup[0];
        az = hole.tee[2] - hole.cup[2];
      }
      const al = Math.hypot(ax, az) || 1;
      const nx = (ax / al) * p.sting;
      const nz = (az / al) * p.sting;
      b.setLinvel({ x: nx, y: 2.6 * Math.sqrt(GRAVITY_SCALE), z: nz }, true);
      rollWith(b, nx, nz, r);
      st.air = 0.35;
      st.shotCooldown = 0.8;
      clearImpact(st);
      event = "stung";
      continue;
    }
    // The giant gun: roll into its breech and it'll do the rest.
    if (p.kind === "cannon") {
      if (Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < 0.26 && Math.abs(pos.y - (p.at[1] + r)) < 0.3) {
        const vv = b.linvel();
        const says = cannonSays(p, Math.hypot(vv.x, vv.z), !!st.nicked);
        st.nicked = false;
        return says;
      }
      continue;
    }
    // A powder keg: touch it and up it goes (and so do you).
    if (p.kind === "keg") {
      if (ctx.kegReady === false) continue;
      if (Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.radius + r + 0.05 && pos.y - r < p.at[1] + 0.6 && pos.y > p.at[1] - 0.1) return "keg";
      continue;
    }
    // A kicking horse: roll into its hind hooves and it boots you at the cup.
    if (p.kind === "kickhorse") {
      const h = hoofSpot(p);
      if (st.shotCooldown <= 0 && Math.hypot(pos.x - h.x, pos.z - h.z) < h.r + r && pos.y - r < p.at[1] + 0.3 && pos.y > p.at[1] - 0.1) {
        const vv = b.linvel();
        const sp = Math.hypot(vv.x, vv.z);
        // (One already lying there isn't bothering him.)
        if (p.temper && sp < 0.25) continue;
        const says = horseSays(p, sp);
        if (says === "swish") {
          st.shotCooldown = 1.5;
          b.setLinvel({ x: vv.x * 0.35, y: vv.y, z: vv.z * 0.35 }, true);
          rollWith(b, vv.x * 0.35, vv.z * 0.35, r);
          clearImpact(st);
          event = "swish";
          continue;
        }
        return says;
      }
      continue;
    }
    // A flap that only opens the other way.
    if (p.kind === "oneway") {
      const vv = b.linvel();
      if (!flapStops(p, pos, vv)) continue;
      b.setLinvel({ x: 0, y: Math.min(vv.y, 0), z: 0 }, true);
      b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      clearImpact(st);
      event = Math.hypot(vv.x, vv.z) > 0.4 ? "caught" : event;
      continue;
    }
    // Gusts along a windy lane push a rolling ball the way the wind blows.
    if (p.kind === "wind") {
      const dx = p.to[0] - p.from[0];
      const dz = p.to[2] - p.from[2];
      const l = Math.hypot(dx, dz) || 1;
      const ux = dx / l;
      const uz = dz / l;
      const along = (pos.x - p.from[0]) * ux + (pos.z - p.from[2]) * uz;
      const side = -(pos.x - p.from[0]) * uz + (pos.z - p.from[2]) * ux;
      const over = p.overhang ?? 1.3;
      if (along < -over || along > l + over || Math.abs(side) > p.width / 2) continue;
      if (pos.y - r > Math.max(p.from[1], p.to[1]) + 1 || pos.y - r < Math.min(p.from[1], p.to[1]) - 0.3) continue;
      const w = windAt(p, ctx.time);
      if (p.lee && sheltered(p.lee, ux * w.sign, uz * w.sign, pos.x, pos.z)) continue;
      // Softer at the edges of the strip.
      const edge = 1 - Math.max(0, Math.abs(side) / (p.width / 2) - 0.6) / 0.4;
      const vv = b.linvel();
      // It catches a rolling ball; one that's dying lets go, so it can settle
      // (rather than being blown to and fro across the lane for ever).
      let catchK = Math.min(1, Math.hypot(vv.x, vv.z) / 2.2);
      // A draught that only shifts a ball on spilt beer (where it shifts it even from rest).
      if (p.slickOnly) {
        const g = courseBelow(hole, pos.x, pos.z, pos.y - r + 0.05);
        if (g === null || !onGround || !slickPatchAt(hole, pos.x, pos.z, g)) continue;
        // Too quick and it skates straight through: a draught can't turn it
        // (unless it's already running down the trail, which it keeps doing).
        const sp = Math.hypot(vv.x, vv.z);
        const tx = p.to[0] - pos.x;
        const tz = p.to[2] - pos.z;
        const along = (vv.x * tx + vv.z * tz) / (Math.hypot(tx, tz) || 1);
        if (sp > WIND_HERD_MAX && !(along > 0.985 * sp && sp < 2.2)) continue;
        catchK = 1;
      }
      const a = p.strength * w.gust * edge * w.sign * catchK * dt;
      let nx = vv.x + ux * a;
      let nz = vv.z + uz * a;
      if (p.slickOnly) {
        // Down a trail of spilt beer the draught herds the ball to the far
        // end of the lane: it blows towards it, and the wet trail soaks up
        // any drift across the way.
        const tx = p.to[0] - pos.x;
        const tz = p.to[2] - pos.z;
        const tl = Math.hypot(tx, tz) || 1;
        const ax = tx / tl;
        const az = tz / tl;
        const vAlong = vv.x * ax + vv.z * az;
        const keep = Math.exp(-2.5 * dt);
        nx = ax * (vAlong + p.strength * w.gust * dt) + (vv.x - ax * vAlong) * keep;
        nz = az * (vAlong + p.strength * w.gust * dt) + (vv.z - az * vAlong) * keep;
      }
      b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
      if (onGround) rollWith(b, nx, nz, r);
      continue;
    }
    // Springboards.
    if (p.kind === "jumppad") {
      if (st.padCooldown > 0 || !onGround) continue;
      if (Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) > 0.36 || Math.abs(bottom - p.at[1]) > 0.08) continue;
      const vv = b.linvel();
      let hx = vv.x;
      let hz = vv.z;
      let h = Math.hypot(hx, hz);
      const push = p.push ?? 0;
      if (p.dir) {
        const l = Math.hypot(p.dir[0], p.dir[1]) || 1;
        hx = p.dir[0] / l;
        hz = p.dir[1] / l;
        h = Math.max(h, push);
      } else if (h > 1e-3) {
        hx /= h;
        hz /= h;
        h = Math.max(h, push);
      }
      b.setLinvel({ x: hx * h, y: p.lift * Math.sqrt(GRAVITY_SCALE), z: hz * h }, true);
      st.air = 2;
      st.padCooldown = 0.6;
      event = "pad";
      continue;
    }
    // Dust devils swirl the ball round and spit it out.
    if (p.kind === "dustdevil") {
      const c = devilAt(p, ctx.time);
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d > p.radius || Math.abs(pos.y - c.y) > 1 || d < 1e-4) continue;
      const w = 1 - d / p.radius;
      const vv = b.linvel();
      // Swirl (+x towards +z: clockwise seen from above), plus a slight outward fling.
      const tx = -dz / d;
      const tz = dx / d;
      const a = p.strength * 4 * w * dt;
      const nx = vv.x + tx * a + (dx / d) * a * 0.35;
      const nz = vv.z + tz * a + (dz / d) * a * 0.35;
      b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
      rollWith(b, nx, nz, r);
    }
  }

  // Cup suck: slow the ball and nudge it in as it rolls over/near the hole.
  pos = b.translation();
  {
    const cdx = hole.cup[0] - pos.x;
    const cdz = hole.cup[2] - pos.z;
    const dist = Math.hypot(cdx, cdz);
    const onGreen = pos.y < hole.cup[1] + r + 0.06 && pos.y > hole.cup[1] - CUP_DEPTH;
    // Magnet: a long-range draw towards the cup. It bends the ball's line in
    // and tugs it along without braking it, so it can't stall short; the
    // ordinary suck below (boosted too) does the slowing at the cup itself.
    if (ctx.cupPull > 1 && dist < MAGNET_RADIUS && dist > 1e-4 && Math.abs(pos.y - r - hole.cup[1]) < 0.35) {
      const w = 1 - dist / MAGNET_RADIUS;
      const ux = cdx / dist;
      const uz = cdz / dist;
      const vv = b.linvel();
      const along = vv.x * ux + vv.z * uz;
      const sx = vv.x - ux * along;
      const sz = vv.z - uz * along;
      const keep = Math.exp(-MAGNET_STEER * (0.4 + w) * dt);
      const a = MAGNET_ACCEL * (0.35 + 0.65 * w) * dt;
      // Don't run the ball past the cup at a gallop: only accelerate it in while it's slow.
      const pull = along < 1.8 ? a : 0;
      const nx = ux * (along + pull) + sx * keep;
      const nz = uz * (along + pull) + sz * keep;
      b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
      // Spin to match, or the old spin grips the felt and drags it back off line.
      rollWith(b, nx, nz, r);
    }
    const suck = ctx.cupPull > 1 ? ACE_SUCK : ctx.gravesShut ? CUP_SUCK : cupCatch(hole.catches);
    if (dist < suck.radius && onGreen && ctx.cupPull > 0) {
      const w = (1 - dist / suck.radius) * ctx.cupPull;
      const vv = b.linvel();
      const k = Math.exp(-suck.drag * w * dt);
      const pull = dist > 1e-4 ? (suck.accel * w * dt) / dist : 0;
      b.setLinvel({ x: vv.x * k + cdx * pull, y: vv.y, z: vv.z * k + cdz * pull }, true);
      // Bleed off spin too, or the leftover spin grips the felt and speeds the ball back up.
      scaleSpin(b, k);
      // On the lip: no hanging about. A slow ball overhanging the hole drops in.
      const vh = Math.hypot(vv.x, vv.z);
      if (dist < CUP_RADIUS + r * 0.9 && dist > 1e-4 && vh < 1.4 && pos.y > hole.cup[1] - r * 0.6) {
        const vv2 = b.linvel();
        const a = (suck.lip * ctx.cupPull * dt) / dist;
        b.setLinvel({ x: vv2.x + cdx * a, y: Math.min(vv2.y, 0), z: vv2.z + cdz * a }, true);
        if (vh < 0.35 && dist < CUP_RADIUS + r * 0.5) {
          // Teeter, then topple: rolled over the edge, not moved there.
          const vx = (cdx / dist) * 0.6;
          const vz = (cdz / dist) * 0.6;
          b.setLinvel({ x: vx, y: Math.min(vv2.y, 0), z: vz }, true);
          b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
        }
      }
    }
  }

  // No spontaneous hops: unless something launched it (kicker, spring, pad,
  // blast), the ball may only rise as fast as the surface under it does.
  pos = b.translation();
  v = b.linvel();
  if (onKicker(hole, pos.x, pos.z)) st.air = Math.max(st.air, 0.9);
  const nearCup = Math.hypot(pos.x - hole.cup[0], pos.z - hole.cup[2]) < CUP_RADIUS + r;
  if (st.air <= 0 && !ctx.riding && !nearCup && v.y > 0.35) {
    const h = Math.hypot(v.x, v.z);
    let expected = 0;
    if (h > 1e-3) {
      const e = 0.08;
      const maxY = pos.y - r + 0.35;
      const g0 = groundAt(hole, pos.x, pos.z, maxY);
      const g1 = groundAt(hole, pos.x + (v.x / h) * e, pos.z + (v.z / h) * e, maxY);
      // Only trust the slope when both samples are on the same surface (not off an edge).
      if (Math.abs(g1 - g0) < e * 0.8) expected = ((g1 - g0) / e) * h;
    }
    // Just come over a crest? It may keep the climb it had and take off.
    const allowed = Math.max(expected, st.climb, 0) + 0.35;
    if (v.y > allowed) b.setLinvel({ x: v.x, y: allowed, z: v.z }, true);
  }
  // How fast has the slope just behind a rolling ball been lifting it? (Fades
  // over a moment, so a ball can sail off the top of a rise.)
  st.climb *= Math.exp(-dt / 0.15);
  {
    const h = Math.hypot(v.x, v.z);
    if (onGround && h > 1e-3 && !ctx.riding) {
      const e = 0.08;
      const maxY = pos.y - r + 0.35;
      const g0 = groundAt(hole, pos.x - (v.x / h) * e, pos.z - (v.z / h) * e, maxY);
      const g1 = groundAt(hole, pos.x, pos.z, maxY);
      if (Math.abs(g1 - g0) < e * 0.8) st.climb = Math.max(st.climb, ((g1 - g0) / e) * h);
    }
  }
  if (!ctx.riding) meetWall(b, st, ctx, dt);
  // Remember this step's motion, to spot a knock off a wall next step.
  {
    const vv = b.linvel();
    const pp = b.translation();
    st.pv = { x: vv.x, y: vv.y, z: vv.z };
    st.pp = { x: pp.x, y: pp.y, z: pp.z };
  }
  // Off the course and onto the desert: out of bounds. That includes the
  // desert underneath a raised floor (inside its plinth), which is still
  // "over" the course but nowhere near its surface.
  if (hasGround(hole) && pos.y - r < GROUND_Y + 0.04 && !onCourseSurface(hole, pos, r) && !inPit(hole, pos.x, pos.z) && !overSunkenCourse(hole, pos, r))
    return "desert";
  return event;
}

/**
 * Livelier ball-on-ball knocks than Rapier's averaged restitution gives:
 * approaching pairs bounce apart (almost elastically) along the line of
 * centres, on the ground plane only so nothing gets flicked into the air.
 */
export function ballCollisions(
  balls: { body: RuleBody; radius: number }[],
  dt: number,
  restitution = 0.95,
  /** Told about each knock, with the closing speed (real balls only: sounds). */
  onKnock?: (speed: number) => void,
) {
  for (let i = 0; i < balls.length; i++) {
    const A = balls[i];
    if (!A.body.isEnabled()) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const B = balls[j];
      if (!B.body.isEnabled()) continue;
      const pa = A.body.translation();
      const pb = B.body.translation();
      if (Math.abs(pa.y - pb.y) > (A.radius + B.radius) * 0.8) continue;
      const dx = pb.x - pa.x;
      const dz = pb.z - pa.z;
      const d = Math.hypot(dx, dz);
      if (d < 1e-5) continue;
      const nx = dx / d;
      const nz = dz / d;
      const va = A.body.linvel();
      const vb = B.body.linvel();
      const vn = (vb.x - va.x) * nx + (vb.z - va.z) * nz; // < 0 when closing
      if (vn > -0.05) continue;
      if (d + vn * dt * 1.5 > A.radius + B.radius + 0.004) continue;
      const ma = A.body.mass() || 1;
      const mb = B.body.mass() || 1;
      const jImp = (-(1 + restitution) * vn) / (1 / ma + 1 / mb);
      const ax = va.x - (jImp / ma) * nx;
      const az = va.z - (jImp / ma) * nz;
      const bx = vb.x + (jImp / mb) * nx;
      const bz = vb.z + (jImp / mb) * nz;
      A.body.setLinvel({ x: ax, y: va.y, z: az }, true);
      B.body.setLinvel({ x: bx, y: vb.y, z: bz }, true);
      // Mostly rolling with its new velocity, but a ball keeps a little of the
      // spin it had: a striker that stops dead creeps on a touch after the
      // hit, and a ball knocked from rest skids a moment before it rolls.
      const spin = (body: RuleBody, vx: number, vz: number, r: number) => {
        const w = body.angvel();
        const k = 0.3;
        body.setAngvel({ x: vz / r + k * (w.x - vz / r), y: w.y * k, z: -vx / r + k * (w.z + vx / r) }, true);
      };
      spin(A.body, ax, az, A.radius);
      spin(B.body, bx, bz, B.radius);
      onKnock?.(-vn);
    }
  }
}

// ---------------------------------------------------------------- ride-on carts

/** Ride-on cart size (local: x along the track, z across, origin at the rim centre). */
export const CART = { L: 1.3, W: 1.0, H: 0.45, T: 0.12 };
/** A barmaid's serving tray: wider and much shallower than a minecart. */
export const TRAY = { L: 1.5, W: 1.1, H: 0.14, T: 0.06 };
/** Size of a ride-on cart or tray. */
export const cartSize = (piece: RideCartPiece) => {
  const k = piece.style === "tray" ? TRAY : CART;
  return piece.small ? { ...k, L: k.L * piece.small, W: k.W * piece.small } : k;
};

/** Where a cart at `cartPos` (track yaw from the piece) sees a ball: local coordinates. */
export function cartLocal(piece: RideCartPiece, cartPos: { x: number; y: number; z: number }, p: { x: number; y: number; z: number }) {
  const ax = piece.to[0] - piece.from[0];
  const az = piece.to[2] - piece.from[2];
  const l = Math.hypot(ax, az) || 1;
  const ux = ax / l;
  const uz = az / l;
  const dx = p.x - cartPos.x;
  const dz = p.z - cartPos.z;
  // local x along the track, local z across it (right-handed, y up)
  return { x: dx * ux + dz * uz, y: p.y - cartPos.y, z: -dx * uz + dz * ux };
}

/** Is a ball at local position `c` sitting inside the cart? */
export const inCart = (c: { x: number; y: number; z: number }, K = CART) =>
  Math.abs(c.x) < K.L / 2 - K.T && Math.abs(c.z) < K.W / 2 - K.T && c.y < 0.02 && c.y > -K.H - 0.05;

/** Is a ball at local position `c` coming in over the rim? */
export const overCart = (c: { x: number; y: number; z: number }, K = CART) =>
  Math.abs(c.x) < K.L / 2 + 0.05 && Math.abs(c.z) < K.W / 2 + 0.05 && c.y > -0.05 && c.y < 0.45;

/**
 * Should a ball's velocity over a cart's rim be taken as how it came in? Only
 * on the way in: once it has knocked off the far side (or hopped on the rim)
 * its heading changes sharply, and that's not the line it was putted on. A
 * slow ball still counts — it comes out slow.
 */
export function keepEntry(prev: { x: number; z: number } | undefined, v: { x: number; z: number }) {
  const h = Math.hypot(v.x, v.z);
  if (h < 0.05) return false;
  if (!prev) return true;
  const ph = Math.hypot(prev.x, prev.z);
  // Same heading (within ~25°) and not suddenly slower: still rolling in.
  return (prev.x * v.x + prev.z * v.z) / (ph * h) > 0.9 && h > ph * 0.7;
}

/**
 * Where and how a ball leaves the cart at the far end: over the dump-side rim
 * with the speed and heading it came in with (never back into the cart, and
 * always enough to clear the rim).
 */
export function cartRelease(piece: RideCartPiece, entry: { x: number; z: number } | undefined, radius: number) {
  const [dx, dz] = piece.dumpDir;
  const dl = Math.hypot(dx, dz) || 1;
  const ux = dx / dl;
  const uz = dz / dl;
  const K = cartSize(piece);
  // (Clear of the rim whichever way it's tipped: off its end if that's along the track, off its side if across it.)
  const tx = piece.to[0] - piece.from[0];
  const tz = piece.to[2] - piece.from[2];
  const tl = Math.hypot(tx, tz) || 1;
  const k = (Math.abs(ux * tx + uz * tz) * K.L + Math.abs(ux * tz - uz * tx) * K.W) / tl / 2 + 0.2;
  const pos = { x: piece.to[0] + ux * k, y: piece.to[1] + radius + 0.03, z: piece.to[2] + uz * k };
  // A tray just tips the ball out, gently, the way it's tipped.
  if (piece.pour !== undefined) return { pos, vel: { x: ux * piece.pour, y: 0, z: uz * piece.pour } };
  const v = entry ?? { x: ux * 1.5, z: uz * 1.5 };
  let vx = v.x;
  let vz = v.z;
  const along = vx * ux + vz * uz;
  if (along < 0) {
    vx -= 2 * along * ux;
    vz -= 2 * along * uz;
  }
  const out = vx * ux + vz * uz;
  if (out < 1.2) {
    vx += (1.2 - out) * ux;
    vz += (1.2 - out) * uz;
  }
  return { pos, vel: { x: vx, y: 0, z: vz } };
}

