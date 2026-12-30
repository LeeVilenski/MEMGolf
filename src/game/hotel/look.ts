// The light at the hotel. Below stairs it's first thing in the morning, and in the lobby it's nearly ten; upstairs it's the middle of the night. The pool has the sunrise.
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

/** The pool, as the sun comes up over the sea. */
const SUNRISE: SkyLook = {
  time: "noon", windowsLit: true,
  top: "#69aee6", horizon: "#ffd0a4", fog: "#fbdcc0",
  hemiSky: "#fff2e4", hemiGround: "#b9a58c", hemiIntensity: 1.12,
  sun: "#ffe0b0", sunIntensity: 2.4, sunOffset: [-18, 22, 15],
  cloud: "#fff0e2", cloudGlow: "#ffb98f",
};
/** The spa: soft, and a bit green. */
const CALM: SkyLook = { ...SUNRISE, top: "#7cc3cf", horizon: "#e2f4ee", fog: "#d7ece6", hemiSky: "#ecfff8", hemiGround: "#8fb0a4", sun: "#fff0d8", sunIntensity: 2.0, cloud: "#ffffff", cloudGlow: "#e8fff6" };
/** The ballroom, by chandelier. */
const GLITTER: SkyLook = {
  ...NIGHT, top: "#2a1c4c", horizon: "#7a4a86", fog: "#5a3a70",
  hemiSky: "#ffe6f0", hemiGround: "#8a6a72", hemiIntensity: 1.12, sun: "#ffe7bd", sunIntensity: 1.95,
};

/** Outside, all the way up: a bright, blowy morning by the sea. */
const LOFTY: SkyLook = { ...MORNING, top: "#3f97ea", horizon: "#d9f0fb", fog: "#cfe8f4", hemiGround: "#b7a58c" };
/** The landing that isn't there: lamplit, and a bit green about the edges. */
const MISSING: SkyLook = { ...NIGHT, top: "#16294a", horizon: "#3f6a7e", fog: "#34566a", hemiSky: "#d4f0ee", hemiGround: "#6f7a7e", sun: "#ffe9c4", sunIntensity: 1.8 };
/** The President's floor, in the evening. */
const EVENING: SkyLook = { ...SUNRISE, top: "#5a6cc0", horizon: "#ffb58a", fog: "#f0bfa4", hemiGround: "#a8848c", sun: "#ffd9a4" };
/** Indoors: what's past the walls, if you look over the top of them. */
const within = (look: SkyLook, dark: string): SkyLook => ({ ...look, top: dark, horizon: dark, fog: dark });
const LOOKS = [
  DAWN, within(LAUNDRY, "#16302f"), within(KITCHEN, "#1c2236"),
  within(MORNING, "#10302f"), MORNING, within(MORNING, "#3a1f1a"),
  within(NIGHT, "#1c1430"), within(NIGHT, "#121c38"), within(MIDNIGHT, "#15202e"),
  within(SUNRISE, "#16303a"), within(CALM, "#14302e"), within(GLITTER, "#26102a"),
  within(MISSING, "#101e28"), LOFTY, within(MISSING, "#1a1630"),
  within(EVENING, "#241420"), LOFTY, within(MORNING, "#10302f"),
];
export const hotelLook = ({ number }: HoleDef): SkyLook => LOOKS[number - 1] ?? DAWN;
