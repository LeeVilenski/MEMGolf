// Pub holes 1 to 3: the front door and the snug, at a quiet lunchtime.
// Short holes that teach the course's rules: watch the thing that moves, mind
// your pace, and the furniture is the course.
import type { StripPiece, CatFlapPiece, FloorPiece, HoleDef, Piece, PopperPiece, PostPiece, Vec2, Vec3 } from "../types";
import { arcPoints, floor, path, polyFloor, ramp, rampWalls, wall, walls } from "../build";
import { hill } from "../contours";

const course = "pub" as const;

/** A floor with a Pub surface. */
function surfaced(f: FloorPiece, surface: FloorPiece["surface"]): FloorPiece {
  return { ...f, surface };
}

/** Collision-only post (the visual is a chair leg, a stand, a glass... drawn by the area dressing). */
function hiddenPost(x: number, z: number, radius: number, height = 0.8, y = 0): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height, style: "post", hidden: true };
}

/** Where an armchair's four legs stand (centre, turn, size): shared with the dressing that draws the chair. */
export function armchairLegs(cx: number, cz: number, rotation: number, scale: number): Vec2[] {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  return [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([sx, sz]) => {
    const lx = sx * 2.3 * scale;
    const lz = sz * 2.1 * scale;
    // Same turn as a three.js group rotated about y.
    return [cx + lx * c + lz * s, cz - lx * s + lz * c] as Vec2;
  });
}

// ---------------------------------------------------------------- 1
/** Where the pub's front wall (with the street door) stands behind hole 1's tee. */
export const FRONT_WALL_Z = 8.8;
/** The free end of hole 1's open inner door (it hangs from (2.1, 0)). */
export const DOOR_END: Vec2 = [1.68, -3.27];
/** Armchairs and stands on hole 1 to 3, for the dressing (kept with the holes so they never drift apart). */
export const FRONT_PROPS = {
  hole1: { umbrella: [-3.75, 0, 1.35] as Vec3, coatStand: [4.3, 0, -4.6] as Vec3, bucket: [-0.05, 0, -7.45] as Vec3 },
  hole2: {
    chairs: [
      { at: [-3.75, 0, 1.4] as Vec3, rotation: 0, scale: 0.9 },
      { at: [-3.5, 0, -3.4] as Vec3, rotation: 0.5, scale: 0.9 },
    ],
    basket: [5.4, 0, -7.4] as Vec3,
  },
  hole3: { pint: [4.3, 0.75, -3.6] as Vec3 },
};

function wipeYourFeet(): HoleDef {
  const tee: Vec3 = [0, 0, 6.9];
  const cup: Vec3 = [-2.1, 0, -5.4];
  // (The rails either side run on 0.17 past their ends, so the gap between them is 0.56: the flap has to fit inside that.)
  const flap: CatFlapPiece = { kind: "catflap", at: [-1.2, 0, 0], along: [1, 0], width: 0.54, height: 0.6, period: 5, swing: 1.3, openAngle: 0.75, slap: 7.5 };
  const { umbrella, coatStand, bucket } = FRONT_PROPS.hole1;
  return {
    id: "pub-01",
    course,
    number: 1,
    name: "Wipe Your Feet",
    catches: 2,
    par: 2,
    tee,
    cup,
    teeAim: [3.9, 0, -0.5],
    inSight: [[-1.2, 0, 0]],
    wallStyle: "oak",
    // You tee off on the front step, just inside the pub's real front wall:
    // the room is pinned to it, with the street door open behind you.
    room: { cx: 0, cz: FRONT_WALL_Z - 74, doorway: { x: 0, w: 18.8, h: 14 } },
    shortcutHint: "The cat flap is dead in line with the cup: wait for the draught to blow it open, then putt firmly",
    parSign: { at: [-5.6, 0, 4.6], rotation: 0.35 },
    // The front step drops away to the lane: off the back of it is out of bounds.
    pits: [
      [
        [-8, 8.4],
        [8, 8.4],
        [8, 13],
        [-8, 13],
      ],
    ],
    pieces: [
      // A pair of posts between the flap and the cup: it's got to come through dead straight.
      { kind: "post", at: [-1.4, 0, -3.05], radius: 0.16, height: 0.7, style: "post" },
      { kind: "post", at: [-2, 0, -2.95], radius: 0.16, height: 0.7, style: "post" },
      // The front step: flagstones round the doormat you tee off from.
      surfaced(floor(-3, 5.1, 3, 5.55), "stone"),
      surfaced(floor(-3, 7.65, 3, 8.4), "stone"),
      surfaced(floor(-3, 5.55, -1.8, 7.65), "stone"),
      surfaced(floor(1.8, 5.55, 3, 7.65), "stone"),
      surfaced(floor(-1.8, 5.55, 1.8, 7.65), "mat"),
      // The lobby and the bar room beyond the inner door: pub carpet.
      surfaced(floor(-4.8, -7.8, 5.7, 5.1), "carpet"),
      ...walls(
        [
          [-3, 8.4],
          [-3, 5.1],
          [-4.8, 5.1],
          [-4.8, -7.8],
          [5.7, -7.8],
          [5.7, 5.1],
          [3, 5.1],
          [3, 8.4],
        ],
        { chamfer: 0.6 },
      ),
      // The inner door's partition: the cat flap low down on the left, the door itself standing open on the right.
      ...wall([-4.8, 0], [-1.65, 0]),
      ...wall([-0.75, 0], [2.1, 0]),
      flap,
      // The open door leaf, swung back against the coat hooks.
      // It's drifted part-shut, which spoils the double bounce through the doorway to the cup.
      ...wall([2.1, 0], DOOR_END, { thickness: 0.2 }),
      hiddenPost(umbrella[0], umbrella[2], 0.95, 3.5),
      hiddenPost(coatStand[0], coatStand[2], 0.32, 4),
      // The fire bucket against the back wall, just where a double bounce through the doorway would
      // come off it to the cup: the cat flap is the way to an ace.
      hiddenPost(bucket[0], bucket[2], 0.25, 0.55),
    ],
  };
}

