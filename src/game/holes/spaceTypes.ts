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

/** A big button on a wall, for upsetting other players with (so it's only there if there are any). What it does depends on the hole: see space/mess.ts. */
export interface ButtonPiece {
  kind: "button";
  at: Vec3;
  /** Out from the wall (x, z; length 1). */
  facing: Vec2;
  text: string;
  colour: string;
}

export type SpaceBankLook = "luggage" | "plants" | "crates" | "lost";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface SpacePropPiece {
  kind: "spaceprop";
  item: "bank" | "trolley" | "stanchion" | "planter" | "wedge";
  at: Vec3;
  rotation?: number;
  /** A planter's length, or how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  /** ...along the other wall, if it's not the same. */
  side?: number;
  look?: SpaceBankLook;
}

export type SpacePiece = AirlockPiece | CarouselPiece | GravityPiece | ButtonPiece | SpacePropPiece;
