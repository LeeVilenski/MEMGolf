// Holes 13 to 15: aboard a flying saucer. They've been very welcoming. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import type { HoleDef, Vec2 } from "../types";
import { walls } from "../build";
import { as, bank, box, buffer, flat, mitre, patch, place, planter, spot } from "./plan";

const LANE = mitre(5);

// ------------------------------------------------------------------ 13. Holy Cow

const BEAM: Vec2 = [9.2, 3.3];

const holyCow: HoleDef = {
  id: "space-13",
  course: "space",
  number: 13,
  name: "Holy Cow",
  catches: 1.5,
  // (They never did land it level.)
  contours: { y: 0, shapes: [hill(flat(13, 28, 12), [3.4, 4.2], 0.8), terrace(flat(13, 20.4, 19.6), flat(13, 21.4, 26), 0.6, [3, 0, 3, 0]), hill(flat(13, 13, 17.5), [3.5, 2.6], 0.4), terrace(flat(13, 8.5, 9), flat(13, 9.5, 16), 0.6, [3, 0, 3, 0]), hill([0.5, -579], [5, 5.5], 0.18)], tilted: 1 },
  par: 5,
  tee: spot(13, 27, 3),
  cup: spot(13, 3, 22),
  teeAim: spot(13, 20.4, 6.7),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(13, 27, 22.5), spot(13, 15, 22.5), spot(13, 15, 12.5), spot(13, 3, 12.5)],
  parSign: { at: spot(13, 31, 1.4, -0.07), rotation: -0.5 },
  powerups: [spot(13, 28.2, 12), spot(13, 9.5, 13.6)],
  shortcutHint: "They've come four light years for a cow. Off the water trough and through the oil and the ball comes out black and white. Stop it under the beam as it comes round, and up it goes, and down on to their doormat, which is where the cup is.",
  pieces: [
    as(13, [[24.5, 0.5], [29.5, 0.5], [29.5, 25], [12.5, 25], [12.5, 15], [5.5, 15], [5.5, 25], [0.5, 25], [0.5, 10], [17.5, 10], [17.5, 20], [24.5, 20]], "saucer"),
    as(13, box(5, 0.5, 24.5, 7.6), "pasture"),
    { ...as(13, [[17.5, 16.1], [24.5, 17.1], [24.5, 19.1], [17.5, 18.1]], "pasture"), risky: true },
    ...walls(place(13, [[24.5, 16.95], [24.5, 7.6], [5, 7.6], [5, 0.5], [29.5, 0.5], [29.5, 25], [12.5, 25], [12.5, 15], [5.5, 15], [5.5, 25], [0.5, 25], [0.5, 10], [17.5, 10], [17.5, 15.95]])),
    ...walls(place(13, [[17.5, 18.25], [17.5, 20], [24.5, 20], [24.5, 19.25]])),
    ...bank(flat(13, 29.5, 25), -1, -1, LANE, "aliens"),
    ...bank(flat(13, 12.5, 25), 1, -1, LANE, "aliens"),
    ...bank(flat(13, 17.5, 10), -1, 1, LANE, "aliens"),
    ...bank(flat(13, 0.5, 10), 1, 1, LANE, "aliens"),
    ...planter(13, [1.6, 17.6], [4.4, 17.6], "probe"),
    { kind: "deflector", line: place(13, [[27, 3], [20.42, 6.74], BEAM]), half: 0.9, look: "trough" },
    { kind: "abductor", oil: [flat(13, 16, 0)[0], flat(13, 0, 5.3)[1], 1.6, 0.75], at: flat(13, ...BEAM), r: 0.45, period: 9, on: 0.8, over: [flat(13, 5, 0)[0], flat(13, 0, 0.5)[1], flat(13, 24.5, 0)[0], flat(13, 0, 7.6)[1]] },
    ...([[7, 6.3], [13.6, 1.9], [21.6, 1.9]] as Vec2[]).map(([x, z], i) => ({ kind: "roamer" as const, item: "cow" as const, from: flat(13, x, z), to: flat(13, x + 0.25, z), period: 11 + i * 2, r: 0.85 })),
    { kind: "gate", from: flat(13, 24.1, 17), to: flat(13, 24.1, 19.1), period: 9, open: 3, phase: 4, look: "cattle" },
    { kind: "spill", over: [flat(13, 12.7, 0)[0], flat(13, 0, 12.4)[1], flat(13, 17.3, 0)[0], flat(13, 0, 19)[1]], what: "oil" },
    { kind: "button", at: spot(13, 21, 24.83), facing: [0, -1], text: "OIL", colour: "#8d63d6", does: "slicked" },
  ],
};

