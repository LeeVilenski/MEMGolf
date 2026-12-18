"use client";

// Hole 9's set piece: six-shooters that spray bullets across a gully, and the
// giant gun at the end of it. The knocks and the shot itself live in the ball
// rules (ballRules.ts / Ball.tsx), timed off the physics clock; this is the show.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { CannonPiece, RevolverPiece } from "./holes/types";
import { DESERT_Y } from "./constants";
import { PALETTE, SANDSTONE, toon } from "./materials";
import { gameRefs } from "./refs";
import { revolverUntilNext, revolverVolleyTime } from "./ballRules";

const SHOTS = 6;
/** How long before a volley the line of fire starts flashing a warning. */
const WARN = 0.9;
const BULLET_FLIGHT = 0.16;

/** A six-shooter (barrel along local +z, muzzle at the origin). */
function SixShooter({ scale = 1, flash }: { scale?: number; flash?: React.Ref<THREE.Mesh> }) {
  const steel = toon("#5d6470");
  const dark = toon("#2f333a");
  const brass = toon("#c9a640");
  const wood = toon("#7a4520");
  return (
    <group scale={scale}>
      {/* barrel */}
      <mesh position={[0, 0, -0.45]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.9, 12]} />
      </mesh>
      <mesh position={[0, 0.09, -0.45]} material={dark} castShadow>
        <boxGeometry args={[0.05, 0.05, 0.86]} />
      </mesh>
      {/* cylinder (the drum) */}
      <mesh position={[0, -0.02, -1.02]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.3, 6]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.12, -0.02 + Math.sin(a) * 0.12, -0.86]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
            <cylinderGeometry args={[0.035, 0.035, 0.02, 8]} />
          </mesh>
        );
      })}
      {/* frame, hammer, trigger guard and grip */}
      <mesh position={[0, -0.02, -1.3]} material={dark} castShadow>
        <boxGeometry args={[0.16, 0.3, 0.3]} />
      </mesh>
      <mesh position={[0, 0.18, -1.42]} rotation={[0.6, 0, 0]} material={dark}>
        <boxGeometry args={[0.05, 0.16, 0.06]} />
      </mesh>
      <mesh position={[0, -0.2, -1.2]} rotation={[0, Math.PI / 2, 0]} material={dark}>
        <torusGeometry args={[0.08, 0.018, 6, 12, Math.PI]} />
      </mesh>
      <mesh position={[0, -0.32, -1.52]} rotation={[-0.5, 0, 0]} material={wood} castShadow>
        <boxGeometry args={[0.14, 0.46, 0.2]} />
      </mesh>
      {/* muzzle flash */}
      <mesh ref={flash} position={[0, 0, 0.12]} visible={false}>
        <sphereGeometry args={[0.16, 8, 6]} />
        <meshBasicMaterial color="#ffd23a" transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

