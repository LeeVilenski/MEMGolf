// Knick-knacks: small things left standing by the walls that do something when
// a ball rolls into them. They're no obstacle (a ball goes straight through),
// so they never spoil a putt. Rolling into every kind there is wins a badge
// (badges.ts, which also tells people so the first time they hit each one).
import type { CourseId } from "./holes/courses";
import type { HoleDef } from "./holes/types";
import type { Sfx } from "./sfx";
import type { Stuff } from "./bursts";

export type KnackId =
  | "bottle" | "can"
  | "tumbler" | "dogtoy"
  | "pumpkin" | "bat"
  | "crab" | "coconut"
  | "flute" | "tambourine"
  | "slimeling" | "robot"
  | "duck" | "deskbell";

export interface Knack {
  name: string;
  icon: string;
  /** What becomes of it: it's smashed, it's knocked flying, it takes itself off, or it jumps up (and can be hit again). */
  act: "smash" | "roll" | "flee" | "hop";
  sound: Sfx;
  /** For `bell`: which note. */
  note?: number;
  stuff: Stuff;
}

export const KNACKS: Record<KnackId, Knack> = {
  bottle: { name: "Bottle", icon: "🍾", act: "smash", sound: "smash", stuff: "glass" },
  can: { name: "Tin can", icon: "🥫", act: "roll", sound: "metal", stuff: "metal" },
  tumbler: { name: "Tumbler", icon: "🥃", act: "smash", sound: "smash", stuff: "glass" },
  dogtoy: { name: "Dog toy", icon: "🦴", act: "hop", sound: "squeak", stuff: "cloth" },
  pumpkin: { name: "Pumpkin", icon: "🎃", act: "smash", sound: "groan", stuff: "ember" },
  bat: { name: "Bat", icon: "🦇", act: "flee", sound: "squeak", stuff: "cloth" },
  crab: { name: "Crab", icon: "🦀", act: "flee", sound: "rattle", stuff: "sand" },
  coconut: { name: "Coconut", icon: "🥥", act: "roll", sound: "wood", stuff: "wood" },
  flute: { name: "Champagne flute", icon: "🥂", act: "smash", sound: "smash", stuff: "fizz" },
  tambourine: { name: "Tambourine", icon: "🪘", act: "hop", sound: "rattle", stuff: "gold" },
  slimeling: { name: "Slimeling", icon: "🟢", act: "hop", sound: "blip", stuff: "slime" },
  robot: { name: "Little robot", icon: "🤖", act: "flee", sound: "blip", stuff: "metal" },
  duck: { name: "Rubber duck", icon: "🦆", act: "hop", sound: "quack", stuff: "water" },
  deskbell: { name: "Desk bell", icon: "🛎️", act: "hop", sound: "bell", note: 1175, stuff: "gold" },
};

/** The two kinds on each course. */
export const KNACKS_ON: Record<CourseId, [KnackId, KnackId]> = {
  "wild-west": ["bottle", "can"],
  pub: ["tumbler", "dogtoy"],
  haunted: ["pumpkin", "bat"],
  island: ["crab", "coconut"],
  theatre: ["flute", "tambourine"],
  space: ["slimeling", "robot"],
  hotel: ["duck", "deskbell"],
};

/** Which knick-knack stands in the hole's `i`th spot. */
export const knackAt = (hole: HoleDef, i: number): KnackId => KNACKS_ON[hole.course][(hole.number + i) % 2];