// ------------------------------------------------------------------ 14. Close Encounter

const HALL: Vec2[] = [[10.83, 6.05], [21.17, 6.05], [26.34, 15], [21.17, 23.95], [10.83, 23.95], [5.66, 15]];
const FROM: Vec2 = [14, 26.26];
const TO: Vec2 = [24.5, 22.8];

const closeEncounter: HoleDef = {
  id: "space-14",
  course: "space",
  number: 14,
  name: "Close Encounter",
  catches: 1.5,
  // A bulge half way along each side of the ring.
  contours: { y: 0, shapes: [hill(flat(14, 6.1, 20.7), [2.3, 2.3], 0.5), hill(flat(14, 6.2, 9.3), [2.3, 2.3], 0.5), hill(flat(14, 16, 3.7), [2.3, 2.3], 0.5), hill(flat(14, 25.8, 9.4), [2.3, 2.3], 0.5)] },
  par: 5,
  tee: spot(14, ...FROM),
  cup: spot(14, ...TO),
  teeAim: spot(14, 16.5, 17),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(14, 9.23, 26.73), spot(14, 2.46, 15), spot(14, 9.23, 3.27), spot(14, 22.77, 3.27), spot(14, 29.54, 15)],
  parSign: { at: spot(14, 18.7, 27.6, -0.07), rotation: -0.3 },
  powerups: [spot(14, 5.9, 8.2), spot(14, 16, 4.6)],
  shortcutHint: "They only want to talk, in tune. The bumpers light up in the order to play them: off all three without a wrong note, and the door opens on the cup.",
  pieces: [
    as(14, [[2.51, 11.25], [2.41, 18.59], [6.17, 25.1], [12.68, 28.56], [17.43, 28.56], [16.94, 23.95], [10.83, 23.95], [5.66, 15], [10.83, 6.05], [21.17, 6.05], [26.34, 15], [21.76, 22.93], [24.73, 27.01], [29.39, 18.93], [29.67, 11.56], [26, 5.19], [19.68, 1.44], [12.5, 1.44], [6.1, 5.03]], "saucer"),
    { ...as(14, HALL, "disco"), roll: 0.6, risky: true },
    ...walls(place(14, [[2.41, 18.59], [6.17, 25.1]])),
    ...walls(place(14, [[12.68, 28.56], [17.43, 28.56], [16.94, 23.95]])),
    ...walls(place(14, [[21.76, 22.93], [24.73, 27.01], [29.39, 18.93]])),
    ...walls(place(14, [[29.67, 11.56], [26, 5.19]])),
    ...walls(place(14, [[19.68, 1.44], [12.5, 1.44]])),
    ...walls(place(14, [[6.1, 5.03], [2.51, 11.25]])),
    ...buffer(14, [2.51, 11.25], [2.41, 18.59]),
    ...buffer(14, [6.17, 25.1], [12.68, 28.56]),
    ...buffer(14, [29.39, 18.93], [29.67, 11.56]),
    ...buffer(14, [26, 5.19], [19.68, 1.44]),
    ...buffer(14, [12.5, 1.44], [6.1, 5.03]),
    ...walls(place(14, [[15.8, 23.95], [21.17, 23.95], [21.76, 22.93]])),
    ...walls(place(14, [[23, 20.78], [26.34, 15], [21.17, 6.05], [10.83, 6.05], [5.66, 15], [10.83, 23.95], [13.3, 23.95]])),
    ...planter(14, [25.6, 19.7], [27.9, 21], "probe"),
    {
      kind: "tune",
      lines: ([[[17.6, 15.2], [11.61, 12.39], [13.21, 18.61]], [[21.61, 13.9], [20.07, 9.21], [13.03, 18.12]], [[18.5, 17.77], [11.84, 8.88], [13.26, 18.27]]] as Vec2[][]).map((l) => place(14, [FROM, ...l, TO])),
      door: [flat(14, 23, 20.78), flat(14, 21.76, 22.93)],
      hall: place(14, HALL),
      out: flat(14, 4.1, 13.6),
    },
    { kind: "button", at: spot(14, 16, 1.61), facing: [0, 1], text: "SHOUT", colour: "#ff5ea8", does: "jarred" },
  ],
};

