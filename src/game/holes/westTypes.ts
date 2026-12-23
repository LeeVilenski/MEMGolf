// Pieces only the Wild West uses. Their rules are in west/rules.ts, their looks in west/.
import type { Vec2, Vec3 } from "./types";

/** A cell: a ball that comes to rest in here is let out at `out` (no stroke to pay, but it's a long way back). */
export interface LockupPiece {
  kind: "lockup";
  from: Vec2;
  to: Vec2;
  y: number;
  out: Vec3;
}

/** A flap over a trail that only swings one way: a ball rolling back against `dir` is stopped on it. */
export interface OneWayPiece {
  kind: "oneway";
  at: Vec3;
  dir: Vec2;
  width: number;
}

/** A stretch of wall that isn't always there: gone for `gone` seconds of every `period`. */
export interface PhantomPiece {
  kind: "phantom";
  from: Vec2;
  to: Vec2;
  y?: number;
  height?: number;
  period: number;
  gone: number;
  phase?: number;
}

/** Dressing with a little life in it (no collision). What each needs is in west/Decor.tsx. */
export interface WestDecorPiece {
  kind: "west";
  item:
    | "rope" | "snapped" | "lamppost" | "dock" | "straw" | "pebbles" | "stakes" | "scrub" | "nuggets" | "coins" | "scorch" | "vaultclock" | "strata" | "creek"
    | "hangsign" | "shutters" | "gunslinger" | "townclock" | "marker" | "shaftlamp" | "flowers" | "sandpath" | "mist" | "crow" | "roots" | "coffinlid" | "foam"
    | "spray" | "drift" | "windowlight" | "ghostpiano" | "balcony" | "lowsun" | "duellist" | "warning" | "bales";
  at: Vec3;
  rotation?: number;
  scale?: number;
  /** Width/length, or whatever the item calls for. */
  size?: Vec2;
  /** A line to follow: ropes, tracks, streams. */
  points?: Vec3[];
  text?: string;
  /** Keep time with something: seconds a cycle, and where in it to start. */
  period?: number;
  phase?: number;
  n?: number;
}

export type WestPiece = LockupPiece | OneWayPiece | PhantomPiece | WestDecorPiece;
