// The mansion's evening: the light going as you walk from the gates to the door.
import type { SkyLook } from "../timeOfDay";
import type { HoleDef } from "../holes/types";

export interface HauntLook extends SkyLook {
  /** Distance the haze starts and swallows everything. */
  fogNear: number;
  fogFar: number;
  /** The colour of the lowest band of sky, behind the house. */
  glow: string;
  stars: number;
  /** Hours on the tower clock. */
  hour: number;
  /** Colour and thickness of the ground mist. */
  mist: string;
  mistiness: number;
  /** Which way the glow is (x, z). North, behind the house, if it doesn't say. */
  glowFrom?: [number, number];
  /** What the sky turns to as the sun comes up (see fx.ts). */
  dawn?: { top: string; horizon: string; glow: string; fog: string };
  /** Seconds between flickers of far-off lightning (0 = none). */
  lightning: number;
}

const BASE = { time: "sunset" as const, windowsLit: true, cloudGlow: "#2c2a55" };

const LOOKS: HauntLook[] = [
  // 1: eight o'clock. The sun's just gone down behind the house.
  {
    ...BASE,
    top: "#2a2560",
    horizon: "#8a5a9c",
    glow: "#ff9d6e",
    fog: "#7a5c94",
    fogNear: 34,
    fogFar: 150,
    hemiSky: "#c3b4ff",
    hemiGround: "#4c4a6a",
    hemiIntensity: 1.15,
    sun: "#ffc6a8",
    sunIntensity: 1.5,
    sunOffset: [-19, 17, -13],
    cloud: "#6a4a86",
    stars: 0.35,
    hour: 8,
    mist: "#c5a9d8",
    mistiness: 0.35,
    lightning: 0,
  },
  // 2: half past. The moon's up and the mist has come in off the graves.
  {
    ...BASE,
    top: "#141a48",
    horizon: "#44508f",
    glow: "#8d6aa6",
    fog: "#414f86",
    fogNear: 26,
    fogFar: 120,
    hemiSky: "#a5bcff",
    hemiGround: "#3a4a5c",
    hemiIntensity: 1.1,
    sun: "#cfe0ff",
    sunIntensity: 1.6,
    sunOffset: [-15, 19, -13],
    cloud: "#38407a",
    stars: 0.8,
    hour: 8.5,
    mist: "#b4d4e6",
    mistiness: 0.8,
    lightning: 0,
  },
  // 3: nine. Black dark, a storm walking about on the hills, and the lamps lit on the porch.
  {
    ...BASE,
    top: "#0e1236",
    horizon: "#2f3a72",
    glow: "#4a4a86",
    fog: "#2c3768",
    fogNear: 24,
    fogFar: 110,
    hemiSky: "#aab6f5",
    hemiGround: "#584352",
    hemiIntensity: 1.05,
    sun: "#d9e2ff",
    sunIntensity: 1.35,
    sunOffset: [-15, 22, 12],
    cloud: "#262c5c",
    stars: 0.5,
    hour: 9,
    mist: "#9db4dc",
    mistiness: 0.5,
    lightning: 13,
  },
];

/** Indoors: lamplight, and the dark beyond it. */
const INDOORS: HauntLook = { ...LOOKS[2], top: "#17132a", horizon: "#17132a", glow: "#17132a", fog: "#17132a", hemiSky: "#ffe0b8", hemiGround: "#6a5068", hemiIntensity: 1.5, sun: "#ffd9a0", sunIntensity: 1.7, lightning: 0 };

