"use client";

// The mansion's playing pieces. What they do to a ball is in rules.ts; this is
// what they look like while they do it (the same clock drives both).
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { GravePiece, HauntPropPiece, HauntedPiece, KnockerPiece, SlabPiece, StairsPiece } from "../holes/hauntedTypes";
import { PHYSICS_STEP } from "../constants";
import { SURFACE_GROUPS } from "../groups";
import { useKinematicTrack } from "../kinematics";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { Corner } from "./Banks";
import { hauntFx, houseFront, sinceHaunt } from "./fx";
import { DIG, FACE, HANDS, batSpot, batter, mouthOf } from "./rules";
import { flight, slideAt, stepAt } from "./stairs";
import { ebonyTexture, epitaphTexture, graveyardTexture, hallTexture, windowTexture, tiled } from "./textures";
import { Bone, Skeleton } from "./Skeleton";
import { Flames, Halo, shining } from "./Glow";
import { Crow } from "./Estate";
import { Spear, IRON } from "./IronGate";
import { Blocks, Bookcase, Bookdoor, Goldbook, JackBox, NightProp, Passage, Portrait, Train } from "./NightPieces";
import { Coffin, CrashPiano, Ferry, Lids, Newel } from "./BelowPieces";
import { Bell, Gargoyle, Gear, Pendulum, Puffer } from "./HighPieces";
import { Acid, Arc, Keys, Machine, Mirror, Moonbeam, Pipes } from "./HiddenPieces";
import { Armour, Axe, Butler, Dance, Glider, Hound, RoomProp, Trapdoor } from "./RoomPieces";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
/** 0 before a, up to 1 by b. */
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));

const EARTH = "#4a3a3c";

