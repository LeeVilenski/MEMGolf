// Holes 16 to 18: the penthouse, the roof and all the way down again. (See plan.ts for how they fit together.)
import { arcPoints, extend, ramp, rampWalls, walls } from "../build";
import type { HoleDef, Piece, Vec2, Vec3 } from "../types";
import { AT, OFF, across, atZ, bank, box, buffer, flat, lay, offZ, place, spot, thing } from "./plan";

const gateAt = (hole: number, p: Vec2, q: Vec2, z: number, half: number) => ({ z: z + AT[hole][1], x1: atZ(p, q, z) - half + AT[hole][0], x2: atZ(p, q, z) + half + AT[hole][0] });
/** Where the side of a strip (at `x(z)`) meets a circle, looking from inside it (z1) to outside (z2). */
const meets = (x: (z: number) => number, [cx, cz, r]: [number, number, number], z1: number, z2: number): Vec2 => {
  for (let i = 0; i < 40; i++) {
    const m = (z1 + z2) / 2;
    if (Math.hypot(x(m) - cx, m - cz) < r) z1 = m;
    else z2 = m;
  }
  return [x(z1), z1];
};

// ------------------------------------------------------------------ 16. The Presidential Suite

const TEE16: Vec2 = [4, 28];
const CUP16: Vec2 = [16, 13];
const RING: [number, number, number] = [...CUP16, 8.55];
const INNER = 3;
/** The red carpet, this far either side of him. */
const RED = 2.8;
const SKIRT16 = 30.75;
const OFF16 = offZ(TEE16, CUP16, SKIRT16 - OFF);
const HALL16 = 1.2;
const hall = (side: number) => (z: number) => atZ(OFF16, CUP16, z) + side * HALL16;
const [hallW, hallE] = [meets(hall(-1), RING, 18, 24), meets(hall(1), RING, 18, 24)];
const turnTo = ([x, z]: Vec2) => Math.atan2(z - CUP16[1], x - CUP16[0]);
const carpetIn = CUP16[1] - Math.sqrt(INNER ** 2 - RED ** 2);
const west: Vec2 = [CUP16[0] - RED, CUP16[1] - Math.sqrt(RING[2] ** 2 - RED ** 2)];
const east: Vec2 = [CUP16[0] + Math.sqrt(RING[2] ** 2 - 6.5 ** 2), 6.5];
/** Round the outside, from by the hall to by the carpet: clockwise on the west side, the other way on the east. */
const westArc = arcPoints(...RING, turnTo(hallW), turnTo(west) + Math.PI * 2, 16);
const eastArc = arcPoints(...RING, turnTo(east), turnTo(hallE), 16);

const presidential: HoleDef = {
  id: "hotel-16",
  course: "hotel",
  number: 16,
  stars: 210,
  name: "The Presidential Suite",
  par: 4,
  tee: spot(16, ...TEE16),
  cup: spot(16, ...CUP16),
  teeAim: spot(16, 20, 28),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(16, ...CUP16)],
  flyover: [spot(16, 28.25, 28), spot(16, 28.25, 3.75), spot(16, 16, 3.75)],
  parSign: { at: spot(16, 1.8, 24, -0.07), rotation: 0.2 },
  powerups: [spot(16, 27, 20), spot(16, 24, 2.4)],
  pits: [],
  catches: 0.4,
  shortcutHint: "Off the padded skirting and straight at the President. There are three rings of bodyguards, each with one gap in it, and every fifteen seconds all three come round to face you, one just after another. They count it in on their radios: the third 'clear' is for the outside ring. One pace meets all three gaps, and still stops at his feet.",
  pieces: [
    lay(16, [[1, 25], [25.5, 25], [25.5, 6.5], [18.8, 6.5], [18.8, carpetIn], [13.2, carpetIn], [13.2, 1], [31, 1], [31, 31], [1, 31]], "redcarpet"),
    { ...lay(16, [...westArc, [13.2, carpetIn], [18.8, carpetIn], [18.8, 6.5], ...eastArc], "seal"), risky: true },
    { ...lay(16, [[hall(-1)(18.5), 18.5], [hall(1)(18.5), 18.5], [hall(1)(25), 25], [hall(-1)(25), 25]], "seal"), risky: true },
    ...walls(place(16, [[hall(1)(25), 25], [25.5, 25], [25.5, 6.5], east])),
    ...walls(place(16, [[hall(-1)(25), 25], [1, 25], [1, 31], [31, 31], [31, 1], [13.2, 1], [13.2, carpetIn]])),
    ...walls(place(16, [[18.8, 6.5], [18.8, carpetIn]])),
    ...walls(place(16, [east, [18.8, 6.5]])),
    ...walls(place(16, [[hall(-1)(25), 25], hallW])),
    ...walls(place(16, [[hall(1)(25), 25], hallE])),
    ...walls(place(16, westArc)),
    ...walls(place(16, eastArc)),
    ...bank(16, [31, 31], -1, -1, 3, 2.75, "gifts"),
    ...bank(16, [31, 1], -1, 1, 2.75, 2.75, "luggage"),
    ...bank(16, [13.2, 1], 1, 1, 2.75, 2.8, "gifts"),
    ...buffer(16, [OFF16[0] - 1.1, SKIRT16], [OFF16[0] + 1.1, SKIRT16]),
    { kind: "security", at: flat(16, ...CUP16), rings: [7.4, 5.2, INNER], half: RED, towards: Math.atan2(OFF16[1] - CUP16[1], OFF16[0] - CUP16[0]), way: gateAt(16, OFF16, CUP16, 24.4, HALL16), back: spot(16, 6.6, 26.4), period: 15, open: 0.44, lags: [0, 0.3, 0.72] },
    ...thing(16, "detector", 18, 26.3, 0.7, 2.2),
    ...thing(16, "piano", 28.1, 15, 0.9, 1.5),
    ...thing(16, "fruitbasket", 22, 4.4, 0.7, 1.3),
    ...across(16, [15, 8.8], [16.9, 8.8], "cordon"),
    { kind: "pest", item: "siren", at: spot(16, 30.83, 21), facing: [-1, 0], does: "scanned" },
  ],
};

