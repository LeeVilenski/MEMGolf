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
import { Fragment, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { RapierRigidBody } from "@react-three/rapier";
import type { CurrentPiece, MoverPiece, PostPiece, WindPiece } from "../holes/types";
import { toon, toonMap } from "../materials";
import { beerSpillTexture, repeated, towelTexture } from "../textures";
import { courseBelow, currentFlowing, currentUntilNext } from "../ballRules";
import { useGame } from "../store";
import { Stool } from "./Props";
import { Hand, Head, Shoe, Torso, type Clothes, type Face } from "../people/Folk";
import { gameRefs } from "../refs";
import { asStatic, Static } from "../Static";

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
      <cylinderGeometry args={[r2 ?? r, r, len, 16]} />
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

/** How far back a pump handle is pulled (0 upright, 1 fully pulled) at time t: the barman pulls one now and then. */
function pumpPull(t: number) {
  const u = (t % 7) / 7;
  return u < 0.15 ? Math.sin((u / 0.15) * Math.PI) * 0.8 : 0.05;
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
 * Beer gushing along the gutter after the big glass on the ledge tips over.
 * Off, nothing shows but a damp sheen; flowing, a foaming amber flood streams
 * downhill towards the cup. The sheet follows the bar top (which leans).
 */
export function BeerSurge({ piece }: { piece: CurrentPiece }) {
  const hole = useGame((s) => s.hole);
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const w = Math.abs(x2 - x1);
  const d = Math.abs(z2 - z1);
  const flow = useMemo(() => {
    const map = repeated(beerSpillTexture(), w / 1.2, d / 1.2);
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
  }, [w, d]);
  const sheet = useMemo(() => {
    const segs = Math.max(2, Math.ceil(w / 0.5));
    const g = new THREE.PlaneGeometry(w, d, segs, 2);
    g.rotateX(-Math.PI / 2);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const pa = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i) + cx;
      const z = pa.getZ(i) + cz;
      const y = courseBelow(hole, x, z, piece.y + 0.3) ?? piece.y;
      pa.setY(i, y + 0.01);
    }
    g.translate(cx, 0, cz);
    g.computeVertexNormals();
    return g;
  }, [hole, w, d, x1, x2, z1, z2, piece.y]);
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
      // (Out of a keg it only bubbles up; the big glass makes a proper splash.)
      const k = piece.glass ? 1 : 0.3;
      foam.current.scale.set(piece.glass ? 1 : 0.8, (0.2 + level.current) * k, 1);
    }
  });
  const fx = piece.dir[0] > 0 ? Math.min(x1, x2) : piece.dir[0] < 0 ? Math.max(x1, x2) : (x1 + x2) / 2;
  return (
    <group>
      <mesh geometry={sheet} material={flow} renderOrder={2} />
      {/* Froth where it splashes down. */}
      {/* (Not where it's only turning a corner.) */}
      {piece.dir[0] !== 0 && (
        <mesh ref={foam} position={[fx + piece.dir[0] * 0.6, piece.y + 0.05, (z1 + z2) / 2]} material={toon("#fbf1d6")}>
          <sphereGeometry args={[0.35, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      )}
      {piece.glass && <TippingGlass piece={piece} />}
    </group>
  );
}

/**
 * The big pint glass on the ledge at the top of the gutter. It starts to
 * rock about a second and a half before each surge (the tell), topples over
 * and empties itself down onto the bar, and is stood back up (refilled, as if
 * by magic) when the flood dies away.
 */
function TippingGlass({ piece }: { piece: CurrentPiece }) {
  const at = piece.glass!;
  const r = 0.55;
  const h = 1.9;
  const [dx, dz] = piece.dir;
  const pivot = useRef<THREE.Group>(null);
  const beer = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const angle = useRef(0);
  const full = useRef(1);
  const axis = useMemo(() => new THREE.Vector3(dz, 0, -dx).normalize(), [dx, dz]);
  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const fx = dx > 0 ? Math.min(x1, x2) : dx < 0 ? Math.max(x1, x2) : (x1 + x2) / 2;
  const splash = useMemo(() => new THREE.Vector3(fx + dx * 0.6, piece.y, (z1 + z2) / 2), [fx, dx, piece.y, z1, z2]);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const on = currentFlowing(piece, t);
    const next = on ? 0 : currentUntilNext(piece, t);
    let want = 0;
    if (on) want = 1.95;
    else if (next < 1.5) {
      // Rocking, harder and harder, as it's about to go.
      const k = 1 - next / 1.5;
      want = (0.05 + 0.2 * k) * Math.max(0, Math.sin(t * (9 + 8 * k)));
    }
    // Topples fast, is righted slowly.
    angle.current += (want - angle.current) * Math.min(1, dt * (on ? 7 : want > angle.current ? 25 : 2.2));
    full.current += ((on ? 0.05 : angle.current < 0.3 ? 1 : full.current) - full.current) * Math.min(1, dt * (on ? 1.2 : 0.8));
    if (pivot.current) pivot.current.quaternion.setFromAxisAngle(axis, angle.current);
    if (beer.current) {
      beer.current.scale.y = Math.max(0.02, full.current);
      beer.current.position.y = (h * 0.82 * full.current) / 2 + 0.02;
    }
    if (stream.current) {
      const pouring = angle.current > 1.2 && on;
      stream.current.visible = pouring;
      if (pouring && pivot.current) {
        // From the rim down to where it splashes onto the bar.
        tmpA.set(-dx * r, h, -dz * r).applyQuaternion(pivot.current.quaternion).add(pivot.current.position).add(tmpB.set(at[0], at[1], at[2]));
        aim(stream.current, tmpA, splash);
        stream.current.scale.x = stream.current.scale.z = 0.6 + 0.4 * Math.sin(t * 23);
      }
    }
  });
  return (
    <>
      <GlassHolder piece={piece} pivot={pivot} r={r} h={h} />
      <group position={at}>
        {/* Pivot on the downstream edge of the base. */}
        <group ref={pivot} position={[dx * r, 0, dz * r]}>
          <group position={[-dx * r, 0, -dz * r]}>
            <mesh ref={beer} position={[0, (h * 0.82) / 2, 0]} material={beerMat()}>
              <cylinderGeometry args={[r * 0.9, r * 0.8, h * 0.82, 20]} />
            </mesh>
            <mesh position={[0, h / 2, 0]} material={glass()}>
              <cylinderGeometry args={[r, r * 0.86, h, 20, 1, true]} />
            </mesh>
            <mesh position={[0, h * 0.8, 0]} material={glass()}>
              <torusGeometry args={[r * 0.98, 0.04, 6, 20]} />
            </mesh>
            <mesh position={[0, 0.02, 0]} material={glass()}>
              <cylinderGeometry args={[r * 0.86, r * 0.86, 0.04, 20]} />
            </mesh>
          </group>
        </group>
      </group>
      <mesh ref={stream} visible={false} material={beerMat()}>
        <cylinderGeometry args={[0.16, 0.24, 1, 10, 1, true]} />
      </mesh>
    </>
  );
}

