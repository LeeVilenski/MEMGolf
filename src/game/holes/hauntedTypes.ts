// The Haunted Mansion's own pieces. Their ball rules are in haunted/rules.ts,
// and they are drawn by haunted/Pieces.tsx.
import type { Vec2, Vec3 } from "./types";

/**
 * A grave slab. Leave the ball lying on it, or rolling gently, and the skeleton
 * underneath climbs out and knocks it to the cup with his shovel.
 */
export interface SlabPiece {
  kind: "slab";
  at: Vec3;
  /** [across, along] before rotation. */
  size: Vec2;
  rotation?: number;
  /** Quicker than this and the ball is gone before he's got the lid off. */
  maxSpeed: number;
}

/**
 * An open grave. A ball rolling in gently is caught by the hands inside. The one
 * with the player's own name on it (`named`) passes the ball underground and out
 * of the grave `out` into the cup; the rest push it back out at `push`. They're
 * only open for a player's first putt.
 */
export interface GravePiece {
  kind: "grave";
  at: Vec3;
  /** [across, along] before rotation. */
  size: Vec2;
  rotation: number;
  maxSpeed: number;
  named?: boolean;
  /** Where the ball comes up. For the named grave, the grave that throws it to the cup. */
  out: Vec3;
  /** The wrong graves: the ball's speed (x, z) once it's out. */
  push?: Vec2;
  /** The name on the headstone of somebody who isn't playing. */
  epitaph?: string;
}

/**
 * The front door, with a sleeping brass face for a knocker. Hit him and he spits
 * the ball back to the tee. Ring the doorbell properly and he wakes up, licks the
 * ball off the bell, swallows it and coughs it up in the hall.
 */
export interface KnockerPiece {
  kind: "knocker";
  /** Middle of the door's face, at the foot. The door faces south (+z). */
  at: Vec3;
  width: number;
  bell: Vec3;
  /** How far either side of the bell still rings it, and how hard it has to be hit. */
  bellHalf: number;
  minRing: number;
}

/**
 * A flight of stairs, going down from `from` to `to` (the floors at each end).
 * If it has a `slide`, the steps flatten into a slope when the clock strikes.
 */
export interface StairsPiece {
  kind: "stairs";
  from: Vec3;
  to: Vec3;
  width: number;
  steps: number;
  slide?: { period: number; on: number; phase?: number };
}

/** Something that stands on a hole but only needs drawing (hidden walls or posts make it solid). */
export interface HauntPropPiece {
  kind: "hauntprop";
  item: "angel" | "tomb" | "headstone" | "scraper" | "graverail" | "lampstand";
  at: Vec3;
  rotation?: number;
  scale?: number;
  text?: string;
}

export type HauntedPiece = SlabPiece | GravePiece | KnockerPiece | StairsPiece | HauntPropPiece;
