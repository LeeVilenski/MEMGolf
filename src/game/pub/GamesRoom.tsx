"use client";

// The games room's moving parts and furniture: pool and snooker tables (their
// woodwork, pockets and lamps), heavy pool balls, the regular with his cue,
// the pub dog and its sweeping tail, and the odds and ends around them.
// Chunky toon models like the rest of the game. Anything that's in the way
// of the ball has a collider; the rest is set dressing.

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { CuePiece, DogPiece, PocketPiece, PoolBallPiece, TablePiece } from "../holes/pubTypes";
import { toon } from "../materials";
import { OBSTACLE_GROUPS } from "../groups";
import { PHYSICS_STEP } from "../constants";
import { cueAt } from "./rules";
import { gameRefs } from "../refs";
import { useKinematicTrack } from "../kinematics";
import { useGame } from "../store";

type V3 = [number, number, number];

export const CLOTH = { pool: "#1f7a4a", snooker: "#18683d" };
const MAHOGANY = "#5a2a17";
const MAHOGANY_DARK = "#3e1c0f";
const BRASS = "#d9a93a";
const LEATHER = "#2a1810";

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

/** A pocket: dark mouth, a leather drop and the net hanging under the table. */
export function Pocket({ piece }: { piece: PocketPiece }) {
  const [x, y, z] = piece.at;
  const r = piece.radius;
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, -0.16, 0]} material={toon("#050505")}>
        <cylinderGeometry args={[r, r * 0.9, 0.32, 24, 1, true]} />
      </mesh>
      <mesh position={[0, -0.3, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#0a0a0a")}>
        <circleGeometry args={[r * 0.9, 24]} />
      </mesh>
      {/* the leather pocket hanging below */}
      <mesh position={[0, -0.55, 0]} material={toon(LEATHER)}>
        <sphereGeometry args={[r * 1.1, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      {piece.lit && (
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r * 0.96, r * 1.18, 32]} />
          <meshBasicMaterial color="#ffd86b" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
}

/** A heavy pool ball: fixed (far too heavy to shift), but it quivers when the golf ball hits it. */
export function PoolBall({ piece }: { piece: PoolBallPiece }) {
  const [x, y, z] = piece.at;
  const r = piece.radius;
  const wobble = useRef(0);
  const mesh = useRef<THREE.Group>(null);
  const spin = useMemo(() => new THREE.Euler((x * 3.1) % 1.2, (z * 2.3) % 6.28, (x * 1.3 + z) % 0.9), [x, z]);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    wobble.current = Math.max(0, wobble.current - dt * 3);
    const w = wobble.current;
    const t = performance.now() / 1000;
    mesh.current.position.set(Math.sin(t * 40) * 0.012 * w, 0, Math.cos(t * 37) * 0.012 * w);
  });
  const shiny = useMemo(
    () => new THREE.MeshToonMaterial({ color: piece.stripe ? "#f6f1e4" : piece.colour, gradientMap: toon("#fff").gradientMap }),
    [piece.colour, piece.stripe],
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
    </RigidBody>
  );
}

/**
 * The woodwork round a table's cloth: a mahogany rail with brass corner
 * caps, cut away at the pockets, the apron under it and either turned legs
 * or a solid cabinet down to the floor (see-through while a ball is inside).
 */
export function Table({ piece }: { piece: TablePiece }) {
  const [x1, z1, x2, z2] = piece.rect;
  const { y, rail, floorY } = piece;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const w = x2 - x1;
  const d = z2 - z1;
  const railTop = 0.3;
  const apron = 0.55;
  const railGeo = useMemo(() => {
    const s = new THREE.Shape();
    const ox = w / 2 + rail;
    const oz = d / 2 + rail;
    s.moveTo(-ox, -oz);
    s.lineTo(ox, -oz);
    s.lineTo(ox, oz);
    s.lineTo(-ox, oz);
    s.lineTo(-ox, -oz);
    const inner = new THREE.Path();
    // The rail sits just outside the cushions, which run along the cloth's edge.
    const ix = w / 2 - 0.02;
    const iz = d / 2 - 0.02;
    inner.moveTo(-ix, -iz);
    inner.lineTo(-ix, iz);
    inner.lineTo(ix, iz);
    inner.lineTo(ix, -iz);
    inner.lineTo(-ix, -iz);
    s.holes.push(inner);
    const g = new THREE.ExtrudeGeometry(s, { depth: railTop + apron, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -apron, 0);
    return g;
  }, [w, d, rail]);
  const legH = y - apron - floorY;
  const cabinetMat = useMemo(() => new THREE.MeshToonMaterial({ color: MAHOGANY, gradientMap: toon("#fff").gradientMap, transparent: true }), []);
  const fade = useRef(1);
  useFrame((_, dt) => {
    if (!piece.cabinet) return;
    // See-through while a ball is inside the table (rolling down the ball return).
    let inside = false;
    for (const [, rt] of gameRefs.balls) {
      const b = rt.body;
      if (!b) continue;
      const p = b.translation();
      if (p.x > x1 - rail && p.x < x2 + rail && p.z > z1 - rail && p.z < z2 + rail && p.y < y - 0.1 && p.y > floorY - 0.1) inside = true;
    }
    fade.current += ((inside ? 0.22 : 1) - fade.current) * Math.min(1, dt * 6);
    cabinetMat.opacity = fade.current;
    cabinetMat.depthWrite = fade.current > 0.95;
  });
  const legs: [number, number][] = [
    [x1 - rail * 0.4, z1 - rail * 0.4],
    [x2 + rail * 0.4, z1 - rail * 0.4],
    [x1 - rail * 0.4, z2 + rail * 0.4],
    [x2 + rail * 0.4, z2 + rail * 0.4],
    [x1 - rail * 0.4, cz],
    [x2 + rail * 0.4, cz],
  ];
  const sn = piece.style === "snooker";
  const lampY = piece.lamp ? y + piece.lamp : 0;
  return (
    <group>
      {piece.lamp &&
        (sn ? [-0.25, 0.25] : [0]).map((k) => <Lampshade key={k} at={[cx, lampY, cz + d * k]} cloth={y} length={sn ? 1.2 : 1.6} />)}
      <mesh geometry={railGeo} position={[cx, y, cz]} material={toon(MAHOGANY)} castShadow receiveShadow />
      {/* Brass caps on the corners and diamonds (sights) along the rails. */}
      {piece.pockets.map(([px, pz], i) => (
        <mesh key={i} position={[px, y + railTop + 0.005, pz]} rotation={[-Math.PI / 2, 0, 0]} material={toon(sn ? BRASS : "#1a1a1a")}>
          <ringGeometry args={[0.3, 0.5, 20]} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const t = (i + 1) / 7;
        return [
          [x1 + w * t, z1 - rail / 2],
          [x1 + w * t, z2 + rail / 2],
        ].map(([sx, sz], k) =>
          Math.abs(sx - cx) < 0.3 ? null : (
            <mesh key={`${i}${k}`} position={[sx, y + railTop + 0.01, sz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} material={toon("#efe3c0")}>
              <planeGeometry args={[0.1, 0.1]} />
            </mesh>
          ),
        );
      })}
      {Array.from({ length: 7 }, (_, i) => {
        const t = (i + 1) / 8;
        if (Math.abs(t - 0.5) < 0.01) return null;
        return [
          [x1 - rail / 2, z1 + d * t],
          [x2 + rail / 2, z1 + d * t],
        ].map(([sx, sz], k) => (
          <mesh key={`v${i}${k}`} position={[sx, y + railTop + 0.01, sz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} material={toon("#efe3c0")}>
            <planeGeometry args={[0.1, 0.1]} />
          </mesh>
        ));
      })}
      {sn && (
        // Baulk line and the D.
        <group position={[0, y + 0.004, 0]}>
          <mesh position={[cx, 0, z2 - d * 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w - 0.1, 0.03]} />
            <meshBasicMaterial color="#e8f0e0" transparent opacity={0.55} />
          </mesh>
          <mesh position={[cx, 0, z2 - d * 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[w * 0.16, w * 0.16 + 0.03, 32, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#e8f0e0" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
      {piece.cabinet ? (
        <group>
          <mesh position={[cx, floorY + legH / 2 + 0.15, cz]} material={cabinetMat} castShadow receiveShadow>
            <boxGeometry args={[w + rail * 1.6, legH - 0.3, d + rail * 1.6]} />
          </mesh>
          {/* plinth */}
          <mesh position={[cx, floorY + 0.15, cz]} material={toon(MAHOGANY_DARK)}>
            <boxGeometry args={[w + rail * 1.8, 0.3, d + rail * 1.8]} />
          </mesh>
          {piece.slot && (
            <group position={[piece.slot[0], floorY + 0.32, piece.slot[1] < cz ? z1 - rail * 0.8 - 0.01 : z2 + rail * 0.8 + 0.01]}>
              <mesh material={toon("#0a0806")}>
                <boxGeometry args={[1.2, 0.5, 0.06]} />
              </mesh>
              <mesh position={[0, 0.34, 0]} material={toon(BRASS)}>
                <boxGeometry args={[1.35, 0.08, 0.08]} />
              </mesh>
              <mesh position={[0, 0.9, 0]} material={toon(BRASS)}>
                <boxGeometry args={[0.5, 0.3, 0.04]} />
              </mesh>
            </group>
          )}
        </group>
      ) : (
        legs.map(([lx, lz], i) => (
          <group key={i} position={[lx, floorY, lz]}>
            <mesh position={[0, legH / 2, 0]} material={toon(MAHOGANY)} castShadow>
              <cylinderGeometry args={[0.32, 0.26, legH, 10]} />
            </mesh>
            {[0.25, 0.55, 0.8].map((k) => (
              <mesh key={k} position={[0, legH * k, 0]} material={toon(MAHOGANY_DARK)}>
                <torusGeometry args={[0.32, 0.07, 6, 12]} />
              </mesh>
            ))}
            <mesh position={[0, 0.12, 0]} material={toon(MAHOGANY_DARK)}>
              <cylinderGeometry args={[0.42, 0.46, 0.24, 10]} />
            </mesh>
          </group>
        ))
      )}
    </group>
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
    g.addColorStop(0, "rgba(255,236,170,0.55)");
    g.addColorStop(0.6, "rgba(255,226,150,0.18)");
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
  return (
    <group>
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
      {/* bridge arm, hand flat on the cloth */}
      <Limb a={lShoulder} b={v(bx + side[0] * 0.5, sy + 0.25, bz + side[1] * 0.5)} r={0.5} r2={0.55} mat={shirt} />
      <mesh position={[bx + side[0] * 0.2, sy + 0.1, bz + side[1] * 0.2]} rotation={[0, yaw, 0]} material={skin} castShadow>
        <boxGeometry args={[1.3, 0.28, 1.0]} />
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
      <group ref={cue} position={[sx, sy + 0.1, sz]} rotation={[0, yaw, 0]}>
        <group rotation={[Math.atan2(0.85, 7.6), 0, 0]}>
          <mesh position={[0, 0, -4]} rotation={[Math.PI / 2, 0, 0]} material={toon("#e2c48d")} castShadow>
            <cylinderGeometry args={[0.05, 0.11, 8, 10]} />
          </mesh>
          <mesh position={[0, 0, -7.2]} rotation={[Math.PI / 2, 0, 0]} material={toon("#2a160c")}>
            <cylinderGeometry args={[0.11, 0.13, 1.6, 10]} />
          </mesh>
          <mesh position={[0, 0, -0.03]} rotation={[Math.PI / 2, 0, 0]} material={toon("#2f6fb0")}>
            <cylinderGeometry args={[0.05, 0.05, 0.06, 10]} />
          </mesh>
        </group>
      </group>
      {/* chalk mark on the cloth, glowing as he's about to strike */}
      <mesh position={[sx, sy + 0.006, sz]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.24, 20]} />
        <meshBasicMaterial color="#9fd0ff" transparent opacity={0.35} />
      </mesh>
      <mesh position={[sx, sy + 0.008, sz]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.24, 0.34, 24]} />
        <meshBasicMaterial ref={flash} color="#ffffff" transparent opacity={0} />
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
    time.current += PHYSICS_STEP;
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
  useFrame(({ clock }) => {
    if (!blink.current) return;
    // Breathing.
    blink.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.4) * 0.03;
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
          <group position={[0, 0.85 * s, -3.0 * s]}>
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