// ------------------------------------------------------------------ 17. Helipad

/** How high the roof is. */
export const ROOF = 13;
const EYE: Vec2 = [14, 17];
const CUP17: Vec2 = [17, 3.75];
const PAD17: [number, number, number] = [...EYE, 6.6];
const PARAPET = 32.75;
/** (From the cup back through the eye to the parapet, and off that to the tee.) */
const OFF17: Vec2 = [atZ(CUP17, EYE, PARAPET - OFF), PARAPET - OFF];
const TEE17: Vec2 = [OFF17[0] - ((OFF17[1] - 30) * (CUP17[0] - EYE[0])) / (EYE[1] - CUP17[1]), 30];
const south = (side: number) => (z: number) => atZ(OFF17, EYE, z) + side * 0.95;
const north = (side: number) => (z: number) => atZ(EYE, CUP17, z) + side * 0.75;
const [sw, se, nw, ne] = [meets(south(-1), PAD17, 20, 26), meets(south(1), PAD17, 20, 26), meets(north(-1), PAD17, 14, 8), meets(north(1), PAD17, 14, 8)];

const helipad: HoleDef = {
  id: "hotel-17",
  course: "hotel",
  number: 17,
  stars: 225,
  name: "Helipad",
  par: 5,
  tee: spot(17, ...TEE17, ROOF),
  cup: spot(17, ...CUP17, ROOF),
  teeAim: spot(17, 24, 30, ROOF),
  noScenery: true,
  wallStyle: "kerb",
  lostBelow: ROOF - 5,
  inSight: [spot(17, ...EYE, ROOF)],
  flyover: [spot(17, 32, 30, ROOF), spot(17, 32, 17.25, ROOF), spot(17, 24.75, 17.25, ROOF), spot(17, 24.75, 3.75, ROOF)],
  parSign: { at: spot(17, 3, 26.2, ROOF - 0.07), rotation: 0.2 },
  powerups: [spot(17, 33.4, 21, ROOF), spot(17, 23.4, 9, ROOF)],
  pits: [],
  catches: 0.4,
  shortcutHint: "Off the padded parapet and over the very middle of the H just as the helicopter lifts: its light flashes three times, a second apart, and it's up on the third. The wind blows outwards, so it's only still right in the eye of it. A few inches out and you're in the net. Then on over the gap to the lift tower with a bit of pace.",
  pieces: [
    lay(17, [[1, 27], [29, 27], [29, 20], [22, 20], [22, 6.5], [14, 6.5], [14, 1], [27.5, 1], [27.5, 14.5], [35, 14.5], [35, 33], [1, 33]], "roofing", ROOF),
    { ...lay(17, arcPoints(...PAD17, 0, Math.PI * 2, 56).slice(0, -1), "helipad", ROOF), risky: true },
    { ...lay(17, [[south(-1)(22.5), 22.5], [south(1)(22.5), 22.5], [south(1)(27), 27], [south(-1)(27), 27]], "helipad", ROOF), risky: true },
    { ...lay(17, [[north(-1)(6.5), 6.5], [north(1)(6.5), 6.5], [north(1)(11), 11], [north(-1)(11), 11]], "helipad", ROOF), risky: true, thickness: 0.5 },
    ...walls(place(17, [[south(1)(27), 27], [29, 27], [29, 20], [22, 20], [22, 6.5], [north(1)(6.5), 6.5]]), { y: ROOF }),
    ...walls(place(17, [[south(-1)(27), 27], [1, 27], [1, 33], [35, 33], [35, 14.5], [27.5, 14.5], [27.5, 1], [14, 1], [14, 6.5], [north(-1)(6.5), 6.5]]), { y: ROOF }),
    ...walls(place(17, [[south(-1)(27), 27], sw]), { y: ROOF }),
    ...walls(place(17, [[south(1)(27), 27], se]), { y: ROOF }),
    ...bank(17, [35, 33], -1, -1, 3, 3, "ducts", ROOF),
    ...bank(17, [35, 14.5], -1, 1, 2.75, 3, "pigeons", ROOF),
    ...bank(17, [22, 20], 1, -1, 2.75, 2.75, "ducts", ROOF),
    ...bank(17, [27.5, 1], -1, 1, 2.75, 2.75, "pigeons", ROOF),
    ...buffer(17, [OFF17[0] - 1.1, PARAPET], [OFF17[0] + 1.1, PARAPET], ROOF),
    { kind: "helipad", eye: spot(17, ...EYE, ROOF), radius: PAD17[2], calm: 0.2, way: gateAt(17, OFF17, EYE, 26.4, 0.95), gap: gateAt(17, EYE, CUP17, 9.2, 0.75), brisk: 5.2, tower: gateAt(17, EYE, CUP17, 6.5, 0.75), back: spot(17, 13, 29, ROOF), period: 9, open: 0.46 },
    ...thing(17, "aircon", 19, 29, 0.9, 1.4, 0, ROOF),
    ...thing(17, "marshal", 32.4, 23.6, 0.7, 2, 0, ROOF),
    ...thing(17, "chimneys", 26.1, 11, 0.7, 1.8, 0, ROOF),
    ...across(17, [20.4, 2.8], [20.4, 4.7], "aerial", ROOF),
    { kind: "pest", item: "bats", at: spot(17, 34.83, 26, ROOF), facing: [-1, 0], does: "waveddown" },
  ],
};

