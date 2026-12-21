// Tables shared with the cue sports game: their real geometry (from
// pub/cuesports, in metres) scaled up to the course. The table is drawn by
// RealTable (pub/RealTable.tsx); this builds what the ball plays on: the cloth
// with its pocket holes, the cushion noses and jaws as hidden walls, and an
// out-of-bounds pocket in each hole. All of it comes from the same segments
// the cue sports physics uses, so what you see is what the ball hits.
//
// Table coordinates are (x along the length, y across, z up); course
// coordinates put the length along z with the baulk end towards +z:
// course (x, z) = (cx - y·k, cz - x·k).

import type { Piece, PocketPiece, Vec2, Vec3, WallPiece } from "../types";
import type { ChutePiece, RealTableKind, RealTablePiece } from "../pubTypes";
import { GRAVITY } from "../../constants";
import { tableGeometry, tableTrim } from "../../pub/cuesports/geometry";
import { POOL_BODY, poolLegSpots } from "../../pub/cuesports/pool-table";
import { WELL_DEPTH } from "../../pub/cuesports/table-view";
import { ENGLISH_POOL_7FT, SNOOKER_12FT, type TableSpec } from "../../pub/cuesports/shared";

export const REAL_SNOOKER = SNOOKER_12FT;
export const REAL_POOL = ENGLISH_POOL_7FT;

/** A corner of the table on the course (north is -z). */
export type CornerName = "nw" | "ne" | "sw" | "se";

/** The cue sports game's id for the pocket in each corner of the course. */
const CORNER_POCKET: Record<CornerName, string> = {
  nw: "top-right",
  ne: "bottom-right",
  sw: "top-left",
  se: "bottom-left",
};

const specs = new Map<string, TableSpec>();

/**
 * The table's spec, with the pocket in the `closed` corner taken out (the
 * cushions close off the corner square, the cup sits in it). Made once per
 * kind and corner, so its geometry is built once.
 */
export function realTableSpec(kind: RealTableKind, closed?: CornerName): TableSpec {
  const key = `${kind}:${closed ?? ""}`;
  let t = specs.get(key);
  if (!t) {
    const base = kind === "snooker" ? REAL_SNOOKER : REAL_POOL;
    t = closed ? { ...base, pockets: base.pockets.filter((p) => p.id !== CORNER_POCKET[closed]) } : base;
    specs.set(key, t);
  }
  return t;
}

export interface RealTableOpts {
  table: RealTableKind;
  /** Centre of the cloth, at the cloth's height. */
  at: Vec3;
  /** Course units per metre. */
  scale: number;
  floorY: number;
  /** A corner with no pocket (the cup's). */
  closed?: CornerName;
  /** Pockets that are in play (a ball return's): not out of bounds. */
  open?: CornerName[];
  /** The floor underneath is in play (pool tables): the legs get colliders. */
  under?: boolean;
  /** A ball return: the window on the table's end, and the body turns see-through while a ball rides it. */
  window?: RealTablePiece["window"];
  cup?: Vec2;
  roll?: number;
  lamp?: number;
}

type Placed = { table: RealTableKind; at: Vec3; scale: number };

/** Table (metres) to course coordinates. */
export function realToCourse(o: { at: Vec3; scale: number }, p: { x: number; y: number }): Vec2 {
  return [o.at[0] - p.y * o.scale, o.at[2] - p.x * o.scale];
}

/** Course to table (metres) coordinates. */
export function courseToReal(o: { at: Vec3; scale: number }, p: Vec2): { x: number; y: number } {
  return { x: (o.at[2] - p[1]) / o.scale, y: (o.at[0] - p[0]) / o.scale };
}

/** Where a spot marked on the cloth (a snooker colour's, English pool's black) is on the course. */
export function realSpot(o: Placed, id: string): Vec2 {
  const m = realTableSpec(o.table).markings?.find((s) => s.id === id);
  if (!m || m.type !== "spot") throw new Error(`no spot ${id}`);
  return realToCourse(o, m.position);
}

/** Height of the top of the wooden rail above the cloth, in course units. */
export function realRailTop(o: Placed): number {
  const t = realTableSpec(o.table);
  return (t.cushion.noseHeight + tableTrim(t).railTopAboveNose) * o.scale;
}

