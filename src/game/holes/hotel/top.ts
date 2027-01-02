// Holes 16 to 18: the penthouse, the roof and all the way down again. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import { arcPoints, extend, ramp, rampWalls, walls } from "../build";
import type { HoleDef, Piece, Vec2, Vec3 } from "../types";
import { AT, across, atZ, bank, box, flat, lay, place, spot, thing } from "./plan";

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

const CUP16: Vec2 = [16, 13];
const RING: [number, number, number] = [...CUP16, 8.55];
const INNER = 3;
/** The red carpet, this far either side of him. */
const RED = 2.8;
/** Dead in line with the hall. */
const OFF16: Vec2 = [9.6, 30.6];
const TEE16: Vec2 = [atZ(OFF16, CUP16, 28.4), 28.4];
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
  catches: 1.6,
  // The deepest carpet in the hotel: up past the metal detector and down, then a long climb over by the piano.
  contours: { y: 0, shapes: [terrace(flat(16, 18, 24), flat(16, 20.5, 32), 0.6, [4, 0, 4, 0]), terrace(flat(16, 24.6, 13), flat(16, 32, 17), 0.9, [0, 6, 0, 6]), hill(flat(16, 22, 1.6), [2.9, 4.7], 0.5)] },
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
  shortcutHint: "Straight at the President. There are three rings of bodyguards with one gap in each, and they march off as soon as you putt. Nothing to wait for: there's just the one pace that meets the first gap, and the second, and the third, and it's the one that stops at his feet.",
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
    { kind: "security", at: flat(16, ...CUP16), rings: [7.4, 5.2, INNER], half: RED, towards: Math.atan2(OFF16[1] - CUP16[1], OFF16[0] - CUP16[0]), way: gateAt(16, OFF16, CUP16, 24.4, HALL16), back: spot(16, 6.6, 26.4), meets: [1, 1.3, 1.7], slack: 0.3, narrow: 0.34 },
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
/** (From the cup back through the eye to the parapet.) */
const OFF17: Vec2 = [atZ(CUP17, EYE, PARAPET), PARAPET];
const TEE17: Vec2 = [atZ(CUP17, EYE, 30.4), 30.4];
/** The way down off the end of it: two steps, out in the draught, and back up a ramp. */
const LOW = { x1: 22, x2: 36, edge: 27, step: 20, end: 12.5, y1: ROOF - 0.8, y2: ROOF - 1.6 };
const up17 = ramp(spot(17, 33.25, LOW.end, LOW.y2), spot(17, 33.25, 6.5, ROOF), 5.5);
const STACKS: Vec2[] = [[25.6, 23.6], [26.2, 16.4]];
const south = (side: number) => (z: number) => atZ(OFF17, EYE, z) + side * 0.95;
const [sw, se] = [meets(south(-1), PAD17, 20, 26), meets(south(1), PAD17, 20, 26)];

