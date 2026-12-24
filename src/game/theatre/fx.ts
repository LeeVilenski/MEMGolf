// What the theatre's set pieces are up to, for drawing: written by real balls only
// (never the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { TheatreEvent, TheatreKnock } from "./rules";

export const theatreFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: TheatreEvent | null;
  at: number;
  /** How fast the ball was going. */
  v: number;
  from: Vec3;
  /** When each thing that can be knocked last was, and where. */
  knocks: Partial<Record<TheatreKnock, { t: number; at: Vec3 }>>;
  /** The turn somebody's still seeing stars from the photographer's flash. */
  dazzled: number;
  /** What's been dealt for this hole this round (which of the painted bridges is real). */
  deal: number;
  /** When balls have gone over the points of the thunder run: each leaves them the other way for whoever's next. */
  flips: number[];
  /** Which footlights are burning (a bit each), and since when. */
  lamps: number;
  lampsAt: number;
} = { event: null, at: -100, v: 0, from: [0, 0, 0], knocks: {}, dazzled: -1, deal: 1, flips: [], lamps: 0, lampsAt: -100 };

/** How long a mess made with a lever, a bucket or a locked door lasts (seconds). */
export const MESSY = 30;
/** Seconds since something was last knocked. */
export const sinceKnocked = (k: TheatreKnock, now: number) => now - (theatreFx.knocks[k]?.t ?? -1e6);
/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceCarried = (e: TheatreEvent, now: number) => (theatreFx.event === e ? now - theatreFx.at : 1e6);
