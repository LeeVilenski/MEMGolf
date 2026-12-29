// Checks the plan: node docs/royal-albatross/check.mjs
// The route stays on the floor and clear of walls, with a bank at every bend that sends a ball on down
// the next lane and is out of the way of the ace; every bank in an ace comes off at the
// angle it went on; the putt is within the game's power. Rolling only (constants.ts, on the
// flat, friction from moving floors left out): the set pieces need testing in the real physics.
import { HOLES, CYC } from "./holes.mjs";

const inPoly = (p, [x, z]) => p.reduce((a, [x1, z1], i) => { const [x2, z2] = p[(i + 1) % p.length]; return z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1 ? !a : a; }, false);
export const inFloor = (f, [x, z], e = 0.02) => (f.box ? x >= f.box[0] - e && x <= f.box[2] + e && z >= f.box[1] - e && z <= f.box[3] + e : f.ring ? Math.hypot(x - f.ring[0], z - f.ring[1]) <= f.ring[2] + e : inPoly(f.pts, [x, z]) || inPoly(f.pts, [x, z + e]) || inPoly(f.pts, [x, z - e]) || inPoly(f.pts, [x - e, z]));
const cross = (a, b, c, d) => {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (o(a, b, c) * o(a, b, d) >= 0 || o(c, d, a) * o(c, d, b) >= 0) return null;
  const t = o(c, d, a) / (o(c, d, a) - o(c, d, b));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const length = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0);
/** The speed a putt has to start at to be doing `end` after `d` feet. */
const startSpeed = (d, end) => { let [lo, hi] = [end, 60]; for (let i = 0; i < 60; i++) { const v = (lo + hi) / 2; const go = (v - end) / 0.4 - 2 * Math.log((0.8 + 0.4 * v) / (0.8 + 0.4 * end)); if (go < d) lo = v; else hi = v; } return lo; };
/** Out to the edges of everything played on. */
export const extent = (h) => {
  if (h.extent) return h.extent;
  const pts = h.floors.flatMap((f) => (f.box ? [[f.box[0], f.box[1]], [f.box[2], f.box[3]]] : f.ring ? [[f.ring[0] - f.ring[2], f.ring[1] - f.ring[2]], [f.ring[0] + f.ring[2], f.ring[1] + f.ring[2]]] : f.pts));
  return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];
};
export const size = (h) => { const [a, b, c, d] = extent(h); return [Math.round(c - a), Math.round(d - b)]; };

/** The first putt: how far it rolls before something gets hold of it, and the power for that. */
export function putt(h) {
  const pts = h.ace[0][1];
  // Speed kept at each bank (0.95 of the part going into it), taken as extra distance to find.
  const d = length(pts);
  let v = 1.5;
  for (let i = pts.length - 1; i > 0; i--) {
    v = startSpeed(dist(pts[i], pts[i - 1]), v);
    if (i > 1) {
      const u = [pts[i - 1][0] - pts[i - 2][0], pts[i - 1][1] - pts[i - 2][1]];
      const w = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]];
      const cos = (u[0] * w[0] + u[1] * w[1]) / (Math.hypot(...u) * Math.hypot(...w));
      const into = (1 - cos) / 2; // the share of speed squared that goes into the bank
      v /= Math.sqrt(1 - into + into * 0.95 ** 2);
    }
  }
  return { d, v, power: (v / 26) ** (1 / 1.5) };
}

/**
 * The usual way as it's played off the banks. A hole's `route` is down the middle of the lanes;
 * at each bend this aims nearer the outside corner, where the bank is. The bank then only takes
 * up a bit over half the lane, and there's room to go by on the inside of it.
 */
