// The light at the hotel. Below stairs it's first thing in the morning, and in the lobby it's nearly ten.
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

/** The lobby: the sun's right up, and coming in at the front. */
const MORNING: SkyLook = {
  time: "noon", windowsLit: true,
  top: "#4d9fe8", horizon: "#e6f2fa", fog: "#dcebf4",
  hemiSky: "#fff6e8", hemiGround: "#c79f84", hemiIntensity: 1.15,
  sun: "#fff0d0", sunIntensity: 2.4, sunOffset: [-13, 26, 16],
  cloud: "#ffffff", cloudGlow: "#fff3e0",
};

const LOOKS = [DAWN, LAUNDRY, KITCHEN, MORNING, MORNING, MORNING];
export const hotelLook = ({ number }: HoleDef): SkyLook => LOOKS[number - 1] ?? DAWN;
