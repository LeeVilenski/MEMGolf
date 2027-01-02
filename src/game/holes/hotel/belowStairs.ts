// Holes 1 to 3: the yard, the laundry and the kitchens. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import { extend, ramp, rampWalls, walls } from "../build";
import type { HoleDef, Vec2 } from "../types";
import { OFF, VAN, across, atZ, bank, box, buffer, flat, lay, oblong, offZ, place, spot, thing } from "./plan";

// ------------------------------------------------------------------ 1. Tradesman's Entrance

const TEE1: Vec2 = [3, 16.5];
const CUP1: Vec2 = [8, 2.7];
/** The kerb: where the pad on it is, and where to hit it. */
const KERB = 19.75;
const OFF1 = offZ(TEE1, CUP1, KERB - OFF);
/** The loading bay runs straight from there to the cup, this far either side of the line. */
const BAY = 0.8;
const bay = (z: number, side: number): Vec2 => [atZ(OFF1, CUP1, z) + side * BAY, z];
/** Where the shutter comes down. */
const DOOR1 = 13;

const tradesmansEntrance: HoleDef = {
  id: "hotel-1",
  course: "hotel",
  number: 1,
  stars: 10,
  name: "Tradesman's Entrance",
  catches: 1.7,
  // The cobbles go up and over, three times: off the tee, past the porter, and round the crates.
  contours: { y: 0, shapes: [terrace(flat(1, 12, 13), flat(1, 13.5, 21), 0.6, [3.7, 0, 3.7, 0]), terrace(flat(1, 16.5, 9.6), flat(1, 24, 11), 0.6, [0, 3.5, 0, 3.5]), terrace(flat(1, 14.6, 0), flat(1, 15.4, 7), 0.4, [2.2, 0, 2.2, 0])] },
  par: 3,
  tee: spot(1, ...TEE1),
  cup: spot(1, ...CUP1),
  teeAim: spot(1, 14, 17.6),
  noScenery: true,
  wallStyle: "kerb",
  inSight: [spot(1, ...CUP1), spot(1, atZ(OFF1, CUP1, DOOR1), DOOR1)],
  flyover: [spot(1, 20.25, 17.25), spot(1, 20.25, 3.5)],
  parSign: { at: spot(1, -0.6, 13.2, -0.07), rotation: 0.5 },
  powerups: [spot(1, 21.4, 9), spot(1, 15.4, 18.6)],
  pits: [],
  shortcutHint: "Off the padded kerb and up the loading bay, under the shutter. It's only up for a moment, a second after the van's third beep. Firm enough to get there, and no firmer: a hard one runs over the cup.",
  pieces: [
    lay(1, [[1, 20], [23, 20], [23, 1], [1, 1], [1, 6], [17.5, 6], [17.5, 14.5], [1, 14.5]], "setts"),
    { ...lay(1, [bay(6, -1), bay(6, 1), bay(14.5, 1), bay(14.5, -1)], "dock"), risky: true },
    ...walls(place(1, [bay(6, -1), [1, 6], [1, 1], [23, 1], [23, 20], [1, 20], [1, 14.5], bay(14.5, -1)]), { closed: true }),
    ...walls(place(1, [bay(6, 1), [17.5, 6], [17.5, 14.5], bay(14.5, 1)]), { closed: true }),
    ...bank(1, [23, 20], -1, -1, 2.75, 2.75, "sacks"),
    ...bank(1, [23, 1], -1, 1, 2.75, 2.5, "parcels"),
    ...buffer(1, [OFF1[0] - 1.1, KERB], [OFF1[0] + 1.1, KERB]),
    { kind: "baydoor", from: flat(1, ...bay(DOOR1, -1)), to: flat(1, ...bay(DOOR1, 1)), period: VAN, open: 0.6, van: spot(1, 12.4, 10.2) },
    // (So that nobody can go straight in at the bay off the tee.)
    { kind: "wall", from: flat(1, ...bay(14.5, -1)), to: flat(1, ...bay(16.05, -1)), y: 0, height: 0.35, thickness: 0.3, style: "kerb" },
    // In the way of going round it all in one.
    ...across(1, [11.6, 1.4], [11.6, 4.1], "crates"),
    ...thing(1, "bins", 12.5, 15.5, 0.62, 1.2),
    ...thing(1, "porter", 18.4, 10.5, 0.45, 1.8, Math.PI / 2),
    { kind: "pest", item: "saucer", at: spot(1, 1.17, 2.6), facing: [1, 0], does: "purred" },
  ],
};

