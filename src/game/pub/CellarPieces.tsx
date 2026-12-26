"use client";

// Moving and sticky pieces for the Pub's cellar and kitchen (holes 13-15):
// flaps on a horizontal hinge (the cellar trapdoor, the chef's cleaver, a
// bell clapper), cobwebs, slick patches, and the critters that run about.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { CobwebPiece, FlapPiece, KegPinPiece, SlickPiece } from "../holes/pubTypes";
import type { WindPiece } from "../holes/types";
import { toon } from "../materials";
import { PHYSICS_STEP } from "../constants";
import { OBSTACLE_GROUPS, SURFACE_GROUPS } from "../groups";
import { windAt } from "../ballRules";
import { RATTLE, hingeAngle as flapAngle, untilOpen } from "./rules";
import { gameRefs } from "../refs";
import { BarrelMesh } from "../Contraptions";
import { useKinematicTrack } from "../kinematics";

const LID = { friction: 0.8, restitution: 0.05 };
const HARD = { friction: 0.1, restitution: 0.85 };

/** Orientation of a flap at angle a: local z along the leaf, y its top face's normal, x along the hinge. */
function flapQuat(yaw: number, a: number, q = new THREE.Quaternion()) {
  const e = new THREE.Euler(-a, yaw, 0, "YXZ");
  return q.setFromEuler(e);
}

export function Flap({ piece }: { piece: FlapPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(0);
  const yaw = Math.atan2(piece.out[0], piece.out[1]);
  const t = piece.thickness ?? 0.06;
  const q = useMemo(() => new THREE.Quaternion(), []);
  // On the physics clock, so the CPU's practice putts and the rest check agree.
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current = gameRefs.physTime + PHYSICS_STEP;
    body.current.setNextKinematicRotation(flapQuat(yaw, flapAngle(piece, time.current), q));
  });
  useKinematicTrack(body, time, (tt) => {
    const r = flapQuat(yaw, flapAngle(piece, tt));
    return { q: { x: r.x, y: r.y, z: r.z, w: r.w } };
  });
  const lid = piece.style === "trapdoor";
  // It rattles before it goes (only to look at: the lid itself doesn't move yet).
  const shaken = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!shaken.current || !piece.toss) return;
    const left = untilOpen(piece, gameRefs.physTime);
    const k = left < RATTLE ? 1 - left / RATTLE : 0;
    shaken.current.rotation.x = -Math.abs(Math.sin(gameRefs.physTime * 38)) * 0.045 * k;
    shaken.current.rotation.z = Math.sin(gameRefs.physTime * 51) * 0.006 * k;
  });
  const leaf =
    piece.style === "trapdoor" ? (
      <TrapdoorLeaf w={piece.width} l={piece.length} t={t} />
    ) : piece.style === "cleaver" ? (
      <CleaverLeaf w={piece.width} l={piece.length} t={t} />
    ) : (
      <mesh position={[0, -t / 2, piece.length / 2]} material={toon("#8a6a45")} castShadow>
        <boxGeometry args={[piece.width, t, piece.length]} />
      </mesh>
    );
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={piece.hinge}
      quaternion={flapQuat(yaw, flapAngle(piece, 0)).toArray() as [number, number, number, number]}
      {...(lid ? LID : HARD)}
    >
      <CuboidCollider
        args={[piece.width / 2, t / 2, piece.length / 2]}
        position={[0, -t / 2, piece.length / 2]}
        collisionGroups={lid ? SURFACE_GROUPS : OBSTACLE_GROUPS}
      />
      <group ref={shaken}>{leaf}</group>
    </RigidBody>
  );
}

