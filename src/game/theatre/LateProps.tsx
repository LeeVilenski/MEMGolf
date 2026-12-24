"use client";

// Everything that stands about, goes to and fro, goes round, or wants bumping into, backstage and from there on (holes 10 to 18).
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HousePropPiece, PromptPiece } from "../holes/theatreTypes";
import type { MoverPiece, SpinnerPiece, Vec3 } from "../holes/types";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { repeated } from "../textures";
import { GOLD, Rod, now, still, veil } from "./Backstage";
import { MESSY, sinceKnocked } from "./fx";
import { Person } from "./People";
import { boardTexture, plushTexture, starsTexture } from "./textures";

const PAINTS = ["#3f8fb8", "#e2b04a", "#4f9a6a"];

/** What each prop looks like. Null: it's from further forward in the building (Acts.tsx, Pieces.tsx). */
export function lateProp(p: HousePropPiece): React.ReactNode | null {
  const r = p.size ?? 1;
  switch (p.item) {
    case "firebucket":
      return (
        <Static>
          <mesh position={[0, 0.42, 0]} material={toon("#d8323f")} castShadow><cylinderGeometry args={[r, r * 0.74, 0.8, 22]} /></mesh>
          <Tube at={[0, 0.83, 0]} r={r * 1.05} h={0.07} c="#fff0d8" n={22} />
          <mesh position={[0, 0.875, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#e0c088")}><circleGeometry args={[r * 0.92, 20]} /></mesh>
          <mesh position={[0, 0.98, 0]} material={toon("#4a4458")}><torusGeometry args={[r * 0.9, 0.025, 6, 20, Math.PI]} /></mesh>
          <mesh position={[0, 0.44, r * 0.9]} material={toonMap(boardTexture(["FIRE"], "#d8323f", "#fff6ea", 200, 100))}><planeGeometry args={[0.44, 0.22]} /></mesh>
        </Static>
      );
    case "trunk":
      return (
        <Static>
          <Bit at={[0, 0.42, 0]} size={[r * 1.75, 0.8, r * 1.15]} c="#2f6d74" />
          <mesh position={[0, 0.82, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#3a828a")} castShadow><cylinderGeometry args={[r * 0.57, r * 0.57, r * 1.75, 18, 1, false, 0, Math.PI]} /></mesh>
          {[-0.6, 0.6].map((x) => <Bit key={x} at={[x * r, 0.46, 0]} size={[0.13, 0.9, r * 1.2]} c="#8a5a34" />)}
          <Bit at={[0, 0.76, r * 0.59]} size={[0.24, 0.28, 0.05]} c={GOLD} />
          <mesh position={[0.02, 0.36, r * 0.59]} material={toonMap(boardTexture(["ON TOUR"], "#fff0d8", "#8e1a32", 300, 110))}><planeGeometry args={[0.7, 0.26]} /></mesh>
          {/* A sleeve that didn't quite go in. */}
          <Bit at={[-0.3, 0.6, r * 0.62]} size={[0.16, 0.4, 0.05]} rot={[0, 0, 0.2]} c="#d14b8a" />
        </Static>
      );
    case "pincushion":
      return (
        <Static>
          <Tube at={[0, 0.1, 0]} r={r * 0.95} h={0.2} c="#5a3a9c" n={22} />
          <Blob at={[0, 0.34, 0]} r={r} c="#d8323f" scale={[1, 0.62, 1]} />
          {[0, 1, 2, 3, 4, 5].map((i) => <Bit key={i} at={[Math.cos(i * 1.047) * r * 0.55, 0.5, Math.sin(i * 1.047) * r * 0.55]} size={[r * 0.9, 0.03, 0.05]} rot={[0, -i * 1.047, -0.55]} c="#8e1a32" />)}
          {Array.from({ length: 11 }, (_, i) => {
            const a = i * 2.4;
            const d = r * (0.2 + (i % 4) * 0.17);
            const foot: Vec3 = [Math.cos(a) * d, 0.52, Math.sin(a) * d];
            const head: Vec3 = [foot[0] * 1.6, 0.98 + (i % 3) * 0.12, foot[2] * 1.6];
            return <group key={i}><Rod a={foot} b={head} r={0.013} c="#cfd4e4" n={5} /><Blob at={head} r={0.055} c={["#ffe39a", "#fff6ea", "#6fc0d8"][i % 3]} /></group>;
          })}
        </Static>
      );
    case "reel":
      return (
        <Static>
          {[0.09, 1.02].map((y) => <Tube key={y} at={[0, y, 0]} r={r} h={0.16} c="#d9a868" n={24} />)}
          <Tube at={[0, 0.55, 0]} r={r * 0.8} h={0.8} c={p.at[0] % 2 > 1 ? "#d14b8a" : "#3f8fb8"} n={24} />
          {[0.3, 0.42, 0.54, 0.66, 0.78].map((y) => <Tube key={y} at={[0, y, 0]} r={r * 0.83} h={0.03} c="#fff0d8" n={24} />)}
          <Tube at={[0, 1.1, 0]} r={0.12} h={0.03} c="#4a2c20" n={12} />
          <Rod a={[r * 0.4, 0.9, r * 0.7]} b={[r * 0.95, 0.3, r * 0.75]} r={0.02} c="#cfd4e4" />
        </Static>
      );
    case "paintpot": {
      const c = PAINTS[Math.round(p.rotation ?? 0) % 3];
      return (
        <Static>
          <Tube at={[0, 0.45, 0]} r={r} r2={r * 0.94} h={0.9} c="#cfd4e4" n={24} />
          {[0.1, 0.86].map((y) => <Tube key={y} at={[0, y, 0]} r={r * 1.04} h={0.07} c="#9aa2b8" n={24} />)}
          <Tube at={[0, 0.9, 0]} r={r * 0.93} h={0.03} c={c} n={24} />
          {[0.3, 1.1, 2.4, 4, 5.1].map((a, i) => <Bit key={a} at={[Math.cos(a) * r * 0.99, 0.72 - (i % 3) * 0.08, Math.sin(a) * r * 0.99]} size={[0.16, 0.34 + (i % 3) * 0.16, 0.05]} rot={[0, Math.PI / 2 - a, 0]} c={c} />)}
          <Rod a={[0.1, 0.86, 0]} b={[0.5, 1.5, -0.1]} r={0.045} c="#8a5a34" />
          <Tube at={[0.06, 0.92, 0]} r={0.1} h={0.16} c="#4a4458" n={8} />
        </Static>
      );
    }
    case "timber":
      return (
        <Static>
          <Bit at={[0, 1.5, 0]} size={[r * 1.35, 3, r * 1.35]} c="#7a4e2c" />
          <Bit at={[0, 0.1, 0]} size={[r * 1.7, 0.2, r * 1.7]} c="#4a4458" />
          {[-1, 1].map((s) => <Rod key={s} a={[s * 0.1, 2.2, 0]} b={[s * 1.1, 3, 0]} r={0.09} c="#8f5f38" />)}
          <Bit at={[0, 1.1, r * 0.7]} size={[0.4, 0.26, 0.03]} c="#fff0d8" />
          <Bit at={[0, 1.1, r * 0.72]} size={[0.28, 0.05, 0.02]} c="#c9243c" />
        </Static>
      );
    case "smoke":
      return <Smoke r={r} />;
    case "column":
      // The arena's fallen on hard times. (It's papier mache.)
      return (
        <Static>
          <Bit at={[0, 0.1, 0]} size={[r * 2.05, 0.2, r * 2.05]} c="#e6dccc" />
          <Tube at={[0, 0.82, 0]} r={r * 0.8} r2={r * 0.88} h={1.3} c="#f4ecdf" n={12} />
          <Tube at={[0, 1.5, 0]} r={r * 0.5} r2={r * 0.8} h={0.18} rot={[0.2, 0, 0.15]} c="#e6dccc" n={7} />
          <Tube at={[0, 0.26, 0]} r={r * 0.98} h={0.14} c="#e6dccc" n={18} />
          <Tube at={[r * 1.35, 0.2, r * 0.5]} r={0.2} h={0.5} rot={[Math.PI / 2, 0, 0.6]} c="#f4ecdf" n={9} />
          {[0.4, 1.7, 3.1].map((a) => <Blob key={a} at={[Math.cos(a) * r * 0.8, 1.16, Math.sin(a) * r * 0.8]} r={0.14} c="#6aa84a" scale={[1, 1.6, 1]} />)}
        </Static>
      );
    case "laurels":
      return (
        <Static>
          <Tube at={[0, 0.3, 0]} r={r * 0.85} r2={r} h={0.6} c="#f4ecdf" n={22} />
          <Tube at={[0, 0.62, 0]} r={r * 0.95} h={0.08} c={GOLD} n={22} />
          {Array.from({ length: 16 }, (_, i) => {
            const a = 0.5 + (i / 15) * (Math.PI * 2 - 1);
            return <Blob key={i} at={[Math.sin(a) * r * 0.62, 1.25 - Math.cos(a) * r * 0.62, 0]} r={0.13} c={i % 2 ? "#6aa84a" : "#4f8f3c"} scale={[0.6, 1.5, 0.4]} rot={[0, 0, a + 1.2]} />;
          })}
          <Blob at={[0, 1.25 - r * 0.62, 0.05]} r={0.1} c="#c9243c" scale={[1.6, 0.8, 0.8]} />
        </Static>
      );
    case "fan":
      // An ostrich-feather fan, on its stand.
      return (
        <Static>
          <Tube at={[0, 0.1, 0]} r={r * 0.95} h={0.2} c="#1b1826" n={22} />
          <Tube at={[0, 0.24, 0]} r={r * 0.7} r2={r * 0.9} h={0.1} c={GOLD} n={22} />
          <Tube at={[0, 0.5, 0]} r={0.07} h={0.6} c={GOLD} n={8} />
          {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
            <group key={i} position={[0, 0.66, 0]} rotation={[0, 0, i * -0.36]}>
              <Blob at={[0, 0.62, i % 2 ? 0.05 : -0.05]} r={0.24} c={i % 2 ? "#ff9dc0" : "#ffc4d8"} scale={[0.75, 2.2, 0.4]} />
              <Blob at={[0, 1.12, 0]} r={0.15} c="#fff0f4" scale={[1.1, 0.8, 0.6]} />
            </group>
          ))}
        </Static>
      );
    case "coupe":
      return (
        <Static>
          <Tube at={[0, 0.06, 0]} r={r} r2={r * 1.05} h={0.12} c="#e4f0f6" n={26} />
          <Tube at={[0, 0.5, 0]} r={0.09} r2={0.14} h={0.8} c="#cfe2ec" n={10} />
          <mesh position={[0, 1.12, 0]} material={toon("#e4f0f6")} castShadow><cylinderGeometry args={[r * 1.25, r * 0.35, 0.5, 26, 1, true]} /></mesh>
          <Tube at={[0, 1.26, 0]} r={r * 1.12} h={0.04} c="#ffe39a" n={26} />
          {[0, 1, 2, 3, 4, 5].map((i) => <Blob key={i} at={[Math.cos(i * 2.1) * 0.3, 1.34 + (i % 3) * 0.14, Math.sin(i * 2.1) * 0.3]} r={0.05} c="#fff6d8" />)}
          <Blob at={[r * 1.1, 1.42, 0]} r={0.12} c="#e8404c" />
        </Static>
      );
    case "pinrail":
      return (
        <Static>
          {[-0.42, 0.42].map((x) => <Bit key={x} at={[x, 0.46, 0]} size={[0.12, 0.92, 0.14]} c="#5d3a28" />)}
          <Bit at={[0, 0.8, 0]} size={[1.1, 0.14, 0.2]} c="#8a5a34" />
          {[-0.36, -0.12, 0.12, 0.36].map((x, i) => (
            <group key={x}>
              <Tube at={[x, 0.86, 0]} r={0.035} h={0.44} c="#e2b36b" n={8} />
              <Blob at={[x, 0.62, 0.14]} r={0.13} c={i % 2 ? "#d9c08a" : "#efe0bc"} scale={[0.75, 1.5, 0.7]} />
            </group>
          ))}
        </Static>
      );
    case "coil":
      return (
        <Static>
          {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[(i % 2) * 0.04, 0.1 + i * 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#e6cf9a" : "#d3b87c")} castShadow><torusGeometry args={[r * 0.82, 0.105, 8, 24]} /></mesh>)}
          <Tube at={[0, 0.4, 0]} r={r * 0.75} h={0.78} c="#a88a54" n={18} />
          <Rod a={[r * 0.7, 0.86, 0.1]} b={[r * 0.1, 1.1, -0.2]} r={0.08} c="#e6cf9a" />
        </Static>
      );
    case "bouquet":
      return (
        <Static>
          <Tube at={[0, 0.42, 0]} r={r * 0.95} r2={r * 0.3} h={0.84} c={p.rotation ? "#bfe0d0" : "#ffd0dc"} n={14} />
          <Tube at={[0, 0.3, 0]} r={r * 0.62} h={0.12} c="#c9243c" n={14} />
          {Array.from({ length: 13 }, (_, i) => {
            const a = i * 2.4;
            const d = r * 0.82 * Math.sqrt(i / 13);
            return <group key={i}><Blob at={[Math.cos(a) * d, 1.02 - d * 0.35, Math.sin(a) * d]} r={0.16} c={["#d8323f", "#ff9db0", "#fff6ea"][i % 3]} />{i % 2 === 0 && <Blob at={[Math.cos(a) * (d + 0.1), 0.86, Math.sin(a) * (d + 0.1)]} r={0.12} c="#4f8f3c" scale={[1.3, 0.4, 0.8]} />}</group>;
          })}
        </Static>
      );
    case "mirrorglass":
      // A panel of mirror, in a frame of bulbs, along a wall that runs north and south.
      return (
        <Static>
          <Bit at={[0.02, 0.5, 0]} size={[0.24, 1.06, r + 0.2]} c={GOLD} />
          <Bit at={[-0.1, 0.5, 0]} size={[0.03, 0.86, r]} c={shining("#bfe0f2")} />
          {[-0.3, 0.05, 0.3].map((k) => <Bit key={k} at={[-0.12, 0.5, k * r]} size={[0.012, 0.7, 0.12]} rot={[0.5, 0, 0]} c={shining("#f2fbff")} />)}
          {Array.from({ length: Math.round(r / 0.45) + 1 }, (_, i) => <Blob key={i} at={[-0.08, 1.07, (i / Math.round(r / 0.45) - 0.5) * r]} r={0.075} c={shining("#fff0b8")} />)}
        </Static>
      );
    default:
      return null;
  }
}

function Smoke({ r }: { r: number }) {
  const puffs = useRef<THREE.Group>(null);
  const m = useMemo(() => veil("#d9d0ff", 0.24, false), []);
  useFrame(() => puffs.current!.children.forEach((c, i) => {
    const k = (now() * 0.35 + i / 5) % 1;
    c.position.set(-0.4 - k * 1.7, 0.5 + k * 0.4, Math.sin(i * 2.2 + k * 2) * 0.4);
    c.scale.setScalar(0.3 + k * 1.1 * (1 - k * 0.3));
    c.visible = k < 0.92;
  }));
  return (
    <>
      <Static>
        <Bit at={[0, 0.4, 0]} size={[r * 1.7, 0.7, r * 1.4]} c="#4a4a6c" />
        <Tube at={[-r * 0.95, 0.44, 0]} r={0.26} r2={0.18} h={0.3} rot={[0, 0, Math.PI / 2]} c="#23213a" n={16} />
        {[-0.24, 0.24].map((z) => <Tube key={z} at={[0.1, 0.82, z]} r={0.12} h={0.16} c={GOLD} n={12} />)}
        <Bit at={[0, 0.76, 0]} size={[r * 1.75, 0.05, r * 1.45]} c="#6a6a90" />
      </Static>
      <group ref={puffs}>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={m} userData={still}><sphereGeometry args={[0.55, 10, 8]} /></mesh>)}</group>
    </>
  );
}

// ------------------------------------------------------------------ to and fro

const FACING: Vec3 = [0, -Math.PI / 2, 0];
/** Everything on these holes that goes to and fro. (Forward is -x, the floor's at y 0.) */
export function lateMover(p: MoverPiece): React.ReactNode | null {
  const [w, h, d] = p.size ?? [1, 1, 1];
  switch (p.style) {
    case "bishop":
      // In a hurry, and holding his trousers up.
      return (
        <Static>
          <group rotation={FACING}>
            <Person coat="#7a3a9c" legs="#f0b48c" hair="#e9e4ea" reach={0.35} />
            <Tube at={[0, 0.66, 0]} r={0.2} r2={0.22} h={0.3} c="#fff6ea" n={12} />
            {[-0.12, 0, 0.12].map((x) => <Blob key={x} at={[x, 0.68, 0.19]} r={0.04} c="#d8323f" />)}
            <mesh position={[0, 1.78, 0]} scale={[1, 1, 0.45]} material={toon(GOLD)} castShadow><cylinderGeometry args={[0.02, 0.19, 0.5, 4]} /></mesh>
            <Bit at={[0, 1.7, 0.1]} size={[0.05, 0.3, 0.02]} c="#c9243c" />
            <Tube at={[0, 1.02, 0.17]} r={0.012} h={0.3} c={GOLD} n={5} />
          </group>
        </Static>
      );
    case "barrelman":
      return (
        <Static>
          <group rotation={FACING}>
            <group position={[0, 0.02, 0]}><Person coat="#f0b48c" legs="#f0b48c" hair="#8a4a22" hat="bowler" reach={0.2} /></group>
          </group>
          <Tube at={[0, 0.74, 0]} r={0.44} r2={0.38} h={0.44} c="#a8743c" n={18} />
          <Tube at={[0, 0.34, 0]} r={0.38} r2={0.32} h={0.4} c="#a8743c" n={18} />
          {[0.24, 0.54, 0.88].map((y) => <Tube key={y} at={[0, y, 0]} r={y > 0.8 ? 0.46 : 0.42} h={0.07} c="#4a4458" n={18} />)}
          {[-1, 1].map((s) => <Rod key={s} a={[0.1, 0.94, s * 0.3]} b={[0.02, 1.22, s * 0.16]} r={0.025} c="#5d2f16" />)}
        </Static>
      );
    case "costumes":
      return (
        <Static>
          {[-1, 1].map((s) => <group key={s} position={[(s * w) / 2 - s * 0.05, 0, 0]}><Tube at={[0, h / 2 + 0.05, 0]} r={0.035} h={h} c={GOLD} n={8} /><Bit at={[0, 0.1, 0]} size={[0.08, 0.06, d]} c={GOLD} />{[-1, 1].map((z) => <Blob key={z} at={[0, 0.06, (z * d) / 2.2]} r={0.06} c="#23213a" />)}</group>)}
          <Rod a={[-w / 2, h + 0.04, 0]} b={[w / 2, h + 0.04, 0]} r={0.035} c={GOLD} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const c = ["#d14b8a", "#fff0d8", "#3f8fb8", "#c9424e", "#6a4a9c", "#4f9a6a"][i];
            const x = (i / 5 - 0.5) * (w - 0.3);
            return <group key={i} position={[x, 0, 0]}><Tube at={[0, h * 0.72, 0]} r={0.09} r2={0.13} h={h * 0.36} c={c} n={8} /><Tube at={[0, h * 0.34, 0]} r={0.12} r2={0.32} h={h * 0.5} c={c} n={9} /><Blob at={[0, h * 0.88, 0]} r={0.16} c={c} scale={[0.5, 0.5, 1.5]} /></group>;
          })}
        </Static>
      );
    case "press":
      return (
        <>
          <Static>
            <Bit at={[0, 0.2, 0]} size={[w, 0.4, d]} c="#6a7a9c" />
            <Bit at={[0, 0.46, 0]} size={[w - 0.1, 0.14, d - 0.2]} c="#efe4d2" />
            <Bit at={[0, 0.82, 0.08]} size={[w - 0.1, 0.2, d - 0.2]} rot={[-0.18, 0, 0]} c="#d8323f" />
            <Bit at={[0, 0.62, -d / 2 + 0.1]} size={[0.5, 0.5, 0.14]} c="#4a4458" />
            <Rod a={[w / 2 - 0.2, 0.9, 0.4]} b={[w / 2 - 0.2, 1.2, 0.9]} r={0.04} c={GOLD} />
          </Static>
          <Steam />
        </>
      );
    case "painter":
      return (
        <Static>
          <group rotation={FACING}>
            <Person coat="#fff0d8" legs="#7f9ab4" hat="cap" hatColour="#fff6ea" reach={0.75} hair="#8a4a22" />
            {([[0.1, 0.9], [-0.08, 0.78], [0.02, 1.04]] as const).map(([x, y], i) => <Blob key={x} at={[x, y, 0.17]} r={0.04} c={PAINTS[i]} scale={[1, 1, 0.4]} />)}
            {/* A long brush, and he can't see over it. */}
            <Rod a={[0.2, 0.9, 0.2]} b={[0.2, 1.3, 1]} r={0.025} c="#8a5a34" />
            <Bit at={[0.2, 1.38, 1.06]} size={[0.34, 0.24, 0.1]} rot={[0.5, 0, 0]} c="#d9c08a" />
            <Bit at={[0.2, 1.48, 1.12]} size={[0.36, 0.1, 0.12]} rot={[0.5, 0, 0]} c="#3f8fb8" />
            <Tube at={[-0.22, 0.62, 0.44]} r={0.15} r2={0.12} h={0.26} c="#cfd4e4" n={12} />
          </group>
        </Static>
      );
    case "sandbags":
      return (
        <Static>
          <Bit at={[0, 0.12, 0]} size={[w, 0.16, d]} c="#7a4e2c" />
          {[-1, 1].map((x) => [-1, 1].map((z) => <Tube key={`${x}${z}`} at={[x * w * 0.36, 0.08, z * d * 0.4]} r={0.1} h={0.08} rot={[Math.PI / 2, 0, 0]} c="#23213a" n={12} />))}
          {([[-0.3, 0.36, -0.2], [0.3, 0.36, -0.2], [-0.3, 0.36, 0.22], [0.3, 0.36, 0.22], [0, 0.68, -0.1], [0.05, 0.68, 0.22], [0, 0.98, 0.05]] as const).map(([x, y, z], i) => (
            <group key={i}><Blob at={[x, y, z]} r={0.27} c={i % 2 ? "#c9ab74" : "#b89a62"} scale={[1.15, 0.72, 0.9]} /><Bit at={[x + 0.28, y, z]} size={[0.1, 0.1, 0.12]} c="#8a5a34" /></group>
          ))}
        </Static>
      );
    case "net":
      // A gladiator, trailing his net behind him.
      return (
        <Static>
          <group rotation={FACING} position={[-w / 2 + 0.4, 0, 0]}>
            <Person coat="#d99a70" legs="#d99a70" skin="#d99a70" hair="#2b1a14" reach={0.6} />
            <Tube at={[0, 0.66, 0]} r={0.19} r2={0.27} h={0.28} c="#c9243c" n={12} />
            <Blob at={[0, 1.52, -0.02]} r={0.19} c={GOLD} scale={[1, 0.85, 1]} />
            <Bit at={[0, 1.72, -0.04]} size={[0.05, 0.2, 0.36]} c="#c9243c" />
            <Rod a={[0.26, 0.4, 0.4]} b={[0.26, 1.9, 0.5]} r={0.025} c="#8a5a34" />
            {[-0.1, 0, 0.1].map((x) => <Tube key={x} at={[0.26 + x, 2, 0.51]} r={0.005} r2={0.022} h={0.26} c="#cfd4e4" n={5} />)}
          </group>
          {Array.from({ length: 6 }, (_, i) => <Rod key={i} a={[-w / 2 + 0.7, 0.75, (i / 5 - 0.5) * 0.2]} b={[w / 2, 0.04, (i / 5 - 0.5) * d]} r={0.018} c="#e6cf9a" n={5} />)}
          {[0.25, 0.5, 0.75, 1].map((k) => <Rod key={k} a={[-w / 2 + 0.7 + (w - 0.7) * k, 0.75 - 0.71 * k, -(0.1 + 0.25 * k)]} b={[-w / 2 + 0.7 + (w - 0.7) * k, 0.75 - 0.71 * k, 0.1 + 0.25 * k]} r={0.018} c="#e6cf9a" n={5} />)}
          {[-0.3, 0, 0.3].map((z) => <Blob key={z} at={[w / 2, 0.06, z]} r={0.06} c="#4a4458" />)}
        </Static>
      );
    case "mirrorball":
      return <MirrorBall r={w / 2} />;
    case "lightstairs":
      return (
        <Static>
          {[0, 1, 2, 3].map((i) => (
            <group key={i}>
              <Bit at={[-w / 2 + (w / 4) * (i + 0.5), ((i + 1) * h) / 8, 0]} size={[w / 4 - 0.01, ((i + 1) * h) / 4, d]} c={i % 2 ? "#6a4a9c" : "#7d5cb4"} />
              <Bit at={[-w / 2 + (w / 4) * i + 0.03, ((i + 0.9) * h) / 4, 0]} size={[0.05, 0.07, d + 0.02]} c={shining("#ffe39a")} />
              <Blob at={[-w / 2 + (w / 4) * (i + 0.5), ((i + 0.6) * h) / 4, d / 2 + 0.02]} r={0.06} c={shining("#fff0b8")} />
            </group>
          ))}
        </Static>
      );
    case "sandbag":
      return (
        <Static>
          <Blob at={[0, 0.48, 0]} r={0.44} c="#c9ab74" scale={[1, 1.1, 1]} />
          <Tube at={[0, 0.98, 0]} r={0.09} r2={0.2} h={0.2} c="#b89a62" n={10} />
          <Tube at={[0, 1.03, 0]} r={0.12} h={0.06} c="#8e1a32" n={10} />
          <group userData={still}><Tube at={[0, 4.5, 0]} r={0.025} h={7} c="#e6cf9a" n={5} /></group>
          <Bit at={[0, 0.52, 0.44]} size={[0.3, 0.2, 0.03]} c="#fff0d8" />
        </Static>
      );
    case "flown":
      // A cloud with a cherub on it, on its way to another act.
      return (
        <Static>
          {([[-0.8, 0.75, 0.5], [0, 0.95, 0.72], [0.8, 0.72, 0.52], [-0.4, 0.4, 0.45], [0.45, 0.42, 0.44]] as const).map(([x, y, r], i) => <Blob key={i} at={[x, y, 0]} r={r} c={i % 2 ? "#dfe9f6" : "#ffffff"} scale={[1, 0.8, 0.24]} />)}
          <Blob at={[0.1, 1.7, 0]} r={0.24} c="#f6c9a4" />
          <Blob at={[0.1, 1.8, -0.03]} r={0.23} c="#e2b36b" />
          <Blob at={[0.1, 1.3, 0]} r={0.27} c="#f6c9a4" scale={[1, 1.1, 0.8]} />
          {[-1, 1].map((s) => <Blob key={s} at={[0.1 + s * 0.38, 1.45, -0.05]} r={0.26} c="#fff6ea" scale={[1.2, 0.7, 0.2]} rot={[0, 0, s * 0.5]} />)}
          <group userData={still}>{[-1, 1].map((s) => <Tube key={s} at={[s * 0.85, 5, 0]} r={0.015} h={8} c="#cfd4e4" n={5} />)}</group>
        </Static>
      );
    case "rainbox":
      // Dried peas in a long box, tipped to and fro.
      return <RainBox w={w} h={h} d={d} />;
    case "cradle":
      return (
        <Static>
          {[-1, 1].map((s) => <Bit key={s} at={[(s * w) / 2 - s * 0.06, h * 0.45, 0]} size={[0.12, h * 0.9, d]} c="#7a4e2c" />)}
          <Bit at={[0, 0.12, 0]} size={[w, 0.14, d]} c="#8f5f38" />
          {[-0.45, 0, 0.45].map((x, i) => <Blob key={x} at={[x, 0.42, i % 2 ? 0.1 : -0.08]} r={0.25} c="#3a3a4c" />)}
          <Rod a={[-w / 2, h * 0.9, 0]} b={[w / 2, h * 0.9, 0]} r={0.045} c={GOLD} />
        </Static>
      );
    case "weight":
      return (
        <Static>
          <mesh position={[0, h / 2, 0]} material={toon("#3a3a4c")} castShadow><cylinderGeometry args={[w * 0.36, w * 0.62, h, 4, 1, false, Math.PI / 4]} /></mesh>
          <mesh position={[0, h + 0.06, 0]} material={toon("#4a4458")}><torusGeometry args={[0.16, 0.05, 8, 18]} /></mesh>
          {[0, Math.PI].map((a) => <group key={a} rotation={[0, a, 0]}><mesh position={[0, h * 0.44, d * 0.4]} rotation={[-0.2, 0, 0]} material={toonMap(boardTexture(["1 TON"], "#3a3a4c", "#fff6ea", 256, 130))}><planeGeometry args={[0.56, 0.3]} /></mesh></group>)}
          <group userData={still}><Tube at={[0, h + 4.6, 0]} r={0.035} h={9} c="#e6cf9a" n={6} /></group>
        </Static>
      );
    case "company":
      // Two of the cast, hand in hand, bowing as they come.
      return <Bowing />;
    case "waves":
      return (
        <Static>
          {[-1, 0, 1].map((k) => (
            <group key={k} position={[k * 0.12, 0, k * d * 0.36]}>
              <Bit at={[0, 0.2, 0]} size={[w - 0.2, 0.4, 0.1]} c={k ? "#4fb0d2" : "#2f8fb8"} />
              {[-0.6, 0, 0.6].map((x) => <group key={x}><Blob at={[x, 0.42, 0]} r={0.27} c={k ? "#4fb0d2" : "#2f8fb8"} scale={[1, 0.95, 0.2]} /><Blob at={[x - 0.12, 0.6, 0.01]} r={0.12} c="#fff6ea" scale={[1.3, 0.6, 0.6]} /></group>)}
            </group>
          ))}
        </Static>
      );
    case "curtain":
      return (
        <Static>
          <mesh position={[0, h / 2, 0]} material={toonMap(repeated(plushTexture(), 1, 1.2))} castShadow><boxGeometry args={[w, h, d * 0.5]} /></mesh>
          {Array.from({ length: 6 }, (_, i) => <Tube key={i} at={[(i / 5 - 0.5) * (w - 0.2), h / 2, 0]} r={0.15} r2={0.2} h={h} c={i % 2 ? "#a81f38" : "#c22a48"} n={9} />)}
          <Bit at={[0, 0.1, 0]} size={[w + 0.06, 0.16, d]} c={GOLD} />
          <Rod a={[-w / 2 - 0.1, h + 0.05, 0]} b={[w / 2 + 0.1, h + 0.05, 0]} r={0.06} c={GOLD} />
        </Static>
      );
    default:
      return null;
  }
}
/** The ones on foot, who bob along. */
export const ON_FOOT = new Set(["bishop", "barrelman", "painter", "net"]);

