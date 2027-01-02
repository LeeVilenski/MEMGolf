// Holes 4 to 6: reception, the front door and breakfast. (See plan.ts for how they fit together.)
import { hill, terrace } from "../contours";
import { arcPoints, walls } from "../build";
import type { HoleDef, Vec2 } from "../types";
import { AT, bank, box, flat, lay, oblong, place, rope, spot, thing } from "./plan";

// ------------------------------------------------------------------ 4. Please Ring for Service

const TEE4: Vec2 = [4, 24];
const CUP4: Vec2 = [15.5, 3.75];
/** The last rope, and the wall it carries on from (the tube comes out through that). */
const NOTCH = 7.2;
/** The ramp of suitcases, along the front of the desk. */
const RAMP = { foot: 18.8, end: 21.4, z: 23.2, half: 0.5 };

const pleaseRing: HoleDef = {
  id: "hotel-4",
  course: "hotel",
  number: 4,
  stars: 42,
  name: "Please Ring for Service",
  catches: 1.6,
  // Rucks in the carpet: along the desk, round the bend, and one in each length of the queue.
  contours: { y: 0, shapes: [hill(flat(4, 13, 28), [5, 3.3], 0.5), hill(flat(4, 25.2, 19), [3.1, 3], 0.6), hill(flat(4, 17, 11.85), [2.4, 1.5], 0.3), hill(flat(4, 10, 8.75), [2.4, 1.5], 0.3), hill(flat(4, 5, 4), [2.6, 2.8], 0.4)] },
  par: 5,
  tee: spot(4, ...TEE4),
  cup: spot(4, ...CUP4),
  teeAim: spot(4, 14, 23.8),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(4, 19, 23.2), spot(4, 21.4, 23.2, 2)],
  flyover: [spot(4, 25, 25), spot(4, 25, 15.5), spot(4, 3, 15.5), spot(4, 3, 11.85), spot(4, 26, 11.85), spot(4, 26, 8.75), spot(4, 3, 8.75), spot(4, 3, 4)],
  parSign: { at: spot(4, -0.2, 21.4, -0.07), rotation: 0.5 },
  powerups: [spot(4, 26.4, 19.6), spot(4, 2.4, 10.3)],
  pits: [],
  shortcutHint: "Never mind the bell. Hit it flat out and dead straight, down the front of the desk and up the ramp of suitcases: it flies off the end into the mouth of the message tube, goes round the ceiling and comes out behind the desk. The nearer the middle of the ramp, the straighter it rolls out at the cup.",
  pieces: [
    lay(4, [[1, 28], [28, 28], [28, NOTCH], [21, NOTCH], [21, 1], [1, 1], [1, 17.5], [22, 17.5], [22, 22], [1, 22]], "foyer"),
    ...walls(place(4, [[1, 22], [22, 22], [22, 17.5], [1, 17.5], [1, 1], [21, 1], [21, NOTCH], [28, NOTCH], [28, 28], [1, 28], [1, 22]])),
    ...walls(place(4, [[RAMP.foot, RAMP.z - RAMP.half - 0.1], [RAMP.end, RAMP.z - RAMP.half - 0.1], [RAMP.end, RAMP.z + RAMP.half + 0.1], [RAMP.foot, RAMP.z + RAMP.half + 0.1]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...bank(4, [28, 28], -1, -1, 3, 3, "luggage"),
    // The queue: from one end to the other and back, twice. Or there's a gap in each rope where somebody's leaned on it, all in a line.
    ...rope(4, [5, 13.4], [9.3, 13.4]), ...rope(4, [11, 13.4], [20.7, 13.4]), ...rope(4, [22.3, 13.4], [27.85, 13.4]),
    ...rope(4, [1.15, 10.3], [6.8, 10.3]), ...rope(4, [8.4, 10.3], [13.4, 10.3]), ...rope(4, [15, 10.3], [18.8, 10.3]), ...rope(4, [20.4, 10.3], [24, 10.3]),
    ...rope(4, [5, NOTCH], [11, NOTCH]), ...rope(4, [12.6, NOTCH], [16.9, NOTCH]), ...rope(4, [18.5, NOTCH], [20.9, NOTCH]),
    {
      kind: "airpost", desk: oblong(4, [1, 17.5, 22, 22]), ramp: { foot: RAMP.foot + AT[4][0], end: RAMP.end + AT[4][0], z: RAMP.z + AT[4][1], half: RAMP.half }, bell: spot(4, 17.6, 21, 1.5),
      tube: [spot(4, 21.7, 23.2, 1.75), spot(4, 23.4, 23.2, 1.9), spot(4, 23.4, 23.2, 5.2), spot(4, 10, 20.6, 5.2), spot(4, 10, 18.8, 5.2), spot(4, 20.6, 18.8, 5.2), spot(4, 20.6, 9.4, 5.2), spot(4, 24.4, 9.4, 5.2), spot(4, 24.4, 3.75, 5.2), spot(4, 22.6, 3.75, 5.2), spot(4, 22.2, 3.75, 0.45), spot(4, 20.5, 3.75, 0.3)],
      period: 7,
    },
    ...thing(4, "trolley", 9.4, 26.9, 0.7, 1.4),
    ...thing(4, "queuer", 12.6, 11.85, 0.45, 1.8, 1.4),
    ...thing(4, "suitcases", 5.6, 8.75, 0.7, 1.3),
    ...thing(4, "palm", 8.4, 3.2, 0.62, 1.6),
    { kind: "mover", from: spot(4, 6.5, 15.5), to: spot(4, 18.5, 15.5), period: 9, dwell: 0.6, style: "porter", size: [1.6, 1.5, 0.8] },
    { kind: "pest", item: "porterbell", at: spot(4, 16.5, 17.33), facing: [0, -1], does: "dinged" },
  ],
};

// ------------------------------------------------------------------ 5. Going Round Again

const TEE5: Vec2 = [6.4, 25.6];
const CUP5: Vec2 = [3, 4];
const DOOR = { at: [10, 16] as Vec2, r: 3.4, x1: 8.6, x2: 11.4, z: 19.4 };
/** The turning circle, out at the front. */
const ROUND = { x: 23, z: 19.5, r: 8 };
/** The drive goes in at the side from there, and bends round to the mat. */
const DRIVE = { x1: 25.5, x2: 31, z: 6.5 };
const leaves = Math.sqrt(ROUND.r ** 2 - (DRIVE.x1 - ROUND.x) ** 2);
/** The inside of the circle's edge, from the pavement round to the drive; and the outside of it. */
const inner = arcPoints(ROUND.x, ROUND.z, ROUND.r, Math.PI - Math.asin((20 - ROUND.z) / ROUND.r), Math.PI * 2 - Math.acos((DRIVE.x1 - ROUND.x) / ROUND.r), 22);
const outer = arcPoints(ROUND.x, ROUND.z, ROUND.r, 0, Math.PI / 2, 18);
const bend = arcPoints(DRIVE.x1, DRIVE.z, DRIVE.x2 - DRIVE.x1, -Math.PI / 2, 0, 14);

const goingRound: HoleDef = {
  id: "hotel-5",
  course: "hotel",
  number: 5,
  stars: 54,
  name: "Going Round Again",
  // A sleeping policeman or two on the drive, and the hall's no flatter.
  contours: { y: 0, shapes: [hill(flat(5, 14, 27), [2.6, 4], 0.4), hill(flat(5, 28.3, 8.6), [2.9, 3.1], 0.5), terrace(flat(5, 18, 0), flat(5, 20.5, 8), 0.7, [3, 0, 3, 0]), hill(flat(5, 12.6, 1), [2.2, 3.6], 0.35)] },
  par: 4,
  tee: spot(5, ...TEE5),
  cup: spot(5, ...CUP5),
  teeAim: spot(5, 14, 23.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(5, 10, 18)],
  flyover: [spot(5, 19, 24.2), spot(5, 26, 23.6), spot(5, 28.2, 18), spot(5, 28.2, 8), spot(5, 25, 4)],
  parSign: { at: spot(5, -0.2, 21.6, -0.07), rotation: 0.5 },
  powerups: [spot(5, 18.2, 15.6), spot(5, 18.4, 5.4)],
  pits: [],
  shortcutHint: "Straight in at the revolving door. Nobody's turning it: your ball does, so it's all in how hard you push. A gentle one gets a quarter of the way and is let back out. Too hard, and it's all the way round and back on the pavement. In between, it goes three quarters of the way and is flung out down the side, off the kick plate to the mat.",
  pieces: [
    lay(5, [[1, 20], ...inner, [DRIVE.x2, ROUND.z - leaves], ...outer, [1, 27.5]], "forecourt"),
    lay(5, [[1, 1], ...bend, [DRIVE.x2, ROUND.z - leaves], [DRIVE.x1, ROUND.z - leaves], [DRIVE.x1, 7], [1, 7]], "foyer"),
    { ...lay(5, box(DOOR.x1, 18.7, DOOR.x2, 20), "drum"), risky: true },
    { ...lay(5, [[1, 7], [5, 7], [5, 14.6], [6.8, 14.6], [6.8, 17.4], [1, 17.4]], "foyer"), risky: true },
    ...walls(place(5, [[DOOR.x2, 20], ...inner, [DRIVE.x1, 7], [5, 7], [5, 14.6], [6.8, 14.6]])),
    ...walls(place(5, [[6.8, 17.4], [1, 17.4], [1, 1], ...bend, ...outer, [1, 27.5], [1, 20], [DOOR.x1, 20]])),
    ...walls(place(5, [[DOOR.x1, 20], [DOOR.x1, 18.7], [DOOR.x2, 18.7], [DOOR.x2, 20]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(5, [[6.8, 14.6], [6.8, 17.4]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...bank(5, [1, 17.4], 1, -1, 2, 1.4, "papers"),
    { kind: "revolving", at: flat(5, ...DOOR.at), radius: DOOR.r, mouth: { z: DOOR.z + AT[5][1], x1: DOOR.x1 + AT[5][0], x2: DOOR.x2 + AT[5][0] }, exit: { x: 6.6 + AT[5][0], z1: 14.6 + AT[5][1], z2: 17.4 + AT[5][1] }, plate: flat(5, 3, 16.18) },
    // Round and round the fountain, looking for a fare.
    ...thing(5, "fountain", ROUND.x, ROUND.z, 2.8, 1.2),
    { kind: "parade", who: "taxi", path: place(5, arcPoints(ROUND.x, ROUND.z, 5.4, 0, Math.PI * 2, 16).slice(0, -1)), loop: true, speed: 4.5, at: [0], r: 0.62, half: 0.75 },
    ...thing(5, "doorman", 13.4, 21.2, 0.5, 1.9),
    ...thing(5, "umbrellas", 26.7, 9.4, 0.6, 1.3),
    ...thing(5, "newspapers", 15.1, 2.1, 0.65, 1.3),
    ...thing(5, "newspapers", 10.4, 5.5, 0.65, 1.3),
    { kind: "pest", item: "pushplate", at: spot(5, 19, 1.17), facing: [0, 1], does: "hurried" },
  ],
};

// ------------------------------------------------------------------ 6. All You Can Eat

const TEE6: Vec2 = [3, 4];
const CUP6: Vec2 = [13.5, 11.75];
const SLOT = { x: 13.5, z1: 21.9, z2: 23.1 };
const MACHINE = { x2: 18.4, z2: 23.6 };
const CHUTE = { x1: 12.3, x2: 14.7, z: 14.5 };

const allYouCanEat: HoleDef = {
  id: "hotel-6",
  course: "hotel",
  number: 6,
  stars: 66,
  name: "All You Can Eat",
  catches: 1.6,
  // (Off the line from the first bend to the toaster.)
  contours: { y: 0, shapes: [hill(flat(6, 6, 12.5), [1.7, 3], 0.4), hill(flat(6, 0.9, 8.5), [1.6, 2.5], 0.35), hill(flat(6, 10, 26.6), [2.6, 2.6], 0.4), hill(flat(6, 26, 17.4), [2.6, 2.5], 0.5), terrace(flat(6, 17.8, 8), flat(6, 19.4, 15.5), 0.5, [2.6, 0, 2.6, 0])] },
  par: 4,
  tee: spot(6, ...TEE6),
  cup: spot(6, ...CUP6),
  teeAim: spot(6, 3.9, 14),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(6, 13.5, 22.5)],
  flyover: [spot(6, 4.4, 24), spot(6, 25, 24), spot(6, 25, 11.75)],
  parSign: { at: spot(6, -1.1, 4.6, -0.07), rotation: 2.75 },
  powerups: [spot(6, 4.9, 12.6), spot(6, 26.6, 15)],
  pits: [],
  shortcutHint: "When the egg timer pings, putt: off the bank at the first bend, nearer the inside than usual, and into the toaster at the belt's own pace while there's no toast in the way. Twice round, red hot, and off the end: it melts through the butter and rolls on to the cup.",
  pieces: [
    lay(6, [[1, 1], [6, 1], [6, 20], [SLOT.x, 20], [SLOT.x, MACHINE.z2], [MACHINE.x2, MACHINE.z2], [MACHINE.x2, 20], [22, 20], [22, 14.5], [11, 14.5], [11, 9], [28, 9], [28, 26.5], [1, 26.5]], "dining"),
    { ...lay(6, box(SLOT.x, SLOT.z1, SLOT.x + 1.1, SLOT.z2), "drum"), risky: true },
    { ...lay(6, box(CHUTE.x1, CHUTE.z, CHUTE.x2, 18), "drum"), risky: true },
    ...walls(place(6, [[SLOT.x, SLOT.z2], [SLOT.x, MACHINE.z2], [MACHINE.x2, MACHINE.z2], [MACHINE.x2, 20]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[SLOT.x, 20], [SLOT.x, SLOT.z1]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[SLOT.x, SLOT.z1], [SLOT.x + 1.1, SLOT.z1], [SLOT.x + 1.1, SLOT.z2], [SLOT.x, SLOT.z2]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[MACHINE.x2, 20], [22, 20], [22, 14.5], [CHUTE.x2, 14.5], [CHUTE.x2, 18], [CHUTE.x1, 18], [CHUTE.x1, 14.5], [11, 14.5], [11, 9], [28, 9], [28, 26.5], [1, 26.5], [1, 1], [6, 1], [6, 20], [SLOT.x, 20]])),
    ...bank(6, [1, 26.5], 1, -1, 2, 4, "pastries"),
    // Round the corner on the lazy Susan.
    { kind: "susan", at: spot(6, 25.05, 23.5), r: 2.8, dir: -1, speed: 1.15, out: -0.1 },
    ...bank(6, [28, 9], -1, 1, 3, 2.75, "pastries"),
    {
      kind: "toaster", body: oblong(6, [SLOT.x, 20, MACHINE.x2, MACHINE.z2]), slot: { x: SLOT.x + AT[6][0], z1: SLOT.z1 + AT[6][1], z2: SLOT.z2 + AT[6][1] },
      loop: [spot(6, SLOT.x, 22.5, 0.25), spot(6, 17.9, 22.5, 0.45), spot(6, 17.9, 22.5, 2.5), spot(6, 13, 22.5, 2.5), spot(6, 13, 22.5, 0.25), spot(6, SLOT.x, 22.5, 0.25)],
      rack: [spot(6, 17.6, 22.4, 0.6), spot(6, 17.6, 19.2, 1.3), spot(6, 13.5, 19.2, 0.8), spot(6, 13.5, 17.6, 0.25)],
      every: 3.8, gap: [0.5, 2.7], side: spot(6, 12.2, 24.7, 0.16),
      timer: spot(6, 0.1, 9.6), go: [1.8, 3.4],
    },
    { kind: "butter", from: flat(6, CHUTE.x1, 14.75), to: flat(6, CHUTE.x2, 14.75) },
    { kind: "syrup", over: oblong(6, [18.8, 20.1, 21.9, 26.4]) },
    ...thing(6, "cereal", 20.4, 21, 0.62, 1.7),
    ...thing(6, "plates", 23.4, 17.6, 0.45, 1.9, 0.4),
    ...thing(6, "marmalade", 18.6, 11.75, 0.66, 1.1),
    { kind: "pest", item: "dial", at: spot(6, 16, 23.77), facing: [0, 1], does: "charred" },
  ],
};

export const LOBBY: HoleDef[] = [pleaseRing, goingRound, allYouCanEat];
