// What the sea and the crabs are doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { JelliesPiece, PythonPiece, RiverPiece, ShellsPiece, TreasurePiece, WavePiece } from "../holes/islandTypes";
import type { Vec2, Vec3 } from "../holes/types";

const ease = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

// ------------------------------------------------------------------ the waves

/** How the sea behaves: seconds between waves; how long one takes to run up the beach, hang there and run back; how far up it gets. */
export const SEA = {
  swell: 4,
  up: 1.9,
  hang: 0.2,
  back: 1.2,
  reach: 5.5,
  /** It comes in at a slant: this much along the shore for each foot up it. */
  along: 3.3,
  /** Past the end of the boat it curls in: how fast, for each foot a second the front's moving. */
  curl: 1.5,
  /** How hard it takes hold of a ball coming in, and going out. */
  grip: 6,
  suck: 0.8,
  /** The beach slopes down to it. */
  slope: 1.4,
};

/** The latest wave: which one, and how long since it broke. */
export function waveAt(t: number) {
  const n = Math.floor(t / SEA.swell);
  return { n, since: t - n * SEA.swell };
}
/** How far up the beach a wave is, `since` seconds after it broke (0 to 1). */
export const runUp = (since: number) => (since < 0 ? 0 : since < SEA.up ? ease(since / SEA.up) : 1 - ease((since - SEA.up - SEA.hang) / SEA.back));
/** How far the sea has drawn back, ready for the next (0 to 1). */
export function drawnBack(t: number) {
  const { since } = waveAt(t);
  const quiet = SEA.up + SEA.hang + SEA.back;
  return since < 0.4 ? 1 - ease(since / 0.4) : ease((since - quiet) / Math.max(0.1, SEA.swell - quiet));
}

/** How far up the page (z) the water's edge is, at x. The wreck and its logs keep it out. */
export function waterline(p: WavePiece, x: number, t: number) {
  const z = p.wet[3] - runUp(waveAt(t).since) * SEA.reach;
  return x > p.lee[0] && x < p.lee[2] ? Math.max(z, p.lee[3]) : z;
}

/** Which way the water's going at (x, z), in ft/s, or null if there's none there. */
export function waterAt(p: WavePiece, x: number, z: number, t: number): { x: number; z: number; coming: boolean } | null {
  const { since } = waveAt(t);
  if (since > SEA.up + SEA.hang + SEA.back || z < waterline(p, x, t)) return null;
  const rate = ((runUp(since + 0.01) - runUp(since - 0.01)) / 0.02) * SEA.reach;
  if (since > SEA.up) return { x: 0, z: -rate, coming: false };
  const past = ease((x - p.lee[2] + 1.2) / 1.8);
  const dx = p.cove[0] - x;
  const dz = p.cove[1] - z;
  const l = Math.hypot(dx, dz) || 1;
  const k = past * SEA.curl * Math.min(1, l);
  return { x: SEA.along * rate * (1 - past) + (dx / l) * k * rate, z: -rate * (1 - past) + (dz / l) * k * rate, coming: true };
}

// ------------------------------------------------------------------ the shells

const hash = (n: number) => {
  let x = Math.imul((n | 0) + 0x5bd1e995, 0x9e3779b1);
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
};
/** Which place (0 to 2) the crab with the pipe finishes round n in. */
const finish = (n: number) => hash(n * 7 + 3) % 3;

/** One move of the shuffle: where the crab in each place goes. */
type Move = [number, number, number];
const SWAPS: Move[] = [[1, 0, 2], [0, 2, 1], [2, 1, 0]];
/** All three at once, round to the left or the right. */
const TURNS: Move[] = [[1, 2, 0], [2, 0, 1]];
/** The moves of round n. The last one sees to it that the right crab ends up where it should. */
const rounds = new Map<number, Move[]>();
function movesOf(n: number, many: number) {
  let out = rounds.get(n);
  if (out) return out;
  out = [];
  let at = finish(n - 1);
  let last = -1;
  for (let i = 0; i < many - 1; i++) {
    const turn = hash(n * 17 + i * 5) % 3 === 0;
    let k = hash(n * 31 + i) % (turn ? 2 : 3);
    if (!turn && k === last) k = (k + 1) % 3;
    last = turn ? -1 : k;
    const m = (turn ? TURNS : SWAPS)[k];
    at = m[at];
    out.push(m);
  }
  const end = finish(n);
  out.push([...SWAPS, ...TURNS].find((m) => m[at] === end && (at !== end || m[(at + 1) % 3] !== (at + 1) % 3))!);
  if (rounds.size > 40) rounds.clear();
  rounds.set(n, out);
  return out;
}

