// Holes 10 to 12: the pool, the spa and the ballroom. (See plan.ts for how they fit together.)
import { arcPoints, extend, ramp, rampWalls, walls } from "../build";
import type { HoleDef, Vec2, Vec3 } from "../types";
import { AT, OFF, across, atZ, bank, box, buffer, flat, lay, oblong, offX, offZ, place, spot, thing } from "./plan";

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
  shortcutHint: "Off the padded top rail, off the padded end one and into the mouth of the slide, just as the lifeguard blows his third whistle: that's when the pool cover sets off, and it's out by the time you land on it. Too slow and you stick half way down; too fast and you're over the side.",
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
      cover: oblong(10, [8.7, 16.4, 13.3, 23]), land: spot(10, 10.4, 18), out: spot(10, 6.1, 17.9), back: spot(10, 17, 2.6, DECK),
      pace: [6.7, 8.1], period: 10, open: 0.36,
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
  par: 4,
  tee: spot(11, ...TEE11),
  cup: spot(11, ...CUP11),
  teeAim: spot(11, 20, 3.8),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(11, ...table(LEFT, 0))],
  flyover: [spot(11, 25.25, 3.75), spot(11, 25.25, 21.5)],
  parSign: { at: spot(11, 9, 7.4, -0.07), rotation: -0.4 },
  powerups: [spot(11, 23.9, 9), spot(11, 20.6, 20)],
  pits: [],
  catches: 0.4,
  shortcutHint: "Off the padded wall of the plunge pool and on to the massage table. Three chops, a second apart, and then he lifts his left hand for a moment, and his right one just after it: only one pace gets a ball under both. Hit it so it's there for the third chop, and gently enough to stop at the cup.",
  pieces: [
    lay(11, [[1, 1], [28, 1], [28, 24.5], [6.5, 24.5], [6.5, 18.5], [22.5, 18.5], [22.5, 6.5], [6.5, 6.5], [6.5, 12], [1, 12]], "warmstone"),
    { ...lay(11, [table(12, -1), table(12, 1), table(18.5, 1), table(18.5, -1)], "couch"), risky: true },
    ...walls(place(11, [table(12, -1), [1, 12], [1, 1], [28, 1], [28, 24.5], [6.5, 24.5], [6.5, 18.5], table(18.5, -1)]), { closed: true }),
    ...walls(place(11, [table(12, 1), [6.5, 12], [6.5, 6.5], [22.5, 6.5], [22.5, 18.5], table(18.5, 1)]), { closed: true }),
    ...bank(11, [28, 1], -1, 1, 2.75, 2.75, "pebbles"),
    ...bank(11, [28, 24.5], -1, -1, 2.75, 3, "towels"),
    ...buffer(11, [SKIRT11, OFF11[1] - 1.1], [SKIRT11, OFF11[1] + 1.1]),
    { kind: "massage", hands: [hand(LEFT), hand(RIGHT)], period: 6, open: 0.44, lag: 0.86, corner: spot(11, 2.5, 2.5), tense: 5, rolled: spot(11, 17.4, 20.2) },
    ...thing(11, "hotstones", 13, 2, 0.8, 0.9),
    ...thing(11, "hotstones", 18, 4.8, 0.8, 0.9, 1),
    ...thing(11, "cucumber", 25.2, 12.4, 0.8, 1.1),
    ...across(11, [17.2, 22.3], [17.2, 24.3], "towelpile"),
    { kind: "pest", item: "oil", at: spot(11, 27.83, 17), facing: [-1, 0], does: "basted" },
  ],
};

// ------------------------------------------------------------------ 12. Double Booked

const TEE12: Vec2 = [4, 26];
const CUP12: Vec2 = [13, 4];
const FLOOR = { x: 16, z: 15, r: 5.5 };
const STAR: Vec2 = [14.4, 18];
/** The same place, once the floor's gone half way round. */
const RATS: Vec2 = [2 * FLOOR.x - STAR[0], 2 * FLOOR.z - STAR[1]];
const SKIRT12 = 28.75;
const OFF12 = offZ(TEE12, STAR, SKIRT12 - OFF);
const AISLE = 1;
const inAt = (z: number, side: number): Vec2 => [atZ(OFF12, STAR, z) + side * AISLE, z];
const outAt = (z: number, side: number): Vec2 => [atZ(CUP12, RATS, z) + side * AISLE, z];
/** Where a side of an aisle meets the edge of the dance floor (looking from z1 to z2). */
const edge = (side: (z: number) => Vec2, z1: number, z2: number): Vec2 => {
  for (let i = 0; i < 40; i++) {
    const m = (z1 + z2) / 2;
    if (Math.hypot(side(m)[0] - FLOOR.x, m - FLOOR.z) < FLOOR.r) z1 = m;
    else z2 = m;
  }
  return side(z1);
};
const [inW, inE, outW, outE] = [edge((z) => inAt(z, -1), 18, 23), edge((z) => inAt(z, 1), 18, 23), edge((z) => outAt(z, -1), 12, 6.5), edge((z) => outAt(z, 1), 12, 6.5)];
const angle = ([x, z]: Vec2) => Math.atan2(z - FLOOR.z, x - FLOOR.x);
const round = (a: Vec2, b: Vec2) => arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, angle(a), angle(b) < angle(a) ? angle(b) + Math.PI * 2 : angle(b), 14);

