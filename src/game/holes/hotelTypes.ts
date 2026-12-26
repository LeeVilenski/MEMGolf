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

/** Number 7: in at the door while the boot boy's got it open, past the bed without waking the guest, and out of the far door (on the latch, from the inside only). */
export interface GuestRoomPiece {
  kind: "guestroom";
  door: { z: number; x1: number; x2: number };
  latch: { z: number; x1: number; x2: number };
  bed: Oblong;
  /** Where the floorboards creak, and how fast a ball can go over them and not wake him. */
  ear: number;
  quiet: number;
  /** Seconds from one opening of the door to the next, and how long it's open for. */
  period: number;
  open: number;
}

/** Two sprung beds: up the turned-down blanket, off one, off the other (if dad's rolled over), off the headboard and down on to the rug. */
export interface BedsPiece {
  kind: "beds";
  /** The bottom of the blanket (its west side), and the way a ball should be going when it gets there. */
  ramp: { x: number; z1: number; z2: number };
  line: Vec2;
  /** Where it lands, one after another. */
  first: Vec3;
  second: Vec3;
  head: Vec3;
  rug: Vec3;
  /** Down between the beds, and where it comes out. */
  gap: Vec3;
  foot: Vec3;
  /** How fast it has to be going: from, to. */
  pace: [number, number];
  /** Seconds from one time dad rolls over to the next, and how long the middle of his bed's free for. */
  period: number;
  free: number;
}

/** The minibar: in at the fridge door while the night porter's got it open, and along the shelf between the miniatures. */
export interface MinibarPiece {
  kind: "minibar";
  door: { z: number; x1: number; x2: number };
  /** Cold, and slick. */
  shelf: Oblong;
  /** Knock one over and it's a stroke. */
  bottles: Vec2[];
  /** What else you can be charged for touching, once somebody's told them to watch you: x, z, radius. */
  dear: [number, number, number][];
  period: number;
  open: number;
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

/** Something across a lane along x (at z), or along z (at x). */
export type GateZ = { z: number; x1: number; x2: number };
export type GateX = { x: number; z1: number; z2: number };

/** The missing floor: a ball that's been over the cold spot goes through the wall, past the bellhop (when his back's turned) and out through the far one. */
export interface MissingPiece {
  kind: "missing";
  chill: { at: Vec3; radius: number };
  wall: GateZ;
  bellhop: GateZ;
  far: GateZ;
  /** Where he shows you back to. */
  back: Vec3;
  period: number;
  open: number;
}

/** Outside room 14: the window, the ledge (at y) and the cradle that fills the gap in it, when it's level. */
export interface OutsidePiece {
  kind: "outside";
  window: GateX;
  balcony: GateZ;
  cradle: Oblong;
  y: number;
  back: Vec3;
  period: number;
  open: number;
}

/** The back stairs: something to set light to a ball, a smoke detector, and the fire exit it unlocks (for so many seconds). */
export interface DrillPiece {
  kind: "drill";
  top: GateX;
  flame: { at: Vec3; radius: number };
  detector: { at: Vec3; radius: number };
  exit: GateX;
  back: Vec3;
  unlocked: number;
}

/** Three rings of bodyguards, a gap in each. */
export interface SecurityPiece {
  kind: "security";
  /** Who they're guarding, how far out each ring is, and half the width of the carpet (which they stand aside for). */
  at: Vec2;
  rings: [number, number, number];
  half: number;
  /** The way the short cut comes from (radians, 0 is east and a quarter turn is south). */
  towards: number;
  way: GateZ;
  back: Vec3;
  period: number;
  open: number;
  /** How long after the first gap each one comes round. */
  lags: [number, number, number];
}

/** The helicopter: while it's down there's no crossing the pad, and when it lifts there's only the very middle of it. Then a gap to be jumped. */
export interface HelipadPiece {
  kind: "helipad";
  eye: Vec3;
  radius: number;
  /** How near the middle's near enough. */
  calm: number;
  way: GateZ;
  gap: GateZ;
  /** It takes this much pace to get over. */
  brisk: number;
  tower: GateZ;
  back: Vec3;
  period: number;
  open: number;
}

/** The laundry chute, from the attic to the front desk, with the lift beside it. (Compare FlumePiece.) */
export interface LaundryPiece {
  kind: "laundry";
  mouth: GateZ;
  lip: Vec3;
  line: Vec2;
  chute: Vec3[];
  out: Vec3;
  back: Vec3;
  pace: [number, number];
  /** The end of the desk (which is only a way off it). */
  desk: GateX;
  lift: { x: number; z1: number; z2: number; y: number };
  period: number;
  open: number;
}

/** Something on a wall to upset other players with (so it's only there if there are any). For what it does, see hotel/mess.ts. */
export interface PestPiece {
  kind: "pest";
  item: "saucer" | "powder" | "bell" | "porterbell" | "pushplate" | "dial" | "boots" | "alarm" | "bill" | "towels" | "oil" | "cymbal" | "liftbell" | "pane" | "alarmglass" | "siren" | "bats" | "deskbell";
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

export type HotelBankLook = "sacks" | "parcels" | "sheets" | "baskets" | "pans" | "veg" | "luggage" | "ferns" | "papers" | "pastries" | "fruit" | "toys" | "snacks" | "rings" | "towels" | "pebbles" | "presents" | "chairs" | "hats" | "gifts" | "ducts" | "pigeons";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface HotelPropPiece {
  kind: "hotelprop";
  item: "bank" | "buffer" | "crates" | "ironing" | "mills" | "bins" | "porter" | "basket" | "pillows" | "stockpot" | "palm" | "trolley" | "suitcases" | "doorman" | "umbrellas" | "newspapers" | "cereal" | "plates" | "marmalade" | "rope" | "shoes" | "tray" | "iceman" | "teddy" | "openCase" | "slippers" | "champagne" | "spike" | "cocktails" | "lounger" | "lifeguard" | "sunbather" | "stack" | "hotstones" | "cucumber" | "towelpile" | "toptable" | "conga" | "flipchart" | "cake" | "aspidistra" | "bucket" | "clock" | "trunks" | "press" | "tea" | "hatbox" | "extinguisher" | "evacuees" | "linen" | "detector" | "piano" | "fruitbasket" | "cordon" | "aircon" | "marshal" | "chimneys" | "aerial" | "sandwiches" | "bootboy" | "dad" | "cakeleft" | "bodyguard";
  at: Vec3;
  rotation?: number;
  /** The length of anything across a lane or along a wall; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  look?: HotelBankLook;
}

export type HotelPiece = BayDoorPiece | DryerPiece | DumbWaiterPiece | AirPostPiece | RevolvingPiece | ToasterPiece | ButterPiece | SyrupPiece | GuestRoomPiece | BedsPiece | MinibarPiece | FlumePiece | TowelledPiece | MassagePiece | DancefloorPiece | MissingPiece | OutsidePiece | DrillPiece | SecurityPiece | HelipadPiece | LaundryPiece | PestPiece | SudsPiece | HotelPropPiece;