export type ShellPhase = "show" | "shuffle" | "guess";

/**
 * Where the three crabs are (x, z), and what they're up to. The first is the
 * one with the pipe; `lift` is how far its shell's up.
 */
export function shellsAt(p: ShellsPiece, t: number) {
  const n = Math.floor(t / p.period);
  const s = t - n * p.period;
  const phase: ShellPhase = s < p.show ? "show" : s < p.show + p.shuffle ? "shuffle" : "guess";
  const moves = movesOf(n, p.moves);
  const slots = [finish(n - 1), ...[0, 1, 2].filter((x) => x !== finish(n - 1))];
  const each = p.shuffle / moves.length;
  const u = Math.max(0, (s - p.show) / each);
  const xOf = (slot: number) => p.at[0] + (slot - 1) * p.gap;
  const at = slots.map((slot) => ({ x: xOf(slot), z: p.at[2], slot }));
  moves.forEach((m, i) => {
    if (u <= i) return;
    const k = ease(Math.min(1, (u - i) / 0.92));
    for (const c of at) {
      const to = m[c.slot];
      if (to === c.slot) continue;
      if (k >= 1) {
        c.slot = to;
        c.x = xOf(to);
        c.z = p.at[2];
      } else {
        // Round each other: those going right in front, those going left behind.
        c.x = xOf(c.slot) + (xOf(to) - xOf(c.slot)) * k;
        c.z = p.at[2] + Math.sin(k * Math.PI) * 0.7 * (to > c.slot ? 1 : -1);
      }
    }
  });
  return { phase, at, lift: phase === "show" ? ease(s / 0.25) * (1 - ease((s - p.show + 0.3) / 0.28)) : 0 };
}

// ------------------------------------------------------------------ the pelican

/** Seconds between dives, how long she's in the crate for, and how long a ball can sit there before it's tipped out. */
export const PELICAN = { period: 5, snatch: 0.45, wait: 1.15, down: 0.95, up: 1.3 };
/** How far through her dive she is: 1 when her beak's in the crate, 0 up at the top. */
export function dive(t: number) {
  const s = ((t % PELICAN.period) + PELICAN.period) % PELICAN.period;
  if (s < PELICAN.snatch) return 1;
  const up = (s - PELICAN.snatch) / PELICAN.up;
  const down = (s - (PELICAN.period - PELICAN.down)) / PELICAN.down;
  return Math.max(1 - ease(up), down > 0 ? down * down : 0);
}
export const snatching = (t: number) => ((t % PELICAN.period) + PELICAN.period) % PELICAN.period < PELICAN.snatch;

// ------------------------------------------------------------------ the treasure

