// Holes 7 to 9: the camp somebody left in the jungle, the python's thicket and
// the river. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, StripPiece, Vec2, WallPiece } from "../types";
import { extend, polyFloor, rampWalls, walls } from "../build";
import { bank, flat, mitre, place, spot } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...extra });
const hidden = (from: Vec2, to: Vec2, y: number, height: number, thickness: number): WallPiece => ({ kind: "wall", from, to, y, height, thickness, hidden: true });

// ------------------------------------------------------------------ 7. Monkey Business

const LANE7 = 4.4;
/** Half way up, and the treehouse. */
const STAGE = 2;
const HOUSE = 3.4;
const TRAIL7: Vec2[] = [[1.8, 25], [1.8, 10.8], [19.2, 10.8], [19.2, 18.8], [23.2, 18.8], [23.2, 17], [27.6, 17], [27.6, 23.2], [14.8, 23.2], [14.8, 15.2], [6.2, 15.2], [6.2, 25]];
/** The gap in the ferns. */
const CUT7: Vec2[] = [[19.2, 15.1], [23.2, 17.05], [23.2, 18.75], [19.2, 16.8]];
const PLATFORM: Vec2[] = [[18, 5], [18, 9.4], [16.6, 10.4], [12.6, 10.4], [11.2, 9.2], [11.2, 5.2], [12.6, 4], [16.6, 4]];
const up: StripPiece = { kind: "strip", from: spot(7, 25.4, 17, 0), to: spot(7, 25.4, 9.4, STAGE), width: LANE7, style: "plank" };
const over: StripPiece = { kind: "strip", from: spot(7, 23.2, 7.2, STAGE), to: spot(7, 18, 7.2, HOUSE), width: LANE7, style: "plank" };
const PALM7: Vec2 = [2.6, 13.9];

const monkeyBusiness: HoleDef = {
  id: "island-7",
  course: "island",
  number: 7,
  name: "Monkey Business",
  catches: 0,
  par: 4,
  tee: spot(7, 4, 23.4),
  cup: spot(7, 13.2, 7.2, HOUSE),
  teeAim: spot(7, 3.9, 14),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [spot(7, 4.2, 14), spot(7, 16, 13), spot(7, 17.2, 20), spot(7, 25, 20.6), spot(7, 25.4, 8, STAGE), spot(7, 19, 7.2, HOUSE)],
  parSign: { at: spot(7, 0.4, 19.6, -1.2), rotation: 0.5 },
  shortcutHint: "Give the leaning palm a good knock and come off it on to the low end of the see-saw. Down comes a coconut on the other end, and up goes the ball to the treehouse. You only get the one coconut.",
  pieces: [
    as(polyFloor(place(7, TRAIL7)), "trail"),
    as(polyFloor(place(7, CUT7)), "trail"),
    ...walls(place(7, [[6.2, 25], [1.8, 25], [1.8, 10.8], [19.2, 10.8], [19.2, 15.05]])),
    ...walls(place(7, [[19.2, 16.85], [19.2, 18.8], [23.2, 18.8]])),
    ...walls(place(7, [[27.6, 17], [27.6, 23.2], [14.8, 23.2], [14.8, 15.2], [6.2, 15.2], [6.2, 25]])),
    ...bank(flat(7, 1.8, 10.8), 1, 1, mitre(LANE7), "ferns"),
    ...bank(flat(7, 19.2, 10.8), -1, 1, mitre(LANE7), "driftwood"),
    ...bank(flat(7, 14.8, 23.2), 1, -1, mitre(LANE7), "ferns"),
    ...bank(flat(7, 27.6, 23.2), -1, -1, mitre(LANE7), "driftwood"),
    // Up the ramps.
    extend(up),
    extend(over),
    ...rampWalls(up),
    ...rampWalls(over),
    as(polyFloor(place(7, [[23.2, 5], [27.6, 5], [27.6, 9.4], [23.2, 9.4]]), STAGE), "deck", { thickness: 0.2 }),
    ...walls(place(7, [[27.6, 9.4], [27.6, 5], [23.2, 5]]), { y: STAGE }),
    ...bank(flat(7, 27.6, 5), -1, 1, mitre(LANE7), "ferns", STAGE),
    as(polyFloor(place(7, PLATFORM), HOUSE), "deck", { thickness: 0.2 }),
    ...walls(place(7, [PLATFORM[1], ...PLATFORM.slice(2), PLATFORM[0]]), { y: HOUSE }),
    { kind: "isleprop", item: "treehouse", at: spot(7, 14.6, 7.2, HOUSE) },
    { kind: "post", at: spot(7, ...PALM7), radius: 0.8, height: 2, style: "bumper", hidden: true },
    // (The see-saw's plank: it's a little ramp, till something lands on the end of it.)
    { kind: "strip", from: spot(7, 8.1, 14.25), to: spot(7, 11.9, 14.25, 0.36), width: 1.4, style: "hidden", hidden: true },
    { kind: "seesaw", palm: spot(7, ...PALM7), low: spot(7, 8.5, 14.25), high: spot(7, 11.5, 14.25), min: 8, fall: 1 },
    { kind: "bananas", at: spot(7, 21, 22.7), radius: 0.34, bends: [spot(7, 4, 23), spot(7, 4.4, 13), spot(7, 16.8, 13.2), spot(7, 17.2, 20.8), spot(7, 25.2, 21)] },
    { kind: "post", at: spot(7, 21, 22.7), radius: 0.34, height: 2, style: "bumper", hidden: true },
    { kind: "isleprop", item: "ferns", at: spot(7, 20.6, 14.2) },
    { kind: "isleprop", item: "ferns", at: spot(7, 21.6, 17.9), rotation: 2 },
  ],
};

