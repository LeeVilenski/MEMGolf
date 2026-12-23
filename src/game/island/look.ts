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
];
export const islandLook = (hole: HoleDef): IslandLook => LOOKS[Math.min(LOOKS.length, Math.max(1, hole.number)) - 1];
