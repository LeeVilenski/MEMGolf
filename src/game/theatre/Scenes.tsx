"use client";

// Act two's scenery (holes 14 to 16, and 18), in place of the forest, the storm and the magician's (House.tsx).
import { useMemo } from "react";
import * as THREE from "three";
import { FLIES, STAGE } from "../holes/theatre/plan";
import { Halo, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { repeated } from "../textures";
import { GOLD, Rod, still } from "./Backstage";
import { Crowd, sitters } from "./Crowd";
import { Stood } from "./People";
import { boardTexture, starsTexture } from "./textures";

const MIDDLE = 11;

/** Rome, or as much of it as they could afford: a wall of arches, with an audience of its own. */
export function Arena({ far }: { far: number }) {
  const romans = useMemo(() => [0, 1, 2].flatMap((k) => sitters(-8, 30, STAGE + 5.4 + k * 1.3, far + 2.5 - k * 0.7, 1.35).map((p) => ({ ...p, turn: 0 }))), [far]);
  return (
    <>
      <Static>
        <group userData={still}>
          {Array.from({ length: 9 }, (_, i) => -7.2 + i * 4.55).map((x, i) => (
            <group key={x} position={[x, STAGE, far + 3.4]}>
              <Bit at={[0, 2.6, 0]} size={[4.5, 5.2, 0.3]} c={i % 2 ? "#e6c79a" : "#efd3a8"} />
              <mesh position={[0, 1.7, 0.17]} material={toon("#8a4a4c")}><planeGeometry args={[2.3, 3.2]} /></mesh>
              <mesh position={[0, 3.3, 0.17]} material={toon("#8a4a4c")}><circleGeometry args={[1.15, 20, 0, Math.PI]} /></mesh>
              <Tube at={[-2.25, 2.5, 0.2]} r={0.26} h={5} c="#fff0d8" n={12} />
            </group>
          ))}
          <Bit at={[MIDDLE, STAGE + 5.3, far + 3.3]} size={[42, 0.4, 0.7]} c="#fff0d8" />
          {[0, 1, 2, 3].map((k) => <Bit key={k} at={[MIDDLE, STAGE + 4.6 + k * 0.65, far + 2.5 - k * 0.7]} size={[42, 1.5 + k * 1.3, 0.7]} c={k % 2 ? "#c98f5c" : "#b87a4c"} />)}
          {/* The Emperor's box, thumbs at the ready. */}
          <group position={[MIDDLE, STAGE + 5.4, far + 3.3]}>
            <Bit at={[0, 0.8, 0]} size={[5, 1.6, 0.5]} c="#8e1a5c" />
            <Bit at={[0, 1.62, 0.02]} size={[5.2, 0.16, 0.6]} c={GOLD} />
            <Stood at={[0, 1, -0.5]} scale={1.3} coat="#fff6ea" dress hair="#e2b36b" />
            {[-2.5, 2.5].map((x) => <group key={x}><Tube at={[x, 2.2, 0]} r={0.08} h={4.4} c={GOLD} n={8} /><Blob at={[x, 4.5, 0]} r={0.26} c={GOLD} scale={[1.6, 0.9, 0.5]} /></group>)}
            <Bit at={[0, 4, -0.2]} size={[5.2, 0.7, 0.14]} c="#c9243c" />
          </group>
          {/* An awning, in stripes, let down from the flies. */}
          {Array.from({ length: 14 }, (_, i) => <Blob key={i} at={[-7.4 + i * 2.85, STAGE + 14.4, far + 1.4]} r={1.45} c={i % 2 ? "#fff0d8" : "#c9243c"} scale={[1, 0.8, 0.2]} />)}
          {Array.from({ length: 14 }, (_, i) => <Bit key={i} at={[-7.4 + i * 2.85, STAGE + 16.4, far + 1.4]} size={[2.85, 4, 0.2]} c={i % 2 ? "#fff0d8" : "#c9243c"} />)}
          {/* Standards down the sides. */}
          {[-8, 30].flatMap((x) => [-140, -131, -122, -114].map((z, i) => (
            <group key={`${x}${z}`} position={[x, STAGE, z]}>
              <Tube at={[0, 2.8, 0]} r={0.08} h={5.6} c={GOLD} n={8} />
              <Bit at={[0, 3.8, 0]} size={[0.06, 2.4, 1.3]} c={i % 2 ? "#8e1a5c" : "#c9243c"} />
              <Blob at={[0, 5.8, 0]} r={0.24} c={GOLD} scale={[0.6, 1, 1.6]} />
            </group>
          )))}
        </group>
      </Static>
      <Crowd people={romans} seed={14} />
    </>
  );
}

/** The big number: steps, a sunburst, and more bulbs than the fuse can take. */
export function Revue({ far }: { far: number }) {
  return (
    <>
      <Static>
        <group userData={still}>
          {Array.from({ length: 19 }, (_, i) => {
            const a = (i / 18) * Math.PI;
            return <mesh key={i} position={[MIDDLE + Math.cos(a) * 8.6, STAGE + 1 + Math.sin(a) * 8.6, far + 0.5 + i * 0.035]} rotation={[0, 0, a - Math.PI / 2]} material={toon(i % 2 ? "#e6b450" : "#6a3a9c")}><planeGeometry args={[1.9, 11]} /></mesh>;
          })}
          {Array.from({ length: 19 }, (_, i) => {
            const a = (i / 18) * Math.PI;
            return <Blob key={i} at={[MIDDLE + Math.cos(a) * 14.4, STAGE + 1 + Math.sin(a) * 14, far + 1.2]} r={0.3} c={shining("#fff0b8")} />;
          })}
          <Tube at={[MIDDLE, STAGE + 1, far + 1.3]} r={3.4} h={0.2} rot={[Math.PI / 2, 0, 0]} c="#c9243c" n={36} />
          {[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => <Tube key={`${s}${k}`} at={[MIDDLE + s * (17.4 + (k % 2) * 0.5), STAGE + 7, -138 + k * 8]} r={0.9} h={14} c={k % 2 ? "#3a2a6c" : "#4a3a8c"} n={12} />))}
          {[-1, 1].flatMap((s) => [0, 1, 2, 3].map((k) => [2, 5, 8, 11].map((y) => <Blob key={`${s}${k}${y}`} at={[MIDDLE + s * (16.4 + (k % 2) * 0.5), STAGE + y, -138 + k * 8]} r={0.16} c={shining(y % 2 ? "#ff9dc0" : "#fff0b8")} />)))}
        </group>
      </Static>
      <mesh position={[MIDDLE, STAGE + 13.4, far + 2]} material={toonMap(boardTexture(["ALBATROSS", "FOLLIES"], "#1c1a38", "#ffe39a", 900, 260))} userData={still}><planeGeometry args={[11, 3.2]} /></mesh>
      <Halo at={[MIDDLE, STAGE + 6, far + 2]} size={20} colour="#ffcf8a" strength={0.35} />
    </>
  );
}

