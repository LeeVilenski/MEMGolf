// The station's surfaces, drawn on canvases like the rest of the game's.
import * as THREE from "three";
import { faceOf } from "../faces";
import { canvasTexture } from "../textures";
import { CASES } from "./clock";
import { FAR_SURFACES } from "./farTextures";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
type Ctx = CanvasRenderingContext2D;

/** A deck in two tones, so you can judge a putt on it, with something of its own on each square. */
function deck(key: string, a: string, b: string, detail: (ctx: Ctx, x: number, y: number, light: boolean) => void) {
  return canvasTexture(`space:${key}`, 256, 256, (ctx) => {
    for (const [x, y, light] of [[0, 0, true], [128, 128, true], [128, 0, false], [0, 128, false]] as const) {
      ctx.fillStyle = light ? a : b;
      ctx.fillRect(x, y, 128, 128);
      detail(ctx, x, y, light);
    }
  });
}
/** Arrivals: pale green lounge tiles. */
export const loungeTexture = () =>
  deck("lounge", "#c9f2e3", "#a5dfcb", (ctx, x, y, light) => {
    ctx.strokeStyle = light ? "rgba(120,196,172,0.55)" : "rgba(226,255,246,0.5)";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 5, y + 5, 118, 118);
    ctx.beginPath();
    ctx.arc(x + 64, y + 64, 9, 0, 7);
    ctx.stroke();
  });
/** Baggage reclaim: worn yellow matting. */
export const baggageTexture = () =>
  deck("baggage", "#ffe2a0", "#f6cd7c", (ctx, x, y, light) => {
    ctx.fillStyle = light ? "rgba(222,172,88,0.35)" : "rgba(255,240,200,0.4)";
    for (let i = 0; i < 8; i++) light ? ctx.fillRect(x, y + 5 + i * 16, 128, 4) : ctx.fillRect(x + 5 + i * 16, y, 4, 128);
  });
/** Round the lift shaft: lilac plates, bolted down. */
export const gravdeckTexture = () =>
  deck("gravdeck", "#d9d2ff", "#bfb5f4", (ctx, x, y) => {
    ctx.strokeStyle = "rgba(124,108,200,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, 126, 126);
    ctx.fillStyle = "rgba(108,92,186,0.55)";
    for (const [u, v] of [[14, 14], [114, 14], [14, 114], [114, 114]]) {
      ctx.beginPath();
      ctx.arc(x + u, y + v, 4, 0, 7);
      ctx.fill();
    }
  });
/** Bare plating with a tread on it. */
export const platingTexture = () =>
  canvasTexture("space:plating", 256, 256, (ctx) => {
    ctx.fillStyle = "#aab4c8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#c9d1e0";
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        ctx.save();
        ctx.translate(16 + i * 32, 16 + j * 32);
        ctx.rotate((i + j) % 2 ? Math.PI / 4 : -Math.PI / 4);
        ctx.fillRect(-9, -2.5, 18, 5);
        ctx.restore();
      }
  });
/** Velcro: dark, fuzzy and orange at the seams. */
export const gripTexture = () =>
  canvasTexture("space:grip", 256, 256, (ctx) => {
    const r = rng(77);
    ctx.fillStyle = "#4b3f63";
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 1300; i++) {
      ctx.strokeStyle = ["#6a5a8a", "#392f4d", "#8170a4"][i % 3];
      ctx.beginPath();
      ctx.arc(r() * 256, r() * 256, 3 + r() * 3, r() * 6, r() * 6 + 3);
      ctx.stroke();
    }
    ctx.fillStyle = "#ff9a3d";
    ctx.fillRect(0, 0, 256, 10);
  });
/** The hall's own floor: dark plates, so the course stands out on it. */
export const hallTexture = () =>
  canvasTexture("space:hall", 512, 512, (ctx) => {
    const r = rng(19);
    ctx.fillStyle = "#46507a";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = ["#4a5582", "#424c74", "#4e5a88"][Math.floor(r() * 3)];
        ctx.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
        ctx.fillStyle = "rgba(160,176,226,0.35)";
        for (const [u, v] of [[14, 14], [114, 14], [14, 114], [114, 114]]) ctx.fillRect(i * 128 + u - 2, j * 128 + v - 2, 4, 4);
      }
    ctx.strokeStyle = "rgba(110,226,224,0.28)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
  });
/** The rails round the course: white panels with a stripe. */
export const hullTexture = () =>
  canvasTexture("space:hull", 128, 64, (ctx) => {
    ctx.fillStyle = "#f3f6fc";
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#ff8a3d";
    ctx.fillRect(0, 24, 128, 11);
    ctx.fillStyle = "#c3ccdf";
    ctx.fillRect(0, 0, 3, 64);
  });
