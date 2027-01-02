// The daily round: the same few holes and the same twist for everybody, off
// nothing but the date, so there's no server to ask. Holes that want a key
// aren't in it (not everyone has them). Your best at each is kept on this device.
import { COURSES, OPEN_COURSES } from "./holes/courses";
import type { HoleDef } from "./holes/types";
import { TWIST_ORDER, gravityOf, type Twist } from "./twists";

/** What it's called, everywhere it's mentioned. */
export const DAILY_NAME = "Today's Special";
export const DAILY_HOLES = 5;

export interface Daily {
  /** "2026-03-14", by the clock here. */
  date: string;
  holes: HoleDef[];
  twist: Twist;
}

/** Numbers from a word, the same everywhere. */
function dealer(word: string) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const two = (n: number) => String(n).padStart(2, "0");
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** The twists come round in turn, so it's never the same one two days running. */
const twistOn = (date: string) => TWIST_ORDER[((daysBetween("2026-01-01", date) % TWIST_ORDER.length) + TWIST_ORDER.length) % TWIST_ORDER.length];

export function dailyFor(date = dayOf()): Daily {
  const next = dealer(`memgolf ${date}`);
  // Each from a different course.
  const courses = OPEN_COURSES.slice();
  const holes: HoleDef[] = [];
  while (holes.length < DAILY_HOLES && courses.length) {
    const [id] = courses.splice(Math.floor(next() * courses.length), 1);
    // (Nothing endless: it's meant to be over in five minutes.)
    // (Nor any where the moon makes no difference, on a day it's meant to.)
    const pool = COURSES[id].holes.filter((h) => h.par <= 4 && (twistOn(date) !== "moon" || gravityOf({ id: "moon", seed: 0 }, h) < 1));
    if (!pool.length) continue;
    holes.push(pool[Math.floor(next() * pool.length)]);
  }
  return { date, holes, twist: { id: twistOn(date), seed: Math.floor(next() * 1000) } };
}

export interface DailyCard {
  /** Best total against par, by date (the last few weeks of them). */
  best: Record<string, number>;
  /** Days running, up to and including `last`. */
  streak: number;
  last: string | null;
}

const KEY = "memgolf.daily.v1";
const KEEP = 30;
const NONE: DailyCard = { best: {}, streak: 0, last: null };

export function loadDaily(): DailyCard {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return c && typeof c === "object" && c.best ? { ...NONE, ...c } : NONE;
  } catch {
    return NONE;
  }
}

/** The run as it stands today: over, if yesterday was missed. */
export const streakNow = (c: DailyCard, today = dayOf()) => (c.last && daysBetween(c.last, today) <= 1 ? c.streak : 0);

/** A finished go at it. Says how it compares with the best so far today. */
export function saveDaily(date: string, diff: number): { best: number; beat: boolean; streak: number } {
  const c = loadDaily();
  const old = c.best[date];
  const best = Math.min(old ?? diff, diff);
  // (One finished after midnight is still its own day's.)
  const streak = c.last === date ? c.streak : c.last && daysBetween(c.last, date) === 1 ? c.streak + 1 : c.last && daysBetween(c.last, date) < 0 ? c.streak : 1;
  const all = { ...c.best, [date]: best };
  const kept = Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, KEEP));
  const last = c.last && c.last > date ? c.last : date;
  try {
    localStorage.setItem(KEY, JSON.stringify({ best: kept, streak, last }));
  } catch {
    /* private mode etc. */
  }
  return { best, beat: old === undefined || diff < old, streak };
}
