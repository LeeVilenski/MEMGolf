// Three things hidden on every hole, to be picked up by rolling over them. Each
// course has its own. Which have been found is kept on this device; like the
// records, only games with one person playing count, and not practice.
import type { CourseId } from "./holes/courses";
import type { HoleDef } from "./holes/types";
import { FINDS_A_HOLE } from "./spots";

export const FIND_NAME: Record<CourseId, { one: string; many: string; icon: string }> = {
  "wild-west": { one: "Sheriff's star", many: "sheriff's stars", icon: "⭐" },
  pub: { one: "Beer mat", many: "beer mats", icon: "🍺" },
  haunted: { one: "Tarot card", many: "tarot cards", icon: "🃏" },
  island: { one: "Doubloon", many: "doubloons", icon: "🪙" },
  theatre: { one: "Ticket stub", many: "ticket stubs", icon: "🎟️" },
  space: { one: "Mission patch", many: "mission patches", icon: "🚀" },
  hotel: { one: "Luggage label", many: "luggage labels", icon: "🏷️" },
};

/** By hole id: a bit for each of its three. */
export type Finds = Record<string, number | undefined>;

const KEY = "memgolf.finds.v1";

export function loadFinds(): Finds {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return all && typeof all === "object" ? all : {};
  } catch {
    return {};
  }
}

/** Keep one. Returns how many of this hole's have been found now. */
export function keepFind(hole: HoleDef, i: number) {
  const all = loadFinds();
  all[hole.id] = (all[hole.id] ?? 0) | (1 << i);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* no room, or private browsing: just don't keep it */
  }
  return foundOn(all, hole);
}

export const isFound = (all: Finds, hole: HoleDef, i: number) => !!((all[hole.id] ?? 0) & (1 << i));
export const foundOn = (all: Finds, hole: HoleDef) => Array.from({ length: FINDS_A_HOLE }, (_, i) => +isFound(all, hole, i)).reduce((a, b) => a + b, 0);
export const foundOf = (all: Finds, holes: HoleDef[]) => holes.reduce((n, h) => n + foundOn(all, h), 0);
