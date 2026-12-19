// Procedural textures for the beer garden and closing time (Pub holes 16 to 18).
import { canvasTexture } from "../textures";

/** Seeded random, so a texture looks the same every time it's drawn. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Old red brick in Flemish bond, with pale lime mortar and the odd darker header. */
export function brickTexture() {
  return canvasTexture("pub:brick", 256, 256, (ctx) => {
    const r = rng(7);
    ctx.fillStyle = "#cbbfa8";
    ctx.fillRect(0, 0, 256, 256);
    const rows = 8;
    const h = 256 / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * h;
      let x = row % 2 ? -24 : 0;
      let k = 0;
      while (x < 256) {
        const header = k % 2 === 1;
        const w = header ? 24 : 48;
        const tone = header ? ["#6e2f22", "#5e2a20", "#7a3626"] : ["#a4482f", "#9a4029", "#b0553a", "#8e3c27", "#a95036"];
        ctx.fillStyle = tone[Math.floor(r() * tone.length)];
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
        // Weathering.
        ctx.fillStyle = `rgba(30, 15, 10, ${0.05 + r() * 0.12})`;
        ctx.fillRect(x + 2, y + h - 10, w - 4, 6);
        ctx.fillStyle = `rgba(255, 220, 190, ${r() * 0.08})`;
        ctx.fillRect(x + 4, y + 4, w - 10, 5);
        x += w;
        k++;
      }
    }
  });
}

/** A clipped privet hedge: dense small leaves in several greens. */
export function hedgeTexture() {
  return canvasTexture("pub:hedge", 256, 256, (ctx) => {
    const r = rng(11);
    ctx.fillStyle = "#24461f";
    ctx.fillRect(0, 0, 256, 256);
    const greens = ["#2f5a26", "#3b6e2e", "#467d35", "#2a4f22", "#55913f", "#1f3d1b"];
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = greens[Math.floor(r() * greens.length)];
      const x = r() * 256;
      const y = r() * 256;
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + r() * 4, 1.5 + r() * 2.5, r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Lawn at dusk: mown stripes of soft green with clover and the odd daisy. */
export function lawnTexture() {
  return canvasTexture("pub:lawn", 256, 256, (ctx) => {
    const r = rng(23);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#4f7d34" : "#5a8a3b";
      ctx.fillRect(0, i * 64, 256, 64);
    }
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = r() < 0.5 ? "rgba(30, 60, 20, 0.35)" : "rgba(140, 190, 90, 0.25)";
      const x = r() * 256;
      const y = r() * 256;
      ctx.fillRect(x, y, 1, 3 + r() * 3);
    }
    for (let i = 0; i < 18; i++) {
      const x = r() * 256;
      const y = r() * 256;
      ctx.fillStyle = "#f4f1e4";
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#e8c23a";
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Rough grass beyond the course (darker, longer, uneven). */
export function roughTexture() {
  return canvasTexture("pub:rough", 256, 256, (ctx) => {
    const r = rng(31);
    ctx.fillStyle = "#33532a";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = ["#2a4722", "#3d6230", "#466d36", "#283f20"][Math.floor(r() * 4)];
      const x = r() * 256;
      const y = r() * 256;
      ctx.fillRect(x, y, 1.5, 4 + r() * 5);
    }
  });
}

/** Painted roller-shutter steel and the pub's back wall render: pale limewash with damp stains. */
export function limewashTexture() {
  return canvasTexture("pub:limewash", 256, 256, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#e6dcc4";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(120, 100, 70, ${r() * 0.08})`;
      ctx.beginPath();
      ctx.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 25, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
