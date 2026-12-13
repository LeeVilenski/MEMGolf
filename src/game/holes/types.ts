// Data format for a hole. Every hole in every course is described with these
// pieces, so new holes are data rather than code.
//
// Coordinates: x = east, y = up, z = south (towards the player at the tee).
// One unit is roughly one "minigolf foot"; the ball has radius BALL_RADIUS.

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type Theme = "wild-west" | "pub" | "space-station" | "haunted-mansion";

/** Flat playing surface. `center.y` is the height of the top surface. */
export interface FloorPiece {
  kind: "floor";
  center: Vec3;
  size: Vec2; // [width (x), depth (z)]
  color?: string;
  /** Top surface look. Default chequered felt. */
  surface?: "felt" | "water" | "boards";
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
  y?: number; // base height at `from`, default 0
  y2?: number; // base height at `to` (for walls running up a ramp), default = y
  height?: number; // default 0.45
  thickness?: number; // default 0.34
}

/** Kinematic obstacle (minecart) sliding back and forth between two points. */
export interface MoverPiece {
  kind: "mover";
  from: Vec3;
  to: Vec3;
  period: number; // seconds for a full there-and-back
  phase?: number; // 0..1 offset
  size?: Vec3; // default minecart [1.1, 0.55, 0.8]
  style?: "minecart" | "tumbleweed";
}

/**
 * A hollow minecart whose rim is level with the course. Putt the ball into it
 * and it carries the ball along the track, then tips it out onto the next
 * section at the far end.
 */
export interface RideCartPiece {
  kind: "ridecart";
  /** Pick-up end: cart top-centre (y = rim height = course height). */
  from: Vec3;
  /** Drop-off end. */
  to: Vec3;
  /** World direction (x, z) the cart tips the ball out at `to`. */
  dumpDir: Vec2;
  travel: number; // seconds one way
  wait?: number; // seconds parked at each end
}

/** Flowing water: carries the ball along `dir` while it's in the water. */
export interface CurrentPiece {
  kind: "current";
  from: Vec2; // rectangle corners (x, z)
  to: Vec2;
  /** Water surface height. */
  y: number;
  dir: Vec2;
  speed: number; // flow speed the ball is dragged towards
  /** How strongly the water grips the ball (per second). Default 1.4. */
  drag?: number;
}

/**
 * Mine shaft: a ball that rolls into the entrance pops out of the exit,
 * heading in `exitDir` at a fraction of its entry speed.
 */
export interface TunnelPiece {
  kind: "tunnel";
  entrance: Vec3;
  /** Direction the entrance faces (the way the ball rolls in), on the ground. */
  entranceDir: Vec2;
  exit: Vec3;
  exitDir: Vec2;
  speedFactor?: number; // default 0.8
}

/** Round obstacle (cactus, barrel, post). */
export interface PostPiece {
  kind: "post";
  at: Vec3;
  radius: number;
  height: number;
  style?: "cactus" | "barrel" | "post" | "bumper" | "rock";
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
  item: "mesa" | "cactus" | "sign" | "arch" | "water" | "dune" | "cliff" | "pitfloor" | "lantern" | "timber" | "tombstone" | "ghost" | "dead-tree" | "coffin";
  scale?: number;
  rotation?: number;
  text?: string;
  /** For water / cliffs / pit floor: width/depth. */
  size?: Vec2;
  /** For cliffs: height. */
  height?: number;
}

export type Piece =
  | FloorPiece
  | StripPiece
  | WallPiece
  | PostPiece
  | SpinnerPiece
  | MoverPiece
  | RideCartPiece
  | CurrentPiece
  | TunnelPiece
  | DecorPiece;

export interface HoleDef {
  id: string;
  course: Theme;
  number: number;
  name: string;
  par: number;
  tee: Vec3;
  cup: Vec3;
  pieces: Piece[];
  /** Point the camera looks towards for the first shot (defaults to the cup). */
  teeAim?: Vec3;
  /** Where the wooden "Par N" sign stands. Placed automatically beside the tee if omitted. */
  parSign?: { at: Vec3; rotation?: number };
  /** Skip the automatically generated desert scenery around the hole. */
  noScenery?: boolean;
  /** Surroundings: open desert (default) or an open-pit mine. */
  setting?: "desert" | "mine";
  /** Short description of the risky hole-in-one shortcut, shown on the hole card. */
  shortcutHint?: string;
}
