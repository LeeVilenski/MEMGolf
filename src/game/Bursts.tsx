"use client";

// Draws the bits that fly when a ball hits something (bursts.ts): all of them
// in one draw call, and nothing at all while there's nothing flying.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { STUFF, rings, waiting } from "./bursts";
import { gfx } from "./gfx";
import { useGame } from "./store";

const MOST = 260;
const RINGS = 6;
const RING_LIFE = 1.1;

export default function Bursts() {
  const resetId = useGame((s) => s.resetId);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const loops = useRef<THREE.Group>(null);
  const bits = useMemo(
    () => Array.from({ length: MOST }, () => ({ t: 1, life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), axis: new THREE.Vector3(1, 0, 0), spin: 0, floor: 0, size: new THREE.Vector3(), fall: 0, drag: 0 })),
    [],
  );
  const live = useMemo(() => Array.from({ length: RINGS }, () => ({ t: RING_LIFE, big: 1 })), []);
  const next = useRef({ bit: 0, ring: 0, idle: true });
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colour = useMemo(() => new THREE.Color(), []);
  const foam = useMemo(() => Array.from({ length: RINGS }, () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, side: THREE.DoubleSide })), []);
  useEffect(() => () => foam.forEach((m) => m.dispose()), [foam]);
  // Nothing left in the air from the last hole.
  useEffect(() => {
    waiting.length = rings.length = 0;
    bits.forEach((b) => (b.t = b.life = 0));
    live.forEach((r) => (r.t = RING_LIFE));
    next.current.idle = false;
  }, [resetId, bits, live]);

  useFrame((_, dtRaw) => {
    const m = mesh.current;
    if (!m) return;
    const n = next.current;
    const dt = Math.min(dtRaw, 0.05);
    for (const b of waiting.splice(0)) {
      const look = STUFF[b.stuff];
      const count = Math.max(2, Math.round(b.n * gfx.lots));
      const d = b.dir ?? { x: 0, y: 1, z: 0 };
      for (let i = 0; i < count; i++) {
        const k = (n.bit = (n.bit + 1) % MOST);
        const bit = bits[k];
        const a = Math.random() * Math.PI * 2;
        const out = Math.random();
        const speed = look.speed * (0.45 + b.force * 0.9) * (0.5 + Math.random() * 0.8);
        bit.p.set(b.at.x, b.at.y, b.at.z);
        bit.v.set(d.x + Math.cos(a) * out * 0.8, d.y * 0.9 + 0.35 + Math.random() * 0.7, d.z + Math.sin(a) * out * 0.8).multiplyScalar(speed);
        bit.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        bit.spin = (Math.random() - 0.5) * 26;
        bit.t = 0;
        bit.life = look.life * (0.65 + Math.random() * 0.6);
        bit.floor = b.at.y - 0.06;
        bit.size.fromArray(look.size).multiplyScalar((0.7 + Math.random() * 0.7) * (b.scale ?? 1));
        bit.fall = look.fall;
        bit.drag = look.drag;
        m.setColorAt(k, colour.set(look.colours[i % look.colours.length]));
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      n.idle = false;
    }
    if (!n.idle) {
      let flying = 0;
      bits.forEach((b, i) => {
        b.t += dt;
        const left = 1 - b.t / b.life;
        if (!(left > 0)) dummy.scale.setScalar(0);
        else {
          flying++;
          b.v.y -= b.fall * dt;
          b.v.multiplyScalar(Math.exp(-b.drag * dt));
          b.p.addScaledVector(b.v, dt);
          if (b.p.y < b.floor && b.v.y < 0) {
            b.p.y = b.floor;
            b.v.set(b.v.x * 0.5, -b.v.y * 0.3, b.v.z * 0.5);
          }
          dummy.position.copy(b.p);
          dummy.quaternion.setFromAxisAngle(b.axis, b.t * b.spin);
          dummy.scale.copy(b.size).multiplyScalar(Math.min(1, left * 2.5));
        }
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
      m.visible = flying > 0;
      n.idle = !flying;
    }
    for (const r of rings.splice(0)) {
      const i = (n.ring = (n.ring + 1) % RINGS);
      live[i].t = r.big < 1 ? -0.16 : 0;
      live[i].big = r.big;
      loops.current?.children[i].position.set(r.x, r.y + 0.012, r.z);
    }
    live.forEach((r, i) => {
      const o = loops.current?.children[i];
      if (!o) return;
      r.t = Math.min(RING_LIFE, r.t + dt);
      o.visible = r.t > 0 && r.t < RING_LIFE;
      if (!o.visible) return;
      o.scale.setScalar((0.15 + r.t * 0.8) * (0.5 + r.big * 0.5));
      foam[i].opacity = 0.75 * (1 - r.t / RING_LIFE);
    });
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, undefined, MOST]} visible={false} frustumCulled={false} userData={{ noFade: true, noCam: true }} raycast={() => null}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <group ref={loops}>
        {foam.map((mat, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} material={mat} visible={false} renderOrder={5} raycast={() => null}>
            <ringGeometry args={[0.84, 1, 36]} />
          </mesh>
        ))}
      </group>
    </>
  );
}
