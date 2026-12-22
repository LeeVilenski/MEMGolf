// Your best score on every hole, and how many times you've aced it, kept on
// this device. Only rounds with one person playing count (alone or against the
// CPUs), so passing the phone round doesn't muddle whose they are; and, like
// the best round, not practice.
import type { HoleDef } from "./holes/types";
import { ALL_HOLES } from "./holes/courses";
import { REWARDS, countStars, holeStars, type Reward } from "./challenges";

export interface HoleRecord {
  best: number;
  aces: number;
  /** Finished it once without touching a wall or taking a penalty. */
  clean?: boolean;
}
export type HoleRecords = Record<string, HoleRecord | undefined>;

/** What a score did to the record: the first on this hole, a better one, or an ace (the how-many-eth). */
export interface RecordNews {
  /** The old best, if this beat it. */
  beat?: number;
  best: number;
  aces: number;
  /** The hole's challenges (challenges.ts): done by now, and done for the first time with this score. */
  stars: boolean[];
  fresh: boolean[];
  /** What the new stars unlocked. */
  unlocked: Reward[];
}

const KEY = "memgolf.holes.v1";

export function loadRecords(): HoleRecords {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return all && typeof all === "object" ? all : {};
  } catch {
    return {};
  }
}

export function recordHole(hole: HoleDef, strokes: number, clean: boolean): RecordNews {
  const all = loadRecords();
  const id = hole.id;
  const old = all[id];
  const had = holeStars(old, hole);
  const before = countStars(all, ALL_HOLES);
  const now: HoleRecord = { best: Math.min(old?.best ?? strokes, strokes), aces: (old?.aces ?? 0) + (strokes === 1 ? 1 : 0), clean: !!old?.clean || clean };
  all[id] = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* no room, or private browsing: just don't keep it */
  }
  const stars = holeStars(now, hole);
  const after = countStars(all, ALL_HOLES);
  return {
    best: now.best,
    aces: now.aces,
    beat: old && strokes < old.best ? old.best : undefined,
    stars,
    fresh: stars.map((s, i) => s && !had[i]),
    unlocked: REWARDS.filter((r) => r.stars > before && r.stars <= after),
  };
}

/** How many of these holes have been aced at least once. */
export const holesAced = (records: HoleRecords, holes: HoleDef[]) => holes.filter((h) => records[h.id]?.aces).length;
