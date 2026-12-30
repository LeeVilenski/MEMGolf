// Pieces only The Grand Bogey has. What they do to a ball is in hotel/rules.ts,
// when they do it in hotel/clock.ts, and what they look like in hotel/Pieces.tsx.
import type { HotelKnock } from "../hotel/rules";
import type { LieOfLand, Vec2, Vec3 } from "./types";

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

/**
 * Number 7: in at the door, off the padded skirting, up the trouser press and into one of the sleeping guest's slippers.
 * He gets up, still asleep, and shuffles off with it: the right one as far as the cup, the left one not quite.
 * `s` is how far along the line from the tee to the cup something is, and `o` how far off it (to the left, going in: the right's negative).
 */
export interface GuestRoomPiece {
  kind: "guestroom";
  door: { z: number; x1: number; x2: number };
  latch: { z: number; x1: number; x2: number };
  bed: Oblong;
  /** Where the line starts, and which way it goes (a foot of it). */
  line: { at: Vec2; way: Vec2 };
  /** The floorboards that creak: from `s1` to `s2` along the line, and `o1` to `o2` off it. (`back`: only under a ball that's rolling back.) */
  boards: { s1: number; s2: number; o1: number; o2: number; back?: boolean }[];
  /** The face of the padded skirting on the left, `o` off the line. (Its bounce is a rule: a ball comes at it so finely that, left to the physics, one in seven slides along it instead.) */
  pad: { s1: number; s2: number; o: number };
  /** The trouser press, left open: from the floor at `foot` up to `rise` at `lip`. */
  ramp: { foot: number; lip: number; rise: number };
  /** The towel rails, `o` either side of the line. */
  rails: { s1: number; s2: number; o: number; high: number };
  /** The slippers: how far off the line the middle of the pair is, and each of them off that; how far either side of the middle of one there's room for a ball, how high their sides are, and where they start and end. */
  slippers: { mid: number; off: number; half: number; high: number; heel: number; toe: number };
  /** Where he tips it out: by the cup, from the right one; somewhere along the corridor, from the left. */
  tip: Vec2;
  stray: Vec2;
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
  /** The synchronised swimmers, in the order they pass a ball along (the first's where it goes in). */
  swimmers: Vec3[];
  /** Where it comes down on the tiles, and where one that's stuck gets carried back to. */
  out: Vec3;
  back: Vec3;
  /** How fast it has to be going: from, to. */
  pace: [number, number];
}

/** A sunlounger across the last stretch (along x), once somebody's been at the towels. */
export interface TowelledPiece {
  kind: "towelled";
  from: Vec2;
  to: Vec2;
}

/** The massage table. Ring the gong nicely on the way and the masseur gives a ball the full treatment; otherwise it's chopped. */
export interface MassagePiece {
  kind: "massage";
  hands: [{ z: number; x1: number; x2: number }, { z: number; x1: number; x2: number }];
  /** The gong, how far along the wall it goes either side of its middle, and how fast a ball has to hit it (softer and he doesn't hear, harder and it's too loud for him). */
  gong: Vec2;
  half: number;
  ring: Vec2;
  /** The end of the table, where he lets go. */
  off: Vec3;
  /** Where a ball that's been chopped ends up. */
  corner: Vec3;
  /** Once somebody's passed him the oil: a ball that stops this near the cup gets rolled away to there. */
  tense: number;
  rolled: Vec3;
}

/** The ballroom's turning floor: stop on the star, and the band strikes up and it whirls you round and on to the cup. */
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
  /** Where the bellhop is, how far either side of his middle he can still get hold of a ball, and how fast it can be going. */
  bellhop: GateZ;
  half: number;
  quiet: number;
  far: GateZ;
  /** Outside the lift, where he sends it on its way; and where he shows you back to. */
  out: Vec3;
  back: Vec3;
}

/** Outside room 14: the window, the ledge (at y) and the cradle in the gap in it. Roll on to that gently enough and the window cleaner takes the ball across. */
export interface OutsidePiece {
  kind: "outside";
  window: GateX;
  balcony: GateZ;
  cradle: Oblong;
  /** Any further off the middle than this and it's under the rail; any faster than this and it's off the other end. */
  half: number;
  gentle: number;
  y: number;
  /** Where he tips it out. */
  out: Vec3;
  back: Vec3;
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

/** Three rings of bodyguards, a gap in each. They march off as soon as a ball is hit. */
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
  /** How long after that each gap comes round to face the short cut (seconds), and how much too early or late a ball can be. */
  meets: [number, number, number];
  slack: number;
  /** How far off the line to him a ball can be and still get through a gap. */
  narrow: number;
}

