// Is the game all there with no connection? Opens it once, takes the network
// away, and opens it again: npm run audit:offline, against a build on port 3100.
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://localhost:3100";
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 844, height: 390 } });

const first = await context.newPage();
await first.goto(base);
const ready = await first.evaluate(() =>
  Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 30000))]),
);
check(ready, "a copy is kept after one visit");

// Can Chrome install it? (An automated browser always counts as private browsing.)
const cdp = await context.newCDPSession(first);
const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
const wrong = installabilityErrors.map((e) => e.errorId).filter((e) => e !== "in-incognito");
check(!wrong.length, `it can be installed ${wrong.join(", ")}`);
const { icons } = await first.evaluate(() => fetch("/manifest.webmanifest").then((r) => r.json()));
for (const { src } of [...icons, { src: "/apple-touch-icon.png" }]) check((await context.request.get(base + src)).ok(), `icon ${src}`);

// Everything the page has used is there.
const missing = await first.evaluate(async () => {
  const cache = await caches.open("memgolf-v1");
  const kept = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const loaded = performance.getEntriesByType("resource").map((r) => new URL(r.name).pathname);
  return loaded.filter((p) => p.startsWith("/_next/static/") && !kept.has(p));
});
check(!missing.length, `every file it loaded is kept ${missing.join(", ")}`);
await first.close();

await context.setOffline(true);
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
await page.goto(base);
check(await page.waitForSelector(".mgrid", { timeout: 40000 }).then(() => true, () => false), "the menu opens offline");
await page.goto(`${base}/?course=pub&hole=7&flyover=0`);
check(
  await page.waitForFunction(() => window.__memgolf?.refs.ball?.isEnabled(), null, { timeout: 60000 }).then(() => true, () => false),
  "a hole can be played offline",
);
check(!errors.length, `no errors offline ${errors.join("; ")}`);

await browser.close();
if (failures.length) process.exit(1);
