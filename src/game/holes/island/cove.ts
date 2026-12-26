// Holes 4 to 6: the old jetty, Smugglers' Cove, and the galleon stuck on the
// reef. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, StripPiece, Vec2, Vec3, WallPiece } from "../types";
import type { Landmark } from "../islandTypes";
import { polyFloor, sand, walls } from "../build";
import { bank, flat, mitre, place, spot } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...extra });
const hidden = (from: Vec2, to: Vec2, y: number, height: number, thickness: number, bounce?: number): WallPiece => ({ kind: "wall", from, to, y, height, thickness, hidden: true, ...(bounce === undefined ? {} : { bounce }) });

// ------------------------------------------------------------------ 4. Pelican Pier

/** How high the jetty stands, and its lanes. */
const PIER = 1.5;
const LANE4 = 3.8;
const JETTY: Vec2[] = [[1.1, 0.6], [4.9, 0.6], [4.9, 15.1], [12.6, 15.1], [12.6, 0.6], [16.4, 0.6], [16.4, 18.9], [1.1, 18.9]];
/** From the tee, through the gap in the rail and along the plank. */
const TEE4: Vec2 = [2.6, 2.6];
const LINE4: Vec2 = (() => {
  const d: Vec2 = [4.42 - TEE4[0], 18.9 - TEE4[1]];
  const l = Math.hypot(...d);
  return [d[0] / l, d[1] / l];
})();
const out4 = (z: number): Vec2 => [TEE4[0] + ((z - TEE4[1]) * LINE4[0]) / LINE4[1], z];
const CRATE = { at: out4(23.35), size: 1.05, floor: 0.35, side: 0.6 };
const rail = (a: Vec2, b: Vec2) => walls(place(4, [a, b]), { y: PIER });
const crateSide = (dx: number, dz: number): WallPiece => {
  const h = CRATE.size / 2 + 0.06;
  const [x, z] = CRATE.at;
  const a: Vec2 = dx ? [x + dx * h, z - h] : [x - h, z + dz * h];
  const b: Vec2 = dx ? [x + dx * h, z + h] : [x + h, z + dz * h];
  return hidden(flat(4, ...a), flat(4, ...b), CRATE.floor, CRATE.side, 0.12, 0.12);
};
/** A plank propped up at the gap in the inside rail: hit it hard enough and the ball clears the corner. */
const JUMP4: StripPiece = { kind: "strip", from: spot(4, 9.15, 16.6, PIER), to: spot(4, 10.12, 15.15, PIER + 0.3), width: 1, style: "plank", launch: true };

const pelicanPier: HoleDef = {
  id: "island-4",
  course: "island",
  number: 4,
  name: "Pelican Pier",
  catches: 0,
  par: 3,
  tee: spot(4, ...TEE4, PIER),
  cup: spot(4, 14.4, 2.8, PIER),
  teeAim: spot(4, 3, 16, PIER),
  noScenery: true,
  wallStyle: "driftwood",
  lostBelow: 0.05,
  flyover: [spot(4, 3, 15.8, PIER), spot(4, 5, 17.2, PIER), spot(4, 13, 17.2, PIER), spot(4, 14.6, 15, PIER)],
  parSign: { at: spot(4, 6.6, 1.4, -1.2), rotation: 0.4 },
  shortcutHint: "Roll out through the gap in the rail, along the narrow plank, and drop into the open fish crate just as the pelican dives. She takes the ball for a fish and lets go of it over the cup. Too early and the crate's tipped into the sea; too hard and you're over the top of it.",
  pieces: [
    as(polyFloor(place(4, JETTY), PIER), "deck", { thickness: 0.2 }),
    ...rail([4.9, 0.6], [1.1, 0.6]),
    ...rail([1.1, 0.6], [1.1, 7.6]),
    ...rail([1.1, 9.4], [1.1, 18.9]),
    ...rail([1.1, 18.9], [3.8, 18.9]),
    ...rail([5.05, 18.9], [16.4, 18.9]),
    ...rail([16.4, 18.9], [16.4, 0.6]),
    ...rail([16.4, 0.6], [12.6, 0.6]),
    ...rail([12.6, 0.6], [12.6, 9.2]),
    ...rail([12.6, 13.4], [12.6, 15.1]),
    ...rail([12.6, 15.1], [10.9, 15.1]),
    ...rail([9.3, 15.1], [4.9, 15.1]),
    ...rail([4.9, 15.1], [4.9, 0.6]),
    // (Just big enough to turn a ball played down the middle, and leave the way out to the plank clear.)
    ...bank(flat(4, 1.1, 18.9), 1, -1, 2.62, "nets", PIER),
    ...bank(flat(4, 16.4, 18.9), -1, -1, mitre(LANE4), "nets", PIER),
    { kind: "strip", from: spot(4, ...out4(18.6), PIER), to: spot(4, ...out4(22.5), PIER), width: 0.9, style: "board" },
    JUMP4,
    { kind: "floor", center: spot(4, ...CRATE.at, CRATE.floor), size: [CRATE.size, CRATE.size], surface: "deck", thickness: 0.1 },
    crateSide(0, -1),
    crateSide(0, 1),
    crateSide(-1, 0),
    crateSide(1, 0),
    { kind: "pelican", crate: spot(4, ...CRATE.at, CRATE.floor), size: CRATE.size, depth: CRATE.side, perch: spot(4, 9.4, 25.4, 2.3) },
    { kind: "looseboard", from: spot(4, 6.8, 17.9, PIER), to: spot(4, 9.8, 17.9, PIER), land: spot(4, 3, 9, PIER) },
    { kind: "looseboard", from: spot(4, 13.5, 8, PIER), to: spot(4, 13.5, 5, PIER), land: spot(4, 11, 17.2, PIER) },
    { kind: "isleprop", item: "jetty", at: spot(4, 0, 0, PIER), points: [[1.2, 1], [4.8, 1], [1.2, 6], [4.8, 6], [1.2, 11], [4.8, 11], [1.2, 16], [1.2, 18.7], [6.6, 18.7], [6.6, 15.2], [11, 18.7], [11, 15.2], [16.3, 18.7], [16.3, 13], [12.7, 13], [16.3, 8], [12.7, 8], [16.3, 1], [12.7, 1]] },
  ],
};

