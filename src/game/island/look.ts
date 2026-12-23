// The light on the island: dawn when you wash up, round to midnight on the
// mountain. Each hole has its own hour.
import type { HoleDef } from "../holes/types";
import type { SkyLook } from "../timeOfDay";

export interface IslandLook extends SkyLook {
  /** The sea: near the shore, and out deep. */
  shallows: string;
  deep: string;
  /** The sun's disc: where it is (a direction), and how big. */
  disc: { at: [number, number, number]; size: number; colour: string };
}

const BASE = { time: "morning" as const, windowsLit: false };
const LOOKS: IslandLook[] = [
  // 1: first light, straight ahead over the bay.
  {
    ...BASE, top: "#5a78c8", horizon: "#ffc9a0", fog: "#f7c8ae", hemiSky: "#ffe6dc", hemiGround: "#c08a78", hemiIntensity: 1.05, sun: "#ffd0a0", sunIntensity: 2.1, sunOffset: [22, 16, 12],
    cloud: "#ffd9cc", cloudGlow: "#ff9d8c", shallows: "#7fd6cf", deep: "#3a7fae", disc: { at: [250, 24, 40], size: 34, colour: "#fff0c4" },
  },
  // 2: the sun's up.
  {
    ...BASE, top: "#4a8ede", horizon: "#ffe3b8", fog: "#f8dfc0", hemiSky: "#fff0dc", hemiGround: "#c49a78", hemiIntensity: 1, sun: "#ffe2b4", sunIntensity: 2.2, sunOffset: [20, 20, 12],
    cloud: "#fff2e2", cloudGlow: "#ffcfa8", shallows: "#74dccf", deep: "#2f86b8", disc: { at: [245, 62, 55], size: 28, colour: "#fff6d8" },
  },
  // 3: seven o'clock, and not a cloud that matters.
  {
    ...BASE, top: "#2f8be8", horizon: "#cdeffa", fog: "#d4eff6", hemiSky: "#e6f5ff", hemiGround: "#c4a47c", hemiIntensity: 1, sun: "#fff2d6", sunIntensity: 2.3, sunOffset: [18, 26, 12],
    cloud: "#ffffff", cloudGlow: "#e3f0ff", shallows: "#6fe3d4", deep: "#2389bf", disc: { at: [230, 120, 70], size: 24, colour: "#fffbe8" },
  },
  // 4: a bright morning on the water.
  {
    ...BASE, top: "#2b86ea", horizon: "#d6f3fb", fog: "#d8f1f6", hemiSky: "#e8f7ff", hemiGround: "#b9a688", hemiIntensity: 1.05, sun: "#fff4dc", sunIntensity: 2.3, sunOffset: [14, 28, 14],
    cloud: "#ffffff", cloudGlow: "#e3f0ff", shallows: "#6be6d6", deep: "#1f8ac4", disc: { at: [190, 160, 90], size: 24, colour: "#fffbe8" },
  },
  // 5: hot, and getting hotter.
  {
    ...BASE, top: "#2a80de", horizon: "#e4f2ea", fog: "#e6efe0", hemiSky: "#fff6e4", hemiGround: "#cda676", hemiIntensity: 1, sun: "#fff0cc", sunIntensity: 2.45, sunOffset: [8, 30, 10],
    cloud: "#ffffff", cloudGlow: "#f3efe0", shallows: "#6be6d6", deep: "#1f8ac4", disc: { at: [120, 200, 90], size: 24, colour: "#fffbe8" },
  },
  // 6: a bit of a swell, and clouds building over the island.
  {
    ...BASE, top: "#2f7cc4", horizon: "#cfe6ec", fog: "#cbe2e8", hemiSky: "#e2f1fa", hemiGround: "#a89880", hemiIntensity: 1, sun: "#fff0d2", sunIntensity: 2.2, sunOffset: [-10, 28, 14],
    cloud: "#f6f8fa", cloudGlow: "#cfdfe8", shallows: "#5fd8cf", deep: "#1c78ae", disc: { at: [-60, 210, 90], size: 24, colour: "#fffbe8" },
  },
  // 7: green light through the leaves.
  {
    ...BASE, top: "#3f95d8", horizon: "#dff2cf", fog: "#cfe8c0", hemiSky: "#eefbdc", hemiGround: "#7a9a5c", hemiIntensity: 1, sun: "#fff3c4", sunIntensity: 2.15, sunOffset: [-10, 28, 12],
    cloud: "#ffffff", cloudGlow: "#e6f3dc", shallows: "#6fe0cc", deep: "#2389bf", disc: { at: [-90, 190, 90], size: 24, colour: "#fffbe8" },
  },
  // 8: thicker, and quieter.
  {
    ...BASE, top: "#3c8abf", horizon: "#cde6b4", fog: "#b9d8a4", hemiSky: "#dff2cc", hemiGround: "#6b8a52", hemiIntensity: 1, sun: "#fdf0b8", sunIntensity: 2, sunOffset: [-14, 26, 12],
    cloud: "#f8fbf0", cloudGlow: "#d8e8c4", shallows: "#66d6c4", deep: "#2389bf", disc: { at: [-120, 170, 90], size: 24, colour: "#fffbe8" },
  },
  // 9: the sun's on its way over, and it catches the river.
  {
    ...BASE, top: "#3a8bd0", horizon: "#f0eec4", fog: "#dfe6b8", hemiSky: "#f8f6d8", hemiGround: "#8a9458", hemiIntensity: 1, sun: "#ffeab0", sunIntensity: 2.2, sunOffset: [-18, 24, 12],
    cloud: "#fffdf0", cloudGlow: "#f3ecc8", shallows: "#69dcc8", deep: "#2389bf", disc: { at: [-160, 140, 90], size: 26, colour: "#fff6d8" },
  },
  // 10: two o'clock, and hot stone.
  {
    ...BASE, top: "#2f86d8", horizon: "#f6ecc6", fog: "#eee2bc", hemiSky: "#fff6e0", hemiGround: "#c4a070", hemiIntensity: 1, sun: "#fff0c4", sunIntensity: 2.35, sunOffset: [-14, 28, 14],
    cloud: "#fffdf4", cloudGlow: "#f6ecd0", shallows: "#69dfd0", deep: "#2389bf", disc: { at: [-140, 170, 90], size: 25, colour: "#fff9de" },
  },
  // 11: inside: dim, and warm where the fires are.
  {
    ...BASE, top: "#5a6ea8", horizon: "#d8b48c", fog: "#a88a78", hemiSky: "#e6d2d2", hemiGround: "#8a5f50", hemiIntensity: 0.85, sun: "#ffce8c", sunIntensity: 1.75, sunOffset: [-12, 24, 14],
    cloud: "#f3e2d4", cloudGlow: "#d8b8a0", shallows: "#69dcd0", deep: "#2a7cac", disc: { at: [-170, 130, 80], size: 26, colour: "#fff1cc" },
  },
  // 12: out again, into the spray.
  {
    ...BASE, top: "#3c92d8", horizon: "#e6f4e4", fog: "#d4ece6", hemiSky: "#eafaf4", hemiGround: "#8a9a72", hemiIntensity: 1.05, sun: "#ffedbc", sunIntensity: 2.15, sunOffset: [-18, 24, 14],
    cloud: "#ffffff", cloudGlow: "#e2f0ea", shallows: "#6fe3d6", deep: "#2487bc", disc: { at: [-190, 110, 80], size: 27, colour: "#fff4d0" },
  },
  // 13: getting on for five.
  {
    ...BASE, top: "#3f86cc", horizon: "#ffe4b4", fog: "#f2d8b4", hemiSky: "#fff0d8", hemiGround: "#a08a84", hemiIntensity: 1, sun: "#ffdc9c", sunIntensity: 2.2, sunOffset: [-20, 21, 13],
    cloud: "#fff4e0", cloudGlow: "#ffd9a8", shallows: "#6fd8cc", deep: "#2a7cae", disc: { at: [-220, 76, 60], size: 29, colour: "#fff0c0" },
  },
  // 14: sunset, straight out over the sea.
  {
    ...BASE, time: "sunset", top: "#5a5fb0", horizon: "#ff9d62", fog: "#f3a07a", hemiSky: "#ffd2bc", hemiGround: "#a0687a", hemiIntensity: 1, sun: "#ffb070", sunIntensity: 2.15, sunOffset: [-22, 17, 12],
    cloud: "#ffc0a0", cloudGlow: "#ff7a62", shallows: "#d89a96", deep: "#6a5a98", disc: { at: [-245, 26, 30], size: 38, colour: "#ffe08a" },
  },
  // 15: the last of the light, and everything else starting to glow.
  {
    ...BASE, time: "sunset", top: "#1c2460", horizon: "#7a5aa8", fog: "#3c3f80", hemiSky: "#a8b4f4", hemiGround: "#3a3c74", hemiIntensity: 0.95, sun: "#a8b8ff", sunIntensity: 1.15, sunOffset: [-14, 24, 14],
    cloud: "#7a6cb0", cloudGlow: "#c07ab0", shallows: "#4a7ab4", deep: "#26346e", disc: { at: [-240, 4, 20], size: 30, colour: "#ff9a7a" }, windowsLit: true,
  },
  // 16: dark, but for the mountain.
  {
    ...BASE, time: "sunset", top: "#141a48", horizon: "#8a4668", fog: "#523560", hemiSky: "#b0a4dc", hemiGround: "#8a4844", hemiIntensity: 0.95, sun: "#ffb48c", sunIntensity: 1.3, sunOffset: [12, 24, 14],
    cloud: "#6a4a80", cloudGlow: "#c0584e", shallows: "#4a6aa0", deep: "#1f2a5c", disc: { at: [180, 120, 100], size: 20, colour: "#fff2dc" }, windowsLit: true,
  },
  // 17: red from underneath.
  {
    ...BASE, time: "sunset", top: "#160f34", horizon: "#a8402e", fog: "#5e2a40", hemiSky: "#c0a0c8", hemiGround: "#b04a30", hemiIntensity: 1, sun: "#ffa878", sunIntensity: 1.3, sunOffset: [14, 24, 14],
    cloud: "#5a3458", cloudGlow: "#d8502e", shallows: "#5a5a94", deep: "#1c2250", disc: { at: [120, 180, 100], size: 20, colour: "#ffe9d0" }, windowsLit: true,
  },
  // 18: midnight, a full moon, and it's about to blow.
  {
    ...BASE, time: "sunset", top: "#0f1238", horizon: "#c0482a", fog: "#5a2c44", hemiSky: "#b8b0e4", hemiGround: "#a84a34", hemiIntensity: 1, sun: "#ffc09a", sunIntensity: 1.4, sunOffset: [10, 26, 16],
    cloud: "#5a3a60", cloudGlow: "#f0602c", shallows: "#6a6aa8", deep: "#1b2456", disc: { at: [-60, 190, 120], size: 26, colour: "#fff6e4" }, windowsLit: true,
  },
];
export const islandLook = (hole: HoleDef): IslandLook => LOOKS[Math.min(LOOKS.length, Math.max(1, hole.number)) - 1];
