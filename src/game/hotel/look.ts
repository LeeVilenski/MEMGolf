// The light at the hotel. Below stairs, it's first thing in the morning.
import type { HoleDef } from "../holes/types";
import type { SkyLook } from "../timeOfDay";

const DAWN: SkyLook = {
  time: "noon", windowsLit: true,
  top: "#5fa8e6", horizon: "#ffd9b8", fog: "#f6dcc6",
  hemiSky: "#fff0e2", hemiGround: "#b3a08e", hemiIntensity: 1.1,
  sun: "#ffe6bd", sunIntensity: 2.3, sunOffset: [-16, 24, 14],
  cloud: "#fff4ea", cloudGlow: "#ffc9a3",
};
/** (Everything's a bit steamy.) */
const LAUNDRY: SkyLook = { ...DAWN, hemiSky: "#eefcff", hemiGround: "#9cc4c0" };
const KITCHEN: SkyLook = { ...DAWN, hemiSky: "#fff2df", hemiGround: "#c09a86" };

const LOOKS = [DAWN, LAUNDRY, KITCHEN];
export const hotelLook = ({ number }: HoleDef): SkyLook => LOOKS[number - 1] ?? DAWN;
