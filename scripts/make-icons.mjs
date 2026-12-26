// Draws the app's icons from public/icon.svg: npm run icons (after changing it).
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const svg = readFileSync("public/icon.svg", "utf8");
const BACK = "#2b1a0e";
/** Phones cut these into their own shapes: colour right to the corners, and the picture kept in the middle. */
const inset = (scale) =>
  svg
    .replace(/<rect width="512"[^>]*>/, `<rect width="512" height="512" fill="${BACK}"/><g transform="translate(256 256) scale(${scale}) translate(-256 -256)">`)
    .replace("</svg>", "</g></svg>");

const ICONS = [
  ["icon-192.png", 192, svg],
  ["icon-512.png", 512, svg],
  ["icon-maskable-512.png", 512, inset(0.85)],
  ["apple-touch-icon.png", 180, inset(0.95)],
];

const browser = await chromium.launch();
for (const [name, size, art] of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${art}`);
  await page.screenshot({ path: `public/${name}`, omitBackground: true });
  await page.close();
}
await browser.close();
