"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { BALL_RADIUS, DRAG_FOR_FULL_POWER, FREEZE_CAP, GRAB_RADIUS_PX } from "./constants";

type Controls = { enabled: boolean } | null;

/**
 * Slingshot controls: touch the ball (or near it) and pull back.
 * The further you pull, the harder the shot. Let go to putt.
 * Touches that don't start on the ball are left for the camera.
 */
export function AimControls() {
  const { camera, gl } = useThree();
  const controls = useThree((s) => s.controls) as unknown as Controls;
  const controlsRef = useRef<Controls>(null);
  controlsRef.current = controls;

  useEffect(() => {
    const host = gl.domElement.parentElement ?? gl.domElement;
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const pointers = new Set<number>();
    let aimingId: number | null = null;

    const ballWorld = () => {
      const b = gameRefs.ball;
      if (!b) return null;
      const t = b.translation();
      return new THREE.Vector3(t.x, t.y, t.z);
    };

    const toScreen = (p: THREE.Vector3) => {
      const rect = gl.domElement.getBoundingClientRect();
      tmp.copy(p).project(camera);
      return {
        x: rect.left + ((tmp.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - tmp.y) / 2) * rect.height,
      };
    };

    const update = (e: PointerEvent) => {
      const ball = ballWorld();
      if (!ball) return;
      const rect = gl.domElement.getBoundingClientRect();
      const bs = toScreen(ball);
      const pull = Math.hypot(e.clientX - bs.x, e.clientY - bs.y);
      const st = useGame.getState();
      // Frozen: the ball is stuck in ice, so half power at most.
      const cap = st.effects[st.current]?.frozen ? FREEZE_CAP : 1;
      const power = Math.min(cap, pull / (DRAG_FOR_FULL_POWER * Math.min(rect.width, rect.height)));

      // Direction: from the finger's spot on the ground back through the ball.
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      plane.constant = -(ball.y - BALL_RADIUS);
      let dx: number;
      let dz: number;
      if (raycaster.ray.intersectPlane(plane, hit)) {
        dx = ball.x - hit.x;
        dz = ball.z - hit.z;
      } else {
        // Finger is above the horizon: fall back to the camera's facing.
        const fwd = new THREE.Vector3();
        camera.getWorldDirection(fwd);
        dx = fwd.x;
        dz = fwd.z;
      }
      const len = Math.hypot(dx, dz);
      if (len < 1e-4 || pull < 8) {
        gameRefs.aim = null;
        useGame.getState().setPower(0);
        return;
      }
      gameRefs.aim = { x: dx / len, z: dz / len, power };
      useGame.getState().setPower(power);
    };

    const endAim = (fire: boolean) => {
      const aim = gameRefs.aim;
      aimingId = null;
      gameRefs.aim = null;
      const g = useGame.getState();
      g.setPower(0);
      if (controlsRef.current) controlsRef.current.enabled = true;
      const hit = gameRefs.swing ?? gameRefs.shoot;
      if (fire && aim && aim.power > 0.04 && hit && g.phase === "aiming") {
        hit(aim.x, aim.z, aim.power);
      } else if (g.phase === "aiming") {
        g.setPhase("ready");
      }
    };

    const onDown = (e: PointerEvent) => {
      pointers.add(e.pointerId);
      if (aimingId !== null && pointers.size > 1) {
        // Second finger arrived: cancel the shot, let the camera have it.
        endAim(false);
        return;
      }
      const g = useGame.getState();
      if (g.phase !== "ready" || g.overview || g.players[g.current]?.cpu) return;
      const ball = ballWorld();
      if (!ball) return;
      const bs = toScreen(ball);
      if (Math.hypot(e.clientX - bs.x, e.clientY - bs.y) > GRAB_RADIUS_PX) return;
      aimingId = e.pointerId;
      if (controlsRef.current) controlsRef.current.enabled = false;
      g.setPhase("aiming");
      e.stopPropagation();
      update(e);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId === aimingId) update(e);
    };

    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (e.pointerId === aimingId) endAim(e.type === "pointerup");
    };

    gameRefs.ballScreen = () => {
      const b = ballWorld();
      return b ? toScreen(b) : null;
    };

    host.addEventListener("pointerdown", onDown, { capture: true });
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      host.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [camera, gl]);

  return null;
}

/** Arrow showing the shot direction and power, plus a short dotted guide. */
export function AimArrow() {
  const group = useRef<THREE.Group>(null);
  const shaft = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Mesh>(null);
  const dots = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb020" }), []);
  const glowMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffd45a", transparent: true, opacity: 0.35, depthWrite: false }),
    [],
  );
  const glow = useRef<THREE.Mesh>(null);
  const dotMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }),
    [],
  );
  const low = useMemo(() => new THREE.Color("#ffd23a"), []);
  const high = useMemo(() => new THREE.Color("#ff3b2f"), []);

  useFrame(() => {
    const g = group.current;
    const aim = gameRefs.aim;
    const b = gameRefs.ball;
    if (!g) return;
    const st = useGame.getState();
    if (!aim || !b || st.effects[st.current]?.fogged) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const p = b.translation();
    g.position.set(p.x, p.y - BALL_RADIUS + 0.03, p.z);
    g.rotation.set(0, Math.atan2(aim.x, aim.z), 0);
    const len = 0.5 + aim.power * 3.2;
    mat.color.copy(low).lerp(high, aim.power);
    if (shaft.current) {
      shaft.current.scale.set(1, 1, len);
      shaft.current.position.set(0, 0, BALL_RADIUS + len / 2);
    }
    if (head.current) head.current.position.set(0, 0, BALL_RADIUS + len + 0.15);
    if (glow.current) {
      glow.current.scale.set(1, 1, len + 0.4);
      glow.current.position.set(0, -0.005, BALL_RADIUS + (len + 0.4) / 2);
    }
    if (dots.current) dots.current.position.set(0, 0, BALL_RADIUS + len + 0.45);
  });

  return (
    <group ref={group} visible={false}>
      <mesh ref={glow} material={glowMat}>
        <boxGeometry args={[0.5, 0.01, 1]} />
      </mesh>
      <mesh ref={shaft} material={mat}>
        <boxGeometry args={[0.2, 0.03, 1]} />
      </mesh>
      <mesh ref={head} material={mat} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.26, 0.4, 3]} />
      </mesh>
      <group ref={dots}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0, 0, i * 0.35]} material={dotMat} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.05, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
