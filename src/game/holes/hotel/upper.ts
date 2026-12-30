// Holes 13 to 15: the floor that isn't there, the ledge outside 14, and the back stairs. (See plan.ts for how they fit together.)
import { hill, landRise, terrace } from "../contours";
import { walls, extend, ramp, rampWalls } from "../build";
import type { Contour, HoleDef, Vec2 } from "../types";
import { AT, OFF, flat, across, atZ, bank, box, buffer, lay, offZ, place, spot, thing } from "./plan";

/** A gate across a strip along z: from `half` one side of the line p to q to `half` the other. */
const gateAt = (hole: number, p: Vec2, q: Vec2, z: number, half: number) => ({ z: z + AT[hole][1], x1: atZ(p, q, z) - half + AT[hole][0], x2: atZ(p, q, z) + half + AT[hole][0] });

/** A padded bank at `p`, square to `n`, for the middle of a ball to come off right there. */
const pad = (hole: number, p: Vec2, angle: number, half: number, y = 0) => {
  const n: Vec2 = [Math.cos(angle), Math.sin(angle)];
  const m: Vec2 = [p[0] + n[0] * (OFF + 0.1), p[1] + n[1] * (OFF + 0.1)];
  return buffer(hole, [m[0] - n[1] * half, m[1] + n[0] * half], [m[0] + n[1] * half, m[1] - n[0] * half], y);
};
/** A ball comes off padding with a little less push than it hit it with: to be turned through a right angle it has to meet it this near square (radians). */
const TURN = Math.atan(Math.sqrt(0.95));

// ------------------------------------------------------------------ 13. There Is No Thirteen

const TEE13: Vec2 = [27, 26.75];
const CUP13: Vec2 = [21.5, 3.75];
const SKIRT13 = 29.25;
const OFF13 = offZ(TEE13, CUP13, SKIRT13 - OFF);
const LOST = 1.4;
const LEAN = 0.42;
const SINKING: Contour[] = [{ shape: "bank", from: flat(13, 19.5, 15), to: flat(13, 2, 15), rise: LEAN }];
/** Somewhere on the landing, at the height it is there. */
const sunk = (x: number, z: number) => spot(13, x, z, landRise({ contours: SINKING, cup: flat(13, ...CUP13) }, ...flat(13, x, z)));
const lost = (z: number, side: number): Vec2 => [atZ(OFF13, CUP13, z) + side * LOST, z];

const noThirteen: HoleDef = {
  id: "hotel-13",
  course: "hotel",
  number: 13,
  stars: 165,
  name: "There Is No Thirteen",
  par: 4,
  tee: spot(13, ...TEE13),
  cup: spot(13, ...CUP13),
  teeAim: spot(13, 14, 26.7),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(13, ...lost(24, 0))],
  flyover: [spot(13, 3.75, 26.75), spot(13, 3.75, 17.25), spot(13, 12.25, 17.25), spot(13, 12.25, 3.75)],
  parSign: { at: spot(13, 20.6, 22.9, -0.07), rotation: 0.2 },
  powerups: [sunk(3, 19), sunk(11, 9)],
  pits: [],
  catches: 0.3,
  // (The whole landing's sinking, gently, towards the floor it hasn't got.)
  contours: { y: 0, shapes: SINKING },
  shortcutHint: "Where the wallpaper's upside down there's a floor behind it. Off the padded skirting and over the cold spot on the carpet, and a ball goes straight through the wall. Half way across the bellhop's still on duty, and he hasn't had a guest since 1931. Come to him straight and not too fast and he'll take the ball up in the lift himself.",
  pieces: [
    lay(13, [[1, 14.5], [9.5, 14.5], [9.5, 1], [30, 1], [30, 6.5], [15, 6.5], [15, 20], [6.5, 20], [6.5, 24], [30, 24], [30, 29.5], [1, 29.5]], "landing"),
    { ...lay(13, [lost(6.5, -1), lost(6.5, 1), lost(24, 1), lost(24, -1)], "forgotten"), risky: true },
    ...walls(place(13, [lost(24, -1), [6.5, 24], [6.5, 20], [15, 20], [15, 6.5], lost(6.5, -1)]), { closed: true }),
    ...walls(place(13, [lost(24, 1), [30, 24], [30, 29.5], [1, 29.5], [1, 14.5], [9.5, 14.5], [9.5, 1], [30, 1], [30, 6.5], lost(6.5, 1)]), { closed: true }),
    ...bank(13, [1, 29.5], 1, -1, 2.75, 2.75, "luggage"),
    ...bank(13, [1, 14.5], 1, 1, 2.75, 2.75, "sheets"),
    ...bank(13, [15, 20], -1, -1, 2.75, 2.75, "luggage"),
    ...bank(13, [9.5, 1], 1, 1, 2.75, 2.75, "sheets"),
    ...buffer(13, [OFF13[0] - 1.1, SKIRT13], [OFF13[0] + 1.1, SKIRT13]),
    { kind: "missing", chill: { at: spot(13, atZ(OFF13, CUP13, 26.6), 26.6), radius: 0.4 }, wall: gateAt(13, OFF13, CUP13, 24, LOST), bellhop: gateAt(13, OFF13, CUP13, 14, LOST), far: gateAt(13, OFF13, CUP13, 6.5, LOST), half: 0.105, quiet: 4.2, out: spot(13, atZ(OFF13, CUP13, 5.9), 5.9), back: spot(13, 28.4, 25.4) },
    ...thing(13, "aspidistra", 14.6, 25.4, 0.7, 1.6),
    ...thing(13, "bucket", 3.7, 21.8, 0.6, 0.9),
    ...thing(13, "clock", 13.6, 11.3, 0.7, 2.8, -1.57),
    ...across(13, [17, 3], [17, 5], "trunks"),
    { kind: "pest", item: "liftbell", at: sunk(1.17, 20), facing: [1, 0], does: "summoned" },
  ],
};

