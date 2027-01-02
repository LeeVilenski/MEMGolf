// Pub holes 7 to 9: the games room, in the afternoon. A pool table, a
// full-size snooker table and the floor underneath them, under the green
// lampshades. Holes 7 and 8 are played on top of the tables (fall off and
// you're on the pub floor: out of bounds); hole 9 is down on the floor.
//
// The tables on holes 7 and 8 are the cue sports game's own (see realTable),
// scaled up evenly to about 6.2 × 12.5 (pool) and 8.3 × 16.6 (snooker), and
// standing on longer legs. Hole 9's is still built here, for play more than to
// scale (its cloth is 6.4 × 12.8, its balls 0.36 across).

import type { HoleDef, Piece, PoolBallPiece, Vec2, Vec3, WallPiece } from "../types";
import { wall } from "../build";
import { hill } from "../contours";
import { realBallReturn, realCupInCorner, realPocketAt, realSpot, realTable } from "./realTable";

const course = "pub" as const;

/** Height of the pub floor the tables stand on. */
export const GAMES_FLOOR_Y = 0;
/** Height of the cloth of the tables you play on top of (holes 7 and 8). */
export const TABLE_TOP = 6;

/** Holes 7 and 8's tables (shared with the cue sports game): which table, the cloth's centre, and course units per metre. */
export const POOL_TABLE = { table: "pool" as const, at: [0, TABLE_TOP, 0] as Vec3, scale: 6.3 };
export const SNOOKER_TABLE = { table: "snooker" as const, at: [0, TABLE_TOP, 0] as Vec3, scale: 4.65 };
/** Hole 9's pool table, on the old table's footprint: centred where it was, and as big. */
export const HOLE9_TABLE = { table: "pool" as const, at: [1.35, TABLE_TOP, -0.85] as Vec3, scale: 5.3, floorY: 0 };

export const POOL_CLOTH = "#176a3f";
export const SNOOKER_CLOTH = "#135a33";
/** Walls that are only colliders (the dressing draws the bench or chairs there). */
const hidden = (ws: WallPiece[]) => ws.map((w) => ({ ...w, hidden: true }));

/** Where the games room's furniture stands, shared with the dressing that draws it. */
export const GAMES_PROPS = {
  hole9: {
    stool: [-4.6, 0, 4.6] as Vec3,
    stoolLegs: [0, 1, 2].map((k) => [-4.6 + Math.cos((k * Math.PI * 2) / 3) * 1.1, 4.6 + Math.sin((k * Math.PI * 2) / 3) * 1.1] as Vec2),
    chairs: { x1: -6.4, x2: -4.4, z: 0.4 },
    /** Crates of empties along the right-hand wall: from x1 to the wall, centred on z, d deep. */
    empties: { x1: 4.6, z: -0.6, d: 1.6 },
    /** The crate stack and its plank (filled in when hole 9 is built). */
    crates: { pad: [0, 0] as Vec2, foot: [0, 0] as Vec2, top: [0, 0] as Vec2, h: 0, yaw: 0 },
  },
};

/** A triangle of English pool balls (reds, yellows and the black), apex pointing towards `towards`. */
function rack(apex: Vec2, towards: Vec2, y: number, r: number, loose = false): PoolBallPiece[] {
  const dx = towards[0] - apex[0];
  const dz = towards[1] - apex[1];
  const l = Math.hypot(dx, dz) || 1;
  const fx = -dx / l; // back from the apex, away from `towards`
  const fz = -dz / l;
  const sx = -fz;
  const sz = fx;
  const out: PoolBallPiece[] = [];
  // English pool: reds and yellows, and the black in the middle of the third row.
  const RED = "#c8261c";
  const YELLOW = "#f2c21b";
  const order = [RED, YELLOW, RED, YELLOW, "#111111", RED, RED, YELLOW, RED, YELLOW];
  let n = 0;
  for (let row = 0; row < 4; row++)
    for (let j = 0; j <= row; j++) {
      const along = row * r * 2 * 0.866;
      const across = (j - row / 2) * r * 2.02;
      out.push({
        kind: "poolball",
        at: [apex[0] + fx * along + sx * across, y + r, apex[1] + fz * along + sz * across],
        radius: r,
        colour: order[n],
        ...(loose ? { loose } : {}),
      });
      n++;
    }
  return out;
}

