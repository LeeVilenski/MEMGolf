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

// ------------------------------------------------------------------ the back nine

/** The temple's floor: big worn blocks of sandstone, chequered, with a carved line round each. */
export function templeTexture() {
  return canvasTexture("isle:temple", 256, 256, (ctx) => {
    const r = rng(101);
    for (const [x, y, c] of [[0, 0, "#ecd3a2"], [128, 128, "#ecd3a2"], [128, 0, "#dfc18b"], [0, 128, "#dfc18b"]] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 128, 128);
      ctx.strokeStyle = "rgba(150,108,66,0.55)";
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, 124, 124);
      ctx.strokeStyle = "rgba(255,244,214,0.5)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 14, y + 14, 100, 100);
    }
    specks(ctx, r, 320, ["rgba(160,116,70,0.3)", "rgba(255,250,230,0.4)"], 0.8, 2.2);
  });
}

/** Tops of the ledges: pale rock with cracks in it, still chequered. */
export function cliffTexture() {
  return canvasTexture("isle:ledge", 256, 256, (ctx) => {
    const r = rng(103);
    for (const [x, y, c] of [[0, 0, "#f1ddbd"], [128, 128, "#f1ddbd"], [128, 0, "#e2c9a2"], [0, 128, "#e2c9a2"]] as const) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 128, 128);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = "rgba(150,116,84,0.35)";
      ctx.lineWidth = 1.5 + r() * 1.5;
      let [x, y] = [r() * 256, r() * 256];
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) ctx.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.5) * 50));
      ctx.stroke();
    }
    specks(ctx, r, 260, ["rgba(170,130,92,0.35)", "rgba(255,252,240,0.5)"], 0.8, 2);
  });
}

/** Black rock, set in six-sided blocks. */
export function basaltTexture() {
  return canvasTexture("isle:basalt", 256, 256, (ctx) => {
    ctx.fillStyle = "#4b4656";
    ctx.fillRect(0, 0, 256, 256);
    // (Four by four: they meet up again at the edges.)
    const w = 64;
    const h = 64;
    for (let j = -1; j < 5; j++)
      for (let i = -1; i < 5; i++) {
        const cx = i * w + (j % 2 ? w / 2 : 0) + w / 2;
        const cy = j * h + h / 2;
        ctx.fillStyle = ["#857e94", "#777086", "#8d8699", "#7d768c"][(((i + 4) % 4) * 2 + ((j + 4) % 4) * 3) % 4];
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 + Math.PI / 6;
          ctx.lineTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 40);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#4b4656";
        ctx.lineWidth = 4;
        ctx.stroke();
      }
  });
}

/** Lava: plates of skin with it glowing between them. `thin`: more skin than glow. */
export function lavaTexture(thin = false) {
  return canvasTexture(thin ? "isle:crust" : "isle:lava", 256, 256, (ctx) => {
    const r = rng(107);
    const N = 5;
    const S = 256 / N;
    // A jittered grid of points, that meets up with itself at the edges.
    const pts = Array.from({ length: N * N }, (_, i) => [((i % N) + 0.15 + r() * 0.7) * S, (Math.floor(i / N) + 0.15 + r() * 0.7) * S]);
    const img = ctx.createImageData(256, 256);
    const ramp: [number, number[]][] = thin
      ? [[0, [255, 196, 70]], [2, [255, 120, 30]], [5, [120, 52, 58]], [11, [92, 56, 72]], [60, [104, 66, 82]]]
      : [[0, [255, 226, 110]], [3, [255, 176, 48]], [8, [248, 104, 28]], [17, [206, 58, 28]], [60, [158, 38, 34]]];
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const wx = x + Math.sin((y / 256) * 6.283 * 3) * 4;
        const wy = y + Math.sin((x / 256) * 6.283 * 2) * 4;
        let [d1, d2] = [1e9, 1e9];
        for (const [px, py] of pts) {
          const dx = ((((wx - px) % 256) + 384) % 256) - 128;
          const dy = ((((wy - py) % 256) + 384) % 256) - 128;
          const d = Math.hypot(dx, dy);
          if (d < d1) [d1, d2] = [d, d1];
          else if (d < d2) d2 = d;
        }
        const e = d2 - d1;
        let k = 1;
        while (k < ramp.length - 1 && ramp[k][0] < e) k++;
        const [e0, c0] = ramp[k - 1];
        const [e1, c1] = ramp[k];
        const u = Math.min(1, Math.max(0, (e - e0) / (e1 - e0)));
        const o = (y * 256 + x) * 4;
        for (let c = 0; c < 3; c++) img.data[o + c] = c0[c] + (c1[c] - c0[c]) * u;
        img.data[o + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  });
}

/** Pale rock in soft layers, to be tinted. */
export function cragTexture() {
  return canvasTexture("isle:crag", 256, 256, (ctx) => {
    const r = rng(113);
    ctx.fillStyle = "#e6e0da";
    ctx.fillRect(0, 0, 256, 256);
    let y = 0;
    for (const [h, c] of [[46, "#f2ede7"], [30, "#d9d1ca"], [52, "#e9e3dd"], [26, "#cfc6bf"], [58, "#f0ebe5"], [44, "#ddd6cf"]] as const) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, y + Math.sin((x / 256) * 6.283 * 2 + y) * 5);
      ctx.lineTo(256, y + h + 6);
      ctx.lineTo(0, y + h + 6);
      ctx.fill();
      y += h;
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = "rgba(110,96,92,0.3)";
      ctx.lineWidth = 2;
      let [x, z] = [20 + r() * 216, 20 + r() * 200];
      ctx.beginPath();
      ctx.moveTo(x, z);
      for (let k = 0; k < 3; k++) ctx.lineTo((x += (r() - 0.5) * 24), (z += r() * 18));
      ctx.stroke();
    }
    specks(ctx, r, 120, ["rgba(120,104,98,0.25)", "rgba(255,255,255,0.5)"], 1, 3);
  });
}

