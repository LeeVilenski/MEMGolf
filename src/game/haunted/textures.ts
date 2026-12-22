// The Haunted Mansion's surfaces, drawn on canvases like the rest of the game's.
import type * as THREE from "three";
import { canvasTexture, repeated } from "../textures";

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
type Ctx = CanvasRenderingContext2D;

/** Soft blotches that wrap round the edges, so the texture tiles. */
function blotches(ctx: Ctx, size: number, r: () => number, n: number, colours: string[], lo: number, hi: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * size;
    const y = r() * size;
    const k = lo + r() * (hi - lo);
    ctx.fillStyle = colours[Math.floor(r() * colours.length)];
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        if (x + ox < -k || x + ox > size + k || y + oy < -k || y + oy > size + k) continue;
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, k, k * 0.7, i, 0, Math.PI * 2);
        ctx.fill();
      }
  }
}

/** The drive: pale raked gravel, in a faint chequer so you can judge a putt on it. */
export function driveTexture(raked = true) {
  return canvasTexture(raked ? "haunt:drive" : "haunt:gravel", 256, 256, (ctx) => {
    const r = rng(11);
    ctx.fillStyle = "#a79a92";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#988b85";
    if (raked) {
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillRect(128, 128, 128, 128);
    }
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = ["#c4b8ac", "#857a78", "#b5a99f", "#746a6c", "#d3c8ba"][Math.floor(r() * 5)];
      ctx.beginPath();
      ctx.arc(r() * 256, r() * 256, 0.7 + r() * 1.1, 0, 7);
      ctx.fill();
    }
  });
}

/** The churchyard's clipped grass, in the usual chequer but the green of old bottles. */
export function mossTexture() {
  return canvasTexture("haunt:moss", 256, 256, (ctx) => {
    const r = rng(5);
    ctx.fillStyle = "#4f8f5e";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#458254";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = r() < 0.5 ? "rgba(20,60,45,0.3)" : "rgba(150,205,140,0.22)";
      ctx.fillRect(r() * 256, r() * 256, 1.2, 3 + r() * 4);
    }
  });
}

/** Old grass nobody has cut: the grounds. */
export function wildGrassTexture() {
  return canvasTexture("haunt:grass", 256, 256, (ctx) => {
    const r = rng(77);
    ctx.fillStyle = "#33483f";
    ctx.fillRect(0, 0, 256, 256);
    blotches(ctx, 256, r, 26, ["rgba(44,66,52,0.6)", "rgba(40,50,56,0.6)", "rgba(70,72,50,0.35)"], 14, 46);
    for (let i = 0; i < 5200; i++) {
      ctx.strokeStyle = ["#263a35", "#466052", "#5b6d55", "#2d3f44", "#77795a"][Math.floor(r() * r() * 5)];
      ctx.lineWidth = 1.1;
      const x = r() * 256;
      const y = r() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 5, y - 4 - r() * 7);
      ctx.stroke();
    }
    // Fallen leaves.
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = ["#8a4f2c", "#a5672f", "#6b3a2c"][i % 3];
      ctx.save();
      ctx.translate(r() * 256, r() * 256);
      ctx.rotate(r() * 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 1.8, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  });
}

/** Porch boards: grey, cracked and worn pale down the middle. (Boards run along the porch.) */
export function porchTexture() {
  return canvasTexture("haunt:porch", 512, 256, (ctx) => {
    const r = rng(41);
    for (let i = 0; i < 4; i++) {
      const y = i * 64;
      const v = [0, 10, -8, 5][i];
      ctx.fillStyle = `rgb(${134 + v},${112 + v},${104 + v})`;
      ctx.fillRect(0, y, 512, 64);
      for (let k = 0; k < 26; k++) {
        ctx.strokeStyle = r() < 0.6 ? "rgba(60,42,44,0.35)" : "rgba(190,170,152,0.3)";
        ctx.lineWidth = 0.8 + r() * 1.4;
        const yy = y + 4 + r() * 56;
        const x = r() * 512;
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.bezierCurveTo(x + 40, yy + (r() - 0.5) * 5, x + 80, yy + (r() - 0.5) * 5, x + 60 + r() * 120, yy);
        ctx.stroke();
      }
      ctx.fillStyle = "#33262c";
      ctx.fillRect(0, y, 512, 3);
      const j = (i * 197 + 90) % 512;
      ctx.fillRect(j, y, 3, 64);
      ctx.fillStyle = "#261c22";
      for (const n of [j - 9, j + 10]) for (const m of [16, 48]) ctx.fillRect(n, y + m, 3, 3);
    }
  });
}

