"use client";

// One leaf of a wrought-iron gate, hinged at the origin and running along +z.
import * as THREE from "three";
import { toon } from "../materials";
import { Static } from "../Static";

export const IRON = "#2b2a3a";
const IRON_LIT = "#4a4a66";

/** A spearhead on top of a railing. */
export function Spear({ at, s = 1 }: { at: [number, number, number]; s?: number }) {
  return (
    <mesh position={at} scale={[s, s, s]} material={toon(IRON_LIT)} castShadow>
      <coneGeometry args={[0.055, 0.2, 4]} />
    </mesh>
  );
}

export function IronGate({ h, length }: { h: number; length: number }) {
  const iron = toon(IRON);
  const bars = Math.max(3, Math.round(length / 0.3));
  // The top swoops up from the hinge to the middle.
  const top = (u: number) => h * (0.78 + 0.22 * Math.sin((u * Math.PI) / 2));
  return (
    <Static>
      {Array.from({ length: bars + 1 }, (_, i) => {
        const u = i / bars;
        const z = 0.05 + u * (length - 0.1);
        const y = top(u);
        return (
          <group key={i}>
            <mesh position={[0, y / 2 + 0.02, z]} material={iron} castShadow>
              <cylinderGeometry args={[0.024, 0.024, y, 6]} />
            </mesh>
            <Spear at={[0, y + 0.1, z]} s={0.9} />
          </group>
        );
      })}
      {[0.12, 0.62].map((k) => (
        <mesh key={k} position={[0, h * k, length / 2]} material={iron} castShadow>
          <boxGeometry args={[0.05, 0.055, length]} />
        </mesh>
      ))}
      {/* Scrolls between the rails. */}
      {[0.3, 0.72].map((u, i) => (
        <mesh key={u} position={[0, h * 0.37, u * length]} rotation={[0, Math.PI / 2, i ? 2.4 : 0]} material={toon(IRON_LIT)}>
          <torusGeometry args={[h * 0.15, 0.022, 6, 18, Math.PI * 1.6]} />
        </mesh>
      ))}
    </Static>
  );
}

/** A run of railings from a to b, `h` high, on a low stone kerb. */
export function Railings({ a, b, h = 2.6, gap = 0.55, y = 0, kerb = true }: { a: [number, number]; b: [number, number]; h?: number; gap?: number; y?: number; kerb?: boolean }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(l / gap));
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const iron = toon(IRON);
  // Each run leans its own way: it's a hundred and fifty years since anyone straightened it.
  const lean = Math.sin(a[0] * 3.1 + a[1] * 1.7) * 0.035;
  return (
    <group position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rotation={new THREE.Euler(0, yaw, lean, "YXZ")}>
      {kerb && (
        <mesh position={[0, 0.12, 0]} material={toon("#5b5e70")} receiveShadow>
          <boxGeometry args={[0.4, 0.34, l]} />
        </mesh>
      )}
      {[0.16, 0.8].map((k) => (
        <mesh key={k} position={[0, h * k + 0.1, 0]} material={iron} castShadow>
          <boxGeometry args={[0.06, 0.07, l]} />
        </mesh>
      ))}
      {Array.from({ length: n }, (_, i) => {
        const z = -l / 2 + ((i + 0.5) * l) / n;
        const tall = i % 6 === 0 ? 1.12 : 1;
        return (
          <group key={i} position={[0, 0, z]}>
            <mesh position={[0, (h * tall) / 2 + 0.1, 0]} material={iron} castShadow>
              <boxGeometry args={[0.05, h * tall, 0.05]} />
            </mesh>
            <mesh position={[0, h * tall + 0.22, 0]} material={toon(IRON_LIT)}>
              <coneGeometry args={[0.07, 0.28, 4]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
