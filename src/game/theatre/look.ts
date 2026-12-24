// The light in the theatre: gaslight and a big moon out on the street, candles and gilt inside.
import type { HoleDef } from "../holes/types";
import type { SkyLook } from "../timeOfDay";

export interface TheatreLook extends SkyLook {
  fogNear: number;
  fogFar: number;
}
const BASE = { time: "sunset" as const, windowsLit: true };

const STREET: TheatreLook = {
  ...BASE, top: "#151a4a", horizon: "#a8567c", fog: "#4a3560", fogNear: 40, fogFar: 170, hemiSky: "#c9c0ff", hemiGround: "#8a5a5c", hemiIntensity: 1.25, sun: "#ffdcb4", sunIntensity: 1.5, sunOffset: [-12, 22, 18],
  cloud: "#5a4a80", cloudGlow: "#b0588a",
};
const INSIDE: TheatreLook = {
  ...BASE, top: "#2a0c18", horizon: "#4a1626", fog: "#2c0e1a", fogNear: 45, fogFar: 150, hemiSky: "#ffe9cc", hemiGround: "#a05a4c", hemiIntensity: 1.35, sun: "#ffdca4", sunIntensity: 1.6, sunOffset: [-9, 26, 12],
  cloud: "#4a1626", cloudGlow: "#4a1626",
};
export const outside = (hole: HoleDef) => hole.course === "theatre" && hole.number === 1;
export const theatreLook = (hole: HoleDef) => (outside(hole) ? STREET : INSIDE);