/** The helicopter, hovering, with a hook hanging down. There's a gale blowing off the pad except right underneath it. */
export interface HelipadPiece {
  kind: "helipad";
  eye: Vec3;
  radius: number;
  /** How near the middle the hook can reach, and how fast a ball can be going for it (from, to). */
  calm: number;
  pace: [number, number];
  way: GateZ;
  /** Where it's put down. */
  out: Vec3;
  back: Vec3;
}

/** The laundry chute, from the attic to the front desk, racing the lift beside it. (Compare FlumePiece.) */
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
  /** The slopes of the floor it's on (put there by contours.ts). */
  land?: LieOfLand;
}

/**
 * People, or things, going along one after another: round and round if it's a `loop`,
 * or else in at one end and out at the other. A ball that meets one is sent off it.
 */
export interface ParadePiece {
  kind: "parade";
  who: "conga" | "taxi" | "evacuees" | "train" | "sheets";
  /** Point by point. (The way's rounded off between them, except for a washing line: that's straight, from one end to the other.) */
  path: Vec2[];
  loop?: boolean;
  /** Feet a second. */
  speed: number;
  /** How far along each of them starts. */
  at: number[];
  /** How big round each one is... */
  r: number;
  /** ...and how far it goes on, in front of its middle and behind it, for something long. */
  half?: number;
  /** The floor they're on. */
  y?: number;
}

/** Bedroom doors that open across the corridor, now and then, as whoever's inside has a look out. */
export interface PeepersPiece {
  kind: "peepers";
  /** Hinges, the way each lies when it's shut, which way it swings (radians, and it goes that far), and when (0 to 1). */
  doors: { hinge: Vec2; way: Vec2; swing: number; phase: number }[];
  length: number;
  period: number;
  /** How long it takes to open or shut, and how long it's left open (seconds). */
  move: number;
  open: number;
}

/** A pair of lift doors across a way. They're open for `open` seconds of every `period`, and shut in anybody's face the rest. */
export interface LiftDoorsPiece {
  kind: "liftdoors";
  gate: GateZ | GateX;
  y: number;
  period: number;
  open: number;
}

/** A lazy Susan let into the floor: it carries a ball round near its edge, and lets go of it at `out`. (Compare GearPiece.) */
export interface SusanPiece {
  kind: "susan";
  at: Vec3;
  r: number;
  /** 1: clockwise from above. */
  dir: 1 | -1;
  /** Radians a second. */
  speed: number;
  /** Where it lets go (radians, 0 = east, on through south). */
  out: number;
}

export type HotelBankLook = "sacks" | "parcels" | "sheets" | "baskets" | "pans" | "veg" | "luggage" | "ferns" | "papers" | "pastries" | "fruit" | "toys" | "snacks" | "rings" | "towels" | "pebbles" | "presents" | "chairs" | "hats" | "gifts" | "ducts" | "pigeons";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface HotelPropPiece {
  kind: "hotelprop";
  item: "bank" | "buffer" | "crates" | "ironing" | "mills" | "bins" | "porter" | "basket" | "pillows" | "stockpot" | "palm" | "trolley" | "suitcases" | "doorman" | "umbrellas" | "newspapers" | "cereal" | "plates" | "marmalade" | "rope" | "shoes" | "tray" | "iceman" | "teddy" | "openCase" | "slippers" | "champagne" | "spike" | "cocktails" | "lounger" | "lifeguard" | "sunbather" | "stack" | "hotstones" | "cucumber" | "towelpile" | "toptable" | "conga" | "flipchart" | "cake" | "aspidistra" | "bucket" | "clock" | "trunks" | "press" | "tea" | "hatbox" | "extinguisher" | "evacuees" | "linen" | "detector" | "piano" | "fruitbasket" | "cordon" | "aircon" | "marshal" | "chimneys" | "aerial" | "sandwiches" | "bootboy" | "dad" | "cakeleft" | "bodyguard" | "queuerope" | "queuer" | "weddingtable" | "salestable" | "fountain" | "toybox" | "blocks" | "bigball" | "boulder" | "plunge" | "gnome" | "washtub" | "deckchair";
  at: Vec3;
  rotation?: number;
  /** The length of anything across a lane or along a wall; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  look?: HotelBankLook;
}

export type HotelPiece = BayDoorPiece | DryerPiece | DumbWaiterPiece | AirPostPiece | RevolvingPiece | ToasterPiece | ButterPiece | SyrupPiece | GuestRoomPiece | BedsPiece | MinibarPiece | FlumePiece | TowelledPiece | MassagePiece | DancefloorPiece | MissingPiece | OutsidePiece | DrillPiece | SecurityPiece | HelipadPiece | LaundryPiece | PestPiece | SudsPiece | ParadePiece | PeepersPiece | LiftDoorsPiece | SusanPiece | HotelPropPiece;