/** Stand here. */
export const footprintsTexture = () =>
  canvasTexture("space:feet", 256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = "#ffcf3f";
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "#2a2638";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, 7);
    ctx.stroke();
    ctx.fillStyle = "#2a2638";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(128 + s * 34, 104, 22, 40, s * 0.12, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(128 + s * 30, 172, 17, 20, 0, 0, 7);
      ctx.fill();
    }
  });
/** Black and yellow, for things that move. */
export const hazardTexture = () =>
  canvasTexture("space:hazard", 128, 128, (ctx) => {
    ctx.fillStyle = "#ffcf3f";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#2a2638";
    for (let i = -2; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, 128);
      ctx.lineTo(i * 64 + 32, 128);
      ctx.lineTo(i * 64 + 160, 0);
      ctx.lineTo(i * 64 + 128, 0);
      ctx.fill();
    }
  });
/** The rubber belt, in slats. */
export const beltTexture = () =>
  canvasTexture("space:belt", 64, 64, (ctx) => {
    ctx.fillStyle = "#373349";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#4b465f";
    ctx.fillRect(0, 0, 64, 26);
    ctx.fillStyle = "#6a6485";
    ctx.fillRect(28, 6, 8, 14);
  });

/** Words on a panel. `lines` are fitted to its width. */
export function panelTexture(key: string, w: number, h: number, lines: { text: string; size: number; colour?: string }[], back = "#1c2348", edge = "#6ee2e0") {
  return canvasTexture(`space:panel:${key}`, w, h, (ctx) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const all = lines.reduce((a, l) => a + l.size * 1.25, 0);
    let y = (h - all) / 2;
    for (const l of lines) {
      ctx.font = `${l.size}px ${faceOf("space")}`;
      ctx.fillStyle = l.colour ?? "#f4f8ff";
      ctx.fillText(l.text, w / 2, y + l.size * 0.65, w - 40);
      y += l.size * 1.25;
    }
  });
}

// ------------------------------------------------------------------ the X-ray

const CELL = 256;
const GLOW = "#8dfff0";
/** What the X-ray sees in each case, `c` counting on from the empty one. */
function contents(ctx: Ctx, c: number) {
  ctx.fillStyle = ctx.strokeStyle = GLOW;
  ctx.lineWidth = 9;
  ctx.lineCap = ctx.lineJoin = "round";
  const blob = (x: number, y: number, rx: number, ry = rx, a = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, a, 0, 7);
    ctx.fill();
  };
  const line = (...p: [number, number][]) => {
    ctx.beginPath();
    p.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  };
  if (c === 1) {
    // A rubber chicken.
    blob(-6, 8, 40, 22, 0.25);
    line([24, 0], [48, -26]);
    blob(54, -32, 13);
    line([64, -32], [76, -28]);
    line([-34, 14], [-62, 34]);
    line([-30, 20], [-54, 46]);
  } else if (c === 2) {
    blob(-34, 12, 32);
    blob(36, 12, 32);
    ctx.fillStyle = "#0b2a3c";
    for (const x of [-34, 36]) for (const [u, v] of [[-8, 2], [6, -2], [0, 14]]) blob(x + u, v, 5);
  } else if (c === 3) {
    // A tuba.
    line([-58, -26], [-26, -26], [-26, 30], [26, 30], [26, -10]);
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(-2, -48);
    ctx.lineTo(62, -48);
    ctx.lineTo(40, -6);
    ctx.fill();
    for (const x of [-10, 4]) line([x, -4], [x, 14]);
  } else if (c === 4) {
    // A teapot.
    blob(0, 12, 38, 30);
    line([34, 14], [56, -4], [64, -16]);
    ctx.beginPath();
    ctx.arc(-42, 10, 18, 0, 7);
    ctx.stroke();
    blob(0, -24, 8);
  } else if (c === 5) {
    ctx.strokeRect(-46, -22, 92, 60);
    ctx.strokeRect(-30, -6, 60, 32);
    line([-14, -22], [-14, -36], [14, -36], [14, -22]);
  }
}
/** The whole belt's worth, side by side, in the order they come round. */
export function xrayStrip(empty: number) {
  return canvasTexture(`space:xray:${empty}`, CELL * CASES, CELL * 0.75, (ctx) => {
    const h = CELL * 0.75;
    ctx.fillStyle = "#0b2a3c";
    ctx.fillRect(0, 0, CELL * CASES, h);
    for (let k = 0; k < CASES; k++) {
      ctx.save();
      // (They go by from right to left, so the next one along is to the right: that's the case behind.)
      const i = (CASES - k) % CASES;
      ctx.translate((k + 0.5) * CELL, h / 2);
      ctx.fillStyle = "rgba(60,170,190,0.35)";
      ctx.strokeStyle = "#3fb8c4";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(-92, -58, 184, 120, 16);
      ctx.fill();
      ctx.stroke();
      ctx.strokeRect(-24, -74, 48, 16);
      contents(ctx, (i - empty + CASES) % CASES);
      ctx.restore();
    }
    ctx.fillStyle = "rgba(120,255,240,0.07)";
    for (let y = 0; y < h; y += 8) ctx.fillRect(0, y, CELL * CASES, 3);
  });
}

