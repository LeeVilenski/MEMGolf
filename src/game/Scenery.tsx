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
  const mesas: [number, number, number, number, number, number, string][] = [
    [-27, -1.8, -18, 13, 10, 8, "#a94f38"],
    [-19, -1.9, 22, 17, 13, 10, "#c56a43"],
    [25, -1.8, -22, 16, 12, 9, "#984638"],
    [30, -1.9, 18, 19, 14, 11, "#bd6040"],
    [-3, -2.0, -34, 22, 13, 10, "#7e3d3d"],
    [4, -2.0, 34, 24, 15, 12, "#a64f3c"],
  ];
  return (
    <group>
      {/* Layered red-rock mesas frame the play space. */}
      {mesas.map(([x, y, z, w, h, d, color], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, h * 0.42, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.68, h, 7, 1]} />
            <meshToonMaterial color={color} />
          </mesh>
          <mesh position={[0, h * 0.88, 0]} castShadow>
            <cylinderGeometry args={[w * 0.5, w * 0.5, h * 0.18, 7, 1]} />
            <meshToonMaterial color="#e28a58" />
          </mesh>
        </group>
      ))}
      {/* Distant saloon: foundations, timber facade, roof and glowing sign. */}
      <group position={[-15, -2.1, -3]} rotation={[0, 0.22, 0]}>
        <mesh position={[0, 2.0, 0]} castShadow>
          <boxGeometry args={[7.5, 4.0, 3.2]} />
          <meshToonMaterial color="#8c4527" />
        </mesh>
        <mesh position={[0, 4.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <coneGeometry args={[3.0, 8.2, 4]} />
          <meshToonMaterial color="#3b2531" />
        </mesh>
        {[-2.4, 0, 2.4].map((x) => (
          <mesh key={x} position={[x, 1.8, 1.66]}>
            <boxGeometry args={[0.85, 2.5, 0.12]} />
            <meshToonMaterial color="#281b1a" />
          </mesh>
        ))}
        <mesh position={[0, 4.7, 1.9]}>
          <boxGeometry args={[4.2, 0.9, 0.18]} />
          <meshStandardMaterial color="#ff4b91" emissive="#ff176d" emissiveIntensity={2.2} />
        </mesh>
        <pointLight position={[0, 4.8, 2.4]} color="#ff4b91" intensity={5} distance={12} />
      </group>
      {/* Mine headframe, with a visible timber gantry and pulley. */}
      <group position={[15, -2.1, 5]}>
        {[-2.0, 2.0].map((x) => (
          <mesh key={x} position={[x, 2.3, 0]} rotation={[0, 0, x < 0 ? -0.22 : 0.22]} castShadow>
            <boxGeometry args={[0.35, 5.2, 0.38]} />
            <meshToonMaterial color="#60351f" />
          </mesh>
        ))}
        <mesh position={[0, 4.8, 0]} castShadow>
          <boxGeometry args={[5.1, 0.45, 0.5]} />
          <meshToonMaterial color="#8c512c" />
        </mesh>
        <mesh position={[0, 5.65, 0]}>
          <cylinderGeometry args={[0.8, 0.8, 0.28, 16]} />
          <meshToonMaterial color="#d79a42" />
        </mesh>
        <mesh position={[0, 2.3, 0]}>
          <boxGeometry args={[0.16, 4.6, 0.16]} />
          <meshToonMaterial color="#3c2924" />
        </mesh>
      </group>
      {/* Carnival wheel on the far ridge: bright rim, spokes and gondolas. */}
      <group position={[17, -1.6, -17]} rotation={[0, -0.18, 0]}>
        <mesh position={[0, 7.0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[5.0, 0.22, 10, 48]} />
          <meshStandardMaterial color="#ffcb55" emissive="#ff8b2c" emissiveIntensity={1.0} />
        </mesh>
        {[0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].map((a) => (
          <group key={a} position={[Math.sin(a) * 5, 7 + Math.cos(a) * 5, 0]}>
            <mesh>
              <boxGeometry args={[0.8, 0.65, 0.7]} />
              <meshStandardMaterial color="#36d9d0" emissive="#0c7777" emissiveIntensity={0.7} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 3.5, 0]}>
          <boxGeometry args={[0.28, 7, 0.3]} />
          <meshToonMaterial color="#4b315b" />
        </mesh>
        <mesh position={[-2.1, 1.7, 0]} rotation={[0, 0, -0.55]}>
          <boxGeometry args={[0.25, 4.8, 0.25]} />
          <meshToonMaterial color="#4b315b" />
        </mesh>
        <mesh position={[2.1, 1.7, 0]} rotation={[0, 0, 0.55]}>
          <boxGeometry args={[0.25, 4.8, 0.25]} />
          <meshToonMaterial color="#4b315b" />
        </mesh>
      </group>
      {/* Windmills and telegraph poles give the skyline scale. */}
      {[-23, 22].map((x, i) => (
        <group key={x} position={[x, -1.9, i === 0 ? 10 : -5]}>
          <mesh position={[0, 3.0, 0]}>
            <cylinderGeometry args={[0.18, 0.32, 6, 7]} />
            <meshToonMaterial color="#704327" />
          </mesh>
          <mesh position={[0, 5.8, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.3, 8]} />
            <meshToonMaterial color="#e6b45d" />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a) => (
            <mesh key={a} position={[Math.sin(a) * 1.5, 5.8 + Math.cos(a) * 1.5, 0]} rotation={[0, 0, -a]}>
              <boxGeometry args={[0.18, 3.0, 0.12]} />
              <meshToonMaterial color="#e9d3a0" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
