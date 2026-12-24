"use client";

import { theatreFx } from "./theatre/fx";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { BALL_RADIUS, GRAB_RADIUS_PX } from "./constants";
import { groundAt } from "./ballRules";
import { handsOff, watching } from "./online/role";

type Controls = { enabled: boolean } | null;

/**
 * Aiming: the shot goes wherever the camera faces (swipe to turn it), or drag
 * out from the ball to point it exactly. Power comes from the power bar (Hud).
 * Touches that don't start on the ball are left for the camera.
 */
export function AimControls() {
  const { camera, gl } = useThree();
  const controls = useThree((s) => s.controls) as unknown as Controls;
  const controlsRef = useRef<Controls>(null);
  controlsRef.current = controls;
  const turnId = useGame((s) => s.turnId);
  const fwd = useMemo(() => new THREE.Vector3(), []);

  // Each turn starts aiming where the camera looks.
  useEffect(() => {
    gameRefs.aimLock = null;
  }, [turnId]);

  // Turning the camera takes the aim with it.
  useEffect(() => {
    const c = controls as unknown as THREE.EventDispatcher<{ start: object }> | null;
    if (!c?.addEventListener) return;
    const clear = () => {
      if (useGame.getState().phase === "ready") gameRefs.aimLock = null;
    };
    c.addEventListener("start", clear);
    return () => c.removeEventListener("start", clear);
  }, [controls]);

  useFrame(() => {
    // (Somebody else's turn online: the aim is theirs.)
    if (watching(useGame.getState())) return;
    if (gameRefs.aimLock) {
      gameRefs.aimDir = gameRefs.aimLock;
      return;
    }
    camera.getWorldDirection(fwd);
    const l = Math.hypot(fwd.x, fwd.z);
    if (l > 1e-3) gameRefs.aimDir = { x: fwd.x / l, z: fwd.z / l };
  });

  useEffect(() => {
    const host = gl.domElement.parentElement ?? gl.domElement;
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const tmp = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    let dragId: number | null = null;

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

    // Point the shot from the ball towards the finger.
    const update = (e: PointerEvent) => {
      const ball = ballWorld();
      if (!ball) return;
      const rect = gl.domElement.getBoundingClientRect();
      const bs = toScreen(ball);
      if (Math.hypot(e.clientX - bs.x, e.clientY - bs.y) < 14) return;
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      plane.constant = -(ball.y - BALL_RADIUS);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      const dx = hit.x - ball.x;
      const dz = hit.z - ball.z;
      const len = Math.hypot(dx, dz);
      if (len > 1e-3) gameRefs.aimLock = { x: dx / len, z: dz / len };
    };

    const onDown = (e: PointerEvent) => {
      const g = useGame.getState();
      if (g.phase !== "ready" || g.overview || g.replaying || handsOff(g)) return;
      const ball = ballWorld();
      if (!ball) return;
      const bs = toScreen(ball);
      if (Math.hypot(e.clientX - bs.x, e.clientY - bs.y) > GRAB_RADIUS_PX) return;
      dragId = e.pointerId;
      if (controlsRef.current) controlsRef.current.enabled = false;
      e.stopPropagation();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId === dragId) update(e);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== dragId) return;
      dragId = null;
      if (controlsRef.current) controlsRef.current.enabled = true;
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
    const b = gameRefs.ball;
    if (!g) return;
    const st = useGame.getState();
    // Before the shot, show where it will go (players only: CPUs show their own aim).
    const aim =
      gameRefs.aim ??
      (st.phase === "ready" && !st.overview && !st.players[st.current]?.cpu
        ? { ...gameRefs.aimDir, power: 0 }
        : null);
    if (!aim || !b || st.effects[st.current]?.fogged || st.replaying || (theatreFx.dazzled === st.turnId && !st.effects[st.current]?.shield)) {
      g.visible = false;
      if (dots.current) dots.current.visible = false;
      return;
    }
    g.visible = true;
    const p = b.translation();
    const len = 0.5 + aim.power * 3.2;
    // Lie along the ground ahead: tilt up a slope (or down one) so the arrow
    // never disappears into a rising ramp, and drop each dot onto the surface.
    const hole = st.hole;
    const base = p.y - BALL_RADIUS;
    const g0 = groundAt(hole, p.x, p.z, base + 0.15);
    const ground0 = Math.abs(g0 - base) < 0.2 ? g0 : base;
    const reach = BALL_RADIUS + len + 0.4;
    let pitch = -Infinity;
    for (let i = 1; i <= 8; i++) {
      const d = (reach * i) / 8;
      const gy = groundAt(hole, p.x + aim.x * d, p.z + aim.z * d, ground0 + 0.25 + d * 0.9);
      // Ignore drops off an edge: only the slope it's actually lying on.
      if (gy < ground0 - d * 0.9) continue;
      pitch = Math.max(pitch, Math.atan2(gy - ground0, d));
    }
    if (!Number.isFinite(pitch)) pitch = 0;
    pitch = Math.max(-0.45, Math.min(0.75, pitch));
    g.position.set(p.x, ground0 + 0.03, p.z);
    g.rotation.set(-pitch, Math.atan2(aim.x, aim.z), 0, "YXZ");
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
    const ds = dots.current;
    if (ds) {
      ds.visible = true;
      let prev = ground0 + Math.tan(pitch) * (BALL_RADIUS + len + 0.2);
      let stop = false;
      ds.children.forEach((dot, i) => {
        const d = BALL_RADIUS + len + 0.45 + i * 0.35;
        const x = p.x + aim.x * d;
        const z = p.z + aim.z * d;
        const gy = groundAt(hole, x, z, prev + 0.5);
        // Off the edge of the course: the guide stops there.
        if (gy < prev - 0.5) stop = true;
        dot.visible = !stop;
        if (stop) return;
        prev = gy;
        dot.position.set(x, gy + 0.035, z);
      });
    }
  });

  return (
    <>
    <group ref={dots} visible={false} userData={{ noFade: true }}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} material={dotMat} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.05, 8]} />
        </mesh>
      ))}
    </group>
    <group ref={group} visible={false} userData={{ noFade: true }}>
      <mesh ref={glow} material={glowMat}>
        <boxGeometry args={[0.5, 0.01, 1]} />
      </mesh>
      <mesh ref={shaft} material={mat}>
        <boxGeometry args={[0.2, 0.03, 1]} />
      </mesh>
      <mesh ref={head} material={mat} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.26, 0.4, 3]} />
      </mesh>
    </group>
    </>
  );
}
