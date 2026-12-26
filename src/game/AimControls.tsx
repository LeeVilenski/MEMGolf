"use client";

import { theatreFx } from "./theatre/fx";
import { smoky, tipsy } from "./hotel/fx";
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
    // (Caught up in the conga: it won't keep still.)
    const a = tipsy(useGame.getState().hole, gameRefs.physTime);
    const sway = ({ x, z }: { x: number; z: number }) => (a ? { x: x * Math.cos(a) - z * Math.sin(a), z: x * Math.sin(a) + z * Math.cos(a) } : { x, z });
    if (gameRefs.aimLock) {
      gameRefs.aimDir = a ? sway(gameRefs.aimLock) : gameRefs.aimLock;
      return;
    }
    camera.getWorldDirection(fwd);
    const l = Math.hypot(fwd.x, fwd.z);
    if (l > 1e-3) gameRefs.aimDir = sway({ x: fwd.x / l, z: fwd.z / l });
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
  const head = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb020" }), []);
  // A dark edge round it, so it reads on sand, stone and pale boards as well as on felt.
  const edgeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#3a1c06", polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }), []);
  const shaftEdge = useRef<THREE.Mesh>(null);
  const shapes = useMemo(() => {
    // The shaft widens towards the head; it's a unit long, and stretched with the power.
    const shaftShape = (a: number, b: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([-a, 0, 0, a, 0, 0, b, 0, 1, -b, 0, 1], 3));
      g.setIndex([0, 3, 1, 1, 3, 2]);
      return g;
    };
    // The head: swept-back barbs and a notch, the point along +z.
    const headShape = (k: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.34 + k * 1.9, 0.21 + k * 1.5, 0, -0.07 - k * 0.8, 0, 0, -k * 0.9, -0.21 - k * 1.5, 0, -0.07 - k * 0.8], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      return g;
    };
    return { shaft: shaftShape(0.035, 0.08), shaftEdge: shaftShape(0.058, 0.103), head: headShape(0), headEdge: headShape(0.025) };
  }, []);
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
    if (!aim || !b || st.effects[st.current]?.fogged || st.replaying || smoky(st.hole) || (theatreFx.dazzled === st.turnId && !st.effects[st.current]?.shield)) {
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
    for (const m of [shaft.current, shaftEdge.current]) m?.scale.set(1, 1, len);
    if (head.current) head.current.position.z = BALL_RADIUS + 0.03 + len;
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
      <mesh ref={shaftEdge} geometry={shapes.shaftEdge} material={edgeMat} position={[0, 0, BALL_RADIUS + 0.03]} />
      <mesh ref={shaft} geometry={shapes.shaft} material={mat} position={[0, 0.01, BALL_RADIUS + 0.03]} />
      <group ref={head}>
        <mesh geometry={shapes.headEdge} material={edgeMat} />
        <mesh geometry={shapes.head} material={mat} position={[0, 0.01, 0]} />
      </group>
    </group>
    </>
  );
}
