// The flyover at the start of a hole: a smooth line from the tee to the cup along
// the way the hole is meant to be played, for the camera to follow from above.
import * as THREE from "three";
import type { HoleDef } from "./holes/types";
import { buildNavField } from "./ai/navfield";
import { courseBelow } from "./ballRules";

export interface FlyRoute {
  /** Its length (m). */
  length: number;
  /** The point `s` metres along (clamped to the ends). */
  at: (s: number, out?: THREE.Vector3) => THREE.Vector3;
}

/** Spacing of the resampled route (m), and how far either side the smoothing reaches. */
const STEP = 0.25;
const SMOOTH = 1.6;

const cache = new WeakMap<HoleDef, FlyRoute>();

/**
 * The hole's flyover route: its own waypoints if it has them; otherwise the
 * route on foot round the walls (the CPU's distance map, with no rides down mine
 * shafts or in carts, and narrow planks counted as the long way round, so it
 * shows the hole rather than the risky hole-in-one); or, where there's no way on
 * foot (a cart or a hatch carries the ball), tee → aim point → cup.
 */
export function flyoverRoute(hole: HoleDef): FlyRoute {
  const hit = cache.get(hole);
  if (hit) return hit;
  let pts: THREE.Vector3[];
  if (hole.flyover?.length) {
    pts = [hole.tee, ...hole.flyover, hole.cup].map((p) => new THREE.Vector3(...p));
  } else {
    const walk = buildNavField(hole, { noLinks: true }).route(hole.tee[0], hole.tee[2]);
    const last = walk[walk.length - 1];
    if (walk.length > 1 && Math.hypot(last[0] - hole.cup[0], last[1] - hole.cup[2]) < 1) {
      pts = [new THREE.Vector3(...hole.tee), ...walk.slice(1, -1).map(([x, z]) => new THREE.Vector3(x, NaN, z)), new THREE.Vector3(...hole.cup)];
    } else {
      pts = [hole.tee, ...(hole.teeAim ? [hole.teeAim] : []), hole.cup].map((p) => new THREE.Vector3(...p));
      // An aim point is only a direction: its height is the ground's.
      if (hole.teeAim) pts[1].y = NaN;
    }
  }
  const route = smoothRoute(hole, pts);
  cache.set(hole, route);
  return route;
}

function smoothRoute(hole: HoleDef, pts: THREE.Vector3[]): FlyRoute {
  // Evenly spaced points along the polyline (heights NaN where unknown).
  const even: THREE.Vector3[] = [pts[0].clone()];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / STEP));
    for (let k = 1; k <= n; k++) {
      const p = a.clone().lerp(b, k / n);
      p.y = k === n ? b.y : NaN;
      even.push(p);
    }
  }
  // Heights: the course under each point, walking on from the last (so a plank
  // overhead or a roof isn't taken for the ground).
  let y = even[0].y;
  for (const p of even) {
    if (Number.isFinite(p.y)) y = p.y;
    else p.y = y = courseBelow(hole, p.x, p.z, y + 0.6) ?? y;
  }
  // Smooth out the staircase of the grid and the corners it cuts tight
  // (a moving average, ends held still).
  const reach = Math.round(SMOOTH / STEP);
  let cur = even;
  for (let pass = 0; pass < 2; pass++) {
    cur = cur.map((p, i) => {
      if (i === 0 || i === cur.length - 1) return p.clone();
      const r = Math.min(reach, i, cur.length - 1 - i);
      const sum = new THREE.Vector3();
      for (let k = -r; k <= r; k++) sum.add(cur[i + k]);
      return sum.divideScalar(2 * r + 1);
    });
  }
  const dist = [0];
  for (let i = 1; i < cur.length; i++) dist.push(dist[i - 1] + cur[i].distanceTo(cur[i - 1]));
  const length = dist[dist.length - 1];
  const at = (s: number, out = new THREE.Vector3()) => {
    if (cur.length === 1 || s <= 0) return out.copy(cur[0]);
    if (s >= length) return out.copy(cur[cur.length - 1]);
    let lo = 0;
    let hi = dist.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (dist[mid] <= s) lo = mid;
      else hi = mid;
    }
    const t = (s - dist[lo]) / (dist[hi] - dist[lo] || 1);
    return out.copy(cur[lo]).lerp(cur[hi], t);
  };
  return { length, at };
}
