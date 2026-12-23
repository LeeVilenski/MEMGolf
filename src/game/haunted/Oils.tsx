"use client";

// The family portraits, hung: a painting (see paintOil.ts) in a carved gilt frame.
import { useMemo } from "react";
import * as THREE from "three";
import { toonMap } from "../materials";
import { canvasTexture } from "../textures";
import type { Vec3 } from "../holes/types";
import { EYES, paintOil, type Sitter } from "./paintOil";

/** A painting's texture. (Each is painted once, whoever hangs it.) */
export function oilTexture(s: Sitter, w: number, h: number, eyes = true) {
  const W = h / w > 1.7 ? 320 : 224;
  const H = Math.round(((W * h) / w) / 8) * 8;
  const key = [s.coat, s.skin, s.hair, s.extra, s.back, s.hold, W, H, eyes].join();
  let seed = 0;
  for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  return canvasTexture(`haunt:oil:${key}`, W, H, (ctx) => paintOil(ctx, W, H, s, seed, eyes));
}

/** Leaves and beads, for the gold. */
function giltTexture() {
  return canvasTexture("haunt:gilt", 64, 128, (ctx) => {
    ctx.fillStyle = "#c08e36";
    ctx.fillRect(0, 0, 64, 128);
    // (Up the canvas is in towards the picture.)
    ctx.fillStyle = "#8f6322";
    ctx.fillRect(0, 34, 64, 5);
    ctx.fillRect(0, 88, 64, 4);
    for (const [x, q] of [[0, 1], [32, -1], [64, 1]]) {
      ctx.fillStyle = "#7d5419";
      ctx.beginPath();
      ctx.ellipse(x, 63, 15, 20, q * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e6bd5c";
      ctx.beginPath();
      ctx.ellipse(x - 1, 61, 11, 16, q * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#96691f";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - q * 7, 75);
      ctx.lineTo(x + q * 6, 48);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      ctx.fillStyle = "#7d5419";
      ctx.beginPath();
      ctx.arc(i * 16, 20, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0cf78";
      ctx.beginPath();
      ctx.arc(i * 16 - 1, 18, 5.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#e3b655";
    ctx.fillRect(0, 98, 64, 12);
    ctx.fillStyle = "#6e4917";
    ctx.fillRect(0, 122, 64, 6);
  });
}

/** Four lengths of moulding, mitred: how far in from the edge, and how far out from the wall. */
const MOULDING = [[0, -0.02], [0, 0.07], [0.12, 0.12], [0.3, 0.075], [0.55, 0.13], [0.74, 0.12], [0.86, 0.05], [1, 0.04]];
function frameGeometry(w: number, h: number, wide: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const corner = (i: number, k: number, z: number): Vec3 => [[-1, 1, 1, -1][i % 4] * (w / 2 - k * wide), [-1, -1, 1, 1][i % 4] * (h / 2 - k * wide), z];
  for (let i = 0; i < 4; i++) {
    const long = i % 2 ? h : w;
    const n = Math.max(1, Math.round(long / 0.34));
    for (let j = 0; j + 1 < MOULDING.length; j++) {
      const [k1, z1] = MOULDING[j];
      const [k2, z2] = MOULDING[j + 1];
      const [a, b, c, d] = [corner(i, k1, z1), corner(i + 1, k1, z1), corner(i + 1, k2, z2), corner(i, k2, z2)];
      const u = (k: number) => (k * wide * n) / long;
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      uv.push(u(k1), k1, n - u(k1), k1, n - u(k2), k2, u(k1), k1, n - u(k2), k2, u(k2), k2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** A painting w wide and h high over all, its frame's back at z = 0 and its middle at the origin. (Put it in a Static.) */
export function Oil({ sitter, w, h, eyes = true, rim = 0.2 }: { sitter: Sitter; w: number; h: number; eyes?: boolean; rim?: number }) {
  const frame = useMemo(() => frameGeometry(w, h, rim), [w, h, rim]);
  const [iw, ih] = [w - rim * 1.9, h - rim * 1.9];
  // (All the gold's one material, and throws no shadow: one draw for a wall of them.)
  const gold = toonMap(giltTexture());
  return (
    <>
      <mesh geometry={frame} material={gold} receiveShadow />
      <mesh position={[0, 0, 0.035]} material={toonMap(oilTexture(sitter, iw, ih, eyes))} receiveShadow>
        <planeGeometry args={[iw, ih]} />
      </mesh>
      {/* A leaf over each mitre, and a shell at the top. */}
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((y) => (
          <mesh key={`${x}${y}`} position={[x * (w / 2 - rim * 0.45), y * (h / 2 - rim * 0.45), 0.1]} rotation={[0, 0, (-x * y * Math.PI) / 4]} scale={[0.62, 1, 0.32]} material={gold}>
            <sphereGeometry args={[rim * 0.8, 10, 8]} />
          </mesh>
        )),
      )}
      {[-0.5, -0.25, 0, 0.25, 0.5].map((a) => (
        <mesh key={a} position={[-Math.sin(a * 1.9) * rim * 0.8, h / 2 - rim * 0.55 + Math.cos(a * 1.9) * rim * 0.6, 0.09]} rotation={[0, 0, a * 1.9]} scale={[0.36, 1, 0.4]} material={gold}>
          <sphereGeometry args={[rim * 0.62, 8, 6]} />
        </mesh>
      ))}
    </>
  );
}

/** Where the eyes are on an Oil this size: across from the middle, and up from it. (And the painting's own width.) */
export function eyesOf(w: number, h: number, rim = 0.2) {
  const [iw, ih] = [w - rim * 1.9, h - rim * 1.9];
  return { x: EYES.x * iw, y: ih / 2 - EYES.y * iw, u: iw };
}
