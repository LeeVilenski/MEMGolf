// The island's surfaces, drawn on canvases like the rest of the game's.
import { canvasTexture } from "../textures";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
type Ctx = CanvasRenderingContext2D;
function specks(ctx: Ctx, r: () => number, n: number, colours: string[], lo: number, hi: number) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colours[Math.floor(r() * colours.length)];
    ctx.beginPath();
    ctx.arc(r() * 256, r() * 256, lo + r() * (hi - lo), 0, 7);
    ctx.fill();
  }
}

/** The course: pale sand raked in a chequer, so you can judge a putt on it. */
export function beachTexture() {
  return canvasTexture("isle:beach", 256, 256, (ctx) => {
    const r = rng(17);
    for (const [x, y, c, l, across] of [[0, 0, "#fff0c9", "#f5e0ac", 1], [128, 128, "#fff0c9", "#f5e0ac", 1], [128, 0, "#f4dda6", "#e9cd8e", 0], [0, 128, "#f4dda6", "#e9cd8e", 0]] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 128, 128);
      ctx.fillStyle = l;
      for (let i = 0; i < 8; i++) across ? ctx.fillRect(x, y + 6 + i * 16, 128, 4) : ctx.fillRect(x + 6 + i * 16, y, 4, 128);
    }
    specks(ctx, r, 500, ["rgba(200,150,90,0.35)", "rgba(255,255,255,0.6)"], 0.6, 1.4);
  });
}

/** Sand the sea's just been over: dark, with a shine and ripples. */
export function wetSandTexture() {
  return canvasTexture("isle:wet", 256, 256, (ctx) => {
    const r = rng(23);
    ctx.fillStyle = "#c39a68";
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const y = i * 16 + 8;
      ctx.strokeStyle = i % 2 ? "rgba(146,108,72,0.6)" : "rgba(226,194,150,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, y + Math.sin((x / 256) * Math.PI * 4 + i * 1.7) * 3.5);
      ctx.stroke();
    }
    specks(ctx, r, 260, ["rgba(110,78,52,0.5)", "rgba(255,236,205,0.5)"], 0.8, 1.8);
  });
}

/** The dry sand all round: golden, wind-blown, with bits of shell in it. */
export function duneTexture() {
  return canvasTexture("isle:dune", 256, 256, (ctx) => {
    const r = rng(31);
    ctx.fillStyle = "#e6b873";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = i % 2 ? "rgba(206,152,88,0.4)" : "rgba(247,212,150,0.45)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, i * 21.33 + 10 + Math.sin((x / 256) * Math.PI * 2 + i * 1.3) * 7);
      ctx.stroke();
    }
    specks(ctx, r, 700, ["rgba(190,135,75,0.5)", "rgba(255,232,185,0.6)"], 0.6, 1.5);
    specks(ctx, r, 7, ["#fff3e4", "#f4b7a4"], 1.8, 2.8);
  });
}

/** Volcano: dark ridged rock. */
export function lavaRockTexture() {
  return canvasTexture("isle:rock", 256, 256, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#7d6266";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      const x = r() * 256;
      ctx.strokeStyle = r() < 0.5 ? "rgba(88,64,76,0.55)" : "rgba(160,128,120,0.4)";
      ctx.lineWidth = 3 + r() * 6;
      for (const o of [-256, 0, 256]) {
        ctx.beginPath();
        ctx.moveTo(x + o, -5);
        ctx.quadraticCurveTo(x + o + (r() - 0.5) * 30, 128, x + o, 261);
        ctx.stroke();
      }
    }
  });
}

/** A surfboard's deck: a stripe down the middle and a sunset. */
export function boardTexture() {
  return canvasTexture("isle:board", 128, 256, (ctx) => {
    ctx.fillStyle = "#ff7a59";
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(0, 96, 128, 74);
    ctx.fillStyle = "#fff7e6";
    ctx.fillRect(0, 88, 128, 9);
    ctx.fillRect(0, 168, 128, 9);
    ctx.fillStyle = "#1fa3a3";
    ctx.fillRect(58, 0, 12, 256);
  });
}

