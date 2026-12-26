// Your best score on every hole, and how many times you've aced it, kept on
// this device. Only rounds with one person playing count (alone or against the
// CPUs), so passing the phone round doesn't muddle whose they are; and, like
// the best round, not practice.
import type { HoleDef } from "./holes/types";
import { ALL_HOLES, COURSES } from "./holes/courses";
import { CHALLENGES, PRIZES, countStars, earned, hasAce, holeStars, type Progress, type Reward } from "./challenges";
import type { BadgeId } from "./badges";
import { newlyOpen } from "./keys";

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
  /** An ace just now, with a Magnet's help: a one on the card, but not one for the collection. */
  assisted?: boolean;
  /** The first proper ace on this hole, and how many of the course's holes that makes. */
  firstAce?: { have: number; of: number };
  /** The hole's challenges (challenges.ts): done by now, and done for the first time with this score. */
  stars: boolean[];
  fresh: boolean[];
  /** What the new stars (or a full set of aces) unlocked. */
  unlocked: Reward[];
  /** The holes they opened (keys.ts). */
  keys: HoleDef[];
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

export function recordHole(hole: HoleDef, strokes: number, clean: boolean, assisted = false): RecordNews {
  const all = loadRecords();
  const id = hole.id;
  const old = all[id];
  const had = holeStars(old, hole);
  const soFar = progress(all);
  const yours = new Set(PRIZES.filter((r) => earned(r, soFar)));
  const now: HoleRecord = { best: Math.min(old?.best ?? strokes, strokes), aces: (old?.aces ?? 0) + (strokes === 1 && !assisted ? 1 : 0), clean: !!old?.clean || clean };
  all[id] = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* no room, or private browsing: just don't keep it */
  }
  const stars = holeStars(now, hole);
  const has = progress(all);
  const first = now.aces === 1 && !old?.aces;
  const mates = ALL_HOLES.filter((h) => h.course === hole.course);
  const have = holesAced(all, mates);
  return {
    best: now.best,
    aces: now.aces,
    beat: old && strokes < old.best ? old.best : undefined,
    stars,
    assisted: strokes === 1 && assisted,
    firstAce: first ? { have, of: mates.length } : undefined,
    fresh: stars.map((s, i) => s && !had[i]),
    unlocked: PRIZES.filter((r) => !yours.has(r) && earned(r, has)),
    keys: newlyOpen(soFar.stars, has.stars),
  };
}

/** How many of these holes have been aced at least once. */
export const holesAced = (records: HoleRecords, holes: HoleDef[]) => holes.filter((h) => hasAce(records[h.id])).length;

/** How far along these records get you towards the rewards (with these badges). */
export const progress = (records: HoleRecords, badges: ReadonlySet<BadgeId> = new Set()): Progress => ({
  stars: countStars(records, ALL_HOLES),
  courseStars: (c) => ({ have: countStars(records, COURSES[c].holes), half: Math.ceil((COURSES[c].holes.length * CHALLENGES.length) / 2) }),
  acedAll: (c) => holesAced(records, COURSES[c].holes) === COURSES[c].holes.length,
  badges,
});
