"use client";

// The playing pieces of the great hall, the dining room and the ballroom, drawn.
// What they do to a ball is in rules.ts, and when the clock strikes in clock.ts.
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { ArmourPiece, AxePiece, DancePiece, DishPiece, HauntMoverPiece, HauntPropPiece, HoundPiece, TrapdoorPiece } from "../holes/hauntedTypes";
import type { Vec3 } from "../holes/types";
import { BALL_RADIUS, CUP_RADIUS, PHYSICS_STEP } from "../constants";
import { ballMaterial } from "../ballDesigns";
import { OBSTACLE_GROUPS } from "../groups";
import { useKinematicTrack } from "../kinematics";
import { surfaceMaterial, toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { repeated } from "../textures";
import { dancerAt, sinceStrike } from "./clock";
import { hauntFx, sinceHaunt } from "./fx";
import { FETCH, SERVE, WALTZ, houndWay, inJaws } from "./rules";
import { useChimes } from "./chimes";
import { Horse, Ladder } from "./NightPieces";
import { skin, wallGeometry } from "./House";
import { Flames, Halo, shining } from "./Glow";
import { clothTexture, ebonyTexture, hallTexture, tiled } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));

const STEEL = "#949cb2";
const STEEL_LIT = "#c3cadb";
const STEEL_DARK = "#565c74";
const BRASS = "#d9a441";
const BRASS_DARK = "#9a6a26";
const BONE = "#efe7d2";
const BUMPER = { friction: 0.1, restitution: 0.85 };

/** Lathe a silhouette (radius, height pairs). */
const lathe = (pts: [number, number][], n = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);

// ------------------------------------------------------------------ suits of armour

const shieldShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.78, 1.42);
  s.quadraticCurveTo(-0.4, 1.36, 0, 1.52);
  s.quadraticCurveTo(0.4, 1.36, 0.78, 1.42);
  s.lineTo(0.78, 0.6);
  s.quadraticCurveTo(0.72, 0.2, 0, 0.02);
  s.quadraticCurveTo(-0.72, 0.2, -0.78, 0.6);
  s.lineTo(-0.78, 1.42);
  return s;
})();
const shieldGeometry = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 10 });
const batShape = (() => {
  const s = new THREE.Shape();
  const half: [number, number][] = [[0, 0.1], [0.06, 0.2], [0.1, 0.1], [0.24, 0.24], [0.5, 0.16], [0.4, -0.02], [0.28, 0.02], [0.18, -0.12], [0, -0.24]];
  half.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  half.slice(1, -1).reverse().forEach(([x, y]) => s.lineTo(-x, y));
  return new THREE.ShapeGeometry(s);
})();

/** He stands there with his shield down until somebody putts. */
export function Armour({ piece }: { piece: ArmourPiece }) {
  const showcase = useContext(ShowcaseContext);
  const shield = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Mesh>(null);
  const st = useRef({ up: 0, hit: 10, vx: 0 });
  useFrame((_, dt) => {
    if (showcase || !shield.current || !head.current) return;
    const s = st.current;
    const rolling = useGame.getState().phase === "rolling";
    s.up += ((rolling ? 1 : 0) - s.up) * (1 - Math.exp(-dt * 11));
    s.hit += dt;
    const b = gameRefs.ball;
    if (b?.isEnabled()) {
      const p = b.translation();
      const v = b.linvel();
      // It's just come off this shield: ring, and shake.
      if (Math.abs(p.x - piece.at[0]) < 0.4 && Math.abs(p.z - piece.at[2]) < 0.95 && s.vx * v.x < 0 && v.x * piece.facing > 1) s.hit = 0;
      s.vx = v.x;
      const want = Math.atan2((p.z - piece.at[2]) * -piece.facing, (p.x - piece.at[0]) * piece.facing + 0.7);
      head.current.rotation.y += (Math.max(-1.1, Math.min(1.1, want)) - head.current.rotation.y) * (1 - Math.exp(-dt * (rolling ? 9 : 0.7)));
    }
    const shake = Math.sin(s.hit * 55) * Math.exp(-s.hit * 5) * 0.09;
    shield.current.rotation.set((1 - s.up) * -0.13 + shake, 0, shake * 0.7);
    shield.current.position.y = s.up * 0.05;
    if (eyes.current) eyes.current.visible = s.up > 0.35 || s.hit < 1;
  });
  const steel = toon(STEEL);
  const lit = toon(STEEL_LIT);
  const dark = toon(STEEL_DARK);
  return (
    <group position={piece.at} rotation={[0, (piece.facing * Math.PI) / 2, 0]}>
      <group position={[0, 0, -0.95]}>
        <Static>
          <mesh position={[0, 0.19, 0.02]} material={toonMap(ebonyTexture())} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.38, 1.25]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.2, 0, 0]}>
              <mesh position={[0, 0.46, 0.09]} scale={[1, 0.6, 1.9]} material={dark} castShadow>
                <sphereGeometry args={[0.13, 10, 8]} />
              </mesh>
              <mesh position={[0, 0.78, 0]} material={steel} castShadow>
                <cylinderGeometry args={[0.13, 0.1, 0.6, 10]} />
              </mesh>
              <mesh position={[0, 1.1, 0.04]} material={lit}>
                <sphereGeometry args={[0.14, 10, 8]} />
              </mesh>
              <mesh position={[0, 1.36, 0]} material={steel} castShadow>
                <cylinderGeometry args={[0.17, 0.14, 0.5, 10]} />
              </mesh>
              {/* Shoulders and arms. */}
              <mesh position={[s * 0.28, 2.36, 0]} scale={[1.15, 0.9, 1.1]} material={lit} castShadow>
                <sphereGeometry args={[0.2, 12, 8]} />
              </mesh>
              <mesh position={[s * 0.32, 2.05, 0.08]} rotation={[-0.35, 0, 0]} material={steel} castShadow>
                <cylinderGeometry args={[0.1, 0.09, 0.5, 8]} />
              </mesh>
              <mesh position={[s * 0.3, 1.8, 0.34]} rotation={[-1.25, 0, 0]} material={dark} castShadow>
                <cylinderGeometry args={[0.09, 0.08, 0.45, 8]} />
              </mesh>
            </group>
          ))}
          {/* Skirt, breastplate and gorget. */}
          <mesh position={[0, 1.6, 0]} material={dark} castShadow>
            <cylinderGeometry args={[0.27, 0.42, 0.34, 10]} />
          </mesh>
          <mesh position={[0, 2.06, 0.02]} scale={[1, 1.05, 0.78]} material={steel} castShadow>
            <sphereGeometry args={[0.4, 16, 12]} />
          </mesh>
          <mesh position={[0, 2.06, 0.31]} rotation={[0, 0, 0]} material={lit}>
            <boxGeometry args={[0.03, 0.62, 0.06]} />
          </mesh>
          <mesh position={[0, 1.76, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} material={toon(BRASS)}>
            <torusGeometry args={[0.31, 0.04, 6, 18]} />
          </mesh>
          <mesh position={[0, 2.48, 0]} material={dark}>
            <cylinderGeometry args={[0.15, 0.24, 0.14, 10]} />
          </mesh>
          {/* A halberd, for show. */}
          <mesh position={[0.72, 1.9, 0.2]} material={toon("#4a3030")}>
            <cylinderGeometry args={[0.03, 0.03, 3.3, 6]} />
          </mesh>
          <mesh position={[0.72, 3.72, 0.2]} material={lit}>
            <coneGeometry args={[0.06, 0.45, 6]} />
          </mesh>
          <mesh position={[0.86, 3.35, 0.2]} rotation={[0, 0, -0.1]} material={steel}>
            <boxGeometry args={[0.3, 0.36, 0.03]} />
          </mesh>
        </Static>
        <group ref={head} position={[0, 2.72, 0.02]}>
          <Static>
            <mesh scale={[0.92, 1.1, 1]} material={steel} castShadow>
              <sphereGeometry args={[0.23, 14, 12]} />
            </mesh>
            <mesh position={[0, -0.05, 0.13]} rotation={[Math.PI / 2, 0, 0]} material={lit}>
              <coneGeometry args={[0.19, 0.24, 8]} />
            </mesh>
            <mesh position={[0, 0.045, 0.2]} material={toon("#120f1c")}>
              <boxGeometry args={[0.3, 0.05, 0.06]} />
            </mesh>
            <mesh position={[0, 0.27, -0.05]} rotation={[0.4, 0, 0]} scale={[0.35, 1, 1.5]} material={toon("#a3243c")} castShadow>
              <sphereGeometry args={[0.2, 10, 8]} />
            </mesh>
          </Static>
          <mesh ref={eyes} visible={false} position={[0, 0.045, 0.235]} material={shining("#8dffb0")}>
            <boxGeometry args={[0.2, 0.026, 0.01]} />
          </mesh>
        </group>
      </group>
      <group ref={shield}>
        <Static>
          <mesh geometry={shieldGeometry} position={[0, 0, -0.1]} material={toon(STEEL_LIT)} castShadow receiveShadow />
          <mesh position={[0, 0.17, 0.004]} scale={[0.8, 0.8, 1]} material={toon("#7a1c33")}>
            <shapeGeometry args={[shieldShape]} />
          </mesh>
          <mesh geometry={batShape} position={[0, 0.92, 0.012]} scale={0.95} material={toon(BRASS)} />
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ swinging axes

const axeBlade = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.62, -0.02);
  s.quadraticCurveTo(0, -0.34, 0.62, -0.02);
  s.quadraticCurveTo(0.42, 0.24, 0.44, 0.62);
  s.quadraticCurveTo(0.24, 0.42, 0.07, 0.42);
  s.lineTo(-0.07, 0.42);
  s.quadraticCurveTo(-0.24, 0.42, -0.44, 0.62);
  s.quadraticCurveTo(-0.42, 0.24, -0.62, -0.02);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.035, bevelSegments: 1, curveSegments: 12 });
  return g.translate(0, 0, -0.025);
})();