const TUCK = 0.55;
export function way(h) {
  const solid = h.floors.filter((f) => !f.risky);
  const axis = (a, b) => (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [Math.sign(b[0] - a[0]), 0] : [0, Math.sign(b[1] - a[1])]);
  return h.route.map((p, i) => {
    if (!i || i === h.route.length - 1 || h.open?.includes(i) || h.ace.some(([, pts]) => pts.some((o) => dist(o, p) < 0.05))) return p;
    const on = axis(h.route[i - 1], p), next = axis(p, h.route[i + 1]);
    const wall = ([dx, dz]) => { let d = 0; while (d < 12) { const q = [p[0] + dx * (d + 0.02), p[1] + dz * (d + 0.02)]; if (!solid.some((f) => inFloor(f, q, 0)) || h.walls.some((o) => o.slice(1).some((e, j) => cross(p, q, o[j], e)))) break; d += 0.02; } return d; };
    const [a, b] = [wall(on), wall([-next[0], -next[1]])];
    const m = Math.min(a, b) * TUCK;
    return [p[0] + on[0] * (a - m) - next[0] * (b - m), p[1] + on[1] * (a - m) - next[1] * (b - m)];
  });
}

/**
 * A bank for every bend of the usual way: tucked into the outside corner, square to the line
 * that halves the turn, from wall to wall. A ball aimed at the middle of it comes off along `way`.
 * In the game that's bank() and mitre(), which allow for the size of the ball.
 * (None at a bend that's in `open`: the Grand Bogey's got rooms, as well as lanes.)
 */
export function corners(h) {
  const solid = h.floors.filter((f) => !f.risky);
  const route = way(h);
  return route.slice(1, -1).map((p, i) => {
    const a = route[i], b = route[i + 2];
    const [lu, lw] = [dist(a, p), dist(p, b)];
    const u = [(p[0] - a[0]) / lu, (p[1] - a[1]) / lu], w = [(b[0] - p[0]) / lw, (b[1] - p[1]) / lw];
    const l = Math.hypot(u[0] + w[0], u[1] + w[1]);
    const t = [(u[0] + w[0]) / l, (u[1] + w[1]) / l];
    const run = (k) => {
      let d = 0;
      while (d < 9) {
        const q = [p[0] + t[0] * k * (d + 0.02), p[1] + t[1] * k * (d + 0.02)];
        if (!solid.some((f) => inFloor(f, q, 0)) || h.walls.some((o) => o.slice(1).some((e, j) => cross(p, q, o[j], e)))) break;
        d += 0.02;
      }
      return d;
    };
    const [on, back] = [run(1), run(-1)];
    return { at: p, turn: Math.acos(u[0] * w[0] + u[1] * w[1]) * 57.3, on, back, face: [p[0] + t[0] * on, p[1] + t[1] * on, p[0] - t[0] * back, p[1] - t[1] * back] };
  }).filter((_, i) => !h.open?.includes(i + 1));
}

/** How near a line comes to a point. */
const near = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]]; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t); };

