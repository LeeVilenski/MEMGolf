"use client";

// The front of the hotel, on the ground floor: breakfast, reception and the
// hall in a row, with the pavement and the sea out past the front door.
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { AT, BREAKFAST, FRONT, HALL, PAVEMENT, RECEPTION, middleOf, opensOn } from "../holes/hotel/plan";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { BRASS, CORAL, CREAM, MAHOGANY, Notice, TEAL } from "./bits";
import { PottedPalm, bead } from "./LobbyPieces";
import { Room, type Decor } from "./Room";
import { dadoTexture, facadeTexture, laid, skirtingTexture, stripesTexture, wallpaperTexture } from "./textures";

const G = GROUND_Y;
const [W, N] = BREAKFAST[0];
const [E, S] = PAVEMENT[2];
const [H] = HALL[0];
/** How high it is up to the first floor, at the front door. */
const CANOPY = 6.2;

/** A lamp on a wall. */
const Sconce = ({ at }: { at: Vec3 }) => (
  <group position={at}>
    <Bit at={[0, 0, 0]} size={[0.3, 0.5, 0.1]} c={BRASS} />
    <Tube at={[0, 0.35, 0.25]} r={0.34} r2={0.2} h={0.44} c={unlit2("#fff0b8")} n={16} />
  </group>
);
const glows = new Map<string, THREE.MeshBasicMaterial>();
/** Something bright, whatever the light. */
function unlit2(c: string) {
  let m = glows.get(c);
  if (!m) glows.set(c, (m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false })));
  return m;
}

/** A column, with a brass top and bottom. */
const Column = ({ x, z, h = 7 }: { x: number; z: number; h?: number }) => (
  <group position={[x, G, z]}>
    <Bit at={[0, 0.3, 0]} size={[1.3, 0.6, 1.3]} c={MAHOGANY} />
    <Tube at={[0, h / 2, 0]} r={0.42} r2={0.5} h={h} c="#fff7e8" n={22} />
    <Tube at={[0, 0.72, 0]} r={0.6} h={0.24} c={BRASS} n={22} />
    <Tube at={[0, h - 0.1, 0]} r={0.66} r2={0.46} h={0.4} c={BRASS} n={22} />
    <Bit at={[0, h + 0.24, 0]} size={[1.4, 0.3, 1.4]} c={CREAM} />
  </group>
);

function Armchair({ at, turn, c }: { at: Vec3; turn: number; c: string }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Bit at={[0, 0.5, 0]} size={[1.7, 0.5, 1.5]} c={c} />
      <Bit at={[0, 1.15, -0.66]} size={[1.7, 1.5, 0.4]} c={c} />
      {[-0.84, 0.84].map((x) => (
        <group key={x} position={[x, 0.82, 0]}>
          <Bit at={[0, 0, 0]} size={[0.36, 0.7, 1.5]} c={c} />
          <Tube at={[0, 0.36, 0]} r={0.22} h={1.52} rot={[Math.PI / 2, 0, 0]} c={c} n={14} />
        </group>
      ))}
      {[-0.7, 0.7].flatMap((x) => [-0.6, 0.6].map((z) => <Tube key={`${x}${z}`} at={[x, 0.12, z]} r={0.09} r2={0.06} h={0.26} c={BRASS} n={8} />))}
      <Bit at={[0, 0.82, 0.02]} size={[1.24, 0.16, 1.2]} c={CREAM} />
    </group>
  );
}

