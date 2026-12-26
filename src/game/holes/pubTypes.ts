// Pieces only the Pub course uses. They join the Piece union in ./types; the
// Course draws them through pub/Pieces.tsx and their ball rules live in
// pub/rules.ts, so each new Pub mechanic is one entry here, one in each of
// those two files, and nothing else to touch.
import type { LieOfLand, Vec2, Vec3 } from "./types";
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
  /** Width of the opening (no wider than the clear gap: walls are drawn half their thickness past each end), and its height. */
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
  /**
   * [speed, 0..1]: a judge of pace, not a spring: whatever speed it is hit
   * at, it bats it most of the way back to this speed (1 = exactly this).
   */
  steady?: [number, number];
  /** "brass": a horse brass on a spring box; "cat": a cat on the floor that bats the ball up. */
  style?: "brass" | "cat";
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
  /** Places in his yard he won't nose a ball into (x1, z1, x2, z2). */
  avoid?: [number, number, number, number][];
  /** Top running speed (units/s). Default 2.2. */
  speed?: number;
  style?: "dog";
  /** The slopes of the ground he runs on (put there by contours.ts). */
  land?: LieOfLand;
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
  /** Run into it while it's down and it costs a stroke (it's locked up for the night). */
  costs?: boolean;
  /** Where the warning lamp hangs. */
  lamp?: Vec3;
}

/**
 * A long see-through tube (the yard of ale): a ball that rolls into the funnel
 * at `points[0]` rattles along it, and must have the pace to climb out of the
 * bulb at the far end. Too slow and it rolls all the way back out of the
 * funnel (still in play); the more pace to spare, the faster it leaves the bulb along `exitDir`.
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
  /**
   * A trapdoor's way through while it's open: a ball crossing the hatch at
   * x = `at` (give or take `half`) goes down under the lid, `drop` below its
   * hinge, keeping `keep` of its pace.
   */
  under?: { at: number; half: number; drop: number; keep: number };
  /** Fraction of each period it takes to swing open (default: as long as it takes to shut). */
  snap?: number;
  /**
   * A trapdoor that throws whatever's lying on it when it bangs open: over the
   * beam behind it and down on to the floor at `y`, landing at `near` (z) from
   * right by the hinge, and `far` from its front edge. In the air for `secs`.
   */
  toss?: { near: number; far: number; y: number; secs: number };
}

/**
 * An empty barrel stood on end, light enough for a ball to bowl over: hit it
 * hard enough and it rolls away to `to`, and stays gone for the rest of the hole.
 */
export interface KegPinPiece {
  kind: "kegpin";
  at: Vec3;
  radius: number;
  height: number;
  /** Where it ends up, lying on its side. */
  to: Vec3;
}

/**
 * Cobweb: grabs and holds a ball (its next putt tears it loose, clinging a little),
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

// ——— the games room (holes 7–9) ———

/**
 * A pocket in a pool or snooker table: a round hole in the cloth (cut in the
 * floor it lies on). A ball that drops into it is out of bounds, unless the
 * pocket is `open`, when it just falls through (into a chute underneath).
 */
export interface PocketPiece {
  kind: "pocket";
  /** Centre of the hole, at the height of the cloth. */
  at: Vec3;
  radius: number;
  open?: boolean;
  /** How far out (units from its centre) it draws a rolling ball in, and how hard. Defaults: twice its radius, POCKET_PULL. */
  reach?: number;
  pull?: number;
  /** Draw a lamp-lit brass ring round it (the one to aim for). */
  lit?: boolean;
}

/** A pool or snooker ball, too heavy to shift: the golf ball bounces off it. */
export interface PoolBallPiece {
  kind: "poolball";
  /** Centre of the ball. */
  at: Vec3;
  radius: number;
  colour: string;
  /** Striped ball (white with a band of `colour`). */
  stripe?: boolean;
  /** Number on its spot (pool balls). */
  number?: number;
  /** Loose: heavy, but a golf ball can nudge it a little way (snooker balls). */
  loose?: boolean;
}

