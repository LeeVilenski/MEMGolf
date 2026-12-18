"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/** Bright cartoon sky: gradient dome plus puffy low-poly clouds. */
export function SkyDome({ top = "#2f86dd", horizon = "#bfe6ff" }: { top?: string; horizon?: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) } },
        vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vPos;
          void main(){ float h = clamp(normalize(vPos).y * 1.6, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.7)), 1.0); }`,
      }),
    [top, horizon],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[320, 24, 16]} />
    </mesh>
  );
}

export function Clouds({ count = 14, colour = "#ffffff", glow = "#dfeeff" }: { count?: number; colour?: string; glow?: string }) {
  const group = useRef<THREE.Group>(null);
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: colour, emissive: glow, emissiveIntensity: 0.55, fog: false }),
    [colour, glow],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const clouds = useMemo(() => {
    // Deterministic pseudo-random so every device sees the same sky.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: count }, () => {
      const a = rnd() * Math.PI * 2;
      const r = 140 + rnd() * 60;
      return {
        pos: [Math.cos(a) * r, 35 + rnd() * 35, Math.sin(a) * r] as THREE.Vector3Tuple,
        scale: 6 + rnd() * 7,
        puffs: Array.from({ length: 4 + Math.floor(rnd() * 3) }, (_, i) => ({
          p: [(i - 2) * 1.1 + rnd() * 0.5, rnd() * 0.6, rnd() * 0.8] as THREE.Vector3Tuple,
          s: 0.8 + rnd() * 0.7,
        })),
      };
    });
  }, [count]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.004;
  });

  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={c.pos} scale={c.scale} onUpdate={(g) => g.lookAt(0, c.pos[1], 0)}>
          {c.puffs.map((p, j) => (
            <mesh key={j} position={p.p} scale={[p.s, p.s * 0.75, p.s]} material={mat}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