function ReceptionNorth() {
  const [ox, oz] = AT[4];
  return (
    <>
      {/* The keys: a wall of pigeonholes, along the back. */}
      <group position={[ox + 13.6, G, oz - 1.6]}>
        <Bit at={[0, 1.7, 0]} size={[12.6, 3.4, 1.2]} c={MAHOGANY} />
        <Bit at={[0, 3.46, 0]} size={[13, 0.2, 1.6]} c={BRASS} />
        {[1].map((s) => Array.from({ length: 12 }, (_, i) => [0, 1, 2].map((j) => (
          <group key={`${s}${i}${j}`} position={[-5.72 + i * 1.04, 1.25 + j * 0.78, s * 0.61]}>
            <Bit at={[0, 0, 0]} size={[0.84, 0.62, 0.04]} c="#4a2018" />
            {/* (Hook 13's empty.) */}
            {i + j * 12 !== 12 && ((i * 7 + j * 5) % 3 ? (
              <>
                <Tube at={[0, 0.1, s * 0.06]} r={0.1} h={0.05} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={12} />
                <Bit at={[0, -0.12, s * 0.06]} size={[0.06, 0.26, 0.04]} c={BRASS} />
              </>
            ) : <Bit at={[0.05, -0.12, s * 0.05]} size={[0.5, 0.32, 0.04]} rot={[0, 0, 0.12]} c={(i + j) % 2 ? "#fffaf0" : "#ffd3df"} />)}
          </group>
        ))))}
      </group>
      <Notice at={[ox + 24.6, 3, N + 0.24]} w={5.4} h={2} k="reception" lines={[{ text: "RECEPTION", size: 96 }, { text: "Back in five minutes", size: 52, colour: "#ffd98a" }]} />
      {/* Clocks for places nobody's from. */}
      {[["PARIS", 0.4], ["HOVE", 2.2], ["BOGOTA", 4]].map(([k, a], i) => (
        <group key={k} position={[ox + 4 + i * 4, 5.6, N + 0.2]}>
          <Tube at={[0, 0, 0]} r={1} h={0.16} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={30} />
          <Tube at={[0, 0, 0.05]} r={0.86} h={0.16} rot={[Math.PI / 2, 0, 0]} c="#fffaf0" n={30} />
          <group position={[0, 0, 0.15]} rotation={[0, 0, a as number]}><Bit at={[0, 0.26, 0]} size={[0.1, 0.56, 0.03]} c="#2a2d38" /></group>
          <group position={[0, 0, 0.17]} rotation={[0, 0, (a as number) * 3]}><Bit at={[0, 0.33, 0]} size={[0.07, 0.7, 0.03]} c="#b4342a" /></group>
          <Notice at={[0, -1.6, -0.06]} w={2.2} h={0.6} k={`clock:${k}`} lines={[{ text: k as string, size: 48 }]} />
        </group>
      ))}
      {[ox + 1.4, ox + 15.8].map((x) => <Sconce key={x} at={[x, 5.6, N + 0.2]} />)}
    </>
  );
}

function Reception() {
  const [ox, oz] = AT[4];
  return (
    <>
      <group position={[ox + 25.4, G, oz + 4.2]}><PottedPalm size={1.2} pot={CORAL} /></group>
      {/* Somebody waiting. */}
      <Armchair at={[ox + 29.2, G, oz + 15]} turn={-1.57} c={CORAL} />
      <group position={[ox + 29.2, G + 0.42, oz + 22]} rotation={[0, -1.2, 0]} scale={1.3}><Person coat="#7a5aa8" dress hat="bun" hair="#d8d8e0" /></group>
      <Bit at={[ox + 29.3, G + 0.2, oz + 22]} size={[1.4, 0.4, 1.4]} c={MAHOGANY} />
      <Column x={ox + 29.2} z={oz + 4} />
      <Column x={ox - 0.4} z={oz + 4} />
    </>
  );
}

