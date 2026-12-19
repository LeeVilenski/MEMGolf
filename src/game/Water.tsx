"use client";

// Waterfalls that pour off the end of a stream into a gorge, and the plunge
// pools they fall into (Hole 13, The Rapids). Scenery only: what the water
// does to the ball lives in ballRules.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { DecorPiece } from "./holes/types";
import { toon } from "./materials";
import { repeated, waterTexture } from "./textures";

/**
 * The falling sheet's profile, in the waterfall's local frame: z = out from
 * the lip, y = down from the stream surface. It starts a little back over the
 * stream, rolls over the lip in a smooth curl, then falls (bowing outwards a
 * touch) all the way into the pool.
 */
function sheetProfile(drop: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  // Flat run-in over the end of the stream, so there's no seam at the lip.
  pts.push(new THREE.Vector2(-0.35, 0.012));
  pts.push(new THREE.Vector2(-0.12, 0.012));
  // The curl over the lip: a quarter circle.
  const r = 0.22;
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(-0.12 + Math.sin(a) * r, 0.012 - (1 - Math.cos(a)) * r));
  }
  // The fall, curving out as it drops.
  const top = pts[pts.length - 1];
  const fall = drop + top.y + 0.04;
  for (let i = 1; i <= 8; i++) {
    const k = i / 8;
    pts.push(new THREE.Vector2(top.x + 0.06 + 0.22 * k * k, top.y - fall * k));
  }
  return pts;
}

