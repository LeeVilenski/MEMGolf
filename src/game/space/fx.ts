// What the station's set pieces are up to: written by real balls only (never
// the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { SpaceEvent, SpaceKnock } from "./rules";

export const spaceFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: SpaceEvent | null;
  at: number;
  from: Vec3;
  /** When each thing that can be knocked last was. */
  knocks: Partial<Record<SpaceKnock, number>>;
} = { event: null, at: -100, from: [0, 0, 0], knocks: {} };

/** How things stand on the hole, which the ball rules go by too. */
export const spaceLive: {
  /** Which case is empty this round. */
  empty: number;
  /** How long the belt was stopped for altogether before the last time, and when that was. */
  lost: number;
  haltAt: number;
  /** Who's had their one go at upsetting everybody else on this hole. */
  messed: number[];
} = { empty: 0, lost: 0, haltAt: -100, messed: [] };

export const sinceSpace = (e: SpaceEvent, now: number) => (spaceFx.event === e ? now - spaceFx.at : 1e6);
export const sinceSpaceKnock = (k: SpaceKnock, now: number) => now - (spaceFx.knocks[k] ?? -1e6);