// ------------------------------------------------------------------ 18. Checking Out

/** How far down it is from one landing to the next. */
const FLIGHT = 1.2;
const LANDINGS = [3 * FLIGHT, 2 * FLIGHT, FLIGHT, 0];
const [Y1, Y2, Y3] = LANDINGS;
const TEE18: Vec2 = [14, 3.75];
const CUP18: Vec2 = [20, 36.25];
const LIP18: Vec2 = [9, 6.5];
const RAIL18 = 1.25 + OFF;
const SEEN18: Vec2 = [2 * RAIL18 - LIP18[0], 2 * RAIL18 - LIP18[1]];
const TOP18: Vec2 = [TEE18[0] + ((SEEN18[0] - TEE18[0]) * (RAIL18 - TEE18[1])) / (SEEN18[1] - TEE18[1]), RAIL18];
const END18: Vec2 = [RAIL18, RAIL18 + ((TOP18[0] - RAIL18) * (TEE18[1] - RAIL18)) / (TEE18[0] - TOP18[0])];
const flights = [ramp(spot(18, 34.25, 11.5, Y2), spot(18, 34.25, 6.5, Y1), 5.5), ramp(spot(18, 12.25, 22.5, Y3), spot(18, 12.25, 17, Y2), 5.5), ramp(spot(18, 34.25, 33.5), spot(18, 34.25, 28, Y3), 5.5)];
/** The laundry chute: in at the top, from side to side past every floor, and out on to the front desk. */
const laundry: Vec3[] = [spot(18, 8.7, 6.7, Y1 + 0.1), spot(18, 7.6, 8.6, Y1 - 0.2), spot(18, 3.4, 11.4, Y1 - 0.6), spot(18, 6.6, 15, Y1 - 1), spot(18, 3.4, 18.6, Y1 - 1.4), spot(18, 6.6, 22.2, Y1 - 1.8), spot(18, 3.4, 25.8, Y1 - 2.2), spot(18, 4, 30.4, Y1 - 2.7), spot(18, 5, 34.4, Y1 - 3.1), spot(18, 8, 36.25, 0.3), spot(18, 9.6, 36.25, 0.1)];

