// Through the stage door: the dressing rooms, wardrobe and the paint shop.
import type { HoleDef, Vec2 } from "../types";
import { polyFloor } from "../build";
import { STAGE, at2, at3, bank, lay, mirrorRail, rail } from "./plan";
import { cue, thing } from "./house";

const Y = STAGE;

// ---------------------------------------------------------------- 10: Farce

/**
 * Off the skirting, a ball goes `s` east for every foot north, all the way up: through the first door, out of the one
 * that goes with it in the next corridor, and through the second to the cup. So each way through has its own angle.
 */
const farceWay = (s: number) => {
  const c = 26 - 2.5 * s;
  return { a: 3.5 + 7.25 * s - 4, b: c - 4.95 * s - 4, c: c - 4 };
};

const farce: HoleDef = {
  id: "theatre-10",
  course: "theatre",
  number: 10,
  name: "Farce",
  catches: 0,
  par: 5,
  tee: at3(10, 3.5, 20.5, Y),
  cup: at3(10, 26, 4.25, Y),
  teeAim: at3(10, 20, 20, Y),
  inSight: [at3(10, 12.2, 17.5, Y + 1)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(10, 27.2, 14, Y), at3(10, 14, 12.4, Y), at3(10, 4, 3.4, Y)],
  parSign: { at: at3(10, 1.7, 22.2, Y), rotation: 0.5 },
  shortcutHint: "Off the skirting and in at the middle of whichever door the butler went in by, while they're all open: out where he comes out, and through the next one he uses, to the cup",
  pieces: [
    lay(10, 1, 17.5, 29, 23, Y, "corridor"),
    lay(10, 24, 15, 29, 17.5, Y, "corridor"),
    lay(10, 1, 9.5, 29, 15, Y, "corridor"),
    lay(10, 1, 7, 6, 9.5, Y, "corridor"),
    lay(10, 1, 1.5, 29, 7, Y, "corridor"),
    ...rail(10, [[1, 23], [29, 23], [29, 9.5], [6, 9.5], [6, 7], [29, 7], [29, 1.5], [1, 1.5], [1, 15], [24, 15], [24, 17.5], [1, 17.5], [1, 23]], Y),
    ...mirrorRail(10, 4.2, 8.4, 23, -1, Y),
    ...bank(10, 29, 23, -1, -1, Y),
    ...bank(10, 29, 9.5, -1, 1, Y),
    ...bank(10, 1, 15, 1, -1, Y),
    ...bank(10, 1, 1.5, 1, 1, Y),
    { kind: "farce", ways: [farceWay(0.7), farceWay(1.2), farceWay(1.8)], lower: [17.5 - 175, 15 - 175], upper: [9.5 - 175, 7 - 175], y: Y, half: 0.45, period: 18, first: 4, second: 5.7, shut: [13, 15.4], vicar: 16.2 },
    { kind: "mover", from: at3(10, 22, 18.7, Y), to: at3(10, 22, 21.8, Y), period: 4.6, dwell: 0.4, style: "bishop", size: [0.7, 1.5, 0.7] },
    { kind: "mover", from: at3(10, 16.6, 2.6, Y), to: at3(10, 16.6, 5.9, Y), period: 5.6, dwell: 0.5, style: "barrelman", size: [1, 1.1, 1] },
    ...thing("trunk", 10, 9.4, 12.2, Y, 0.75, 0.3),
    ...thing("firebucket", 10, 3.6, 8.2, Y, 0.45, 0, "bumper"),
    ...cue("locked", 10, 28.2, 16.2, Y, 0.35),
  ],
};

// ---------------------------------------------------------------- 11: Quick Change

/** Where the clothes rails start. (A giant ball turns on the ironing board that much sooner than its middle would.) */
const RAILS = 4.95;

