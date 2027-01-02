// Holes 10 to 12: the pool, the spa and the ballroom. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import { arcPoints, extend, ramp, rampWalls, walls } from "../build";
import type { HoleDef, Vec2, Vec3 } from "../types";
import { AT, OFF, across, atZ, bank, box, buffer, flat, lay, offX, place, spot, thing } from "./plan";

// ------------------------------------------------------------------ 10. Towels Down

const TEE10: Vec2 = [14, 4];
const CUP10: Vec2 = [4, 17.5];
/** How high up the sun deck is. */
const DECK = 3;
const RAIL = 1.25;
/** Where a ball goes over the edge of the deck and into the slide. */
const LIP: Vec2 = [12, 7];
// (Off the top rail and the end one: as if the slide were on the far side of both.)
const PAD: Vec2 = [RAIL + OFF, RAIL + OFF];
const SEEN: Vec2 = [2 * PAD[0] - LIP[0], 2 * PAD[1] - LIP[1]];
const TOP10: Vec2 = [TEE10[0] + ((SEEN[0] - TEE10[0]) * (PAD[1] - TEE10[1])) / (SEEN[1] - TEE10[1]), PAD[1]];
const END10: Vec2 = [PAD[0], PAD[1] + ((TOP10[0] - PAD[0]) * (TEE10[1] - PAD[1])) / (TEE10[0] - TOP10[0])];
const steps10 = ramp(spot(10, 28, 17), spot(10, 28, 7, DECK), 6);
/** One and a half times round the tower, and out over the pool. */
const TOWER = { x: 16, z: 12.8, r: 3.1 };
const chute = (): Vec3[] => {
  const round = Array.from({ length: 28 }, (_, i): Vec3 => {
    const a = -Math.PI / 2 + (i / 27) * Math.PI * 3;
    return spot(10, TOWER.x + Math.cos(a) * TOWER.r, TOWER.z + Math.sin(a) * TOWER.r, 2.7 - (i / 27) * 1.5);
  });
  return [spot(10, 12.5, 7.2, DECK + 0.1), spot(10, 14, 8.9, DECK - 0.15), ...round, spot(10, 13.2, 16.9, 1.05), spot(10, 12.2, 17.3, 1)];
};

const towelsDown: HoleDef = {
  id: "hotel-10",
  course: "hotel",
  number: 10,
  stars: 120,
  name: "Towels Down",
  catches: 1.4,
  // Round the pool: a long way up and over, past the sunbather.
  contours: { y: 0, shapes: [terrace(flat(10, 14, 23), flat(10, 17, 31), 0.6, [5, 0, 5, 0])] },
  par: 5,
  tee: spot(10, ...TEE10, DECK),
  cup: spot(10, ...CUP10),
  teeAim: spot(10, 27, 4, DECK),
  noScenery: true,
  wallStyle: "kerb",
  inSight: [spot(10, ...LIP, DECK)],
  flyover: [spot(10, 28, 4, DECK), spot(10, 28, 17), spot(10, 28, 27), spot(10, 4, 27)],
  parSign: { at: spot(10, 15.4, 0.4, DECK - 0.1), rotation: 0.1 },
  powerups: [spot(10, 26.4, 23), spot(10, 9, 28.6)],
  pits: [],
  shortcutHint: "Off the padded top rail, off the padded end one and into the mouth of the slide, at a fair lick. It fires you into the pool, where the synchronised swimmers have been waiting for exactly this. Too slow and you stick half way down; too fast and you're over the side.",
  pieces: [
    lay(10, box(1, 1, 31, 7), "sundeck", DECK),
    { ...lay(10, [[LIP[0] - 1.1, 7], [LIP[0] + 1.9, 7], [LIP[0] + 1.9, 7.8], [LIP[0] - 1.1, 7.8]], "sundeck", DECK), risky: true },
    { ...extend(steps10), cover: "wood", sided: true },
    lay(10, [[25, 17], [31, 17], [31, 30], [1, 30], [1, 14], [7, 14], [7, 24], [25, 24]], "poolside"),
    ...walls(place(10, [[25, 7], [LIP[0] + 1.3, 7]]), { y: DECK }),
    ...walls(place(10, [[LIP[0] - 1.1, 7], [1, 7], [1, 1], [31, 1], [31, 7]]), { y: DECK }),
    ...rampWalls(steps10),
    ...walls(place(10, [[31, 17], [31, 30], [1, 30], [1, 14], [7, 14], [7, 24], [25, 24], [25, 17]])),
    ...bank(10, [31, 1], -1, 1, 3, 3, "rings", DECK),
    ...bank(10, [31, 30], -1, -1, 3, 3, "towels"),
    ...bank(10, [1, 30], 1, -1, 3, 3, "rings"),
    ...buffer(10, [TOP10[0] - 1.1, RAIL], [TOP10[0] + 1.1, RAIL], DECK),
    ...buffer(10, [RAIL, END10[1] - 0.9], [RAIL, END10[1] + 0.9], DECK),
    {
      kind: "flume", mouth: { z: LIP[1] + AT[10][1], x1: LIP[0] - 1.1 + AT[10][0], x2: LIP[0] + 1.3 + AT[10][0] },
      lip: spot(10, ...LIP, DECK), line: [LIP[0] - END10[0], LIP[1] - END10[1]], chute: chute(), tower: spot(10, TOWER.x, TOWER.z),
      swimmers: [spot(10, 11.2, 18.1), spot(10, 9.9, 18.6), spot(10, 8.6, 18.1)], out: spot(10, 6.1, 17.9), back: spot(10, 17, 2.6, DECK),
      pace: [5.8, 9.8],
    },
    // (So that nobody goes in off the end rail alone.)
    ...thing(10, "cocktails", 8.6, 4.35, 0.55, 1.2, 0, DECK),
    ...thing(10, "lounger", 18.7, 5.75, 0.8, 0.9, 1.4, DECK),
    ...thing(10, "lounger", 22.8, 2, 0.8, 0.9, 1.8, DECK),
    ...thing(10, "lifeguard", 28.1, 20.6, 0.75, 3),
    ...thing(10, "sunbather", 15, 25.8, 0.8, 1),
    ...across(10, [1.2, 22], [4.1, 22], "stack"),
    { kind: "towelled", from: flat(10, 3.6, 20.3), to: flat(10, 6.8, 20.3) },
    { kind: "pest", item: "towels", at: spot(10, 30.83, 22.4), facing: [-1, 0], does: "reserved" },
  ],
};

