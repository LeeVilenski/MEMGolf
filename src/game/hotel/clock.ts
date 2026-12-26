// What the hotel's machinery is doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { AirPostPiece, BayDoorPiece, BedsPiece, DancefloorPiece, DryerPiece, DumbWaiterPiece, MassagePiece, RevolvingPiece, ToasterPiece } from "../holes/hotelTypes";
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

// ------------------------------------------------------------------ reception

/** How many times the guest rings, a second apart. The flap opens on the last. */
export const DINGS = 3;
/** Seconds till the third ding (0 while the flap's open). */
export const tillPost = (p: AirPostPiece, t: number) => {
  const s = mod(t, p.period);
  return s < p.open ? 0 : p.period - s;
};
/** How many dings there have been so far (3 while the flap's open, 0 while the guest's sulking). */
export const dingsAt = (p: AirPostPiece, t: number) => {
  const left = tillPost(p, t);
  return left >= DINGS - 1 ? 0 : DINGS - Math.ceil(left);
};

// ------------------------------------------------------------------ the revolving door

/** How fast it turns (radians a second). Somebody's given it a good shove: twice that. */
export const turning = (p: RevolvingPiece) => ((Math.PI * 2) / p.period) * (hotelLive.jinxed ? 2 : 1);
/** The way one of its leaves points: 0 is south, and it goes round by way of east. */
export const leafAt = (p: RevolvingPiece, t: number) => t * turning(p);
/** How far round towards the next leaf the last one's got since it went past the way in (0 to 1). */
export const gapAt = (p: RevolvingPiece, t: number) => mod(leafAt(p, t), Math.PI / 2) / (Math.PI / 2);

// ------------------------------------------------------------------ the toaster

/** Seconds since a slice went in. */
export const sinceSlice = (p: ToasterPiece, t: number) => mod(t, p.every);
/** Slices on the belt at once. */
export const SLICES = 2;
/** Seconds for the belt to go once round. */
export const roundBelt = (p: ToasterPiece) => p.every * SLICES;

// ------------------------------------------------------------------ upstairs

/** Knocks at number 7, dad's snores, the night porter's footsteps: this many, a second apart, and the last's when it happens. */
export const COUNTS = 3;
/** Seconds till a door that opens now and then next does (0 while it's open). */
export const tillOpen = (p: { period: number; open: number }, t: number) => {
  const s = mod(t, p.period);
  return s < p.open ? 0 : p.period - s;
};
/** How many of those there have been so far (0 between times). */
export const countAt = (left: number) => (left >= COUNTS - 1 ? 0 : COUNTS - Math.ceil(left));
/** Seconds till dad next rolls over (0 while he's on his own side). */
export const tillRoll = (p: BedsPiece, t: number) => tillOpen({ period: p.period, open: p.free }, t);
/** Is there room in his bed? (Not once he's been woken up: he's sat in the middle of it.) */
export const bedFree = (p: BedsPiece, t: number) => tillRoll(p, t) === 0 && !hotelLive.jinxed;

// ------------------------------------------------------------------ leisure

/** Is this hand up (0: his left, 1: his right)? */
export const handUp = (p: MassagePiece, i: number, t: number) => tillOpen(p, t - i * p.lag) === 0;
/** Seconds till the dance floor next turns. */
export const tillTurn = (p: DancefloorPiece, t: number) => p.period - mod(t, p.period);
/** How the floor gets going, slowly, and stops, all at once (0 to 1 of a half turn). */
export const swingAt = (u: number) => Math.max(0, Math.min(1, u)) ** 1.7;
/** How far round it is (radians, south to west to north). */
export const floorAt = (p: DancefloorPiece, t: number) => (Math.floor(t / p.period) - 1 + swingAt(mod(t, p.period) / p.swing)) * Math.PI;
/** Bulbs that come on one by one before it does, a second each. */
export const BULBS = 5;
