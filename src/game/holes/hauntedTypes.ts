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

/** What's stood across a corner to bank off (see haunted/bank.ts). */
export type CornerLook = "bed" | "urn" | "toys" | "bones" | "rock" | "lab" | "trunk" | "candles" | "roof";

/** Something that stands on a hole but only needs drawing (hidden walls or posts make it solid). */
export interface HauntPropPiece {
  kind: "hauntprop";
  item: "angel" | "tomb" | "headstone" | "scraper" | "graverail" | "lampstand" | "candlestick" | "piano" | "tablecloth" | "fireguard" | "globe" | "bust" | "dollshouse" | "nook" | "corner" | "yard";
  look?: CornerLook;
  at: Vec3;
  rotation?: number;
  scale?: number;
  text?: string;
  /** A nook or corner: how long its two walls are. */
  size?: number;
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
  item: "chair" | "plates" | "ladder" | "horse";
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
  /** She'll only take a partner by the door: at least this far south of the middle. */
  door: number;
  strike: Strike;
}

/** A free-standing bookcase (hidden walls make it solid). */
export interface BookcasePiece {
  kind: "bookcase";
  from: Vec2;
  to: Vec2;
  y: number;
  height: number;
  depth: number;
}

/** A bookcase on a hinge, filling a gap: it runs east from the hinge (west if `flip`), and swings `open` radians to the north (south if `flip`) while the clock strikes. */
export interface BookdoorPiece {
  kind: "bookdoor";
  hinge: Vec3;
  length: number;
  flip?: boolean;
  open: number;
  strike: Strike;
}

/**
 * The book that isn't one, in the shelves along a wall (`at`: their face, at the
 * floor). It's up on a shelf, so only a ball in the air can hit it; hit hard
 * enough, it spins the bookcase and the ball goes along `path` to the cup. A
 * ball in the air that hits any other book is told to be quiet.
 */
export interface GoldbookPiece {
  kind: "goldbook";
  at: Vec3;
  /** Which way the shelves face: 1 east, -1 west. */
  facing: 1 | -1;
  half: number;
  /** How far off the floor the middle of the ball has to be (from, to). */
  high: [number, number];
  minHit: number;
  /** Where to watch the ride from. */
  view: { from: Vec3; look: Vec3 };
  /** It slides out a little on each strike. */
  strike: Strike;
  path: Vec3[];
}

/** A narrow way behind the walls. Only drawn: the ball's carried along it. */
export interface PassagePiece {
  kind: "passage";
  points: Vec2[];
  y: number;
  width: number;
}

/**
 * A full-length portrait, down to the skirting. Hit one and painted hands take
 * the ball back to the tee; the one with a `path` is a door, and doesn't watch
 * you. It's only off the latch for a moment after a ball has hit `latch` (the
 * front of the bust): otherwise it has hands like the rest.
 */
export interface PortraitPiece {
  kind: "portrait";
  /** Middle of its face, at the floor. */
  at: Vec3;
  /** 1: faces south, -1: north. */
  facing: 1 | -1;
  width: number;
  who: number;
  path?: Vec3[];
  latch?: [Vec2, Vec2];
}

/** A row of alphabet blocks (a hidden wall makes it solid). */
export interface BlocksPiece {
  kind: "blocks";
  from: Vec2;
  to: Vec2;
  y: number;
  size: number;
}

/**
 * A jack-in-the-box. Every `period` he springs up: a ball that reaches the box
 * in the first `rise` seconds is thrown to the dolls' house chimney and rattles
 * down it to the cup. Any other time it bounces into the toy chest, which tips
 * it out at `out`. He only plays with a player's first putt.
 */
export interface JackPiece {
  kind: "jack";
  at: Vec3;
  size: number;
  period: number;
  rise: number;
  /** How long he stays up altogether. */
  up: number;
  chest: Vec3;
  out: Vec3;
  chimney: Vec3;
  door: Vec3;
}

/** A clockwork train going round and round an oval. */
export interface TrainPiece {
  kind: "train";
  at: Vec3;
  rx: number;
  rz: number;
  cars: number;
  period: number;
}

/** The skull on the last post of the banister. A ball that rides the rail into his mouth is swallowed, and drops out by the cup. */
export interface NewelPiece {
  kind: "newel";
  at: Vec3;
  /** How far up his mouth is. */
  mouth: number;
}

/** A grand piano that comes down the stairs behind you and overtakes, once the ball's north of `after` (z, and still above y). Only for show. */
export interface CrashPianoPiece {
  kind: "crashpiano";
  from: Vec3;
  /** The top step. */
  over: Vec3;
  /** Where it ends up, in pieces. */
  to: Vec3;
  after: Vec2;
}

/**
 * Coffin lids that slide out over a crack when the clock strikes, one after
 * another going south (+z): the first `first` seconds after it strikes, each of
 * the rest `step` later, and each there for `stay` seconds. There's nothing
 * under a ball between them.
 */
export interface LidsPiece {
  kind: "lids";
  x: number;
  z1: number;
  z2: number;
  width: number;
  n: number;
  strike: Strike;
  first: number;
  step: number;
  stay: number;
}

/** A coffin standing in the way (a hidden wall makes it solid). */
export interface CoffinPiece {
  kind: "coffin";
  at: Vec3;
  rotation: number;
  who: "vampire" | "shut";
}

