import * as THREE from "three";

// Procedural textures for the Pub's cellar and kitchen.

const cache = new Map<string, THREE.Texture>();

function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

/** Deterministic noise so every device draws the same stones. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Worn cellar flagstones: big irregular slabs, one repeat = 2 x 2 units. */
export function cellarFlagsTexture() {
  return canvasTexture("pub:flags", 256, 256, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#3d3630";
    ctx.fillRect(0, 0, 256, 256);
    const tones = ["#8d8274", "#7f7568", "#968a7a", "#776d61", "#85796b"];
    const rows = [0, 70, 132, 200, 256];
    for (let i = 0; i + 1 < rows.length; i++) {
      let x = -((i * 37) % 60);
      while (x < 256) {
        const w = 60 + r() * 50;
        ctx.fillStyle = tones[Math.floor(r() * tones.length)];
        ctx.beginPath();
        ctx.roundRect(x + 3, rows[i] + 3, w - 6, rows[i + 1] - rows[i] - 6, 7);
        ctx.fill();
        // Speckle and a worn, lighter middle.
        for (let k = 0; k < 40; k++) {
          ctx.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${0.05 + r() * 0.07})`;
          ctx.fillRect(x + 6 + r() * (w - 12), rows[i] + 6 + r() * (rows[i + 1] - rows[i] - 12), 2 + r() * 3, 2 + r() * 3);
        }
        x += w;
      }
    }
    // A few damp stains.
    for (let k = 0; k < 5; k++) {
      const g = ctx.createRadialGradient(r() * 256, r() * 256, 2, r() * 256, r() * 256, 40);
      g.addColorStop(0, "rgba(30,30,40,0.18)");
      g.addColorStop(1, "rgba(30,30,40,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
  });
}

/** Rough, limewashed cellar wall: stones in mortar. One repeat = 2 x 2 units. */
export function cellarWallTexture() {
  return canvasTexture("pub:cellarwall", 256, 256, (ctx) => {
    const r = rng(7);
    ctx.fillStyle = "#6f665a";
    ctx.fillRect(0, 0, 256, 256);
    let y = 0;
    while (y < 256) {
      const h = 22 + r() * 18;
      let x = -r() * 30;
      while (x < 256) {
        const w = 30 + r() * 40;
        const v = 150 + r() * 40;
        ctx.fillStyle = `rgb(${v},${v - 8},${v - 22})`;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2);
        ctx.fill();
        x += w;
      }
      y += h;
    }
    // Soot and damp creeping up from the floor.
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(20,15,10,0.05)");
    g.addColorStop(0.75, "rgba(20,15,10,0.1)");
    g.addColorStop(1, "rgba(35,45,30,0.45)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
}

/** White kitchen tiles with grey grout. One repeat = 1 x 1 unit (4 x 4 tiles). */
export function tileTexture(colour = "#f1efe8") {
  return canvasTexture(`pub:tiles:${colour}`, 128, 128, (ctx) => {
    ctx.fillStyle = "#9b9890";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = colour;
        ctx.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(i * 32 + 4, j * 32 + 4, 10, 3);
      }
  });
}

/** Red and black quarry tiles on the kitchen floor. One repeat = 2 x 2 units. */
export function quarryTileTexture() {
  return canvasTexture("pub:quarry", 128, 128, (ctx) => {
    ctx.fillStyle = "#4a3a30";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#9a4a35" : "#b8603f";
        ctx.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
      }
  });
}

/** Brushed stainless steel (streaks along u). */
export function steelTexture() {
  return canvasTexture("pub:steel", 128, 128, (ctx) => {
    ctx.fillStyle = "#b9c2c8";
    ctx.fillRect(0, 0, 128, 128);
    const r = rng(3);
    for (let k = 0; k < 220; k++) {
      const v = 170 + r() * 60;
      ctx.fillStyle = `rgba(${v},${v + 6},${v + 10},0.35)`;
      ctx.fillRect(r() * 128, r() * 128, 20 + r() * 60, 1);
    }
  });
}

/** Painted cupboard doors under a counter (one door per 0.8 units, u along, v down). */
export function cupboardTexture() {
  return canvasTexture("pub:cupboard", 128, 128, (ctx) => {
    ctx.fillStyle = "#d9cfb8";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#a99e86";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 116, 116);
    ctx.strokeRect(16, 16, 96, 96);
    ctx.fillStyle = "#8a8f94";
    ctx.fillRect(100, 20, 8, 26);
  });
}

/** Text on a dark slate (chalk), for the cellar's barrel list. */
export function chalkTexture(lines: string[]) {
  return canvasTexture(`pub:chalk:${lines.join("|")}`, 256, 192, (ctx) => {
    ctx.fillStyle = "#26292a";
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = "#6b4a2b";
    ctx.lineWidth = 12;
    ctx.strokeRect(0, 0, 256, 192);
    ctx.fillStyle = "#ecebe4";
    ctx.font = "bold 22px 'Comic Sans MS', 'Segoe Print', cursive";
    ctx.textBaseline = "top";
    lines.forEach((l, i) => ctx.fillText(l, 18, 16 + i * 30));
  });
}

/** An order ticket: a few scribbled lines. */
export function ticketTexture(i: number) {
  const orders = [
    ["TABLE 4", "2x ROAST BEEF", "1x PIE", "NO PEAS!"],
    ["TABLE 7", "3x ROAST", "YORKIES x5", ""],
    ["BAR", "FISH + CHIPS", "PLOUGHMANS", "ASAP"],
    ["TABLE 2", "LAMB", "EXTRA GRAVY", "  :)"],
  ][i % 4];
  return canvasTexture(`pub:ticket:${i % 4}`, 64, 96, (ctx) => {
    ctx.fillStyle = "#fbf8ee";
    ctx.fillRect(0, 0, 64, 96);
    ctx.fillStyle = "#c33";
    ctx.fillRect(0, 0, 64, 6);
    ctx.fillStyle = "#333";
    ctx.font = "bold 9px sans-serif";
    orders.forEach((l, k) => ctx.fillText(l, 4, 22 + k * 18));
  });
}
