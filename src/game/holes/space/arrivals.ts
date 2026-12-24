// Holes 1 to 3: the arrivals hall of Eagle Station. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, Piece, Vec2 } from "../types";
import { polyFloor, walls } from "../build";
import { bank, flat, mitre, place, spot } from "./plan";

const as = (hole: number, pts: Vec2[], surface: FloorPiece["surface"]): FloorPiece => ({ ...polyFloor(place(hole, pts)), surface });
const box = (x1: number, z1: number, x2: number, z2: number): Vec2[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const solid = (hole: number, x: number, z: number, radius: number, height: number): Piece => ({ kind: "post", at: spot(hole, x, z), radius, height, style: "pump", hidden: true });

/** A trough of plants across a lane, to go round. */
const planter = (hole: number, a: Vec2, b: Vec2): Piece[] => [
  { kind: "wall", from: flat(hole, ...a), to: flat(hole, ...b), y: 0, height: 0.7, thickness: 0.5, hidden: true },
  { kind: "spaceprop", item: "planter", at: spot(hole, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), rotation: Math.atan2(b[0] - a[0], b[1] - a[1]), size: Math.hypot(b[0] - a[0], b[1] - a[1]) },
];

// ------------------------------------------------------------------ 1. Mind the Doors

const LANE1 = 5;

const mindTheDoors: HoleDef = {
  id: "space-1",
  course: "space",
  number: 1,
  name: "Mind the Doors",
  par: 3,
  tee: [2.5, 0, 11.5],
  cup: [5.7, 0, 2.2],
  teeAim: [10, 0, 11],
  noScenery: true,
  wallStyle: "hull",
  flyover: [[11.4, 0, 11.4], [11.4, 0, 2.5]],
  parSign: { at: [-1.2, -0.07, 8.2], rotation: 0.5 },
  powerups: [[11.5, 0, 7], [8.6, 0, 12.8]],
  pits: [],
  shortcutHint: "Off the bottom rail, between the trolleys and through the near door while it's open, to stop on the footprints in the airlock. When the doors change over, the air blows the ball straight out to the cup. Anywhere else in there and it comes out wide.",
  pieces: [
    as(1, [[0, 9], [9, 9], [9, 5], [0, 5], [0, 0], [14, 0], [14, 14], [0, 14]], "lounge"),
    as(1, box(4.4, 5, 7, 9), "airlock"),
    as(1, box(7.2, 0, 10, 5), "grip"),
    ...walls([[4.4, 9], [0, 9], [0, 14], [14, 14], [14, 0], [0, 0], [0, 5], [4.4, 5]], { closed: true }),
    ...walls([[7, 9], [9, 9], [9, 5], [7, 5]], { closed: true }),
    ...bank([14, 14], -1, -1, mitre(LANE1), "luggage"),
    ...bank([14, 0], -1, 1, mitre(LANE1), "plants"),
    { kind: "airlock", room: [4.4, 5, 7, 9], open: 2.2, shut: 0.9, mark: [5.7, 7] },
    // In the way of going round it all in one.
    ...planter(1, [8.3, 1.9], [8.3, 4.7]),
    // Two trolleys, in the way of going straight at the door.
    solid(1, 3.75, 10, 0.5, 1),
    solid(1, 5.75, 9.95, 0.48, 1),
    { kind: "spaceprop", item: "trolley", at: [3.75, 0, 10], rotation: 0.5 },
    { kind: "spaceprop", item: "trolley", at: [5.75, 0, 9.95], rotation: -0.35 },
    { kind: "button", at: [0.17, 0, 2.2], facing: [1, 0], text: "BOTH DOORS", colour: "#ff7a3d" },
  ],
};

// ------------------------------------------------------------------ 2. Nothing to Declare

const LANE2 = 4.6;

const nothingToDeclare: HoleDef = {
  id: "space-2",
  course: "space",
  number: 2,
  name: "Nothing to Declare",
  par: 3,
  tee: spot(2, 2.3, 11.7),
  cup: spot(2, 14.7, 10.9),
  teeAim: spot(2, 2.3, 4),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(2, 2.3, 2.4), spot(2, 14.7, 2.4)],
  parSign: { at: spot(2, -1.1, 12.6, -0.07), rotation: 0.4 },
  powerups: [spot(2, 8.5, 3.4), spot(2, 1.3, 6)],
  shortcutHint: "Off the wedge on the left-hand wall and through the baggage hatch, to get there with the empty case (the X-ray screen shows it two seconds before). It rides the belt round and tips out by the cup. The other five are full, and bounce it out.",
  pieces: [
    as(2, [[0, 14], [0, 0], [17, 0], [17, 14], [12.4, 14], [12.4, 4.6], [4.6, 4.6], [4.6, 14]], "baggage"),
    as(2, box(4.6, 7.95, 6.4, 9.25), "airlock"),
    as(2, box(12.4, 4.8, 17, 8), "grip"),
    ...walls(place(2, [[4.6, 9.25], [4.6, 14], [0, 14], [0, 0], [17, 0], [17, 14], [12.4, 14], [12.4, 4.6], [4.6, 4.6], [4.6, 7.95]])),
    // The pocket behind the hatch.
    ...walls(place(2, [[4.6, 7.95], [6.4, 7.95], [6.4, 9.25], [4.6, 9.25]]), { hidden: true, height: 0.9, thickness: 0.2 }),
    ...bank(flat(2, 0, 0), 1, 1, mitre(LANE2), "crates"),
    ...bank(flat(2, 17, 0), -1, 1, mitre(LANE2), "lost"),
    { kind: "carousel", loop: [23.7, 0.1, 29.3, 4.9], speed: 2.6, hatch: flat(2, 5.7, 8.6), width: 1.3, edge: 22.6, warning: 2, screen: spot(2, -1.9, 5, 2.1), facing: 0.52 },
    // The wedge that turns a ball in at the hatch. (The X-ray's straight past it, as you line up.)
    { kind: "wall", from: flat(2, 0.05, 9.38), to: flat(2, 0.95, 7.82), y: 0, height: 0.5, thickness: 0.2, style: "shield", hidden: true },
    { kind: "wall", from: flat(2, 0.95, 7.82), to: flat(2, 0.05, 7.3), y: 0, height: 0.5, thickness: 0.2, hidden: true },
    { kind: "spaceprop", item: "wedge", at: spot(2, 0, 0) },
    ...planter(2, [13.6, 8.7], [15.8, 8.7]),
    // The queue starts here.
    solid(2, 3.55, 10.2, 0.35, 1.1),
    { kind: "spaceprop", item: "stanchion", at: spot(2, 3.55, 10.2) },
    { kind: "button", at: spot(2, 14.7, 13.83), facing: [0, -1], text: "SEND BAG", colour: "#ff4d4d" },
  ],
};