// ---------------------------------------------------------------- 2
const BANK = 0.16;
function theInglenook(): HoleDef {
  const tee: Vec3 = [-3.75, 0, 7.3];
  const cup: Vec3 = [4.45, 0, -6.85];
  // The curved brass fender round the front of the fire: it starts on the
  // fairway, bends left round the hearth and comes down onto the green past the rug.
  // A long, gently curving fender: it runs from the fairway across the front
  // of the fire to the green. Banked a touch towards the ash pan, so a ball
  // that's too slow drifts off the inside; one that's too quick runs off the
  // outside of the curve into the embers.
  const fender = path(
    [
      [-2.90, 0, 6.18],
      [-2.25, 0, 5.29],
      [-1.61, 0, 4.39],
      [-0.99, 0, 3.47],
      [-0.40, 0, 2.54],
      [0.18, 0, 1.60],
      [0.74, 0, 0.64],
      [1.28, 0, -0.32],
      [1.79, 0, -1.30],
      [2.29, 0, -2.29],
      [2.76, 0, -3.28],
    ],
    0.5,
    { style: "brass", bank: BANK, unbanked: [3.3, 0.9], widths: [0.72, 0.52, 0.48, 0.48, 0.48, 0.48, 0.5, 0.54, 0.7, 0.85, 1.0] },
  );
  const rug = surfaced(polyFloor(arcPoints(0.1, -5.6, 1, 0, Math.PI * 2, 28).map(([x, z]) => [0.1 + (x - 0.1) * 2.7, -5.6 + (z + 5.6) * 1.55] as Vec2), 0.004), "rug");
  const legs = FRONT_PROPS.hole2.chairs.flatMap((c) => armchairLegs(c.at[0], c.at[2], c.rotation, c.scale));
  const basket = FRONT_PROPS.hole2.basket;
  const pieces: Piece[] = [
    surfaced(
      polyFloor([
        [-6, 8.4],
        [-1.5, 8.4],
        [-1.5, -2.7],
        [6.3, -2.7],
        [6.3, -8.4],
        [-6, -8.4],
      ]),
      "carpet",
    ),
    rug,
    fender,
    // Outside walls.
    ...walls(
      [
        [-1.5, 8.4],
        [-6, 8.4],
        [-6, -8.4],
        [6.3, -8.4],
        [6.3, -2.7],
      ],
      { chamfer: 0.7 },
    ),
    // The hearth side: a kerb along the fairway with a gap where the fender
    // leaves it, and another where it comes down onto the green.
    ...wall([-1.5, 8.4], [-1.5, -2.7], { cut: [fender] }),
    ...wall([-1.5, -2.7], [6.3, -2.7], { cut: [fender] }),
    // Armchair legs up the fairway.
    ...legs.map(([x, z]) => hiddenPost(x, z, 0.17, 0.9)),
    // The log basket by the cup.
    hiddenPost(basket[0], basket[2], 0.66, 0.8),
    // The pub dog, curled up in the corner where the fairway turns, thumping its
    // tail across the way round to the green.
    { kind: "dog", at: [-4.1, 0, -7.45], facing: Math.PI / 2, tail: 2.3, tailBase: Math.PI - 0.62, sweep: 0.75, period: 2.2, scale: 0.6 },
  ];
  return {
    id: "pub-02",
    course,
    number: 2,
    name: "The Inglenook",
    catches: 2.2,
    par: 3,
    tee,
    cup,
    teeAim: [-3.75, 0, -3],
    wallStyle: "oak",
    shortcutHint: "Get onto the brass fender from the fairway at a steady pace: it carries you round the fire to the green",
    parSign: { at: [-7.2, 0, 6.8], rotation: 0.6 },
    // The ash pan and the embers inside the fender: drop in and it's out of bounds.
    pits: [
      [
        [-1.5, 8.4],
        [6.3, 8.4],
        [6.3, -2.7],
        [-1.5, -2.7],
      ],
    ],
    pieces,
  };
}

