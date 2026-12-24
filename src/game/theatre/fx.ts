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
} = { event: null, at: -100, v: 0, from: [0, 0, 0], knocks: {}, dazzled: -1 };

/** Seconds since something was last knocked. */
export const sinceKnocked = (k: TheatreKnock, now: number) => now - (theatreFx.knocks[k]?.t ?? -1e6);
/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceCarried = (e: TheatreEvent, now: number) => (theatreFx.event === e ? now - theatreFx.at : 1e6);
