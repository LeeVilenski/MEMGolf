import type { SpaceKnock } from "../space/rules";
// Pieces only One Small Putt has. What they do to a ball is in space/rules.ts,
// when they do it in space/clock.ts, and what they look like in space/Pieces.tsx.
import type { Vec2, Vec3 } from "./types";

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
  /** How fast a ball has to be going (feet a second) for him to let go in the right place. */
  jog: Vec2;
  /** Where it comes down if it was too slow, or too fast. */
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
}

export type SpaceBankLook = "luggage" | "plants" | "crates" | "lost" | "tins" | "sacks" | "frost" | "tools" | "lunch";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface SpacePropPiece {
  kind: "spaceprop";
  item: "bank" | "trolley" | "stanchion" | "planter" | "wedge" | "counter" | "locker";
  at: Vec3;
  rotation?: number;
  /** The length of a planter, or anything else across a lane; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  /** ...along the other wall, if it's not the same. */
  side?: number;
  look?: SpaceBankLook;
}

export type SpacePiece = AirlockPiece | CarouselPiece | GravityPiece | ButtonPiece | GatePiece | BubblePiece | CropsPiece | PodPiece | MirrorsPiece | TetherPiece | RadarPiece | SpillPiece | SpacePropPiece;
