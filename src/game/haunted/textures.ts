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
    ctx.fillStyle = "#58814f";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#4c7348";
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
export function hallTexture(green = false) {
  return canvasTexture(green ? "haunt:study" : "haunt:hall", 256, 256, (ctx) => {
    ctx.fillStyle = green ? "#2f6350" : "#7c1f33";
    ctx.fillRect(0, 0, 256, 256);
    const eye = (x: number, y: number, s: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = green ? "#1f4a3e" : "#5c1226";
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
    ctx.strokeStyle = green ? "#4f8a62" : "#a8432f";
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

/** Coloured glass in a lancet window: a saint (0), a skeleton (1), a moon and bats (2) or a rose (3). */
export function stainedTexture(kind: 0 | 1 | 2 | 3) {
  const round = kind === 3;
  return canvasTexture(`haunt:stained:${kind}`, 256, round ? 256 : 512, (ctx) => {
    const r = rng(41 + kind * 7);
    const H = round ? 256 : 512;
    const cs = [["#c8455e", "#e8a24a", "#4a78c8", "#5a4aa8"], ["#3f9a80", "#4a78c8", "#7a4ab0", "#d9a441"], ["#3a4fa8", "#5a3f9a", "#2f7a9a", "#8a4ab0"], ["#d04a6a", "#e8a24a", "#4a78c8", "#7a4ab0"]][kind];
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1b1426";
    ctx.lineWidth = 6;
    if (round) {
      ctx.fillStyle = "#1b1426";
      ctx.fillRect(0, 0, 256, 256);
      for (const [n, a, b] of [[16, 74, 122], [8, 30, 74]])
        for (let i = 0; i < n; i++) {
          const [p, q] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
          ctx.fillStyle = cs[(i + (n === 8 ? 1 : 0)) % 4];
          ctx.beginPath();
          ctx.arc(128, 128, b, p, q);
          ctx.arc(128, 128, a, q, p, true);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      ctx.fillStyle = "#ffe2a0";
      ctx.beginPath();
      ctx.arc(128, 128, 30, 0, 7);
      ctx.fill();
      ctx.stroke();
      return;
    }
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cs[Math.floor(r() * 4)];
        ctx.beginPath();
        ctx.moveTo(i * 64, j * 64 + (i % 2) * 20);
        ctx.lineTo(i * 64 + 64, j * 64 + ((i + 1) % 2) * 20);
        ctx.lineTo(i * 64 + 64, j * 64 + 64 + ((i + 1) % 2) * 20);
        ctx.lineTo(i * 64, j * 64 + 64 + (i % 2) * 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    const shape = (c: string, pts: [number, number][]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    const disc = (c: string, x: number, y: number, k: number) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, k, 0, 7);
      ctx.fill();
      ctx.stroke();
    };
    if (kind === 2) {
      disc("#fff0b8", 128, 180, 62);
      for (const [x, y] of [[70, 290], [180, 330], [110, 400]]) shape("#1f1830", [[x - 44, y - 10], [x - 20, y - 22], [x, y - 6], [x + 20, y - 22], [x + 44, y - 10], [x + 22, y + 4], [x, y + 16], [x - 22, y + 4]]);
      return;
    }
    disc("#ffe08a", 128, 160, 58);
    shape(kind ? "#4a4068" : "#e9d8b0", [[88, 220], [168, 220], [200, 470], [56, 470]]);
    disc(kind ? "#f3ecd8" : "#f0c8a8", 128, 164, 38);
    if (kind) {
      disc("#1b1426", 114, 160, 7);
      disc("#1b1426", 142, 160, 7);
    }
    shape("#d9a441", [[168, 150], [178, 150], [190, 470], [178, 470]]);
    if (kind) shape("#cdd6e6", [[172, 150], [110, 96], [90, 128], [176, 176]]);
  });
}

/** What somebody worked out on the laboratory's blackboard. */
export function sumsTexture() {
  return canvasTexture("haunt:sums", 256, 160, (ctx) => {
    ctx.fillStyle = "#24403c";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(20, 20, 120, 60);
    ctx.strokeStyle = ctx.fillStyle = "#e6f2ea";
    ctx.lineWidth = 2.5;
    ctx.font = "italic 20px Georgia, serif";
    ctx.fillText("E = m⚡²", 14, 34);
    ctx.fillText("ball + zap = ?", 14, 62);
    // The table, the cloud over it, and a dotted line right over to a flag.
    ctx.strokeRect(24, 116, 46, 8);
    ctx.beginPath();
    ctx.moveTo(30, 124);
    ctx.lineTo(30, 144);
    ctx.moveTo(64, 124);
    ctx.lineTo(64, 144);
    ctx.moveTo(52, 80);
    ctx.lineTo(42, 96);
    ctx.lineTo(52, 96);
    ctx.lineTo(44, 112);
    ctx.stroke();
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(54, 110);
    ctx.quadraticCurveTo(130, 40, 206, 138);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(210, 144);
    ctx.lineTo(210, 100);
    ctx.lineTo(230, 108);
    ctx.lineTo(210, 116);
    ctx.stroke();
  });
}

/** The laboratory's floor: old white tiles, some cracked, and some with something spilt on them. */
export function labTexture() {
  return canvasTexture("haunt:lab", 512, 512, (ctx) => {
    const r = rng(131);
    ctx.fillStyle = "#3d5552";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const v = Math.floor(r() * 14);
        const [a, b, c] = (i + j) % 2 ? [92, 122, 118] : [156, 180, 170];
        ctx.fillStyle = `rgb(${a + v},${b + v},${c + v})`;
        ctx.fillRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(i * 64 + 4, j * 64 + 4, 56, 4);
        if (r() < 0.14) {
          ctx.strokeStyle = "rgba(30,50,50,0.6)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(i * 64 + r() * 60, j * 64);
          ctx.lineTo(i * 64 + 20 + r() * 24, j * 64 + 32);
          ctx.lineTo(i * 64 + r() * 60, j * 64 + 63);
          ctx.stroke();
        }
      }
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = k % 3 ? "rgba(116,220,110,0.35)" : "rgba(150,90,190,0.3)";
      ctx.beginPath();
      ctx.ellipse(r() * 512, r() * 512, 14 + r() * 26, 10 + r() * 16, r() * 3, 0, 7);
      ctx.fill();
    }
  });
}

/** The attic's boards: wide, grey and dusty, with a trail through the dust where somebody walks. */
export function atticTexture() {
  return canvasTexture("haunt:attic", 512, 512, (ctx) => {
    const r = rng(57);
    ctx.fillStyle = "#3b3048";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++) {
      let y = -r() * 160;
      while (y < 512) {
        const l = 150 + r() * 170;
        const v = Math.floor(r() * 22);
        ctx.fillStyle = `rgb(${112 + v},${94 + v},${116 + v})`;
        ctx.fillRect(i * 64 + 1.5, y + 1.5, 61, l - 3);
        ctx.strokeStyle = "rgba(60,44,70,0.35)";
        ctx.lineWidth = 1.5;
        for (let g = 0; g < 4; g++) {
          const x = i * 64 + 8 + r() * 48;
          ctx.beginPath();
          ctx.moveTo(x, y + 6);
          ctx.bezierCurveTo(x + 6 * r(), y + l * 0.3, x - 6 * r(), y + l * 0.6, x + 3, y + l - 6);
          ctx.stroke();
        }
        ctx.fillStyle = "#2b2236";
        for (const [dx, dy] of [[10, 9], [54, 9], [10, l - 9], [54, l - 9]]) ctx.fillRect(i * 64 + dx - 2, y + dy - 2, 4, 4);
        y += l;
      }
    }
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = "rgba(210,200,230,0.07)";
      ctx.beginPath();
      ctx.ellipse(r() * 512, r() * 512, 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 7);
      ctx.fill();
    }
  });
}

/** The chapel's runner: deep plum with a gold border and a line of crosses up the middle. */
export function aisleTexture() {
  return canvasTexture("haunt:aisle", 512, 512, (ctx) => {
    const r = rng(23);
    ctx.fillStyle = "#6a2450";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#7a2c5c";
    for (let j = 0; j < 8; j += 2) ctx.fillRect(0, j * 64, 512, 64);
    // (A 4 ft picture on a 4.6 ft runner: its middle is the runner's.)
    ctx.fillStyle = "#4c1838";
    ctx.fillRect(0, 0, 26, 512);
    ctx.fillRect(486, 0, 26, 512);
    ctx.fillStyle = "#d9a441";
    for (const x of [26, 478]) ctx.fillRect(x, 0, 8, 512);
    for (const y of [64, 192, 320, 448]) {
      ctx.fillStyle = "#d9a441";
      ctx.fillRect(248, y - 34, 16, 68);
      ctx.fillRect(230, y - 18, 52, 14);
    }
    for (let k = 0; k < 200; k++) {
      ctx.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,220,240,0.05)";
      ctx.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 3);
    }
  });
}