/** Heavy planked cellar lid with iron straps and a ring pull. */
function TrapdoorLeaf({ w, l, t }: { w: number; l: number; t: number }) {
  const n = Math.max(3, Math.round(w / 0.45));
  const board = w / n;
  const woods = ["#6f4a2a", "#7d5532", "#674326", "#76502e"];
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[-w / 2 + board * (i + 0.5), -t / 2, l / 2]} material={toon(woods[i % woods.length])} castShadow receiveShadow>
          <boxGeometry args={[board - 0.02, t, l]} />
        </mesh>
      ))}
      {[0.18, 0.82].map((f) => (
        <mesh key={f} position={[0, 0.004, l * f]} material={toon("#2e2c2a")}>
          <boxGeometry args={[w * 0.98, 0.01, 0.08]} />
        </mesh>
      ))}
      <mesh position={[0, 0.012, l * 0.9]} rotation={[Math.PI / 2, 0, 0]} material={toon("#3b3936")}>
        <torusGeometry args={[0.09, 0.018, 6, 16]} />
      </mesh>
      {/* Hinges */}
      {[-w * 0.35, w * 0.35].map((x) => (
        <mesh key={x} position={[x, 0.005, 0.12]} material={toon("#2e2c2a")}>
          <boxGeometry args={[0.14, 0.012, 0.3]} />
        </mesh>
      ))}
    </group>
  );
}