/** The inside of a grave: four earth walls and a floor, `d` deep, just under an opening w × l. */
function Pit({ w, l, d = 1.05 }: { w: number; l: number; d?: number }) {
  const side = toon("#5a4644");
  return (
    <>
      <mesh position={[0, -d, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#1a1420")}>
        <planeGeometry args={[w, l]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[(s * w) / 2, -d / 2 - 0.005, 0]} rotation={[0, (-s * Math.PI) / 2, 0]} material={side}>
            <planeGeometry args={[l, d]} />
          </mesh>
          <mesh position={[0, -d / 2 - 0.005, (s * l) / 2]} rotation={[0, s > 0 ? Math.PI : 0, 0]} material={toon("#453538")}>
            <planeGeometry args={[w, d]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the slab by the gates

function Slab({ piece }: { piece: SlabPiece }) {
  const showcase = useContext(ShowcaseContext);
  const [w, l] = piece.size;
  const lid = useRef<THREE.Group>(null);
  const man = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const lidMat = useMemo(() => {
    const top = toonMap(epitaphTexture("Mr Bones", "Light sleeper"));
    const edge = toon("#6f7384");
    return [edge, edge, top, edge, edge, edge];
  }, []);
  const hit = DIG.lid + DIG.lift;
  const cup = useGame((g) => g.hole.cup);
  const stance = batter(piece, cup);
  const bat = batSpot(piece, cup);
  const flash = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (showcase || !lid.current || !man.current) return;
    const t = sinceHaunt("dug", gameRefs.physTime);
    const away = ramp(t, 0.05, DIG.lid) * (1 - ramp(t, hit + 2.6, hit + 3.2));
    // Now and then the lid gives a little rattle, and that's all the warning there is.
    const c = clock.elapsedTime % 11;
    const rattle = t > 10 && c < 0.7 ? Math.sin(c * 70) * 0.012 * Math.sin((c / 0.7) * Math.PI) : 0;
    lid.current.position.x = away * -1.35;
    lid.current.rotation.z = rattle * 1.2 + away * 0.12;
    lid.current.position.y = Math.abs(rattle) + away * 0.14;
    const up = ramp(t, DIG.lid * 0.7, DIG.lid + 0.45) * (1 - ramp(t, hit + 1.9, hit + 2.7));
    man.current.visible = up > 0.01;
    man.current.position.y = -1.9 + up * 1.85;
    if (arms.current) {
      // Wind up over his shoulder, right round through the ball (it's dead in front of
      // him, blade square, as it lands), and up over the other one. Then lean on it, pleased.
      const wind = ramp(t, DIG.lid + 0.3, hit - 0.35);
      const swing = ramp(t, hit - 0.19, hit + 0.19);
      const rest = ramp(t, hit + 0.9, hit + 1.4);
      const round = (-2.2 * wind + (2.2 * wind + 2.2) * swing) * (1 - rest);
      const lift = (0.75 * wind * (1 - Math.sin(Math.min(1, swing) * Math.PI)) + (1 - wind) * -0.9) * (1 - rest) - 0.9 * rest;
      arms.current.rotation.set(-lift, round * 0.7, 0, "YXZ");
      man.current.rotation.set(0, stance.yaw + round * 0.3, 0);
    }
    if (flash.current) {
      const f = (t - hit) / 0.16;
      flash.current.visible = f >= 0 && f < 1;
      flash.current.scale.setScalar(0.5 + f * 1.1);
    }
    if (head.current) {
      head.current.rotation.y = -0.3 * ramp(t, hit, hit + 0.3) + Math.sin(t * 6) * 0.08;
      head.current.rotation.x = -0.35 * ramp(t, hit, hit + 0.25) * (1 - ramp(t, hit + 1.1, hit + 1.5));
    }
    if (jaw.current) jaw.current.position.y = -0.27 - (t > hit + 0.9 && t < hit + 2 ? Math.abs(Math.sin(t * 16)) * 0.08 : 0);
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Pit w={w - 0.2} l={l - 0.2} />
      <group ref={lid}>
        <mesh position={[0, -0.036, 0]} material={lidMat} receiveShadow castShadow>
          <boxGeometry args={[w, 0.09, l]} />
        </mesh>
      </group>
      <group ref={man} visible={false} position={[stance.x - piece.at[0], -1.9, stance.z - piece.at[2]]}>
        <Skeleton arms={arms} head={head} jaw={jaw} />
      </group>
      {/* Crack! */}
      <group ref={flash} visible={false} position={[bat[0] - piece.at[0], bat[1] - piece.at[1], bat[2] - piece.at[2]]} rotation={[0, stance.yaw, 0]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 4) * 0.3, Math.sin((i * Math.PI) / 4) * 0.3, 0.1]} rotation={[0, 0, (i * Math.PI) / 4 - Math.PI / 2]} material={shining(i % 2 ? "#ffd23a" : "#fff6d0")}>
            <coneGeometry args={[0.05, i % 2 ? 0.22 : 0.36, 4]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the open graves

/** A bony forearm reaching up out of the ground, fingers and all. */
function Hand({ side }: { side: number }) {
  return (
    <group rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
      <Bone a={[0, -0.7, 0]} b={[0, 0, 0]} r={0.045} />
      <mesh position={[0, 0.06, 0]} scale={[1, 0.8, 0.5]} material={toon("#efe7d2")} castShadow>
        <sphereGeometry args={[0.11, 10, 8]} />
      </mesh>
      {[-0.09, -0.03, 0.03, 0.09].map((x, i) => (
        <Bone key={x} a={[x, 0.12, 0]} b={[x * 1.5, 0.3 - Math.abs(i - 1.5) * 0.025, 0.06]} r={0.018} />
      ))}
      <Bone a={[0.1, 0.04, 0.02]} b={[0.19, 0.14, 0.08]} r={0.02} />
    </group>
  );
}

function Grave({ piece }: { piece: GravePiece }) {
  const showcase = useContext(ShowcaseContext);
  const [w, l] = piece.size;
  const hands = useRef<(THREE.Group | null)[]>([]);
  const filling = useRef<THREE.Group>(null);
  const mole = useRef<THREE.Group>(null);
  /** Is this the grave the ball last went into, and is it the one it came out of? */
  const near = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.7;
  useFrame(({ clock }) => {
    if (showcase) return;
    const now = gameRefs.physTime;
    const mine = near(hauntFx.from, piece.at);
    const shoved = mine ? sinceHaunt("shoved", now) : 1e6;
    const t = piece.named ? Math.min(sinceHaunt("handed", now), shoved) : shoved;
    // Where it's going, underground.
    const others = useGame.getState().hole.pieces.find((p) => p.kind === "grave" && !p.named) as GravePiece | undefined;
    const exit = piece.named && t === shoved && others ? others.out : piece.out;
    // The hands of the grave that throws it: every grave but the named one asks if it's the one.
    const out = HANDS.grab + HANDS.under;
    const named = useGame.getState().hole.pieces.find((p) => p.kind === "grave" && p.named) as GravePiece | undefined;
    const thrower = !piece.named && !!named && near(named.out, piece.at);
    const tossT = thrower ? sinceHaunt("handed", now) - out : 1e6;
    hands.current.forEach((h, i) => {
      if (!h) return;
      const s = i ? 1 : -1;
      const c = clock.elapsedTime * 1.3 + i * 2 + piece.at[0];
      // Waiting: they wave about just under the edge. Fingers show, if you're looking.
      let y = -0.32 + Math.sin(c) * 0.1;
      let x = s * (w * 0.27);
      let tilt = Math.sin(c * 1.4) * 0.16;
      if (t < 1.2) {
        const g = ramp(t, 0, 0.14) * (1 - ramp(t, 0.3, HANDS.grab + 0.1));
        y += g * 0.62 - ramp(t, 0.3, 0.7) * 0.7;
        x *= 1 - g * 0.5;
        tilt = s * g * 0.5;
      } else if (tossT > -0.5 && tossT < 1.6) {
        const g = ramp(tossT, -0.35, 0.02) * (1 - ramp(tossT, 0.9, 1.5));
        y += g * 0.85;
        x *= 1 - g * 0.35;
        tilt = s * -g * 0.3 + (tossT > 0.2 ? Math.sin(tossT * 14) * 0.35 * g : 0);
      }
      h.position.set(x, y, tossT < 1.6 && tossT > -0.5 ? 0 : i * 0.5 - 0.25);
      h.rotation.z = tilt;
      h.visible = (filling.current?.userData.up ?? 0) < 0.4;
    });
    // Filled in, once this player's had their first putt.
    const g = useGame.getState();
    const b = g.balls[g.current];
    const shut = !!b && (b.strokes > 1 || (b.strokes === 1 && g.phase !== "rolling" && g.phase !== "holeDone"));
    if (filling.current) {
      const k = filling.current.userData;
      k.up = clamp((k.up ?? 0) + (shut ? 0.03 : -0.05));
      filling.current.position.y = -0.7 + ease(k.up) * 0.7;
      filling.current.visible = k.up > 0.01;
    }
    // The ball going along underground: a molehill on the move.
    if (mole.current) {
      const u = (t - HANDS.grab) / HANDS.under;
      mole.current.visible = u > 0 && u < 1;
      if (u > 0 && u < 1) {
        mole.current.position.set(piece.at[0] + (exit[0] - piece.at[0]) * u, -0.1 + Math.abs(Math.sin(u * 30)) * 0.05, piece.at[2] + (exit[2] - piece.at[2]) * u);
        mole.current.rotation.y = u * 14;
      }
    }
  });
  return (
    <>
      <group position={piece.at} rotation={[0, piece.rotation, 0]}>
        <Pit w={w} l={l} />
        {[0, 1].map((i) => (
          <group key={i} ref={(h) => void (hands.current[i] = h)} position={[(i ? 1 : -1) * w * 0.27, -0.32, 0]}>
            <Hand side={i ? 1 : -1} />
          </group>
        ))}
        <group ref={filling} visible={false} position={[0, -0.7, 0]}>
          {/* Turfed over: plainly not a hole any more. */}
          <mesh position={[0, -0.033, 0]} material={toon("#8a6a4c")} receiveShadow>
            <boxGeometry args={[w, 0.068, l]} />
          </mesh>
          <mesh position={[0, -0.029, 0]} material={toon("#6fae62")} receiveShadow>
            <boxGeometry args={[w - 0.2, 0.068, l - 0.2]} />
          </mesh>
          {/* Somebody's left a wreath. */}
          <mesh position={[0, 0.02, -l * 0.32]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#3f6b45")}>
            <torusGeometry args={[0.22, 0.045, 6, 16]} />
          </mesh>
        </group>
        {/* Spoil heaped along one side. */}
        <Static>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[w / 2 + 0.13 + (i % 2) * 0.05, -0.03, -l * 0.42 + i * l * 0.14]} scale={[1.1, 0.42 + (i % 3) * 0.12, 1.3]} material={toon(i % 2 ? EARTH : "#594648")} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.15, 0]} />
            </mesh>
          ))}
        </Static>
      </group>
      <group ref={mole} visible={false}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.3) * 0.14, 0.02, Math.sin(i * 1.3) * 0.14]} material={toon(i % 2 ? EARTH : "#594648")}>
            <dodecahedronGeometry args={[0.17, 0]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// ------------------------------------------------------------------ headstones, tombs and the angel

const stoneShape = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w * 0.42);
  s.absarc(0, h - w * 0.42, w / 2, 0, Math.PI, false);
  s.lineTo(-w / 2, 0);
  return s;
};
const stoneCache = new Map<string, { body: THREE.BufferGeometry; face: THREE.BufferGeometry }>();
function stoneGeometry(w: number, h: number, d: number) {
  const key = `${w}:${h}:${d}`;
  let g = stoneCache.get(key);
  if (!g) {
    const shape = stoneShape(w, h);
    const body = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 10 });
    body.translate(0, 0, -d / 2);
    const face = new THREE.ShapeGeometry(stoneShape(w - 0.04, h - 0.02), 10);
    const uv = face.attributes.uv as THREE.BufferAttribute;
    const top = h + w * 0.08;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / top);
    face.translate(0, 0, d / 2 + 0.034);
    stoneCache.set(key, (g = { body, face }));
  }
  return g;
}

