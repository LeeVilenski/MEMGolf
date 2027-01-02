// Holes 10 to 12: down on the Moon. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import type { HoleDef, Vec2 } from "../types";
import { walls } from "../build";
import { as, bank, box, flat, mitre, patch, place, planter, solid, spot } from "./plan";

const LANE = mitre(5);

// ------------------------------------------------------------------ 10. One Small Putt

/** From the tee, over the lip of the ramp, to the flag. */
const JUMP: Vec2 = [0.5131, -0.8583];

const oneSmallPutt: HoleDef = {
  id: "space-10",
  course: "space",
  number: 10,
  name: "One Small Putt",
  catches: 0,
  // Moon hills: over one, then a bigger one after the bend.
  contours: { y: 0, shapes: [terrace(flat(10, 12, 17), flat(10, 14.5, 25), 0.7, [3.4, 0, 3.4, 0]), terrace(flat(10, 24, 11), flat(10, 30.5, 13), 0.9, [0, 5, 0, 5])] },
  par: 4,
  tee: spot(10, 3, 21.2),
  cup: spot(10, 14, 2.8),
  teeAim: spot(10, 5.75, 16.6),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(10, 27, 21.2), spot(10, 27, 2.8)],
  parSign: { at: spot(10, -1.2, 18.6, -0.07), rotation: 0.5 },
  powerups: [spot(10, 28, 12), spot(10, 12.5, 22.4)],
  pits: [place(10, patch(14.6, 12, 8.4, 5.4, 26))],
  shortcutHint: "Up the ramp and off it, over the crater. You can't stop on the green, but the flag's as good as a wall, just after the lander's puffed and turned it to face you: hit it and the ball drops straight into the cup.",
  pieces: [
    as(10, [[0.5, 18.7], [24.5, 18.7], [24.5, 5.3], [9, 5.3], [9, 0.3], [29.5, 0.3], [29.5, 23.7], [0.5, 23.7]], "regolith"),
    // The ramp.
    { ...as(10, [[3.86, 18.7], [5.11, 16.22], [6.39, 16.98], [5.36, 18.7]], "hullplate"), risky: true },
    ...walls(place(10, [[3.7, 18.7], [0.5, 18.7], [0.5, 23.7], [29.5, 23.7], [29.5, 0.3]])),
    ...walls(place(10, [[5.5, 18.7], [24.5, 18.7], [24.5, 5.3], [9, 5.3], [9, 0.3]])),
    // (High enough for one that's come in a bit long.)
    ...walls(place(10, [[9, 0.3], [21, 0.3]]), { height: 1.5 }),
    ...walls(place(10, [[21, 0.3], [29.5, 0.3]])),
    ...bank(flat(10, 29.5, 23.7), -1, -1, LANE, "rocks"),
    ...bank(flat(10, 29.5, 0.3), -1, 1, LANE, "rocks"),
    ...planter(10, [19, 1.2], [19, 4.1], "boulders"),
    { kind: "leap", at: flat(10, 5.75, 16.6), dir: JUMP, half: 0.75, run: 2.3, flag: { at: flat(10, 14.2, 2.46), half: 0.8, low: 0.15, high: 1.6 } },
    // A little one, to cut the corner.
    { kind: "leap", at: flat(10, 21.4, 20), dir: [0.6, -0.8], half: 0.8, run: 1.6 },
    { kind: "lander", at: flat(10, 20.6, 8.6), period: 6 },
    { kind: "spill", over: [flat(10, 9, 0)[0], flat(10, 0, 18.7)[1], flat(10, 24, 0)[0], flat(10, 0, 23.7)[1]], wet: true, what: "dust" },
    { kind: "button", at: spot(10, 24.67, 11.5), facing: [1, 0], text: "THRUSTERS", colour: "#ff7a3d", does: "steamed" },
  ],
};

// ------------------------------------------------------------------ 11. Ignition