export function Axe({ piece }: { piece: AxePiece }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(gameRefs.physTime);
  const L = piece.length;
  const angle = (t: number) => piece.swing * Math.sin((t / piece.period + (piece.phase ?? 0)) * Math.PI * 2);
  const pose = (t: number) => {
    const a = angle(t) / 2;
    return { x: 0, y: 0, z: Math.sin(a), w: Math.cos(a) };
  };
  useBeforePhysicsStep(() => {
    time.current = gameRefs.physTime;
    body.current?.setNextKinematicRotation(pose(gameRefs.physTime + PHYSICS_STEP));
  });
  useKinematicTrack(body, time, (t) => ({ q: pose(t) }));
  return (
      <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[piece.at[0], piece.at[1] + L, piece.at[2]]} {...BUMPER}>
        <CuboidCollider args={[0.95, 0.5, 0.1]} position={[0, -L + 0.55, 0]} collisionGroups={OBSTACLE_GROUPS} />
        <group userData={{ noCam: true, noFade: true }}>
          <Static>
            <mesh geometry={axeBlade} position={[0, -L + 0.52, 0]} scale={[1.5, 1.35, 1.3]} material={toon(STEEL_LIT)} castShadow />
            <mesh position={[0, -L / 2 + 0.35, 0]} material={toon("#4a3030")} castShadow>
              <cylinderGeometry args={[0.055, 0.065, L - 0.9, 8]} />
            </mesh>
            {[0.75, 1.05, 1.35].map((y) => (
              <mesh key={y} position={[0, -L + y + 0.12, 0]} material={toon(BRASS)}>
                <cylinderGeometry args={[0.085, 0.085, 0.07, 8]} />
              </mesh>
            ))}
            <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(STEEL_DARK)}>
              <cylinderGeometry args={[0.15, 0.15, 0.34, 10]} />
            </mesh>
          </Static>
        </group>
      </RigidBody>
  );
}

// ------------------------------------------------------------------ trapdoors

/** The carpet over a trapdoor's leaf: laid to match the rest of it, so there's only the crack to give it away. */
function leafGeometry(x1: number, z1: number, x2: number, z2: number, hinge: number, z: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x1 - hinge, 0, z1 - z, x2 - hinge, 0, z1 - z, x2 - hinge, 0, z2 - z, x1 - hinge, 0, z2 - z], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([x1, -z1, x2, -z1, x2, -z2, x1, -z2], 2));
  g.setIndex([0, 3, 2, 0, 2, 1]);
  g.computeVertexNormals();
  return g;
}