/** Up in the flies: ropes, battens and pulleys, and a long way down. */
export function Flies({ near, far }: { near: number; far: number }) {
  const m = useMemo(() => toonMap(repeated(starsTexture(), 5, 1)), []);
  const battens = [-138.5, -133.6, -127.2, -119.8, -116.4];
  return (
    <>
      <Static>
        <group userData={still}>
          {/* What everything hangs from. */}
          {battens.map((z) => (
            <group key={z}>
              <Tube at={[MIDDLE, FLIES + 7.6, z]} r={0.1} h={42} rot={[0, 0, Math.PI / 2]} c="#7a4e2c" n={8} />
              {[-6, 1.4, 8.6, 21.4, 29].map((x) => <group key={x}><Tube at={[x, FLIES + 7.3, z]} r={0.32} h={0.16} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={14} /><Tube at={[x, FLIES - 1.6, z + 0.3]} r={0.025} h={18} c="#e6cf9a" n={5} /></group>)}
            </group>
          ))}
          {/* Cloths flown out of the way, over the side walls. */}
          {[-9.2, 31.2].map((x) => <Bit key={x} at={[x, FLIES + 0.8, (near + far) / 2]} size={[0.8, 0.3, near - far - 1]} c="#8a5a34" />)}
          {[-9.2, 31.2].flatMap((x) => Array.from({ length: 12 }, (_, i) => <Blob key={`${x}${i}`} at={[x + (x < 0 ? 0.45 : -0.45), FLIES + 0.5, far + 3 + i * 2.5]} r={0.24} c={i % 2 ? "#d9c08a" : "#efe0bc"} scale={[0.7, 1.7, 0.8]} />))}
          <Stood at={[-8.4, FLIES + 0.96, -124]} turn={Math.PI / 2} coat="#4a5a7c" hat="cap" />
          <Stood at={[30.4, FLIES + 0.96, -131]} turn={-Math.PI / 2} coat="#6a4a3c" hat="cap" hair="#c98a4a" />
          <Rod a={[-9, FLIES + 2, near - 1]} b={[-9, FLIES + 2, far + 1]} r={0.04} c={GOLD} />
        </group>
      </Static>
      <mesh position={[MIDDLE, FLIES + 5.4, far + 0.6]} material={m} userData={still}><planeGeometry args={[42, 4]} /></mesh>
    </>
  );
}

