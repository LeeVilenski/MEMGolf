// Online audit: a real game between three browsers, joined up over WebRTC.
//
//   npx --yes peer@1.0.2 --port 9100 --host 127.0.0.1 &
//   NEXT_PUBLIC_PEER_SERVER=http://localhost:9100 npm run build && npx next start -p 3100 &
//   npm run audit:online
//
// (The finding-each-other server is built in, so it has to be the test one.)
//
// Hosts a game, joins it twice, and checks that everybody sees the same
// thing: shots, turns, scores, the next hole. Then somebody loses touch and
// comes back, somebody leaves for good, and the host ends it.
// Exits with 1 if anything's wrong.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  ({ chromium } = require(`${execSync("npm root -g").toString().trim()}/playwright`));
}
const base = process.env.URL ?? "http://localhost:3100";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=WebRtcHideLocalIpsWithMdns"] });
let failed = false;
const check = (ok, what, more = "") => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` ${more}`}`);
  if (!ok) failed = true;
};

const errors = [];
async function open(name, query = "") {
  const context = await browser.newContext({ viewport: { width: 480, height: 270 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(`${base}/?flyover=0${query}`);
  await page.waitForFunction(() => window.__memgolfGl && window.__memgolf);
  // Nobody's watching: don't draw.
  await page.evaluate(() => void (window.__memgolfGl.gl.render = () => {}));
  return page;
}

/** Everything that should be the same for everybody. */
const seen = (page) =>
  page.evaluate(() => {
    const s = window.__memgolf.store.getState();
    const balls = [];
    for (const [p, r] of window.__memgolf.refs.balls) if (r.body?.isEnabled()) balls.push([p, r.body.translation().x, r.body.translation().y, r.body.translation().z]);
    return {
      balls: balls.sort((a, b) => a[0] - b[0]),
      time: window.__memgolf.refs.physTime,
      same: {
        course: s.courseId, hole: s.hole.id, phase: s.phase, current: s.current, turn: s.turnId, scores: s.scores, inventory: s.inventory, effects: s.effects,
        strokes: s.balls.map((b) => [b.strokes, b.holed, b.pickedUp, b.teed, b.lifted]), names: s.players.map((p) => p.name + (p.gone ? " (gone)" : "")),
        crates: s.crates.map((c) => c.available),
      },
    };
  });
/** Do these pages agree (within a few seconds)? */
async function agree(what, pages) {
  let why = "";
  for (let i = 0; i < 40; i++) {
    const all = await Promise.all(pages.map(seen));
    why = "";
    for (const one of all.slice(1)) {
      if (JSON.stringify(one.same) !== JSON.stringify(all[0].same)) why = `\n  ${JSON.stringify(all[0].same)}\n  ${JSON.stringify(one.same)}`;
      else if (one.balls.length !== all[0].balls.length || one.balls.some((b, k) => Math.hypot(b[1] - all[0].balls[k][1], b[2] - all[0].balls[k][2], b[3] - all[0].balls[k][3]) > 0.03)) why = `\n  ${JSON.stringify(all[0].balls)}\n  ${JSON.stringify(one.balls)}`;
      else if (Math.abs(one.time - all[0].time) > 0.8) why = `clocks: ${all.map((a) => a.time.toFixed(2))}`;
    }
    if (!why) break;
    await pages[0].waitForTimeout(250);
  }
  check(!why, what, why);
}
const state = (page, f) => page.evaluate(`(${f})(window.__memgolf.store.getState(), window.__memgolf.refs)`);
const until = (page, f, ms = 30000) => page.waitForFunction(`(${f})(window.__memgolf.store.getState(), window.__memgolf.refs)`, null, { timeout: ms });

/** Whoever's turn it is putts, and everybody waits for the next turn. */
async function putt(pages, dx, dz, power) {
  const who = await state(pages[0], "(s) => s.current");
  const page = pages.find((p) => p.seat === who);
  await until(page, `(s, r) => s.phase === "ready" && s.current === ${who} && r.ball?.isEnabled() && Math.abs(r.ball.linvel().y) < 0.05`);
  const turn = await state(page, "(s) => s.turnId");
  await page.evaluate(([x, z, p]) => window.__memgolf.refs.shoot(x, z, p), [dx, dz, power]);
  return { who, turn, page };
}
const nextTurn = (page, turn) => until(page, `(s) => (s.turnId > ${turn} && s.phase === "ready") || s.phase === "holeDone"`, 45000);
/** Put whoever's turn it is right by the cup, and tap it in. */
async function tapIn(pages) {
  const who = await state(pages[0], "(s) => s.current");
  const page = pages.find((p) => p.seat === who);
  await until(page, `(s, r) => s.phase === "ready" && r.ball?.isEnabled()`);
  await page.evaluate(() => {
    const { refs, store } = window.__memgolf;
    const [x, y, z] = store.getState().hole.cup;
    refs.ball.setTranslation({ x, y: y + 0.09, z: z + 0.5 }, true);
    refs.ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
  });
  await page.waitForTimeout(150);
  const turn = await state(page, "(s) => s.turnId");
  await page.evaluate(() => window.__memgolf.refs.shoot(0, -1, 0.14));
  return { who, turn, page };
}

try {
  // ---- getting together
  const host = await open("host");
  await host.getByRole("button", { name: /Online/ }).click();
  await host.getByLabel("Your name").fill("Ann");
  await host.getByRole("button", { name: "Host a game" }).click();
  const code = (await host.locator(".online-code").textContent({ timeout: 20000 })).trim();
  check(/^[A-Z]{4}$/.test(code), `hosting: the code's ${code}`);
  const [bob, cat] = await Promise.all([open("bob", `&join=${code}`), open("cat")]);
  await bob.getByLabel("Your name").fill("Bob");
  await bob.getByRole("button", { name: "Join", exact: true }).click();
  await host.getByText("Bob").waitFor({ timeout: 20000 });
  await cat.getByRole("button", { name: /Online/ }).click();
  await cat.getByLabel("Your name").fill("Bob"); // (the same name: told apart)
  await cat.getByLabel("Game code").fill(code.toLowerCase());
  await cat.getByRole("button", { name: "Join", exact: true }).click();
  await host.getByText("Bob 2").waitFor({ timeout: 20000 });
  check(true, "two join, by link and by code");
  await host.getByRole("radio", { name: "Pick my own" }).click();
  await cat.getByText("Still being picked").waitFor();
  await host.getByRole("button", { name: /Barrel Run/ }).click();
  await host.getByRole("radio", { name: "The Pub" }).click();
  await host.getByRole("button", { name: /The Settle/ }).click();
  await cat.getByText("Mixed round · 2 holes").waitFor();
  check(true, "everybody's told which holes are picked");
  await host.getByRole("radio", { name: "Full course" }).click();
  await host.getByRole("radio", { name: "The Pub" }).click();
  await cat.getByText("The Pub · 18 holes").waitFor();
  await host.getByRole("button", { name: "Tee off" }).click();
  host.seat = 0;
  bob.seat = 1;
  cat.seat = 2;
  let all = [host, bob, cat];
  await Promise.all(all.map((p) => until(p, `(s, r) => s.phase === "ready" && r.balls.size === 3`)));
  await until(host, "(s, r) => r.ball?.isEnabled()");
  await agree("everybody's on the first tee", all);

  // ---- a turn each, watched by the others
  for (let i = 0; i < 3; i++) {
    const aim = await state(host, "(s) => { const [x, , z] = s.hole.tee; const [cx, , cz] = s.hole.cup; const l = Math.hypot(cx - x, cz - z); return [(cx - x) / l, (cz - z) / l]; }");
    const { who, turn, page } = await putt(all, aim[0], aim[1], 0.35 + i * 0.05);
    const other = all.find((p) => p !== page);
    // Halfway through: it's on the move for somebody watching too.
    const path = await other.evaluate(
      (p) =>
        new Promise((done) => {
          const at = [];
          const t0 = performance.now();
          const step = () => {
            const b = window.__memgolf.refs.balls.get(p).body;
            if (b.isEnabled()) at.push([b.translation().x, b.translation().z]);
            if (performance.now() - t0 < 1500) requestAnimationFrame(step);
            else done(at);
          };
          step();
        }),
      who,
    );
    const stops = new Set(path.map(([x, z]) => `${x.toFixed(2)},${z.toFixed(2)}`)).size;
    check(stops > 8, `player ${who + 1}'s putt rolls for the others (${stops} places seen)`);
    check(await other.evaluate(() => document.querySelector(".dial").disabled), "and they can't putt meanwhile");
    await Promise.all(all.map((p) => nextTurn(p, turn)));
    await agree("and it ends up in the same place for everybody", all);
  }

  // ---- power-ups: Bob freezes whoever's next
  let who = await state(host, "(s) => s.current");
  let page = all[who];
  await page.evaluate((me) => window.__memgolf.store.setState((s) => ({ inventory: s.inventory.map((r, p) => (p === me ? ["freeze", "spring"] : r)) })), who);
  await agree("what somebody's carrying is seen by all", all);
  await page.evaluate((t) => window.__memgolf.store.getState().usePowerUp(0, t), (who + 1) % 3);
  await agree("and so is using it", all);
  check(await state(all[(who + 2) % 3], `(s) => s.effects[${(who + 1) % 3}].frozen`), "the next player's frozen");

  // ---- glue: there for everybody, and gone when its owner's turn comes round
  const patches = (page) =>
    page.evaluate(() => {
      let n = 0;
      window.__memgolfGl.scene.traverse((o) => o.isInstancedMesh && o.material.emissive?.getHexString() === "d8dde2" && (n = Math.max(n, o.count)));
      return n;
    });
  const gluer = await state(host, "(s) => s.current");
  await until(all[gluer], `(s) => s.phase === "ready"`);
  await all[gluer].evaluate((me) => {
    const { store } = window.__memgolf;
    store.setState((s) => ({ usedThisTurn: 0, inventory: s.inventory.map((r, p) => (p === me ? ["glue"] : r)) }));
    store.getState().usePowerUp(0);
  }, gluer);
  {
    const { turn } = await putt(all, 0, -1, 0.3);
    await Promise.all(all.map((p) => nextTurn(p, turn)));
  }
  await host.waitForTimeout(3000);
  const laid = await Promise.all(all.map(patches));
  check(laid.every((n) => n > 3), "glue stays on the ground for everybody", laid.join());
  who = await state(host, "(s) => s.current");

  // ---- losing touch, and coming back
  const lost = all[(who + 1) % 3] === host ? all[(who + 2) % 3] : all[(who + 1) % 3];
  const seat = lost.seat;
  await lost.reload();
  await lost.waitForFunction(() => window.__memgolfGl && window.__memgolf);
  await lost.evaluate(() => void (window.__memgolfGl.gl.render = () => {}));
  await host.locator(".online-status").waitFor({ timeout: 15000 });
  check(true, "the others are told when somebody loses touch");
  if (!(await lost.getByLabel("Game code").isVisible())) await lost.getByRole("button", { name: /Online/ }).click();
  await lost.getByLabel("Game code").fill(code);
  await lost.getByRole("button", { name: "Join", exact: true }).click();
  await until(lost, `(s, r) => s.phase !== "menu" && r.balls.size === 3`);
  await host.locator(".online-status").waitFor({ state: "detached", timeout: 15000 });
  await agree("they get their place back, and everything's where it was", all);
  const back = await Promise.all(all.map(patches));
  check(back.every((n) => n > 3), "the glue too", back.join());
  while ((await state(host, "(s) => s.current")) !== gluer) {
    const { turn } = await putt(all, 0, -1, 0.05);
    await Promise.all(all.map((p) => nextTurn(p, turn)));
  }
  await host.waitForTimeout(1500);
  const dry = await Promise.all(all.map(patches));
  check(dry.every((n) => !n), "and it's gone for everybody when its owner's up again", dry.join());

  // ---- finishing the hole
  let missed = 0;
  for (let i = 0; i < 12 && (await state(host, "(s) => s.phase")) !== "holeDone"; i++) {
    const { who, turn } = await tapIn(all);
    await Promise.all(all.map((p) => nextTurn(p, turn)));
    if (!(await state(host, `(s) => s.balls[${who}].holed`)) && ++missed) console.log(`     player ${who + 1} missed: ${await state(host, `(s, r) => { const t = r.balls.get(${who}).body.translation(); return [t.x - s.hole.cup[0], t.y - s.hole.cup[1], t.z - s.hole.cup[2]].map((v) => v.toFixed(2)).join() }`)}`);
  }
  await agree("everybody holes out", all);
  // (Balls that are off the course once spoiled how the last one rolled.)
  check(!missed, "first time, with a tap-in each", `${missed} missed`);
  check((await state(host, "(s) => s.phase")) === "holeDone", "and that's the hole");
  check((await bob.getByText(/Waiting for Ann/).count()) === 1, "guests wait for the host");
  await host.getByRole("button", { name: /Hole 2/ }).click();
  await Promise.all(all.map((p) => until(p, `(s, r) => s.holeIndex === 1 && s.phase === "ready" && r.ball?.isEnabled()`)));
  await agree("the host starts the next hole for all", all);

  // ---- the host restarts it, whoever's turn it is
  who = await state(host, "(s) => s.current");
  const first = await putt(all, 0, -1, 0.2);
  await nextTurn(host, first.turn);
  await host.getByRole("button", { name: "Options" }).click();
  await host.getByRole("menuitem", { name: /Restart hole/ }).click();
  await Promise.all(all.map((p) => until(p, `(s, r) => s.phase === "ready" && s.balls.every((b) => !b.strokes) && r.ball?.isEnabled()`)));
  await agree("the host restarts the hole for all", all);

  // ---- somebody leaves for good, on their own turn
  while ((await state(host, "(s) => s.current")) !== 2) {
    const { turn } = await putt(all, 0, -1, 0.2);
    await Promise.all(all.map((p) => nextTurn(p, turn)));
  }
  await agree("their turn comes round", all);
  await cat.evaluate(() => window.__memgolf.store.getState().backToMenu());
  all = [host, bob];
  await until(host, "(s) => s.current !== 2 && s.players[2].gone");
  await agree("somebody leaves, and the others play on", all);
  const { turn } = await putt(all, 0, -1, 0.2);
  await Promise.all(all.map((p) => nextTurn(p, turn)));
  check((await state(host, "(s) => s.current")) !== 2, "without them");

  // ---- the end
  await host.evaluate(() => window.__memgolf.store.getState().backToMenu());
  await bob.getByText("The host has ended the game.").waitFor({ timeout: 10000 });
  check(true, "the host ends it, and guests are told");
  await bob.getByLabel("Game code").fill(code);
  await bob.getByRole("button", { name: "Join", exact: true }).click();
  await bob.getByText(/no game with the code/).waitFor({ timeout: 21000 });
  check(true, "and there's no joining it any more");
} catch (e) {
  check(false, "stopped short:", e.message);
}
check(!errors.length, "no errors on any page", `\n  ${errors.join("\n  ")}`);
await browser.close();
process.exit(failed ? 1 : 0);
