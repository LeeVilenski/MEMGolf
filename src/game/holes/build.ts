// Little helpers that make hole layouts readable.
import type {
  BuildingPiece,
  CannonPiece,
  RevolverPiece,
  CurrentPiece,
  DecorPiece,
  DoorPiece,
  DustDevilPiece,
  JumpPadPiece,
  KegPiece,
  KickHorsePiece,
  WindPiece,
  PathPiece,
  Piece,
  SandPiece,
  RideCartPiece,
  FloorPiece,
  MoverPiece,
  PostPiece,
  SpinnerPiece,
  StripPiece,
  TunnelPiece,
  Vec2,
  Vec3,
  WallPiece,
} from "./types";

/** Floor rectangle from two corners (x1, z1) – (x2, z2), top surface at y. */
export function floor(x1: number, z1: number, x2: number, z2: number, y = 0): FloorPiece {
  return {
    kind: "floor",
    center: [(x1 + x2) / 2, y, (z1 + z2) / 2],
    size: [Math.abs(x2 - x1), Math.abs(z2 - z1)],
  };
}

export function plank(from: Vec3, to: Vec3, width = 0.9): StripPiece {
  return { kind: "strip", from, to, width, style: "plank" };
}

/** Felt ramp between two points. */
export function ramp(from: Vec3, to: Vec3, width: number): StripPiece {
  return { kind: "strip", from, to, width, style: "felt" };
}

/** Kicker ramp: the ball is meant to take off from its far end. */
export function kicker(from: Vec3, to: Vec3, width: number): StripPiece {
  return { kind: "strip", from, to, width, style: "felt", launch: true };
}

/** Non-rectangular floor from an outline of (x, z) points. */
export function polyFloor(points: Vec2[], y = 0): FloorPiece {
  const xs = points.map((p) => p[0]);
  const zs = points.map((p) => p[1]);
  const x1 = Math.min(...xs);
  const x2 = Math.max(...xs);
  const z1 = Math.min(...zs);
  const z2 = Math.max(...zs);
  return { kind: "floor", center: [(x1 + x2) / 2, y, (z1 + z2) / 2], size: [x2 - x1, z2 - z1], shape: points };
}

/** Points round an arc (for curved floors and walls). Angles in radians, 0 = +x, π/2 = +z. */
export function arcPoints(cx: number, cz: number, r: number, a0: number, a1: number, n = 12): Vec2[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] as Vec2;
  });
}

/** Curved plank / ribbon through points (top-surface centre line). */
export function path(
  points: Vec3[],
  width: number,
  opts: { lipGap?: PathPiece["lipGap"]; bank?: number; lip?: number; style?: PathPiece["style"]; slick?: boolean; grip?: boolean; unbanked?: [number, number]; widths?: number[] } = {},
): PathPiece {
  const w = opts.widths ? Math.max(width, ...opts.widths) : width;
  return { kind: "path", points, width: w, widths: opts.widths, bank: opts.bank, lip: opts.lip, lipGap: opts.lipGap, style: opts.style ?? "plank", slick: opts.slick, grip: opts.grip, unbanked: opts.unbanked };
}

export function sand(x: number, z: number, rx: number, rz: number, y = 0, rotation = 0): SandPiece {
  return { kind: "sand", at: [x, y, z], radii: [rx, rz], rotation };
}

export function jumpPad(x: number, z: number, y: number, lift: number, push = 0, dir?: Vec2): JumpPadPiece {
  return { kind: "jumppad", at: [x, y, z], lift, push, dir };
}

export function dustDevil(from: Vec3, to: Vec3, period: number, radius = 0.9, strength = 3, phase = 0): DustDevilPiece {
  return { kind: "dustdevil", from, to, period, radius, strength, phase };
}

export function door(
  hinge: Vec3,
  length: number,
  closedDir: Vec2,
  swing: number,
  period: number,
  opts: { phase?: number; style?: "batwing" | "vault" | "ranch" | "iron"; height?: number } = {},
): DoorPiece {
  return { kind: "door", hinge, length, closedDir, swing, period, ...opts };
}

export function building(
  x: number,
  z: number,
  size: Vec3,
  opts: { y?: number; rotation?: number; sign?: string; open?: boolean; colour?: string; brokenWindow?: BuildingPiece["brokenWindow"] } = {},
): BuildingPiece {
  return { kind: "building", at: [x, opts.y ?? -1.2, z], size, rotation: opts.rotation, sign: opts.sign, open: opts.open, colour: opts.colour, brokenWindow: opts.brokenWindow };
}