/** The hall carpet: wine red with a gold and black lattice of eyes, if you look closely. */
export function hallTexture() {
  return canvasTexture("haunt:hall", 256, 256, (ctx) => {
    ctx.fillStyle = "#7c1f33";
    ctx.fillRect(0, 0, 256, 256);
    const eye = (x: number, y: number, s: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = "#5c1226";
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.lineTo(46, 0);
      ctx.lineTo(0, 46);
      ctx.lineTo(-46, 0);
      ctx.fill();
      ctx.strokeStyle = "#c9973f";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#d9a94e";
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(0, -20, 24, 0);
      ctx.quadraticCurveTo(0, 20, -24, 0);
      ctx.fill();
      ctx.fillStyle = "#2a0d1c";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, 7);
      ctx.fill();
      ctx.restore();
    };
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) eye(x, y, 1);
    ctx.strokeStyle = "#a8432f";
    ctx.lineWidth = 5;
    for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) {
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, 7);
      ctx.stroke();
      ctx.fillStyle = "#c9973f";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, 7);
      ctx.fill();
    }
  });
}

/** Mossy old churchyard stone. */
export function graveyardTexture() {
  return canvasTexture("haunt:stone", 256, 64, (ctx) => {
    const r = rng(8);
    ctx.fillStyle = "#3f424d";
    ctx.fillRect(0, 0, 256, 64);
    const tones = ["#858896", "#747785", "#94969f", "#6a6e7e", "#7e8790"];
    let i = 0;
    for (let row = 0; row < 2; row++) {
      let x = row ? -20 : 0;
      while (x < 256) {
        const w = 38 + r() * 26;
        ctx.fillStyle = tones[i++ % 5];
        ctx.beginPath();
        ctx.roundRect(x + 1.5, row * 32 + 1.5, w - 3, 29, 5);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.13)";
        ctx.fillRect(x + 5, row * 32 + 3, w - 11, 3);
        x += w;
      }
    }
    for (let k = 0; k < 60; k++) {
      ctx.fillStyle = ["rgba(74,112,70,0.55)", "rgba(98,132,78,0.4)", "rgba(40,48,62,0.35)"][k % 3];
      ctx.beginPath();
      ctx.ellipse(r() * 256, r() < 0.6 ? r() * 12 : r() * 64, 3 + r() * 9, 2 + r() * 3, 0, 0, 7);
      ctx.fill();
    }
  });
}

/** The mansion's own woodwork: nearly black, with a purple bloom, and carved. */
export function ebonyTexture() {
  return canvasTexture("haunt:ebony", 256, 64, (ctx) => {
    ctx.fillStyle = "#4a3340";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#35232f";
    ctx.fillRect(0, 0, 256, 6);
    ctx.fillRect(0, 56, 256, 8);
    for (let x = 0; x < 256; x += 64) {
      ctx.fillStyle = "#5c4150";
      ctx.fillRect(x + 6, 14, 52, 34);
      ctx.fillStyle = "#3d2936";
      ctx.fillRect(x + 10, 18, 44, 26);
      ctx.fillStyle = "#6f5060";
      ctx.beginPath();
      ctx.moveTo(x + 32, 21);
      ctx.lineTo(x + 46, 31);
      ctx.lineTo(x + 32, 41);
      ctx.lineTo(x + 18, 31);
      ctx.fill();
    }
  });
}

/** The house's clapboards: paint that was lilac once, peeling to grey. */
export function clapboardTexture() {
  return canvasTexture("haunt:boards", 256, 256, (ctx) => {
    const r = rng(19);
    for (let i = 0; i < 8; i++) {
      const v = (i % 3) * 5;
      ctx.fillStyle = `rgb(${104 + v},${98 + v},${126 + v})`;
      ctx.fillRect(0, i * 32, 256, 32);
      ctx.fillStyle = "rgba(20,14,34,0.55)";
      ctx.fillRect(0, i * 32 + 28, 256, 4);
      ctx.fillStyle = "rgba(210,205,235,0.18)";
      ctx.fillRect(0, i * 32, 256, 2);
    }
    for (let k = 0; k < 44; k++) {
      const row = Math.floor(r() * 8);
      ctx.fillStyle = r() < 0.5 ? "rgba(72,64,78,0.7)" : "rgba(130,122,136,0.5)";
      const x = r() * 256;
      ctx.beginPath();
      ctx.moveTo(x, row * 32 + 4 + r() * 8);
      for (let j = 1; j < 6; j++) ctx.lineTo(x + j * (4 + r() * 7), row * 32 + 4 + r() * 20);
      ctx.lineTo(x + 6, row * 32 + 27);
      ctx.fill();
    }
  });
}

