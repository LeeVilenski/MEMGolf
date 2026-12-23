// A rough try-out of the Grand Staircase (hole 10 in the plan), to see how a
// ball really takes a flight of stairs. It isn't dressed.
import type { HoleDef, Vec2 } from "../types";
import { floor, path, walls } from "../build";

const RISE = 16 / 27;
const TOP = 16;
const MID = TOP - RISE * 16;
const slide = { period: 15, on: 5, phase: 0.35 };

const W = 3.2;
const run = (pts: Vec2[], y: number, height = 0.6) => walls(pts, { y, height, style: "ebony" });

export const STAIRS_TEST: HoleDef = {
  id: "haunted-stairs-test",
  course: "haunted",
  number: 10,
  name: "Staircase test",
  par: 4,
  tee: [8, TOP, 32.2],
  cup: [28.4, 0, 13.4],
  teeAim: [8, 6, 10],
  noScenery: true,
  setting: "manor",
  wallStyle: "ebony",
  flyover: [
    [8, TOP, 28],
    [8, MID, 11.5],
    [8.6, MID, 6],
    [13, MID, 6],
    [24, 0, 6],
    [27.6, 0, 7],
  ],
  shortcutHint: "The brass banister, all the way down.",
  pieces: [
    { ...floor(8 - W, 28, 8 + W, 34, TOP), surface: "hall" },
    ...run([[8 - W, 28], [8 - W, 34], [8 + W, 34], [8 + W, 30.4]], TOP),
    { kind: "stairs", from: [8, TOP, 28], to: [8, MID, 12], width: W * 2, steps: 16, slide },
    { kind: "wall", from: [8 - W, 28], to: [8 - W, 12], y: TOP, y2: MID, height: 0.7, style: "ebony" },
    { kind: "wall", from: [8 + W, 28], to: [8 + W, 12], y: TOP, y2: MID, height: 0.45, thickness: 0.2, style: "ebony" },
    { ...floor(8 - W, 6 - W, 13, 12, MID), surface: "hall" },
    ...walls([[8 - W, 12], [8 - W, 6 - W], [13, 6 - W]], { y: MID, height: 0.7, style: "ebony", chamfer: 1.6 }),
    ...run([[8 + W, 12], [13, 12], [13, 6 + W]], MID, 0.45),
    { kind: "stairs", from: [13, MID, 6], to: [24, 0, 6], width: W * 2, steps: 11, slide },
    { kind: "wall", from: [13, 6 - W], to: [24, 6 - W], y: MID, y2: 0, height: 0.7, style: "ebony" },
    { kind: "wall", from: [13, 6 + W], to: [24, 6 + W], y: MID, y2: 0, height: 0.45, thickness: 0.2, style: "ebony" },
    { ...floor(24, 6 - W, 31.2, 15, 0), surface: "hall" },
    ...walls([[24, 6 - W], [31.2, 6 - W], [31.2, 15], [24, 15], [24, 6 + W]], { height: 0.7, style: "ebony", chamfer: 1.4 }),
    // The banister.
    path(
      [
        [10.7, TOP + 0.003, 30.6],
        [11.75, TOP + 0.003, 29.2],
        [11.75, TOP + 0.003, 28.2],
        [11.75, MID + 0.75, 12],
        [11.95, MID + 0.62, 10.6],
        [13.2, MID + 0.6, 9.75],
        [24, 0.75, 9.75],
        [25.6, 0.4, 10.4],
        [26.6, 0.003, 11.6],
      ],
      0.8,
      { style: "brass", lip: 0.1 },
    ),
  ],
};