export function decor(item: DecorPiece["item"], x: number, z: number, y = -1.2, rotation = 0, scale = 1): DecorPiece {
  return { kind: "decor", item, at: [x, y, z], rotation, scale };
}

type WallOpts = { hidden?: boolean; step?: boolean; y?: number; height?: number; thickness?: number; style?: WallPiece["style"]; cut?: (StripPiece | PathPiece)[] };

/** Where a strip's centre line crosses the segment a→b: distance along a→b and gap half-width. */
function crossing(a: Vec2, b: Vec2, piece: StripPiece | PathPiece): { t: number; half: number } | null {
  if (piece.kind === "path") {
    // Try each leg of the path's control polygon.
    for (let i = 0; i + 1 < piece.points.length; i++) {
      const w = piece.widths ? Math.max(piece.widths[i], piece.widths[i + 1]) : piece.width;
      const c = crossing(a, b, { kind: "strip", from: piece.points[i], to: piece.points[i + 1], width: w });
      if (c) return c;
    }
    return null;
  }
  const s = piece;
  const p: Vec2 = [s.from[0], s.from[2]];
  const r: Vec2 = [s.to[0] - p[0], s.to[2] - p[1]];
  const q = a;
  const sv: Vec2 = [b[0] - a[0], b[1] - a[1]];
  const denom = r[0] * sv[1] - r[1] * sv[0];
  if (Math.abs(denom) < 1e-9) return null;
  const qp: Vec2 = [q[0] - p[0], q[1] - p[1]];
  const u = (qp[0] * r[1] - qp[1] * r[0]) / denom; // along wall 0..1
  const t = (qp[0] * sv[1] - qp[1] * sv[0]) / denom; // along strip 0..1
  if (u < 0 || u > 1 || t < -0.05 || t > 1.05) return null;
  const wallLen = Math.hypot(sv[0], sv[1]);
  const rl = Math.hypot(r[0], r[1]);
  const sin = Math.abs(denom) / (rl * wallLen);
  // Walls are drawn a half-thickness past their ends, so leave room for that too.
  return { t: u * wallLen, half: s.width / 2 / Math.max(sin, 0.2) + 0.3 };
}

/** One straight wall, with gaps cut wherever a strip (plank/ramp) passes through it. */
export function wall(a: Vec2, b: Vec2, opts: WallOpts = {}): WallPiece[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const gaps = (opts.cut ?? [])
    .map((s) => crossing(a, b, s))
    .filter((g): g is { t: number; half: number } => !!g)
    .map((g) => [g.t - g.half, g.t + g.half] as [number, number])
    .sort((x, y) => x[0] - y[0]);
  const out: WallPiece[] = [];
  let cur = 0;
  const at = (d: number): Vec2 => [a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len];
  const base = { y: opts.y, height: opts.height, thickness: opts.thickness, ...(opts.hidden ? { hidden: true } : {}), ...(opts.step ? { step: true } : {}), ...(opts.style ? { style: opts.style } : {}) };
  for (const [g0, g1] of [...gaps, [len, len] as [number, number]]) {
    const end = Math.max(cur, Math.min(len, g0));
    if (end - cur > 0.05) out.push({ kind: "wall", from: at(cur), to: at(end), ...base });
    cur = Math.max(cur, g1);
  }
  return out;
}

/**
 * Walls along a polyline of points (closed = join last to first).
 * `chamfer` cuts every sharp corner off with a short diagonal wall that far
 * back along each side, so balls bank cleanly round turns.
 */
export function walls(points: Vec2[], opts: WallOpts & { closed?: boolean; chamfer?: number } = {}): WallPiece[] {
  const pts = opts.chamfer ? chamferPoints(points, opts.chamfer, !!opts.closed) : points;
  const out: WallPiece[] = [];
  const n = pts.length;
  for (let i = 0; i < (opts.closed ? n : n - 1); i++) {
    out.push(...wall(pts[i], pts[(i + 1) % n], opts));
  }
  return out;
}

