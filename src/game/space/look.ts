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

export const spaceLook = ({ number: n }: HoleDef): SkyLook => (n < 4 ? HALL : n === 4 ? CANTEEN : n === 5 ? FARM : n === 6 ? FREEZER : HULL);
