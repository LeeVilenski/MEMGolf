"use client";

// The bits the upper floors' short cuts share: something across the way that gets out of it, and what a ball's got on it.
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { GateX, GateZ } from "../holes/hotelTypes";
import type { Vec3 } from "../holes/types";
import { gameRefs } from "../refs";
import { ease } from "../space/bits";

/** How near any moving ball is to the middle of a gate, on one side of it (1: beyond it, -1: before). */
export function nearing(g: GateZ | GateX, side: 1 | -1) {
  const z = "z" in g;
  const [at, mid] = z ? [g.z, (g.x1 + g.x2) / 2] : [g.x, (g.z1 + g.z2) / 2];
  let best = 99;
  for (const o of gameRefs.balls.values()) {
    if (!o.moving || !o.body?.isEnabled()) continue;
    const p = o.body.translation();
    const [a, b] = z ? [p.z, p.x] : [p.x, p.z];
    const d = Math.hypot(a - at, b - mid);
    if ((a - at) * side > -0.4) best = Math.min(best, d);
  }
  return best;
}

/** Something that's down across the way unless `open`, when it goes up (or sinks, if `up` is less than nothing). */
export function Sliding({ at, turn = 0, up, open, children }: { at: Vec3; turn?: number; up: number; open: () => boolean; children: ReactNode }) {
  const it = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (it.current) it.current.position.y = ease(it.current.position.y, open() ? at[1] + up : at[1], dt, 14);
  });
  return <group ref={it} position={at} rotation={[0, turn, 0]}>{children}</group>;
}

/** What's on a ball that's gone cold, or caught fire: it goes wherever the ball does. */
export function Aura({ what }: { what: "cold" | "lit" }) {
  const it = useRef<THREE.Group>(null);
  const mats = useMemo(() => (what === "cold" ? ["#d8fbff", "#9fe8ff", "#ffffff"] : ["#ffd23d", "#ff8a2a", "#ffe89a"]).map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: what === "cold" ? 0.4 : 0.8, depthWrite: false, toneMapped: false })), [what]);
  useFrame(() => {
    const g = it.current;
    if (!g) return;
    const o = [...gameRefs.balls.values()].find((b) => b.moving && b.hotel?.[what] && b.body?.isEnabled());
    g.visible = !!o;
    if (!o) return;
    const p = o.body!.translation();
    g.position.set(p.x, p.y, p.z);
    const t = gameRefs.physTime;
    g.children.forEach((c, i) => {
      const u = (t * (what === "cold" ? 0.9 : 2.2) + i / g.children.length) % 1;
      c.position.set(Math.sin(i * 2.4 + t * 3) * 0.12, u * (what === "cold" ? 0.35 : 0.55), Math.cos(i * 2.4 + t * 3) * 0.12);
      c.scale.setScalar((1 - u * 0.8) * (what === "cold" ? 0.2 : 0.17));
    });
  });
  return <group ref={it} visible={false}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} material={mats[i % 3]}><sphereGeometry args={[1, 10, 8]} /></mesh>)}</group>;
}