function HallNorth() {
  const [ox] = AT[5];
  return (
    <>
      {/* Up to the bedrooms. (They're for later.) */}
      <group position={[ox + 14.6, G, N + 0.5]}>
        {Array.from({ length: 10 }, (_, i) => (
          <group key={i}>
            <Bit at={[i * 0.62, (i + 1) * 0.2, 1.5]} size={[0.64, (i + 1) * 0.4, 2.8]} c="#fff7e8" />
            <Bit at={[i * 0.62, (i + 1) * 0.4 + 0.03, 1.5]} size={[0.66, 0.06, 1.9]} c="#b4342a" />
          </group>
        ))}
        {[0.16, 2.84].map((z) => (
          <group key={z}>
            <group position={[2.8, 3.36, z]} rotation={[0, 0, 0.573]}><Bit at={[0, 0, 0]} size={[7.4, 0.16, 0.2]} c={MAHOGANY} /></group>
            {[0, 2, 4, 6, 8].map((i) => <Tube key={i} at={[i * 0.62, (i + 1) * 0.4 + 0.66, z]} r={0.06} h={1.36} c={BRASS} n={8} />)}
          </group>
        ))}
        <Tube at={[-0.6, 1.1, 2.9]} r={0.16} h={2.2} c={MAHOGANY} n={12} />
        <Blob at={[-0.6, 2.4, 2.9]} r={0.28} c={BRASS} />
      </group>
      {[ox + 3, ox + 8.4].map((x) => <Sconce key={x} at={[x, 5.4, N + 0.2]} />)}
      {/* The founder. */}
      <group position={[ox + 5.7, 5.2, N + 0.2]}>
        <Bit at={[0, 0, 0]} size={[2.7, 3.5, 0.16]} c={BRASS} />
        <Bit at={[0, 0, 0.06]} size={[2.3, 3.1, 0.14]} c="#2f5a50" />
        <Blob at={[0, 0.5, 0.12]} r={0.62} scale={[1, 1.1, 0.2]} c="#f0b48c" />
        <Blob at={[0, -1.02, 0.12]} r={0.95} scale={[1, 0.7, 0.16]} c="#2a2d48" />
        <Blob at={[0, 1, 0.13]} r={0.6} scale={[1, 0.45, 0.2]} c="#6b5a4a" />
        <Blob at={[0, 0.28, 0.26]} r={0.34} scale={[1.2, 0.3, 0.2]} c="#6b5a4a" />
        {[-0.2, 0.2].map((x) => <Blob key={x} at={[x, 0.62, 0.25]} r={0.07} scale={[1, 1, 0.3]} c="#2a2d38" />)}
      </group>
    </>
  );
}

function Hall() {
  const [ox, oz] = AT[5];
  const glass = new THREE.MeshToonMaterial({ color: "#bfeaf5", transparent: true, opacity: 0.42, gradientMap: toonGradient(), depthWrite: false });
  /** The front wall, from one x to another: brick below, windows above. */
  const front = (a: number, b: number) => {
    const w = b - a;
    const n = Math.max(1, Math.round(w / 3.4));
    return (
      <group key={a} position={[(a + b) / 2, G, FRONT]}>
        <Bit at={[0, 0.75, 0]} size={[w, 1.5, 0.5]} c={CREAM} />
        <Bit at={[0, 1.54, 0]} size={[w, 0.12, 0.7]} c={BRASS} />
        <Bit at={[0, 3.7, 0]} size={[w, 0.5, 0.5]} c={CREAM} />
        <Bit at={[0, 4, 0]} size={[w + 0.1, 0.14, 0.76]} c={BRASS} />
        {Array.from({ length: n + 1 }, (_, i) => <Bit key={i} at={[-w / 2 + 0.16 + ((w - 0.32) * i) / n, 2.6, 0]} size={[0.32, 2, 0.44]} c={CREAM} />)}
        <mesh position={[0, 2.6, 0]} material={glass}><boxGeometry args={[w, 1.9, 0.06]} /></mesh>
        <Bit at={[0, 2.95, 0]} size={[w, 0.08, 0.1]} c={TEAL} />
        {/* An awning. */}
        <Bit at={[0, 3.32, 0.8]} size={[w - 0.4, 0.1, 1.5]} rot={[0.42, 0, 0]} c={laid(stripesTexture("#ffffff", "#f07a6b"), Math.round(w * 0.9), 1)} />
      </group>
    );
  };
  return (
    <>
      {front(H + 0.2, ox + 6.5)}
      {/* (No wall past here: the drive comes right in under cover.) */}
      <group position={[ox + 14, G, FRONT]}>
        <Bit at={[0, 2.8, 0]} size={[0.8, 5.6, 0.8]} c={CREAM} />
        <Bit at={[0, 0.4, 0]} size={[0.96, 0.8, 0.96]} c={MAHOGANY} />
        <Blob at={[0, 5.9, 0]} r={0.42} c={unlit2("#fff3d0")} />
      </group>
      {/* Between the lanes: a sofa, a carpet and more palms. */}
      <group position={[ox + 13.6, G, oz + 10.6]}>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#b4342a")} receiveShadow><circleGeometry args={[3.2, 40]} /></mesh>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#ffd98a")} receiveShadow><ringGeometry args={[2.6, 2.8, 40]} /></mesh>
        <Tube at={[0, 0.5, 0]} r={1.5} h={0.6} c={CORAL} n={28} />
        <Tube at={[0, 1, 0]} r={0.7} r2={0.85} h={1} c={CORAL} n={24} />
        <Tube at={[0, 0.16, 0]} r={1.42} h={0.2} c={MAHOGANY} n={28} />
        <group position={[0, 1.4, 0]}><PottedPalm size={0.95} pot={BRASS} /></group>
      </group>
      <Armchair at={[ox + 7.6, G, oz + 9]} turn={0.5} c={TEAL} />
      <Column x={ox + 20.6} z={oz + 8.4} />
      <Column x={ox + 6.4} z={oz + 12.2} />
      <Column x={ox + 32.2} z={oz + 8.4} />
      <group position={[ox + 32.2, G, oz + 13.6]} rotation={[0, -1.57, 0]} scale={1.35}><Person coat="#b4342a" legs="#2a2d48" hat="pillbox" hatColour="#b4342a" /></group>
    </>
  );
}

