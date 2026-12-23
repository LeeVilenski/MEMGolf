"use client";

// Light without lights. Real point lights cost a phone dearly, so nearly every
// lamp in the grounds is a bright bit of glass, a halo that always faces you and
// a pool of warm colour painted on the floor under it.
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { glowTexture } from "./textures";
import type { Vec3 } from "../holes/types";

const halos = new Map<string, THREE.SpriteMaterial>();
const pools = new Map<string, THREE.MeshBasicMaterial>();

function halo(colour: string, strength: number) {
  const key = `${colour}:${strength}`;
  let m = halos.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({ map: glowTexture(), color: colour, opacity: strength, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    halos.set(key, m);
  }
  return m;
}
function pool(colour: string, strength: number) {
  const key = `${colour}:${strength}`;
  let m = pools.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: glowTexture(), color: colour, opacity: strength, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
    pools.set(key, m);
  }
  return m;
}
const lit = new Map<string, THREE.MeshBasicMaterial>();
/** Something that shines by itself (a colour or a picture), shared so that it can all be drawn together. */
export function shining(what: string | THREE.Texture) {
  const key = typeof what === "string" ? what : what.uuid;
  let m = lit.get(key);
  if (!m) lit.set(key, (m = new THREE.MeshBasicMaterial(typeof what === "string" ? { color: what, side: THREE.DoubleSide } : { map: what })));
  return m;
}
const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

export function Halo({ at, size = 2, colour = "#ffb65c", strength = 0.55 }: { at: Vec3; size?: number; colour?: string; strength?: number }) {
  return <sprite position={at} scale={[size, size, 1]} material={halo(colour, strength)} userData={{ noCam: true, noFade: true }} />;
}

/** A pool of light on the ground (at height y). */
export function LightPool({ at, size = 5, colour = "#ff9a3c", strength = 0.4 }: { at: Vec3; size?: number | [number, number]; colour?: string; strength?: number }) {
  const [w, d] = typeof size === "number" ? [size, size] : size;
  return <mesh geometry={disc} position={[at[0], at[1] + 0.012, at[2]]} scale={[w, 1, d]} material={pool(colour, strength)} userData={{ noCam: true, noFade: true }} renderOrder={1} />;
}

/** A flame that gutters: candle or lantern. */
export function Flame({ at, size = 0.16, colour = "#ffd36b" }: { at: Vec3; size?: number; colour?: string }) {
  const g = useRef<THREE.Group>(null);
  const mat = shining(colour);
  const seed = at[0] * 7 + at[2] * 3;
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime * 9 + seed;
    const k = 1 + Math.sin(t) * 0.1 + Math.sin(t * 2.3) * 0.09;
    g.current.scale.set(size * (1.1 - k * 0.1), size * k, size * (1.1 - k * 0.1));
    g.current.rotation.z = Math.sin(t * 0.6) * 0.09;
  });
  return (
    <group position={at}>
      <group ref={g}>
        <mesh material={mat} position={[0, 0.55, 0]} scale={[0.36, 1, 0.36]}>
          <octahedronGeometry args={[0.62, 1]} />
        </mesh>
      </group>
    </group>
  );
}

const flameGeometry = new THREE.OctahedronGeometry(0.62, 1).scale(0.36, 1, 0.36).translate(0, 0.55, 0);
const _f = new THREE.Matrix4();
/** Several flames on one candlestick or chandelier, all drawn at once. */
export function Flames({ at, size = 0.16, colour = "#ffd36b" }: { at: Vec3[]; size?: number; colour?: string }) {
  const m = useRef<THREE.InstancedMesh>(null);
  const flicker = (time: number) => {
    if (!m.current) return;
    at.forEach(([x, y, z], i) => {
      const t = time * 9 + x * 7 + z * 3 + i;
      const k = 1 + Math.sin(t) * 0.1 + Math.sin(t * 2.3) * 0.09;
      m.current!.setMatrixAt(i, _f.makeScale(size * (1.1 - k * 0.1), size * k, size * (1.1 - k * 0.1)).setPosition(x, y, z));
    });
    m.current.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(() => flicker(0));
  useFrame(({ clock }) => flicker(clock.elapsedTime));
  return <instancedMesh ref={m} args={[flameGeometry, shining(colour), at.length]} frustumCulled={false} />;
}