export function Trapdoor({ piece }: { piece: TrapdoorPiece }) {
  const showcase = useContext(ShowcaseContext);
  const [w, d] = piece.size;
  const [x, y, z] = piece.at;
  const leaves = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<THREE.Group>(null);
  const geoms = useMemo(() => {
    const g = 0.012;
    return [leafGeometry(x - w / 2 + g, z - d / 2 + g, x - g, z + d / 2 - g, x - w / 2, z), leafGeometry(x + g, z - d / 2 + g, x + w / 2 - g, z + d / 2 - g, x + w / 2, z)];
  }, [x, z, w, d]);
  useFrame(({ clock }) => {
    if (showcase) return;
    const t = Math.hypot(hauntFx.from[0] - x, hauntFx.from[2] - z) < w ? sinceHaunt("dropped", gameRefs.physTime) : 1e6;
    const open = ramp(t, 0, 0.16) * (1 - ramp(t, 1.3, 1.8));
    // Every so often one of them shifts, as if something underneath had leant on it.
    const c = (clock.elapsedTime + z) % 9;
    const creak = t > 5 && c < 0.6 ? Math.sin((c / 0.6) * Math.PI) * -0.022 : 0;
    leaves.current.forEach((l, i) => l && (l.rotation.z = (i ? 1 : -1) * (open * 1.45 + creak)));
    if (eyes.current) eyes.current.visible = open > 0.4 && t % 0.9 > 0.1;
  });
  const under = toon("#4a3340");
  return (
    <group position={piece.at}>
      <Static>
        <mesh position={[0, -1.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#0e0a16")}>
          <planeGeometry args={[w, d]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[(s * w) / 2, -0.52, 0]} rotation={[0, (-s * Math.PI) / 2, 0]} material={toon("#2c2236")}>
              <planeGeometry args={[d, 1.03]} />
            </mesh>
            <mesh position={[0, -0.52, (s * d) / 2]} rotation={[0, s > 0 ? Math.PI : 0, 0]} material={toon("#241b2e")}>
              <planeGeometry args={[w, 1.03]} />
            </mesh>
          </group>
        ))}
      </Static>
      <group ref={eyes} visible={false} position={[0.3, -0.8, -0.3]}>
        {[-0.14, 0.14].map((e) => (
          <mesh key={e} position={[e, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#ffe06b")}>
            <circleGeometry args={[0.07, 10]} />
          </mesh>
        ))}
      </group>
      {[0, 1].map((i) => (
        <group key={i} ref={(g) => void (leaves.current[i] = g)} position={[(i ? w : -w) / 2, 0, 0]}>
          <mesh geometry={geoms[i]} material={surfaceMaterial("haunt:runner", () => repeated(hallTexture(), 0.4, 0.4))} receiveShadow />
          <mesh position={[((i ? -1 : 1) * w) / 4, -0.04, 0]} material={under}>
            <boxGeometry args={[w / 2 - 0.05, 0.06, d - 0.06]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ chairs and plates with a mind of their own

export function Glider({ piece }: { piece: HauntMoverPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(gameRefs.physTime);
  const at = (t: number) => {
    const k = 0.5 - 0.5 * Math.cos((t / piece.period + (piece.phase ?? 0)) * Math.PI * 2);
    // They wait at each end, then go.
    const e = ease((k - 0.15) / 0.7);
    const [a, b] = [piece.from, piece.to];
    return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, z: a[2] + (b[2] - a[2]) * e };
  };
  useBeforePhysicsStep(() => {
    time.current = gameRefs.physTime;
    body.current?.setNextKinematicTranslation(at(gameRefs.physTime + PHYSICS_STEP));
  });
  useKinematicTrack(body, time, (t) => ({ p: at(t) }));
  const bob = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!bob.current || piece.item !== "plates") return;
    const t = clock.elapsedTime * 1.8 + piece.from[2];
    bob.current.position.y = 0.05 + Math.sin(t) * 0.035;
    bob.current.rotation.set(Math.sin(t * 0.8) * 0.06, t * 0.4, Math.cos(t * 0.9) * 0.06);
  });
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.from} {...BUMPER}>
      {piece.item === "ladder" ? (
        <>
          <CuboidCollider args={[0.4, 0.6, 0.42]} position={[0, 0.6, 0]} collisionGroups={OBSTACLE_GROUPS} />
          <Ladder />
        </>
      ) : piece.item === "horse" ? (
        <>
          <CuboidCollider args={[1.05, 0.6, 0.42]} position={[0, 0.6, 0]} collisionGroups={OBSTACLE_GROUPS} />
          <Horse />
        </>
      ) : piece.item === "chair" ? (
        <>
          <CuboidCollider args={[0.42, 0.55, 0.42]} position={[0, 0.55, 0]} collisionGroups={OBSTACLE_GROUPS} />
          <group rotation={[0, piece.rotation ?? 0, 0]} userData={{ noCam: true, noFade: true }}>
            <Chair />
          </group>
        </>
      ) : (
        <>
          <CylinderCollider args={[0.25, 0.42]} position={[0, 0.25, 0]} collisionGroups={OBSTACLE_GROUPS} />
          <group ref={bob}>
            <Crockery />
          </group>
        </>
      )}
    </RigidBody>
  );
}

/** A tall dining chair, its back carved like a gravestone. (It faces +z.) */
export function Chair() {
  const wood = toon("#5a3a48");
  const dark = toon("#412a38");
  return (
    <Static>
      {[[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.42, z]} material={dark}>
          <cylinderGeometry args={[0.055, 0.04, 0.86, 7]} />
        </mesh>
      ))}
      <mesh position={[0, 0.88, 0]} material={wood} castShadow receiveShadow>
        <boxGeometry args={[0.84, 0.1, 0.84]} />
      </mesh>
      <mesh position={[0, 0.97, 0.03]} scale={[1, 0.28, 1]} material={toon("#8a2540")}>
        <sphereGeometry args={[0.38, 12, 8]} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.6, -0.37]} material={dark}>
            <cylinderGeometry args={[0.05, 0.06, 1.4, 7]} />
          </mesh>
          <mesh position={[x, 2.36, -0.37]} material={toon(BRASS_DARK)}>
            <sphereGeometry args={[0.075, 8, 6]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.66, -0.37]} material={toon("#8a2540")} castShadow>
        <boxGeometry args={[0.62, 0.95, 0.07]} />
      </mesh>
      <mesh position={[0, 2.12, -0.37]} rotation={[Math.PI / 2, 0, 0]} material={wood}>
        <cylinderGeometry args={[0.36, 0.36, 0.09, 14, 1, false, Math.PI / 2, Math.PI]} />
      </mesh>
    </Static>
  );
}

/** Plates, a bowl and a glass, hovering just off the cloth. */
function Crockery() {
  const china = toon("#f4efe2");
  const blue = toon("#6f86c4");
  return (
    <Static>
      {[0, 0.06, 0.12].map((y, i) => (
        <group key={y} position={[i * 0.015, y, 0]}>
          <mesh material={china} castShadow receiveShadow>
            <cylinderGeometry args={[0.42 - i * 0.05, 0.26 - i * 0.03, 0.055, 20]} />
          </mesh>
          <mesh position={[0, 0.029, 0]} rotation={[-Math.PI / 2, 0, 0]} material={blue}>
            <ringGeometry args={[0.3 - i * 0.04, 0.345 - i * 0.04, 22]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.05, 0.24, 0]} material={china} castShadow>
        <cylinderGeometry args={[0.21, 0.1, 0.14, 16]} />
      </mesh>
      <mesh position={[0.05, 0.315, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#8f3b2a")}>
        <circleGeometry args={[0.18, 16]} />
      </mesh>
    </Static>
  );
}

// ------------------------------------------------------------------ the hound, and the butler with the silver dish

const TROT = FETCH.snatch + FETCH.trot;
const HOME = TROT + FETCH.drop + FETCH.off;
/** His head up, and down at the floor: where it joins his neck (height, forward) and how far it's tipped. */
const HEAD_UP = { y: 1.32, z: 0.76, tip: 0 };
const HEAD_DOWN = { y: 0.53, z: 1, tip: 0.9 };
/** Where he holds a ball, from the middle of his head (height, forward). */
const TEETH = { y: -0.18, z: 0.42 };
/** Where his neck comes out of his shoulders. */
const NECK = { y: 0.94, z: 0.44 };

/** One tapering length of a leg. */
function Limb({ a, b, r, mat }: { a: Vec3; b: Vec3; r: [number, number]; mat: THREE.Material }) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = d.length();
  return (
    <group position={a} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize())}>
      <mesh position={[0, -l / 2, 0]} material={mat} castShadow>
        <cylinderGeometry args={[r[0], r[1], l, 10]} />
      </mesh>
      <mesh position={[0, -l, 0]} material={mat}>
        <sphereGeometry args={[r[1] * 1.12, 10, 8]} />
      </mesh>
    </group>
  );
}

let trunk: THREE.BufferGeometry | null = null;
/** His body, rump to chest in one skin: a deep chest, tucked up at the waist, with something behind it. */
function houndBody() {
  if (trunk) return trunk;
  // Along his back: z, the height of the middle, half his width, half his depth.
  const along: [number, number, number, number][] = [[-0.82, 0.94, 0.01, 0.01], [-0.77, 0.94, 0.15, 0.17], [-0.62, 0.93, 0.24, 0.26], [-0.42, 0.95, 0.245, 0.245], [-0.2, 0.96, 0.225, 0.215], [0, 0.92, 0.255, 0.265], [0.2, 0.87, 0.295, 0.33], [0.38, 0.87, 0.3, 0.34], [0.54, 0.92, 0.24, 0.27], [0.66, 0.98, 0.12, 0.14], [0.7, 1, 0.01, 0.01]];
  const mid = new THREE.CatmullRomCurve3(along.map(([z, y]) => new THREE.Vector3(0, y, z)));
  const fat = new THREE.CatmullRomCurve3(along.map(([, , w, h]) => new THREE.Vector3(w, h, 0)));
  const [N, M] = [40, 18];
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const p = mid.getPoint(i / N);
    const f = fat.getPoint(i / N);
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2;
      pos.push(Math.cos(a) * Math.max(0.005, f.x), p.y + Math.sin(a) * Math.max(0.005, f.y), p.z);
      if (i < N && j < M) {
        const k = i * (M + 1) + j;
        idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1);
      }
    }
  }
  trunk = new THREE.BufferGeometry();
  trunk.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  trunk.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  trunk.setIndex(idx);
  trunk.computeVertexNormals();
  return trunk;
}

