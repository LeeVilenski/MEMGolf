// Pieces only the Pub course uses. They join the Piece union in ./types; the
// Course draws them through pub/Pieces.tsx and their ball rules live in
// pub/rules.ts, so each new Pub mechanic is one entry here, one in each of
// those two files, and nothing else to touch.
import type { Vec2, Vec3 } from "./types";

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
  /** How far an off-centre strike turns the ball away from `out` (radians per unit of sideways offset, 0 = none). Default 0.9. */
  spin?: number;
  /** Slower than this (into its face) and it just bounces the ball. Default 2. */
  minSpeed?: number;
  style?: "brass";
}

/**
 * A dog (or any critter) that chases the nearest moving ball inside its yard
 * and noses it off line, then wanders back to its spot when everything is still.
 */
export interface ChaserPiece {
  kind: "chaser";
  /** Where it waits (on the ground). */
  home: Vec3;
  /** The yard it may roam: x1, z1, x2, z2. */
  yard: [number, number, number, number];
  /** Top running speed (units/s). Default 2.2. */
  speed?: number;
  style?: "dog";
}

/**
 * A roller shutter (or any panel) that slides down to close a gap and back up
 * to open it, on the game's physics clock. A lamp glows just before it drops.
 */
export interface ShutterPiece {
  kind: "shutter";
  /** The line it closes (x, z), at base height `y`. */
  from: Vec2;
  to: Vec2;
  y: number;
  /** Height of the gap left under it when it's up. */
  open: number;
  period: number;
  /** Fraction of each period it spends shut (including the slide down and up). Default 0.4. */
  shut?: number;
  phase?: number;
  /** Where the warning lamp hangs. */
  lamp?: Vec3;
}

/**
 * A long see-through tube (the yard of ale): a ball that rolls into the funnel
 * at `points[0]` rattles along it, and must have the pace to climb out of the
 * bulb at the far end. Too slow and it rolls all the way back out of the
 * funnel; with pace to spare it shoots out of the bulb along `exitDir`.
 */
export interface TubePiece {
  kind: "tube";
  /** Centre line, from the funnel mouth to the bulb. */
  points: Vec3[];
  /** Radius of the funnel mouth (where the ball is caught). */
  mouth: number;
  /** Direction (x, z) the ball rolls in through the mouth. */
  inDir: Vec2;
  /** Direction (x, z) the ball leaves the bulb. */
  exitDir: Vec2;
  /** Speed the ball needs at the funnel to make it out of the bulb at all. */
  minSpeed: number;
  /** Exit speed out of the bulb per unit of speed beyond `minSpeed`. Default 2. */
  keep?: number;
}

/** A timed dimming of the lights (the last-orders bell): like a short fog for everyone. */
export interface DimPiece {
  kind: "dim";
  period: number;
  /** Seconds the lights stay down each time. */
  length: number;
  phase?: number;
  /** Where the bell hangs (rung just before the lights go). */
  bell?: Vec3;
}

export type PubPiece = CatFlapPiece | PopperPiece | ChaserPiece | ShutterPiece | TubePiece | DimPiece;