const checkingOut: HoleDef = {
  id: "hotel-18",
  course: "hotel",
  number: 18,
  stars: 240,
  name: "Checking Out",
  par: 7,
  tee: spot(18, ...TEE18, Y1),
  cup: spot(18, ...CUP18),
  teeAim: spot(18, 28, 3.8, Y1),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(18, ...LIP18, Y1)],
  flyover: [spot(18, 34.25, 3.75, Y1), spot(18, 34.25, 14.25, Y2), spot(18, 12.25, 14.25, Y2), spot(18, 12.25, 25.25, Y3), spot(18, 34.25, 25.25, Y3), spot(18, 34.25, 36.25)],
  parSign: { at: spot(18, 15.5, 0.4, Y1 - 0.1), rotation: 0.1 },
  powerups: [spot(18, 20, 12.7, Y2), spot(18, 24, 26.8, Y3), spot(18, 31, 34.6)],
  pits: [],
  catches: 0.75,
  shortcutHint: "Off the padded top rail, off the end one and into the laundry chute, right behind the lift: it dings three times, a second apart, and sets off down on the third. Each floor's flap shuts as the lift goes by, so go in with it and it's one long slide to the end of the front desk. Any other time and you're out at the ninth floor, with the sheets.",
  pieces: [
    lay(18, box(1, 1, 37, 6.5), "topfloor", Y1),
    lay(18, box(9.5, 11.5, 37, 17), "treads", Y2),
    lay(18, box(9.5, 22.5, 37, 28), "treads", Y3),
    lay(18, box(17, 33.5, 37, 39), "grandhall"),
    { ...lay(18, box(9.4, 34.8, 17, 37.7), "frontdesk"), risky: true },
    ...flights.map((f): Piece => ({ ...extend(f), cover: "wood", sided: true })),
    ...flights.flatMap((f) => rampWalls(f)),
    ...walls(place(18, [[31.5, 6.5], [LIP18[0] + 1.3, 6.5]]), { y: Y1 }),
    ...walls(place(18, [[LIP18[0] - 1.1, 6.5], [1, 6.5], [1, 1], [37, 1], [37, 6.5]]), { y: Y1 }),
    ...walls(place(18, [[31.5, 11.5], [9.5, 11.5], [9.5, 17]]), { y: Y2 }),
    ...walls(place(18, [[37, 11.5], [37, 17], [15, 17]]), { y: Y2 }),
    ...walls(place(18, [[15, 22.5], [37, 22.5], [37, 28]]), { y: Y3 }),
    ...walls(place(18, [[9.5, 22.5], [9.5, 28], [31.5, 28]]), { y: Y3 }),
    ...walls(place(18, [[31.5, 33.5], [17, 33.5], [17, 34.8], [9.4, 34.8]])),
    ...walls(place(18, [[37, 33.5], [37, 39], [17, 39], [17, 37.7], [9.4, 37.7]])),
    ...bank(18, [37, 1], -1, 1, 2.75, 2.75, "pigeons", Y1),
    ...bank(18, [37, 17], -1, -1, 2.75, 2.75, "luggage", Y2),
    ...bank(18, [9.5, 11.5], 1, 1, 2.75, 2.75, "sheets", Y2),
    ...bank(18, [9.5, 28], 1, -1, 2.75, 2.75, "toys", Y3),
    ...bank(18, [37, 22.5], -1, 1, 2.75, 2.75, "presents", Y3),
    ...bank(18, [37, 39], -1, -1, 2.75, 2.75, "luggage"),
    ...buffer(18, [TOP18[0] - 1.1, 1.25], [TOP18[0] + 1.1, 1.25], Y1),
    ...buffer(18, [1.25, END18[1] - 0.9], [1.25, END18[1] + 0.9], Y1),
    {
      kind: "laundry", mouth: { z: LIP18[1] + AT[18][1], x1: LIP18[0] - 1.1 + AT[18][0], x2: LIP18[0] + 1.3 + AT[18][0] }, lip: spot(18, ...LIP18, Y1), line: [LIP18[0] - END18[0], LIP18[1] - END18[1]],
      chute: laundry, out: spot(18, 10.4, 36.25), back: spot(18, 17, 2.6, Y1), pace: [5.1, 7.1], desk: { x: 17 + AT[18][0], z1: 34.8 + AT[18][1], z2: 37.7 + AT[18][1] }, lift: { x: 1.9 + AT[18][0], z1: 9 + AT[18][1], z2: 33 + AT[18][1], y: Y1 }, period: 10, open: 0.46,
    },
    ...thing(18, "sandwiches", 20, 2.3, 0.7, 1.7, 0, Y1),
    ...thing(18, "bootboy", 23.4, 15.4, 0.7, 1.9, Math.PI, Y2),
    ...thing(18, "dad", 20, 24, 0.75, 1.9, 0, Y3),
    ...thing(18, "cakeleft", 28.4, 26.5, 0.75, 1.3, 0, Y3),
    ...thing(18, "bodyguard", 34.9, 35, 0.55, 2.2, -0.8),
    ...across(18, [25, 35.6], [25, 37.6], "trunks"),
    { kind: "pest", item: "deskbell", at: spot(18, 29, 38.83), facing: [0, -1], does: "checkedout" },
  ],
};

export const TOP: HoleDef[] = [presidential, helipad, checkingOut];