/** Sun-bleached logs: pale, with long grey cracks. (The grain runs up it.) */
export function driftwoodTexture() {
  return canvasTexture("isle:driftwood", 128, 128, (ctx) => {
    const r = rng(53);
    ctx.fillStyle = "#c9a47c";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 44; i++) {
      const x = r() * 128;
      const w = (r() - 0.5) * 8;
      ctx.strokeStyle = ["rgba(150,112,80,0.55)", "rgba(236,208,170,0.7)", "rgba(118,88,68,0.5)"][i % 3];
      ctx.lineWidth = 1.5 + r() * 3;
      for (const o of [-128, 0, 128]) {
        ctx.beginPath();
        ctx.moveTo(x + o, -4);
        ctx.quadraticCurveTo(x + o + w, 64, x + o, 132);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(104,74,56,0.7)";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(16 + r() * 96, 16 + r() * 96, 3, 6, 0, 0, 7);
      ctx.fill();
    }
  });
}

/** The jungle path: trodden grass in a chequer. */
export function trailTexture() {
  return canvasTexture("isle:trail", 256, 256, (ctx) => {
    const r = rng(61);
    for (const [x, y, c] of [[0, 0, "#8cc65a"], [128, 128, "#8cc65a"], [128, 0, "#79b54e"], [0, 128, "#79b54e"]] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 128, 128);
    }
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = r() < 0.5 ? "rgba(62,120,48,0.28)" : "rgba(208,238,140,0.3)";
      ctx.fillRect(r() * 256, r() * 256, 1.5, 3 + r() * 4);
    }
  });
}

/** The river bank: brown earth, in the same chequer. */
export function mudTexture() {
  return canvasTexture("isle:mud", 256, 256, (ctx) => {
    const r = rng(67);
    for (const [x, y, c] of [[0, 0, "#c99a68"], [128, 128, "#c99a68"], [128, 0, "#b98957"], [0, 128, "#b98957"]] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 128, 128);
    }
    specks(ctx, r, 420, ["rgba(120,78,44,0.35)", "rgba(240,208,160,0.4)"], 0.8, 2.2);
  });
}

/** Smooth stones on the bed of the river. */
export function riverbedTexture() {
  return canvasTexture("isle:bed", 256, 256, (ctx) => {
    const r = rng(71);
    ctx.fillStyle = "#8f7f63";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) {
      const x = r() * 256;
      const y = r() * 256;
      const w = 8 + r() * 15;
      ctx.fillStyle = ["#a99a7c", "#b7aa8d", "#7f745f", "#998a72"][i % 4];
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, w, w * 0.65, i, 0, 7);
        ctx.fill();
      }
    }
  });
}

/** Scrubbed planking, for the jetty and the ship. */
export function deckTexture() {
  return canvasTexture("isle:deck", 256, 256, (ctx) => {
    const r = rng(73);
    const tones = ["#dcb27a", "#d2a56b", "#e2bb86", "#cc9f66"];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = tones[(i * 3) % 4];
      ctx.fillRect(0, i * 32, 256, 32);
      ctx.strokeStyle = "rgba(140,92,52,0.35)";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const y = i * 32 + 6 + r() * 20;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(80, y + 3, 160, y - 3, 256, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#7d5230";
      ctx.fillRect(0, i * 32 + 29, 256, 3);
      const x = (i * 97) % 256;
      ctx.fillRect(x, i * 32, 3, 30);
      ctx.fillRect(x - 7, i * 32 + 8, 3, 3);
      ctx.fillRect(x + 8, i * 32 + 8, 3, 3);
    }
  });
}

/** The python's back: diamonds, and a pale belly. */
export function pythonTexture() {
  return canvasTexture("isle:python", 128, 256, (ctx) => {
    ctx.fillStyle = "#6fb04a";
    ctx.fillRect(0, 0, 128, 256);
    for (const y of [-64, 64, 192, 320]) {
      for (const [k, c] of [[1, "#3f7a34"], [0.7, "#ffd34d"], [0.4, "#c9622e"]] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(64 - 56 * k, y);
        ctx.lineTo(64, y - 46 * k);
        ctx.lineTo(64 + 56 * k, y);
        ctx.lineTo(64, y + 46 * k);
        ctx.fill();
      }
    }
  });
}