// ------------------------------------------------------------------ 2. Hot Wash

const TEE2: Vec2 = [4, 19.5];
const CUP2: Vec2 = [19.2, 3.5];
const DRYER = { x1: 12.1, x2: 13.9, z: 17, in: [13, 17] as Vec2 };
/** The machines stand in the middle of the room: go round them either way. */
const ISLAND = { x1: 8.5, x2: 17.5, z1: 6 };
const SKIRT = 21.75;
const OFF2 = offZ(TEE2, DRYER.in, SKIRT - OFF);

const hotWash: HoleDef = {
  id: "hotel-2",
  course: "hotel",
  number: 2,
  stars: 20,
  name: "Hot Wash",
  catches: 2,
  // The floor's come up with the damp. Whichever way round, there are two of them.
  contours: { y: 0, shapes: [hill(flat(2, 4.6, 14.2), [5, 2.4], 0.5), hill(flat(2, 7.6, 3.4), [3, 3.6], 0.55), hill(flat(2, 20.8, 14.8), [3.6, 2.6], 0.5), hill(flat(2, 20.4, 8.6), [2.9, 2.4], 0.4)] },
  par: 3,
  tee: spot(2, ...TEE2),
  cup: spot(2, ...CUP2),
  teeAim: spot(2, 14, 19.4),
  noScenery: true,
  wallStyle: "tiles",
  inSight: [spot(2, 13, 17)],
  flyover: [spot(2, 4.75, 14), spot(2, 4.75, 3.6), spot(2, 12, 3.4)],
  parSign: { at: spot(2, -0.4, 16.2, -0.07), rotation: 0.5 },
  powerups: [spot(2, 22.6, 14), spot(2, 7.4, 2.2)],
  pits: [],
  shortcutHint: "Off the padded skirting and in at the tumble dryer's door for its last second. It ticks three times, then pings: putt on the second tick. On the ping it's thrown out of the back at the cup, about as fast as it went in. Go early and it comes out dizzy, by the front.",
  pieces: [
    lay(2, [[13, 1], [1, 1], [1, 22], [13, 22], [13, 17], [ISLAND.x1, 17], [ISLAND.x1, ISLAND.z1], [13, ISLAND.z1]], "washroom"),
    lay(2, [[13, 1], [24, 1], [24, 22], [13, 22], [13, 17], [ISLAND.x2, 17], [ISLAND.x2, ISLAND.z1], [13, ISLAND.z1]], "washroom"),
    { ...lay(2, box(DRYER.x1, 14.9, DRYER.x2, 17), "drum"), risky: true },
    ...walls(place(2, box(1, 1, 24, 22)), { closed: true }),
    ...walls(place(2, [[DRYER.x1, 17], [ISLAND.x1, 17], [ISLAND.x1, ISLAND.z1], [ISLAND.x2, ISLAND.z1], [ISLAND.x2, 17], [DRYER.x2, 17]])),
    ...walls(place(2, [[DRYER.x1, 17], [DRYER.x1, 14.9], [DRYER.x2, 14.9], [DRYER.x2, 17]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...buffer(2, [OFF2[0] - 1.1, SKIRT], [OFF2[0] + 1.1, SKIRT]),
    { kind: "dryer", body: oblong(2, [9.2, 6.9, 16.8, 16.4]), door: { z: 17 + 1, x1: DRYER.x1 + 31, x2: DRYER.x2 + 31 }, out: flat(2, 12.6, 5.5), period: 8, last: [0, 1.2] },
    ...thing(2, "basket", 20.4, 18.4, 0.6, 1.2),
    ...thing(2, "pillows", 22.4, 6.6, 0.62, 1),
    ...thing(2, "washtub", 2.6, 6.8, 0.8, 1),
    // Washing going across on a line, on either side.
    { kind: "parade", who: "sheets", path: [flat(2, 1.1, 11), flat(2, 8.4, 11)], speed: 1.3, at: [0, 3.65], r: 0.05, half: 1.05 },
    { kind: "parade", who: "sheets", path: [flat(2, 23.9, 11.6), flat(2, 17.6, 11.6)], speed: 1.1, at: [0, 3.15], r: 0.05, half: 0.95 },
    { kind: "suds", over: oblong(2, [9, 1.2, 23, 5.8]) },
    { kind: "pest", item: "powder", at: spot(2, 1.17, 4.7), facing: [1, 0], does: "soaped" },
  ],
};

// ------------------------------------------------------------------ 3. The Dumb Waiter

const TEE3: Vec2 = [6.2, 2.7];
const CUP3: Vec2 = [13, 6.5];
/** How high up the pass is. */
const PASS = 1.5;
/** The nook the plates are in: straight ahead of the tee, beside the way round. */
const NOOK = { x1: 6, x2: 8.4, z: 7.8 };
const PLATES = { z1: 10.4, z2: 15.2 };
const slope3 = ramp(spot(3, 20.25, 17.5), spot(3, 20.25, 9.5, PASS), 5.5);

const dumbWaiter: HoleDef = {
  id: "hotel-3",
  course: "hotel",
  number: 3,
  stars: 30,
  name: "The Dumb Waiter",
  catches: 1.8,
  contours: { y: 0, shapes: [hill(flat(3, 2.9, 11), [3, 4.5], 0.6), terrace(flat(3, 10.6, 16.6), flat(3, 12.6, 24), 0.6, [3.6, 0, 3.6, 0])] },
  par: 4,
  tee: spot(3, ...TEE3),
  cup: spot(3, ...CUP3, PASS),
  teeAim: spot(3, 3.5, 14),
  noScenery: true,
  wallStyle: "tiles",
  inSight: [spot(3, 7.2, 11.2), spot(3, 7.2, 14.4)],
  flyover: [spot(3, 3.5, 20.25), spot(3, 20.25, 20.25), spot(3, 20.25, 6.5, PASS)],
  parSign: { at: spot(3, -1.1, 4.6, -0.07), rotation: 2.75 },
  powerups: [spot(3, 14.6, 21.8), spot(3, 1.9, 15.4)],
  pits: [],
  shortcutHint: "No banks and no hurry: it's all in the weight. Roll it straight at the three plates and let it stop on the middle one, the fish, without touching the sides. The dumb waiter hoists whatever stops on it, and the fish goes up to the pass and is tipped out at the cup. The nearer the middle of the plate, the straighter it comes out. Soup and pudding get sent back.",
  pieces: [
    lay(3, [[1, 1], [NOOK.x2, 1], [NOOK.x2, NOOK.z], [NOOK.x1, NOOK.z], [6, 17.5], [23, 17.5], [23, 23], [1, 23]], "quarry"),
    { ...lay(3, box(NOOK.x1, NOOK.z, NOOK.x2, PLATES.z2 + 0.3), "drum"), risky: true },
    lay(3, box(9, 3.5, 23, 9.5), "pass", PASS),
    { ...extend(slope3), cover: "wood", sided: true },
    ...walls(place(3, [[NOOK.x1, NOOK.z], [6, 17.5], [17.5, 17.5]])),
    ...walls(place(3, [[23, 17.5], [23, 23], [1, 23], [1, 1], [NOOK.x2, 1], [NOOK.x2, PLATES.z2 + 0.3], [NOOK.x1, PLATES.z2 + 0.3]])),
    ...rampWalls(slope3),
    ...walls(place(3, [[23, 9.5], [23, 3.5], [9, 3.5], [9, 9.5], [17.5, 9.5]]), { y: PASS }),
    ...bank(3, [1, 23], 1, -1, 2.5, 2.75, "veg"),
    ...bank(3, [23, 23], -1, -1, 2.75, 2.75, "pans"),
    ...bank(3, [23, 3.5], -1, 1, 2.75, 3, "pans", PASS),
    { kind: "dumbwaiter", over: oblong(3, [NOOK.x1, PLATES.z1, NOOK.x2, PLATES.z2]), top: spot(3, 9.75, 7.9, PASS), board: spot(3, 7.2, 16.4, 2.3), facing: Math.PI },
    ...across(3, [16.6, 5.4], [16.6, 9.05], "mills", PASS),
    ...thing(3, "stockpot", 11, 18.7, 0.75, 1.2),
    { kind: "pest", item: "bell", at: spot(3, 9.17, 5, PASS), facing: [1, 0], does: "shouted" },
  ],
};

export const BELOW_STAIRS: HoleDef[] = [tradesmansEntrance, hotWash, dumbWaiter];
