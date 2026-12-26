// Holes 4 to 6: the great hall, the dining room and the ballroom, one behind
// another down the middle of the house. (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, Piece, Vec2, Vec3, WallPiece } from "../types";
import type { ArmourPiece } from "../hauntedTypes";
import { arcPoints, floor, polyFloor, ramp, wall, walls } from "../build";
import { bank } from "./bank";
import { FLOOR_Y as Y, HOUSE_X as X, ROOMS } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"]): FloorPiece => ({ ...f, surface });
const up = { y: Y, style: "ebony" as const };
const hiddenWall = (from: Vec2, to: Vec2, height: number, thickness: number, y = Y, y2 = y): WallPiece => ({ kind: "wall", from, to, y, y2, height, thickness, hidden: true, style: "ebony" });
const rect = (x1: number, z1: number, x2: number, z2: number): Vec2[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];

// ------------------------------------------------------------------ 4. Suits of Armour

const H = ROOMS.hall;
/** z, counting feet up the hall from its south end. */
const hz = (d: number) => H.z2 - d;
const CARPET = 1.5;
/** How far the shields stand out from the middle of the hall. */
const SHIELD = 5.5;
/** Pairs of suits face each other this far up the hall: where a ball off the first
 *  shield meets the next. (Each bounce costs it a little sideways, so the gaps grow.) */
const GUARD = [5.85, 14.15, 22.9];
/** ...and where it crosses the carpet in between, which is where the axes hang. */
const AXES = [10, 18.5];
const TRAPS = [14.15, 22.9];
/** Pillars down both walls: no way up the hall off the panelling. */
export const PILLARS = [10, 18.2].flatMap((d) => [-1, 1].map((s): Vec2 => [X + s * 6.25, hz(d)]));

const suit = (d: number, side: 1 | -1): Piece[] => {
  const x = X + side * SHIELD;
  const z = hz(d);
  const back = side > 0 ? H.x2 : H.x1;
  const armour: ArmourPiece = { kind: "armour", at: [x, Y, z], facing: side > 0 ? -1 : 1 };
  return [
    armour,
    { ...hiddenWall([x + side * 0.09, z - 0.85], [x + side * 0.09, z + 0.85], 1.5, 0.18), style: "shield" },
    // The plinth he stands on.
    hiddenWall([x + side * 0.3, z - 0.8], [back, z - 0.8], 0.6, 0.12),
    hiddenWall([x + side * 0.3, z + 0.8], [back, z + 0.8], 0.6, 0.12),
  ];
};
const trap = (d: number): Vec2[] => rect(X - 1.3, hz(d) - 1.3, X + 1.3, hz(d) + 1.3);

const armour: HoleDef = {
  id: "haunted-4",
  course: "haunted",
  number: 4,
  name: "Suits of Armour",
  catches: 0.3,
  par: 3,
  tee: [X, Y, hz(1.9)],
  cup: [X, Y, hz(27.5)],
  teeAim: [X, Y, hz(12)],
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  wallStyle: "ebony",
  flyover: [
    [X + 3.3, Y, hz(7)],
    [X + 3.3, Y, hz(22)],
  ],
  parSign: { at: [X + 6.85, Y + 0.58, hz(3.4)], rotation: -0.8, post: 1.5, side: -1 },
  powerups: [
    [X + 3.4, Y, hz(12)],
    [X - 3.4, Y, hz(19)],
  ],
  shortcutHint: "Ring the ball off the first shield, across to the one opposite and back to the third: it zigzags up the hall, past both axes, and the third knight bats it at the cup. Meet the middle of his shield, or it goes wide.",
  pieces: [
    as(floor(H.x1, H.z1, X - CARPET, H.z2, Y), "flags"),
    { ...as(floor(X - CARPET, H.z1, X + CARPET, H.z2, Y), "hall"), cuts: TRAPS.map(trap) },
    as(floor(X + CARPET, H.z1, H.x2, H.z2, Y), "flags"),
    ...walls(rect(H.x1, H.z1, H.x2, H.z2), { ...up, height: 0.6, closed: true }),
    ...GUARD.flatMap((d) => [...suit(d, 1), ...suit(d, -1)]),
    ...PILLARS.map((at): Piece => ({ kind: "post", at: [at[0], Y, at[1]], radius: 0.62, height: 2, style: "pump", hidden: true })),
    ...TRAPS.map((d): Piece => ({ kind: "trapdoor", at: [X, Y, hz(d)], size: [2.6, 2.6] })),
    { kind: "axe", at: [X, Y, hz(AXES[0])], length: 5.6, swing: 0.58, period: 3.4 },
    { kind: "axe", at: [X, Y, hz(AXES[1])], length: 5.6, swing: 0.58, period: 3.4, phase: 0.3 },
  ],
};

