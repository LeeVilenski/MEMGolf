// What's been picked on the Choose holes screen, kept on this device.
import { COURSES, holesById, type CourseId } from "./holes/courses";
import { openHoles } from "./keys";
import { MAX_DEAL, MIXES, type MixId } from "./holes/mixes";
import type { HoleDef } from "./holes/types";

export interface HolePick {
  how: "course" | "mix" | "own";
  /** The last mix dealt, how many holes were asked for, and the holes (ids, in order). */
  mix: MixId | null;
  count: number;
  dealt: string[];
  /** Picked by hand (ids, in order). */
  own: string[];
}

export const DEFAULT_PICK: HolePick = { how: "course", mix: null, count: 9, dealt: [], own: [] };

/** The round as picked. (The course itself is the menu's: it's what's shown behind it. Holes that want more stars than these are left out.) */
export const pickedHoles = (p: HolePick, course: CourseId, stars: number): HoleDef[] =>
  openHoles(p.how === "course" ? COURSES[course].holes : holesById(p.how === "mix" ? p.dealt : p.own), stars);

const KEY = "memgolf.pick.v1";

export function savePick(p: HolePick) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode etc. */
  }
}

export function loadPick(): HolePick {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<HolePick> | null;
    if (!p) return DEFAULT_PICK;
    // (Any holes that have gone since are dropped.)
    const ids = (list: unknown) => (Array.isArray(list) ? holesById(list).map((h) => h.id) : []);
    const mix = p.mix && Object.hasOwn(MIXES, p.mix) ? p.mix : null;
    const dealt = mix ? ids(p.dealt) : [];
    return {
      how: p.how === "own" || (p.how === "mix" && dealt.length) ? p.how : "course",
      mix: dealt.length ? mix : null,
      count: Math.min(MAX_DEAL, Math.max(1, Math.floor(Number(p.count)) || DEFAULT_PICK.count)),
      dealt,
      own: ids(p.own),
    };
  } catch {
    return DEFAULT_PICK;
  }
}
