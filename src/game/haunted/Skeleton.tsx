"use client";

// Mr Bones, who lies under the slab by the gates and doesn't care for golf balls
// on his roof.
import * as THREE from "three";
import type { RefObject } from "react";
import { toon } from "../materials";

const BONE = "#efe7d2";
const HOLLOW = "#241a2c";
/** The middle of the shovel's blade, from his shoulders: up, and out in front. */
export const SHOVEL = [-0.38, 1.25];

/** A bone from a to b, knobbly at both ends. */
export function Bone({ a, b, r = 0.045 }: { a: [number, number, number]; b: [number, number, number]; r?: number }) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return (
    <>
      <mesh position={mid} quaternion={q} material={toon(BONE)} castShadow>
        <cylinderGeometry args={[r, r, from.distanceTo(to), 7]} />
      </mesh>
      {[a, b].map((p, i) => (
        <mesh key={i} position={p} material={toon(BONE)}>
          <sphereGeometry args={[r * 1.6, 8, 6]} />
        </mesh>
      ))}
    </>
  );
}

export function Skull({ jaw }: { jaw?: RefObject<THREE.Group | null> }) {
  const bone = toon(BONE);
  const dark = toon(HOLLOW);
  return (
    <group>
      <mesh material={bone} castShadow scale={[1, 0.95, 1.05]}>
        <sphereGeometry args={[0.3, 16, 12]} />
      </mesh>
      <mesh position={[0, -0.17, 0.1]} material={bone} castShadow>
        <boxGeometry args={[0.3, 0.17, 0.28]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.115, -0.02, 0.24]}>
          <mesh material={dark} scale={[1, 1.15, 0.5]}>
            <sphereGeometry args={[0.092, 10, 8]} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <sphereGeometry args={[0.024, 8, 6]} />
            <meshBasicMaterial color="#9dffb0" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.12, 0.3]} rotation={[0, 0, Math.PI]} material={dark}>
        <coneGeometry args={[0.035, 0.07, 3]} />
      </mesh>
      {[-0.09, -0.03, 0.03, 0.09].map((x) => (
        <mesh key={x} position={[x, -0.23, 0.243]} material={dark}>
          <boxGeometry args={[0.012, 0.07, 0.01]} />
        </mesh>
      ))}
      <group ref={jaw} position={[0, -0.27, 0.02]}>
        <mesh position={[0, -0.04, 0.09]} material={bone} castShadow>
          <boxGeometry args={[0.27, 0.08, 0.26]} />
        </mesh>
      </group>
    </group>
  );
}

/** From the waist up, standing at the group's origin; `arms` swings both arms (and the shovel) about the shoulders. */
export function Skeleton({ arms, head, jaw }: { arms: RefObject<THREE.Group | null>; head: RefObject<THREE.Group | null>; jaw: RefObject<THREE.Group | null> }) {
  const bone = toon(BONE);
  return (
    <group>
      <Bone a={[0, 0, 0]} b={[0, 0.95, 0]} r={0.05} />
      <mesh position={[0, 0.06, 0]} scale={[1.2, 0.6, 0.8]} material={bone} castShadow>
        <torusGeometry args={[0.17, 0.06, 7, 14]} />
      </mesh>
      {[0.38, 0.52, 0.66, 0.8].map((y, i) => (
        <mesh key={y} position={[0, y, 0.02]} rotation={[Math.PI / 2 + 0.18, 0, 0]} scale={[1, 0.72, 1]} material={bone} castShadow>
          <torusGeometry args={[0.2 + i * 0.022, 0.032, 6, 16]} />
        </mesh>
      ))}
      <Bone a={[-0.34, 0.92, 0]} b={[0.34, 0.92, 0]} r={0.045} />
      <group ref={head} position={[0, 1.3, 0.04]}>
        <Skull jaw={jaw} />
        {/* Buried in his best hat. */}
        <mesh position={[0, 0.24, -0.02]} rotation={[-0.12, 0, 0.1]} material={toon("#2a2135")} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.035, 18]} />
        </mesh>
        <mesh position={[0.02, 0.43, -0.04]} rotation={[-0.12, 0, 0.1]} material={toon("#2a2135")} castShadow>
          <cylinderGeometry args={[0.25, 0.22, 0.4, 16]} />
        </mesh>
        <mesh position={[0, 0.29, -0.02]} rotation={[-0.12, 0, 0.1]} material={toon("#8b2f45")}>
          <cylinderGeometry args={[0.232, 0.228, 0.08, 16]} />
        </mesh>
      </group>
      <group ref={arms} position={[0, 0.92, 0]}>
        {/* Both hands on the shovel, which points straight out in front: the flat of its blade is at SHOVEL. */}
        <Bone a={[-0.34, 0, 0]} b={[-0.36, -0.3, 0.2]} r={0.035} />
        <Bone a={[-0.36, -0.3, 0.2]} b={[0, -0.28, 0.4]} r={0.03} />
        <Bone a={[0.34, 0, 0]} b={[0.32, -0.26, 0.32]} r={0.035} />
        <Bone a={[0.32, -0.26, 0.32]} b={[0, -0.32, 0.68]} r={0.03} />
        <group position={[0, SHOVEL[0], SHOVEL[1]]} rotation={[0.12, 0, 0]}>
          <mesh position={[0, 0, -0.62]} rotation={[Math.PI / 2, 0, 0]} material={toon("#7a5236")} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.95, 7]} />
          </mesh>
          <mesh position={[0, 0, -1.1]} material={toon("#7a5236")}>
            <boxGeometry args={[0.05, 0.22, 0.05]} />
          </mesh>
          <mesh scale={[0.2, 0.85, 1.15]} material={toon("#aab2c4")} castShadow>
            <sphereGeometry args={[0.24, 14, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.27]} rotation={[Math.PI / 2, 0, 0]} material={toon("#7d8496")}>
            <cylinderGeometry args={[0.045, 0.06, 0.2, 7]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
