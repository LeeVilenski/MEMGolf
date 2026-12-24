// Pieces only The Royal Albatross has. What they do to a ball is in theatre/rules.ts,
// when they do it in theatre/clock.ts, and what they look like in theatre/Pieces.tsx.
import type { LieOfLand, Vec2, Vec3 } from "./types";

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
  item: "bank" | "playbill" | "kickplate" | "bollard" | "popcorn" | "bust" | "tricycle" | "stairs" | "tallhat" | "footstool" | "cherub" | "drum" | "conductor" | "log" | "plytree" | "toadstool" | "lighthouse" | "pots" | "tophat" | "boxdoor" | "couch" | "desks";
  at: Vec3;
  rotation?: number;
  size?: number;
}

/** Rows of tip-up seats, everybody in them. A row's as good as a wall till they stand up to clap, one row after another. */
export interface RowsPiece {
  kind: "rows";
  /** Each row: along x between these at z, how high the floor is there, when it stands (seconds into the period), and the x of the aisle a ball that's sat on is passed along to. */
  rows: { x1: number; x2: number; z: number; y: number; at: number; aisle: number }[];
  period: number;
  /** Seconds a row's on its feet for. */
  up: number;
}

/** The Duchess's opera glasses, sweeping to and fro. In at the big end (the west), and a ball comes out of the other one tiny. */
export interface GlassesPiece {
  kind: "glasses";
  at: Vec3;
  period: number;
  /** How far round they swing each way (radians), and how nearly straight they must be to look down. */
  swing: number;
  true: number;
  /** Where the ball's its own size again, and how fast it goes on for the cup. */
  grown: Vec3;
  /** (At most. A ball that only just gets to them comes out slower, and stops short.) */
  roll: number;
  /** Where on the brass corner a putt comes off for them: there's a gilt hand pointing from it. */
  aim: Vec3;
}

/** A trombone. Once a period its slide shoots out along a line, through the little doors in the music desks. */
export interface SlidePiece {
  kind: "slide";
  from: Vec3;
  to: Vec3;
  period: number;
  /** Faster than this across the end of it and the ball gets by. */
  gentle: number;
  /** Where the doors are. */
  flaps: Vec2[];
}

/** The wicked baron and his lantern: he looks round now and then, and boots back any ball he sees rolling. Only the trees' shadows hide one. */
export interface BaronPiece {
  kind: "baron";
  at: Vec3;
  /** The trees (posts do the bouncing), and half how wide each is to the light. */
  trees: Vec2[];
  wide: number;
  /** The glade he looks over. */
  glade: { x1: number; z1: number; x2: number; z2: number };
  period: number;
  /** When he looks round, for `look` seconds; and from `stare` to the end of the period he doesn't turn back at all. */
  /** The slope of the ground (holes/contours.ts puts it in). */
  land?: LieOfLand;
  looks: number[];
  look: number;
  stare: number;
}

/** A rowing boat on the storm machine's wooden waves, going round and round: along the quay, over, back, and in at the lighthouse steps. */
export interface BoatPiece {
  kind: "boat";
  /** The sea: outline, and the height of the quays round it. */
  sea: { x1: number; z1: number; x2: number; z2: number; y: number };
  /** Its way round, and how long it takes from each point to the next (two the same: it waits). */
  way: { at: Vec2; secs: number }[];
  /** Which point it waits at for a ball, and which it's put off at. */
  quay: number;
  steps: number;
  /** Harder than this and a ball skips over the boat. */
  gentle: number;
  off: Vec3;
  roll: number;
}

/** The magician's box, sawn in half. Whatever goes in at the head comes out at the feet, wherever they've been wheeled to. */
export interface SawboxPiece {
  kind: "sawbox";
  /** The open end of the head half (it faces south), and half its width. */
  head: Vec3;
  half: number;
  /** The middle of the platform the feet go round, how far out, and how far out a ball lands. */
  middle: Vec3;
  orbit: number;
  lands: number;
  /** The height it lands at. */
  floor: number;
  /** Where the feet stop (radians, x towards z, always increasing), how long for, and how long to the next. */
  stops: { a: number; wait: number; move: number }[];
}

/** Something to knock that sets the house on everybody else (a post does the bouncing). */
export interface PromptPiece {
  kind: "prompt";
  does: "encore" | "pelted" | "cymbals" | "booted" | "gale" | "wand";
  at: Vec3;
  radius: number;
  /** The wand: where it conjures a ball to. */
  to?: Vec3;
}

export type TheatrePiece = CarpetPiece | TillPiece | ChandelierPiece | TripodPiece | HousePropPiece | RowsPiece | GlassesPiece | SlidePiece | BaronPiece | BoatPiece | SawboxPiece | PromptPiece;
