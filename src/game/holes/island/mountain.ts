// Holes 16 to 18: up the volcano in the dark, and back down to the beach
// before it goes. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, StripPiece, Vec2, Vec3 } from "../types";
import { arcPoints, extend, polyFloor, rampWalls, walls } from "../build";
import { hill } from "../contours";
import { flat, lane, place, rails, spot, bank, mitre } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...extra });
const ROCK = "#86697a";

// ------------------------------------------------------------------ 16. Burning Bridges

const HIGH = 5;
/** Down the middle of the log once it's down: in at the side branch, and out by the cup. */
const LOG: Vec2[] = [[21.2, 22.8], [20.7, 6.4]];
/** Each rope's stake: one at the bend, the other further on, on the far side. */
const STAKES: Vec2[] = [[5, 23.2], [13, 22]];
const POSTS16: Vec2[] = [[28.5, 23.2], [31.5, 23.2], [28.5, 14.8], [31.5, 14.8]];

const burningBridges: HoleDef = {
  id: "island-16",
  course: "island",
  number: 16,
  name: "Burning Bridges",
  par: 6,
  tee: spot(16, 4, 35, HIGH),
  cup: spot(16, 20.8, 4.4, HIGH),
  teeAim: spot(16, 4, 25, HIGH),
  noScenery: true,
  wallStyle: "stone",
  lostBelow: HIGH - 0.6,
  flyover: [spot(16, 4.6, 24.4, HIGH), spot(16, 29.4, 23.8, HIGH), spot(16, 29.8, 14.4, HIGH), spot(16, 6.4, 13.6, HIGH), spot(16, 6.4, 4.8, HIGH), spot(16, 17, 4.4, HIGH)],
  parSign: { at: spot(16, 8, 31, HIGH - 1), rotation: -0.3 },
  fixedPowerups: [{ at: spot(16, 4.6, 31, HIGH), kind: "fire", keep: true }],
  powerups: [spot(16, 22, 24, HIGH), spot(16, 18, 14, HIGH), spot(16, 6, 9.4, HIGH)],
  shortcutHint: "Two ropes hold that log up. Light the Fire before the corner, come off the bank past the first stake and glance off the wall by the second. The log comes down across both cracks, and the ball has to roll in at the hollow branch. Too fast, and it isn't down yet.",
  pieces: [
    ...lane(16, [[4, 36.6], [4, 24], [32.6, 24]], 4.6, { surface: "basalt", look: "lava", y: HIGH, rock: ROCK, gaps: [[28.8, 21.5, 31.2, 21.9], [10, 26.1, 14, 26.5]] }),
    ...lane(16, [[32.6, 14], [6, 14], [6, 4.4], [23, 4.4]], 4.6, { surface: "basalt", look: "lava", y: HIGH, rock: ROCK, gaps: [[28.8, 16.1, 31.2, 16.5], [14, 11.5, 24, 11.9], [19.8, 6.5, 21.6, 6.9]] }),
    { kind: "strip", from: spot(16, 30, 22, HIGH), to: spot(16, 30, 16, HIGH), width: 2.2, style: "hidden", hidden: true },
    ...POSTS16.map(([x, z]) => ({ kind: "post" as const, at: spot(16, x, z, HIGH), radius: 0.2, height: 1.4, style: "bumper" as const, hidden: true })),
    { kind: "logbridge", stakes: STAKES.map(([x, z]) => spot(16, x, z, HIGH)), mouth: spot(16, 20, 22.8, HIGH), way: LOG.map(([x, z]) => spot(16, x, z, HIGH)), rope: { from: spot(16, 30, 21.7, HIGH), to: spot(16, 30, 16.3, HIGH), width: 2.2 } },
    { kind: "isleset", set: "gorge", at: spot(16, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 17. The Giants' Dominoes

const SHORE = 1;
const ROAD: Vec2[] = [[34, 32.2], [34, 31.5], [34, 28.6], [33.7, 25.6], [33.2, 22.7], [32.4, 19.8], [31.3, 17], [30.1, 14.2], [28.9, 11.5], [27.8, 8.7], [27.2, 6], [27.1, 5.2]];

const giantsDominoes: HoleDef = {
  id: "island-17",
  course: "island",
  number: 17,
  name: "The Giants' Dominoes",
  // A saddle: a hump before the cup and another behind it, with a hollow on the way.
  contours: {
    y: SHORE,
    shapes: [
      hill(flat(17, 23.4, 3.2), [2, 1.8], 0.3),
      hill(flat(17, 28.9, 2.8), [1.6, 1.6], 0.24),
      hill(flat(17, 19.6, 4.6), [1.7, 1.6], -0.21),
    ],
  },
  par: 6,
  tee: spot(17, 34, 35.2, SHORE),
  cup: spot(17, 26.4, 3.8, SHORE),
  teeAim: spot(17, 34, 28, SHORE),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(17, 7, 33.6, SHORE), spot(17, 6, 23, SHORE), spot(17, 14, 22, SHORE), spot(17, 14.4, 13, SHORE), spot(17, 5.4, 12.2, SHORE), spot(17, 5.4, 4.4, SHORE), spot(17, 22, 4, SHORE)],
  parSign: { at: spot(17, 30, 38, 0), rotation: 0.3 },
  powerups: [spot(17, 20, 34, SHORE), spot(17, 6, 28, SHORE), spot(17, 9, 12.6, SHORE)],
  pits: [place(17, [[17, 6.6], [37.4, 6.6], [37.4, 31.4], [17, 31.4]]), place(17, [[7.4, 6.4], [12, 6.4], [12, 10.2], [7.4, 10.2]])],
  shortcutHint: "Hit the first stone hard enough to tip it, and they go down one after another right across the lake and make a road. Follow them over: too hard and you catch up with one that's still standing, too soft and they sink behind you.",
  pieces: [
    ...lane(17, [[37, 34], [6, 34], [6, 22.6], [14.4, 22.6], [14.4, 12.6], [5, 12.6], [5, 4], [29.6, 4]], 4.6, { surface: "basalt", look: "lava", y: SHORE, rock: ROCK, gaps: [[33, 31.5, 35, 31.9], [26.1, 6.1, 28.2, 6.5], [7.6, 10.1, 11.8, 10.5], [7.6, 6.1, 11.8, 6.5]] }),
    // The crust over the corner: thin, but it's quick.
    as(polyFloor(place(17, [[7.4, 6.28], [12, 6.28], [12, 10.32], [7.4, 10.32]]), SHORE), "crust", { rock: "#ff6a1f" }),
    ...walls(place(17, [[12, 6.5], [12, 10.1]]), { y: SHORE }),
    { kind: "path", points: ROAD.map(([x, z]) => spot(17, x, z, SHORE)), width: 2, lip: 0.12, slick: true, style: "rock", invisible: true },
    { kind: "dominoes", way: ROAD.slice(1, -1).map(([x, z]) => spot(17, x, z, SHORE)), count: 9, min: 7.2, lava: [...flat(17, 17, 6.4), ...flat(17, 37.4, 31.6)] as [number, number, number, number], crust: [...flat(17, 7.4, 6.4), ...flat(17, 12, 10.2)] as [number, number, number, number], spare: spot(17, 16.2, 19.6, SHORE), across: [flat(17, 13.1, 0)[0], flat(17, 16.7, 0)[0], flat(17, 0, 17)[1]] },
    // (Right where the road comes in, so nobody rolls straight up to the cup off it.)
    { kind: "post", at: spot(17, 26.4, 4.5, SHORE), radius: 0.16, height: 0.7, style: "bumper" },
    { kind: "post", at: spot(17, 16.2, 19.6, SHORE), radius: 0.4, height: 1.6, style: "bumper", hidden: true },
    { kind: "isleset", set: "lake", at: spot(17, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 18. Last Boat Out

const MOUTH: Vec2 = [24, 11];
const [CREST, UPPER, LOWER, BEACH] = [6.5, 4.6, 2.6, 0.5];
/** How deep the crater is. */
const DEEP = 1.7;
/** How far out the funnel starts: flat outside that, and plenty of room to go by. */
const FUNNEL = 5.6;
const round = (r: number, a0: number, a1: number, n = 40): Vec2[] => arcPoints(MOUTH[0], MOUTH[1], r, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180, n);
const OUT18: StripPiece = { kind: "strip", from: spot(18, 24, 21.4, CREST), to: spot(18, 24, 25.2, UPPER), width: 4.4, style: "plank" };
const DOWN18: StripPiece = { kind: "strip", from: spot(18, 5, 30.4, UPPER), to: spot(18, 5, 36, LOWER), width: 4.4, style: "plank" };
const LAST18: StripPiece = { kind: "strip", from: spot(18, 10.4, 41, LOWER), to: spot(18, 17.4, 41, BEACH), width: 4.4, style: "plank" };
export const RAFT: Vec3 = spot(18, 23.4, 41.4, BEACH);

/** The stone slide from the terrace to the raft. */
const SLIDE: Vec3[] = ([[13.2, 29.8, UPPER], [13.2, 30.5, UPPER], [13.2, 31.2, UPPER], [13.5, 33, 3.8], [14.6, 34.8, 2.5], [16.4, 36.4, 1.3], [18, 37.4, 0.62], [19, 38, BEACH], [19.9, 38.8, BEACH], [20.6, 39.5, BEACH]] as [number, number, number][]).map(([x, z, y]) => spot(18, x, z, y));

const lastBoatOut: HoleDef = {
  id: "island-18",
  course: "island",
  number: 18,
  name: "Last Boat Out",
  par: 4,
  tee: spot(18, 32.5, 12.4, CREST),
  cup: spot(18, 23.8, 41.2, BEACH),
  teeAim: spot(18, 31.5, 17, CREST),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(18, 30.6, 17.2, CREST), spot(18, 24.2, 19.6, CREST), spot(18, 23.4, 27.4, UPPER), spot(18, 5.4, 28, UPPER), spot(18, 5.4, 40.4, LOWER), spot(18, 20, 41, BEACH)],
  parSign: { at: spot(18, 36.4, 8, CREST - 1), rotation: -0.4 },
  powerups: [spot(18, 15.4, 11, CREST), spot(18, 14, 27.6, UPPER), spot(18, 5, 38.4, LOWER)],
  shortcutHint: "Go in, along the side, and keep it circling. Every lap stirs the mountain up. Enough of them before the ball drops in the middle, and it blows, and throws the ball right over the island to the raft.",
  pieces: [
    as(polyFloor(place(18, round(10.4, 0, 351, 39)), CREST - DEEP), "basalt", { rock: ROCK, roll: 0.3, camber: { crown: 0, left: 0, right: 0, bowl: { at: flat(18, ...MOUTH), radius: FUNNEL, rise: DEEP } } }),
    ...walls(place(18, round(10.4, 102.4, 437.6, 34)), { y: CREST }),
    extend(OUT18, 0.5),
    ...rampWalls(OUT18),
    as(polyFloor(place(18, [[2.8, 25.2], [26.2, 25.2], [26.2, 30.4], [2.8, 30.4]]), UPPER), "basalt", { rock: ROCK }),
    ...rails(18, [[2.8, 25.2], [26.2, 25.2], [26.2, 30.4], [2.8, 30.4]], [[21.95, 25, 26.05, 25.4], [2.95, 30.2, 7.05, 30.6], [12, 30.2, 17, 30.6]], UPPER),
    ...bank(flat(18, 26.2, 30.4), -1, -1, 4.3, "lava", UPPER),
    { kind: "wall", from: flat(18, 26.24, 24), to: flat(18, 26.24, 26), y: UPPER, height: 1.2 },
    ...bank(flat(18, 2.8, 25.2), 1, 1, 4.6, "lava", UPPER),
    extend(DOWN18),
    ...rampWalls(DOWN18),
    as(polyFloor(place(18, [[2.8, 36], [7.2, 36], [7.2, 38.8], [10.4, 38.8], [10.4, 43.2], [2.8, 43.2]]), LOWER), "basalt", { rock: ROCK }),
    ...rails(18, [[2.8, 36], [7.2, 36], [7.2, 38.8], [10.4, 38.8], [10.4, 43.2], [2.8, 43.2]], [[2.95, 35.8, 7.05, 36.2], [10.2, 38.95, 10.6, 43.05]], LOWER),
    ...bank(flat(18, 2.8, 43.2), 1, -1, mitre(4.4), "lava", LOWER),
    extend(LAST18),
    ...rampWalls(LAST18),
    as(polyFloor(place(18, [[17.4, 38.8], [27, 38.8], [27, 43.6], [17.4, 43.6]]), BEACH), "deck", { rock: "#8a5a34" }),
    ...rails(18, [[17.4, 38.8], [27, 38.8], [27, 43.6], [17.4, 43.6]], [[17.2, 38.95, 17.6, 43.05], [18.2, 38.6, 21, 39]], BEACH),
    // Straight down over the lava to the raft, if you can thread it.
    { kind: "path", points: SLIDE, width: 1.7, lip: 0.3, style: "rock" },
    { kind: "crater", at: spot(18, ...MOUTH, CREST), radius: FUNNEL, throat: 1.35, vents: [spot(18, 16, 29.2, UPPER), spot(18, 8.6, 40, LOWER)] },
    { kind: "isleset", set: "crater", at: spot(18, 0, 0) },
  ],
};

export const MOUNTAIN_HOLES: HoleDef[] = [burningBridges, giantsDominoes, lastBoatOut];
