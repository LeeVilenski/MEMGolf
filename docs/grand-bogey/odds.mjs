// How hard each ace is, and whether the usual way can be played by anybody:
//   node docs/grand-bogey/odds.mjs        (add -- 7 for one hole)
//
// Four questions, all asked with the misses that `npm run audit:aces` used when this course was planned (it's since been
// set to somebody's first go, twice as far out:
// aim, power and timing; "practised" is half as far out):
//   1. How often does the ace putt get everything right on its first leg (`tests` in holes.mjs)?
//   2. How many strokes does the usual way take, for a careful player and for a wild one (twice as far out)?
//   3. So is going for the ace worth it? It should lose strokes on average for a careful player, and gain them for a practised one.
//   4. Can one hard putt go round the usual banks and in (`fluke`)? It shouldn't: an ace wants a clever trick.
// It rolls balls on the flat with the game's own numbers. Slopes, what moves and the size of the ball
// are left out, so it's for setting targets before anything's built. The real audits have the last word.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { HOLES } from "./holes.mjs";
import { check, corners, inFloor, length, way } from "../royal-albatross/check.mjs";
/** Degrees, power, seconds. */
const MISS = [1, 0.03, 0.12];

const RATE = { drag: 0.4, stop: 0.8, max: 26, curve: 1.5, bounce: 0.95, wall: 0.7 };
/** The cup helps a first putt, so it holds one a good deal quicker than usual, and from further off. */
const CATCH = 7, REACH = 0.3;
let seed = 7;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const hit = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const mirror = (v, [a, b, c, d], k) => { const l = Math.hypot(c - a, d - b), n = [-(d - b) / l, (c - a) / l], s = (v[0] * n[0] + v[1] * n[1]) * (1 + k); return [v[0] - s * n[0], v[1] - s * n[1]]; };

/** A first putt along the ace's opening leg. Gives the speed, time and place it's at by each test. */
export function first(h, deg, power, watch) {
  const pts = h.ace[0][1];
  const turn = (deg * Math.PI) / 180, u = [(pts[1][0] - pts[0][0]) / dist(pts[0], pts[1]), (pts[1][1] - pts[0][1]) / dist(pts[0], pts[1])];
  let v = RATE.max * Math.min(1, Math.max(0.05, power)) ** RATE.curve;
  let dir = [u[0] * Math.cos(turn) - u[1] * Math.sin(turn), u[0] * Math.sin(turn) + u[1] * Math.cos(turn)];
  let at = pts[0], leg = 1, t = 0;
  const seen = [], dt = 1 / 480;
  // Which leg each test's on.
  const on = watch.map((w) => { for (let i = pts.length - 1; i > 0; i--) if (Math.abs(dist(pts[i - 1], w.at) + dist(w.at, pts[i]) - dist(pts[i - 1], pts[i])) < 0.03) return i; throw new Error(`${h.n}: a test isn't on the line`); });
  while (v > 0.12 && t < 18) {
    const next = [at[0] + dir[0] * v * dt, at[1] + dir[1] * v * dt];
    if (leg < pts.length - 1) {
      const bank = h.banks.find(([a, b, c, d]) => Math.abs(dist([a, b], pts[leg]) + dist(pts[leg], [c, d]) - dist([a, b], [c, d])) < 0.05);
      if (hit(at, next, bank.slice(0, 2), bank.slice(2))) {
        const w = mirror([dir[0] * v, dir[1] * v], bank, RATE.bounce);
        v = Math.hypot(...w); dir = [w[0] / v, w[1] / v]; leg++; t += dt; continue;
      }
      if (dist(next, pts[leg]) > dist(pts[leg - 1], pts[leg]) + 4) break;
    }
    watch.forEach((w, i) => {
      if (seen[i] || on[i] !== leg) return;
      const go = [pts[leg][0] - pts[leg - 1][0], pts[leg][1] - pts[leg - 1][1]], l = Math.hypot(...go);
      const past = (q) => ((q[0] - w.at[0]) * go[0] + (q[1] - w.at[1]) * go[1]) / l;
      if (past(at) < 0 && past(next) >= 0) seen[i] = { v, t, off: Math.abs((next[0] - w.at[0]) * go[1] - (next[1] - w.at[1]) * go[0]) / l };
    });
    at = next; t += dt; v -= (RATE.drag * v + RATE.stop) * dt;
  }
  return { seen, end: at, t, leg };
}

