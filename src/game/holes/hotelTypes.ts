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

/** The dumb waiter: a little lift with a hatch at the bottom (on its west side). One trip in three goes where the cup is. */
export interface DumbWaiterPiece {
  kind: "dumbwaiter";
  shaft: Oblong;
  hatch: { x: number; z1: number; z2: number };
  /** Where it tips a ball out at the top. */
  top: Vec3;
  /** Seconds a trip, and how long the hatch is open for at the start of one. */
  trip: number;
  open: number;
  /** The bell board, and the way it faces (a yaw). */
  board: Vec3;
  facing: number;
}

/** The message tube at reception: in at a flap in the front of the desk on the guest's third ding, round the ceiling, and out behind it. */
export interface AirPostPiece {
  kind: "airpost";
  /** The desk it's in. */
  desk: Oblong;
  /** The flap (on the desk's south side). */
  flap: { z: number; x1: number; x2: number };
  /** The desk bell. */
  bell: Vec3;
  /** Round the ceiling, corner by corner, from the flap to where it comes out. */
  tube: Vec3[];
  /** Seconds from one third ding to the next, and how long the flap's open for on it. */
  period: number;
  open: number;
}

/** The revolving door: in at the south, and swept round to come out at the west (three quarters of the way), if it's caught right. */
export interface RevolvingPiece {
  kind: "revolving";
  at: Vec2;
  radius: number;
  /** The way in. */
  mouth: { z: number; x1: number; x2: number };
  /** The way out you want (its east side's where a ball leaves the door). */
  exit: { x: number; z1: number; z2: number };
  /** Seconds to go once round. It's got four leaves. */
  period: number;
  /** How far round to the next leaf the last one has to be (0 to 1): from, to. */
  gap: [number, number];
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
}

/** A wall of butter along x. A hot ball (one going north: it can only have come from the toaster) melts through. */
export interface ButterPiece {
  kind: "butter";
  from: Vec2;
  to: Vec2;
}

/** Something on a wall to upset other players with (so it's only there if there are any). For what it does, see hotel/mess.ts. */
export interface PestPiece {
  kind: "pest";
  item: "saucer" | "powder" | "bell" | "porterbell" | "pushplate" | "dial";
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

export type HotelBankLook = "sacks" | "parcels" | "sheets" | "baskets" | "pans" | "veg" | "luggage" | "ferns" | "papers" | "pastries" | "fruit";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface HotelPropPiece {
  kind: "hotelprop";
  item: "bank" | "buffer" | "crates" | "ironing" | "mills" | "bins" | "porter" | "basket" | "pillows" | "stockpot" | "palm" | "trolley" | "suitcases" | "doorman" | "umbrellas" | "newspapers" | "cereal" | "plates" | "marmalade" | "rope";
  at: Vec3;
  rotation?: number;
  /** The length of anything across a lane or along a wall; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  look?: HotelBankLook;
}

export type HotelPiece = BayDoorPiece | DryerPiece | DumbWaiterPiece | AirPostPiece | RevolvingPiece | ToasterPiece | ButterPiece | PestPiece | SudsPiece | HotelPropPiece;