/** Out at the front: the road, the railings, the beach and the sea. */
function Seafront() {
  const mid = (W + E) / 2;
  const wide = E - W + 160;
  return (
    <>
      <Bit at={[mid, G, S + 7]} size={[wide, 0.1, 9]} c="#6d7788" />
      {Array.from({ length: 22 }, (_, i) => <Bit key={i} at={[mid - 105 + i * 10, G + 0.06, S + 7]} size={[4, 0.02, 0.3]} c="#ffffff" />)}
      <Bit at={[mid, G + 0.05, S + 13.4]} size={[wide, 0.24, 4]} c="#e6ebf0" />
      {[0.7, 1.4].map((y) => <Bit key={y} at={[mid, G + y, S + 15.2]} size={[wide, 0.1, 0.1]} c={TEAL} />)}
      {Array.from({ length: 44 }, (_, i) => <Tube key={i} at={[mid - 107 + i * 5, G + 0.8, S + 15.2]} r={0.1} h={1.5} c={TEAL} n={8} />)}
      <Bit at={[mid, G + 0.02, S + 22]} size={[wide, 0.1, 13]} c="#f5dfa6" />
      <Bit at={[mid, G - 0.01, S + 88]} size={[wide + 160, 0.1, 120]} c="#4db3d8" />
      <Bit at={[mid, G + 0.05, S + 28.6]} size={[wide, 0.08, 1]} c="#ffffff" />
      {/* Deckchairs, and a windbreak. */}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[mid - 40 + i * 9.6, G, S + 20 + (i % 3) * 2]} rotation={[0, (i % 4) * 0.3 - 0.4, 0]}>
          <Bit at={[0, 0.7, 0]} size={[1.1, 0.08, 1.9]} rot={[0.6, 0, 0]} c={toonMap(stripesTexture("#ffffff", ["#ef7f5a", "#2f7f86", "#ffc23d"][i % 3]))} />
          {[-0.55, 0.55].map((x) => <Bit key={x} at={[x, 0.55, 0]} size={[0.08, 0.1, 1.8]} rot={[-0.5, 0, 0]} c="#c98f55" />)}
        </group>
      ))}
      {/* A cab, which nobody's whistled hard enough for. */}
      <group position={[AT[5][0] + 21, G, S + 4.8]}>
        <Bit at={[0, 0.85, 0]} size={[5, 0.9, 2.1]} c="#2a2d38" />
        <Bit at={[-0.3, 1.65, 0]} size={[2.8, 0.9, 1.9]} c="#a8e0ec" />
        <Bit at={[-0.3, 2.14, 0]} size={[3, 0.12, 2]} c="#2a2d38" />
        <Bit at={[-0.3, 2.34, 0]} size={[0.9, 0.3, 0.5]} c={unlit2("#ffd25a")} />
        {[-1.6, 1.6].flatMap((x) => [-1.02, 1.02].map((z) => <Tube key={`${x}${z}`} at={[x, 0.45, z]} r={0.45} h={0.24} rot={[Math.PI / 2, 0, 0]} c="#17191f" n={18} />))}
        {[-0.7, 0.7].map((z) => <Tube key={z} at={[2.52, 0.95, z]} r={0.18} h={0.08} rot={[0, 0, Math.PI / 2]} c="#fff3c8" n={14} />)}
      </group>
      {[H + 4, H + 17, H + 31].map((x) => (
        <group key={x} position={[x, G, S - 0.4]}>
          <Tube at={[0, 2.3, 0]} r={0.09} r2={0.16} h={4.6} c={TEAL} n={10} />
          <Blob at={[0, 4.8, 0]} r={0.42} c={unlit2("#fff3d0")} />
          <Tube at={[0, 4.4, 0]} r={0.3} h={0.1} c={BRASS} n={14} />
        </group>
      ))}
      {[H + 1.6, H + 33.7].map((x) => <group key={x} position={[x, G, FRONT + 2]}><PottedPalm size={1.2} pot={TEAL} /></group>)}
    </>
  );
}

