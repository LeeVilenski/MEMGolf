// Holes you need a key for: The Grand Bogey's, each opened by having enough
// stars (HoleDef.stars). A star's a star, whichever course it's from, the
// hotel's own included. What's open goes by this device's records; online, by
// the host's, and what they open's open to everybody.
import { ALL_HOLES } from "./holes/courses";
import type { HoleDef } from "./holes/types";

export const isOpen = (h: HoleDef, stars: number) => stars >= (h.stars ?? 0);
export const openHoles = (holes: HoleDef[], stars: number) => (holes.every((h) => isOpen(h, stars)) ? holes : holes.filter((h) => isOpen(h, stars)));
/** The next one of these that'll open. */
export const nextKey = (holes: HoleDef[], stars: number) => holes.find((h) => !isOpen(h, stars));
/** How many more stars it wants, in words. */
export const starsToGo = (h: HoleDef, stars: number) => {
  const n = (h.stars ?? 0) - stars;
  return `${n} more star${n === 1 ? "" : "s"}`;
};
/** Those that open on going from one number of stars to another. */
export const newlyOpen = (was: number, now: number) => ALL_HOLES.filter((h) => !isOpen(h, was) && isOpen(h, now));
