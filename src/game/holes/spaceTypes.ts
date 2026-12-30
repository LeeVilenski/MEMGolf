import type { SpaceKnock } from "../space/rules";
// Pieces only One Small Putt has. What they do to a ball is in space/rules.ts,
// when they do it in space/clock.ts, and what they look like in space/Pieces.tsx.
import type { LieOfLand, Vec2, Vec3 } from "./types";

/** x1, z1, x2, z2. */
type Oblong = [number, number, number, number];

/** An airlock between two lanes, with a door at each end. They're never both open. */
export interface AirlockPiece {
  kind: "airlock";
  /** The chamber. The near door's across its z2 side, the far one across its z1 side. */
  room: Oblong;
  /** Seconds each door's open for, and shut either side of that. */
  open: number;
  shut: number;
  /** Where to stand: from here the air blows a ball straight out to the cup, and from anywhere else in there it doesn't. */
  mark: Vec2;
}

/** A baggage carousel, with six cases on it. One's empty: a different one each round. */
export interface CarouselPiece {
  kind: "carousel";
  /** The loop the belt runs round (its corners). It goes up the x1 side, and clockwise from there. */
  loop: Oblong;
  /** Feet a second. */
  speed: number;
  /** The hatch from the lane on to the belt: where a ball meets it, and how wide it is. The ball comes from the west. */
  hatch: Vec2;
  width: number;
  /** How far in from the lane the pocket goes, and where the lane's edge is (x). */
  edge: number;
  /** How many seconds before it gets to the hatch a case goes through the X-ray. */
  warning: number;
  /** The X-ray's screen, and the way it faces (a yaw). */
  screen: Vec3;
  facing: number;
}

/** A switch on a wall that turns the gravity off, for everybody. */
export interface GravityPiece {
  kind: "gravity";
  /** The middle of it, on the wall's face; the wall faces west. */
  at: Vec3;
  width: number;
  /** How long it's off for. */
  secs: number;
  /** The shaft it's there for (drawn; the ground's cut away by the hole's `pits`). */
  shaft: Vec2[];
}

/** A big button on a wall, for upsetting other players with (so it's only there if there are any). For what it does, see space/mess.ts. */
export interface ButtonPiece {
  kind: "button";
  at: Vec3;
  /** Out from the wall (x, z; length 1). */
  facing: Vec2;
  text: string;
  colour: string;
  /** What hitting it does. */
  does: SpaceKnock;
}

/** A door across a short cut, open now and then. */
export interface GatePiece {
  kind: "gate";
  from: Vec2;
  to: Vec2;
  /** Seconds from one opening to the next, and how long it's open for. */
  period: number;
  open: number;
  /** Seconds into the period it opens (0 if it's not given). */
  phase?: number;
  /** The canteen's hatch, if it's not given. */
  look?: "gantry" | "cattle" | "fan";
}

/** A wobbling ball of water that touches the floor now and then, and takes a slow ball away with it to burst over the cup. */
export interface BubblePiece {
  kind: "bubble";
  /** Where it touches down. */
  dip: Vec2;
  /** Seconds from one touch-down to the next, and how long it's down for. */
  period: number;
  down: number;
  /** Where it drifts about in between (the galley). */
  galley: Oblong;
}

/** A field of corn, with a way through it trodden flat: a different one each round. */
export interface CropsPiece {
  kind: "crops";
  field: Oblong;
  /** Each way through: from the tee to the cup, with something to bank off at every bend. */
  lines: Vec2[][];
}

/** A freezer pod across a lane. A ball in it when the lid's up comes out as ice. */
export interface PodPiece {
  kind: "pod";
  room: Oblong;
  period: number;
  open: number;
  /** Where the heat lamp thaws it. */
  lamp: Oblong;
}

/** Mirrors that follow the sun, and line up when it comes round. */
export interface MirrorsPiece {
  kind: "mirrors";
  /** The way the light goes, backwards: tee, each mirror, cup. */
  line: Vec2[];
  /** Seconds from one sunrise to the next, how long they're lined up for, and how much of that the light's on for. */
  period: number;
  hold: number;
  light: number;
}

/** An astronaut on a rope, going round a mast. He'll take a ball with him. */
export interface TetherPiece {
  kind: "tether";
  mast: Vec2;
  r: number;
  /** Seconds to go round once. */
  lap: number;
  /** Where round the circle (radians, from +x towards +z) he meets the jetty, and where he lets go. */
  meet: number;
  drop: number;
  /** How fast a ball has to be going (feet a second) to be let go at the pace that gets it to the cup. */
  jog: Vec2;
  /** ...and for him to hang on to it, and to let go of it, at all. */
  hold: Vec2;
  /** Where it comes down if he couldn't. */
  early: Vec2;
  late: Vec2;
}

/** A radio dish on its back, swinging from side to side about its focus: which is the cup. */
export interface RadarPiece {
  kind: "radar";
  at: Vec2;
  /** From the bottom of the dish to its focus, and half its width. */
  focal: number;
  half: number;
  /** How far it swings each way (radians), and seconds there and back. */
  swing: number;
  period: number;
}

/** Where somebody can make a mess for the others: ketchup (slippery) or water (slow). */
export interface SpillPiece {
  kind: "spill";
  over: Oblong;
  wet?: boolean;
  /** ...or Moon dust, slime (both slow), or oil, which gets a ball mistaken for a cow. */
  what?: "dust" | "goo" | "oil";
  /** The slopes of the floor it's on (put there by contours.ts). */
  land?: LieOfLand;
}

