// Pieces only the Pub course uses. They join the Piece union in ./types; the
// Course draws them through pub/Pieces.tsx and their ball rules live in
// pub/rules.ts, so each new Pub mechanic is one entry here, one in each of
// those two files, and nothing else to touch.
import type { Vec2, Vec3 } from "./types";
import type { CornerPiece } from "./pubCornerTypes";

/**
 * A cat flap in a wall gap: a small flap hinged along its top edge that swings
 * to and fro in the draught. While it hangs open (swung past `openAngle`) a
 * ball rolls straight through the gap; hit it while it's closed, or as it
 * swings back, and it slaps the ball back out the way it came at `slap` speed.
 */
export interface CatFlapPiece {
  kind: "catflap";
  /** Centre of the gap on the ground (y = floor height). */
  at: Vec3;
  /** Direction (x, z) the wall runs along. */
  along: Vec2;
  /** Width of the opening (the gap in the wall), and its height. */
  width: number;
  height?: number;
  /** Seconds for one full swing in and out. */
  period: number;
  phase?: number;
  /** Biggest swing (radians either way). Default 1.2. */
  swing?: number;
  /** Swung past this (radians) and a ball fits underneath. Default 0.75. */
  openAngle?: number;
  /** Speed a slapped ball is sent back at. Default 3.2. */
  slap?: number;
}

/**
 * Kicker-bumper (a big horse brass, a springy cushion): hit it firmly and it
 * pops the ball up into the air and away along `out`, faster the harder it
 * was hit. Softer than `minSpeed` and it's just a bumper.
 */
export interface PopperPiece {
  kind: "popper";
  /** Centre, on the ground (y = floor height under it). */
  at: Vec3;
  radius: number;
  /** Which way (x, z) it faces: balls coming at it from this side are popped. */
  facing: Vec2;
  /** Direction (x, z) a popped ball goes. */
  out: Vec2;
  /** Horizontal speed out per unit of speed in. */
  gain: number;
  /** Upward speed out per unit of speed in. */
  loft: number;
  /** Slower than this (into its face) and it just bounces the ball. Default 2. */
  minSpeed?: number;
  style?: "brass";
}

// Holes 10 to 12 (darts, fruit machine, jukebox, skittles): see ./pubCornerTypes.
export type PubPiece = CatFlapPiece | PopperPiece | CornerPiece;
