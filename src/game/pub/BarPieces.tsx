"use client";

// The Pub's bar (holes 4–6): the things on and around the long mahogany bar
// of the Crooked Pheasant. Pint glasses, beer mats, peanuts, hand pumps, the
// till, spilt beer, drip trays and bar towels, the beer surge from a pulled
// pint, the barman's cloth and the barmaid with her tray, plus the counter,
// back bar, stools and regulars that make it read as one busy room.
//
// Scale: the ball is tiny. A unit is roughly 12 cm, so a person is about
// fourteen units tall and the bar top stands about nine units above the floor.
// The room, its lighting and the floor (out of bounds) come from PubRoom; the
// dressing round the bar is in ./areas/bar.tsx.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { RapierRigidBody } from "@react-three/rapier";
import type { CurrentPiece, MoverPiece, PostPiece } from "../holes/types";
import { toon, toonMap } from "../materials";
import { beerSpillTexture, repeated, towelTexture } from "../textures";
import { currentFlowing, currentUntilNext } from "../ballRules";
import { gameRefs } from "../refs";

/** The pub floor (the ground), far below the bar top. */
export const PUB_FLOOR_Y = 0;
/** People are built about ten units tall, then scaled up to the pub's 12 cm units. */
export const PERSON = 1.4;

type V3 = [number, number, number];

// ---------------------------------------------------------------- shared bits

export const glass = (() => {
  let m: THREE.MeshPhongMaterial | null = null;
  return () => (m ??= new THREE.MeshPhongMaterial({ color: "#dff3ff", transparent: true, opacity: 0.28, shininess: 120, depthWrite: false, side: THREE.DoubleSide }));
})();
const beerMat = (() => {
  let m: THREE.MeshToonMaterial | null = null;
  return () => (m ??= new THREE.MeshToonMaterial({ color: "#b8641c", transparent: true, opacity: 0.92 }));
})();

/** A cylinder between two points. */
export function Limb({ a, b, r, r2, mat }: { a: THREE.Vector3; b: THREE.Vector3; r: number; r2?: number; mat: THREE.Material }) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 10]} />
    </mesh>
  );
}

/** Point a unit cylinder mesh (height 1, along y) from a to b. */
export function aim(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a);
  const len = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / (len || 1)));
  m.scale.set(1, len, 1);
}
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- posts on the bar

/** Drawn part of a pub post (the collider is the Post's cylinder). */
export function PubPostMesh({ piece }: { piece: PostPiece }) {
  const { radius: r, height: h } = piece;
  switch (piece.style) {
    case "beermat":
      return <BeerMatStack r={r} h={h} seed={piece.at[0] * 3.1 + piece.at[2] * 1.7} />;
    case "pint":
      return <PintGlass r={r} h={h} />;
    case "peanuts":
      return <PeanutBowl r={r} h={h} />;
    case "pump":
      return <HandPump r={r} h={h} seed={piece.at[0]} />;
    case "till":
      return <Till r={r} h={h} />;
    default:
      return null;
  }
}

const MAT_PRINTS = [
  { bg: "#f4ead2", ring: "#8a1e1e", text: "CROOKED\nPHEASANT" },
  { bg: "#1e3a5f", ring: "#e2b33c", text: "OLD\nRUIN" },
  { bg: "#8a1e1e", ring: "#f4ead2", text: "VILLAGE\nIDIOT" },
];
const matTex = new Map<number, THREE.Texture>();
function matTexture(i: number) {
  let t = matTex.get(i);
  if (t) return t;
  const p = MAT_PRINTS[i];
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.ring;
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "center";
  p.text.split("\n").forEach((l, k) => ctx.fillText(l, 64, 60 + k * 22));
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  matTex.set(i, t);
  return t;
}

