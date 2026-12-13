// Data format for a hole. Every hole in every course is described with these
// pieces, so new holes are data rather than code.
//
// Coordinates: x = east, y = up, z = south (towards the player at the tee).
// One unit is roughly one "minigolf foot"; the ball has radius BALL_RADIUS.

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type Theme = "wild-west" | "pub" | "space-station";

/** Flat playing surface. `center.y` is the height of the top surface. */
export interface FloorPiece {
  kind: "floor";
  center: Vec3;
  size: Vec2; // [width (x), depth (z)]
  color?: string;
}

/**
 * A strip of surface between two points (top surface goes from `from` to `to`).
 * Use for ramps, bridges and the narrow risky shortcut planks.
 */
export interface StripPiece {
  kind: "strip";
  from: Vec3;
  to: Vec3;
  width: number;
  style?: "felt" | "plank" | "rail";
}

/** Bumper wall between two points on the ground (x, z). */
export interface WallPiece {
  kind: "wall";
  from: Vec2;
  to: Vec2;
  y?: number; // base height, default 0
  height?: number; // default 0.45
  thickness?: number; // default 0.25
}

/** Round obstacle (cactus, barrel, post). */
export interface PostPiece {
  kind: "post";
  at: Vec3;
  radius: number;
  height: number;
  style?: "cactus" | "barrel" | "post";
}

/** Rotating turnstile / wagon wheel that sweeps the floor. */
export interface SpinnerPiece {
  kind: "spinner";
  at: Vec3;
  radius: number;
  arms: number;
  speed: number; // radians per second, negative = clockwise
}

/** Purely decorative (no collision). */
export interface DecorPiece {
  kind: "decor";
  at: Vec3;
  item: "mesa" | "cactus" | "sign" | "arch" | "water" | "dune";
  scale?: number;
  rotation?: number;
  text?: string;
  /** For water: width/depth of the pool or river. */
  size?: Vec2;
}

export type Piece = FloorPiece | StripPiece | WallPiece | PostPiece | SpinnerPiece | DecorPiece;

export interface HoleDef {
  id: string;
  course: Theme;
  number: number;
  name: string;
  par: number;
  tee: Vec3;
  cup: Vec3;
  pieces: Piece[];
  /** Where the camera starts (relative offsets are fine). */
  camera?: { position: Vec3; target: Vec3 };
  /** Where the wooden "Par N" sign stands (on the ground beside the tee). */
  parSign?: { at: Vec3; rotation?: number };
  /** Short description of the risky hole-in-one shortcut, shown on the hole card. */
  shortcutHint?: string;
}
