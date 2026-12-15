import * as THREE from "three";

// Small procedural textures drawn on a canvas, so there's nothing to download.

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

/** Two-tone chequered felt, 2×2 squares per repeat. */
export function checkerTexture(a: string, b: string) {
  return canvasTexture(`checker:${a}:${b}`, 64, 64, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillRect(32, 32, 32, 32);
  });
}

/** Wavy horizontal bands, like layered sandstone. */
export function bandTexture(colours: string[]) {
  return canvasTexture(`bands:${colours.join(",")}`, 128, 128, (ctx) => {
    ctx.fillStyle = colours[0];
    ctx.fillRect(0, 0, 128, 128);
    let y = 0;
    let i = 0;
    while (y < 128) {
      const h = 6 + ((i * 37) % 13);
      ctx.fillStyle = colours[i % colours.length];
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 128; x += 8) ctx.lineTo(x, y + Math.sin((x / 128) * Math.PI * 2 + i) * 2.5);
      ctx.lineTo(128, y + h);
      for (let x = 128; x >= 0; x -= 8) ctx.lineTo(x, y + h + Math.sin((x / 128) * Math.PI * 2 + i + 1) * 2.5);
      ctx.closePath();
      ctx.fill();
      y += h;
      i++;
    }
  });
}

/** Wooden board with painted text. */
export function signTexture(text: string) {
  return canvasTexture(`sign:${text}`, 512, 256, (ctx) => {
    ctx.fillStyle = "#6b3f1f";
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#5d3519" : "#74462a";
      ctx.fillRect(0, i * 64, 512, 62);
    }
    ctx.strokeStyle = "#3b200d";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 242);
    ctx.fillStyle = "#fff8ec";
    ctx.font = "bold 120px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 120;
    while (ctx.measureText(text).width > 450 && size > 40) {
      size -= 6;
      ctx.font = `bold ${size}px system-ui, sans-serif`;
    }
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#2b1a0e";
    ctx.strokeText(text, 256, 136);
    ctx.fillText(text, 256, 136);
  });
}

/** A copy of a cached texture with its own repeat (so floors of different sizes tile evenly). */
export function repeated(tex: THREE.Texture, rx: number, ry: number) {
  const t = tex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

/** Saloon floorboards. */
export function boardsTexture() {
  return canvasTexture("boards", 128, 128, (ctx) => {
    const tones = ["#a8682f", "#9a5d28", "#b47436", "#8f5524"];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = tones[i];
      ctx.fillRect(0, i * 32, 128, 32);
      ctx.fillStyle = "#5b3417";
      ctx.fillRect(0, i * 32 + 30, 128, 2);
      ctx.fillRect(((i * 53) % 100) + 10, i * 32, 2, 30);
    }
  });
}

/** Rippling water with foam streaks (scrolled to show the current). */
export function waterTexture() {
  return canvasTexture("water", 128, 128, (ctx) => {
    ctx.fillStyle = "#3a9bd8";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = 9 + i * 18;
      const x = (i * 37) % 90;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 12, y - 4, x + 30, y);
      ctx.stroke();
    }
  });
}

/** Raked bunker sand. */
export function sandTexture() {
  return canvasTexture("sand", 128, 128, (ctx) => {
    ctx.fillStyle = "#ecd29a";
    ctx.fillRect(0, 0, 128, 128);
    // rake lines
    ctx.strokeStyle = "rgba(190, 150, 90, 0.45)";
    ctx.lineWidth = 2;
    for (let y = 6; y < 128; y += 12) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 128; x += 16) ctx.lineTo(x, y + Math.sin(x / 20) * 2);
      ctx.stroke();
    }
    // speckles
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(160,120,70,0.35)" : "rgba(255,245,220,0.5)";
      ctx.fillRect(rnd() * 128, rnd() * 128, 2, 2);
    }
  });
}

/** Desert ground: warm sand with wind ripples, pebbles and dry scrub. */
export function desertTexture() {
  return canvasTexture("desert", 256, 256, (ctx) => {
    ctx.fillStyle = "#e0b47a";
    ctx.fillRect(0, 0, 256, 256);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // soft blotches
    for (let i = 0; i < 40; i++) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      const tone = rnd() > 0.5 ? "rgba(214,160,100,0.35)" : "rgba(238,200,140,0.35)";
      g.addColorStop(0, tone);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.translate(rnd() * 256, rnd() * 256);
      ctx.scale(20 + rnd() * 40, 10 + rnd() * 25);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // wind ripples
    ctx.strokeStyle = "rgba(170,120,70,0.25)";
    ctx.lineWidth = 2;
    for (let y = 8; y < 256; y += 14 + rnd() * 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x / 30 + y) * 3);
      ctx.stroke();
    }
    // pebbles
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = ["#a07850", "#c39a6a", "#8d6b4b", "#f1d6a6"][i % 4];
      const r = 1 + rnd() * 2.2;
      ctx.beginPath();
      ctx.ellipse(rnd() * 256, rnd() * 256, r, r * 0.7, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // dry scrub tufts
    ctx.strokeStyle = "rgba(120,110,50,0.7)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (k - 3) * 0.3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
        ctx.stroke();
      }
    }
  });
}

/** Dark, stony riverbed at the bottom of a ravine. */
export function riverbedTexture() {
  return canvasTexture("riverbed", 128, 128, (ctx) => {
    ctx.fillStyle = "#7a5638";
    ctx.fillRect(0, 0, 128, 128);
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = ["#8f6a48", "#5e3f27", "#a3805a", "#6b4a30"][i % 4];
      const r = 2 + rnd() * 6;
      ctx.beginPath();
      ctx.ellipse(rnd() * 128, rnd() * 128, r, r * 0.7, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/**
 * Golf-ball dimples, for an equirectangular sphere map: rows of round dimples
 * (fewer towards the poles). `bump` gives the height map, otherwise a soft
 * shading map for the colour.
 */
export function dimpleTexture(bump: boolean) {
  return canvasTexture(`dimples:${bump}`, 512, 256, (ctx) => {
    ctx.fillStyle = bump ? "#ffffff" : "#fffdf6";
    ctx.fillRect(0, 0, 512, 256);
    const rows = 18;
    for (let r = 0; r < rows; r++) {
      const v = (r + 0.5) / rows; // 0..1 top to bottom
      const lat = (v - 0.5) * Math.PI;
      const n = Math.max(3, Math.round(38 * Math.cos(lat)));
      const y = v * 256;
      const ry = 256 / rows / 2 - 1.2;
      const rx = Math.min(512 / n / 2 - 1.2, ry / Math.max(0.2, Math.cos(lat)));
      for (let i = 0; i < n; i++) {
        const x = ((i + (r % 2) * 0.5) / n) * 512;
        for (const xx of [x, x - 512, x + 512]) {
          const g = ctx.createRadialGradient(xx, y, 0, xx, y, rx);
          if (bump) {
            g.addColorStop(0, "#606060");
            g.addColorStop(0.75, "#b0b0b0");
            g.addColorStop(1, "#ffffff");
          } else {
            g.addColorStop(0, "rgba(200,196,186,0.55)");
            g.addColorStop(0.7, "rgba(225,222,214,0.35)");
            g.addColorStop(1, "rgba(255,255,255,0)");
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(xx, y, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
}