const quickChange: HoleDef = {
  id: "theatre-11",
  course: "theatre",
  number: 11,
  name: "Quick Change",
  par: 5,
  tee: at3(11, 20, 26.5, Y),
  cup: at3(11, 7, 3.75, Y),
  teeAim: at3(11, 9, 26.5, Y),
  inSight: [at3(11, RAILS, 23, Y + 0.5)],
  wallStyle: "planks",
  noScenery: true,
  lostBelow: Y - 1.6,
  powerups: [at3(11, 26.6, 24.4, Y), at3(11, 15, 11.4, Y), at3(11, 14, 2.2, Y)],
  fixedPowerups: [{ at: at3(11, 13, 26.5, Y), kind: "ballgrow", keep: true }],
  parSign: { at: at3(11, 20.6, 29.2, Y), rotation: -0.4 },
  shortcutHint: "Through the Ballgrow crate and use it before the corner: only a giant ball can ride the clothes rails over the stairwell, and the pincushion pops it by the cup",
  pieces: [
    lay(11, 1, 23, 29, 30, Y, "lino"),
    lay(11, 24, 20.5, 29, 23, Y, "lino"),
    lay(11, 12.5, 15.5, 29, 20.5, Y, "lino"),
    lay(11, 12.5, 14, 17.5, 15.5, Y, "lino"),
    lay(11, 12.5, 9, 29, 14, Y, "lino"),
    lay(11, 24, 6.5, 29, 9, Y, "lino"),
    lay(11, 1, 1, 29, 6.5, Y, "lino"),
    ...rail(11, [[RAILS - 0.75, 23], [1, 23], [1, 30], [29, 30], [29, 1], [1, 1], [1, 6.5], [24, 6.5], [24, 9], [12.5, 9], [12.5, 20.5], [24, 20.5], [24, 23], [RAILS + 0.75, 23]], Y),
    ...rail(11, [[29, 15.5], [17.5, 15.5], [17.5, 14], [29, 14]], Y),
    ...bank(11, 1, 30, 1, -1, Y, 7),
    ...bank(11, 29, 30, -1, -1, Y),
    ...bank(11, 12.5, 20.5, 1, -1, Y),
    ...bank(11, 12.5, 9, 1, 1, Y),
    ...bank(11, 29, 1, -1, 1, Y),
    { kind: "rails", way: [at3(11, RAILS, 23, Y), at3(11, RAILS, 18.5, Y), at3(11, 7, 12.5, Y), at3(11, 7, 7.2, Y)], gap: 0.25, pace: [3.5, 6] },
    ...thing("pincushion", 11, 7, 7.1, Y, 0.55),
    { kind: "mover", from: at3(11, 20.4, 16.5, Y), to: at3(11, 20.4, 19.4, Y), period: 5, dwell: 0.4, style: "costumes", size: [1.4, 1.5, 0.9] },
    { kind: "spinner", at: at3(11, 15, 14.7, Y), radius: 1.35, arms: 2, speed: 1.1, look: "dummy" },
    { kind: "mover", from: at3(11, 21, 10.2, Y), to: at3(11, 21, 12.8, Y), period: 3.6, dwell: 0.5, style: "press", size: [1.5, 0.9, 1.5] },
    ...thing("reel", 11, 16.8, 4.6, Y, 0.6),
    ...thing("reel", 11, 20.6, 2.8, Y, 0.6),
    ...cue("pinned", 11, 22.8, 28.8, Y, 0.35),
  ],
};

// ---------------------------------------------------------------- 12: Trompe l'Oeil

/**
 * The painting shop's back wall is part of an ellipse, with the cup at one focus and the tee's reflection in the skirting
 * at the other: a ball that goes over any of the bridges comes off it at the cup.
 */
const CYC = { from: [10, 38] as Vec2, cup: [12, 10.5] as Vec2, sum: 46 };
const onCyc = (slope: number): Vec2 => {
  const k = Math.hypot(slope, 1);
  let [lo, hi] = [28, 45];
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    const [x, z] = [CYC.from[0] + (slope / k) * m, CYC.from[1] - m / k];
    if (m + Math.hypot(x - CYC.cup[0], z - CYC.cup[1]) > CYC.sum) hi = m;
    else lo = m;
  }
  return [CYC.from[0] + (slope / k) * lo, CYC.from[1] - lo / k];
};
/** The same, `out` further from the middle (a wall's own thickness, and the ball's). */
const outside = ([x, z]: Vec2, out: number): Vec2 => {
  const a = [x - CYC.from[0], z - CYC.from[1]];
  const b = [x - CYC.cup[0], z - CYC.cup[1]];
  const n = [a[0] / Math.hypot(...a) + b[0] / Math.hypot(...b), a[1] / Math.hypot(...a) + b[1] / Math.hypot(...b)];
  const l = Math.hypot(...n);
  return [x + (n[0] / l) * out, z + (n[1] / l) * out];
};
/** How many flat bits it's made of. */
const FOLDS = 48;
const cloth = Array.from({ length: FOLDS + 1 }, (_, i) => outside(onCyc(-0.14 + (0.72 * i) / FOLDS), 0.172));
const SLOPES = [0.15, 0.35, 0.55];
const across = (s: number, z: number) => CYC.from[0] + s * (CYC.from[1] - z);
const WIDE = 1.4;
const [SOUTH, NORTH] = [27, 15];
/** The skirting, so that a ball turns at z 34. */
const SKIRT = 34.24;
const half = (s: number) => (WIDE / 2) * Math.hypot(1, s);
/** Along the edge of the gap at z, from x1 to x2, with an opening at each bridge. */
const edge = (z: number, x1: number, x2: number) => [x1, ...SLOPES.map((s) => across(s, z))].flatMap((x, i) => rail(12, [[i ? x + half(SLOPES[i - 1]) : x, z], [i < 3 ? across(SLOPES[i], z) - half(SLOPES[i]) : x2, z]], Y));