/** Hole 7: on top of a pool table mid-game. Bank off the right cushion, just short of the middle pocket. */
function pocketRocket(): HoleDef {
  const y = POOL_TABLE.at[1];
  const R = 0.18;
  // No pocket in the cup's corner: the cushions close it off square behind the cup.
  const cup = realCupInCorner(POOL_TABLE, "nw", 0.13);
  return {
    id: "pub-07",
    course,
    number: 7,
    name: "Pocket Rocket",
    catches: 2.2,
    par: 3,
    tee: [-1.5, y, 5.3],
    inSight: [cup],
    cup,
    wallStyle: "oak",
    shortcutHint: "Bank off the right cushion just short of the middle pocket: it comes back across the top of the rack into the lit corner pocket.",
    pieces: [
      // (The cloth's worn into a dip by the right-hand middle pocket: bank too near it and it drinks the ball.)
      ...realTable({ ...POOL_TABLE, floorY: GAMES_FLOOR_Y, closed: "nw", cup: [cup[0], cup[2]], lamp: 9 }).map((p) =>
        p.kind === "pocket" && p.at[0] > 1 && Math.abs(p.at[2]) < 1 ? { ...p, reach: 1.15, pull: 9 } : p,
      ),
      { kind: "pocket", at: [cup[0], y, cup[2]], radius: 0.26, open: true, lit: true },
      // The rack blocks the straight line from the tee.
      ...rack([-2.2, -0.2], [-1.5, 5.3], y, R, true),
      // The cue ball, left where the last player's shot finished: across the way of a bank off both
      // side cushions, which is easier than the one off the right.
      { kind: "poolball", at: [-1.18, y + R, 2.56], radius: R, colour: "#f8f4ea", loose: true },
      // A yellow right beside the bank's way back across the table (a shade off line and it's in the way),
      // and a red over by the right cushion, clear of the ordinary way across the top to the cup.
      { kind: "poolball", at: [-1.32, y + R, -3.85], radius: R, colour: "#f2c21b" },
      // The bank goes between it and this one.
      { kind: "poolball", at: [-0.88, y + R, -4.23], radius: R, colour: "#2b57a8" },
      { kind: "poolball", at: [2.35, y + R, -2.9], radius: R, colour: "#c8261c" },
      // A stray red by the baulk cushion, across the two-cushion way round.
      { kind: "poolball", at: [-0.72, y + R, 5.98], radius: R, colour: "#c8261c" },
    ],
  };
}

/** Hole 8: a full-size snooker table, reds in two clumps and a regular lining up a long pot. */
function chalkAndCue(): HoleDef {
  const y = SNOOKER_TABLE.at[1];
  // Tucked up by the corner pocket: strike it a shade off line and it's gone.
  const cup: Vec3 = [3.25, y, -6.85];
  const spot: Vec3 = [-2.7, y, 3.8];
  const dx = cup[0] - spot[0];
  const dz = cup[2] - spot[2];
  const l = Math.hypot(dx, dz);
  const ux = dx / l;
  const uz = dz / l;
  const r = 0.15;
  // Two clumps of reds either side of the cue's line, with the gap on it.
  const at = (t: number, off: number): Vec2 => [spot[0] + ux * l * t - uz * off, spot[2] + uz * l * t + ux * off];
  // Snooker balls are loose: a golf ball can nudge one a ball or two (into an opponent's way, say).
  const ball = (p: Vec2, colour: string): PoolBallPiece => ({ kind: "poolball", at: [p[0], y + r, p[1]], radius: r, colour, loose: true });
  const red = (p: Vec2) => ball(p, "#c8281e");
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
    catches: 1.5,
    par: 3,
    tee: [-0.4, y, 7.3],
    inSight: [cup, spot, [-2.6, y, 2]],
    cup,
    wallStyle: "oak",
    shortcutHint: "Stop on the chalk mark in front of the regular's cue (or roll across it as he strikes): he fires you up the gap in the reds into the cup.",
    pieces: [
      ...realTable({ ...SNOOKER_TABLE, floorY: GAMES_FLOOR_Y, cup: [cup[0], cup[2]], lamp: 9.5 }).map((p) => (p.kind === "pocket" && p.at[0] > 1 && p.at[2] < -5 ? { ...p, reach: 1.1 } : p)),
      // Left clump (west of the line), right clump (east), and more reds spread to block the direct line.
      ...clump(at(0.42, 0.75), 7, 0.3),
      ...clump(at(0.42, -0.85), 7, 1.1),
      ...clump([1.2, -1.6], 3, 2.0),
      // Two reds side by side across the straight line from the tee to the cup (well right of the cue's line).
      red([0.68, 2.7]),
      red([1.0, 2.62]),
      // The brown, pink and black on their spots (the table's own markings), the blue knocked off its.
      ball(realSpot(SNOOKER_TABLE, "brown"), "#6b3d1c"),
      ball(realSpot(SNOOKER_TABLE, "pink"), "#e87aa8"),
      ball(realSpot(SNOOKER_TABLE, "black"), "#111111"),
      ball([-1.6, -3.4], "#3a8ad6"),
      // The yellow, up by the right cushion: right in the way of a bank off it, which would get
      // to the cup without the cue.
      ball([3.74, -5.62], "#f2c21b"),
      {
        kind: "cue",
        spot,
        dir: [ux, uz],
        speed: 8.45,
        period: 3.6,
        spin: 0.3,
        waver: 0.028,
        stand: [spot[0] - ux * 6.6, spot[2] - uz * 6.6],
        floorY: GAMES_FLOOR_Y,
      },
    ],
  };
}