/** Fish-scale roof slates, a few of them gone. */
export function slateTexture() {
  return canvasTexture("haunt:slate", 256, 256, (ctx) => {
    const r = rng(63);
    ctx.fillStyle = "#1c1b2e";
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 8; row >= -1; row--)
      for (let c = -1; c < 9; c++) {
        const x = c * 32 + (row % 2 ? 16 : 0);
        const y = row * 32;
        const seed = (((row + 8) % 8) * 13 + ((c + 8) % 8) * 7) % 11;
        if (seed === 3 && r() < 0.6) continue;
        ctx.fillStyle = ["#3d3d5c", "#45456a", "#363753", "#4b4a6c", "#3a4260"][seed % 5];
        ctx.beginPath();
        ctx.moveTo(x + 1, y);
        ctx.lineTo(x + 31, y);
        ctx.lineTo(x + 31, y + 24);
        ctx.arc(x + 16, y + 24, 15, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = "rgba(170,175,215,0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + 16, y + 24, 14, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
  });
}

/** The great hall's flagstones: big grey-violet squares, dark and light, worn at the corners. */
export function flagsTexture() {
  return canvasTexture("haunt:flags", 256, 256, (ctx) => {
    const r = rng(77);
    ctx.fillStyle = "#39364a";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const v = Math.floor(r() * 9);
        const [a, b, c] = (i + j) % 2 ? [102, 99, 122] : [126, 121, 141];
        ctx.fillStyle = `rgb(${a + v},${b + v},${c + v})`;
        ctx.beginPath();
        ctx.roundRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61, 5);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.07)";
        ctx.fillRect(i * 64 + 4, j * 64 + 3, 56, 3);
        for (let k = 0; k < 9; k++) {
          ctx.fillStyle = r() < 0.5 ? "rgba(40,36,58,0.22)" : "rgba(200,196,220,0.16)";
          ctx.fillRect(i * 64 + 6 + r() * 50, j * 64 + 6 + r() * 50, 2 + r() * 5, 2 + r() * 2);
        }
      }
    ctx.strokeStyle = "rgba(35,30,50,0.6)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(70, 10);
    ctx.lineTo(92, 34);
    ctx.lineTo(88, 62);
    ctx.moveTo(200, 190);
    ctx.lineTo(180, 214);
    ctx.lineTo(186, 250);
    ctx.stroke();
  });
}

/** The tablecloth: ivory damask, in a chequer so you can judge a putt on it, with a few old stains. */
export function clothTexture() {
  return canvasTexture("haunt:cloth", 256, 256, (ctx) => {
    const r = rng(29);
    ctx.fillStyle = "#e9dfc8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#dccfb6";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = "rgba(150,128,100,0.35)";
    ctx.lineWidth = 2;
    for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
      ctx.beginPath();
      for (let a = 0; a < 8; a++) {
        const t = (a / 8) * Math.PI * 2;
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(t - 0.3) * 24, y + Math.sin(t - 0.3) * 24, x + Math.cos(t) * 40, y + Math.sin(t) * 40);
      }
      ctx.stroke();
    }
    blotches(ctx, 256, r, 3, ["rgba(120,40,50,0.18)", "rgba(110,80,50,0.16)"], 5, 11);
  });
}

/** The ballroom floor: a basket of honey and walnut, scuffed by a hundred years of the same waltz. */
export function parquetTexture() {
  return canvasTexture("haunt:parquet", 256, 256, (ctx) => {
    const r = rng(101);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const flip = (i + j) % 2 === 0;
        for (let k = 0; k < 4; k++) {
          const v = Math.floor(r() * 16) - 8;
          ctx.fillStyle = flip ? `rgb(${133 + v},${102 + v},${96 + v})` : `rgb(${108 + v},${82 + v},${88 + v})`;
          if (flip) ctx.fillRect(i * 64, j * 64 + k * 16, 64, 15);
          else ctx.fillRect(i * 64 + k * 16, j * 64, 15, 64);
        }
        ctx.strokeStyle = "#3b2a36";
        ctx.lineWidth = 2;
        ctx.strokeRect(i * 64, j * 64, 64, 64);
      }
    ctx.strokeStyle = "rgba(235,215,205,0.14)";
    for (let k = 0; k < 16; k++) {
      ctx.lineWidth = 1 + r() * 1.5;
      ctx.beginPath();
      ctx.arc(r() * 256, r() * 256, 20 + r() * 60, r() * 6, r() * 6 + 0.7);
      ctx.stroke();
    }
  });
}

