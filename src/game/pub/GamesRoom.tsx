"use client";

// The games room's moving parts and furniture: pool and snooker tables (their
// woodwork, pockets and lamps), heavy pool balls, the regular with his cue,
// the pub dog and its sweeping tail, and the odds and ends around them.
// Chunky toon models like the rest of the game. Anything that's in the way
// of the ball has a collider; the rest is set dressing.

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { ChutePiece, CuePiece, DogPiece, PocketPiece, PoolBallPiece } from "../holes/pubTypes";
import { toon } from "../materials";
import { LOOSE_GROUPS, OBSTACLE_GROUPS } from "../groups";
import { PHYSICS_STEP } from "../constants";
import { CUE_ZONE, CUE_ZONE_AHEAD, cueAt } from "./rules";
import { gameRefs } from "../refs";
import { role } from "../online/role";
import { benchable } from "../benched";
import { useMirror } from "../online/useMirror";
import { useKinematicTrack } from "../kinematics";
import { useGame } from "../store";

type V3 = [number, number, number];

export const CLOTH = { pool: "#1f7a4a", snooker: "#18683d" };
const BRASS = "#d9a93a";

/** Cushion face colour (a shade darker than the cloth, so the edges read). */
export const CUSHION_COLOUR = "#16613a";

/**
 * A pool table cushion (the wall's visual): a cloth-covered rubber nose,
 * sloping in towards the ball, on a wall of the given size.
 */
export function CushionRail({ thickness, height, len }: { thickness: number; height: number; len: number }) {
  const geo = useMemo(() => {
    // Wedge profile across the wall (x), full height at the back, a rounded nose at ball height.
    const s = new THREE.Shape();
    const t = thickness / 2;
    const h = height / 2;
    s.moveTo(-t, -h);
    s.lineTo(t, -h);
    s.lineTo(t, h);
    s.lineTo(-t * 0.2, h);
    s.quadraticCurveTo(-t, h, -t, -h * 0.1);
    s.lineTo(-t, -h);
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -len / 2);
    return g;
  }, [thickness, height, len]);
  const geo2 = useMemo(() => {
    // Mirror image, so either face could be the playing side: the wall is symmetric in its collider,
    // so draw a nose on both faces (cheap, and right whichever way the wall was given).
    const g = geo.clone();
    g.scale(-1, 1, 1);
    return g;
  }, [geo]);
  return (
    <>
      <mesh geometry={geo} material={toon(CUSHION_COLOUR)} castShadow receiveShadow />
      <mesh geometry={geo2} material={toon(CUSHION_COLOUR)} castShadow receiveShadow />
    </>
  );
}

/** A pocket piece: only the lit ring round an open pocket (the table draws the pocket itself). */
export function Pocket({ piece }: { piece: PocketPiece }) {
  if (!piece.lit) return null;
  const [x, y, z] = piece.at;
  const r = piece.radius;
  return (
    <mesh position={[x, y + 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r * 0.96, r * 1.18, 32]} />
      <meshBasicMaterial color="#ffd86b" transparent opacity={0.85} />
    </mesh>
  );
}

