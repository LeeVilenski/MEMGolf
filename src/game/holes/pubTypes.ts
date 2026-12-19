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
  /** Slower than this (into its face) and it just bounces the ball. Default 2. */
  minSpeed?: number;
  style?: "brass";
}

/**
 * A leaf on a horizontal hinge (the cellar trapdoor, the chef's cleaver, a
 * bell clapper). At angle 0 it lies flat, pointing `out` from the hinge; at
 * +π/2 it stands straight up, at -π/2 it hangs straight down.
 */
export interface FlapPiece {
  kind: "flap";
  /** Middle of the hinge line. For a lid, the leaf's top face is level with this. */
  hinge: Vec3;
  /** Direction (x, z) the leaf points at angle 0. The hinge runs across it. */
  out: Vec2;
  /** Hinge to free edge. */
  length: number;
  /** Along the hinge. */
  width: number;
  thickness?: number;
  /** "door": rests at `shut`, swings quickly to `open` and back. "pendulum": swings smoothly between the two. */
  motion?: "door" | "pendulum";
  shut: number;
  open: number;
  period: number;
  phase?: number;
  /** Fraction of each period it spends at `open` (door motion). Default 0.5. */
  openFor?: number;
  /** "trapdoor" is a surface you can roll over when it lies flat; the others are obstacles. */
  style?: "trapdoor" | "cleaver" | "plain";
}

/**
 * Cobweb: grabs and holds a ball (a stuck ball has a horrible next shot),
 * unless the ball is Lightning-charged, which burns it away until the next turn.
 */
export interface CobwebPiece {
  kind: "cobweb";
  /** Centre, on the surface the ball rolls on. */
  at: Vec3;
  /** Half-size (across, along) of the sticky patch, turned by `rotation` about y (like a three.js group). */
  half: Vec2;
  rotation?: number;
  /** How tall the web is drawn (default 0.5). */
  height?: number;
}

/** A slick patch lying on a floor (a drip puddle, a film of oil): almost no rolling resistance. */
export interface SlickPiece {
  kind: "slick";
  at: Vec3;
  /** Half-widths of the patch (an ellipse, or a rectangle with `rect`). */
  radii: Vec2;
  rotation?: number;
  rect?: boolean;
  look?: "water" | "beer" | "oil";
}

export type PubPiece = CatFlapPiece | PopperPiece | FlapPiece | CobwebPiece | SlickPiece;