/** Distance from the cloth's centre line to the middle of the long rails, in course units. */
export function realRailMid(o: Placed): number {
  const t = realTableSpec(o.table);
  const tr = tableTrim(t);
  return (t.playfield.width / 2 + tr.cushionWidth + tr.railWidth / 2) * o.scale;
}

/** Where the cup sits in a closed corner: `inset` in from both cushion noses. */
export function realCupInCorner(o: Placed, corner: CornerName, inset: number): Vec3 {
  const t = realTableSpec(o.table);
  const hx = (t.playfield.width / 2) * o.scale - inset;
  const hz = (t.playfield.length / 2) * o.scale - inset;
  return [o.at[0] + (corner.endsWith("w") ? -hx : hx), o.at[1], o.at[2] + (corner.startsWith("n") ? -hz : hz)];
}

/** Where a pocket's hole is on the course (the centre of its drop, at cloth height). */
export function realPocketAt(o: Placed, corner: CornerName): Vec3 {
  const geo = tableGeometry(realTableSpec(o.table));
  const d = geo.drops.get(CORNER_POCKET[corner]);
  if (!d) throw new Error(`no pocket ${corner}`);
  const c = realToCourse(o, d.centre);
  return [c[0], o.at[1], c[1]];
}

/**
 * A pool table's ball return: a chute from the `pocket` down its well, along
 * the inside of the `end` of the table (the north end is -z) and out of a
 * window in the apron at `x`; and where the ball drops to the floor coming
 * out of it at `exitSpeed`, for the cup. All of it inside the shared table's
 * real apron, scaled up.
 */
export function realBallReturn(o: Placed & { floorY: number }, pocket: CornerName, end: "n" | "s", x: number, exitSpeed: number) {
  const t = realTableSpec(o.table);
  const tr = tableTrim(t);
  const k = o.scale;
  const top = o.at[1];
  const r = 0.072;
  const B = POOL_BODY;
  const s = end === "n" ? -1 : 1;
  // The apron's end face, and its inside.
  const face = o.at[2] + s * (t.playfield.length / 2 + tr.cushionWidth + tr.railWidth - B.apronInset) * k;
  const inside = face - s * (B.apronThickness * k + 0.25);
  // The window low on the apron, under the bottom of the pocket wells; the ball rolls out over its lip.
  const winY = top + B.apronBottom * 0.78 * k;
  const out = winY - WINDOW.half + WINDOW.bar + r + 0.02;
  const p = realPocketAt(o, pocket);
  const wellBottom = top - WELL_DEPTH * k + r;
  const chute: ChutePiece = {
    kind: "chute",
    entrance: p,
    radius: 0.37,
    speed: 2.2,
    points: [
      [p[0], top - 0.35, p[2]],
      [p[0] - Math.sign(p[0] - x) * 0.15, wellBottom + 0.05, p[2] - s * 0.15],
      [p[0] - Math.sign(p[0] - x) * 0.9, wellBottom, inside],
      [x + Math.sign(p[0] - x) * 0.6, out + 0.06, inside],
      [x, out, inside + s * 0.05],
      [x, out, face - s * 0.1],
      [x, out, face + s * 0.2],
    ],
    exitSpeed,
  };
  // It leaves the window level, at exitSpeed, and falls to the floor.
  const fall = Math.sqrt((2 * (out - r - o.floorY)) / -GRAVITY);
  const cup: Vec3 = [x, o.floorY, face + s * (0.2 + exitSpeed * fall)];
  return { chute, cup, window: { at: [x, winY, face] as Vec3, facing: s as -1 | 1 } };
}

/** The ball-return window's size: half its height, and the chrome bar along its bottom lip. */
export const WINDOW = { half: 0.18, bar: 0.06, width: 1.2 };

/** Cushions are this thick as colliders (their face is on the nose line). */
const WALL_T = 0.08;
/** Pockets (the out-of-bounds check and the pull towards the hole), in course units. */
const POCKET_R = 0.4;