// ------------------------------------------------------------------ 14. Room With a View

/** How high up it is. */
export const SKY = 13;
const TEE14: Vec2 = [4, 24.7];
const CUP14: Vec2 = [24, 3.75];
const TURN14: Vec2 = [24, 24.7];
/** Up from the suite, and out: one balcony and then the next, each a step down. */
const OUT14 = { y1: SKY + 1.6, y2: SKY + 0.8, x: 9, z1: 9.5, z2: 16.5 };
const up14 = ramp(spot(14, 17.25, 23.5, SKY), spot(14, 17.25, OUT14.z2, OUT14.y1), 5.5);

const withAView: HoleDef = {
  id: "hotel-14",
  course: "hotel",
  number: 14,
  stars: 180,
  name: "Room With a View",
  par: 5,
  tee: spot(14, ...TEE14, SKY),
  cup: spot(14, ...CUP14, SKY),
  teeAim: spot(14, 17, 26.6, SKY),
  noScenery: true,
  wallStyle: "dado",
  lostBelow: SKY - 5,
  inSight: [spot(14, 20, 24.7, SKY)],
  flyover: [spot(14, 17.25, 26.75, SKY), spot(14, 17.25, 13, OUT14.y1), spot(14, 5, 13, OUT14.y2), spot(14, 4.2, 3.9, SKY)],
  parSign: { at: spot(14, 2.6, 21.8, SKY - 0.3), rotation: 0.4 },
  powerups: [spot(14, 17, 11, OUT14.y1), spot(14, 2.4, 14.6, OUT14.y2)],
  pits: [],
  catches: 0.4,
  shortcutHint: "Out of the open window, hard, off the gargoyle and along a ledge a foot wide. The window cleaner's in his cradle, in the gap in it. Roll on to that without shooting off the far end and he'll give the ball a polish and winch it across. Slip off that and there's an awning underneath. Slip off the ledge and there isn't.",
  pieces: [
    lay(14, [[1, 30], [1, 23.5], [20, 23.5], [20, 30]], "suite", SKY),
    { ...extend(up14), cover: "wood", sided: true },
    lay(14, box(OUT14.x, OUT14.z1, 20, OUT14.z2), "sundeck", OUT14.y1),
    lay(14, box(1, OUT14.z1, OUT14.x, OUT14.z2), "sundeck", OUT14.y2),
    lay(14, [[1, 1], [27, 1], [27, 6.5], [OUT14.x, 6.5], [OUT14.x, OUT14.z1], [1, OUT14.z1]], "suite", SKY),
    { ...lay(14, box(20, 23.5, 25.9, 26.6), "cornice", SKY), risky: true, thickness: 0.7 },
    { ...lay(14, box(23.45, 17.4, 24.55, 23.5), "cornice", SKY), risky: true, thickness: 0.7 },
    { ...lay(14, box(23.45, 13.6, 24.55, 17.4), "cornice", SKY), risky: true, thickness: 0.12, invisible: true },
    { ...lay(14, box(23.45, 6.5, 24.55, 13.6), "cornice", SKY), risky: true, thickness: 0.7 },
    ...walls(place(14, [[24.7, 6.5], [27, 6.5], [27, 1], [1, 1], [1, OUT14.z1]]), { y: SKY }),
    ...walls(place(14, [[14.5, 23.5], [1, 23.5], [1, 30], [20, 30], [20, 25.6]]), { y: SKY }),
    ...walls(place(14, [[20, 23.8], [20, 23.5]]), { y: SKY }),
    ...walls(place(14, [[OUT14.x, OUT14.z1], [OUT14.x, 6.5], [23.3, 6.5]]), { y: SKY }),
    ...rampWalls(up14),
    // (There's no rail along the front of the top one, from here to the corner. It's not far across, for somebody in a hurry.)
    ...walls(place(14, [[20, OUT14.z2], [20, OUT14.z1]]), { y: OUT14.y1 }),
    ...walls(place(14, [[14.5, OUT14.z2], [OUT14.x, OUT14.z2]]), { y: OUT14.y1 }),
    ...walls(place(14, [[OUT14.x, OUT14.z1], [13, OUT14.z1]]), { y: OUT14.y1 }),
    ...walls(place(14, [[OUT14.x, OUT14.z2], [1, OUT14.z2], [1, OUT14.z1]]), { y: OUT14.y2, height: 1 }),
    // (The steps' own faces.)
    ...walls(place(14, [[OUT14.x + 0.12, OUT14.z1], [OUT14.x + 0.12, OUT14.z2]]), { y: OUT14.y2, height: 0.76, thickness: 0.2, hidden: true, step: true }),
    ...walls(place(14, [[1, OUT14.z1 + 0.12], [OUT14.x, OUT14.z1 + 0.12]]), { y: SKY, height: 0.76, thickness: 0.2, hidden: true, step: true }),
    ...bank(14, [20, 30], -1, -1, 2.2, 2.3, "hats", SKY),
    ...bank(14, [1, 1], 1, 1, 2.75, 2.75, "luggage", SKY),
    ...pad(14, TURN14, TURN, 1.2, SKY),
    { kind: "outside", window: { x: 20 + AT[14][0], z1: 23.8 + AT[14][1], z2: 25.6 + AT[14][1] }, balcony: { z: 6.5 + AT[14][1], x1: 23.3 + AT[14][0], x2: 24.7 + AT[14][0] }, cradle: [23.45 + AT[14][0], 13.6 + AT[14][1], 24.55 + AT[14][0], 17.4 + AT[14][1]], y: SKY, half: 0.145, gentle: 6.6, out: spot(14, 24, 5.9, SKY), back: spot(14, 2.4, 26.6, SKY) },
    ...thing(14, "press", 10, 28.3, 0.75, 1.4, 0, SKY),
    ...thing(14, "tea", 12, 14.8, 0.75, 1, 0, OUT14.y1),
    ...thing(14, "deckchair", 7, 11, 0.6, 1, 0.5, OUT14.y2),
    ...thing(14, "gnome", 7.4, 7.4, 0.4, 1.4, 0.4, SKY),
    ...across(14, [13.4, 3], [13.4, 5], "hatbox", SKY),
    { kind: "pest", item: "pane", at: spot(14, 1.17, 5.4, SKY), facing: [1, 0], does: "flustered" },
  ],
};

