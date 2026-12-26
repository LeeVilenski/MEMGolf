// Holes 7 to 9: the corridor, the family room and the minibar. (See plan.ts for how they fit together.)
import { walls } from "../build";
import type { HoleDef, Vec2 } from "../types";
import { AT, OFF, atZ, bank, box, buffer, flat, lay, oblong, offX, offZ, place, spot, thing } from "./plan";

// ------------------------------------------------------------------ 7. Do Not Disturb

const TEE7: Vec2 = [25, 3.75];
const CUP7: Vec2 = [19, 22.75];
const SKIRT7 = 1.25;
const OFF7 = offZ(TEE7, CUP7, SKIRT7 + OFF);
/** Through number 7, this far either side of the line from there to the cup. */
const RUG = 1;
const rug = (z: number, side: number): Vec2 => [atZ(OFF7, CUP7, z) + side * RUG, z];
const DOOR7 = 7;
const LATCH = 19.6;

const doNotDisturb: HoleDef = {
  id: "hotel-7",
  course: "hotel",
  number: 7,
  stars: 78,
  name: "Do Not Disturb",
  par: 4,
  tee: spot(7, ...TEE7),
  cup: spot(7, ...CUP7),
  teeAim: spot(7, 14, 3.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(7, ...rug(DOOR7, 0))],
  flyover: [spot(7, 3.75, 3.75), spot(7, 3.75, 22.75)],
  parSign: { at: spot(7, 28.9, 4.4, -0.07), rotation: -1.3 },
  powerups: [spot(7, 2.2, 9.6), spot(7, 8.4, 21.4)],
  pits: [],
  catches: 0.19,
  shortcutHint: "Off the padded skirting and in at number 7, while the boot boy has the door open: he knocks three times, a second apart, and opens it on the third. Past the bed on tiptoe, though. Any faster than it takes to reach the cup and the floorboards creak.",
  pieces: [
    lay(7, [[1, 1], [28, 1], [28, 6.5], [6.5, 6.5], [6.5, 20], [28, 20], [28, 25.5], [1, 25.5]], "runner"),
    { ...lay(7, [rug(6.5, -1), rug(6.5, 1), rug(20, 1), rug(20, -1)], "creaky"), risky: true },
    ...walls(place(7, [rug(6.5, 1), [28, 6.5], [28, 1], [1, 1], [1, 25.5], [28, 25.5], [28, 20], rug(20, 1)]), { closed: true }),
    ...walls(place(7, [rug(6.5, -1), [6.5, 6.5], [6.5, 20], rug(20, -1)]), { closed: true }),
    ...bank(7, [1, 1], 1, 1, 2.75, 2.75, "sheets"),
    ...bank(7, [1, 25.5], 1, -1, 2.75, 2.75, "luggage"),
    ...buffer(7, [OFF7[0] - 1.1, SKIRT7], [OFF7[0] + 1.1, SKIRT7]),
    {
      kind: "guestroom", door: { z: DOOR7 + AT[7][1], x1: rug(DOOR7, -1)[0] + AT[7][0], x2: rug(DOOR7, 1)[0] + AT[7][0] },
      latch: { z: LATCH + AT[7][1], x1: rug(LATCH, -1)[0] + AT[7][0], x2: rug(LATCH, 1)[0] + AT[7][0] },
      bed: oblong(7, [23.4, 10.6, 27.4, 14.6]), ear: 12.6 + AT[7][1], quiet: 7.95, period: 8, open: 0.54,
    },
    ...thing(7, "shoes", 14, 1.85, 0.6, 0.8, 0.4),
    ...thing(7, "shoes", 9.4, 4.7, 0.6, 0.8, -0.5),
    ...thing(7, "tray", 4.7, 13.1, 0.66, 0.9),
    ...thing(7, "iceman", 11.7, 24.65, 0.5, 1.9, Math.PI),
    ...thing(7, "suitcases", 16.2, 21.5, 0.8, 1.3),
    { kind: "pest", item: "boots", at: spot(7, 1.17, 9.2), facing: [1, 0], does: "rapped" },
  ],
};

