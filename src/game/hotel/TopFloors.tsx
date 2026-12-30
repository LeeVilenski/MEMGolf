"use client";

// Round holes 16 to 18: the President's floor, the roof, and the stairs all the
// way down to the taxi. (What can be played on or bumped into is in holes/hotel/top.ts.)
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { AT, BELOW_ROOF, PENTHOUSE, STAIRCASE } from "../holes/hotel/plan";
import { ROOF } from "../holes/hotel/top";
import { Bit, Blob, Tube } from "../island/parts";
import { toon } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { BRASS, CREAM, MAHOGANY, Notice, TEAL } from "./bits";
import { lamp } from "./lamp";
import { Room } from "./Room";
import { Hut, RoomDoor, Sconce, Umbrella } from "./rooms";
import { facadeTexture, laid, roadsideTexture, seaTexture, skirtingTexture, stripesTexture, unlit, viewTexture, wallpaperTexture } from "./textures";

const G = GROUND_Y;

function Flag({ x, z, a, b, c }: { x: number; z: number; a: string; b: string; c: string }) {
  return (
    <group position={[x, G, z]}>
      <Tube at={[0, 2.2, 0]} r={0.06} h={4.4} c={BRASS} n={8} />
      <Blob at={[0, 4.5, 0]} r={0.14} c={BRASS} />
      {[a, b, c].map((k, i) => <Bit key={i} at={[0.42, 3.9 - i * 0.52, 0.06]} size={[0.8, 0.52, 0.1]} rot={[0, 0.2, 0]} c={k} />)}
    </group>
  );
}

export function Penthouse() {
  const [ox, oz] = AT[16];
  const [[, n]] = PENTHOUSE;
  return (
    <>
      <Room room={PENTHOUSE} look={{ paper: laid(wallpaperTexture("#c9b27a", "#cfb983", "#e8d8a8", "damask")), dado: laid(skirtingTexture()), view: "dusk", curtain: ["#2f4a86", "#233a6c"], h: 10, ceiling: "#fff3d6" }} bare="n" sides={{ s: [{ at: ox + 26, kind: "lift", label: "12 · 14 · 15 · P" }] }}>
        {/* The double doors, and who's on them. */}
        <RoomDoor x={ox + 14.8} z={n} n="1600" c={MAHOGANY} />
        <RoomDoor x={ox + 17.4} z={n} n="VIP" c={MAHOGANY} />
        {[4, 10, 22, 28].map((x) => <Sconce key={x} at={[ox + x, 4.6, n + 0.2]} />)}
        <Notice at={[ox + 16.1, 6, n + 0.2]} w={7} h={1.5} k="president" back="#2f4a86" lines={[{ text: "THE PRESIDENTIAL SUITE", size: 74 }, { text: "No photographs. No putters", size: 44, colour: "#ffd98a" }]} />
      </Room>
      <Static>
        {[-0.4, 32.2].map((x) => <group key={x} position={[ox + x, 0, 0]}>{[4, 9].map((z, i) => <Flag key={z} x={0} z={oz + z} a={i ? "#2f4a86" : "#b4342a"} b="#ffffff" c={i ? "#b4342a" : "#2f7f86"} />)}</group>)}
        {/* The press, kept well back. */}
        {[[3.4, 14.4], [5.2, 13.2], [3.2, 11]].map(([x, z], i) => (
          <group key={z} position={[ox + x, G, oz + z]} rotation={[0, 1.5, 0]} scale={1.3}>
            <Person coat={["#c98f55", "#5f8f8c", "#8a6a9a"][i]} hat={i === 1 ? "bowler" : undefined} hatColour="#c98f55" reach={0.95} />
            <Bit at={[0, 1.2, 0.46]} size={[0.34, 0.24, 0.2]} c="#2a2d38" />
            <Tube at={[0, 1.2, 0.6]} r={0.08} h={0.12} rot={[Math.PI / 2, 0, 0]} c="#d5dee8" n={12} />
          </group>
        ))}
        {/* His desk, with the red telephone. */}
        <group position={[ox + 4.6, G, oz + 6]} rotation={[0, 0.6, 0]}>
          <Bit at={[0, 0.7, 0]} size={[4.2, 1.4, 1.9]} c={MAHOGANY} />
          <Bit at={[0, 1.44, 0]} size={[4.5, 0.12, 2.2]} c="#a5563c" />
          <Bit at={[1.2, 1.62, 0]} size={[0.6, 0.24, 0.5]} c="#d0453a" />
          <Bit at={[1.2, 1.8, 0]} size={[0.8, 0.12, 0.2]} c="#d0453a" />
          <Tube at={[-1.4, 1.9, 0]} r={0.05} h={0.8} c={BRASS} n={8} />
          <Tube at={[-1.4, 2.3, 0]} r={0.2} r2={0.44} h={0.4} c={lamp("#8fe0b0")} n={18} />
        </group>
      </Static>
    </>
  );
}

