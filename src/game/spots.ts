// Where the extras go on a hole: the three hidden things to find (finds.ts)
// and the knick-knacks to knock into (knacks.ts). Worked out from the layout,
// and the same every time, so new holes get theirs without anybody placing them.
import { buildNavField } from "./ai/navfield";
import { courseBelow, onCourseSurface, surfaceOf } from "./ballRules";
import { BALL_RADIUS } from "./constants";
import type { HoleDef, Piece, Vec2, Vec3 } from "./holes/types";
import { cratesFor } from "./powerups";

export const FINDS_A_HOLE = 3;

export interface Spots {
  finds: Vec3[];
  knacks: Vec3[];
}

const cache = new Map<string, Spots>();

/** Ground nobody should have to aim for: wet, or not there half the time. */
const NO_GOOD = new Set(["water", "wetblue", "wetred", "riverbed", "goo", "drum", "treadmill"]);

/** The middle stretch of a risky way across (a plank, a ledge, a rail): points along it, the middle first. */
function along(p: Piece): Vec2[] {
  if (p.kind === "strip") {
    if (p.launch || p.style === "felt" || !p.style) return [];
    return [0.5, 0.65, 0.35].map((t) => [p.from[0] + (p.to[0] - p.from[0]) * t, p.from[2] + (p.to[2] - p.from[2]) * t]);
  }
  if (p.kind !== "path" || p.invisible || p.points.length < 2) return [];
  const legs = p.points.slice(1).map((q, i) => Math.hypot(q[0] - p.points[i][0], q[2] - p.points[i][2]));
  const whole = legs.reduce((a, b) => a + b, 0);
  return [0.5, 0.65, 0.35].map((t) => {
    let d = whole * t;
    let i = 0;
    while (i < legs.length - 1 && d > legs[i]) d -= legs[i++];
    const [a, b] = [p.points[i], p.points[i + 1]];
    const k = d / (legs[i] || 1);
    return [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k];
  });
}

export function spotsFor(hole: HoleDef): Spots {
  const had = cache.get(hole.id);
  if (had) return had;
  const nav = buildNavField(hole, { noLinks: true });
  const route = nav.route(hole.tee[0], hole.tee[2]);
  const offRoute = (x: number, z: number) => route.reduce((n, [a, b]) => Math.min(n, Math.hypot(a - x, b - z)), 99);

  // Things standing about, that something small would be lost inside.
  const inTheWay: [number, number, number][] = cratesFor(hole).map((c) => [c.at[0], c.at[2], 0.75]);
  inTheWay.push([hole.tee[0], hole.tee[2], 1.6], [hole.cup[0], hole.cup[2], 1]);
  for (const p of hole.pieces) {
    if (!("at" in p) || !Array.isArray(p.at) || typeof p.at[0] !== "number" || p.at.length !== 3) continue;
    const [x, , z] = p.at as Vec3;
    if (p.kind === "post") inTheWay.push([x, z, p.radius + 0.28]);
    else if (p.kind !== "sand") inTheWay.push([x, z, 0.8 * ("scale" in p && typeof p.scale === "number" ? p.scale : 1)]);
  }
  const clear = (x: number, z: number) => inTheWay.every(([a, b, r]) => Math.hypot(a - x, b - z) > r);

  /** Somewhere a ball can lie at (x, z), and how high up it is; or null. */
  const lie = (x: number, z: number): Vec3 | null => {
    const y = courseBelow(hole, x, z, 50);
    if (y === null || !onCourseSurface(hole, { x, y: y + BALL_RADIUS, z }, BALL_RADIUS)) return null;
    const wet = hole.pieces.some((p) => p.kind === "floor" && NO_GOOD.has(p.surface ?? "") && surfaceOf(p, x, z) === y) || hole.pieces.some((p) => p.kind === "current" && (x - p.from[0]) * (x - p.to[0]) < 0 && (z - p.from[1]) * (z - p.to[1]) < 0);
    return wet ? null : [x, y, z];
  };

  // Everywhere there's to get to on foot: how far off the way round it is, and how tucked in.
  const box = hole.pieces.reduce(
    (b, p) => (p.kind === "floor" ? [Math.min(b[0], p.center[0] - p.size[0] / 2), Math.min(b[1], p.center[2] - p.size[1] / 2), Math.max(b[2], p.center[0] + p.size[0] / 2), Math.max(b[3], p.center[2] + p.size[1] / 2)] : b),
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  const places: { at: Vec3; off: number; nook: number }[] = [];
  // (A big hole doesn't need going over as finely.)
  const step = Math.max(0.35, Math.sqrt(((box[2] - box[0]) * (box[3] - box[1])) / 2500));
  for (let x = box[0] + 0.3; x < box[2]; x += step)
    for (let z = box[1] + 0.3; z < box[3]; z += step) {
      if (!nav.walkable(x, z) || !nav.onFoot(x, z) || !clear(x, z)) continue;
      let shut = 0;
      let tight = false;
      for (let i = 0; i < 8; i++) {
        const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
        if (!nav.walkable(x + c * 0.2, z + s * 0.2)) tight = true;
        if (!nav.walkable(x + c * 0.8, z + s * 0.8)) shut++;
      }
      const at = tight ? null : lie(x, z);
      if (at) places.push({ at, off: offRoute(x, z), nook: shut / 8 });
    }

  const taken: Vec3[] = [];
  const apart = (at: Vec3, gap: number) => taken.every((t) => Math.hypot(t[0] - at[0], t[2] - at[2]) > gap);
  /** The best places left for `n` more, by `score`, as far apart as the hole has room for. */
  const pick = (n: number, score: (p: (typeof places)[number]) => number) => {
    const out: Vec3[] = [];
    const best = places.map((p) => ({ at: p.at, s: score(p) })).sort((a, b) => b.s - a.s);
    for (const gap of [4, 2.5, 1.4, 0.7, 0.35]) {
      for (const p of best) {
        if (out.length >= n) return out;
        if (!apart(p.at, gap)) continue;
        out.push(p.at);
        taken.push(p.at);
      }
    }
    return out;
  };

  // One for the brave: out on the risky way across, if there is one.
  const finds: Vec3[] = [];
  const dares = hole.pieces.flatMap((p) => (p.kind === "strip" || p.kind === "path" ? along(p).map((at) => ({ p, at })) : []));
  for (const { p, at } of dares) {
    const y = surfaceOf(p, at[0], at[1]);
    if (y === null || !clear(at[0], at[1]) || offRoute(at[0], at[1]) < 0.7) continue;
    // (Not one with something else over it.)
    if (Math.abs((courseBelow(hole, at[0], at[1], 50) ?? 99) - y) > 0.05) continue;
    finds.push([at[0], y, at[1]]);
    taken.push(finds[0]);
    break;
  }
  // The others in the corners nobody has any business in.
  finds.push(...pick(FINDS_A_HOLE - finds.length, (p) => Math.min(p.off, 5) + p.nook * 3));
  // Knick-knacks stand by the wall, near enough to the way round to be hit by accident.
  const knacks = pick(3, (p) => p.nook * 2.5 - Math.abs(p.off - 1.5));
  const spots = { finds, knacks };
  cache.set(hole.id, spots);
  return spots;
}