// ------------------------------------------------------------------ 5. Dinner Is Served

const D = ROOMS.dining;
const dz = (d: number) => D.z2 - d;
const TABLE = { half: 2.8, near: 8.6, far: 21, top: Y + 2 };
/** The screen across the far end of the room, with a gap at the left. */
const SCREEN = 26.4;
const GUARD_H = 1.35;
const tableTee: Vec3 = [X + 2, Y, dz(2)];
const dinnerCup: Vec3 = [X - 2.8, Y, dz(28.8)];
/** A point on the straight line from the tee to the dish, `d` up the room. */
const onLine = (d: number, y: number): Vec3 => {
  const k = (d - 2) / 26.8;
  return [tableTee[0] + (dinnerCup[0] - tableTee[0]) * k, y, dz(d)];
};
const leaf = ramp([X, Y, dz(4)], [X, TABLE.top, dz(TABLE.near)], TABLE.half * 2);
const candlestick = (x: number, d: number): Piece[] => [
  { kind: "post", at: [X + x, TABLE.top, dz(d)], radius: 0.24, height: 0.9, style: "pump", hidden: true },
  { kind: "hauntprop", item: "candlestick", at: [X + x, TABLE.top, dz(d)] },
];
const plates = (x1: number, x2: number, d: number, period: number, phase: number): Piece => ({ kind: "hauntmover", item: "plates", from: [X + x1, TABLE.top, dz(d)], to: [X + x2, TABLE.top, dz(d)], period, phase });
const chair = (side: 1 | -1, d: number, out: number, period: number, phase: number): Piece => ({
  kind: "hauntmover",
  item: "chair",
  from: [X + side * 3.75, Y, dz(d)],
  to: [X + side * (3.75 + out), Y, dz(d)],
  period,
  phase,
  rotation: side > 0 ? -Math.PI / 2 : Math.PI / 2,
});
const LONE: Vec3 = [X - 5.2, Y, dz(28.73)];
const TW = TABLE.half;
/** The ramp's height above the floor, this far up the room. */
const LEAF: Vec2[] = [[4.05, 0], [4.92, 0.22], [7.68, 1.78], [TABLE.near, 2]];

const dinner: HoleDef = {
  id: "haunted-5",
  course: "haunted",
  number: 5,
  name: "Dinner Is Served",
  par: 3,
  tee: tableTee,
  cup: dinnerCup,
  teeAim: onLine(10, Y),
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  wallStyle: "ebony",
  flyover: [
    [X - 5.6, Y, dz(5)],
    [X - 7, Y, dz(20)],
    [X - 7, Y, dz(28)],
  ],
  parSign: { at: [X + 7.4, Y - 0.6, dz(10)], rotation: -0.35 },
  // On the way up: a firm putt takes off at the top, and would sail over one on the table.
  fixedPowerups: [{ at: onLine(6.4, Y + (2 * 2.4) / 4.6), kind: "spring", keep: true, tilt: 0.56 }],
  powerups: [[X - 7, Y, dz(16)]],
  shortcutHint: "Pick up the Spring on the ramp, on to the table and between the plates; jump at the very end, over the hound, and drop into the butler's dish.",
  pieces: [
    as(floor(D.x1, D.z1, D.x2, D.z2, Y), "porch"),
    ...walls(rect(D.x1, D.z1, D.x2, D.z2), { ...up, height: 0.6, closed: true, chamfer: 0.9 }),
    ...bank([D.x1, D.z2], 1, -1, 2.8, "urn"),
    ...bank([D.x1, D.z1], 1, 1, 2.8, "urn"),
    // The table, its cloth down to the floor, and the end leaf let down as a way up.
    as(floor(X - TW, dz(TABLE.far), X + TW, dz(TABLE.near), TABLE.top), "cloth"),
    { ...leaf, style: "runner" },
    hiddenWall([X - TW + 0.05, dz(TABLE.near)], [X - TW + 0.05, dz(TABLE.far)], TABLE.top - Y - 0.07, 0.1),
    hiddenWall([X + TW - 0.05, dz(TABLE.near)], [X + TW - 0.05, dz(TABLE.far)], TABLE.top - Y - 0.07, 0.1),
    hiddenWall([X - TW, dz(TABLE.far) + 0.05], [X + TW, dz(TABLE.far) + 0.05], TABLE.top - Y - 0.07, 0.1),
// (The ramp eases in and out at its ends: these follow it, just under its surface.)
    ...[-1, 1].flatMap((s) =>
      LEAF.slice(1).map(([d, y], i) => hiddenWall([X + s * (TW - 0.05), dz(LEAF[i][0])], [X + s * (TW - 0.05), dz(d)], 1.8, 0.1, Y + LEAF[i][1] - 1.84, Y + y - 1.84)),
    ),
    // One more on the floor behind the screen, dead on the line off the far corner: hitting it right round the
    // outside of the room off both corners isn't a way to an ace. (There's plenty of room either side of it.)
    { kind: "post", at: LONE, radius: 0.24, height: 0.9, style: "pump", hidden: true },
    { kind: "hauntprop", item: "candlestick", at: LONE },
    { kind: "hauntprop", item: "tablecloth", at: [X, TABLE.top, dz((TABLE.near + TABLE.far) / 2)] },
    ...candlestick(1.5, 15.4),
    ...candlestick(-1.9, 14),
    ...candlestick(1.1, 19.6),
    plates(-1.9, 0.6, 16.6, 4.4, 0),
    plates(1.6, -1, 18.4, 5.2, 0.35),
    chair(-1, 10, 1.7, 5, 0),
    chair(-1, 14, 1.7, 6.2, 0.4),
    chair(-1, 18, 1.7, 5.6, 0.7),
    chair(1, 10, 0.7, 7, 0.2),
    chair(1, 14, 0.7, 8, 0.6),
    chair(1, 18, 0.7, 7.4, 0.1),
    {
      kind: "hound",
      at: [X, Y, dz(23.7)],
      size: [9.4, 4.8],
      path: [
        [X - 6.8, dz(22.4)],
        [X - 7, dz(8)],
        [X - 4, dz(2.6)],
      ],
    },
    // The fireguard: only a ball in the air gets over it.
    ...wall([D.x1 + 3.6, dz(SCREEN)], [X - 4.6, dz(SCREEN)], { ...up, height: 0.6 }),
    { ...hiddenWall([X - 4.6, dz(SCREEN)], [X + 4.6, dz(SCREEN)], GUARD_H, 0.16), style: "brass" },
    { kind: "hauntprop", item: "fireguard", at: [X, Y, dz(SCREEN)] },
    ...wall([X + 4.6, dz(SCREEN)], [D.x2, dz(SCREEN)], { ...up, height: 0.6 }),
    { kind: "dish", at: dinnerCup, radius: 0.28 },
  ],
};

