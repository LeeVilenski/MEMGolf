// What the island's set pieces are up to, for drawing: written by real balls
// only (never the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { IslandEvent, IslandKnock } from "./rules";

export const islandFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: IslandEvent | null;
  at: number;
  from: Vec3;
  /** When the buoy last called a wave in. */
  buoy: number;
  /** The last few splashes. */
  splashes: { x: number; z: number; t: number; big: boolean }[];
  /** When each thing that can be knocked last was, and where. */
  knocks: Partial<Record<IslandKnock, { t: number; at: Vec3 }>>;
} = { event: null, at: -100, from: [0, 0, 0], buoy: -100, splashes: [], knocks: {} };

/** Seconds since something was last knocked. */
export const sinceKnock = (k: IslandKnock, now: number) => now - (islandFx.knocks[k]?.t ?? -1e6);

/**
 * How things stand on the hole, which the ball rules go by too: where the
 * treasure is this round, holes people have dug, and who's awake.
 */
export const islandLive: {
  turn: number;
  /** Which of the map's pairs of lines it is. */
  spot: number;
  /** Fresh holes: where, and when they were dug. */
  digs: { x: number; z: number; t: number }[];
  /** The turn the python's awake for, and the one the crocodile's upstream for. */
  python: number;
  croc: number;
  /** Tiles in the temple that have gone, and the turn the spare stones are across the path for. */
  fallen: number[];
  block: number;
  /** The turn the stone door opens for. */
  doorTurn: number;
  /** Half laps of the crater the ball that's in it has done, and which turn that was. */
  stir: number;
  stirTurn: number;
} = { turn: 0, spot: 0, digs: [], python: -1, croc: -1, fallen: [], block: -1, doorTurn: -1, stir: 0, stirTurn: -1 };
/** How big a hole a ball leaves. */
export const DIG = 0.5;

export const splashAt = (x: number, z: number, t: number, big = false) => {
  islandFx.splashes = [...islandFx.splashes.slice(-5), { x, z, t, big }];
};

/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceIsland = (e: IslandEvent, now: number) => (islandFx.event === e ? now - islandFx.at : 1e6);

/** How worked up the mountain is (0 to 1): the more laps of it a ball's done. */
export function grumble(now: number) {
  const t = sinceKnock("stirred", now);
  return t < 4 ? Math.min(1, (0.1 + islandLive.stir * 0.45) * Math.min(1, 4 - t)) : 0;
}
/** Seconds since it last went off, for a good ball or a bad one. */
export const sinceErupt = (now: number) => Math.min(sinceIsland("erupted", now), sinceIsland("spewed", now));