// ------------------------------------------------------------------ 11. Deep Tissue

const TEE11: Vec2 = [4, 3.75];
const CUP11: Vec2 = [9.5, 21.5];
const SKIRT11 = 1.25;
const OFF11 = offX(TEE11, CUP11, SKIRT11 + OFF);
const TABLE = 1;
const table = (z: number, side: number): Vec2 => [atZ(OFF11, CUP11, z) + side * TABLE, z];
const LEFT = 13.4;
const RIGHT = 17;
const hand = (z: number) => ({ z: z + AT[11][1], x1: table(z, -1)[0] + AT[11][0], x2: table(z, 1)[0] + AT[11][0] });

const deepTissue: HoleDef = {
  id: "hotel-11",
  course: "hotel",
  number: 11,
  stars: 135,
  name: "Deep Tissue",
  catches: 1.5,
  par: 4,
  tee: spot(11, ...TEE11),
  cup: spot(11, ...CUP11),
  teeAim: spot(11, 20, 3.8),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(11, ...table(LEFT, 0))],
  flyover: [spot(11, 17, 4), spot(11, 22, 10), spot(11, 20.6, 18), spot(11, 14, 22)],
  parSign: { at: spot(11, 9, 7.4, -0.07), rotation: -0.4 },
  powerups: [spot(11, 26.4, 8.6), spot(11, 25, 22.6)],
  pits: [],
  // Smooth warm stone, up and down like somebody's back, and the cup in a hollow of it.
  contours: {
    y: 0,
    shapes: [
      hill(flat(11, 21.6, 6.6), [4.2, 4], 0.62), hill(flat(11, 23.2, 15), [3.9, 4.4], 0.75), hill(flat(11, 18.4, 20.6), [3, 3], 0.42), hill(flat(11, 11.4, 3.8), [2.8, 2.6], 0.3),
      hill(flat(11, 13.4, 21.5), [2.3, 3], 0.2), hill(flat(11, 9.6, 24.6), [4, 1.6], 0.16),
    ],
  },
  shortcutHint: "Off the middle of the gong and on to the massage table. Firm, but not flat out: ring it nicely and the masseur stops chopping, gives your ball the full treatment, and sends it off to the cup without a care in the world. Too soft and he doesn't hear. Too hard and he's got his fingers in his ears. Either way, it's just the chop.",
  pieces: [
    lay(11, [[1, 1], [28, 1], [28, 24.5], [6.5, 24.5], [6.5, 18.5], [11.2, 18.5], [11.2, 6.5], [6.5, 6.5], [6.5, 12], [1, 12]], "warmstone"),
    { ...lay(11, [table(12, -1), table(12, 1), table(18.5, 1), table(18.5, -1)], "couch"), risky: true },
    ...walls(place(11, [table(12, -1), [1, 12], [1, 1], [28, 1], [28, 24.5], [6.5, 24.5], [6.5, 18.5], table(18.5, -1)]), { closed: true }),
    ...walls(place(11, [table(12, 1), [6.5, 12], [6.5, 6.5], [11.2, 6.5], [11.2, 18.5], table(18.5, 1)]), { closed: true }),
    // (The plunge pool, which the spa's got in the middle of it: WestWing.tsx.)
    { kind: "post", at: spot(11, 14.6, 12.6), radius: 4.45, height: 0.9, style: "pump", hidden: true },
    // (What a ball bounces off is behind the gong.)
    buffer(11, [SKIRT11, OFF11[1] - 1.1], [SKIRT11, OFF11[1] + 1.1])[0],
    { kind: "massage", hands: [hand(LEFT), hand(RIGHT)], gong: flat(11, SKIRT11 + 0.1, OFF11[1]), half: 0.95, ring: [14, 17.8], off: spot(11, ...table(18.7, 0)), corner: spot(11, 2.5, 2.5), tense: 5, rolled: spot(11, 21.4, 23.4) },
    ...thing(11, "hotstones", 16.4, 2.4, 0.8, 0.9),
    ...thing(11, "boulder", 26.2, 3.4, 0.8, 1.6),
    ...thing(11, "boulder", 24.8, 20.6, 0.8, 1.6, 1.4),
    ...thing(11, "cucumber", 26.4, 11, 0.8, 1.1),
    { kind: "pest", item: "oil", at: spot(11, 27.83, 17), facing: [-1, 0], does: "basted" },
  ],
};

