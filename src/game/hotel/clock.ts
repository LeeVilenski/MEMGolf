// What the hotel's machinery is doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { DryerPiece, DumbWaiterPiece, BayDoorPiece } from "../holes/hotelTypes";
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
/** The one that goes to the pass. */
const FISH = 1;
/** Where the next trip (or this one, while the hatch is open) is going, and how far into it we are. */
export function tripAt(p: DumbWaiterPiece, t: number) {
  const n = mod(Math.floor(t / p.trip), FLOORS.length);
  const s = mod(t, p.trip);
  // (Once he's been shouted at, the chef sends it somewhere other than the board says.)
  const goes = hotelLive.jinxed ? (n + 1) % FLOORS.length : n;
  return { lamp: n, pass: goes === FISH, open: s < p.open, left: p.open - s, s };
}
