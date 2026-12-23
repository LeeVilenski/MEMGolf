// Three challenges on every hole, each worth a star, and what the stars unlock
// (outfits for the golfer, designs for the ball). Stars are worked out from the
// hole records (records.ts), so there's nothing more to keep.
import type { HoleDef, Theme } from "./holes/types";
import type { BallDesign, OutfitId } from "./players";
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

/** Earned with `stars`, or by acing every hole of a course (`aces`; stars is then 0). */
export type Reward = { name: string; icon: string; stars: number; aces?: Theme } & ({ ball: BallDesign } | { outfit: OutfitId });

/** For a full set of aces: every hole of a course in one, on your own two feet (no Magnet). */
export const ACE_REWARDS: Reward[] = [
  { ball: "poncho", name: "Poncho", icon: "🌵", stars: 0, aces: "wild-west" },
  { ball: "pint", name: "Pint", icon: "🍺", stars: 0, aces: "pub" },
];

/** Aced it fair and square at least once. */
export const hasAce = (r: HoleRecord | undefined) => (r?.aces ?? 0) > 0;

/** Is this reward yours yet? */
export const earned = (r: Reward, stars: number, acedAll: (course: Theme) => boolean) => (r.aces ? acedAll(r.aces) : stars >= r.stars);

/** In the order they're earned; both courses together have 108 stars. */
export const REWARDS: Reward[] = [
  { ball: "stripe", name: "Stripe", icon: "🎯", stars: 3 },
  { outfit: "hawaiian", name: "Hawaiian", icon: "🌺", stars: 8 },
  { ball: "beach", name: "Beach ball", icon: "🏖️", stars: 15 },
  { outfit: "cowboy", name: "Cowboy", icon: "🤠", stars: 24 },
  { ball: "eight", name: "Eight ball", icon: "🎱", stars: 34 },
  { outfit: "landlord", name: "Landlord", icon: "🍺", stars: 46 },
  { ball: "marble", name: "Marble", icon: "🌀", stars: 58 },
  { outfit: "sheriff", name: "Sheriff", icon: "⭐", stars: 72 },
  { ball: "gold", name: "Gold", icon: "🥇", stars: 86 },
  { outfit: "champion", name: "Champion", icon: "👑", stars: 100 },
];

export const rewardKind = (r: Reward) => ("ball" in r ? "ball" : "outfit");
