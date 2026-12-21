// A snooker table shared with the cue sports game: its real geometry (from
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
import type { RealTablePiece } from "../pubTypes";
import { tableGeometry, tableTrim } from "../../pub/cuesports/geometry";
import { SNOOKER_12FT } from "../../pub/cuesports/shared";

export const REAL_SNOOKER = SNOOKER_12FT;

export interface RealTableOpts {
  /** Centre of the cloth, at the cloth's height. */
  at: Vec3;
  /** Course units per metre. */
  scale: number;
  floorY: number;
  cup?: Vec2;
  roll?: number;
  lamp?: number;
}

/** Table (metres) to course coordinates. */
export function realToCourse(o: { at: Vec3; scale: number }, p: { x: number; y: number }): Vec2 {
  return [o.at[0] - p.y * o.scale, o.at[2] - p.x * o.scale];
}

/** Course to table (metres) coordinates. */
export function courseToReal(o: { at: Vec3; scale: number }, p: Vec2): { x: number; y: number } {
  return { x: (o.at[2] - p[1]) / o.scale, y: (o.at[0] - p[0]) / o.scale };
}

/** Where a snooker spot (yellow, green, brown, blue, pink, black) is on the course. */
export function realSpot(o: { at: Vec3; scale: number }, id: string): Vec2 {
  const m = REAL_SNOOKER.markings?.find((s) => s.id === id);
  if (!m || m.type !== "spot") throw new Error(`no spot ${id}`);
  return realToCourse(o, m.position);
}

/** Height of the top of the wooden rail above the cloth, in course units. */
export function realRailTop(o: { scale: number }): number {
  return (REAL_SNOOKER.cushion.noseHeight + tableTrim(REAL_SNOOKER).railTopAboveNose) * o.scale;
}

/** Distance from the cloth's centre line to the middle of the long rails, in course units. */
export function realRailMid(o: { scale: number }): number {
  const t = tableTrim(REAL_SNOOKER);
  return (REAL_SNOOKER.playfield.width / 2 + t.cushionWidth + t.railWidth / 2) * o.scale;
}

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

export function realSnookerTable(o: RealTableOpts): Piece[] {
  const table = REAL_SNOOKER;
  const geo = tableGeometry(table);
  const k = o.scale;
  const y = o.at[1];
  const trim = tableTrim(table);
  const hl = table.playfield.length / 2;
  const hw = table.playfield.width / 2;
  const at = (p: { x: number; y: number }) => realToCourse(o, p);
  const pieces: Piece[] = [];

  // The cloth: a slab under the cushions out to the rails, notched round the
  // drop circles (every one of them crosses the slab's edge, so they are cut
  // into its outline rather than passed to it as holes).
  const ex = (hw + trim.cushionWidth) * k;
  const ez = (hl + trim.cushionWidth) * k;
  const drops = [...geo.drops.values()].map((d) => ({ c: at(d.centre), r: d.radius * k }));
  pieces.push({
    kind: "floor",
    center: [o.at[0], y, o.at[2]],
    size: [ex * 2, ez * 2],
    shape: notchedRect(o.at[0], o.at[2], ex, ez, drops),
    surface: "baize",
    roll: o.roll ?? 1.1,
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
    pieces.push({ kind: "pocket", at: [c[0], y, c[1]], radius: POCKET_R } as PocketPiece);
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

  pieces.push({ kind: "realtable", at: o.at, scale: k, floorY: o.floorY, cup: o.cup, lamp: o.lamp } as RealTablePiece);
  return pieces;
}