// ------------------------------------------------------------------ 8. Twin Beds

const TEE8: Vec2 = [4, 25];
const CUP8: Vec2 = [22, 13];
const RAMP = { x: 7, z: 14, half: 0.7 };
const SKIRT8 = 1.25;
const OFF8 = offX(TEE8, [RAMP.x, RAMP.z], SKIRT8 + OFF);

const twinBeds: HoleDef = {
  id: "hotel-8",
  course: "hotel",
  number: 8,
  stars: 90,
  name: "Twin Beds",
  par: 3,
  tee: spot(8, ...TEE8),
  cup: spot(8, ...CUP8),
  teeAim: spot(8, 4.1, 14),
  noScenery: true,
  wallStyle: "dado",
  inSight: [spot(8, RAMP.x, RAMP.z)],
  flyover: [spot(8, 4, 3.75), spot(8, 22, 3.75)],
  parSign: { at: spot(8, 8, 25.6, -0.07), rotation: -0.5 },
  powerups: [spot(8, 2.2, 14.6), spot(8, 16.4, 2.2)],
  pits: [],
  shortcutHint: "Off the padded skirting and up the turned-down blanket at a fair lick. The first bed throws you as far as you came, so there's only a narrow range of pace that lands on the second. Get there as dad rolls over, after his third snore, and it's off the headboard and down on to the rug.",
  pieces: [
    lay(8, [[1, 1], [25, 1], [25, 17], [19, 17], [19, 6.5], [7, 6.5], [7, 28], [1, 28]], "bedside"),
    { ...lay(8, box(RAMP.x, RAMP.z - RAMP.half, RAMP.x + 1.1, RAMP.z + RAMP.half), "creaky"), risky: true },
    ...walls(place(8, [[7, RAMP.z + RAMP.half], [7, 28], [1, 28], [1, 1], [25, 1], [25, 17], [19, 17], [19, 6.5], [7, 6.5], [7, RAMP.z - RAMP.half]])),
    ...walls(place(8, [[7, RAMP.z - RAMP.half], [8.1, RAMP.z - RAMP.half], [8.1, RAMP.z + RAMP.half], [7, RAMP.z + RAMP.half]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...bank(8, [1, 1], 1, 1, 3, 2.75, "toys"),
    ...bank(8, [25, 1], -1, 1, 3, 2.75, "toys"),
    ...buffer(8, [SKIRT8, OFF8[1] - 1.1], [SKIRT8, OFF8[1] + 1.1]),
    {
      kind: "beds", ramp: { x: RAMP.x + AT[8][0], z1: RAMP.z - RAMP.half + AT[8][1], z2: RAMP.z + RAMP.half + AT[8][1] },
      line: [RAMP.x - OFF8[0], RAMP.z - OFF8[1]],
      first: spot(8, 10.2, 11.6, 1.25), second: spot(8, 15.6, 10.4, 1.25), head: spot(8, 16.6, 8, 2.7), rug: spot(8, 20, 9.6, 0.16), gap: spot(8, 12.9, 11, 0.5), foot: spot(8, 5.6, 17.6, 0.16),
      pace: [8.4, 9.6], period: 6, free: 0.62,
    },
    ...thing(8, "teddy", 4.6, 11.4, 0.66, 1.5, 0.3),
    ...thing(8, "openCase", 12, 3.5, 0.7, 1),
    ...thing(8, "slippers", 16.4, 5.2, 0.55, 0.6),
    { kind: "pest", item: "alarm", at: spot(8, 9.4, 1.17), facing: [0, 1], does: "alarmed" },
  ],
};

// ------------------------------------------------------------------ 9. The Minibar

const TEE9: Vec2 = [23, 23];
const CUP9: Vec2 = [17, 3.75];
const SKIRT9 = 25.75;
const OFF9 = offZ(TEE9, CUP9, SKIRT9 - OFF);
const SHELF = 1.3;
const shelf = (z: number, side: number): Vec2 => [atZ(OFF9, CUP9, z) + side, z];
const FRIDGE = 19;

const minibar: HoleDef = {
  id: "hotel-9",
  course: "hotel",
  number: 9,
  stars: 105,
  name: "The Minibar",
  par: 4,
  tee: spot(9, ...TEE9),
  cup: spot(9, ...CUP9),
  teeAim: spot(9, 12, 22.9),
  noScenery: true,
  wallStyle: "lobby",
  inSight: [spot(9, ...shelf(FRIDGE, 0))],
  flyover: [spot(9, 3.75, 23), spot(9, 3.75, 14), spot(9, 10.25, 14), spot(9, 10.25, 3.75)],
  parSign: { at: spot(9, 26.9, 23.6, -0.07), rotation: -1.3 },
  powerups: [spot(9, 8.4, 21.6), spot(9, 11.6, 8.6)],
  pits: [],
  catches: 0.15,
  shortcutHint: "Off the padded skirting and square through the fridge, while the night porter's got it open: three footsteps, then the door. It's one dead straight line between the miniatures, right, left and right of them. Knock one over and it goes on your bill. The shelf's cold and slick, so go gently.",
  pieces: [
    lay(9, [[1, 26], [1, 11.5], [7.5, 11.5], [7.5, 1], [26, 1], [26, 6.5], [13, 6.5], [13, 16.5], [6.5, 16.5], [6.5, 20], [26, 20], [26, 26]], "shagpile"),
    { ...lay(9, [shelf(6.5, -SHELF), shelf(6.5, SHELF), shelf(20, SHELF), shelf(20, -SHELF)], "frosted"), risky: true },
    ...walls(place(9, [shelf(20, SHELF), [26, 20], [26, 26], [1, 26], [1, 11.5], [7.5, 11.5], [7.5, 1], [26, 1], [26, 6.5], shelf(6.5, SHELF)]), { closed: true }),
    ...walls(place(9, [shelf(20, -SHELF), [6.5, 20], [6.5, 16.5], [13, 16.5], [13, 6.5], shelf(6.5, -SHELF)]), { closed: true }),
    ...bank(9, [1, 26], 1, -1, 2.75, 3, "luggage"),
    ...bank(9, [1, 11.5], 1, 1, 2.75, 2.5, "sheets"),
    ...bank(9, [13, 16.5], -1, -1, 2.75, 2.5, "snacks"),
    ...bank(9, [7.5, 1], 1, 1, 2.75, 2.75, "snacks"),
    ...buffer(9, [OFF9[0] - 1.1, SKIRT9], [OFF9[0] + 1.1, SKIRT9]),
    {
      kind: "minibar", door: { z: FRIDGE + AT[9][1], x1: shelf(FRIDGE, -SHELF)[0] + AT[9][0], x2: shelf(FRIDGE, SHELF)[0] + AT[9][0] },
      shelf: oblong(9, [15.5, 6.5, 24, 20]), bottles: [flat(9, ...shelf(16, -0.92)), flat(9, ...shelf(12.5, 0.92)), flat(9, ...shelf(9, -0.92))],
      dear: [[...flat(9, 14, 24.7), 0.7], [...flat(9, 4.6, 18.4), 0.55], [...flat(9, 14.4, 2.3), 0.5]], period: 9, open: 0.68,
    },
    ...thing(9, "champagne", 14, 24.7, 0.7, 1.4),
    ...thing(9, "tray", 4.6, 18.4, 0.55, 0.9),
    ...thing(9, "spike", 14.4, 2.3, 0.5, 1.3),
    { kind: "pest", item: "bill", at: spot(9, 10, 20.17), facing: [0, 1], does: "invoiced" },
  ],
};

export const CHEAP_ROOMS: HoleDef[] = [doNotDisturb, twinBeds, minibar];