// ------------------------------------------------------------------ 8. Let Sleeping Snakes Lie

const LANE8 = 4.6;
const PATH8: Vec2[] = [
  [23.3, 24.5], [23.3, 16.3], [15.9, 16.3], [15.9, 23.3], [1.7, 23.3], [1.7, 3.7], [15.5, 3.7], [15.5, 8.3], [6.3, 8.3], [6.3, 18.7], [11.3, 18.7], [11.3, 11.7],
  [23.45, 11.7], [23.45, 10.9], [24.95, 10.9], [24.95, 11.7], [27.9, 11.7], [27.9, 24.5],
];
/** Stalks on the path on the way to him: the row of four stands right across the straight line from the tee to his mouth, too close together for a ball. */
const BAMBOO: Vec2[] = [[24.35, 16.45], [24.7, 16.35], [25.05, 16.45], [25.4, 16.35], [24.1, 18.3], [22.2, 13.9], [13.2, 17], [8.6, 21.6], [3.4, 13.4]];

const sleepingSnakes: HoleDef = {
  id: "island-8",
  course: "island",
  number: 8,
  name: "Let Sleeping Snakes Lie",
  par: 4,
  tee: spot(8, 26, 22.4),
  cup: spot(8, 13.6, 6),
  teeAim: spot(8, 25.8, 13),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [spot(8, 25.4, 14.4), spot(8, 14.4, 13.6), spot(8, 13.4, 20.4), spot(8, 4.6, 20.8), spot(8, 4, 6.8)],
  parSign: { at: spot(8, 21.4, 21, -1.2), rotation: 0.4 },
  shortcutHint: "Come off the mossy log, which doesn't make a sound, and into his mouth while he's yawning, without touching any bamboo. You can watch the lump go all the way down him and out by the cup.",
  pieces: [
    as(polyFloor(place(8, PATH8)), "trail"),
    ...walls(place(8, [PATH8[14], [24.95, 11.7], [27.9, 11.7], [27.9, 24.5], ...PATH8.slice(0, 13), PATH8[13]])),
    hidden(flat(8, 23.3, 10.8), flat(8, 25.1, 10.8), 0, 1, 0.2),
    // (Small enough to leave his mouth clear.)
    ...bank(flat(8, 27.9, 11.7), -1, 1, 2.75, "ferns"),
    ...bank(flat(8, 11.3, 11.7), 1, 1, mitre(LANE8), "driftwood"),
    ...bank(flat(8, 15.9, 23.3), -1, -1, mitre(LANE8), "ferns"),
    ...bank(flat(8, 1.7, 23.3), 1, -1, mitre(LANE8), "driftwood"),
    ...bank(flat(8, 1.7, 3.7), 1, 1, mitre(LANE8), "ferns"),
    { ...hidden(flat(8, 27.68, 15.2), flat(8, 27.68, 19), 0, 0.5, 0.36), style: "shield" },
    { kind: "isleprop", item: "mossylog", at: spot(8, 27.68, 17.1), rotation: Math.PI / 2 },
    ...BAMBOO.map(([x, z]) => ({ kind: "post" as const, at: spot(8, x, z), radius: 0.13, height: 2, style: "bumper" as const, hidden: true })),
    { kind: "python", mouth: spot(8, 24.2, 11.55), width: 0.8, gentle: 6.5, body: place(8, [[24.2, 10.6], [24.6, 8.6], [23, 6.6], [20.8, 7.4], [19.4, 9.4], [17.6, 9.2], [16.9, 7], [16, 5.9], [14.9, 5.9]]), bamboo: place(8, BAMBOO), across: [flat(8, 18.6, 0)[0], flat(8, 0, 11.7)[1], flat(8, 0, 14.7)[1]] },
    { kind: "isleprop", item: "bamboo", at: spot(8, 19.6, 18.4), scale: 1 },
    { kind: "isleprop", item: "bamboo", at: spot(8, 8.8, 13.4), rotation: 1.4 },
    { kind: "isleprop", item: "ferns", at: spot(8, 20.4, 10.4), rotation: 1 },
  ],
};

