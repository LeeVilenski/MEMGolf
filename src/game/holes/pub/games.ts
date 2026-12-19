// Pub holes 7 to 9: the games room, in the afternoon. A pool table, a
// full-size snooker table and the floor underneath them, under the green
// lampshades. Holes 7 and 8 are played on top of the tables (fall off and
// you're on the pub floor: out of bounds); hole 9 is down on the floor.
//
// Tables are built for play more than to scale (a pool table's cloth is about
// 6.4 × 12.8, its balls 0.36 across).

import type { HoleDef, Piece, PocketPiece, PoolBallPiece, TablePiece, Vec2, Vec3, WallPiece } from "../types";
import { wall } from "../build";

const course = "pub" as const;

/** Height of the pub floor the tables stand on. */
export const GAMES_FLOOR_Y = 0;
/** Height of the cloth of the tables you play on top of (holes 7 and 8). */
export const TABLE_TOP = 6;

export const POOL_CLOTH = "#176a3f";
export const SNOOKER_CLOTH = "#135a33";
/** Pocket radius: pool pockets are generous, snooker pockets tight. */
const POCKET_R = { pool: 0.37, snooker: 0.3 };
const CUSHION_T = 0.2;
const CUSHION_H = 0.17;

export interface TableOpts {
  /** Cloth (x1, z1, x2, z2): the cushions run along its edges. */
  rect: [number, number, number, number];
  y: number;
  floorY: number;
  style?: "pool" | "snooker";
  /** Pockets by name; each is out of bounds unless listed in `open` or `cup`. */
  cup?: PocketName;
  open?: PocketName[];
  cabinet?: boolean;
  slot?: Vec2;
  /** Rolling resistance relative to felt. */
  roll?: number;
  lamp?: number;
  rail?: number;
}

export type PocketName = "nw" | "ne" | "w" | "e" | "sw" | "se";

/** Where each pocket sits (centre of the hole). Corners on the corner; middles just outside the long sides. */
export function pocketSpots(rect: [number, number, number, number]): Record<PocketName, Vec2> {
  const [x1, z1, x2, z2] = rect;
  const cz = (z1 + z2) / 2;
  return {
    nw: [x1 + 0.02, z1 + 0.02],
    ne: [x2 - 0.02, z1 + 0.02],
    w: [x1 - 0.1, cz],
    e: [x2 + 0.1, cz],
    sw: [x1 + 0.02, z2 - 0.02],
    se: [x2 - 0.02, z2 - 0.02],
  };
}

/** Where to put the cup in a corner pocket (just in from the corner, clear of the cushions). */
export function cupInCorner(rect: [number, number, number, number], name: "nw" | "ne" | "sw" | "se", y: number): Vec3 {
  const [x1, z1, x2, z2] = rect;
  const i = CUSHION_T + 0.12;
  const x = name.endsWith("w") ? x1 + i : x2 - i;
  const z = name.startsWith("n") ? z1 + i : z2 - i;
  return [x, y, z];
}

/**
 * A pool (or snooker) table: cloth with real pocket holes, cushions between
 * the pockets, the woodwork, and a pocket piece for each hole (out of bounds
 * unless it's open). The cup corner, if any, has no hole: the cushions close
 * off behind the cup instead.
 */