// ------------------------------------------------------------------ 12. Double Booked

const TEE12: Vec2 = [4, 26];
/** (As far from the tee one way round the floor as the other.) */
const CUP12: Vec2 = [28, 4];
const FLOOR = { x: 16, z: 15, r: 5.5 };
const STAR: Vec2 = [14.4, 18];
/** The same place, once the floor's gone half way round. */
const RATS: Vec2 = [2 * FLOOR.x - STAR[0], 2 * FLOOR.z - STAR[1]];
/** The way on to the floor and the way off it: a porch each, with rails, on the slant. */
const PORCH = { in: 21, out: 9 };
const inAt = (z: number, side: number): Vec2 => [atZ(TEE12, STAR, z) + side * 1.6, z];
const outAt = (z: number, side: number): Vec2 => [atZ(CUP12, RATS, z) + side * 1.6, z];
/** Where a side of an aisle meets the edge of the dance floor (looking from z1 to z2). */
const edge = (side: (z: number) => Vec2, z1: number, z2: number): Vec2 => {
  for (let i = 0; i < 40; i++) {
    const m = (z1 + z2) / 2;
    if (Math.hypot(side(m)[0] - FLOOR.x, m - FLOOR.z) < FLOOR.r) z1 = m;
    else z2 = m;
  }
  return side(z1);
};
const [inW, inE, outW, outE] = [edge((z) => inAt(z, -1), 18, 23), edge((z) => inAt(z, 1), 18, 23), edge((z) => outAt(z, -1), 12, 7), edge((z) => outAt(z, 1), 12, 7)];
const angle = ([x, z]: Vec2) => Math.atan2(z - FLOOR.z, x - FLOOR.x);
const round = (a: Vec2, b: Vec2) => arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, angle(a), angle(b) < angle(a) ? angle(b) + Math.PI * 2 : angle(b), 14);