// ------------------------------------------------------------------ 3. Artificial Gravity

/** The lift shaft: a regular octagon in the middle of a bigger one. */
const SHAFT: Vec2[] = [[7.93, 5], [12.07, 5], [15, 7.93], [15, 12.07], [12.07, 15], [7.93, 15], [5, 12.07], [5, 7.93]];
/** Round it, less the bulkhead between the green and the tee. */
const RING: Vec2[] = [
  [7.2, 20], [20, 20], [20, 0], [5.86, 0], [0, 5.86], [0, 7.4],
  [5.53, 7.4], [7.93, 5], [12.07, 5], [15, 7.93], [15, 12.07], [12.07, 15], [7.93, 15], [7.2, 15],
];

const artificialGravity: HoleDef = {
  id: "space-3",
  course: "space",
  number: 3,
  name: "Artificial Gravity",
  par: 3,
  tee: spot(3, 9.5, 17),
  cup: spot(3, 4.7, 4.7),
  teeAim: spot(3, 16, 15.6),
  noScenery: true,
  wallStyle: "hull",
  flyover: [spot(3, 16.7, 16.9), spot(3, 16.7, 3.2)],
  parSign: { at: spot(3, 21.6, 9.4, -0.07), rotation: -0.9 },
  powerups: [spot(3, 17.4, 9), spot(3, 13.2, 18.4)],
  pits: [place(3, SHAFT)],
  shortcutHint: "Off the gravity switch on the right-hand wall. With the gravity off the ball floats dead straight over the lift shaft, and it comes back on just short of the cup, if the pace was right.",
  pieces: [
    as(3, RING, "gravdeck"),
    as(3, box(10.6, 0, 12.8, 5), "grip"),
    ...walls(place(3, RING), { closed: true }),
    // (The octagon's own corners, turned a touch so that a putt down the middle comes off down the middle.)
    { kind: "wall", from: flat(3, 14.03, 20), to: flat(3, 20, 13.89), y: 0, height: 0.9, thickness: 0.2, style: "shield", hidden: true },
    { kind: "spaceprop", item: "bank", at: spot(3, 20, 20), rotation: 0, size: 5.97, side: 6.11, look: "crates" },
    { kind: "wall", from: flat(3, 20, 5.64), to: flat(3, 13.3, 0), y: 0, height: 0.9, thickness: 0.2, style: "shield", hidden: true },
    { kind: "spaceprop", item: "bank", at: spot(3, 20, 0), rotation: Math.PI / 2, size: 5.64, side: 6.7, look: "plants" },
    ...planter(3, [9.2, 2.7], [9.2, 4.7]),
    { kind: "gravity", at: spot(3, 19.83, 12.9), width: 1.7, secs: 4.2, shaft: place(3, SHAFT) },
  ],
};

export const ARRIVALS_HOLES: HoleDef[] = [mindTheDoors, nothingToDeclare, artificialGravity];
