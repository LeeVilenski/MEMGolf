"use client";

// A hole-in-one: confetti bursts out of the cup and flutters down round the
// golfer. One draw call, and nothing at all the rest of the time.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";

const PIECES = 170;
const LIFE = 4.2;
const COLOURS = ["#ffd23a", "#e8413a", "#2f7fd6", "#2bb673", "#ff7a2f", "#fff8ec", "#b45ee0"];

export default function Confetti() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const run = useRef({ id: -1, t: LIFE });
  const bits = useMemo(
    () => Array.from({ length: PIECES }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), axis: new THREE.Vector3(), spin: 0, sway: 0, size: 1 })),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, dtRaw) => {
    const m = mesh.current;
    if (!m) return;
    const g = useGame.getState();
    const r = run.current;
    const h = g.lastHoled;
    if (h && h.id !== r.id) {
      r.id = h.id;
      if (h.strokes === 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        r.t = 0;
        const c = new THREE.Color();
        bits.forEach((b, i) => {
          const a = Math.random() * Math.PI * 2;
          const out = 0.4 + Math.random() * 1.9;
          b.p.set(g.hole.cup[0], g.hole.cup[1] + 0.05, g.hole.cup[2]);
          b.v.set(Math.cos(a) * out, 4.5 + Math.random() * 4, Math.sin(a) * out);
          b.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
          b.spin = 5 + Math.random() * 9;
          b.sway = Math.random() * 6.28;
          b.size = 0.7 + Math.random() * 0.7;
          m.setColorAt(i, c.set(COLOURS[i % COLOURS.length]));
        });
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    // Off to another hole, or all landed.
    if (!h || r.t >= LIFE) {
      r.t = LIFE;
      m.visible = false;
      return;
    }
    const dt = Math.min(dtRaw, 0.05);
    r.t += dt;
    m.visible = true;
    const floor = g.hole.cup[1] + 0.02;
    bits.forEach((b, i) => {
      if (b.p.y > floor || b.v.y > 0) {
        // Up in a rush, then paper: it soon stops rising and drifts down.
        b.v.y = Math.max(b.v.y - 9 * dt, -1.3);
        b.v.x *= Math.exp(-1.1 * dt);
        b.v.z *= Math.exp(-1.1 * dt);
        b.p.addScaledVector(b.v, dt);
        b.p.x += Math.sin(r.t * 3 + b.sway) * 0.35 * dt;
        b.p.z += Math.cos(r.t * 2.6 + b.sway) * 0.35 * dt;
        b.p.y = Math.max(b.p.y, floor);
        dummy.quaternion.setFromAxisAngle(b.axis, r.t * b.spin + b.sway);
        dummy.position.copy(b.p);
      } else {
        dummy.position.copy(b.p);
        dummy.rotation.set(-Math.PI / 2, 0, b.sway);
      }
      dummy.scale.setScalar(b.size * Math.min(1, (LIFE - r.t) / 0.6));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PIECES]} visible={false} frustumCulled={false}>
      <planeGeometry args={[0.1, 0.065]} />
      <meshBasicMaterial side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}
