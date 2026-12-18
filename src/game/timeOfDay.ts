// The sun moves across the round: a crisp desert morning for holes 1–6, a
// dusty, golden high noon for 7–12, and sunset for the showdown, 13–18.
// (Holes down in the mine keep their own lamp-lit gloom.)

export type TimeOfDay = "morning" | "noon" | "sunset";

export interface SkyLook {
  time: TimeOfDay;
  /** Sky dome: overhead and at the horizon. */
  top: string;
  horizon: string;
  /** Distance haze (also the clear-colour behind everything). */
  fog: string;
  /** Hemisphere fill: from the sky, from the ground, strength. */
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** The sun: colour, strength and where it sits relative to the hole (sets the shadows' length and direction). */
  sun: string;
  sunIntensity: number;
  sunOffset: [number, number, number];
  /** Clouds. */
  cloud: string;
  cloudGlow: string;
  /** Windows are lit from inside. */
  windowsLit: boolean;
}

const LOOKS: Record<TimeOfDay, SkyLook> = {
  morning: {
    time: "morning",
    top: "#3d8fe3",
    horizon: "#d4ecfa",
    fog: "#d8edf8",
    hemiSky: "#e4f1ff",
    hemiGround: "#b49778",
    hemiIntensity: 0.95,
    sun: "#fff4e2",
    sunIntensity: 2.0,
    // Low in the east: long, cool shadows.
    sunOffset: [-22, 17, 12],
    cloud: "#ffffff",
    cloudGlow: "#e3f0ff",
    windowsLit: false,
  },
  noon: {
    time: "noon",
    top: "#2a78cf",
    horizon: "#efdcb6",
    fog: "#ead8b4",
    hemiSky: "#fff3dc",
    hemiGround: "#cf9a5c",
    hemiIntensity: 0.85,
    sun: "#ffe7b8",
    sunIntensity: 2.45,
    // Nearly overhead: short, hard shadows.
    sunOffset: [7, 32, 5],
    cloud: "#fffaf0",
    cloudGlow: "#fff0d0",
    windowsLit: false,
  },
  sunset: {
    time: "sunset",
    top: "#46307a",
    horizon: "#ffb27a",
    fog: "#e9ab86",
    hemiSky: "#ffd2b0",
    hemiGround: "#6e4c5c",
    hemiIntensity: 0.9,
    sun: "#ffbd7d",
    sunIntensity: 2.0,
    // Low in the west.
    sunOffset: [24, 13, -8],
    cloud: "#ffc9b5",
    cloudGlow: "#ff9d86",
    windowsLit: true,
  },
};

export function timeOfDay(holeNumber: number): TimeOfDay {
  if (holeNumber <= 6) return "morning";
  if (holeNumber <= 12) return "noon";
  return "sunset";
}

export function skyLook(holeNumber: number): SkyLook {
  return LOOKS[timeOfDay(holeNumber)];
}
