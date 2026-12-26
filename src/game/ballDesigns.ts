"use client";

// What a ball looks like: plain in the player's colour, or an unlocked design
// (challenges.ts). Designs keep some of the player's colour in them, so you
// can still tell whose ball is whose.
import * as THREE from "three";
import type { BallDesign } from "./players";
import { canvasTexture, dimpleTexture } from "./textures";

const W = 512;
const H = 256;
type Ctx = CanvasRenderingContext2D;

const fill = (c: Ctx, colour: string) => {
  c.fillStyle = colour;
  c.fillRect(0, 0, W, H);
};
/** A disc on the ball at (x, y) of the map, stretched sideways to look round away from the middle; it joins up round the back. */
const spot = (c: Ctx, x: number, y: number, r: number, colour: string) => {
  const wide = 1 / Math.max(0.2, Math.sin((y / H) * Math.PI));
  c.fillStyle = colour;
  for (const dx of [-W, 0, W]) {
    c.beginPath();
    c.ellipse(x + dx, y, r * wide, r, 0, 0, Math.PI * 2);
    c.fill();
  }
};

/** Each paints a map of the ball: x round it, y from pole to pole. */
const PAINT: Record<BallDesign, (c: Ctx, colour: string) => void> = {
  stripe: (c, colour) => {
    c.fillStyle = colour;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#ffffff";
    c.fillRect(0, H * 0.34, W, H * 0.32);
  },
  beach: (c, colour) => {
    const panels = [colour, "#ffffff", "#ffd23f", "#ffffff", "#2f9be8", "#ffffff"];
    panels.forEach((p, i) => {
      c.fillStyle = p;
      c.fillRect((i * W) / 6, 0, W / 6 + 1, H);
    });
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H * 0.11);
    c.fillRect(0, H * 0.89, W, H * 0.11);
  },
  eight: (c, colour) => {
    c.fillStyle = "#17181c";
    c.fillRect(0, 0, W, H);
    for (const x of [W * 0.25, W * 0.75]) {
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, H / 2, 58, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(x, H / 2, 46, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#17181c";
      c.font = "900 72px system-ui, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("8", x, H / 2 + 5);
    }
  },
  marble: (c, colour) => {
    c.fillStyle = colour;
    c.fillRect(0, 0, W, H);
    // Ribbons that wave a whole number of times round, so they join up.
    const ribbons: [number, number, string][] = [
      [0.12, 20, "rgba(255,255,255,0.9)"],
      [0.32, 12, "rgba(20,24,50,0.55)"],
      [0.5, 26, "rgba(255,255,255,0.9)"],
      [0.68, 10, "rgba(255,255,255,0.6)"],
      [0.84, 18, "rgba(20,24,50,0.55)"],
    ];
    for (const [y, w, col] of ribbons) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      for (let x = -8; x <= W + 8; x += 8) {
        const a = (x / W) * Math.PI * 2;
        c.lineTo(x, y * H + Math.sin(a * 2 + y * 9) * 20 + Math.sin(a * 3 + y * 20) * 9);
      }
      c.stroke();
    }
  },
  // Every ace in the Wild West: a woven blanket, zigzags and all.
  poncho: (c, colour) => {
    c.fillStyle = "#b8402a";
    c.fillRect(0, 0, W, H);
    const bands: [number, number, string][] = [
      [0.14, 0.05, "#f0dcae"],
      [0.22, 0.03, "#2c6e6a"],
      [0.75, 0.03, "#2c6e6a"],
      [0.81, 0.05, "#f0dcae"],
    ];
    for (const [y, h, col] of bands) {
      c.fillStyle = col;
      c.fillRect(0, y * H, W, h * H);
    }
    c.fillStyle = colour;
    c.fillRect(0, H * 0.34, W, H * 0.32);
    // Stepped diamonds, sixteen times round.
    for (let i = 0; i < 16; i++) {
      const x = ((i + 0.5) * W) / 16;
      c.fillStyle = i % 2 ? "#f0dcae" : "#e9a23b";
      for (let s = 0; s < 4; s++) c.fillRect(x - 14 + s * 4, H * (0.47 - s * 0.03), 28 - s * 8, H * (0.06 + s * 0.06));
    }
  },
  // Every ace in the Pub: amber, with a good head on it.
  pint: (c, colour) => {
    const g = c.createLinearGradient(0, H * 0.3, 0, H);
    g.addColorStop(0, "#f0a72c");
    g.addColorStop(1, "#a85a0e");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,236,180,0.75)";
    for (let i = 0; i < 60; i++) {
      c.beginPath();
      c.arc((i * 97) % W, H * (0.42 + ((i * 37) % 55) / 100), 2 + (i % 3), 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#fff6df";
    c.fillRect(0, 0, W, H * 0.3);
    for (let i = 0; i <= 16; i++) {
      c.beginPath();
      c.arc((i * W) / 16, H * 0.3, 18 + ((i % 16) * 7) % 10, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = colour;
    c.fillRect(0, H * 0.62, W, H * 0.07);
  },
  gold: (c, colour) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffdf6b");
    g.addColorStop(0.45, "#f7b412");
    g.addColorStop(1, "#b87808");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = colour;
    c.fillRect(0, H * 0.46, W, H * 0.08);
  },
  melon: (c, colour) => {
    fill(c, "#2f8f3e");
    // Dark stripes from end to end, ragged at the edges.
    c.fillStyle = "#175a26";
    for (let i = 0; i < 10; i++) {
      const x = ((i + 0.5) * W) / 10;
      c.beginPath();
      for (let k = 0; k <= 32; k++) c.lineTo(x - 9 - (k % 2) * 5, (k * H) / 32);
      for (let k = 32; k >= 0; k--) c.lineTo(x + 9 + (k % 2) * 5, (k * H) / 32);
      c.fill();
    }
    // A slice out of it, all the way round: rind, flesh and pips.
    c.fillStyle = "#e9f5d0";
    c.fillRect(0, H * 0.38, W, H * 0.24);
    c.fillStyle = colour;
    c.fillRect(0, H * 0.41, W, H * 0.18);
    for (let i = 0; i < 20; i++) spot(c, ((i + 0.5) * W) / 20, H * (i % 2 ? 0.47 : 0.53), 4, "#1f1712");
  },
  football: (c, colour) => {
    fill(c, "#ffffff");
    // A dodecahedron's twelve faces: one at each pole, and two rings of five.
    const patch = (lon: number, lat: number) => spot(c, lon * W, (0.5 - lat / 180) * H, 27, colour);
    c.strokeStyle = "#3a3f4b";
    c.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const [a, b] = [(i / 5) * W, ((i + 0.5) / 5) * W];
      const [up, down] = [(0.5 - 26.57 / 180) * H, (0.5 + 26.57 / 180) * H];
      const lines = [[a, 0, a, up], [b, down, b, H], [a, up, b, down], [b, down, a + W / 5, up], [a, up, a + W / 5, up], [b, down, b + W / 5, down]];
      for (const [x1, y1, x2, y2] of lines)
        for (const dx of [0, -W]) {
          c.beginPath();
          c.moveTo(x1 + dx, y1);
          c.lineTo(x2 + dx, y2);
          c.stroke();
        }
    }
    for (let i = 0; i < 5; i++) {
      patch(i / 5, 26.57);
      patch((i + 0.5) / 5, -26.57);
    }
    c.fillStyle = colour;
    c.fillRect(0, 0, W, 25);
    c.fillRect(0, H - 25, W, 25);
  },
  galaxy: (c, colour) => {
    fill(c, "#130f2e");
    c.filter = "blur(14px)";
    for (let i = 0; i < 26; i++) {
      const x = (i * W) / 26;
      const y = H * (0.5 + 0.2 * Math.sin((x / W) * Math.PI * 4));
      spot(c, x, y, 24 + (i % 4) * 6, i % 3 ? "rgba(150,80,220,0.5)" : colour);
    }
    c.filter = "none";
    for (let i = 0; i < 130; i++) spot(c, (i * 197.3) % W, 14 + ((i * 83.7) % (H - 28)), i % 9 ? 1.5 : 3.2, i % 4 ? "#ffffff" : "#ffe9a8");
  },
  // Every ace in the Haunted Mansion: a ghost, looking back at you.
  spook: (c, colour) => {
    fill(c, "#f4f3fb");
    c.fillStyle = "#d9d6ec";
    for (let i = 0; i < 8; i++) {
      c.beginPath();
      c.ellipse(((i + 0.5) * W) / 8, H, 22, 62, 0, 0, Math.PI * 2);
      c.fill();
    }
    for (const x of [W * 0.25, W * 0.75]) {
      for (const s of [-1, 1]) {
        c.fillStyle = "#221c33";
        c.beginPath();
        c.ellipse(x + s * 21, H * 0.43, 12, 19, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = colour;
        c.beginPath();
        c.arc(x + s * 21, H * 0.46, 5, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#221c33";
      c.beginPath();
      c.ellipse(x, H * 0.61, 10, 15, 0, 0, Math.PI * 2);
      c.fill();
    }
  },
  // Every ace on Mulligan's Island: husk and three eyes, with a band of the player's colour.
  coconut: (c, colour) => {
    fill(c, "#6b4022");
    for (let i = 0; i < 700; i++) {
      c.strokeStyle = i % 3 ? "rgba(168,112,62,0.55)" : "rgba(52,28,14,0.55)";
      c.lineWidth = 1.5;
      const [x, y] = [(i * 91.7) % W, (i * 57.3) % H];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + ((i % 5) - 2) * 2, y + 14);
      c.stroke();
    }
    c.fillStyle = colour;
    c.fillRect(0, H * 0.72, W, H * 0.09);
    for (const x of [W * 0.25, W * 0.75]) {
      spot(c, x - 18, H * 0.4, 9, "#25130a");
      spot(c, x + 18, H * 0.4, 9, "#25130a");
      spot(c, x, H * 0.54, 11, "#25130a");
    }
  },
  // Every ace at the Royal Albatross: little mirrors, some of them catching the player's colour.
  glitterball: (c, colour) => {
    fill(c, "#5f6878");
    for (let r = 0; r < 14; r++)
      for (let i = 0; i < 28; i++) {
        const k = (i * 7 + r * 13) % 11;
        c.fillStyle = k === 0 ? colour : k < 3 ? "#ffffff" : k < 6 ? "#c9d3e2" : k < 9 ? "#9aa7bb" : "#7f8ca2";
        c.fillRect((i * W) / 28 + 1, (r * H) / 14 + 1, W / 28 - 2, H / 14 - 2);
      }
  },
  // Every ace in One Small Putt: a gas giant, with a storm on it.
  planet: (c, colour) => {
    const bands = ["#e9c79a", "#c98a55", "#f1dcb8", "#b56a3c", "#eccda2", "#d29a66", "#f4e4c6", "#bd7747"];
    bands.forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, (i * H) / bands.length + Math.sin((x / W) * Math.PI * 2 * (2 + (i % 3)) + i * 2) * 5);
      c.lineTo(W, H);
      c.fill();
    });
    spot(c, W * 0.3, H * 0.62, 25, "#fff2dc");
    spot(c, W * 0.3, H * 0.62, 18, colour);
    spot(c, W * 0.74, H * 0.36, 12, "#fff2dc");
    spot(c, W * 0.74, H * 0.36, 8, colour);
  },
  // Every ace at The Grand Bogey: a brass desk bell, on a base in the player's colour.
  deskbell: (c, colour) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    for (const [at, col] of [[0, "#fff6cf"], [0.3, "#f3cf6a"], [0.48, "#c9912c"], [0.56, "#a8741c"], [0.6, "#f0c860"]] as const) g.addColorStop(at, col);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = colour;
    c.fillRect(0, H * 0.64, W, H * 0.36);
    c.fillStyle = "#7a5010";
    c.fillRect(0, H * 0.62, W, H * 0.025);
    // The button on top.
    c.fillStyle = "#2a2d38";
    c.fillRect(0, 0, W, H * 0.1);
    c.fillStyle = "#fffbe8";
    for (const x of [W * 0.2, W * 0.7]) c.fillRect(x, H * 0.2, W * 0.05, H * 0.3);
  },
  pinball: (c, colour) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    for (const [at, col] of [[0, "#ffffff"], [0.4, "#c3ccd8"], [0.5, "#525c6b"], [0.56, "#8f9bab"], [1, "#e9eef4"]] as const) g.addColorStop(at, col);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = colour;
    c.fillRect(0, H * 0.47, W, H * 0.06);
  },
  duck: (c, colour) => {
    fill(c, "#ffd21f");
    for (const x of [W * 0.25, W * 0.75]) {
      for (const s of [-1, 1]) {
        spot(c, x + s * 30, H * 0.4, 14, "#ffffff");
        spot(c, x + s * 28, H * 0.41, 8, "#1d1a20");
      }
      c.fillStyle = "#f0761b";
      c.beginPath();
      c.ellipse(x, H * 0.55, 30, 15, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#a94a0a";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x - 28, H * 0.55);
      c.quadraticCurveTo(x, H * 0.585, x + 28, H * 0.55);
      c.stroke();
    }
    c.fillStyle = colour;
    c.fillRect(0, H * 0.8, W, H * 0.07);
  },
};

function designTexture(design: BallDesign, colour: string) {
  return canvasTexture(`ball:${design}:${colour}`, W, H, (c) => {
    PAINT[design](c, colour);
    // The dimples' shading over the top.
    c.globalCompositeOperation = "multiply";
    c.drawImage(dimpleTexture(false).image as HTMLCanvasElement, 0, 0, W, H);
  });
}

const SHINY: BallDesign[] = ["gold", "glitterball", "pinball", "deskbell"];

/** The ball's material (the caller's to dispose of; its textures are shared). */
export function ballMaterial(colour: string, design?: BallDesign) {
  const map = design && design in PAINT ? designTexture(design, colour) : null;
  return new THREE.MeshStandardMaterial({
    color: map ? "#ffffff" : colour,
    map: map ?? dimpleTexture(false),
    bumpMap: dimpleTexture(true),
    bumpScale: 2.2,
    roughness: design && SHINY.includes(design) ? 0.2 : 0.38,
    metalness: 0,
    emissive: map ? "#ffffff" : colour,
    emissiveMap: map,
    emissiveIntensity: 0.12,
  });
}
