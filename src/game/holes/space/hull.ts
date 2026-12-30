// Holes 7 to 9: outside, on top of the hull. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import type { HoleDef, Vec2 } from "../types";
import { arcPoints, walls } from "../build";
import { as, bank, box, flat, mitre, place, planter, spot } from "./plan";

const LANE = mitre(5);

// ------------------------------------------------------------------ 7. Catch the Sun

const catchTheSun: HoleDef = {
  id: "space-7",
  course: "space",
  number: 7,
  name: "Catch the Sun",
  catches: 0,
  // The curve of the hull. (Clear of the beam.)
  contours: { y: 0, shapes: [hill(flat(7, 13.5, 23), [3.6, 4.2], 0.5), hill(flat(7, 22.6, 11.5), [3.5, 4], 0.75)] },
  par: 4,
  tee: spot(7, 3, 21),
  cup: spot(7, 9, 2.5),
  teeAim: spot(7, 18, 21),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(7, 21.5, 21), spot(7, 21.5, 2.5)],
  parSign: { at: spot(7, -1.4, 18.4, -0.07), rotation: 0.7 },
  powerups: [spot(7, 22.4, 12), spot(7, 13, 22.2)],
  pits: [place(7, box(-3.6, 5.2, 5.5, 18.3))],
  shortcutHint: "At sunrise the three mirrors line up and the light comes past the cup, off all of them and down to the tee. While it's shining, hit the ball back up the beam, hard.",
  pieces: [
    as(7, [[0.5, 18.5], [19, 18.5], [19, 5], [5.5, 5], [5.5, 0], [24, 0], [24, 23.5], [0.5, 23.5]], "hullplate"),
    as(7, box(5.5, 5, 19, 18.5), "solar"),
    as(7, box(14.8, 0, 17.4, 5), "grip"),
    ...walls(place(7, [[9.8, 5], [5.5, 5], [5.5, 0], [24, 0], [24, 23.5], [0.5, 23.5], [0.5, 18.5], [6.4, 18.5]])),
    // The handrail round the inside, with a gap for the light at each end and one to cut the corner by.
    ...walls(place(7, [[9.8, 18.5], [16.2, 18.5]])),
    ...walls(place(7, [[19, 15.4], [19, 5], [13.5, 5]])),
    ...bank(flat(7, 24, 23.5), -1, -1, LANE, "tools"),
    ...bank(flat(7, 24, 0), -1, 1, LANE, "tools"),
    ...planter(7, [13.4, 0.3], [13.4, 3.2], "locker"),
    { kind: "mirrors", line: place(7, [[3, 21], [14.6, 15.2], [8.2, 11.4], [14.6, 7.6], [9, 2.5]]), period: 20, hold: 7, light: 2.8 },
    { kind: "button", at: spot(7, 23.83, 11.8), facing: [-1, 0], text: "CLEAN PANELS", colour: "#ffc23d", does: "wiped" },
  ],
};

// ------------------------------------------------------------------ 8. End of My Tether

