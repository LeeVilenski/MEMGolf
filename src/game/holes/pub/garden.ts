// The Pub course, holes 16 to 18: the beer garden at dusk, the lock-in after
// last orders, and the long walk home from the far end of the bar to the
// doormat where the round began.
//
// Coordinates as everywhere else: x = east, y = up, z = south (towards the tee).
import type { FloorPiece, HoleDef, Piece, PostPiece, Vec2, Vec3, WallPiece } from "../types";
import { door, floor, kicker, polyFloor, sand, wall, walls } from "../build";
import { hill } from "../contours";

const course = "pub" as const;

/** A floor with a Pub surface. */
function surfaced(f: FloorPiece, surface: FloorPiece["surface"]): FloorPiece {
  return { ...f, surface };
}

/** Collision-only post (the area dressing draws what's really there: a flower tub, a keg, a dog). */
function hiddenPost(x: number, z: number, radius: number, height = 0.8, y = 0): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height, style: "post", hidden: true };
}

/** Collision-only walls round a footprint (furniture drawn by the area dressing). */
function solidBox(x1: number, z1: number, x2: number, z2: number, height: number, y = 0): WallPiece[] {
  return walls(
    [
      [x1, z1],
      [x2, z1],
      [x2, z2],
      [x1, z2],
    ],
    { closed: true, height, y, thickness: 0.12 },
  ).map((w) => ({ ...w, hidden: true }));
}

/** A rectangle of half-size (hw, hd) centred on (cx, cz), turned by `rot` (radians about y). */
function rotRect(cx: number, cz: number, hw: number, hd: number, rot: number): Vec2[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return (
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ] as Vec2[]
  ).map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c] as Vec2);
}

/**
 * Where things stand on holes 16 to 18, shared with the area dressing that
 * draws them (pub/areas/garden.tsx), so the drawings never drift from the colliders.
 */
export const GARDEN_PROPS = (() => {
  // 16: the Spring crate on the patio, the garden wall, then the picnic table
  // pointing straight at the cup.
  const cup16: Vec3 = [2.2, 0, -8.6];
  // The line to the cup, and the crate a good way back along it (time to use what's in it before the wall).
  const on: Vec2 = [-1.7, 8.7];
  const ang = Math.atan2(cup16[0] - on[0], -(cup16[2] - on[1])); // turn from due north
  const crate: Vec3 = [on[0] - Math.sin(ang) * 0.9, 0, on[1] + Math.cos(ang) * 0.9];
  const table: Vec2 = [on[0] + Math.sin(ang) * 5.8, on[1] - Math.cos(ang) * 5.8];
  return {
    hole16: {
      cup: cup16,
      crate,
      /** The picnic table on the shortcut line: centre and turn (radians about y). */
      table: { at: table, rotation: -ang },
      /** The second picnic table (not playable). */
      table2: { at: [4.9, -3.5] as Vec2, rotation: Math.PI / 2 },
      pond: { at: [-6.7, -5.6] as Vec2, r: 3.9 },
      /** Half the width of the picnic table's top. */
      tableHalf: 0.72,
      /**
       * Two sunken rose beds either side of the line from the table to the cup, with a
       * strip of lawn between them: come off the table crooked and you're in the roses.
       */
      beds: (() => {
        const [z1, z2] = [-5, -3];
        const lineX = (z: number) => on[0] + Math.tan(ang) * (on[1] - z);
        const half = 0.5;
        return [
          [
            [-1.3, z2],
            [lineX(z2) - half, z2],
            [lineX(z1) - half, z1],
            [-1.3, z1],
          ],
          [
            [lineX(z2) + half, z2],
            [2.5, z2],
            [2.5, z1],
            [lineX(z1) + half, z1],
          ],
        ] as Vec2[][];
      })(),
      /** Where the dog waits. */
      dog: [5.6, 0, -13.0] as Vec3,
      tubs: [
        [-2.6, -1.0, 0.42],
        [4.6, 1.6, 0.38],
        [-1.2, -11.8, 0.42],
      ] as [number, number, number][],
      wallY: 0.6,
    },
    hole17: {
      counterY: 0.85,
      tables: [
        [-4.8, 8.8],
        [-0.4, 3.4],
        [5.2, -1.8],
        [-5.8, -1.8],
      ] as Vec2[],
      kegs: [
        [-1.2, -7.3],
        [2.6, -6.7],
      ] as Vec2[],
      crate: [1.25, 0, 9.1] as Vec3,
      crateDir: [-0.33, -0.944] as Vec2,
      bell: [6.8, 2.6, -6.4] as Vec3,
    },
    hole18: {
      barY: 0.9,
      bell: [-0.4, 0.9, -9.7] as Vec3,
      pool: [-1.8, -1.2] as Vec2,
      fire: [-7.9, 3.3] as Vec2,
      chairs: [3.6, -0.4] as Vec2,
      dog: [-4.7, 7.4] as Vec2,
    },
  };
})();

