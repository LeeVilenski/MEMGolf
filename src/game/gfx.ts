// How much the device can manage, for anything that's only there to look nice.
// Quality.tsx sets it as it steps the picture up and down.
export const gfx = {
  /** 0 is the best the game can do, 4 the least (Quality.tsx's levels). */
  level: 0,
  /** 0..1: how many of the bits, motes and drops there might be are worth drawing. */
  lots: 1,
};

const LOTS = [1, 0.8, 0.5, 0.3, 0];

export function setGfx(level: number) {
  gfx.level = level;
  gfx.lots = LOTS[level] ?? 0;
}