/** The crypt's floor: big worn slabs, some of them somebody's lid, and green creeping up between. */
export function tombsTexture() {
  return canvasTexture("haunt:tombs", 512, 512, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#26303a";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const v = Math.floor(r() * 12);
        const [a, b, c] = (i + j) % 2 ? [88, 98, 108] : [112, 120, 128];
        const x = i * 128;
        const y = j * 128;
        ctx.fillStyle = `rgb(${a + v},${b + v},${c + v})`;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, 122, 122, 9);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(x + 9, y + 6, 110, 5);
        for (let k = 0; k < 14; k++) {
          ctx.fillStyle = r() < 0.5 ? "rgba(30,40,50,0.18)" : "rgba(200,220,220,0.12)";
          ctx.fillRect(x + 10 + r() * 100, y + 10 + r() * 100, 3 + r() * 9, 2 + r() * 4);
        }
        if ((i * 3 + j) % 5 === 1) {
          // A name, walked off long ago, and a cross.
          ctx.fillStyle = "rgba(38,46,58,0.5)";
          ctx.fillRect(x + 58, y + 20, 12, 46);
          ctx.fillRect(x + 44, y + 32, 40, 11);
          for (const [k, w] of [[78, 70], [91, 50], [104, 60]]) ctx.fillRect(x + 64 - w / 2, y + k, w, 5);
        }
      }
    for (let k = 0; k < 90; k++) {
      ctx.fillStyle = ["rgba(74,130,96,0.4)", "rgba(96,150,100,0.28)"][k % 2];
      const line = Math.floor(r() * 4) * 128 + (r() - 0.5) * 12;
      const along = r() * 512;
      ctx.beginPath();
      ctx.ellipse(k % 2 ? line : along, k % 2 ? along : line, 4 + r() * 10, 3 + r() * 5, 0, 0, 7);
      ctx.fill();
    }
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
export function wallpaperTexture(red = false) {
  return canvasTexture(red ? "haunt:redpaper" : "haunt:paper", 256, 256, (ctx) => {
    ctx.fillStyle = red ? "#7a3048" : "#3f5a55";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = red ? "#8a3a52" : "#4b6a62";
    for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 32, 256);
    const motif = (x: number, y: number) => {
      ctx.fillStyle = red ? "#bd7f5c" : "#7d9a80";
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
    ctx.font = "bold 104px Georgia, 'Times New Roman', serif";
    const n = text.length;
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) / n;
      ctx.save();
      ctx.translate(512 + u * 960, 84);
      // (One of them's come loose.)
      ctx.rotate(((i * 37) % 7) * 0.012 - 0.036 + (i === n - 2 ? 0.16 : 0));
      ctx.fillStyle = "#ffffff";
      ctx.fillText(text[i], 0, i === n - 2 ? 6 : 0);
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

/** Four shelves of old books, spines out. (Two shelves' height is one unit of v either way.) */
export function booksTexture() {
  return canvasTexture("haunt:books", 512, 512, (ctx) => {
    const r = rng(451);
    ctx.fillStyle = "#1c1220";
    ctx.fillRect(0, 0, 512, 512);
    const spines = ["#7a2a34", "#2f4f6b", "#3d5c43", "#8a6a34", "#54395f", "#6b4030", "#33506a", "#8c4a3a", "#4a4a5e", "#69713e"];
    for (let s = 0; s < 4; s++) {
      const base = s * 128 + 114;
      let x = 3;
      while (x < 505) {
        const w = 11 + r() * 17;
        const h = 72 + r() * 32;
        if (r() < 0.06) {
          x += w * 1.3;
          continue;
        }
        ctx.fillStyle = spines[Math.floor(r() * spines.length)];
        ctx.fillRect(x, base - h, w, h);
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fillRect(x + 1, base - h, 2.5, h);
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fillRect(x + w - 2.5, base - h, 2.5, h);
        ctx.fillStyle = r() < 0.6 ? "#c9a45a" : "#d9cfb6";
        for (const k of r() < 0.5 ? [0.16, 0.8] : [0.24]) ctx.fillRect(x + 2.5, base - h + h * k, w - 6, 3);
        if (r() < 0.35) ctx.fillRect(x + 3, base - h * 0.62, w - 7, h * 0.2);
        x += w + 1;
      }
      ctx.fillStyle = "#6a4540";
      ctx.fillRect(0, base, 512, 14);
      ctx.fillStyle = "#8a5f50";
      ctx.fillRect(0, base, 512, 4);
    }
  });
}

/** The nursery's carpet: faded blue, with moons, stars and rockets worn half away. */
export function playroomTexture() {
  return canvasTexture("haunt:playroom", 512, 512, (ctx) => {
    const r = rng(88);
    ctx.fillStyle = "#56659e";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#5f70ab";
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) ctx.fillRect(i * 64, j * 64, 64, 64);
    const star = (x: number, y: number, s: number) => {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const l = k % 2 ? s * 0.45 : s;
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      ctx.fill();
    };
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 128 + 64 + (j % 2 ? 20 : -20);
        const y = j * 128 + 64;
        ctx.fillStyle = (i + j) % 3 ? "#d8c48a" : "#d79aa8";
        if ((i + j) % 2) star(x, y, 24);
        else {
          ctx.beginPath();
          ctx.arc(x, y, 23, 0.6, 5.2);
          ctx.quadraticCurveTo(x - 6, y - 2, x + 19, y + 13);
          ctx.fill();
        }
        ctx.fillStyle = "#c9d2f2";
        star(x + 52, y + 40, 7);
      }
    blotches(ctx, 512, r, 14, ["rgba(50,58,100,0.3)", "rgba(120,130,180,0.2)"], 14, 40);
  });
}