// ------------------------------------------------------------------ 15. They Come in Rows

const theyComeInRows: HoleDef = {
  id: "space-15",
  course: "space",
  number: 15,
  name: "They Come in Rows",
  contours: { y: 0, shapes: [hill(flat(15, 8, 29.4), [3, 3.8], 0.6), hill(flat(15, 1.6, 15.1), [3.4, 2.4], 0.5), hill(flat(15, 15.8, 1), [3.6, 4.4], 0.7), hill(flat(15, 28, 12), [3, 2.2], 0.35)] },
  par: 5,
  tee: spot(15, 13, 28),
  cup: spot(15, 25.5, 16.5),
  teeAim: spot(15, 15.4, 12.8),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(15, 2.5, 28), spot(15, 2.5, 3), spot(15, 25.5, 3)],
  parSign: { at: spot(15, 20.8, 28.6, -0.07), rotation: -0.4 },
  powerups: [spot(15, 3.8, 9), spot(15, 17, 1.8)],
  fixedPowerups: [{ at: spot(15, 13.45, 25.2), kind: "spring", keep: true }],
  shortcutHint: "Pick up the Spring, up between the shields and through the gap in the rows as they step aside, and jump as the red saucer goes over the top. It drops the ball by the cup.",
  pieces: [
    as(15, [[0, 0.5], [28, 0.5], [28, 19], [23, 19], [23, 5.5], [5, 5.5], [5, 25.5], [19, 25.5], [19, 30.5], [0, 30.5]], "saucer"),
    { ...as(15, box(5, 5.5, 23, 25.5), "arcade"), risky: true },
    ...as15("goo", [[1.7, 18.6], [3.5, 11.6], [13, 4]]),
    ...walls(place(15, [[19, 25.5], [19, 30.5], [0, 30.5], [0, 0.5], [28, 0.5], [28, 19], [23, 19]])),
    ...walls(place(15, [[5, 25.5], [5, 5.5], [23, 5.5], [23, 25.5], [19, 25.5]])),
    ...bank(flat(15, 0, 30.5), 1, -1, LANE, "aliens"),
    ...bank(flat(15, 0, 0.5), 1, 1, LANE, "aliens"),
    ...bank(flat(15, 28, 0.5), -1, 1, LANE, "aliens"),
    ...planter(15, [24.1, 9.4], [26.9, 9.4], "probe"),
    // Their shields, or what's left of them. (Ours, really.)
    ...[7.4, 11, 17.2, 20.6].map((x) => as15wall(x)).flat(),
    { kind: "invaders", cols: [7.6, 9.95, 12.3, 17, 19.35].map((x) => flat(15, x, 0)[0]), rows: [17.4, 14.9, 12.4].map((z) => flat(15, 0, z)[1]), hall: [flat(15, 5, 0)[0], flat(15, 0, 5.5)[1], flat(15, 23, 0)[0], flat(15, 0, 25.2)[1]], saucer: { z: flat(15, 0, 8.4)[1], period: 12, pass: 5 }, out: flat(15, 2.6, 24.4) },
    { kind: "spill", over: [flat(15, 23.1, 0)[0], flat(15, 0, 6)[1], flat(15, 27.9, 0)[0], flat(15, 0, 14)[1]], wet: true, what: "goo" },
    { kind: "button", at: spot(15, 0.17, 15), facing: [1, 0], text: "INSERT COIN", colour: "#4dd06a", does: "taunted" },
  ],
};
function as15(surface: "goo", at: Vec2[]) {
  return at.map(([x, z]) => as(15, patch(x, z, 1.15, 0.95, 16), surface));
}
function as15wall(x: number): HoleDef["pieces"] {
  return [{ kind: "wall", from: flat(15, x - 0.65, 21.8), to: flat(15, x + 0.65, 21.8), y: 0, height: 0.9, thickness: 1.3, hidden: true }];
}

export const VISITOR_HOLES: HoleDef[] = [holyCow, closeEncounter, theyComeInRows];