const CLOTHS = ["#ffffff", "#ffd3c0", "#ffffff"];
function Table({ at, c }: { at: Vec3; c: string }) {
  return (
    <group position={at}>
      <Tube at={[0, 0.72, 0]} r={1.05} r2={1.25} h={1.44} c={c} n={26} />
      <Tube at={[0, 1.46, 0]} r={1.06} h={0.05} c="#ffffff" n={26} />
      <Tube at={[0.05, 1.72, 0]} r={0.17} r2={0.22} h={0.5} c="#6fc3f0" n={14} />
      <Blob at={[0.05, 2.02, 0]} r={0.16} c={CORAL} />
      {[[0.6, 0.3], [-0.6, -0.2]].map(([x, z]) => (
        <group key={x} position={[x, 1.5, z]}>
          <Tube at={[0, 0.02, 0]} r={0.3} h={0.04} c="#eaf6f2" n={18} />
          <Blob at={[0, 0.07, 0]} r={0.13} scale={[1.3, 0.5, 1]} c="#ffd25a" />
        </group>
      ))}
    </group>
  );
}

function BreakfastNorth() {
  const [ox] = AT[6];
  return (
    <>
      {/* Tall windows, with the sun coming in. */}
      {[-1.6, 3.4, 8.4, 13.4, 18.4].map((x) => (
        <group key={x} position={[ox + x, 5.1, N + 0.1]}>
          <Bit at={[0, 0, 0]} size={[3.2, 4.6, 0.2]} c={CREAM} />
          <Bit at={[0, 0, 0.06]} size={[2.7, 4.1, 0.16]} c={unlit2("#bfe8ff")} />
          <Bit at={[0, 0, 0.12]} size={[0.14, 4.1, 0.16]} c={CREAM} />
          <Bit at={[0, 0.6, 0.12]} size={[2.7, 0.14, 0.16]} c={CREAM} />
          {[-1.42, 1.42].map((s) => <Bit key={s} at={[s, 0, 0.26]} size={[0.6, 4.7, 0.2]} c={laid(stripesTexture("#ffe0cc", CORAL), 3, 1)} />)}
          <Bit at={[0, 2.36, 0.3]} size={[3.7, 0.4, 0.3]} c={CORAL} />
        </group>
      ))}
      <Notice at={[ox + 26.4, 4.4, N + 0.24]} w={5.2} h={2.2} k="breakfast" lines={[{ text: "BREAKFAST", size: 92 }, { text: "7 till 10. Not a minute past", size: 46, colour: "#ffd98a" }]} />
    </>
  );
}