export function ace(h) {
  const watch = h.tests.map((t) => ({ ...t }));
  const goal = h.ace[0][1].at(-1);
  // The right power: whatever has it doing `arrive` at the end of the leg.
  let [lo, hi] = [0.05, 1];
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2, r = first(h, 0, m, [{ at: goal }]);
    const long = h.arrive ? r.seen[0] && r.seen[0].v > h.arrive : !!r.seen[0];
    if (long) hi = m; else lo = m;
  }
  const power = (lo + hi) / 2;
  // And the right line: a bank keeps 95% of a ball's pace, so it comes off a shade flatter than a mirror would send it.
  const out = (deg) => { const r = first(h, deg, power, watch); return Math.max(...watch.map((w, j) => (w.stop ? dist(r.end, w.at) / w.stop : r.seen[j] ? r.seen[j].off / w.half : 99))); };
  let line = 0;
  for (const step of [0.5, 0.1, 0.02]) for (let i = -8, from = line; i <= 8; i++) if (out(from + i * step) < out(line)) line = from + i * step;
  const exact = first(h, line, power, watch);
  const odds = (k, n = 1600) => {
    let good = 0;
    for (let i = 0; i < n; i++) {
      const late = gauss() * MISS[2] * k, r = first(h, line + gauss() * MISS[0] * k, power + gauss() * MISS[1] * k, watch);
      good += watch.every((w, j) => {
        if (w.stop) return r.leg === h.ace[0][1].length - 1 && dist(r.end, w.at) <= w.stop && (!w.t || Math.abs(r.t + late - exact.t) <= w.t);
        const s = r.seen[j];
        return s && s.off <= w.half && (!w.speed || (s.v >= w.speed[0] && s.v <= w.speed[1])) && (!w.t || Math.abs(s.t + late - exact.seen[j].t) <= w.t);
      });
    }
    return good / n;
  };
  return { power, line, at: exact.seen.map((s) => s && +s.v.toFixed(1)), t: exact.seen.map((s) => s && +s.t.toFixed(2)), careful: odds(1), sharp: odds(0.5) };
}