export function poolTable(o: TableOpts): Piece[] {
  const [x1, z1, x2, z2] = o.rect;
  const rail = o.rail ?? 0.62;
  const spots = pocketSpots(o.rect);
  const names = Object.keys(spots) as PocketName[];
  const holes = names.filter((n) => n !== o.cup);
  const pr = POCKET_R[o.style ?? "pool"];
  const cloth = o.style === "snooker" ? SNOOKER_CLOTH : POOL_CLOTH;
  const pieces: Piece[] = [];
  pieces.push({
    kind: "floor",
    center: [(x1 + x2) / 2, o.y, (z1 + z2) / 2],
    size: [x2 - x1 + rail * 2, z2 - z1 + rail * 2],
    surface: "baize",
    color: cloth,
    roll: o.roll ?? (o.style === "snooker" ? 1.1 : 0.75),
    thickness: 0.3,
    holes: holes.map((n) => [spots[n][0], spots[n][1], pr] as [number, number, number]),
  });
  for (const n of holes) {
    const open = o.open?.includes(n);
    pieces.push({ kind: "pocket", at: [spots[n][0], o.y, spots[n][1]], radius: pr, open } as PocketPiece);
  }
  // Cushions: along each side, stopping short of the pockets (the jaws).
  const t = CUSHION_T / 2;
  const jawC = pr + 0.12;
  const jawM = pr + 0.02;
  const cush = (a: Vec2, b: Vec2): WallPiece[] => wall(a, b, { y: o.y, height: CUSHION_H, thickness: CUSHION_T, style: "cushion" });
  const cz = (z1 + z2) / 2;
  const cupC = o.cup;
  const endN = (side: "w" | "e") => (cupC === `n${side}` ? t : jawC);
  const endS = (side: "w" | "e") => (cupC === `s${side}` ? t : jawC);
  // Short ends (north z1, south z2).
  pieces.push(...cush([x1 + (cupC === "nw" ? t : jawC), z1 + t], [x2 - (cupC === "ne" ? t : jawC), z1 + t]));
  pieces.push(...cush([x1 + (cupC === "sw" ? t : jawC), z2 - t], [x2 - (cupC === "se" ? t : jawC), z2 - t]));
  // Long sides, in two halves round the middle pockets.
  for (const [x, side] of [
    [x1 + t, "w"],
    [x2 - t, "e"],
  ] as const) {
    pieces.push(...cush([x, z1 + endN(side)], [x, cz - jawM]));
    pieces.push(...cush([x, cz + jawM], [x, z2 - endS(side)]));
  }
  pieces.push({
    kind: "table",
    rect: o.rect,
    y: o.y,
    floorY: o.floorY,
    rail,
    pockets: names.map((n) => spots[n]),
    colour: cloth,
    cabinet: o.cabinet,
    slot: o.slot,
    style: o.style,
    lamp: o.lamp,
  } as TablePiece);
  if (o.cabinet) {
    // You can't roll under it: a solid cabinet down to the floor (gap for the ball-return slot).
    const ox1 = x1 - rail * 0.8;
    const ox2 = x2 + rail * 0.8;
    const oz1 = z1 - rail * 0.8;
    const oz2 = z2 + rail * 0.8;
    const h = o.y - o.floorY - 0.3;
    const side = (a: Vec2, b: Vec2) => wall(a, b, { y: o.floorY, height: h, thickness: 0.2, style: "oak" }).map((w) => ({ ...w, hidden: true }));
    pieces.push(...side([ox1, oz1], [ox1, oz2]), ...side([ox2, oz1], [ox2, oz2]), ...side([ox1, oz2], [ox2, oz2]));
    if (o.slot) {
      pieces.push(...side([ox1, oz1], [o.slot[0] - 0.6, oz1]), ...side([o.slot[0] + 0.6, oz1], [ox2, oz1]));
    } else pieces.push(...side([ox1, oz1], [ox2, oz1]));
  }
  return pieces;
}

/** Walls that are only colliders (the dressing draws the bench or chairs there). */
const hidden = (ws: WallPiece[]) => ws.map((w) => ({ ...w, hidden: true }));

/** Where the games room's furniture stands, shared with the dressing that draws it. */
export const GAMES_PROPS = {
  hole9: {
    stool: [-4.6, 0, 4.6] as Vec3,
    stoolLegs: [0, 1, 2].map((k) => [-4.6 + Math.cos((k * Math.PI * 2) / 3) * 1.1, 4.6 + Math.sin((k * Math.PI * 2) / 3) * 1.1] as Vec2),
    chairs: { x1: -6.4, x2: -4.4, z: 0.4 },
    benches: { x: 4.75, z1: -6.4, z2: 3.2 },
    /** The crate stack and its plank (filled in when hole 9 is built). */
    crates: { pad: [0, 0] as Vec2, foot: [0, 0] as Vec2, top: [0, 0] as Vec2, h: 0, yaw: 0 },
  },
};

/** A triangle of pool balls, apex pointing towards `towards`. */
function rack(apex: Vec2, towards: Vec2, y: number, r: number): PoolBallPiece[] {
  const dx = towards[0] - apex[0];
  const dz = towards[1] - apex[1];
  const l = Math.hypot(dx, dz) || 1;
  const fx = -dx / l; // back from the apex, away from `towards`
  const fz = -dz / l;
  const sx = -fz;
  const sz = fx;
  const out: PoolBallPiece[] = [];
  const colours = ["#f2c21b", "#2a54c4", "#d63a2f", "#7a3fa6", "#e8792a", "#1e8a4a", "#8a2a1e", "#111111", "#f2c21b", "#2a54c4"];
  let n = 0;
  for (let row = 0; row < 4; row++)
    for (let j = 0; j <= row; j++) {
      const along = row * r * 2 * 0.866 + 0.0;
      const across = (j - row / 2) * r * 2.02;
      const num = [1, 10, 3, 8, 12, 5, 14, 7, 9, 11][n];
      out.push({
        kind: "poolball",
        at: [apex[0] + fx * along + sx * across, y + r, apex[1] + fz * along + sz * across],
        radius: r,
        colour: num === 8 ? "#111111" : colours[n],
        stripe: num > 8,
        number: num,
      });
      n++;
    }
  return out;
}