/** A giant cleaver: steel blade (the leaf) hanging off a riveted wooden handle at the hinge. */
function CleaverLeaf({ w, l, t }: { w: number; l: number; t: number }) {
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9d1d6", metalness: 0.4, roughness: 0.25 }), []);
  return (
    <group userData={{ flyThrough: true }}>
      <mesh position={[0, -t / 2, l / 2]} material={steel} castShadow>
        <boxGeometry args={[w, t, l]} />
      </mesh>
      {/* bright sharpened edge */}
      <mesh position={[0, -t / 2, l - 0.02]} material={toon("#f4f7f9")}>
        <boxGeometry args={[w + 0.012, t * 0.6, 0.06]} />
      </mesh>
      {/* hole near the spine */}
      <mesh position={[w * 0.36, -t / 2, l * 0.2]} rotation={[0, 0, Math.PI / 2]} material={toon("#1d1d1f")}>
        <cylinderGeometry args={[0.07, 0.07, t * 1.05, 16]} />
      </mesh>
      {/* handle sticking out past the hinge, along it */}
      <mesh position={[-w / 2 - 0.45, -t / 2, 0.12]} rotation={[0, 0, Math.PI / 2]} material={toon("#4a2a17")} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.9, 10]} />
      </mesh>
      {[-0.25, -0.55].map((x) => (
        <mesh key={x} position={[-w / 2 + x, -t / 2 + 0.105, 0.12]} material={toon("#d7c48a")}>
          <sphereGeometry args={[0.025, 6, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** A thick old cobweb across the way. Burnt away (hidden) while a charged ball has been through it this turn. */
export function Cobweb({ piece, index }: { piece: CobwebPiece; index: number }) {
  const group = useRef<THREE.Group>(null);
  const [hw] = piece.half;
  const h = piece.height ?? 0.5;
  const geo = useMemo(() => {
    // Radial threads plus sagging rings, in the plane across the way (local x, y).
    const pts: number[] = [];
    const cx = 0;
    const cy = h * 0.55;
    const rx = hw;
    const ry = h * 0.5;
    const spokes = 10;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      pts.push(cx, cy, 0, cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry * 1.05, 0);
    }
    for (let ring = 1; ring <= 5; ring++) {
      const f = ring / 5.2;
      for (let i = 0; i < spokes; i++) {
        const a0 = (i / spokes) * Math.PI * 2;
        const a1 = ((i + 1) / spokes) * Math.PI * 2;
        const sag = 0.82;
        const am = (a0 + a1) / 2;
        pts.push(cx + Math.cos(a0) * rx * f, cy + Math.sin(a0) * ry * f, 0, cx + Math.cos(am) * rx * f * sag, cy + Math.sin(am) * ry * f * sag, 0);
        pts.push(cx + Math.cos(am) * rx * f * sag, cy + Math.sin(am) * ry * f * sag, 0, cx + Math.cos(a1) * rx * f, cy + Math.sin(a1) * ry * f, 0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [hw, h]);
  const lineMat = useMemo(() => new THREE.LineBasicMaterial({ color: "#f2f2f2", transparent: true, opacity: 0.85 }), []);
  const fluff = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e8e8ea", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), []);
  const [, hd] = piece.half;
  useFrame(() => {
    if (group.current) group.current.visible = !gameRefs.websBurnt.has(index);
  });
  return (
    <group ref={group} position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      {/* front and back sheets of web, through the depth of the sticky patch */}
      {[-hd, 0, hd].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <lineSegments geometry={geo} material={lineMat} />
          <mesh position={[0, h * 0.55, 0]} scale={[hw, h * 0.5, 1]} material={fluff}>
            <circleGeometry args={[1, 20]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h * 0.55, 0]} scale={[hw, h * 0.5, 1]} material={fluff}>
        <circleGeometry args={[1, 20]} />
      </mesh>
    </group>
  );
}

/** An empty barrel stood on end: once it's been hit, it topples and rolls off out of the way. */
export function KegPin({ piece, index }: { piece: KegPinPiece; index: number }) {
  const place = useRef<THREE.Group>(null);
  const tip = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  /** How far through going over it is (seconds). */
  const t = useRef(0);
  const dx = piece.to[0] - piece.at[0];
  const dz = piece.to[2] - piece.at[2];
  const far = Math.hypot(dx, dz);
  const { radius: r, height: h } = piece;
  useFrame((_, dt) => {
    if (!place.current || !tip.current || !spin.current) return;
    t.current = gameRefs.websBurnt.has(index) ? t.current + dt : 0;
    const over = Math.min(1, t.current / 0.35);
    const u = Math.min(1, Math.max(0, t.current - 0.1) / (0.5 + far * 0.3));
    const roll = 1 - (1 - u) ** 2;
    // Down on its side, lying across the way it rolls.
    const lie = over * over;
    const drop = roll > 0.85 ? (roll - 0.85) / 0.15 : 0;
    place.current.position.set(piece.at[0] + dx * roll, piece.at[1] + (piece.to[1] - piece.at[1]) * drop + r * lie + Math.sin(over * Math.PI) * 0.12, piece.at[2] + dz * roll);
    tip.current.rotation.z = (lie * Math.PI) / 2;
    spin.current.position.y = (-h / 2) * lie;
    spin.current.rotation.y = -(far * roll) / r;
  });
  return (
    <group ref={place} position={piece.at} rotation={[0, Math.atan2(dx, dz), 0]}>
      <group ref={tip}>
        <group ref={spin}>
          <BarrelMesh radius={r} height={h} seed={index} />
        </group>
      </group>
    </group>
  );
}

/** A slick patch lying on the floor: a drip puddle, spilt beer or a film of oil. */
export function Slick({ piece }: { piece: SlickPiece }) {
  const look = piece.look ?? "water";
  const mat = useMemo(() => {
    const colour = look === "beer" ? "#e09a1c" : look === "oil" ? "#d8b65a" : "#6aa0c8";
    return new THREE.MeshStandardMaterial({ color: colour, transparent: true, opacity: look === "oil" ? 0.35 : look === "beer" ? 0.72 : 0.6, roughness: 0.05, metalness: 0.2, depthWrite: false });
  }, [look]);
  const [rx, rz] = piece.radii;
  return (
    <group position={[piece.at[0], piece.at[1] + 0.004, piece.at[2]]} rotation={[0, piece.rotation ?? 0, 0]}>
      {piece.rect ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={2}>
          <planeGeometry args={[rx * 2, rz * 2]} />
        </mesh>
      ) : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[rx, rz, 1]} material={mat} renderOrder={2}>
            <circleGeometry args={[1, 28]} />
          </mesh>
          {/* a couple of satellite drops */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[rx * 0.9, 0.001, -rz * 0.8]} scale={[rx * 0.22, rz * 0.22, 1]} material={mat} renderOrder={2}>
            <circleGeometry args={[1, 14]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-rx * 1.0, 0.001, rz * 0.5]} scale={[rx * 0.15, rz * 0.15, 1]} material={mat} renderOrder={2}>
            <circleGeometry args={[1, 12]} />
          </mesh>
        </>
      )}
      {/* a glint */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-rx * 0.3, 0.002, -rz * 0.25]} scale={[rx * 0.25, rz * 0.08, 1]} renderOrder={3}>
        <circleGeometry args={[1, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- critters

/** Size [length, height, width] of the movers that run about the cellar and kitchen. */
export const CRITTER_SIZE = {
  mouse: [0.42, 0.18, 0.2] as [number, number, number],
  cat: [1.3, 0.75, 0.42] as [number, number, number],
  barrel: [0.9, 0.9, 0.9] as [number, number, number],
};

/** A cellar mouse (local +x = the way it runs). Its feet patter and its tail flicks. */
export function MouseMesh({ w }: { w: number }) {
  const tail = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const fur = toon("#8d8a86");
  const pink = toon("#e9a3a8");
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (tail.current) tail.current.rotation.y = Math.sin(t * 14) * 0.5;
    if (body.current) body.current.position.y = Math.abs(Math.sin(t * 22)) * 0.012;
  });
  const s = w / CRITTER_SIZE.mouse[0];
  return (
    <group scale={s} position={[0, -0.09, 0]}>
      <group ref={body}>
        <mesh position={[0, 0.08, 0]} scale={[1.5, 0.85, 0.9]} material={fur} castShadow>
          <sphereGeometry args={[0.08, 12, 10]} />
        </mesh>
        <mesh position={[0.13, 0.085, 0]} rotation={[0, 0, -Math.PI / 2]} material={fur} castShadow>
          <coneGeometry args={[0.055, 0.12, 10]} />
        </mesh>
        <mesh position={[0.195, 0.085, 0]} material={pink}>
          <sphereGeometry args={[0.012, 6, 6]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[0.09, 0.145, sd * 0.045]} rotation={[0, 0, 0.2]} material={pink}>
              <cylinderGeometry args={[0.035, 0.035, 0.008, 12]} />
            </mesh>
            <mesh position={[0.15, 0.11, sd * 0.03]} material={toon("#111")}>
              <sphereGeometry args={[0.01, 6, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={tail} position={[-0.11, 0.05, 0]} material={pink}>
        <mesh position={[-0.085, -0.01, 0]} rotation={[0, 0, Math.PI / 2 + 0.25]} material={pink}>
          <cylinderGeometry args={[0.005, 0.01, 0.17, 5]} />
        </mesh>
        <sphereGeometry args={[0.012, 5, 5]} />
      </mesh>
    </group>
  );
}

/** The pub cat, strolling (local +x = the way it walks). */
export function CatMesh({ w }: { w: number }) {
  const legs = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const fur = toon("#d9822b");
  const stripe = toon("#a65a17");
  const white = toon("#f3ece0");
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    legs.current?.children.forEach((l, i) => (l.rotation.z = Math.sin(t * 5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.35));
    if (tail.current) tail.current.rotation.x = Math.sin(t * 1.6) * 0.35;
  });
  const s = w / CRITTER_SIZE.cat[0];
  return (
    <group scale={s} position={[0, -0.375, 0]}>
      <mesh position={[0, 0.42, 0]} scale={[1.6, 0.75, 0.75]} material={fur} castShadow>
        <sphereGeometry args={[0.25, 14, 10]} />
      </mesh>
      {[-0.15, 0, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.6, 0]} scale={[0.25, 0.1, 0.8]} material={stripe}>
          <sphereGeometry args={[0.25, 8, 6]} />
        </mesh>
      ))}
      {/* head */}
      <group position={[0.45, 0.6, 0]}>
        <mesh material={fur} castShadow>
          <sphereGeometry args={[0.17, 14, 10]} />
        </mesh>
        <mesh position={[0.12, -0.05, 0]} scale={[0.6, 0.5, 0.8]} material={white}>
          <sphereGeometry args={[0.12, 10, 8]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[0.02, 0.16, sd * 0.09]} rotation={[sd * 0.25, 0, 0]} material={fur}>
              <coneGeometry args={[0.06, 0.12, 4]} />
            </mesh>
            <mesh position={[0.14, 0.04, sd * 0.07]} scale={[0.5, 1, 1]} material={toon("#2f7a2a")}>
              <sphereGeometry args={[0.03, 8, 6]} />
            </mesh>
            <mesh position={[0.165, 0.04, sd * 0.07]} scale={[0.3, 1, 0.35]} material={toon("#111")}>
              <sphereGeometry args={[0.028, 6, 6]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0.18, -0.02, 0]} material={toon("#e58a95")}>
          <sphereGeometry args={[0.02, 6, 6]} />
        </mesh>
      </group>
      <group ref={legs}>
        {[
          [0.25, 0.1],
          [0.25, -0.1],
          [-0.25, 0.1],
          [-0.25, -0.1],
        ].map(([x, z], i) => (
          <group key={i} position={[x, 0.32, z]}>
            <mesh position={[0, -0.16, 0]} material={i < 2 ? white : fur} castShadow>
              <cylinderGeometry args={[0.045, 0.05, 0.32, 8]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={tail} position={[-0.38, 0.5, 0]}>
        <mesh position={[-0.1, 0.22, 0]} rotation={[0, 0, 0.45]} material={fur} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 0.5, 8]} />
        </mesh>
        <mesh position={[-0.2, 0.46, 0]} material={stripe}>
          <sphereGeometry args={[0.045, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * A gas ring on the hob that flares on a pulse: the flames roar out along the
 * lane (from → to) and shove a rolling ball that way. Drawn at `fans[0]`.
 */
export function GasFlare({ piece }: { piece: WindPiece }) {
  const flames = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const at = piece.fans[0];
  const dir = useMemo(() => {
    const d = new THREE.Vector3(piece.to[0] - piece.from[0], 0, piece.to[2] - piece.from[2]).normalize();
    return Math.atan2(d.x, d.z);
  }, [piece]);
  const blue = useMemo(() => new THREE.MeshBasicMaterial({ color: "#4f8dff", transparent: true, opacity: 0.85, depthWrite: false }), []);
  const orange = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb02e", transparent: true, opacity: 0.8, depthWrite: false }), []);
  const ring = 0.38;
  useFrame(({ clock }) => {
    const g = flames.current;
    if (!g) return;
    const w = windAt(piece, gameRefs.physTime);
    const k = w.gust;
    const flick = 0.85 + Math.sin(clock.elapsedTime * 31) * 0.1 + Math.sin(clock.elapsedTime * 17) * 0.05;
    g.children.forEach((f, i) => {
      const a = (i / g.children.length) * Math.PI * 2;
      // Idle: a ring of little blue tongues. Flaring: they lean over and roar out along the lane.
      const lean = k;
      const up = 0.12 * flick * (1 - k) + 0.25 * k;
      const reach = 0.1 + k * 1.3 * flick;
      f.position.set(Math.cos(a) * ring, 0.04, Math.sin(a) * ring);
      f.scale.set(1 + k * 1.5, up / 0.12 + 0.01, 1);
      f.rotation.set(0, 0, 0);
      f.rotateX(lean * 1.2);
      f.scale.z = 1;
      f.children[1].scale.setScalar(0.3 + k * 1.2);
      void reach;
    });
    if (light.current) light.current.intensity = 0.4 + k * 3.5 * flick;
  });
  return (
    <group position={at} rotation={[0, dir, 0]}>
      {/* pan support and burner crown */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#1f1f22")}>
        <ringGeometry args={[ring - 0.12, ring + 0.12, 24]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} material={toon("#2b2b2e")}>
        <cylinderGeometry args={[ring - 0.06, ring, 0.08, 20]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.1, 0]} rotation={[0, (i * Math.PI) / 4, 0]} material={toon("#141416")}>
          <boxGeometry args={[ring * 2.9, 0.05, 0.06]} />
        </mesh>
      ))}
      <group ref={flames} position={[0, 0.08, 0]}>
        {Array.from({ length: 12 }, (_, i) => (
          <group key={i}>
            <mesh position={[0, 0.06, 0]} material={blue}>
              <coneGeometry args={[0.04, 0.12, 6]} />
            </mesh>
            <mesh position={[0, 0.16, 0]} material={orange}>
              <coneGeometry args={[0.06, 0.3, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      <pointLight ref={light} position={[0, 0.5, 0.6]} color="#ffae4a" distance={4} intensity={0.4} />
    </group>
  );
}