/** Replace each corner sharper than ~150° with two points `c` back along its sides. */
export function chamferPoints(points: Vec2[], c: number, closed: boolean): Vec2[] {
  const n = points.length;
  const out: Vec2[] = [];
  // For a closed outline only the outside (convex) corners are cut.
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const hasPrev = closed || i > 0;
    const hasNext = closed || i < n - 1;
    if (!hasPrev || !hasNext) {
      out.push(p);
      continue;
    }
    const a = points[(i - 1 + n) % n];
    const b = points[(i + 1) % n];
    const ax = a[0] - p[0];
    const az = a[1] - p[1];
    const bx = b[0] - p[0];
    const bz = b[1] - p[1];
    const la = Math.hypot(ax, az);
    const lb = Math.hypot(bx, bz);
    const cos = (ax * bx + az * bz) / (la * lb);
    const cross = -ax * bz + az * bx; // (p - a) × (b - p)
    const convex = !closed || Math.sign(cross) === Math.sign(area);
    if (cos < -0.85 || la < 1e-6 || lb < 1e-6 || !convex) {
      out.push(p);
      continue;
    }
    const k = Math.min(c, la * 0.45, lb * 0.45);
    out.push([p[0] + (ax / la) * k, p[1] + (az / la) * k], [p[0] + (bx / lb) * k, p[1] + (bz / lb) * k]);
  }
  return out;
}

/** Side walls running up both edges of a ramp. */
export function rampWalls(s: StripPiece, height = 0.45): WallPiece[] {
  const dx = s.to[0] - s.from[0];
  const dz = s.to[2] - s.from[2];
  const l = Math.hypot(dx, dz) || 1;
  const nx = (-dz / l) * (s.width / 2);
  const nz = (dx / l) * (s.width / 2);
  return [1, -1].map((side) => ({
    kind: "wall" as const,
    from: [s.from[0] + nx * side, s.from[2] + nz * side] as Vec2,
    to: [s.to[0] + nx * side, s.to[2] + nz * side] as Vec2,
    y: s.from[1],
    y2: s.to[1],
    height,
  }));
}

export function cactus(x: number, z: number, y = 0, radius = 0.32, height = 1.3): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height, style: "cactus" };
}

/** A post of any other sort. */
export function post(style: NonNullable<PostPiece["style"]>, x: number, z: number, radius: number, height: number, y = 0, rotation = 0): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height, style, rotation };
}

/** A barrel rolling to and fro across the course. */
export function rollingBarrel(from: Vec3, to: Vec3, period: number, size = 0.5, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "barrel", size: [size, size, size] };
}

export function barrel(x: number, z: number, y = 0, radius = 0.3): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height: 0.6, style: "barrel" };
}

export function spinner(x: number, z: number, radius: number, speed: number, arms = 4, y = 0): SpinnerPiece {
  return { kind: "spinner", at: [x, y, z], radius, speed, arms };
}

export function stagecoach(from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "stagecoach" };
}

export function cow(from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "cow" };
}

export function minecart(from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase };
}

export function mineShaft(
  entrance: Vec3,
  entranceDir: Vec2,
  exit: Vec3,
  exitTowards: Vec3,
  speedFactor = 0.8,
): TunnelPiece {
  const dx = exitTowards[0] - exit[0];
  const dz = exitTowards[2] - exit[2];
  const l = Math.hypot(dx, dz) || 1;
  return { kind: "tunnel", entrance, entranceDir, exit, exitDir: [dx / l, dz / l], speedFactor };
}

export function sign(x: number, z: number, text: string, rotation = 0, y = -1.2): DecorPiece {
  return { kind: "decor", item: "sign", at: [x, y, z], text, rotation };
}

export function arch(x: number, z: number, rotation = 0, scale = 1): DecorPiece {
  return { kind: "decor", item: "arch", at: [x, -1.2, z], rotation, scale };
}

/** A point part-way along the line a→b (handy for lining planks up with tee→cup). */
export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** Point on the 2D line a→b at a given x (or z). */
export function atX(a: Vec3, b: Vec3, x: number, y = 0): Vec3 {
  const t = (x - a[0]) / (b[0] - a[0]);
  return [x, y, a[2] + (b[2] - a[2]) * t];
}
export function atZ(a: Vec3, b: Vec3, z: number, y = 0): Vec3 {
  const t = (z - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * t, y, z];
}

/**
 * Extend a strip slightly past both ends so it tucks onto the neighbouring
 * floors. The ends are extended level (a sloped strip keeps its climb between
 * its original ends), so the extra length lies flush on the floor instead of
 * poking up out of it or dipping under it.
 */
