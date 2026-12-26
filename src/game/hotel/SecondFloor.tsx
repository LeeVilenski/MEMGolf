"use client";

// The cheap rooms, on the second floor at the back, in the middle of the
// night: the corridor (and number 7), the family room, and the one with the minibar.
import * as THREE from "three";
import { GROUND_Y } from "../constants";
import { AT, CORRIDOR, FAMILY, SINGLE } from "../holes/hotel/plan";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Person } from "../people/Person";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, Bush, CORAL, CREAM, LowWall, MAHOGANY, Notice, TEAL } from "./bits";
import { lamp } from "./lamp";
import { Bedstead, Shoes } from "./RoomPieces";
import { facadeTexture, skirtingTexture, stripesTexture } from "./textures";

const G = GROUND_Y;
const [W, N] = CORRIDOR[0];
const [E, S] = SINGLE[2];
const [F] = FAMILY[0];
const [M] = SINGLE[0];
const TALL = 8;
const glow = lamp("#ffe2a0");
const night = lamp("#26316e");
const moon = lamp("#fff6d8");

const Sconce = ({ at }: { at: Vec3 }) => (
  <group position={at}>
    <Bit at={[0, 0, 0]} size={[0.3, 0.5, 0.1]} c={BRASS} />
    <Tube at={[0, 0.35, 0.25]} r={0.36} r2={0.2} h={0.46} c={glow} n={16} />
  </group>
);

/** A door along the back wall, with its number, and whatever's been left outside it. */
function Door({ x, n, shoes }: { x: number; n: string; shoes?: string }) {
  return (
    <group position={[x, G, N]}>
      <Bit at={[0, 2.15, 0.1]} size={[2.9, 4.3, 0.24]} c={CREAM} />
      <Bit at={[0, 2, 0.18]} size={[2.3, 4, 0.2]} c={TEAL} />
      {[1, 2.9].map((y) => <Bit key={y} at={[0, y, 0.27]} size={[1.6, 1.4, 0.06]} c="#2b958b" />)}
      <Blob at={[0.86, 1.9, 0.38]} r={0.13} c={BRASS} />
      <Notice at={[0, 3.1, 0.28]} w={0.8} h={0.8} k={`room:${n}`} lines={[{ text: n, size: 90, colour: "#ffd98a" }]} />
      {shoes && <group position={[1.9, 0, 0.8]} scale={1.5}><Shoes c={shoes} /></group>}
    </group>
  );
}

function BackWall() {
  const wide = E - W;
  const mid = (W + E) / 2;
  /** Each room's paper. */
  const papers: [number, number, string, string][] = [[W, F, "#8e6fa8", "#9d7fb6"], [F, M, "#7fa6d8", "#93b6e2"], [M, E, "#5f8f8c", "#6f9f9a"]];
  return (
    <>
      {papers.map(([a, b, c, d]) => <Bit key={a} at={[(a + b) / 2, TALL / 2 + G, N - 0.3]} size={[b - a, TALL, 0.6]} c={toonMap(repeated(stripesTexture(c, d), Math.round((b - a) / 1.6), 1))} />)}
      <Bit at={[mid, 0.9 + G, N + 0.04]} size={[wide, 1.8, 0.16]} c={toonMap(repeated(skirtingTexture(), 24, 1))} />
      <Bit at={[mid, 1.86 + G, N + 0.08]} size={[wide, 0.12, 0.28]} c={BRASS} />
      <Bit at={[mid, TALL + G - 0.2, N + 0.05]} size={[wide + 0.6, 0.5, 0.6]} c={CREAM} />
      {[W + 0.4, F, M, E - 0.4].map((x) => <Bit key={x} at={[x, TALL / 2 + G, N + 0.2]} size={[0.8, TALL, 0.5]} c={CREAM} />)}
      <mesh position={[mid, TALL + 5, N - 3.4]} material={[toon(CREAM), toon(CREAM), toon("#3f9c96"), toon(CREAM), toonMap(repeated(facadeTexture(), 16, 2)), toon(CREAM)]}>
        <boxGeometry args={[wide + 8, 10, 6]} />
      </mesh>
      <Bit at={[mid, TALL + 10.2, N - 3.4]} size={[wide + 9, 0.5, 7]} c={BRASS} />
      {/* (Somebody's still up.) */}
      {[3, 9, 12].map((k) => <Bit key={k} at={[W - 4 + ((k + 0.5) * (wide + 8)) / 16, TALL + 2.3, N - 0.42]} size={[2.5, 2.7, 0.1]} c={glow} />)}
    </>
  );
}

