// Whoever, or whatever, is going about the hotel's business across a ball's
// way: the conga, a taxi, guests filing out for the fire drill, washing on its
// line, doors with somebody looking out. Where they are goes by physics time,
// and a ball is knocked by the rules alone (there's nothing solid there), so
// the game, the CPU's practice putts and the drawing all agree about it.
import type { RuleBody } from "../ballRules";
import type { ParadePiece, PeepersPiece } from "../holes/hotelTypes";
import type { Vec2 } from "../holes/types";

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** A smooth way through all the points, every few inches, and how far along each is. */
interface Way {
  pts: Vec2[];
  far: number[];
  length: number;
}
const made = new WeakMap<Vec2[], Way>();
export function wayOf({ path, loop, who }: ParadePiece): Way {
  const had = made.get(path);
  if (had) return had;
  const n = path.length;
  const pts: Vec2[] = [];
  const at = (i: number) => (loop ? path[mod(i, n)] : path[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const bits = who === "sheets" ? 1 : 14;
    for (let k = 0; k < bits; k++) {
      const u = k / bits;
      const mix = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
      pts.push(who === "sheets" ? b : [mix(0), mix(1)]);
    }
  }
  pts.push(loop ? pts[0] : path[n - 1]);
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const way = { pts, far, length: far[far.length - 1] };
  made.set(path, way);
  return way;
}

export interface Marcher {
  x: number;
  z: number;
  /** The way it's going, both ways of saying it. */
  dir: Vec2;
  yaw: number;
  /** How far along it is, from 0 to 1. */
  u: number;
}
/** Where the i'th of them is, and which way it's facing. */
export function marcherAt(p: ParadePiece, i: number, t: number): Marcher {
  const { pts, far, length } = wayOf(p);
  const s = mod(p.at[i] + p.speed * t, length);
  let [lo, hi] = [1, far.length - 1];
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (far[m] < s) lo = m + 1;
    else hi = m;
  }
  const [a, b] = [pts[lo - 1], pts[lo]];
  const l = far[lo] - far[lo - 1] || 1;
  const k = (s - far[lo - 1]) / l;
  const dir: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dir, yaw: Math.atan2(dir[0], dir[1]), u: s / length };
}

/** Washing bunches up at the ends of its line, as it goes round the pulley: how much of its width it's got, this far along. */
export const spread = (p: ParadePiece, u: number) => (p.who === "sheets" ? Math.min(1, (Math.min(u, 1 - u) * wayOf(p).length) / (p.half ?? 1)) : 1);

/** How far open one of the bedroom doors is, from 0 to 1. */
export function peepAt(p: PeepersPiece, i: number, t: number) {
  const s = mod(t + p.doors[i].phase * p.period, p.period);
  const k = Math.max(0, Math.min(1, s / p.move, (p.move * 2 + p.open - s) / p.move));
  return k * k * (3 - 2 * k);
}
/** Where the end of it is. */
export function doorEnd(p: PeepersPiece, i: number, t: number): Vec2 {
  const { hinge, way, swing } = p.doors[i];
  const a = peepAt(p, i, t) * swing;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [hinge[0] + (way[0] * c - way[1] * s) * p.length, hinge[1] + (way[0] * s + way[1] * c) * p.length];
}

/** Something from `a` to `b` (they may be the same place), and `r` thick each way. */
interface Bar { a: Vec2; b: Vec2; r: number }

const nearestOn = ({ a, b }: Bar, x: number, z: number) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return { u, x: a[0] + dx * u, z: a[1] + dz * u };
};

/** How far a ball is from one, side to side (below 0: they're in the same place). */
export const clear = (bar: Bar, x: number, z: number, r: number) => {
  const n = nearestOn(bar, x, z);
  return Math.hypot(x - n.x, z - n.z) - bar.r - r;
};

/**
 * Knocks a ball that's met something moving. How hard they met, or 0 if they haven't.
 * `now` and `was`: where it is, and where it was a moment (`dt`) ago. `keep`: how much of a bounce there is in it.
 */
export function shove(b: RuleBody, now: Bar, was: Bar, r: number, dt: number, keep: number): number {
  const pos = b.translation();
  const v = b.linvel();
  // (Judged from the side the ball's come from, so a hard one can't get past the middle of something thin.)
  const from: Vec2 = [pos.x - v.x * dt, pos.z - v.z * dt];
  const before = nearestOn(was, ...from);
  const at = nearestOn(now, pos.x, pos.z);
  let [nx, nz] = [from[0] - before.x, from[1] - before.z];
  let d = Math.hypot(nx, nz);
  if (d < 1e-5) [nx, nz, d] = [-v.x || 1, -v.z, Math.hypot(v.x, v.z) || 1];
  nx /= d;
  nz /= d;
  const out = (pos.x - at.x) * nx + (pos.z - at.z) * nz;
  const reach = now.r + r;
  const off = Math.hypot(pos.x - at.x, pos.z - at.z);
  if (off > reach && !(out < 0 && at.u > 0 && at.u < 1 && off < reach + Math.hypot(v.x, v.z) * dt)) return 0;
  const [mx, mz] = [(now.a[0] - was.a[0]) * (1 - at.u) + (now.b[0] - was.b[0]) * at.u, (now.a[1] - was.a[1]) * (1 - at.u) + (now.b[1] - was.b[1]) * at.u].map((q) => q / dt);
  const into = (v.x - mx) * nx + (v.z - mz) * nz;
  // (Eased out of the way, not put there: there may be a wall behind it.)
  const push = Math.min(0.08, reach - out);
  if (push > 0) b.setTranslation({ x: pos.x + nx * push, y: pos.y, z: pos.z + nz * push }, true);
  if (into >= 0) return 0;
  const vx = v.x - nx * into * (1 + keep);
  const vz = v.z - nz * into * (1 + keep);
  b.setLinvel({ x: vx, y: v.y, z: vz }, true);
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
  return -into;
}

/** Everything in the piece that there is to run into, at a moment. */
export function barsAt(p: ParadePiece | PeepersPiece, t: number): Bar[] {
  if (p.kind === "peepers") return p.doors.map((d, i) => ({ a: d.hinge, b: doorEnd(p, i, t), r: 0.08 }));
  return p.at.map((_, i) => {
    const { x, z, dir, u } = marcherAt(p, i, t);
    const half = (p.half ?? 0) * spread(p, u);
    return { a: [x - dir[0] * half, z - dir[1] * half], b: [x + dir[0] * half, z + dir[1] * half], r: p.r };
  });
}

/** How springy each is. (Wet washing isn't.) */
export const SPRING = { conga: 0.65, taxi: 0.6, evacuees: 0.55, train: 0.6, sheets: 0.25 } as const;
/** After this many knocks from one putt they step over it (or lift a wheel). */
export const PATIENCE = 4;
