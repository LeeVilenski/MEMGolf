// What the mansion's set pieces are up to, for drawing: written by real balls
// only (never the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { HauntEvent } from "./rules";

/** How much of the front of the house is there (0: lifted off, to see indoors). House.tsx keeps it; the door and its knocker go with it. */
export const houseFront = { k: 1 };

/** How far the sun's up on the last hole (0 to 1). High.tsx keeps it; the sky goes with it. */
export const dawn = { k: 0 };

export const hauntFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: HauntEvent | null;
  at: number;
  from: Vec3;
  /** When the bust in the gallery was last knocked. */
  latch: number;
  /** Where and when a dancer last booted a ball. */
  kick: { at: number; x: number; z: number };
} = { event: null, at: -100, from: [0, 0, 0], latch: -100, kick: { at: -100, x: 0, z: 0 } };

/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceHaunt = (e: HauntEvent, now: number) => (hauntFx.event === e ? now - hauntFx.at : 1e6);