/** Nursery wallpaper: candy stripes that have gone the colour of old teeth, and a frieze of rabbits, one of which has turned round. */
export function nurseryPaperTexture() {
  return canvasTexture("haunt:nurserypaper", 256, 256, (ctx) => {
    ctx.fillStyle = "#8d7ba8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#a08fba";
    for (let i = 0; i < 4; i++) ctx.fillRect(i * 64, 0, 32, 256);
    const rabbit = (x: number, y: number, eyes: boolean) => {
      ctx.fillStyle = eyes ? "#4a3b66" : "#d9c6dc";
      ctx.beginPath();
      ctx.ellipse(x, y + 16, 12, 16, 0, 0, 7);
      ctx.ellipse(x, y - 6, 9, 9, 0, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x - 5, y - 24, 3.6, 13, -0.15, 0, 7);
      ctx.ellipse(x + 5, y - 24, 3.6, 13, 0.15, 0, 7);
      ctx.fill();
      if (eyes) {
        ctx.fillStyle = "#ffe48a";
        ctx.fillRect(x - 5, y - 8, 3.5, 3.5);
        ctx.fillRect(x + 1.5, y - 8, 3.5, 3.5);
      }
    };
    rabbit(48, 70, false);
    rabbit(112, 134, false);
    rabbit(176, 70, false);
    rabbit(240 - 12, 198, true);
    rabbit(48, 198, false);
  });
}

/** The faces of the alphabet blocks: four letters to the picture. */
export function blockTexture() {
  return canvasTexture("haunt:block", 256, 256, (ctx) => {
    const c = [["#c25a5a", "B"], ["#4f86b5", "O"], ["#6da35c", "O"], ["#cda04a", "!"]];
    c.forEach(([col, letter], i) => {
      const x = (i % 2) * 128;
      const y = Math.floor(i / 2) * 128;
      ctx.fillStyle = "#e6d6b4";
      ctx.fillRect(x, y, 128, 128);
      ctx.strokeStyle = col;
      ctx.lineWidth = 12;
      ctx.strokeRect(x + 10, y + 10, 108, 108);
      ctx.fillStyle = col;
      ctx.font = "bold 84px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(letter, x + 64, y + 68);
    });
  });
}