export function check(h) {
  const bad = [];
  for (const { at, on, back, face: [x1, z1, x2, z2] } of corners(h)) {
    const [p, q] = [[x1, z1], [x2, z2]];
    // Big enough to aim at, and held at both ends by a wall.
    if (Math.min(on, back) < 1) bad.push(`the bank at ${at} is too short (${on.toFixed(1)} and ${back.toFixed(1)})`);
    if (Math.max(on, back) > 6) bad.push(`the bank at ${at} doesn't reach a wall (${on.toFixed(1)} and ${back.toFixed(1)})`);
    const shared = h.ace.some(([, pts]) => pts.some((o) => dist(o, at) < 0.05));
    if (!shared) for (const [kind, pts] of h.ace) if (kind !== "air") pts.slice(1).forEach((b, i) => {
      const x = cross(pts[i], b, p, q);
      if (x && !(h.gates ?? []).some((g) => dist(g, x) < 0.35)) bad.push(`the bank at ${at} is in the ace's way`);
    });
    for (const [k, s] of h.set) if (s.b) {
      const [a, b, c, d] = s.b;
      if ([[[a, b], [c, d]], [[a, d], [c, b]]].some(([m, n]) => cross(m, n, p, q)) || (at[0] > a && at[0] < c && at[1] > b && at[1] < d)) bad.push(`${k} is on the bank at ${at}`);
    }
    for (const [k, s] of h.set) if (s.c && !(h.gates ?? []).some((g) => dist(g, s.c) < 0.1) && near(s.c, p, q) < s.c[2] + 0.3) bad.push(`${k} is up against the bank at ${at}`);
  }
  const legs = (pts, what, gates = [], risky = true) => pts.slice(1).forEach((q, i) => {
    const p = pts[i];
    for (let t = 0; t <= 1; t += 0.02) {
      const at = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (!h.floors.some((f) => (risky || !f.risky) && inFloor(f, at))) { bad.push(`${what} off the floor at ${at.map((n) => n.toFixed(1))}`); break; }
    }
    for (const w of h.walls) for (let k = 0; k + 1 < w.length; k++) {
      const x = cross(p, q, w[k], w[k + 1]);
      if (x && !gates.some((g) => dist(g, x) < 0.35)) bad.push(`${what} through a wall at ${x.map((n) => n.toFixed(2))}`);
    }
  });
  legs(way(h), "route", [], false);
  if (dist(h.route[0], h.tee) > 0.01 || dist(h.route.at(-1), h.cup) > 0.01) bad.push("route ends");
  if (dist(h.ace[0][1][0], h.tee) > 0.01 || dist(h.ace.at(-1)[1].at(-1), h.cup) > 0.01) bad.push("ace ends");
  let gatesUsed = 0;
  for (const [kind, pts] of h.ace) {
    if (kind !== "roll") continue;
    legs(pts, "ace", h.gates);
    for (let i = 1; i + 1 < pts.length; i++) {
      const p = pts[i];
      const u = [p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]], w = [pts[i + 1][0] - p[0], pts[i + 1][1] - p[1]];
      const [lu, lw] = [Math.hypot(...u), Math.hypot(...w)];
      let face = h.banks.find(([a, b, c, d]) => Math.abs(dist([a, b], p) + dist(p, [c, d]) - dist([a, b], [c, d])) < 0.03);
      let t = face && [face[2] - face[0], face[3] - face[1]];
      if (!t && h.curve) { const g = [CYC.f1, CYC.f2].map((f) => [(p[0] - f[0]) / dist(p, f), (p[1] - f[1]) / dist(p, f)]); t = [-(g[0][1] + g[1][1]), g[0][0] + g[1][0]]; }
      if (!t) { bad.push(`no bank at ${p}`); continue; }
      const lt = Math.hypot(...t);
      const along = (a, l) => (a[0] * t[0] + a[1] * t[1]) / (l * lt);
      const off = Math.abs(Math.acos(along(u, lu)) - Math.acos(along(w, lw))) * 57.3;
      if (off > 0.6) bad.push(`bank at ${p.map((n) => n.toFixed(2))} is ${off.toFixed(1)} degrees out`);
    }
  }
  const { power } = putt(h);
  if (power > 1) bad.push(`needs ${Math.round(power * 100)}% power`);
  return bad;
}

if (process.argv[1]?.endsWith("check.mjs")) {
  let failed = false;
  for (const h of HOLES) {
    const bad = check(h);
    failed ||= bad.length > 0;
    const p = putt(h);
    console.log(`${String(h.n).padStart(2)} ${h.name.padEnd(24)} par ${h.par}  ${size(h).join(" x ").padEnd(8)} way round ${length(way(h)).toFixed(0).padStart(3)}  ${corners(h).length} bends  ace putt rolls ${p.d.toFixed(0).padStart(2)} at ${(p.power * 100).toFixed(0).padStart(3)}%  ${bad.length ? "FAIL " + bad.join("; ") : "ok"}`);
  }
  console.log("par", HOLES.reduce((a, h) => a + h.par, 0), "bends", HOLES.reduce((a, h) => a + corners(h).length, 0));
  process.exit(failed ? 1 : 0);
}
