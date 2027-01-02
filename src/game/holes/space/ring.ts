// Holes 4 to 6: the ring, where the crew eat, grow lunch and get frozen. (See plan.ts for how they fit together.)
import { hill } from "../contours";
import type { HoleDef, Vec2 } from "../types";
import { walls } from "../build";
import { as, bank, box, flat, mitre, place, planter, solid, spot } from "./plan";

const LANE = mitre(5);

// ------------------------------------------------------------------ 4. Floating Lunch

const LUNCH: Vec2[] = [[0, 11], [11.6, 11], [15, 7.6], [15, 5], [0, 5], [0, 0], [20, 0], [20, 16], [0, 16]];

const floatingLunch: HoleDef = {
  id: "space-4",
  course: "space",
  number: 4,
  name: "Floating Lunch",
  catches: 0,
  // The ring curves, and so does its floor: up to the outside wall by the cup.
  contours: { y: 0, shapes: [hill(flat(4, 12.4, 2.5), [3, 6], 0.55), hill(flat(4, 20.3, 8), [3.2, 2.8], 0.4), hill([91, -8], [3.8, 5], 0.175)], tilted: 1 },
  par: 3,
  tee: spot(4, 2.5, 14.3),
  cup: spot(4, 4.5, 2.5),
  teeAim: spot(4, 16, 13.8),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(4, 17.6, 13.6), spot(4, 17.6, 2.6)],
  parSign: { at: spot(4, -1.6, 12, -0.07), rotation: 0.7 },
  powerups: [spot(4, 17.5, 8), spot(4, 13.6, 14.6)],
  shortcutHint: "Off the bottom wall behind the dinner trolley, as softly as you dare, to be under the water bubble when it dips to the floor. A slow ball sinks in and is wobbled across the galley to burst on the fork over the cup. A firm one goes straight through.",
  pieces: [
    as(4, LUNCH, "canteen"),
    as(4, box(8.8, 0, 11.4, 5), "grip"),
    ...walls(place(4, [[13.6, 11], [15, 11], [15, 9.6]]), { closed: true }),
    ...walls(place(4, LUNCH), { closed: true }),
    ...bank(flat(4, 20, 16), -1, -1, LANE, "tins"),
    ...bank(flat(4, 20, 0), -1, 1, LANE, "plants"),
    ...planter(4, [8, 1.7], [8, 4.7], "counter"),
    // The serving hatch, across the galley's corner.
    { kind: "gate", from: flat(4, 12.75, 9.85), to: flat(4, 13.75, 10.85), period: 8, open: 2.6 },
    solid(4, 5.3, 12.95, 0.55, 1),
    { kind: "spaceprop", item: "trolley", at: spot(4, 5.3, 12.95), rotation: 1.9, look: "lunch" },
    { kind: "bubble", dip: flat(4, 8.3, 12.2), period: 6, down: 1.3, galley: [flat(4, 1.5, 0)[0], flat(4, 0, 6.2)[1], flat(4, 11, 0)[0], flat(4, 0, 9.8)[1]] },
    { kind: "spill", over: [flat(4, 8.8, 0)[0], flat(4, 0, 0)[1], flat(4, 14.6, 0)[0], flat(4, 0, 5)[1]] },
    { kind: "button", at: spot(4, 19.83, 8), facing: [-1, 0], text: "KETCHUP", colour: "#ff3b3b", does: "ketchup" },
  ],
};

// ------------------------------------------------------------------ 5. Crop Circle