/** Hole 7: on top of a pool table mid-game. Bank off the right cushion, just short of the middle pocket. */
function pocketRocket(): HoleDef {
  const y = TABLE_TOP;
  const rect: [number, number, number, number] = [-3.2, -6.4, 3.2, 6.4];
  const R = 0.18;
  const cup = cupInCorner(rect, "nw", y);
  return {
    id: "pub-07",
    course,
    number: 7,
    name: "Pocket Rocket",
    par: 3,
    tee: [-1.5, y, 5.3],
    cup,
    wallStyle: "oak",
    shortcutHint: "Bank off the right cushion just short of the middle pocket: it comes back across the top of the rack into the lit corner pocket.",
    pieces: [
      ...poolTable({ rect, y, floorY: GAMES_FLOOR_Y, cup: "nw", lamp: 9 }),
      { kind: "pocket", at: [cup[0], y, cup[2]], radius: 0.26, open: true, lit: true },
      // The rack blocks the straight line from the tee.
      ...rack([-2.2, -0.2], [-1.5, 5.3], y, R),
      // The cue ball, left where the last player's shot finished.
      { kind: "poolball", at: [-1.05, y + R, 1.7], radius: R, colour: "#f8f4ea" },
    ],
  };
}

/** Hole 8: a full-size snooker table, reds in two clumps and a regular lining up a long pot. */
function chalkAndCue(): HoleDef {
  const y = TABLE_TOP;
  const rect: [number, number, number, number] = [-4, -8.5, 4, 8.5];
  const cup: Vec3 = [2.5, y, -6.5];
  const spot: Vec3 = [-2.7, y, 3.8];
  const dx = cup[0] - spot[0];
  const dz = cup[2] - spot[2];
  const l = Math.hypot(dx, dz);
  const ux = dx / l;
  const uz = dz / l;
  const r = 0.15;
  // Two clumps of reds either side of the cue's line, with the gap on it.
  const at = (t: number, off: number): Vec2 => [spot[0] + ux * l * t - uz * off, spot[2] + uz * l * t + ux * off];
  const red = (p: Vec2): PoolBallPiece => ({ kind: "poolball", at: [p[0], y + r, p[1]], radius: r, colour: "#c8281e" });
  const clump = (c: Vec2, n: number, seed: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = i * 2.4 + seed;
      const d = i === 0 ? 0 : r * 2.1 * (1 + Math.floor((i - 1) / 6));
      return red([c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]);
    });
  return {
    id: "pub-08",
    course,
    number: 8,
    name: "Chalk and Cue",
    par: 4,
    tee: [-0.4, y, 7.3],
    cup,
    wallStyle: "oak",
    shortcutHint: "Roll across the chalk mark in front of the regular's cue just as he strikes: he fires you up the gap in the reds into the cup.",
    pieces: [
      ...poolTable({ rect, y, floorY: GAMES_FLOOR_Y, style: "snooker", lamp: 9.5 }),
      // Left clump (west of the line), right clump (east), and more reds spread to block the direct line.
      ...clump(at(0.42, 0.75), 7, 0.3),
      ...clump(at(0.42, -0.85), 7, 1.1),
      ...clump([1.2, -1.6], 3, 2.0),
      // The brown, on its spot.
      { kind: "poolball", at: [0, y + r, 5.1], radius: r, colour: "#6b3d1c" },
      { kind: "poolball", at: [0, y + r, -5.3], radius: r, colour: "#111111" },
      { kind: "poolball", at: [-1.6, y + r, -3.4], radius: r, colour: "#3a8ad6" },
      {
        kind: "cue",
        spot,
        dir: [ux, uz],
        speed: 8.3,
        period: 3.6,
        stand: [spot[0] - ux * 6.6, spot[2] - uz * 6.6],
        floorY: GAMES_FLOOR_Y,
      },
    ],
  };
}

/** Hole 9: down on the floor beside a pool table. Kick up onto it, roll the length of the cloth, down the ball return. */
/** The springy crate lid on hole 9: how high and how hard it throws the ball onto the table. */
const PAD_LIFT = 20;
const PAD_PUSH = 8.6;

