"use client";

// The house itself, all in one: the dress circle over the back of the stalls, the pit, and the
// stage with whichever act's on. (holes/theatre/plan.ts says where; Theatre.tsx is the front of house.)
// Walls only show from the inside, since the camera's often behind them.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HoleDef, Vec3 } from "../holes/types";
import { AT, BALCONY, FLIES, STAGE, STALLS } from "../holes/theatre/plan";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { repeated } from "../textures";
import { Crowd, sitters } from "./Crowd";
import { Stood } from "./People";
import { circleTexture, damaskTexture, panelTexture, pitTexture, plushTexture, stageTexture, starsTexture } from "./textures";
import { Arena, Finale, Flies as FlyTower, Revue } from "./Scenes";
import { Column, Sconce, Slab, Wall } from "./Theatre";

const GOLD = "#e6b450";
const still = { noCam: true, noFade: true };
const [WEST, EAST] = [-10, 32];
const MIDDLE = 11;
/** The wall behind the circle, the front of the circle, where the stalls stop, the front of the stage, and the back wall of it. */
const [BACK, CIRCLE_FRONT, STALLS_END, FRONT, FAR] = [-29.4, -54.2, -87.2, -110.1, -143];
const [UPSTAGE, DEEP] = [FAR, -152];
const HIGH = 30;
/** The stage's opening. */
const ARCH = { x1: -6.4, x2: 28.4, h: 20 };
const crimson = () => damaskTexture("#64142e", "#7a1f3a");
const DARK = "#1d0a12";

/** The stalls either side of the course (which has the middle), on the same slope. */
function Rake({ x1, x2 }: { x1: number; x2: number }) {
  const rise = 1.1;
  const m = useMemo(() => new THREE.MeshToonMaterial({ map: repeated(plushTexture(), (x2 - x1) * 0.4, 12), color: "#c4a9b4", gradientMap: toonGradient() }), [x1, x2]);
  const [z1, z2] = [STALLS_END, -56];
  return (
    <mesh rotation={[-Math.PI / 2 + Math.atan2(rise, z2 - z1), 0, 0]} position={[(x1 + x2) / 2, STALLS + rise / 2 - 0.12, (z1 + z2) / 2]} material={m} receiveShadow userData={still}>
      <planeGeometry args={[x2 - x1, z2 - z1 + 0.1]} />
    </mesh>
  );
}

function Seats({ people }: { people: ReturnType<typeof sitters> }) {
  const m = useRef<THREE.InstancedMesh>(null);
  const place = (e: THREE.InstancedMesh | null) => {
    m.current = e;
    if (!e) return;
    const o = new THREE.Matrix4();
    people.forEach((p, i) => e.setMatrixAt(i, o.makeTranslation(p.at[0], p.at[1] + 0.72, p.at[2] + 0.26)));
    e.instanceMatrix.needsUpdate = true;
    e.computeBoundingSphere();
  };
  return <instancedMesh ref={place} args={[undefined, undefined, people.length]} material={toon("#8f1a30")} userData={still}><boxGeometry args={[0.92, 1.42, 0.14]} /></instancedMesh>;
}

/** A box at the side of the stage: gilt front and curtains. (The people in it are with the rest of the crowd.) */
const BOXES = [-99, -92].flatMap((z) => [4.5, 11].map((y) => [y, z] as const));
function Box({ x, y, z, side }: { x: number; y: number; z: number; side: 1 | -1 }) {
  return (
    <group position={[x, y, z]} rotation={[0, side * (Math.PI / 2) * -1, 0]}>
      <mesh position={[0, 1.5, 0.05]} material={shining("#3a0c1c")}><planeGeometry args={[4, 4.4]} /></mesh>
      <Bit at={[0, -0.1, 0.7]} size={[4.4, 0.2, 1.5]} c="#5d1d22" />
      <Tube at={[0, 0.4, 0.75]} r={2.2} r2={1.7} h={1} c="#efe0c4" n={22} />
      <Tube at={[0, 0.92, 0.75]} r={2.28} h={0.14} c={GOLD} n={22} />
      <Tube at={[0, -0.12, 0.75]} r={1.8} r2={0.5} h={0.7} c={GOLD} n={18} />
      {[-1, 1].map((s) => <Tube key={s} at={[s * 1.75, 2.2, 0.5]} r={0.22} r2={0.4} h={2.9} c="#a81f38" n={10} />)}
      <Bit at={[0, 3.6, 0.6]} size={[4.3, 0.7, 0.9]} c="#a81f38" />
      <Bit at={[0, 3.22, 0.62]} size={[4.35, 0.14, 0.95]} c={GOLD} />
    </group>
  );
}

