// Holes 4 to 6: reception, the front door and breakfast. (See plan.ts for how they fit together.)
import { walls } from "../build";
import type { HoleDef, Vec2 } from "../types";
import { FRONT, OFF, AT, bank, box, buffer, flat, lay, oblong, offZ, place, spot, thing } from "./plan";

// ------------------------------------------------------------------ 4. Please Ring for Service

const TEE4: Vec2 = [4, 25];
const CUP4: Vec2 = [15.5, 3.75];
const FLAP = { x1: 12.2, x2: 13.8, z: 22 };
const SKIRT = 27.75;
const OFF4 = offZ(TEE4, [13, FLAP.z], SKIRT - OFF);

const pleaseRing: HoleDef = {
  id: "hotel-4",
  course: "hotel",
  number: 4,
  stars: 42,
  name: "Please Ring for Service",
  par: 5,
  tee: spot(4, ...TEE4),
  cup: spot(4, ...CUP4),
  teeAim: spot(4, 14, 25.1),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(4, 13, 22), spot(4, 17.6, 20.6)],
  flyover: [spot(4, 25, 25), spot(4, 25, 14.75), spot(4, 3.75, 14.75), spot(4, 3.75, 3.75)],
  parSign: { at: spot(4, -0.2, 21.4, -0.07), rotation: 0.5 },
  powerups: [spot(4, 26.4, 19.6), spot(4, 2.2, 9.4)],
  pits: [],
  shortcutHint: "Off the padded skirting, to die just as it gets back to the brass flap in the desk. The guest dings three times, a second apart, and the flap opens on the third. The tube takes it round the ceiling and out behind the desk, and it has to roll in from there.",
  pieces: [
    lay(4, [[1, 28], [28, 28], [28, 12], [6.5, 12], [6.5, 6.5], [21, 6.5], [21, 1], [1, 1], [1, 17.5], [22, 17.5], [22, 22], [1, 22]], "foyer"),
    { ...lay(4, box(FLAP.x1, 20.9, FLAP.x2, 22), "drum"), risky: true },
    ...walls(place(4, [[FLAP.x2, 22], [22, 22], [22, 17.5], [1, 17.5], [1, 1], [21, 1], [21, 6.5], [6.5, 6.5], [6.5, 12], [28, 12], [28, 28], [1, 28], [1, 22], [FLAP.x1, 22]])),
    ...walls(place(4, [[FLAP.x1, 22], [FLAP.x1, 20.9], [FLAP.x2, 20.9], [FLAP.x2, 22]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...bank(4, [28, 28], -1, -1, 3, 3, "luggage"),
    ...bank(4, [28, 12], -1, 1, 3, 2.75, "ferns"),
    ...bank(4, [1, 17.5], 1, -1, 2.75, 2.75, "luggage"),
    ...bank(4, [1, 1], 1, 1, 2.75, 2.75, "papers"),
    ...buffer(4, [OFF4[0] - 1.1, SKIRT], [OFF4[0] + 1.1, SKIRT]),
    {
      kind: "airpost", desk: oblong(4, [1, 17.5, 22, 22]), flap: { z: FLAP.z + AT[4][1], x1: FLAP.x1 + AT[4][0], x2: FLAP.x2 + AT[4][0] }, bell: spot(4, 17.6, 21, 1.5),
      tube: [spot(4, 13, 21.6, 0.3), spot(4, 13, 20.4, 0.3), spot(4, 13, 19.7, 5.2), spot(4, 20.6, 19.7, 5.2), spot(4, 20.6, 9.4, 5.2), spot(4, 24.4, 9.4, 5.2), spot(4, 24.4, 3.75, 5.2), spot(4, 22.6, 3.75, 5.2), spot(4, 22.2, 3.75, 0.45), spot(4, 20.5, 3.75, 0.3)],
      period: 7, open: 0.34,
    },
    ...thing(4, "trolley", 18.5, 23.7, 0.7, 1.4),
    ...thing(4, "palm", 13.9, 13.6, 0.62, 1.6),
    ...thing(4, "palm", 9.3, 16.4, 0.62, 1.6),
    ...thing(4, "suitcases", 10.1, 2, 0.7, 1.3),
    { kind: "pest", item: "porterbell", at: spot(4, 16.5, 17.33), facing: [0, -1], does: "dinged" },
  ],
};

// ------------------------------------------------------------------ 5. Going Round Again

const TEE5: Vec2 = [4, 24];
const CUP5: Vec2 = [3, 4];
const DOOR = { at: [10, 16] as Vec2, r: 3.4, x1: 8.6, x2: 11.4, z: 19.4 };
const KERB = 27.25;
const OFF5 = offZ(TEE5, [10, DOOR.z], KERB - OFF);
/** The front wall, in the hole's own coordinates. */
const WALL = FRONT - AT[5][1];

const goingRound: HoleDef = {
  id: "hotel-5",
  course: "hotel",
  number: 5,
  stars: 54,
  name: "Going Round Again",
  par: 4,
  tee: spot(5, ...TEE5),
  cup: spot(5, ...CUP5),
  teeAim: spot(5, 14, 23.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(5, 10, 18)],
  flyover: [spot(5, 25, 23.75), spot(5, 25, 4)],
  parSign: { at: spot(5, -0.2, 21.6, -0.07), rotation: 0.5 },
  powerups: [spot(5, 26.4, 10), spot(5, 18.4, 5.4)],
  pits: [],
  shortcutHint: "Off the padded kerb and in at the revolving door, at a walk, just after a leaf's gone by. The next one sweeps it three quarters of the way round and flings it out down the side, off the kick plate to the mat. Any other time, it's once round and back on the pavement.",
  pieces: [
    lay(5, [[1, 20], [22, 20], [22, WALL], [28, WALL], [28, 27.5], [1, 27.5]], "forecourt"),
    lay(5, [[1, 1], [28, 1], [28, WALL], [22, WALL], [22, 7], [1, 7]], "foyer"),
    { ...lay(5, box(DOOR.x1, 18.7, DOOR.x2, 20), "drum"), risky: true },
    { ...lay(5, [[1, 7], [5, 7], [5, 14.6], [6.8, 14.6], [6.8, 17.4], [1, 17.4]], "foyer"), risky: true },
    ...walls(place(5, [[DOOR.x2, 20], [22, 20], [22, 7], [5, 7], [5, 14.6], [6.8, 14.6]])),
    ...walls(place(5, [[6.8, 17.4], [1, 17.4], [1, 1], [28, 1], [28, 27.5], [1, 27.5], [1, 20], [DOOR.x1, 20]])),
    ...walls(place(5, [[DOOR.x1, 20], [DOOR.x1, 18.7], [DOOR.x2, 18.7], [DOOR.x2, 20]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(5, [[6.8, 14.6], [6.8, 17.4]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    // (So that nobody can go straight in off the tee.)
    ...walls(place(5, [[DOOR.x1, 20], [DOOR.x1, 21.1]]), { hidden: true, height: 0.7, thickness: 0.3 }),
    { kind: "hotelprop", item: "rope", at: spot(5, DOOR.x1, 20.5), size: 1.2 },
    ...bank(5, [28, 27.5], -1, -1, 3, 3.65, "luggage"),
    ...bank(5, [28, 1], -1, 1, 3, 3, "ferns"),
    ...bank(5, [1, 17.4], 1, -1, 2, 1.4, "papers"),
    ...buffer(5, [OFF5[0] - 1.1, KERB], [OFF5[0] + 1.1, KERB]),
    { kind: "revolving", at: flat(5, ...DOOR.at), radius: DOOR.r, mouth: { z: DOOR.z + AT[5][1], x1: DOOR.x1 + AT[5][0], x2: DOOR.x2 + AT[5][0] }, exit: { x: 6.6 + AT[5][0], z1: 14.6 + AT[5][1], z2: 17.4 + AT[5][1] }, period: 5, gap: [0.1, 0.35], plate: flat(5, 3, 16.18) },
    ...thing(5, "doorman", 15.5, 21.6, 0.5, 1.9),
    ...thing(5, "umbrellas", 23.5, 12.4, 0.6, 1.3),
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
  shortcutHint: "Off the bank at the first bend, nearer the inside than usual, and into the toaster between two slices at the belt's own pace. Twice round, red hot, and off the end: it melts through the butter and rolls on to the cup.",
  pieces: [
    lay(6, [[1, 1], [6, 1], [6, 20], [SLOT.x, 20], [SLOT.x, MACHINE.z2], [MACHINE.x2, MACHINE.z2], [MACHINE.x2, 20], [22, 20], [22, 14.5], [11, 14.5], [11, 9], [28, 9], [28, 26.5], [1, 26.5]], "dining"),
    { ...lay(6, box(SLOT.x, SLOT.z1, SLOT.x + 1.1, SLOT.z2), "drum"), risky: true },
    { ...lay(6, box(CHUTE.x1, CHUTE.z, CHUTE.x2, 18), "drum"), risky: true },
    ...walls(place(6, [[SLOT.x, SLOT.z2], [SLOT.x, MACHINE.z2], [MACHINE.x2, MACHINE.z2], [MACHINE.x2, 20]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[SLOT.x, 20], [SLOT.x, SLOT.z1]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[SLOT.x, SLOT.z1], [SLOT.x + 1.1, SLOT.z1], [SLOT.x + 1.1, SLOT.z2], [SLOT.x, SLOT.z2]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...walls(place(6, [[MACHINE.x2, 20], [22, 20], [22, 14.5], [CHUTE.x2, 14.5], [CHUTE.x2, 18], [CHUTE.x1, 18], [CHUTE.x1, 14.5], [11, 14.5], [11, 9], [28, 9], [28, 26.5], [1, 26.5], [1, 1], [6, 1], [6, 20], [SLOT.x, 20]])),
    ...bank(6, [1, 26.5], 1, -1, 2, 4, "pastries"),
    ...bank(6, [28, 26.5], -1, -1, 3, 2.4, "fruit"),
    ...bank(6, [28, 9], -1, 1, 3, 2.75, "pastries"),
    {
      kind: "toaster", body: oblong(6, [SLOT.x, 20, MACHINE.x2, MACHINE.z2]), slot: { x: SLOT.x + AT[6][0], z1: SLOT.z1 + AT[6][1], z2: SLOT.z2 + AT[6][1] },
      loop: [spot(6, SLOT.x, 22.5, 0.25), spot(6, 17.9, 22.5, 0.45), spot(6, 17.9, 22.5, 2.5), spot(6, 13, 22.5, 2.5), spot(6, 13, 22.5, 0.25), spot(6, SLOT.x, 22.5, 0.25)],
      rack: [spot(6, 17.6, 22.4, 0.6), spot(6, 17.6, 19.2, 1.3), spot(6, 13.5, 19.2, 0.8), spot(6, 13.5, 17.6, 0.25)],
      every: 1.5, gap: [0.58, 0.92], side: spot(6, 12.2, 24.7, 0.16),
    },
    { kind: "butter", from: flat(6, CHUTE.x1, 14.75), to: flat(6, CHUTE.x2, 14.75) },
    ...thing(6, "cereal", 20.4, 21, 0.62, 1.7),
    ...thing(6, "plates", 23.4, 17.6, 0.45, 1.9, 0.4),
    ...thing(6, "marmalade", 18.6, 10.1, 0.66, 1.1),
    { kind: "pest", item: "dial", at: spot(6, 16, 23.77), facing: [0, 1], does: "charred" },
  ],
};

export const LOBBY: HoleDef[] = [pleaseRing, goingRound, allYouCanEat];