const ignition: HoleDef = {
  id: "space-11",
  course: "space",
  number: 11,
  name: "Ignition",
  catches: 0.5,
  // Up and down over the spoil heaps, all the way round to the trench.
  contours: { y: 0, shapes: [terrace(flat(11, 13, 17), flat(11, 14, 24), 0.5, [2.3, 0, 2.3, 0]), hill(flat(11, 26.2, 16.2), [3.4, 2.2], 0.4), hill(flat(11, 17.5, 9.2), [4.6, 4.6], 0.7), hill(flat(11, 10.5, 7.75), [6, 2], 0.4)] },
  par: 4,
  tee: spot(11, 9, 20.5),
  cup: spot(11, 20, 3.5),
  teeAim: spot(11, 2.94, 20.65),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(11, 25, 20.5), spot(11, 25, 12), spot(11, 10.5, 12), spot(11, 10.5, 3.5)],
  parSign: { at: spot(11, 6.4, 16.4, -0.07), rotation: 0.2 },
  powerups: [spot(11, 26.2, 16), spot(11, 19, 10.6)],
  fixedPowerups: [{ at: spot(11, 6.3, 20.57), kind: "fire", keep: true }],
  shortcutHint: "Pick up the Fire on the way past it and light it, off the drum, up the gangway and under the rocket as the count gets to nothing. A ball on fire sets it off, and the exhaust blows it down the trench: straight at the cup, if it was on the target in the middle of the pad.",
  pieces: [
    as(11, [[0, 18], [22.5, 18], [22.5, 14.5], [8, 14.5], [8, 1], [23, 1], [23, 6], [13, 6], [13, 9.5], [27.5, 9.5], [27.5, 23], [0, 23]], "regolith"),
    { ...as(11, box(1.3, 6, 4.3, 18), "hullplate"), risky: true },
    { ...as(11, box(0.3, 0.8, 5.4, 6), "airlock"), risky: true },
    { ...as(11, box(16.4, 14.5, 18.6, 18), "hullplate"), risky: true },
    ...walls(place(11, [[1.3, 18], [0, 18], [0, 23], [27.5, 23], [27.5, 9.5], [13, 9.5], [13, 6], [23, 6], [23, 1], [8, 1], [8, 14.5], [16.4, 14.5], [16.4, 18], [4.3, 18], [4.3, 6], [5.4, 6], [5.4, 0.8], [0.3, 0.8], [0.3, 6], [1.3, 6]]), { closed: true }),
    ...walls(place(11, [[18.6, 18], [22.5, 18], [22.5, 14.5], [18.6, 14.5]]), { closed: true }),
    ...bank(flat(11, 27.5, 23), -1, -1, LANE, "rocks"),
    ...bank(flat(11, 27.5, 9.5), -1, 1, LANE, "rocks"),
    ...bank(flat(11, 8, 14.5), 1, -1, LANE, "rocks"),
    ...bank(flat(11, 8, 1), 1, 1, LANE, "rocks"),
    ...planter(11, [15.6, 2.2], [15.6, 4.9], "boulders"),
    { kind: "deflector", line: place(11, [[9, 20.5], [2.94, 20.65], [2.85, 3.5]]), half: 0.5, look: "drum" },
    { kind: "rocket", pad: flat(11, 2.85, 3.4), r: 1.6, period: 10, vent: flat(11, 8.4, 3.5), out: flat(11, 25, 14) },
    { kind: "gate", from: flat(11, 16.4, 17.7), to: flat(11, 18.6, 17.7), period: 10, open: 4, phase: 2, look: "gantry" },
    { kind: "button", at: spot(11, 20.6, 18.17), facing: [0, 1], text: "HOLD", colour: "#ff3b3b", does: "held" },
  ],
};

// ------------------------------------------------------------------ 12. Nothing to See Here

const TEE: Vec2 = [13, 22];
const CUP: Vec2 = [25, 11];

