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
  item: "angel" | "tomb" | "headstone" | "scraper" | "graverail" | "lampstand" | "candlestick" | "piano" | "tablecloth" | "fireguard";
  at: Vec3;
  rotation?: number;
  scale?: number;
  text?: string;
}

/** Something that happens for `on` seconds each time the clock strikes, every `period`. */
export interface Strike {
  period: number;
  on: number;
  phase?: number;
}

/** A suit of armour against the wall, holding up a shield the ball rings off (a hidden wall in the "shield" style). */
export interface ArmourPiece {
  kind: "armour";
  /** The middle of the shield's face, at the floor. */
  at: Vec3;
  /** 1: he faces east; -1: west. */
  facing: 1 | -1;
}

/** An axe on a long haft, swinging from side to side (along x) over the point `at`. */
export interface AxePiece {
  kind: "axe";
  at: Vec3;
  length: number;
  /** How far it swings either way (radians). */
  swing: number;
  period: number;
  phase?: number;
}

/** A trapdoor under the carpet: roll over it and you're through it. */
export interface TrapdoorPiece {
  kind: "trapdoor";
  at: Vec3;
  /** Width (x), depth (z). */
  size: Vec2;
}

/** Something sliding to and fro on its own: a dining chair, or crockery floating over the cloth. */
export interface HauntMoverPiece {
  kind: "hauntmover";
  item: "chair" | "plates";
  from: Vec3;
  to: Vec3;
  period: number;
  phase?: number;
  /** Which way a chair faces (radians about y). */
  rotation?: number;
}

/** The hound's rug. He fetches any ball that lands on it back to the tee, the way `path` goes. */
export interface HoundPiece {
  kind: "hound";
  /** Middle of the rug. */
  at: Vec3;
  size: Vec2;
  path: Vec2[];
}

/** The butler's silver dish, set flush round the cup: a ball that drops in from the air is served. */
export interface DishPiece {
  kind: "dish";
  at: Vec3;
  radius: number;
}

/**
 * Ghosts waltzing in rings. Any couple that catches the ball kicks it off to
 * the edge of the floor, except the bride (the first of ring `bride`): brought
 * gently to her feet on a player's first putt, it's danced all round the room
 * and set down by the cup. They stand still (and let a ball straight through
 * them) while the clock's striking.
 */
export interface DancePiece {
  kind: "dance";
  at: Vec3;
  rings: { r: number; n: number; period: number; dir: 1 | -1; phase?: number }[];
  bride: number;
  maxSpeed: number;
  strike: Strike;
}

export type HauntedPiece = SlabPiece | GravePiece | KnockerPiece | StairsPiece | HauntPropPiece | ArmourPiece | AxePiece | TrapdoorPiece | HauntMoverPiece | HoundPiece | DishPiece | DancePiece;