const doubleBooked: HoleDef = {
  id: "hotel-12",
  course: "hotel",
  number: 12,
  stars: 150,
  name: "Double Booked",
  par: 4,
  tee: spot(12, ...TEE12),
  cup: spot(12, ...CUP12),
  teeAim: spot(12, 22, 26),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(12, ...STAR)],
  flyover: [spot(12, 29, 26), spot(12, 29, 3.75)],
  parSign: { at: spot(12, 1.8, 22.2, -0.07), rotation: 0.3 },
  powerups: [spot(12, 27.4, 18), spot(12, 24.6, 5.2)],
  pits: [],
  shortcutHint: "Off the padded skirting and out on to the dance floor, to stop dead on the star while the drums are rolling. (The bulbs count you in, a second each.) The floor swings half way round and sends you on to the cup. Anywhere else, or any other time, and you're shown the door.",
  pieces: [
    lay(12, [[1, 1], [32, 1], [32, 29], [1, 29], [1, 23], [26, 23], [26, 6.5], [1, 6.5]], "ballroom"),
    { ...lay(12, arcPoints(FLOOR.x, FLOOR.z, FLOOR.r, 0, Math.PI * 2, 48).slice(0, -1), "dancefloor"), risky: true },
    { ...lay(12, [inAt(19, -1), inAt(19, 1), inAt(23, 1), inAt(23, -1)], "dancefloor"), risky: true },
    { ...lay(12, [outAt(6.5, -1), outAt(6.5, 1), outAt(11, 1), outAt(11, -1)], "dancefloor"), risky: true },
    ...walls(place(12, [inAt(23, 1), [26, 23], [26, 6.5], outAt(6.5, 1)])),
    ...walls(place(12, [inAt(23, -1), [1, 23], [1, 29], [32, 29], [32, 1], [1, 1], [1, 6.5], outAt(6.5, -1)])),
    ...walls(place(12, [inAt(23, 1), inE])),
    ...walls(place(12, [inAt(23, -1), inW])),
    ...walls(place(12, [outAt(6.5, 1), outE])),
    ...walls(place(12, [outAt(6.5, -1), outW])),
    ...walls(place(12, round(inW, outW))),
    ...walls(place(12, round(outE, inE))),
    { kind: "wall", from: flat(12, FLOOR.x - FLOOR.r, FLOOR.z), to: flat(12, FLOOR.x + FLOOR.r, FLOOR.z), y: 0, height: 0.9, thickness: 0.24, hidden: true },
    ...bank(12, [32, 29], -1, -1, 3, 3, "presents"),
    ...bank(12, [32, 1], -1, 1, 3, 2.75, "chairs"),
    ...buffer(12, [OFF12[0] - 1.1, SKIRT12], [OFF12[0] + 1.1, SKIRT12]),
    {
      kind: "dancefloor", at: flat(12, FLOOR.x, FLOOR.z), radius: FLOOR.r, star: flat(12, ...STAR), catch: 0.55,
      way: { z: 22.3 + AT[12][1], x1: inAt(22.3, -1)[0] + AT[12][0], x2: inAt(22.3, 1)[0] + AT[12][0] },
      out: { z: 7.4 + AT[12][1], x1: outAt(7.4, -1)[0] + AT[12][0], x2: outAt(7.4, 1)[0] + AT[12][0] },
      door: spot(12, 5, 24.8), bulbs: spot(12, 5.2, 11), period: 12, swing: 1.6, roll: 1.1, pace: 6.9,
    },
    ...thing(12, "toptable", 15.2, 25, 0.85, 1.2),
    ...thing(12, "conga", 23.4, 28.1, 0.7, 1.8, 1.57),
    ...thing(12, "flipchart", 28.6, 13, 0.8, 2.2, -0.5),
    ...thing(12, "cake", 20.6, 2.2, 0.8, 2),
    { kind: "pest", item: "cymbal", at: spot(12, 31.83, 19), facing: [-1, 0], does: "congaed" },
  ],
};

export const LEISURE: HoleDef[] = [towelsDown, deepTissue, doubleBooked];
