import * as THREE from "three";

// Chunky cartoon look: three-band toon shading shared by every material.
let gradient: THREE.DataTexture | null = null;

function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const cache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: string) {
  let m = cache.get(color);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() });
    cache.set(color, m);
  }
  return m;
}

export const PALETTE = {
  felt: "#46b04f",
  feltDark: "#3a9a43",
  wood: "#a8652f",
  woodDark: "#7a4520",
  plank: "#c98b4c",
  rail: "#6b6b73",
  desert: "#e7b77a",
  mesa: "#c4643a",
  cactus: "#3f8a3a",
  barrel: "#8c4f24",
  metal: "#c8c8d0",
  cup: "#1b120a",
  flag: "#c0392b",
  ball: "#fffdf6",
};
