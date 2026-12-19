"use client";
// Moving parts built for the Pub course's last three holes, kept general so
// other holes can use them: a dog that chases balls, a roller shutter, the
// lights dimming on the last-orders bell, and the yard of ale.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { ChaserPiece, DimPiece, ShutterPiece, TubePiece } from "../holes/types";
import { toon } from "../materials";
import { OBSTACLE_GROUPS } from "../groups";
import { gameRefs } from "../refs";
import { useKinematicTrack } from "../kinematics";
import { useGame } from "../store";
import { play } from "../sfx";

const BUMPER = { friction: 0.1, restitution: 0.6 };

// ---------------------------------------------------------------- the dog

/** Where the dog wants to be: just ahead of the nearest moving ball in its yard. */
function chaseTarget(piece: ChaserPiece, from: THREE.Vector3) {
  const [x1, z1, x2, z2] = piece.yard;
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (const [, rt] of gameRefs.balls) {
    const b = rt.body;
    if (!b || !b.isEnabled() || !rt.moving) continue;
    const p = b.translation();
    const v = b.linvel();
    if (Math.hypot(v.x, v.z) < 0.25) continue;
    if (p.x < x1 - 1 || p.x > x2 + 1 || p.z < z1 - 1 || p.z > z2 + 1 || p.y > piece.home[1] + 0.5) continue;
    const d = Math.hypot(p.x - from.x, p.z - from.z);
    if (d < bestD) {
      bestD = d;
      best = { x: p.x + v.x * 0.35, z: p.z + v.z * 0.35 };
    }
  }
  return best;
}