export function Headstone({ name, line, w = 0.86, h = 1.3, d = 0.15 }: { name: string; line?: string; w?: number; h?: number; d?: number }) {
  const g = stoneGeometry(w, h, d);
  return (
    <>
      <mesh geometry={g.body} material={toon("#7a7e8f")} castShadow receiveShadow />
      <mesh geometry={g.face} material={toonMap(epitaphTexture(name, line))} receiveShadow />
    </>
  );
}

/** The stone at the head of a grave. "@" is whoever's putting. */
function NamedStone({ text }: { text: string }) {
  const you = useGame((s) => s.players[s.current]?.name);
  const name = text === "@" ? you || "You" : text;
  return <Headstone name={name} line={text === "@" ? "Any minute now" : text.startsWith("Old") ? "At last" : "Not amused"} />;
}

/** A weeping angel on a plinth. When nobody's moving, its head follows the ball. */
function Angel({ scale = 1 }: { scale?: number }) {
  const showcase = useContext(ShowcaseContext);
  const head = useRef<THREE.Group>(null);
  const me = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    if (showcase || !head.current || !me.current) return;
    const b = gameRefs.ball;
    if (!b?.isEnabled() || useGame.getState().phase === "rolling") return;
    const p = b.translation();
    me.current.worldToLocal(v.set(p.x, p.y, p.z));
    const want = Math.max(-1.25, Math.min(1.25, Math.atan2(v.x, v.z)));
    head.current.rotation.y += (want - head.current.rotation.y) * (1 - Math.exp(-dt * 0.5));
  });
  const stone = toon("#9a9eb0");
  const dark = toon("#787c90");
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.5, 0.95, 0.42, 1.5);
    s.quadraticCurveTo(0.86, 1.15, 0.8, 0.5);
    s.quadraticCurveTo(0.78, 0.2, 0.62, -0.1);
    s.quadraticCurveTo(0.6, -0.55, 0.36, -0.95);
    s.quadraticCurveTo(0.1, -0.55, 0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
  }, []);
  const robe = useMemo(
    () => new THREE.LatheGeometry([[0.62, 0], [0.56, 0.25], [0.44, 0.8], [0.34, 1.3], [0.36, 1.6], [0.3, 1.85], [0.12, 1.98], [0, 2]].map(([x, y]) => new THREE.Vector2(x, y)), 14),
    [],
  );
  return (
    <group ref={me} scale={scale}>
      <Static>
        <mesh position={[0, 0.2, 0]} material={toonMap(tiled(graveyardTexture(), 3, 1))} castShadow receiveShadow>
          <cylinderGeometry args={[1.08, 1.12, 0.46, 8]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} material={dark} castShadow receiveShadow>
          <cylinderGeometry args={[0.82, 0.98, 0.18, 8]} />
        </mesh>
        <mesh geometry={robe} position={[0, 0.58, 0]} material={stone} castShadow receiveShadow />
        {/* Folds in the robe. */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = -1.4 + i * 0.35;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.47, 1.18, Math.cos(a) * 0.47]} rotation={[-0.17 * Math.cos(a), 0, 0.17 * Math.sin(a)]} material={dark}>
              <cylinderGeometry args={[0.018, 0.034, 1.15, 5]} />
            </mesh>
          );
        })}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh geometry={wing} position={[s * 0.1, 2, -0.3]} rotation={[0.1, s * -0.42, s * -0.06]} scale={[s, 1, 1]} material={stone} castShadow />
            {[0.25, 0.42, 0.58].map((x, k) => (
              <mesh key={x} position={[s * (0.14 + x), 1.62 + k * 0.05, -0.22 - x * 0.28]} rotation={[0.1, s * -0.42, s * 0.14]} material={dark}>
                <boxGeometry args={[0.02, 1.05 - k * 0.12, 0.12]} />
              </mesh>
            ))}
            {/* Hands up to its face. */}
            <Limb a={[s * 0.33, 2.3, 0.05]} b={[s * 0.36, 1.95, 0.34]} r={0.1} />
            <Limb a={[s * 0.36, 1.95, 0.34]} b={[s * 0.11, 2.42, 0.42]} r={0.075} />
          </group>
        ))}
      </Static>
      <group ref={head} position={[0, 2.72, 0.06]}>
        <Static>
          <group rotation={[0.28, 0, 0]}>
            <mesh material={stone} castShadow scale={[0.92, 1.08, 1]}>
              <sphereGeometry args={[0.24, 16, 12]} />
            </mesh>
            <mesh position={[0, 0.03, -0.06]} material={dark} scale={[1.05, 1, 1]}>
              <sphereGeometry args={[0.245, 14, 10, 0, Math.PI * 2, 0, 1.7]} />
            </mesh>
            <mesh position={[0, -0.02, 0.235]} material={stone}>
              <coneGeometry args={[0.03, 0.1, 4]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.09, 0.03, 0.205]} material={toon("#4d5066")} scale={[1.2, 0.65, 0.5]}>
                <sphereGeometry args={[0.045, 8, 6]} />
              </mesh>
            ))}
          </group>
        </Static>
      </group>
    </group>
  );
}