const endOfMyTether: HoleDef = {
  id: "space-8",
  course: "space",
  number: 8,
  name: "End of My Tether",
  catches: 0.3,
  // Over the top of the hull, twice, and the last stretch leans.
  contours: { y: 0, shapes: [terrace(flat(8, -1, 8.5), flat(8, 6, 10.5), 0.8, [0, 3.4, 0, 4]), terrace(flat(8, 9.5, -1), flat(8, 12.5, 6), 0.6, [4, 0, 4, 0]), hill(flat(8, 22.2, 8), [3.2, 3], 0.4)] },
  par: 4,
  tee: spot(8, 2.5, 20.5),
  cup: spot(8, 19.5, 15.5),
  teeAim: spot(8, 2.5, 8),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(8, 2.5, 2.5), spot(8, 19.5, 2.5)],
  parSign: { at: spot(8, -1.2, 18.4, -0.07), rotation: 0.4 },
  powerups: [spot(8, 3.6, 10), spot(8, 11, 3.6)],
  pits: [place(8, [[5.2, 5.2], [16.8, 5.2], [16.8, 18.2], [16.8, 23], [5.2, 23]])],
  shortcutHint: "Down the open jetty, to reach the end of it just as the astronaut swings past. He takes the ball round with him, and lets go of it pointing at the cup, as fast as it came: a brisk jog gets it there.",
  pieces: [
    as(8, [[0, 0], [22, 0], [22, 18], [14, 18], [14, 13], [17, 13], [17, 5], [5, 5], [5, 23], [0, 23]], "hullplate"),
    { ...as(8, [[5, 18.32], [12.15, 15.48], [12.97, 17.52], [5, 20.69]], "airlock"), thickness: 0.25 },
    as(8, box(17, 6.4, 22, 9.2), "grip"),
    ...walls(place(8, [[5, 20.69], [5, 23], [0, 23], [0, 0], [22, 0], [22, 18], [14, 18]])),
    ...walls(place(8, [[17, 13], [17, 5], [5, 5], [5, 18.32]])),
    // The buffer.
    ...walls(place(8, [[12.15, 15.48], [12.97, 17.52]])),
    ...bank(flat(8, 0, 0), 1, 1, LANE, "tools"),
    ...bank(flat(8, 22, 0), -1, 1, LANE, "tools"),
    ...planter(8, [18.5, 10.4], [20.5, 10.4], "locker"),
    { kind: "tether", mast: flat(8, 10.5, 12.8), r: 4.2, lap: 6, meet: 1.193, drop: 1.3987, jog: [6.5, 9], hold: [5, 12], early: flat(8, 2.7, 15.4), late: flat(8, 19.4, 5.4) },
    { kind: "button", at: spot(8, 11, 0.17), facing: [0, 1], text: "WINCH IN", colour: "#ff7a3d", does: "reeled" },
  ],
};

// ------------------------------------------------------------------ 9. Is There Anybody There?

/** The rim the dish swings round inside of: a hair outside where its two ends get to. */
const RIM = arcPoints(15, 6.5, 7.2, Math.PI - 0.2384, Math.PI * 2 + 0.2384, 26);

const isThereAnybodyThere: HoleDef = {
  id: "space-9",
  course: "space",
  number: 9,
  name: "Is There Anybody There?",
  catches: 0.35,
  // Two long humps in the hull, one each side of the bend.
  contours: { y: 0, shapes: [terrace(flat(9, 8.5, 24), flat(9, 11.5, 31), 0.7, [3.5, 0, 3.5, 0]), terrace(flat(9, -1, 18), flat(9, 6, 20), 0.8, [0, 4, 0, 4.5])] },
  par: 4,
  tee: spot(9, 20, 27.5),
  cup: spot(9, 15, 6.5),
  teeAim: spot(9, 8, 27.5),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(9, 2.5, 27.5), spot(9, 2.5, 10.6)],
  parSign: { at: spot(9, 15, 31.4, -0.07), rotation: 2.2 },
  powerups: [spot(9, 3.8, 19), spot(9, 11, 28.6)],
  pits: [place(9, box(5.3, 13.3, 17.2, 24.7))],
  shortcutHint: "A dish sends anything that comes in along its axis to one spot, and that's the cup. Straight up the gangway, dead parallel to the way the dish will be pointing when the ball gets there.",
  pieces: [
    as(9, [...RIM, [22, 13], [0, 13], [0, 8.2]], "hullplate"),
    as(9, box(17.5, 13, 22, 25), "airlock"),
    as(9, [[0, 13], [5, 13], [5, 25], [26, 25], [26, 30], [0, 30]], "hullplate"),
    as(9, box(5.4, 8.2, 7.8, 13), "grip"),
    ...walls(place(9, [...RIM, [22, 25], [26, 25], [26, 30], [0, 30], [0, 8.2]]), { closed: true }),
    ...walls(place(9, box(5, 13, 17.5, 25)), { closed: true }),
    // Round the near side of the cup.
    ...walls(place(9, arcPoints(15, 6.5, 1.2, 0.6, Math.PI - 0.6, 8))),
    ...bank(flat(9, 0, 30), 1, -1, LANE, "tools"),
    ...bank(flat(9, 0, 8.2), 1, 1, mitre(4.9), "tools"),
    { kind: "radar", at: flat(9, 15, 6.5), focal: 3.8, half: 1.6, swing: 0.3, period: 16 },
    { kind: "button", at: spot(9, 0.17, 19), facing: [1, 0], text: "RETUNE", colour: "#46b983", does: "retuned" },
  ],
};

export const HULL_HOLES: HoleDef[] = [catchTheSun, endOfMyTether, isThereAnybodyThere];
