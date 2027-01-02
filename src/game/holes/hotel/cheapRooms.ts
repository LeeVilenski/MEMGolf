// Holes 7 to 9: the corridor, the family room and the minibar. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import { walls } from "../build";
import type { HoleDef, Piece, Vec2 } from "../types";
import { AT, OFF, atZ, bank, box, buffer, flat, lay, oblong, offX, place, spot, thing } from "./plan";

// ------------------------------------------------------------------ 7. Do Not Disturb

const TEE7: Vec2 = [25, 3.75];
const CUP7: Vec2 = [19, 22.75];
/** Through number 7, this far either side of the line from the tee to the cup. */
const RUG = 1;
const rug = (z: number, side: number): Vec2 => [atZ(TEE7, CUP7, z) + side * RUG, z];
const DOOR7 = 7;
const LATCH = 19.6;
/** Everything in the room's laid out along the line from the tee to the cup: this far along it, and this far off it (to the left, going in). */
const LONG7 = Math.hypot(CUP7[0] - TEE7[0], CUP7[1] - TEE7[1]);
const WAY7: Vec2 = [(CUP7[0] - TEE7[0]) / LONG7, (CUP7[1] - TEE7[1]) / LONG7];
const room = (s: number, o: number): Vec2 => [TEE7[0] + WAY7[0] * s + WAY7[1] * o, TEE7[1] + WAY7[1] * s - WAY7[0] * o];
/** The trouser press, and the slippers at the top of it (a pair, `off` either side of `mid`: they're over to the right, where the skirting sends a ball). */
const PRESS = { foot: 9.9, lip: 11, rise: 0.46 };
const SLIPPERS = { mid: -0.2, off: 0.3, half: 0.15, high: 0.25, heel: 11.4, toe: 12.2 };
/** Towel rails either side, so that nothing in the air there goes over the skirting. */
const RAILS = { s1: 9.6, s2: 16, o: 0.95, high: 1.4 };
/** The padded skirting that gets a ball round the first loose board. */
const PAD = { s1: 3.6, s2: 7.7, o: 0.82 };
const low = (a: Vec2, b: Vec2, height: number, thickness = 0.07): Piece => ({ kind: "wall", from: flat(7, ...a), to: flat(7, ...b), y: 0, height, thickness, hidden: true, step: true, bounce: 0.2 });
const slippers: Piece[] = [
  // (Under the top of the press.)
  low(room(PRESS.lip + 0.05, -0.85), room(PRESS.lip + 0.05, 0.85), PRESS.rise - 0.05),
  // Each of them: two sides, a heel and a toe.
  ...[-1, 1].flatMap((side) => {
    const [o, w] = [SLIPPERS.mid + side * SLIPPERS.off, SLIPPERS.half + 0.1];
    return [
      ...[-w, w].map((k) => low(room(SLIPPERS.heel, o + k), room(SLIPPERS.toe, o + k), SLIPPERS.high)),
      low(room(SLIPPERS.heel, o - w), room(SLIPPERS.heel, o + w), 0.12),
      low(room(SLIPPERS.toe + 0.08, o - w + 0.04), room(SLIPPERS.toe + 0.08, o + w - 0.04), 0.3, 0.16),
    ];
  }),
];