// ---------------------------------------------------------------- 3
/** Height of the window seat's cushion. */
const SEAT = 0.75;

function theSettle(): HoleDef {
  const tee: Vec3 = [0, 0, 6.9];
  const cup: Vec3 = [2.7, SEAT, -5.6];
  // The footstool at the left end: a ramp up onto the seat.
  const stool: StripPiece = { ...ramp([-3.45, 0, 1.5], [-3.45, SEAT, -1.65], 1.7), cover: "cushion" };
  // The black cat sat by the right-hand skirting: roll it into her paws
  // firmly and she bats it up and back onto the seat.
  const brass: PopperPiece = {
    kind: "popper",
    at: [5.0, 0, 2.4],
    radius: 0.5,
    facing: [-0.74, 0.67],
    // At the cup, more or less: she's got a good eye.
    out: [-0.25, -0.97],
    spin: 0.3,
    steady: [11, 0.6],
    gain: 0.88,
    loft: 0.72,
    minSpeed: 2.2,
    style: "cat",
  };
  const pint = FRONT_PROPS.hole3.pint;
  return {
    id: "pub-03",
    course,
    number: 3,
    name: "The Settle",
    catches: 1.6,
    // A dip in the cushions wherever somebody usually sits, and a ridge where the two meet.
    contours: {
      y: SEAT,
      shapes: [
        hill([0, -4.6], [2.7, 2.7], -0.33),
        hill([4.1, -4.3], [1.3, 1.9], -0.18),
      ],
    },
    par: 3,
    tee,
    cup,
    teeAim: [-2, 0, -3],
    inSight: [cup, [-3.45, 0, 1.5], [5, 0, 2.4]],
    wallStyle: "oak",
    shortcutHint: "Roll it firmly into the paws of the black cat sat by the skirting on the right: she bats it up onto the window seat, the way she's looking. Too hard and it clears the cushions",
    parSign: { at: [-7.2, 0, -0.4], rotation: 0.5 },
    // The gap between the back of the cushions and the window.
    pits: [
      [
        [-5.8, -7.5],
        [5.8, -7.5],
        [5.8, -9],
        [-5.8, -9],
      ],
    ],
    pieces: [
      surfaced(floor(-5.4, -1.6, 5.4, 8.4), "carpet"),
      surfaced(floor(-5.4, -7.5, 5.4, -1.6, SEAT), "cushion"),
      stool,
      ...rampWalls(stool, 0.3),
      // The floor's skirting.
      ...walls(
        [
          [-5.4, -1.6],
          [-5.4, 8.4],
          [5.4, 8.4],
          [5.4, -1.6],
        ],
        { chamfer: 0.8 },
      ),
      // The front of the window seat: tall from the floor, and a little lip above the cushion (cut for the footstool).
      ...wall([-5.4, -1.6], [5.4, -1.6], { height: SEAT + 0.16, cut: [stool] }),
      // Settle ends either side of the cushion.
      ...wall([-5.4, -1.6], [-5.4, -7.5], { y: SEAT, height: 0.5 }),
      ...wall([5.4, -1.6], [5.4, -7.5], { y: SEAT, height: 0.5 }),
      // The settle's high back, along the ramp end only: play up the footstool
      // firmly and it holds you on the cushions. The brass end is still open
      // behind, so an over-hit pop clears the seat.
      ...wall([-5.4, -7.5], [0.6, -7.5], { y: SEAT, height: 1.4, thickness: 0.3 }),
      // The window behind: a ball that clears the cushions drops into the gap below it.
      ...wall([-5.8, -9.1], [5.8, -9.1], { y: -1.2, height: 3.4, thickness: 0.3 }),
      brass,
      hiddenPost(pint[0], pint[2], 0.22, 0.8, SEAT),
      // The pub cat prowls up and down the cushions, right across the line.
      { kind: "mover", from: [-3.7, SEAT, -4.5], to: [1.9, SEAT, -4.5], period: 5.5, phase: 0.35, style: "cat" },
    ],
  };
}

export const FRONT: HoleDef[] = [wipeYourFeet(), theInglenook(), theSettle()];
