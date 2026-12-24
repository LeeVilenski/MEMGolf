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
  /** Where the bag somebody sent is going to land. */
  hit: Vec3;
} = { event: null, at: -100, from: [0, 0, 0], knocks: {}, hit: [0, 0, 0] };

/** How things stand on the hole, which the ball rules go by too. */
export const spaceLive: {
  /** Which case is empty this round. */
  empty: number;
  /** Who's had their one go at upsetting everybody else on this hole. */
  messed: number[];
  /** Which way through the corn is trodden down this round. */
  crop: number;
  /** Somebody's left a nasty surprise for everyone else: it's there for the turns after `from`, up to `to`. */
  jinx: { by: number; from: number; to: number };
  /** Is it there for whoever's up now? */
  jinxed: boolean;
  /** How fast the ball the astronaut's got was going. */
  pace: number;
  /** How many notes of the tune this putt's got right so far. */
  notes: number;
} = { empty: 0, messed: [], crop: 0, jinx: { by: -1, from: 0, to: -1 }, jinxed: false, pace: 0, notes: 0 };

export const sinceSpace = (e: SpaceEvent, now: number) => (spaceFx.event === e ? now - spaceFx.at : 1e6);
export const sinceSpaceKnock = (k: SpaceKnock, now: number) => now - (spaceFx.knocks[k] ?? -1e6);
