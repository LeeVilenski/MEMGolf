// What the ace audit does on each hole (it runs in the page).

/**
 * How far out somebody is on their first go at a hole, who's seen what to do but has only their eye to go by:
 * aim (degrees), power (mostly misjudging how far it is, rather than letting go late), and the moment it's
 * struck (seconds). A good player is half as far out. (Guesses, until there are real first putts to go by.)
 */
export const MISS = [2, 0.1, 0.2];
/** And where a jump's pressed (feet along the way: about a tenth of a second at a firm roll). */
export const JUMP_MISS = 0.8;

export function survey({ MISS, JUMP_MISS = 0.4, tips, coarse }) {
  const { store, sim, refs, dist } = window.__memgolf;
  const hole = store.getState().hole;
  // (The game's stood still while this runs, so moments can be told apart.)
  const t0 = refs.physTime;
  let sims = 0;
  // The same luck every time.
  let seed = 7;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const putt = (s) => {
    sims++;
    const a = (s.deg * Math.PI) / 180;
    return sim(Math.sin(a), Math.cos(a), Math.max(0.05, Math.min(1, s.power)), { ...s.opts, lead: Math.max(0, s.t - t0) });
  };
  const whole = dist(hole.tee[0], hole.tee[2]);
  const JUMPS = ["jumpZ", "jumpX"];
  const near = (s, k) => {
    const opts = { ...s.opts };
    for (const j of JUMPS) if (opts[j] !== undefined) opts[j] += gauss() * JUMP_MISS * k;
    return { deg: s.deg + gauss() * MISS[0] * k, power: Math.min(1, s.power + gauss() * MISS[1] * k), t: s.t + gauss() * MISS[2] * k, opts };
  };

  const found = [];
  if (coarse) {
    const powers = [0.3, 0.42, 0.55, 0.7, 0.85, 1];
    for (let k = 0; k < 180 * powers.length; k++) {
      const s = { deg: (k * 2) % 360, power: powers[Math.floor(k / 180)] + (rnd() - 0.5) * 0.12, t: t0 + rnd() * 20, opts: {} };
      s.power = Math.min(1, s.power);
      s.deg += rnd() * 2;
      const r = putt(s);
      if (r.outcome === "holed") found.push({ ...s, how: r.events.filter((e, i, l) => l.indexOf(e) === i).join(" ") });
    }
  }
  // A tip can be a stretch to look in, rather than a spot: { deg: [170, 190], power: [0.5, 1], t: [0, 8], n: 300 }.
  const within = (v) => (Array.isArray(v) ? v[0] + rnd() * (v[1] - v[0]) : v);
  for (const s of tips.filter((s) => s.n)) {
    const got = [];
    for (let i = 0; i < s.n; i++) {
      const opts = Object.fromEntries(Object.entries(s.opts ?? {}).map(([k, v]) => [k, within(v)]));
      const q = { deg: within(s.deg), power: within(s.power), t: within(s.t ?? [0, 12]), opts };
      q.t += Math.max(0, Math.ceil((t0 - q.t) / (s.every ?? 1))) * (s.every ?? 1);
      const r = putt(q);
      if (r.outcome === "holed") got.push({ ...q, how: r.events.filter((e, i, l) => l.indexOf(e) === i).join(" "), tip: got.length < 3 });
    }
    found.push(...got);
  }
  const starts = [...tips.filter((s) => !s.n).map((s) => ({ ...s, t: s.t === undefined ? t0 + 1 : s.t + Math.max(0, Math.ceil((t0 - s.t) / (s.every ?? 1e9))) * (s.every ?? 0), opts: s.opts ?? {}, tip: true })), ...found];
  const ways = [];
  for (const s of starts) {
    if (ways.length >= 7) break;
    if (ways.some((w) => Math.abs(w.deg - s.deg) < 5 && Math.abs(w.power - s.power) < 0.12 && !s.tip)) continue;
    // Home in: to the middle of the ones that dropped.
    let c = { ...s };
    let best = { p: -1 };
    for (const k of [2, 1.5, 1, 1]) {
      const got = [];
      for (let i = 0; i < 24; i++) {
        // (Looked for closer in than it'll be played.)
        const q = near(c, k / 2);
        if (putt(q).outcome === "holed") got.push(q);
      }
      if (got.length >= best.p * 24 && k === 1) best = { p: got.length / 24, c };
      if (!got.length) continue;
      const mean = (f) => got.reduce((n, q) => n + f(q), 0) / got.length;
      c = { deg: mean((q) => q.deg), power: mean((q) => q.power), t: mean((q) => q.t), opts: { ...s.opts } };
      for (const j of JUMPS) if (s.opts?.[j] !== undefined) c.opts[j] = mean((q) => q.opts[j]);
    }
    // (A fluke: nowhere near it does it go in often enough to be worth going on with.)
    if (best.p < 1 / 24 && !s.tip) continue;
    c = best.c ?? c;
    const n = 80;
    let holed = 0;
    let oob = 0;
    const left = [];
    const how = {};
    for (let i = 0; i < n; i++) {
      const r = putt(near(c, 1));
      if (r.outcome === "holed") {
        holed++;
        const e = r.events.filter((e, i, l) => l.indexOf(e) === i).join(" ");
        how[e] = (how[e] ?? 0) + 1;
      } else if (r.outcome === "oob") oob++;
      else left.push(Math.min(2, dist(r.end[0], r.end[2]) / whole) || 0);
    }
    // How much room there is either side with all else right, in steps of 1% and a quarter of a degree (a miss or two in the middle doesn't end it).
    const room = (d, step) => {
      const go = (s) => {
        let last = 0;
        for (let i = 1; i <= 60 && i - last < 3; i++) {
          const q = { ...c, [d]: c[d] + i * step * s };
          if (d === "power" && (q.power > 1 || q.power < 0.05)) break;
          if (putt(q).outcome === "holed") last = i;
        }
        return c[d] + last * step * s;
      };
      return [go(-1), go(1)].map((v) => +v.toFixed(2));
    };
    // And for a good player: half as far out, every time.
    let sharp = 0;
    for (let i = 0; i < n; i++) if (putt(near(c, 0.5)).outcome === "holed") sharp++;
    left.sort((a, b) => a - b);
    ways.push({
      deg: +c.deg.toFixed(1), power: +c.power.toFixed(2), t: +c.t.toFixed(2), opts: c.opts, p: holed / n, sharp: sharp / n,
      powers: room("power", 0.01), line: +(([a, b]) => b - a)(room("deg", 0.25)).toFixed(2),
      // Of the misses: how many were lost, and how much of the way was left for the rest (the middle one).
      lost: holed < n ? +(oob / (n - holed)).toFixed(2) : 0,
      left: left.length ? +left[left.length >> 1].toFixed(2) : null,
      how: Object.entries(how).sort((a, b) => b[1] - a[1])[0]?.[0] ?? s.how ?? "",
    });
  }
  ways.sort((a, b) => b.sharp - a.sharp || b.p - a.p);
  return { id: hole.id, name: hole.name, par: hole.par, hits: found.length, sims, ways };
}