const cropCircle: HoleDef = {
  id: "space-5",
  course: "space",
  number: 5,
  name: "Crop Circle",
  catches: 2.2,
  // Up over the soil heap, then along the side of another that wants to roll you into the corn.
  contours: { y: 0, shapes: [hill(flat(5, 1.6, 8), [3.4, 2.6], 0.5), hill(flat(5, 11, 1), [4.5, 3.9], 0.7)] },
  par: 3,
  tee: spot(5, 2.5, 15.5),
  cup: spot(5, 19.5, 11.5),
  teeAim: spot(5, 2.5, 5),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(5, 2.5, 2.5), spot(5, 19.5, 2.5)],
  parSign: { at: spot(5, -1.2, 13.4, -0.07), rotation: 0.4 },
  powerups: [spot(5, 11, 2.2), spot(5, 3.6, 8)],
  shortcutHint: "Look at the corn from above: somebody's flattened a way through it, from the tee to the cup. Hit it down the middle of that, off the two panels it bends at. It's a different way each round.",
  pieces: [
    as(5, [[0, 0], [22, 0], [22, 14.5], [17, 14.5], [17, 5], [5, 5], [5, 18], [0, 18]], "farm"),
    as(5, box(5, 5, 17, 18), "soil"),
    as(5, box(17, 5.4, 22, 8), "compost"),
    ...walls(place(5, [[0, 0], [22, 0], [22, 14.5], [17, 14.5], [17, 18], [0, 18]]), { closed: true }),
    ...bank(flat(5, 0, 0), 1, 1, LANE, "sacks"),
    ...bank(flat(5, 22, 0), -1, 1, LANE, "plants"),
    ...planter(5, [18.6, 8.5], [20.4, 8.5]),
    {
      kind: "crops",
      field: [flat(5, 5, 0)[0], flat(5, 0, 5)[1], flat(5, 17, 0)[0], flat(5, 0, 18)[1]],
      lines: ([
        [[2.5, 15.5], [8.6, 16.9], [13.4, 7.2], [19.5, 11.5]],
        [[2.5, 15.5], [6.7, 9.6], [15.5, 9.2], [19.5, 11.5]],
        [[2.5, 15.5], [8.2, 13.3], [14.3, 14.1], [19.5, 11.5]],
      ] as Vec2[][]).map((l) => place(5, l)),
    },
    { kind: "spill", wet: true, over: [flat(5, 6, 0)[0], flat(5, 0, 0)[1], flat(5, 16, 0)[0], flat(5, 0, 5)[1]] },
    { kind: "button", at: spot(5, 11, 0.17), facing: [0, 1], text: "SPRINKLERS", colour: "#3fa7e0", does: "watered" },
  ],
};

// ------------------------------------------------------------------ 6. Deep Freeze

const deepFreeze: HoleDef = {
  id: "space-6",
  course: "space",
  number: 6,
  name: "Deep Freeze",
  catches: 0.8,
  // Drifts against the walls. (Down the middle, where the ice goes, it's as flat as ever.)
  contours: { y: 0, shapes: [hill(flat(6, 0, 10.6), [2, 2.2], 0.4), hill(flat(6, 10, 13), [2.6, 2], 0.35), hill(flat(6, 9.4, 18), [2.6, 2], 0.35), hill(flat(6, 19, 11.3), [2, 2.4], 0.45)] },
  par: 4,
  tee: spot(6, 2.5, 2.5),
  cup: spot(6, 9.3, 6.33),
  teeAim: spot(6, 2.5, 12),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(6, 2.5, 15.5), spot(6, 16.5, 15.5), spot(6, 16.5, 7)],
  parSign: { at: spot(6, 6.4, 1.6, -0.07), rotation: Math.PI + 0.5 },
  powerups: [spot(6, 4, 11.4), spot(6, 17.6, 11.4)],
  shortcutHint: "Roll into the freezer pod while its lid's up and the ball comes out as solid ice, which nothing slows down: not even the rubber mat. Hardly any pace, dead straight, and the banks do the rest. The heat lamp thaws it by the cup.",
  pieces: [
    as(6, [[0, 0], [5, 0], [5, 13], [14, 13], [14, 9.5], [7, 9.5], [7, 4.5], [19, 4.5], [19, 18], [0, 18]], "cryo"),
    as(6, box(6.5, 13, 12.5, 18), "matting"),
    ...walls(place(6, [[0, 0], [5, 0], [5, 13], [14, 13], [14, 9.5], [7, 9.5], [7, 4.5], [19, 4.5], [19, 18], [0, 18]]), { closed: true }),
    ...bank(flat(6, 0, 18), 1, -1, LANE, "frost"),
    ...bank(flat(6, 19, 18), -1, -1, LANE, "frost"),
    ...bank(flat(6, 19, 4.5), -1, 1, LANE, "frost"),
    { kind: "wall", from: flat(6, 1.44, 5.6), to: flat(6, 1.44, 7.4), y: 0, height: 0.8, thickness: 0.14, hidden: true },
    { kind: "wall", from: flat(6, 3.56, 5.6), to: flat(6, 3.56, 7.4), y: 0, height: 0.8, thickness: 0.14, hidden: true },
    {
      kind: "pod",
      room: [flat(6, 1.5, 0)[0], flat(6, 0, 5.9)[1], flat(6, 3.5, 0)[0], flat(6, 0, 7.1)[1]],
      period: 7,
      open: 1.4,
      lamp: [flat(6, 7, 0)[0], flat(6, 0, 4.5)[1], flat(6, 11.3, 0)[0], flat(6, 0, 9.5)[1]],
    },
    { kind: "button", at: spot(6, 18.83, 11), facing: [-1, 0], text: "WAKE CREW", colour: "#8d63d6", does: "roused" },
  ],
};

export const RING_HOLES: HoleDef[] = [floatingLunch, cropCircle, deepFreeze];
