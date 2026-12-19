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

/**
 * Walkway planks: boards laid across the walk (u runs across it, v along it),
 * four boards per unit, with grain and dark gaps between them.
 */
export function plankTexture() {
  return canvasTexture("plank", 128, 128, (ctx) => {
    const tones = ["#c98b4c", "#bd7f42", "#d39757", "#c28546"];
    for (let i = 0; i < 4; i++) {
      const y = i * 32;
      ctx.fillStyle = tones[i];
      ctx.fillRect(0, y, 128, 32);
      // Grain.
      ctx.strokeStyle = "rgba(120, 70, 30, 0.22)";
      ctx.lineWidth = 1;
      for (let g = 0; g < 3; g++) {
        const gy = y + 7 + g * 8 + ((i * 5 + g * 3) % 4);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        for (let x = 0; x <= 128; x += 16) ctx.lineTo(x, gy + Math.sin(x / 19 + i + g) * 1.2);
        ctx.stroke();
      }
      // A knot here and there.
      ctx.fillStyle = "rgba(110, 62, 26, 0.35)";
      ctx.beginPath();
      ctx.ellipse(((i * 47) % 100) + 14, y + 16, 4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Gap to the next board.
      ctx.fillStyle = "#5b3417";
      ctx.fillRect(0, y + 30, 128, 2);
    }
  });
}

/** Scuffed, worn-through grass: dirt in the middle, fading out to nothing at the edges and the far end. */
export function wearTexture() {
  return canvasTexture("wear", 64, 64, (ctx) => {
    const img = ctx.createImageData(64, 64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const u = (x + 0.5) / 64;
        const v = (y + 0.5) / 64;
        const side = Math.min(1, Math.min(u, 1 - u) / 0.3);
        const along = Math.max(0, 1 - v) ** 1.3;
        const n = Math.sin(x * 1.7 + y * 0.9) * Math.sin(x * 0.6 - y * 1.3);
        const a = Math.max(0, Math.min(1, side * side * along * (0.85 + 0.25 * n)));
        const i = (y * 64 + x) * 4;
        img.data[i] = 150;
        img.data[i + 1] = 122;
        img.data[i + 2] = 70;
        img.data[i + 3] = Math.round(a * 200);
      }
    ctx.putImageData(img, 0, 0);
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
  // A muted, slightly darker ochre than the felt and walls, so the playing
  // surface reads at a glance against the off-course sand.
  return canvasTexture("desert", 256, 256, (ctx) => {
    ctx.fillStyle = "#c99a6e";
    ctx.fillRect(0, 0, 256, 256);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // soft blotches
    for (let i = 0; i < 40; i++) {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      const tone = rnd() > 0.5 ? "rgba(184,134,96,0.35)" : "rgba(214,178,140,0.35)";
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

// ---------------------------------------------------------------- wall surfaces
// All tile horizontally; one repeat covers WALL_TILE metres of wall.

/** Rough pine bark running along a log. */
export function barkTexture() {
  return canvasTexture("bark", 256, 64, (ctx) => {
    ctx.fillStyle = "#7a4a26";
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 140; i++) {
      const y = (i * 37) % 64;
      const x = (i * 97) % 256;
      ctx.fillStyle = ["#5e3519", "#8d5a30", "#6b3f1f", "#a06a3a"][i % 4];
      ctx.fillRect(x, y, 30 + ((i * 13) % 50), 2 + (i % 3));
    }
    ctx.fillStyle = "rgba(30,15,5,0.45)";
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 71) % 256, (i * 29) % 64, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Sawn log end: rings. */
export function logEndTexture() {
  return canvasTexture("logend", 64, 64, (ctx) => {
    ctx.fillStyle = "#5e3519";
    ctx.fillRect(0, 0, 64, 64);
    for (let r = 30; r > 0; r -= 4) {
      ctx.fillStyle = r % 8 === 2 ? "#d9a86a" : "#c8945a";
      ctx.beginPath();
      ctx.arc(32, 32, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Weathered horizontal fence boards with nail heads. */
export function wallPlanksTexture() {
  return canvasTexture("wallplanks", 256, 64, (ctx) => {
    const tones = ["#b98a55", "#a77a48", "#c49660"];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = tones[i];
      ctx.fillRect(0, i * 21.33, 256, 21.33);
      ctx.fillStyle = "rgba(70,40,15,0.35)";
      for (let k = 0; k < 6; k++) ctx.fillRect((k * 53 + i * 31) % 256, i * 21.33 + 4 + ((k * 7) % 12), 40, 1);
      ctx.fillStyle = "#4b2a10";
      ctx.fillRect(0, i * 21.33 + 19.5, 256, 2);
      ctx.fillRect(((i * 97) % 200) + 20, i * 21.33, 2, 20);
    }
    ctx.fillStyle = "#2e2e2e";
    for (const x of [8, 120, 136, 248]) for (let i = 0; i < 3; i++) ctx.fillRect(x, i * 21.33 + 9, 3, 3);
  });
}

/** Sun-baked adobe plaster with cracks and the odd exposed brick. */
export function adobeTexture() {
  return canvasTexture("adobe", 256, 64, (ctx) => {
    ctx.fillStyle = "#d9b48a";
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,240,215,0.25)" : "rgba(150,100,60,0.18)";
      ctx.beginPath();
      ctx.arc((i * 83) % 256, (i * 41) % 64, 3 + (i % 7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#b46c45";
    for (const [x, y] of [[40, 30], [52, 30], [46, 38], [180, 14], [192, 14]]) {
      ctx.fillRect(x, y, 11, 7);
    }
    ctx.strokeStyle = "rgba(90,55,30,0.6)";
    ctx.lineWidth = 1;
    for (const [x, y] of [[100, 10], [220, 40], [10, 50]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8, y + 7);
      ctx.lineTo(x + 5, y + 15);
      ctx.lineTo(x + 12, y + 22);
      ctx.stroke();
    }
  });
}

/** Dry-stacked fieldstone. */
export function stoneTexture() {
  return canvasTexture("stone", 256, 64, (ctx) => {
    ctx.fillStyle = "#5e5045";
    ctx.fillRect(0, 0, 256, 64);
    const tones = ["#9c8f80", "#8a7d6e", "#b0a290", "#7d7064", "#a39380"];
    let i = 0;
    for (let row = 0; row < 3; row++) {
      let x = row % 2 ? -12 : 0;
      while (x < 256) {
        const w = 22 + ((i * 17) % 20);
        ctx.fillStyle = tones[i % tones.length];
        ctx.beginPath();
        ctx.roundRect(x + 1.5, row * 21.33 + 1.5, w - 3, 18.5, 6);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fillRect(x + 4, row * 21.33 + 3, w - 10, 3);
        x += w;
        i++;
      }
    }
  });
}

/** Old railway sleepers: dark creosoted timbers with iron spikes. */
export function sleeperTexture() {
  return canvasTexture("sleepers", 256, 64, (ctx) => {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i ? "#4a3323" : "#57402c";
      ctx.fillRect(0, i * 32, 256, 32);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      for (let k = 0; k < 8; k++) ctx.fillRect((k * 61 + i * 17) % 256, i * 32 + 5 + ((k * 5) % 20), 45, 1.5);
      ctx.fillStyle = "#1f150d";
      ctx.fillRect(0, i * 32 + 30, 256, 2);
    }
    ctx.fillStyle = "#1f150d";
    ctx.fillRect(126, 0, 3, 64);
    ctx.fillStyle = "#8b8f94";
    for (const x of [30, 100, 160, 230]) {
      ctx.fillRect(x, 12, 5, 5);
      ctx.fillRect(x, 44, 5, 5);
    }
  });
}

/** Riveted, rusting iron plate (mine works). */
export function ironTexture() {
  return canvasTexture("iron", 256, 64, (ctx) => {
    ctx.fillStyle = "#5d6066";
    ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(${150 + (i % 5) * 12},${70 + (i % 3) * 10},30,${0.25 + (i % 4) * 0.08})`;
      ctx.beginPath();
      ctx.ellipse((i * 59) % 256, (i * 23) % 64, 6 + (i % 9), 3 + (i % 5), i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#33363b";
    for (const x of [0, 128]) ctx.fillRect(x, 0, 3, 64);
    ctx.fillRect(0, 31, 256, 2);
    ctx.fillStyle = "#9da2a8";
    for (let x = 8; x < 256; x += 20) {
      ctx.beginPath();
      ctx.arc(x, 5, 2.2, 0, Math.PI * 2);
      ctx.arc(x, 59, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Painted clapboard siding, weathered (one repeat = 1 m square). */
export function sidingTexture(colour: string) {
  return canvasTexture(`siding:${colour}`, 128, 128, (ctx) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {
      const y = i * 16;
      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, "rgba(255,255,255,0.14)");
      g.addColorStop(0.8, "rgba(0,0,0,0.05)");
      g.addColorStop(1, "rgba(0,0,0,0.35)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 128, 16);
      ctx.fillStyle = "rgba(60,35,15,0.55)";
      ctx.fillRect(0, y + 15, 128, 1.5);
      // Peeling paint / bare wood
      ctx.fillStyle = "rgba(150,110,70,0.45)";
      ctx.fillRect((i * 47) % 110, y + 4, 8 + (i % 3) * 6, 5);
    }
    ctx.fillStyle = "rgba(40,25,10,0.18)";
    for (let k = 0; k < 40; k++) ctx.fillRect((k * 29) % 128, (k * 53) % 128, 14, 1);
  });
}

/** Wooden shingles for roofs. */
export function shingleTexture() {
  return canvasTexture("shingles", 128, 128, (ctx) => {
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 9; c++) {
        const x = c * 16 - (r % 2) * 8;
        ctx.fillStyle = ["#6e4a2c", "#7d5534", "#63412a", "#86603c"][(r * 3 + c) % 4];
        ctx.fillRect(x + 1, r * 16 + 1, 14, 15);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(x + 1, r * 16 + 14, 14, 2);
      }
    }
  });
}

/** Barrel staves: vertical boards (u round the barrel, 12 staves per repeat) with grain and dark joins. */
export function staveTexture() {
  return canvasTexture("staves", 384, 128, (ctx) => {
    const tones = ["#93542a", "#86491f", "#9c5c2e", "#7f4520", "#8d5026", "#985a2b"];
    const w = 384 / 12;
    for (let i = 0; i < 12; i++) {
      const x = i * w;
      ctx.fillStyle = tones[(i * 5) % tones.length];
      ctx.fillRect(x, 0, w, 128);
      // Grain running up the stave.
      ctx.strokeStyle = "rgba(60, 28, 10, 0.25)";
      ctx.lineWidth = 1;
      for (let g = 0; g < 3; g++) {
        const gx = x + 6 + g * 9 + ((i * 7 + g * 3) % 5);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        for (let y = 0; y <= 128; y += 16) ctx.lineTo(gx + Math.sin(y / 23 + i + g) * 1.5, y);
        ctx.stroke();
      }
      // Lighter worn edge and a dark join to the next stave.
      ctx.fillStyle = "rgba(255, 220, 170, 0.12)";
      ctx.fillRect(x + 2, 0, 3, 128);
      ctx.fillStyle = "#3d1f0c";
      ctx.fillRect(x + w - 2, 0, 2, 128);
    }
  });
}

/** Barrel head: boards across a disc, with a dark ring for the chime. */
export function barrelHeadTexture() {
  return canvasTexture("barrelhead", 128, 128, (ctx) => {
    const tones = ["#a0602f", "#93552a", "#a96834", "#8e5226"];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = tones[i];
      ctx.fillRect(i * 32, 0, 32, 128);
      ctx.fillStyle = "#4a2610";
      ctx.fillRect(i * 32 + 30, 0, 2, 128);
    }
    // Bung hole.
    ctx.fillStyle = "#2a1508";
    ctx.beginPath();
    ctx.arc(84, 64, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a1d0b";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(64, 64, 59, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/** Small seeded random numbers, so procedural textures look the same every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An irregular blob (for hide patches), drawn round (x, y). */
function blob(ctx: CanvasRenderingContext2D, rand: () => number, x: number, y: number, r: number) {
  const n = 14;
  const k = Array.from({ length: n }, () => 0.65 + rand() * 0.55);
  ctx.beginPath();
  for (let i = 0; i <= n + 1; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * k[i % n];
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(x + Math.cos(a - 0.2) * rr * 1.08, y + Math.sin(a - 0.2) * rr * 0.86, px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** Short soft strokes over a base, for fur and hide (greyscale: tinted by the material colour). */
function hairStrokes(ctx: CanvasRenderingContext2D, rand: () => number, w: number, h: number, count: number, alpha: number) {
  ctx.lineWidth = 1.2;
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const l = 3 + rand() * 5;
    const a = Math.PI / 2 + (rand() - 0.5) * 0.6;
    ctx.strokeStyle = rand() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha * 1.4})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
}

/** Black-and-white dairy cow hide with soft hair. */
export function hideTexture() {
  return canvasTexture("hide", 256, 128, (ctx) => {
    const rand = rng(7);
    ctx.fillStyle = "#f4efe6";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#2a2522";
    // Patches wrap round left/right so the seam on the body doesn't show.
    for (let i = 0; i < 7; i++) {
      const x = rand() * 256;
      const y = 18 + rand() * 92;
      const r = 14 + rand() * 18;
      for (const dx of [-256, 0, 256]) blob(ctx, rand, x + dx, y, r);
    }
    hairStrokes(ctx, rng(8), 256, 128, 1400, 0.07);
  });
}

/** Light fur for tinted coats (horse, camel...): multiply with the coat colour. */
export function furTexture() {
  return canvasTexture("fur", 128, 128, (ctx) => {
    ctx.fillStyle = "#f0f0f0";
    ctx.fillRect(0, 0, 128, 128);
    // A slightly darker back, lighter belly (v runs round the body).
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(0,0,0,0.10)");
    g.addColorStop(0.5, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.10)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    hairStrokes(ctx, rng(3), 128, 128, 900, 0.09);
  });
}

/** Knitted cotton (shirts): faint ribs, tinted by the material colour. */
export function knitTexture() {
  return canvasTexture("knit", 64, 64, (ctx) => {
    ctx.fillStyle = "#f6f6f6";
    ctx.fillRect(0, 0, 64, 64);
    for (let x = 0; x < 64; x += 4) {
      ctx.fillStyle = "rgba(0,0,0,0.07)";
      ctx.fillRect(x, 0, 1.5, 64);
    }
    const rand = rng(11);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.03 + rand() * 0.04})`;
      ctx.fillRect(rand() * 64, rand() * 64, 2, 1);
    }
  });
}

/** Twill weave (trousers): fine diagonal lines. */
export function twillTexture() {
  return canvasTexture("twill", 64, 64, (ctx) => {
    ctx.fillStyle = "#f2f2f2";
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1.3;
    for (let i = -64; i < 128; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 64, 64);
      ctx.stroke();
    }
    const rand = rng(5);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.08 + rand() * 0.1})`;
      ctx.fillRect(rand() * 64, rand() * 64, 1, 2);
    }
  });
}
