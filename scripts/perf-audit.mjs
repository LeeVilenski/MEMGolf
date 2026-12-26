// Performance audit: what each hole costs to draw, and where the CPU time goes.
//
//   npm run build && npx next start -p 3100 &
//   node scripts/perf-audit.mjs [course] [holes, e.g. 1,5,9] [--profile]
//
// Needs Playwright with a Chromium. Counts (draw calls, triangles, meshes,
// lights) are taken at full quality, held there: left alone, the game would drop
// it on a slow machine and draw its shadows less often, and the counts with it.
// The milliseconds are JavaScript only, on this machine, so compare them before
// and after a change rather than reading them as a frame rate.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require(`${execSync("npm root -g").toString().trim()}/playwright`));
}
const [course = "pub", list = "1,5,9"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const profile = process.argv.includes("--profile");
const base = process.env.URL ?? "http://localhost:3100";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const n of list.split(",")) {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 0.5 });
  await page.addInitScript(() => (window.__quality = 0));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${base}/?course=${course}&hole=${n}&flyover=0`);
  try {
    await page.waitForFunction(() => window.__memgolfGl && window.__memgolf?.refs.ball, null, { timeout: 15000 });
  } catch {
    console.log(`${course} ${n} did not start:`, errors.slice(0, 3).join(" | "));
    process.exitCode = 1;
    await page.close();
    continue;
  }
  await page.waitForTimeout(5000);
  const s = await page.evaluate(async () => {
    const { gl, scene } = window.__memgolfGl;
    let meshes = 0, points = 0, casters = 0;
    const mats = new Set();
    scene.traverseVisible((o) => {
      if (o.isPointLight || o.isSpotLight) points++;
      if (o.isMesh) {
        meshes++;
        if (o.castShadow) casters++;
        for (const m of [o.material].flat()) mats.add(m.uuid);
      }
    });
    gl.info.autoReset = false;
    gl.info.reset();
    const f0 = gl.info.render.frame;
    // (An even number of frames: the shadows are drawn on every other one.)
    await new Promise((r) => { const f = () => (gl.info.render.frame - f0 >= 20 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    const frames = gl.info.render.frame - f0 || 1;
    const out = { calls: Math.round(gl.info.render.calls / frames), tris: Math.round(gl.info.render.triangles / frames), meshes, casters, points, materials: mats.size, programs: gl.info.programs.length };
    gl.info.autoReset = true;
    return out;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.start");
  const f0 = await page.evaluate(() => window.__memgolfGl.gl.info.render.frame);
  await page.waitForTimeout(5000);
  const f1 = await page.evaluate(() => window.__memgolfGl.gl.info.render.frame);
  const { profile: p } = await cdp.send("Profiler.stop");
  const dt = p.timeDeltas, byId = new Map(p.nodes.map((x) => [x.id, x]));
  const self = new Map();
  let busy = 0;
  p.samples.forEach((id, i) => {
    const name = byId.get(id).callFrame.functionName || "(anonymous)";
    if (["(idle)", "(program)", "(root)"].includes(name)) return;
    busy += dt[i];
    self.set(id, (self.get(id) ?? 0) + dt[i]);
  });
  console.log(`${course} ${n}`.padEnd(8), JSON.stringify(s), `js ${(busy / 1000 / (f1 - f0)).toFixed(1)} ms/frame over ${f1 - f0} frames`, errors.length ? `ERRORS ${errors.slice(0, 3).join(" | ")}` : "");
  if (profile) {
    const total = new Map();
    const walk = (id, seen) => {
      const node = byId.get(id);
      let t = self.get(id) ?? 0;
      const nm = `${node.callFrame.functionName || "?"}:${node.callFrame.lineNumber}:${node.callFrame.columnNumber}`;
      const inner = seen.has(nm) ? seen : new Set([...seen, nm]);
      for (const c of node.children ?? []) t += walk(c, inner);
      if (!seen.has(nm)) total.set(nm, (total.get(nm) ?? 0) + t);
      return t;
    };
    walk(p.nodes[0].id, new Set());
    console.log([...total].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `   ${(v / 1000 / (f1 - f0)).toFixed(2)} ms  ${k}`).join("\n"));
  }
  await page.close();
}
await browser.close();
