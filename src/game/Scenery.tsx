"use client";

import { useMemo, useRef } from "react";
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
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[320, 24, 16]} />
    </mesh>
  );
}

export function Clouds({ count = 14 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#dfeeff", emissiveIntensity: 0.55, fog: false }),
    [],
  );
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


/**
 * A deliberately oversized storybook-Western skyline. These props sit on the
 * shared desert floor beyond the playable footprint, so the course feels
 * built into a real place rather than suspended in an empty sky.
 */
export function NeonWestBackdrop() {
  const stars = Array.from({ length: 90 }, (_, i) => {
    const a = i * 2.39996;
    const r = 42 + (i % 11) * 3.8;
    return [Math.cos(a) * r, 12 + (i % 9) * 4.2, Math.sin(a) * r] as [number, number, number];
  });
  const towers = [
    [-24, -14, 7, 12], [-17, 8, 5, 9], [-10, -22, 6, 15],
    [12, -23, 7, 13], [20, -10, 6, 10], [25, 15, 8, 14],
    [-22, 20, 6, 11], [7, 24, 5, 9],
  ];
  return (
    <group>
      {/* Deep-violet canyon silhouettes replace the old orange desert mesas. */}
      {[
        [-31, -18, 15, 12, 8], [-25, 23, 18, 14, 10],
        [29, -22, 20, 15, 11], [34, 18, 18, 13, 10],
        [0, -39, 30, 16, 12], [0, 39, 26, 14, 11],
      ].map(([x, z, w, h, d], i) => (
        <group key={i} position={[x, -1.2, z]}>
          <mesh position={[0, h * 0.42, 0]} castShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.72, h, 7]} />
            <meshStandardMaterial color="#211d46" roughness={1} />
          </mesh>
          <mesh position={[0, h * 0.88, 0]}>
            <cylinderGeometry args={[w * 0.5, w * 0.5, h * 0.16, 7]} />
            <meshStandardMaterial color="#46306c" emissive="#7b2f9e" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
      {/* A compact frontier main street: dark timber silhouettes with electric trim. */}
      {towers.map(([x, z, w, h], i) => (
        <group key={i} position={[x, -1.2, z]}>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[w, h, 3.8]} />
            <meshStandardMaterial color="#15152f" metalness={0.4} roughness={0.65} />
          </mesh>
          <mesh position={[0, h + 0.12, 0]}>
            <boxGeometry args={[w + 0.5, 0.16, 4.1]} />
            <meshStandardMaterial color="#10142b" emissive={i % 2 ? "#00eaff" : "#ff00bd"} emissiveIntensity={2.8} />
          </mesh>
          {[-1, 0, 1].map((n) => (
            <mesh key={n} position={[n * w * 0.27, h * 0.55, 1.94]}>
              <boxGeometry args={[0.72, 1.25, 0.08]} />
              <meshStandardMaterial color="#071327" emissive={i % 2 ? "#00bfff" : "#ff3bbf"} emissiveIntensity={1.8} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Oversized neon saloon sign, readable as a glowing landmark. */}
      <group position={[-13, -1.1, -8]} rotation={[0, 0.18, 0]}>
        <mesh position={[0, 4.7, 0]}>
          <boxGeometry args={[9.2, 2.4, 0.45]} />
          <meshStandardMaterial color="#190f31" emissive="#ff00a8" emissiveIntensity={1.35} metalness={0.3} />
        </mesh>
        <mesh position={[0, 4.7, 0.25]}>
          <boxGeometry args={[8.6, 1.85, 0.08]} />
          <meshStandardMaterial color="#26103c" emissive="#00eaff" emissiveIntensity={1.15} />
        </mesh>
        <mesh position={[0, 4.7, 0.34]}>
          <boxGeometry args={[7.4, 0.13, 0.04]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-3.9, 2.2, 0]}>
          <boxGeometry args={[0.24, 4.8, 0.25]} />
          <meshStandardMaterial color="#252044" emissive="#00eaff" emissiveIntensity={1.8} />
        </mesh>
        <mesh position={[3.9, 2.2, 0]}>
          <boxGeometry args={[0.24, 4.8, 0.25]} />
          <meshStandardMaterial color="#252044" emissive="#ff00b8" emissiveIntensity={1.8} />
        </mesh>
        <pointLight position={[0, 4.8, 2]} color="#ff00b8" intensity={18} distance={28} />
      </group>
      {/* A huge electric arch frames the fairground entrance. */}
      <group position={[0, -1.1, -22]}>
        <mesh position={[-7, 5, 0]}>
          <boxGeometry args={[0.42, 10, 0.55]} />
          <meshStandardMaterial color="#17152e" emissive="#00eaff" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[7, 5, 0]}>
          <boxGeometry args={[0.42, 10, 0.55]} />
          <meshStandardMaterial color="#17152e" emissive="#ff00bd" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[0, 10, 0]}>
          <boxGeometry args={[14.4, 0.42, 0.55]} />
          <meshStandardMaterial color="#17152e" emissive="#8b5cff" emissiveIntensity={2.5} />
        </mesh>
        <pointLight position={[0, 8, 1]} color="#8b5cff" intensity={14} distance={30} />
      </group>
      {/* Neon Ferris wheel on the skyline. */}
      <group position={[18, -1.2, -17]}>
        <mesh position={[0, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[6.2, 0.2, 10, 64]} />
          <meshStandardMaterial color="#00eaff" emissive="#00eaff" emissiveIntensity={3.2} />
        </mesh>
        {[0, Math.PI / 6, Math.PI / 3, Math.PI / 2, (2 * Math.PI) / 3, (5 * Math.PI) / 6,
          Math.PI, (7 * Math.PI) / 6, (4 * Math.PI) / 3, (3 * Math.PI) / 2, (5 * Math.PI) / 3, (11 * Math.PI) / 6].map((a) => (
          <mesh key={a} position={[Math.sin(a) * 6.2, 8 + Math.cos(a) * 6.2, 0]}>
            <boxGeometry args={[0.62, 0.62, 0.55]} />
            <meshStandardMaterial color="#1d1640" emissive={a % 1 > 0.4 ? "#ff00bd" : "#00eaff"} emissiveIntensity={2.5} />
          </mesh>
        ))}
        <mesh position={[0, 4, 0]}>
          <boxGeometry args={[0.35, 8, 0.4]} />
          <meshStandardMaterial color="#241b46" emissive="#ff00bd" emissiveIntensity={1.2} />
        </mesh>
        <pointLight position={[0, 8, 1]} color="#00eaff" intensity={15} distance={28} />
      </group>
      {/* Glowing telegraph pylons and cable lines. */}
      {[-28, -18, -8, 2, 12, 22, 32].map((x, i) => (
        <group key={x} position={[x, -1.2, 17]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 8, 7]} />
            <meshStandardMaterial color="#282044" emissive="#7c42b9" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 7.7, 0]}>
            <boxGeometry args={[3.2, 0.18, 0.2]} />
            <meshStandardMaterial color="#241a43" emissive="#00eaff" emissiveIntensity={1.5} />
          </mesh>
          <pointLight position={[0, 7.7, 0.5]} color={i % 2 ? "#ff00bd" : "#00eaff"} intensity={2.5} distance={9} />
        </group>
      ))}
      {/* Moon and stars keep the background visibly nocturnal. */}
      <mesh position={[28, 30, -48]}>
        <sphereGeometry args={[4.2, 24, 16]} />
        <meshStandardMaterial color="#e8e0ff" emissive="#8f83ff" emissiveIntensity={1.3} />
      </mesh>
      {stars.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.12 + (i % 4) * 0.035, 6, 6]} />
          <meshBasicMaterial color={i % 3 ? "#b8faff" : "#ffb7ef"} />
        </mesh>
      ))}
    </group>
  );
}
