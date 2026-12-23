"use client";

// What a ball looks like: plain in the player's colour, or a design unlocked with
// stars (challenges.ts). Designs keep some of the player's colour in them, so you
// can still tell whose ball is whose.
import * as THREE from "three";
import type { BallDesign } from "./players";
import { canvasTexture, dimpleTexture } from "./textures";

const W = 512;
const H = 256;
type Ctx = CanvasRenderingContext2D;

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
};

function designTexture(design: BallDesign, colour: string) {
  return canvasTexture(`ball:${design}:${colour}`, W, H, (c) => {
    PAINT[design](c, colour);
    // The dimples' shading over the top.
    c.globalCompositeOperation = "multiply";
    c.drawImage(dimpleTexture(false).image as HTMLCanvasElement, 0, 0, W, H);
  });
}

/** The ball's material (the caller's to dispose of; its textures are shared). */
export function ballMaterial(colour: string, design?: BallDesign) {
  const map = design && design in PAINT ? designTexture(design, colour) : null;
  return new THREE.MeshStandardMaterial({
    color: map ? "#ffffff" : colour,
    map: map ?? dimpleTexture(false),
    bumpMap: dimpleTexture(true),
    bumpScale: 2.2,
    roughness: design === "gold" ? 0.2 : 0.38,
    metalness: 0,
    emissive: map ? "#ffffff" : colour,
    emissiveMap: map,
    emissiveIntensity: 0.12,
  });
}