/** (`gods`: whether to put the top balcony in. Up in the circle it'd be between you and the ball.) */
function Auditorium({ gods: withGods }: { gods: boolean }) {
  const front = useMemo(() => [...[-60, -64, -68, -72, -76, -80, -84].flatMap((z) => {
    const y = STALLS + 1.1 * Math.min(1, Math.max(0, (z - STALLS_END) / 31)) - 0.1;
    return [...sitters(WEST + 0.6, -3, y, z), ...sitters(25, EAST - 0.6, y, z)];
  })], []);
  const upper = useMemo(() => [-33, -37, -41, -45, -49].flatMap((z) => sitters(WEST + 0.6, 0, BALCONY - 0.1, z)).concat([-30.3].flatMap((z) => sitters(1, 28, BALCONY + 0.25, z)).filter((p) => p.at[2] < -31 || Math.abs(p.at[0] - 12) > 1.4)), []);
  const boxes = useMemo(() => BOXES.flatMap(([y, z]) => [WEST + 1.05, EAST - 1.05].flatMap((x) => [-0.7, 0.5].map((d) => ({ at: [x, y - 0.1, z + d] as Vec3 })))), []);
  const gods = useMemo(() => [0, 1, 2].flatMap((k) => sitters(WEST + 1, EAST - 1, 20.2 + k * 0.8, -35 + k * 1.8, 1.25)), []);
  return (
    <>
      {/* The stalls, and the dark under the circle. */}
      <Rake x1={WEST} x2={-2} />
      <Rake x1={24} x2={EAST} />
      <Slab x1={WEST} z1={-56.5} x2={EAST} z2={BACK} y={STALLS + 1.0} tex={plushTexture} u={2.5} tint="#a08490" />
      {/* Round the outside of the circle, and the soffit underneath it. */}
      <Slab x1={WEST} z1={CIRCLE_FRONT} x2={0.75} z2={BACK} y={BALCONY - 0.1} tex={circleTexture} u={2.5} />
      <Slab x1={28.25} z1={-48} x2={EAST} z2={BACK} y={BALCONY - 0.1} tex={circleTexture} u={2.5} />
      <Slab x1={0.75} z1={-31} x2={28.25} z2={BACK} y={BALCONY - 0.1} tex={circleTexture} u={2.5} />
      <Wall a={[WEST, BACK]} b={[WEST, FRONT]} y1={-0.1} y2={HIGH} mat={crimson} />
      <Wall a={[EAST, FRONT]} b={[EAST, BACK]} y1={-0.1} y2={HIGH} mat={crimson} />
      <Wall a={[EAST, BACK]} b={[WEST, BACK]} y1={STALLS} y2={HIGH} mat={crimson} />
      {/* The pit: its floor's edges, and the walls down to it. */}
      <Slab x1={-7} z1={-110} x2={29} z2={STALLS_END} y={-0.06} tex={pitTexture} tint="#e0c8c0" />
      <Wall a={[29, STALLS_END]} b={[-7, STALLS_END]} y1={-0.1} y2={STALLS} mat={panelTexture} u={1.4} />
      <Wall a={[-7, STALLS_END]} b={[-7, FRONT]} y1={-0.1} y2={STALLS} mat={panelTexture} u={1.4} />
      <Wall a={[29, FRONT]} b={[29, STALLS_END]} y1={-0.1} y2={STALLS} mat={panelTexture} u={1.4} />
      <Wall a={[-7, FRONT + 0.03]} b={[29, FRONT + 0.03]} y1={-0.1} y2={STAGE} mat={panelTexture} u={1.4} />
      <Slab x1={WEST} z1={FRONT} x2={-7} z2={STALLS_END} y={STALLS - 0.05} tex={plushTexture} u={2.5} />
      <Slab x1={29} z1={FRONT} x2={EAST} z2={STALLS_END} y={STALLS - 0.05} tex={plushTexture} u={2.5} />
      <Static>
        <group userData={still}>
          {/* Front of the circle where the course doesn't run, and the pillars that hold it up. */}
          <Bit at={[(WEST + 0.75) / 2, BALCONY + 0.1, CIRCLE_FRONT]} size={[0.75 - WEST, 1.5, 0.3]} c="#efe0c4" />
          <Bit at={[(WEST + 0.75) / 2, BALCONY + 0.86, CIRCLE_FRONT]} size={[0.75 - WEST, 0.12, 0.44]} c={GOLD} />
          <Bit at={[(28.25 + EAST) / 2, BALCONY + 0.1, -48]} size={[EAST - 28.25, 1.5, 0.3]} c="#efe0c4" />
          {[-44, -36].flatMap((z) => [1, 28].map((x) => <Column key={`${x}${z}`} at={[x, STALLS + 0.9, z]} h={BALCONY - STALLS - 1.7} r={0.4} />))}
          {/* The gods, up under the roof. */}
          {withGods && <>
          <Bit at={[MIDDLE, 20.2, -33]} size={[EAST - WEST, 0.5, 7]} c="#5d1d22" />
          <Bit at={[MIDDLE, 20.7, -36.6]} size={[EAST - WEST, 1.3, 0.3]} c="#efe0c4" />
          <Bit at={[MIDDLE, 21.4, -36.6]} size={[EAST - WEST, 0.14, 0.46]} c={GOLD} />
          {[-4, 1, 6, 11, 16, 21, 26].map((x) => <Blob key={x} at={[x, 20.7, -36.8]} r={0.5} c={GOLD} scale={[1.4, 0.8, 0.3]} />)}
          </>}
          {BOXES.flatMap(([y, z]) => [<Box key={`w${z}${y}`} x={WEST} y={y} z={z} side={-1} />, <Box key={`e${z}${y}`} x={EAST} y={y} z={z} side={1} />])}
          {[-80, -70, -60].flatMap((z) => [<Sconce key={`w${z}`} at={[WEST + 0.02, 7, z]} turn={Math.PI / 2} />, <Sconce key={`e${z}`} at={[EAST - 0.02, 7, z]} turn={-Math.PI / 2} />])}
          {/* The pit rail. */}
          <Tube at={[MIDDLE, STALLS + 0.75, STALLS_END + 0.1]} r={0.06} h={36} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} />
          {[-7, -2.5, 2, 6.5, 11, 15.5, 20, 24.5, 29].map((x) => <Tube key={x} at={[x, STALLS + 0.36, STALLS_END + 0.1]} r={0.045} h={0.76} c={GOLD} n={6} />)}
        </group>
        {/* The band, round the edges. */}
        {([[7, "#1f1d33"], [13.4, "#23213a"], [17.6, "#1f1d33"], [22.5, "#23213a"]] as const).map(([x, c], i) => (
          <group key={x}>
            <Stood at={[x, 0, -87.85]} turn={Math.PI} coat={c} tie reach={0.6} hair={["#8a4a22", "#2b1a14", "#e2b36b", "#c9c4c0"][i]} skin={["#f0b48c", "#8a5a3c", "#d99a70", "#f6c9a4"][i]} />
            <Blob at={[x, 0.62, -88.15]} r={0.3} c="#a8562a" scale={[1, 1.35, 0.45]} />
            <Tube at={[x, 1.3, -88.15]} r={0.03} h={0.8} c="#4a2414" n={6} />
          </group>
        ))}
        {([[3, 0], [10.4, 1], [15, 2], [23.6, 1]] as const).map(([x, i]) => <Stood key={x} at={[x, 0, -109.2]} turn={0} coat="#1f1d33" tie reach={0.9} hair={["#4a2c20", "#c98a4a", "#2b1a14"][i]} skin={["#d99a70", "#f0b48c", "#6e452e"][i]} />)}
        {([3, 10.4, 15, 23.6] as const).map((x) => <Tube key={x} at={[x, 1.0, -108.75]} r={0.03} r2={0.11} h={0.7} rot={[-0.9, 0, 0]} c="#1b1826" n={10} />)}
      </Static>
      <Seats people={front} />
      <Crowd people={front} seed={3} />
      <Crowd people={boxes} seed={12} />
      <Seats people={upper} />
      <Crowd people={upper} seed={8} />
      {withGods && <Crowd people={gods} seed={5} />}
      {[-80, -60].flatMap((z) => [<Halo key={`w${z}`} at={[WEST + 0.6, 7.1, z]} size={3} />, <Halo key={`e${z}`} at={[EAST - 0.6, 7.1, z]} size={3} />])}
      <Gasolier />
    </>
  );
}

