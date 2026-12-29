// Three challenges on every hole, each worth a star, and what the stars unlock
// (things for the golfer to wear, putters, ball designs and trails), along with
// what comes with a course's aces and with badges (badges.ts). Stars are worked out from the
// hole records (records.ts), so there's nothing more to keep.
import type { HoleDef, Theme } from "./holes/types";
import type { BadgeId } from "./badges";
import type { BallDesign, HatId, OutfitId, Player, PutterId, SpecsId, TrailId } from "./players";
import type { HoleRecord, HoleRecords } from "./records";

export interface Challenge {
  id: "par" | "under" | "clean";
  label: (hole: HoleDef) => string;
  done: (r: HoleRecord, hole: HoleDef) => boolean;
}

/** Holes that can't be finished without a bounce (or only by a crawl of tiny putts): one is allowed. */
const ONE_WALL = new Set(["ww-03", "ww-05", "pub-17"]);
export const wallsAllowed = (hole: HoleDef) => (ONE_WALL.has(hole.id) ? 1 : 0);

/**
 * Has this ball kept to the "no walls" challenge so far? An ace always has: many
 * of them are bank shots, and nobody should lose a star for the best shot on the hole.
 */
export const isClean = (hole: HoleDef, ball: { walls: number; penalties: number; strokes?: number; holed?: boolean }) =>
  ball.penalties === 0 && (ball.walls <= wallsAllowed(hole) || (ball.strokes === 1 && !!ball.holed));

export const CHALLENGES: Challenge[] = [
  { id: "par", label: () => "Par or better", done: (r, h) => r.best <= h.par },
  { id: "under", label: (h) => (h.par === 2 ? "Hole in one" : "Under par"), done: (r, h) => r.best < h.par },
  { id: "clean", label: (h) => (wallsAllowed(h) ? "One wall at most, no penalties" : "No walls or penalties"), done: (r) => !!r.clean },
];

/** Which of a hole's challenges are done, in CHALLENGES order. */
export const holeStars = (r: HoleRecord | undefined, hole: HoleDef) => CHALLENGES.map((c) => !!r && c.done(r, hole));

export const countStars = (records: HoleRecords, holes: HoleDef[]) =>
  holes.reduce((n, h) => n + holeStars(records[h.id], h).filter(Boolean).length, 0);

/** Something to wear or play with, and the slot it goes in. */
export type Item =
  | { kind: "ball"; id: BallDesign }
  | { kind: "trail"; id: TrailId }
  | { kind: "outfit"; id: OutfitId }
  | { kind: "hat"; id: HatId }
  | { kind: "specs"; id: SpecsId }
  | { kind: "putter"; id: PutterId };
export type ItemKind = Item["kind"];

/**
 * Earned with `stars` from anywhere; or (stars is then 0) by acing every hole of a course
 * (`aces`), with half of a course's own stars (`half`), or with a badge (badges.ts).
 */
export type Reward = { name: string; stars: number; aces?: Theme; half?: Theme; badge?: BadgeId } & Item;

/** What's been done so far, as far as rewards go (records.ts works it out). */
export interface Progress {
  stars: number;
  /** Stars on one course, and how many make half. */
  courseStars: (course: Theme) => { have: number; half: number };
  acedAll: (course: Theme) => boolean;
  badges: ReadonlySet<BadgeId>;
}

/** Aced it fair and square at least once. */
export const hasAce = (r: HoleRecord | undefined) => (r?.aces ?? 0) > 0;

/** Is this reward yours yet? */
export function earned(r: Reward, p: Progress) {
  if (r.aces) return p.acedAll(r.aces);
  if (r.half) return p.courseStars(r.half).have >= p.courseStars(r.half).half;
  if (r.badge) return p.badges.has(r.badge);
  return p.stars >= r.stars;
}

/** For stars from any course, in the order they're earned: something every few holes to begin with, and the last for all 378. */
export const REWARDS: Reward[] = [
  { kind: "ball", id: "stripe", name: "Stripe", stars: 3 },
  { kind: "hat", id: "visor", name: "Visor", stars: 5 },
  { kind: "outfit", id: "hawaiian", name: "Hawaiian", stars: 8 },
  { kind: "trail", id: "sparkle", name: "Sparkle", stars: 11 },
  { kind: "ball", id: "beach", name: "Beach ball", stars: 15 },
  { kind: "putter", id: "hickory", name: "Hickory", stars: 19 },
  { kind: "outfit", id: "cowboy", name: "Cowboy", stars: 24 },
  { kind: "hat", id: "party", name: "Party hat", stars: 29 },
  { kind: "ball", id: "eight", name: "Eight ball", stars: 34 },
  { kind: "trail", id: "bubbles", name: "Bubbles", stars: 40 },
  { kind: "outfit", id: "landlord", name: "Landlord", stars: 46 },
  { kind: "specs", id: "shades", name: "Shades", stars: 52 },
  { kind: "ball", id: "marble", name: "Marble", stars: 58 },
  { kind: "hat", id: "bobble", name: "Bobble hat", stars: 65 },
  { kind: "outfit", id: "sheriff", name: "Sheriff", stars: 72 },
  { kind: "putter", id: "candy", name: "Candy cane", stars: 79 },
  { kind: "ball", id: "gold", name: "Gold", stars: 86 },
  { kind: "trail", id: "petals", name: "Petals", stars: 93 },
  { kind: "outfit", id: "champion", name: "Champion", stars: 100 },
  { kind: "ball", id: "melon", name: "Watermelon", stars: 115 },
  { kind: "hat", id: "topper", name: "Top hat", stars: 130 },
  { kind: "putter", id: "neon", name: "Neon", stars: 145 },
  { kind: "outfit", id: "plusfours", name: "Old-timer", stars: 160 },
  { kind: "trail", id: "confetti", name: "Confetti", stars: 180 },
  { kind: "ball", id: "football", name: "Football", stars: 200 },
  { kind: "specs", id: "aviators", name: "Aviators", stars: 220 },
  { kind: "hat", id: "propeller", name: "Propeller hat", stars: 240 },
  { kind: "putter", id: "gold", name: "Solid gold", stars: 260 },
  { kind: "trail", id: "rainbow", name: "Rainbow", stars: 280 },
  { kind: "hat", id: "halo", name: "Halo", stars: 300 },
  { kind: "ball", id: "galaxy", name: "Galaxy", stars: 378 },
];

