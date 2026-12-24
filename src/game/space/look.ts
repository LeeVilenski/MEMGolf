// The light on the station: each part of it has its own.
import type { HoleDef } from "../holes/types";
import type { SkyLook } from "../timeOfDay";

const HALL: SkyLook = {
  time: "noon", windowsLit: true,
  top: "#0b0d2c", horizon: "#2a2466", fog: "#1a1a48",
  hemiSky: "#e4e8ff", hemiGround: "#7a74b8", hemiIntensity: 1.15,
  sun: "#fff3dc", sunIntensity: 2.1, sunOffset: [16, 26, 14],
  cloud: "#ffffff", cloudGlow: "#ffffff",
};
const CANTEEN: SkyLook = { ...HALL, hemiSky: "#fff0dc", hemiGround: "#b07a70", sun: "#ffe6bd" };
/** (Grow lamps.) */
const FARM: SkyLook = { ...HALL, hemiSky: "#ffe2f4", hemiGround: "#8a6a9c", sun: "#fff0e4", sunOffset: [10, 28, 12] };
const FREEZER: SkyLook = { ...HALL, hemiSky: "#d8f0ff", hemiGround: "#6a84c8", sun: "#eef8ff" };
/** Outside there's only the Sun, and it means it. */
const HULL: SkyLook = { ...HALL, hemiSky: "#ccd6ff", hemiGround: "#5a5a98", hemiIntensity: 1, sun: "#fff6e0", sunIntensity: 2.6, sunOffset: [-22, 22, -14] };

/** No air, so hard light and a black sky, whatever time it is. */
const MOON: SkyLook = { ...HALL, top: "#04050f", horizon: "#15162f", fog: "#1c1a30", hemiSky: "#c9c6e6", hemiGround: "#5c5878", hemiIntensity: 0.95, sun: "#fff8ea", sunIntensity: 2.7, sunOffset: [-20, 20, 12] };
const SAUCER: SkyLook = { ...HALL, top: "#120a2c", horizon: "#3a1f6e", fog: "#2c1a58", hemiSky: "#e2d4ff", hemiGround: "#6f8fc0", sun: "#e6fff2", sunOffset: [6, 28, 10] };
const ROCK: SkyLook = { ...MOON, hemiSky: "#ffe4cc", hemiGround: "#7a5a58", sun: "#ffeccc", sunOffset: [22, 20, -16] };
/** Everything's lit by what's going round the hole. */
const BRINK: SkyLook = { ...HALL, top: "#08051c", horizon: "#3a145a", fog: "#1e0f3c", hemiSky: "#d9ccff", hemiGround: "#c06a7a", sun: "#ffdcb0", sunIntensity: 2, sunOffset: [-10, 24, -12] };
const BRIDGE: SkyLook = { ...HALL, hemiSky: "#e6f0ff", hemiGround: "#7a82a8", sunOffset: [-12, 26, 14] };

const LOOKS: [upTo: number, look: SkyLook][] = [[3, HALL], [4, CANTEEN], [5, FARM], [6, FREEZER], [9, HULL], [12, MOON], [15, SAUCER], [16, ROCK], [17, BRINK], [18, BRIDGE]];
export const spaceLook = ({ number: n }: HoleDef): SkyLook => LOOKS.find(([upTo]) => n <= upTo)![1];