export function Chaser({ piece }: { piece: ChaserPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const look = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const pos = useMemo(() => new THREE.Vector3(...piece.home), [piece.home]);
  const vel = useMemo(() => new THREE.Vector3(), []);
  const yaw = useRef(Math.PI);
  const stride = useRef(0);
  const time = useRef(0);
  const cooldown = useRef(0);
  const [x1, z1, x2, z2] = piece.yard;
  const top = piece.speed ?? 2.2;
  useBeforePhysicsStep((w) => {
    const b = body.current;
    if (!b) return;
    const dt = w.timestep;
    time.current += dt;
    cooldown.current = Math.max(0, cooldown.current - dt);
    const t = chaseTarget(piece, pos);
    const goal = t ?? { x: piece.home[0], z: piece.home[2] };
    const want = new THREE.Vector3(goal.x - pos.x, 0, goal.z - pos.z);
    const d = want.length();
    const speed = t ? top : Math.min(0.9, d * 1.5);
    if (d > 0.05) want.multiplyScalar(speed / d);
    else want.set(0, 0, 0);
    // Turn and speed up like an animal, not a robot.
    vel.lerp(want, 1 - Math.exp(-dt * (t ? 3.2 : 2)));
    pos.addScaledVector(vel, dt);
    pos.x = Math.min(x2, Math.max(x1, pos.x));
    pos.z = Math.min(z2, Math.max(z1, pos.z));
    const sp = Math.hypot(vel.x, vel.z);
    if (sp > 0.15) {
      const target = Math.atan2(vel.x, vel.z);
      let dy = target - yaw.current;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw.current += dy * Math.min(1, dt * 8);
    }
    stride.current += sp * dt * 9;
    b.setNextKinematicTranslation({ x: pos.x, y: piece.home[1] + 0.2, z: pos.z });
    b.setNextKinematicRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw.current, 0)));
  });
  // The CPU can't guess where a dog will run: to its practice putts it just stands where it is.
  useKinematicTrack(body, time, () => ({ p: { x: pos.x, y: piece.home[1] + 0.2, z: pos.z } }));
  useFrame(({ clock }) => {
    const sp = Math.hypot(vel.x, vel.z);
    if (tail.current) tail.current.rotation.z = Math.sin(clock.elapsedTime * (sp > 0.2 ? 18 : 6)) * 0.5;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = Math.sin(stride.current + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * Math.min(0.7, sp * 0.4);
    });
    if (look.current) look.current.position.y = sp > 0.2 ? Math.abs(Math.sin(stride.current)) * 0.03 : 0;
  });
  /** Nose the ball off its line (a nudge sideways, not a wallop). */
  const nose = (other: { rigidBody?: RapierRigidBody }) => {
    const b = other.rigidBody;
    if (!b || !b.isDynamic() || cooldown.current > 0) return;
    cooldown.current = 0.6;
    const v = b.linvel();
    const p = b.translation();
    const away = new THREE.Vector3(p.x - pos.x, 0, p.z - pos.z).normalize();
    const turn = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.35);
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const nx = (v.x * c - v.z * s) * 0.75 + away.x * 0.9;
    const nz = (v.x * s + v.z * c) * 0.75 + away.z * 0.9;
    b.setLinvel({ x: nx, y: Math.max(0, v.y), z: nz }, true);
    useGame.getState().showToast("🐕 Woof! The dog's got it");
    play("knock", 0.5);
  };
  const fur = toon("#b07a45");
  const dark = toon("#5b3a22");
  const pale = toon("#e8d2b0");
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[pos.x, piece.home[1] + 0.2, pos.z]} {...BUMPER} onCollisionEnter={({ other }) => nose(other)}>
      <CuboidCollider args={[0.16, 0.2, 0.36]} position={[0, 0.02, 0]} collisionGroups={OBSTACLE_GROUPS} />
      <group ref={look} position={[0, -0.2, 0]}>
        {/* body */}
        <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={fur} castShadow>
          <capsuleGeometry args={[0.13, 0.42, 6, 12]} />
        </mesh>
        <mesh position={[0, 0.25, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={pale}>
          <capsuleGeometry args={[0.1, 0.3, 6, 10]} />
        </mesh>
        {/* head */}
        <group position={[0, 0.45, 0.33]}>
          <mesh material={fur} castShadow>
            <sphereGeometry args={[0.12, 14, 10]} />
          </mesh>
          <mesh position={[0, -0.03, 0.12]} material={pale}>
            <boxGeometry args={[0.1, 0.08, 0.14]} />
          </mesh>
          <mesh position={[0, 0.0, 0.2]} material={toon("#1c1410")}>
            <sphereGeometry args={[0.025, 8, 6]} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.04, 0.04, 0.1]} material={toon("#1c1410")}>
              <sphereGeometry args={[0.016, 6, 6]} />
            </mesh>
          ))}
          {[-1, 1].map((sx) => (
            <mesh key={`e${sx}`} position={[sx * 0.1, 0.02, -0.01]} rotation={[0, 0, sx * 0.3]} material={dark}>
              <boxGeometry args={[0.04, 0.15, 0.08]} />
            </mesh>
          ))}
          {/* red collar */}
          <mesh position={[0, -0.08, -0.04]} rotation={[Math.PI / 2, 0, 0]} material={toon("#c0392b")}>
            <torusGeometry args={[0.085, 0.018, 6, 14]} />
          </mesh>
        </group>
        {/* legs */}
        {[
          [-0.08, 0.17],
          [0.08, 0.17],
          [-0.08, -0.17],
          [0.08, -0.17],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0.24, z]} ref={(g) => void (legs.current[i] = g)}>
            <mesh position={[0, -0.11, 0]} material={i < 2 ? fur : dark}>
              <cylinderGeometry args={[0.032, 0.028, 0.24, 6]} />
            </mesh>
          </group>
        ))}
        {/* tail */}
        <group ref={tail} position={[0, 0.36, -0.3]}>
          <mesh position={[0, 0.06, -0.06]} rotation={[-0.8, 0, 0]} material={fur}>
            <cylinderGeometry args={[0.02, 0.03, 0.18, 6]} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}

// ---------------------------------------------------------------- roller shutter

/** How far down the shutter is at time t: 0 = up (open), 1 = all the way down. */
export function shutterDown(p: ShutterPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const shut = p.shut ?? 0.4;
  // The cycle starts open; it slides down over the first fifth of the shut
  // spell, stays down, then rolls back up over the last fifth.
  const start = 1 - shut;
  if (u < start) return 0;
  const k = (u - start) / shut;
  const e = (x: number) => x * x * (3 - 2 * x);
  if (k < 0.2) return e(k / 0.2);
  if (k > 0.8) return e((1 - k) / 0.2);
  return 1;
}

/** Seconds until the shutter next starts to come down. */
export function shutterWarning(p: ShutterPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const start = 1 - (p.shut ?? 0.4);
  return u < start ? (start - u) * p.period : Infinity;
}