function Limb({ a, b, r }: { a: [number, number, number]; b: [number, number, number]; r: number }) {
  const from = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(from);
  return (
    <mesh position={from.clone().addScaledVector(d, 0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())} material={toon("#9a9eb0")} castShadow>
      <capsuleGeometry args={[r, d.length(), 3, 8]} />
    </mesh>
  );
}

function ChestTomb({ text }: { text: string }) {
  const stone = toonMap(tiled(graveyardTexture(), 1.3, 1));
  return (
    <Static>
      <mesh position={[0, 0.07, 0]} material={toon("#6a6e80")} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.16, 3]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} material={stone} castShadow receiveShadow>
        <boxGeometry args={[0.98, 0.78, 2.6]} />
      </mesh>
      {[-1, 1].map((x) => [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 0.5, 0.5, z * 1.3]} material={toon("#9296a8")} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.8, 8]} />
        </mesh>
      )))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.502, 0.5, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={toonMap(epitaphTexture(text, "Room for one more"))}>
          <planeGeometry args={[0.9, 0.66]} />
        </mesh>
      ))}
      {/* The lid's been moved. */}
      <mesh position={[0.05, 0.96, 0]} rotation={[0, 0.07, 0.02]} material={toon("#8d91a3")} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.16, 2.98]} />
      </mesh>
      <group position={[0.02, 1.04, -0.85]}>
        <mesh material={toon("#7a7e90")} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.12, 10]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} material={toon("#9296a8")} castShadow>
          <sphereGeometry args={[0.25, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.64, 0]} material={toon("#7a7e90")} castShadow>
          <coneGeometry args={[0.17, 0.26, 10]} />
        </mesh>
      </group>
    </Static>
  );
}

function GraveRail() {
  const iron = toon(IRON);
  return (
    <Static>
      {[-0.86, 0.86].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.32, -0.12]} material={iron} castShadow>
            <boxGeometry args={[0.045, 0.045, 3.25]} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <group key={i} position={[x, 0, -1.72 + i * 0.46]}>
              <mesh position={[0, 0.2, 0]} material={iron} castShadow>
                <cylinderGeometry args={[0.02, 0.02, 0.4, 5]} />
              </mesh>
              <Spear at={[0, 0.47, 0]} s={0.75} />
            </group>
          ))}
        </group>
      ))}
    </Static>
  );
}

function BootScraper() {
  const iron = toon("#3a3848");
  return (
    <Static>
      {[-0.52, 0.52].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.2, 0]} material={iron} castShadow>
            <boxGeometry args={[0.07, 0.42, 0.1]} />
          </mesh>
          <mesh position={[0, 0.46, 0]} rotation={[0, Math.PI / 2, 0]} material={iron} castShadow>
            <torusGeometry args={[0.08, 0.028, 6, 14]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.17, 0]} material={toon("#565468")} castShadow>
        <boxGeometry args={[1.04, 0.3, 0.05]} />
      </mesh>
    </Static>
  );
}