export function Hound({ piece }: { piece: HoundPiece }) {
  const showcase = useContext(ShowcaseContext);
  const me = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const held = useRef<THREE.Mesh>(null);
  const tail = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const player = useGame((g) => g.players[g.current]);
  const ball = useMemo(() => (player ? ballMaterial(player.colour, player.ball) : toon("#ffffff")), [player?.colour, player?.ball]);
  // (x, z: where his mouth is, not his middle.)
  const st = useRef({ x: piece.at[0], z: piece.at[2], yaw: Math.PI / 2, gait: 0, way: null as null | ((u: number) => Vec3), from: 0, x0: 0, z0: 0 });
  useFrame(({ clock }, dt) => {
    if (!me.current || !head.current || !neck.current || !jaw.current || !held.current || !tail.current) return;
    const s = st.current;
    const c = clock.elapsedTime;
    const t = showcase ? 1e6 : sinceHaunt("fetched", gameRefs.physTime);
    const [ox, oz] = [s.x, s.z];
    /** Head down for the ball, and to put it on the tee. */
    let down = 0;
    let turn = 8;
    let facing: number | null = null;
    if (t < HOME + 3) {
      if (s.from !== hauntFx.at) {
        s.from = hauntFx.at;
        s.way = houndWay(piece, hauntFx.from, useGame.getState().hole.tee);
        s.x0 = s.x;
        s.z0 = s.z;
      }
      if (t < FETCH.snatch) {
        // A bound across the rug, nose down, and up with it in his teeth.
        const k = ramp(t, 0, FETCH.run);
        s.x = s.x0 + (hauntFx.from[0] - s.x0) * k;
        s.z = s.z0 + (hauntFx.from[2] - s.z0) * k;
        down = ramp(t, FETCH.run * 0.6, FETCH.bite - 0.05) * (1 - ramp(t, FETCH.bite, FETCH.snatch));
        turn = 14;
        if (k < 0.98) facing = Math.atan2(hauntFx.from[0] - s.x0, hauntFx.from[2] - s.z0);
      } else {
        // Out to the tee with it, down on the peg, and home again looking pleased.
        const u = t < TROT ? (t - FETCH.snatch) / FETCH.trot : t < HOME ? 1 : 1 - (t - HOME) / 3;
        [s.x, , s.z] = s.way!(clamp(u));
        down = ramp(t, TROT - 0.1, TROT + FETCH.drop - 0.05) * (1 - ramp(t, TROT + FETCH.drop, HOME));
      }
    } else {
      // Up and down the rug, waiting for something to drop off the table.
      const u = Math.sin(c * 0.55);
      const k = 1 - Math.exp(-dt * 3);
      s.x += (piece.at[0] + Math.sin(u * 1.4) * (piece.size[0] / 2 - 1.2) - s.x) * k;
      s.z += (piece.at[2] + Math.sin(c * 0.31) * 0.7 - s.z) * k;
    }
    const dx = s.x - ox;
    const dz = s.z - oz;
    const v = Math.min(12, Math.hypot(dx, dz) / Math.max(dt, 1e-3));
    if (facing === null && v > 0.25) facing = Math.atan2(dx, dz);
    if (facing !== null) {
      const d = facing - s.yaw;
      s.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * turn));
    }
    s.gait += dt * Math.min(22, 3 + v * 3.2) * clamp(v * 3);
    const mix = (a: number, b: number) => a + (b - a) * down;
    const nod = t < HOME ? 0 : 0.12 + Math.sin(c * 1.3) * 0.07;
    const tip = mix(HEAD_UP.tip, HEAD_DOWN.tip) + nod;
    const hy = mix(HEAD_UP.y, HEAD_DOWN.y);
    const hz = mix(HEAD_UP.z, HEAD_DOWN.z);
    head.current.position.set(0, hy, hz);
    head.current.rotation.set(tip, v < 1 && t > HOME ? Math.sin(c * 0.8) * 0.35 : 0, 0);
    // His neck, from his shoulders to wherever his head's got to.
    neck.current.rotation.x = Math.atan2(hz - NECK.z, hy - NECK.y);
    neck.current.scale.y = Math.hypot(hz - NECK.z, hy - NECK.y) / 0.5;
    const has = inJaws(t);
    held.current.visible = has;
    jaw.current.rotation.x = has ? 0.3 : 0.05 + 0.45 * ramp(t, 0.2, FETCH.run) * (t < FETCH.bite ? 1 : 0);
    // Put his teeth on the spot, and the rest of him behind them.
    const reach = hz + TEETH.y * Math.sin(tip) + TEETH.z * Math.cos(tip);
    me.current.position.set(s.x - Math.sin(s.yaw) * reach, piece.at[1] + Math.abs(Math.sin(s.gait)) * Math.min(0.09, v * 0.02) * (1 - down), s.z - Math.cos(s.yaw) * reach);
    me.current.rotation.y = s.yaw;
    const swing = Math.min(0.65, v * 0.16) * (1 - down);
    legs.current.forEach((l, i) => l && (l.rotation.x = Math.sin(s.gait + (i === 0 || i === 3 ? 0 : Math.PI)) * swing));
    tail.current.rotation.set(-0.7, 0, Math.sin(c * (t < HOME + 3 ? 16 : 5)) * 0.4);
  });
  const fur = toon("#3b3550");
  const pale = toon("#574f70");
  return (
    <>
      {/* His rug: anything on it is his. */}
      <group position={[piece.at[0], piece.at[1], piece.at[2]]}>
        <Static>
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#c9973f")} receiveShadow>
            <planeGeometry args={piece.size} />
          </mesh>
          <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toonMap(tiled(hallTexture(), 5, 2.4), "#8f8fd0")} receiveShadow>
            <planeGeometry args={[piece.size[0] - 0.3, piece.size[1] - 0.3]} />
          </mesh>
          {/* What's left of the last one. */}
          <group position={[3.6, 0.05, 1.5]} rotation={[0, 0.7, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={toon(BONE)} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 0.6, 7]} />
            </mesh>
            {[-0.3, 0.3].flatMap((x) => [-0.05, 0.05].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 0, z]} material={toon(BONE)}>
                <sphereGeometry args={[0.07, 8, 6]} />
              </mesh>
            )))}
          </group>
        </Static>
      </group>
      <group ref={me} position={piece.at} userData={{ noCam: true, noFade: true }}>
        <Static>
          <mesh geometry={houndBody()} material={fur} castShadow />
          {/* A paler chest, then shoulders and haunches. */}
          <mesh position={[0, 0.8, 0.5]} rotation={[-0.35, 0, 0]} scale={[0.75, 1.15, 0.5]} material={pale}>
            <sphereGeometry args={[0.24, 12, 10]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.2, 0.78, 0.34]} rotation={[0.25, 0, s * 0.08]} scale={[0.55, 1.25, 0.8]} material={fur} castShadow>
                <sphereGeometry args={[0.22, 12, 10]} />
              </mesh>
              <mesh position={[s * 0.19, 0.76, -0.5]} rotation={[-0.35, 0, s * 0.1]} scale={[0.55, 1.2, 0.95]} material={fur} castShadow>
                <sphereGeometry args={[0.25, 12, 10]} />
              </mesh>
            </group>
          ))}
          {/* His hackles, right down his back. */}
          {Array.from({ length: 9 }, (_, i) => {
            const u = i / 8;
            return (
              <mesh key={i} position={[(i % 2 ? 1 : -1) * 0.025, 1.21 - Math.sin(u * Math.PI) * 0.03 - (u < 0.3 ? 0.03 : 0), -0.6 + u * 0.98]} rotation={[-1, 0, 0]} scale={[0.7, 1, 1]} material={pale} castShadow>
                <coneGeometry args={[0.075, 0.24 + u * 0.08, 5]} />
              </mesh>
            );
          })}
        </Static>
        <group ref={neck} position={[0, NECK.y, NECK.z]} rotation={[0.7, 0, 0]}>
          <Static>
            <mesh position={[0, 0.25, 0]} material={fur} castShadow>
              <cylinderGeometry args={[0.185, 0.285, 0.6, 12]} />
            </mesh>
            <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#a3243c")}>
              <torusGeometry args={[0.235, 0.038, 6, 18]} />
            </mesh>
            <mesh position={[0, 0.2, 0.28]} material={toon(BRASS)}>
              <sphereGeometry args={[0.05, 8, 6]} />
            </mesh>
          </Static>
        </group>
        <group ref={head} position={[0, 1.32, 0.76]}>
          <Static>
            <mesh material={fur} castShadow scale={[0.95, 0.9, 1.05]}>
              <sphereGeometry args={[0.25, 14, 12]} />
            </mesh>
            {/* A heavy brow, and jowls. */}
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.1, 0.125, 0.17]} rotation={[0.5, 0, s * -0.3]} scale={[1.2, 0.55, 0.9]} material={fur}>
                  <sphereGeometry args={[0.085, 10, 8]} />
                </mesh>
                <mesh position={[s * 0.075, -0.09, 0.27]} scale={[0.6, 0.9, 1.2]} material={pale}>
                  <sphereGeometry args={[0.105, 10, 8]} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, -0.035, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={pale} castShadow>
              <capsuleGeometry args={[0.115, 0.22, 4, 12]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.066, -0.145, 0.385]} rotation={[Math.PI, 0, 0]} material={toon("#f6f1df")}>
                <coneGeometry args={[0.018, 0.07, 6]} />
              </mesh>
            ))}
            <mesh position={[0, 0.01, 0.45]} material={toon("#15101c")}>
              <sphereGeometry args={[0.06, 8, 6]} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.25, -0.1, -0.02]} rotation={[0, 0, s * 0.18]} scale={[0.35, 1.25, 0.8]} material={toon("#2a2539")} castShadow>
                  <sphereGeometry args={[0.2, 10, 8]} />
                </mesh>
                <mesh position={[s * 0.1, 0.07, 0.2]} material={shining("#9dffb0")}>
                  <sphereGeometry args={[0.042, 8, 6]} />
                </mesh>
              </group>
            ))}
          </Static>
          <group ref={jaw} position={[0, -0.12, 0.06]}>
            <Static>
              <mesh position={[0, -0.02, 0.17]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.45]} material={pale} castShadow>
                <capsuleGeometry args={[0.075, 0.22, 4, 10]} />
              </mesh>
              <mesh position={[0, 0.012, 0.18]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.3]} material={toon("#c9546a")}>
                <capsuleGeometry args={[0.045, 0.2, 4, 8]} />
              </mesh>
            </Static>
          </group>
          {/* The ball, while he's got it. (Ball.tsx puts the real one out of sight.) */}
          <mesh ref={held} visible={false} position={[0, TEETH.y, TEETH.z]} material={ball} castShadow>
            <sphereGeometry args={[BALL_RADIUS, 24, 16]} />
          </mesh>
        </group>
        <group ref={tail} position={[0, 1, -0.68]}>
          <mesh position={[0, 0.02, -0.28]} rotation={[-Math.PI / 2, 0, 0]} material={fur}>
            <coneGeometry args={[0.085, 0.72, 8]} />
          </mesh>
        </group>
        {[[-0.17, 0.4], [0.17, 0.4], [-0.17, -0.5], [0.17, -0.5]].map(([x, z], i) => (
          <group key={i} ref={(g) => void (legs.current[i] = g)} position={[x, 0.76, z]}>
            <Static>
              {/* Straight in front; bent at the hock behind. */}
              <Limb a={[0, 0, 0]} b={i < 2 ? [0, -0.36, 0.02] : [0, -0.36, -0.1]} r={[0.115, 0.07]} mat={fur} />
              <Limb a={i < 2 ? [0, -0.36, 0.02] : [0, -0.36, -0.1]} b={[0, -0.7, 0]} r={[0.07, 0.055]} mat={fur} />
              <mesh position={[0, -0.7, 0.06]} scale={[1.05, 0.62, 1.45]} material={pale} castShadow>
                <sphereGeometry args={[0.092, 10, 8]} />
              </mesh>
              {[-0.04, 0.04].map((q) => (
                <mesh key={q} position={[q, -0.72, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={toon("#15101c")}>
                  <coneGeometry args={[0.018, 0.06, 5]} />
                </mesh>
              ))}
            </Static>
          </group>
        ))}
      </group>
    </>
  );
}

