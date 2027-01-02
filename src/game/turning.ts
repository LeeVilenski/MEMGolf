"use client";

// Which way up the installed app is held. Android keeps whatever the manifest
// said on the day it was installed (the first ones were landscape only), and can
// take days to notice a change, so the game asks for itself each time it opens.
import { create } from "zustand";
import { isInstalled } from "./install";

export type Turn = "any" | "portrait" | "landscape";

const KEY = "memgolf.turn.v1";
const NEXT: Record<Turn, Turn> = { any: "portrait", portrait: "landscape", landscape: "any" };
export const TURN_NAME: Record<Turn, string> = { any: "turns with phone", portrait: "portrait", landscape: "landscape" };

/** (Not in TypeScript's own list, as an iPhone hasn't got it: there it always turns with the phone.) */
type Lockable = ScreenOrientation & { lock?(to: Turn): Promise<void> };

function kept(): Turn {
  try {
    const t = localStorage.getItem(KEY);
    if (t === "portrait" || t === "landscape") return t;
  } catch {}
  return "any";
}

/** `can` once the device has let us choose: until then there's no button for it. */
export const useTurn = create<{ turn: Turn; can: boolean }>(() => ({ turn: "any", can: false }));

async function ask() {
  try {
    const o = window.screen.orientation as Lockable | undefined;
    if (!o?.lock) return;
    await o.lock(useTurn.getState().turn);
    useTurn.setState({ can: true });
  } catch {
    // Not allowed here, or not yet: it's asked again when the game's next looked at.
  }
}

export const nextTurn = () => setTurn(NEXT[useTurn.getState().turn]);

export function setTurn(turn: Turn) {
  useTurn.setState({ turn });
  try {
    localStorage.setItem(KEY, turn);
  } catch {}
  ask();
}

if (typeof window !== "undefined" && isInstalled() && window.matchMedia("(pointer: coarse)").matches) {
  useTurn.setState({ turn: kept() });
  ask();
  window.addEventListener("load", ask, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") ask();
  });
}