/** A six-shooter on a rock beside the gully, fanning the hammer every so often. */
export function Revolver({ piece }: { piece: RevolverPiece }) {
  const yaw = Math.atan2(piece.dir[0], piece.dir[1]);
  const gun = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Mesh>(null);
  const bullets = useRef<THREE.Group>(null);
  const brass = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f2c230" }), []);
  const groundY = DESERT_Y;
  const muzzleY = piece.at[1] + 0.09;
  // The line of fire across the gully, painted on the ground: dim when the gun
  // is quiet, blinking amber as it's about to fire, red while it fires. A lamp
  // on its rock says the same.
  const lineMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ff3b2f", transparent: true, opacity: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    [],
  );
  const lampMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#3fbf4f" }), []);
  const quiet = useMemo(() => new THREE.Color("#ffd23a"), []);
  const warn = useMemo(() => new THREE.Color("#ff9a1a"), []);
  const fire = useMemo(() => new THREE.Color("#ff2a1a"), []);
  const safe = useMemo(() => new THREE.Color("#3fbf4f"), []);
  useFrame(() => {
    const until = revolverUntilNext(piece, gameRefs.physTime);
    const firing = until === 0;
    const warning = !firing && until < WARN;
    const blink = Math.floor(until * 8) % 2 === 0;
    if (firing) {
      lineMat.color.copy(fire);
      lineMat.opacity = 0.75;
      lampMat.color.copy(fire);
    } else if (warning) {
      lineMat.color.copy(warn);
      lineMat.opacity = blink ? 0.6 : 0.2;
      lampMat.color.copy(blink ? warn : quiet);
    } else {
      lineMat.color.copy(quiet);
      lineMat.opacity = 0.12;
      lampMat.color.copy(safe);
    }
    const s = revolverVolleyTime(piece, gameRefs.physTime);
    const gap = (piece.volley ?? 0.75) / SHOTS;
    const bs = bullets.current;
    if (bs)
      bs.children.forEach((c, i) => {
        const age = s - i * gap;
        c.visible = s >= 0 && age >= 0 && age < BULLET_FLIGHT;
        if (c.visible) c.position.set(0, 0, (age / BULLET_FLIGHT) * piece.reach);
      });
    // Flash and kick on each shot.
    const since = s >= 0 ? s % gap : 1;
    if (flash.current) flash.current.visible = s >= 0 && since < 0.05;
    if (gun.current) gun.current.rotation.x = s >= 0 ? -Math.max(0, 0.25 - since * 3) : 0;
  });
  return (
    <group position={[piece.at[0], muzzleY, piece.at[2]]} rotation={[0, yaw, 0]}>
      <group ref={gun} position={[0, 0, -0.05]}>
        <SixShooter flash={flash} scale={1.3} />
      </group>
      {/* rock it rests on, down to the ravine floor */}
      <mesh position={[0, (groundY - muzzleY - 0.2) / 2 - 0.2, -1.3]} material={toon(SANDSTONE[3])} castShadow>
        <cylinderGeometry args={[0.5, 0.7, muzzleY - groundY - 0.2, 7]} />
      </mesh>
      {/* line of fire, on the gully floor */}
      <mesh position={[0, -0.09 + 0.012, piece.reach / 2]} rotation={[-Math.PI / 2, 0, 0]} material={lineMat} renderOrder={2}>
        <planeGeometry args={[0.34, piece.reach]} />
      </mesh>
      {/* warning lamp on a post by the gun */}
      <mesh position={[0.35, 0.18, -0.9]} material={toon("#2f333a")}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
      </mesh>
      <mesh position={[0.35, 0.47, -0.9]} material={lampMat}>
        <sphereGeometry args={[0.08, 10, 8]} />
      </mesh>
      <group ref={bullets}>
        {Array.from({ length: SHOTS }, (_, i) => (
          <mesh key={i} material={brass} rotation={[Math.PI / 2, 0, 0]} visible={false}>
            <capsuleGeometry args={[0.035, 0.12, 4, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The giant gun at the end of the gully: the ball rolls into the breech and comes out of the muzzle. */
export function Cannon({ piece }: { piece: CannonPiece }) {
  const flash = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...piece.at);
    const m = new THREE.Vector3(...piece.muzzle);
    const dir = m.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    // Local +z points from the breech to the muzzle.
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    return { pos: a, quat, len };
  }, [piece.at, piece.muzzle]);
  const steel = toon("#5d6470");
  const dark = toon("#23262b");
  const wood = toon(PALETTE.woodDark);
  useFrame(() => {
    const since = gameRefs.physTime - gameRefs.cannonFired;
    if (flash.current) {
      flash.current.visible = since >= 0 && since < 0.25;
      flash.current.scale.setScalar(1 + since * 6);
    }
    if (body.current) body.current.position.z = since >= 0 && since < 0.4 ? -Math.sin((since / 0.4) * Math.PI) * 0.35 : 0;
  });
  const inYaw = Math.atan2(piece.inDir[0], piece.inDir[1]);
  return (
    <>
      {/* the breech: a dark opening the ball rolls into */}
      <group position={pos} rotation={[0, inYaw, 0]}>
        <mesh position={[0, 0.35, 0.1]} material={dark}>
          <cylinderGeometry args={[0.32, 0.32, 0.06, 16]} />
        </mesh>
        <mesh position={[0, 0.3, 0.45]} material={toon("#120c07")}>
          <boxGeometry args={[0.6, 0.6, 0.05]} />
        </mesh>
      </group>
      <group position={pos} quaternion={quat}>
        <group ref={body}>
          {/* drum at the breech */}
          <mesh position={[0, 0.55, 0.9]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
            <cylinderGeometry args={[0.85, 0.85, 1.1, 6]} />
          </mesh>
          {/* the barrel */}
          <mesh position={[0, 0.55, (len + 1.4) / 2]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
            <cylinderGeometry args={[0.34, 0.4, len - 1.4, 16]} />
          </mesh>
          <mesh position={[0, 0.98, (len + 1.4) / 2]} material={dark} castShadow>
            <boxGeometry args={[0.16, 0.16, len - 1.4]} />
          </mesh>
          {/* hammer and grip */}
          <mesh position={[0, 1.3, 0.15]} rotation={[0.5, 0, 0]} material={dark}>
            <boxGeometry args={[0.18, 0.5, 0.2]} />
          </mesh>
          <mesh position={[0, -0.25, -0.35]} rotation={[-0.6, 0, 0]} material={toon("#7a4520")} castShadow>
            <boxGeometry args={[0.5, 1.5, 0.6]} />
          </mesh>
          <mesh ref={flash} position={[0, 0.55, len + 0.3]} visible={false}>
            <sphereGeometry args={[0.6, 10, 8]} />
            <meshBasicMaterial color="#ffb020" transparent opacity={0.85} />
          </mesh>
        </group>
      </group>
      {/* timber cradle down to the ravine */}
      {[0.3, 0.75].map((f) => {
        const p = pos.clone().lerp(new THREE.Vector3(...piece.muzzle), f);
        const h = p.y + 0.3 - DESERT_Y;
        return (
          <mesh key={f} position={[p.x, DESERT_Y + h / 2, p.z]} material={wood} castShadow>
            <boxGeometry args={[0.25, h, 0.25]} />
          </mesh>
        );
      })}
    </>
  );
}