// ------------------------------------------------------------------ out there

/** The Moon, craters and all (wrapped round a sphere). */
export const moonTexture = () =>
  canvasTexture("space:moon", 1024, 512, (ctx) => {
    const r = rng(5);
    ctx.fillStyle = "#d9d6e6";
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = "rgba(150,146,176,0.22)";
      ctx.beginPath();
      ctx.ellipse(r() * 1024, 90 + r() * 330, 40 + r() * 90, 25 + r() * 50, r() * 3, 0, 7);
      ctx.fill();
    }
    for (let i = 0; i < 190; i++) {
      const [x, y, s] = [r() * 1024, 40 + r() * 430, 4 + r() ** 3 * 34];
      ctx.fillStyle = "#b3aec8";
      ctx.beginPath();
      ctx.arc(x, y, s, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#c6c2d8";
      ctx.beginPath();
      ctx.arc(x + s * 0.12, y + s * 0.16, s * 0.82, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = Math.max(1, s * 0.1);
      ctx.beginPath();
      ctx.arc(x, y, s, 0.4, 2.2);
      ctx.stroke();
    }
  });
/** Home. */
export const earthTexture = () =>
  canvasTexture("space:earth", 1024, 512, (ctx) => {
    const r = rng(11);
    ctx.fillStyle = "#2f86dd";
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [r() * 1024, 110 + r() * 290];
      ctx.fillStyle = i % 3 ? "#58b356" : "#9cc25a";
      for (let k = 0; k < 9; k++) {
        ctx.beginPath();
        ctx.ellipse(x + (r() - 0.5) * 130, y + (r() - 0.5) * 100, 18 + r() * 40, 14 + r() * 26, r() * 3, 0, 7);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 1024, 34);
    ctx.fillRect(0, 482, 1024, 30);
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.beginPath();
      ctx.ellipse(r() * 1024, 50 + r() * 410, 40 + r() * 70, 6 + r() * 9, (r() - 0.5) * 0.4, 0, 7);
      ctx.fill();
    }
  });
/** Lit windows, for things a long way off. */
export const windowsTexture = () =>
  canvasTexture("space:windows", 256, 64, (ctx) => {
    ctx.fillStyle = "#dfe5f4";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#b9c3dc";
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 54, 256, 10);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i === 5 ? "#5b6690" : "#ffd98a";
      ctx.beginPath();
      ctx.roundRect(i * 32 + 6, 20, 20, 22, 6);
      ctx.fill();
    }
  });

export const unlit = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });

// ------------------------------------------------------------------ the ring, and outside

/** The canteen: coral and cream lino. */
const canteenTexture = () =>
  deck("canteen", "#ffe9d2", "#ffbfa3", (ctx, x, y, light) => {
    ctx.fillStyle = light ? "rgba(255,170,130,0.5)" : "rgba(255,240,220,0.55)";
    for (const [u, v] of [[32, 32], [96, 32], [32, 96], [96, 96]]) {
      ctx.beginPath();
      ctx.arc(x + u, y + v, 5, 0, 7);
      ctx.fill();
    }
  });
/** The farm's path: springy green matting. */
const farmTexture = () =>
  deck("farm", "#c4ec9c", "#a4dc7c", (ctx, x, y, light) => {
    ctx.strokeStyle = light ? "rgba(120,190,80,0.45)" : "rgba(225,255,190,0.5)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 16 + i * 32, y + 12);
      ctx.lineTo(x + 16 + i * 32, y + 116);
      ctx.stroke();
    }
  });
/** What the corn's growing in, with straw trodden into it. */
const soilTexture = () =>
  canvasTexture("space:soil", 256, 256, (ctx) => {
    const r = rng(31);
    ctx.fillStyle = "#d9b566";
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineWidth = 3;
    for (let i = 0; i < 420; i++) {
      ctx.strokeStyle = ["#eccf86", "#c49c4c", "#f5dea0"][i % 3];
      const [x, y, a] = [r() * 256, r() * 256, (r() - 0.5) * 1.2];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20);
      ctx.stroke();
    }
  });
