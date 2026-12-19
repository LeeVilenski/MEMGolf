"use client";

// Hole 14's set piece: a bad-tempered horse in the corral. Roll the ball into
// its hind hooves and it bucks and boots the ball into the cup. The kick
// itself lives in the ball rules (ballRules.ts / Ball.tsx); this is the horse,
// its legs (which the ball bounces off) and the buck.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CylinderCollider, RigidBody } from "@react-three/rapier";
import type { KickHorsePiece } from "./holes/types";
import { toon } from "./materials";
import { gameRefs } from "./refs";
import { OBSTACLE_GROUPS } from "./groups";
import { hoofSpot } from "./holes/build";

/** How long the buck lasts (seconds of physics time). */
const BUCK = 1.1;

function Leg({ mat, hoof, h }: { mat: THREE.Material; hoof: THREE.Material; h: number }) {
  // Hangs down from its hip/shoulder at the group's origin.
  return (
    <>
      <mesh position={[0, -h * 0.28, 0]} material={mat} castShadow>
        <cylinderGeometry args={[0.085, 0.07, h * 0.56, 6]} />
      </mesh>
      <mesh position={[0, -h * 0.75, 0]} material={mat} castShadow>
        <cylinderGeometry args={[0.065, 0.055, h * 0.44, 6]} />
      </mesh>
      <mesh position={[0, -h + 0.05, 0]} material={hoof}>
        <cylinderGeometry args={[0.075, 0.09, 0.1, 6]} />
      </mesh>
    </>
  );
}

export function KickHorse({ piece }: { piece: KickHorsePiece }) {
  const s = piece.scale ?? 0.55;
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  const body = useRef<THREE.Group>(null);
  const hind = useRef<THREE.Group[]>([]);
  const neck = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const mats = useMemo(
    () => ({
      coat: toon("#5e3a1e"),
      blaze: toon("#f1e6d2"),
      mane: toon("#1e140b"),
      hoof: toon("#2a2522"),
      dust: new THREE.MeshBasicMaterial({ color: "#d9b98a", transparent: true, opacity: 0, depthWrite: false }),
      spot: new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.35, depthWrite: false }),
    }),
    [],
  );
  const dust = useRef<THREE.Group>(null);
  const LEG = 0.98;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const k = (gameRefs.physTime - gameRefs.horseKicked) / BUCK;
    const bucking = k >= 0 && k < 1;
    // The buck: weight onto the front legs, rump up, both hind legs fired straight back.
    const lift = bucking ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0;
    const fire = bucking ? Math.sin(Math.min(1, k * 2.2) * Math.PI) : 0;
    if (body.current) {
      body.current.rotation.x = lift * 0.45;
      body.current.position.y = lift * 0.15;
    }
    hind.current.forEach((g) => g && (g.rotation.x = -fire * 1.35 + (bucking ? 0 : Math.sin(t * 0.9) * 0.03)));
    if (neck.current) neck.current.rotation.x = -0.6 + (bucking ? -lift * 0.5 : Math.sin(t * 0.7) * 0.08);
    // Idle: an impatient swish of the tail and a stamp of a hind hoof now and then.
    if (tail.current) tail.current.rotation.z = Math.sin(t * (bucking ? 9 : 1.8)) * (bucking ? 0.6 : 0.3);
    if (!bucking && hind.current[0]) hind.current[0].rotation.x = Math.max(0, Math.sin(t * 0.8)) ** 12 * -0.35;
    if (dust.current) {
      dust.current.visible = bucking;
      dust.current.scale.setScalar(0.4 + k * 1.6);
      mats.dust.opacity = bucking ? 0.55 * (1 - k) : 0;
    }
    if (marker.current) mats.spot.opacity = 0.18 + 0.12 * Math.sin(t * 3);
  });
  const h = hoofSpot(piece);
  return (
    <>
      {/* legs are solid: the ball bounces off them */}
      <RigidBody type="fixed" colliders={false} position={piece.at} rotation={[0, yaw, 0]} friction={0.1} restitution={0.6}>
        {[-0.2, 0.2].map((x) =>
          [-0.55, 0.55].map((z) => (
            <CylinderCollider key={`${x}${z}`} args={[0.25, 0.07 * s * 1.6]} position={[x * s, 0.25, z * s]} collisionGroups={OBSTACLE_GROUPS} />
          )),
        )}
      </RigidBody>
      {/* a scuffed patch of dirt behind its hooves: the spot to aim for */}
      <mesh ref={marker} position={[h.x, piece.at[1] + 0.006, h.z]} rotation={[-Math.PI / 2, 0, 0]} material={mats.spot}>
        <circleGeometry args={[h.r, 20]} />
      </mesh>
      <group position={piece.at} rotation={[0, yaw, 0]} scale={s}>
        <group ref={dust} position={[0, 0.15, -0.9]}>
          {[-0.3, 0, 0.3].map((x, i) => (
            <mesh key={i} position={[x, i * 0.05, -i * 0.1]} material={mats.dust}>
              <sphereGeometry args={[0.3, 8, 6]} />
            </mesh>
          ))}
        </group>
        {/* pivot about the front hooves for the buck */}
        <group position={[0, 0, 0.55]}>
          <group ref={body}>
            <group position={[0, 0, -0.55]}>
              <mesh position={[0, 1.25, 0]} material={mats.coat} castShadow>
                <boxGeometry args={[0.55, 0.6, 1.5]} />
              </mesh>
              {/* front legs */}
              {[-0.2, 0.2].map((x) => (
                <group key={x} position={[x, LEG, 0.55]}>
                  <Leg mat={mats.coat} hoof={mats.hoof} h={LEG} />
                </group>
              ))}
              {/* hind legs: the business end */}
              {[-0.2, 0.2].map((x, i) => (
                <group
                  key={x}
                  ref={(g) => {
                    if (g) hind.current[i] = g;
                  }}
                  position={[x, LEG, -0.55]}
                >
                  <Leg mat={mats.coat} hoof={mats.hoof} h={LEG} />
                </group>
              ))}
              <group ref={neck} position={[0, 1.4, 0.65]}>
                <mesh position={[0, 0.35, 0]} material={mats.coat} castShadow>
                  <boxGeometry args={[0.3, 0.8, 0.36]} />
                </mesh>
                <mesh position={[0, 0.4, -0.2]} material={mats.mane}>
                  <boxGeometry args={[0.09, 0.85, 0.12]} />
                </mesh>
                <group position={[0, 0.8, 0.05]} rotation={[1.3, 0, 0]}>
                  <mesh position={[0, 0.18, 0]} material={mats.coat} castShadow>
                    <boxGeometry args={[0.28, 0.6, 0.3]} />
                  </mesh>
                  <mesh position={[0, 0.2, 0.151]} material={mats.blaze}>
                    <boxGeometry args={[0.1, 0.45, 0.01]} />
                  </mesh>
                  <mesh position={[0, 0.46, 0]} material={mats.mane}>
                    <boxGeometry args={[0.24, 0.1, 0.26]} />
                  </mesh>
                  {[-1, 1].map((e) => (
                    <mesh key={e} position={[e * 0.09, -0.1, -0.12]} rotation={[-0.4, 0, e * 0.3]} material={mats.coat}>
                      <coneGeometry args={[0.05, 0.16, 4]} />
                    </mesh>
                  ))}
                </group>
              </group>
              <group ref={tail} position={[0, 1.45, -0.75]}>
                <mesh position={[0, -0.32, -0.1]} rotation={[0.35, 0, 0]} material={mats.mane}>
                  <boxGeometry args={[0.14, 0.75, 0.12]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
    </>
  );
}