// ------------------------------------------------------------------ 5. X Marks the Spot

const LANE5 = 4.6;
const FIELD: [number, number, number, number] = [2, 8, 18, 23.2];
const DIGS: Vec2[] = [[2, 23.2], [2, 8], [12.9, 8], [18, 8], [18, 23.2]];
const LANES5: Vec2[] = [[12.9, 8], [12.9, 1.3], [29.3, 1.3], [29.3, 15.2], [24.7, 15.2], [24.7, 5.9], [17.5, 5.9], [17.5, 8]];
const MARKS: [Landmark, number, number][] = [["skull", 5.5, 5.5], ["palm", 16.8, 25.8], ["anchor", -0.6, 14.8], ["cannon", 21.2, 9], ["ribs", -0.4, 9.6], ["totem", 20.6, 20.4], ["keg", 2.5, 26]];
const pit = (x: number, z: number, r: number) => ({ ...sand(...flat(5, x, z), r, r * 0.92), depth: 0.085 });

const xMarks: HoleDef = {
  id: "island-5",
  course: "island",
  number: 5,
  name: "X Marks the Spot",
  par: 3,
  tee: spot(5, 4, 21.4),
  cup: spot(5, 27, 12.6),
  teeAim: spot(5, 13, 12),
  noScenery: true,
  wallStyle: "driftwood",
  flyover: [spot(5, 9, 16), spot(5, 15, 9), spot(5, 15.4, 4), spot(5, 26, 3.8)],
  parSign: { at: spot(5, 0.2, 20, -1.2), rotation: 0.5 },
  shortcutHint: "The map joins the landmarks up in pairs. Stop the ball where the two lines would cross and the sand gives way: it rolls through the treasure cave and out at the cup. It's a different map every round.",
  pieces: [
    as(polyFloor(place(5, DIGS)), "beach"),
    as(polyFloor(place(5, LANES5)), "wetsand"),
    ...walls(place(5, [[12.9, 8], [2, 8], [2, 23.2], [18, 23.2], [18, 8], [17.5, 8], [17.5, 5.9], [24.7, 5.9], [24.7, 15.2], [29.3, 15.2], [29.3, 1.3], [12.9, 1.3], [12.9, 8]])),
    ...bank(flat(5, 12.9, 1.3), 1, 1, mitre(LANE5), "reef"),
    ...bank(flat(5, 29.3, 1.3), -1, 1, mitre(LANE5), "driftwood"),
    pit(12.2, 18.8, 1),
    pit(12, 10.3, 0.9),
    pit(5.1, 13.4, 0.85),
    pit(16.3, 18.4, 0.8),
    { kind: "treasure", map: spot(5, 9.9, 6.9), rotation: -0.2, marks: MARKS.map(([mark, x, z]) => ({ mark, at: flat(5, x, z) })), lines: [[[0, 1], [2, 3]], [[4, 1], [2, 5]], [[6, 3], [0, 5]]], radius: 0.36, field: [...flat(5, FIELD[0], FIELD[1]), ...flat(5, FIELD[2], FIELD[3])] as [number, number, number, number], mouth: spot(5, 27, 14.9) },
    ...MARKS.map(([mark, x, z]) => ({ kind: "isleprop" as const, item: "landmark" as const, mark, at: spot(5, x, z, -0.07) })),
    { kind: "isleprop", item: "chest", at: spot(5, 27, 14.9), rotation: Math.PI },
  ],
};