/** A little stack of cork beer mats, the top one printed. */
function BeerMatStack({ r, h, seed }: { r: number; h: number; seed: number }) {
  const i = Math.abs(Math.floor(seed * 7)) % MAT_PRINTS.length;
  const n = 3;
  return (
    <group rotation={[0, seed, 0]}>
      {Array.from({ length: n }, (_, k) => (
        <mesh key={k} position={[Math.sin(k * 2.1 + seed) * 0.02, (h / n) * (k + 0.5), Math.cos(k * 1.7 + seed) * 0.02]} rotation={[0, k * 0.4, 0]} material={toon(k % 2 ? "#c9a46c" : "#d8b47a")} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, (h / n) * 0.92, 28]} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toonMap(matTexture(i))}>
        <circleGeometry args={[r * 0.98, 28]} />
      </mesh>
    </group>
  );
}

/** A pint of bitter: a nonic glass, beer to just under a creamy head. */
export function PintGlass({ r, h }: { r: number; h: number }) {
  const fill = h * 0.82;
  return (
    <group>
      <mesh position={[0, fill / 2 + 0.01, 0]} material={beerMat()}>
        <cylinderGeometry args={[r * 0.9, r * 0.8, fill, 20]} />
      </mesh>
      <mesh position={[0, fill + 0.05, 0]} material={toon("#fbf1d6")}>
        <cylinderGeometry args={[r * 0.91, r * 0.9, 0.1, 20]} />
      </mesh>
      <mesh position={[0, h / 2, 0]} material={glass()}>
        <cylinderGeometry args={[r, r * 0.86, h, 20, 1, true]} />
      </mesh>
      {/* The nonic bulge near the top. */}
      <mesh position={[0, h * 0.8, 0]} material={glass()}>
        <torusGeometry args={[r * 0.98, 0.03, 6, 20]} />
      </mesh>
      <mesh position={[0, 0.01, 0]} material={glass()}>
        <cylinderGeometry args={[r * 0.86, r * 0.86, 0.02, 20]} />
      </mesh>
    </group>
  );
}