/** What's blown into the churchyard, and who's come to look: leaves (flat enough to putt over), candles on the tomb, and a crow. */
function Yard() {
  const hole = useGame((g) => g.hole);
  const leaves = useMemo(() => {
    const leaf = new THREE.Shape();
    leaf.moveTo(0, -0.09);
    leaf.quadraticCurveTo(0.075, -0.01, 0, 0.1);
    leaf.quadraticCurveTo(-0.075, -0.01, 0, -0.09);
    const flat = new THREE.ShapeGeometry(leaf, 4).rotateX(-Math.PI / 2);
    let s = 41;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const open = hole.pieces.filter((p) => p.kind === "grave").map((p) => [p.at[0], p.at[2]]);
    const spots: [number, number, number, number, number][] = [];
    // Blown up against the kerbs, mostly.
    for (let n = 0; n < 900 && spots.length < 90; n++) {
      const x = 15.9 + r() * 16.2;
      const z = -16.6 + r() * 16.7;
      // (The south-west side runs slantwise, from [27.5, 0.5] to [15.5, -10.5].)
      const slant = ((x - 15.5) * 11 - (z + 10.5) * 12) / 16.3;
      const edge = Math.min(32.5 - x, x - 15.5, z + 17, 0.5 - z, slant) - 0.35;
      if (edge < 0 || r() > Math.exp(-edge * 0.8) + 0.12) continue;
      if (open.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 2)) continue;
      spots.push([x, z, r() * 6.3, 0.8 + r() * 0.7, Math.floor(r() * 4)]);
    }
    return { flat, spots };
  }, [hole]);
  return (
    <>
      <Static>
        {leaves.spots.map(([x, z, a, k, c], i) => (
          <mesh key={i} geometry={leaves.flat} position={[x, 0.008 + (i % 5) * 0.0012, z]} rotation={[0, a, 0]} scale={k} material={toon(["#c8662c", "#a8482a", "#d79a3a", "#7d3f2c"][c])} receiveShadow />
        ))}
        {CANDLES.map(([x, z, h]) => (
          <mesh key={x} position={[x, 1.04 + h / 2, z]} material={toon("#f3ead2")} castShadow>
            <cylinderGeometry args={[0.05, 0.06, h, 8]} />
          </mesh>
        ))}
      </Static>
      <Flames at={CANDLES.map(([x, z, h]) => [x, 1.12 + h, z])} size={0.15} />
      <Halo at={[20.6, 1.5, -11.9]} size={3} strength={0.5} />
      <Crow at={[THROWN[0], 1.3, THROWN[1]]} />
    </>
  );
}
const CANDLES = [[20.45, -12.05, 0.2], [20.72, -12.15, 0.3], [20.6, -11.8, 0.14]] as const;
/** On top of Old Mr Crisp's stone. */
const THROWN = [21.5 - Math.sin(0.47) * 1.95, -7.75 - Math.cos(0.47) * 1.95] as const;

function HauntProp({ piece }: { piece: HauntPropPiece }) {
  let what: React.ReactNode = null;
  if (piece.item === "angel") what = <Angel scale={piece.scale} />;
  else if (piece.item === "headstone") what = <NamedStone text={piece.text ?? ""} />;
  else if (piece.item === "tomb") what = <ChestTomb text={piece.text ?? ""} />;
  else if (piece.item === "graverail") what = <GraveRail />;
  else if (piece.item === "scraper") what = <BootScraper />;
  else if (piece.item === "globe" || piece.item === "bust" || piece.item === "dollshouse" || piece.item === "nook") what = <NightProp item={piece.item} size={piece.size} />;
  else if (piece.item === "yard") what = <Yard />;
  else if (piece.item === "corner") what = <Corner size={piece.size ?? 3} look={piece.look ?? "urn"} />;
  else what = <RoomProp item={piece.item} />;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      {what}
    </group>
  );
}

// ------------------------------------------------------------------ the front door

const BRASS = "#d9a441";
const BRASS_DARK = "#9a6a26";
const BRASS_LIT = "#f3cc6e";

