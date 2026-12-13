"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import Course, { holeBox } from "./Course";
import Ball from "./Ball";
import CameraRig from "./CameraRig";
import Hud from "./Hud";
import Golfer from "./Golfer";
import { Clouds, SkyDome } from "./Scenery";
import { AimArrow, AimControls } from "./AimControls";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { GRAVITY, PHYSICS_STEP } from "./constants";

/** Sun that keeps the current hole inside its shadow camera. */
function SunLight() {
  const hole = useGame((s) => s.hole);
  const light = useRef<THREE.DirectionalLight>(null);
  const box = useMemo(() => holeBox(hole), [hole]);
  const cx = (box.x1 + box.x2) / 2;
  const cz = (box.z1 + box.z2) / 2;
  const half = Math.max(box.x2 - box.x1, box.z2 - box.z1) / 2 + 6;
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(cx, 0, cz);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.updateProjectionMatrix();
  }, [cx, cz, half]);
  return (
    <directionalLight
      ref={light}
      position={[cx + 18, 26, cz + 10]}
      color={hole.course === "haunted-mansion" ? "#b9b8e8" : "#ffffff"}
      intensity={hole.course === "haunted-mansion" ? 1.35 : 2.1}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-near={1}
      shadow-camera-far={90}
      shadow-bias={-0.0005}
    />
  );
}

function HauntedBackdrop() {
  const texture = useTexture("/haunted-mansion-bg.svg");
  texture.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh position={[0, 25, -82]} renderOrder={-2}>
      <planeGeometry args={[190, 107]} />
      <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
    </mesh>
  );
}

export default function Game() {
  const hole = useGame((s) => s.hole);
  const haunted = hole.course === "haunted-mansion";

  // Handy hook for testing shots from the browser console, and ?hole=N to jump to a hole.
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("hole"));
    if (n >= 1) useGame.getState().goToHole(n - 1);
    (window as unknown as { __memgolf: unknown }).__memgolf = { refs: gameRefs, store: useGame };
  }, []);

  return (
    <div className="game-root">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 55, near: 0.1, far: 400, position: [0, 6, 16] }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
        }}
      >
        <color attach="background" args={[haunted ? "#29283d" : "#bfe6ff"]} />
        <fog attach="fog" args={[haunted ? "#39364f" : "#cfe9f7", 45, haunted ? 135 : 220]} />
        <SkyDome top={haunted ? "#17172c" : "#2f86dd"} horizon={haunted ? "#77718e" : "#bfe6ff"} />
        {!haunted && <Clouds />}\n        {haunted && <Suspense fallback={null}><HauntedBackdrop /></Suspense> }
        {haunted && (
          <mesh position={[24, 25, -70]}>
            <sphereGeometry args={[6, 20, 20]} />
            <meshBasicMaterial color="#e9e4c9" />
          </mesh>
        )}
        <hemisphereLight args={haunted ? ["#c6c4e6", "#353044", 0.85] : ["#ffffff", "#d9a96a", 1.0]} />
        <SunLight />

        <Suspense fallback={null}>
          <Physics gravity={[0, GRAVITY, 0]} timeStep={PHYSICS_STEP} interpolate>
            <Course key={hole.id} hole={hole} />
            <Ball />
          </Physics>
        </Suspense>

        <Golfer />
        <AimArrow />
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={3}
          maxDistance={28}
          maxPolarAngle={Math.PI * 0.46}
          touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        />
        <CameraRig />
        <AimControls />
      </Canvas>
      <Hud />
    </div>
  );
}
