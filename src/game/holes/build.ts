// Little helpers that make hole layouts readable.
import type {
  CurrentPiece,
  DecorPiece,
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

/** Felt ramp (or kicker) between two points. */
export function ramp(from: Vec3, to: Vec3, width: number): StripPiece {
  return { kind: "strip", from, to, width, style: "felt" };
}

type WallOpts = { y?: number; height?: number; thickness?: number; cut?: StripPiece[] };

/** Where a strip's centre line crosses the segment a→b: distance along a→b and gap half-width. */
function crossing(a: Vec2, b: Vec2, s: StripPiece): { t: number; half: number } | null {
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
  const base = { y: opts.y, height: opts.height, thickness: opts.thickness };
  for (const [g0, g1] of [...gaps, [len, len] as [number, number]]) {
    const end = Math.max(cur, Math.min(len, g0));
    if (end - cur > 0.05) out.push({ kind: "wall", from: at(cur), to: at(end), ...base });
    cur = Math.max(cur, g1);
  }
  return out;
}

/** Walls along a polyline of points (closed = join last to first). */
export function walls(points: Vec2[], opts: WallOpts & { closed?: boolean } = {}): WallPiece[] {
  const out: WallPiece[] = [];
  const n = points.length;
  for (let i = 0; i < (opts.closed ? n : n - 1); i++) {
    out.push(...wall(points[i], points[(i + 1) % n], opts));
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

export function barrel(x: number, z: number, y = 0, radius = 0.3): PostPiece {
  return { kind: "post", at: [x, y, z], radius, height: 0.6, style: "barrel" };
}

export function spinner(x: number, z: number, radius: number, speed: number, arms = 4, y = 0): SpinnerPiece {
  return { kind: "spinner", at: [x, y, z], radius, speed, arms };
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

/** Extend a strip slightly past both ends so it tucks under neighbouring floors. */
export function extend(s: StripPiece, by = 0.25): StripPiece {
  const d = [s.to[0] - s.from[0], s.to[1] - s.from[1], s.to[2] - s.from[2]];
  const l = Math.hypot(d[0], d[2]) || 1;
  const k = by / l;
  return {
    ...s,
    from: [s.from[0] - d[0] * k, s.from[1] - d[1] * k, s.from[2] - d[2] * k],
    to: [s.to[0] + d[0] * k, s.to[1] + d[1] * k, s.to[2] + d[2] * k],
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