/** The great chandelier, turned down for the show. */
const Gasolier = () => (
  <>
    <Static>
      <group position={[MIDDLE, 25, -72]} userData={still}>
        <Tube at={[0, 3, 0]} r={0.08} h={5} c={GOLD} n={8} />
        {([[2.6, 0], [1.7, 0.9], [0.8, 1.7]] as const).map(([r, y]) => (
          <group key={r}>
            <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(GOLD)}><torusGeometry args={[r, 0.09, 8, 36]} /></mesh>
            {Array.from({ length: Math.round(r * 6) }, (_, i) => (i / Math.round(r * 6)) * Math.PI * 2).map((a) => <mesh key={a} position={[Math.cos(a) * r, y + 0.22, Math.sin(a) * r]} material={shining("#ffe9b8")}><sphereGeometry args={[0.13, 8, 6]} /></mesh>)}
          </group>
        ))}
        <Blob at={[0, -0.5, 0]} r={0.5} c="#dff0ff" scale={[1, 1.3, 1]} />
      </group>
    </Static>
    <Halo at={[MIDDLE, 25.6, -72]} size={13} strength={0.4} />
  </>
);

/** The arch, the curtains, and the lights along the front. */
/** (For the finale the lights along the front are the course's own, and the right-hand curtain's tucked back clear of the way down.) */
function Proscenium({ last }: { last?: boolean }) {
  const arch = useMemo(() => {
    const s = new THREE.Shape([[WEST, STALLS - 0.1], [EAST, STALLS - 0.1], [EAST, HIGH], [WEST, HIGH]].map(([x, y]) => new THREE.Vector2(x, y)));
    const o = new THREE.Path();
    o.moveTo(ARCH.x1, STALLS - 0.05);
    o.lineTo(ARCH.x1, ARCH.h - 5);
    o.quadraticCurveTo(ARCH.x1, ARCH.h, MIDDLE, ARCH.h);
    o.quadraticCurveTo(ARCH.x2, ARCH.h, ARCH.x2, ARCH.h - 5);
    o.lineTo(ARCH.x2, STALLS - 0.05);
    s.holes.push(o);
    return new THREE.ShapeGeometry(s, 18);
  }, []);
  const wall = useMemo(() => new THREE.MeshToonMaterial({ map: repeated(damaskTexture("#8e2a3c", "#a53b4a"), 0.3, 0.22), gradientMap: toonGradient() }), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([[ARCH.x1, STAGE], [ARCH.x1, 9], [ARCH.x1 + 0.3, ARCH.h - 4], [ARCH.x1 + 4.5, ARCH.h - 1], [MIDDLE, ARCH.h], [ARCH.x2 - 4.5, ARCH.h - 1], [ARCH.x2 - 0.3, ARCH.h - 4], [ARCH.x2, 9], [ARCH.x2, STAGE]].map(([x, y]) => new THREE.Vector3(x, y, FRONT))), []);
  const lamps = useMemo(() => Array.from({ length: 17 }, (_, i) => -5 + i * 2), []);
  // The finale's played on both sides of the arch: from overhead (the way in, and the view of the whole hole) it'd hide the tee.
  const top = useRef<THREE.Group>(null);
  useFrame(({ camera }) => void (top.current!.visible = !last || camera.position.y < ARCH.h - 2));
  return (
    <>
      <group ref={top}>
      <mesh geometry={arch} material={wall} position={[0, 0, FRONT]} userData={still} />
      <Static>
        <group userData={still}>
          <mesh material={toon(GOLD)}><tubeGeometry args={[curve, 70, 0.42, 8]} /></mesh>
          {/* The albatross over the arch. */}
          <group position={[MIDDLE, ARCH.h + 1.6, FRONT + 0.3]}>
            <Blob at={[0, 0, 0]} r={0.8} c="#fff6ea" scale={[0.9, 1.1, 0.5]} />
            {[-1, 1].map((s) => <Blob key={s} at={[s * 3, 0.7, 0]} r={2.7} c="#fff6ea" scale={[1.1, 0.24, 0.12]} rot={[0, 0, s * 0.24]} />)}
            <Blob at={[0, 1, 0.2]} r={0.46} c="#fff6ea" />
            <Tube at={[0.3, 0.9, 0.4]} r={0.05} r2={0.15} h={0.7} rot={[0, 0, -1.4]} c="#f2a83c" n={8} />
          </group>
          {[0, 1, 2, 3, 4, 5, 6].map((k) => <Blob key={k} at={[-3.6 + k * 4.87, ARCH.h - 1.1, FRONT - 0.6]} r={2.7} c={k % 2 ? "#b3243c" : "#9c1d36"} scale={[1, 0.62, 0.2]} />)}
          {[0, 1, 2, 3, 4, 5, 6].map((k) => <Blob key={k} at={[-3.6 + k * 4.87, ARCH.h - 2.7, FRONT - 0.5]} r={0.24} c={GOLD} scale={[1, 1.7, 1]} />)}
        </group>
      </Static>
      </group>
      <Static>
        <group userData={still}>
          {/* The curtains, drawn back. */}
          {[-1, 1].map((s) => (last && s > 0 ? [0] : [0, 1, 2, 3]).map((k) => <Tube key={`${s}${k}`} at={[s < 0 ? ARCH.x1 + 0.3 + k * 0.75 : ARCH.x2 - 0.3 - k * 0.75, 11 + k * 0.5, FRONT - 0.7 - (k % 2) * 0.25]} r={0.48} r2={0.6 - k * 0.07} h={16 - k} c={k % 2 ? "#8e1a32" : "#b3243c"} n={10} />))}
          {/* Footlights, in their shells. */}
          {(last ? [] : lamps).map((x) => (
            <group key={x} position={[x, STAGE, FRONT + 0.05]}>
              <mesh rotation={[0, 0, 0]} material={toon(GOLD)}><sphereGeometry args={[0.24, 10, 6, 0, Math.PI, 0, Math.PI / 2]} /></mesh>
              <mesh position={[0, 0.1, -0.1]} material={shining("#fff0c4")}><sphereGeometry args={[0.1, 8, 6]} /></mesh>
            </group>
          ))}
        </group>
      </Static>
      {(last ? [] : lamps).filter((_, i) => i % 4 === 0).map((x) => <Halo key={x} at={[x, STAGE + 0.3, FRONT - 0.2]} size={3.4} strength={0.35} />)}
    </>
  );
}