/** Each course's own: for half its stars, and for a full set of aces, on your own two feet (no Magnet). A new course needs both. */
const COURSE_PRIZES: Record<Theme, { half: Item & { name: string }; aces: { id: BallDesign; name: string } }> = {
  "wild-west": { half: { kind: "hat", id: "stetson", name: "White Stetson" }, aces: { id: "poncho", name: "Poncho" } },
  pub: { half: { kind: "putter", id: "cue", name: "Snooker cue" }, aces: { id: "pint", name: "Pint" } },
  haunted: { half: { kind: "outfit", id: "vampire", name: "Vampire" }, aces: { id: "spook", name: "Spook" } },
  island: { half: { kind: "outfit", id: "pirate", name: "Pirate" }, aces: { id: "coconut", name: "Coconut" } },
  theatre: { half: { kind: "outfit", id: "magician", name: "Magician" }, aces: { id: "glitterball", name: "Glitterball" } },
  space: { half: { kind: "outfit", id: "astronaut", name: "Astronaut" }, aces: { id: "planet", name: "Planet" } },
  hotel: { half: { kind: "outfit", id: "bellhop", name: "Bellhop" }, aces: { id: "deskbell", name: "Desk bell" } },
};
const THEMES = Object.keys(COURSE_PRIZES) as Theme[];
export const HALF_REWARDS: Reward[] = THEMES.map((c) => ({ ...COURSE_PRIZES[c].half, stars: 0, half: c }));
export const ACE_REWARDS: Reward[] = THEMES.map((c) => ({ kind: "ball", ...COURSE_PRIZES[c].aces, stars: 0, aces: c }));

/** Come with a badge (badges.ts). */
export const BADGE_REWARDS: Reward[] = [
  { kind: "specs", id: "rose", name: "Rose-tinted glasses", stars: 0, badge: "first-ace" },
  { kind: "putter", id: "copper", name: "Copper", stars: 0, badge: "aces-36" },
  { kind: "hat", id: "boater", name: "Boater", stars: 0, badge: "tour" },
  { kind: "trail", id: "mist", name: "Mist", stars: 0, badge: "hot-streak" },
  { kind: "trail", id: "comet", name: "Comet", stars: 0, badge: "full-kit" },
  { kind: "ball", id: "duck", name: "Rubber duck", stars: 0, badge: "splash" },
  { kind: "ball", id: "pinball", name: "Pinball", stars: 0, badge: "pinball" },
  { kind: "hat", id: "cone", name: "Traffic cone", stars: 0, badge: "never" },
  { kind: "putter", id: "rosegold", name: "Rose gold", stars: 0, badge: "no-bogeys" },
  { kind: "hat", id: "viking", name: "Viking helmet", stars: 0, badge: "beat-hard" },
  { kind: "trail", id: "coins", name: "Loose change", stars: 0, badge: "finds-course" },
  { kind: "trail", id: "feathers", name: "Feathers", stars: 0, badge: "knacks" },
  { kind: "hat", id: "laurel", name: "Laurels", stars: 0, badge: "gold-all" },
];

/** Everything there is to win. */
export const PRIZES: Reward[] = [...REWARDS, ...HALF_REWARDS, ...ACE_REWARDS, ...BADGE_REWARDS];

export const KIND_NAME: Record<ItemKind, string> = { ball: "ball", trail: "trail", outfit: "outfit", hat: "hat", specs: "glasses", putter: "putter" };
/** "Stripe ball", but not "Beach ball ball" (and hats and glasses speak for themselves). */
export const fullName = (r: Reward) => (r.kind === "hat" || r.kind === "specs" || r.name.endsWith(KIND_NAME[r.kind]) ? r.name : `${r.name} ${KIND_NAME[r.kind]}`);

/** What a player has on in this slot (undefined: plain, or their own). */
export const wearing = (p: Player, kind: ItemKind): string | undefined => (kind === "ball" || kind === "trail" ? p[kind] : p.look[kind]);

/** The player with this on, or (null) with that slot as it was. */
export const wear = (p: Player, kind: ItemKind, id: string | null): Player => {
  const on = { [kind]: id ?? undefined };
  return kind === "ball" || kind === "trail" ? { ...p, ...on } : { ...p, look: { ...p.look, ...on } };
};
