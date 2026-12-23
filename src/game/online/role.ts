// Who's running the game, when it's played online.
//
// Only one device runs the game at a time: the one whose turn it is (between
// holes, the host's). It plays the shot in its own physics, exactly as it would
// offline, and tells everybody else what happened. The others only watch: their
// balls are put where they're told, and nothing on them changes the game.
//
// (Kept apart from sync.ts, and free of imports from the store, so that the
// store and the balls can ask.)
import type { Phase } from "../store";
import type { Sfx } from "../sfx";
import { play as playHere } from "../sfx";

export const role = {
  /** Playing online right now. */
  on: false,
  /** Which player this device is. The host is always the first. */
  me: 0,
};

interface Turn {
  phase: Phase;
  current: number;
}

/** Which player's device is running the game. */
export const driver = (s: Turn) => (s.phase === "holeDone" || s.phase === "menu" ? 0 : s.current);

/** Is somebody else's device running the game? */
export const watching = (s: Turn) => role.on && driver(s) !== role.me;

/** Is it nobody here's turn: a computer player's, or somebody else's online? */
export const handsOff = (s: Turn & { players: { cpu?: string }[] }) => !!s.players[s.current]?.cpu || watching(s);

/** Sounds to pass on to whoever's watching. */
export const echoes: [Sfx, number?, number?][] = [];

/** Play a sound that a ball made, here and for everybody watching. */
export function play(s: Sfx, k?: number, note?: number) {
  playHere(s, k, note);
  if (role.on && echoes.length < 40) echoes.push(note === undefined ? [s, k ?? 1] : [s, k ?? 1, note]);
}

/**
 * Moving things that remember where they've got to, rather than working it out
 * from the clock (a minecart, the dog, a loose snooker ball). They're copied
 * across so that everybody sees them in the same place.
 */
export interface Mirror {
  get: () => unknown;
  set: (v: never) => void;
}
export const mirrors = new Map<string, Mirror>();
/** Copied across before the thing itself was there to take it (coming back to a game). */
export const early = new Map<string, unknown>();
