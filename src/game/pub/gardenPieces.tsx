"use client";
// Moving parts built for the Pub course's last three holes, kept general so
// other holes can use them: a dog that chases balls, a roller shutter, the
// lights dimming on the last-orders bell, and the yard of ale.
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { ChaserPiece, DimPiece, ShutterPiece, TubePiece } from "../holes/pubTypes";
import { ShowcaseContext } from "../showcase";
import { toon } from "../materials";
import { OBSTACLE_GROUPS } from "../groups";
import { gameRefs } from "../refs";
import { useKinematicTrack } from "../kinematics";
import { play, watching } from "../online/role";
import { useMirror } from "../online/useMirror";
import { useGame } from "../store";
import { dimAt, shutterDown, shutterWarning } from "./clock";
import { BALL_RADIUS } from "../constants";
import { BULB_R, BULB_UP, GLASS_R, glassPath } from "./glass";
import { landRise } from "../holes/contours";
import { chaserAt, noseBall, stepChaser, type ChaserState, type Chased } from "./chaser";

const BUMPER = { friction: 0.1, restitution: 0.6 };

// ---------------------------------------------------------------- the dog

/** The pub dog is a big lad next to a golf ball. */
const DOG_SCALE = 2.6;
const DOG_LIFT = 0.5;

export function Chaser({ piece }: { piece: ChaserPiece }) {
  const showcase = useContext(ShowcaseContext);
  const body = useRef<RapierRigidBody>(null);
  const look = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const dog = useMemo<ChaserState>(() => chaserAt(piece), [piece]);
  const stride = useRef(0);
  const { pos, vel } = dog;
  useBeforePhysicsStep((w) => {
    const b = body.current;
    if (!b) return;
    const dt = w.timestep;
    const balls: Chased[] = [];
    for (const [, rt] of gameRefs.balls) {
      const o = rt.body;
      if (o && o.isEnabled() && rt.moving) balls.push({ p: o.translation(), v: o.linvel() });
    }
    stepChaser(piece, dog, balls, dt);
    if (!watching(useGame.getState()))
      for (const [, rt] of gameRefs.balls) {
        if (!rt.body || !rt.body.isEnabled() || !rt.moving || !noseBall(piece, dog, rt.body, rt, rt.radius)) continue;
        useGame.getState().showToast("Woof! The dog's got it");
        play("knock", 0.5);
      }
    stride.current += (Math.hypot(vel.x, vel.z) * dt * 9) / DOG_SCALE;
    b.setNextKinematicTranslation({ x: pos.x, y: piece.home[1] + landRise(piece.land, pos.x, pos.z) + DOG_LIFT, z: pos.z });
    b.setNextKinematicRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dog.yaw, 0)));
  });
  useMirror<ChaserState>(
    `chaser ${piece.home}`,
    () => dog,
    (d) => {
      const { pos: p, vel: v, ...rest } = d;
      Object.assign(pos, p);
      Object.assign(vel, v);
      Object.assign(dog, rest);
    },
  );
  // The CPU's practice putts run their own copy of him, from where he is now (see ai/planner.ts).
  useEffect(() => {
    if (showcase) return;
    gameRefs.chaser = dog;
    return () => {
      if (gameRefs.chaser === dog) gameRefs.chaser = undefined;
    };
  }, [dog, showcase]);
  useFrame(({ clock }) => {
    const sp = Math.hypot(vel.x, vel.z);
    if (tail.current) tail.current.rotation.z = Math.sin(clock.elapsedTime * (sp > 0.2 ? 18 : 6)) * 0.5;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = Math.sin(stride.current + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * Math.min(0.7, sp * 0.4);
    });
    if (look.current) look.current.position.y = -DOG_LIFT + (sp > 0.2 ? Math.abs(Math.sin(stride.current)) * 0.06 : 0);
  });
  const fur = toon("#b07a45");
  const dark = toon("#5b3a22");
  const pale = toon("#e8d2b0");
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[pos.x, piece.home[1] + landRise(piece.land, pos.x, pos.z) + DOG_LIFT, pos.z]}>
      <group ref={look} position={[0, -DOG_LIFT, 0]} scale={DOG_SCALE}>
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

