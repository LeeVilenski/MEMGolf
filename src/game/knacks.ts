// Knick-knacks: small things left standing by the walls that do something when
// a ball rolls into them. They're no obstacle (a ball goes straight through),
// so they never spoil a putt.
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
  /** What becomes of it: it's smashed, it's knocked flying, it takes itself off, or it jumps up (and can be hit again). */
  act: "smash" | "roll" | "flee" | "hop";
  sound: Sfx;
  /** For `bell`: which note. */
  note?: number;
  stuff: Stuff;
}

export const KNACKS: Record<KnackId, Knack> = {
  bottle: { act: "smash", sound: "smash", stuff: "glass" },
  can: { act: "roll", sound: "metal", stuff: "metal" },
  tumbler: { act: "smash", sound: "smash", stuff: "glass" },
  dogtoy: { act: "hop", sound: "squeak", stuff: "cloth" },
  pumpkin: { act: "smash", sound: "groan", stuff: "ember" },
  bat: { act: "flee", sound: "squeak", stuff: "cloth" },
  crab: { act: "flee", sound: "rattle", stuff: "sand" },
  coconut: { act: "roll", sound: "wood", stuff: "wood" },
  flute: { act: "smash", sound: "smash", stuff: "fizz" },
  tambourine: { act: "hop", sound: "rattle", stuff: "gold" },
  slimeling: { act: "hop", sound: "blip", stuff: "slime" },
  robot: { act: "flee", sound: "blip", stuff: "metal" },
  duck: { act: "hop", sound: "quack", stuff: "water" },
  deskbell: { act: "hop", sound: "bell", note: 1175, stuff: "gold" },
};

const HERE: Record<CourseId, [KnackId, KnackId]> = {
  "wild-west": ["bottle", "can"],
  pub: ["tumbler", "dogtoy"],
  haunted: ["pumpkin", "bat"],
  island: ["crab", "coconut"],
  theatre: ["flute", "tambourine"],
  space: ["slimeling", "robot"],
  hotel: ["duck", "deskbell"],
};

/** Which knick-knack stands in the hole's `i`th spot. */
export const knackAt = (hole: HoleDef, i: number): KnackId => HERE[hole.course][(hole.number + i) % 2];
