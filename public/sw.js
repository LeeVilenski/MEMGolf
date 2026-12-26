// Keeps a copy of the whole game on the device, so it opens straight away and
// plays with no connection. (Registered by src/game/install.ts.)
//
// Nothing here needs changing when the game does. The page comes from the
// network when there is one, so an update is picked up the next time the game is
// opened. A new page is only kept once every file it uses has been too: what's
// kept is always one whole version of the game.

const CACHE = "memgolf-v1";
/** What the page is kept under, whatever was on the end of its address (?join=CODE). */
const PAGE = "/";
/** The list of files the kept page uses. (Only a name in the cache.) */
const LIST = "/__kept-files";
/** With a poor signal, how long to wait for the page before opening the kept one. */
const PATIENCE = 3000;

const inCache = (cache, url) => cache.match(url, { ignoreSearch: true, ignoreVary: true });

/** Every file of the game that this page or script or stylesheet mentions. */
function filesIn(text) {
  const found = new Set();
  // Pages and scripts say "static/chunks/x.js"; stylesheets say "../media/x.woff2".
  for (const [, path] of text.matchAll(/(?:static\/|\.\.\/)((?:chunks|media|css)\/[\w./~-]+\.\w+)/g)) found.add(`/_next/static/${path}`);
  return found;
}

/** Fetch and keep everything the page needs, following each file to the ones it loads later. */
async function keepFiles(cache, html) {
  const all = filesIn(html);
  let next = [...all];
  while (next.length) {
    const texts = await Promise.all(
      next.map(async (url) => {
        let res = await inCache(cache, url);
        if (!res) {
          res = await fetch(url);
          if (!res.ok) throw new Error(`${url}: ${res.status}`);
          await cache.put(url, res.clone());
        }
        return /\.(js|css)$/.test(url) ? res.text() : "";
      }),
    );
    next = [];
    for (const url of texts.flatMap((t) => [...filesIn(t)])) {
      if (all.has(url)) continue;
      all.add(url);
      next.push(url);
    }
  }
  return all;
}

/** Keep this page, in place of the last one. */
async function keepPage(res) {
  const cache = await caches.open(CACHE);
  const html = await res.clone().text();
  const old = await inCache(cache, PAGE);
  if (old && (await old.text()) === html) return;

  const files = await keepFiles(cache, html);
  const before = await inCache(cache, LIST);
  const last = before ? await before.json() : [];
  await cache.put(PAGE, res);
  await cache.put(LIST, new Response(JSON.stringify([...files])));
  // The last version's files stay until the next one, in case it's still open somewhere.
  const wanted = new Set([...files, ...last, PAGE, LIST]);
  for (const req of await cache.keys()) if (!wanted.has(new URL(req.url).pathname)) await cache.delete(req);
}

/** One at a time, so that two pages opening together don't tidy away each other's files. */
let keeping = Promise.resolve();
function keep(res) {
  const done = keeping.then(() => keepPage(res));
  keeping = done.catch(() => {});
  return done;
}

async function openPage(event) {
  const kept = await inCache(await caches.open(CACHE), PAGE);
  const fresh = fetch(event.request);
  // (No room, or the signal went: carry on with what's kept, and try again next time.)
  event.waitUntil(fresh.then((res) => (res.ok && !res.redirected && keep(res.clone())) || undefined).catch(() => {}));
  if (!kept) return fresh;
  const tooSlow = new Promise((resolve) => setTimeout(resolve, PATIENCE));
  const res = await Promise.race([fresh, tooSlow]).catch(() => null);
  return res?.ok ? res : kept;
}

/** These never change (a new version has a new name), so the kept one will always do. */
async function openFile(request) {
  return (await inCache(await caches.open(CACHE), request.url)) ?? fetch(request);
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    fetch(PAGE, { cache: "no-cache" }).then((res) => {
      if (!res.ok || res.redirected) throw new Error(`The page: ${res.status}`);
      return keep(res);
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("memgolf-") && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === PAGE) event.respondWith(openPage(event));
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(openFile(request));
});