// ------------------------------------------------------------------ 6. All Hands

const DECK_Y = 3;
const DECK: Vec2[] = [[1, 3.4], [29, 2.2], [36.4, 4.2], [41.6, 9.3], [36.4, 14.8], [29, 16.8], [1, 15.4]];
/** (North side to south side, between them.) */
const HOLD: [number, number, number, number] = [17.8, 9.6, 23, 12.5];
/** The deck, in bits round the open hold. */
const BOARDS6: Vec2[][] = (() => {
  const [x1, z1, x2, z2] = HOLD;
  const n = (x: number) => 3.4 - ((x - 1) * 1.2) / 28;
  const s = (x: number) => 15.4 + ((x - 1) * 1.4) / 28;
  return [
    [DECK[0], [x1, n(x1)], [x1, s(x1)], DECK[6]],
    [[x1, n(x1)], [x2, n(x2)], [x2, z1], [x1, z1]],
    [[x1, z2], [x2, z2], [x2, s(x2)], [x1, s(x1)]],
    [[x2, n(x2)], DECK[1], DECK[2], DECK[3], DECK[4], DECK[5], [x2, s(x2)]],
  ];
})();
const CARGO: [number, number, number][] = [[10.6, 2.6, 7.7], [20.4, 2.2, 4], [28, 7.5, 17]];

const allHands: HoleDef = {
  id: "island-6",
  course: "island",
  number: 6,
  name: "All Hands",
  catches: 0.3,
  par: 4,
  tee: spot(6, 3, 9.4, DECK_Y),
  cup: spot(6, 34, 8.5, DECK_Y),
  teeAim: spot(6, 16, 8.8, DECK_Y),
  noScenery: true,
  wallStyle: "planks",
  lostBelow: 0.05,
  flyover: [spot(6, 11, 10.4, DECK_Y), spot(6, 20, 7, DECK_Y), spot(6, 28, 5, DECK_Y)],
  parSign: { at: spot(6, 8.4, 17, DECK_Y - 1.4), rotation: -1.25 },
  shortcutHint: "She rolls, and a long putt bends with her. The lamps swing before the deck does: set it off at the right moment and the deck takes the ball past the first stack, past the open hold and round the last one, where a coil of rope catches it by the cup.",
  pieces: [
    ...BOARDS6.map((b) => as(polyFloor(place(6, b), DECK_Y), "deck", { thickness: 0.3 })),
    ...walls(place(6, DECK), { closed: true, y: DECK_Y, height: 0.6 }),
    ...CARGO.map(([x, z1, z2]) => hidden(flat(6, x, z1), flat(6, x, z2), DECK_Y, 1.2, 1.3)),
    { kind: "shipdeck", deck: [...flat(6, 1, 2.2), ...flat(6, 41.6, 16.8)] as [number, number, number, number], y: DECK_Y, hold: [...flat(6, HOLD[0], HOLD[1]), ...flat(6, HOLD[2], HOLD[3])] as [number, number, number, number], bell: spot(6, 25.4, 14.6, DECK_Y), cargo: CARGO.map(([x, z1, z2]) => [flat(6, x, 0)[0], flat(6, 0, z1)[1], flat(6, 0, z2)[1]] as [number, number, number]) },
    { kind: "post", at: spot(6, 25.4, 14.6, DECK_Y), radius: 0.32, height: 1.2, style: "bumper", hidden: true },
  ],
};

export const COVE_HOLES: HoleDef[] = [pelicanPier, xMarks, allHands];
export const SHIP = { deck: place(6, DECK), y: DECK_Y, middle: spot(6, 21, 9.4) as Vec3, cup: allHands.cup };