/** The usual way as a table to roll balls on: `roll` one, or `plan` the putt that leaves least to do. */
export function table(h) {
  const floors = h.floors.filter((f) => !f.risky), route = way(h);
  // (A little past both ends, so there's no way in between a bank and the wall.)
  const banks = corners(h).map(({ face: [a, b, c, d] }) => { const l = dist([a, b], [c, d]) / 0.3; return [a - (c - a) / l, b - (d - b) / l, c + (c - a) / l, d + (d - b) / l]; });
  // Short cuts are shut for this: their mouths are walls.
  const things = h.set.filter(([key]) => h.solid.includes(key)).map(([, s]) => s);
  const [w, d] = h.floors.reduce(([a, b], f) => (f.box ? [Math.max(a, f.box[2]), Math.max(b, f.box[3])] : [a, b]), [0, 0]);
  const G = 0.1, W = Math.ceil(w / G) + 2, D = Math.ceil(d / G) + 2, open = new Uint8Array(W * D);
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) {
    const p = [i * G, j * G];
    open[j * W + i] = floors.some((f) => inFloor(f, p, 0)) && !things.some((s) => (s.c ? dist(p, s.c) < s.c[2] + 0.07 : p[0] > s.b[0] - 0.07 && p[0] < s.b[2] + 0.07 && p[1] > s.b[1] - 0.07 && p[1] < s.b[3] + 0.07)) ? 1 : 0;
  }
  // Nothing gets in behind a bank.
  for (const [a, b, c, e] of banks) {
    const side = (p) => (c - a) * (p[1] - b) - (e - b) * (p[0] - a), mid = [(a + c) / 2, (b + e) / 2];
    const inner = route.reduce((s, p) => (dist(p, mid) > 1.5 && dist(p, mid) < dist(s, mid) ? p : s), [1e3, 1e3]);
    const corner = [[a, e], [c, b]].sort((p, q) => side(p) * Math.sign(side(inner)) - side(q) * Math.sign(side(inner)))[0];
    const tri = { pts: [[a, b], [c, e], corner] };
    for (let i = Math.floor(Math.min(a, c) / G); i <= Math.max(a, c) / G; i++) for (let j = Math.floor(Math.min(b, e) / G); j <= Math.max(b, e) / G; j++) if (inFloor(tri, [i * G, j * G], 0)) open[j * W + i] = 0;
  }
  const ok = (x, z) => open[Math.round(z / G) * W + Math.round(x / G)] === 1;
  const clear = (a, b) => { const n = Math.ceil(dist(a, b) / 0.15); for (let i = 0; i <= n; i++) if (!floors.some((f) => inFloor(f, [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]))) return false; return true; };
  const left = (p) => {
    let best = 1e3;
    route.slice(1).forEach((q, i) => {
      const a = route[i], l = dist(a, q), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (q[0] - a[0]) + (p[1] - a[1]) * (q[1] - a[1])) / l ** 2)), on = [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t];
      const togo = dist(on, q) + length(route.slice(i + 1)) + dist(p, on) * 0.5;
      if (togo < best && clear(p, on)) best = togo;
    });
    return best;
  };
  const roll = (from, ang, power, catches = 4, reach = 0.16) => {
    let v = RATE.max * Math.min(1, Math.max(0.03, power)) ** RATE.curve, dir = [Math.cos(ang), Math.sin(ang)], at = from;
    for (let n = 0; v > 0.12 && n < 3000; n++) {
      const step = 0.06, next = [at[0] + dir[0] * step, at[1] + dir[1] * step];
      if (v < catches && dist(next, h.cup) < reach) return { in: true, at: h.cup };
      const bank = banks.find((f) => hit(at, next, f.slice(0, 2), f.slice(2)));
      const wall = h.walls.flatMap((w) => w.slice(1).map((e, i) => [...w[i], ...e])).find((f) => hit(at, next, f.slice(0, 2), f.slice(2)));
      if (wall) { const q = mirror([dir[0] * v, dir[1] * v], wall, RATE.wall); v = Math.hypot(...q); dir = [q[0] / v, q[1] / v]; continue; }
      if (bank) { const q = mirror([dir[0] * v, dir[1] * v], bank, RATE.bounce); v = Math.hypot(...q); dir = [q[0] / v, q[1] / v]; continue; }
      if (!ok(...next)) {
        const x = !ok(next[0], at[1]), z = !ok(at[0], next[1]);
        dir = [x || !z ? -dir[0] : dir[0], z || !x ? -dir[1] : dir[1]]; v *= RATE.wall; continue;
      }
      at = next;
      const sq = v * v - 2 * (RATE.drag * v + RATE.stop) * step;
      if (sq <= 0) break;
      v = Math.sqrt(sq);
    }
    return { at };
  };
  const straight = (d, end) => { let v = end; for (let x = 0; x < d; x += 0.05) v += ((RATE.drag * v + RATE.stop) / v) * 0.05; return (v / RATE.max) ** (1 / RATE.curve); };
  const plan = (at) => {
    let best = [1e9];
    const look = (ang, power) => { const r = roll(at, ang, power), s = r.in ? -5 : left(r.at); if (s < best[0]) best = [s, ang, power]; };
    const cup = Math.atan2(h.cup[1] - at[1], h.cup[0] - at[0]), far = dist(at, h.cup);
    look(cup, straight(far, 1.6));
    if (best[0] < 0 && far < 9) return best;
    // Down each lane there is, straight at the banks and either side of them.
    for (let a = 0; a < 90; a++) for (const p of [0.35, 0.5, 0.65, 0.8, 0.95]) look((a / 90) * Math.PI * 2, p);
    const [, a0, p0] = best;
    for (let i = -3; i <= 3; i++) for (const e of [-0.06, 0, 0.06]) look(a0 + (i / 90) * 1.6, p0 + e);
    return best;
  };
  return { roll, plan };
}

