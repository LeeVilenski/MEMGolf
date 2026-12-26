// The light at the hotel. Below stairs it's first thing in the morning, and in the lobby it's nearly ten; upstairs it's the middle of the night.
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

/** The cheap rooms: the middle of the night, by lamplight. (Not so dark that you can't see a ball.) */
const NIGHT: SkyLook = {
  time: "sunset", windowsLit: true,
  top: "#151a44", horizon: "#4a4a86", fog: "#3a3b70",
  hemiSky: "#d9d2ff", hemiGround: "#8a6a7a", hemiIntensity: 1.0,
  sun: "#ffe2b4", sunIntensity: 1.65, sunOffset: [-10, 26, 14],
  cloud: "#5a5c98", cloudGlow: "#7a78b4",
};
/** (By the light of the minibar.) */
const MIDNIGHT: SkyLook = { ...NIGHT, hemiSky: "#c4e2ff", hemiGround: "#6a6a86", sun: "#ffeccb" };

const LOOKS = [DAWN, LAUNDRY, KITCHEN, MORNING, MORNING, MORNING, NIGHT, NIGHT, MIDNIGHT];
export const hotelLook = ({ number }: HoleDef): SkyLook => LOOKS[number - 1] ?? DAWN;
