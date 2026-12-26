import type { HoleDef } from "./holes/types";
import { canvasTexture } from "./textures";

// What lies on or beside the course: tee mats, stone copings, roads, washes and rivers.

const random = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** [turf, darker turf, border, border pattern, markings] */
const MATS: Record<HoleDef["course"], [string, string, string, string, string]> = {
  "wild-west": ["#3f8f2a", "#357c23", "#a8482a", "#f0d9a8", "#fff3d6"],
  pub: ["#2f7d4a", "#28703f", "#5a3418", "#d9a441", "#fff3d6"],
  haunted: ["#54407e", "#48366e", "#2a1f3f", "#b6e05a", "#e2d6ff"],
  island: ["#3f9a55", "#36884a", "#c98a45", "#fff0c4", "#fff6da"],
  theatre: ["#1f4a44", "#1a403b", "#d9a441", "#7a1024", "#fff3d6"],
  space: ["#3a4a86", "#334178", "#dfe5f4", "#ff8a3d", "#8ff0ff"],
  hotel: ["#1f5a63", "#1a4d55", "#c9973f", "#fff3d6", "#ffd9a0"],
};

/** The mat you tee off from: turf in a bound edge woven in the course's own pattern, with a spot for the ball. */
export function teeMatTexture(course: HoleDef["course"]) {
  return canvasTexture(`teemat:${course}`, 256, 256, (ctx) => {
    const [turf, dark, border, pattern, ink] = MATS[course];
    const B = 26;
    ctx.fillStyle = border;
    ctx.fillRect(0, 0, 256, 256);
    // The woven edge, the same on all four sides.
    for (let side = 0; side < 4; side++) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate((side * Math.PI) / 2);
      ctx.translate(-128, -128);
      ctx.fillStyle = pattern;
      for (let x = B; x < 256 - B - 1; x += 17) {
        ctx.beginPath();
        if (course === "space") ctx.rect(x + 2, 9, 9, 7);
        else if (course === "theatre" || course === "pub") ctx.arc(x + 8.5, 13, 3.6, 0, Math.PI * 2);
        else {
          ctx.moveTo(x + 1, 21);
          ctx.lineTo(x + 8.5, 6);
          ctx.lineTo(x + 16, 21);
        }
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = turf;
    ctx.fillRect(B, B, 256 - B * 2, 256 - B * 2);
    ctx.fillStyle = dark;
    const w = (256 - B * 2) / 6;
    for (let i = 0; i < 6; i += 2) ctx.fillRect(B + i * w, B, w, 256 - B * 2);
    // Blades of turf.
    const rnd = random(7);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(B + rnd() * (254 - B * 2), B + rnd() * (250 - B * 2), 1.5, 5);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(B + 4, B + 4, 248 - B * 2, 248 - B * 2);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(128, 128, 23, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/** Coping stones for the top of a masonry wall, in the wall's own tint (2 m × 0.5 m a repeat). */
export function copingTexture(tint: string) {
  return canvasTexture(`coping:${tint}`, 256, 64, (ctx) => {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 256, 64);
    const rnd = random(23);
    let x = 0;
    for (const w of [46, 58, 40, 62, 50]) {
      ctx.fillStyle = rnd() > 0.5 ? `rgba(255,250,235,${0.04 + rnd() * 0.12})` : `rgba(30,20,20,${0.03 + rnd() * 0.1})`;
      ctx.fillRect(x, 0, w, 64);
      x += w;
      ctx.fillStyle = "rgba(25,18,16,0.55)";
      ctx.fillRect(x - 2.5, 0, 2.5, 64);
      ctx.fillStyle = "rgba(255,250,235,0.2)";
      ctx.fillRect(x, 0, 2, 64);
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 ? "rgba(30,20,20,0.13)" : "rgba(255,250,235,0.16)";
      ctx.beginPath();
      ctx.ellipse(rnd() * 256, rnd() * 64, 1 + rnd() * 3, 0.8 + rnd() * 1.6, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Down both sides of a strip, fade it out along a ragged line that joins up with itself every repeat. */
function rag(ctx: CanvasRenderingContext2D, W: number, H: number, reach: number, seed: number) {
  const img = ctx.getImageData(0, 0, W, H);
  const wave = (y: number, k: number) => {
    const t = (y / H) * Math.PI * 2;
    return Math.sin(t + k) * 0.5 + Math.sin(t * 3 + k * 2.1 + seed) * 0.3 + Math.sin(t * 8 + k * 5) * 0.14;
  };
  for (let y = 0; y < H; y++) {
    const l = reach * (0.5 + 0.35 * wave(y, 0.6));
    const r = reach * (0.5 + 0.35 * wave(y, 3.9));
    for (let x = 0; x < W; x++) {
      const d = Math.min((x - l) / (reach * 0.35), (W - x - r) / (reach * 0.35));
      img.data[(y * W + x) * 4 + 3] = 255 * Math.max(0, Math.min(1, d));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Things strewn on a strip, drawn again over the join so it tiles along its length. */
function strew(H: number, y: number, draw: (y: number) => void) {
  for (const dy of [-H, 0, H]) draw(y + dy);
}

/** A stage road: packed dirt, two worn wheel ruts, hoof prints between them. (Across = u, along = v.) */
export function roadTexture() {
  return canvasTexture("stageroad", 256, 512, (ctx) => {
    const rnd = random(31);
    ctx.fillStyle = "#c99a62";
    ctx.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * 256;
      const r = 4 + rnd() * 16;
      const len = 1.5 + rnd() * 3;
      ctx.fillStyle = i % 2 ? "rgba(150,103,60,0.12)" : "rgba(235,198,146,0.16)";
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.5, r * len, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    for (const x0 of [78, 178])
      for (const [w, c] of [[30, "rgba(128,84,48,0.35)"], [17, "rgba(112,71,40,0.55)"], [5, "rgba(86,53,30,0.45)"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let y = -8; y <= 520; y += 8) ctx.lineTo(x0 + Math.sin((y / 512) * Math.PI * 4 + x0) * 3, y);
        ctx.stroke();
      }
    ctx.strokeStyle = "rgba(104,66,38,0.6)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 22; i++) {
      const x = 112 + rnd() * 32;
      strew(512, i * 23.3, (y) => {
        ctx.beginPath();
        ctx.arc(x, y, 4.5, Math.PI * 0.85, Math.PI * 2.15);
        ctx.stroke();
      });
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 256;
      const r = 1 + rnd() * 2.6;
      ctx.fillStyle = i % 2 ? "#e3c394" : "#96683f";
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    rag(ctx, 256, 512, 34, 1);
  });
}

/** A dry river bed: pale silt in braided channels, with cracked mud and pebbles. */
export function washTexture() {
  return canvasTexture("drywash", 256, 512, (ctx) => {
    const rnd = random(57);
    ctx.fillStyle = "#d9b07a";
    ctx.fillRect(0, 0, 256, 512);
    for (const [x0, w, c] of [[128, 176, "#e0bd8a"], [120, 120, "#e8ca9a"], [92, 34, "#f0d8ae"], [158, 26, "#f0d8ae"], [128, 12, "#f6e3bf"]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let y = -8; y <= 520; y += 8) ctx.lineTo(x0 + Math.sin((y / 512) * Math.PI * 2 + x0 * 0.07) * 14, y);
      ctx.stroke();
    }
    // Ripples left by the last water through.
    ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      const x = 40 + rnd() * 150;
      const w = 14 + rnd() * 34;
      ctx.strokeStyle = i % 2 ? "rgba(176,132,82,0.4)" : "rgba(255,246,222,0.55)";
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + w / 2, y + 7, x + w, y);
        ctx.stroke();
      });
    }
    for (let i = 0; i < 150; i++) {
      const edge = rnd() > 0.35;
      const x = edge ? (rnd() > 0.5 ? 28 + rnd() * 34 : 194 + rnd() * 34) : rnd() * 256;
      const r = 1.5 + rnd() * 4;
      ctx.fillStyle = ["#b0906a", "#c9ab84", "#947452"][i % 3];
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.3, r, x, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    rag(ctx, 256, 512, 36, 2);
  });
}

/** The banks of a river: damp sand running out to a ragged dry edge. */
export function bankTexture() {
  return canvasTexture("riverbank", 256, 512, (ctx) => {
    const rnd = random(77);
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    for (const [t, c] of [[0, "#dcb47c"], [0.07, "#c79c66"], [0.12, "#9f7648"], [0.88, "#9f7648"], [0.93, "#c79c66"], [1, "#dcb47c"]] as const) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 170; i++) {
      const x = rnd() > 0.5 ? 8 + rnd() * 24 : 224 + rnd() * 24;
      const r = 1 + rnd() * 3;
      ctx.fillStyle = ["#8a7058", "#b79a78", "#6f8a4a"][i % 3];
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.6, r * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    rag(ctx, 256, 512, 20, 3);
  });
}

/** The river itself: deep down the middle, shallow and foam-flecked at the sides, streaked along the flow. */
export function riverTexture() {
  return canvasTexture("river", 256, 512, (ctx) => {
    const rnd = random(91);
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    for (const [t, c] of [[0, "#8fd6dc"], [0.08, "#62bcdc"], [0.3, "#3b9fd6"], [0.5, "#2f8cc6"], [0.7, "#3b9fd6"], [0.92, "#62bcdc"], [1, "#8fd6dc"]] as const) g.addColorStop(t, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    ctx.lineCap = "round";
    for (let i = 0; i < 110; i++) {
      const x = rnd() * 256;
      const l = 18 + rnd() * 60;
      ctx.lineWidth = 1.5 + rnd() * 2.5;
      ctx.strokeStyle = i % 3 ? "rgba(214,243,250,0.42)" : "rgba(24,102,158,0.28)";
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 6, y + l / 3, x - 6, y + (l * 2) / 3, x + 2, y + l);
        ctx.stroke();
      });
    }
    // Foam along both banks.
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 90; i++) {
      const x = (i % 2 ? 0 : 256) + (rnd() - 0.5) * 16;
      const r = 3 + rnd() * 5;
      strew(512, rnd() * 512, (y) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.8, r * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });
}

/** Wind-streaked dust round a dust devil's funnel: threads that climb as they go round, fading out at the top and bottom. */
export function funnelTexture() {
  return canvasTexture("funnel", 256, 256, (ctx) => {
    const rnd = random(13);
    ctx.lineCap = "round";
    for (let i = 0; i < 150; i++) {
      const x = rnd() * 256;
      const y = 14 + rnd() * 228;
      const l = 50 + rnd() * 120;
      const fade = Math.sin((y / 256) * Math.PI);
      ctx.lineWidth = 2 + rnd() * 9;
      ctx.strokeStyle = `rgba(${i % 3 ? "255,244,220" : "214,170,112"},${(0.12 + rnd() * 0.3) * fade})`;
      for (const dx of [-256, 0, 256]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y);
        ctx.quadraticCurveTo(x + dx + l / 2, y - 6, x + dx + l, y - l * 0.16);
        ctx.stroke();
      }
    }
  });
}