function BreakfastRoom() {
  const [ox, oz] = AT[6];
  return (
    <>
      {/* The buffet, between the lanes: a hill of croissants, and a lake of beans. */}
      <Bit at={[ox + 9, 0.72 + G, oz + 17.2]} size={[5.4, 1.44, 4]} c="#ffffff" />
      <Bit at={[ox + 9, 1.48 + G, oz + 17.2]} size={[5.6, 0.1, 4.2]} c={CORAL} />
      <Tube at={[ox + 8.6, 1.56 + G, oz + 17.2]} r={1.75} h={0.1} c={BRASS} n={30} />
      {[[7, 1.25, 0.24], [6, 0.85, 0.55], [4, 0.5, 0.86], [1, 0, 1.15]].flatMap(([n, r, y], j) => Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + j;
        return <Blob key={`${j}${i}`} at={[ox + 8.6 + Math.cos(a) * r, 1.6 + G + y, oz + 17.2 + Math.sin(a) * r]} r={0.44} scale={[1.35, 0.7, 0.72]} rot={[0, -a + 1.3, 0]} c={(i + j) % 2 ? "#e0a050" : "#d08a38"} />;
      }))}
      <Bit at={[ox + 20.3, 0.72 + G, oz + 17.2]} size={[2.8, 1.44, 4]} c="#ffffff" />
      <Bit at={[ox + 20.3, 1.48 + G, oz + 17.2]} size={[3, 0.1, 4.2]} c={CORAL} />
      <Bit at={[ox + 20.3, 1.62 + G, oz + 17.2]} size={[2.3, 0.2, 3.3]} c="#c9d3de" />
      <Bit at={[ox + 20.3, 1.68 + G, oz + 17.2]} size={[2.06, 0.14, 3.06]} c="#e2622c" />
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} geometry={bead} position={[ox + 19.5 + ((i * 0.61) % 1.7), 1.76 + G, oz + 16 + ((i * 0.93) % 2.5)]} scale={[0.18, 0.08, 0.13]} rotation={[0, i, 0]} material={toon("#f08a48")} />)}
      {/* Tables, and people at them. */}
      <Table at={[ox - 2.8, G, oz + 12]} c={CLOTHS[0]} />
      <Table at={[ox + 8.6, G, oz + 3.2]} c={CLOTHS[1]} />
      <Table at={[ox + 15.6, G, oz + 4.4]} c={CLOTHS[2]} />
      <Table at={[ox + 22.8, G, oz + 3]} c={CLOTHS[1]} />
      {[[-2.8, 14, Math.PI, "#6fa8dc", 0], [10.7, 3.2, -1.57, "#7a5aa8", 1], [13.5, 4.4, 1.57, "#c98f55", 0], [24.9, 3, -1.57, "#2f7f86", 0]].map(([x, z, a, c, d]) => (
        <group key={`${x}`} position={[ox + (x as number), G, oz + (z as number)]} rotation={[0, a as number, 0]}>
          <Bit at={[0, 0.3, 0]} size={[0.8, 0.6, 0.8]} c={MAHOGANY} />
          <Bit at={[0, 1.2, -0.46]} size={[0.8, 1.7, 0.12]} c={MAHOGANY} />
          <group position={[0, 0.28, 0]} scale={1.25}><Person coat={c as string} legs="#4a5260" dress={!!d} hat={d ? "bun" : undefined} /></group>
        </group>
      ))}
      <group position={[ox + 8.2, G, oz + 9.6]} rotation={[0, 0.7, 0]} scale={1.35}><Person coat="#ffffff" legs="#2a2d38" tie apron="#ffffff" reach={0.7} /></group>
      <group position={[ox - 3.2, G, oz + 22]}><PottedPalm size={1.25} pot={CORAL} /></group>
      <group position={[ox - 3.2, G, oz + 1]}><PottedPalm size={1.25} pot={TEAL} /></group>
      <Column x={ox + 29.4} z={oz + 5} />
    </>
  );
}

