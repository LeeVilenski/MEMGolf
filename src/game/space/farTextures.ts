// The last nine's surfaces: the Moon, the saucer, an asteroid, the black hole and the bridge.
import { canvasTexture } from "../textures";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
type Ctx = CanvasRenderingContext2D;
/** Two tones, in squares, so you can judge a putt on it. */
function deck(key: string, a: string, b: string, detail: (ctx: Ctx, x: number, y: number, light: boolean) => void) {
  return canvasTexture(`space:${key}`, 256, 256, (ctx) => {
    for (const [x, y, light] of [[0, 0, true], [128, 128, true], [128, 0, false], [0, 128, false]] as const) {
      ctx.fillStyle = light ? a : b;
      ctx.fillRect(x, y, 128, 128);
      detail(ctx, x, y, light);
    }
  });
}
const pocks = (ctx: Ctx, seed: number, n: number, size: number, dark: string, light: string, across = 256) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const [s, x, y] = [size * (0.3 + r()), r(), r()];
    const [px, py] = [s + x * (across - 2 * s), s + y * (across - 2 * s)];
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(px, py, s, 0, 7);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(px + s * 0.18, py + s * 0.2, s * 0.8, 0, 7);
    ctx.fill();
  }
};

const FAR = {
  /** Swept and rolled, for golf. */
  regolith: () => deck("regolith", "#e4e0ee", "#cdc7dd", (ctx, x, y, light) => {
    ctx.fillStyle = light ? "rgba(168,160,192,0.4)" : "rgba(244,240,252,0.4)";
    for (const [u, v, s] of [[22, 30, 5], [84, 20, 3], [58, 72, 6], [104, 96, 4], [20, 104, 3]]) {
      ctx.beginPath();
      ctx.arc(x + u, y + v, s, 0, 7);
      ctx.fill();
    }
  }),
  /** Not swept. */
  dust: () => canvasTexture("space:dust", 256, 256, (ctx) => {
    ctx.fillStyle = "#a59db8";
    ctx.fillRect(0, 0, 256, 256);
    pocks(ctx, 8, 40, 11, "#8f87a4", "#b4adc6");
  }),
  /** Grass, as they understand it. */
  pasture: () => deck("pasture", "#7fe08a", "#5ccf76", (ctx, x, y, light) => {
    ctx.strokeStyle = light ? "rgba(60,170,100,0.55)" : "rgba(190,255,170,0.55)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const [u, v] of [[24, 34], [76, 26], [48, 84], [102, 76], [84, 114]]) {
      ctx.beginPath();
      ctx.moveTo(x + u - 7, y + v - 10);
      ctx.lineTo(x + u, y + v);
      ctx.lineTo(x + u + 7, y + v - 10);
      ctx.stroke();
    }
  }),
  /** The saucer's own deck. */
  saucer: () => deck("saucer", "#d3c4ff", "#b6a2f2", (ctx, x, y, light) => {
    ctx.strokeStyle = light ? "rgba(126,98,214,0.45)" : "rgba(238,228,255,0.5)";
    ctx.lineWidth = 4;
    for (const s of [18, 38]) {
      ctx.beginPath();
      ctx.arc(x + 64, y + 64, s, 0, 7);
      ctx.stroke();
    }
  }),
  /** Where they do their dancing. */
  disco: () => canvasTexture("space:disco", 256, 256, (ctx) => {
    const c = ["#ff5ea8", "#3fd0ff", "#ffd23f", "#8d63d6", "#4dff9a", "#ff8a3d", "#5b7cff", "#ff6b7a"];
    ctx.fillStyle = "#241a48";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = c[(i * 3 + j * 5) % 8];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.roundRect(i * 64 + 3, j * 64 + 3, 58, 58, 8);
        ctx.fill();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(i * 64 + 10, j * 64 + 9, 22, 6);
      }
    ctx.globalAlpha = 1;
  }),
  /** The screen the rows come down. */
  arcade: () => canvasTexture("space:arcade", 256, 256, (ctx) => {
    ctx.fillStyle = "#14133a";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(90,120,255,0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.strokeRect(i, -2, 0, 260);
      ctx.strokeRect(-2, i, 260, 0);
    }
    const r = rng(4);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = ["#ffffff", "#8dfff0", "#ffd0e0"][i % 3];
      ctx.fillRect(Math.floor(r() * 63) * 4, Math.floor(r() * 63) * 4, 4, 4);
    }
  }),
  goo: () => canvasTexture("space:goo", 256, 256, (ctx) => {
    ctx.fillStyle = "#58d638";
    ctx.fillRect(0, 0, 256, 256);
    pocks(ctx, 21, 26, 17, "#3fb524", "#86f25c");
  }),
  asteroid: () => deck("asteroid", "#d9b99b", "#c39e80", (ctx, x, y, light) => {
    ctx.fillStyle = light ? "rgba(160,116,86,0.35)" : "rgba(240,214,186,0.35)";
    for (const [u, v, a, b] of [[30, 30, 15, 9], [92, 44, 9, 6], [46, 92, 11, 8], [100, 104, 13, 7]]) {
      ctx.beginPath();
      ctx.ellipse(x + u, y + v, a, b, u, 0, 7);
      ctx.fill();
    }
  }),
  walkway: () => deck("walkway", "#dfe2ff", "#b9bdf0", (ctx, x, y) => {
    ctx.strokeStyle = "rgba(96,90,190,0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 44);
    ctx.lineTo(x + 64, y + 84);
    ctx.lineTo(x + 114, y + 44);
    ctx.stroke();
    ctx.strokeRect(x + 1, y + 1, 126, 126);
  }),
  /** Space, with nothing holding it flat. (The rings are drawn over it.) */
  warp: () => canvasTexture("space:warp", 256, 256, (ctx) => {
    ctx.fillStyle = "#231552";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#5a3fb8";
    ctx.lineWidth = 3;
    for (let i = 0; i < 256; i += 64) {
      ctx.strokeRect(i + 1, -4, 0, 264);
      ctx.strokeRect(-4, i + 1, 264, 0);
    }
  }),
  /** The bridge: somebody chose this. */
  flightdeck: () => deck("flightdeck", "#4f8fd8", "#3f7cc6", (ctx, x, y, light) => {
    ctx.fillStyle = light ? "rgba(255,210,90,0.75)" : "rgba(190,226,255,0.6)";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const [a, s] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? 6 : 15];
      ctx.lineTo(x + 64 + Math.cos(a) * s, y + 64 + Math.sin(a) * s);
    }
    ctx.fill();
  }),
};
export const FAR_SURFACES = FAR;

