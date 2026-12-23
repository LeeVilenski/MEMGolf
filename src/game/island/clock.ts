// What the sea and the crabs are doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { ShellsPiece } from "../holes/islandTypes";

const ease = (x: number) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

// ------------------------------------------------------------------ the waves

/** The island's rhythm: four waves in this long, and the fourth's a big one. */
export const SWELL = 14;
const BEAT = SWELL / 4;
/** How long a wave takes to run up the beach, how long it hangs there, and how long it takes to run back. */
const RUN = { up: 0.9, hang: 0.5, back: 1.7 };
/** The sea starts drawing back this long before the big one. */
const DRAW = 2.2;

/** The latest wave: how long since it broke, and whether it's a big one. */
export function waveAt(t: number) {
  const u = ((t % SWELL) + SWELL) % SWELL;
  const n = Math.floor(u / BEAT);
  return { since: u - n * BEAT, big: n === 3 };
}
/** How far up the wet sand a wave is, `since` seconds after it broke (0 to 1). */
export const runUp = (since: number) => (since < 0 ? 0 : since < RUN.up ? ease(since / RUN.up) : 1 - ease((since - RUN.up - RUN.hang) / RUN.back));
/** Is it still on its way up (or hanging there)? */
export const rising = (since: number) => since >= 0 && since < RUN.up + RUN.hang;
/** How far up the beach a little wave and a big one get. */
export const REACH = { small: 1.5, big: 4.6 };
/** Seconds until the next big one breaks. */
export const untilBig = (t: number) => (((BEAT * 3 - t) % SWELL) + SWELL) % SWELL;
/** How far the sea has drawn back, before a big one (0 to 1). */
export function drawnBack(t: number) {
  const s = untilBig(t);
  return s < DRAW ? ease((DRAW - s) / (DRAW * 0.6)) : 1 - ease((SWELL - s) / 0.4);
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

/** The swaps of round n: pairs of places. The last ones see to it that it ends up where it should. */
const rounds = new Map<number, [number, number][]>();
function swapsOf(n: number) {
  let out = rounds.get(n);
  if (out) return out;
  out = [];
  let at = finish(n - 1);
  const PAIRS: [number, number][] = [[0, 1], [1, 2], [0, 2]];
  const many = 5 + (hash(n * 13 + 5) % 2);
  let last = -1;
  for (let i = 0; i < many - 1; i++) {
    let k = hash(n * 31 + i) % 3;
    if (k === last) k = (k + 1) % 3;
    last = k;
    const [a, b] = PAIRS[k];
    if (at === a) at = b;
    else if (at === b) at = a;
    out.push([a, b]);
  }
  const end = finish(n);
  out.push(at === end ? (([0, 1, 2].filter((x) => x !== at)) as [number, number]) : [Math.min(at, end), Math.max(at, end)]);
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
  const swaps = swapsOf(n);
  const slots = [finish(n - 1), ...[0, 1, 2].filter((x) => x !== finish(n - 1))];
  const each = p.shuffle / swaps.length;
  const u = Math.max(0, (s - p.show) / each);
  const xOf = (slot: number) => p.at[0] + (slot - 1) * p.gap;
  const at = slots.map((slot) => ({ x: xOf(slot), z: p.at[2], slot }));
  swaps.forEach(([a, b], i) => {
    if (u <= i) return;
    const k = ease(Math.min(1, (u - i) / 0.9));
    for (const c of at) {
      if (c.slot !== a && c.slot !== b) continue;
      const other = c.slot === a ? b : a;
      if (k >= 1) {
        c.slot = other;
        c.x = xOf(other);
        c.z = p.at[2];
      } else {
        // Round each other, one in front and one behind.
        c.x = xOf(c.slot) + (xOf(other) - xOf(c.slot)) * k;
        c.z = p.at[2] + Math.sin(k * Math.PI) * 0.75 * (c.slot === a ? 1 : -1);
      }
    }
  });
  return { phase, at, lift: phase === "show" ? ease(s / 0.35) * (1 - ease((s - p.show + 0.45) / 0.4)) : 0 };
}
