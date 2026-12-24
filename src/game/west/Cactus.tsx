"use client";

import * as THREE from "three";
import { PALETTE, toon } from "../materials";
import { Static } from "../Static";

/** One limb: a ribbed column up a line of points, rounded off at the top. */
function limb(line: THREE.Vector3[], r: number, ribs: number, pos: number[], nor: number[], idx: number[]) {
  const sides = ribs * 2;
  const rings: { c: THREE.Vector3; t: THREE.Vector3; k: number }[] = [];
  for (let i = 0; i < line.length; i++) {
    const t = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize();
    rings.push({ c: line[i], t, k: i ? 1 : 0.86 });
  }
  const end = line[line.length - 1];
  const up = rings[rings.length - 1].t;
  for (const a of [0.45, 0.85, 1.2, 1.5]) rings.push({ c: end.clone().addScaledVector(up, Math.sin(a) * r), t: up, k: Math.cos(a) });
  const base = pos.length / 3;
  const side = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const n = new THREE.Vector3();
  rings.forEach(({ c, t, k }, i) => {
    side.set(0, 0, 1);
    fwd.crossVectors(side, t).normalize();
    side.crossVectors(t, fwd).normalize();
    const tip = i >= line.length ? Math.min(1, (i - line.length + 1) / 4) : 0;
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const out = s % 2 ? 0.84 : 1;
      n.set(0, 0, 0).addScaledVector(fwd, Math.cos(a)).addScaledVector(side, Math.sin(a));
      pos.push(c.x + n.x * r * k * out, c.y + n.y * r * k * out, c.z + n.z * r * k * out);
      n.addScaledVector(t, tip * 1.6).normalize();
      nor.push(n.x, n.y, n.z);
    }
  });
  const w = sides + 1;
  for (let i = 0; i + 1 < rings.length; i++)
    for (let s = 0; s < sides; s++) {
      const a = base + i * w + s;
      idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
}

const cache = new Map<string, { body: THREE.BufferGeometry; tips: THREE.Vector3[]; r: number }>();

/** A saguaro: a ribbed trunk, and two arms that reach out, turn up through a proper elbow and stop at different heights. */
function saguaro(radius: number, height: number) {
  const key = `${radius}:${height}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const v = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  limb([v(0, -0.05), v(0, height * 0.3), v(0, height * 0.7), v(0, height)], radius, 9, pos, nor, idx);
  const tips = [v(0, height + radius)];
  const arm = (dir: number, from: number, reach: number, top: number, r: number) => {
    const bend = Math.min(reach - radius * 0.6, radius * 1.1);
    const line = [v(dir * radius * 0.55, from), v(dir * (reach - bend), from)];
    for (let i = 1; i <= 5; i++) {
      const a = (i / 5) * (Math.PI / 2);
      line.push(v(dir * (reach - bend + Math.sin(a) * bend), from + (1 - Math.cos(a)) * bend));
    }
    line.push(v(dir * reach, top));
    limb(line, r, 7, pos, nor, idx);
    tips.push(v(dir * reach, top + r));
  };
  arm(1, height * 0.42, radius * 2.1, height * 0.8, radius * 0.56);
  arm(-1, height * 0.3, radius * 1.95, height * 0.6, radius * 0.5);
  const body = new THREE.BufferGeometry();
  body.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  body.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  body.setIndex(idx);
  const made = { body, tips, r: radius };
  cache.set(key, made);
  return made;
}

/** (Its trunk fills `radius`, which is what a ball bounces off when it stands on the course.) */
export function CactusMesh({ radius, height }: { radius: number; height: number }) {
  const { body, tips } = saguaro(radius, height);
  return (
    <Static>
      <mesh geometry={body} material={toon(PALETTE.cactus)} castShadow receiveShadow />
      {/* In flower. */}
      {tips.map((p, i) => (
        <group key={i} position={[p.x, p.y - 0.01, p.z]}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[Math.cos(k * 1.2566) * radius * 0.17, radius * 0.06, Math.sin(k * 1.2566) * radius * 0.17]} scale={[1, 0.55, 1]} material={toon(i % 2 ? "#ffd9e6" : "#f0588a")}>
              <sphereGeometry args={[radius * 0.13, 6, 4]} />
            </mesh>
          ))}
          <mesh position={[0, radius * 0.1, 0]} material={toon("#ffd44a")}>
            <sphereGeometry args={[radius * 0.11, 6, 4]} />
          </mesh>
        </group>
      ))}
    </Static>
  );
}