// ------------------------------------------------------------------ 9. Go With the Flow

const LANE9 = 4.6;
const NEAR9: Vec2[] = [[20.1, 27], [20.1, 20.9], [1.7, 20.9], [1.7, 16.3], [24.7, 16.3], [24.7, 27]];
const FAR9: Vec2[] = [[1.7, 8.3], [1.7, 3.7], [27.4, 3.7], [27.4, 8.3]];

const goWithTheFlow: HoleDef = {
  id: "island-9",
  course: "island",
  number: 9,
  name: "Go With the Flow",
  catches: 1.3,
  par: 4,
  tee: spot(9, 22.8, 25),
  cup: spot(9, 24.6, 6),
  teeAim: spot(9, 21, 19),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [spot(9, 22, 19.6), spot(9, 5, 18.4), spot(9, 4, 7), spot(9, 14, 6)],
  parSign: { at: spot(9, 18, 23.4, -1.2), rotation: 0.4 },
  shortcutHint: "Putt into the river well upstream of the flag and let it bend the ball round. The stream along the far bank runs into a calm pool, and the pool turns the ball out to the cup. The leaves go where a ball would.",
  pieces: [
    as(polyFloor(place(9, NEAR9)), "mud"),
    as(polyFloor(place(9, [[-3, 16.3], [-3, 8.3], [33, 8.3], [33, 16.3]])), "riverbed"),
    as(polyFloor(place(9, FAR9)), "trail"),
    ...walls(place(9, [[1.7, 16.3], [1.7, 20.9], [20.1, 20.9], [20.1, 27], [24.7, 27], [24.7, 16.3]])),
    ...walls(place(9, FAR9)),
    ...bank(flat(9, 24.7, 16.3), -1, 1, mitre(LANE9), "driftwood"),
    ...bank(flat(9, 1.7, 20.9), 1, -1, mitre(LANE9), "ferns"),
    ...bank(flat(9, 1.7, 3.7), 1, 1, mitre(LANE9), "ferns"),
    // (Its edges are only raised out over the water: on the banks a ball can roll on to it from any side.)
    { kind: "path", points: [[4, 0, 17.2], [4, 0, 16.7], [4, 0, 16.2], [4, 0.24, 14.4], [4, 0.24, 12.3], [4, 0.24, 10.2], [4, 0, 8.4], [4, 0, 7.9], [4, 0, 7.4]].map(([x, y, z]) => spot(9, x, z, y)), width: 2, style: "plank" },
    ...[2.92, 5.08].map((x) => hidden(flat(9, x, 16.2), flat(9, x, 8.4), 0, 0.42, 0.12)),
    { kind: "isleprop", item: "fallenlog", at: spot(9, 4, 12.3) },
    { kind: "river", water: [...flat(9, -3, 8.3), ...flat(9, 33, 16.3)] as [number, number, number, number], pool: { at: flat(9, 22.4, 9.7), radius: 1.46 }, croc: flat(9, 30, 0)[0], across: flat(9, 14.5, 0)[0], bucket: spot(9, 10.4, 20.3) },
    { kind: "post", at: spot(9, 10.4, 20.3), radius: 0.34, height: 0.7, style: "bumper", hidden: true },
  ],
};

export const JUNGLE_HOLES: HoleDef[] = [monkeyBusiness, sleepingSnakes, goWithTheFlow];