/**
 * The cheap way: one hard putt from the tee, round the usual banks and in. (No clever trick, so there has to be
 * something across the last stretch to stop it.) The best such putt anybody could find, and how often it comes off.
 */
export function fluke(h) {
  const { roll } = table(h), hits = [];
  const goes = (a, p) => roll(h.tee, a, p, CATCH, REACH).in;
  // (Finely, off towards the first bend: a quarter of a degree's two inches by the time it's gone 40 ft.)
  const to = way(h)[1], on = Math.atan2(to[1] - h.tee[1], to[0] - h.tee[0]);
  for (let a = on - 0.3; a < on + 0.3; a += 0.0035) for (let p = 0.6; p <= 1.001; p += 0.025) if (goes(a, p)) hits.push([a, p]);
  const near = (x) => hits.filter((y) => Math.abs(x[0] - y[0]) < 0.02 && Math.abs(x[1] - y[1]) < 0.07).length;
  const best = hits.map((x) => [near(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 12);
  let most = { careful: 0, sharp: 0 };
  for (const [, [a, p]] of best) {
    const odds = (k) => { let n = 0; for (let i = 0; i < 500; i++) n += goes(a + (gauss() * MISS[0] * k * Math.PI) / 180, Math.min(1, p + gauss() * MISS[1] * k)) ? 1 : 0; return n / 500; };
    const o = { careful: odds(1), sharp: odds(0.5), deg: (a * 180) / Math.PI, power: p };
    if (o.sharp + o.careful > most.sharp + most.careful) most = o;
  }
  return { ...most, ways: hits.length };
}

/** Somebody going round the usual way: looks at a fan of putts, picks the one that leaves least to do, and hits it a little out. */
export function round(h, k, rounds = 40) {
  const { roll, plan } = table(h);
  const tee = plan(h.tee), all = [];
  for (let i = 0; i < rounds; i++) {
    let at = h.tee, n = 0;
    for (;;) {
      const [, a, p] = n ? plan(at) : tee;
      n++;
      const r = roll(at, a + (gauss() * MISS[0] * k * Math.PI) / 180, p + gauss() * MISS[1] * k);
      if (r.in || n >= 15) break;
      at = r.at;
    }
    all.push(n);
  }
  all.sort((a, b) => a - b);
  return { mean: all.reduce((a, b) => a + b, 0) / rounds, most: all[Math.floor(rounds * 0.95)], worst: all.at(-1) };
}

/** Everything about one hole, and anything that breaks the rules. */
export function weigh(h) {
  const a = ace(h), usual = round(h, 1), wild = round(h, 2);
  // (What moves and what slopes isn't in this: `wait` is what they add, going by the game's own computer players.)
  for (const r of [usual, wild]) r.mean += h.wait ?? 0;
  // Going for it: one stroke when it drops; otherwise the usual way and whatever the miss cost.
  const go = (p) => p + (1 - p) * (usual.mean + h.cost);
  const out = { ...a, usual: usual.mean, wild: wild.mean, worst: wild.worst, dare: usual.mean - go(a.careful), pays: usual.mean - go(a.sharp) };
  const bad = check(h).slice();
  // Nothing that stands about is on the ace's line, or on the bank shots of the usual way.
  for (const [key, s] of h.set) if (h.solid.includes(key)) for (const [kind, pts] of [...h.ace, ["usual", way(h)]]) if (!(kind === "usual" && h.block?.includes(key))) if (kind === "roll" || kind === "usual") pts.slice(1).forEach((q, i) => {
    for (let t = 0; t <= 1; t += 0.01) {
      const p = [pts[i][0] + (q[0] - pts[i][0]) * t, pts[i][1] + (q[1] - pts[i][1]) * t];
      if (s.c ? dist(p, s.c) < s.c[2] + 0.25 : p[0] > s.b[0] - 0.25 && p[0] < s.b[2] + 0.25 && p[1] > s.b[1] - 0.25 && p[1] < s.b[3] + 0.25) { bad.push(`${key} is on the ${kind === "usual" ? "usual way" : "ace"}'s line`); break; }
    }
  });
  // (`kinder`: a hole whose ace was too fussy to play has been eased past the usual limits.)
  const [most, best] = h.kinder ? [0.36, 0.72] : [0.22, 0.5];
  if (a.careful < 0.06 || a.careful > most) bad.push(`a careful player aces it ${(a.careful * 100).toFixed(0)}% of the time (6 to ${most * 100} wanted)`);
  if (a.sharp < 0.33 || a.sharp > best) bad.push(`a practised one ${(a.sharp * 100).toFixed(0)}% (33 to ${best * 100} wanted)`);
  // (Within a tenth of a stroke is about even.)
  if (out.dare > 0.1) bad.push(`it pays a careful player to go for it (${out.dare.toFixed(2)})`);
  if (out.pays < 0.25) bad.push(`it isn't worth it to a practised one (${out.pays.toFixed(2)})`);
  if (usual.mean > h.par + 0.3) bad.push(`the usual way takes ${usual.mean.toFixed(1)}, over par`);
  // (A par 7's got more room to be under.)
  if (usual.mean < h.par - Math.max(1.2, h.par * 0.22)) bad.push(`the usual way takes ${usual.mean.toFixed(1)}, well under par`);
  if (wild.mean > h.par + 1.5 || wild.worst >= 15) bad.push(`somebody wild takes ${wild.mean.toFixed(1)} the usual way (${wild.worst} at worst)`);
  const cheap = fluke(h);
  if (cheap.careful > 0.03 || cheap.sharp > 0.06) bad.push(`one putt round the banks goes in ${(cheap.careful * 100).toFixed(0)}% of the time (${(cheap.sharp * 100).toFixed(0)}% practised)`);
  return { ...out, cheap: cheap.careful, bad };
}

/** All of them (or some), shared out between the machine's cores. */
export async function weighAll(only = HOLES.map((h) => h.n)) {
  const queue = only.slice(), out = {};
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism(), only.length) }, async () => {
    while (queue.length) {
      const n = queue.shift();
      out[n] = await new Promise((yes, no) => new Worker(new URL(import.meta.url), { workerData: { weigh: n } }).on("message", yes).on("error", no));
    }
  }));
  return out;
}
if (!isMainThread && workerData?.weigh) parentPort.postMessage(weigh(HOLES[workerData.weigh - 1]));