function underTheTable(): HoleDef {
  const y = 0;
  const top = TABLE_TOP;
  const rect: [number, number, number, number] = [-1.3, -6.3, 4.0, 4.6];
  const spots = pocketSpots(rect);
  const slot: Vec2 = [1.35, rect[1] - 0.5];
  const cup: Vec3 = [1.35, y, -7.75];
  const tee: Vec3 = [0, y, 13.7];
  const ne = spots.ne;
  // A stack of beer crates against the near end of the table, a plank up it,
  // and a springy crate lid on top, all on the line from the tee to the far right pocket.
  const CRATE_H = 1.8;
  const lx = ne[0] - tee[0];
  const lz = ne[1] - tee[2];
  const ll = Math.hypot(lx, lz);
  const along = (z: number): Vec2 => [tee[0] + (lx * (z - tee[2])) / lz, z];
  const pad = along(8.2);
  const crateTop = along(8.9);
  const crateFoot = along(8.9 + CRATE_H / Math.tan(0.5));
  GAMES_PROPS.hole9.crates = { pad, foot: crateFoot, top: crateTop, h: CRATE_H, yaw: Math.atan2(lx, lz) };
  const X1 = -6.4;
  const X2 = 6.4;
  const Z1 = -8.8;
  const Z2 = 14.6;
  const room = (a: Vec2, b: Vec2) => wall(a, b, { height: 0.6, thickness: 0.3, style: "oak" });
  return {
    id: "pub-09",
    course,
    number: 9,
    name: "Under the Table",
    par: 4,
    tee,
    cup,
    wallStyle: "oak",
    teeAim: [pad[0], y, pad[1] - 2],
    shortcutHint: "Hit the upturned crate on the line of the far right pocket: you fly onto the table, roll its length, drop down the ball return and pop out by the cup.",
    pieces: [
      { kind: "floor", center: [(X1 + X2) / 2, y, (Z1 + Z2) / 2], size: [X2 - X1, Z2 - Z1], surface: "oak" },
      ...room([X1, Z1], [X2, Z1]),
      ...room([X2, Z1], [X2, Z2]),
      ...room([X2, Z2], [X1, Z2]),
      ...room([X1, Z2], [X1, Z1]),
      ...poolTable({ rect, y: top, floorY: y, cabinet: true, slot, open: ["ne"], lamp: 7.5, roll: 0.35 }),
      {
        kind: "chute",
        entrance: [ne[0], top, ne[1]],
        radius: 0.37,
        speed: 4,
        // Down inside the table along the right side, back across, and out of the slot in the end.
        points: [
          [ne[0], top - 0.35, ne[1]],
          [ne[0] - 0.2, top - 1.4, ne[1] + 1.6],
          [ne[0] - 0.5, top - 2.6, ne[1] + 3.6],
          [ne[0] - 1.6, top - 3.6, ne[1] + 4.2],
          [slot[0] + 0.3, 1.5, ne[1] + 3.0],
          [slot[0], 0.5, ne[1] + 1.2],
          [slot[0], 0.072, slot[1] + 0.25],
          [slot[0], 0.072, slot[1] - 0.25],
        ],
        exitSpeed: 1.5,
      },
      // The plank up the crates, and the springy lid on top that throws you onto the table.
      {
        kind: "strip",
        from: [crateFoot[0], y, crateFoot[1]],
        to: [crateTop[0], CRATE_H, crateTop[1]],
        width: 1.0,
        style: "plank",
        flat: 0.3,
      },
      { kind: "floor", center: [pad[0], CRATE_H, pad[1] + 0.05], size: [1.5, 1.5], surface: "oak", thickness: CRATE_H },
      { kind: "jumppad", at: [pad[0], CRATE_H, pad[1]], lift: PAD_LIFT, push: PAD_PUSH, dir: [ne[0] - 0.3 - pad[0], ne[1] + 0.3 - pad[1]] },
      // Benches block the right-hand aisle (drawn by the games room dressing).
      ...hidden(wall([4.75, -6.4], [4.75, 3.2], { height: 1.4, thickness: 0.3 })),
      ...hidden(wall([4.75, 3.2], [X2, 3.2], { height: 1.4, thickness: 0.3 })),
      ...hidden(wall([4.75, -6.4], [X2, -6.4], { height: 1.4, thickness: 0.3 })),
      // Stacked chairs and a bar stool's three legs in the left aisle.
      ...hidden(wall([X1, 0.4], [-4.4, 0.4], { height: 1.2, thickness: 1.2 })),
      ...GAMES_PROPS.hole9.stoolLegs.map(([x, z]): Piece => ({ kind: "post", at: [x, y, z], radius: 0.24, height: 5.5, style: "post", hidden: true })),
      // The pub dog, lying against the wall, its tail sweeping across the aisle.
      { kind: "dog", at: [-5.3, y, -3.4], facing: 0, tail: 2.4, tailBase: -Math.PI / 2 - 0.15, sweep: 0.85, period: 2.6 },
    ],
  };
}

export const GAMES: HoleDef[] = [pocketRocket(), chalkAndCue(), underTheTable()];
