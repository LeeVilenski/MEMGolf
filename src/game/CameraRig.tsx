"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import type { HoleDef } from "./holes/types";

type Orbit = { target: THREE.Vector3; update: () => void } | null;

function holeBounds(hole: HoleDef) {
  const box = new THREE.Box3();
  for (const p of hole.pieces) {
    if (p.kind === "floor") {
      const [x, y, z] = p.center;
      box.expandByPoint(new THREE.Vector3(x - p.size[0] / 2, y, z - p.size[1] / 2));
      box.expandByPoint(new THREE.Vector3(x + p.size[0] / 2, y, z + p.size[1] / 2));
    } else if (p.kind === "strip") {
      box.expandByPoint(new THREE.Vector3(...p.from));
      box.expandByPoint(new THREE.Vector3(...p.to));
    }
  }
  return box;
}

/**
 * Keeps the camera following the ball while preserving however the player has
 * orbited/zoomed it. "Overview" flies up for a top-down look at the hole.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Orbit;
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const savedOffset = useRef<THREE.Vector3 | null>(null);
  const returning = useRef(false);

  const overviewPose = useMemo(() => {
    const box = holeBounds(hole);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const h = Math.max(size.x, size.z) * 1.05 + 4;
    return { target: center, position: center.clone().add(new THREE.Vector3(0, h, h * 0.35)) };
  }, [hole]);

  // Initial / restart framing.
  useEffect(() => {
    if (!controls) return;
    const cam = hole.camera ?? { position: [0, 6, 6], target: hole.tee };
    camera.position.set(...cam.position);
    controls.target.set(...cam.target);
    controls.update();
    savedOffset.current = null;
    returning.current = false;
  }, [controls, camera, hole, resetId]);

  const ballPos = useMemo(() => new THREE.Vector3(), []);
  const delta = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    if (!controls) return;
    const overview = useGame.getState().overview;
    const k = 1 - Math.exp(-dt * 4);

    if (overview) {
      if (!savedOffset.current) savedOffset.current = camera.position.clone().sub(controls.target);
      controls.target.lerp(overviewPose.target, k);
      camera.position.lerp(overviewPose.position, k);
      controls.update();
      return;
    }

    const b = gameRefs.ball;
    if (!b || !b.isEnabled()) return;
    const t = b.translation();
    ballPos.set(t.x, Math.max(t.y, -0.2), t.z);

    if (savedOffset.current) {
      // Coming back down from the overview.
      returning.current = true;
      const goalCam = ballPos.clone().add(savedOffset.current);
      controls.target.lerp(ballPos, k);
      camera.position.lerp(goalCam, k);
      if (camera.position.distanceTo(goalCam) < 0.05) savedOffset.current = null;
      controls.update();
      return;
    }

    // Follow: slide target and camera together so the player's angle is kept.
    delta.copy(ballPos).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 3));
    controls.target.add(delta);
    camera.position.add(delta);
    controls.update();
  });

  return null;
}