// ------------------------------------------------------------------ the ground round about

export const moondustTexture = () =>
  canvasTexture("space:moondust", 512, 512, (ctx) => {
    ctx.fillStyle = "#8d86a4";
    ctx.fillRect(0, 0, 512, 512);
    pocks(ctx, 3, 70, 9, "#7d7694", "#9a93b0", 512);
    pocks(ctx, 5, 9, 34, "#7a7391", "#958ea9", 512);
  });
export const saucerFloorTexture = () =>
  canvasTexture("space:saucerfloor", 512, 512, (ctx) => {
    ctx.fillStyle = "#3a2b6e";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#41317a" : "#352764";
        ctx.beginPath();
        ctx.arc(i * 128 + 64, j * 128 + 64, 58, 0, 7);
        ctx.fill();
        ctx.fillStyle = "rgba(110,255,200,0.35)";
        ctx.beginPath();
        ctx.arc(i * 128 + 64, j * 128 + 64, 6, 0, 7);
        ctx.fill();
      }
  });
export const rockTexture = () =>
  canvasTexture("space:rock", 512, 512, (ctx) => {
    ctx.fillStyle = "#7c5c4c";
    ctx.fillRect(0, 0, 512, 512);
    pocks(ctx, 12, 60, 20, "#6a4d40", "#8a6857", 512);
  });
export const brinkTexture = () =>
  canvasTexture("space:brink", 256, 256, (ctx) => {
    ctx.fillStyle = "#39336e";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#4d4690";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);
  });
export const bridgeTexture = () =>
  canvasTexture("space:bridge", 256, 256, (ctx) => {
    ctx.fillStyle = "#3b4568";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#434e75";
    ctx.fillRect(4, 4, 120, 120);
    ctx.fillRect(132, 132, 120, 120);
  });

// ------------------------------------------------------------------ odds and ends

/** What's swirling round the black hole, seen from above. */
export const discTexture = () =>
  canvasTexture("space:disc", 512, 512, (ctx) => {
    const r = rng(9);
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const s = 74 + r() ** 1.4 * 172;
      const u = (s - 74) / 172;
      const a = r() * 6.3;
      ctx.strokeStyle = u < 0.18 ? "#fff6d8" : u < 0.42 ? "#ffc35a" : u < 0.7 ? "#ff7a4a" : "#c04bd0";
      ctx.globalAlpha = (1 - u) ** 1.3 * 0.85;
      ctx.lineWidth = 2 + r() * 5;
      ctx.beginPath();
      ctx.arc(256, 256, s, a, a + 0.5 + r() * 1.6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
/** Black and white, all over. */
export const cowTexture = () =>
  canvasTexture("space:cow", 256, 128, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#2a2433";
    for (const [x, y, a, b] of [[36, 40, 26, 18], [110, 84, 30, 20], [168, 34, 24, 20], [222, 92, 26, 18], [80, 14, 16, 10], [190, 118, 18, 10]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, x, 0, 7);
      ctx.fill();
    }
  });