const mist = new Map<string, THREE.MeshToonMaterial>();
/** Ghost-stuff: pale, lit from inside, and you can see through it. */
function ghostly(colour: string, opacity: number, glow = 0.5) {
  const key = `${colour}:${opacity}`;
  let m = mist.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: colour, emissive: colour, emissiveIntensity: glow, transparent: true, opacity, gradientMap: toonGradient(), depthWrite: false });
    mist.set(key, m);
  }
  return m;
}

/** The dish round the cup, and the butler who's been keeping it warm since 1862. */
export function Butler({ piece }: { piece: DishPiece }) {
  const showcase = useContext(ShowcaseContext);
  const lid = useRef<THREE.Group>(null);
  const man = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const body = useMemo(() => lathe([[0.02, 0.1], [0.12, 0.35], [0.2, 0.75], [0.3, 1.2], [0.33, 1.6], [0.36, 1.95], [0.26, 2.14], [0.1, 2.2]], 14), []);
  const dome = useMemo(() => lathe([[1.28, 0], [1.26, 0.06], [1.18, 0.34], [0.92, 0.66], [0.5, 0.86], [0, 0.92]], 24), []);
  // Where he holds the lid while he waits: up by his shoulder.
  const HOLD: Vec3 = [-1.55, 2.15, -0.95];
  // (Drawn the other way round while you play his hole: on the far side of the dish from the way in. From the next room, out of the way of the tee.)
  useFrame(({ clock }) => {
    if (!lid.current || !man.current || !arm.current) return;
    const c = clock.elapsedTime;
    const t = showcase ? 1e6 : sinceHaunt("served", gameRefs.physTime);
    const on = ramp(t, 0.02, 0.3) * (1 - ramp(t, SERVE.catch + SERVE.lid - 0.15, SERVE.catch + SERVE.lid + 0.45));
    const rattle = t > 0.35 && t < 1.2 ? Math.sin(t * 60) * 0.02 * Math.exp(-(t - 0.35) * 4) : 0;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    // A ball in the air, coming his way? He whips it clear.
    const eager = !showcase && b && b.y > piece.at[1] + 1.2 && Math.hypot(b.x - piece.at[0], b.z - piece.at[2]) < 9 && useGame.getState().phase === "rolling" ? 0.35 : 0;
    const idle = Math.sin(c * 1.1) * 0.05;
    lid.current.position.set(HOLD[0] * (1 - on), (HOLD[1] + idle + eager) * (1 - on) + 0.03, HOLD[2] * (1 - on));
    lid.current.rotation.set(rattle + (1 - on) * 0.25, 0, (1 - on) * 0.55 + rattle);
    man.current.position.y = idle * (1 - on * 0.6);
    man.current.rotation.x = on * 0.32 + (t > SERVE.catch + SERVE.lid + 0.6 && t < 5 ? ramp(t, 2.2, 2.6) * (1 - ramp(t, 3.4, 3.9)) * 0.5 : 0);
    arm.current.rotation.x = -1.5 - (1 - on) * 0.75;
  });
  const coat = ghostly("#6f7fc4", 0.72, 0.35);
  const pale = ghostly("#dcebff", 0.85, 0.55);
  const silver = toon("#a9b8e0");
  return (
    <group position={piece.at}>
      {/* Set flush into the hearth stone, so a putt runs over it. */}
      <Static>
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#b4bdd2")} receiveShadow>
          <ringGeometry args={[CUP_RADIUS + 0.012, piece.radius, 40]} />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#dfe5f2")} receiveShadow>
          <ringGeometry args={[piece.radius - 0.2, piece.radius, 40]} />
        </mesh>
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#8f98b2")}>
          <ringGeometry args={[piece.radius - 0.245, piece.radius - 0.2, 40]} />
        </mesh>
      </Static>
      <group scale={[showcase ? 1 : -1, 1, 1]}>
      <group ref={lid} position={HOLD} userData={{ noCam: true, noFade: true }}>
        <Static>
          <mesh geometry={dome} material={silver} castShadow />
          <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#9ba4bd")}>
            <torusGeometry args={[1.27, 0.045, 6, 30]} />
          </mesh>
          <mesh position={[0, 1, 0]} material={toon(BRASS)}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
          <mesh position={[-0.55, 0.62, 0.55]} rotation={[-0.75, -0.75, 0]} scale={[0.5, 1, 0.2]} material={toon("#ffffff")}>
            <sphereGeometry args={[0.14, 8, 6]} />
          </mesh>
        </Static>
      </group>
      <group position={[-1.05, 0, -1.55]} rotation={[0, 0.55, 0]} userData={{ noCam: true, noFade: true }}>
        <group ref={man}>
          <mesh geometry={body} material={coat} />
          <Static>
            <mesh position={[0, 1.75, 0.28]} scale={[0.62, 1.1, 0.3]} material={pale}>
              <sphereGeometry args={[0.32, 12, 8]} />
            </mesh>
            <mesh position={[0, 2.5, 0]} scale={[0.86, 1.12, 0.92]} material={pale}>
              <sphereGeometry args={[0.3, 14, 12]} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.09, 2.06, 0.3]} rotation={[0, 0, s * 1.57]} material={toon("#1d1a30")}>
                  <coneGeometry args={[0.07, 0.15, 4]} />
                </mesh>
                <mesh position={[s * 0.1, 2.55, 0.25]} scale={[1, 1.5, 0.5]} material={toon("#1d1a30")}>
                  <sphereGeometry args={[0.042, 8, 6]} />
                </mesh>
                <mesh position={[s * 0.11, 2.68, 0.25]} rotation={[0, 0, s * 0.35]} material={toon("#7f8cc9")}>
                  <boxGeometry args={[0.13, 0.03, 0.03]} />
                </mesh>
              </group>
            ))}
            {/* A long nose to look down. */}
            <mesh position={[0, 2.46, 0.31]} rotation={[0.3, 0, 0]} material={pale}>
              <coneGeometry args={[0.05, 0.22, 7]} />
            </mesh>
            <mesh position={[0.1, 2.55, 0.29]} material={toon(BRASS)}>
              <torusGeometry args={[0.075, 0.012, 6, 16]} />
            </mesh>
            <mesh position={[0.42, 1.55, 0.1]} rotation={[0.25, 0, 0.18]} material={coat}>
              <cylinderGeometry args={[0.09, 0.07, 0.8, 8]} />
            </mesh>
            {/* A napkin over his arm. */}
            <mesh position={[0.5, 1.18, 0.24]} material={toon("#f4efe2")}>
              <boxGeometry args={[0.3, 0.42, 0.04]} />
            </mesh>
          </Static>
          <group ref={arm} position={[-0.36, 1.95, 0]} rotation={[-2.2, 0, 0]}>
            <mesh position={[0, -0.36, 0]} material={coat}>
              <cylinderGeometry args={[0.07, 0.09, 0.75, 8]} />
            </mesh>
            <mesh position={[0, -0.78, 0]} material={pale}>
              <sphereGeometry args={[0.1, 10, 8]} />
            </mesh>
          </group>
          <Halo at={[0, 1.7, -0.2]} size={4.2} colour="#8fb0ff" strength={0.3} />
        </group>
      </group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the waltz