/** The front of the hotel, going up over the door. Once the ball's gone inside it comes away, like the front of a doll's house. */
function Frontage() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const at = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    if (g.current) g.current.visible = camera.position.z > FRONT + 0.6 && camera.position.y < CANOPY + 1 && (!at || at.z > FRONT - 0.6);
  });
  const up = 13;
  const wide = E - H;
  return (
    <group ref={g} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh position={[(H + E) / 2, G + CANOPY + up / 2, FRONT - 3]} material={[toon(CREAM), toon(CREAM), toon("#3f9c96"), toon(CREAM), laid(facadeTexture(), 7, 2), toon(CREAM)]}><boxGeometry args={[wide, up, 6]} /></mesh>
        <mesh position={[(W + H) / 2, G + CANOPY + up / 2 - 3.1, (FRONT + S) / 2]} material={[laid(facadeTexture(), 2, 3), toon(CREAM), toon("#3f9c96"), toon(CREAM), laid(facadeTexture(), 13, 3), toon(CREAM)]}><boxGeometry args={[H - W, up + CANOPY, S - FRONT]} /></mesh>
        <mesh position={[(H + E) / 2, G + CANOPY, FRONT]} material={toon(BRASS)}><boxGeometry args={[wide, 0.4, 1]} /></mesh>
        <mesh position={[(W + E) / 2, G + CANOPY + up + 0.2, FRONT - 3]} material={toon(BRASS)}><boxGeometry args={[E - W + 1, 0.5, 7]} /></mesh>
      </Static>
    </group>
  );
}

export default function GroundFloor({ n }: { n: number }) {
  const from = middleOf(n);
  const wood = laid(skirtingTexture());
  const lobby: Decor = { paper: laid(wallpaperTexture("#1f6f66", "#247a70", "#c9a44e", "fans")), dado: wood, view: "sea", curtain: ["#ffe0cc", CORAL] };
  const morning: Decor = { paper: laid(wallpaperTexture("#fbe3c8", "#f8d8b8", "#ef9f7e", "sprig")), dado: laid(dadoTexture()), view: "sea", curtain: ["#ffe0cc", CORAL], ceiling: "#fff8ea" };
  const away = (k: number) => (n === k ? undefined : from);
  return (
    <>
      <Room room={BREAKFAST} look={morning} from={away(6)} inner="e" bare="n" sides={{ e: [{ at: 109.5, kind: "way", label: "RECEPTION" }] }}>{opensOn(n, 6) && <BreakfastNorth />}</Room>
      <Room room={RECEPTION} look={lobby} from={away(4)} inner="ew" bare="n" sides={{ w: [{ at: 109.5, kind: "way", label: "BREAKFAST" }], e: [{ at: 109.5, kind: "way", label: "FRONT HALL" }] }}><ReceptionNorth /></Room>
      <Room room={HALL} look={lobby} from={away(5)} inner="w" bare="n" sides={{ s: null, w: [{ at: 109.5, kind: "way", label: "RECEPTION" }], n: [{ at: AT[5][0] + 26, kind: "lift", label: "G · 2 · 11 · 12" }] }}>{opensOn(n, 5) && <HallNorth />}</Room>
      <Static><Reception /></Static>
      {opensOn(n, 5) && <Static><Hall /></Static>}
      {opensOn(n, 6) && <Static><BreakfastRoom /></Static>}
      {n === 5 && <><Static><Seafront /></Static><Frontage /></>}
    </>
  );
}
