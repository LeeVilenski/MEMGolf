// What the hotel's set pieces are up to: written by real balls only (never
// the CPU's practice putts). Times are physics time.
import type { Vec2, Vec3 } from "../holes/types";
import type { HotelEvent, HotelKnock } from "./rules";

export const hotelFx: {
  /** The last thing to take hold of a ball, when, where the ball was and how it was going. */
  event: HotelEvent | null;
  at: number;
  from: Vec3;
  v: Vec2;
  /** When each thing that can be knocked last was. */
  knocks: Partial<Record<HotelKnock, number>>;
} = { event: null, at: -100, from: [0, 0, 0], v: [0, 0], knocks: {} };

/** How things stand on the hole, which the ball rules go by too. */
export const hotelLive: {
  /** Who's had their one go at upsetting everybody else on this hole. */
  messed: number[];
  /** Somebody's left a nasty surprise for everyone else: it's there for the turns after `from`, up to `to`. */
  jinx: { by: number; from: number; to: number };
  /** Is it there for whoever's up now? */
  jinxed: boolean;
} = { messed: [], jinx: { by: -1, from: 0, to: -1 }, jinxed: false };

export const sinceHotel = (e: HotelEvent, now: number) => (hotelFx.event === e ? now - hotelFx.at : 1e6);
export const sinceHotelKnock = (k: HotelKnock, now: number) => now - (hotelFx.knocks[k] ?? -1e6);
