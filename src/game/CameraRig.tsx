"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame, type Phase } from "./store";
import { gameRefs } from "./refs";
import type { HoleDef } from "./holes/types";

type Orbit = (THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; update: () => void }) | null;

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
    } else if (p.kind === "path") {
      for (const q of p.points) box.expandByPoint(new THREE.Vector3(...q));
    }
  }
  return box;
}

// Behind-the-golfer framing, like the original: low, behind the ball, looking down the line.
const BEHIND = 5.6;
const HEIGHT = 2.5;
const LOOK_AHEAD = 1.4;

/**
 * Camera director:
 * - "intro": starts high over the hole, then swoops down behind the ball.
 * - "frame": glides behind the ball, facing the cup, ready for the next shot.
 * - "track": keeps the ball centred, preserving however the player orbited.
 * Touching the screen to orbit cancels any automatic move.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Orbit;
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const mode = useRef<"intro" | "frame" | "track">("intro");
  const introTimer = useRef(0);
  const prevPhase = useRef<Phase>("ready");
  const savedOffset = useRef<THREE.Vector3 | null>(null);

  const overviewPose = useMemo(() => {
    const box = holeBounds(hole);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const h = Math.max(size.x, size.z) * 1.05 + 4;
    return { target: center, position: center.clone().add(new THREE.Vector3(0, h, h * 0.35)) };
  }, [hole]);

  // New hole / restart: start from the overview and swoop in.
  useEffect(() => {
    if (!controls) return;
    camera.position.copy(overviewPose.position);
    controls.target.copy(overviewPose.target);
    controls.update();
    mode.current = "intro";
    introTimer.current = 0;
    savedOffset.current = null;
  }, [controls, camera, overviewPose, resetId]);

  // Player grabbed the camera: stop any automatic move.
  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      if (mode.current !== "track") mode.current = "track";
    };
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls]);

  const ballPos = useMemo(() => new THREE.Vector3(), []);
  const delta = useMemo(() => new THREE.Vector3(), []);
  const goalCam = useMemo(() => new THREE.Vector3(), []);
  const goalTarget = useMemo(() => new THREE.Vector3(), []);

  // Testing aid: ?freecam=x,y,z,tx,ty,tz pins the camera.
  const freecam = useMemo(() => {
    if (typeof window === "undefined") return null;
    const q = new URLSearchParams(window.location.search).get("freecam");
    const v = q?.split(",").map(Number);
    return v && v.length === 6 && v.every(Number.isFinite) ? v : null;
  }, []);

  useFrame((_, dtRaw) => {
    if (!controls) return;
    if (freecam) {
      camera.position.set(freecam[0], freecam[1], freecam[2]);
      controls.target.set(freecam[3], freecam[4], freecam[5]);
      controls.update();
      return;
    }
    const dt = Math.min(dtRaw, 1 / 20);
    const g = useGame.getState();

    // Phase changes drive the camera.
    if (g.phase !== prevPhase.current) {
      if ((g.phase === "ready" || g.phase === "handover") && prevPhase.current !== "aiming") mode.current = "frame";
      if (g.phase === "rolling") mode.current = "track";
      prevPhase.current = g.phase;
    }

    if (g.overview) {
      if (!savedOffset.current) savedOffset.current = camera.position.clone().sub(controls.target);
      const k = 1 - Math.exp(-dt * 4);
      controls.target.lerp(overviewPose.target, k);
      camera.position.lerp(overviewPose.position, k);
      controls.update();
      return;
    }
    if (savedOffset.current) {
      // Back from the overview: re-frame behind the ball.
      savedOffset.current = null;
      mode.current = "frame";
    }

    const b = gameRefs.ball;
    if (!b || !b.isEnabled()) return;
    const t = b.translation();
    ballPos.set(t.x, Math.max(t.y, -0.2), t.z);

    if (mode.current === "intro") {
      introTimer.current += dt;
      if (introTimer.current > 1.1) mode.current = "frame";
      controls.update();
      return;
    }

    if (mode.current === "frame") {
      // First shot looks down the hole's intended line; after that, at the cup.
      const look = (g.balls[g.current]?.strokes ?? 0) === 0 && hole.teeAim ? hole.teeAim : hole.cup;
      let dx = look[0] - ballPos.x;
      let dz = look[2] - ballPos.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      goalTarget.set(ballPos.x + dx * LOOK_AHEAD, ballPos.y + 0.9, ballPos.z + dz * LOOK_AHEAD);
      goalCam.set(ballPos.x - dx * BEHIND, ballPos.y + HEIGHT, ballPos.z - dz * BEHIND);
      const k = 1 - Math.exp(-dt * 2.6);
      controls.target.lerp(goalTarget, k);
      camera.position.lerp(goalCam, k);
      if (camera.position.distanceTo(goalCam) < 0.05 && controls.target.distanceTo(goalTarget) < 0.05) {
        mode.current = "track";
      }
      controls.update();
      return;
    }

    // Track: chase the ball smoothly, keeping the player's chosen angle.
    if (g.phase === "rolling") {
      delta.copy(ballPos).sub(controls.target).multiplyScalar(1 - Math.exp(-dt * 4));
      controls.target.add(delta);
      camera.position.add(delta);
    }
    controls.update();
  });

  return null;
}
