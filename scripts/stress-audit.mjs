// Stress audit: tries to break the physics, in the real game (in a browser).
//
//   npm run build && npx next start -p 3100 &
//   npm run audit:stress                          (every hole, then the balls)
//   npm run audit:stress -- pub:15,wild-west:4    (just these holes)
//   npm run audit:stress -- balls                 (just the balls)
//
// For every hole:
//   1. Hard putts from the tee, all the way round: the ball must never go right
//      through a wall, post or floor, be shot off at an
//      impossible speed, or end up nowhere.
//   2. Hard and soft putts at everything that moves, from all sides, at
//      different points in its swing: a fast ball must (all but) never go through it.
// And with several balls:
//   3. A ball hit at another, dead on or off to one side, must knock it on.
//   4. In a four-player game, one ball drops while the others are still
//      rolling: it's scored, once, and the game carries on to the next player.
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
const all = [...Object.entries({ pub: 18, "wild-west": 18, haunted: 18, island: 9 }).flatMap(([c, length]) => Array.from({ length }, (_, i) => `${c}:${i + 1}`)), "balls"];
const queue = process.argv[2]?.split(",") ?? all;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = false;

async function open(query) {
  const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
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
  await page.goto(`${base}/?${query}&flyover=0`);
  await page.waitForFunction(() => window.__memgolfGl && window.__memgolf?.refs.ball?.isEnabled() && window.__memgolf.sim, null, { timeout: 40000 });
  await page.waitForTimeout(500);
  return page;
}

function hardPutts() {
  const { store, sim } = window.__memgolf;
  const hole = store.getState().hole;
  const R = 0.074;
  const bad = [];
  /** Went through something when aimed at a moving thing. */
  const rare = [];
  let putts = 0;
  const f = (p) => p.map((v) => v.toFixed(2)).join(", ");
  const putt = (what, from, angle, power, lead) => {
    const r = sim(Math.sin(angle), Math.cos(angle), power, { from, lead, crossed: true });
    putts++;
    const shot = `${what} from (${f(from)}) at ${Math.round((angle * 180) / Math.PI)}°, ${Math.round(power * 100)}%, ${lead.toFixed(2)} s`;
    if (!r.end.every(Number.isFinite)) bad.push(`${shot}: ended up nowhere`);
    // (Shot off at an impossible speed, though a mine shaft or a cart may set it down somewhere else.)
    if (r.topSpeed > 60) bad.push(`${shot}: reached ${r.topSpeed.toFixed(0)} units/s`);
    for (const c of r.crossed) {
      // (A slow ball may be run over by something moving: the rules knock it clear.)
      if (c.moving && c.speed < 8) continue;
      (what === "tee" ? bad : rare).push(`${shot}: went through ${c.moving ? "something moving" : "something solid"} at (${f(c.at)}), out at (${f(c.out)}), ${c.speed.toFixed(1)} units/s`);
      break;
    }
  };

  const tee = [hole.tee[0], hole.tee[1] + R, hole.tee[2]];
  for (let k = 0; k < 48; k++) for (const power of [0.8, 1]) putt("tee", tee, (k * Math.PI) / 24, power, (k % 8) * 0.37);

  for (const p of hole.pieces) {
    if (p.kind !== "mover" && p.kind !== "door" && p.kind !== "spinner") continue;
    const a = p.kind === "door" ? p.hinge : (p.from ?? p.at);
    if (!a) {
      bad.push(`don't know where a ${p.kind} is: teach this audit`);
      continue;
    }
    const b = p.kind === "door" ? [a[0] + p.closedDir[0] * p.length, a[1], a[2] + p.closedDir[1] * p.length] : (p.to ?? a);
    const mid = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2];
    for (let k = 0; k < 8; k++)
      for (const power of [0.5, 1]) {
        const angle = (k * Math.PI) / 4;
        putt(p.kind, [mid[0] - Math.sin(angle) * 1.4, mid[1] + R, mid[2] - Math.cos(angle) * 1.4], angle, power, (k * (p.period ?? 4)) / 8);
      }
  }
  // Clipped or squeezed by something moving at just the wrong moment, a ball
  // can (about one putt in 4000) still slip through. More than a couple is a bug.
  if (rare.length > 2) bad.push(...rare.splice(0));
  return { name: hole.name, putts, bad, rare };
}

