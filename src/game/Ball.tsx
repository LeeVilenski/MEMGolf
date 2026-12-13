"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { useGame, scoreName } from "./store";
import { gameRefs } from "./refs";
import { PALETTE, toon } from "./materials";
import {
  BALL_LINEAR_DAMPING,
  BALL_RADIUS,
  CUP_CAPTURE_SPEED,
  CUP_RADIUS,
  MAX_SHOT_SPEED,
  OUT_OF_BOUNDS_Y,
  REST_SPEED,
  REST_TIME,
  ROLLING_RESISTANCE,
  PHYSICS_STEP,
} from "./constants";
import type { Vec3 } from "./holes/types";

function placeAt(body: RapierRigidBody, p: Vec3) {
  body.setTranslation({ x: p[0], y: p[1] + BALL_RADIUS + 0.02, z: p[2] }, true);
  body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  body.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

export default function Ball() {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<THREE.Group>(null);
  const sinker = useRef<THREE.Mesh>(null);
  const restTimer = useRef(0);
  const rollTime = useRef(0);
  const sink = useRef<{ from: THREE.Vector3; t: number } | null>(null);

  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);

  // Register the shoot function so the aim controls can fire the ball.
  useEffect(() => {
    gameRefs.ball = body.current;
    gameRefs.shoot = (dx, dz, power) => {
      const b = body.current;
      const g = useGame.getState();
      if (!b || g.phase === "rolling" || g.phase === "sunk") return;
      const speed = power * MAX_SHOT_SPEED;
      b.wakeUp();
      b.setLinvel({ x: dx * speed, y: 0, z: dz * speed }, true);
      g.addStroke();
      g.setPhase("rolling");
      restTimer.current = 0;
      rollTime.current = 0;
    };
    return () => {
      gameRefs.ball = null;
      gameRefs.shoot = null;
    };
  }, []);

  // Restart / first load: put the ball on the tee.
  useEffect(() => {
    const b = body.current;
    if (!b) return;
    sink.current = null;
    b.setEnabled(true);
    placeAt(b, hole.tee);
    if (visual.current) visual.current.visible = true;
    if (sinker.current) sinker.current.visible = false;
  }, [resetId, hole]);

  // Sinking animation (visual only).
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    if (!sink.current || !sinker.current) return;
    const s = sink.current;
    s.t = Math.min(1, s.t + delta / 0.45);
    const cup = new THREE.Vector3(hole.cup[0], hole.cup[1] + BALL_RADIUS, hole.cup[2]);
    const p = s.from.clone().lerp(cup, Math.min(1, s.t * 2));
    p.y -= Math.max(0, s.t - 0.4) * 1.0;
    sinker.current.position.copy(p);
  });

  // Ball rules run on the fixed physics step, so they behave the same on every
  // device regardless of frame rate (important for online play later).
  useBeforePhysicsStep(() => {
    const delta = PHYSICS_STEP;
    const b = body.current;
    if (!b || sink.current) return;
    const g = useGame.getState();
    if (g.phase !== "rolling") return;
    rollTime.current += delta;

    const pos = b.translation();
    const v = b.linvel();
    const speed = Math.hypot(v.x, v.y, v.z);

    // Rolling resistance: constant deceleration on the horizontal velocity.
    const hSpeed = Math.hypot(v.x, v.z);
    if (hSpeed > 0.0001 && Math.abs(v.y) < 1.5) {
      const newH = Math.max(0, hSpeed - ROLLING_RESISTANCE * delta);
      const k = newH / hSpeed;
      b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
    }

    // Out of bounds: fell off the course.
    if (pos.y < OUT_OF_BOUNDS_Y) {
      g.addStroke();
      g.showToast("Out of bounds  +1");
      placeAt(b, g.lastRest);
      g.setPhase("ready");
      return;
    }

    // Cup capture.
    const dx = pos.x - hole.cup[0];
    const dz = pos.z - hole.cup[2];
    const dy = pos.y - (hole.cup[1] + BALL_RADIUS);
    if (Math.hypot(dx, dz) < CUP_RADIUS && Math.abs(dy) < 0.25 && speed < CUP_CAPTURE_SPEED) {
      sink.current = { from: new THREE.Vector3(pos.x, pos.y, pos.z), t: 0 };
      b.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.setEnabled(false);
      if (visual.current) visual.current.visible = false;
      if (sinker.current) {
        sinker.current.visible = true;
        sinker.current.position.set(pos.x, pos.y, pos.z);
      }
      g.setPhase("sunk");
      g.showToast(scoreName(g.strokes, hole.par));
      return;
    }

    // Come to rest.
    if (speed < REST_SPEED && rollTime.current > 0.2) {
      restTimer.current += delta;
      if (restTimer.current > REST_TIME) {
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        g.setLastRest([pos.x, pos.y - BALL_RADIUS, pos.z]);
        g.setPhase("ready");
      }
    } else {
      restTimer.current = 0;
    }
  });

  return (
    <>
      <RigidBody
        ref={body}
        colliders={false}
        position={[hole.tee[0], hole.tee[1] + BALL_RADIUS + 0.02, hole.tee[2]]}
        ccd
        linearDamping={BALL_LINEAR_DAMPING}
        angularDamping={0.4}
        canSleep={false}
      >
        <BallCollider args={[BALL_RADIUS]} friction={0.7} restitution={0.45} density={2} />
        <group ref={visual}>
          <mesh material={toon(PALETTE.ball)} castShadow>
            <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
          </mesh>
          {/* A dimple stripe so you can see it roll. */}
          <mesh material={toon("#d33")} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[BALL_RADIUS * 0.98, 0.018, 6, 24]} />
          </mesh>
        </group>
      </RigidBody>

      <mesh ref={sinker} visible={false} material={toon(PALETTE.ball)}>
        <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
      </mesh>
    </>
  );
}