export function Shutter({ piece }: { piece: ShutterPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const slats = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);
  const time = useRef(0);
  const [ax, az] = piece.from;
  const [bx, bz] = piece.to;
  const len = Math.hypot(bx - ax, bz - az);
  const yaw = Math.atan2(bz - az, bx - ax);
  const mid: [number, number, number] = [(ax + bx) / 2, piece.y, (az + bz) / 2];
  // The panel is tall enough to close the whole gap, and when it's up it
  // rolls away into the box above.
  const panel = piece.open + 0.05;
  const lift = (t: number) => piece.open * (1 - shutterDown(piece, t));
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current = gameRefs.physTime;
    body.current.setNextKinematicTranslation({ x: mid[0], y: mid[1] + lift(time.current), z: mid[2] });
  });
  useKinematicTrack(body, time, (t) => ({ p: { x: mid[0], y: mid[1] + lift(t), z: mid[2] } }));
  useFrame(({ clock }) => {
    const t = gameRefs.physTime;
    const down = shutterDown(piece, t);
    const warn = shutterWarning(piece, t);
    // Steady amber while it's up, flashing in the second before it drops, red while it's down.
    const on = down > 0.02 ? "#ff3b2e" : warn < 1.1 ? (Math.sin(clock.elapsedTime * 20) > 0 ? "#ffb020" : "#3a2a10") : "#5a3a12";
    lamp.current?.color.set(on);
    halo.current?.color.set(on);
    if (halo.current) halo.current.opacity = down > 0.02 || warn < 1.1 ? 0.35 : 0.08;
    // Slats above the opening are hidden in the box: squash what shows.
    if (slats.current) slats.current.position.y = 0;
  });
  const steel = toon("#9aa0a8");
  const slatCount = Math.max(4, Math.round(panel / 0.09));
  return (
    <group>
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[mid[0], mid[1] + piece.open, mid[2]]} rotation={[0, -yaw, 0]} {...BUMPER}>
        <CuboidCollider args={[len / 2, panel / 2, 0.05]} position={[0, panel / 2, 0]} collisionGroups={OBSTACLE_GROUPS} />
        <group ref={slats}>
          {Array.from({ length: slatCount }, (_, i) => (
            <mesh key={i} position={[0, (i + 0.5) * (panel / slatCount), 0]} material={i % 2 ? steel : toon("#b4b9c0")} castShadow>
              <boxGeometry args={[len, panel / slatCount - 0.006, 0.06]} />
            </mesh>
          ))}
          <mesh position={[0, 0.02, 0.0]} material={toon("#4a4e55")}>
            <boxGeometry args={[len + 0.02, 0.04, 0.09]} />
          </mesh>
        </group>
      </RigidBody>
      {/* The box the shutter rolls up into, and its guide rails. */}
      <group position={[mid[0], mid[1], mid[2]]} rotation={[0, -yaw, 0]}>
        <mesh position={[0, piece.open + panel + 0.12, 0]} material={toon("#6d7078")} castShadow>
          <boxGeometry args={[len + 0.2, 0.26, 0.26]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[(s * (len + 0.08)) / 2, (piece.open + panel) / 2, 0]} material={toon("#55585f")}>
            <boxGeometry args={[0.08, piece.open + panel, 0.12]} />
          </mesh>
        ))}
      </group>
      {piece.lamp && (
        <group position={piece.lamp}>
          <mesh>
            <sphereGeometry args={[0.09, 12, 8]} />
            <meshBasicMaterial ref={lamp} color="#5a3a12" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.22, 12, 8]} />
            <meshBasicMaterial ref={halo} color="#ffb020" transparent opacity={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.14, 0]} material={toon("#3a3a3a")}>
            <cylinderGeometry args={[0.05, 0.08, 0.1, 10]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// ---------------------------------------------------------------- lights dimming

/** How dark it is at time t (0 = lights up, 1 = lights down). */
export function dimAt(p: DimPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  const s = u * p.period;
  if (s > p.length) return 0;
  // Snap off, flicker, and fade back.
  const fadeIn = Math.min(1, s / 0.25);
  const fadeOut = Math.min(1, (p.length - s) / 0.6);
  return Math.min(fadeIn, fadeOut);
}

/**
 * The bell rings and the lights go down for a few seconds: a dark veil over
 * the camera, like a short fog for everyone.
 */
export function Dim({ piece }: { piece: DimPiece }) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const veil = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#05040a", transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }), []);
  const wasDark = useRef(false);
  useFrame(() => {
    const t = gameRefs.physTime;
    const k = dimAt(piece, t);
    const g = useGame.getState();
    const live = g.phase !== "menu" && g.phase !== "holeDone";
    mat.opacity = live ? k * 0.72 : 0;
    if (veil.current) veil.current.visible = mat.opacity > 0.005;
    const dark = k > 0.5;
    if (dark && !wasDark.current && live) {
      g.showToast("🔔 Last orders! Lights down...");
      play("knock", 0.4);
    }
    wasDark.current = dark;
  });
  // The camera isn't in the scene graph by default; make sure it is, so the veil draws.
  useMemo(() => {
    if (!camera.parent) scene.add(camera);
  }, [camera, scene]);
  return createPortal(
    <mesh ref={veil} position={[0, 0, -0.3]} renderOrder={999} material={mat} frustumCulled={false}>
      <planeGeometry args={[4, 4]} />
    </mesh>,
    camera,
  );
}