/** What's carved on the temple's tiles, and on the mural: 0 sun, 1 moon, 2 star, 4 a sun and a star. */
export function signTexture(sign: number, big = false) {
  return canvasTexture(`isle:sign${sign}${big}`, 256, 256, (ctx) => {
    ctx.fillStyle = big ? "#c99a5e" : ["#ffe2a0", "#d4def2", "#f6cbb8", "#ecd3a2", "#ffdcaa", "#dfd2e2", "#ecdfc4"][sign];
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#8a5f38";
    ctx.lineWidth = 10;
    ctx.strokeRect(9, 9, 238, 238);
    const sun = (x: number, y: number, k: number) => {
      ctx.fillStyle = "#f08a1c";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 88 * k, y + Math.sin(a) * 88 * k);
        ctx.lineTo(x + Math.cos(a + 0.2) * 56 * k, y + Math.sin(a + 0.2) * 56 * k);
        ctx.lineTo(x + Math.cos(a - 0.2) * 56 * k, y + Math.sin(a - 0.2) * 56 * k);
        ctx.fill();
      }
      ctx.fillStyle = "#ffc62e";
      ctx.beginPath();
      ctx.arc(x, y, 50 * k, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#a85a12";
      ctx.lineWidth = 6 * k;
      ctx.stroke();
    };
    const star = (x: number, y: number, k: number) => {
      ctx.fillStyle = "#d8452f";
      ctx.strokeStyle = "#7a1f1c";
      ctx.lineWidth = 6 * k;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283 - Math.PI / 2;
        const l = (i % 2 ? 38 : 90) * k;
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    if (sign === 0) sun(128, 128, 1);
    if (sign === 2) star(128, 132, 1);
    if (sign === 4 || sign === 6) sun(88, 88, 0.68);
    if (sign === 4 || sign === 5) star(172, 174, 0.68);
    if (sign === 1 || sign > 4) {
      ctx.save();
      if (sign > 4) {
        const [x, y] = sign === 5 ? [88, 88] : [172, 174];
        ctx.translate(x - 128 * 0.68, y - 128 * 0.68);
        ctx.scale(0.68, 0.68);
      }
      ctx.fillStyle = "#3c66b8";
      ctx.beginPath();
      ctx.arc(128, 128, 82, 0.75, 5.53);
      ctx.arc(162, 128, 62, 5.2, 1.08, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1f3a78";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }
  });
}

/** Carved blocks, for the temple's walls. */
export function blocksTexture() {
  return canvasTexture("isle:blocks", 256, 256, (ctx) => {
    const r = rng(109);
    ctx.fillStyle = "#b98f5c";
    ctx.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++)
      for (let i = -1; i < 3; i++) {
        const x = i * 128 + (j % 2 ? 64 : 0);
        ctx.fillStyle = ["#d9b57e", "#cfa86f", "#e0be8a"][(i + 1 + j) % 3];
        ctx.fillRect(x + 3, j * 64 + 3, 122, 58);
        ctx.strokeStyle = "rgba(130,90,52,0.5)";
        ctx.lineWidth = 4;
        // A little key pattern on every other one.
        if ((i + j) % 2 === 0) ctx.strokeRect(x + 46, j * 64 + 18, 36, 28);
      }
    specks(ctx, r, 200, ["rgba(120,84,50,0.3)", "rgba(110,140,80,0.35)"], 1, 4);
  });
}

/** Leaves, thick on top of each other. Nearly white, to be tinted whichever green. */
export function leavesTexture() {
  return canvasTexture("isle:leaves", 256, 256, (ctx) => {
    const r = rng(57);
    ctx.fillStyle = "#8f9c8a";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const [x, y, a, l] = [r() * 256, r() * 256, r() * 7, 13 + r() * 13];
      // (The later, the nearer the light.)
      const k = 150 + (i / 420) * 95 + r() * 10;
      for (const ox of [0, 256, -256])
        for (const oy of [0, 256, -256]) {
          if (x + ox < -30 || x + ox > 286 || y + oy < -30 || y + oy > 286) continue;
          ctx.save();
          ctx.translate(x + ox, y + oy);
          ctx.rotate(a);
          ctx.fillStyle = `rgb(${k * 0.97},${k},${k * 0.88})`;
          ctx.strokeStyle = "rgba(40,60,40,0.35)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-l, 0);
          ctx.quadraticCurveTo(0, -l * 0.62, l, 0);
          ctx.quadraticCurveTo(0, l * 0.62, -l, 0);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-l, 0);
          ctx.lineTo(l * 0.8, 0);
          ctx.stroke();
          ctx.restore();
        }
    }
  });
}
