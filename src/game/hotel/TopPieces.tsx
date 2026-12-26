"use client";

// How the pieces at the top of the hotel look (holes 16 to 18): the bodyguards,
// the helicopter and the laundry chute. What they do to a ball is in top.ts.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HelipadPiece, HotelPropPiece, LaundryPiece, PestPiece, SecurityPiece } from "../holes/hotelTypes";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, Notice, TEAL } from "./bits";
import { gapAt } from "./clock";
import { sinceHotel } from "./fx";
import { Sliding, nearing } from "./gates";
import { lamp } from "./lamp";
import { gutter } from "./LeisurePieces";
import { padTexture, stripesTexture, unlit } from "./textures";
import { CHUTE, HOIST, hoistAt } from "./top";
import { track } from "./track";

const STEEL = "#c9d3de";
const RED = "#d0453a";
const NAVY = "#2a2d48";

// ------------------------------------------------------------------ 16

/** One bodyguard, in as few bits as will do (there are sixty-odd): suit, shirt, head, hair and dark glasses. */
const PARTS: [THREE.BufferGeometry, string][] = [
  [new THREE.CapsuleGeometry(0.27, 0.78, 3, 10).translate(0, 0.74, 0), "#2b3046"],
  [new THREE.BoxGeometry(0.16, 0.4, 0.06).translate(0, 1.08, 0.25), "#ffffff"],
  [new THREE.BoxGeometry(0.06, 0.34, 0.03).translate(0, 1.06, 0.29), "#b4342a"],
  [new THREE.SphereGeometry(0.2, 12, 9).translate(0, 1.56, 0), "#e8ab84"],
  [new THREE.SphereGeometry(0.21, 12, 6, 0, Math.PI * 2, 0, 1.25).translate(0, 1.59, -0.02), "#3a2a24"],
  [new THREE.BoxGeometry(0.34, 0.09, 0.08).translate(0, 1.59, 0.17), "#15161c"],
];
export function Security({ piece }: { piece: SecurityPiece }) {
  const { at, rings, half, towards, way } = piece;
  const squads = useMemo(() => rings.map((r) => Math.round((r * Math.PI * 2) / 1.38)), [rings]);
  const total = squads.reduce((a, n) => a + n - 1, 0);
  const meshes = useRef<(THREE.InstancedMesh | null)[]>([]);
  const mats = useMemo(() => PARTS.map(([, c]) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGradient() })), []);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => meshes.current.forEach((m) => m && (m.frustumCulled = false)), []);
  const march = useRef(0);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    // At attention till there's a ball coming, then it's quick march; and back to their places after.
    const o = firstPutt() ? [...gameRefs.balls.values()].find((b) => b.moving && b.hotel?.since !== undefined) : undefined;
    march.current = o ? t - o.hotel!.since! : ease(march.current, 0, dt, 1.6);
    const going = o || march.current > 0.05;
    let k = 0;
    squads.forEach((n, i) => {
      const gap = towards + gapAt(piece, i, march.current);
      for (let j = 1; j < n; j++, k++) {
        const a = gap + (j / n) * Math.PI * 2;
        const [x, z] = [Math.cos(a) * rings[i], Math.sin(a) * rings[i]];
        // (They step down off the carpet as they come to it.)
        const aside = z < 0 ? Math.max(0, Math.min(1, (half + 0.5 - Math.abs(x)) / 0.5)) : 0;
        tmp.position.set(at[0] + x, (going ? Math.abs(Math.sin(t * 9 + j)) * 0.12 : 0) - aside * 2.2, at[1] + z);
        tmp.rotation.set(0, Math.PI / 2 - a, 0);
        tmp.updateMatrix();
        for (const m of meshes.current) m?.setMatrixAt(k, tmp.matrix);
      }
    });
    for (const m of meshes.current) if (m) m.instanceMatrix.needsUpdate = true;
  });
  const mid = (way.x1 + way.x2) / 2;
  return (
    <group>
      {PARTS.map(([g], i) => <instancedMesh key={i} ref={(m) => void (meshes.current[i] = m)} args={[g, mats[i], total]} castShadow={i === 0 || i === 3} />)}
      <Static>
        {/* The arch into his side of the room. */}
        {[way.x1 - 0.3, way.x2 + 0.3].map((x) => <Bit key={x} at={[x, 1.4, way.z]} size={[0.3, 2.8, 0.34]} c={CREAM} />)}
        <Bit at={[mid, 2.95, way.z]} size={[way.x2 - way.x1 + 1.2, 0.56, 0.42]} c={CREAM} />
        <Bit at={[mid, 3.28, way.z]} size={[way.x2 - way.x1 + 1.5, 0.12, 0.56]} c={BRASS} />
        {/* Whose cup it is, on the mat: a wreath of stars. */}
        {Array.from({ length: 13 }, (_, i, a = (i / 13) * Math.PI * 2) => <Tube key={i} at={[at[0] + Math.cos(a) * 2.1, 0.008, at[1] + Math.sin(a) * 2.1]} r={0.13} h={0.01} c={BRASS} n={5} />)}
      </Static>
      <Sliding at={[mid, 0.42, way.z]} up={-1} open={firstPutt}><Bit at={[0, 0, 0]} size={[way.x2 - way.x1, 0.8, 0.12]} c={toonMap(repeated(stripesTexture("#ffffff", RED), 4, 1))} /></Sliding>
    </group>
  );
}