function knocks() {
  const { store, sim } = window.__memgolf;
  const { tee } = store.getState().hole;
  const y = tee[1] + 0.074;
  const bad = [];
  let putts = 0;
  for (const gap of [0.4, 1.2, 2.03])
    for (const power of [0.25, 0.5, 0.75, 1])
      // How far off dead centre, as a share of the two balls' width.
      for (const off of [-0.8, -0.4, 0, 0.4, 0.8]) {
        const at = [tee[0] + off * 0.144, y, tee[2] - gap];
        const r = sim(0, -1, power, { from: [tee[0], y, tee[2]], others: [at] });
        const [o] = r.others;
        putts++;
        if (!o.every(Number.isFinite) || Math.hypot(o[0] - at[0], o[2] - at[2]) < 0.05) bad.push(`${gap} away, ${off} off centre, ${Math.round(power * 100)}%: the other ball never moved`);
      }
  return { putts, bad };
}

/** Player 1 rolls one in while the rest are sent rolling elsewhere. */
async function dropWhileRolling() {
  const { store, refs } = window.__memgolf;
  const frame = () => new Promise((r) => setTimeout(r, 50));
  const until = async (ok, ms) => {
    for (const end = performance.now() + ms; performance.now() < end; await frame()) if (ok()) return true;
    return false;
  };
  const s0 = store.getState();
  const [cx, cy, cz] = s0.hole.cup;
  const bad = [];
  // Everybody's ball is out on the course.
  store.setState({ balls: s0.balls.map((b) => ({ ...b, teed: true, strokes: 1 })) });
  await frame();
  for (const rt of refs.balls.values()) rt.body.setEnabled(true);
  const me = s0.current;
  let k = 0;
  for (const [p, rt] of refs.balls) {
    const at = p === me ? [cx, cz + 0.8] : [cx - 1 + k++, cz + 4];
    rt.body.setTranslation({ x: at[0], y: cy + 0.075, z: at[1] }, true);
    rt.pv = rt.pp = null;
  }
  await frame();
  for (const [p, rt] of refs.balls)
    if (p !== me) {
      rt.body.setLinvel({ x: 0, y: 0, z: 6 }, true);
      rt.moving = true;
      rt.rollTime = rt.restTimer = 0;
    }
  refs.shoot(0, -1, 0.22);
  if (!(await until(() => store.getState().balls[me].holed, 6000))) return ["the putt never dropped"];
  if (![...refs.balls].some(([p, rt]) => p !== me && rt.moving)) bad.push("the other balls had already stopped: nothing was tested");
  if (store.getState().phase !== "rolling") bad.push("the turn ended with balls still rolling");
  if (!(await until(() => store.getState().current !== me, 20000))) bad.push("the turn never passed on");
  const s = store.getState();
  if (s.scores[me][s.holeIndex] !== 2) bad.push(`scored ${s.scores[me][s.holeIndex]}, not 2`);
  if (s.balls.filter((b) => b.holed).length !== 1) bad.push(`${s.balls.filter((b) => b.holed).length} balls down, not 1`);
  if (s.phase === "holeDone") bad.push("the hole ended early");
  for (const [p, rt] of refs.balls) {
    const q = rt.body.translation();
    if (p !== me && !s.balls[p].holed && !(rt.body.isEnabled() && [q.x, q.y, q.z].every(Number.isFinite))) bad.push(`player ${p + 1}'s ball went missing`);
  }
  return bad;
}

const report = (title, bad) => {
  if (bad.length) failed = true;
  console.log(`${bad.length ? " FAIL " : "  ok  "} ${title}${bad.length ? `: ${bad.length} problems` : ""}`);
  for (const b of bad.slice(0, 8)) console.log(`         ${b}`);
  if (bad.length > 8) console.log(`         ...and ${bad.length - 8} more`);
};

async function audit(id) {
  let page;
  try {
    if (id === "balls") {
      page = await open("course=wild-west&hole=2&players=4");
      const r = await page.evaluate(knocks);
      report(`balls: ${r.putts} knocks`, r.bad);
      report("balls: one drops while the others roll", await page.evaluate(dropWhileRolling));
    } else {
      const [course, n] = id.split(":");
      page = await open(`course=${course}&hole=${n}`);
      const r = await page.evaluate(hardPutts);
      report(`${id} ${r.name}: ${r.putts} hard putts`, r.bad);
      for (const n of r.rare) console.log(`         (rare) ${n}`);
    }
  } catch (e) {
    report(`${id} could not be tested`, [String(e.message).split("\n")[0]]);
  }
  await page?.close();
}
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, cpus().length)) }, async () => {
    for (let id; (id = queue.shift()); ) await audit(id);
  }),
);
await browser.close();
console.log(failed ? "\nSomething to look at." : "\nNothing broke.");
process.exitCode = failed ? 1 : 0;