/** The springy crate lid on hole 9: how high and how hard it throws the ball onto the table. */
const PAD_LIFT = 20;
const PAD_PUSH = 8.6;

/**
 * Hole 9: down on the floor round an English pool table on its four legs.
 * The normal way is under it, past the pub dog asleep in the middle with its
 * tail wagging across both gaps. The ace: kick off the upturned beer crate onto
 * the table, roll its length into the far right pocket, rattle down the ball
 * return inside the body and drop out of the return window into the cup.
 */
function underTheTable(): HoleDef {
  const y = 0;
  // The far right pocket is open: it drops down the ball return, out of a
  // window in the far end of the table and into the cup on the floor.
  const ret = realBallReturn(HOLE9_TABLE, "ne", "n", 1.35, 1.15);
  const cup = ret.cup;
  const neAt = realPocketAt(HOLE9_TABLE, "ne");
  const ne: Vec2 = [neAt[0], neAt[2]];
  const tee: Vec3 = [0, y, 13.7];
  // An upturned beer crate against the near end of the table, a plank up it,
  // and a springy crate lid on top, all on the line from the tee to the far right pocket.
  const CRATE_H = 1.8;
  const lx = ne[0] - tee[0];
  const lz = ne[1] - tee[2];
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
  const E = GAMES_PROPS.hole9.empties;
  return {
    id: "pub-09",
    course,
    number: 9,
    name: "Under the Table",
    // The old boards have warped: up in a hump each side of the cup, and another down the left aisle.
    contours: {
      y: y,
      shapes: [
        hill([-1, -7.5], [1.9, 1.3], 0.22),
        hill([3.6, -7.6], [1.8, 1.2], 0.22),
        hill([-4, -2.5], [1.9, 2.4], 0.24),
      ],
    },
    par: 3,
    tee,
    cup,
    wallStyle: "oak",
    teeAim: [pad[0], y, pad[1] - 2],
    inSight: [cup, [pad[0], CRATE_H, pad[1]]],
    shortcutHint: "Hit the upturned crate on the line of the far right pocket: you fly onto the table, roll its length, rattle down the ball return and drop out of the window into the cup.",
    pieces: [
      { kind: "floor", center: [(X1 + X2) / 2, y, (Z1 + Z2) / 2], size: [X2 - X1, Z2 - Z1], surface: "oak", painted: true },
      ...room([X1, Z1], [X2, Z1]),
      ...room([X2, Z1], [X2, Z2]),
      ...room([X2, Z2], [X1, Z2]),
      ...room([X1, Z2], [X1, Z1]),
      // (The cloth's worn into a dip round each middle pocket: a poor line up the table drifts in.)
      ...realTable({ ...HOLE9_TABLE, open: ["ne"], under: true, window: ret.window, lamp: 7.5, roll: 0.35 }).map((p) =>
        p.kind === "pocket" && Math.abs(p.at[2] - HOLE9_TABLE.at[2]) < 1 ? { ...p, reach: 1.7, pull: 5 } : p,
      ),
      ret.chute,
      // The plank up the crate, and the springy lid on top that throws you onto the table.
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
      // Crates of empties stacked against the right-hand wall, waiting to go down to the cellar.
      ...hidden(wall([E.x1, E.z], [X2, E.z], { height: 2.4, thickness: E.d })),
      // Stacked chairs and a bar stool's three legs in the left aisle.
      ...hidden(wall([X1, 0.4], [-4.4, 0.4], { height: 1.2, thickness: 1.2 })),
      ...GAMES_PROPS.hole9.stoolLegs.map(([x, z]): Piece => ({ kind: "post", at: [x, y, z], radius: 0.24, height: 5.5, style: "post", hidden: true })),
      // The pub dog, asleep under the table, its tail wagging across both ways past it.
      { kind: "dog", at: [1.35, y, -1.2], facing: 0, tail: 2.9, tailBase: Math.PI, sweep: 0.95, period: 2.4 },
    ],
  };
}

export const GAMES: HoleDef[] = [pocketRocket(), chalkAndCue(), underTheTable()];