// ------------------------------------------------------------------ 17

export function Helipad({ piece }: { piece: HelipadPiece }) {
  const { eye, radius: R, way, out } = piece;
  const it = useRef<THREE.Group>(null);
  const [rotor, tail] = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const wash = useRef<THREE.Group>(null);
  const blur = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e8f2f8", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }), []);
  const puff = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.3, depthWrite: false }), []);
  const pad = useMemo(() => {
    const m = unlit(padTexture()).clone();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -3;
    return m;
  }, []);
  const net = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f2a23a", wireframe: true }), []);
  useFrame(() => {
    const t = gameRefs.physTime;
    // It hovers, with its hook down; and it's wherever the ball is when it's got one.
    const since = sinceHotel("airlifted", t);
    const all = HOIST.hook + HOIST.up + HOIST.over + HOIST.down;
    const back = THREE.MathUtils.smoothstep(since, all + 0.8, all + 3);
    const { u, up } = since < 1e5 ? hoistAt(since) : { u: 0, up: 0 };
    const k = u * (1 - back);
    it.current?.position.set(eye[0] + (out[0] - eye[0]) * k, eye[1] + 2.5 + up + Math.sin(back * Math.PI) * 2.5 + Math.sin(t * 1.7) * 0.06, eye[2] + (out[2] - eye[2]) * k);
    if (it.current) it.current.rotation.set(0, 0, Math.sin(t * 2.4) * 0.03);
    if (rotor.current) rotor.current.rotation.y = t * 26;
    if (tail.current) tail.current.rotation.x = t * 30;
    wash.current?.children.forEach((c, i) => {
      const u = (t * 0.9 + i / 12) % 1;
      const a = i * 2.4 + t * 0.6;
      const d = 1.4 + u * (R - 0.6);
      c.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d);
      c.scale.set(0.5 * u + 0.1, 0.12, 0.5 * u + 0.1);
      c.visible = u < 0.9;
    });
  });
  const mid = (g: { x1: number; x2: number }) => (g.x1 + g.x2) / 2;
  return (
    <group>
      <mesh position={[eye[0], eye[1] + 0.008, eye[2]]} rotation={[-Math.PI / 2, 0, 0]} material={pad}><circleGeometry args={[R - 0.05, 56]} /></mesh>
      {/* The safety net, all the way round. */}
      <mesh position={[eye[0], eye[1] - 1.05, eye[2]]} rotation={[-Math.PI / 2, 0, 0]} material={net}><ringGeometry args={[R, R + 2.6, 60, 5]} /></mesh>
      <mesh position={[eye[0], eye[1] - 0.96, eye[2]]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f2a23a")}><torusGeometry args={[R + 2.6, 0.08, 6, 60]} /></mesh>
      <group ref={wash} position={eye}>{Array.from({ length: 12 }, (_, i) => <mesh key={i} material={puff}><sphereGeometry args={[1, 8, 6]} /></mesh>)}</group>
      <group ref={it} position={eye}>
        <group rotation={[0, 0.9, 0]}>
          <Static>
            <Blob at={[0, 1.35, 0.2]} r={0.95} scale={[0.95, 0.9, 1.45]} c={TEAL} />
            <Blob at={[0, 1.5, 0.85]} r={0.72} scale={[1, 0.85, 1]} c="#bfeaf6" />
            <Bit at={[0, 1.12, 0.1]} size={[1.84, 0.16, 1.7]} c={BRASS} />
            <Tube at={[0, 1.7, -2.3]} r={0.14} r2={0.34} h={2.9} rot={[Math.PI / 2, 0, 0]} c={TEAL} n={14} />
            <Bit at={[0, 2.15, -3.6]} size={[0.1, 1, 0.55]} rot={[-0.3, 0, 0]} c={BRASS} />
            <Tube at={[0, 2.35, 0]} r={0.12} h={0.4} c={STEEL} n={10} />
            {[-0.85, 0.85].map((x) => (
              <group key={x}>
                <Tube at={[x, 0.1, 0.1]} r={0.07} h={2.7} rot={[Math.PI / 2, 0, 0]} c={STEEL} n={10} />
                {[-0.6, 0.7].map((z) => <Tube key={z} at={[x * 0.85, 0.42, z]} r={0.045} h={0.7} rot={[0, 0, x * 0.4]} c={STEEL} n={8} />)}
              </group>
            ))}
          </Static>
          {/* The hook, on its rope. */}
          <Tube at={[0, -0.9, 0]} r={0.03} h={2.6} c="#ffd25a" n={6} />
          <mesh position={[0, -2.2, 0]} rotation={[0, 0, 2.4]} material={toon("#ff7a3d")} castShadow><torusGeometry args={[0.16, 0.05, 8, 18, 4.4]} /></mesh>
          <group ref={rotor} position={[0, 2.58, 0]}>
            {[0, Math.PI / 2].map((a) => <mesh key={a} rotation={[0, a, 0]} material={toon("#3a4250")}><boxGeometry args={[6.4, 0.05, 0.24]} /></mesh>)}
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={blur}><circleGeometry args={[3.2, 40]} /></mesh>
          </group>
          <group ref={tail} position={[0.16, 2.15, -3.7]}>{[0, Math.PI / 2].map((a) => <mesh key={a} rotation={[a, 0, 0]} material={toon("#3a4250")}><boxGeometry args={[0.04, 1.1, 0.12]} /></mesh>)}</group>
        </group>
      </group>
      <Static>
        {/* The gantry over the way on. */}
        {[way.x1 - 0.3, way.x2 + 0.3].map((x) => <Bit key={x} at={[x, eye[1] + 1.3, way.z]} size={[0.2, 2.6, 0.2]} c="#f2a23a" />)}
        <Bit at={[mid(way), eye[1] + 2.75, way.z]} size={[way.x2 - way.x1 + 0.9, 0.5, 0.26]} c="#f2a23a" />
      </Static>
      <Sliding at={[mid(way), eye[1] + 0.42, way.z]} up={-1} open={firstPutt}><Bit at={[0, 0, 0]} size={[way.x2 - way.x1, 0.8, 0.1]} c={toonMap(repeated(stripesTexture("#2a2d38", "#ffd25a"), 4, 1))} /></Sliding>
    </group>
  );
}

