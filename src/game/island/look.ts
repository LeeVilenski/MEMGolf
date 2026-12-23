// The light on the island: dawn when you wash up, then the sun climbing. Each
// hole has its own hour.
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
];
export const islandLook = (hole: HoleDef): IslandLook => LOOKS[Math.min(LOOKS.length, Math.max(1, hole.number)) - 1];