// ------------------------------------------------------------------ the Moon

/** A ramp on the Moon. A ball off the end of it comes down in its own time. */
export interface LeapPiece {
  kind: "leap";
  /** The lip, and which way it points (length 1). */
  at: Vec2;
  dir: Vec2;
  half: number;
  /** How far back the ramp goes. */
  run: number;
  /** The flag at the other end, if there is one, over the cup. Facing the ramp, it stops a ball dead. */
  flag?: { at: Vec2; half: number; low: number; high: number };
}
/** The lander, which lets off steam now and then and turns the flag round. */
export interface LanderPiece {
  kind: "lander";
  at: Vec2;
  period: number;
}

/** A plate or a drum to come off, set to send a ball that comes from the first point off on its way to the last. */
export interface DeflectorPiece {
  kind: "deflector";
  line: Vec2[];
  half: number;
  look: "drum" | "trough" | "rig";
}

/** A rocket that's always just about to go. */
export interface RocketPiece {
  kind: "rocket";
  pad: Vec2;
  r: number;
  /** Counting down from this many seconds, over and over. */
  period: number;
  /** Where the exhaust comes out, and where the crew kick a ball that's in the way. */
  vent: Vec2;
  out: Vec2;
}

/** A flying saucer with its cloak on. It's in one of a few places. */
export interface CloakPiece {
  kind: "cloak";
  /** For each of them: the tee, the flat of its hull, and the cup. */
  lines: Vec2[][];
}

/** Something that goes to and fro across a lane, or just stands in it. */
export interface RoamerPiece {
  kind: "roamer";
  item: "buggy" | "cow" | "rock";
  from: Vec2;
  to: Vec2;
  period: number;
  phase?: number;
  r: number;
}

// ------------------------------------------------------------------ the visitors

/** A tractor beam that's only after cows, and something to make a ball look like one. */
export interface AbductorPiece {
  kind: "abductor";
  oil: [number, number, number, number];
  at: Vec2;
  r: number;
  period: number;
  on: number;
  /** The paddock it sweeps. */
  over: Oblong;
}

/** Three bumpers to play a tune on, and a door that knows it. */
export interface TunePiece {
  kind: "tune";
  /** For each version: the tee, the three notes, and the cup. */
  lines: Vec2[][];
  door: [Vec2, Vec2];
  hall: Vec2[];
  /** Where they show you out to. */
  out: Vec2;
}

/** They come in rows. */
export interface InvadersPiece {
  kind: "invaders";
  cols: number[];
  rows: number[];
  hall: Oblong;
  /** The red one, going over: how far up the hall, how often, and how long it takes. */
  saucer: { z: number; period: number; pass: number };
  /** Where they hand your ball back. */
  out: Vec2;
}

// ------------------------------------------------------------------ deep trouble

/** The soft middle of an asteroid with a crack in it. */
export interface CorePiece {
  kind: "core";
  at: Vec2;
  r: number;
  /** Seconds for the crack to go round once, and how long it stays lined up with the cup. */
  period: number;
  hold: number;
}
/** A flat rock that goes across now and then. */
export interface RaftPiece {
  kind: "raft";
  from: Vec2;
  to: Vec2;
  period: number;
  wait: number;
}
/** A black hole. */
export interface WellPiece {
  kind: "well";
  /** Where it is, and how hard it pulls, in each version. */
  at: Vec2[];
  pull: number[];
  /** Too close. */
  r: number;
  /** The flat bit of space it's in the middle of. */
  disc: Vec2;
  rim: number;
  /** What somebody's about to have done, each version (a point every so many seconds). */
  ghosts: Vec2[][];
  every: number;
  period: number;
}
/** The button. */
export interface AlarmPiece {
  kind: "alarm";
  /** From the tee, to the button, to the hatch. */
  line: Vec2[];
  /** Seconds from one time the cover's up to the next, and how long for. */
  period: number;
  open: number;
  /** How hard it has to be hit. */
  push: number;
  /** The hatch: along z, from one x to another. It's open this long. */
  hatch: { z: number; x1: number; x2: number; secs: number };
}

export type SpaceBankLook = "luggage" | "plants" | "crates" | "lost" | "tins" | "sacks" | "frost" | "tools" | "lunch" | "rocks" | "aliens" | "bridge";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface SpacePropPiece {
  kind: "spaceprop";
  item: "bank" | "trolley" | "stanchion" | "planter" | "wedge" | "counter" | "locker" | "buffer" | "boulders" | "probe" | "console";
  at: Vec3;
  rotation?: number;
  /** The length of a planter, or anything else across a lane; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  /** ...along the other wall, if it's not the same. */
  side?: number;
  look?: SpaceBankLook;
}

export type SpacePiece = AirlockPiece | CarouselPiece | GravityPiece | ButtonPiece | GatePiece | BubblePiece | CropsPiece | PodPiece | MirrorsPiece | TetherPiece | RadarPiece | SpillPiece | SpacePropPiece
  | LeapPiece | LanderPiece | DeflectorPiece | RocketPiece | CloakPiece | RoamerPiece | AbductorPiece | TunePiece | InvadersPiece | CorePiece | RaftPiece | WellPiece | AlarmPiece;