/**
 * The regular whose pint it is: sitting beyond the ledge with his hand round
 * the glass. He knocks it over (and stands it back up) as it rocks and falls.
 */
function GlassHolder({ piece, pivot, r, h }: { piece: CurrentPiece; pivot: React.RefObject<THREE.Group | null>; r: number; h: number }) {
  const at = piece.glass!;
  const [dx, dz] = piece.dir;
  // He sits upstream of the glass, facing down the gutter.
  const seat: V3 = [at[0] - dx * 3.8, 7.4, at[2] - dz * 3.8];
  const yaw = Math.atan2(dx, dz);
  const shoulder = useMemo(() => seatedShoulder(seat, yaw, -1), [seat, yaw]);
  const arm = useArm();
  const hand = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const pv = pivot.current;
    if (!pv) return;
    // A grip on the side of the glass nearest him, half way up.
    hand.set(-dx * r * 2 - dx * 0.25, h * 0.5, -dz * r * 2 - dz * 0.25).applyQuaternion(pv.quaternion).add(pv.position).add(new THREE.Vector3(at[0], at[1], at[2]));
    arm.set(shoulder, hand, true);
  });
  return (
    <>
      <SeatedRegular seat={seat} yaw={yaw} look={SPILLER} />
      <Arm arm={arm} sleeve={SPILLER.shirt} skin={SPILLER.skin} />
    </>
  );
}