/** A gown and a tailcoat, turning together. */
function Couple({ mat, pale }: { mat: THREE.Material; pale: THREE.Material }) {
  const gown = useMemo(() => lathe([[0.62, 0.02], [0.6, 0.12], [0.44, 0.55], [0.24, 1], [0.15, 1.24], [0.2, 1.5], [0.17, 1.68], [0.06, 1.76]], 14), []);
  const coat = useMemo(() => lathe([[0.05, 0.08], [0.16, 0.5], [0.21, 1], [0.2, 1.3], [0.27, 1.7], [0.2, 1.86], [0.07, 1.92]], 12), []);
  return (
    <Static>
      <mesh geometry={gown} position={[0, 0, 0.3]} material={mat} />
      <mesh position={[0, 1.98, 0.3]} material={pale}>
        <sphereGeometry args={[0.17, 10, 8]} />
      </mesh>
      <mesh position={[0, 2.08, 0.36]} material={mat}>
        <sphereGeometry args={[0.14, 8, 6]} />
      </mesh>
      <mesh geometry={coat} position={[0, 0, -0.26]} material={mat} />
      <mesh position={[0, 2.13, -0.26]} material={pale}>
        <sphereGeometry args={[0.18, 10, 8]} />
      </mesh>
      <mesh position={[0, 2.38, -0.26]} material={mat}>
        <cylinderGeometry args={[0.14, 0.15, 0.3, 10]} />
      </mesh>
      {/* Joined hands. */}
      <mesh position={[0.38, 1.66, 0.02]} rotation={[0, 0.7, 1.35]} material={pale}>
        <cylinderGeometry args={[0.04, 0.05, 0.7, 6]} />
      </mesh>
      <mesh position={[-0.2, 1.4, 0.02]} rotation={[1.4, 0, 0.3]} material={pale}>
        <cylinderGeometry args={[0.045, 0.05, 0.55, 6]} />
      </mesh>
    </Static>
  );
}