const doNotDisturb: HoleDef = {
  id: "hotel-7",
  course: "hotel",
  number: 7,
  stars: 78,
  name: "Do Not Disturb",
  catches: 1.2,
  // Where the boards have warped, between everybody's doors.
  contours: { y: 0, shapes: [terrace(flat(7, 10.4, 0), flat(7, 12.2, 7), 0.6, [4, 0, 2.4, 0]), hill(flat(7, 3.75, 14.25), [6, 1.5], 0.35), hill(flat(7, 10, 25.6), [3.2, 3.2], 0.45)] },
  par: 4,
  tee: spot(7, ...TEE7),
  cup: spot(7, ...CUP7),
  teeAim: spot(7, 14, 3.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(7, ...rug(DOOR7, 0))],
  flyover: [spot(7, 3.75, 3.75), spot(7, 3.75, 22.75)],
  parSign: { at: spot(7, 28.9, 4.4, -0.07), rotation: -1.3 },
  powerups: [spot(7, 2.2, 9.6), spot(7, 8.4, 21.4)],
  pits: [],
  shortcutHint: "In at number 7, off the padded skirting on your left, and up the trouser press he's left open. Land in his right slipper and he gets up, still asleep, and shuffles all the way to the cup with your ball in it. The left one's always wandering off. Come up short, go over the top or touch a creaky board, and he wakes up.",
  pieces: [
    lay(7, [[1, 1], [28, 1], [28, 6.5], [6.5, 6.5], [6.5, 20], [28, 20], [28, 25.5], [1, 25.5]], "runner"),
    { ...lay(7, [rug(6.5, -1), rug(6.5, 1), rug(20, 1), rug(20, -1)], "creaky"), risky: true },
    ...walls(place(7, [rug(6.5, 1), [28, 6.5], [28, 1], [1, 1], [1, 25.5], [28, 25.5], [28, 20], rug(20, 1)]), { closed: true }),
    ...walls(place(7, [rug(6.5, -1), [6.5, 6.5], [6.5, 20], rug(20, -1)]), { closed: true }),
    ...buffer(7, room(PAD.s1, PAD.o), room(PAD.s2, PAD.o)),
    { kind: "strip", from: spot(7, ...room(PRESS.foot, 0)), to: spot(7, ...room(PRESS.lip, 0), PRESS.rise), width: 1.8, style: "felt", cover: "wood", launch: true, risky: true },
    ...slippers,
    ...[-1, 1].map((side): Piece => ({ kind: "wall", from: flat(7, ...room(RAILS.s1, side * RAILS.o)), to: flat(7, ...room(RAILS.s2, side * RAILS.o)), height: RAILS.high, hidden: true })),
    ...bank(7, [1, 1], 1, 1, 2.75, 2.75, "sheets"),
    ...bank(7, [1, 25.5], 1, -1, 2.75, 2.75, "luggage"),
    {
      kind: "guestroom", door: { z: DOOR7 + AT[7][1], x1: rug(DOOR7, -1)[0] + AT[7][0], x2: rug(DOOR7, 1)[0] + AT[7][0] },
      latch: { z: LATCH + AT[7][1], x1: rug(LATCH, -1)[0] + AT[7][0], x2: rug(LATCH, 1)[0] + AT[7][0] },
      bed: oblong(7, [24.1, 10.6, 28.1, 14.6]), line: { at: flat(7, ...TEE7), way: WAY7 },
      boards: [
        // Across the straight way in; down the right, for anything that's come off both sides; at the foot of the press, for what rolls back off it; and beyond the slippers.
        { s1: 5.7, s2: 6.3, o1: -0.78, o2: 0.22 },
        { s1: 7.9, s2: 9.1, o1: -0.78, o2: -0.42 },
        { s1: 9.4, s2: 9.9, o1: -0.78, o2: 0.78, back: true },
        { s1: 12.6, s2: 13.3, o1: -0.78, o2: 0.78 },
        { s1: 13.7, s2: 14.4, o1: -0.78, o2: 0.78 },
      ],
      pad: { ...PAD, o: PAD.o - 0.1 }, ramp: PRESS, rails: RAILS, slippers: SLIPPERS, tip: flat(7, ...rug(20.9, 0)), stray: flat(7, 24, 22.6),
    },
    // Everybody else, wondering what the noise is.
    {
      kind: "peepers", length: 2.6, period: 7, move: 0.45, open: 1.5,
      doors: [
        { hinge: flat(7, 17.4, 6.35), way: [-1, 0], swing: 1.5, phase: 0 },
        { hinge: flat(7, 1.15, 12.7), way: [0, -1], swing: 1.5, phase: 0.72 },
        { hinge: flat(7, 6.35, 15.8), way: [0, 1], swing: 1.5, phase: 0.45 },
        { hinge: flat(7, 9.8, 20.15), way: [1, 0], swing: 1.5, phase: 0.2 },
      ],
    },
    ...thing(7, "shoes", 12.6, 1.85, 0.6, 0.8, 0.4),
    ...thing(7, "shoes", 9.4, 4.7, 0.6, 0.8, -0.5),
    ...thing(7, "tray", 5.3, 9.4, 0.66, 0.9),
    ...thing(7, "iceman", 14.4, 24.65, 0.5, 1.9, Math.PI),
    ...thing(7, "suitcases", 16.2, 21.5, 0.8, 1.3),
    { kind: "pest", item: "boots", at: spot(7, 1.17, 9.2), facing: [1, 0], does: "rapped" },
  ],
};

// ------------------------------------------------------------------ 8. Twin Beds

const TEE8: Vec2 = [4, 25];
const CUP8: Vec2 = [22, 13];
const RAMP = { x: 7, z: 14, half: 0.7 };
/** The two beds, and the gap between them. */
const BEDS = { x1: 7.9, x2: 12.3, x3: 13.9, x4: 18.7, z1: 7.9, z2: 16 };
const SKIRT8 = 1.25;
const OFF8 = offX(TEE8, [RAMP.x, RAMP.z], SKIRT8 + OFF);