/**
 * The bell rings and the lights go down for a few seconds: a dark veil over
 * the camera, like a short fog for everyone.
 */
export function Dim({ piece }: { piece: DimPiece }) {
  const showcase = useContext(ShowcaseContext);
  return showcase ? null : <DimVeil piece={piece} />;
}

function DimVeil({ piece }: { piece: DimPiece }) {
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
      g.showToast("Last orders! Lights down...");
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

/** How wide the way out of the bulb is (radians, from its middle). */
const BULB_HOLE = 0.5;

export function Tube({ piece }: { piece: TubePiece }) {
  const { curve, glass, ale } = useMemo(() => {
    // (The very line the ball rolls along: see glass.ts.)
    const curve = glassPath(piece, BALL_RADIUS).pipe;
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#ffe6b8",
      transparent: true,
      opacity: 0.3,
      roughness: 0.05,
      metalness: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ale = new THREE.MeshBasicMaterial({ color: "#f0a020", transparent: true, opacity: 0.4, depthWrite: false });
    return { curve, glass, ale };
  }, [piece]);
  const start = piece.points[0];
  const end = piece.points[piece.points.length - 1];
  const inYaw = Math.atan2(piece.inDir[0], piece.inDir[1]);
  const outYaw = Math.atan2(piece.exitDir[0], piece.exitDir[1]);
  // A few hangers from the ceiling beam.
  const hangers = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 1; i < 6; i++) out.push(curve.getPointAt(0.15 + (i / 6) * 0.7));
    return out;
  }, [curve]);
  return (
    <group>
      <mesh material={glass} renderOrder={2}>
        <tubeGeometry args={[curve, 160, GLASS_R, 14, false]} />
      </mesh>
      {/* the dregs of ale along the bottom of the glass (thin enough to see the ball through) */}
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
      <group position={[end[0], end[1] + BULB_UP, end[2]]} rotation={[0, outYaw, 0]}>
        {/* (open low down at the front, where the ball comes out) */}
        <group rotation={[Math.PI / 2 + 0.3, 0, 0]}>
          <mesh material={glass} renderOrder={2}>
            <sphereGeometry args={[BULB_R, 24, 18, 0, Math.PI * 2, BULB_HOLE, Math.PI - BULB_HOLE]} />
          </mesh>
          <mesh position={[0, BULB_R * Math.cos(BULB_HOLE), 0]} rotation={[Math.PI / 2, 0, 0]} material={glass} renderOrder={2}>
            <torusGeometry args={[BULB_R * Math.sin(BULB_HOLE), 0.018, 8, 24]} />
          </mesh>
        </group>
        <mesh position={[0, -0.16, 0]} material={ale}>
          <sphereGeometry args={[0.18, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
      </group>
      {/* leather straps up to the beam */}
      {hangers.map((h, i) => (
        <mesh key={i} position={[h.x, h.y + GLASS_R + 1.2, h.z]} material={toon("#4a2e1a")}>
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

// ---------------------------------------------------------------- movers' looks

/**
 * The landlord, mopping up after last orders (a mover's mesh: local +x is the
 * way he's walking, origin at his middle). His mop swishes side to side.
 */
export function Landlord({ h }: { h: number }) {
  const mop = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (mop.current) mop.current.rotation.x = Math.sin(t * 4) * 0.45;
    if (arm.current) arm.current.rotation.x = Math.sin(t * 4) * 0.25;
  });
  const s = h / 1.9;
  const shirt = toon("#e9e2d0");
  const apron = toon("#2f3b2a");
  const skin = toon("#e0ab8c");
  return (
    <group position={[0, -h / 2, 0]} scale={s} rotation={[0, Math.PI / 2, 0]}>
      {/* legs */}
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 0.38, 0]} material={toon("#2c2a30")} castShadow>
          <cylinderGeometry args={[0.08, 0.07, 0.76, 8]} />
        </mesh>
      ))}
      {/* belly, shirt and apron */}
      <mesh position={[0, 1.05, 0]} material={shirt} castShadow>
        <capsuleGeometry args={[0.27, 0.42, 4, 12]} />
      </mesh>
      <mesh position={[0, 0.95, 0.2]} scale={[1, 1, 0.4]} material={apron}>
        <cylinderGeometry args={[0.25, 0.28, 0.62, 12, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>
      {/* waistcoat stripe and bow tie */}
      <mesh position={[0, 1.42, 0.2]} material={toon("#6e1f1a")}>
        <boxGeometry args={[0.14, 0.06, 0.06]} />
      </mesh>
      {/* head, bald with a ring of grey hair and a big moustache */}
      <mesh position={[0, 1.64, 0]} material={skin} castShadow>
        <sphereGeometry args={[0.17, 14, 10]} />
      </mesh>
      <mesh position={[0, 1.6, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={toon("#b9b4ac")}>
        <torusGeometry args={[0.16, 0.035, 6, 16]} />
      </mesh>
      <mesh position={[0, 1.58, 0.16]} rotation={[0, 0, Math.PI / 2]} material={toon("#d8d2c8")}>
        <capsuleGeometry args={[0.03, 0.16, 4, 6]} />
      </mesh>
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 1.68, 0.15]} material={toon("#1c1410")}>
          <sphereGeometry args={[0.018, 6, 6]} />
        </mesh>
      ))}
      {/* arms on the mop handle */}
      <group ref={arm} position={[0, 1.32, 0.08]}>
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} position={[x * 0.9, -0.16, 0.18]} rotation={[-0.9, 0, -x]} material={shirt} castShadow>
            <capsuleGeometry args={[0.055, 0.34, 4, 6]} />
          </mesh>
        ))}
      </group>
      {/* the mop */}
      <group ref={mop} position={[0, 1.15, 0.38]}>
        <mesh position={[0, -0.5, 0.12]} rotation={[0.24, 0, 0]} material={toon("#9a7148")}>
          <cylinderGeometry args={[0.022, 0.022, 1.2, 6]} />
        </mesh>
        <mesh position={[0, -1.1, 0.27]} material={toon("#d9d2bd")} castShadow>
          <cylinderGeometry args={[0.08, 0.2, 0.14, 10]} />
        </mesh>
      </group>
      {/* a bucket on wheels he pushes along */}
      <group position={[0.42, 0, 0.3]}>
        <mesh position={[0, 0.16, 0]} material={toon("#d8b23a")} castShadow>
          <cylinderGeometry args={[0.16, 0.13, 0.28, 12]} />
        </mesh>
        <mesh position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#8a7a52")}>
          <circleGeometry args={[0.14, 12]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * The barmaid sweeping up on the last hole (a mover's mesh like the landlord's:
 * `w` long the way she's walking), pushing a broom in front of her in short strokes.
 */
export function Sweeper({ w, h }: { w: number; h: number }) {
  const broom = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (broom.current) broom.current.position.z = w / 2 - 0.14 + Math.sin(clock.elapsedTime * 5) * 0.06;
  });
  const s = h / 1.9;
  const blouse = toon("#b8423a");
  const apron = toon("#f1e8d6");
  const skin = toon("#c98e6c");
  const hair = toon("#3a2015");
  return (
    <group position={[0, -h / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
      <group position={[0, 0, -w / 2 + 0.28]} scale={s}>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0.3, 0]} material={toon("#2c2a30")} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.6, 8]} />
          </mesh>
        ))}
        {/* skirt, blouse and apron */}
        <mesh position={[0, 0.72, 0]} material={toon("#2f3a52")} castShadow>
          <cylinderGeometry args={[0.19, 0.29, 0.5, 14]} />
        </mesh>
        <mesh position={[0, 1.15, 0]} material={blouse} castShadow>
          <capsuleGeometry args={[0.19, 0.32, 4, 12]} />
        </mesh>
        <mesh position={[0, 0.82, 0.13]} scale={[1, 1, 0.65]} material={apron}>
          <cylinderGeometry args={[0.2, 0.25, 0.66, 12, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
        {/* head, with her hair up */}
        <mesh position={[0, 1.6, 0]} material={skin} castShadow>
          <sphereGeometry args={[0.16, 14, 10]} />
        </mesh>
        <mesh position={[0, 1.65, -0.035]} material={hair} castShadow>
          <sphereGeometry args={[0.165, 14, 10]} />
        </mesh>
        <mesh position={[0, 1.82, -0.08]} material={hair}>
          <sphereGeometry args={[0.08, 10, 8]} />
        </mesh>
        {[-0.055, 0.055].map((x) => (
          <mesh key={x} position={[x, 1.61, 0.148]} material={toon("#1c1410")}>
            <sphereGeometry args={[0.018, 6, 6]} />
          </mesh>
        ))}
        {/* arms out to the broom handle */}
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x * 0.75, 1.13, 0.22]} rotation={[-1.05, 0, -x * 1.6]} material={blouse} castShadow>
            <capsuleGeometry args={[0.05, 0.34, 4, 6]} />
          </mesh>
        ))}
      </group>
      {/* the broom: a long handle down to a wide head on the floor */}
      <group ref={broom} position={[0, 0, w / 2 - 0.14]}>
        <mesh position={[0, 0.65, -0.24]} rotation={[-0.42, 0, 0]} material={toon("#c8a070")} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 1.25, 6]} />
        </mesh>
        <mesh position={[0, 0.17, 0]} material={toon("#8a4a24")} castShadow>
          <boxGeometry args={[0.56, 0.07, 0.13]} />
        </mesh>
        <mesh position={[0, 0.07, 0.01]} material={toon("#d9b45a")} castShadow>
          <boxGeometry args={[0.54, 0.14, 0.16]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * The last-orders bell and its clapper: a brass ball on a rod that runs up
 * inside the bell to its pivot. The bell tips with the rod, so the two read as
 * one thing swinging across the bar. (What it hangs from is in the dressing.)
 */
export function Clapper({ h, pivot }: { h: number; pivot: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  const rod = useRef<THREE.Mesh>(null);
  const bell = useRef<THREE.Group>(null);
  const local = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  // The bell's outline from its flared lip up to its crown, the pivot at 0.
  const shape = useMemo(() => [[0.36, -0.56], [0.33, -0.5], [0.26, -0.4], [0.22, -0.26], [0.2, -0.14], [0.13, -0.04], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), []);
  const brass = toon("#d8a93a");
  const metal = useMemo(() => {
    const m = toon("#e0b040").clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  useFrame(() => {
    if (!g.current || !rod.current || !bell.current) return;
    g.current.worldToLocal(local.set(...pivot));
    rod.current.position.copy(local).multiplyScalar(0.5);
    rod.current.scale.set(1, local.length(), 1);
    rod.current.quaternion.setFromUnitVectors(up, dir.copy(local).normalize());
    bell.current.position.copy(local);
    bell.current.quaternion.copy(rod.current.quaternion);
  });
  return (
    <group ref={g}>
      <mesh material={brass} castShadow>
        <sphereGeometry args={[h * 0.3, 14, 10]} />
      </mesh>
      <mesh ref={rod} material={toon("#4a3a22")}>
        <cylinderGeometry args={[0.025, 0.025, 1, 6]} />
      </mesh>
      <group ref={bell}>
        <mesh material={metal} castShadow>
          <latheGeometry args={[shape, 20]} />
        </mesh>
        <mesh position={[0, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#a87820")}>
          <torusGeometry args={[0.36, 0.025, 6, 20]} />
        </mesh>
      </group>
    </group>
  );
}
