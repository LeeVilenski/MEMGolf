// What the sea and the crabs are doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { ShellsPiece, WavePiece } from "../holes/islandTypes";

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