// ---------------------------------------------------------------- the staff

export const SKIN = ["#f1c7a5", "#d9a27e", "#7d543a"];

export interface Look extends Face, Clothes {
  legs: string;
  skirt?: boolean;
}

/**
 * A giant (to the ball) person: about ten units tall, built from the parts
 * everybody here shares (Folk.tsx). Arms are drawn by the
 * caller, so they can reach for things. Origin at the feet.
 */
function BodyView({ look, walks }: { look: Look; walks?: boolean }) {
  const legs = toon(look.legs);
  // (Legs that walk are kept apart from the rest of her.)
  const Part = walks ? Piece : Fragment;
  const { legs: _, skirt, ...rest } = look;
  return (
    <group scale={PERSON}>
      {[-0.6, 0.6].map((x) => (
        <group key={x} position={[x, 5.2, 0]}>
          <Part>
          <mesh position={[0, -2.45, 0]} material={skirt ? toon(look.skin) : legs} castShadow>
            <cylinderGeometry args={skirt ? [0.42, 0.28, 4.9, 12] : [0.6, 0.46, 4.9, 12]} />
          </mesh>
          <group position={[0, -5.2, 0.05]}>
            <Shoe l={1.6} />
          </group>
          </Part>
        </group>
      ))}
      <Part>
      {skirt ? (
        <mesh position={[0, 4.35, 0]} scale={[1, 1, 0.85]} material={legs} castShadow>
          <cylinderGeometry args={[1.15, 1.7, 2.5, 20]} />
        </mesh>
      ) : (
        <mesh position={[0, 5.15, 0]} scale={[1.2, 0.75, 0.92]} material={legs} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
      )}
      {skirt && look.apron && (
        // The rest of her apron, down over the skirt.
        <mesh position={[0, 4.6, 0]} scale={[1, 1, 0.85]} material={toon(look.apron)} castShadow>
          <cylinderGeometry args={[1.25, 1.68, 2, 14, 1, true, -0.8, 1.6]} />
        </mesh>
      )}
      <group position={[0, 5.15, 0]}>
        <Torso w={1.42} h={4.1} {...clothes(rest)} waist={skirt} />
      </group>
      <mesh position={[0, 9.25, 0]} material={toon(look.skin)}>
        <cylinderGeometry args={[0.42, 0.46, 0.8, 12]} />
      </mesh>
      <group position={[0, 10.45, 0.12]} scale={1.12}>
        <Head {...face(rest)} />
      </group>
      </Part>
    </group>
  );
}

const Piece = ({ children }: { children: ReactNode }) => <Static oneShadow>{children}</Static>;
export const Body = asStatic(BodyView, true);

/** The half of a look that's worn... */
const clothes = ({ shirt, over, tie, apron, belly, waist }: Clothes): Clothes => ({ shirt, over, tie, apron, belly, waist });
/** ...and the half that's him. */
const face = ({ skin, hair, style, beard, moustache, glasses, cap, mood }: Face): Face => ({ skin, hair, style, beard, moustache, glasses, cap, mood });

/** An arm from a shoulder to a hand, both in world space (updated every frame). */
export function useArm() {
  const upper = useRef<THREE.Mesh>(null);
  const lower = useRef<THREE.Mesh>(null);
  const hand = useRef<THREE.Group>(null);
  const joints = useRef<THREE.Group>(null);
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
    if (hand.current) {
      // The hand carries on the way the forearm's going.
      hand.current.position.copy(to);
      if (lower.current) hand.current.quaternion.copy(lower.current.quaternion);
    }
    if (joints.current) {
      joints.current.children[0].position.copy(shoulder);
      joints.current.children[1].position.copy(elbow);
    }
  };
  return { upper, lower, hand, joints, set };
}

