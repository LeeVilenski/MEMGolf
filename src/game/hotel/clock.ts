// What the hotel's machinery is doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { AirPostPiece, BayDoorPiece, DryerPiece, DumbWaiterPiece, LiftDoorsPiece, SecurityPiece, ToasterPiece } from "../holes/hotelTypes";
import { hotelLive } from "./fx";

const mod = (a: number, n: number) => ((a % n) + n) % n;

// ------------------------------------------------------------------ the loading bay

/** How many times the van beeps before the shutter goes up, a second apart. */
export const BEEPS = 3;
/** Seconds till the shutter's next on its way up (0 while it's up). */
export const tillUp = (p: BayDoorPiece, t: number) => {
  const s = mod(t, p.period);
  return s < p.open ? 0 : p.period - s;
};
export const shutterUp = (p: BayDoorPiece, t: number) => tillUp(p, t) === 0;
/** Which beep it's on (3, 2, 1), or 0 between times. */
export const beepAt = (p: BayDoorPiece, t: number) => {
  const left = tillUp(p, t);
  return left > 0 && left <= BEEPS ? Math.ceil(left) : 0;
};

/** How far back the van's got, from 0 (out in the yard) to 1: a third of the way with each beep. Once the shutter's come down the driver gives up and pulls out again. */
export const vanBack = (p: BayDoorPiece, t: number) => {
  const beep = beepAt(p, t);
  if (beep) return (BEEPS - beep + Math.min(1, (1 - (tillUp(p, t) % 1 || 1)) / 0.7)) / BEEPS;
  const s = mod(t, p.period) - p.open;
  if (s < 0.5) return 1;
  const u = Math.min(1, (s - 0.5) / 1.4);
  return 1 - u * u * (3 - 2 * u);
};

// ------------------------------------------------------------------ the dryer

/** Seconds till it pings. */
export const tillPing = (p: DryerPiece, t: number) => p.period - mod(t, p.period);

// ------------------------------------------------------------------ the dumb waiter

export const FLOORS = ["soup", "fish", "pudding"] as const;
/** The one they're waiting for up on the pass. */
export const FISH = 1;
/** How long each plate is. */
export const plateLong = (p: DumbWaiterPiece) => (p.over[3] - p.over[1]) / FLOORS.length;
/** Which plate that's on. */
export const plateAt = (p: DumbWaiterPiece, z: number) => Math.max(0, Math.min(FLOORS.length - 1, Math.floor((z - p.over[1]) / plateLong(p))));
/** Which plate goes to the pass. (Once he's been shouted at, the chef's got the orders muddled: it's the soup.) */
export const wanted = () => (hotelLive.jinxed ? FISH - 1 : FISH);

// ------------------------------------------------------------------ reception

/** How many times the guest rings, a second apart, before having a sulk. */
export const DINGS = 3;
/** How many dings there have been so far (0 while the guest's sulking), and how long since the last. */
export const dingsAt = (p: AirPostPiece, t: number) => {
  const s = mod(t, p.period);
  return s < DINGS ? { n: Math.floor(s) + 1, since: s % 1 } : { n: 0, since: s - DINGS + 1 };
};

// ------------------------------------------------------------------ the toaster

/** Seconds since a slice went in. */
export const sinceSlice = (p: ToasterPiece, t: number) => mod(t, p.every);
/** Slices on the belt at once. */
export const SLICES = 1;
/** Seconds for the belt to go once round. */
export const roundBelt = (p: ToasterPiece) => p.every * SLICES;

// ------------------------------------------------------------------ upper floors

/** How fast each ring of bodyguards marches (radians a second), once a ball's been hit. */
const WALKS = [0.7, -1, 1.7];
/** Where the gap in a ring is (0: the outside one), this long after the ball was hit: radians on from where the short cut comes in. */
export const gapAt = (p: SecurityPiece, i: number, since: number) => (since - p.meets[i]) * WALKS[i];

// ------------------------------------------------------------------ the lift on the top landing

/** How far open its doors are, from 0 to 1. (They let a ball by when they're more than half open.) */
export const liftOpen = (p: LiftDoorsPiece, t: number) => {
  const s = mod(t, p.period);
  return Math.max(0, Math.min(1, s / 0.4, (p.open - s) / 0.4));
};