function Corridor() {
  const [ox, oz] = AT[7];
  return (
    <>
      <Door x={ox + 2} n="1" />
      <Door x={ox + 9} n="3" shoes="#2a2d38" />
      <Door x={ox + 16} n="5" shoes="#b4342a" />
      <Door x={ox + 23} n="9A" />
      {[5.5, 12.5, 19.5, 27].map((x) => <Sconce key={x} at={[ox + x, 4.6, N + 0.2]} />)}
      <Notice at={[ox + 12.5, 6.4, N + 0.2]} w={5} h={0.9} k="quiet" lines={[{ text: "QUIET, PLEASE", size: 84 }]} />
      {/* The room next door to number 7: two people who've slept through everything. */}
      <Bedstead x1={ox + 8} z1={oz + 8.6} x2={ox + 12.6} z2={oz + 14.4} quilt={toonMap(repeated(stripesTexture("#e08a9a", "#f4b8bf"), 6, 1))} />
      {[9.2, 11.4].map((x, i) => (
        <group key={x} position={[ox + x, 1.12, oz + 10.6]}>
          <Bit at={[0, 0.12, -1.1]} size={[1.6, 0.26, 0.8]} c="#ffffff" />
          <Blob at={[0, 0.42, -1.05]} r={0.32} c="#f0b48c" />
          <Blob at={[0, 0.55, -1.2]} r={0.32} scale={[1, 0.8, 1]} c={i ? "#d8d8e0" : "#6b4a3a"} />
          <Blob at={[0, 0.1, 1]} r={0.85} scale={[1, 0.55, 1.8]} c="#ea9ba8" />
        </group>
      ))}
      {/* The partition, a wardrobe and a trouser press. */}
      <Bit at={[ox + 15.4, 0.8 + G, oz + 13.2]} size={[0.3, 1.6, 12.4]} c="#a88bc0" />
      <Bit at={[ox + 15.4, 1.66 + G, oz + 13.2]} size={[0.5, 0.14, 12.6]} c={CREAM} />
      <Bit at={[ox + 9.6, 1.5 + G, oz + 18.2]} size={[4, 3, 1.6]} c={MAHOGANY} />
      {[8.7, 10.5].map((x) => <Bit key={x} at={[ox + x, 1.5 + G, oz + 17.36]} size={[1.6, 2.6, 0.08]} c="#a5543a" />)}
      <Bit at={[ox + 16.9, 0.9 + G, oz + 10]} size={[1.6, 1.8, 0.7]} c="#c98f55" />
      <Bit at={[ox + 16.9, 1.86 + G, oz + 10]} size={[1.8, 0.12, 0.9]} c={BRASS} />
      <Bit at={[ox + 25.4, 1.4 + G, oz + 18]} size={[3.6, 2.8, 1.5]} c={MAHOGANY} />
      <mesh position={[ox + 25.4, 0.02 + G, oz + 16]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#e0a45c")}><circleGeometry args={[1.2, 28]} /></mesh>
      {/* The stairs down, where the west lane turns. */}
      <Tube at={[W + 1.6, 0.9, oz + 22]} r={0.7} r2={0.55} h={1.4} c={CORAL} n={20} />
      <Bush at={[W + 1.6, 2.3, oz + 22]} r={1.1} />
    </>
  );
}

/** A tall window with the night outside. */
function Window({ x, full }: { x: number; full?: boolean }) {
  return (
    <group position={[x, 4.7, N + 0.06]}>
      <Bit at={[0, 0, 0]} size={[4.2, 4.4, 0.2]} c={CREAM} />
      <Bit at={[0, 0, 0.06]} size={[3.7, 3.9, 0.16]} c={night} />
      {full && <Tube at={[0.8, 0.9, 0.16]} r={0.55} h={0.04} rot={[Math.PI / 2, 0, 0]} c={moon} n={28} />}
      {[[-1.2, 1.2], [-0.4, 0.4], [1.3, -0.3], [-1, -0.8], [0.2, 1.5]].map(([a, b]) => <Bit key={a} at={[a, b, 0.15]} size={[0.09, 0.09, 0.02]} c={moon} />)}
      <Bit at={[0, 0, 0.14]} size={[0.14, 3.9, 0.16]} c={CREAM} />
      {[-1.95, 1.95].map((s) => <Bit key={s} at={[s, -0.1, 0.3]} size={[0.8, 4.7, 0.24]} c={toonMap(repeated(stripesTexture("#ffe0cc", CORAL), 3, 1))} />)}
      <Bit at={[0, 2.3, 0.34]} size={[5, 0.44, 0.34]} c={CORAL} />
    </group>
  );
}

function FamilyRoom() {
  const [ox, oz] = AT[8];
  return (
    <>
      <Window x={ox + 7} full />
      <Window x={ox + 19} />
      <Sconce at={[ox + 13, 4.6, N + 0.2]} />
      {/* A cot, with somebody stood up in it. */}
      <group position={[ox + 13, G, oz + 23.6]}>
        <Bit at={[0, 0.5, 0]} size={[4, 0.3, 2.4]} c="#ffffff" />
        <Bit at={[0, 0.74, 0]} size={[3.8, 0.2, 2.2]} c="#ffe08a" />
        {[-1.2, 1.2].flatMap((z) => Array.from({ length: 9 }, (_, i) => <Tube key={`${z}${i}`} at={[-2 + i * 0.5, 1, z]} r={0.05} h={1.4} c="#d98f4e" n={8} />))}
        {[-1.2, 1.2].map((z) => <Bit key={z} at={[0, 1.7, z]} size={[4.2, 0.12, 0.14]} c="#d98f4e" />)}
        {[-2.05, 2.05].map((x) => <Bit key={x} at={[x, 0.95, 0]} size={[0.14, 1.7, 2.5]} c="#d98f4e" />)}
        <group position={[-0.8, 0.8, 0.7]} scale={1.05}><Person coat="#ff9a7a" legs="#ff9a7a" face={{ style: "curly" }} /></group>
      </group>
      {/* Toys, and a rug to leave them on. */}
      <mesh position={[ox + 21, 0.02 + G, oz + 23.6]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#ff9a7a")}><circleGeometry args={[3.2, 36]} /></mesh>
      <mesh position={[ox + 21, 0.03 + G, oz + 23.6]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#ffe08a")}><ringGeometry args={[2.2, 2.6, 36]} /></mesh>
      {[["#e2503e", 0], ["#ffd25a", 1], ["#6fc3f0", 2]].map(([c, i]) => (
        <group key={c} position={[ox + 19.6 + (i as number) * 1.35, G, oz + 23.4]}>
          <Bit at={[0, 0.5, 0]} size={[1.15, 0.5, 0.8]} c={c as string} />
          {i === 0 && <><Tube at={[-0.3, 1, 0]} r={0.14} h={0.5} c="#2a2d38" /><Bit at={[0.3, 1, 0]} size={[0.5, 0.6, 0.8]} c="#e2503e" /></>}
          {[-0.36, 0.36].flatMap((x) => [-0.42, 0.42].map((z) => <Tube key={`${x}${z}`} at={[x, 0.24, z]} r={0.22} h={0.1} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={16} />))}
        </group>
      ))}
      <Bit at={[ox + 25.8, 1.5 + G, oz + 22.6]} size={[1.4, 3, 4]} c="#d98f4e" />
      {[-1, 1].map((k) => <Bit key={k} at={[ox + 25.06, 1.5 + G, oz + 22.6 + k]} size={[0.08, 2.6, 1.7]} c="#e8a868" />)}
      {/* Between the beds and the top lane: the shelf over them. */}
      <Bit at={[ox + 13.1, 0.5 + G, oz + 9]} size={[0.8, 1, 1]} c="#d98f4e" />
      <Tube at={[ox + 13.1, 1.35, oz + 9]} r={0.24} r2={0.4} h={0.5} c={glow} n={18} />
      <Notice at={[ox + 25.4, 3.6, N + 0.2]} w={3.4} h={1.7} k="sleeps" lines={[{ text: "FAMILY ROOM", size: 66 }, { text: "Sleeps four. Doesn't", size: 44, colour: "#ffd98a" }]} />
    </>
  );
}

function RoomNine() {
  const [ox, oz] = AT[9];
  return (
    <>
      <Window x={ox + 13} full />
      <Window x={ox + 21} />
      {[ox + 17, ox + 26].map((x) => <Sconce key={x} at={[x, 4.6, N + 0.2]} />)}
      {/* The wardrobe everybody goes round. */}
      <group position={[ox + 3.6, G, oz + 6]}>
        <Bit at={[0, 2.1, 0]} size={[5, 4.2, 6.4]} c={MAHOGANY} />
        <Bit at={[0, 4.3, 0]} size={[5.4, 0.24, 6.8]} c={BRASS} />
        {[-1.6, 1.6].map((z) => <Bit key={z} at={[2.52, 2.1, z]} size={[0.08, 3.7, 2.9]} c="#a5543a" />)}
        {[-0.3, 0.3].map((z) => <Blob key={z} at={[2.66, 2, z]} r={0.13} c={BRASS} />)}
        {[-1.6, 1.6].map((x) => <Bit key={x} at={[x * 0.75, 2.1, 3.22]} size={[2.1, 3.7, 0.08]} c="#a5543a" />)}
        <Bit at={[-0.6, 4.75, 0.8]} size={[2.2, 0.7, 1.4]} c="#c98f55" />
      </group>
      {/* The bed, and whoever's pretending to be asleep in it. */}
      <Bedstead x1={ox + 13.4} z1={oz + 7.6} x2={ox + 16.4} z2={oz + 13.2} quilt={toonMap(repeated(stripesTexture("#3f8f86", "#6fb8a8"), 4, 1))} />
      <group position={[ox + 14.9, 1.12, oz + 9.6]}>
        <Bit at={[0, 0.12, -1.2]} size={[1.9, 0.26, 0.8]} c="#ffffff" />
        <Blob at={[0, 0.42, -1.1]} r={0.32} c="#e8a884" />
        <Blob at={[0, 0.56, -1.24]} r={0.33} scale={[1, 0.8, 1]} c="#b4562a" />
        <Blob at={[0, 0.1, 1]} r={0.95} scale={[1, 0.55, 1.7]} c="#57a596" />
      </group>
      {/* On the other side of the shelf: an armchair, a lamp and the empties. */}
      <group position={[ox + 24.2, G, oz + 10.6]} rotation={[0, -0.6, 0]}>
        <Bit at={[0, 0.5, 0]} size={[1.9, 0.6, 1.7]} c={CORAL} />
        <Bit at={[0, 1.3, -0.75]} size={[1.9, 1.7, 0.4]} c={CORAL} />
        {[-0.95, 0.95].map((x) => <Bit key={x} at={[x, 0.85, 0]} size={[0.4, 0.8, 1.7]} c={CORAL} />)}
      </group>
      <Tube at={[ox + 24.8, 1.7, oz + 7.8]} r={0.07} h={3.4} c={BRASS} />
      <Tube at={[ox + 24.8, 3.6, oz + 7.8]} r={0.4} r2={0.75} h={0.8} c={glow} n={22} />
      {[[8.4, "#3f8f5a"], [9.4, "#c9502e"], [10.5, "#7a5ac8"], [11.7, "#3f8f5a"]].map(([x, c], i) => (
        <group key={i} position={[ox + (x as number), G, oz + 18.3 + (i % 2) * 0.6]}>
          <Tube at={[0, 0.45, 0]} r={0.22} h={0.9} c={c as string} n={14} />
          <Tube at={[0, 1.05, 0]} r={0.08} r2={0.21} h={0.36} c={c as string} n={14} />
        </group>
      ))}
      <Notice at={[ox + 27.2, 3.2, N + 0.2]} w={3.2} h={3} k="tariff" back="#fffaf0" lines={[{ text: "WATER  £9", size: 64, colour: "#3a4250" }, { text: "NUTS  £14", size: 64, colour: "#3a4250" }, { text: "ICE  £6", size: 64, colour: "#3a4250" }, { text: "LOOKING  £2", size: 64, colour: "#b4342a" }]} />
    </>
  );
}

export default function SecondFloor() {
  const dado = toonMap(repeated(skirtingTexture(), 6, 1));
  return (
    <>
      <Static>
        <BackWall />
        <LowWall a={[W, N]} b={[W, S]} map={dado} />
        <LowWall a={[W, S]} b={[E, S]} map={dado} />
        <LowWall a={[E, S]} b={[E, N]} map={dado} />
        {[F, M].map((x) => <LowWall key={x} a={[x, N]} b={[x, S]} map={dado} />)}
      </Static>
      <Static><Corridor /></Static>
      <Static><FamilyRoom /></Static>
      <Static><RoomNine /></Static>
      <Static>
        {Array.from({ length: 14 }, (_, i) => <Bush key={i} at={[i % 2 ? W - 9 - (i % 3) * 3 : E + 9 + (i % 3) * 3, 1.4, N + 4 + Math.floor(i / 2) * 6]} r={2 + (i % 3) * 0.7} />)}
      </Static>
    </>
  );
}
