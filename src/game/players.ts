// Players and how their golfer looks.

import type { StyleId } from "./avatar/styles";

/** Things to wear and play with, unlocked with stars, aces and badges (challenges.ts has the list). */
export type OutfitId = "hawaiian" | "cowboy" | "landlord" | "sheriff" | "champion" | "plusfours" | "vampire" | "pirate" | "magician" | "astronaut" | "bellhop";
/** "bare": nothing on the head, whatever the golfer or their outfit came with. */
export type HatId = "bare" | "visor" | "party" | "bobble" | "topper" | "propeller" | "halo" | "stetson" | "boater" | "viking" | "cone" | "laurel";
export type SpecsId = "shades" | "aviators" | "rose";
export type PutterId = "hickory" | "candy" | "neon" | "gold" | "cue" | "copper" | "rosegold";
export type TrailId = "sparkle" | "bubbles" | "petals" | "confetti" | "rainbow" | "mist" | "comet" | "coins" | "feathers";
export type BallDesign =
  | "stripe" | "beach" | "eight" | "marble" | "gold" | "melon" | "football" | "galaxy"
  | "poncho" | "pint" | "spook" | "coconut" | "glitterball" | "planet" | "deskbell"
  | "pinball" | "duck";

export interface GolferLook {
  skin: string;
  hair: string;
  hairStyle: "quiff" | "spiky" | "bun";
  shirt: string;
  sleeve: string;
  trousers: string;
  shoes: string;
  belt: string;
  /** Play as one of the table tennis game's characters (avatar/looks.ts) instead of these colours. */
  character?: StyleId;
  /** Dressed up in an unlocked outfit, over either. */
  outfit?: OutfitId;
  /** Unlocked too: a hat and glasses (instead of the outfit's or the character's own) and a putter. */
  hat?: HatId;
  specs?: SpecsId;
  putter?: PutterId;
}

export type CpuLevel = "easy" | "medium" | "hard";

export interface Player {
  name: string;
  /** Computer-controlled, at this difficulty. */
  cpu?: CpuLevel;
  /** Player colour: ball stripe, name chip, scorecard. */
  colour: string;
  /** An unlocked design for the ball (plain in their colour by default). */
  ball?: BallDesign;
  /** What the ball leaves behind it as it rolls (nothing by default). Only for show. */
  trail?: TrailId;
  look: GolferLook;
  /** Online: has left the game, and is being played on without. */
  gone?: boolean;
}

export const PLAYER_COLOURS = ["#e23b3b", "#2f7fd6", "#f2b81f", "#8e44c9"];

export const SKIN_TONES = ["#f6d2b3", "#f1c29b", "#d9a275", "#b07a4f", "#7d5232", "#5a3a22"];
export const HAIR_COLOURS = ["#2b1a10", "#7a3a14", "#c4692b", "#e8c35a", "#9b9b9b", "#3a6fd8"];
export const HAIR_STYLES: GolferLook["hairStyle"][] = ["quiff", "spiky", "bun"];

const BASE: Omit<GolferLook, "skin" | "hair" | "hairStyle" | "shirt"> = {
  sleeve: "#f4f1e8",
  trousers: "#33364a",
  shoes: "#e6463a",
  belt: "#2b1a0e",
};

/** Starting looks for players 1–4 (each can be changed on the setup screen). */
export const DEFAULT_PLAYERS: Player[] = [
  {
    name: "Player 1",
    colour: PLAYER_COLOURS[0],
    look: { ...BASE, skin: SKIN_TONES[1], hair: HAIR_COLOURS[1], hairStyle: "quiff", shirt: PLAYER_COLOURS[0] },
  },
  {
    name: "Player 2",
    colour: PLAYER_COLOURS[1],
    look: { ...BASE, skin: SKIN_TONES[3], hair: HAIR_COLOURS[0], hairStyle: "spiky", shirt: PLAYER_COLOURS[1], shoes: "#f4f1e8" },
  },
  {
    name: "Player 3",
    colour: PLAYER_COLOURS[2],
    look: { ...BASE, skin: SKIN_TONES[0], hair: HAIR_COLOURS[3], hairStyle: "bun", shirt: PLAYER_COLOURS[2], trousers: "#4a6a8a" },
  },
  {
    name: "Player 4",
    colour: PLAYER_COLOURS[3],
    look: { ...BASE, skin: SKIN_TONES[4], hair: HAIR_COLOURS[0], hairStyle: "quiff", shirt: PLAYER_COLOURS[3], shoes: "#2bb673" },
  },
];

/** Extra strokes allowed over par before the ball is picked up. */
export const STROKES_OVER_PAR = 10;

/** Stop a hole after this many strokes (score is capped): par + 10. */
export function maxStrokes(hole: { par: number }) {
  return hole.par + STROKES_OVER_PAR;
}

const STORAGE_KEY = "memgolf.players.v1";

export function loadSavedPlayers(): Player[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Player[];
    if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 4) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePlayers(players: Player[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  } catch {
    /* private mode etc. */
  }
}

/** Computer opponents for solo games. */
export const CPU_PLAYERS: Omit<Player, "cpu">[] = [
  {
    name: "Dusty",
    colour: PLAYER_COLOURS[1],
    look: { ...BASE, skin: SKIN_TONES[2], hair: HAIR_COLOURS[4], hairStyle: "spiky", shirt: "#c4692b", trousers: "#4a3a2a", shoes: "#7a3e17" },
  },
  {
    name: "Tumble Tess",
    colour: PLAYER_COLOURS[2],
    look: { ...BASE, skin: SKIN_TONES[0], hair: HAIR_COLOURS[2], hairStyle: "bun", shirt: "#2bb673", shoes: "#f4f1e8" },
  },
  {
    name: "Old Pete",
    colour: PLAYER_COLOURS[3],
    look: { ...BASE, skin: SKIN_TONES[4], hair: HAIR_COLOURS[4], hairStyle: "quiff", shirt: "#8e44c9", trousers: "#222831" },
  },
];

const BEST_KEY = "memgolf.best.v1";

export function loadBest(course: string): { total: number; diff: number } | null {
  try {
    const all = JSON.parse(localStorage.getItem(BEST_KEY) ?? "{}");
    return all[course] ?? null;
  } catch {
    return null;
  }
}

/** Save if it beats the stored best. Returns true for a new best. */
export function saveBest(course: string, total: number, diff: number): boolean {
  try {
    const all = JSON.parse(localStorage.getItem(BEST_KEY) ?? "{}");
    if (all[course] && all[course].total <= total) return false;
    all[course] = { total, diff };
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

/** Gold is 6 under for 18 holes, and in proportion for a shorter (or longer) round. */
export function medalFor(diff: number, holes = 18): { name: string } {
  if (diff <= -Math.max(1, Math.round(holes / 3))) return { name: "Gold" };
  if (diff <= 0) return { name: "Silver" };
  return { name: "Bronze" };
}
