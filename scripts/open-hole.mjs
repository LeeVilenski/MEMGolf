// Opens a hole for the audits and waits until it can be played.

/** Slow machines (GitHub's, with no graphics card and several holes loading at once) can need most of this. */
const LOAD_TIME = 90000;

/**
 * A page playing `url`, ready for putts, with window.__memgolf[tool] there to
 * use. A page that won't load gets one more go. (Only the loading: what
 * happens on the hole after that is never tried again.)
 */
export async function openHole(browser, url, tool, loadTime = LOAD_TIME) {
  for (let go = 1; ; go++) {
    const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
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
      await page.goto(url, { timeout: loadTime });
      await page.waitForFunction((t) => window.__memgolfGl && window.__memgolf?.refs.ball?.isEnabled() && window.__memgolf[t], tool, { timeout: loadTime });
      return page;
    } catch (e) {
      await page.close();
      const why = [String(e.message).split("\n")[0], ...errors.slice(0, 3)].join("; ");
      if (go === 2) throw new Error(`didn't load, twice: ${why}`);
      console.log(`(${url} didn't load, trying again: ${why})`);
    }
  }
}