/** Everybody who's been in it, along the back, and a sky full of stars. */
export function Finale({ far }: { far: number }) {
  const drape = useMemo(() => toonMap(repeated(starsTexture(), 7, 4)), []);
  const cast = useMemo(() => Array.from({ length: 15 }, (_, i) => i), []);
  const COATS = ["#d14b8a", "#1f1d33", "#e2b04a", "#7a3a9c", "#3f8fb8", "#c9243c", "#4f9a6a"];
  return (
    <>
      <mesh position={[MIDDLE, 14, far + 0.4]} material={drape} userData={still}><planeGeometry args={[44, 24]} /></mesh>
      <Static>
        <group userData={still}>
          {/* The company, on a rostrum, in no particular order. */}
          {[0, 1].map((k) => <Bit key={k} at={[MIDDLE, STAGE + 0.35 + k * 0.7, far + 5.2 - k * 1.6]} size={[34, 0.7 + k * 1.4, 1.6]} c={k ? "#8e1a32" : "#a81f38"} />)}
          {cast.map((i) => <Stood key={i} at={[MIDDLE - 15.4 + i * 2.2, STAGE + (i % 2 ? 1.75 : 0.7), far + (i % 2 ? 3.6 : 5.2)]} turn={(i - 7) * -0.03} scale={1.25} coat={COATS[i % 7]} dress={i % 3 === 0} tie={i % 3 === 1} hat={(["bun", "top", undefined, "bowler", "cap"] as const)[i % 5]} hair={["#e2b36b", "#2b1a14", "#8a4a22", "#cfcad6"][i % 4]} skin={["#f0b48c", "#8a5a3c", "#d99a70"][i % 3]} reach={i % 4 === 2 ? 0.8 : 0} />)}
          {/* Bits of every act there's been. */}
          <Tube at={[25, 20, far + 1]} r={2.2} h={0.14} rot={[Math.PI / 2, 0, 0]} c="#ffe9a8" n={36} />
          {[-7.6, 29.6].map((x) => <group key={x} position={[x, STAGE, -128]}><Bit at={[0, 1.6, 0]} size={[0.7, 3.2, 0.1]} c="#6a4430" />{([[0, 4.2, 1.7], [-1.1, 3.4, 1.15], [1.1, 3.3, 1.1]] as const).map(([a, y, r]) => <Blob key={a} at={[a, y, 0]} r={r} c="#2f7a5c" scale={[1, 1, 0.08]} />)}</group>)}
          {Array.from({ length: 21 }, (_, i) => <Blob key={i} at={[MIDDLE - 18 + i * 1.8, 16 - Math.sin((i / 20) * Math.PI) * 2.4, far + 2.2]} r={0.24} c={shining(["#fff0b8", "#ff9dc0", "#9fd8ff"][i % 3])} />)}
        </group>
      </Static>
      <mesh position={[MIDDLE, 18.4, far + 1.4]} material={toonMap(boardTexture(["THE END", "(very nearly)"], "#8e1a32", "#ffe39a", 800, 260))} userData={still}><planeGeometry args={[9.4, 3]} /></mesh>
    </>
  );
}