export function Arm({ arm, sleeve, skin }: { arm: ReturnType<typeof useArm>; sleeve: string; skin: string }) {
  return (
    <>
      {/* Round at the shoulder and the elbow, so there's no edge or gap where he bends. */}
      <group ref={arm.joints}>
        <mesh material={toon(sleeve)} castShadow>
          <sphereGeometry args={[0.68, 14, 10]} />
        </mesh>
        <mesh material={toon(sleeve)}>
          <sphereGeometry args={[0.54, 12, 8]} />
        </mesh>
      </group>
      <mesh ref={arm.upper} material={toon(sleeve)} castShadow>
        <cylinderGeometry args={[0.52, 0.66, 1, 12]} />
      </mesh>
      <mesh ref={arm.lower} material={toon(skin)} castShadow>
        <cylinderGeometry args={[0.32, 0.44, 1, 12]} />
      </mesh>
      <group ref={arm.hand}>
        <group scale={0.5}>
          <Hand skin={skin} />
        </group>
      </group>
    </>
  );
}

const BARMAID: Look = { shirt: "#f4ead2", legs: "#2f3f6a", skin: SKIN[0], hair: "#7a3b1a", apron: "#1e1e22", skirt: true, style: "bun" };
const BARMAN: Look = { shirt: "#e8e4d8", legs: "#222226", skin: SKIN[1], hair: "#3a2a1e", apron: "#7a1e1e", style: "quiff", moustache: true, belly: 0.3 };

/**
 * The barmaid, walking her tray between the bar and the table. She stands on
 * the pub floor on the far side of the tray from where it tips, holding it
 * out at hand height, and takes a step whenever it moves.
 */
export function Barmaid({ body, yaw, side, stand: standOut = 4.2, stride = 1, mid }: { body: React.RefObject<RapierRigidBody | null>; yaw: number; side: number; stand?: number; stride?: number; mid?: THREE.Vector3 }) {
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
    out.set(-fwd.z, 0, fwd.x).multiplyScalar(-side * Math.sign(standOut));
    const moved = isNaN(last.x) ? 0 : Math.hypot(p.x - last.x, p.z - last.z);
    last.set(p.x, p.y, p.z);
    legs.current += moved * 1.6;
    swing.current += ((moved > 0.002 ? 0.35 : 0) - swing.current) * Math.min(1, dt * 6);
    const stand = Math.abs(standOut);
    // Where she is along the track: she walks only part of the way and reaches the rest.
    const along = mid ? (p.x - mid.x) * fwd.x + (p.z - mid.z) * fwd.z : 0;
    const back = along * (stride - 1);
    root.current.position.set(p.x + out.x * stand + fwd.x * back, PUB_FLOOR_Y, p.z + out.z * stand + fwd.z * back);
    root.current.rotation.y = Math.atan2(-out.x, -out.z);
    // Hands under the near corners of the tray.
    for (const [arm, s] of [
      [left, -1],
      [right, 1],
    ] as const) {
      const shoulder = tmp.set(p.x + out.x * stand + fwd.x * (s * 1.45 * PERSON + back), PUB_FLOOR_Y + 8.6 * PERSON, p.z + out.z * stand + fwd.z * (s * 1.45 * PERSON + back));
      const hand = new THREE.Vector3(p.x + out.x * 0.45 + fwd.x * s * 0.5, p.y - 0.2, p.z + out.z * 0.45 + fwd.z * s * 0.5);
      arm.set(shoulder.clone(), hand);
    }
    const legsGroup = root.current.children[0] as THREE.Group | undefined;
    if (legsGroup) legsGroup.userData.swing = Math.sin(legs.current) * swing.current;
  });
  return (
    // (She turns see-through while she's between you and what you're playing at.)
    <group userData={{ fadeAhead: true }}>
      <group ref={root}>
        <SwingBody look={BARMAID} />
      </group>
      <Arm arm={left} sleeve={BARMAID.shirt} skin={BARMAID.skin} />
      <Arm arm={right} sleeve={BARMAID.shirt} skin={BARMAID.skin} />
    </group>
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
      <BodyView look={look} walks />
    </group>
  );
}