// ------------------------------------------------------------------ the three acts

/** The painted cloth at the back, seen from the front: a sky from `top` to `low`. */
function Backcloth({ top, low, z = FAR }: { top: string; low: string; z?: number }) {
  const m = useMemo(() => {
    const g = new THREE.PlaneGeometry(44, 28, 1, 6);
    const [a, b, c] = [new THREE.Color(top), new THREE.Color(low), new THREE.Color()];
    const col: number[] = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      c.copy(b).lerp(a, (g.attributes.position.getY(i) + 14) / 28);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return { g, m: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  }, [top, low]);
  return <mesh geometry={m.g} material={m.m} position={[MIDDLE, 16, z]} userData={still} />;
}
/** A cut-out on the stage floor, with its strut and its painted edges showing. */
const Flat = ({ at, w, h, c, turn = 0 }: { at: Vec3; w: number; h: number; c: string; turn?: number }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Bit at={[0, h / 2, 0]} size={[w, h, 0.12]} c={c} />
    <Bit at={[0, h * 0.35, -0.5]} size={[0.12, h * 0.8, 0.12]} rot={[0.35, 0, 0]} c="#c98f55" />
  </group>
);

const PaintedTree = ({ at, s, c }: { at: Vec3; s: number; c: string }) => (
  <group position={at} scale={s}>
    <Bit at={[0, 1.6, 0]} size={[0.7, 3.2, 0.1]} c="#6a4430" />
    {([[0, 4.2, 1.7], [-1.1, 3.4, 1.15], [1.15, 3.3, 1.1], [0.2, 5.5, 1.1]] as const).map(([x, y, r]) => <Blob key={y} at={[x, y, 0]} r={r} c={c} scale={[1, 1, 0.08]} />)}
  </group>
);

function Forest() {
  return (
    <>
      <Backcloth top="#16204c" low="#4a7a8c" />
      <Static>
        <group userData={still}>
          {/* A cardboard moon on a string. */}
          <Tube at={[20, 21, -141.6]} r={0.03} h={9} c="#fff0cf" n={5} />
          <Tube at={[20, 16, -141.6]} r={2.4} h={0.14} rot={[Math.PI / 2, 0, 0]} c="#ffe9a8" n={36} />
          <Tube at={[20.9, 16.5, -141.5]} r={0.5} h={0.14} rot={[Math.PI / 2, 0, 0]} c="#f2cf78" n={20} />
          {[-6, -2, 2, 6.5, 11, 15, 19.5, 24, 28].map((x, i) => <PaintedTree key={x} at={[x, STAGE, -141.4 + (i % 2) * 1.2]} s={1.5 + (i % 3) * 0.3} c={["#1f5a4c", "#256a50", "#2f7a5c"][i % 3]} />)}
          {[-136, -130, -124, -117].map((z, i) => [-6.4, 28.6].map((x) => <PaintedTree key={`${x}${z}`} at={[x + (i % 2) * 0.8, STAGE, z]} s={1.35 + (i % 2) * 0.3} c={i % 2 ? "#2f7a5c" : "#256a50"} />))}
          {[-4.2, 26.4].map((x) => [-133, -127, -120].map((z, i) => <Blob key={`${x}${z}`} at={[x, STAGE + 0.5, z]} r={1.1} c={i % 2 ? "#2f7a50" : "#3a8a5c"} scale={[1, 0.8, 0.9]} />))}
          {/* A sleeping beauty's cottage, in the distance. (It's quite near, and quite small.) */}
          <Flat at={[1.4, STAGE, -140]} w={3} h={2.4} c="#efd6a8" />
          <mesh position={[1.4, STAGE + 3, -140]} rotation={[0, 0, Math.PI / 4]} material={toon("#a8433a")}><boxGeometry args={[2.3, 2.3, 0.1]} /></mesh>
          <mesh position={[1.4, STAGE + 1.4, -139.9]} material={shining("#ffd36b")}><planeGeometry args={[0.7, 0.7]} /></mesh>
        </group>
      </Static>
      <Halo at={[20, 16, -141]} size={9} colour="#ffe9b8" strength={0.35} />
    </>
  );
}

function Storm() {
  const ship = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime;
    ship.current!.rotation.x = Math.sin(t * 0.9) * 0.05;
    ship.current!.position.y = STAGE + Math.sin(t * 1.3) * 0.16;
  });
  return (
    <>
      <Backcloth top="#141830" low="#5a6f8c" />
      <Static>
        <group userData={still}>
          {/* Clouds on strings. */}
          {([[-3, 17, 2.6], [5, 15.5, 3.1], [14, 17.5, 3], [24, 15.8, 2.8]] as const).map(([x, y, r], i) => (
            <group key={x} position={[x, y, -141 + (i % 2)]}>
              {[-1, 1].map((s) => <Tube key={s} at={[s * r * 0.6, 5, 0]} r={0.025} h={9} c="#cfd4e4" n={5} />)}
              {[-0.8, 0, 0.8].map((k) => <Blob key={k} at={[k * r, k ? 0 : 0.6, 0]} r={r * (k ? 0.7 : 0.9)} c={i % 2 ? "#4a5478" : "#5c6890"} scale={[1, 0.62, 0.1]} />)}
            </group>
          ))}
          {/* Cliffs up the back, and the harbour houses down the side. */}
          {[-7, -2, 3, 8, 13, 18, 23, 28].map((x, i) => <Flat key={x} at={[x, STAGE, -139.6 - (i % 2) * 0.8]} w={5.6} h={3.4 + ((i * 7) % 4) * 0.9} c={i % 2 ? "#6a7488" : "#7d879c"} />)}
          {([[-129, "#c9756a"], [-124, "#d9b46a"], [-118, "#6a9c9c"]] as const).map(([z, c], i) => (
            <group key={z}>
              <Flat at={[-7.2, STAGE, z]} w={4.4} h={4.6 + i * 0.7} c={c} turn={Math.PI / 2} />
              {[-1, 1].map((s) => <mesh key={s} position={[-7.1, STAGE + 2.8, z + s]} rotation={[0, Math.PI / 2, 0]} material={shining("#ffd98a")}><planeGeometry args={[0.7, 0.9]} /></mesh>)}
            </group>
          ))}
        </group>
      </Static>
      {/* The galleon, on wheels, on the far side of the pier. (Its bowsprit's a mover: holes/theatre/stage.ts.) */}
      <group ref={ship} position={[31.2, STAGE, 11.5 - 136]}>
        <Static>
          <group userData={still}>
            <Bit at={[0, 1.6, 0]} size={[4.6, 2.4, 3.6]} c="#8a4a26" />
            <Bit at={[-1.4, 1.5, 0]} size={[2.6, 2, 2.4]} c="#9c5630" />
            {[0.9, 1.7, 2.5].map((y) => <Bit key={y} at={[0, y, 0]} size={[4.72, 0.12, 3.72]} c={GOLD} />)}
            {[-1.1, 0, 1.1].map((x) => <mesh key={x} position={[x, 1.3, 1.87]} material={shining("#ffcf7a")}><planeGeometry args={[0.5, 0.5]} /></mesh>)}
            <Tube at={[0.4, 7, 0]} r={0.16} r2={0.24} h={9.6} c="#6a4430" n={10} />
            {([[5, 5.4, 2.6], [8.3, 4.2, 2.2]] as const).map(([y, w, h]) => <group key={y}><Bit at={[0, y + h / 2, 0]} size={[0.14, 0.14, w + 0.6]} c="#6a4430" /><Blob at={[-0.4, y, 0]} r={1} c="#fff0d8" scale={[0.5, h / 2, w / 2]} /></group>)}
            <Bit at={[-0.1, 11.4, 0.5]} size={[0.05, 0.7, 1.1]} c="#23213a" />
            {[-1.2, 1.2].map((x) => [-1.5, 1.5].map((z) => <Tube key={`${x}${z}`} at={[x, 0.3, z]} r={0.34} h={0.2} rot={[Math.PI / 2, 0, 0]} c="#c9a86a" n={16} />))}
          </group>
        </Static>
      </group>
    </>
  );
}

