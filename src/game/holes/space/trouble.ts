// Holes 16 to 18: an asteroid, a black hole and a big red button. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import type { HoleDef, Vec2 } from "../types";
import { arcPoints, walls } from "../build";
import { GHOSTS } from "./ghosts";
import { as, bank, buffer, flat, mitre, patch, place, planter, spot } from "./plan";

const LANE = mitre(5);

// ------------------------------------------------------------------ 16. Crack Shot

const CORE: Vec2 = [17, 15.5];

const crackShot: HoleDef = {
  id: "space-16",
  course: "space",
  number: 16,
  name: "Crack Shot",
  catches: 1.5,
  // It's a lumpy one: a long haul up and over, a ridge between the rolling rocks, and up and over again.
  contours: { y: 0, shapes: [terrace(flat(16, -1, 15.5), flat(16, 7, 18), 1, [0, 6, 0, 6]), terrace(flat(16, 15.6, -1), flat(16, 17, 7), 0.6, [2.4, 0, 2.4, 0]), terrace(flat(16, 27.5, 11), flat(16, 35, 13), 0.9, [0, 5, 0, 5])] },
  par: 5,
  tee: spot(16, 3.5, 28.1),
  cup: spot(16, 25.4, 20.6),
  teeAim: spot(16, 13.5, 28),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(16, 3.5, 3.5), spot(16, 31, 3.5), spot(16, 31, 20.6)],
  parSign: { at: spot(16, 9.4, 24.6, -0.07), rotation: 0 },
  powerups: [spot(16, 4.9, 14), spot(16, 32.2, 12)],
  fixedPowerups: [{ at: spot(16, 8.6, 28.04), kind: "bomb", keep: true }],
  shortcutHint: "Pick up the Bomb on the way past, off the drilling rig and into the soft bit in the middle of the asteroid. It goes off a moment after the ball stops. The ball comes out whichever way the crack's pointing, so have it pointing at the cup.",
  pieces: [
    as(16, [[0.8, 0.8], [33.6, 0.8], [33.6, 23.2], [23, 23.2], [23, 18], [28.4, 18], [28.4, 6.2], [6.2, 6.2], [6.2, 30.8], [0.8, 30.8]], "asteroid"),
    { ...as(16, [[6.2, 26.3], [12.51, 26.3], [14.35, 19.74], [12.88, 18.68], [11.82, 15.94], [12.4, 13.07], [14.44, 10.97], [17.3, 10.31], [20.06, 11.29], [21.85, 13.61], [22.1, 16.53], [20.73, 19.12], [18.18, 20.56], [17.25, 20.51], [15.4, 27.11], [15.4, 29.9], [6.2, 29.9]], "asteroid"), risky: true },
    { ...as(16, patch(...CORE, 2.1, 2.1, 24), "dust"), roll: 8 },
    ...walls(place(16, [[6.2, 26.15], [6.2, 6.2], [28.4, 6.2], [28.4, 18], [23, 18], [23, 23.2], [33.6, 23.2], [33.6, 0.8], [0.8, 0.8], [0.8, 30.8], [6.2, 30.8], [6.2, 30.05]])),
    ...walls(place(16, [[6.2, 26.3], [12.51, 26.3], [14.35, 19.74], [12.88, 18.68], [11.82, 15.94], [12.4, 13.07], [14.44, 10.97], [17.3, 10.31], [20.06, 11.29], [21.85, 13.61], [22.1, 16.53], [20.73, 19.12], [18.18, 20.56], [17.25, 20.51], [15.4, 27.11], [15.4, 29.9], [6.2, 29.9]])),
    ...bank(flat(16, 0.8, 0.8), 1, 1, mitre(5.4), "rocks"),
    ...bank(flat(16, 33.6, 0.8), -1, 1, mitre(5.3), "rocks"),
    ...bank(flat(16, 33.6, 23.2), -1, -1, mitre(5.2), "rocks"),
    ...planter(16, [28.7, 19.2], [28.7, 21.9], "boulders"),
    { kind: "deflector", line: place(16, [[3.5, 28.1], [13.56, 27.98], CORE]), half: 0.9, look: "rig" },
    { kind: "core", at: flat(16, ...CORE), r: 1.3, period: 6, hold: 0.3 },
    { kind: "roamer", item: "rock", from: flat(16, 12, 1.5), to: flat(16, 12, 4.6), period: 9, r: 0.65 },
    { kind: "roamer", item: "rock", from: flat(16, 20.5, 5.3), to: flat(16, 20.5, 2.2), period: 11, r: 0.65 },
    { kind: "raft", from: flat(16, 25, 5.1), to: flat(16, 26.2, 18.9), period: 10, wait: 3 },
    { kind: "button", at: spot(16, 16.4, 0.97), facing: [0, 1], text: "NUDGE", colour: "#ffc23d", does: "nudged" },
  ],
};

