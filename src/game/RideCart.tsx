"use client";

import { useEffect, useMemo, useRef } from "react";

let cartIds = 0;
import * as THREE from "three";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { RideCartPiece } from "./holes/types";
import { PALETTE, toon } from "./materials";
import { gameRefs, runtime } from "./refs";
import { useKinematicTrack } from "./kinematics";
import { useMirror } from "./online/useMirror";
import { BALL_RADIUS, DESERT_Y, PHYSICS_STEP } from "./constants";
import { cartRelease, cartSize, keepEntry } from "./ballRules";
import { Barmaid, TrayMesh } from "./pub/BarPieces";
import { HideInOverview } from "./pub/Props";
/** A little tip of the cart as it lets the ball go (the ball itself is released with its own momentum). */
const TIP_ANGLE = 0.55;
const TIP_TIME = 0.8;
const HOLD_TIME = 0.5;

type Stage = "waitA" | "toB" | "tipOut" | "hold" | "tipBack" | "waitB" | "toA";

/**
 * Ride-on minecart. Shuttles between `from` and `to`. If a ball is inside
 * when it reaches `to`, the cart lets it go over its dump-side rim with the
 * same speed and direction it came in with — so a well-angled bank shot into
 * the cart carries straight on towards the cup.
 */
export default function RideCart({ piece }: { piece: RideCartPiece }) {
  // Cart dimensions (local: x along the track, z across it, origin at the top-centre / rim).
  const { L, W, H, T } = cartSize(piece);
  const tray = piece.style === "tray";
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

  const state = useRef({ stage: "waitA" as Stage, t: 0, carrying: false, released: false });
  /** Horizontal velocity of each ball as it dropped into the cart. */
  const entry = useRef(new Map<number, { x: number; z: number }>());
  // Shuttle clock (paused while tipping) so CPU practice runs can predict where the cart will be.
  const cycle = useRef(0);
  useMirror<[Stage, number, boolean, boolean, number]>(
    `cart ${piece.from}`,
    () => [state.current.stage, state.current.t, state.current.carrying, state.current.released, cycle.current],
    ([stage, t, carrying, released, at]) => {
      state.current = { stage, t, carrying, released };
      cycle.current = at;
    },
  );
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
      const over = Math.abs(tmp.x) < L / 2 + 0.05 && Math.abs(tmp.z) < W / 2 + 0.05;
      // Arriving over the rim: remember how it was travelling.
      if (over && tmp.y > -0.05 && tmp.y < 0.45) {
        const v = bb.linvel();
        if (keepEntry(entry.current.get(p), v)) entry.current.set(p, { x: v.x, z: v.z });
      } else if (!over) entry.current.delete(p);
      if (Math.abs(tmp.x) < L / 2 - T && Math.abs(tmp.z) < W / 2 - T && tmp.y < 0.02 && tmp.y > -H - 0.05) {
        insidePlayer = p;
        ball = bb;
        break;
      }
    }
    const inside = insidePlayer >= 0;
    gameRefs.cartHolding.set(id, inside && !s.released ? insidePlayer : -1);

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
        if (!s.released && inside && ball) {
          release(insidePlayer, ball);
          s.released = true;
        }
        if (s.t >= TIP_TIME) next("hold");
        break;
      case "hold":
        along = 1;
        tip = 1;
        if (s.t >= HOLD_TIME) {
          // Safety net: if the ball somehow didn't pour out, put it on the next section.
          if (inside && ball && !runtime(insidePlayer).pour) release(insidePlayer, ball);
          s.released = false;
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

    /** Let the ball go over the dump-side rim with the speed and heading it came in with. */
    function release(player: number, b: RapierRigidBody) {
      const r = cartRelease(piece, entry.current.get(player), runtime(player).radius ?? BALL_RADIUS);
      entry.current.delete(player);
      const rt = runtime(player);
      // Hop it up out of the cart and over the rim (visibly), then away.
      const from = b.translation();
      rt.pour = { t: 0, from: { x: from.x, y: from.y, z: from.z }, to: r.pos, vel: r.vel };
      rt.moving = true;
      rt.restTimer = 0;
      rt.rollTime = 0;
      gameRefs.cartHolding.set(id, -1);
    }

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
  }, [geo, L, H]);

  const wood = toon(PALETTE.wood);
  const dark = toon("#5b3417");
  const iron = toon("#3b3b42");

  if (tray)
    return (
      <>
        <HideInOverview>
          <Barmaid body={body} yaw={geo.yaw} side={geo.side} stand={piece.stand} stride={piece.stride} mid={geo.a.clone().add(geo.b).multiplyScalar(0.5)} />
        </HideInOverview>
        <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.from} quaternion={geo.qYaw} friction={0.9} restitution={0.1}>
          <CuboidCollider args={[L / 2, 0.02, W / 2]} position={[0, -H + 0.02, 0]} />
          <CuboidCollider args={[L / 2, H / 2, T / 2]} position={[0, -H / 2, W / 2 - T / 2]} />
          <CuboidCollider args={[L / 2, H / 2, T / 2]} position={[0, -H / 2, -W / 2 + T / 2]} />
          <CuboidCollider args={[T / 2, H / 2, W / 2]} position={[L / 2 - T / 2, -H / 2, 0]} />
          <CuboidCollider args={[T / 2, H / 2, W / 2]} position={[-L / 2 + T / 2, -H / 2, 0]} />
          <TrayMesh L={L} W={W} H={H} T={T} />
        </RigidBody>
      </>
    );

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