function Magic() {
  const beams = useMemo(() => new THREE.MeshBasicMaterial({ color: "#c9b8ff", transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), []);
  const drape = useMemo(() => toonMap(repeated(starsTexture(), 7, 4), "#d8d0ff"), []);
  return (
    <>
      <mesh position={[MIDDLE, 13, FAR + 0.4]} material={drape} userData={still}><planeGeometry args={[44, 22]} /></mesh>
      <Static>
        <group userData={still}>
          {Array.from({ length: 15 }, (_, i) => -7 + i * 2.6).map((x, i) => <Tube key={x} at={[x, 11, FAR + 1.1]} r={0.42} h={18} c={i % 2 ? "#3c2f8c" : "#4a3aa0"} n={8} />)}
          {/* The name of the act, in lights. */}
          {[0, 1, 2, 3, 4].map((i) => <Blob key={i} at={[3 + i * 4, 15.4 + (i === 2 ? 1 : i % 2 ? 0.6 : 0), FAR + 2]} r={0.5} c={shining("#ffe39a")} />)}
          {/* Doves, and the cabinet somebody went into last week. */}
          <group position={[-5.6, STAGE, -130]}>
            <Bit at={[0, 2.1, 0]} size={[2, 4.2, 2]} c="#8e1a5c" />
            <Bit at={[0, 4.3, 0]} size={[2.3, 0.2, 2.3]} c={GOLD} />
            <Bit at={[1.02, 2, 0]} size={[0.06, 3.6, 1.5]} c="#5a1040" />
            <Blob at={[1.1, 2, 0.55]} r={0.1} c={GOLD} />
          </group>
          <group position={[27.6, STAGE, -122]}>
            <Tube at={[0, 1, 0]} r={0.06} h={2} c={GOLD} n={8} />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Tube key={i} at={[Math.cos(i * 0.785) * 0.6, 2.6, Math.sin(i * 0.785) * 0.6]} r={0.02} h={1.2} c={GOLD} n={5} />)}
            <mesh position={[0, 3.2, 0]} material={toon(GOLD)}><sphereGeometry args={[0.62, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
            <Blob at={[0, 2.4, 0]} r={0.24} c="#ffffff" scale={[1.3, 0.9, 0.8]} />
            <Blob at={[0.26, 2.62, 0]} r={0.13} c="#ffffff" />
          </group>
        </group>
      </Static>
      {([[2, 0.32], [20, -0.32]] as const).map(([x, lean]) => (
        <mesh key={x} position={[MIDDLE - 1 + (x - MIDDLE) * 0.5, STAGE + 7.5, -125]} rotation={[0, 0, lean]} material={beams} userData={still}><cylinderGeometry args={[0.4, 5, 16, 24, 1, true]} /></mesh>
      ))}
      <LightPool at={[AT[9][0] + 11.5, STAGE + 0.02, AT[9][1] + 15.5]} size={19} colour="#8f7bff" strength={0.35} />
    </>
  );
}

function Stage({ act }: { act: number }) {
  // (The Romans need more room than there is.)
  const FAR = act === 14 ? DEEP : UPSTAGE;
  return (
    <>
      <Slab x1={-8.5} z1={FAR} x2={30.5} z2={FRONT + 0.1} y={act === 8 ? STAGE - 1 : STAGE - 0.06} tex={stageTexture} tint={act === 9 || act === 15 || act === 16 ? "#8a7ab8" : "#b99a88"} />
      {act === 8 && (
        <>
          {/* (The sea's below the boards: they start again round the edge of it.) */}
          <Slab x1={-8.5} z1={FAR} x2={-4} z2={FRONT + 0.1} y={STAGE - 0.06} tex={stageTexture} tint="#8a90a0" />
          <Slab x1={26} z1={FAR} x2={30.5} z2={FRONT + 0.1} y={STAGE - 0.06} tex={stageTexture} tint="#8a90a0" />
          <Slab x1={-4} z1={FAR} x2={26} z2={-135} y={STAGE - 0.06} tex={stageTexture} tint="#8a90a0" />
        </>
      )}
      {/* The bare walls at the sides of the stage. */}
      <Wall a={[-10, FRONT]} b={[-10, FAR]} y1={STAGE - 0.1} y2={HIGH} mat={panelTexture} u={6} />
      <Wall a={[32, FAR]} b={[32, FRONT]} y1={STAGE - 0.1} y2={HIGH} mat={panelTexture} u={6} />
      {act === 7 ? <Forest />
        : act === 8 ? <Storm />
        : act === 9 ? <Magic />
        : act === 14 ? <><Backcloth top="#1c5fa8" low="#4f9ed8" z={DEEP} /><Arena far={DEEP} /></>
        : act === 18 ? <Finale far={FAR} />
        : <><Backcloth top="#1c1440" low="#8e3a7c" /><Revue far={FAR} /></>}
    </>
  );
}

export function House({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  // Up in the flies, all there is of the house is the stage, a long way down, and the four walls of the tower.
  if (n === 16)
    return (
      <>
        <Stage act={16} />
        <Wall a={[EAST, FRONT]} b={[WEST, FRONT]} y1={STAGE - 0.1} y2={HIGH} mat={panelTexture} u={6} />
        <Wall a={[WEST, FAR - 0.3]} b={[EAST, FAR - 0.3]} y1={FLIES - 4} y2={HIGH} mat={panelTexture} u={6} />
        <FlyTower near={FRONT} far={FAR} />
      </>
    );
  return (
    <>
      <mesh position={[MIDDLE, HIGH, -86]} rotation={[Math.PI / 2, 0, 0]} material={toon(DARK)} userData={still}><planeGeometry args={[44, 116]} /></mesh>
      <Auditorium key={n === 5 ? "up" : "down"} gods={n !== 5} />
      <Proscenium key={n === 18 ? "last" : "all"} last={n === 18} />
      <Stage act={Math.max(7, n)} />
    </>
  );
}