/**
 * The ferry, and the river it's on. He waits `wait` seconds at the jetty (`dock`),
 * takes `cross` to get to the far bank (`land`), waits there as long, and comes
 * back. On a player's first putt a ball in the boat goes over with him: down the
 * middle and he tips it into the cup. Anything else in the water is swept down
 * to the bridge and washed up at `ashore`.
 */
export interface FerryPiece {
  kind: "ferry";
  dock: Vec3;
  land: Vec3;
  /** Beam (x) and length (z). */
  size: Vec2;
  wait: number;
  cross: number;
  phase?: number;
  maxSpeed: number;
  /** This far off the middle still counts as down the middle. */
  middle: number;
  /** Further off it than this and she tips over before she's left the jetty. */
  steady: number;
  /** [x1, z1, x2, z2] */
  water: [number, number, number, number];
  ashore: Vec3;
}

/** The operating table: a ball that comes to a stop on it is struck by lightning, and lands in the cup. */
export interface MachinePiece {
  kind: "machine";
  /** The middle of its top. */
  at: Vec3;
  size: Vec2;
  maxSpeed: number;
}

/** A vat of something that dissolves golf balls. [x1, z1, x2, z2] */
export interface AcidPiece {
  kind: "acid";
  rect: [number, number, number, number];
  y: number;
}

/** Two coils either side of the way. For `on` seconds of every `period` there's lightning between them, which throws a ball back the way it came. */
export interface ArcPiece {
  kind: "arc";
  a: Vec3;
  b: Vec3;
  period: number;
  on: number;
  phase?: number;
}

/**
 * A full-length looking glass standing on the floor; a ball comes off it as
 * light does. One that `turns` goes round and round, and stops in line while the
 * clock strikes. An `empty` one shows no reflection: there's nothing behind it,
 * and a ball goes in and rolls out of the glass behind the tee.
 */
export interface MirrorPiece {
  kind: "mirror";
  at: Vec3;
  /** Which way it faces (radians about y; 0: south). */
  yaw: number;
  width: number;
  /** Half turns between strikes, and which way. */
  turns?: number;
  strike?: Strike;
  empty?: boolean;
  /** A shaving mirror: in line, everything off it goes here. */
  focus?: Vec2;
}

/** Moonlight in at the skylight and on from point to point, for the first `show` seconds of each strike. */
export interface MoonbeamPiece {
  kind: "moonbeam";
  points: Vec3[];
  strike: Strike;
  show: number;
}

/**
 * The organ pipes, their mouths along a wall facing south. Each time the clock
 * strikes a different one breathes in, and blows whatever it gets out by the
 * cup. All the rest (and that one, once the striking's over) blow a ball back
 * down the aisle to the tee.
 */
export interface PipesPiece {
  kind: "pipes";
  xs: number[];
  z: number;
  y: number;
  half: number;
  strike: Strike;
}

/** The organ's keys, as big as doorsteps. They sink under a ball and sound. Only for show. [x1, z1, x2, z2] */
export interface KeysPiece {
  kind: "keys";
  rect: [number, number, number, number];
  y: number;
  n: number;
}

/** A bell as big as you are, swinging across a beam (east and west of `at`). It knocks a ball flying. */
export interface BellPiece {
  kind: "bell";
  at: Vec3;
  /** How far out it swings. */
  swing: number;
  /** Seconds there and back, and how far through that it is at the start (0 to 1). */
  period: number;
  phase: number;
  /** What it sounds (Hz). */
  note: number;
}

/**
 * A great brass wheel lying flat. A ball that isn't just shooting across is
 * carried round near the edge, and slung off it at `out`. (There's a round floor under it.)
 */
export interface GearPiece {
  kind: "gear";
  at: Vec3;
  r: number;
  /** 1: clockwise from above. */
  dir: 1 | -1;
  /** Radians a second. */
  speed: number;
  /** Where it lets go (radians, 0 = east, on through south). */
  out: number;
}

/** The clock's pendulum, with a cradle on it: it waits `dwell` seconds at `a`, and carries whatever it's got to `b` and the cup. */
export interface PendulumPiece {
  kind: "pendulum";
  a: Vec3;
  b: Vec3;
  period: number;
  dwell: number;
  reach: number;
  maxSpeed: number;
}

/**
 * A gargoyle at the edge of the roof. For `on` seconds of every `period` his mouth's
 * open, and whatever goes in it he spits at the cup. Otherwise it's off his nose and down.
 */
export interface GargoylePiece {
  kind: "gargoyle";
  at: Vec3;
  reach: number;
  period: number;
  on: number;
  phase?: number;
}

/** A chimney that puffs southward across the way for `on` seconds of every `period`. */
export interface PufferPiece {
  kind: "puffer";
  at: Vec3;
  /** How far it blows, and how far either side. */
  reach: number;
  half: number;
  period: number;
  on: number;
  phase?: number;
  push: number;
}

export type HauntedPiece = BellPiece | GearPiece | PendulumPiece | GargoylePiece | PufferPiece | MachinePiece | AcidPiece | ArcPiece | MirrorPiece | MoonbeamPiece | PipesPiece | KeysPiece | NewelPiece | CrashPianoPiece | LidsPiece | CoffinPiece | FerryPiece | BookcasePiece | BookdoorPiece | GoldbookPiece | PassagePiece | PortraitPiece | BlocksPiece | JackPiece | TrainPiece | SlabPiece | GravePiece | KnockerPiece | StairsPiece | HauntPropPiece | ArmourPiece | AxePiece | TrapdoorPiece | HauntMoverPiece | HoundPiece | DishPiece | DancePiece;