// ------------------------------------------------------------------ 17. Déjà Vu

const DISC: Vec2 = [17.6, 15.5];

const dejaVu: HoleDef = {
  id: "space-17",
  course: "space",
  number: 17,
  name: "Déjà Vu",
  catches: 2,
  // The walkway's buckled, all the way round the outside.
  contours: { y: 0, shapes: [terrace(flat(17, 20.8, 24.5), flat(17, 21.8, 31.5), 0.7, [2.3, 0, 3, 0]), terrace(flat(17, 24.9, 14), flat(17, 31, 17), 1, [0, 6, 0, 6]), terrace(flat(17, 16.5, -1), flat(17, 19, 6), 0.7, [4.5, 0, 4.5, 0])] },
  par: 5,
  tee: spot(17, 3, 28),
  cup: spot(17, 8, 12.6),
  teeAim: spot(17, 15, 23.9),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(17, 27.5, 28), spot(17, 27.5, 3), spot(17, 8, 3)],
  parSign: { at: spot(17, -1.2, 25.2, -0.07), rotation: 0.5 },
  powerups: [spot(17, 28.6, 16), spot(17, 18, 1.8)],
  shortcutHint: "Time's coming apart round the black hole. Every fifteen seconds you can watch the perfect shot, backwards, from the cup to the tee. Hit that, the other way round.",
  pieces: [
    as(17, [[0.5, 25.5], [25, 25.5], [25, 5.5], [10.5, 5.5], [10.5, 15.5], [5.5, 15.5], [5.5, 0.5], [30, 0.5], [30, 30.5], [0.5, 30.5]], "walkway"),
    { ...as(17, [[10.5, 8], [10.5, 15.5], [10.8, 20.47], [8.64, 25.5], [18.5, 25.5], ...arcPoints(...DISC, 9, 1.47, 0.66, 8), ...arcPoints(...DISC, 9, -0.66, -2.1, 14)], "warp"), roll: 0.4, risky: true },
    ...walls(place(17, [[8.5, 25.5], [0.5, 25.5], [0.5, 30.5], [30, 30.5], [30, 0.5], [5.5, 0.5], [5.5, 15.5], [10.5, 15.5], [10.8, 20.47], [8.64, 25.5]])),
    ...walls(place(17, [[18.5, 25.5], [25, 25.5], [25, 5.5], [10.5, 5.5], [10.5, 8]])),
    ...walls(place(17, [[18.5, 25.5], ...arcPoints(...DISC, 9, 1.47, 0.66, 8)]), { style: "shield", height: 0.5, hidden: true, thickness: 0.2 }),
    ...walls(place(17, [...arcPoints(...DISC, 9, -0.66, -2.1, 14), [10.5, 8]]), { style: "shield", height: 0.5, hidden: true, thickness: 0.2 }),
    ...buffer(17, [24.83, 9.9], [24.83, 21.1]),
    ...bank(flat(17, 30, 30.5), -1, -1, LANE, "bridge"),
    ...bank(flat(17, 30, 0.5), -1, 1, LANE, "bridge"),
    ...bank(flat(17, 5.5, 0.5), 1, 1, LANE, "bridge"),
    ...planter(17, [6.6, 8.6], [9.4, 8.6], "console"),
    { kind: "well", at: place(17, [[17.6, 17.16], [17.6, 15.24], [17.6, 15.67]]), pull: [110, 170, 60], r: 1.25, disc: flat(17, ...DISC), rim: 9, ghosts: GHOSTS.map((g) => place(17, g)), every: 0.1, period: 15 },
    { kind: "button", at: spot(17, 29.83, 9), facing: [-1, 0], text: "WIND BACK", colour: "#8d63d6", does: "wound" },
  ],
};