/** A heavy pool ball: fixed (far too heavy to shift) and quivers when hit, or loose (snooker), nudged a little way. */
export function PoolBall({ piece }: { piece: PoolBallPiece }) {
  const [x, y, z] = piece.at;
  const r = piece.radius;
  const wobble = useRef(0);
  const mesh = useRef<THREE.Group>(null);
  const body = useRef<RapierRigidBody>(null);
  const spin = useMemo(() => new THREE.Euler((x * 3.1) % 1.2, (z * 2.3) % 6.28, (x * 1.3 + z) % 0.9), [x, z]);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    wobble.current = Math.max(0, wobble.current - dt * 3);
    const w = piece.loose ? 0 : wobble.current;
    const t = performance.now() / 1000;
    mesh.current.position.set(Math.sin(t * 40) * 0.012 * w, 0, Math.cos(t * 37) * 0.012 * w);
    // A loose ball knocked off the table is gone (potted, or on the floor): park it out of the way.
    const b = body.current;
    if (piece.loose && b && b.isEnabled() && b.translation().y < y - 1.2) {
      b.setEnabled(false);
      mesh.current.visible = false;
    }
  });
  useEffect(() => {
    if (piece.loose && body.current) benchable(body.current, [x, -70, z]);
  }, [piece.loose, x, z]);
  // (Online: a loose one ends up in the same place for everybody.)
  useMirror<number[] | null>(
    `poolball ${piece.at}`,
    () => {
      const b = body.current;
      if (!piece.loose || !b) return null;
      if (!b.isEnabled()) return [];
      const t = b.translation();
      return [t.x, t.y, t.z].map((v) => Math.round(v * 1000) / 1000);
    },
    (at) => {
      const b = body.current;
      if (!at || !b) return;
      const on = at.length > 0;
      if (mesh.current) mesh.current.visible = on;
      if (b.isEnabled() !== on) b.setEnabled(on);
      if (!on) return;
      b.setTranslation({ x: at[0], y: at[1], z: at[2] }, true);
      b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    },
  );
  const shiny = useMemo(
    () => new THREE.MeshToonMaterial({ color: piece.stripe ? "#f6f1e4" : piece.colour, gradientMap: toon("#fff").gradientMap }),
    [piece.colour, piece.stripe],
  );
  const looks = (
    <group ref={mesh}>
      <group rotation={spin}>
        <mesh material={shiny} castShadow receiveShadow>
          <sphereGeometry args={[r, 24, 16]} />
        </mesh>
        {piece.stripe && (
          <mesh material={toon(piece.colour)}>
            <sphereGeometry args={[r * 1.005, 24, 8, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.36]} />
          </mesh>
        )}
        {piece.number !== undefined && (
          <mesh position={[0, 0, r * 0.93]} material={toon("#f8f4ea")}>
            <circleGeometry args={[r * 0.36, 16]} />
          </mesh>
        )}
      </group>
      {/* a glint from the lamp */}
      <mesh position={[-r * 0.35, r * 0.62, r * 0.35]}>
        <sphereGeometry args={[r * 0.14, 8, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
    </group>
  );
  if (piece.loose)
    return (
      // Heavy (nine times a golf ball's weight), and the cloth soon stops it: a firm hit moves it a ball or two.
      <RigidBody ref={body} type="dynamic" colliders={false} position={[x, y, z]} linearDamping={1.8} angularDamping={1.2} canSleep ccd>
        <BallCollider args={[r]} density={2} friction={0.2} restitution={0.6} collisionGroups={LOOSE_GROUPS} />
        {looks}
      </RigidBody>
    );
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[x, y, z]}
      friction={0.1}
      restitution={0.55}
      onCollisionEnter={() => {
        wobble.current = 1;
      }}
    >
      <BallCollider args={[r]} collisionGroups={OBSTACLE_GROUPS} />
      {looks}
    </RigidBody>
  );
}

/**
 * The ball return inside a pool table: a smoked-plastic gutter from the
 * pocket to the window in the body's end. Inside the body you only see it
 * when the body turns see-through (a ball riding it), and the ball shows
 * through it.
 */
export function BallReturn({ piece }: { piece: ChutePiece }) {
  const geo = useMemo(() => {
    const pts = piece.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    return new THREE.TubeGeometry(curve, 64, 0.11, 10, false);
  }, [piece]);
  return (
    <mesh geometry={geo}>
      <meshToonMaterial color="#3a3f48" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} gradientMap={toon("#fff").gradientMap} />
    </mesh>
  );
}

/** A green glass lampshade hanging over a table, with its pool of light on the cloth. */
export function Lampshade({ at, cloth, length = 0, glow = 1 }: { at: V3; cloth: number; length?: number; glow?: number }) {
  const [x, y, z] = at;
  const poolTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(255,240,190,0.62)");
    g.addColorStop(0.6, "rgba(255,230,160,0.24)");
    g.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const shade = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.25, 0.9),
      new THREE.Vector2(0.45, 0.75),
      new THREE.Vector2(1.1, 0.15),
      new THREE.Vector2(1.25, 0),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);
  const drop = y - cloth;
  // Fade the shade out when the camera's up level with it (looking down on the table).
  const shadeMat = useMemo(() => new THREE.MeshToonMaterial({ color: "#1f6b3f", side: THREE.DoubleSide, transparent: true, gradientMap: toon("#fff").gradientMap }), []);
  const shadeGroup = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const k = Math.min(1, Math.max(0, (y - 1.5 - camera.position.y) / 3));
    shadeMat.opacity = 0.12 + 0.88 * k;
    shadeMat.depthWrite = k > 0.95;
    if (shadeGroup.current) shadeGroup.current.visible = !useGame.getState().overview;
  });
  return (
    <group ref={shadeGroup}>
      {/* the flex up to the ceiling */}
      <mesh position={[x, y + 4, z]} material={toon("#222")}>
        <cylinderGeometry args={[0.02, 0.02, 8, 4]} />
      </mesh>
      <group position={[x, y, z]} scale={[1 + length, 1, 1]}>
        <mesh geometry={shade} material={shadeMat} />
        <mesh position={[0, 0.9, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.12, 0.25, 0.12, 10]} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <sphereGeometry args={[0.3, 12, 8]} />
          <meshBasicMaterial color="#fff2c4" />
        </mesh>
      </group>
      <mesh position={[x, cloth + 0.015, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[(drop * 1.3 + 2) * (1 + length), drop * 1.3 + 2]} />
        <meshBasicMaterial map={poolTex} transparent opacity={glow} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

// ——— the regular and his cue ———

/** A tapered cylinder from a to b. */
function Limb({ a, b, r, r2, mat }: { a: THREE.Vector3; b: THREE.Vector3; r: number; r2?: number; mat: THREE.Material }) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 10]} />
    </mesh>
  );
}

