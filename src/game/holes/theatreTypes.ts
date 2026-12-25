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
  item: "bank" | "playbill" | "kickplate" | "bollard" | "popcorn" | "bust" | "tricycle" | "stairs" | "tallhat" | "footstool" | "cherub" | "drum" | "conductor" | "log" | "plytree" | "toadstool" | "lighthouse" | "pots" | "tophat" | "boxdoor" | "couch" | "desks" | BackstageProp;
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
  /** It only has the push to carry a ball off if it meets it this near the start: further out, it just knocks it aside. */
  near: number;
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
  does: "encore" | "pelted" | "cymbals" | "booted" | "gale" | "wand" | "locked" | "pinned" | "spilt" | "levered" | "whipped" | "dialled" | "sandbagged" | "rumbled" | "curtained";
  at: Vec3;
  radius: number;
  /** The wand: where it conjures a ball to. */
  to?: Vec3;
}

/** What stands about backstage, under the stage and up above it (holes 10 to 18). */
export type BackstageProp = "firebucket" | "trunk" | "pincushion" | "reel" | "paintpot" | "timber" | "smoke" | "column" | "laurels" | "fan" | "coupe" | "pinrail" | "coil" | "bouquet" | "mirrorglass";

/**
 * The dressing rooms between three corridors, and the butler. Every time round he goes in at one of the lower doors, comes
 * out of the one that goes with it, crosses the corridor and goes through a top one. A door's open for a moment as he uses
 * it, and a ball that follows him comes out where he does, going the way it was. (Which way he goes: butlerAt in theatre/clock.ts.)
 */
export interface FarcePiece {
  kind: "farce";
  /** His three ways through (x): in at `a`, out at `b`, and straight through `c`. */
  ways: { a: number; b: number; c: number }[];
  /** The two walls: the z of each one's south and north face. */
  lower: [number, number];
  upper: [number, number];
  y: number;
  /** Half a doorway. */
  half: number;
  period: number;
  /** When (into the period) he opens the first door, when he opens the second, how long each stays open, and when the vicar comes out of the wrong one. */
  first: number;
  second: number;
  open: number;
  vicar: number;
}

/** Two brass clothes rails over the stairwell, too far apart for a ball: only a giant one rides them, down to the pincushion at the end. */
export interface RailsPiece {
  kind: "rails";
  /** The middle of the pair, from the ironing board to the pincushion. */
  way: Vec3[];
  /** How far apart they are. */
  gap: number;
  /** Slower than the first of these and it tips off at the first bend; faster than the second and it jumps them. */
  pace: [number, number];
}

/** Bridges over a gap. All but one are paint on canvas, and which one isn't changes every round (theatreFx.deal). Only the real one's shadow swings with the lamp. */
export interface BridgesPiece {
  kind: "bridges";
  /** Each one's south and north end (its middle line). */
  ways: { from: Vec3; to: Vec3 }[];
  width: number;
  /** The lamp over the gap. */
  lamp: Vec3;
  /** Where a kicked-over bucket's paint goes (x1, z1, x2, z2). */
  spill: [number, number, number, number];
}

/** Star traps under the stage. The cue board says which goes next: red to stand by, green and up it goes, with whatever's stopped on it. */
export interface TrapsPiece {
  kind: "traps";
  /** The middle of each platform, and half its width and depth. */
  at: Vec3[];
  half: Vec2;
  /** Seconds from one going up to the next, and how many of those the lamp's red for. */
  every: number;
  standby: number;
  board: Vec3;
}

/** A Roman arena: two treadmills running back towards the tee, and three chariots galloping on them. The middle one drops back, then surges to the front. */
export interface ChariotsPiece {
  kind: "chariots";
  belt: { x1: number; z1: number; x2: number; z2: number; y: number };
  /** How fast the floor's running, and how quickly it takes a ball with it. */
  speed: number;
  /** The middle one: its x, how far back (z, the tail of it) and how far forward it goes, and how long that takes. */
  middle: { x: number; back: number; front: number };
  period: number;
  /** The other two: x, and the z they gallop at. */
  sides: Vec2[];
  /** No faster than this past the tailboard, and no further than this off its middle. */
  gentle: number;
  true: number;
}

/** The follow spot: it sets off from the tee, goes off the mirrored panel as a ball would, and stops on the cup. The chorus line only parts for a ball that's in it. */
export interface LimelightPiece {
  kind: "limelight";
  /** Tee, mirror, cup. */
  way: Vec3[];
  /** How fast it sets off. */
  speed: number;
  radius: number;
  period: number;
  /** The chorus line: along x between these, at z. */
  line: { x1: number; x2: number; z: number };
}

/** A family of trapeze artists. The first catches a ball at the top of a hop off the end of the springboard, and only lets go of it if her brother's there. */
export interface TrapezePiece {
  kind: "trapeze";
  /** Where the hands of each are as she's nearest (first) and furthest, and how long each takes there and back. */
  first: { near: Vec3; far: Vec3; period: number };
  second: { near: Vec3; far: Vec3; period: number };
  /** Where a ball's put back if there's nobody to throw it to. */
  back: Vec3;
}

/** A plank that isn't nailed down. A ball that stops on it goes over the side with it. */
export interface TipplankPiece {
  kind: "tipplank";
  at: Vec3;
  size: Vec2;
}

/** The thunder runs: a cannonball every so often, and two sets of points that flip each time something's gone over them. */
export interface ThunderPiece {
  kind: "thunder";
  /** The main run, from its mouth; the points are at the ends of its first and second lengths. */
  way: Vec3[];
  /** Wrong turnings: into the net, and into the fire bucket. */
  net: Vec3;
  bucket: Vec3;
  every: number;
  /** How long a ball takes to run right down it. */
  ride: number;
  mouth: number;
  /** Faster than this into it and a ball runs into the cannonball in front. */
  gentle: number;
  /** How long after a cannonball's gone by there's still room to follow it (seconds). */
  behind: number;
}

/** Twelve footlights and, asleep on her nest at the end of them, the Royal Albatross with a rocket under her. */
export interface FinalePiece {
  kind: "finale";
  /** The footlights: along x between these, at z; and how far off (z) a burning ball still lights one. */
  lights: { x1: number; x2: number; z: number; y: number; count: number };
  /** The line a ball has to keep to, and how far off it. */
  line: number;
  reach: number;
  nest: Vec3;
  /** No faster than this on to the nest. */
  gentle: number;
  /** Her lap of the auditorium. */
  lap: Vec3[];
}

export type BackstagePiece = FarcePiece | RailsPiece | BridgesPiece | TrapsPiece | ChariotsPiece | LimelightPiece | TrapezePiece | TipplankPiece | ThunderPiece | FinalePiece;

export type TheatrePiece = CarpetPiece | TillPiece | ChandelierPiece | TripodPiece | HousePropPiece | RowsPiece | GlassesPiece | SlidePiece | BaronPiece | BoatPiece | SawboxPiece | PromptPiece | BackstagePiece;
