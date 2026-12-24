"use client";

// The little shapes everything on the island's built from, and the things it's
// built from more than once: logs, rocks, palms and crabs.
import * as THREE from "three";
import type { Vec3 } from "../holes/types";
import { toon, toonGradient, toonMap } from "../materials";
import { logEndTexture, repeated } from "../textures";
import { blocksTexture, driftwoodTexture, cragTexture, leavesTexture } from "./textures";

type Mat = string | THREE.Material | THREE.Material[];
const mat = (c: Mat) => (typeof c === "string" ? toon(c) : c);
export function Bit({ at, size, c, rot = [0, 0, 0] }: { at: Vec3; size: Vec3; c: Mat; rot?: Vec3 }) {
  return (
    <mesh position={at} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}
export function Tube({ at, r, r2 = r, h, c, rot = [0, 0, 0], n = 10 }: { at: Vec3; r: number; r2?: number; h: number; c: Mat; rot?: Vec3; n?: number }) {
  return (
    <mesh position={at} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2, h, n]} />
    </mesh>
  );
}
export function Blob({ at, r, c, scale = [1, 1, 1], rot = [0, 0, 0] }: { at: Vec3; r: number; c: Mat; scale?: Vec3; rot?: Vec3 }) {
  return (
    <mesh position={at} scale={scale} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <sphereGeometry args={[r, 14, 10]} />
    </mesh>
  );
}
export function Rock({ at, r, c = "#8b7d78", scale = [1, 0.7, 1], turn = 0 }: { at: Vec3; r: number; c?: string; scale?: Vec3; turn?: number }) {
  return (
    <mesh position={at} scale={scale} rotation={[0.2, turn, 0.1]} material={toon(c)} castShadow receiveShadow>
      <dodecahedronGeometry args={[r, 0]} />
    </mesh>
  );
}
export const driftwood = () => [toonMap(driftwoodTexture()), toonMap(logEndTexture(), "#fff2e2"), toonMap(logEndTexture(), "#fff2e2")];
/** A log lying along x. */
export function Log({ at, r, l, turn = 0 }: { at: Vec3; r: number; l: number; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Tube at={[0, 0, 0]} r={r} r2={r * 1.08} h={l} rot={[0, 0, Math.PI / 2]} c={driftwood()} n={12} />
    </group>
  );
}

// ------------------------------------------------------------------ leaves

/** The top of a tree, or a bush: a lumpy ball, about 1 across the middle. */
const lumpy = (round: number, up: number) => {
  const g = new THREE.SphereGeometry(1, round, up);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const lump = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.cos(v.z * 5) * 0.2 + Math.sin(v.x * 9 + v.z * 7) * 0.05;
    // (Darker underneath, where the light doesn't get.)
    const k = 0.62 + 0.38 * Math.min(1, Math.max(0, v.y * 0.8 + 0.6 + lump));
    col.push(k, k, k);
    v.multiplyScalar(1 + lump);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // (The seam down the back: both edges of it are lit alike.)
  const n = g.attributes.normal;
  for (let r = 0; r <= up; r++) {
    const [a, b] = [r * (round + 1), r * (round + 1) + round];
    v.fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
};
export const canopy = lumpy(12, 9);
/** The same, plainer, for a whole jungle of them (hundreds are drawn at once). */
export const canopyFar = lumpy(8, 6);
let leafy: THREE.MeshToonMaterial | null = null;
/** What a whole jungle of them is made of (each takes its green from its instance colour). */
export const leafyMaterial = () => (leafy ??= new THREE.MeshToonMaterial({ map: repeated(leavesTexture(), 3, 1.5), vertexColors: true, gradientMap: toonGradient() }));
/** Somewhere green on top: leaves, tinted. */
export const leaves = (c: string) => toonMap(repeatedLeaves(), c);
let rep: THREE.Texture | null = null;
const repeatedLeaves = () => (rep ??= repeated(leavesTexture(), 3, 2));

// ------------------------------------------------------------------ palms

const leaf = (n: number) => {
  // A curved leaf, along +z, drooping.
  const g = new THREE.BufferGeometry();
  const v: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const w = 0.3 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) + 0.01;
    const y = 0.32 * Math.sin(u * 2) - u * u * 1.05;
    const z = u * 2.3;
    v.push(-w, y - w * 0.5, z, 0, y, z, w, y - w * 0.5, z);
    if (i < n) {
      const a = i * 3;
      ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  // (Both sides show.)
  ix.push(...ix.slice().reverse());
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // (The two faces' normals cancel out: light it from above.)
  const nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < nn.count; i++) nn.setXYZ(i, (i % 3) - 1, 1.4, 0.4);
  g.normalizeNormals();
  return g;
};
const frond = leaf(7);
/** One with hardly any triangles in it, for the undergrowth. */
export const sprig = leaf(2);

