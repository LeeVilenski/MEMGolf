// Bits that fly when a ball hits something: splinters, sparks, sand, water.
// Anything can ask for some (here, from a physics step or anywhere else) and
// Bursts.tsx draws them. Only for show: nothing here touches the game.
import type { HoleDef } from "./holes/types";
import type { Ground } from "./impact";
import type { Sfx } from "./sfx";

/** What the bits are. */
export type Stuff = "wood" | "stone" | "metal" | "glass" | "cloth" | "leaf" | "sand" | "water" | "spark" | "gold" | "slime" | "ember" | "rose" | "paper" | "fizz";

interface Look {
  colours: string[];
  /** Size of a bit (long, thick, wide), in units. */
  size: [number, number, number];
  /** Seconds each lasts. */
  life: number;
  /** How fast they fly, and how hard they fall. */
  speed: number;
  fall: number;
  /** How much of it hangs about in the air (0: flies like a stone). */
  drag: number;
}

export const STUFF: Record<Stuff, Look> = {
  wood: { colours: ["#d9a05b", "#a8652f", "#f0c890"], size: [0.075, 0.014, 0.022], life: 0.65, speed: 1.7, fall: 9, drag: 1.2 },
  stone: { colours: ["#d8c3a4", "#b9a78f", "#efe3cd"], size: [0.034, 0.028, 0.03], life: 0.55, speed: 1.5, fall: 10, drag: 1 },
  metal: { colours: ["#fff3b0", "#ffc94a", "#ffffff"], size: [0.075, 0.011, 0.011], life: 0.38, speed: 3, fall: 8, drag: 1.5 },
  glass: { colours: ["#e8fbff", "#a9e6f5", "#ffffff"], size: [0.045, 0.008, 0.032], life: 0.6, speed: 1.9, fall: 10, drag: 0.8 },
  cloth: { colours: ["#ffffff", "#ffe3e3", "#f3ead8"], size: [0.036, 0.022, 0.03], life: 0.9, speed: 0.9, fall: 2, drag: 3 },
  leaf: { colours: ["#6cc04a", "#3f8f2a", "#a3d977"], size: [0.055, 0.007, 0.028], life: 0.85, speed: 1.3, fall: 3.5, drag: 2.4 },
  sand: { colours: ["#ecd09a", "#d9b272", "#f7e4bd"], size: [0.026, 0.026, 0.026], life: 0.6, speed: 1.4, fall: 7, drag: 1.6 },
  water: { colours: ["#ffffff", "#bfeaff", "#7cc9f0"], size: [0.032, 0.05, 0.032], life: 0.75, speed: 2.2, fall: 9, drag: 0.4 },
  spark: { colours: ["#ffffff", "#fff2c2"], size: [0.03, 0.01, 0.01], life: 0.28, speed: 2.2, fall: 3, drag: 3 },
  gold: { colours: ["#ffd84a", "#fff2a8", "#ffb81f"], size: [0.034, 0.034, 0.034], life: 0.9, speed: 2, fall: 3, drag: 2 },
  slime: { colours: ["#8dff6a", "#4fd15a", "#d6ffb0"], size: [0.034, 0.034, 0.034], life: 0.7, speed: 1.6, fall: 8, drag: 1 },
  ember: { colours: ["#ffb02e", "#ff6a1f", "#ffe27a"], size: [0.034, 0.034, 0.034], life: 1.3, speed: 2.4, fall: 3, drag: 1 },
  rose: { colours: ["#e0213a", "#ff6b85", "#a81328"], size: [0.06, 0.008, 0.045], life: 1.8, speed: 1.6, fall: 2.2, drag: 2.2 },
  paper: { colours: ["#ffffff", "#ffe08a", "#ff9ab0"], size: [0.075, 0.006, 0.05], life: 1.7, speed: 1.8, fall: 2.2, drag: 2 },
  fizz: { colours: ["#fff6d8", "#ffe9a8", "#ffffff"], size: [0.03, 0.03, 0.03], life: 0.8, speed: 2.4, fall: 6, drag: 0.8 },
};

type P3 = { x: number; y: number; z: number };

export interface Burst {
  stuff: Stuff;
  at: P3;
  n: number;
  /** 0..1ish: how hard it was hit. */
  force: number;
  /** Which way they mostly go (they spread out all round it); straight up if there isn't one. */
  dir?: P3;
  /** Bits this many times bigger than usual. */
  scale?: number;
}

/** Asked for since the last frame was drawn. */
export const waiting: Burst[] = [];
/** Rings spreading on water. */
export const rings: { x: number; y: number; z: number; big: number }[] = [];

export const burst = (stuff: Stuff, at: P3, n: number, force = 0.5, dir?: P3, scale = 1) => {
  if (waiting.length < 24) waiting.push({ stuff, at: { x: at.x, y: at.y, z: at.z }, n, force, dir, scale });
};

/** Something's gone in the water. */
export const splash = (at: P3, big = 1) => {
  burst("water", at, Math.round(18 * big), 0.75 * big, { x: 0, y: 1.5, z: 0 }, big);
  if (rings.length < 6) rings.push({ ...at, big }, { ...at, big: big * 0.6 });
};

const HIT: Partial<Record<Sfx, Stuff>> = { wood: "wood", stone: "stone", metal: "metal", glass: "glass", bat: "wood", cushion: "cloth", knock: "spark" };

/** What comes off something that sounds like this. */
export function stuffOf(sound: Sfx, hole: HoleDef): Stuff | null {
  // Cactuses, hedges and hay outdoors; dogs, curtains and people in.
  if (sound === "soft") return hole.course === "wild-west" || hole.course === "island" || hole.wallStyle === "hedge" ? "leaf" : hole.course === "space" ? "slime" : "cloth";
  return HIT[sound] ?? null;
}

/** What's kicked up by a ball coming down on this. */
export const KICKED_UP: Partial<Record<Ground, Stuff>> = { grit: "sand", wet: "water", metal: "metal" };