/**
 * The regular (a giant, to a golf ball) bent over the table, lining up a long
 * pot. His elbow draws back before each strike, the tell.
 */
export function Cue({ piece }: { piece: CuePiece }) {
  const l = Math.hypot(piece.dir[0], piece.dir[1]) || 1;
  const ux = piece.dir[0] / l;
  const uz = piece.dir[1] / l;
  const [sx, sy, sz] = piece.spot;
  const cue = useRef<THREE.Group>(null);
  const forearm = useRef<THREE.Group>(null);
  const flash = useRef<THREE.MeshBasicMaterial>(null);
  const yaw = Math.atan2(ux, uz);
  // Where he stands, and the line of the cue.
  const [fx, fz] = piece.stand;
  const fy = piece.floorY;
  const shirt = toon("#4a3c5c");
  const skin = toon("#e3b08a");
  const trousers = toon("#3a3026");
  useFrame(() => {
    const { draw } = cueAt(piece, gameRefs.physTime);
    // Draw back up to 0.7 units, then punch through 0.35 past the mark.
    const off = draw >= 0 ? -0.15 - draw * 0.7 : -0.15 + -draw * 0.5;
    if (cue.current) cue.current.position.set(sx + ux * off, sy + 0.1, sz + uz * off);
    if (forearm.current) forearm.current.position.set(ux * off, 0, uz * off);
    if (flash.current) flash.current.opacity = draw > 0.6 ? 0.35 + 0.35 * Math.sin(performance.now() / 60) : draw > 0 ? 0.15 : 0;
  });
  // Body geometry in world space (he doesn't move apart from his cue arm).
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const back = (k: number) => [sx - ux * k, sz - uz * k] as const;
  const [hx, hz] = back(7.2); // back hand on the butt
  const [bx, bz] = back(1.1); // bridge hand
  const side = [-uz, ux] as const; // to his left (looking along the cue)
  const hip = v(fx, fy + 7.2, fz);
  const shoulder = v(bx - ux * 3.4, sy + 2.9, bz - uz * 3.4);
  const head = shoulder.clone().add(v(ux * 1.6, 1.3, uz * 1.6));
  const lShoulder = shoulder.clone().add(v(side[0] * 1.3, 0, side[1] * 1.3));
  const rShoulder = shoulder.clone().add(v(-side[0] * 1.3, 0, -side[1] * 1.3));
  const elbow = v(hx - side[0] * 1.3 + ux * 1.6, sy + 3.6, hz - side[1] * 1.3 + uz * 1.6);
  const hand = v(hx, sy + 0.95, hz);
  // The bridge hand's frame: f along the cue, l to the side his bridge arm is on, h up off the cloth.
  const H = (f: number, l: number, h: number) => v(bx + ux * f + side[0] * l, sy + h, bz + uz * f + side[1] * l);
  const handQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, yaw, 0, "YXZ"));
  return (
    // (He turns see-through while he's between you and where you're aiming, but never his cue: that's what to watch.)
    <group userData={{ fadeAhead: true }}>
      {/* legs, standing on the pub floor */}
      <Limb a={v(fx + side[0] * 0.55, fy, fz + side[1] * 0.55)} b={hip.clone().add(v(side[0] * 0.5, 0, side[1] * 0.5))} r={0.55} r2={0.65} mat={trousers} />
      <Limb a={v(fx - side[0] * 0.55, fy, fz - side[1] * 0.55)} b={hip.clone().add(v(-side[0] * 0.5, 0, -side[1] * 0.5))} r={0.55} r2={0.65} mat={trousers} />
      {[1, -1].map((k) => (
        <mesh key={k} position={[fx + side[0] * 0.55 * k + ux * 0.35, fy + 0.18, fz + side[1] * 0.55 * k + uz * 0.35]} rotation={[0, yaw, 0]} material={toon("#1d1510")}>
          <boxGeometry args={[0.9, 0.5, 1.9]} />
        </mesh>
      ))}
      {/* torso, bent over the table */}
      <Limb a={hip} b={shoulder} r={1.5} r2={1.8} mat={shirt} />
      <mesh position={hip} material={trousers}>
        <sphereGeometry args={[1.5, 12, 8]} />
      </mesh>
      <mesh position={shoulder} material={shirt}>
        <sphereGeometry args={[1.8, 12, 8]} />
      </mesh>
      {/* head, chin down the cue */}
      <mesh position={head} material={skin} castShadow>
        <sphereGeometry args={[1.25, 14, 10]} />
      </mesh>
      <mesh position={head.clone().add(v(0, 0.6, 0))} material={toon("#6b6b6b")}>
        <sphereGeometry args={[1.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
      </mesh>
      <mesh position={head.clone().add(v(ux * 1.15, -0.15, uz * 1.15))} material={toon("#c98a6a")}>
        <sphereGeometry args={[0.28, 8, 6]} />
      </mesh>
      {/* bridge arm and hand: an open bridge, palm and spread fingers flat on the cloth, thumb cocked up so the cue runs in the V by the knuckle */}
      <Limb a={lShoulder} b={H(-0.85, 0.45, 0.32)} r={0.5} r2={0.55} mat={shirt} />
      <Limb a={H(-0.95, 0.45, 0.34)} b={H(-0.45, 0.4, 0.2)} r={0.24} r2={0.28} mat={skin} />
      <mesh position={H(-0.32, 0.38, 0.15)} quaternion={handQ} scale={[0.4, 0.13, 0.46]} material={skin} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      {[
        [0.06, 0.1, 0.2, 0.66, 0.02, 0.05],
        [0.08, 0.32, 0.12, 0.72, 0.36, 0.05],
        [0.04, 0.52, 0.11, 0.64, 0.66, 0.05],
        [-0.04, 0.68, 0.1, 0.46, 0.9, 0.05],
      ].map(([f0, l0, h0, f1, l1, h1], i) => (
        <group key={i}>
          <Limb a={H(f0, l0, h0)} b={H(f1, l1, h1)} r={0.075} r2={0.065} mat={skin} />
          <mesh position={H(f1, l1, h1)} material={skin}>
            <sphereGeometry args={[0.065, 8, 6]} />
          </mesh>
          <mesh position={H(f0, l0, h0)} material={skin}>
            <sphereGeometry args={[0.085, 8, 6]} />
          </mesh>
        </group>
      ))}
      <Limb a={H(-0.3, 0.12, 0.13)} b={H(0.04, -0.09, 0.2)} r={0.085} r2={0.075} mat={skin} />
      <mesh position={H(0.04, -0.09, 0.2)} material={skin}>
        <sphereGeometry args={[0.075, 8, 6]} />
      </mesh>
      {/* cue arm: upper arm fixed, forearm slides with the cue */}
      <Limb a={rShoulder} b={elbow} r={0.5} r2={0.55} mat={shirt} />
      <group ref={forearm}>
        <Limb a={elbow} b={hand} r={0.4} r2={0.45} mat={skin} />
        <mesh position={hand} material={skin}>
          <sphereGeometry args={[0.5, 10, 8]} />
        </mesh>
      </group>
      {/* the cue itself: tip at the group's origin, butt back along the line */}
      <group ref={cue} position={[sx, sy + 0.1, sz]} rotation={[0, yaw, 0]} userData={{ noFade: true }}>
        <group rotation={[Math.atan2(0.85, 7.6), 0, 0]}>
          <SnookerCue />
        </group>
      </group>
      {/* chalk mark on the cloth (where he'll strike a ball), glowing as he's about to */}
      <mesh position={[sx + ux * CUE_ZONE_AHEAD, sy + 0.006, sz + uz * CUE_ZONE_AHEAD]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[CUE_ZONE, 28]} />
        <meshBasicMaterial color="#9fd0ff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh position={[sx + ux * CUE_ZONE_AHEAD, sy + 0.008, sz + uz * CUE_ZONE_AHEAD]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[CUE_ZONE - 0.05, CUE_ZONE + 0.04, 32]} />
        <meshBasicMaterial ref={flash} color="#ffffff" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The ash and ebony of a snooker cue's butt: light ash, with four ebony points spliced in towards the tip. */
function spliceTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e6cc94";
  ctx.fillRect(0, 0, 256, 512);
  // A little grain in the ash.
  ctx.strokeStyle = "rgba(150,110,60,0.25)";
  for (let i = 0; i < 40; i++) {
    const x = (i * 53) % 256;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 6, 512);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a0f0a";
  // The canvas's top is the tip end: points reach up from the solid ebony butt.
  ctx.fillRect(0, 330, 256, 182);
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(k * 64, 335);
    ctx.lineTo(k * 64 + 32, 70);
    ctx.lineTo(k * 64 + 64, 335);
    ctx.fill();
  }
  ctx.fillStyle = "#c9a227";
  ctx.fillRect(0, 470, 256, 8);
  return new THREE.CanvasTexture(c);
}

/** A one-piece snooker cue, tip at the origin, pointing along +z: blue-chalked leather tip, brass ferrule, tapered ash shaft, spliced ebony butt. */
function SnookerCue() {
  const splice = useMemo(() => {
    const m = new THREE.MeshToonMaterial({ map: spliceTexture(), gradientMap: toon("#fff").gradientMap });
    return m;
  }, []);
  // (Cylinders lie along z with their top towards the tip.)
  const along = (z: number, len: number) => ({ position: [0, 0, z - len / 2] as V3, rotation: [Math.PI / 2, 0, 0] as V3 });
  return (
    <group>
      <mesh {...along(0, 0.06)} material={toon("#2a6fd6")}>
        <cylinderGeometry args={[0.044, 0.046, 0.06, 12]} />
      </mesh>
      <mesh {...along(-0.06, 0.12)} material={toon("#d8c27a")}>
        <cylinderGeometry args={[0.047, 0.048, 0.12, 12]} />
      </mesh>
      <mesh {...along(-0.18, 4.6)} material={toon("#ecd6a2")} castShadow>
        <cylinderGeometry args={[0.048, 0.085, 4.6, 12]} />
      </mesh>
      <mesh {...along(-4.78, 3.2)} material={splice} castShadow>
        <cylinderGeometry args={[0.085, 0.12, 3.2, 16]} />
      </mesh>
      <mesh {...along(-7.98, 0.08)} material={toon("#111")}>
        <cylinderGeometry args={[0.12, 0.11, 0.08, 14]} />
      </mesh>
    </group>
  );
}

// ——— the pub dog ———

/** The pub dog, lying down, its tail sweeping across the floor. */
export function Dog({ piece }: { piece: DogPiece }) {
  const s = piece.scale ?? 1;
  const [x, y, z] = piece.at;
  const tail = useRef<RapierRigidBody>(null);
  const time = useRef(0);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  // Rump: behind the body (the nose points along `facing`).
  const fx = -Math.sin(piece.facing);
  const fz = -Math.cos(piece.facing);
  const rump: V3 = [x - fx * 2.4 * s, y, z - fz * 2.4 * s];
  const angleAt = (t: number) => {
    const u = t / piece.period + (piece.phase ?? 0);
    return piece.facing + (piece.tailBase ?? Math.PI) + piece.sweep * Math.sin(u * Math.PI * 2);
  };
  useBeforePhysicsStep(() => {
    if (!tail.current) return;
    time.current = role.on ? gameRefs.physTime : time.current + PHYSICS_STEP;
    e.set(0, angleAt(time.current), 0);
    q.setFromEuler(e);
    tail.current.setNextKinematicRotation(q);
  });
  useKinematicTrack(tail, time, (t) => {
    const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angleAt(t), 0));
    return { q: { x: r.x, y: r.y, z: r.z, w: r.w } };
  });
  const coat = toon("#c89a62");
  const dark = toon("#8a5f35");
  const holed = useGame((g) => g.balls[g.current]?.holed);
  const blink = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const up = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!blink.current) return;
    // Breathing.
    blink.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.4) * 0.03;
    // One ear on the game: the head comes up as a ball rolls by, and goes back down with a sigh.
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball : null;
    const p = b?.translation();
    const v = b?.linvel();
    const near = p && v && Math.hypot(v.x, v.z) > 0.4 && Math.abs(p.y - y) < 1 && Math.hypot(p.x - x, p.z - z) < 4.5 * Math.max(1, s * 1.4);
    up.current += ((near ? 1 : 0) - up.current) * Math.min(1, dt * (near ? 6 : 1.5));
    if (head.current) {
      head.current.position.y = (0.85 + up.current * 0.55) * s;
      head.current.rotation.x = up.current * 0.25;
    }
  });
  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={[x, y, z]} rotation={[0, piece.facing, 0]} friction={0.2} restitution={0.4}>
        <CuboidCollider args={[1.0 * s, 0.7 * s, 2.6 * s]} position={[0, 0.7 * s, 0]} collisionGroups={OBSTACLE_GROUPS} />
        <CylinderCollider args={[0.6 * s, 0.9 * s]} position={[0, 0.6 * s, -3.0 * s]} collisionGroups={OBSTACLE_GROUPS} />
        <group ref={blink}>
          {/* body */}
          <mesh position={[0, 0.85 * s, 0]} scale={[1.15 * s, 0.85 * s, 2.7 * s]} material={coat} castShadow receiveShadow>
            <sphereGeometry args={[1, 18, 12]} />
          </mesh>
          {/* paws out in front */}
          {[-0.55, 0.55].map((k) => (
            <mesh key={k} position={[k * s, 0.25 * s, -2.6 * s]} scale={[0.35 * s, 0.25 * s, 1.0 * s]} material={coat} castShadow>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
          {/* back legs tucked */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.95 * s, 0.5 * s, 1.4 * s]} scale={[0.4 * s, 0.5 * s, 0.9 * s]} material={coat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
          {/* head resting on the paws */}
          <group ref={head} position={[0, 0.85 * s, -3.0 * s]}>
            <mesh scale={[0.8 * s, 0.7 * s, 0.9 * s]} material={coat} castShadow>
              <sphereGeometry args={[1, 14, 10]} />
            </mesh>
            <mesh position={[0, -0.15 * s, -0.85 * s]} scale={[0.45 * s, 0.38 * s, 0.6 * s]} material={coat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.05 * s, -1.42 * s]} material={toon("#1a1010")}>
              <sphereGeometry args={[0.14 * s, 8, 6]} />
            </mesh>
            {[-1, 1].map((k) => (
              <group key={k}>
                {/* floppy ears */}
                <mesh position={[k * 0.72 * s, -0.1 * s, 0.1 * s]} rotation={[0, 0, k * 0.4]} scale={[0.18 * s, 0.6 * s, 0.4 * s]} material={dark}>
                  <sphereGeometry args={[1, 8, 6]} />
                </mesh>
                {/* eyes: shut (a line), open (a dot) once you've holed out */}
                {holed ? (
                  <mesh position={[k * 0.32 * s, 0.22 * s, -0.72 * s]} material={toon("#120a06")}>
                    <sphereGeometry args={[0.1 * s, 8, 6]} />
                  </mesh>
                ) : (
                  <mesh position={[k * 0.32 * s, 0.22 * s, -0.74 * s]} rotation={[0, 0, 0]} material={toon("#4a2e18")}>
                    <boxGeometry args={[0.24 * s, 0.035 * s, 0.05 * s]} />
                  </mesh>
                )}
              </group>
            ))}
          </group>
          {/* collar */}
          <mesh position={[0, 0.95 * s, -2.25 * s]} rotation={[Math.PI / 2 - 0.3, 0, 0]} material={toon("#b0262a")}>
            <torusGeometry args={[0.72 * s, 0.09 * s, 6, 16]} />
          </mesh>
          <mesh position={[0, 0.35 * s, -2.55 * s]} material={toon("#e6c040")}>
            <sphereGeometry args={[0.13 * s, 8, 6]} />
          </mesh>
        </group>
      </RigidBody>
      {/* the tail: a kinematic sweeper along the floor */}
      <RigidBody ref={tail} type="kinematicPosition" colliders={false} position={rump} rotation={[0, angleAt(0), 0]} friction={0.1} restitution={0.85}>
        <CuboidCollider args={[0.14 * s, 0.16 * s, piece.tail / 2]} position={[0, 0.16 * s, -piece.tail / 2]} collisionGroups={OBSTACLE_GROUPS} />
        <mesh position={[0, 0.2 * s, -piece.tail / 2]} rotation={[Math.PI / 2, 0, 0]} material={coat} castShadow>
          <cylinderGeometry args={[0.2 * s, 0.09 * s, piece.tail, 10]} />
        </mesh>
        <mesh position={[0, 0.2 * s, -piece.tail]} material={toon("#f0e0c0")}>
          <sphereGeometry args={[0.13 * s, 8, 6]} />
        </mesh>
      </RigidBody>
    </group>
  );
}