export function Palm({ at, h = 5, lean = 0.5, turn = 0, nuts = true }: { at: Vec3; h?: number; lean?: number; turn?: number; nuts?: boolean }) {
  const n = 7;
  const bend = (u: number): Vec3 => [lean * h * 0.35 * u * u, h * u, 0];
  const top = bend(1);
  return (
    <group position={at} rotation={[0, turn, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = bend(i / n);
        const b = bend((i + 1) / n);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return <Tube key={i} at={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} r={0.15 - i * 0.008} r2={0.21 - i * 0.011} h={len + 0.04} rot={[0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])]} c={i % 2 ? "#a97b52" : "#94683f"} n={8} />;
      })}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} geometry={frond} position={[top[0], top[1] + 0.05, 0]} rotation={[i % 2 ? -0.28 : 0.14, (i / 11) * Math.PI * 2, 0, "YXZ"]} scale={[1, 1, 0.85 + (i % 3) * 0.14]} material={toon(["#3f9a4c", "#58b356", "#2f8646"][i % 3])} castShadow />
      ))}
      {nuts && [0, 2.1, 4.2].map((a) => <Blob key={a} at={[top[0] + Math.cos(a) * 0.2, top[1] - 0.14, Math.sin(a) * 0.2]} r={0.15} c="#7a4f2c" />)}
    </group>
  );
}

export const Grass = ({ at, s = 1 }: { at: Vec3; s?: number }) => (
  <group position={at} scale={s}>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[Math.sin(i * 2.4) * 0.1, 0.22, Math.cos(i * 2.4) * 0.1]} rotation={[Math.cos(i * 2.4) * 0.4, 0, -Math.sin(i * 2.4) * 0.4]} material={toon(i % 2 ? "#7fae4e" : "#94bf5c")}>
        <coneGeometry args={[0.035, 0.55, 4]} />
      </mesh>
    ))}
  </group>
);

/** A big fern, or a small one. */
export function Fern({ at, s = 1, turn = 0 }: { at: Vec3; s?: number; turn?: number }) {
  return (
    <group position={at} scale={s} rotation={[0, turn, 0]}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} geometry={frond} rotation={[i % 2 ? -0.75 : -0.4, (i / 9) * Math.PI * 2, 0, "YXZ"]} scale={[0.75, 0.9, 0.42 + (i % 3) * 0.07]} material={toon(["#3f9a4c", "#6cc05a", "#2f8646"][i % 3])} castShadow />
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ crabs

/** A crab, facing +z. Its legs are still: whoever moves it can wiggle the group. */
export function Crab({ scale = 1, c = "#f0563f", holding }: { scale?: number; c?: string; holding?: boolean }) {
  return (
    <group scale={scale}>
      <Blob at={[0, 0.2, 0]} r={0.28} c={c} scale={[1.25, 0.6, 0.9]} />
      <Blob at={[0, 0.15, 0.06]} r={0.24} c="#ffb694" scale={[1.1, 0.45, 0.9]} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Tube at={[k * 0.1, 0.4, 0.17]} r={0.02} h={0.18} c={c} n={5} />
          <Blob at={[k * 0.1, 0.52, 0.18]} r={0.065} c="#ffffff" />
          <Blob at={[k * 0.1, 0.525, 0.235]} r={0.03} c="#1d1a24" />
          {[-0.12, 0.02, 0.16].map((z, i) => (
            <Tube key={z} at={[k * 0.38, 0.12, -z]} r={0.022} r2={0.035} h={0.34} rot={[(i - 1) * 0.3, 0, k * 1.05]} c={c} n={5} />
          ))}
          <Tube at={[k * 0.34, 0.2, 0.25]} r={0.045} h={0.26} rot={[0.9, 0, k * -0.5]} c={c} n={6} />
          <group position={holding ? [k * 0.2, 0.4, 0.5] : [k * 0.38, 0.28, 0.4]} rotation={[0, holding ? k * -0.7 : 0, 0]}>
            <Blob at={[0, 0, 0]} r={0.12} c={c} scale={[0.8, 0.7, 1.2]} />
            <Blob at={[k * -0.06, 0.03, 0.14]} r={0.06} c={c} scale={[0.6, 0.6, 1.5]} />
            <Blob at={[k * 0.06, 0.03, 0.13]} r={0.05} c={c} scale={[0.6, 0.6, 1.5]} />
          </group>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ rock and masonry

const cut = new Map<string, THREE.Material>();
/** (Only so many sizes of each, so that they melt down together.) */
const near = (n: number) => 2 ** Math.round(Math.log2(Math.max(0.25, n)));
const cached = (tex: () => THREE.Texture, name: string, u: number, v: number, c: string) => {
  const key = `${name}:${near(u)}:${near(v)}:${c}`;
  let m = cut.get(key);
  if (!m) cut.set(key, (m = toonMap(repeated(tex(), near(u), near(v)), c)));
  return m;
};
/** The temple's carved blocks. */
export const blocks = (u: number, v: number, c = "#ffffff") => cached(blocksTexture, "blocks", u, v, c);
/** Weathered rock. */
export const stone = (c: string, u = 2, v = 1) => cached(cragTexture, "stone", u, v, c);