/** The part of an outline between two lines across it (z1 < z2). */
function between(pts: Vec2[], z1: number, z2: number): Vec2[] {
  const cut = (p: Vec2[], z: number, keep: 1 | -1) =>
    p.flatMap((a, i): Vec2[] => {
      const b = p[(i + 1) % p.length];
      const [ia, ib] = [(a[1] - z) * keep >= 0, (b[1] - z) * keep >= 0];
      const at: Vec2 = [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1] || 1), z];
      return [...(ia ? [a] : []), ...(ia !== ib ? [at] : [])];
    });
  return cut(cut(pts, z1, 1), z2, -1);
}

// ---------------------------------------------------------------- 16
function beerGarden(): HoleDef {
  const P = GARDEN_PROPS.hole16;
  const tee: Vec3 = [-2.1, 0, 10.7];
  const cup = P.cup;
  const [tx, tz] = P.table.at;
  const rot = P.table.rotation;
  const side = (k: number): [number, number] => [tx + Math.cos(-rot) * k, tz + Math.sin(-rot) * k];
  const tableTop = rotRect(tx, tz, P.tableHalf, 2.7, rot);
  const benchL = rotRect(...side(-1.05), 0.26, 2.7, rot);
  const benchR = rotRect(...side(1.05), 0.26, 2.7, rot);
  const around = rotRect(tx, tz, 1.36, 2.75, rot);
  // The duck pond bites into the west side of the lawn.
  const { at: pondC, r: pondR } = P.pond;
  const bite: Vec2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + 0.25 + ((Math.PI - 0.5) * i) / 14;
    bite.push([pondC[0] + Math.cos(a) * pondR, pondC[1] - Math.sin(a) * pondR]);
  }
  const pondEdge = pondR * Math.sin(Math.PI / 2 - 0.25);
  const lawn: Vec2[] = [
    [-7, 6.4],
    [7, 6.4],
    [7, -14],
    [-7, -14],
    ...bite
      .slice()
      .reverse()
      .filter(([x]) => x >= -7.05)
      .map(([x, z]) => [Math.max(-7, x), z] as Vec2),
  ];
  // The lawn round the rose beds: all of it north and south of them, and what's left between.
  const [bedL, bedR] = P.beds;
  const [bz1, bz2] = [bedL[2][1], bedL[0][1]];
  const strip = between(lawn, bz1, bz2);
  const lawns: Vec2[][] = [
    between(lawn, bz2, 6.4),
    between(lawn, -14, bz1),
    // (West of the left-hand bed, round to the pond.)
    [...strip.filter(([x]) => x < -1.3), [-1.3, bz2], [-1.3, bz1]],
    [bedL[1], bedR[0], bedR[3], bedL[2]],
    [bedR[1], [7, bz2], [7, bz1], bedR[2]],
  ];
  const pond: Vec2[] = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [pondC[0] + Math.cos(a) * pondR, pondC[1] + Math.sin(a) * pondR] as Vec2;
  });
  return {
    id: "pub-16",
    course,
    number: 16,
    name: "The Beer Garden",
    par: 4,
    tee,
    cup,
    teeAim: [5.8, 0, 6.4],
    // Three grassy hillocks round the cup, with dips between them.
    contours: {
      y: 0,
      shapes: [
        hill([4.6, -9], [2.1, 2.3], 0.39),
        hill([-0.6, -9.6], [2, 2], 0.33),
        hill([2, -12], [2.2, 1.7], 0.33),
      ],
    },
    outdoors: true,
    wallStyle: "hedge",
    shortcutHint: "Pick up the Spring crate on the patio and hop the garden wall onto the picnic table, which runs straight at the cup",
    fixedPowerups: [{ at: P.crate, kind: "spring", keep: true }],
    powerups: [],
    // The duck pond and the rose beds: roll in and it's out of bounds.
    pits: [pond, ...P.beds],
    pieces: [
      // The patio outside the back door.
      surfaced(floor(-7, 6.4, 7, 12), "stone"),
      // The lawn, with the pond and the beds cut out of it.
      ...lawns.map((l) => surfaced(polyFloor(l), "lawn")),
      // The patio's low brick sides, the back one a bit taller. (The pub stands a little way behind it: there's
      // to be room for you to look up the hole from the tee without the building in the way.)
      ...wall([-7, 12], [7, 12], { height: 0.8, thickness: 0.3, style: "brick" }),
      ...wall([-7, 6.4], [-7, 12], { height: 0.45, style: "brick" }),
      ...wall([7, 6.4], [7, 12], { height: 0.45, style: "brick" }),
      // The tall garden wall, and the gate through it.
      ...wall([-7, 6.4], [4.5, 6.4], { height: P.wallY, thickness: 0.3, style: "brick" }),
      door([4.5, 0, 6.4], 2.45, [1, 0], -1.5, 5.5, { style: "ranch", height: 0.55 }),
      // Hedges round the lawn (not along the pond, which is open water).
      ...walls(
        [
          [-7, -14 + 0.01],
          [7, -14],
          [7, 6.4],
        ],
        { chamfer: 0.8, height: 0.55, thickness: 0.42 },
      ),
      ...wall([-7, 6.4], [-7, pondC[1] + pondEdge + 0.2], { height: 0.55, thickness: 0.42 }),
      ...wall([-7, -14], [-7, pondC[1] - pondEdge - 0.2], { height: 0.55, thickness: 0.42 }),
      // The picnic table: its top is playable, benches either side.
      surfaced(polyFloor(tableTop, 0.74), "oak"),
      surfaced(polyFloor(benchL, 0.42), "oak"),
      surfaced(polyFloor(benchR, 0.42), "oak"),
      ...walls(around, { closed: true, height: 0.42, thickness: 0.12 }).map((w) => ({ ...w, hidden: true })),
      // A second picnic table and the flower tubs.
      ...solidBox(P.table2.at[0] - 1.1, P.table2.at[1] - 1.3, P.table2.at[0] + 1.1, P.table2.at[1] + 1.3, 0.75),
      ...P.tubs.map(([x, z, r]) => hiddenPost(x, z, r, 0.5)),
      // The pub dog, loose on the lawn: it chases whichever ball is moving.
      { kind: "chaser", home: P.dog, yard: [-1.2, -13.2, 6.0, 3.4], avoid: P.beds.map((b) => [Math.min(...b.map((q) => q[0])), bz1, Math.max(...b.map((q) => q[0])), bz2]), speed: 2.2, style: "dog" },
    ],
  };
}

