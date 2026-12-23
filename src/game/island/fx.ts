// What the island's set pieces are up to, for drawing: written by real balls
// only (never the CPU's practice putts). Times are physics time.
import type { Vec3 } from "../holes/types";
import type { IslandEvent } from "./rules";

export const islandFx: {
  /** The last thing to take hold of a ball, when, and where the ball was. */
  event: IslandEvent | null;
  at: number;
  from: Vec3;
  /** When the buoy last called a wave in. */
  buoy: number;
  /** The last few splashes. */
  splashes: { x: number; z: number; t: number; big: boolean }[];
} = { event: null, at: -100, from: [0, 0, 0], buoy: -100, splashes: [] };

export const splashAt = (x: number, z: number, t: number, big = false) => {
  islandFx.splashes = [...islandFx.splashes.slice(-5), { x, z, t, big }];
};

/** Seconds since `e` last happened (big if it hasn't, or something else has since). */
export const sinceIsland = (e: IslandEvent, now: number) => (islandFx.event === e ? now - islandFx.at : 1e6);