const nothingToSee: HoleDef = {
  id: "space-12",
  course: "space",
  number: 12,
  name: "Nothing to See Here",
  catches: 1.8,
  contours: { y: 0, shapes: [hill(flat(12, 8.5, 22), [3, 6], 0.5), hill(flat(12, 1, 12), [4, 4.5], 0.8), terrace(flat(12, 8, -1), flat(12, 9.5, 6), 0.6, [3, 0, 3, 0])] },
  par: 4,
  tee: spot(12, ...TEE),
  cup: spot(12, ...CUP),
  teeAim: spot(12, 21, 22),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(12, 2.5, 22), spot(12, 2.5, 3), spot(12, 15, 3), spot(12, 15, 11)],
  parSign: { at: spot(12, 9, 17.6, -0.07), rotation: 0.2 },
  powerups: [spot(12, 1.4, 15), spot(12, 9, 1.8)],
  shortcutHint: "There's a flying saucer parked out in the dust with its cloak on. Every ten seconds some dust comes down on it, and there are footprints that stop at the door. Hit the flat of its hull and the ball comes off it straight at the cup.",
  pieces: [
    as(12, [[0, 0.5], [17.5, 0.5], [17.5, 8.5], [27.5, 8.5], [27.5, 13.5], [12.5, 13.5], [12.5, 5.5], [5, 5.5], [5, 19.5], [16, 19.5], [16, 24.5], [0, 24.5]], "regolith"),
    { ...as(12, [[16, 16], [22.5, 16], [22.5, 13.5], [27.5, 13.5], [27.8, 16], [27.8, 24.5], [16, 24.5]], "dust"), risky: true },
    { ...as(12, [[5, 8.4], [12.5, 6.4], [12.5, 8.8], [5, 10.8]], "dust"), risky: true, roll: 1.4 },
    ...walls(place(12, [[5, 8.25], [5, 5.5], [12.5, 5.5], [12.5, 6.25]])),
    ...walls(place(12, [[12.5, 8.95], [12.5, 13.5], [22.5, 13.5], [22.5, 16], [16, 16], [16, 19.5], [5, 19.5], [5, 10.95]])),
    ...walls(place(12, [[16, 24.5], [0, 24.5], [0, 0.5], [17.5, 0.5], [17.5, 8.5], [27.5, 8.5], [27.5, 13.5], [27.8, 16], [27.8, 24.5], [16, 24.5]])),
    ...bank(flat(12, 0, 24.5), 1, -1, LANE, "rocks"),
    ...bank(flat(12, 0, 0.5), 1, 1, LANE, "rocks"),
    ...bank(flat(12, 17.5, 0.5), -1, 1, LANE, "rocks"),
    ...bank(flat(12, 12.5, 13.5), 1, -1, LANE, "rocks"),
    ...planter(12, [20.6, 9.4], [20.6, 12.1], "boulders"),
    solid(12, 26.6, 14.9, 0.7, 1.2),
    { kind: "cloak", lines: [[21.09, 22.01], [24.6, 20.05], [22.7, 18.8]].map((s) => place(12, [TEE, s as Vec2, CUP])) },
    { kind: "roamer", item: "buggy", from: flat(12, 7.4, 6.6), to: flat(12, 7.4, 12.4), period: 7, r: 0.75 },
    { kind: "roamer", item: "buggy", from: flat(12, 10.2, 12), to: flat(12, 10.2, 5.8 + 0.4), period: 7, phase: 0.3, r: 0.75 },
    { kind: "spill", over: [flat(12, 13, 0)[0], flat(12, 0, 8.5)[1], flat(12, 27.5, 0)[0], flat(12, 0, 13.5)[1]], wet: true, what: "dust" },
    { kind: "button", at: spot(12, 0.17, 9.6), facing: [1, 0], text: "REV", colour: "#ffc23d", does: "dusted" },
  ],
};

export const MOON_HOLES: HoleDef[] = [oneSmallPutt, ignition, nothingToSee];