// ---------------------------------------------------------------- yard of ale

export function Tube({ piece }: { piece: TubePiece }) {
  const { curve, glass, ale } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      piece.points.map(([x, y, z]) => new THREE.Vector3(x, y + 0.11, z)),
      false,
      "centripetal",
    );
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#d8f0ff",
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ale = new THREE.MeshBasicMaterial({ color: "#e0a23a", transparent: true, opacity: 0.55, depthWrite: false });
    return { curve, glass, ale };
  }, [piece.points]);
  const start = piece.points[0];
  const end = piece.points[piece.points.length - 1];
  const second = piece.points[1];
  const inYaw = Math.atan2(piece.inDir[0], piece.inDir[1]);
  const outYaw = Math.atan2(piece.exitDir[0], piece.exitDir[1]);
  // A few hangers from the ceiling beam.
  const hangers = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 1; i < 6; i++) out.push(curve.getPointAt(0.15 + (i / 6) * 0.7));
    return out;
  }, [curve]);
  void second;
  return (
    <group>
      <mesh material={glass} renderOrder={2}>
        <tubeGeometry args={[curve, 160, 0.13, 14, false]} />
      </mesh>
      {/* the dregs of ale along the bottom of the glass */}
      <mesh material={ale} position={[0, -0.075, 0]}>
        <tubeGeometry args={[curve, 120, 0.05, 8, false]} />
      </mesh>
      {/* the funnel mouth, resting on the bar */}
      <group position={[start[0], start[1], start[2]]} rotation={[0, inYaw, 0]}>
        <mesh position={[0, 0.16, -0.1]} rotation={[-Math.PI / 2 + 0.35, 0, 0]} material={glass} renderOrder={2}>
          <cylinderGeometry args={[piece.mouth + 0.06, 0.14, 0.5, 20, 1, true]} />
        </mesh>
        <mesh position={[0, 0.005, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[piece.mouth - 0.02, piece.mouth + 0.06, 24]} />
          <meshBasicMaterial color="#f3e6b8" transparent opacity={0.5} />
        </mesh>
      </group>
      {/* the bulb at the far end */}
      <group position={[end[0], end[1] + 0.2, end[2]]} rotation={[0, outYaw, 0]}>
        <mesh material={glass} renderOrder={2}>
          <sphereGeometry args={[0.36, 22, 16]} />
        </mesh>
        <mesh position={[0, -0.16, 0]} material={ale}>
          <sphereGeometry args={[0.18, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
      </group>
      {/* leather straps up to the beam */}
      {hangers.map((h, i) => (
        <mesh key={i} position={[h.x, h.y + 1.2, h.z]} material={toon("#4a2e1a")}>
          <boxGeometry args={[0.04, 2.4, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- glass washer

let washerTex: THREE.Texture | null = null;
/** Stainless steel with a plastic glass rack over it, and a few suds. */
export function washerTexture() {
  if (washerTex) return washerTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#aab3bb";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#c9d6de";
  for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 128, Math.random() * 128, 18, 1);
  g.strokeStyle = "#2f5f8a";
  g.lineWidth = 5;
  for (let i = 0; i <= 128; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 128);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i);
    g.lineTo(128, i);
    g.stroke();
  }
  g.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 14; i++) {
    g.beginPath();
    g.arc(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 5, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  washerTex = t;
  return t;
}