const trompe: HoleDef = {
  id: "theatre-12",
  course: "theatre",
  number: 12,
  name: "Trompe l'Oeil",
  catches: 1.5,
  par: 5,
  tee: at3(12, 10, 30, Y),
  cup: at3(12, 12, 10.5, Y),
  teeAim: at3(12, 14, 20, Y),
  inSight: [at3(12, 13.9, 27, Y), at3(12, 18, 15, Y)],
  wallStyle: "planks",
  noScenery: true,
  lostBelow: Y - 1.2,
  powerups: [at3(12, 33, 32.6, Y), at3(12, 31, 15.4, Y), at3(12, 8, 6, Y)],
  parSign: { at: at3(12, 1.6, 28, Y), rotation: 0.4 },
  shortcutHint: "Flat out off the skirting and over whichever bridge has a shadow that swings with the lamp, into the great curved backcloth, which gathers the ball to the cup",
  pieces: [
    lay(12, 1, SOUTH, 39, 34.3, Y, "shopfloor"),
    lay(12, 34, 24.5, 36.5, SOUTH, Y, "wetblue"),
    lay(12, 36.5, 24.5, 39, SOUTH, Y, "wetred"),
    lay(12, 26.5, 19.5, 39, 24.5, Y, "shopfloor"),
    lay(12, 26.5, NORTH, 31.5, 19.5, Y, "shopfloor"),
    { ...polyFloor([[5, NORTH] as Vec2, ...cloth, [26.5, 11] as Vec2, [31.5, 11] as Vec2, [31.5, NORTH] as Vec2].map((q) => at2(12, ...q)), Y), surface: "shopfloor" },
    ...SLOPES.map((s) => ({ ...polyFloor([[across(s, SOUTH) - half(s), SOUTH], [across(s, SOUTH) + half(s), SOUTH], [across(s, NORTH) + half(s), NORTH], [across(s, NORTH) - half(s), NORTH]].map(([x, z]) => at2(12, x, z)), Y), surface: "boards" as const, thickness: 0.18, risky: true, invisible: true })),
    { kind: "bridges", ways: SLOPES.map((s) => ({ from: at3(12, across(s, SOUTH), SOUTH, Y), to: at3(12, across(s, NORTH), NORTH, Y) })), width: WIDE, lamp: at3(12, 16, 21, Y + 6.5), spill: [26.5 - 9, 16 - 262, 31.5 - 9, 18.6 - 262] },
    ...edge(SOUTH, 1, 34),
    ...edge(NORTH, 5, 26.5),
    ...rail(12, [[1, SOUTH], [1, SKIRT], [39, SKIRT], [39, 19.5], [31.5, 19.5], [31.5, 11], [cloth[FOLDS][0] + 0.05, 11]], Y),
    ...rail(12, [[34, SOUTH], [34, 24.5], [26.5, 24.5], [26.5, NORTH]], Y),
    ...rail(12, [[5, NORTH], cloth[0]], Y),
    ...cloth.slice(1).map((q, i) => ({ kind: "wall" as const, from: at2(12, ...cloth[i]), to: at2(12, ...q), y: Y, height: 1.4, thickness: 0.2, hidden: true, style: "shield" as const })),
    ...mirrorRail(12, 9.6, 13.6, SKIRT, -1, Y),
    ...bank(12, 39, SKIRT, -1, -1, Y),
    ...bank(12, 39, 19.5, -1, 1, Y),
    ...bank(12, 26.5, 24.5, 1, -1, Y),
    { kind: "spinner", at: at3(12, 31.8, 22, Y), radius: 1.3, arms: 3, speed: -0.9, look: "winch" },
    { kind: "mover", from: at3(12, 25, 28.4, Y), to: at3(12, 25, 32.6, Y), period: 6.4, dwell: 0.8, style: "painter", size: [0.7, 1.4, 0.7] },
    ...thing("paintpot", 12, 21.4, 12.6, Y, 0.6, 0),
    ...thing("paintpot", 12, 16.2, 13.4, Y, 0.6, 1),
    ...cue("spilt", 12, 27.4, 20.6, Y, 0.4),
  ],
};

export const BACKSTAGE_HOLES: HoleDef[] = [farce, quickChange, trompe];
