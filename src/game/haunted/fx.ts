// What the mansion's set pieces are up to, for drawing: written by real balls
// only (never the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { HauntEvent } from "./rules";

export const hauntFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: HauntEvent | null;
  at: number;
  from: Vec3;
} = { event: null, at: -100, from: [0, 0, 0] };

/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceHaunt = (e: HauntEvent, now: number) => (hauntFx.event === e ? now - hauntFx.at : 1e6);