// ------------------------------------------------------------------ 6. The Last Waltz

const B = ROOMS.ballroom;
const sN = Math.sqrt(B.r ** 2 - B.half ** 2);
const nN = Math.sqrt(B.r ** 2 - B.north ** 2);
const aS = Math.atan2(sN, B.half);
const aN = Math.atan2(nN, B.north);
/** Round the room from the south passage: up the east side, the north end, and down the west side. */
const FLOOR_OUT: Vec2[] = [
  [B.x + B.half, B.z2],
  ...arcPoints(B.x, B.z, B.r, aS, -aN, 14),
  [B.x + B.north, B.z1],
  [B.x - B.north, B.z1],
  ...arcPoints(B.x, B.z, B.r, Math.PI + aN, Math.PI - aS, 14),
  [B.x - B.half, B.z2],
];

const waltz: HoleDef = {
  id: "haunted-6",
  course: "haunted",
  number: 6,
  name: "The Last Waltz",
  par: 3,
  tee: [B.x, Y, B.z2 - 1.6],
  cup: [B.x, Y, B.z1 + 1.8],
  teeAim: [B.x, Y, B.z],
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  wallStyle: "ebony",
  flyover: arcPoints(B.x, B.z, 7.6, 1.2, -1.25, 4).map(([x, z]): Vec3 => [x, Y, z]),
  parSign: { at: [B.x + 2.2, Y + 0.58, B.z2 - 4.8], rotation: -0.25, post: 1.5 },
  powerups: [
    [B.x + 9.4, Y, B.z + 1],
    [B.x - 9.4, Y, B.z - 1],
  ],
  shortcutHint: "Roll the ball gently, straight to the bride's feet, as she comes past the door: she won't take one that's come off a wall. She waltzes it round the floor and sets it down by the cup.",
  pieces: [
    as(polyFloor(FLOOR_OUT, Y), "parquet"),
    ...walls(FLOOR_OUT, { ...up, height: 0.6, closed: true }),
    { kind: "post", at: [B.x, Y, B.z], radius: 1.5, height: 1.5, style: "post", hidden: true },
    { kind: "hauntprop", item: "piano", at: [B.x, Y, B.z] },
    {
      kind: "dance",
      at: [B.x, Y, B.z],
      rings: [
        { r: 4, n: 4, period: 8, dir: -1 },
        // (Once round between strikes: so she always passes the door at the same time by the clock.)
        { r: 7, n: 5, period: 10, dir: 1, phase: 0.72 },
      ],
      bride: 1,
      maxSpeed: 3,
      door: 5,
      strike: { period: 15, on: 5, phase: 0.2 },
    },
  ],
};

export const ROOM_HOLES: HoleDef[] = [armour, dinner, waltz];