// ------------------------------------------------------------------ 18

export function Laundry({ piece }: { piece: LaundryPiece }) {
  const { mouth, lip, lift, desk } = piece;
  const cage = useRef<THREE.Group>(null);
  const way = useMemo(() => track(piece.chute, 1.1), [piece]);
  const slide = useMemo(() => gutter(way, 0.5), [way]);
  const skin = useMemo(() => new THREE.MeshToonMaterial({ color: "#a9c6d4", gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  const ride = way.length / CHUTE.rush;
  const drop = (u: number): [number, number] => [lift.z1 + (lift.z2 - lift.z1) * u, lift.y * (1 - u)];
  useFrame(() => {
    if (!cage.current) return;
    // Off it goes with the ball: a floor behind it, if it's quick, or a floor in front.
    const t = gameRefs.physTime;
    const since = Math.min(sinceHotel("expressed", t) / 1.12, sinceHotel("bundledout", t) * 1.5);
    const u = since < ride ? since / ride : since < ride + 2 ? 1 : 1 - (since - ride - 2) / 3;
    const [z, y] = drop(Math.max(0, Math.min(1, u)));
    cage.current.position.set(lift.x - 0.35, y, z);
  });
  const mx = (mouth.x1 + mouth.x2) / 2;
  const slope = Math.atan2(lift.y, lift.z2 - lift.z1);
  const long = Math.hypot(lift.y, lift.z2 - lift.z1);
  /** The floors it goes by, and their flaps. */
  const flaps = [0.24, 0.42, 0.6, 0.78].map((u) => way.pts[Math.round(u * (way.pts.length - 1))]);
  return (
    <group>
      <mesh geometry={slide} material={skin} castShadow receiveShadow />
      <Static>
        {/* The hatch in the skirting. */}
        {[mouth.x1 - 0.12, mouth.x2 + 0.12].map((x) => <Bit key={x} at={[x, lip[1] + 0.95, mouth.z]} size={[0.24, 1.9, 0.3]} c={MAHOGANY} />)}
        <Bit at={[mx, lip[1] + 2.1, mouth.z]} size={[mouth.x2 - mouth.x1 + 0.7, 0.62, 0.34]} c={MAHOGANY} />
        <Notice at={[mx, lip[1] + 2.72, mouth.z + 0.02]} w={2} h={0.5} k="chute" turn={Math.PI} lines={[{ text: "LAUNDRY", size: 54 }]} />
        <Notice at={[mx, lip[1] + 2.72, mouth.z + 0.06]} w={2} h={0.5} k="chute" lines={[{ text: "LAUNDRY", size: 54 }]} />
        {/* Legs, and a frame at every floor. */}
        {flaps.map(([x, y, z], i) => (
          <group key={i}>
            {[-0.62, 0.62].map((s) => <Bit key={s} at={[x + s, (y + 0.7) / 2, z]} size={[0.1, y + 0.7, 0.1]} c={BRASS} />)}
            <Bit at={[x, y + 0.72, z]} size={[1.34, 0.12, 0.12]} c={BRASS} />
          </group>
        ))}
        {/* The lift's rails, down the side. */}
        {[-0.45, 0.45].map((s) => (
          <group key={s} position={[lift.x - 0.35 + s, lift.y / 2 - 0.1, (lift.z1 + lift.z2) / 2]} rotation={[slope, 0, 0]}><Bit at={[0, 0, 0]} size={[0.1, 0.12, long + 1.4]} c={STEEL} /></group>
        ))}
        {[0.05, 0.35, 0.65].map((u) => { const [z, y] = drop(u); return <Bit key={u} at={[lift.x - 0.35, y / 2 - 0.1, z]} size={[0.9, Math.max(0.1, y - 0.1), 0.14]} c="#9aa8b5" />; })}
        {/* The front desk's bell and register, at the end. */}
        <Bit at={[desk.x - 7.5, 0.5, desk.z2 + 0.5]} size={[0.9, 1, 0.6]} c={MAHOGANY} />
      </Static>
      <Sliding at={[mx, lip[1] + 0.42, mouth.z]} up={-1.1} open={firstPutt}><Bit at={[0, 0, 0]} size={[mouth.x2 - mouth.x1, 0.8, 0.1]} c={BRASS} /></Sliding>
      <Sliding at={[desk.x, 0.26, (desk.z1 + desk.z2) / 2]} up={-0.7} open={() => nearing(desk, -1) < 2.2}><Bit at={[0, 0, 0]} size={[0.1, 0.5, desk.z2 - desk.z1]} c={BRASS} /></Sliding>
      <group ref={cage}>
        <Static>
          <Bit at={[0, 0.1, 0]} size={[1.1, 0.16, 1.2]} c={BRASS} />
          <Bit at={[0, 2.3, 0]} size={[1.2, 0.18, 1.3]} c={BRASS} />
          {[-0.5, 0.5].flatMap((x) => [-0.55, 0, 0.55].map((z) => <Bit key={`${x}${z}`} at={[x, 1.2, z]} size={[0.07, 2.1, 0.07]} c={BRASS} />))}
          <group position={[0, 0.18, 0]} rotation={[0, Math.PI / 2, 0]} scale={1.15}><Person coat="#b4342a" legs={NAVY} hat="pillbox" hatColour="#b4342a" /></group>
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

export function TopPest({ item }: { item: PestPiece["item"] }) {
  if (item === "siren") return (
    <>
      <Bit at={[0, 0.12, 0]} size={[0.7, 0.24, 0.34]} c="#5a6472" />
      <Tube at={[0, 0.42, 0]} r={0.24} h={0.38} c={beacon} n={20} />
      <Blob at={[0, 0.61, 0]} r={0.24} scale={[1, 0.6, 1]} c={beacon} />
    </>
  );
  if (item === "bats") return (
    <>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.22, 0.3, 0]} rotation={[0, 0, -s * 0.35]}><Tube at={[0, 0.05, 0]} r={0.05} h={0.5} c={MAHOGANY} n={8} /><Tube at={[0, 0.5, 0]} r={0.27} h={0.05} rot={[Math.PI / 2, 0, 0]} c="#ff8a2a" n={22} /></group>)}
    </>
  );
  if (item === "deskbell") return (
    <>
      <Tube at={[0, 0.05, 0]} r={0.4} h={0.1} c="#2a2d38" n={24} />
      <Blob at={[0, 0.12, 0]} r={0.35} scale={[1, 0.85, 1]} c={BRASS} />
      <Tube at={[0, 0.46, 0]} r={0.05} h={0.12} c={RED} n={10} />
    </>
  );
  return null;
}
const beacon = lamp("#ff5a4a");

// ------------------------------------------------------------------ props

export function TopProp({ item, l = 2 }: { item: HotelPropPiece["item"]; l?: number }) {
  switch (item) {
    case "detector":
      return (
        <>
          {[-0.62, 0.62].map((z) => <Bit key={z} at={[0, 1.05, z]} size={[0.6, 2.1, 0.16]} c={STEEL} />)}
          <Bit at={[0, 2.15, 0]} size={[0.66, 0.24, 1.5]} c="#5a6472" />
          <Bit at={[0, 0.06, 0]} size={[0.6, 0.12, 1.2]} c="#5a6472" />
          <Bit at={[0, 0.6, 0]} size={[0.5, 1, 1]} c="#33405a" />
          {[-0.62, 0.62].map((z) => [0.5, 1, 1.5].map((y) => <Bit key={`${z}${y}`} at={[0, y, z]} size={[0.62, 0.08, 0.18]} c={beacon} />))}
        </>
      );
    case "piano":
      return (
        <>
          <Blob at={[0, 0.95, -0.1]} r={0.9} scale={[1, 0.2, 1.05]} c="#ffffff" />
          <Bit at={[0, 0.94, 0.55]} size={[1.5, 0.3, 0.6]} c="#ffffff" />
          <Bit at={[0, 1.06, 0.72]} size={[1.3, 0.05, 0.24]} c="#fff8ea" />
          {[-0.5, -0.34, -0.1, 0.06, 0.22, 0.46].map((x) => <Bit key={x} at={[x, 1.1, 0.68]} size={[0.07, 0.05, 0.14]} c="#23253a" />)}
          <Bit at={[-0.1, 1.5, -0.2]} size={[1.4, 0.06, 1.3]} rot={[0, 0, 0.62]} c="#ffffff" />
          {[[-0.6, 0.5], [0.6, 0.5], [0, -0.7]].map(([x, z]) => <Tube key={`${x}`} at={[x, 0.42, z]} r={0.06} r2={0.1} h={0.84} c={BRASS} n={10} />)}
        </>
      );
    case "fruitbasket":
      return (
        <>
          <Tube at={[0, 0.3, 0]} r={0.12} r2={0.44} h={0.6} c={BRASS} n={18} />
          <Tube at={[0, 0.68, 0]} r={0.68} r2={0.4} h={0.2} c="#d9a860" n={22} />
          {[["#e2503e", 0.3, 0.1], ["#8ecb5a", -0.3, 0.16], ["#ff9a3d", 0.02, -0.32], ["#e2503e", -0.1, 0.34], ["#ffd25a", 0.26, -0.22]].map(([c, x, z]) => <Blob key={`${x}`} at={[x as number, 0.92, z as number]} r={0.22} c={c as string} />)}
          <Tube at={[0, 1.18, 0]} r={0.17} r2={0.2} h={0.42} c="#d99a3a" n={14} />
          {[0, 1.25, 2.5, 3.75, 5].map((a) => <Blob key={a} at={[Math.cos(a) * 0.12, 1.52, Math.sin(a) * 0.12]} r={0.22} scale={[0.25, 1, 0.12]} rot={[Math.sin(a) * 0.5, -a, -0.5]} c="#5fae5a" />)}
        </>
      );
    case "cordon":
      return (
        <>
          {[-l / 2 + 0.2, l / 2 - 0.2].map((z) => <group key={z} position={[0, 0, z]}><Tube at={[0, 0.05, 0]} r={0.3} h={0.1} c={BRASS} n={22} /><Tube at={[0, 0.55, 0]} r={0.06} h={1} c={BRASS} n={12} /><Blob at={[0, 1.1, 0]} r={0.12} c={BRASS} /></group>)}
          {Array.from({ length: 7 }, (_, i, u = i / 6) => <Blob key={i} at={[0, 0.92 - Math.sin(u * Math.PI) * 0.42, (u - 0.5) * (l - 0.4)]} r={0.11} scale={[1, 1, 1.9]} c={NAVY} />)}
        </>
      );
    case "aircon":
      return (
        <>
          <Bit at={[0, 0.6, 0]} size={[1.4, 1.2, 1.4]} c={STEEL} />
          {[0.25, 0.45, 0.65, 0.85].map((y) => <Bit key={y} at={[0, y, 0]} size={[1.44, 0.07, 1.1]} c="#8b98a6" />)}
          <Tube at={[0, 1.24, 0]} r={0.55} h={0.12} c="#5a6472" n={26} />
          {[0, 1.57].map((a) => <group key={a} rotation={[0, a, 0]}><Bit at={[0, 1.32, 0]} size={[0.95, 0.03, 0.2]} c="#e6edf2" /></group>)}
        </>
      );
    case "marshal":
      return (
        <>
          <group scale={1.3}><Person coat="#ffd23d" legs={NAVY} hat="helmet" hatColour="#ff8a2a" armless far={false} /></group>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.28, 1.48, 0]} rotation={[0, 0, -s * 0.75]}>
              <Tube at={[0, 0.3, 0]} r={0.075} h={0.7} c="#ffd23d" n={10} />
              <Tube at={[0, 0.98, 0]} r={0.23} h={0.05} rot={[Math.PI / 2, 0, 0]} c="#ff6a2a" n={20} />
            </group>
          ))}
        </>
      );
    case "chimneys":
      return (
        <>
          <Bit at={[0, 0.4, 0]} size={[1.1, 0.8, 1.1]} c="#c9694a" />
          <Bit at={[0, 0.84, 0]} size={[1.24, 0.1, 1.24]} c={CREAM} />
          {[[-0.28, -0.28, 0.9], [0.28, -0.2, 0.7], [0, 0.3, 1]].map(([x, z, h]) => <group key={h}><Tube at={[x, 0.88 + h / 2, z]} r={0.17} r2={0.22} h={h} c="#e08a5a" n={16} /><Tube at={[x, 0.88 + h, z]} r={0.21} h={0.08} c="#c9694a" n={16} /></group>)}
        </>
      );
    case "aerial":
      return (
        <>
          {[-l / 2 + 0.15, l / 2 - 0.15].map((z) => <Bit key={z} at={[0, 0.12, z]} size={[0.5, 0.24, 0.3]} c="#8b98a6" />)}
          <Bit at={[0, 0.3, 0]} size={[0.12, 0.12, l]} c={STEEL} />
          <Tube at={[0, 1.3, 0]} r={0.045} h={2} c={STEEL} n={8} />
          <Bit at={[0, 2.1, 0]} size={[0.05, 0.05, 1.7]} c={STEEL} />
          {[-0.7, -0.35, 0, 0.35, 0.7].map((z) => <Bit key={z} at={[0, 2.1, z]} size={[0.9 - Math.abs(z) * 0.5, 0.04, 0.04]} c={STEEL} />)}
          <Blob at={[0, 2.26, 0.5]} r={0.15} scale={[0.8, 0.85, 1.4]} c="#8b97ad" />
        </>
      );
    case "sandwiches":
      // (Outside the window, on his plank.)
      return (
        <>
          <Bit at={[0, 0.5, 0]} size={[1.3, 0.1, 0.9]} c="#d9a860" />
          {[-0.5, 0.5].map((x) => <Bit key={x} at={[x, 0.25, 0]} size={[0.1, 0.5, 0.8]} c="#b98449" />)}
          <group position={[-0.1, 0.02, -0.05]} scale={1.15}><Person coat="#6fa8dc" legs="#3f5f86" hat="cap" hatColour="#6fa8dc" reach={0.9} /></group>
          <Bit at={[0.42, 0.62, 0.16]} size={[0.4, 0.14, 0.34]} c="#ffe9b8" />
          <Bit at={[0.42, 0.62, 0.16]} size={[0.42, 0.05, 0.36]} c="#8ecb5a" />
        </>
      );
    case "bootboy":
      return (
        <>
          <group scale={1.2}><Person coat="#4f8a6a" legs={NAVY} hat="cap" hatColour="#4f8a6a" reach={0.8} /></group>
          {[0, 1, 2, 3].map((k) => <Bit key={k} at={[(k % 2) * 0.12 - 0.06, 0.92 + k * 0.24, 0.58]} size={[0.62, 0.2, 0.36]} rot={[0, k * 0.2, 0]} c={["#c98f55", "#ffffff", "#7a5ac8", "#ffd25a"][k]} />)}
        </>
      );
    case "dad":
      // (Still in his armbands.)
      return (
        <>
          <group scale={1.3}><Person coat="#8fb8f0" legs="#8fb8f0" belly={0.8} reach={0.1} face={{ style: "short", moustache: true }} hair="#6b4a3a" /></group>
          {[-0.36, 0.36].map((x) => <Blob key={x} at={[x, 1.25, 0]} r={0.17} scale={[1, 0.85, 1]} c="#ff9a3d" />)}
          <Bit at={[0.62, 0.3, 0.1]} size={[0.5, 0.6, 0.3]} c={CORAL} />
        </>
      );
    case "cakeleft":
      return (
        <>
          <Tube at={[0, 0.3, 0]} r={0.62} h={0.1} c={BRASS} n={26} />
          <Tube at={[0, 0.14, 0]} r={0.2} r2={0.4} h={0.28} c={BRASS} n={18} />
          {[0.56, 0.4, 0.25].map((r, i) => <Tube key={r} at={[i * 0.05, 0.52 + i * 0.34, 0]} r={r} h={0.34} c={i % 2 ? "#ffd3df" : "#ffffff"} n={24} />)}
          <Bit at={[0.36, 0.52, 0.36]} size={[0.4, 0.36, 0.4]} rot={[0, 0.78, 0]} c="#e0a35a" />
        </>
      );
    case "bodyguard":
      return <group scale={1.5}><Person coat="#2b3046" legs="#2b3046" tie face={{ style: "short", glasses: true }} hair="#2a1a14" reach={0.25} far={false} /></group>;
    default:
      return null;
  }
}