function PeanutBowl({ r, h }: { r: number; h: number }) {
  const nuts = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const d = Math.sqrt(i / 26) * r * 0.75;
      out.push([Math.cos(a) * d, h * 0.86 + (i % 3) * 0.015, Math.sin(a) * d]);
    }
    return out;
  }, [r, h]);
  return (
    <group>
      <mesh position={[0, h / 2, 0]} material={toon("#e9e4da")} castShadow>
        <cylinderGeometry args={[r, r * 0.6, h, 22]} />
      </mesh>
      <mesh position={[0, h * 0.75, 0]} material={toon("#2f5f9a")}>
        <torusGeometry args={[r * 0.92, 0.025, 6, 22]} />
      </mesh>
      {nuts.map((p, i) => (
        <mesh key={i} position={p} rotation={[i, i * 0.7, 0]} scale={[1, 0.7, 0.7]} material={toon(i % 4 ? "#c98b4c" : "#b0703a")}>
          <sphereGeometry args={[0.06, 6, 5]} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- the surge and the pumps

/** The surge current on this hole, if any (the pumps lean back before it gushes). */
const bar = { surge: null as CurrentPiece | null };

/** How far back a pump handle is pulled (0 upright, 1 fully pulled) at time t. */
function pumpPull(t: number) {
  const s = bar.surge;
  if (!s) return 0.15 + 0.1 * Math.sin(t);
  if (currentFlowing(s, t)) return 1;
  // The tell: it starts to lean back a second or so before the gush.
  const next = currentUntilNext(s, t);
  return next < 1.2 ? 1 - next / 1.2 : 0;
}

const CLIPS = ["Pheasant\nPlucker", "Old\nRuin", "Village\nIdiot"];
const clipTex = new Map<number, THREE.Texture>();
function clipTexture(i: number) {
  let t = clipTex.get(i);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = ["#7a1e1e", "#1e3a5f", "#2f5a2a"][i % 3];
  ctx.fillRect(0, 0, 64, 96);
  ctx.strokeStyle = "#e2b33c";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 56, 88);
  ctx.fillStyle = "#f4ead2";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "center";
  CLIPS[i % 3].split("\n").forEach((l, k) => ctx.fillText(l, 32, 42 + k * 16));
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  clipTex.set(i, t);
  return t;
}

/**
 * A hand pump: porcelain-and-brass base on the bar, a tall wooden handle
 * with a painted clip. It leans back towards the barman when he pulls a pint.
 */
function HandPump({ r, h, seed }: { r: number; h: number; seed: number }) {
  const handle = useRef<THREE.Group>(null);
  const i = Math.abs(Math.round(seed * 3)) % 3;
  useFrame(() => {
    if (handle.current) handle.current.rotation.x = -0.75 * pumpPull(gameRefs.physTime);
  });
  return (
    <group>
      <mesh position={[0, h * 0.35, 0]} material={toon("#f2efe6")} castShadow>
        <cylinderGeometry args={[r * 0.85, r, h * 0.7, 16]} />
      </mesh>
      <mesh position={[0, h * 0.78, 0]} material={toon("#e2b33c")} castShadow>
        <cylinderGeometry args={[r * 0.6, r * 0.85, h * 0.18, 16]} />
      </mesh>
      {/* Spout facing the customer (south). */}
      <mesh position={[0, h * 0.62, r * 0.9]} rotation={[Math.PI / 2.4, 0, 0]} material={toon("#e2b33c")}>
        <cylinderGeometry args={[0.035, 0.05, r * 1.2, 8]} />
      </mesh>
      <group ref={handle} position={[0, h * 0.86, 0]}>
        <mesh position={[0, 0.9, 0]} material={toon("#4a1a0c")} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 1.8, 10]} />
        </mesh>
        <mesh position={[0, 1.85, 0]} material={toon("#4a1a0c")} castShadow>
          <sphereGeometry args={[0.13, 10, 8]} />
        </mesh>
        <mesh position={[0, 1.15, 0.1]} material={toonMap(clipTexture(i))}>
          <planeGeometry args={[0.42, 0.62]} />
        </mesh>
      </group>
    </group>
  );
}

function Till({ r, h }: { r: number; h: number }) {
  return (
    <group>
      <mesh position={[0, h * 0.32, 0]} material={toon("#3b3b3f")} castShadow>
        <boxGeometry args={[r * 1.6, h * 0.64, r * 1.6]} />
      </mesh>
      <mesh position={[0, h * 0.72, -r * 0.2]} rotation={[-0.5, 0, 0]} material={toon("#55555b")} castShadow>
        <boxGeometry args={[r * 1.5, h * 0.3, r * 0.9]} />
      </mesh>
      {Array.from({ length: 9 }, (_, k) => (
        <mesh key={k} position={[((k % 3) - 1) * r * 0.36, h * 0.66 + Math.floor(k / 3) * 0.02, r * 0.35 - Math.floor(k / 3) * r * 0.25]} material={toon(k === 8 ? "#c0392b" : "#e8e4d8")}>
          <boxGeometry args={[r * 0.26, 0.05, r * 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, h * 1.02, -r * 0.55]} material={toon("#1d1d20")}>
        <boxGeometry args={[r * 0.9, h * 0.22, 0.08]} />
      </mesh>
      <mesh position={[0, h * 1.02, -r * 0.5]} material={toon("#7fe07a")}>
        <planeGeometry args={[r * 0.7, h * 0.12]} />
      </mesh>
    </group>
  );
}

/**
 * Beer gushing along the gutter while a pint is pulled. Off, nothing shows
 * but a damp sheen; flowing, a foaming amber flood streams towards the cup.
 */
export function BeerSurge({ piece }: { piece: CurrentPiece }) {
  bar.surge = piece;
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const w = Math.abs(x2 - x1);
  const d = Math.abs(z2 - z1);
  const flow = useMemo(() => {
    const map = repeated(beerSpillTexture(), w / 1.2, d / 1.2);
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
  }, [w, d]);
  const foam = useRef<THREE.Mesh>(null);
  const level = useRef(0);
  useFrame((_, dt) => {
    const on = currentFlowing(piece, gameRefs.physTime);
    level.current += ((on ? 1 : 0) - level.current) * Math.min(1, dt * (on ? 8 : 2.5));
    flow.opacity = 0.12 + level.current * 0.75;
    const m = flow.map;
    if (m) {
      m.offset.x -= dt * piece.dir[0] * piece.speed * 0.5 * level.current;
      m.offset.y += dt * piece.dir[1] * piece.speed * 0.5 * level.current;
    }
    if (foam.current) {
      foam.current.visible = level.current > 0.05;
      foam.current.scale.set(1, 0.2 + level.current, 1);
    }
  });
  const fx = piece.dir[0] > 0 ? Math.min(x1, x2) : piece.dir[0] < 0 ? Math.max(x1, x2) : (x1 + x2) / 2;
  return (
    <group>
      <mesh position={[(x1 + x2) / 2, piece.y + 0.008, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={flow}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* Froth where it gushes from under the pumps. */}
      <mesh ref={foam} position={[fx + piece.dir[0] * 0.4, piece.y + 0.05, (z1 + z2) / 2]} material={toon("#fbf1d6")}>
        <sphereGeometry args={[0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- the staff

export const SKIN = ["#f1c7a5", "#d9a27e", "#8d5a3b"];

export interface Look {
  shirt: string;
  legs: string;
  skin: string;
  hair: string;
  apron?: string;
  skirt?: boolean;
}

/**
 * A giant (to the ball) person: about ten units tall, built from simple
 * rounded shapes in the course's chunky toon style. Arms are drawn by the
 * caller, so they can reach for things. Origin at the feet.
 */
export function Body({ look, legSwing = 0 }: { look: Look; legSwing?: number }) {
  const shirt = toon(look.shirt);
  const legs = toon(look.legs);
  const skin = toon(look.skin);
  const hair = toon(look.hair);
  return (
    <group scale={PERSON}>
      {[-0.55, 0.55].map((x, k) => (
        <group key={x} position={[x, 5.2, 0]} rotation={[(k ? -1 : 1) * legSwing, 0, 0]}>
          <mesh position={[0, -2.55, 0]} material={legs} castShadow>
            <cylinderGeometry args={[0.5, 0.42, 5.1, 10]} />
          </mesh>
          <mesh position={[0, -5.05, 0.3]} material={toon("#2a1a12")} castShadow>
            <boxGeometry args={[0.85, 0.35, 1.5]} />
          </mesh>
        </group>
      ))}
      {look.skirt && (
        <mesh position={[0, 4.6, 0]} material={legs} castShadow>
          <cylinderGeometry args={[1.25, 1.75, 2.6, 14]} />
        </mesh>
      )}
      <mesh position={[0, 6.8, 0]} material={shirt} castShadow>
        <cylinderGeometry args={[1.35, 1.25, 3.4, 14]} />
      </mesh>
      {look.apron && (
        <mesh position={[0, 5.5, 1.2]} material={toon(look.apron)} castShadow>
          <boxGeometry args={[2.0, 3.2, 0.12]} />
        </mesh>
      )}
      <mesh position={[0, 8.7, 0]} material={shirt} castShadow>
        <sphereGeometry args={[1.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 9.2, 0]} material={skin}>
        <cylinderGeometry args={[0.4, 0.45, 0.6, 10]} />
      </mesh>
      <mesh position={[0, 10.2, 0]} material={skin} castShadow>
        <sphereGeometry args={[0.95, 16, 12]} />
      </mesh>
      <mesh position={[0, 10.55, -0.12]} material={hair} castShadow>
        <sphereGeometry args={[1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
      </mesh>
      {/* Eyes and a ruddy nose. */}
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, 10.35, 0.86]} material={toon("#1b120a")}>
          <sphereGeometry args={[0.1, 6, 6]} />
        </mesh>
      ))}
      <mesh position={[0, 10.1, 0.95]} material={toon("#e0907a")}>
        <sphereGeometry args={[0.18, 8, 6]} />
      </mesh>
    </group>
  );
}

/** An arm from a shoulder to a hand, both in world space (updated every frame). */
export function useArm() {
  const upper = useRef<THREE.Mesh>(null);
  const lower = useRef<THREE.Mesh>(null);
  const hand = useRef<THREE.Mesh>(null);
  const elbow = useMemo(() => new THREE.Vector3(), []);
  const set = (shoulder: THREE.Vector3, to: THREE.Vector3, bendDown = true) => {
    // Elbow: halfway, dropped (or raised) so the arm reads as bent.
    const len = shoulder.distanceTo(to);
    const reach = 3.8 * PERSON;
    const sag = len < reach ? Math.sqrt(Math.max(0, (reach / 2) ** 2 - (len / 2) ** 2)) : 0;
    elbow.copy(shoulder).add(to).multiplyScalar(0.5);
    elbow.y += bendDown ? -sag : sag;
    if (upper.current) aim(upper.current, shoulder, elbow);
    if (lower.current) aim(lower.current, elbow, to);
    if (hand.current) hand.current.position.copy(to);
  };
  return { upper, lower, hand, set };
}

export function Arm({ arm, sleeve, skin }: { arm: ReturnType<typeof useArm>; sleeve: string; skin: string }) {
  return (
    <>
      <mesh ref={arm.upper} material={toon(sleeve)} castShadow>
        <cylinderGeometry args={[0.38, 0.34, 1, 10]} />
      </mesh>
      <mesh ref={arm.lower} material={toon(skin)} castShadow>
        <cylinderGeometry args={[0.3, 0.26, 1, 10]} />
      </mesh>
      <mesh ref={arm.hand} material={toon(skin)} castShadow>
        <sphereGeometry args={[0.36, 10, 8]} />
      </mesh>
    </>
  );
}

const BARMAID: Look = { shirt: "#f4ead2", legs: "#2f3f6a", skin: SKIN[0], hair: "#7a3b1a", apron: "#1e1e22", skirt: true };
const BARMAN: Look = { shirt: "#e8e4d8", legs: "#222226", skin: SKIN[1], hair: "#3a2a1e", apron: "#7a1e1e" };

/**
 * The barmaid, walking her tray between the bar and the table. She stands on
 * the pub floor on the far side of the tray from where it tips, holding it
 * out at hand height, and takes a step whenever it moves.
 */
export function Barmaid({ body, yaw, side }: { body: React.RefObject<RapierRigidBody | null>; yaw: number; side: number }) {
  const root = useRef<THREE.Group>(null);
  const legs = useRef(0);
  const last = useMemo(() => new THREE.Vector3(NaN, 0, 0), []);
  const left = useArm();
  const right = useArm();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const out = useMemo(() => new THREE.Vector3(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const swing = useRef(0);
  useFrame((_, dt) => {
    const b = body.current;
    if (!b || !root.current) return;
    const p = b.translation();
    // Track direction (local +x of the tray) and the side she stands on.
    fwd.set(Math.cos(yaw), 0, -Math.sin(yaw));
    out.set(-fwd.z, 0, fwd.x).multiplyScalar(-side);
    const moved = isNaN(last.x) ? 0 : Math.hypot(p.x - last.x, p.z - last.z);
    last.set(p.x, p.y, p.z);
    legs.current += moved * 1.6;
    swing.current += ((moved > 0.002 ? 0.35 : 0) - swing.current) * Math.min(1, dt * 6);
    const stand = 4.2;
    root.current.position.set(p.x + out.x * stand, PUB_FLOOR_Y, p.z + out.z * stand);
    root.current.rotation.y = Math.atan2(-out.x, -out.z);
    // Hands under the near corners of the tray.
    for (const [arm, s] of [
      [left, -1],
      [right, 1],
    ] as const) {
      const shoulder = tmp.set(p.x + out.x * stand + fwd.x * s * 1.45 * PERSON, PUB_FLOOR_Y + 8.6 * PERSON, p.z + out.z * stand + fwd.z * s * 1.45 * PERSON);
      const hand = new THREE.Vector3(p.x + out.x * 0.45 + fwd.x * s * 0.5, p.y - 0.2, p.z + out.z * 0.45 + fwd.z * s * 0.5);
      arm.set(shoulder.clone(), hand);
    }
    const legsGroup = root.current.children[0] as THREE.Group | undefined;
    if (legsGroup) legsGroup.userData.swing = Math.sin(legs.current) * swing.current;
  });
  return (
    <>
      <group ref={root}>
        <SwingBody look={BARMAID} />
      </group>
      <Arm arm={left} sleeve={BARMAID.shirt} skin={BARMAID.skin} />
      <Arm arm={right} sleeve={BARMAID.shirt} skin={BARMAID.skin} />
    </>
  );
}

/** A Body whose legs swing by its parent's `userData.swing` (set each frame). */
function SwingBody({ look }: { look: Look }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = (g.current?.userData.swing as number) ?? 0;
    const legs = g.current?.children[0]?.children;
    if (!legs) return;
    legs[0].rotation.x = s;
    legs[1].rotation.x = -s;
  });
  return (
    <group ref={g}>
      <Body look={look} />
    </group>
  );
}

/** A tin serving tray (rim at the course height), with a couple of empties on it. */
export function TrayMesh({ L, W, H, T }: { L: number; W: number; H: number; T: number }) {
  const tin = toon("#b9bec4");
  const rim = toon("#d6dade");
  return (
    <group>
      <mesh position={[0, -H + 0.02, 0]} material={tin} receiveShadow castShadow>
        <boxGeometry args={[L, 0.04, W]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`s${s}`} position={[0, -H / 2, s * (W / 2 - T / 2)]} material={rim} castShadow>
          <boxGeometry args={[L, H, T]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`e${s}`} position={[s * (L / 2 - T / 2), -H / 2, 0]} material={rim} castShadow>
          <boxGeometry args={[T, H, W]} />
        </mesh>
      ))}
      {/* A pint glass, nearly drunk, in one corner (just for show). */}
      <group position={[L / 2 - 0.26, -H + 0.04, -W / 2 + 0.26]} scale={0.55}>
        <PintGlass r={0.27} h={0.95} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- the barman's cloth

/** The barman's hand on his cloth (drawn inside the mover's body; local x = along the wipe). */
export function BarClothMesh({ w, h, d }: { w: number; h: number; d: number }) {
  return (
    <group>
      <mesh position={[0, -h / 2 + 0.06, 0]} material={toonMap(towelTexture())} castShadow receiveShadow>
        <boxGeometry args={[w, 0.12, d]} />
      </mesh>
      {/* Bunched folds. */}
      {[-0.2, 0.15].map((x, i) => (
        <mesh key={i} position={[x * w, -h / 2 + 0.15, (i - 0.5) * 0.12]} rotation={[0, 0, 0.3 * (i ? 1 : -1)]} material={toon("#efe6d2")} castShadow>
          <cylinderGeometry args={[0.09, 0.11, d * 0.9, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The barman behind the bar, his arm out to his cloth. He follows the cloth
 * along the bar, standing `back` units behind it on the pub floor.
 */
export function Barman({ body, piece }: { body: React.RefObject<RapierRigidBody | null>; piece: MoverPiece }) {
  const root = useRef<THREE.Group>(null);
  const arm = useArm();
  const off = useMemo(() => new THREE.Vector3(), []);
  // He stands behind the bar: north of the cloth's line (towards -z).
  const dx = piece.to[0] - piece.from[0];
  const dz = piece.to[2] - piece.from[2];
  const l = Math.hypot(dx, dz) || 1;
  let nx = -dz / l;
  let nz = dx / l;
  if (nz > 0) {
    nx = -nx;
    nz = -nz;
  }
  const back = 4.2;
  useFrame(({ clock }) => {
    const b = body.current;
    if (!b || !root.current) return;
    const p = b.translation();
    root.current.position.set(p.x + nx * back, PUB_FLOOR_Y, p.z + nz * back);
    root.current.rotation.y = Math.atan2(-nx, -nz) + Math.sin(clock.elapsedTime * 1.3) * 0.08;
    off.set(p.x + nx * back + nz * 1.4 * PERSON, PUB_FLOOR_Y + 8.6 * PERSON, p.z + nz * back - nx * 1.4 * PERSON);
    arm.set(off, new THREE.Vector3(p.x, p.y + 0.25, p.z), false);
  });
  return (
    <>
      <group ref={root}>
        <Body look={BARMAN} />
      </group>
      <Arm arm={arm} sleeve={BARMAN.shirt} skin={BARMAN.skin} />
    </>
  );
}