export function extend(s: StripPiece, by = 0.25): StripPiece {
  const d = [s.to[0] - s.from[0], s.to[2] - s.from[2]];
  const l = Math.hypot(d[0], d[1]) || 1;
  const k = by / l;
  const sloped = Math.abs(s.to[1] - s.from[1]) > 0.02;
  return {
    ...s,
    from: [s.from[0] - d[0] * k, s.from[1], s.from[2] - d[1] * k],
    to: [s.to[0] + d[0] * k, s.to[1], s.to[2] + d[1] * k],
    ...(sloped ? { flat: (s.flat ?? 0) + by } : {}),
  };
}

export function tumbleweed(from: Vec3, to: Vec3, period: number, phase = 0, size = 0.9): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "tumbleweed", size: [size, size, size] };
}

export function rideCart(from: Vec3, to: Vec3, dumpDir: Vec2, travel = 2.4, wait = 1.4): RideCartPiece {
  return { kind: "ridecart", from, to, dumpDir, travel, wait };
}

export function current(x1: number, z1: number, x2: number, z2: number, y: number, dir: Vec2, speed: number): CurrentPiece {
  return { kind: "current", from: [x1, z1], to: [x2, z2], y, dir, speed };
}

export function bumper(x: number, z: number, y = 0, radius = 0.45): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height: 0.5, style: "bumper" };
}

export function rock(x: number, z: number, y = 0, radius = 0.4): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height: 0.5, style: "rock" };
}

export function scorpion(from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "scorpion" };
}

export function snake(from: Vec3, to: Vec3, period: number, phase = 0): MoverPiece {
  return { kind: "mover", from, to, period, phase, style: "snake" };
}

/**
 * Outline of a winding channel of constant width along a centre line (mitred
 * corners), for canyons and passes. Returns the polygon (x, z).
 */
export function channel(centre: Vec2[], width: number): Vec2[] {
  const h = width / 2;
  const n = centre.length;
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const a = centre[Math.max(0, i - 1)];
    const b = centre[Math.min(n - 1, i + 1)];
    // Average of the neighbouring segment normals, scaled to keep the width.
    const norm = (p: Vec2, q: Vec2): Vec2 => {
      const dx = q[0] - p[0];
      const dz = q[1] - p[1];
      const l = Math.hypot(dx, dz) || 1;
      return [-dz / l, dx / l];
    };
    const n1 = i > 0 ? norm(centre[i - 1], centre[i]) : norm(a, b);
    const n2 = i < n - 1 ? norm(centre[i], centre[i + 1]) : norm(a, b);
    let mx = n1[0] + n2[0];
    let mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const k = h / Math.max(0.35, mx * n1[0] + mz * n1[1]);
    const c = centre[i];
    right.push([c[0] + mx * k, c[1] + mz * k]);
    left.push([c[0] - mx * k, c[1] - mz * k]);
  }
  return [...left, ...right.reverse()];
}

export function revolver(at: Vec3, dir: Vec2, reach: number, period: number, phase = 0, volley = 0.75): RevolverPiece {
  const l = Math.hypot(dir[0], dir[1]) || 1;
  return { kind: "revolver", at, dir: [dir[0] / l, dir[1] / l], reach, period, phase, volley };
}

export function cannon(at: Vec3, inDir: Vec2, muzzle: Vec3): CannonPiece {
  const l = Math.hypot(inDir[0], inDir[1]) || 1;
  return { kind: "cannon", at, inDir: [inDir[0] / l, inDir[1] / l], muzzle };
}

export function keg(x: number, z: number, y = 0, radius = 0.27): KegPiece {
  return { kind: "keg", at: [x, y, z], radius };
}

/**
 * A tumbleweed rolling back and forth across a lane, blown by fans at each
 * end: the wind along the lane gusts the way the tumbleweed is rolling.
 * `fanGap` is how far beyond each end of the lane the fans stand.
 */
export function windyTumbleweed(
  from: Vec3,
  to: Vec3,
  period: number,
  phase = 0,
  opts: { size?: number; width?: number; strength?: number; fanGap?: number; overhang?: number; calm?: number } = {},
): [MoverPiece, WindPiece] {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const l = Math.hypot(dx, dz) || 1;
  const g = opts.fanGap ?? 2;
  const fans: [Vec3, Vec3] = [
    [from[0] - (dx / l) * g, from[1], from[2] - (dz / l) * g],
    [to[0] + (dx / l) * g, to[1], to[2] + (dz / l) * g],
  ];
  return [
    tumbleweed(from, to, period, phase, opts.size ?? 0.85),
    { kind: "wind", from, to, width: opts.width ?? 1.6, overhang: opts.overhang ?? 1.3, period, phase, strength: opts.strength ?? 5, calm: opts.calm, fans },
  ];
}