const helipad: HoleDef = {
  id: "hotel-17",
  course: "hotel",
  number: 17,
  stars: 225,
  name: "Helipad",
  catches: 1.5,
  // Up over the ducts before the drop, and one more on the way home.
  contours: { y: ROOF, shapes: [terrace(flat(17, 18, 26), flat(17, 19.5, 34), 0.6, [3, 0, 2.5, 0]), hill(flat(17, 25.5, 3.7), [3, 6], 0.5)] },
  par: 5,
  tee: spot(17, ...TEE17, ROOF),
  cup: spot(17, ...CUP17, ROOF),
  teeAim: spot(17, 24, 30, ROOF),
  noScenery: true,
  wallStyle: "kerb",
  lostBelow: ROOF - 5,
  inSight: [spot(17, ...EYE, ROOF)],
  flyover: [spot(17, 30, 30, ROOF), spot(17, 31.4, 23.5, LOW.y1), spot(17, 33.25, 14, LOW.y2), spot(17, 33.25, 4, ROOF)],
  parSign: { at: spot(17, 3, 26.2, ROOF - 0.07), rotation: 0.2 },
  powerups: [spot(17, 23.6, 14.2, LOW.y2), spot(17, 25, 2.2, ROOF)],
  pits: [],
  shortcutHint: "Straight at the middle of the H, under the helicopter. The wind blows outwards, so it's only still right in the eye of it, and that's where the hook is. Dead centre, and slow enough to be picked up, and the ball gets a lift to the other side. Much off the middle and it's in the net.",
  pieces: [
    lay(17, box(1, LOW.edge, LOW.x2, 33), "roofing", ROOF),
    lay(17, box(LOW.x1, LOW.step, LOW.x2, LOW.edge), "roofing", LOW.y1),
    lay(17, box(LOW.x1, LOW.end, LOW.x2, LOW.step), "roofing", LOW.y2),
    { ...extend(up17), cover: "wood", sided: true },
    lay(17, box(14, 1, LOW.x2, 6.5), "roofing", ROOF),
    { ...lay(17, arcPoints(...PAD17, 0, Math.PI * 2, 56).slice(0, -1), "helipad", ROOF), risky: true },
    { ...lay(17, [[south(-1)(22.5), 22.5], [south(1)(22.5), 22.5], [south(1)(27), 27], [south(-1)(27), 27]], "helipad", ROOF), risky: true },
    ...walls(place(17, [[south(1)(27), 27], [LOW.x1, LOW.edge]]), { y: ROOF }),
    ...walls(place(17, [[LOW.x2, LOW.edge], [LOW.x2, 33], [1, 33], [1, 27], [south(-1)(27), 27]]), { y: ROOF }),
    ...[LOW.x1, LOW.x2].flatMap((x) => [...walls(place(17, [[x, LOW.edge], [x, LOW.step]]), { y: LOW.y1, height: 1.1 }), ...walls(place(17, [[x, LOW.step], [x, LOW.end]]), { y: LOW.y2, height: 1.1 })]),
    ...walls(place(17, [[LOW.x1, LOW.end], [30.5, LOW.end]]), { y: LOW.y2, height: 1.1 }),
    // (The steps' own faces.)
    ...walls(place(17, [[LOW.x1, LOW.edge + 0.12], [LOW.x2, LOW.edge + 0.12]]), { y: LOW.y1, height: 0.76, thickness: 0.2, hidden: true, step: true }),
    ...walls(place(17, [[LOW.x1, LOW.step + 0.12], [LOW.x2, LOW.step + 0.12]]), { y: LOW.y2, height: 0.76, thickness: 0.2, hidden: true, step: true }),
    ...rampWalls(up17),
    ...walls(place(17, [[30.5, 6.5], [14, 6.5], [14, 1], [LOW.x2, 1], [LOW.x2, 6.5]]), { y: ROOF }),
    ...walls(place(17, [[south(-1)(27), 27], sw]), { y: ROOF }),
    ...walls(place(17, [[south(1)(27), 27], se]), { y: ROOF }),
    ...bank(17, [LOW.x2, 1], -1, 1, 2.75, 2.75, "pigeons", ROOF),
    { kind: "helipad", eye: spot(17, ...EYE, ROOF), radius: PAD17[2], calm: 0.17, pace: [3, 7.2], way: gateAt(17, OFF17, EYE, 26.4, 0.95), out: spot(17, atZ(EYE, CUP17, 5.9), 5.9, ROOF), back: spot(17, 13, 29, ROOF) },
    // What the helicopter's blades send across the low roofs, by turns. (It's calm behind a chimney.)
    ...[{ z: 23.5, y: LOW.y1, phase: 0 }, { z: 16.25, y: LOW.y2, phase: 0.5 }].map(({ z, y, phase }, i): Piece => ({
      kind: "wind", look: "rotor", from: spot(17, LOW.x1, z, y), to: spot(17, LOW.x2, z, y), width: i ? 7.4 : 6.9, overhang: 0.2, period: 5, phase, pulse: 0.6, strength: 13, fans: [spot(17, ...EYE, ROOF)],
      lee: [{ at: flat(17, ...STACKS[i]), r: 1, long: 12 }],
    })),
    ...STACKS.flatMap(([x, z], i) => thing(17, "chimneys", x, z, 0.7, 1.8, 0, i ? LOW.y2 : LOW.y1)),
    ...thing(17, "aircon", 19, 29, 0.9, 1.4, 0, ROOF),
    ...thing(17, "aerial", 21.8, 3.7, 0.6, 2.4, 0, ROOF),
    ...thing(17, "marshal", 34.4, 18.4, 0.7, 2, 0, LOW.y2),
    { kind: "pest", item: "bats", at: spot(17, LOW.x2 - 0.17, 29.6, ROOF), facing: [-1, 0], does: "waveddown" },
  ],
};

// ------------------------------------------------------------------ 18. Checking Out

