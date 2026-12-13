"use client";

import { Suspense, useEffect } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Sky } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import Course from "./Course";
import Ball from "./Ball";
import CameraRig from "./CameraRig";
import Hud from "./Hud";
import { AimArrow, AimControls } from "./AimControls";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { GRAVITY, PHYSICS_STEP } from "./constants";

export default function Game() {
  const hole = useGame((s) => s.hole);

  // Handy hook for testing shots from the browser console.
  useEffect(() => {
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
        <color attach="background" args={["#f3c48a"]} />
        <fog attach="fog" args={["#f3c48a", 45, 130]} />
        <Sky sunPosition={[60, 25, -40]} turbidity={6} rayleigh={2.2} mieCoefficient={0.006} />
        <hemisphereLight args={["#fff2d9", "#c98b4c", 0.9]} />
        <directionalLight
          position={[18, 26, 10]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
          shadow-camera-near={1}
          shadow-camera-far={80}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <Physics gravity={[0, GRAVITY, 0]} timeStep={PHYSICS_STEP} interpolate>
            <Course hole={hole} />
            <Ball />
          </Physics>
        </Suspense>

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
