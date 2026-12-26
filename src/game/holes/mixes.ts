// The ready-made mixes on the Choose holes screen: each deals a random round from its own pool.
import { ALL_HOLES, holesById } from "./courses";
import { isOpen } from "../keys";
import type { HoleDef } from "./types";

export type MixId = "easy" | "novel" | "big" | "any";

export interface Mix {
  name: string;
  blurb: string;
  pool: HoleDef[];
  /** Where the rest come from when the pool runs out. */
  spare?: HoleDef[];
}

/** Par 2s and 3s that the Easy CPU gets round in 3.4 strokes or fewer on average, without blowing up (`npm run audit:cpu`). */
const EASY = [
  "ww-02", "ww-08", "ww-11", "ww-13", "ww-14", "ww-15", "ww-17",
  "pub-01", "pub-02", "pub-03", "pub-04", "pub-07", "pub-08", "pub-09", "pub-10", "pub-11",
  "haunted-1", "haunted-2", "haunted-5", "haunted-6",
  "island-1", "island-2", "island-4", "island-5",
];

/** One-offs: the holes built round something you won't find on any other. (Go through new holes for more: see AGENTS.md.) */
const NOVEL = [
  "ww-05", "ww-06", "ww-09", "ww-14", "ww-15", "ww-17",
  "pub-07", "pub-08", "pub-10", "pub-11", "pub-12", "pub-13", "pub-16", "pub-18",
  "haunted-5", "haunted-6", "haunted-9", "haunted-10", "haunted-12", "haunted-13", "haunted-14", "haunted-15", "haunted-16", "haunted-17",
  "island-2", "island-4", "island-6", "island-7", "island-9", "island-10", "island-11", "island-13", "island-15", "island-17",
  "theatre-2", "theatre-3", "theatre-4", "theatre-5", "theatre-6", "theatre-7", "theatre-9", "theatre-10", "theatre-11", "theatre-12", "theatre-13", "theatre-14", "theatre-15", "theatre-16", "theatre-17", "theatre-18",
  "space-1", "space-2", "space-3", "space-4", "space-5", "space-6", "space-8", "space-9",
  "space-10", "space-11", "space-12", "space-13", "space-14", "space-15", "space-16", "space-17", "space-18",
  "hotel-1", "hotel-2", "hotel-3", "hotel-4", "hotel-5", "hotel-6", "hotel-7", "hotel-8", "hotel-9", "hotel-10", "hotel-11", "hotel-12",
  "hotel-13", "hotel-14", "hotel-15", "hotel-16", "hotel-17", "hotel-18",
];

export const MIXES: Record<MixId, Mix> = {
  easy: { name: "Easy", blurb: "Gentle ones to get going", pool: holesById(EASY) },
  novel: { name: "Novel", blurb: "The odd and the one-offs", pool: holesById(NOVEL) },
  big: { name: "Big pars", blurb: "Long ones: par 5s and 6s first", pool: ALL_HOLES.filter((h) => h.par >= 5), spare: ALL_HOLES.filter((h) => h.par === 4) },
  any: { name: "Anything goes", blurb: "Completely random", pool: ALL_HOLES },
};
export const MIX_ORDER: MixId[] = ["easy", "novel", "big", "any"];

/** The most a mix deals. (Pick your own to play more.) */
export const MAX_DEAL = 18;

export function shuffle<T>(list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** `n` more holes from a mix, none of them in `have`, and none that want more than `stars` to open. */
function draw(mix: Mix, n: number, stars: number, have: HoleDef[] = []) {
  const left = (from: HoleDef[] = []) => shuffle(from.filter((h) => !have.includes(h) && isOpen(h, stars)));
  return shuffle([...left(mix.pool), ...left(mix.spare)].slice(0, n));
}

export const deal = (id: MixId, n: number, stars: number) => draw(MIXES[id], n, stars);

/** Make a dealt round longer or shorter, leaving the rest of it as it is. */
export const resize = (id: MixId, holes: HoleDef[], n: number, stars: number) =>
  n <= holes.length ? holes.slice(0, n) : [...holes, ...draw(MIXES[id], n - holes.length, stars, holes)];