/** Where a pair of the map's lines cross. */
export function crossing(p: TreasurePiece, spot: number): Vec2 {
  const [[a, b], [c, d]] = p.lines[spot % p.lines.length].map((l) => l.map((i) => p.marks[i].at));
  const k = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / ((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

// ------------------------------------------------------------------ the ship

/** Seconds she takes to roll there and back; how hard that pulls on a ball (ft/s²); how far she's seen to lean; and the pace below which a ball sticks. */
export const ROLL = { period: 6, pull: 4.6, lean: 0.085, stick: 0.8 };
/** Which way the deck's leaning: 1 is right down to the south side, -1 to the north. */
export const lean = (t: number) => Math.sin((t / ROLL.period) * Math.PI * 2);

// ------------------------------------------------------------------ the python

/** He yawns every few seconds. */
export const YAWN = { period: 5, open: 1.5 };
/** How wide his mouth is (0 to 1). */
export function yawn(t: number) {
  const s = ((t % YAWN.period) + YAWN.period) % YAWN.period;
  return Math.max(0, Math.min(1, s / 0.3, (YAWN.open + 0.3 - s) / 0.3));
}
/** A ball fits. */
export const gaping = (t: number) => yawn(t) > 0.5;
/** Points along him from his mouth to his tail (x, z), smoothed. */
export function alongPython(p: PythonPiece) {
  return [[p.mouth[0], p.mouth[2]] as Vec2, ...p.body];
}

// ------------------------------------------------------------------ the river

/** How fast it runs in the middle, how much of that it does along the far bank, and how hard it takes hold. */
export const RIVER_FLOW = { fast: 5.8, far: 0.5, grip: 0.8, pool: 4.2, hold: 4.5 };
/** Which way the river's going at (x, z), in ft/s, or null off it. */
export function flowAt(p: RiverPiece, x: number, z: number, cup: Vec2): { x: number; z: number; pool: number } | null {
  const [x1, z1, x2, z2] = p.water;
  if (x < x1 || x > x2 || z < z1 || z > z2) return null;
  const across = (z - z1) / (z2 - z1);
  // Slack at the edges, quick in the middle, easier along the far bank.
  const edge = Math.min(1, Math.min(z - z1, z2 - z) / 0.7);
  const speed = RIVER_FLOW.fast * (0.35 + 0.65 * edge) * (RIVER_FLOW.far + (1 - RIVER_FLOW.far) * ease((across - 0.18) / 0.3));
  const d = Math.hypot(x - p.pool.at[0], z - p.pool.at[1]);
  const pool = 1 - ease((d - p.pool.radius * 0.6) / (p.pool.radius * 0.4));
  const cx = cup[0] - x;
  const cz = cup[1] - z;
  const l = Math.hypot(cx, cz) || 1;
  return { x: speed * (1 - pool) + (cx / l) * RIVER_FLOW.pool * pool, z: (cz / l) * RIVER_FLOW.pool * pool, pool };
}

// ------------------------------------------------------------------ the back nine

const phase = (t: number, period: number) => ((t % period) + period) % period;

/** The blowholes: seconds between one going off and it going again, how long till the next one along goes, and how long a ball's in the way of it. */
export const BLOW = { period: 5, apart: 1, open: 0.4 };
/** Seconds since blowhole i last went off. */
export const sinceBlow = (i: number, t: number) => phase(t - i * BLOW.apart, BLOW.period);
export const blowing = (i: number, t: number) => sinceBlow(i, t) < BLOW.open;

/** The wind gets up every so often, and holds. */
export const GUST = { period: 7, rise: 1.2, hold: 1.6, fall: 1.4 };
/** How hard it's blowing (0 to 1). */
export function gust(t: number) {
  const s = phase(t, GUST.period);
  return ease(s / GUST.rise) * (1 - ease((s - GUST.rise - GUST.hold) / GUST.fall));
}

/** Where a jellyfish is. (Only the first goes anywhere: in to the ledge and out again.) */
export function jellyAt(p: JelliesPiece, i: number, t: number): Vec3 {
  const [x, y, z] = p.at[i];
  return i ? p.at[i] : [x - p.drift * (0.5 - 0.5 * Math.cos((t / 5) * Math.PI * 2)), y, z];
}

/** The rope bridge, swinging: which way it's pushing (ft/s²). */
export const sway = (t: number) => Math.sin(t * 2.1) * 2;

/** The mountain: seconds between eruptions, how long each is, and how long it grumbles first. */
export const MOUNTAIN = { period: 14, blow: 0.5, warn: 3 };
export const sinceErupt = (t: number) => phase(t, MOUNTAIN.period);
export const erupting = (t: number) => sinceErupt(t) < MOUNTAIN.blow;
/** How hard it's grumbling (0 to 1). */
export const grumble = (t: number) => ease((sinceErupt(t) - MOUNTAIN.period + MOUNTAIN.warn) / MOUNTAIN.warn);
