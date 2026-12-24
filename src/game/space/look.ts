// The light on the station. (Each area gets its own as it's built.)
import type { HoleDef } from "../holes/types";
import type { SkyLook } from "../timeOfDay";

const HALL: SkyLook = {
  time: "noon", windowsLit: true,
  top: "#0b0d2c", horizon: "#2a2466", fog: "#1a1a48",
  hemiSky: "#e4e8ff", hemiGround: "#7a74b8", hemiIntensity: 1.15,
  sun: "#fff3dc", sunIntensity: 2.1, sunOffset: [16, 26, 14],
  cloud: "#ffffff", cloudGlow: "#ffffff",
};
export const spaceLook = (_hole: HoleDef): SkyLook => HALL;
