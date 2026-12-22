// Your best score on every hole, and how many times you've aced it, kept on
// this device. Only rounds with one person playing count (alone or against the
// CPUs), so passing the phone round doesn't muddle whose they are; and, like
// the best round, not practice.
import type { HoleDef } from "./holes/types";

export interface HoleRecord {
  best: number;
  aces: number;
}
export type HoleRecords = Record<string, HoleRecord | undefined>;

/** What a score did to the record: the first on this hole, a better one, or an ace (the how-many-eth). */
export interface RecordNews {
  /** The old best, if this beat it. */
  beat?: number;
  best: number;
  aces: number;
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

export function recordHole(id: string, strokes: number): RecordNews {
  const all = loadRecords();
  const old = all[id];
  const now: HoleRecord = { best: Math.min(old?.best ?? strokes, strokes), aces: (old?.aces ?? 0) + (strokes === 1 ? 1 : 0) };
  all[id] = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* no room, or private browsing: just don't keep it */
  }
  return { ...now, beat: old && strokes < old.best ? old.best : undefined };
}

/** How many of these holes have been aced at least once. */
export const holesAced = (records: HoleRecords, holes: HoleDef[]) => holes.filter((h) => records[h.id]?.aces).length;
