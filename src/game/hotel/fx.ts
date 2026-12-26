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
  /** The porter's got this player's ball on his trolley (since when). */
  trolley: { player: number; at: number };
  /** The turn somebody was last charged for something from the minibar (it's only once a turn). */
  billed: number;
} = { event: null, at: -100, from: [0, 0, 0], v: [0, 0], knocks: {}, trolley: { player: -1, at: -100 }, billed: -1 };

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
/** Has the conga got hold of whoever's up, or are they up to their neck in pigeons (so they can't hold their aim still)? How far off it's pulling them, in radians. */
export const tipsy = (hole: { id: string }, t: number) => (hotelLive.jinxed && (hole.id === "hotel-12" || hole.id === "hotel-14") ? Math.sin(t * 2.6) * 0.085 : 0);
/** Is the breakfast room full of smoke, or are the lights out on the landing (so there's no seeing where you're aiming)? */
export const smoky = (hole: { id: string }) => hotelLive.jinxed && (hole.id === "hotel-6" || hole.id === "hotel-13");
