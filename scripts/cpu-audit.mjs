// CPU audit: what each level of computer player scores, playing alone and
// without power-ups, hole by hole in the real physics.
//
//   npm run build && npx next start -p 3100 &
//   npm run audit:cpu                              (every course, 3 rounds a level)
//   npm run audit:cpu -- haunted 10                (one course, 10 rounds)
//   npm run audit:cpu -- haunted:4,haunted:9 5     (just these holes)
//
// To try other settings: LEVELS='{"new hard":["hard",0.03,0.06,0.5]}' gives a name,
// the level it plays like, how badly it mis-hits (aim, power) and how often it
// spots a long hole-out (NOISE and SPOTS in src/game/ai/planner.ts).
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { cpus } from "node:os";
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require(`${execSync("npm root -g").toString().trim()}/playwright`));
}
const base = process.env.URL ?? "http://localhost:3100";
const courses = { pub: 18, "wild-west": 18, haunted: 18, island: 3 };
const only = process.argv[2] && process.argv[2] !== "all" ? process.argv[2].split(",") : Object.keys(courses);
const rounds = Number(process.argv[3] ?? 3);
const levels = process.env.LEVELS ? JSON.parse(process.env.LEVELS) : { easy: ["easy"], medium: ["medium"], hard: ["hard"] };
const queue = only.flatMap((id) => {
  const [c, n] = id.split(":");
  return n ? [[c, Number(n)]] : Array.from({ length: courses[c] }, (_, i) => [c, i + 1]);
});
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const rows = [];

async function audit([course, n]) {
  const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
  try {
    await page.goto(`${base}/?course=${course}&hole=${n}&flyover=0`);
    await page.waitForFunction(() => window.__memgolfGl && window.__memgolf?.refs.ball?.isEnabled() && window.__memgolf.cpuPutt, null, { timeout: 60000 });
    await page.evaluate(() => void (window.__memgolfGl.gl.render = () => {}));
    await page.waitForTimeout(500);
    const row = await page.evaluate(
      async ({ levels, rounds }) => {
        const { store, refs, cpuPutt, levels: { noise, spots } } = window.__memgolf;
        const hole = store.getState().hole;
        const t = refs.ball.translation();
        const tee = [t.x, t.y, t.z];
        const limit = Math.max(10, hole.par + 5);
        const scores = {};
        for (const [name, [level, aim, power, spot]] of Object.entries(levels)) {
          const was = [noise[level], spots[level]];
          if (aim !== undefined) noise[level] = [aim, power];
          if (spot !== undefined) spots[level] = spot;
          scores[name] = [];
          for (let r = 0; r < rounds; r++) {
            let at = tee;
            let strokes = 0;
            while (strokes < limit) {
              // (Lets the moving things move on, too.)
              await new Promise((f) => setTimeout(f, 200 + Math.random() * 300));
              const o = cpuPutt(at, level, strokes);
              strokes++;
              if (!o || o.outcome === "holed") break;
              if (o.outcome === "oob") strokes++;
              else at = o.end;
            }
            scores[name].push(Math.min(limit, strokes));
          }
          [noise[level], spots[level]] = was;
        }
        return { name: hole.name, par: hole.par, scores };
      },
      { levels, rounds },
    );
    rows.push({ course, n, ...row });
    console.log(`${course}:${n} ${row.name} (par ${row.par})  ${Object.entries(row.scores).map(([l, s]) => `${l} ${s.join(" ")}`).join("  |  ")}`);
  } catch (e) {
    console.log(`${course}:${n} could not be played: ${String(e.message).split("\n")[0]}`);
    process.exitCode = 1;
  }
  await page.close();
}
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, cpus().length)) }, async () => {
    for (let id; (id = queue.shift()); ) await audit(id);
  }),
);
await browser.close();
for (const c of new Set(only.map((id) => id.split(":")[0]))) {
  const played = rows.filter((r) => r.course === c);
  const par = played.reduce((a, r) => a + r.par, 0);
  console.log(`\n${c}: par ${par} over ${played.length} holes`);
  for (const l of Object.keys(levels)) {
    const all = played.flatMap((r) => r.scores[l].map((s) => ({ s, par: r.par })));
    if (!all.length) continue;
    const mean = all.reduce((a, x) => a + x.s, 0) / rounds;
    const share = (f) => `${Math.round((100 * all.filter(f).length) / all.length)}%`;
    console.log(`  ${l.padEnd(10)} ${mean.toFixed(1)} (${(mean - par).toFixed(1)})  aces ${share((x) => x.s === 1)}  over par ${share((x) => x.s > x.par)}`);
  }
}
