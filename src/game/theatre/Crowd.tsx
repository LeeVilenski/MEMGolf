"use client";

// The audience, by the dozen: a few round shapes each, drawn all at once however many there are.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Vec3 } from "../holes/types";
import { toonGradient } from "../materials";

/** Where somebody's sitting (the floor by their feet), and which way they face (0: south, Math.PI: the stage). */
export interface Sitter {
  at: Vec3;
  turn?: number;
}
const COATS = ["#1f1d33", "#2f8f86", "#c95f8a", "#3a4a7c", "#d98a3c", "#6a4a8c", "#1f1d33", "#a7354a", "#4a6a4c", "#e2c27a"];
const SKINS = ["#f0b48c", "#8a5a3c", "#d99a70", "#f6c9a4", "#6e452e"];
const HAIR = ["#4a2c20", "#2b1a14", "#e2b36b", "#8a4a22", "#c9c4c0"];

const shapes = () => ({
  body: new THREE.CylinderGeometry(0.17, 0.23, 0.62, 9).translate(0, 0.93, 0),
  lap: new THREE.BoxGeometry(0.4, 0.2, 0.5).translate(0, 0.6, 0.24),
  head: new THREE.SphereGeometry(0.17, 9, 6).translate(0, 1.41, 0),
  hair: new THREE.SphereGeometry(0.18, 9, 6).scale(1.02, 0.95, 0.95).translate(0, 1.47, -0.05),
});
let shared: ReturnType<typeof shapes> | null = null;
let white: THREE.MeshToonMaterial | null = null;

export function Crowd({ people, seed = 0 }: { people: Sitter[]; seed?: number }) {
  const geo = (shared ??= shapes());
  const mat = (white ??= new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: toonGradient() }));
  const parts = useRef<(THREE.InstancedMesh | null)[]>([]);
  const names = ["body", "lap", "head", "hair"] as const;
  const looks = useMemo(() => people.map((_, i) => {
    const k = (i * 37 + seed * 11 + ((i * i) % 7)) % 997;
    const coat = COATS[k % COATS.length];
    return { body: coat, lap: coat, head: SKINS[(k >> 1) % SKINS.length], hair: HAIR[(k >> 2) % HAIR.length] };
  }), [people, seed]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    parts.current.forEach((mesh, j) => {
      if (!mesh) return;
      people.forEach((p, i) => {
        m.makeRotationY(p.turn ?? Math.PI).setPosition(p.at[0], p.at[1], p.at[2]);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(looks[i][names[j]]));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, looks]);
  return (
    <group userData={{ noCam: true, noFade: true }}>
      {names.map((n, j) => <instancedMesh key={n} ref={(e) => void (parts.current[j] = e)} args={[geo[n], mat, people.length]} />)}
    </group>
  );
}

/** A run of theatre seats along x from x1 to x2 (facing the stage), and who's in them. */
export const sitters = (x1: number, x2: number, y: number, z: number, pitch = 1.1): Sitter[] => {
  const n = Math.max(1, Math.floor((x2 - x1 - 0.3) / pitch));
  return Array.from({ length: n }, (_, i) => ({ at: [x1 + (x2 - x1) * ((i + 0.5) / n), y, z] as Vec3 }));
};
