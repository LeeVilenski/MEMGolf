import * as THREE from "three";
import { faceOf } from "./faces";
import type { HoleDef } from "./holes/types";

// Small procedural textures drawn on a canvas, so there's nothing to download.

const cache = new Map<string, THREE.Texture>();

export function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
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

/**
 * Two-tone chequered felt, 2×2 squares per repeat: mown two ways, with the
 * nap of it showing up close. (Little strokes that wrap round the edges, so
 * the repeat doesn't show; from any distance it blurs back to two flat greens.)
 */
export function checkerTexture(a: string, b: string) {
  return canvasTexture(`checker:${a}:${b}`, 256, 256, (ctx) => {
    let s = 91;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.lineCap = "round";
    for (let i = 0; i < 1500; i++) {
      const [x, y] = [r() * 256, r() * 256];
      // One lot of squares is brushed up and down, the other across.
      const across = x < 128 === y < 128;
      const l = 5 + r() * 7;
      const lean = (r() - 0.5) * 4;
      const [dx, dy] = across ? [l, lean] : [lean, l];
      ctx.strokeStyle = i % 2 ? `rgba(255,255,225,${0.05 + r() * 0.08})` : `rgba(0,30,10,${0.05 + r() * 0.07})`;
      ctx.lineWidth = 1 + r() * 1.2;
      for (const ox of [0, 256, -256])
        for (const oy of [0, 256, -256]) {
          if (x + ox < -14 || x + ox > 270 || y + oy < -14 || y + oy > 270) continue;
          ctx.beginPath();
          ctx.moveTo(x + ox, y + oy);
          ctx.lineTo(x + ox + dx, y + oy + dy);
          ctx.stroke();
        }
    }
    // A soft seam where one way of mowing meets the other.
    ctx.strokeStyle = "rgba(0,30,10,0.09)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const k of [0, 128, 256]) {
      ctx.moveTo(k, 0);
      ctx.lineTo(k, 256);
      ctx.moveTo(0, k);
      ctx.lineTo(256, k);
    }
    ctx.stroke();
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
export function signTexture(text: string, course: HoleDef["course"] = "wild-west") {
  const face = faceOf(course);
  return canvasTexture(`sign:${course}:${text}`, 512, 256, (ctx) => {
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
    ctx.font = `120px ${face}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 120;
    while (ctx.measureText(text).width > 450 && size > 40) {
      size -= 6;
      ctx.font = `${size}px ${face}`;
    }
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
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

/**
 * Desert ground: pale sand with soft patches, wind ripples, pebbles with little shadows,
 * hairline cracks and dry scrub. One tile covers 16 units; everything is drawn wrapped,
 * so no seams show. (Terrain.tsx adds slow changes of tone across tiles.)
 */
export function desertTexture() {
  // A muted, slightly darker ochre than the felt and walls, so the playing
  // surface reads at a glance against the off-course sand.
  const S = 1024;
  return canvasTexture("desert", S, S, (ctx) => {
    ctx.fillStyle = "#cb9d70";
    ctx.fillRect(0, 0, S, S);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    /** Draw something about (x, y) that reaches `r` at most, again across any edge it crosses. */
    const wrap = (x: number, y: number, r: number, draw: () => void) => {
      for (const dx of [-S, 0, S])
        for (const dy of [-S, 0, S]) {
          if (x + dx < -r || x + dx > S + r || y + dy < -r || y + dy > S + r) continue;
          ctx.save();
          ctx.translate(x + dx, y + dy);
          draw();
          ctx.restore();
        }
    };
    // Soft patches (fading to nothing in their own colour: fading to transparent black leaves dirty rings).
    for (let i = 0; i < 70; i++) {
      const rgb = ["186,138,98", "222,184,140", "210,158,112"][i % 3];
      const rx = 90 + rnd() * 150;
      const ry = 50 + rnd() * 90;
      const turn = rnd() * 3;
      wrap(rnd() * S, rnd() * S, rx, () => {
        ctx.rotate(turn);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${rgb},0.4)`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
      });
    }
    // Wind ripples: short, broken, pale-topped arcs.
    ctx.lineCap = "round";
    for (let i = 0; i < 150; i++) {
      const len = 40 + rnd() * 90;
      const bow = 4 + rnd() * 7;
      const alpha = 0.1 + rnd() * 0.14;
      wrap(rnd() * S, rnd() * S, len, () => {
        ctx.rotate(-0.12 + (i % 5) * 0.06);
        for (const [dy, col] of [[0, `rgba(150,104,64,${alpha})`], [-3, `rgba(242,212,170,${alpha})`]] as const) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-len / 2, dy);
          ctx.quadraticCurveTo(0, dy - bow, len / 2, dy);
          ctx.stroke();
        }
      });
    }
    // Grit.
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 ? "rgba(140,98,62,0.3)" : "rgba(250,226,186,0.35)";
      ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
    }
    // Pebbles, in loose clusters, each with a shadow under it.
    for (let k = 0; k < 34; k++) {
      const kx = rnd() * S;
      const ky = rnd() * S;
      const n = 2 + Math.floor(rnd() * 6);
      for (let i = 0; i < n; i++) {
        const r = 2.5 + rnd() * rnd() * 7;
        const turn = rnd() * 3;
        const col = ["#a98260", "#bf9a72", "#94755a", "#dcbf96"][Math.floor(rnd() * 4)];
        wrap(kx + (rnd() - 0.5) * 110, ky + (rnd() - 0.5) * 110, r * 2, () => {
          ctx.fillStyle = "rgba(96,60,34,0.35)";
          ctx.beginPath();
          ctx.ellipse(r * 0.3, r * 0.35, r, r * 0.75, turn, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, r, r * 0.75, turn, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,244,220,0.35)";
          ctx.beginPath();
          ctx.ellipse(-r * 0.25, -r * 0.25, r * 0.45, r * 0.3, turn, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    // Dry scrub: fans of olive and straw blades.
    for (let i = 0; i < 20; i++) {
      const size = 12 + rnd() * 12;
      const lean = (rnd() - 0.5) * 0.5;
      wrap(rnd() * S, rnd() * S, size * 1.5, () => {
        ctx.fillStyle = "rgba(96,60,34,0.22)";
        ctx.beginPath();
        ctx.ellipse(3, 2, size * 0.7, size * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 9; k++) {
          const a = -Math.PI / 2 + (k - 4) * 0.27 + lean;
          const l = size * (1 - Math.abs(k - 4) * 0.09);
          ctx.strokeStyle = ["#8a7d3f", "#a8924e", "#756a35"][k % 3];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.7, Math.cos(a) * l, Math.sin(a) * l);
          ctx.stroke();
        }
      });
    }
  });
}

/**
 * Canyon floor at the bottom of a pit: dark, dry mud cracked into plates, with drifts of
 * blown sand and stones. One tile covers 8 units, drawn wrapped so no seams show.
 */
export function canyonTexture() {
  const S = 512;
  return canvasTexture("canyon", S, S, (ctx) => {
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // Plates: every pixel belongs to its nearest point of a jittered grid, and cracks run where two are as near.
    const N = 9;
    const cell = S / N;
    const pts = Array.from({ length: N * N }, (_, i) => ({
      x: ((i % N) + 0.15 + rnd() * 0.7) * cell,
      y: (Math.floor(i / N) + 0.15 + rnd() * 0.7) * cell,
      tone: rnd(),
    }));
    const img = ctx.createImageData(S, S);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const gx = Math.floor(x / cell);
        const gy = Math.floor(y / cell);
        let d1 = 1e9;
        let d2 = 1e9;
        let tone = 0;
        for (let j = gy - 1; j <= gy + 1; j++)
          for (let i = gx - 1; i <= gx + 1; i++) {
            const p = pts[((j + N) % N) * N + ((i + N) % N)];
            const dx = p.x + Math.floor(i / N) * S - x;
            const dy = p.y + Math.floor(j / N) * S - y;
            const d = dx * dx + dy * dy;
            if (d < d1) {
              d2 = d1;
              d1 = d;
              tone = p.tone;
            } else if (d < d2) d2 = d;
          }
        const edge = Math.sqrt(d2) - Math.sqrt(d1);
        // Dark in the crack, a pale curled lip beside it, then the plate's own tone.
        const k = edge < 2.6 ? 0.55 : edge < 6 ? 1.13 : 0.92 + tone * 0.16;
        const o = (y * S + x) * 4;
        img.data[o] = 134 * k;
        img.data[o + 1] = 86 * k;
        img.data[o + 2] = 54 * k;
        img.data[o + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    const wrap = (x: number, y: number, draw: () => void) => {
      for (const dx of [-S, 0, S])
        for (const dy of [-S, 0, S]) {
          ctx.save();
          ctx.translate(x + dx, y + dy);
          draw();
          ctx.restore();
        }
    };
    // Sand blown over the plates.
    for (let i = 0; i < 12; i++) {
      const rx = 50 + rnd() * 80;
      const ry = 25 + rnd() * 40;
      const turn = rnd() * 3;
      wrap(rnd() * S, rnd() * S, () => {
        ctx.rotate(turn);
        ctx.scale(rx, ry);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, "rgba(170,116,72,0.85)");
        g.addColorStop(0.5, "rgba(170,116,72,0.5)");
        g.addColorStop(1, "rgba(170,116,72,0)");
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
      });
    }
    // Stones, each with a shadow.
    for (let i = 0; i < 40; i++) {
      const r = 2.5 + rnd() * rnd() * 9;
      const turn = rnd() * 3;
      const col = ["#a37450", "#8a5f40", "#b98a60"][i % 3];
      wrap(rnd() * S, rnd() * S, () => {
        for (const [d, c] of [[r * 0.35, "rgba(50,26,12,0.5)"], [0, col]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.ellipse(d, d, r, r * 0.75, turn, 0, Math.PI * 2);
          ctx.fill();
        }
      });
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

/** Riveted iron plates (mine works): dull steel, scuffed, with rust bleeding down from the seams and rivets. */
export function ironTexture() {
  return canvasTexture("iron", 512, 128, (ctx) => {
    let seed = 41;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let p = 0; p < 2; p++) {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, p ? "#767b84" : "#6d727b");
      g.addColorStop(1, p ? "#5a5e66" : "#535760");
      ctx.fillStyle = g;
      ctx.fillRect(p * 256, 0, 256, 128);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = i % 2 ? "rgba(210,216,225,0.16)" : "rgba(25,28,34,0.16)";
      ctx.lineWidth = 1 + rnd() * 1.5;
      const x = rnd() * 512;
      const y = rnd() * 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14 + rnd() * 40, y + (rnd() - 0.5) * 8);
      ctx.stroke();
    }
    /** A streak of rust, run down from (x, y). */
    const bleed = (x: number, y: number, w: number, l: number, a: number) => {
      const g = ctx.createLinearGradient(0, y, 0, y + l);
      g.addColorStop(0, `rgba(158,82,38,${a})`);
      g.addColorStop(1, "rgba(158,82,38,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x + w * 0.15, y + l);
      ctx.lineTo(x - w * 0.15, y + l);
      ctx.fill();
    };
    for (const x0 of [0, 256]) {
      ctx.fillStyle = "rgba(140,74,36,0.35)";
      ctx.fillRect(x0, 0, 256, 9);
      ctx.fillRect(x0 + 246, 0, 10, 128);
      for (let i = 0; i < 15; i++) bleed(x0 + 8 + rnd() * 240, 6, 5 + rnd() * 16, 18 + rnd() * 70, 0.35 + rnd() * 0.3);
      ctx.fillStyle = "#2f3238";
      ctx.fillRect(x0, 0, 4, 128);
      ctx.fillStyle = "rgba(225,230,238,0.3)";
      ctx.fillRect(x0 + 4, 0, 2, 128);
      const rivet = (x: number, y: number) => {
        bleed(x, y, 7, 24, 0.55);
        ctx.fillStyle = "#34373d";
        ctx.beginPath();
        ctx.arc(x + 1, y + 1.5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a3a9b2";
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      };
      for (let x = 20; x < 250; x += 36) {
        rivet(x0 + x, 14);
        rivet(x0 + x, 112);
      }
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

/** What a wanted poster needs to draw its outlaw. */
export interface WantedFace {
  name: string;
  skin: string;
  hair: string;
  hairStyle: "quiff" | "spiky" | "bun";
  shirt: string;
  crime: string;
  reward: string;
}

/** Old paper wanted poster with a sketched portrait of the outlaw. */
export function wantedTexture(f: WantedFace) {
  const key = `wanted:${[f.name, f.skin, f.hair, f.hairStyle, f.shirt, f.crime, f.reward].join("|")}`;
  return canvasTexture(key, 256, 336, (ctx) => {
    const W = 256;
    const H = 336;
    const rand = rng(f.name.length * 31 + f.crime.length);
    // Aged paper with darker, burnt edges.
    ctx.fillStyle = "#ead6a6";
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 220);
    g.addColorStop(0, "rgba(255,240,200,0.35)");
    g.addColorStop(1, "rgba(110,70,30,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(120,80,40,${0.04 + rand() * 0.06})`;
      ctx.beginPath();
      ctx.arc(rand() * W, rand() * H, 2 + rand() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#5a3a1c";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    const ink = "#3a2412";
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fit = (text: string, y: number, size: number, max: number, weight = "bold", family = "Georgia, 'Times New Roman', serif") => {
      let s = size;
      ctx.font = `${weight} ${s}px ${family}`;
      while (ctx.measureText(text).width > max && s > 10) {
        s -= 1;
        ctx.font = `${weight} ${s}px ${family}`;
      }
      ctx.fillText(text, W / 2, y);
    };
    fit("WANTED", 44, 50, 220, "900");
    fit("DEAD OR ALIVE", 78, 16, 200);

    // Portrait in a frame.
    const px = 58;
    const py = 92;
    const pw = 140;
    const ph = 130;
    ctx.fillStyle = "#d9c08c";
    ctx.fillRect(px, py, pw, ph);
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    const cx = px + pw / 2;
    const cy = py + 70;
    // Shoulders in their shirt.
    ctx.fillStyle = f.shirt;
    ctx.beginPath();
    ctx.ellipse(cx, py + ph + 18, 62, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4f1e8";
    ctx.beginPath();
    ctx.moveTo(cx - 16, py + ph - 28);
    ctx.lineTo(cx, py + ph - 10);
    ctx.lineTo(cx + 16, py + ph - 28);
    ctx.closePath();
    ctx.fill();
    // Neck, ears, head.
    ctx.fillStyle = f.skin;
    ctx.fillRect(cx - 11, cy + 26, 22, 26);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + s * 37, cy + 2, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx, cy, 36, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hair.
    ctx.fillStyle = f.hair;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 22, 38, 24, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 38, cy - 23, 8, 18);
    ctx.fillRect(cx + 30, cy - 23, 8, 18);
    if (f.hairStyle === "quiff") {
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 34);
      ctx.quadraticCurveTo(cx + 4, cy - 78, cx + 34, cy - 44);
      ctx.quadraticCurveTo(cx + 6, cy - 50, cx - 26, cy - 34);
      ctx.fill();
    } else if (f.hairStyle === "spiky") {
      for (let i = 0; i < 6; i++) {
        const x = cx - 30 + i * 12;
        ctx.beginPath();
        ctx.moveTo(x - 7, cy - 36);
        ctx.lineTo(x + 2, cy - 66 + (i % 2) * 8);
        ctx.lineTo(x + 9, cy - 36);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy - 56, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    // A shifty face: narrowed eyes, raised brow, smirk.
    ctx.fillStyle = ink;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + s * 13, cy + 2, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = f.hair;
      ctx.beginPath();
      ctx.moveTo(cx + s * 5, cy - 8 + (s > 0 ? -3 : 1));
      ctx.lineTo(cx + s * 22, cy - 11 + (s > 0 ? -5 : 3));
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 22);
    ctx.quadraticCurveTo(cx + 4, cy + 27, cx + 14, cy + 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy + 4);
    ctx.lineTo(cx - 4, cy + 13);
    ctx.lineTo(cx + 2, cy + 13);
    ctx.stroke();
    // Sepia wash so it reads as a print.
    ctx.fillStyle = "rgba(150,105,50,0.28)";
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);

    ctx.fillStyle = ink;
    fit(f.name.toUpperCase(), 250, 30, 220, "900");
    fit(f.crime, 278, 15, 222, "italic bold");
    ctx.fillStyle = "#7a1f12";
    fit(f.reward, 308, 26, 220, "900");
  });
}

/**
 * Weathered sandstone, seen from above: the top of a natural rock ledge.
 * Mottled tones, pits and a few cracks; u across the ledge, v along it.
 */
export function ledgeTexture() {
  return canvasTexture("ledge", 128, 128, (ctx) => {
    ctx.fillStyle = "#d39a62";
    ctx.fillRect(0, 0, 128, 128);
    const tones = ["#e2ad74", "#c98a52", "#dba26a", "#bf7d47", "#e8b880"];
    for (let i = 0; i < 70; i++) {
      const x = (i * 53) % 128;
      const y = (i * 97 + (i % 7) * 11) % 128;
      ctx.fillStyle = tones[i % tones.length];
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + (i % 5) * 2, 3 + (i % 3) * 2, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Pits.
    ctx.fillStyle = "rgba(110, 60, 25, 0.35)";
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc((i * 41 + 7) % 128, (i * 73 + 19) % 128, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cracks.
    ctx.strokeStyle = "rgba(95, 50, 20, 0.45)";
    ctx.lineWidth = 1.2;
    for (let c = 0; c < 4; c++) {
      let x = (c * 37 + 10) % 128;
      let y = (c * 59) % 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += ((k * 13 + c * 7) % 11) - 5;
        y += 5 + ((k + c) % 4) * 2;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Bare, packed graveyard earth: brown dirt with pebbles, tufts of dry grass and boot scuffs. */
export function dirtTexture() {
  return canvasTexture("dirt", 128, 128, (ctx) => {
    ctx.fillStyle = "#9a6a42";
    ctx.fillRect(0, 0, 128, 128);
    const tones = ["#a8774c", "#8c5f3a", "#b0814f", "#94653e"];
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.ellipse((i * 59) % 128, (i * 83 + (i % 5) * 9) % 128, 6 + (i % 4) * 2, 4 + (i % 3) * 2, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Pebbles.
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 3 ? "#c9a57c" : "#6e4a2c";
      ctx.beginPath();
      ctx.ellipse((i * 37 + 5) % 128, (i * 71 + 13) % 128, 1.6 + (i % 3) * 0.6, 1.2 + (i % 2) * 0.5, i, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dry grass tufts.
    ctx.strokeStyle = "#7d8a3a";
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const x = (i * 47 + 20) % 128;
      const y = (i * 29 + 60) % 128;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + k * 1.6, y - 4 - (k & 1) * 2);
        ctx.stroke();
      }
    }
  });
}

// ---------------------------------------------------------------- the pub's bar

/**
 * Polished mahogany bar top: long boards running along v (the length of the
 * bar), deep red-brown with dark grain and a soft varnish sheen.
 */
export function barTopTexture() {
  return canvasTexture("bartop", 256, 256, (ctx) => {
    const tones = ["#6e2a17", "#76301b", "#682614", "#7b331d"];
    const rand = rng(41);
    for (let i = 0; i < 4; i++) {
      const x = i * 64;
      ctx.fillStyle = tones[i];
      ctx.fillRect(x, 0, 64, 256);
      // Grain: long wavy streaks along the board.
      for (let g = 0; g < 9; g++) {
        ctx.strokeStyle = `rgba(${rand() < 0.5 ? "40, 12, 4" : "150, 70, 40"}, ${0.12 + rand() * 0.16})`;
        ctx.lineWidth = 1 + rand() * 1.5;
        const gx = x + 4 + rand() * 56;
        const ph = rand() * 6;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        for (let y = 0; y <= 256; y += 8) ctx.lineTo(gx + Math.sin(y / 23 + ph) * 2.2 + Math.sin(y / 61 + ph * 2) * 1.5, y);
        ctx.stroke();
      }
      // Seam between boards.
      ctx.fillStyle = "#2a0d05";
      ctx.fillRect(x + 62, 0, 2, 256);
    }
    // Varnish sheen and the odd old ring mark from a pint glass.
    const sheen = ctx.createLinearGradient(0, 0, 256, 0);
    sheen.addColorStop(0, "rgba(255, 210, 170, 0)");
    sheen.addColorStop(0.45, "rgba(255, 210, 170, 0.08)");
    sheen.addColorStop(0.55, "rgba(255, 210, 170, 0.12)");
    sheen.addColorStop(1, "rgba(255, 210, 170, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 3; r++) {
      ctx.strokeStyle = "rgba(30, 8, 2, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(30 + rand() * 196, 30 + rand() * 196, 12 + rand() * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

/** Spilt beer: a glossy amber film with bright highlights and froth at the edges. */
export function beerSpillTexture() {
  return canvasTexture("beerspill", 128, 128, (ctx) => {
    ctx.fillStyle = "#e0a52c";
    ctx.fillRect(0, 0, 128, 128);
    const rand = rng(7);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255, ${200 + Math.floor(rand() * 55)}, 120, ${0.15 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(rand() * 128, rand() * 128, 2 + rand() * 10, 1 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = `rgba(255, 252, 235, ${0.4 + rand() * 0.5})`;
      ctx.beginPath();
      ctx.arc(rand() * 128, rand() * 128, 0.6 + rand() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** A stainless drip tray: a grille of slots over a dark well. */
export function dripTrayTexture() {
  return canvasTexture("driptray", 64, 64, (ctx) => {
    ctx.fillStyle = "#c9ced3";
    ctx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "#3b3326";
      ctx.fillRect(i * 16 + 4, 0, 8, 64);
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.fillRect(i * 16 + 2, 0, 2, 64);
    }
  });
}

/** A striped cotton bar towel. */
export function towelTexture() {
  return canvasTexture("bartowel", 64, 64, (ctx) => {
    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#2f4f8a";
    ctx.fillRect(0, 6, 64, 8);
    ctx.fillRect(0, 50, 64, 8);
    ctx.fillStyle = "#b8322b";
    ctx.fillRect(0, 18, 64, 3);
    ctx.fillRect(0, 43, 64, 3);
    ctx.fillStyle = "rgba(0, 0, 0, 0.06)";
    for (let x = 0; x < 64; x += 2) ctx.fillRect(x, 0, 1, 64);
  });
}
/** Pool / snooker table cloth: a fine nap with faint brushing lines (one repeat = 2 units). */
export function baizeTexture(colour: string) {
  return canvasTexture(`baize${colour}`, 128, 128, (ctx) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 128, 128);
    const rand = rng(colour.length * 977 + colour.charCodeAt(1) * 31);
    // Nap: tiny speckles, lighter and darker.
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
      ctx.fillRect(rand() * 128, rand() * 128, 1 + rand() * 2, 1);
    }
    // Brush strokes down the table.
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.025)";
      ctx.fillRect(rand() * 128, 0, 3 + rand() * 6, 128);
    }
  });
}