/** A tin serving tray (rim at the course height), with a couple of empties on it. */
export function TrayMesh({ L, W, H, T }: { L: number; W: number; H: number; T: number }) {
  const tin = toon("#b9bec4");
  // A polished brass rim, so you can pick it out across a dark bar.
  const rim = toon("#ffd257");
  return (
    <group>
      <mesh position={[0, -H + 0.02, 0]} material={tin} receiveShadow castShadow>
        <boxGeometry args={[L - T, 0.04, W - T]} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={`s${s}`} position={[0, -H / 2 - 0.004, s * (W / 2 - T / 2)]} material={rim} castShadow>
          <boxGeometry args={[L, H, T]} />
        </mesh>
      ))}
      {[1, -1].map((s) => (
        <mesh key={`e${s}`} position={[s * (L / 2 - T / 2), -H / 2, 0]} material={rim} castShadow>
          <boxGeometry args={[T, H, W]} />
        </mesh>
      ))}
      {/* The one clear space on it, wiped dry. */}
      <mesh position={[-0.12, -H + 0.046, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.min(L, W) * 0.24, Math.min(L, W) * 0.3, 28]} />
        <meshBasicMaterial color="#fff6d8" transparent opacity={0.75} depthWrite={false} />
      </mesh>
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


// ---------------------------------------------------------------- seated regulars

/**
 * A regular perched on a tall bar stool: the stool, legs bent over the seat,
 * body and head, turned to face `yaw` (0 = facing +z). `seat` is the top of
 * the stool. Arms are drawn by the caller (use seatedShoulder for where they start).
 */
export function SeatedRegular({ seat, yaw, look }: { seat: V3; yaw: number; look: Look }) {
  return (
    <>
      <Stool at={[seat[0], 0, seat[2]]} height={seat[1]} />
      <group position={[seat[0], seat[1], seat[2]]} rotation={[0, yaw, 0]}>
        <SatBody look={look} />
      </group>
    </>
  );
}
const SatBody = asStatic(({ look }: { look: Look }) => {
  const legs = toon(look.legs);
  return (
      <group>
        {[-0.75, 0.75].map((x) => (
          <group key={x}>
            {/* Thigh along the seat, shin hanging to the footrest, boot. */}
            <mesh position={[x, 0.65, 1.1]} rotation={[Math.PI / 2, 0, 0]} material={legs} castShadow>
              <capsuleGeometry args={[0.61, 2.4, 4, 12]} />
            </mesh>
            <mesh position={[x, -1.0, 2.35]} material={legs} castShadow>
              <cylinderGeometry args={[0.55, 0.48, 3.3, 12]} />
            </mesh>
            <group position={[x, -2.85, 2.45]}>
              <Shoe l={1.8} />
            </group>
          </group>
        ))}
        <mesh position={[0, 0.55, -0.1]} scale={[1.65, 0.85, 1.4]} material={legs} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
        <group position={[0, 0.3, -0.15]}>
          <Torso w={1.95} h={4.75} {...clothes(look)} />
        </group>
        <mesh position={[0, 5.0, -0.1]} material={toon(look.skin)}>
          <cylinderGeometry args={[0.56, 0.62, 0.9, 12]} />
        </mesh>
        <group position={[0, 6.4, 0.05]} scale={1.5}>
          <Head {...face(look)} />
        </group>
      </group>
  );
}, true);

/** World position of a seated regular's shoulder (side -1 left, +1 right, looking where they face). */
export function seatedShoulder(seat: V3, yaw: number, side: number, out = new THREE.Vector3()) {
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  // Local (x, z) = (side * 1.9, -0.1) turned by yaw about y.
  const lx = -side * 1.9;
  const lz = -0.1;
  return out.set(seat[0] + lx * c + lz * sn, seat[1] + 4.2, seat[2] - lx * sn + lz * c);
}

const RAISER: Look = { shirt: "#5a6b3a", legs: "#3a3026", skin: SKIN[1], hair: "#c4beb4", style: "bald", beard: true, belly: 0.8 };

/**
 * A regular on a stool beyond the foot rail with a great big pint: he sets
 * it down on the rail between sups, then lifts it to his mouth. Down, it's in
 * the way of a ball riding the rail. The collider is the mover's (low, sliding
 * on and off the rail); this draws the glass lifting as it comes back, his arm
 * and him.
 */
