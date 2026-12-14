"use client";

import { useEffect, useMemo, useRef } from "react";

let cartIds = 0;
import * as THREE from "three";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { RideCartPiece } from "./holes/types";
import { PALETTE, toon } from "./materials";
import { gameRefs } from "./refs";
import { useKinematicTrack } from "./kinematics";
import { BALL_RADIUS, DESERT_Y, PHYSICS_STEP } from "./constants";

// Cart dimensions (local: x along the track, z across it, origin at the top-centre / rim).
const L = 1.3;
const W = 1.0;
const H = 0.45;
const T = 0.12;
const TIP_ANGLE = 2.3; // radians (~130°) — past vertical so the ball pours out over the rim
const TIP_TIME = 0.8;
const HOLD_TIME = 0.5;

type Stage = "waitA" | "toB" | "tipOut" | "hold" | "tipBack" | "waitB" | "toA";

/**
 * Ride-on minecart. Shuttles between `from` and `to`. If the ball is inside
 * when it reaches `to`, it tips over on its dump-side rim and pours the ball
 * out onto the next section of the hole.
 */
export default function RideCart({ piece }: { piece: RideCartPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const wait = piece.wait ?? 1.4;
  const id = useMemo(() => ++cartIds, []);
  useEffect(() => () => void gameRefs.cartHolding.delete(id), [id]);

  const geo = useMemo(() => {
    const a = new THREE.Vector3(...piece.from);
    const b = new THREE.Vector3(...piece.to);
    const dir = b.clone().sub(a).setY(0).normalize();
    // Local +x along the track.
    const yaw = Math.atan2(-dir.z, dir.x);
    const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const localZ = new THREE.Vector3(0, 0, 1).applyQuaternion(qYaw);
    const side = localZ.x * piece.dumpDir[0] + localZ.z * piece.dumpDir[1] > 0 ? 1 : -1;
    return { a, b, qYaw, side, yaw };
  }, [piece.from, piece.to, piece.dumpDir]);

  const state = useRef({ stage: "waitA" as Stage, t: 0, carrying: false });
  // Shuttle clock (paused while tipping) so CPU practice runs can predict where the cart will be.
  const cycle = useRef(0);
  useKinematicTrack(body, cycle, (t) => {
    const P = 2 * (wait + piece.travel);
    const m = ((t % P) + P) % P;
    const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, x)) * Math.PI);
    const along =
      m < wait ? 0 : m < wait + piece.travel ? ease((m - wait) / piece.travel) : m < 2 * wait + piece.travel ? 1 : 1 - ease((m - 2 * wait - piece.travel) / piece.travel);
    const p = geo.a.clone().lerp(geo.b, along);
    return { p: { x: p.x, y: p.y, z: p.z }, q: { x: geo.qYaw.x, y: geo.qYaw.y, z: geo.qYaw.z, w: geo.qYaw.w } };
  });
  const pos = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const qTip = useMemo(() => new THREE.Quaternion(), []);
  const pivot = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const inv = useMemo(() => new THREE.Quaternion(), []);
  const xAxis = useMemo(() => new THREE.Vector3(1, 0, 0), []);

  // Runs on the fixed physics step so the cart moves smoothly however slow the frame rate is.
  useBeforePhysicsStep(() => {
    const dt = PHYSICS_STEP;
    const cart = body.current;
    if (!cart) return;
    const s = state.current;
    s.t += dt;
    if (s.stage !== "tipOut" && s.stage !== "hold" && s.stage !== "tipBack") cycle.current += dt;

    // Which ball (if any) is inside the cart?
    let insidePlayer = -1;
    let ball: RapierRigidBody | null = null;
    const cp = cart.translation();
    const cr = cart.rotation();
    inv.set(cr.x, cr.y, cr.z, cr.w).invert();
    for (const [p, rt] of gameRefs.balls) {
      const bb = rt.body;
      if (!bb || !bb.isEnabled()) continue;
      const bp = bb.translation();
      tmp.set(bp.x - cp.x, bp.y - cp.y, bp.z - cp.z).applyQuaternion(inv);
      if (Math.abs(tmp.x) < L / 2 - T && Math.abs(tmp.z) < W / 2 - T && tmp.y < 0.02 && tmp.y > -H - 0.05) {
        insidePlayer = p;
        ball = bb;
        break;
      }
    }
    const inside = insidePlayer >= 0;
    const prev = gameRefs.cartHolding.get(id) ?? -1;
    // Keep "holding" through the tip so the ball isn't declared at rest mid-pour.
    gameRefs.cartHolding.set(id, inside ? insidePlayer : (s.stage === "tipOut" || s.stage === "hold") ? prev : -1);

    // --- Stage machine ---
    let along = 0; // 0 = at A, 1 = at B
    let tip = 0;
    const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.min(1, Math.max(0, x)) * Math.PI);
    switch (s.stage) {
      case "waitA":
        along = 0;
        if (s.t > wait) next("toB");
        break;
      case "toB":
        along = ease(s.t / piece.travel);
        if (s.t >= piece.travel) {
          s.carrying = inside;
          next(inside ? "tipOut" : "waitB");
        }
        break;
      case "tipOut":
        along = 1;
        tip = ease(s.t / TIP_TIME);
        if (s.t >= TIP_TIME) next("hold");
        break;
      case "hold":
        along = 1;
        tip = 1;
        if (s.t >= HOLD_TIME) {
          // Safety net: if the ball somehow didn't pour out, put it on the next section.
          if (inside && ball) {
            const out = new THREE.Vector3(piece.dumpDir[0], 0, piece.dumpDir[1]).multiplyScalar(W / 2 + 0.45);
            ball.setTranslation({ x: geo.b.x + out.x, y: geo.b.y + BALL_RADIUS + 0.02, z: geo.b.z + out.z }, true);
            ball.setLinvel({ x: piece.dumpDir[0] * 0.8, y: 0, z: piece.dumpDir[1] * 0.8 }, true);
          }
          next("tipBack");
        }
        break;
      case "tipBack":
        along = 1;
        tip = 1 - ease(s.t / TIP_TIME);
        if (s.t >= TIP_TIME) next("waitB");
        break;
      case "waitB":
        along = 1;
        if (s.t > wait) next("toA");
        break;
      case "toA":
        along = 1 - ease(s.t / piece.travel);
        if (s.t >= piece.travel) next("waitA");
        break;
    }

    // Pose: slide along the track, then rotate about the dump-side rim.
    pos.copy(geo.a).lerp(geo.b, along);
    qTip.setFromAxisAngle(xAxis, geo.side * TIP_ANGLE * tip);
    q.copy(geo.qYaw).multiply(qTip);
    pivot.set(0, 0, (geo.side * W) / 2);
    // origin = pos + qYaw * (pivot + qTip * (-pivot))
    tmp.copy(pivot).negate().applyQuaternion(qTip).add(pivot).applyQuaternion(geo.qYaw);
    pos.add(tmp);
    cart.setNextKinematicTranslation(pos);
    cart.setNextKinematicRotation(q);

    function next(stage: Stage) {
      s.stage = stage;
      s.t = 0;
      if (stage === "waitA") cycle.current = 0;
      if (stage === "waitB") cycle.current = wait + piece.travel;
    }
  });

  // Track + trestle (static visuals).
  const track = useMemo(() => {
    const len = geo.a.distanceTo(geo.b) + L + 0.4;
    const mid = geo.a.clone().add(geo.b).multiplyScalar(0.5);
    const railY = geo.a.y - H - 0.16;
    const legs = Math.max(2, Math.round(len / 2.2));
    return { len, mid, railY, legs };
  }, [geo]);

  const wood = toon(PALETTE.wood);
  const dark = toon("#5b3417");
  const iron = toon("#3b3b42");

  return (
    <>
      <group position={[track.mid.x, track.railY, track.mid.z]} rotation={[0, geo.yaw, 0]}>
        {[-W * 0.3, W * 0.3].map((z) => (
          <mesh key={z} position={[0, 0, z]} material={toon(PALETTE.rail)} castShadow>
            <boxGeometry args={[track.len, 0.05, 0.05]} />
          </mesh>
        ))}
        {Array.from({ length: Math.floor(track.len / 0.45) }, (_, i) => (
          <mesh key={i} position={[-track.len / 2 + 0.22 + i * 0.45, -0.045, 0]} material={toon(PALETTE.woodDark)}>
            <boxGeometry args={[0.12, 0.05, W * 0.9]} />
          </mesh>
        ))}
        {Array.from({ length: track.legs + 1 }, (_, i) => {
          const x = -track.len / 2 + 0.3 + (i * (track.len - 0.6)) / track.legs;
          const h = track.railY - DESERT_Y;
          return [-W * 0.3, W * 0.3].map((z) => (
            <mesh key={`${i}${z}`} position={[x, -h / 2 - 0.07, z]} material={toon(PALETTE.woodDark)} castShadow>
              <boxGeometry args={[0.12, h, 0.12]} />
            </mesh>
          ));
        })}
      </group>

      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={piece.from}
        quaternion={geo.qYaw}
        friction={0.9}
        restitution={0.1}
      >
        {/* Floor */}
        <CuboidCollider args={[L / 2, 0.04, W / 2]} position={[0, -H + 0.04, 0]} />
        {/* Long sides */}
        <CuboidCollider args={[L / 2, H / 2, T / 2]} position={[0, -H / 2, W / 2 - T / 2]} />
        <CuboidCollider args={[L / 2, H / 2, T / 2]} position={[0, -H / 2, -W / 2 + T / 2]} />
        {/* Ends */}
        <CuboidCollider args={[T / 2, H / 2, W / 2]} position={[L / 2 - T / 2, -H / 2, 0]} />
        <CuboidCollider args={[T / 2, H / 2, W / 2]} position={[-L / 2 + T / 2, -H / 2, 0]} />

        <mesh position={[0, -H + 0.04, 0]} material={dark} receiveShadow>
          <boxGeometry args={[L, 0.08, W]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={`s${s}`} position={[0, -H / 2, s * (W / 2 - T / 2)]} material={wood} castShadow receiveShadow>
            <boxGeometry args={[L, H, T]} />
          </mesh>
        ))}
        {[1, -1].map((s) => (
          <mesh key={`e${s}`} position={[s * (L / 2 - T / 2), -H / 2, 0]} material={wood} castShadow>
            <boxGeometry args={[T, H, W]} />
          </mesh>
        ))}
        {/* Iron bands + rim */}
        {[-0.08, -H + 0.1].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={iron}>
            <boxGeometry args={[L + 0.02, 0.05, W + 0.02]} />
          </mesh>
        ))}
        {/* Wheels */}
        {[-L * 0.32, L * 0.32].map((x) =>
          [-W * 0.3, W * 0.3].map((z) => (
            <mesh key={`${x}${z}`} position={[x, -H - 0.1, z]} rotation={[Math.PI / 2, 0, 0]} material={iron}>
              <cylinderGeometry args={[0.13, 0.13, 0.07, 12]} />
            </mesh>
          )),
        )}
      </RigidBody>
    </>
  );
}
