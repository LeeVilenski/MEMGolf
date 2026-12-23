// Shot audit: plays test putts on the real holes, in the real game's physics
// (in a browser, with the CPU players' practice simulator).
//
//   npm run build && npx next start -p 3100 &
//   npm run audit:shots                    (every check)
//   npm run audit:shots -- pub:7,pub:9     (just these holes)
//
// For every hole: can it be finished, tee to cup, in a sensible number of putts?
// On the pool and snooker tables: does a ball rolled at each pocket, at a range
// of angles and speeds, drop? And hole 9's crate jump: how accurate must it be,
// and does the ball return always deliver?
// Exits with 1 if anything fails.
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
const all = Object.entries({ pub: 18, "wild-west": 18, haunted: 18, island: 3 }).flatMap(([c, length]) => Array.from({ length }, (_, i) => `${c}:${i + 1}`));
const queue = process.argv[2]?.split(",") ?? all;
/** Milliseconds to look for each putt. */
const THINK = 2500;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const lines = new Map();
let failed = false;

async function audit(id) {
  const [course, n] = id.split(":");
  const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
  const out = [];
  const say = (ok, text) => {
    if (!ok) failed = true;
    out.push(`${ok ? "  ok  " : " FAIL "} ${text}`);
  };
  try {
    // Nobody's watching: don't draw, from the very first frame (drawing in software
    // while the big rooms load can take longer than the wait for them).
    await page.addInitScript(() => {
      let made;
      Object.defineProperty(window, "__memgolfGl", {
        configurable: true,
        get: () => made,
        set: (m) => {
          m.gl.render = () => {};
          made = m;
        },
      });
    });
    await page.goto(`${base}/?course=${course}&hole=${n}&flyover=0`);
    await page.waitForFunction(() => window.__memgolfGl && window.__memgolf?.refs.ball?.isEnabled() && window.__memgolf.plan, null, { timeout: 40000 });
    await page.waitForTimeout(500);
    const played = await page.evaluate(async (think) => {
      const { store, plan, refs } = window.__memgolf;
      const hole = store.getState().hole;
      const t = refs.ball.translation();
      let at = [t.x, t.y, t.z];
      const putts = [];
      for (let i = 0; i < hole.par + 5; i++) {
        const b = plan(at, think);
        if (!b) return { name: hole.name, par: hole.par, putts, holed: false };
        putts.push(b.outcome);
        if (b.outcome === "holed") return { name: hole.name, par: hole.par, putts, holed: true };
        if (b.outcome === "rest") at = b.end;
        await new Promise((r) => setTimeout(r, 30));
      }
      return { name: hole.name, par: hole.par, putts, holed: false };
    }, THINK);
    say(played.holed, `${played.name}: ${played.holed ? `holed in ${played.putts.length}` : `not finished (${played.putts.join(", ")})`} (par ${played.par})`);

    // The tables: roll balls at every pocket.
    const pockets = await page.evaluate(() => {
      const { store, sim } = window.__memgolf;
      const hole = store.getState().hole;
      const table = hole.pieces.find((p) => p.kind === "realtable");
      if (!table) return [];
      const holes = hole.pieces.filter((p) => p.kind === "pocket" && Math.hypot(p.at[0] - hole.cup[0], p.at[2] - hole.cup[2]) > 0.5);
      const balls = hole.pieces.filter((p) => p.kind === "poolball");
      const halfZ = Math.max(...holes.map((p) => Math.abs(p.at[2] - table.at[2])));
      return holes.map((p) => {
        const [px, , pz] = p.at;
        const dx = px - table.at[0];
        const dz = pz - table.at[2];
        const middle = Math.abs(dz) < halfZ * 0.5;
        // Into the pocket: straight across for a middle one, along the diagonal for a corner.
        const into = middle ? Math.atan2(Math.sign(dx), 0) : Math.atan2(Math.sign(dx), Math.sign(dz));
        const shots = [];
        for (const deg of [-20, -10, 0, 10, 20])
          for (const power of [0.17, 0.25, 0.4, 0.6]) {
            const a = into + (deg * Math.PI) / 180;
            const from = [px - Math.sin(a) * 1.5, table.at[1] + 0.074, pz - Math.cos(a) * 1.5];
            // (Not with a pool ball in the way.)
            const blocked = balls.some((b) => {
              const t = Math.max(0, Math.min(1.5, (b.at[0] - from[0]) * Math.sin(a) + (b.at[2] - from[2]) * Math.cos(a)));
              return Math.hypot(from[0] + Math.sin(a) * t - b.at[0], from[2] + Math.cos(a) * t - b.at[2]) < b.radius + 0.1;
            });
            if (blocked) continue;
            const r = sim(Math.sin(a), Math.cos(a), power, { from });
            shots.push({ deg, power, ok: r.events.includes("pocket") || r.events.includes("chute"), chute: r.events.includes("chute"), outcome: r.outcome, end: r.end.map((v) => +v.toFixed(2)) });
          }
        return { where: `${middle ? "middle" : dz < 0 ? "far" : "near"} ${dx < 0 ? "left" : "right"}`, open: !!p.open, shots };
      });
    });
    for (const p of pockets) {
      if (!p.shots.length) continue;
      // Dead straight at it, it has to drop at any speed. From the side, hard ones may rattle out.
      const missed = p.shots.filter((s) => s.deg === 0 && !s.ok);
      const got = p.shots.filter((s) => s.ok).length;
      say(!missed.length, `${p.where} pocket: ${got} of ${p.shots.length} dropped${missed.length ? `, straight ones missed: ${JSON.stringify(missed)}` : ""}`);
      const lost = p.shots.filter((s) => s.chute && s.outcome !== "holed");
      if (p.open) say(!lost.length, `${p.where} pocket's ball return: ${p.shots.filter((s) => s.chute).length - lost.length} of ${p.shots.filter((s) => s.chute).length} came out into the cup`);
    }

    // Hole 9's crate jump: how much of the aim and power works?
    if (id === "pub:9") {
      const jump = await page.evaluate(() => {
        const { store, sim } = window.__memgolf;
        const hole = store.getState().hole;
        const pad = hole.pieces.find((p) => p.kind === "jumppad").at;
        const line = Math.atan2(pad[0] - hole.tee[0], pad[2] - hole.tee[2]);
        const from = [hole.tee[0], hole.tee[1] + 0.074, hole.tee[2]];
        const rows = [];
        for (let power = 0.65; power <= 1.001; power += 0.05) {
          let row = "";
          for (let deg = -3; deg <= 3.01; deg += 0.5) {
            const a = line + (deg * Math.PI) / 180;
            const r = sim(Math.sin(a), Math.cos(a), power, { from, trace: true });
            // Practice putts end after 8 seconds: still rolling then is fine, jittering on one spot isn't.
            const last = r.trace.slice(-120);
            const stuck = r.outcome === "timeout" && last.every((q) => Math.hypot(q[0] - r.end[0], q[2] - r.end[2]) < 0.15);
            row += r.outcome === "holed" ? "O" : stuck ? "!" : r.events.includes("pad") ? "t" : ".";
          }
          rows.push(`${Math.round(power * 100)}%`.padStart(5) + "  " + row);
        }
        return rows;
      });
      const all = jump.join("");
      say(all.includes("O"), `crate jump, aim -3 to +3 degrees by power (O holed, t jumped but missed, . missed the crate, ! stuck):`);
      out.push(...jump.map((r) => `         ${r}`));
      say(!all.includes("!"), "nothing gets stuck under the table");
    }
  } catch (e) {
    say(false, `could not be tested: ${String(e.message).split("\n")[0]}`);
  }
  await page.close();
  lines.set(id, out);
  console.log(`${id}\n${out.join("\n")}`);
}
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, cpus().length)) }, async () => {
    for (let id; (id = queue.shift()); ) await audit(id);
  }),
);
await browser.close();
console.log(failed ? "\nSomething to look at." : "\nEvery hole can be finished, and every pocket works.");
process.exitCode = failed ? 1 : 0;
