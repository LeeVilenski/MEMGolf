// Pieces only The Royal Albatross has. What they do to a ball is in theatre/rules.ts,
// when they do it in theatre/clock.ts, and what they look like in theatre/Pieces.tsx.
import type { Vec3 } from "./types";

/**
 * A red carpet that's kicked out up a flight of steps every so often, then rolled back up from
 * the street end. The steps are a "hidden" strip: with the carpet over them a ball runs up it like
 * any slope, and where they're bare it bounces back off the risers.
 */
export interface CarpetPiece {
  kind: "carpet";
  /** Its middle line, its width, and where it runs from (the street) and to (the doors). */
  x: number;
  width: number;
  from: number;
  to: number;
  /** The flight of steps: its foot and its top (z), their heights, and how wide it is. */
  foot: number;
  top: number;
  low: number;
  high: number;
  stepsWidth: number;
  /** Seconds from one kick to the next. */
  period: number;
}

/** A cash register at the end of a counter. Ring its No Sale key (a stretch of wall) and, a while later, the drawer flies out. */
export interface TillPiece {
  kind: "till";
  /** The key: along x between these, on the south face of the wall at z. */
  key: { x1: number; x2: number; z: number };
  /** The middle of the drawer's front when it's shut; it comes out along +x. */
  at: Vec3;
  /** How far it comes out, half its width, and how far off its middle a ball can be and still go straight. */
  reach: number;
  half: number;
  true: number;
  /** How hard the key has to be hit, and seconds from that to the drawer. */
  firm: number;
  delay: number;
}

/** A chandelier on a winch, with the lamplighter's platform slung under it: flush with the floor for a while as the candles are lit, then up it goes, and any ball that's stopped on the platform with it. */
export interface ChandelierPiece {
  kind: "chandelier";
  /** Where the platform comes down, and its radius. */
  at: Vec3;
  radius: number;
  /** Where it tips a ball off (on the floor above). */
  off: Vec3;
  period: number;
  /** Seconds it's down for. */
  down: number;
  /** Faster than this and a ball rolls straight across it. */
  gentle: number;
  /** The winch handle: knock it and it comes down early. */
  handle: Vec3;
}

/** The photographer's tripod (a post does the bouncing). */
export interface TripodPiece {
  kind: "tripod";
  at: Vec3;
  radius: number;
}

/** Everything that's only there to be looked at. A "bank" is drawn for a corner whose walls run off along -x and -z. */
export interface HousePropPiece {
  kind: "houseprop";
  item: "bank" | "playbill" | "kickplate" | "bollard" | "popcorn" | "bust" | "tricycle" | "stairs";
  at: Vec3;
  rotation?: number;
  size?: number;
}

export type TheatrePiece = CarpetPiece | TillPiece | ChandelierPiece | TripodPiece | HousePropPiece;