const DARK = (c: string) => ({ top: c, horizon: c, glow: c, fog: c });
/** Holes 4 on, room by room. */
const ROOM_LOOKS: Record<number, HauntLook> = {
  // Half past nine: torches, and cold stone.
  4: { ...INDOORS, ...DARK("#191428"), fogNear: 30, fogFar: 95, hemiSky: "#ffd9b8", hemiGround: "#5c5072", hemiIntensity: 1.35, sun: "#cddaff", sunIntensity: 1.35, sunOffset: [-13, 22, 9], hour: 9.5 },
  // Ten: candles, and that green fire.
  5: { ...INDOORS, ...DARK("#16162a"), fogNear: 30, fogFar: 95, hemiSky: "#ffe2bd", hemiGround: "#5a5a68", hemiIntensity: 1.45, sun: "#ffdcae", sunIntensity: 1.5, sunOffset: [8, 22, 8], hour: 10 },
  // Eleven: nothing but the moon.
  6: { ...INDOORS, ...DARK("#111634"), fogNear: 30, fogFar: 95, hemiSky: "#b3c4ff", hemiGround: "#4a4270", hemiIntensity: 1.3, sun: "#d3e0ff", sunIntensity: 1.7, sunOffset: [-12, 22, 7], hour: 11 },
  // Half past eleven: green reading lamps, and leather.
  7: { ...INDOORS, ...DARK("#13201f"), fogNear: 30, fogFar: 95, hemiSky: "#ffe6bd", hemiGround: "#4c5c58", hemiIntensity: 1.35, sun: "#ffe0b0", sunIntensity: 1.5, sunOffset: [-9, 22, 9], hour: 11.5 },
  // Midnight: candles, all the way along.
  8: { ...INDOORS, ...DARK("#1d1226"), fogNear: 30, fogFar: 95, hemiSky: "#ffd6b4", hemiGround: "#5f4a68", hemiIntensity: 1.35, sun: "#ffd2a0", sunIntensity: 1.45, sunOffset: [-7, 22, 9], hour: 12 },
  // One in the morning: moonlight, through bars.
  9: { ...INDOORS, ...DARK("#141736"), fogNear: 30, fogFar: 95, hemiSky: "#c3ccff", hemiGround: "#5a4a78", hemiIntensity: 1.35, sun: "#dce4ff", sunIntensity: 1.6, sunOffset: [-11, 22, 8], hour: 1 },
  // Two: candles going out, and a cold draught from below.
  10: { ...INDOORS, ...DARK("#151130"), fogNear: 34, fogFar: 100, hemiSky: "#e0ccff", hemiGround: "#514676", hemiIntensity: 1.35, sun: "#d6dcff", sunIntensity: 1.5, sunOffset: [9, 24, 8], hour: 2 },
  // Half past: torches, and that glow out of the crack.
  11: { ...INDOORS, ...DARK("#0e1420"), fogNear: 30, fogFar: 95, hemiSky: "#ffdcb4", hemiGround: "#3f6660", hemiIntensity: 1.3, sun: "#d8ffe8", sunIntensity: 1.2, sunOffset: [-9, 22, -8], hour: 2.5 },
  // Three: lanterns on black water.
  12: { ...INDOORS, ...DARK("#0b1520"), fogNear: 30, fogFar: 95, hemiSky: "#c4ecff", hemiGround: "#2f5a5c", hemiIntensity: 1.3, sun: "#c8fff0", sunIntensity: 1.35, sunOffset: [-8, 22, -9], hour: 3 },
  // Half past three: green glass and lightning.
  13: { ...INDOORS, ...DARK("#0f1c1c"), fogNear: 30, fogFar: 95, hemiSky: "#d2ffdc", hemiGround: "#40605c", hemiIntensity: 1.35, sun: "#e6fff0", sunIntensity: 1.5, sunOffset: [8, 22, 9], hour: 3.5 },
  // Four: moonlight through the slates.
  14: { ...INDOORS, ...DARK("#141433"), fogNear: 30, fogFar: 95, hemiSky: "#c9d2ff", hemiGround: "#5a4c74", hemiIntensity: 1.35, sun: "#e0e8ff", sunIntensity: 1.65, sunOffset: [-10, 22, 9], hour: 4 },
  // Half past four: candles, and coloured glass.
  15: { ...INDOORS, ...DARK("#1a1026"), fogNear: 34, fogFar: 100, hemiSky: "#ffd8c0", hemiGround: "#5a4668", hemiIntensity: 1.35, sun: "#ffdcb4", sunIntensity: 1.5, sunOffset: [-9, 24, 9], hour: 4.5 },
  // Five: the last of the moon, through the louvres.
  16: { ...INDOORS, ...DARK("#141638"), fogNear: 34, fogFar: 110, hemiSky: "#c6cfff", hemiGround: "#54486e", hemiIntensity: 1.35, sun: "#e4e6ff", sunIntensity: 1.6, sunOffset: [9, 24, 10], hour: 5 },
  // Half past five: brass by lamplight, behind the dial.
  17: { ...INDOORS, ...DARK("#1c1420"), fogNear: 34, fogFar: 110, hemiSky: "#ffe2b4", hemiGround: "#6a4c50", hemiIntensity: 1.4, sun: "#ffe0ac", sunIntensity: 1.6, sunOffset: [9, 24, 10], hour: 5.5 },
  // Six: the sun comes up.
  18: {
    ...LOOKS[0],
    top: "#322a6e", horizon: "#b06a9c", glow: "#ffb070", fog: "#a8749c", fogNear: 45, fogFar: 200,
    hemiSky: "#ffd6e0", hemiGround: "#6a5478", hemiIntensity: 1.3, sun: "#ffd2a0", sunIntensity: 1.9, sunOffset: [19, 17, 8],
    cloud: "#c87a96", stars: 0.3, hour: 6, mist: "#e8b8c8", mistiness: 0.4, lightning: 0, glowFrom: [1, -0.15],
    dawn: { top: "#6a8ad0", horizon: "#ffc890", glow: "#ffe6a0", fog: "#ffc49a" },
  },
};

export const hauntLook = (hole: HoleDef): HauntLook => hole.setting === "manor" ? (hole.throughRoom && ROOM_LOOKS[hole.number]) || INDOORS : LOOKS[Math.min(LOOKS.length, Math.max(1, hole.number)) - 1];