/** Compost: dark, lumpy, and best not walked in. */
const compostTexture = () =>
  canvasTexture("space:compost", 256, 256, (ctx) => {
    const r = rng(13);
    ctx.fillStyle = "#5b3d2e";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = ["#74503c", "#462e22", "#8a6248", "#6f8f45"][i % 9 === 0 ? 3 : i % 3];
      ctx.beginPath();
      ctx.ellipse(r() * 256, r() * 256, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7);
      ctx.fill();
    }
  });
/** The freezer: frosty tiles. */
const cryoTexture = () =>
  deck("cryo", "#def4ff", "#b7dffa", (ctx, x, y, light) => {
    ctx.strokeStyle = light ? "rgba(130,190,235,0.6)" : "rgba(245,253,255,0.8)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(x + 64 - Math.cos(a) * 17, y + 64 - Math.sin(a) * 17);
      ctx.lineTo(x + 64 + Math.cos(a) * 17, y + 64 + Math.sin(a) * 17);
      ctx.stroke();
    }
  });
/** Rubber safety matting, with studs. */
const mattingTexture = () =>
  canvasTexture("space:matting", 256, 256, (ctx) => {
    ctx.fillStyle = "#3a3d55";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        ctx.fillStyle = "#262940";
        ctx.beginPath();
        ctx.arc(17 + i * 32, 18 + j * 32, 10, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#5f6488";
        ctx.beginPath();
        ctx.arc(15 + i * 32, 15 + j * 32, 9, 0, 7);
        ctx.fill();
      }
  });
/** The walkway outside. */
const hullplateTexture = () =>
  deck("hullplate", "#e3ebfb", "#c3d1ee", (ctx, x, y) => {
    ctx.strokeStyle = "rgba(110,130,180,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, 126, 126);
    ctx.fillStyle = "rgba(96,116,170,0.6)";
    for (const [u, v] of [[12, 12], [116, 12], [12, 116], [116, 116]]) ctx.fillRect(x + u - 3, y + v - 3, 6, 6);
  });
/** Solar panels. */
const solarTexture = () =>
  canvasTexture("space:solar", 256, 256, (ctx) => {
    ctx.fillStyle = "#2f5fc4";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#3a70dc" : "#3468d0";
        ctx.fillRect(i * 64 + 3, j * 64 + 3, 58, 58);
        ctx.fillStyle = "rgba(190,220,255,0.28)";
        ctx.beginPath();
        ctx.moveTo(i * 64 + 3, j * 64 + 40);
        ctx.lineTo(i * 64 + 40, j * 64 + 3);
        ctx.lineTo(i * 64 + 54, j * 64 + 3);
        ctx.lineTo(i * 64 + 3, j * 64 + 54);
        ctx.fill();
      }
    ctx.strokeStyle = "#a9c6f5";
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, 254, 254);
  });
/** What each of these surfaces looks like. */
export const STATION = { canteen: canteenTexture, farm: farmTexture, soil: soilTexture, compost: compostTexture, cryo: cryoTexture, matting: mattingTexture, hullplate: hullplateTexture, solar: solarTexture, ...FAR_SURFACES };

/** The ring's own floor. */
export const galleyTexture = () =>
  canvasTexture("space:galley", 512, 512, (ctx) => {
    ctx.fillStyle = "#3f6a72";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#44727a" : "#3b646c";
        ctx.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
      }
    ctx.fillStyle = "rgba(255,170,90,0.35)";
    ctx.fillRect(0, 250, 512, 10);
  });
/** The outside of the hull. */
export const outsideTexture = () =>
  canvasTexture("space:outside", 512, 512, (ctx) => {
    const r = rng(23);
    ctx.fillStyle = "#59638a";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = ["#626d96", "#5c668e", "#68739e"][Math.floor(r() * 3)];
        ctx.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        if (r() < 0.3) {
          ctx.fillStyle = "#4a5377";
          ctx.fillRect(i * 128 + 24, j * 128 + 24, 50 + r() * 40, 30 + r() * 40);
        }
      }
  });
/** A mirror, with a sky in it. */
export const mirrorTexture = () =>
  canvasTexture("space:mirror", 128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, "#f4fbff");
    g.addColorStop(0.5, "#a7dcff");
    g.addColorStop(1, "#e8f7ff");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(18, 0, 14, 128);
    ctx.fillRect(40, 0, 5, 128);
  });