if (isMainThread && process.argv[1]?.endsWith("odds.mjs")) {
  const only = process.argv.slice(2).filter((s) => /^\d+$/.test(s)).map(Number);
  const all = await weighAll(only.length ? only : undefined);
  for (const h of HOLES.filter((h) => all[h.n])) {
    const w = all[h.n];
    console.log(`${String(h.n).padStart(2)} ${h.name.padEnd(24)} par ${h.par} ${length(way(h)).toFixed(0).padStart(3)} ft ${corners(h).length} bends | usual ${w.usual.toFixed(1)} wild ${w.wild.toFixed(1)} (${w.worst}) | ace ${(w.careful * 100).toFixed(0).padStart(2)}% / ${(w.sharp * 100).toFixed(0).padStart(2)}% at ${(w.power * 100).toFixed(0)}% power | dare ${w.dare.toFixed(2)} pays ${w.pays.toFixed(2)}${w.bad.length ? "\n     FAIL " + w.bad.join("\n     FAIL ") : ""}`);
  }
  console.log("par", HOLES.reduce((a, h) => a + h.par, 0));
  // What the page shows, so that drawing it doesn't mean playing it all again.
  const file = new URL("./odds.json", import.meta.url);
  const kept = only.length && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  writeFileSync(file, JSON.stringify({ ...kept, ...all }, (k, v) => (typeof v === "number" ? +v.toFixed(3) : v), 1) + "\n");
  process.exit(Object.values(all).some((w) => w.bad.length) ? 1 : 0);
}