/** The knocker: a brass face a yard across, asleep with his mouth open. */
function Knocker({ piece }: { piece: KnockerPiece }) {
  const showcase = useContext(ShowcaseContext);
  const face = useRef<THREE.Group>(null);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const brows = useRef<(THREE.Mesh | null)[]>([]);
  const cheeks = useRef<(THREE.Mesh | null)[]>([]);
  const mouth = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const bell = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const zeds = useRef<(THREE.Group | null)[]>([]);
  const m = mouthOf(piece);
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) }), []);
  useFrame(({ clock }) => {
    if (showcase || !face.current) return;
    face.current.visible = houseFront.k > 0.2;
    if (door.current) door.current.visible = face.current.visible;
    const now = gameRefs.physTime;
    const c = clock.elapsedTime;
    const woken = hauntFx.event === "rung" || hauntFx.event === "grumbled" || hauntFx.event === "spat";
    const t = woken ? now - hauntFx.at : 1e6;
    const cross = hauntFx.event !== "rung";
    const rang = hauntFx.event !== "spat";
    const total = rang ? FACE.wake + FACE.lick + FACE.swallow + (cross ? 0.4 : FACE.gulp + FACE.cough) : FACE.chew + 0.4;
    const awake = woken ? ramp(t, rang ? 0.35 : 0, rang ? 0.6 : 0.12) * (1 - ramp(t, total + 1.6, total + 2.6)) : 0;
    // Snoring: in... and out.
    const snore = (1 - awake) * (0.5 + 0.5 * Math.sin(c * 1.5));
    let open = 0.25 + snore * 0.4;
    let bulge = 0;
    if (awake > 0) {
      const lickAt = FACE.wake;
      const shutAt = lickAt + FACE.lick + FACE.swallow;
      if (rang) {
        open = ramp(t, lickAt - 0.15, lickAt) * (1 - ramp(t, shutAt - 0.05, shutAt + 0.08));
        if (!cross) {
          bulge = ramp(t, shutAt, shutAt + 0.15) * (1 - ramp(t, shutAt + FACE.gulp - 0.1, shutAt + FACE.gulp + 0.08)) * (0.75 + 0.25 * Math.sin(t * 17));
          open += ramp(t, shutAt + FACE.gulp - 0.06, shutAt + FACE.gulp + 0.02) * (1 - ramp(t, shutAt + FACE.gulp + 0.3, shutAt + FACE.gulp + 0.8));
        } else open += ramp(t, shutAt, shutAt + 0.05) * (1 - ramp(t, shutAt + 0.4, shutAt + 0.8));
      } else open = 1 - ramp(t, 0.12, 0.2) + ramp(t, FACE.chew - 0.03, FACE.chew + 0.03) * (1 - ramp(t, FACE.chew + 0.4, FACE.chew + 0.8));
      open = Math.max(open, 0.06);
    }
    if (mouth.current) mouth.current.scale.set(1 - open * 0.12, Math.max(0.05, open), 1);
    cheeks.current.forEach((k) => k?.scale.setScalar(1 + bulge * 0.75));
    lids.current.forEach((l) => void (l && (l.rotation.x = 0.35 - awake * (cross ? 1.05 : 1.5))));
    brows.current.forEach((b, i) => {
      if (!b) return;
      const s = i ? 1 : -1;
      b.rotation.z = s * (-0.22 + awake * (cross ? 0.75 : -0.25));
      b.position.y = 0.52 + awake * (cross ? -0.06 : 0.1) + snore * 0.02;
    });
    const p = gameRefs.ball?.translation();
    if (p) {
      const yaw = Math.max(-0.8, Math.min(0.8, Math.atan2(p.x - piece.at[0], p.z - piece.at[2])));
      eyes.current.forEach((e) => e?.rotation.set(0.25, yaw, 0));
    }
    face.current.scale.setScalar(1 + snore * 0.02 + bulge * 0.04);
    face.current.rotation.z = awake > 0 && t < total ? Math.sin(t * 23) * 0.025 * (bulge + (rang && t < FACE.wake ? 1 : 0)) : 0;
    if (tongue.current) {
      const k = rang ? ramp(t, FACE.wake, FACE.wake + FACE.lick) * (1 - ramp(t, FACE.wake + FACE.lick, FACE.wake + FACE.lick + FACE.swallow)) : 0;
      tongue.current.visible = k > 0.01;
      if (k > 0.01) {
        v.a.set(0, 0, 0.02);
        v.b.set(hauntFx.from[0] - m[0], hauntFx.from[1] - m[1], hauntFx.from[2] - m[2]).multiplyScalar(k);
        const len = v.b.length() || 0.01;
        tongue.current.position.copy(v.b).multiplyScalar(0.5).add(v.a);
        tongue.current.quaternion.setFromUnitVectors(v.up, v.b.divideScalar(len));
        tongue.current.scale.set(1, len, 1);
      }
    }
    if (bell.current) bell.current.rotation.x = rang && t < 2.4 ? Math.sin(t * 19) * 0.7 * Math.exp(-t * 1.6) : Math.sin(c * 0.9) * 0.03;
    zeds.current.forEach((z, i) => {
      if (!z) return;
      const u = (c * 0.24 + i / 3) % 1;
      z.visible = awake < 0.1;
      z.position.set(0.62 + u * 0.5 + Math.sin(u * 9) * 0.07, 0.55 + u * 1.1, 0.35);
      z.scale.setScalar((0.35 + u * 0.75) * Math.min(1, (1 - u) * 4));
      z.rotation.z = Math.sin(u * 7) * 0.25;
    });
  });
  const brass = toon(BRASS);
  const dark = toon(BRASS_DARK);
  const lit = toon(BRASS_LIT);
  const w = piece.width;
  const H = 4.5;
  const wood = toonMap(tiled(ebonyTexture(), 0.5, 1));
  const [bx, by, bz] = piece.bell;
  return (
    <>
      <group ref={door} position={piece.at} userData={{ noCam: true, noFade: true }}>
        <Static>
          {/* The door, its frame and the fanlight over it. */}
          <mesh position={[0, H / 2, 0.1]} material={toon("#6e2035")} castShadow receiveShadow>
            <boxGeometry args={[w, H, 0.16]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              {[
                [3.35, 1.7],
                [0.62, 0.95],
              ].map(([y, h]) => (
                <group key={y} position={[(s * w) / 4, y, 0.19]}>
                  <mesh material={toon("#4d1427")}>
                    <boxGeometry args={[w * 0.36, h, 0.03]} />
                  </mesh>
                  <mesh position={[0, 0, 0.02]} material={toon("#7f2b42")}>
                    <boxGeometry args={[w * 0.28, h - 0.22, 0.04]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[s * (w / 2 + 0.2), H / 2 + 0.1, 0.16]} material={wood} castShadow receiveShadow>
                <boxGeometry args={[0.42, H + 0.3, 0.4]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, H + 0.12, 0.18]} material={wood} castShadow>
            <boxGeometry args={[w + 1, 0.34, 0.5]} />
          </mesh>
          <mesh position={[0, H + 0.28, 0.12]} material={shining(windowTexture())}>
            <circleGeometry args={[w / 2, 20, 0, Math.PI]} />
          </mesh>
          <mesh position={[0, H + 0.28, 0.16]} material={toon("#35232f")}>
            <torusGeometry args={[w / 2 + 0.08, 0.13, 6, 24, Math.PI]} />
          </mesh>
          {[0.6, 1.2, 1.95, 2.55].map((a) => (
            <mesh key={a} position={[Math.cos(a) * w * 0.25, H + 0.28 + Math.sin(a) * w * 0.25, 0.15]} rotation={[0, 0, a]} material={toon("#35232f")}>
              <boxGeometry args={[w / 2, 0.06, 0.04]} />
            </mesh>
          ))}
        </Static>
      </group>
      <Halo at={[piece.at[0], piece.at[1] + H + 0.9, piece.at[2] + 0.5]} size={4.5} strength={0.35} />

      {/* Him. */}
      <group ref={face} userData={{ noCam: true, noFade: true }} position={[m[0], m[1] + 0.55, m[2] - 0.2]}>
        <Static>
          <mesh scale={[0.95, 1.12, 0.34]} material={brass} castShadow>
            <sphereGeometry args={[1, 24, 18]} />
          </mesh>
          {/* A mane of brass curls. */}
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sin(a) * 1, Math.cos(a) * 1.18, -0.02]} rotation={[0, 0, -a + 0.5]} scale={[1, 1.35, 0.8]} material={i % 2 ? dark : brass} castShadow>
                <sphereGeometry args={[0.21, 10, 8]} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.12, 0.36]} scale={[1, 0.9, 1]} material={lit} castShadow>
            <sphereGeometry args={[0.19, 14, 10]} />
          </mesh>
          <mesh position={[0, 0.34, 0.31]} rotation={[0.2, 0, 0]} material={brass}>
            <capsuleGeometry args={[0.1, 0.28, 4, 10]} />
          </mesh>
          {/* A moustache he's proud of. */}
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.24, -0.13, 0.37]} rotation={[0, 0, s * -0.45]} scale={[1.9, 0.75, 0.8]} material={dark} castShadow>
                <sphereGeometry args={[0.14, 12, 8]} />
              </mesh>
              <mesh position={[s * 0.52, -0.12, 0.3]} rotation={[0, 0, s > 0 ? 0.2 : Math.PI - 0.2]} material={dark}>
                <torusGeometry args={[0.1, 0.045, 7, 14, Math.PI * 1.4]} />
              </mesh>
              {/* The ring goes through his ears. */}
              <mesh position={[s * 0.98, 0.1, 0.12]} material={lit}>
                <sphereGeometry args={[0.13, 10, 8]} />
              </mesh>
            </group>
          ))}
        </Static>
        {[-1, 1].map((s, i) => (
          <group key={s}>
            <mesh ref={(k) => void (cheeks.current[i] = k)} position={[s * 0.52, -0.02, 0.24]} material={lit} castShadow>
              <sphereGeometry args={[0.2, 14, 10]} />
            </mesh>
            <group position={[s * 0.34, 0.33, 0.24]}>
              <group ref={(k) => void (eyes.current[i] = k)}>
                <mesh material={toon("#fdf6e2")}>
                  <sphereGeometry args={[0.165, 14, 10]} />
                </mesh>
                <mesh position={[0, 0, 0.13]} scale={[1, 1, 0.5]} material={toon("#2c1a10")}>
                  <sphereGeometry args={[0.075, 10, 8]} />
                </mesh>
              </group>
              <group ref={(k) => void (lids.current[i] = k)} rotation={[0.35, 0, 0]}>
                <mesh material={brass} rotation={[0.55, 0, 0]}>
                  <sphereGeometry args={[0.185, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
                </mesh>
              </group>
            </group>
            <mesh ref={(k) => void (brows.current[i] = k)} position={[s * 0.35, 0.52, 0.36]} material={dark} scale={[1.8, 0.55, 0.7]} castShadow>
              <sphereGeometry args={[0.15, 12, 8]} />
            </mesh>
          </group>
        ))}
        <group position={[0, -0.5, 0.3]}>
          <mesh material={dark} scale={[1.15, 0.8, 0.5]}>
            <torusGeometry args={[0.26, 0.05, 8, 20]} />
          </mesh>
          <group ref={mouth}>
            <mesh position={[0, 0, 0.02]} scale={[1.15, 0.8, 0.3]} material={toon("#2a0d14")}>
              <sphereGeometry args={[0.27, 16, 12]} />
            </mesh>
            <mesh position={[0, -0.1, 0.09]} scale={[0.9, 0.35, 0.3]} material={toon("#d4566a")}>
              <sphereGeometry args={[0.22, 12, 8]} />
            </mesh>
            <mesh position={[0, 0.16, 0.08]} material={toon("#fdf6e2")}>
              <boxGeometry args={[0.24, 0.06, 0.03]} />
            </mesh>
          </group>
        </group>
        {/* The knocker ring, hanging from his ears under his chin. */}
        <mesh position={[0, 0.1, 0.16]} rotation={[0.16, 0, Math.PI]} material={lit} castShadow>
          <torusGeometry args={[1.02, 0.055, 8, 30, Math.PI]} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} ref={(k) => void (zeds.current[i] = k)}>
            {[
              [0, 0.13, 0],
              [0, 0, 0.85],
              [0, -0.13, 0],
            ].map(([x, y, r], k) => (
              <mesh key={k} position={[x, y, 0]} rotation={[0, 0, r]}>
                <boxGeometry args={[k === 1 ? 0.3 : 0.26, 0.05, 0.03]} />
                <meshBasicMaterial color="#fff3cf" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <group position={m}>
        <mesh ref={tongue} visible={false} material={toon("#e0607a")} castShadow>
          <cylinderGeometry args={[0.1, 0.08, 1, 10]} />
        </mesh>
      </group>

      {/* The doorbell, on the end of the porch: a brass plate with a bell over it. */}
      <group position={[bx - 0.19, by, bz]} rotation={[0, -Math.PI / 2, 0]}>
        <Static>
          <mesh position={[0, 0.24, 0]} material={brass} castShadow>
            <boxGeometry args={[piece.bellHalf * 2, 0.46, 0.05]} />
          </mesh>
          <mesh position={[0, 0.16, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={lit}>
            <cylinderGeometry args={[0.12, 0.14, 0.05, 16]} />
          </mesh>
          <mesh position={[0, 0.16, 0.08]} material={toon("#fff3d4")}>
            <sphereGeometry args={[0.065, 12, 8]} />
          </mesh>
          <mesh position={[0, 1.02, 0]} material={dark}>
            <boxGeometry args={[0.08, 1.2, 0.08]} />
          </mesh>
          <mesh position={[0, 1.42, 0.16]} rotation={[0, Math.PI / 2, 0]} material={dark}>
            <torusGeometry args={[0.17, 0.035, 7, 16, Math.PI * 1.2]} />
          </mesh>
        </Static>
        <group ref={bell} position={[0, 1.44, 0.32]}>
          <mesh position={[0, -0.17, 0]} material={lit} castShadow>
            <cylinderGeometry args={[0.07, 0.2, 0.28, 16]} />
          </mesh>
          <mesh position={[0, -0.32, 0]} material={brass}>
            <cylinderGeometry args={[0.235, 0.235, 0.045, 16]} />
          </mesh>
          <mesh position={[0, -0.38, 0]} material={dark}>
            <sphereGeometry args={[0.055, 8, 6]} />
          </mesh>
        </group>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ stairs that turn into a slide

function Step({ piece, i }: { piece: StairsPiece; i: number }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(gameRefs.physTime);
  const f = useMemo(() => flight(piece), [piece]);
  const at = useMemo(() => stepAt(piece, i), [piece, i]);
  const pose = useMemo(() => {
    const across = new THREE.Vector3(f.uz, 0, -f.ux);
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(f.ux, f.uz));
    return (t: number) => {
      const q = new THREE.Quaternion().setFromAxisAngle(across, f.angle * slideAt(piece, t)).multiply(yaw);
      return { x: q.x, y: q.y, z: q.z, w: q.w };
    };
  }, [piece, f]);
  const q0 = useMemo(() => pose(gameRefs.physTime), [pose]);
  useBeforePhysicsStep(() => {
    time.current = gameRefs.physTime;
    body.current?.setNextKinematicRotation(pose(gameRefs.physTime + PHYSICS_STEP));
  });
  useKinematicTrack(body, time, (t) => ({ q: pose(t) }));
  const h = f.rise + 0.04;
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={at} quaternion={[q0.x, q0.y, q0.z, q0.w]} friction={0.8} restitution={0.05}>
      <CuboidCollider args={[piece.width / 2, h / 2, f.tread / 2]} position={[0, -h / 2, 0]} collisionGroups={SURFACE_GROUPS} />
      <Static>
        <mesh position={[0, -h / 2, 0]} material={toonMap(ebonyTexture())} receiveShadow>
          <boxGeometry args={[piece.width, h, f.tread]} />
        </mesh>
        <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toonMap(tiled(hallTexture(), 2, 0.45))} receiveShadow>
          <planeGeometry args={[piece.width * 0.72, f.tread]} />
        </mesh>
        <mesh position={[0, -h / 2, f.tread / 2 + 0.006]} material={toonMap(tiled(hallTexture(), 2, 0.45))} receiveShadow>
          <planeGeometry args={[piece.width * 0.72, h]} />
        </mesh>
      </Static>
    </RigidBody>
  );
}

function Stairs({ piece }: { piece: StairsPiece }) {
  return (
    <>
      {Array.from({ length: piece.steps }, (_, i) => (
        <Step key={i} piece={piece} i={i} />
      ))}
    </>
  );
}

/** Every piece the mansion adds, drawn. */
export function HauntedPieceView({ piece }: { piece: HauntedPiece }) {
  switch (piece.kind) {
    case "slab":
      return <Slab piece={piece} />;
    case "grave":
      return <Grave piece={piece} />;
    case "knocker":
      return <Knocker piece={piece} />;
    case "stairs":
      return <Stairs piece={piece} />;
    case "armour":
      return <Armour piece={piece} />;
    case "axe":
      return <Axe piece={piece} />;
    case "trapdoor":
      return <Trapdoor piece={piece} />;
    case "hauntmover":
      return <Glider piece={piece} />;
    case "hound":
      return <Hound piece={piece} />;
    case "dish":
      return <Butler piece={piece} />;
    case "dance":
      return <Dance piece={piece} />;
    case "bookcase":
      return <Bookcase piece={piece} />;
    case "bookdoor":
      return <Bookdoor piece={piece} />;
    case "goldbook":
      return <Goldbook piece={piece} />;
    case "passage":
      return <Passage piece={piece} />;
    case "portrait":
      return <Portrait piece={piece} />;
    case "blocks":
      return <Blocks piece={piece} />;
    case "jack":
      return <JackBox piece={piece} />;
    case "train":
      return <Train piece={piece} />;
    case "newel":
      return <Newel piece={piece} />;
    case "crashpiano":
      return <CrashPiano piece={piece} />;
    case "lids":
      return <Lids piece={piece} />;
    case "coffin":
      return <Coffin piece={piece} />;
    case "ferry":
      return <Ferry piece={piece} />;
    case "bell":
      return <Bell piece={piece} />;
    case "gear":
      return <Gear piece={piece} />;
    case "pendulum":
      return <Pendulum piece={piece} />;
    case "gargoyle":
      return <Gargoyle piece={piece} />;
    case "puffer":
      return <Puffer piece={piece} />;
    case "machine":
      return <Machine piece={piece} />;
    case "acid":
      return <Acid piece={piece} />;
    case "arc":
      return <Arc piece={piece} />;
    case "mirror":
      return <Mirror piece={piece} />;
    case "moonbeam":
      return <Moonbeam piece={piece} />;
    case "pipes":
      return <Pipes piece={piece} />;
    case "keys":
      return <Keys piece={piece} />;
    case "hauntprop":
      return <HauntProp piece={piece} />;
  }
}