/** The bride: she's been waiting for a partner a long time. */
function Bride({ arms }: { arms: React.RefObject<THREE.Group | null> }) {
  const g = useMemo(
    () => ({
      gown: lathe([[0.82, 0.02], [0.78, 0.14], [0.56, 0.55], [0.3, 1.02], [0.17, 1.28], [0.23, 1.56], [0.19, 1.74], [0.07, 1.84]], 18),
      veil: new THREE.LatheGeometry([[0.5, 0.75], [0.4, 1.4], [0.28, 1.95], [0.2, 2.25], [0, 2.33]].map(([x, y]) => new THREE.Vector2(x, y)), 14, Math.PI * 0.55, Math.PI * 0.9),
    }),
    [],
  );
  const white = ghostly("#fff4fb", 0.88, 0.6);
  const veil = ghostly("#e9dcff", 0.4, 0.6);
  return (
    <>
      <mesh geometry={g.gown} material={white} />
      <mesh geometry={g.veil} material={veil} />
      <Static>
        <mesh position={[0, 2.06, 0]} material={ghostly("#ffe3ee", 0.95, 0.5)}>
          <sphereGeometry args={[0.18, 12, 10]} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => {
          const a = -1.4 + i * 0.47;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.19, 2.21, Math.cos(a) * 0.15]} material={toon(i % 2 ? "#e87a9a" : "#ffd3e0")}>
              <sphereGeometry args={[0.05, 7, 5]} />
            </mesh>
          );
        })}
        {[-0.065, 0.065].map((x) => (
          <mesh key={x} position={[x, 2.07, 0.17]} scale={[1, 1.4, 0.5]} material={toon("#3a2a55")}>
            <sphereGeometry args={[0.024, 6, 5]} />
          </mesh>
        ))}
      </Static>
      <group ref={arms} position={[0, 1.62, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, -0.16, 0.28]} rotation={[1.1, 0, s * -0.35]} material={ghostly("#ffe3ee", 0.95, 0.5)}>
            <cylinderGeometry args={[0.035, 0.045, 0.62, 7]} />
          </mesh>
        ))}
      </group>
      <Halo at={[0, 1.2, 0]} size={4.4} colour="#ffc9ea" strength={0.5} />
    </>
  );
}

const DANCER = "#9fc4ff";
export function Dance({ piece }: { piece: DancePiece }) {
  const showcase = useContext(ShowcaseContext);
  const couples = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<THREE.Group>(null);
  const st = useRef({ dim: 1, kicker: -1 });
  const ring = useRef<THREE.Mesh>(null);
  useChimes(piece.strike, "It strikes! They all stand still", showcase);
  const list = useMemo(() => piece.rings.flatMap((r, g) => Array.from({ length: r.n }, (_, i) => ({ g, i }))), [piece]);
  // (Materials of their own, so the whole company can fade together.)
  const mats = useMemo(() => {
    const make = (c: string, o: number) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, transparent: true, opacity: o, gradientMap: toonGradient(), depthWrite: false });
    return { coat: make("#6f8fe0", 0.62), pale: make(DANCER, 0.8) };
  }, []);
  useFrame(({ clock }, dt) => {
    const now = gameRefs.physTime;
    const s = st.current;
    const since = sinceStrike(piece.strike, now);
    const still = since < piece.strike.on;
    const w = showcase ? 1e6 : sinceHaunt("waltzed", now);
    const waltz = w < WALTZ.lift + WALTZ.dance + WALTZ.set;
    // Stood still, or making room for the bride: they thin out to almost nothing.
    const want = still || waltz ? 0.42 : 1;
    s.dim += (want - s.dim) * (1 - Math.exp(-dt * 5));
    mats.coat.opacity = 0.62 * s.dim;
    mats.pale.opacity = 0.8 * s.dim;
    const c = clock.elapsedTime;
    // Whoever's just booted a ball: a hop, a quick twirl, and a ring of ghost-light where it was.
    const kick = showcase ? 1e6 : now - hauntFx.kick.at;
    if (kick < 0.1 && s.kicker < 0) {
      let best = 1.6;
      list.forEach(({ g, i }, k) => {
        const p = dancerAt(piece, g, i, now);
        const d = Math.hypot(p.x - hauntFx.kick.x, p.z - hauntFx.kick.z);
        if (d < best) [best, s.kicker] = [d, k];
      });
    } else if (kick > 0.8) s.kicker = -1;
    if (ring.current) {
      const u = kick / 0.45;
      ring.current.visible = u >= 0 && u < 1;
      ring.current.position.set(hauntFx.kick.x, piece.at[1] + 0.06, hauntFx.kick.z);
      ring.current.scale.setScalar(0.3 + u * 1.3);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - u);
    }
    list.forEach(({ g, i }, k) => {
      const o = couples.current[k];
      if (!o) return;
      const p = dancerAt(piece, g, i, now);
      const bride = g === piece.bride && i === 0;
      const b = bride && waltz && gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
      const bob = still && !b ? 0 : Math.abs(Math.sin(c * 2.1 + k)) * 0.07;
      if (b) {
        // Round and round with the ball held out in front of her.
        const turn = c * 2.4;
        o.position.lerp(_v.set(b.x - Math.sin(turn) * 0.55, piece.at[1] + bob, b.z - Math.cos(turn) * 0.55), 1 - Math.exp(-dt * 12));
        o.rotation.y = turn;
      } else {
        o.position.lerp(_v.set(p.x, piece.at[1] + bob, p.z), bride && w < 14 ? 1 - Math.exp(-dt * 1.6) : 1);
        // The couples spin as they go; she looks where she's going, and into every face.
        o.rotation.y = bride ? Math.atan2(p.dx, p.dz) + Math.sin(c * 0.9) * 0.4 : -p.a * 3 + k;
      }
      const hop = k === s.kicker ? clamp(kick / 0.75) : 0;
      if (hop) {
        o.rotation.y += (1 - (1 - hop) ** 2) * Math.PI * 2;
        o.position.y += Math.sin(hop * Math.PI) * 0.35;
      }
      o.scale.setScalar(1 + Math.sin(hop * Math.PI) * 0.18);
      if (bride && arms.current) arms.current.rotation.x = b ? -0.1 : 0.25 + Math.sin(c * 1.4) * 0.1;
    });
  });
  return (
    <group userData={{ noCam: true, noFade: true }}>
      {list.map(({ g, i }, k) => (
        <group key={k} ref={(o) => void (couples.current[k] = o)}>
          {g === piece.bride && i === 0 ? <Bride arms={arms} /> : <Couple mat={mats.coat} pale={mats.pale} />}
        </group>
      ))}
      <mesh ref={ring} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <ringGeometry args={[0.62, 0.8, 32]} />
        <meshBasicMaterial color="#d5e6ff" transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
const _v = new THREE.Vector3();

// ------------------------------------------------------------------ things that just stand there

export function RoomProp({ item }: { item: HauntPropPiece["item"] }) {
  if (item === "candlestick") return <Candlestick />;
  if (item === "piano") return <Piano />;
  if (item === "tablecloth") return <TableDressing />;
  if (item === "fireguard") return <Fireguard />;
  return null;
}

function Candlestick() {
  const brass = toon(BRASS);
  const cups: Vec3[] = [[0, 1.05, 0], [-0.24, 0.86, 0], [0.24, 0.86, 0]];
  return (
    <>
      <Static>
        <mesh position={[0, 0.05, 0]} material={toon(BRASS_DARK)} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.24, 0.1, 14]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} material={brass} castShadow>
          <cylinderGeometry args={[0.04, 0.07, 0.85, 8]} />
        </mesh>
        <mesh position={[0, 0.42, 0]} material={brass}>
          <sphereGeometry args={[0.095, 10, 8]} />
        </mesh>
        <mesh position={[0, 0.84, 0]} rotation={[0, 0, Math.PI]} material={brass}>
          <torusGeometry args={[0.24, 0.03, 6, 14, Math.PI]} />
        </mesh>
        {cups.map(([x, y], i) => (
          <group key={i} position={[x, y, 0]}>
            <mesh material={brass}>
              <cylinderGeometry args={[0.085, 0.05, 0.06, 10]} />
            </mesh>
            <mesh position={[0, 0.17, 0]} material={toon("#f3ead2")} castShadow>
              <cylinderGeometry args={[0.045, 0.05, 0.3 - i * 0.05, 8]} />
            </mesh>
          </group>
        ))}
      </Static>
      <Flames at={cups.map(([x, y], i): Vec3 => [x, y + 0.33 - i * 0.025, 0])} size={0.15} />
      <Halo at={[0, 1.3, 0]} size={2.4} strength={0.5} />
    </>
  );
}