/** The profile up hole 17's crate: how far along, how high. */
export const CRATE17: Vec2[] = [
  [0, 0],
  [0.9, 0.25],
  [1.8, 0.85],
];
/** The swinging end panel in hole 17's first settle. */
export const GATE17 = { x1: 5.4, x2: 7.0, phase: 0 };

// ---------------------------------------------------------------- 17
function lockIn(): HoleDef {
  const P = GARDEN_PROPS.hole17;
  const tee: Vec3 = [1.9, 0, 11];
  const cup: Vec3 = [-7.3, 0, -7.25];
  const counterY = P.counterY;
  // The tipped-up beer crate in the bottom aisle, lined up over both settles at the bar.
  const k0 = P.crate;
  const dir = P.crateDir;
  // A bar towel wedged up its foot eases the ball onto it, so less pace is lost at the bottom.
  const up = (d: number, y: number): Vec3 => [k0[0] + dir[0] * d, y, k0[2] + dir[1] * d];
  const kick = CRATE17.slice(1).map((q, i) => ({ ...kicker(up(...CRATE17[i]), up(...q), 0.9), cover: "towel" as const, sided: true, launch: i === CRATE17.length - 2 }));
  return {
    id: "pub-17",
    course,
    number: 17,
    name: "The Lock-In",
    par: 5,
    tee,
    cup,
    teeAim: [-6, 0, 9],
    wallStyle: "oak",
    shortcutHint: "Hit the tipped-up beer crate hard on the cup's line: over both settles, under the roller shutter and down behind the bar",
    powerups: [],
    pieces: [
      // The bar room.
      { ...surfaced(floor(-8.1, -4.4, 8.1, 12.2), "oak"), painted: true },
      // The counter (top is playable), with the bar flap open at the east end.
      surfaced(floor(-8.1, -6.0, 5.6, -4.4, counterY), "oak"),
      // Behind the bar: the serving aisle, open to the room through the flap.
      { ...surfaced(floor(-8.1, -8.0, 8.1, -6.0), "oak"), painted: true },
      { ...surfaced(floor(5.6, -6.0, 8.1, -4.4), "oak"), painted: true },
      // Counter front and back faces (drawn by the dressing).
      // (Thick, so a ball slammed into them can't squeeze through into the counter.)
      ...wall([-8.1, -4.6], [5.4, -4.6], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      ...wall([-8.1, -5.8], [5.4, -5.8], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      ...wall([5.4, -5.8], [5.4, -4.6], { height: counterY, thickness: 0.4 }).map((w) => ({ ...w, hidden: true })),
      // Room walls, and the back-bar shelves.
      ...walls(
        [
          [-8.1, -4.4],
          [-8.1, 12.2],
          [8.1, 12.2],
          [8.1, -8.0],
          [-8.1, -8.0],
          [-8.1, -6.0],
        ],
        { chamfer: 0.6, height: 0.7 },
      ),
      // Two long, high-backed settles: you can only go round them (drawn by the dressing).
      // (One end panel of the first swings open while the landlord's back is turned: he's mopping the far side.)
      ...wall([-3.4, 6.2], [GATE17.x1, 6.2], { height: 1.15, thickness: 0.42 }).map((w) => ({ ...w, hidden: true })),
      ...wall([GATE17.x2, 6.2], [8.1, 6.2], { height: 1.15, thickness: 0.42 }).map((w) => ({ ...w, hidden: true })),
      door([GATE17.x1, 0, 6.2], GATE17.x2 - GATE17.x1 - 0.05, [1, 0], 1.45, 6, { style: "ranch", height: 0.6, phase: GATE17.phase }),
      ...wall([-8.1, 0.6], [3.4, 0.6], { height: 1.15, thickness: 0.42 }).map((w) => ({ ...w, hidden: true })),
      ...kick,
      // Run-off: the glass washer at the foot of the counter, where short balls drop.
      { ...sand(-3.6, -3.4, 1.8, 0.92, 0, 0), depth: 0.2, look: "glasswasher" },
      // The roller shutter over the counter, and the bell that dims the lights.
      { kind: "shutter", from: [-8.1, -5.45], to: [5.6, -5.45], y: counterY, open: 1.5, period: 7, shut: 0.38, lamp: [-0.2, 3.3, -5.45], costs: true },
      { kind: "dim", period: 16, length: 3.2, phase: 0.55, bell: P.bell },
      // Tables with the chairs up on them.
      ...P.tables.flatMap(([x, z]) => solidBox(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0.75)),
      // The landlord, mopping the top aisle.
      { kind: "mover", from: [4.4, 0, -2.9], to: [7.3, 0, -2.9], period: 6, size: [0.5, 1.9, 0.5], style: "landlord" },
      // Kegs behind the bar.
      ...P.kegs.map(([x, z]) => hiddenPost(x, z, 0.32, 0.7)),
    ],
  };
}

// ---------------------------------------------------------------- 18
function timeGentlemen(): HoleDef {
  const P = GARDEN_PROPS.hole18;
  const barY = P.barY;
  const tee: Vec3 = [-7.5, barY, -9.7];
  const cup: Vec3 = [5.0, 0, 11.0];
  const [px, pz] = P.pool;
  const [fx, fz] = P.fire;
  const [chx, chz] = P.chairs;
  return {
    id: "pub-18",
    course,
    number: 18,
    name: "Time, Gentlemen, Please",
    par: 5,
    tee,
    cup,
    teeAim: [6, barY, -9.7],
    wallStyle: "oak",
    parSign: { at: [9.6, 0, -11], rotation: -Math.PI / 2 },
    shortcutHint: "Putt into the yard of ale's funnel beside the tee at just the right pace: it carries you the length of the pub to the doormat",
    powerups: [],
    pieces: [
      // The bar top, the tee at its far end.
      surfaced(floor(-8.4, -10.8, 6.2, -8.6, barY), "oak"),
      // Brass rail along the front of the bar; the back drops away behind the bar.
      ...wall([-8.4, -8.6], [4.6, -8.6], { y: barY, height: 0.2, thickness: 0.1, style: "brass" }),
      ...wall([-8.4, -10.8], [-8.4, -8.6], { y: barY, height: 0.2, thickness: 0.1, style: "brass" }),
      // Crate steps down at the east end.
      surfaced(floor(4.6, -8.6, 7.4, -7.4, 0.6), "oak"),
      surfaced(floor(4.6, -7.4, 7.4, -6.2, 0.3), "oak"),
      // The floor of the pub.
      { ...surfaced(floor(-8.6, -8.6, 8.6, 9.4), "oak"), painted: true },
      // The entrance flagstones and, by the door, the doormat where the round began.
      surfaced(floor(1.8, 9.4, 8.6, 10.0), "stone"),
      surfaced(floor(1.8, 10.0, 3.6, 12.6), "stone"),
      surfaced(floor(6.4, 10.0, 8.6, 12.6), "stone"),
      surfaced(floor(3.6, 10.0, 6.4, 12.6), "mat"),
      ...walls(
        [
          [4.6, -8.6],
          [-8.6, -8.6],
          [-8.6, 9.4],
          [1.8, 9.4],
          [1.8, 12.6],
          [3.6, 12.6],
        ],
        { chamfer: 0.6, height: 0.6 },
      ),
      ...walls(
        [
          [6.4, 12.6],
          [8.6, 12.6],
          [8.6, -8.6],
          [7.4, -8.6],
        ],
        { chamfer: 0.6, height: 0.6 },
      ),
      // Pool table, fireplace, stacked chairs and the sleeping dog (drawn by the dressing).
      ...solidBox(px - 2.7, pz - 1.8, px + 2.7, pz + 1.8, 0.8),
      ...solidBox(fx - 0.7, fz - 2.9, fx + 0.7, fz + 2.9, 0.5),
      ...solidBox(chx - 1.1, chz - 1.0, chx + 1.1, chz + 1.0, 0.75),
      hiddenPost(P.dog[0], P.dog[1], 0.5, 0.5),
      // The last-orders bell's clapper, swinging across the bar.
      { kind: "mover", from: [P.bell[0], barY, -10.5], to: [P.bell[0], barY, -8.9], period: 2.6, size: [0.22, 0.5, 0.22], style: "clapper" },
      // The yard of ale, hanging from the beam the length of the pub.
      {
        kind: "tube",
        points: [
          [-6.4, barY, -10.3],
          [-6.2, barY + 0.5, -10.9],
          [-5.4, 2.6, -10.6],
          [-2.0, 2.9, -7.0],
          [2.6, 2.4, 1.0],
          [4.7, 1.4, 5.6],
          [5.08, 0.25, 7.3],
          [5.1, 0.12, 8.0],
        ],
        mouth: 0.22,
        inDir: [0, -1],
        exitDir: [0, 1],
        minSpeed: 6,
        maxSpeed: 7.2,
        keep: 10,
      },
    ] as Piece[],
  };
}

export const GARDEN: HoleDef[] = [beerGarden(), lockIn(), timeGentlemen()];
