"use client";

// What a ball leaves behind it as it rolls, if its player's picked a trail
// (challenges.ts). Only for show: nothing here touches the game. (The Fire and
// Glue power-ups' trails, which do, are in powerFx.ts.)
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { TrailId } from "./players";

interface Style {
  shape: () => THREE.BufferGeometry;
  colours: string[];
  /** Seconds each bit lasts, and its size against the ball's radius. */
  life: number;
  size: number;
  /** How far apart they're dropped, in ball radii. */
  gap: number;
  /** Units a second it floats up (or, below nothing, falls), and how far it strays sideways. */
  rise: number;
  stray: number;
  opacity: number;
  /** Swells as it goes, rather than shrinking away. */
  swell?: boolean;
  tumble?: boolean;
}

const TRAILS: Record<TrailId, Style> = {
  sparkle: { shape: () => new THREE.OctahedronGeometry(1), colours: ["#ffe27a", "#ffffff", "#ffc62b"], life: 0.8, size: 0.42, gap: 1.1, rise: 0.25, stray: 0.35, opacity: 1, tumble: true },
  bubbles: { shape: () => new THREE.SphereGeometry(1, 12, 8), colours: ["#bfeaff", "#e6f8ff", "#9bd4ff"], life: 1.2, size: 0.5, gap: 1.7, rise: 0.6, stray: 0.25, opacity: 0.55 },
  petals: { shape: () => new THREE.CircleGeometry(1, 6).scale(1, 0.6, 1), colours: ["#ffb3cf", "#ff8fb8", "#ffe1ec"], life: 1.4, size: 0.55, gap: 1.5, rise: 0.12, stray: 0.4, opacity: 0.95, tumble: true },
  confetti: { shape: () => new THREE.PlaneGeometry(1.4, 0.9), colours: ["#e23b3b", "#2f7fd6", "#f2b81f", "#8e44c9", "#2bb673"], life: 1.1, size: 0.45, gap: 0.9, rise: 0.35, stray: 0.55, opacity: 1, tumble: true },
  coins: { shape: () => new THREE.CylinderGeometry(1, 1, 0.22, 14), colours: ["#ffd23f", "#ffe98a", "#e8a51f"], life: 1, size: 0.42, gap: 1.6, rise: 0.4, stray: 0.4, opacity: 1, tumble: true },
  feathers: { shape: () => new THREE.CircleGeometry(1, 8).scale(1.5, 0.38, 1), colours: ["#ffffff", "#dfe8f5", "#b9cbe6"], life: 1.6, size: 0.55, gap: 1.8, rise: -0.06, stray: 0.45, opacity: 0.95, tumble: true },
  rainbow: { shape: () => new THREE.SphereGeometry(1, 10, 8), colours: ["#ff4d4d", "#ff9a3c", "#ffe14d", "#4ddb70", "#4aa8ff", "#7a5cff", "#d65cff"], life: 0.9, size: 0.72, gap: 0.55, rise: 0, stray: 0, opacity: 0.85 },
  mist: { shape: () => new THREE.SphereGeometry(1, 12, 8), colours: ["#e4e0f5", "#cfd8ee", "#f4f2ff"], life: 1.3, size: 0.6, gap: 0.8, rise: 0.12, stray: 0.12, opacity: 0.3, swell: true },
  comet: { shape: () => new THREE.IcosahedronGeometry(1, 0), colours: ["#eafcff", "#8fe6ff", "#3fb4ff", "#3f6dff"], life: 0.6, size: 0.85, gap: 0.35, rise: 0, stray: 0.05, opacity: 0.8 },
};

/** The most bits at once: the oldest makes way. */
const MOST = 72;
/** Faster than this (units a second, and a little to spare) and it was put there, not rolled. */
const FASTEST = 40;

interface Bit {
  age: number;
  at: THREE.Vector3;
  drift: THREE.Vector3;
  spin: number;
}

/** `where`: puts the ball's position in the vector, or says there's no ball to follow just now. */
export default function BallTrail({ trail, radius, where }: { trail: TrailId; radius: number; where: (at: THREE.Vector3) => boolean }) {
  // (Something that isn't one could come from an old save.)
  const style = TRAILS[trail] ?? TRAILS.sparkle;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(style.shape(), new THREE.MeshBasicMaterial({ transparent: true, opacity: style.opacity, depthWrite: false, side: THREE.DoubleSide }), MOST);
    m.frustumCulled = false;
    m.raycast = () => {};
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const c = new THREE.Color();
    for (let i = 0; i < MOST; i++) {
      m.setMatrixAt(i, none);
      m.setColorAt(i, c.set(style.colours[i % style.colours.length]));
    }
    return m;
  }, [style]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  const bits = useMemo<Bit[]>(() => Array.from({ length: MOST }, () => ({ age: Infinity, at: new THREE.Vector3(), drift: new THREE.Vector3(), spin: 0 })), [mesh]);
  const run = useRef({ next: 0, since: 0, last: null as THREE.Vector3 | null });
  const tmp = useMemo(() => ({ at: new THREE.Vector3(), step: new THREE.Vector3(), o: new THREE.Object3D() }), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const r = run.current;
    if (!where(tmp.at)) r.last = null;
    else if (!r.last || r.last.distanceTo(tmp.at) > 0.5 + FASTEST * dtRaw) {
      r.last = (r.last ?? new THREE.Vector3()).copy(tmp.at);
      r.since = 0;
    } else {
      // Evenly along the way it's come since the last frame, however fast that was.
      const gap = style.gap * radius;
      const far = r.last.distanceTo(tmp.at);
      tmp.step.copy(tmp.at).sub(r.last);
      let d = gap - r.since;
      for (; d <= far; d += gap) {
        const b = bits[r.next];
        r.next = (r.next + 1) % MOST;
        b.age = 0;
        b.at.copy(r.last).addScaledVector(tmp.step, d / (far || 1));
        const stray = style.stray;
        b.drift.set((Math.random() - 0.5) * stray, style.rise * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * stray);
        b.spin = (Math.random() - 0.5) * 12;
      }
      r.since = far - (d - gap);
      r.last.copy(tmp.at);
    }
    const { o } = tmp;
    for (let i = 0; i < MOST; i++) {
      const b = bits[i];
      if (b.age === Infinity) continue;
      b.age += dt;
      const u = b.age / style.life;
      if (u >= 1) b.age = Infinity;
      b.at.addScaledVector(b.drift, dt);
      o.position.copy(b.at);
      if (style.tumble) o.rotation.set(b.spin * b.age, b.spin, b.spin * b.age * 0.7);
      // Not over the ball itself while it's still close by.
      const k = style.swell ? (0.6 + u) * Math.min(1, (1 - u) * 3) : Math.min(1, u * 8 + 0.3) * (1 - u);
      o.scale.setScalar(u >= 1 ? 0 : radius * style.size * k);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
