// Pieces only The Grand Bogey has. What they do to a ball is in hotel/rules.ts,
// when they do it in hotel/clock.ts, and what they look like in hotel/Pieces.tsx.
import type { HotelKnock } from "../hotel/rules";
import type { Vec2, Vec3 } from "./types";

/** x1, z1, x2, z2. */
export type Oblong = [number, number, number, number];

/** A roller shutter across a loading bay (along x). The van beeps three times, a second apart, and up it goes for a moment. */
export interface BayDoorPiece {
  kind: "baydoor";
  from: Vec2;
  to: Vec2;
  /** Seconds from one opening to the next, and how long it's up for. */
  period: number;
  open: number;
  /** Where the van backs in and out of (its middle, when it's in; it backs in from the north). */
  van: Vec3;
}

/** A tumble dryer: in at the glass door (the south side), and on the ping whatever's in it is thrown out of the back. */
export interface DryerPiece {
  kind: "dryer";
  /** The machine. */
  body: Oblong;
  /** The door: from one x to another, along z. */
  door: { z: number; x1: number; x2: number };
  /** Where it's thrown out. */
  out: Vec2;
  /** Seconds from one ping to the next. */
  period: number;
  /** In time for the ping: with this long to go, from the least to the most. */
  last: [number, number];
}

/**
 * The dumb waiter: three plates in a row on the floor, each on a lift of its own.
 * Whichever a first putt stops on is hoisted. The fish goes where the cup is; the others come back.
 */
export interface DumbWaiterPiece {
  kind: "dumbwaiter";
  /** All three plates, the nearest (the soup) to the north. Past the last there are flour sacks. */
  over: Oblong;
  /** Where it tips a ball out at the top. */
  top: Vec3;
  /** The bell board, and the way it faces (a yaw). */
  board: Vec3;
  facing: number;
}

/** The message tube at reception: up a ramp of suitcases and in at its mouth, flat out, then round the ceiling and out behind the desk. */
export interface AirPostPiece {
  kind: "airpost";
  /** The desk it goes round. */
  desk: Oblong;
  /** The ramp goes up from `foot` to `end` (eastwards), `half` a width either side of z. */
  ramp: { foot: number; end: number; z: number; half: number };
  /** The desk bell. */
  bell: Vec3;
  /** Round the ceiling, corner by corner, from its mouth to where it comes out. */
  tube: Vec3[];
  /** Seconds from one lot of dings to the next. */
  period: number;
}

/** The revolving door: in at the south, and out at the west if the ball pushes it three quarters of the way round. */
export interface RevolvingPiece {
  kind: "revolving";
  at: Vec2;
  radius: number;
  /** The way in. */
  mouth: { z: number; x1: number; x2: number };
  /** The way out you want (its east side's where a ball leaves the door). */
  exit: { x: number; z1: number; z2: number };
  /** Where it's sent: what a ball bounces off on its way from there. */
  plate: Vec2;
}

/** The conveyor toaster: in at the slot between two slices, twice round, and out of the back at the butter. */
export interface ToasterPiece {
  kind: "toaster";
  body: Oblong;
  /** The slot, on its west side. */
  slot: { x: number; z1: number; z2: number };
  /** The belt's loop, corner by corner, starting from the slot; and the rack down to where a ball's let go. */
  loop: Vec3[];
  rack: Vec3[];
  /** Seconds between slices, and how long after one there's room for a ball: from, to. */
  every: number;
  gap: [number, number];
  /** Where a ball that's bumped a slice drops off. */
  side: Vec3;
  /** The egg timer by the tee. It pings when it's time to start a putt, and it's green for as long as that's true (seconds after a slice goes in: from, to). */
  timer: Vec3;
  go: [number, number];
}

/** Maple syrup, all over a lane. It's always there, and it takes the pace out of anything that rolls through. */
export interface SyrupPiece {
  kind: "syrup";
  over: Oblong;
}

/** A wall of butter along x. A hot ball (one going north: it can only have come from the toaster) melts through. */
export interface ButterPiece {
  kind: "butter";
  from: Vec2;
  to: Vec2;
}

/** Number 7: in at the door, between the boards that creak, and softly into the guest's slipper. He gets up, still asleep, and shuffles off with it to the cup. */
export interface GuestRoomPiece {
  kind: "guestroom";
  door: { z: number; x1: number; x2: number };
  latch: { z: number; x1: number; x2: number };
  bed: Oblong;
  /** The floorboards that creak. */
  boards: Oblong[];
  /** How fast a ball can come in at the door and not wake him. */
  quiet: number;
  /** The slipper, and how far either side of its middle a ball still goes in. */
  slipper: Vec2;
  half: number;
  /** Where he tips it out. */
  tip: Vec2;
}

/** Two sprung beds: up the turned-down blanket, off one, off dad in the other, and down on to the rug. */
export interface BedsPiece {
  kind: "beds";
  /** The bottom of the blanket (its west side), and the way a ball should be going when it gets there. */
  ramp: { x: number; z1: number; z2: number };
  line: Vec2;
  /** Where it lands, one after another: the first bed, dad's belly, the rug. */
  first: Vec3;
  belly: Vec3;
  rug: Vec3;
  /** The head end of the beds. */
  head: number;
  /** Down between the beds, and where it comes out. */
  gap: Vec3;
  foot: Vec3;
  /** How fast it has to be going: from, to. */
  pace: [number, number];
  /** Where the judges stand. */
  judges: Vec3;
}

