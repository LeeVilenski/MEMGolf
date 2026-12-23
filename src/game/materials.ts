import * as THREE from "three";

// Chunky cartoon look: three-band toon shading shared by every material.
let gradient: THREE.DataTexture | null = null;

export function toonGradient() {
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
    plain.add(m);
  }
  return m;
}

const plain = new WeakSet<THREE.Material>();

/** Is this one of toon()'s own plain colours (so it can be painted into the vertices of a shared mesh instead)? */
export const isPlainToon = (m: THREE.Material) => plain.has(m);

let painted: THREE.MeshToonMaterial | null = null;

/** The toon material that takes its colour from the vertices. */
export function paintedToon() {
  return (painted ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
}

const mapCache = new Map<string, THREE.MeshToonMaterial>();

/** Toon material with a texture map (cached per texture). */
export function toonMap(map: THREE.Texture, color = "#ffffff") {
  const key = map.uuid + color;
  let m = mapCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, map, gradientMap: toonGradient() });
    mapCache.set(key, m);
  }
  return m;
}

export const SANDSTONE = ["#d98a4e", "#c8743c", "#e6a46a", "#bf6a33", "#dd9558"];

export const PALETTE = {
  felt: "#5cb83c",
  feltAlt: "#4fa833",
  feltDark: "#3f8f2a",
  wood: "#a8652f",
  woodDark: "#7a4520",
  plank: "#c98b4c",
  rail: "#6b6b73",
  desert: "#e2b77c",
  water: "#3b9fd6",
  mesa: "#c4643a",
  cactus: "#3f8a3a",
  barrel: "#8c4f24",
  metal: "#c8c8d0",
  cup: "#1b120a",
  flag: "#c0392b",
  ball: "#fffdf6",
};

const surfaceCache = new Map<string, THREE.MeshToonMaterial>();

/**
 * Shared, two-sided toon material for a playing surface whose UVs are in
 * world units (felt: u = x, v = -z, so the chequers line up across every
 * floor and ramp; planks: u across the walk, v along it).
 */
export function surfaceMaterial(key: string, map: () => THREE.Texture) {
  let m = surfaceCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ map: map(), gradientMap: toonGradient(), side: THREE.DoubleSide });
    surfaceCache.set(key, m);
  }
  return m;
}