const twinBeds: HoleDef = {
  id: "hotel-8",
  course: "hotel",
  number: 8,
  stars: 90,
  name: "Twin Beds",
  catches: 1.4,
  // What's been swept under the carpet: a heap each way round the beds, and one in the middle of the train set.
  contours: { y: 0, shapes: [hill(flat(8, 23, 20), [2.3, 3.2], 0.5), hill(flat(8, 13.4, 22), [3.6, 2.4], 0.4), hill(flat(8, 10.4, 4.6), [3, 3.2], 0.5), hill(flat(8, 17, 3.6), [3, 3], 0.5)] },
  par: 3,
  tee: spot(8, ...TEE8),
  cup: spot(8, ...CUP8),
  teeAim: spot(8, 4.1, 14),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(8, RAMP.x, RAMP.z)],
  flyover: [spot(8, 13.4, 20.4), spot(8, 21.4, 18.6)],
  parSign: { at: spot(8, -0.4, 21.6, -0.07), rotation: 0.5 },
  powerups: [spot(8, 13.1, 11), spot(8, 23.4, 24.6)],
  pits: [],
  shortcutHint: "Off the padded skirting and up the turned-down blanket at a fair lick. The first bed throws you as far as you came: the right pace lands on dad's belly in the second, and too soft or too hard goes down the gap. He won't wake up, and it's the best trampoline in the hotel: right up in the air and down on to the rug.",
  pieces: [
    lay(8, box(1, 1, 25, 28), "bedside"),
    ...walls(place(8, box(1, 1, 25, 28)), { closed: true }),
    // (Too low to get under. There's room to get between.)
    ...walls(place(8, [[BEDS.x1, RAMP.z + RAMP.half], [BEDS.x1, BEDS.z2], [BEDS.x2, BEDS.z2], [BEDS.x2, BEDS.z1], [BEDS.x1, BEDS.z1], [BEDS.x1, RAMP.z - RAMP.half]]), { hidden: true, height: 1, thickness: 0.16 }),
    ...walls(place(8, box(BEDS.x3, BEDS.z1, BEDS.x4, BEDS.z2)), { closed: true, hidden: true, height: 1, thickness: 0.16 }),
    ...walls(place(8, [[7, RAMP.z - RAMP.half], [8.1, RAMP.z - RAMP.half], [8.1, RAMP.z + RAMP.half], [7, RAMP.z + RAMP.half]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...buffer(8, [SKIRT8, OFF8[1] - 1.1], [SKIRT8, OFF8[1] + 1.1]),
    {
      kind: "beds", ramp: { x: RAMP.x + AT[8][0], z1: RAMP.z - RAMP.half + AT[8][1], z2: RAMP.z + RAMP.half + AT[8][1] },
      line: [RAMP.x - OFF8[0], RAMP.z - OFF8[1]],
      first: spot(8, 10.2, 11.6, 1.25), belly: spot(8, 15.8, 11.3, 2.35), rug: spot(8, 20, 9.6, 0.16), head: 8 + AT[8][1], gap: spot(8, 12.9, 11, 0.5), foot: spot(8, 5.6, 17.6, 0.16),
      pace: [7.8, 11.4], judges: spot(8, 26.4, 9.4),
    },
    ...thing(8, "teddy", 4.6, 11.4, 0.66, 1.5, 0.3),
    ...thing(8, "openCase", 20.6, 5, 0.7, 1),
    ...thing(8, "slippers", 13.1, 4.6, 0.55, 0.6),
    // Everything they were told to tidy up, and the train set still going round it.
    ...thing(8, "toybox", 13.4, 21.8, 0.9, 1.2, 0.2),
    ...thing(8, "bigball", 9.8, 22.1, 0.72, 1.44),
    ...thing(8, "blocks", 17.4, 21.4, 0.66, 1.6, 0.3),
    { kind: "parade", who: "train", path: place(8, [[6.9, 21.6], [9, 19], [13.4, 18.3], [18, 18.8], [20.6, 21.6], [18.6, 24.6], [13.4, 25.6], [8.6, 24.8]]), loop: true, speed: 3.2, at: [4.2, 3.05, 1.9, 0.75], r: 0.3, half: 0.35 },
    { kind: "pest", item: "alarm", at: spot(8, 9.4, 1.17), facing: [0, 1], does: "alarmed" },
  ],
};

// ------------------------------------------------------------------ 9. The Minibar

const TEE9: Vec2 = [23, 23];
const CUP9: Vec2 = [17, 3.75];
const SHELF = 1.3;
const shelf = (z: number, side: number): Vec2 => [atZ(TEE9, CUP9, z) + side, z];
const FRIDGE = 19;
/** The miniatures: the first in the middle, then down one side of the shelf, across the end, and back up the other to the champagne. */
const MINIS: Vec2[] = [
  shelf(16.6, 0), shelf(16.05, -0.32), shelf(15.55, -0.68),
  ...Array.from({ length: 11 }, (_, i) => shelf(14.95 - i * 0.63, -0.95)),
  shelf(8.1, -0.62), shelf(7.85, 0), shelf(8.1, 0.62),
  ...Array.from({ length: 14 }, (_, i) => shelf(8.65 + i * 0.63, 0.95)),
  shelf(17.75, 0.92),
];

const minibar: HoleDef = {
  id: "hotel-9",
  course: "hotel",
  number: 9,
  stars: 105,
  name: "The Minibar",
  catches: 1.4,
  contours: { y: 0, shapes: [terrace(flat(9, 11, 19), flat(9, 14.5, 27), 0.6, [4, 0, 4, 0]), hill(flat(9, 3.75, 18.6), [6, 1.8], 0.35), hill(flat(9, 10.25, 8.9), [2.8, 2.4], 0.45)] },
  par: 4,
  tee: spot(9, ...TEE9),
  cup: spot(9, ...CUP9),
  teeAim: spot(9, 12, 22.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(9, ...shelf(FRIDGE, 0))],
  flyover: [spot(9, 3.75, 23), spot(9, 3.75, 14), spot(9, 10.25, 14), spot(9, 10.25, 3.75)],
  parSign: { at: spot(9, 26.9, 23.6, -0.07), rotation: -1.3 },
  powerups: [spot(9, 8.4, 21.6), spot(9, 11.6, 8.6)],
  pits: [],
  shortcutHint: "Straight in at the fridge, firmly, and hit the first miniature dead in the middle. It knocks over the next, and that the next, all the way round the shelf to the champagne. That goes off, and so does your ball. Too soft and it only wobbles. Not square and it's a breakage, and it goes on your bill.",
  pieces: [
    lay(9, [[1, 26], [1, 11.5], [7.5, 11.5], [7.5, 1], [26, 1], [26, 6.5], [13, 6.5], [13, 16.5], [6.5, 16.5], [6.5, 20], [26, 20], [26, 26]], "shagpile"),
    { ...lay(9, [shelf(6.5, -SHELF), shelf(6.5, SHELF), shelf(20, SHELF), shelf(20, -SHELF)], "frosted"), risky: true },
    ...walls(place(9, [shelf(20, SHELF), [26, 20], [26, 26], [1, 26], [1, 11.5], [7.5, 11.5], [7.5, 1], [26, 1], [26, 6.5], shelf(6.5, SHELF)]), { closed: true }),
    ...walls(place(9, [shelf(20, -SHELF), [6.5, 20], [6.5, 16.5], [13, 16.5], [13, 6.5], shelf(6.5, -SHELF)]), { closed: true }),
    ...bank(9, [1, 26], 1, -1, 2.75, 3, "luggage"),
    ...bank(9, [1, 11.5], 1, 1, 2.75, 2.5, "sheets"),
    ...bank(9, [13, 16.5], -1, -1, 2.75, 2.5, "snacks"),
    ...bank(9, [7.5, 1], 1, 1, 2.75, 2.75, "snacks"),
    {
      kind: "minibar", door: { z: FRIDGE + AT[9][1], x1: shelf(FRIDGE, -SHELF)[0] + AT[9][0], x2: shelf(FRIDGE, SHELF)[0] + AT[9][0] },
      shelf: oblong(9, [15.5, 6.5, 24, 20]), bottles: place(9, MINIS), lip: flat(9, ...shelf(6.9, 0)),
      dear: [[...flat(9, 14, 24.7), 0.7], [...flat(9, 4.6, 18.4), 0.55], [...flat(9, 14.4, 2.3), 0.5]],
    },
    ...thing(9, "champagne", 14, 24.7, 0.7, 1.4),
    ...thing(9, "tray", 4.6, 18.4, 0.55, 0.9),
    ...thing(9, "spike", 14.4, 2.3, 0.5, 1.3),
    { kind: "pest", item: "bill", at: spot(9, 10, 20.17), facing: [0, 1], does: "invoiced" },
  ],
};

export const CHEAP_ROOMS: HoleDef[] = [doNotDisturb, twinBeds, minibar];