/** Damask wallpaper with the odd strip hanging off. */
export function wallpaperTexture() {
  return canvasTexture("haunt:paper", 256, 256, (ctx) => {
    ctx.fillStyle = "#3f5a55";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#4b6a62";
    for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 256);
    const motif = (x: number, y: number) => {
      ctx.fillStyle = "#7d9a80";
      // A bat, or a flower: it depends how long you look.
      ctx.beginPath();
      ctx.moveTo(x, y - 20);
      ctx.quadraticCurveTo(x + 9, y - 8, x + 26, y - 14);
      ctx.quadraticCurveTo(x + 16, y + 2, x + 18, y + 12);
      ctx.quadraticCurveTo(x + 8, y + 4, x, y + 20);
      ctx.quadraticCurveTo(x - 8, y + 4, x - 18, y + 12);
      ctx.quadraticCurveTo(x - 16, y + 2, x - 26, y - 14);
      ctx.quadraticCurveTo(x - 9, y - 8, x, y - 20);
      ctx.fill();
    };
    for (const [x, y] of [[64, 64], [192, 192], [64, 320], [192, -64]]) motif(x, y);
    for (const [x, y] of [[0, 192], [256, 192], [128, 64]]) motif(x, y);
  });
}

/** A lit window: old gold glass in leads, brighter in the middle, with a tattered curtain either side. */
export function windowTexture(kind: "plain" | "figure" | "dark" = "plain") {
  return canvasTexture(`haunt:window:${kind}`, 128, 256, (ctx) => {
    const g = ctx.createRadialGradient(64, 150, 8, 64, 130, 140);
    if (kind === "dark") {
      g.addColorStop(0, "#2b3357");
      g.addColorStop(1, "#161a33");
    } else {
      g.addColorStop(0, "#fff0b0");
      g.addColorStop(0.45, "#ffc04d");
      g.addColorStop(1, "#c9621f");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    if (kind === "figure") {
      // Somebody tall, looking out.
      ctx.fillStyle = "#3a1a1c";
      ctx.beginPath();
      ctx.ellipse(66, 112, 13, 17, 0, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(60, 122);
      ctx.quadraticCurveTo(34, 138, 34, 256);
      ctx.lineTo(98, 256);
      ctx.quadraticCurveTo(98, 138, 72, 122);
      ctx.fill();
      ctx.fillRect(52, 84, 28, 20);
      ctx.fillRect(44, 101, 44, 5);
    }
    if (kind !== "dark") {
      ctx.fillStyle = "rgba(94,28,36,0.85)";
      for (const s of [0, 1]) {
        ctx.save();
        if (s) {
          ctx.translate(128, 0);
          ctx.scale(-1, 1);
        }
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(48, 0);
        ctx.quadraticCurveTo(20, 60, 24, 150);
        for (let i = 0; i < 5; i++) ctx.lineTo(24 - i * 6 + 3, i % 2 ? 214 : 190);
        ctx.lineTo(0, 200);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = kind === "dark" ? "#0f1226" : "#33191c";
    ctx.fillRect(61, 0, 6, 256);
    for (const y of [70, 160]) ctx.fillRect(0, y, 128, 6);
    if (kind === "dark") {
      // A cracked pane catching the moon.
      ctx.strokeStyle = "rgba(180,200,255,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(74, 84);
      ctx.lineTo(96, 110);
      ctx.lineTo(90, 130);
      ctx.moveTo(96, 110);
      ctx.lineTo(120, 104);
      ctx.stroke();
    }
  });
}

/** A soft round glow (white: tint it). */
export function glowTexture() {
  return canvasTexture("haunt:glow", 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.5)");
    g.addColorStop(0.6, "rgba(255,255,255,0.13)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** A drift of mist: lots of soft puffs, clear at the edges. */
export function mistTexture() {
  return canvasTexture("haunt:mist", 256, 256, (ctx) => {
    const r = rng(29);
    for (let i = 0; i < 60; i++) {
      const a = r() * 7;
      const d = Math.sqrt(r()) * 78;
      const x = 128 + Math.cos(a) * d;
      const y = 128 + Math.sin(a) * d;
      const s = 18 + r() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, "rgba(255,255,255,0.16)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
  });
}

const wrap = (ctx: Ctx, text: string, width: number) => {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    if (line && ctx.measureText(`${line} ${w}`).width > width) {
      out.push(line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  return [...out, line];
};

/** A headstone's face. Names are carved in, then gone over in moss. */
export function epitaphTexture(name: string, line = "") {
  return canvasTexture(`haunt:epitaph:${name}:${line}`, 256, 320, (ctx) => {
    const r = rng(name.length * 31 + 7);
    ctx.fillStyle = "#8f93a1";
    ctx.fillRect(0, 0, 256, 320);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = ["rgba(70,78,96,0.18)", "rgba(180,184,196,0.2)", "rgba(80,116,78,0.22)"][i % 3];
      ctx.beginPath();
      ctx.ellipse(r() * 256, r() * 320, 6 + r() * 26, 4 + r() * 14, r() * 3, 0, 7);
      ctx.fill();
    }
    ctx.textAlign = "center";
    const carve = (t: string, y: number) => {
      ctx.fillStyle = "rgba(225,230,240,0.6)";
      ctx.fillText(t, 129.5, y + 2);
      ctx.fillStyle = "#2c2f3d";
      ctx.fillText(t, 128, y);
    };
    ctx.font = "italic 26px Georgia, serif";
    carve("Here lies", 86);
    ctx.font = `bold ${name.length > 12 ? 36 : 46}px Georgia, serif`;
    const lines = wrap(ctx, name, 220);
    lines.forEach((l, i) => carve(l, 142 + i * 44));
    ctx.font = "italic 24px Georgia, serif";
    if (line) wrap(ctx, line, 210).forEach((l, i) => carve(l, 156 + lines.length * 44 + i * 28));
  });
}

/** Wrought letters for over the gate (clear behind). */
export function gateNameTexture(text: string) {
  return canvasTexture(`haunt:gate:${text}`, 1024, 160, (ctx) => {
    ctx.clearRect(0, 0, 1024, 160);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 112px Georgia, 'Times New Roman', serif";
    const n = text.length;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) / n;
      ctx.save();
      ctx.translate(512 + u * 960, 84);
      ctx.rotate(((i * 37) % 7) * 0.012 - 0.036 + (i === 6 ? 0.16 : 0));
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text[i], 0, i === 6 ? 7 : 0);
      ctx.restore();
    }
  });
}

/** The tower clock's face (the hands are separate). */
export function clockFaceTexture() {
  return canvasTexture("haunt:clock", 256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    g.addColorStop(0, "#fff3c2");
    g.addColorStop(0.7, "#ffd87a");
    g.addColorStop(1, "#d98f35");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#3a1f22";
    ctx.strokeStyle = "#3a1f22";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, 7);
    ctx.stroke();
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((t, i) => {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.translate(128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94);
      ctx.rotate(a);
      ctx.fillText(t, 0, 0);
      ctx.restore();
    });
  });
}

const tiles = new Map<string, THREE.Texture>();
/** A texture tiled so many times each way: one copy for each tiling, so everything that uses it can be drawn together. */
export function tiled(tex: THREE.Texture, rx: number, ry: number) {
  const key = `${tex.uuid}:${rx}:${ry}`;
  let t = tiles.get(key);
  if (!t) tiles.set(key, (t = repeated(tex, rx, ry)));
  return t;
}

/** A tall ballroom window: the moon through old blue glass. */
export function moonWindowTexture() {
  return canvasTexture("haunt:moonwindow", 128, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#5f78c8");
    g.addColorStop(0.45, "#a9c4f7");
    g.addColorStop(1, "#46549a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#f2f6ff";
    ctx.beginPath();
    ctx.arc(80, 78, 22, 0, 7);
    ctx.fill();
    // Branches, scratching at it.
    ctx.strokeStyle = "#232a55";
    ctx.lineCap = "round";
    const branch = (x: number, y: number, a: number, l: number, w: number) => {
      if (l < 9) return;
      const x2 = x + Math.cos(a) * l;
      const y2 = y + Math.sin(a) * l;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      branch(x2, y2, a - 0.45, l * 0.72, w * 0.65);
      branch(x2, y2, a + 0.38, l * 0.66, w * 0.65);
    };
    branch(-4, 250, -1.15, 62, 8);
    ctx.fillStyle = "#1b1f42";
    for (const x of [40, 84]) ctx.fillRect(x, 0, 4, 256);
    for (const y of [60, 118, 176, 234]) ctx.fillRect(0, y, 128, 4);
  });
}