/** How far down it is from one landing to the next. */
const FLIGHT = 1.2;
const LANDINGS = [3 * FLIGHT, 2 * FLIGHT, FLIGHT, 0];
const [Y1, Y2, Y3] = LANDINGS;
const TEE18: Vec2 = [20.1, 2];
const CUP18: Vec2 = [20, 36.25];
const LIP18: Vec2 = [9, 6.5];
/** The lift doors, across the landing between the two. */
const LIFT18 = 13.4;
const flights = [ramp(spot(18, 34.25, 11.5, Y2), spot(18, 34.25, 6.5, Y1), 5.5), ramp(spot(18, 12.25, 22.5, Y3), spot(18, 12.25, 17, Y2), 5.5), ramp(spot(18, 34.25, 33.5), spot(18, 34.25, 28, Y3), 5.5)];
/** The laundry chute: in at the top, from side to side past every floor, and out on to the front desk. */
const laundry: Vec3[] = [spot(18, 8.7, 6.7, Y1 + 0.1), spot(18, 7.6, 8.6, Y1 - 0.2), spot(18, 3.4, 11.4, Y1 - 0.6), spot(18, 6.6, 15, Y1 - 1), spot(18, 3.4, 18.6, Y1 - 1.4), spot(18, 6.6, 22.2, Y1 - 1.8), spot(18, 3.4, 25.8, Y1 - 2.2), spot(18, 4, 30.4, Y1 - 2.7), spot(18, 5, 34.4, Y1 - 3.1), spot(18, 8, 36.25, 0.3), spot(18, 9.6, 36.25, 0.1)];

const checkingOut: HoleDef = {
  id: "hotel-18",
  course: "hotel",
  number: 18,
  stars: 240,
  name: "Checking Out",
  catches: 1.5,
  // The landings have risen in the middle, or the ends have sunk.
  contours: [
    { y: Y2, shapes: [terrace(flat(18, 21, 10.5), flat(18, 25, 18), 0.6, [5, 0, 5, 0])] },
    { y: Y3, shapes: [hill(flat(18, 24, 28), [5, 4.6], 0.6)] },
  ],
  par: 7,
  tee: spot(18, ...TEE18, Y1),
  cup: spot(18, ...CUP18),
  teeAim: spot(18, 28, 3.8, Y1),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(18, ...LIP18, Y1), spot(18, LIFT18, 4.5, Y1)],
  flyover: [spot(18, 34.25, 3.75, Y1), spot(18, 34.25, 14.25, Y2), spot(18, 12.25, 14.25, Y2), spot(18, 12.25, 25.25, Y3), spot(18, 34.25, 25.25, Y3), spot(18, 34.25, 36.25)],
  parSign: { at: spot(18, 24.2, 0.3, Y1 - 0.1), rotation: 0.1 },
  powerups: [spot(18, 20, 12.7, Y2), spot(18, 24, 26.8, Y3), spot(18, 31, 34.6)],
  pits: [],
  shortcutHint: "Wait for the lift. When its doors open there's a straight putt through them, slantwise, into the laundry chute, and then it's a race: the lift sets off the moment you're in, and shuts the flap at every floor it gets to first. Go in quick enough to beat it, and not so quick that you burst out through the side, and it's one long slide to the end of the front desk.",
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
    { kind: "liftdoors", gate: { x: LIFT18 + AT[18][0], z1: 1 + AT[18][1], z2: 6.5 + AT[18][1] }, y: Y1, period: 5, open: 1.7 },
    {
      kind: "laundry", mouth: { z: LIP18[1] + AT[18][1], x1: LIP18[0] - 1.1 + AT[18][0], x2: LIP18[0] + 1.3 + AT[18][0] }, lip: spot(18, ...LIP18, Y1), line: [LIP18[0] - TEE18[0], LIP18[1] - TEE18[1]],
      chute: laundry, out: spot(18, 10.4, 36.25), back: spot(18, 17, 4.6, Y1), pace: [4.6, 8.4], desk: { x: 17 + AT[18][0], z1: 34.8 + AT[18][1], z2: 37.7 + AT[18][1] }, lift: { x: 1.9 + AT[18][0], z1: 9 + AT[18][1], z2: 33 + AT[18][1], y: Y1 },
    },
    ...thing(18, "sandwiches", 26.6, 2.7, 0.7, 1.7, 0, Y1),
    ...thing(18, "bootboy", 23.4, 15.4, 0.7, 1.9, Math.PI, Y2),
    ...thing(18, "dad", 20, 24, 0.75, 1.9, 0, Y3),
    ...thing(18, "cakeleft", 28.4, 26.5, 0.75, 1.3, 0, Y3),
    ...thing(18, "bodyguard", 34.9, 35, 0.55, 2.2, -0.8),
    ...across(18, [25, 35.6], [25, 37.6], "trunks"),
    { kind: "pest", item: "deskbell", at: spot(18, 29, 38.83), facing: [0, -1], does: "checkedout" },
  ],
};

export const TOP: HoleDef[] = [presidential, helipad, checkingOut];