/** A grand piano on its round dais, playing to itself. */
/** On its round stage in the ballroom (or, without it, on whatever it's about to land on). */
export function Piano({ stage = true }: { stage?: boolean }) {
  const keys = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    keys.current.forEach((k, i) => k && (k.position.y = 0.012 - (Math.sin(c * (3.1 + (i % 3)) + i * 1.9) > 0.72 ? 0.05 : 0)));
  });
  const black = toon("#2b2338");
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.95, 0.75);
    s.lineTo(0.95, 0.75);
    s.lineTo(0.95, 0.1);
    s.quadraticCurveTo(0.85, -0.45, 0.35, -0.62);
    s.quadraticCurveTo(0.05, -1.25, -0.55, -1.2);
    s.quadraticCurveTo(-0.95, -1.15, -0.95, -0.6);
    s.lineTo(-0.95, 0.75);
    return s;
  }, []);
  const body = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2), [shape]);
  const lid = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 14 }).rotateX(Math.PI / 2), [shape]);
  return (
    <>
      <Static>
        {stage && (
          <>
            <mesh position={[0, 0.17, 0]} material={toonMap(tiled(ebonyTexture(), 6, 1))} castShadow receiveShadow>
              <cylinderGeometry args={[1.44, 1.5, 0.34, 32]} />
            </mesh>
            <mesh position={[0, 0.345, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#6b2440")} receiveShadow>
              <circleGeometry args={[1.38, 32]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
              <torusGeometry args={[1.42, 0.035, 6, 40]} />
            </mesh>
          </>
        )}
        <mesh geometry={body} position={[0, 1.32, -0.05]} material={black} castShadow receiveShadow />
        <group position={[-0.95, 1.36, -0.05]} rotation={[0, 0, 0.62]}>
          <mesh geometry={lid} position={[0.95, 0, 0]} material={black} castShadow />
          <mesh position={[0.95, -0.045, 0]} scale={[0.93, 1, 0.93]} geometry={lid} material={toon("#7a4a3a")} />
        </group>
        <mesh position={[0.62, 1.72, -0.2]} rotation={[0, 0, -0.35]} material={black}>
          <cylinderGeometry args={[0.02, 0.02, 0.85, 5]} />
        </mesh>
        <mesh position={[0, 1.325, -0.2]} scale={[0.86, 1, 0.86]} geometry={lid} material={toon(BRASS)} />
        {[[-0.78, 0.55], [0.78, 0.55], [-0.4, -0.85]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.68, z]} material={black} castShadow>
            <cylinderGeometry args={[0.1, 0.055, 0.7, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 1.18, 0.86]} material={black} castShadow>
          <boxGeometry args={[1.9, 0.12, 0.4]} />
        </mesh>
        <mesh position={[0, 1.52, 0.5]} rotation={[-0.25, 0, 0]} material={black}>
          <boxGeometry args={[0.9, 0.4, 0.04]} />
        </mesh>
        <mesh position={[0, 1.54, 0.535]} rotation={[-0.25, 0, 0]} material={toon("#f0e6cc")}>
          <planeGeometry args={[0.6, 0.34]} />
        </mesh>
      </Static>
      <group position={[0, 1.25, 0.9]}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} ref={(k) => void (keys.current[i] = k)} position={[-0.8 + i * 0.1455, 0.012, 0]} material={toon("#f7f1e0")}>
            <boxGeometry args={[0.135, 0.05, 0.3]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** The cloth hanging to the floor all round the long table (12.4 long, 5.6 wide, its top at 0), and what's laid on it. */
function TableDressing() {
  const W = 5.6;
  const L = 12.4;
  const drop = 2.12;
  const hem = useMemo(() => {
    const make = (l: number) => {
      const s = new THREE.Shape();
      const n = Math.round(l / 0.8);
      s.moveTo(-l / 2, 0);
      s.lineTo(-l / 2, -drop + 0.12);
      for (let i = 0; i < n; i++) {
        const a = -l / 2 + (i * l) / n;
        s.quadraticCurveTo(a + l / n / 2, -drop - 0.12, a + l / n, -drop + 0.12);
      }
      s.lineTo(l / 2, 0);
      s.lineTo(-l / 2, 0);
      const g = new THREE.ShapeGeometry(s, 6);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
      return g;
    };
    return { side: make(L), end: make(W) };
  }, []);
  const cloth = toonMap(tiled(clothTexture(), 1, 1), "#cfc3ae");
  const leafCloth = skin(clothTexture());
  // (Out along +z from the table's end, down to the floor 2 below: the ramp's own profile.)
  const skirt = useMemo(() => wallGeometry([[0, 0], [0.92, -0.22], [3.68, -1.78], [4.55, -2], [0, -2]]), []);
  const setting = (x: number, z: number, turn: number, i: number) => (
    <group key={i} position={[x, 0.004, z]} rotation={[0, turn, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={toon("#c3b9d6")} receiveShadow>
        <circleGeometry args={[0.3, 20]} />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f6f1e6")} receiveShadow>
        <ringGeometry args={[0, 0.2, 20]} />
      </mesh>
      {[-0.4, 0.4].map((s) => (
        <mesh key={s} position={[s, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#aab3ca")}>
          <planeGeometry args={[0.045, 0.42]} />
        </mesh>
      ))}
    </group>
  );
  return (
    <Static>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={hem.side} position={[s * (W / 2 + 0.012), 0.002, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={cloth} castShadow receiveShadow />
      ))}
      <mesh geometry={hem.end} position={[0, 0.002, -L / 2 - 0.012]} rotation={[0, Math.PI, 0]} material={cloth} castShadow receiveShadow />
      {/* Under the leaf that's let down as a ramp. */}
      {[-1, 1].map((k) => (
        <mesh key={k} geometry={skirt} position={[k * (W / 2 + 0.012), 0, L / 2]} rotation={[0, -Math.PI / 2, 0]} material={leafCloth} receiveShadow />
      ))}
      {/* Laid for twelve, flush with the cloth: nobody's coming. */}
      {[-5, -3, -1, 1, 3, 5].flatMap((z, i) => [setting(-W / 2 + 0.42, z, Math.PI / 2, i * 2), setting(W / 2 - 0.42, z, -Math.PI / 2, i * 2 + 1)])}
    </Static>
  );
}

/** A tall brass mesh screen, 9.2 wide. */
function Fireguard() {
  const brass = toon(BRASS);
  const H = 1.35;
  const mesh = useMemo(() => new THREE.MeshToonMaterial({ color: "#3a3040", transparent: true, opacity: 0.45, side: THREE.DoubleSide, gradientMap: toonGradient(), depthWrite: false }), []);
  return (
    <Static>
      <mesh position={[0, H / 2, 0]} material={mesh}>
        <planeGeometry args={[9.2, H]} />
      </mesh>
      {[0.05, H - 0.04].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} material={brass} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 9.2, 8]} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[-4.6 + i * 1.84, 0, 0]}>
          <mesh position={[0, H / 2 + 0.05, 0]} material={brass} castShadow>
            <cylinderGeometry args={[0.05, 0.05, H + 0.1, 8]} />
          </mesh>
          <mesh position={[0, H + 0.16, 0]} material={brass}>
            <sphereGeometry args={[0.095, 10, 8]} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 27 }, (_, i) => (
        <mesh key={i} position={[-4.42 + i * 0.34, H / 2, 0]} material={toon(BRASS_DARK)}>
          <boxGeometry args={[0.018, H - 0.1, 0.018]} />
        </mesh>
      ))}
    </Static>
  );
}
