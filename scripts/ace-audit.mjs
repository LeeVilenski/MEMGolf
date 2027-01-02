// Ace audit: how often would somebody get a hole-in-one on their first go at
// each hole, if they'd seen what to do but had only their eye to go by?
//
// What to aim for: about 1 in 8 to 1 in 4 (and twice that for a good player),
// with 15 to 20 points of power to play with, or 10 if that's too easy. Line and
// timing can both be tested, as long as it can be seen coming: things that move
// together keep to one beat.
//
//   npm run build && npx next start -p 3100 &
//   npm run audit:aces                       (every hole)
//   npm run audit:aces -- pub:7,pub:9        (just these holes)
//   npm run audit:aces -- part=2/5           (the second fifth of them)
//
// Looks all the way round the tee, at every power and moment, for putts that go
// in; homes in on the best place to aim for each way of doing it; then plays that
// putt over and over with a first-timer's mis-hits (MISS in ace-odds.mjs). For each: how
// often it drops, and what the misses cost (out of bounds, or how much of the
// way to the cup is still left).
//
// OUT=file adds the results to a file, a line of JSON each. TIPS=file gives it
// places to start looking, for aces too small to find by luck:
// {"pub:9": [{"deg": 12, "power": 0.8, "t": 3.5, "opts": {"jumpZ": -4}}]}
import { appendFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { cpus } from "node:os";
import { JUMP_MISS, MISS, survey } from "./ace-odds.mjs";
import { TIPS } from "./ace-tips.mjs";
import { holesToPlay } from "./hole-list.mjs";
import { openHole } from "./open-hole.mjs";
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require(`${execSync("npm root -g").toString().trim()}/playwright`));
}
const base = process.env.URL ?? "http://localhost:3100";
const queue = holesToPlay(process.argv[2]);
const tips = process.env.TIPS ? JSON.parse(readFileSync(process.env.TIPS, "utf8")) : TIPS;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

async function audit(id) {
  const [course, n] = id.split(":");
  let page;
  try {
    page = await openHole(browser, `${base}/?course=${course}&hole=${n}&flyover=0`, "sim");
    await page.waitForTimeout(500);
    // (A ghost is a ball the whole game knows about, so it's made one first, and given a moment to go through walls.)
    if (tips[id]?.some((s) => s.opts?.ghost)) {
      await page.evaluate(() => {
        const { store } = window.__memgolf;
        store.setState((g) => ({ effects: g.effects.map((e, i) => (i === g.current ? { ...e, ghost: true } : e)) }));
      });
      await page.waitForTimeout(500);
    }
    const r = await page.evaluate(survey, { MISS, JUMP_MISS, tips: tips[id] ?? [], coarse: !process.env.TIPS_ONLY });
    if (process.env.OUT) appendFileSync(process.env.OUT, JSON.stringify({ hole: id, ...r }) + "\n");
    console.log(`${id} ${r.name} (par ${r.par})${r.ways.length ? "" : ": none found by luck"}`);
    for (const w of r.ways) console.log(`    ${String(Math.round(w.p * 100)).padStart(3)}% (good player ${Math.round(w.sharp * 100)}%)  aim ${w.deg} (${w.line} deg of room), ${Math.round(w.power * 100)}% (${w.powers.map((p) => Math.round(p * 100)).join("-")}), at ${w.t} s  ${w.how || "(rolled in)"}  misses: ${Math.round(w.lost * 100)}% lost${w.left === null ? "" : `, the rest with ${Math.round(w.left * 100)}% of the way to go`}`);
  } catch (e) {
    console.log(`${id} could not be tested: ${String(e.message).split("\n")[0]}`);
    process.exitCode = 1;
  }
  await page?.close();
}
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, cpus().length)) }, async () => {
    for (let id; (id = queue.shift()); ) await audit(id);
  }),
);
await browser.close();