/** Round and round it goes. */
function Sock({ at }: { at: [number, number, number] }) {
  const it = useRef<THREE.Group>(null);
  useFrame(() => {
    if (it.current) it.current.rotation.y = 0.6 + Math.sin(gameRefs.physTime * 0.9) * 0.5;
  });
  return (
    <group position={at}>
      <Tube at={[0, 1.8, 0]} r={0.06} h={3.6} c={CREAM} n={8} />
      <group ref={it} position={[0, 3.5, 0]}>{[0, 1, 2, 3].map((i) => <Tube key={i} at={[0.4 + i * 0.5, -i * 0.05, 0]} r={0.3 - i * 0.05} r2={0.34 - i * 0.05} h={0.5} rot={[0, 0, -Math.PI / 2 - 0.1]} c={i % 2 ? "#ffffff" : "#ff7a3d"} n={14} />)}</group>
    </group>
  );
}

export function Roof() {
  const [ox, oz] = AT[17];
  const [[w, n], [e], [, s]] = BELOW_ROOF;
  const face = (x: number, y: number) => laid(facadeTexture(), x, y);
  return (
    <>
      <Static>
        {/* The name, seen from behind, and the turrets either end. */}
        <mesh position={[ox + 17, ROOF / 2 - 1, oz - 4]} material={[face(1, 3), face(1, 3), toon("#7d8a92"), face(1, 1), face(9, 3), face(9, 3)]} castShadow receiveShadow><boxGeometry args={[46, ROOF + 1, 7]} /></mesh>
        <Bit at={[ox + 17, ROOF - 0.4, oz - 4]} size={[47, 0.5, 8]} c={BRASS} />
        <Notice at={[ox + 17, ROOF + 3.4, oz - 3]} w={22} h={3.6} k="bogey" back="#17444c" lines={[{ text: "The Grand Bogey", size: 420, colour: "#fff0b8" }]} />
        {[-8, 0, 8].map((x) => <Bit key={x} at={[ox + 17 + x, ROOF + 0.8, oz - 3.4]} size={[0.3, 2.6, 0.3]} c="#5a6472" />)}
        {[-4, 38].map((x) => (
          <group key={x} position={[ox + x, 0, oz - 3]}>
            <Tube at={[0, ROOF / 2 + 1, 0]} r={3.4} h={ROOF + 4} c={CREAM} n={24} />
            <Tube at={[0, ROOF + 3, 0]} r={3.8} h={0.5} c={BRASS} n={24} />
            <Tube at={[0, ROOF + 5.4, 0]} r={0.05} r2={3.8} h={4.6} c="#3f9c96" n={24} />
            <Blob at={[0, ROOF + 7.9, 0]} r={0.35} c={BRASS} />
          </group>
        ))}
        {/* The lift tower's own hut, behind the cup. */}
        <group position={[ox + 11.2, ROOF, oz + 3.8]}>
          <Bit at={[0, 1.5, 0]} size={[4, 3, 4.4]} c={CREAM} />
          <Bit at={[0, 3.1, 0]} size={[4.4, 0.24, 4.8]} c={BRASS} />
          <Bit at={[2.02, 1.2, 0]} size={[0.1, 2.3, 1.7]} c={TEAL} />
        </group>
        <Bit at={[ox + 11.2, ROOF / 2 - 0.2, oz + 3.8]} size={[4, ROOF, 4.4]} c={face(1, 3)} />
      </Static>
      <Sock at={[ox + 3, ROOF, oz + 25.8]} />
      <Static>
        <Bit at={[ox + 3, ROOF / 2 - 0.2, oz + 25.8]} size={[2.2, ROOF, 2.2]} c={face(0.6, 3)} />
        {/* The front, a long way down. */}
        <mesh position={[ox + 17, G + 0.05, s + 30]} rotation={[-Math.PI / 2, 0, 0]} material={laid(seaTexture(), 24, 12)}><planeGeometry args={[170, 60]} /></mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Hut key={i} at={[w + 5 + i * 7, G, s - 5]} c={["#ef8a6a", "#49b8cf", "#ffd25a", "#7a5ac8", "#5fae5a", "#ff8fb0", "#49b8cf", "#ef8a6a"][i]} />)}
        {Array.from({ length: 10 }, (_, i) => <Umbrella key={i} at={[i % 2 ? w + 2 + ((i * 3.1) % 6) : e - 2 - ((i * 3.7) % 9), G, n + 9 + ((i * 9.7) % 36)]} c={["#ef8a6a", "#49b8cf", "#ffd25a"][i % 3]} />)}
      </Static>
    </>
  );
}

