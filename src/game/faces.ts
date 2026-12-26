import type { HoleDef } from "./holes/types";

// Each course's lettering for text painted onto things (signs, flags). The
// same faces dress the HUD through the .lettering-* classes in globals.css.

type Theme = HoleDef["course"];

const VARS: Record<Theme, string> = {
  "wild-west": "--font-west",
  pub: "--font-pub",
  haunted: "--font-haunted",
  island: "--font-island",
  theatre: "--font-theatre",
  space: "--font-space",
  hotel: "--font-hotel",
};

/** A course's lettering, as a font family for a canvas. */
export function faceOf(course: Theme) {
  const family = getComputedStyle(document.documentElement).getPropertyValue(VARS[course]).trim();
  return `${family ? `${family}, ` : ""}system-ui, sans-serif`;
}

/**
 * Fetch every course's lettering. A canvas is painted once with whatever's
 * there at the time, so the game waits for this (but never for long).
 */
export function loadFaces(wait = 2500) {
  const all = (Object.keys(VARS) as Theme[]).map((c) => document.fonts.load(`40px ${faceOf(c)}`));
  return Promise.race([Promise.allSettled(all), new Promise((r) => setTimeout(r, wait))]);
}