export function PintRaiser({ body, piece }: { body: React.RefObject<RapierRigidBody | null>; piece: MoverPiece }) {
  const pintRef = useRef<THREE.Group>(null);
  const arm = useArm();
  const ex = piece.from[0] - piece.to[0];
  const ez = piece.from[2] - piece.to[2];
  const l = Math.hypot(ex, ez) || 1;
  const ux = ex / l;
  const uz = ez / l;
  const seat: V3 = [piece.from[0] + ux * 3.6, 7.4, piece.from[2] + uz * 3.6];
  // He faces the rail.
  const yaw = Math.atan2(-ux, -uz);
  const shoulder = useMemo(() => seatedShoulder(seat, yaw, 1), [seat, yaw]);
  const hand = useMemo(() => new THREE.Vector3(), []);
  const [, h] = piece.size ?? [0.75, 1.3, 0.75];
  useFrame(() => {
    const b = body.current;
    if (!b || !pintRef.current) return;
    const p = b.translation();
    // 0 on the rail, 1 pulled right back.
    const k = Math.min(1, Math.max(0, ((p.x - piece.to[0]) * ux + (p.z - piece.to[2]) * uz) / l));
    const lift = Math.max(0, (k - 0.25) / 0.75);
    const e = lift * lift * (3 - 2 * lift);
    const y = p.y - h / 2 + e * 4.0;
    pintRef.current.position.set(p.x + ux * e * 0.8, y, p.z + uz * e * 0.8);
    // Tipped towards him as he drinks.
    pintRef.current.rotation.set(-uz * e * 0.9, 0, ux * e * 0.9);
    hand.set(p.x + ux * (0.45 + e * 0.8), y + h * 0.45, p.z + uz * (0.45 + e * 0.8));
    arm.set(shoulder, hand, true);
  });
  return (
    <>
      <SeatedRegular seat={seat} yaw={yaw} look={RAISER} />
      <group ref={pintRef}>
        <PintGlass r={0.38} h={h} />
      </group>
      <Arm arm={arm} sleeve={RAISER.shirt} skin={RAISER.skin} />
    </>
  );
}

const SPILLER: Look = { shirt: "#7a3b2a", legs: "#2d2a38", skin: SKIN[0], hair: "#3a2a1e", style: "curly", belly: 0.3 };

/**
 * A regular leaning on the end of the bar: standing on the pub floor, forearms
 * on the bar top. `at` is where he stands; he faces `yaw`.
 */
export const Leaner = asStatic(({ at, yaw, look, reach = 3.2, barY }: { at: V3; yaw: number; look: Look; reach?: number; barY: number }) => {
  const c = Math.cos(yaw);
  const sn = Math.sin(yaw);
  const fwd = new THREE.Vector3(sn, 0, c);
  const side = new THREE.Vector3(c, 0, -sn);
  // (He leans from his feet, so his shoulders are well out in front of them.)
  const sh = (s: number) => new THREE.Vector3(at[0], PUB_FLOOR_Y + 8.45 * PERSON, at[2]).addScaledVector(side, s * 1.24 * PERSON).addScaledVector(fwd, 2.15);
  const hand = (s: number) => new THREE.Vector3(at[0], barY + 0.35, at[2]).addScaledVector(fwd, reach).addScaledVector(side, s * 0.9);
  const sk = toon(look.skin);
  const sl = toon(look.shirt);
  return (
    <>
      <group position={at} rotation={[0, yaw, 0]}>
        <group rotation={[0.18, 0, 0]}>
          <Body look={look} />
        </group>
      </group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Limb a={sh(s)} b={hand(s).clone().addScaledVector(fwd, -1.6)} r={0.66} r2={0.54} mat={sl} />
          <mesh position={sh(s)} material={sl} castShadow>
            <sphereGeometry args={[0.66, 14, 10]} />
          </mesh>
          <mesh position={hand(s).addScaledVector(fwd, -1.6)} material={sl} castShadow>
            <sphereGeometry args={[0.54, 12, 8]} />
          </mesh>
          <Limb a={hand(s).clone().addScaledVector(fwd, -1.6)} b={hand(s)} r={0.44} r2={0.34} mat={sk} />
          <group position={hand(s)} rotation={[0, yaw, 0]}>
            <group rotation={[Math.PI / 2, 0, 0]} scale={0.5}>
              <Hand skin={look.skin} side={-s} />
            </group>
          </group>
        </group>
      ))}
    </>
  );
}, true);

