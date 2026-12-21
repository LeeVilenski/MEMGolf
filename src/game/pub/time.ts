// The Pub's clock: the round starts at a quiet lunchtime and ends at last
// orders. Every hole asks `pubLook(hole.number)` how the room is lit: how
// bright the daylight through the windows is, whether the lamps are on, how
// busy and smoky it feels. The Game uses it in place of the desert sky.
import type { SkyLook } from "../timeOfDay";
import type { PubArea } from "../holes/types";

export type PubTime = "lunch" | "rush" | "afternoon" | "evening" | "night" | "lastOrders";

/** Which part of the pub a hole is in, by hole number (a hole can override with `pubArea`). */
export function pubAreaOf(holeNumber: number): PubArea {
  return (["front", "bar", "games", "corner", "cellar", "garden"] as const)[Math.min(5, Math.max(0, Math.floor((holeNumber - 1) / 3)))];
}

export function pubTime(holeNumber: number): PubTime {
  if (holeNumber <= 3) return "lunch";
  if (holeNumber <= 6) return "rush";
  if (holeNumber <= 9) return "afternoon";
  if (holeNumber <= 12) return "evening";
  if (holeNumber <= 17) return "night";
  return "lastOrders";
}

/**
 * How the pub looks at one time of day. It is a SkyLook, so the Game's sun,
 * fog and fill light work unchanged: the "sun" is the daylight slanting in
 * through the leaded windows (or, after dark, the big lamp over the bar).
 */
export interface PubLook extends SkyLook {
  pubTime: PubTime;
  /** Leaded window glass: the colour of the sky outside. */
  glass: string;
  /** How strongly the window glass glows (0 at night). */
  glassGlow: number;
  /** Daylight shafts through the windows (0 = none). */
  shafts: number;
  /** Pendant lamps and wall lights: 0 = off, 1 = full evening glow. */
  lamps: number;
  /** The fire in the grate: 0 = out, 1 = roaring. */
  fire: number;
  /** How many regulars stand about in the background (a rough crowd level, 0..1). */
  crowd: number;
}

const BASE = { cloud: "#ffffff", cloudGlow: "#ffffff", top: "#000000", horizon: "#000000" };

const LOOKS: Record<PubTime, PubLook> = {
  // Holes 1-3: quiet lunchtime. Bright, cool daylight from the windows, the fire lit, lamps off.
  lunch: {
    ...BASE,
    time: "morning",
    pubTime: "lunch",
    fog: "#5a4232",
    hemiSky: "#f4f0ea",
    hemiGround: "#6b4a34",
    hemiIntensity: 1.0,
    sun: "#fff6e8",
    sunIntensity: 2.2,
    sunOffset: [-20, 26, 14],
    windowsLit: false,
    glass: "#d9ecff",
    glassGlow: 1,
    shafts: 0.55,
    lamps: 0.15,
    fire: 0.7,
    crowd: 0.15,
  },
  // Holes 4-6: the lunchtime rush. Same daylight, a bit warmer, busier.
  rush: {
    ...BASE,
    time: "noon",
    pubTime: "rush",
    fog: "#5c4330",
    hemiSky: "#fff0d6",
    hemiGround: "#6e4628",
    hemiIntensity: 1.0,
    sun: "#ffefcf",
    sunIntensity: 2.2,
    sunOffset: [-8, 30, 12],
    windowsLit: false,
    glass: "#e4f0ff",
    glassGlow: 1,
    shafts: 0.45,
    lamps: 0.25,
    fire: 0.5,
    crowd: 0.55,
  },
  // Holes 7-9: a lazy afternoon. The games room is kept dim, with low golden sun
  // slanting in and the tables bright under their lampshades.
  afternoon: {
    ...BASE,
    time: "noon",
    pubTime: "afternoon",
    fog: "#3c2a20",
    hemiSky: "#ffe2bd",
    hemiGround: "#4a2e1c",
    hemiIntensity: 0.62,
    sun: "#ffd79a",
    sunIntensity: 1.6,
    sunOffset: [18, 20, 10],
    windowsLit: false,
    glass: "#ffe7b5",
    glassGlow: 0.9,
    shafts: 0.7,
    lamps: 0.45,
    fire: 0.4,
    crowd: 0.35,
  },
  // Holes 10-12: early evening. Sunset in the windows, lamps coming on, filling up.
  evening: {
    ...BASE,
    time: "sunset",
    pubTime: "evening",
    fog: "#4a3026",
    hemiSky: "#ffc0a8",
    hemiGround: "#4a2a30",
    hemiIntensity: 0.85,
    sun: "#ffad6b",
    sunIntensity: 1.7,
    sunOffset: [24, 13, -8],
    windowsLit: true,
    glass: "#ff9f6a",
    glassGlow: 0.75,
    shafts: 0.35,
    lamps: 0.8,
    fire: 0.7,
    crowd: 0.8,
  },
  // Holes 13-17: night. Black windows; everything lit warm from the lamps.
  night: {
    ...BASE,
    time: "sunset",
    pubTime: "night",
    fog: "#2a1a12",
    hemiSky: "#ffcf96",
    hemiGround: "#3a2216",
    hemiIntensity: 0.75,
    sun: "#ffc37e",
    sunIntensity: 1.45,
    sunOffset: [6, 30, 6],
    windowsLit: true,
    glass: "#1d2a4a",
    glassGlow: 0.25,
    shafts: 0,
    lamps: 1,
    fire: 0.9,
    crowd: 1,
  },
  // Hole 18: last orders. Lamps turned down, the fire dying, regulars putting their coats on.
  lastOrders: {
    ...BASE,
    time: "sunset",
    pubTime: "lastOrders",
    fog: "#21140e",
    hemiSky: "#ffbd7e",
    hemiGround: "#2e1a10",
    hemiIntensity: 0.62,
    sun: "#ffb36a",
    sunIntensity: 1.25,
    sunOffset: [-6, 28, 8],
    windowsLit: true,
    glass: "#141d36",
    glassGlow: 0.2,
    shafts: 0,
    lamps: 0.75,
    fire: 0.35,
    crowd: 0.5,
  },
};

export function pubLook(holeNumber: number): PubLook {
  return LOOKS[pubTime(holeNumber)];
}