// ------------------------------------------------------------------ 15. Fire Drill

const TEE15: Vec2 = [14, 3.4];
const CUP15: Vec2 = [13, 24];
const DOWN: Vec2 = [3, 3.4];
const FOOT: Vec2 = [3, 24];
/** The wall across the hall, from here to here, between the doorways. */
const HALL15 = [[6, 9.3], [12, 18], [20.5, 24]];

const fireDrill: HoleDef = {
  id: "hotel-15",
  course: "hotel",
  number: 15,
  stars: 195,
  name: "Fire Drill",
  contours: { y: 0, shapes: [terrace(flat(15, 21, 0), flat(15, 21.6, 7.4), 0.6, [3.2, 0, 4, 0]), terrace(flat(15, 24.6, 8.4), flat(15, 32, 8.8), 0.4, [0, 2.1, 0, 2.6]), hill(flat(15, 14.8, 15), [3.2, 3], 0.5)] },
  par: 5,
  tee: spot(15, ...TEE15),
  cup: spot(15, ...CUP15),
  teeAim: spot(15, 26, 3.7),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(15, 6, 3.4)],
  flyover: [spot(15, 28.25, 3.75), spot(15, 28.25, 14.75), spot(15, 21.4, 16)],
  parSign: { at: spot(15, 13.6, 7.6, -0.07), rotation: 0.1 },
  powerups: [spot(15, 22, 16.4), spot(15, 8, 25.6)],
  pits: [],
  catches: 0.12,
  shortcutHint: "Away from the arrows, through the flambé trolley's flames and down the back stairs. A ball that's alight sets off the smoke detector as it goes under, and that unlocks the fire exit at the bottom: for just over a second, so don't dawdle.",
  pieces: [
    lay(15, [[6, 1], [31, 1], [31, 18], [24, 18], [24, 29], [6, 29], [6, 11.5], [25.5, 11.5], [25.5, 6.5], [6, 6.5]], "evacuation"),
    { ...lay(15, [[1, 1], [6, 1], [6, 6.5], [5, 6.5], [5, 22.5], [6, 22.5], [6, 26.6], [1, 26.6]], "stairwell"), risky: true },
    ...walls(place(15, [[6, 25], [6, 29], [24, 29], [24, 18], [31, 18], [31, 1], [1, 1], [1, 26.6], [6, 26.6]])),
    ...walls(place(15, [[6, 23], [6, 11.5], [25.5, 11.5], [25.5, 6.5], [5, 6.5], [5, 23], [6, 23]])),
    // Two doorways out of the hall. Everybody's using the near one.
    ...HALL15.flatMap(([a, b]) => walls(place(15, [[a, 18.6], [b, 18.6]]))),
    ...bank(15, [31, 1], -1, 1, 2.75, 2.75, "luggage"),
    ...bank(15, [31, 18], -1, -1, 2.75, 2.75, "sheets"),
    ...pad(15, DOWN, Math.PI + TURN, 1.4),
    ...pad(15, FOOT, Math.PI / 2 + TURN, 1.4),
    { kind: "drill", top: { x: 6 + AT[15][0], z1: 1 + AT[15][1], z2: 6.5 + AT[15][1] }, flame: { at: spot(15, 8.6, 3.4), radius: 0.4 }, detector: { at: spot(15, 3, 12), radius: 0.36 }, exit: { x: 6 + AT[15][0], z1: 23 + AT[15][1], z2: 25 + AT[15][1] }, back: spot(15, 17, 4.6), unlocked: 1.95 },
    ...thing(15, "extinguisher", 20.4, 5.2, 0.55, 1.5),
    ...thing(15, "evacuees", 28.2, 9.4, 0.8, 2),
    // (The fire marshal, by the exit: UpperPieces.tsx.)
    { kind: "post", at: spot(15, 7.3, 20.4), radius: 0.42, height: 1.8, style: "pump", hidden: true },
    ...thing(15, "linen", 14, 14.6, 0.75, 1.6),
    ...thing(15, "bucket", 14.5, 22.3, 0.6, 0.9),
    // Everybody out, in an orderly fashion, in ones, twos and threes.
    { kind: "parade", who: "evacuees", path: place(15, [[32.6, 14.2], [25, 13.2], [21.5, 14.6], [19.25, 17.2], [19.25, 20], [21.6, 22.4], [23.4, 24.8], [26.2, 24.4]]), speed: 2, at: [0, 1.4, 2.8, 8, 9.4, 14.5, 15.9, 21, 22.4], r: 0.42 },
    ...across(15, [11.4, 25.7], [11.4, 27.5], "trunks"),
    { kind: "suds", over: [12 + AT[15][0], 22.7 + AT[15][1], 23.8 + AT[15][0], 28.8 + AT[15][1]] },
    { kind: "pest", item: "alarmglass", at: spot(15, 30.83, 12.2), facing: [-1, 0], does: "doused" },
  ],
};

export const UPPER: HoleDef[] = [noThirteen, withAView, fireDrill];
