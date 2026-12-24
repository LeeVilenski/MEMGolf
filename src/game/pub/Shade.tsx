"use client";

// Painted light and shade for the Pub: soft shadows where furniture meets the
// floor, and pools of lamplight on it. They are only flat pictures laid on the
// floor, melted into one or two meshes by <Static>, so they cost next to
// nothing (a real light or a bigger shadow map would cost on every pixel).
import * as THREE from "three";
import { canvasTexture } from "../textures";

function glowTexture(key: string, stops: [number, number][]) {
  return canvasTexture(key, 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

const cache = new Map<string, THREE.MeshBasicMaterial>();

/** (No slope factor: from a long way off, side on, it would lift the glow right up through the course above it.) */
function decal(key: string, make: () => THREE.MeshBasicMaterialParameters) {
  let m = cache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2, ...make() });
    // Lies flat and may be drawn in any order: safe to melt together (see Static), and never in the camera's way.
    m.userData.decal = true;
    cache.set(key, m);
  }
  return m;
}

const shadowMaterial = () =>
  decal("shadow", () => ({ map: glowTexture("pub-soft-shadow", [[0, 0.62], [0.45, 0.5], [0.75, 0.18], [1, 0]]), color: "#120700" }));

const lampMaterial = (colour: string, strength: number) =>
  decal(`${colour}|${strength}`, () => ({
    map: glowTexture("pub-lamp-pool", [[0, 0.55], [0.35, 0.36], [0.7, 0.11], [1, 0]]),
    color: colour,
    opacity: strength,
    blending: THREE.AdditiveBlending,
    fog: false,
  }));

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/** The soft dark patch under something standing on the floor, `size` = how far it spreads across and along. */
export function SoftShadow({ size, at = [0, 0, 0] }: { size: [number, number]; at?: [number, number, number] }) {
  return (
    <mesh position={[at[0], at[1] + 0.015, at[2]]} rotation={FLAT} material={shadowMaterial()}>
      <planeGeometry args={size} />
    </mesh>
  );
}

/** A pool of light on the floor under a lamp. */
export function LampPool({ at, radius, colour, strength }: { at: [number, number, number]; radius: number; colour: string; strength: number }) {
  return (
    <mesh position={at} rotation={FLAT} material={lampMaterial(colour, strength)}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  );
}