/**
 * A regular lining up a shot with his cue. Every `period` seconds he strikes:
 * a moving ball that's crossing the chalk mark at the cue tip (`spot`) then is
 * fired along `dir` at `speed`. Catch the tip off-centre and the shot goes off
 * line. His elbow draws back for `tell` seconds first.
 */
export interface CuePiece {
  kind: "cue";
  /** The chalk mark the tip strikes, on the cloth. */
  spot: Vec3;
  /** Which way the cue fires (x, z). */
  dir: Vec2;
  speed: number;
  period: number;
  phase?: number;
  /** How many radians a ball 0.1 off the centre of the tip is sent off line (beyond the tip's sweet spot). Default 0.25. */
  spin?: number;
  /** How far his aim wanders from one shot to the next (radians either way). Default 0: a machine. */
  waver?: number;
  /** Where his feet are (he's a giant: he stands on the pub floor at this x, z). */
  stand: Vec2;
  /** Height of the pub floor he stands on. */
  floorY: number;
}

/** The tables shared with the cue sports game: its 12 ft snooker table and 7 ft English pool table. */
export type RealTableKind = "snooker" | "pool";

/**
 * A table shared with the cue sports game (see pub/cuesports): its woodwork,
 * cushions, pockets and cloth, scaled up from metres and drawn in the
 * course's toon shading. Purely visual: realTable (holes/pub/realTable.ts)
 * builds the colliders from the same geometry.
 */
export interface RealTablePiece {
  kind: "realtable";
  table: RealTableKind;
  /** A corner with no pocket (the cup's): its cushions close off square. */
  closed?: "nw" | "ne" | "sw" | "se";
  /** The woodwork turns see-through while a ball is inside the table (riding its ball return). */
  seeThrough?: boolean;
  /** The ball-return window on the end of the table: its centre on the end face, and which way the face looks (-1: -z, 1: +z). */
  window?: { at: Vec3; facing: -1 | 1 };
  /** Centre of the cloth; the table's length runs along z, the baulk end towards +z. */
  at: Vec3;
  /** Course units per metre. */
  scale: number;
  floorY: number;
  /** Where the cup sits on the cloth (x, z): a hole is cut in the cloth for it. */
  cup?: Vec2;
  /** Hang green lampshades this far above the cloth (0 / omitted: none). */
  lamp?: number;
}

/**
 * A ball-return chute hidden inside a table: drop into the pocket at
 * `entrance` and the ball rolls along `points` (inside the table, which goes
 * see-through), then out of the end at `exitSpeed`.
 */
export interface ChutePiece {
  kind: "chute";
  /** The pocket it starts under (centre of the hole, at cloth height). */
  entrance: Vec3;
  radius: number;
  /** Ball-centre line through the chute; the last point is where it comes out. */
  points: Vec3[];
  /** How fast it runs down the chute (units/s). */
  speed?: number;
  /** Speed it leaves the end at, along the chute's last leg. */
  exitSpeed: number;
}

/** The pub dog, lying down. Its tail sweeps back and forth across `sweep` radians. */
export interface DogPiece {
  kind: "dog";
  at: Vec3;
  /** Way its nose points (radians about y, 0 = towards -z). */
  facing: number;
  /** Tail length (it reaches this far from the dog's rump). */
  tail: number;
  sweep: number;
  /** Which way the tail points at rest, relative to the nose (radians, default π: straight back). */
  tailBase?: number;
  period: number;
  phase?: number;
  /** Dog size (1 = pub scale, a big dog to a golf ball). */
  scale?: number;
}

export type PubPiece = CatFlapPiece | PopperPiece | FlapPiece | CobwebPiece | SlickPiece | KegPinPiece | PocketPiece | PoolBallPiece | CuePiece | RealTablePiece | DogPiece | ChutePiece | CornerPiece | ChaserPiece | ShutterPiece | TubePiece | DimPiece;
// Holes 10 to 12 (darts, fruit machine, jukebox, skittles): see ./pubCornerTypes.