function Steam() {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => veil("#ffffff", 0.3, false), []);
  useFrame(() => g.current!.children.forEach((c, i) => {
    const k = (now() * 0.9 + i / 3) % 1;
    c.position.set((i - 1) * 0.45, 0.7 + k * 0.9, 0.75 + k * 0.2);
    c.scale.setScalar(0.3 + k * 0.7);
  }));
  return <group ref={g}>{[0, 1, 2].map((i) => <mesh key={i} material={m} userData={still}><sphereGeometry args={[0.3, 8, 6]} /></mesh>)}</group>;
}
function MirrorBall({ r }: { r: number }) {
  const g = useRef<THREE.Group>(null);
  const facets = useMemo(() => new THREE.MeshStandardMaterial({ color: "#dfe6f6", metalness: 0.35, roughness: 0.25, flatShading: true, emissive: "#5a5a8c", emissiveIntensity: 0.5 }), []);
  useFrame(() => void (g.current!.rotation.z = now() * 1.1));
  return (
    <>
      <group ref={g} position={[0, r, 0]}>
        <mesh material={facets} castShadow><sphereGeometry args={[r, 14, 10]} /></mesh>
        {Array.from({ length: 16 }, (_, i) => {
          const y = 1 - ((i + 0.5) / 16) * 2;
          const q = Math.sqrt(1 - y * y);
          return <mesh key={i} position={[Math.cos(i * 2.4) * q * r, y * r, Math.sin(i * 2.4) * q * r]} material={shining(i % 3 ? "#fffbe8" : "#c9b8ff")}><octahedronGeometry args={[0.09, 0]} /></mesh>;
        })}
      </group>
      <Halo at={[0, r, 0]} size={r * 4} colour="#c9c4ff" strength={0.25} />
      <LightPool at={[0, 0.02, 0]} size={r * 5} colour="#c9c4ff" strength={0.3} />
    </>
  );
}
function RainBox({ w, h, d }: { w: number; h: number; d: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => void (g.current!.rotation.z = Math.sin(now() * 1.9) * 0.2));
  return (
    <>
      <Static>{[-1, 1].map((s) => <Bit key={s} at={[0, h * 0.35, s * (d / 2 - 0.08)]} size={[0.2, h * 0.7, 0.1]} c="#5d3a28" />)}</Static>
      <group ref={g} position={[0, h * 0.62, 0]}>
        <Static>
          <Bit at={[0, 0, 0]} size={[w, 0.4, d - 0.3]} c="#c98f55" />
          {[-0.4, 0, 0.4].map((k) => <Bit key={k} at={[k * w, 0, 0]} size={[0.07, 0.44, d - 0.26]} c="#7a4e2c" />)}
          <mesh position={[0, 0.02, (d - 0.3) / 2 + 0.01]} material={toonMap(boardTexture(["RAIN"], "#c98f55", "#4a2c20", 256, 90))}><planeGeometry args={[0.8, 0.28]} /></mesh>
        </Static>
      </group>
    </>
  );
}
function Bowing() {
  const g = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => g.current.forEach((q) => q && (q.rotation.x = Math.max(0, Math.sin(now() * 1.7)) * 0.75)));
  return (
    <group rotation={FACING}>
      {([[-0.34, "#3f8fb8", 0], [0.34, "#d14b8a", 1]] as const).map(([x, c, lady], i) => (
        <group key={x} position={[x, 0, 0]} ref={(e) => void (g.current[i] = e)}>
          <Static><Person coat={c} dress={!!lady} tie={!lady} hair={lady ? "#e2b36b" : "#2b1a14"} hat={lady ? "bun" : undefined} /></Static>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ round and round

/** The arms are 0.32 high, and go out along z. */
export function LateSpinner({ piece }: { piece: SpinnerPiece }) {
  const R = piece.radius;
  const arms = (arm: React.ReactNode) => Array.from({ length: piece.arms }, (_, i) => <group key={i} rotation={[0, (i / piece.arms) * Math.PI * 2, 0]}>{arm}</group>);
  switch (piece.look) {
    case "dummy":
      // A dressmaker's dummy on a turntable, with somebody else's arms.
      return (
        <Static>
          <Tube at={[0, 0.05, 0]} r={0.5} h={0.1} c="#8a5a34" n={20} />
          <Tube at={[0, 0.4, 0]} r={0.05} h={0.7} c={GOLD} n={8} />
          <Tube at={[0, 0.84, 0]} r={0.15} r2={0.27} h={0.4} c="#efd6c0" n={14} />
          <Tube at={[0, 1.18, 0]} r={0.24} r2={0.15} h={0.32} c="#efd6c0" n={14} />
          <Blob at={[0, 1.36, 0]} r={0.23} c="#efd6c0" scale={[1, 0.45, 0.8]} />
          <Tube at={[0, 1.5, 0]} r={0.07} h={0.16} c={GOLD} n={10} />
          <Tube at={[0, 1.03, 0]} r={0.165} h={0.04} c="#d8323f" n={14} />
          {arms(<><Bit at={[0, 0.2, R / 2]} size={[0.16, 0.24, R]} c="#c9545f" /><Blob at={[0, 0.2, R - 0.06]} r={0.12} c="#fff0d8" scale={[0.7, 1, 1]} /></>)}
        </Static>
      );
    case "winch":
      return (
        <Static>
          <Tube at={[0, 0.5, 0]} r={0.26} r2={0.32} h={1} c="#5d3a28" n={14} />
          {[0.5, 0.62, 0.74].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#e6cf9a")}><torusGeometry args={[0.3, 0.06, 6, 18]} /></mesh>)}
          <Tube at={[0, 1.04, 0]} r={0.36} h={0.12} c="#3f8fb8" n={14} />
          {arms(<><Bit at={[0, 0.2, R / 2]} size={[0.15, 0.2, R]} c="#a8743c" /><Tube at={[0, 0.34, R - 0.1]} r={0.06} h={0.36} c="#c9424e" n={8} /></>)}
        </Static>
      );
    case "capstan":
      return (
        <Static>
          <Tube at={[0, 0.45, 0]} r={0.34} r2={0.42} h={0.9} c="#7a4e2c" n={12} />
          {[0.2, 0.7].map((y) => <Tube key={y} at={[0, y, 0]} r={0.42} h={0.08} c="#4a4458" n={12} />)}
          <Tube at={[0, 0.96, 0]} r={0.46} h={0.14} c="#8f5f38" n={12} />
          {arms(<><Bit at={[0, 0.22, R / 2]} size={[0.17, 0.2, R]} c="#a8743c" /><Bit at={[0, 0.22, R - 0.1]} size={[0.21, 0.25, 0.2]} c="#4a4458" /></>)}
        </Static>
      );
    case "lion":
      // Papier mache, on a pole, going round after its own tail.
      return (
        <Static>
          <Tube at={[0, 0.1, 0]} r={0.36} h={0.2} c="#8a5a34" n={16} />
          <Tube at={[0, 0.7, 0]} r={0.05} h={1.1} c={GOLD} n={8} />
          {arms(
            <group position={[0, 0, R * 0.55]}>
              <Blob at={[0, 0.5, -0.1]} r={0.32} c="#e6a84a" scale={[0.8, 0.8, 1.6]} />
              <Blob at={[0, 0.72, 0.5]} r={0.36} c="#a8602c" scale={[1, 1, 0.6]} />
              <Blob at={[0, 0.7, 0.62]} r={0.24} c="#f2be68" />
              {[-1, 1].map((s) => <Blob key={s} at={[s * 0.09, 0.77, 0.82]} r={0.035} c="#1b1826" />)}
              <Blob at={[0, 0.67, 0.86]} r={0.05} c="#5a2a20" />
              <Bit at={[0, 0.56, 0.8]} size={[0.2, 0.05, 0.06]} c="#fff6ea" />
              {[-1, 1].map((s) => [-0.4, 0.3].map((z) => <Tube key={`${s}${z}`} at={[s * 0.16, 0.17, z]} r={0.08} h={0.34} c="#e6a84a" n={8} />))}
              <Rod a={[0, 0.6, -0.55]} b={[0.1, 0.95, -0.85]} r={0.03} c="#e6a84a" />
              <Blob at={[0.1, 0.98, -0.88]} r={0.08} c="#a8602c" />
            </group>,
          )}
        </Static>
      );
    case "drum":
      // The wind machine's little brother: a slatted drum, and four paddles.
      return (
        <Static>
          <Tube at={[0, 0.56, 0]} r={0.42} h={0.9} c="#efe4d2" n={16} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Bit key={i} at={[Math.cos(i * 0.785) * 0.43, 0.56, Math.sin(i * 0.785) * 0.43]} size={[0.06, 0.94, 0.06]} c="#a8743c" />)}
          <Tube at={[0, 1.06, 0]} r={0.48} h={0.08} c="#5a3a9c" n={16} />
          {arms(<><Bit at={[0, 0.2, R / 2 + 0.1]} size={[0.1, 0.22, R - 0.2]} c="#8a5a34" /><Bit at={[0, 0.24, R - 0.2]} size={[0.14, 0.36, 0.4]} c="#c9b8ff" /></>)}
        </Static>
      );
    default:
      // The magician's box again, for the curtain call: going round in two halves, waving.
      return (
        <Static>
          <Tube at={[0, 0.1, 0]} r={0.4} h={0.2} c={GOLD} n={18} />
          {arms(
            <>
              <mesh position={[0, 0.46, R * 0.52]} material={toonMap(repeated(starsTexture(), 1, 0.7))} castShadow><boxGeometry args={[0.6, 0.6, R * 0.92]} /></mesh>
              <Bit at={[0, 0.46, R * 0.98]} size={[0.66, 0.66, 0.06]} c={GOLD} />
              <Blob at={[0, 0.6, R + 0.06]} r={0.14} c="#f0b48c" />
              <Blob at={[0, 0.68, R]} r={0.15} c="#e2b36b" />
            </>,
          )}
        </Static>
      );
  }
}

// ------------------------------------------------------------------ things to bump into

/** Everything that makes a mess of these holes. */
export function LatePrompt({ piece: p }: { piece: PromptPiece }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = sinceKnocked(p.does, now());
    const k = s >= 0 && s < 1.6 ? 1 - s / 1.6 : 0;
    const q = g.current;
    if (!q) return;
    switch (p.does) {
      case "spilt":
        q.rotation.z = s >= 0 && s < MESSY ? 1.5 * Math.min(1, s / 0.25) : 0;
        break;
      case "levered":
      case "whipped":
      case "rumbled":
        q.rotation.x = -0.5 + (s >= 0 && s < 2 ? 1 * Math.min(1, s / 0.15) * (1 - Math.max(0, s - 1.2) / 0.8) : 0);
        break;
      case "sandbagged":
        q.position.y = s >= 0 && s < 3 ? -Math.min(3, s * s * 12) * (1 - Math.max(0, s - 2) / 1) : 0;
        break;
      default:
        q.rotation.z = Math.sin(s * 26) * 0.28 * k;
    }
  });
  const lever = (label: string, c: string) => (
    <>
      <Static>
        <Bit at={[0, 0.3, 0]} size={[p.radius * 1.7, 0.6, p.radius * 1.7]} c="#4a4458" />
        <Bit at={[0, 0.62, 0]} size={[p.radius * 1.8, 0.06, p.radius * 1.8]} c={GOLD} />
        <mesh position={[0, 0.32, p.radius * 0.86]} material={toonMap(boardTexture([label], c, "#fff6ea", 256, 120))}><planeGeometry args={[0.5, 0.26]} /></mesh>
      </Static>
      <group ref={g} position={[0, 0.6, 0]}><Tube at={[0, 0.34, 0]} r={0.035} h={0.7} c="#cfd4e4" n={8} /><Blob at={[0, 0.72, 0]} r={0.1} c={c} /></group>
    </>
  );
  const post = (top: React.ReactNode, y: number, c = "#5d3a28") => (
    <>
      <Static><Tube at={[0, 0.05, 0]} r={p.radius} h={0.1} c="#4a4458" n={16} /><Tube at={[0, y / 2, 0]} r={0.06} r2={0.09} h={y} c={c} n={8} /></Static>
      <group ref={g} position={[0, y, 0]}><Static>{top}</Static></group>
    </>
  );
  return (
    <group position={p.at}>
      {p.does === "locked" ? (
        // The stage door keeper's board of keys.
        post(<><Bit at={[0, 0.3, 0]} size={[0.8, 0.66, 0.08]} c="#8a5a34" />{[-0.26, 0, 0.26].map((x) => [0.42, 0.18].map((y) => <group key={`${x}${y}`}><mesh position={[x, y, 0.06]} material={toon(GOLD)}><torusGeometry args={[0.055, 0.017, 6, 12]} /></mesh><Bit at={[x, y - 0.11, 0.06]} size={[0.025, 0.13, 0.02]} c={GOLD} /></group>))}</>, 0.7)
      ) : p.does === "pinned" ? (
        // A tin of pins, on the corner of a stool.
        <>
          <Static><Tube at={[0, 0.62, 0]} r={p.radius} h={0.08} c="#a8743c" n={16} />{[0.5, 2.6, 4.7].map((a) => <Rod key={a} a={[Math.cos(a) * 0.12, 0.6, Math.sin(a) * 0.12]} b={[Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]} r={0.03} c="#8a5a34" />)}</Static>
          <group ref={g} position={[0, 0.66, 0]}><Static><Tube at={[0, 0.12, 0]} r={0.24} h={0.24} c="#3f8fb8" n={16} /><Tube at={[0, 0.25, 0]} r={0.21} h={0.03} c="#23213a" n={16} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <group key={i}><Rod a={[Math.cos(i) * 0.08, 0.2, Math.sin(i) * 0.08]} b={[Math.cos(i) * 0.24, 0.5, Math.sin(i) * 0.24]} r={0.01} c="#cfd4e4" n={4} /><Blob at={[Math.cos(i) * 0.24, 0.5, Math.sin(i) * 0.24]} r={0.035} c={["#d8323f", "#ffe39a", "#fff6ea"][i % 3]} /></group>)}</Static></group>
        </>
      ) : p.does === "spilt" ? (
        <>
          <Static><Tube at={[0, 0.03, 0]} r={p.radius * 1.05} h={0.06} c="#6f6258" n={16} /></Static>
          <group ref={g} position={[-0.3, 0.04, 0]}><Static><mesh position={[0.3, 0.38, 0]} material={toon("#cfd4e4")} castShadow><cylinderGeometry args={[p.radius, p.radius * 0.8, 0.74, 20]} /></mesh><Tube at={[0.3, 0.75, 0]} r={p.radius * 0.93} h={0.03} c="#d8323f" n={20} /><Tube at={[0.3, 0.3, 0]} r={p.radius * 0.96} h={0.16} c="#d8323f" n={20} /></Static></group>
        </>
      ) : p.does === "levered" ? (
        lever("TRAPS", "#c9243c")
      ) : p.does === "whipped" ? (
        lever("FASTER", "#d98a3c")
      ) : p.does === "rumbled" ? (
        lever("THUNDER", "#5a3a9c")
      ) : p.does === "dialled" ? (
        // The telephone to the lighting box.
        post(<><Bit at={[0, 0.16, 0]} size={[0.4, 0.44, 0.24]} c="#23213a" /><Tube at={[0, 0.14, 0.13]} r={0.12} h={0.04} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={14} /><Rod a={[-0.26, 0.44, 0]} b={[0.26, 0.44, 0]} r={0.045} c="#c9243c" />{[-0.26, 0.26].map((x) => <Blob key={x} at={[x, 0.4, 0]} r={0.09} c="#c9243c" />)}</>, 0.62)
      ) : p.does === "sandbagged" ? (
        <>
          <Static><Tube at={[0, 0.5, 0]} r={0.06} h={1} c="#8a5a34" n={8} /><Tube at={[0, 0.04, 0]} r={p.radius} h={0.08} c="#4a4458" n={14} /><Rod a={[0, 1, 0]} b={[0.5, 1.5, 0]} r={0.04} c="#8a5a34" /></Static>
          <group ref={g}><Static><Tube at={[0.5, 1.26, 0]} r={0.02} h={0.44} c="#e6cf9a" n={5} /><Blob at={[0.5, 0.82, 0]} r={0.28} c="#c9ab74" scale={[1, 1.2, 1]} /></Static></group>
        </>
      ) : (
        // The house curtain's bell-pull, tassel and all.
        <>
          <Static><Tube at={[0, 0.05, 0]} r={p.radius} h={0.1} c="#5d1d22" n={16} /><Tube at={[0, 0.8, 0]} r={0.05} h={1.5} c={GOLD} n={8} /><Rod a={[0, 1.54, 0]} b={[0.34, 1.54, 0]} r={0.04} c={GOLD} /></Static>
          <group ref={g} position={[0.32, 1.52, 0]}><Static><Tube at={[0, -0.3, 0]} r={0.03} h={0.6} c="#c9243c" n={6} /><Blob at={[0, -0.62, 0]} r={0.1} c={GOLD} /><Tube at={[0, -0.8, 0]} r={0.07} r2={0.14} h={0.28} c="#c9243c" n={10} /></Static></group>
        </>
      )}
    </group>
  );
}