const SPOTS = [[0.13, 0.13], [0.4, 0.12], [0.12, 0.42], [0.32, 0.32]] as const;
/** What's piled up on the banks up here. */
export function TopBankTop({ look, on }: { look: HotelPropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.8 + 0.3, 0]}>
      {look === "hats" && (
        <>
          <Tube at={[0, 0.3, 0]} r={0.46} h={0.6} c={toonMap(repeated(stripesTexture("#ffffff", ["#ff8fb0", "#58b3ad", "#ffd25a", "#8fb8f0"][i]), 9, 1))} n={26} />
          <Tube at={[0, 0.62, 0]} r={0.5} h={0.12} c={["#ff8fb0", "#58b3ad", "#ffd25a", "#8fb8f0"][i]} n={26} />
          {i < 2 && <><Tube at={[0, 0.72, 0]} r={0.5} h={0.05} c={CREAM} n={26} /><Blob at={[0, 0.78, 0]} r={0.28} c={CREAM} /></>}
        </>
      )}
      {look === "gifts" && (
        <>
          <Bit at={[0, 0.34, 0]} size={[0.8 - i * 0.08, 0.68, 0.8 - i * 0.08]} c={["#2f4a86", "#ffffff", "#b4342a", "#2f7f86"][i]} />
          {[0, Math.PI / 2].map((a) => <group key={a} rotation={[0, a, 0]}><Bit at={[0, 0.34, 0]} size={[0.14, 0.71, 0.83 - i * 0.08]} c={BRASS} /></group>)}
          <Blob at={[0, 0.76, 0]} r={0.17} scale={[1.5, 0.7, 0.8]} c={BRASS} />
        </>
      )}
      {look === "ducts" && (
        <>
          <Tube at={[0, 0.42, 0]} r={0.3} h={0.84} c={STEEL} n={18} />
          <Blob at={[0, 0.86, 0]} r={0.42} scale={[1, 0.75, 1]} c={i % 2 ? "#a7b4c2" : "#dbe4ec"} />
          {[0, 1, 2, 3].map((k) => <Bit key={k} at={[0, 0.86, 0]} size={[0.86, 0.32, 0.03]} rot={[0, (k * Math.PI) / 4, 0]} c="#8b98a6" />)}
        </>
      )}
      {look === "pigeons" && (
        <>
          <Bit at={[0, 0.3, 0]} size={[0.8, 0.6, 0.8]} c={["#d9a860", "#c98f55", "#e0b878", "#b98449"][i]} />
          <Blob at={[0, 0.82, 0]} r={0.24} scale={[0.85, 0.9, 1.45]} c={i % 2 ? "#ffffff" : "#8b97ad"} />
          <Blob at={[0, 1.08, 0.24]} r={0.15} c={i % 2 ? "#ffffff" : "#6f7b94"} />
          <Tube at={[0, 1.06, 0.42]} r={0.01} r2={0.045} h={0.16} rot={[Math.PI / 2, 0, 0]} c="#ffb43a" n={6} />
        </>
      )}
    </group>
  ));
}
