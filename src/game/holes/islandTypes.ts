// Pieces only Mulligan's Island has. What they do to a ball is in island/rules.ts,
// when they do it in island/clock.ts, and what they look like in island/Pieces.tsx.
import type { Vec2, Vec3 } from "./types";

/** Waves running up a strip of sloping wet sand. The water really moves: it pushes a rolling ball in and along, then sucks it out. */
export interface WavePiece {
  kind: "wave";
  /** The wet sand: x1, z1, x2, z2. The sea's along the z2 side. */
  wet: [number, number, number, number];
  /** What keeps the water out (x1, z1, x2, z2), and where it curls in to once it's past. */
  lee: [number, number, number, number];
  cove: Vec2;
  /** What the buoy's wave washes over (x1, z1, x2, z2). */
  soak: [number, number, number, number];
  /** Where balls dragged off by it are left. */
  drag: Vec2;
}

/** A beached buoy: hit it and a big wave comes in at once, for everyone else's ball. */
export interface BuoyPiece {
  kind: "buoy";
  at: Vec3;
  radius: number;
}

/** Three hermit crabs in the same shell. One's sitting on a pipe to the cup. */
export interface ShellsPiece {
  kind: "shells";
  at: Vec3;
  /** Distance between shells (they sit in a row along x), and how big they are. */
  gap: number;
  radius: number;
  /** Seconds a round takes: a look under the right one, the shuffle, then time to putt. */
  period: number;
  show: number;
  shuffle: number;
  /** How many moves there are in the shuffle. */
  moves: number;
  /** The way back to the tee, for a crab with your ball. */
  back: Vec2[];
}

/** Water. A fast ball skips over it like a stone; a slow one sinks. */
export interface LagoonPiece {
  kind: "lagoon";
  outline: Vec2[];
}

/** A surfboard stuck in the sand: a ball that's skimmed in off the water is flung off it into the cup. */
export interface SurfboardPiece {
  kind: "surfboard";
  at: Vec3;
  /** The way it faces (x, z; length 1). */
  facing: Vec2;
  width: number;
  /** How many skips a ball needs, and the fastest it'll stop. */
  skips: number;
  maxSpeed: number;
  /** Where one that's too fast ends up. */
  bay: Vec3;
}

export type IslandBankLook = "driftwood" | "castle" | "reef" | "nest";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface IslandPropPiece {
  kind: "isleprop";
  item: "bank" | "boat" | "castle" | "palm" | "rocks" | "flatrock" | "pipe" | "starfish";
  at: Vec3;
  rotation?: number;
  scale?: number;
  /** A bank's: how far back along each wall it cuts, and what's on it. */
  size?: number;
  look?: IslandBankLook;
}

export type IslandPiece = WavePiece | BuoyPiece | ShellsPiece | LagoonPiece | SurfboardPiece | IslandPropPiece;
