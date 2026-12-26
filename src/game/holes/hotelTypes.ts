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

/** Something on a wall to upset other players with (so it's only there if there are any). For what it does, see hotel/mess.ts. */
export interface PestPiece {
  kind: "pest";
  item: "saucer" | "powder" | "bell";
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

export type HotelBankLook = "sacks" | "parcels" | "sheets" | "baskets" | "pans" | "veg";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface HotelPropPiece {
  kind: "hotelprop";
  item: "bank" | "buffer" | "crates" | "ironing" | "mills" | "bins" | "porter" | "basket" | "pillows" | "stockpot";
  at: Vec3;
  rotation?: number;
  /** The length of anything across a lane or along a wall; how far back along each wall a bank cuts, and what's on it. */
  size?: number;
  look?: HotelBankLook;
}

export type HotelPiece = BayDoorPiece | DryerPiece | DumbWaiterPiece | PestPiece | SudsPiece | HotelPropPiece;