/**
 * The rectangle centred on (cx, cz), half-sizes ex, ez, walked round with each
 * circle bitten out of its edge: points along the edge inside a circle are
 * pushed in along the edge's inward normal until they are outside it.
 */
function notchedRect(cx: number, cz: number, ex: number, ez: number, circles: { c: Vec2; r: number }[]): Vec2[] {
  const corners: Vec2[] = [
    [cx - ex, cz - ez],
    [cx + ex, cz - ez],
    [cx + ex, cz + ez],
    [cx - ex, cz + ez],
  ];
  const out: Vec2[] = [];
  for (let e = 0; e < 4; e++) {
    const a = corners[e];
    const b = corners[(e + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len;
    const uz = (b[1] - a[1]) / len;
    // Inward normal (towards the centre).
    let nx = -uz;
    let nz = ux;
    if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const steps = Math.ceil(len / 0.04);
    for (let i = 0; i < steps; i++) {
      let px = a[0] + ux * ((len * i) / steps);
      let pz = a[1] + uz * ((len * i) / steps);
      for (const { c, r } of circles) {
        const dx = px - c[0];
        const dz = pz - c[1];
        if (dx * dx + dz * dz >= r * r) continue;
        // Solve |p + n·s - c| = r for the larger s.
        const bb = dx * nx + dz * nz;
        const cc = dx * dx + dz * dz - r * r;
        const t = -bb + Math.sqrt(Math.max(0, bb * bb - cc));
        px += nx * t;
        pz += nz * t;
      }
      out.push([px, pz]);
    }
  }
  // Straight runs become single edges.
  return out.filter((p, i) => {
    const q = out[(i - 1 + out.length) % out.length];
    const n = out[(i + 1) % out.length];
    const cross = (p[0] - q[0]) * (n[1] - p[1]) - (p[1] - q[1]) * (n[0] - p[0]);
    return Math.abs(cross) > 1e-9;
  });
}

export function realTable(o: RealTableOpts): Piece[] {
  const table = realTableSpec(o.table, o.closed);
  const geo = tableGeometry(table);
  const k = o.scale;
  const y = o.at[1];
  const trim = tableTrim(table);
  const hl = table.playfield.length / 2;
  const hw = table.playfield.width / 2;
  const at = (p: { x: number; y: number }) => realToCourse(o, p);
  const pieces: Piece[] = [];

  // The cloth: a slab under the cushions out to the rails, notched round the
  // drop circles (they cross the slab's edge, so they are cut into its
  // outline rather than passed to it as holes).
  const ex = (hw + trim.cushionWidth) * k;
  const ez = (hl + trim.cushionWidth) * k;
  const drops = [...geo.drops.values()].map((d) => ({ c: at(d.centre), r: d.radius * k }));
  pieces.push({
    kind: "floor",
    center: [o.at[0], y, o.at[2]],
    size: [ex * 2, ez * 2],
    shape: notchedRect(o.at[0], o.at[2], ex, ez, drops),
    surface: "baize",
    roll: o.roll ?? (o.table === "snooker" ? 1.1 : 0.75),
    thickness: 0.3,
    invisible: true,
  });
  // Pockets: just behind each mouth, on its centre line, big enough to take
  // in the whole hole (the drop circles themselves can be huge: a middle
  // pocket's is centred well off the table), and no bigger, as each one also
  // pulls a ball rolling past it a little way in.
  for (const p of geo.pockets) {
    const d = geo.drops.get(p.id);
    if (!d) continue;
    const back = 0.18 / k;
    const c = at({ x: d.mid.x + p.axis.x * back, y: d.mid.y + p.axis.y * back });
    const open = o.open?.some((n) => CORNER_POCKET[n] === p.id);
    pieces.push({ kind: "pocket", at: [c[0], y, c[1]], radius: POCKET_R, ...(open ? { open: true } : {}) } as PocketPiece);
  }

  // The cushion noses, the jaws and the backs of the pockets: each segment a
  // thin hidden wall whose face is on the segment (walls overlap their
  // neighbours by half their thickness, so the ball can't slip between them
  // where the jaws curve). The facings and the backs are dead, as on the
  // real table: a ball that gets over the hole drops instead of being thrown
  // back out.
  const height = (table.cushion.noseHeight + trim.cushionTopAboveNose) * k;
  for (const s of geo.segments) {
    const a = at(s.a);
    const b = at(s.b);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-6) continue;
    const ux = (b[0] - a[0]) / len;
    const uz = (b[1] - a[1]) / len;
    // Which side is in play: rails face the middle of the table, jaws and
    // backs face the pocket's centre line.
    const p = s.pocket ? geo.pockets.find((q) => q.id === s.pocket) : undefined;
    let ref: Vec2 = [o.at[0], o.at[2]];
    if (s.kind !== "rail" && p) {
      const mid = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 };
      const along = (mid.x - p.position.x) * p.axis.x + (mid.y - p.position.y) * p.axis.y;
      ref = at({ x: p.position.x + p.axis.x * along, y: p.position.y + p.axis.y * along });
    }
    let nx = -uz;
    let nz = ux;
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    if ((ref[0] - mx) * nx + (ref[1] - mz) * nz > 0) {
      nx = -nx;
      nz = -nz;
    }
    // (n now points away from play.)
    const off = WALL_T / 2;
    const bounce = s.kind === "pocket" ? (p?.backRestitution ?? 0.05) : s.id.endsWith(":facing") ? (p?.dropFacingRestitution ?? undefined) : undefined;
    pieces.push({
      kind: "wall",
      from: [a[0] + nx * off, a[1] + nz * off],
      to: [b[0] + nx * off, b[1] + nz * off],
      y,
      height,
      thickness: WALL_T,
      style: "cushion",
      hidden: true,
      ...(bounce !== undefined ? { bounce } : {}),
    } as WallPiece);
  }

  // The wooden rails: solid, with tops at the rail's height, so a ball that
  // hops the cushion off a hard knock lands on the rail as it looks to,
  // instead of flying through it and off the table. Along each straight
  // cushion, out behind it; at a closed corner they run on to meet.
  const railW = trim.railWidth * k;
  const railTop = (table.cushion.noseHeight + trim.railTopAboveNose) * k;
  const closed = (geo.closed ?? []).map(at);
  const isClosed = (q: Vec2) => closed.some((c) => Math.hypot(c[0] - q[0], c[1] - q[1]) < 1e-6);
  for (const s of geo.segments) {
    if (s.kind !== "rail") continue;
    const a = at(s.a);
    const b = at(s.b);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len;
    const uz = (b[1] - a[1]) / len;
    let nx = -uz;
    let nz = ux;
    if ((o.at[0] - a[0]) * nx + (o.at[2] - a[1]) * nz > 0) {
      nx = -nx;
      nz = -nz;
    }
    const off = trim.cushionWidth * k + railW / 2;
    const ea = isClosed(a) ? trim.cushionWidth * k + railW / 2 : 0;
    const eb = isClosed(b) ? trim.cushionWidth * k + railW / 2 : 0;
    pieces.push({
      kind: "wall",
      from: [a[0] + nx * off - ux * ea, a[1] + nz * off - uz * ea],
      to: [b[0] + nx * off + ux * eb, b[1] + nz * off + uz * eb],
      y,
      height: railTop,
      thickness: railW,
      style: "oak",
      hidden: true,
    } as WallPiece);
  }

  // Playing underneath a pool table: its legs are in the way.
  if (o.under && o.table === "pool") {
    const B = POOL_BODY;
    const legTop = y + (B.apronBottom - B.mouldingHeight) * k;
    for (const l of poolLegSpots(hl + trim.cushionWidth + trim.railWidth, hw + trim.cushionWidth + trim.railWidth)) {
      const c = at(l);
      pieces.push({ kind: "post", at: [c[0], o.floorY, c[1]], radius: B.legHalf * k, height: legTop - o.floorY, style: "post", hidden: true });
    }
  }

  pieces.push({
    kind: "realtable",
    table: o.table,
    closed: o.closed,
    at: o.at,
    scale: k,
    floorY: o.floorY,
    cup: o.cup,
    lamp: o.lamp,
    ...(o.window ? { window: o.window, seeThrough: true } : {}),
  } as RealTablePiece);
  return pieces;
}