/**
 * Square off the playing surface wherever a chamfer wall cuts a floor's
 * corner, so no felt pokes out past the diagonal wall. A wall counts as a
 * chamfer of a corner when it sits at the floor's height and runs from one of
 * the corner's sides to the other, close to the corner. The floor is given an
 * outline with that corner replaced by the wall's two ends.
 */
export function squareCorners(pieces: Piece[]): Piece[] {
  const ws = pieces.filter((p): p is WallPiece => p.kind === "wall" && (p.y2 === undefined || p.y2 === p.y));
  const onEdge = (q: Vec2, v: Vec2, a: Vec2): Vec2 | null => {
    // Project q onto the side v→a; it must lie close to it, a short way from v.
    const ex = a[0] - v[0];
    const ez = a[1] - v[1];
    const l = Math.hypot(ex, ez);
    if (l < 1e-6) return null;
    const t = ((q[0] - v[0]) * ex + (q[1] - v[1]) * ez) / l;
    const off = Math.abs((q[0] - v[0]) * ez - (q[1] - v[1]) * ex) / l;
    if (off > 0.2 || t < 0.1 || t > Math.min(1.8, l * 0.6)) return null;
    return [v[0] + (ex / l) * t, v[1] + (ez / l) * t];
  };
  return pieces.map((p) => {
    if (p.kind !== "floor" || (p.surface ?? "felt") === "water") return p;
    const y = p.center[1];
    const [cx, , cz] = p.center;
    const [w, d] = p.size;
    const outline: Vec2[] = p.shape ?? [
      [cx - w / 2, cz - d / 2],
      [cx + w / 2, cz - d / 2],
      [cx + w / 2, cz + d / 2],
      [cx - w / 2, cz + d / 2],
    ];
    const n = outline.length;
    const out: Vec2[] = [];
    let changed = false;
    for (let i = 0; i < n; i++) {
      const v = outline[i];
      const a = outline[(i - 1 + n) % n];
      const b = outline[(i + 1) % n];
      let cut: [Vec2, Vec2] | null = null;
      for (const wl of ws) {
        if (Math.abs((wl.y ?? 0) - y) > 0.05) continue;
        for (const [p1, p2] of [
          [wl.from, wl.to],
          [wl.to, wl.from],
        ] as const) {
          const qa = onEdge(p1, v, a);
          const qb = qa && onEdge(p2, v, b);
          if (qa && qb) cut = [qa, qb];
        }
        if (cut) break;
      }
      if (cut) {
        out.push(cut[0], cut[1]);
        changed = true;
      } else out.push(v);
    }
    if (!changed) return p;
    return { ...p, shape: out, squared: true };
  });
}

/** A horse that kicks a ball out of its hind hooves and into the cup. */
export function kickHorse(x: number, z: number, facing: Vec2, scale = 0.55, y = 0): KickHorsePiece {
  return { kind: "kickhorse", at: [x, y, z], facing, scale };
}

/** Where a kicking horse's hind hooves are (the spot to roll the ball into), and how big that spot is. */
export function hoofSpot(p: KickHorsePiece): { x: number; z: number; r: number } {
  const s = p.scale ?? 0.55;
  const l = Math.hypot(p.facing[0], p.facing[1]) || 1;
  const back = 0.55 * s + 0.2;
  return { x: p.at[0] - (p.facing[0] / l) * back, z: p.at[2] - (p.facing[1] / l) * back, r: p.reach ?? 0.26 };
}

/**
 * A round table knocked onto its side: a hidden wall for the top standing on
 * its edge, and the table drawn over it. `rotation` turns it (0 = top facing ±z).
 */
export function upturnedTable(x: number, z: number, rotation = 0, y = 0): [WallPiece, DecorPiece] {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const h = 0.45;
  return [
    { kind: "wall", from: [x - c * h, z + s * h], to: [x + c * h, z - s * h], y, height: 0.6, thickness: 0.1, hidden: true },
    { kind: "decor", item: "upturnedtable", at: [x, y, z], rotation },
  ];
}