/** The minibar: hit the first miniature square and hard enough and they all go over, one after another, round to the champagne. That goes off, and so does the ball. */
export interface MinibarPiece {
  kind: "minibar";
  door: { z: number; x1: number; x2: number };
  /** Cold, and slick. */
  shelf: Oblong;
  /** One after another, in the order they go over. The last's the champagne. */
  bottles: Vec2[];
  /** The far end of the shelf, where the ball lands. */
  lip: Vec2;
  /** What else you can be charged for touching, once somebody's told them to watch you: x, z, radius. */
  dear: [number, number, number][];
}

/** The water slide: in at its mouth (with the right pace), round the tower, and out over the pool. There has to be something to land on. */
export interface FlumePiece {
  kind: "flume";
  /** The gap in the deck's rail, where a ball should cross it, and the way it should be going. */
  mouth: { z: number; x1: number; x2: number };
  lip: Vec3;
  line: Vec2;
  /** The way down, and what it goes round. */
  chute: Vec3[];
  tower: Vec3;
  /** The pool cover, when it's out. */
  cover: Oblong;
  /** Where a ball lands on it, where it comes down on the tiles, and where one that's stuck gets carried back to. */
  land: Vec3;
  out: Vec3;
  back: Vec3;
  /** How fast it has to be going: from, to. */
  pace: [number, number];
  /** Seconds from one third whistle to the next, and how long after it is soon enough. */
  period: number;
  open: number;
}

/** A sunlounger across the last stretch (along x), once somebody's been at the towels. */
export interface TowelledPiece {
  kind: "towelled";
  from: Vec2;
  to: Vec2;
}

/** The massage table: under one hand and then the other. */
export interface MassagePiece {
  kind: "massage";
  hands: [{ z: number; x1: number; x2: number }, { z: number; x1: number; x2: number }];
  /** Seconds from one third chop to the next, how long he lifts each hand for, and how long after the first the second goes up. */
  period: number;
  open: number;
  lag: number;
  /** Where a ball that's been chopped ends up. */
  corner: Vec3;
  /** Once somebody's passed him the oil: a ball that stops this near the cup gets rolled away to there. */
  tense: number;
  rolled: Vec3;
}

/** The ballroom's turning floor: stop on the star as the drums roll, and it takes you half way round and on to the cup. */
export interface DancefloorPiece {
  kind: "dancefloor";
  at: Vec2;
  radius: number;
  star: Vec2;
  /** How near the star's near enough. */
  catch: number;
  /** The way on to it, and the way off (which is only a way off). */
  way: { z: number; x1: number; x2: number };
  out: { z: number; x1: number; x2: number };
  /** Where you're shown to. */
  door: Vec3;
  bulbs: Vec3;
  /** Seconds from one turn to the next, how long it takes over one, and how long the drums roll for before it. */
  period: number;
  swing: number;
  roll: number;
  /** How fast it sends a ball on. */
  pace: number;
}

/** Something on a wall to upset other players with (so it's only there if there are any). For what it does, see hotel/mess.ts. */
export interface PestPiece {
  kind: "pest";
  item: "saucer" | "powder" | "bell" | "porterbell" | "pushplate" | "dial" | "boots" | "alarm" | "bill" | "towels" | "oil" | "cymbal";
  at: Vec3;
  /** Out from the wall (x, z; length 1). */
  facing: Vec2;
  does: HotelKnock;
}

/** Soapsuds all over a lane, once somebody's hit the powder. */
export interface SudsPiece {
  kind: "suds";
  over: Oblong;
}

export type HotelBankLook = "sacks" | "parcels" | "sheets" | "baskets" | "pans" | "veg" | "luggage" | "ferns" | "papers" | "pastries" | "fruit" | "toys" | "snacks" | "rings" | "towels" | "pebbles" | "presents" | "chairs";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface HotelPropPiece {
  kind: "hotelprop";
  item: "bank" | "buffer" | "crates" | "ironing" | "mills" | "bins" | "porter" | "basket" | "pillows" | "stockpot" | "palm" | "trolley" | "suitcases" | "doorman" | "umbrellas" | "newspapers" | "cereal" | "plates" | "marmalade" | "rope" | "shoes" | "tray" | "iceman" | "teddy" | "openCase" | "slippers" | "champagne" | "spike" | "cocktails" | "lounger" | "lifeguard" | "sunbather" | "stack" | "hotstones" | "cucumber" | "towelpile" | "toptable" | "conga" | "flipchart" | "cake";
  at: Vec3;
  rotation?: number;
  /** The length of anything across a lane or along a wall; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  look?: HotelBankLook;
}

export type HotelPiece = BayDoorPiece | DryerPiece | DumbWaiterPiece | AirPostPiece | RevolvingPiece | ToasterPiece | ButterPiece | SyrupPiece | GuestRoomPiece | BedsPiece | MinibarPiece | FlumePiece | TowelledPiece | MassagePiece | DancefloorPiece | PestPiece | SudsPiece | HotelPropPiece;