// ---------------------------------------------------------------- the paper fan

const FANNER: Look = { shirt: "#8a3b5a", legs: "#2d2a38", skin: SKIN[0], hair: "#d8d0c4", skirt: true, style: "bob", glasses: true };

/**
 * A regular fanning herself with a big pleated paper fan, held out over the
 * bar. Its draught blows along the lane from the fan towards the cup (strong
 * enough to slide a ball along spilt beer; the dry bar holds one still).
 */
export function HandFan({ piece }: { piece: WindPiece }) {
  const fan = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const arm = useArm();
  const streaks = useRef<THREE.Group>(null);
  const [fx, fy, fz] = piece.fans[0];
  const dx = piece.to[0] - piece.from[0];
  const dz = piece.to[2] - piece.from[2];
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  // She stands to the right of the draught (looking along it), on the floor.
  const sx = -uz;
  const sz = ux;
  const standAt = useMemo(() => new THREE.Vector3(fx + sx * 4.6, PUB_FLOOR_Y, fz + sz * 4.6), [fx, fz, sx, sz]);
  const shoulder = useMemo(() => new THREE.Vector3(), []);
  const hand = useMemo(() => new THREE.Vector3(), []);
  const fanYaw = Math.atan2(ux, uz);
  const leaves = 9;
  const R = 1.3;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const wave = Math.sin(t * 7);
    if (fan.current) {
      fan.current.position.set(fx, fy + wave * 0.15, fz);
      fan.current.rotation.set(0.25 + wave * 0.35, fanYaw, 0);
    }
    if (root.current) {
      root.current.position.copy(standAt);
      root.current.rotation.y = Math.atan2(fx - standAt.x, fz - standAt.z);
    }
    const toFan = Math.atan2(fx - standAt.x, fz - standAt.z);
    shoulder.set(standAt.x + Math.cos(toFan) * 1.4 * PERSON, PUB_FLOOR_Y + 8.6 * PERSON, standAt.z - Math.sin(toFan) * 1.4 * PERSON);
    hand.set(fx, fy - 0.5 + wave * 0.15, fz);
    arm.set(shoulder, hand, false);
    // Draught streaks drifting from the fan along the lane.
    const g = streaks.current;
    if (g) {
      g.children.forEach((c, i) => {
        const u = (t * 0.45 + i / g.children.length) % 1;
        c.position.set(piece.from[0] + dx * u + sx * ((i % 3) - 1) * piece.width * 0.25, piece.from[1] + 0.25 + (i % 2) * 0.15, piece.from[2] + dz * u + sz * ((i % 3) - 1) * piece.width * 0.25);
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * Math.sin(u * Math.PI);
      });
    }
  });
  const paper = useMemo(() => [toon("#f2e6c8"), toon("#c0392b")], []);
  return (
    <>
      <group ref={fan}>
        {/* Pleated leaves in a half circle, on a handle pointing down to her hand. */}
        {Array.from({ length: leaves }, (_, k) => {
          const a = -Math.PI / 2 + ((k + 0.5) / leaves) * Math.PI;
          return (
            <mesh key={k} position={[Math.sin(a) * R * 0.5, Math.cos(a) * R * 0.5, (k % 2) * 0.03]} rotation={[0, 0, -a]} material={paper[k % 2]} castShadow>
              <boxGeometry args={[(Math.PI * R) / leaves * 0.98, R, 0.03]} />
            </mesh>
          );
        })}
        <mesh position={[0, -0.25, 0]} material={toon("#5a3519")}>
          <cylinderGeometry args={[0.08, 0.08, 0.7, 6]} />
        </mesh>
      </group>
      <group ref={root}>
        <Body look={FANNER} />
      </group>
      <Arm arm={arm} sleeve={FANNER.shirt} skin={FANNER.skin} />
      <group ref={streaks}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, fanYaw]}>
            <planeGeometry args={[0.05, 0.9]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}