// ------------------------------------------------------------------ 18. Do Not Press

const doNotPress: HoleDef = {
  id: "space-18",
  course: "space",
  number: 18,
  name: "Do Not Press",
  catches: 1.3,
  // The bridge has a list to it, by the cup.
  contours: { y: 0, shapes: [terrace(flat(18, 7, 25), flat(18, 8.6, 32), 0.6, [2.2, 0, 2.2, 0]), terrace(flat(18, -1, 19), flat(18, 6, 21), 0.8, [0, 4.5, 0, 4.5]), hill(flat(18, 1.3, 8.5), [3.6, 3], 0.4), terrace(flat(18, 9, -1), flat(18, 11, 6), 0.7, [4, 0, 4, 0]), terrace(flat(18, 23.5, 9.5), flat(18, 25, 16.5), 0.7, [3.5, 0, 3.5, 0]), hill([433.5, 922.8], [5, 5.5], 0.18)], tilted: 1 },
  par: 6,
  tee: spot(18, 15, 28.5),
  cup: spot(18, 31, 23.4),
  teeAim: spot(18, 26.9, 25.5),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(18, 2.5, 28.5), spot(18, 2.5, 3), spot(18, 17.5, 3), spot(18, 17.5, 13), spot(18, 31, 13)],
  parSign: { at: spot(18, 12, 32.6, -0.07), rotation: 0.2 },
  powerups: [spot(18, 3.8, 18), spot(18, 11, 1.8)],
  shortcutHint: "The cleaner lifts the cover off the button every ten seconds. Press it, hard: the ball comes back off it and through the escape hatch before that shuts, and the pod goes once round the station and lands in the shuttle bay, with the ball in the cup.",
  pieces: [
    as(18, [[0, 0.5], [20, 0.5], [20, 10.5], [33.5, 10.5], [33.5, 26], [28.5, 26], [28.5, 15.5], [15, 15.5], [15, 5.5], [5, 5.5], [5, 26], [11, 26], [11, 20.5], [27, 20.5], [27, 31], [0, 31]], "flightdeck"),
    { ...as(18, [[5, 11.7], [15, 8.5], [15, 10.6], [5, 13.8]], "airlock"), risky: true },
    ...walls(place(18, [[17.35, 20.5], [27, 20.5], [27, 31], [0, 31], [0, 0.5], [20, 0.5], [20, 10.5], [33.5, 10.5], [33.5, 26], [28.5, 26], [28.5, 15.5], [15, 15.5], [15, 10.75]])),
    ...walls(place(18, [[15, 8.35], [15, 5.5], [5, 5.5], [5, 11.55]])),
    ...walls(place(18, [[5, 13.95], [5, 26], [11, 26], [11, 20.5], [16.65, 20.5]])),
    ...bank(flat(18, 0, 31), 1, -1, LANE, "bridge"),
    ...bank(flat(18, 0, 0.5), 1, 1, LANE, "bridge"),
    ...bank(flat(18, 20, 0.5), -1, 1, LANE, "bridge"),
    ...bank(flat(18, 15, 15.5), 1, -1, LANE, "bridge"),
    ...bank(flat(18, 33.5, 10.5), -1, 1, LANE, "bridge"),
    ...planter(18, [29.6, 18.6], [32.4, 18.6], "console"),
    { kind: "alarm", line: place(18, [[15, 28.5], [26.5, 25.46], [17, 20.6]]), period: 10, open: 3, push: 7, hatch: { z: flat(18, 0, 20.5)[1], x1: flat(18, 16.6, 0)[0], x2: flat(18, 17.4, 0)[0], secs: 2 } },
    { kind: "gate", from: flat(18, 5.3, 13.7), to: flat(18, 5.3, 11.6), period: 6, open: 2, look: "fan" },
  ],
};

export const TROUBLE_HOLES: HoleDef[] = [crackShot, dejaVu, doNotPress];

