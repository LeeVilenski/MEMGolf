// Holes 13 to 15: along the sea cliffs as the sun goes down, and into the
// grotto under them. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3 } from "../types";
import { extend, polyFloor, rampWalls } from "../build";
import { hill } from "../contours";
import { bank, flat, lane, mitre, place, rails, spot } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...extra });

// ------------------------------------------------------------------ 13. Thar She Blows

const LEDGE = 1.4;
const BLACK = "#77728a";
/** One, two and three: a second and seven feet or so apart. */
const BLOWS: Vec2[] = [[25.4, 18], [18.2, 17.4], [11, 8.4]];

const tharSheBlows: HoleDef = {
  id: "island-13",
  course: "island",
  number: 13,
  name: "Thar She Blows",
  // Two humps of black rock to thread on the way to the cup.
  contours: {
    y: LEDGE,
    shapes: [
      hill(flat(13, 15.6, 6.9), [1.9, 1.5], 0.3),
      hill(flat(13, 17, 9.7), [1.6, 1.3], 0.24),
    ],
  },
  par: 4,
  tee: spot(13, 30, 28.4, LEDGE),
  cup: spot(13, 18.8, 8, LEDGE),
  teeAim: spot(13, 30, 19, LEDGE),
  noScenery: true,
  wallStyle: "stone",
  lostBelow: LEDGE - 0.5,
  flyover: [spot(13, 29.6, 18.6, LEDGE), spot(13, 17, 18, LEDGE), spot(13, 16.2, 27.4, LEDGE), spot(13, 5, 28, LEDGE), spot(13, 4.4, 9, LEDGE), spot(13, 14, 8, LEDGE)],
  parSign: { at: spot(13, 26.9, 25, LEDGE - 1), rotation: 0.3 },
  powerups: [spot(13, 21.8, 18.4, LEDGE), spot(13, 10, 28, LEDGE), spot(13, 4, 16, LEDGE)],
  shortcutHint: "First putt only. The three blowholes go off a second apart. Come off the wet rock and be rolling gently over the first as it blows: it throws the ball to the second, the second to the third, and the third up to the cup.",
  pieces: [
    // (No rail along the water, here and there.)
    ...lane(13, [[30, 30], [30, 18], [16.4, 18], [16.4, 28], [4, 28], [4, 8], [20.6, 8]], 4.6, {
      surface: "basalt", look: "reef", y: LEDGE, rock: BLACK,
      gaps: [[27, 21.4, 28, 26], [18.4, 21.4, 19, 25.6], [13.6, 21.6, 14.4, 25], [6, 13, 6.6, 23], [9, 10, 15, 10.6]],
    }),
    { kind: "blowholes", at: BLOWS.map(([x, z]) => spot(13, x, z, LEDGE)), radius: 0.35, gentle: 9 },
    { kind: "isleset", set: "caves", at: spot(13, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 14. Trade Winds

const LANE14 = 4.4;
const [TOP, SECOND, THIRD, LOW] = [6, 4.7, 3.4, 2.1];
const CHALK = "#dcb88e";
/** From one ledge down to the next. */
const down = (x: number, z1: number, z2: number, y1: number, y2: number): StripPiece => ({ kind: "strip", from: spot(14, x, z1, y1), to: spot(14, x, z2, y2), width: LANE14, style: "plank" });
const FALLS = [down(15, 8.2, 11.8, TOP, SECOND), down(33, 16.2, 19.8, SECOND, THIRD), down(13, 24.2, 27.8, THIRD, LOW)];
const ledge = (y: number, x1: number, z1: number, x2: number, z2: number, gaps: [number, number, number, number][]): Piece[] => {
  const o: Vec2[] = [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
  return [as(polyFloor(place(14, o), y), "ledge", { rock: CHALK }), ...rails(14, o, gaps, y)];
};
/** Round the outside of the sea stack. */
const WAY: Vec3[] = ([[12.4, 6], [9, 6.8], [5.6, 8.8], [3, 12], [2, 16.6], [3, 21.4], [5.8, 25.6], [9.4, 28.6], [13, 30.4]] as Vec2[]).map(([x, z], i) => spot(14, x, z, TOP - i * 0.45));

/** Where the wind picks a ball up: out over the water. */
const RING14: Vec3 = spot(14, 8.6, 5.6, TOP + 1);

const tradeWinds: HoleDef = {
  id: "island-14",
  course: "island",
  number: 14,
  name: "Trade Winds",
  // The last ledge is worn down in a hollow towards the gap in the rail, with a hump in the far corner.
  contours: {
    y: LOW,
    shapes: [
      hill(flat(14, 11, 30), [1.5, 1.7], -0.21),
      hill(flat(14, 14.7, 31.7), [1.6, 1.6], 0.24),
    ],
  },
  par: 5,
  tee: spot(14, 35, 6, TOP),
  cup: spot(14, 13, 30.4, LOW),
  teeAim: spot(14, 20, 6, TOP),
  noScenery: true,
  wallStyle: "stone",
  lostBelow: LOW - 1.2,
  flyover: [spot(14, 15.4, 6.6, TOP), spot(14, 15.4, 13.6, SECOND), spot(14, 32.6, 14.2, SECOND), spot(14, 32.6, 21.6, THIRD), spot(14, 13.6, 22, THIRD)],
  parSign: { at: spot(14, 31, 2.6, TOP - 1), rotation: 0.4 },
  // (Off to one side, so you only pick it up if you mean to.)
  fixedPowerups: [{ at: spot(14, 21, 5.35, TOP), kind: "spring", keep: true }],
  powerups: [spot(14, 24, 14, SECOND), spot(14, 23, 22, THIRD)],
  shortcutHint: "Pick up the Spring, run out of the gap at the end of the cliff and jump through the ring of wind out over the sea. It's only there while the windsock's out straight. Go at it hard, or you drop short.",
  pieces: [
    ...ledge(TOP, 12.8, 3.8, 36.6, 8.2, [[12.5, 4.75, 13, 7.25], [12.95, 8, 17.05, 8.4]]),
    ...ledge(SECOND, 12.8, 11.8, 35.2, 16.2, [[12.95, 11.6, 17.05, 12], [30.95, 16, 35.05, 16.4], [21, 16, 25.4, 16.4]]),
    ...ledge(THIRD, 10.8, 19.8, 35.2, 24.2, [[30.95, 19.6, 35.05, 20], [21, 19.6, 25.4, 20], [10.95, 24, 15.05, 24.4], [21.6, 24, 25.6, 24.4]]),
    ...ledge(LOW, 10.6, 27.8, 15.4, 32.4, [[10.95, 27.6, 15.05, 28], [10.4, 28.2, 10.8, 31.2]]),
    ...FALLS.flatMap((s) => [extend(s), ...rampWalls(s)]),
    ...bank(flat(14, 12.8, 16.2), 1, -1, mitre(LANE14), "nest", SECOND),
    ...bank(flat(14, 35.2, 11.8), -1, 1, mitre(LANE14), "nest", SECOND),
    ...bank(flat(14, 35.2, 24.2), -1, -1, mitre(LANE14), "nest", THIRD),
    ...bank(flat(14, 10.8, 19.8), 1, 1, mitre(LANE14), "nest", THIRD),
    { kind: "tradewind", way: WAY, ring: RING14, ringRadius: 0.25, ledges: [[...flat(14, 17, 11.8), ...flat(14, 31, 16.2)], [...flat(14, 15, 19.8), ...flat(14, 31, 24.2)]] as [number, number, number, number][], vane: spot(14, 29, 12.4, SECOND), sock: spot(14, 13.6, 3.2, TOP) },
    { kind: "post", at: spot(14, 29, 12.4, SECOND), radius: 0.2, height: 2, style: "bumper", hidden: true },
    { kind: "isleset", set: "cliffs", at: spot(14, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 15. The Glow

const SHELF = 1;
const NIGHT = "#5a6ca8";
const GLOW = "#93a4e6";
const JELLIES: Vec2[] = [[10.4, 14], [12.4, 21.6], [19.2, 21.8]];

const theGlow: HoleDef = {
  id: "island-15",
  course: "island",
  number: 15,
  name: "The Glow",
  par: 5,
  tee: spot(15, 5, 4, SHELF),
  cup: spot(15, 17, 15.6, SHELF),
  teeAim: spot(15, 5.6, 14, SHELF),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(15, 5.2, 26.6, SHELF), spot(15, 26.4, 27, SHELF), spot(15, 26.8, 6.6, SHELF), spot(15, 17.6, 6.2, SHELF), spot(15, 17, 12, SHELF)],
  parSign: { at: spot(15, 1, 8, -0.6), rotation: 2.4 },
  fixedPowerups: [{ at: spot(15, 5.9, 7.2, SHELF), kind: "lightning", keep: true }],
  powerups: [spot(15, 16, 27, SHELF), spot(15, 27, 16, SHELF)],
  pits: [place(15, [[7.2, 8.2], [24.8, 8.2], [24.8, 24.8], [7.2, 24.8]])],
  shortcutHint: "Pick up the Lightning, set it off, and roll off the ledge on to the first jellyfish as it drifts by. Not flat out, or you go straight through it. The charge wakes it up, and it bounces the ball to the next, and so on round the pool to the island.",
  pieces: [
    // No rail on the pool side.
    ...lane(15, [[5, 2], [5, 27], [27, 27], [27, 6], [15, 6]], 4.2, { surface: "ledge", look: "reef", y: SHELF, rock: NIGHT, color: GLOW, gaps: [[7, 8.2, 7.2, 24.8], [7.2, 24.8, 24.8, 25], [24.8, 8.2, 25, 24.8], [15.2, 8, 24.8, 8.2]] }),
    as(polyFloor(place(15, [[16.1, 8.05], [17.9, 8.05], [17.9, 13], [19.2, 14], [19.7, 15.6], [19.2, 17.2], [17.9, 18.2], [16.1, 18.2], [14.8, 17.2], [14.3, 15.6], [14.8, 14], [16.1, 13]]), SHELF), "ledge", { rock: NIGHT, color: GLOW }),
    { kind: "jellies", at: JELLIES.map(([x, z]) => spot(15, x, z, 0.55)), radius: 0.32, drift: 2.2, period: 4.5, max: 17, pool: [...flat(15, 7.1, 8.1), ...flat(15, 24.9, 24.9)] as [number, number, number, number] },
    { kind: "isleset", set: "grotto", at: spot(15, 0, 0) },
  ],
};

export const CLIFF_HOLES: HoleDef[] = [tharSheBlows, tradeWinds, theGlow];