/** The hall from top to bottom, with a taxi waiting. */
export function Stairs() {
  const [ox, oz] = AT[18];
  const [[, n], , [, s]] = STAIRCASE;
  return (
    <>
      <Room room={STAIRCASE} look={{ paper: laid(wallpaperTexture("#1f6f66", "#247a70", "#c9a44e", "fans")), dado: laid(skirtingTexture()), view: "sea", curtain: ["#ffe0cc", "#ef8a6a"], h: 14 }} bare="n" sides={{ s: [{ at: ox + 26, kind: "way", half: 3, label: "WAY OUT" }] }}>
        {[5, 12, 26, 33].map((x) => <Sconce key={x} at={[ox + x, 6, n + 0.2]} />)}
        <Notice at={[ox + 19, 6.2, n + 0.2]} w={8} h={1.5} k="checkout" lines={[{ text: "CHECK-OUT IS AT TEN", size: 92 }, { text: "It is five past", size: 48, colour: "#ffd98a" }]} />
      </Room>
      {/* The street, through the front door. */}
      <mesh position={[ox + 26, 5, s + 10]} rotation={[0, Math.PI, 0]} material={unlit(viewTexture("sea"))}><planeGeometry args={[26, 14]} /></mesh>
      <mesh position={[ox + 26, G + 0.02, s + 5]} rotation={[-Math.PI / 2, 0, 0]} material={laid(roadsideTexture(), 5, 2)} receiveShadow><planeGeometry args={[26, 10]} /></mesh>
      <Static>
        {/* Panelling up the sides of the landings, and portraits of the management. */}
        {[[24, 11.4, 2.4], [24, 22.4, 1.2]].map(([x, z, y]) => [-8, -3, 2, 7].map((k, i) => (
          <group key={`${z}${k}`} position={[ox + x + k - 3, y / 2, oz + z + 5.7]}>
            <Bit at={[0, 0, 0]} size={[1.6, y * 0.66, 0.08]} c={i % 2 ? "#7a3626" : MAHOGANY} />
            <Bit at={[0, 0, 0.03]} size={[1.2, y * 0.46, 0.08]} c={BRASS} />
          </group>
        )))}
        {/* Reception, at the end of its own desk. */}
        <group position={[ox + 12.6, G, oz + 32.8]} scale={1.4}><Person coat={TEAL} legs="#2a2d48" tie face={{ style: "parted", glasses: true }} reach={0.4} /></group>
        <group position={[ox + 6.6, G, oz + 41.2]}>
          {[0, 1, 2].map((k) => <group key={k} position={[k * 1.3, 0, (k % 2) * 0.4]}><Bit at={[0, 0.5, 0]} size={[1.1, 1, 0.6]} c={["#c98f55", "#b4342a", "#2f7f86"][k]} /><Bit at={[0, 1.06, 0]} size={[0.4, 0.12, 0.12]} c="#5a3a24" /></group>)}
        </group>
        {/* The taxi. */}
        <group position={[ox + 26, G, s + 4.6]} scale={1.5}>
          <Bit at={[0, 0.75, 0]} size={[5, 0.9, 2]} c="#ffd23d" />
          <Bit at={[-0.2, 1.5, 0]} size={[2.8, 0.8, 1.8]} c="#ffd23d" />
          <Bit at={[-0.2, 1.52, 0]} size={[2.5, 0.56, 1.86]} c="#bfeaf6" />
          <Bit at={[-0.2, 1.52, 0]} size={[0.2, 0.7, 1.88]} c="#ffd23d" />
          <Bit at={[0, 0.78, 0]} size={[5.02, 0.16, 2.02]} c={laid(stripesTexture("#ffffff", "#2a2d38"), 14, 1)} />
          <Notice at={[-0.2, 2.1, 0]} w={0.9} h={0.32} k="taxi" turn={Math.PI} lines={[{ text: "TAXI", size: 38 }]} />
          {[-1.6, 1.6].flatMap((x) => [-0.95, 0.95].map((z) => <group key={`${x}${z}`} position={[x, 0.38, z]}><Tube at={[0, 0, 0]} r={0.42} h={0.24} rot={[Math.PI / 2, 0, 0]} c="#2a2d38" n={20} /><Tube at={[0, 0, 0]} r={0.2} h={0.27} rot={[Math.PI / 2, 0, 0]} c="#d5dee8" n={16} /></group>))}
        </group>
      </Static>
    </>
  );
}
