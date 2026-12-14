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