/** A ribbon of width `w` swept along a (z, y) profile, v running down the flow. */
function sheetGeometry(w: number, profile: THREE.Vector2[], cols = 10) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let run = 0;
  for (let i = 0; i < profile.length; i++) {
    if (i > 0) run += profile[i].distanceTo(profile[i - 1]);
    for (let j = 0; j <= cols; j++) {
      const u = j / cols;
      // The edges of the sheet thin out and hang back a little as they fall.
      const edge = Math.abs(u - 0.5) * 2;
      const sag = i > 8 ? edge * edge * 0.08 * (i - 8) : 0;
      pos.push(-w / 2 + u * w, profile[i].y, profile[i].x - sag);
      uv.push(u * (w / 1.5), -run / 0.8);
    }
  }
  for (let i = 0; i + 1 < profile.length; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Cheap pseudo-random numbers from a seed (stable from frame to frame). */
function seeded(seed: number) {
  let s = Math.floor(Math.abs(seed) * 9973) % 2147483647 || 7;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * A waterfall: `at` is the middle of the lip (at the stream's surface), local
 * +z (after `rotation`) points out over the drop, `size[0]` is its width and
 * `height` the drop to the pool.
 */
export function Waterfall({ piece }: { piece: DecorPiece }) {
  const [w] = piece.size ?? [4, 0];
  const drop = piece.height ?? 1.2;
  const profile = useMemo(() => sheetProfile(drop), [drop]);
  const geom = useMemo(() => sheetGeometry(w, profile), [w, profile]);
  const { sheet, under, foam, mist } = useMemo(() => {
    const map = repeated(waterTexture(), 1, 1);
    const sheet = new THREE.MeshBasicMaterial({ map, color: "#d8f1ff", transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
    // A darker sheet just behind, so the fall reads as deep water rather than a film.
    const under = new THREE.MeshBasicMaterial({ color: "#2a78b0", side: THREE.DoubleSide });
    const foam = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
    const mist = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false });
    return { sheet, under, foam, mist };
  }, []);
  const underGeom = useMemo(() => sheetGeometry(w * 0.98, profile.map((p) => new THREE.Vector2(p.x - 0.03, p.y - 0.005)), 4), [w, profile]);
  const rnd = useMemo(() => seeded(piece.at[0] * 3.1 + piece.at[2]), [piece.at]);
  // Churning foam where it hits the pool, a frothy line along the lip, and spray.
  const splash = useMemo(
    () =>
      Array.from({ length: Math.max(5, Math.round(w / 0.32)) }, (_, i) => ({
        x: -w / 2 + (w * (i + 0.5)) / Math.max(5, Math.round(w / 0.32)) + (rnd() - 0.5) * 0.15,
        z: profile[profile.length - 1].x + 0.05 + rnd() * 0.25,
        r: 0.16 + rnd() * 0.12,
        ph: rnd() * 6.28,
      })),
    [w, profile, rnd],
  );
  const lip = useMemo(
    () =>
      Array.from({ length: Math.max(4, Math.round(w / 0.4)) }, (_, i) => ({
        x: -w / 2 + (w * (i + 0.5)) / Math.max(4, Math.round(w / 0.4)),
        ph: rnd() * 6.28,
      })),
    [w, rnd],
  );
  const spray = useMemo(
    () => Array.from({ length: Math.max(6, Math.round(w * 2.2)) }, () => ({ x: (rnd() - 0.5) * w, ph: rnd(), sp: 0.5 + rnd() * 0.5, r: 0.1 + rnd() * 0.12 })),
    [w, rnd],
  );
  const splashRef = useRef<THREE.Group>(null);
  const lipRef = useRef<THREE.Group>(null);
  const sprayRef = useRef<THREE.Group>(null);
  const baseZ = profile[profile.length - 1].x;
  useFrame(({ clock }, dt) => {
    if (sheet.map) sheet.map.offset.y += dt * 1.8;
    const t = clock.elapsedTime;
    splashRef.current?.children.forEach((c, i) => c.scale.setScalar(0.75 + 0.3 * Math.sin(t * 6 + splash[i].ph)));
    lipRef.current?.children.forEach((c, i) => c.scale.set(1, 0.6 + 0.25 * Math.sin(t * 4 + lip[i].ph), 1));
    // Spray puffs rise from the foot of the fall, spread and fade.
    sprayRef.current?.children.forEach((c, i) => {
      const s = spray[i];
      const k = (t * s.sp + s.ph) % 1;
      c.position.set(s.x, -drop + 0.1 + k * Math.min(0.9, drop * 0.7), baseZ + 0.15 + k * 0.5);
      c.scale.setScalar(s.r * (1 + k * 2.2));
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.4 * (1 - k);
    });
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <mesh geometry={underGeom} material={under} />
      <mesh geometry={geom} material={sheet} renderOrder={2} />
      <group ref={lipRef} position={[0, 0.03, 0.02]}>
        {lip.map((l, i) => (
          <mesh key={i} position={[l.x, 0, 0]} scale={[1, 0.7, 1]} material={foam}>
            <sphereGeometry args={[0.13, 8, 5]} />
          </mesh>
        ))}
      </group>
      <group ref={splashRef} position={[0, -drop + 0.04, 0]}>
        {splash.map((s, i) => (
          <mesh key={i} position={[s.x, 0.02, s.z]} scale={[1, 0.6, 1]} material={foam}>
            <sphereGeometry args={[s.r, 8, 6]} />
          </mesh>
        ))}
      </group>
      <group ref={sprayRef}>
        {spray.map((_, i) => (
          <mesh key={i} material={mist.clone()} renderOrder={3}>
            <sphereGeometry args={[1, 8, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/**
 * A plunge pool filling the floor of a gorge: `at` is its centre at the water
 * surface, `size` = [width across, length]; the waterfall stands at its local
 * -z end and the water drifts away towards +z (after `rotation`).
 */
export function Pool({ piece }: { piece: DecorPiece }) {
  const [w, d] = piece.size ?? [4, 6];
  const mats = useMemo(() => {
    const map = repeated(waterTexture(), w / 2.2, d / 2.2);
    const surface = new THREE.MeshBasicMaterial({ map, color: "#8fc6e8", transparent: true, opacity: 0.94, depthWrite: false });
    const deep = toon("#1d5e8c");
    const foam = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthWrite: false });
    const rock = toon("#5d4a3a");
    const wet = toon("#3e3026");
    return { surface, deep, foam, rock, wet };
  }, [w, d]);
  const rnd = useMemo(() => seeded(piece.at[0] * 1.7 + piece.at[2] * 5.3 + 11), [piece.at]);
  const rings = useMemo(() => Array.from({ length: 6 }, () => ({ x: (rnd() - 0.5) * w * 0.8, ph: rnd(), sp: 0.35 + rnd() * 0.2 })), [w, rnd]);
  const flecks = useMemo(
    () => Array.from({ length: Math.round(w * d * 0.9) }, () => ({ x: (rnd() - 0.5) * w * 0.9, z: rnd(), ph: rnd(), s: 0.03 + rnd() * 0.05 })),
    [w, d, rnd],
  );
  // Boulders round the edge of the pool, half in the water.
  const stones = useMemo(() => {
    const out: { x: number; z: number; r: number; rot: number }[] = [];
    for (let i = 0; i < Math.round((w + d) * 0.9); i++) {
      const side = rnd();
      const r = 0.18 + rnd() * 0.28;
      if (side < 0.5) out.push({ x: (rnd() < 0.5 ? -1 : 1) * (w / 2 - r * 0.4), z: -d / 2 + 0.6 + rnd() * (d - 1.2), r, rot: rnd() * 6 });
      else out.push({ x: (rnd() - 0.5) * (w - 0.6), z: d / 2 - r * 0.4, r, rot: rnd() * 6 });
    }
    return out;
  }, [w, d, rnd]);
  const ringRef = useRef<THREE.Group>(null);
  const fleckRef = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    // The surface drifts away from the fall.
    if (mats.surface.map) mats.surface.map.offset.y += dt * 0.25;
    const t = clock.elapsedTime;
    ringRef.current?.children.forEach((c, i) => {
      const r = rings[i];
      const k = (t * r.sp + r.ph) % 1;
      c.position.set(r.x, 0.03, -d / 2 + 0.45 + k * 1.6);
      c.scale.setScalar(0.25 + k * 1.3);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - k);
    });
    // Flecks of foam carried off down the pool.
    fleckRef.current?.children.forEach((c, i) => {
      const f = flecks[i];
      const k = (f.z + t * 0.12) % 1;
      c.position.set(f.x + Math.sin(t * 0.8 + f.ph * 6) * 0.1, 0.025, -d / 2 + 0.3 + k * (d - 0.6));
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.min(1, (1 - k) * 3);
    });
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      {/* deep water below, seen through the surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} material={mats.deep}>
        <planeGeometry args={[w + 0.4, d + 0.4]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.surface} renderOrder={1}>
        <planeGeometry args={[w + 0.4, d + 0.4]} />
      </mesh>
      {/* white water churned up at the foot of the fall */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -d / 2 + 0.45]} material={mats.foam} renderOrder={2}>
        <planeGeometry args={[w, 0.7]} />
      </mesh>
      <group ref={ringRef}>
        {rings.map((_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} material={mats.foam.clone()} renderOrder={2}>
            <ringGeometry args={[0.42, 0.5, 24]} />
          </mesh>
        ))}
      </group>
      <group ref={fleckRef}>
        {flecks.map((f, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} material={mats.foam.clone()} renderOrder={2}>
            <circleGeometry args={[f.s, 6]} />
          </mesh>
        ))}
      </group>
      {stones.map((s, i) => (
        <mesh key={i} position={[s.x, -0.02, s.z]} rotation={[0.3, s.rot, 0.2]} scale={[1, 0.6, 1]} material={i % 2 ? mats.rock : mats.wet} castShadow>
          <dodecahedronGeometry args={[s.r, 0]} />
        </mesh>
      ))}
    </group>
  );
}