const doubleBooked: HoleDef = {
  id: "hotel-12",
  course: "hotel",
  number: 12,
  stars: 150,
  name: "Double Booked",
  catches: 1.4,
  // A bump in each gap between the tables. (Off the conga's way, and the dance floor's dead level.)
  contours: { y: 0, shapes: [hill(flat(12, 2.9, 12), [1.7, 2.9], 0.45), hill(flat(12, 5, 3.4), [2.6, 2.1], 0.45), hill(flat(12, 20.4, 27.6), [2.6, 1.7], 0.4), hill(flat(12, 28.4, 26.4), [2.8, 2.5], 0.5), hill(flat(12, 30, 17.9), [1.9, 2.8], 0.45)] },
  par: 4,
  tee: spot(12, ...TEE12),
  cup: spot(12, ...CUP12),
  teeAim: spot(12, 22, 26),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(12, ...STAR)],
  flyover: [spot(12, 14, 26.4), spot(12, 28, 24), spot(12, 29.4, 15)],
  parSign: { at: spot(12, 1.8, 22.2, -0.07), rotation: 0.3 },
  powerups: [spot(12, 24.6, 22.4), spot(12, 2.4, 14.6)],
  pits: [],
  shortcutHint: "Straight out on to the dance floor, to stop dead on the star. That's what the band's been waiting for: it's the first dance, and the floor whirls you round and sends you on to the cup. Stop anywhere else and you're shown the door.",
  pieces: [
    // (In two halves, with the dance floor between them.)
    lay(12, [[1, 1], [32, 1], [32, FLOOR.z], ...arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, 0, -Math.PI, 28), [1, FLOOR.z]], "ballroom"),
    lay(12, [[32, 29], [1, 29], [1, FLOOR.z], ...arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, Math.PI, 0, 28), [32, FLOOR.z]], "ballroom"),
    { ...lay(12, arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, 0, Math.PI * 2, 48).slice(0, -1), "dancefloor"), risky: true },
    ...walls(place(12, box(1, 1, 32, 29)), { closed: true }),
    ...walls(place(12, [inAt(PORCH.in, 1), inE])),
    ...walls(place(12, [inAt(PORCH.in, -1), inW])),
    ...walls(place(12, [outAt(PORCH.out, 1), outE])),
    ...walls(place(12, [outAt(PORCH.out, -1), outW])),
    ...walls(place(12, round(inW, outW))),
    ...walls(place(12, round(outE, inE))),
    { kind: "wall", from: flat(12, FLOOR.x - FLOOR.r, FLOOR.z), to: flat(12, FLOOR.x + FLOOR.r, FLOOR.z), y: 0, height: 0.9, thickness: 0.24, hidden: true },
    {
      kind: "dancefloor", at: flat(12, FLOOR.x, FLOOR.z), radius: FLOOR.r, star: flat(12, ...STAR), catch: 0.95,
      way: { z: 20.8 + AT[12][1], x1: inAt(20.8, -1)[0] + AT[12][0], x2: inAt(20.8, 1)[0] + AT[12][0] },
      out: { z: 9.2 + AT[12][1], x1: outAt(9.2, -1)[0] + AT[12][0], x2: outAt(9.2, 1)[0] + AT[12][0] },
      door: spot(12, 5, 24.8), bulbs: spot(12, 16, -2.6), pace: 8.85,
    },
    // The wedding's tables, down one side, and the conference's down the other.
    ...([[3.4, 18.4], [7.6, 13], [3.6, 8.4], [9.4, 5.2], [16.6, 25.4]] as Vec2[]).flatMap(([x, z]) => thing(12, "weddingtable", x, z, 1.25, 1.1, x)),
    ...([[28.8, 11.4], [24.4, 17], [28.4, 21.6], [22.6, 24.6], [15.4, 4.4]] as Vec2[]).flatMap(([x, z]) => thing(12, "salestable", x, z, 1.25, 1.1, x)),
    ...thing(12, "cake", 11.6, 22.2, 0.8, 2),
    ...thing(12, "flipchart", 20.4, 7.6, 0.8, 2.2, 0.4),
    // In and out of the lot of them: seven in a line, and always room for one more.
    { kind: "parade", who: "conga", path: place(12, [[6.4, 9.2], [5.4, 10.8], [5, 15.6], [7.2, 19.4], [8.8, 23.8], [13.6, 23.4], [20, 21.8], [25.6, 20], [26.8, 15.6], [26, 11], [24.6, 7], [18.6, 1.9], [13, 2.4], [12.6, 6.6]]), loop: true, speed: 2.3, at: [0, 1.25, 2.5, 3.75, 5, 6.25, 7.5], r: 0.4 },
    { kind: "pest", item: "cymbal", at: spot(12, 31.83, 19), facing: [-1, 0], does: "congaed" },
  ],
};

export const LEISURE: HoleDef[] = [towelsDown, deepTissue, doubleBooked];
