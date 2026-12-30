"use client";

// The west wing: the pool under its glass roof, the spa and the ballroom, side by
// side. (What can be played on or bumped into is in holes/hotel/leisure.ts.)
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { AT, BALLROOM, POOL, SPA, middleOf, opensOn } from "../holes/hotel/plan";
import { Bit, Blob, Tube } from "../island/parts";
import { toon } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { BRASS, Bush, CORAL, CREAM, MAHOGANY, Notice } from "./bits";
import { lamp } from "./lamp";
import { PottedPalm } from "./LobbyPieces";
import { Room, type Decor } from "./Room";
import { Lounger } from "./LeisurePieces";
import { Sheen } from "../Sheen";
import { kerbTexture, laid, poolTexture, skirtingTexture, stripesTexture, tilesTexture, wallpaperTexture } from "./textures";

const G = GROUND_Y;
const [, N] = POOL[0];
const AQUA = "#49b8cf";

function Terrace() {
  const [ox, oz] = AT[10];
  const water: [number, number, number, number] = [ox + 7.9, oz + 8.6, ox + 24.1, oz + 23.3];
  const [x1, z1, x2, z2] = water;
  const kerb = laid(kerbTexture(), 6, 1);
  return (
    <>
      {/* The pool. */}
      <mesh position={[(x1 + x2) / 2, G + 0.03, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={laid(poolTexture(), 4, 3.6)} receiveShadow><planeGeometry args={[x2 - x1, z2 - z1]} /></mesh>
      <Sheen w={x2 - x1} d={z2 - z1} at={[(x1 + x2) / 2, G + 0.036, (z1 + z2) / 2]} shine={0.45} scale={0.9} />
      {[z1, z2].map((z) => <Bit key={z} at={[(x1 + x2) / 2, 0.06, z]} size={[x2 - x1 + 0.5, 0.26, 0.5]} c={kerb} />)}
      {[x1, x2].map((x) => <Bit key={x} at={[x, 0.06, (z1 + z2) / 2]} size={[0.5, 0.26, z2 - z1 + 0.5]} c={kerb} />)}
      {/* A flamingo, and the steps nobody's coming up. */}
      <group position={[ox + 21.4, 0.1, oz + 20.4]} rotation={[0, -0.7, 0]}>
        <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#ff9ab8")} castShadow><torusGeometry args={[0.85, 0.32, 12, 28]} /></mesh>
        <Tube at={[0, 0.95, 0.9]} r={0.14} h={1.3} rot={[-0.15, 0, 0]} c="#ff9ab8" n={12} />
        <Blob at={[0, 1.66, 0.92]} r={0.25} c="#ff9ab8" />
        <Tube at={[0, 1.55, 1.25]} r={0.03} r2={0.13} h={0.42} rot={[-2.1, 0, 0]} c="#2a2d38" n={10} />
      </group>
      {[ox + 22.6, ox + 23.5].map((x) => <mesh key={x} position={[x, 0.3, oz + 8.7]} rotation={[0, Math.PI / 2, 0]} material={toon("#d5dee8")} castShadow><torusGeometry args={[0.5, 0.06, 8, 16, Math.PI]} /></mesh>)}
      {/* What the sun deck's on: the changing rooms. */}
      <Bit at={[ox + 16, 1.3, oz + 4]} size={[30.2, 2.7, 6]} c="#f6ead2" />
      <Bit at={[ox + 16, 2.78, oz + 4]} size={[30.6, 0.2, 6.5]} c={CORAL} />
      {[2.5, 5, 7.5, 18, 20.5, 23].map((x, i) => (
        <group key={x} position={[ox + x, G, oz + 7.02]}>
          <Bit at={[0, 1.15, 0]} size={[1.5, 2.3, 0.12]} c={CREAM} />
          <Bit at={[0, 1.1, 0.06]} size={[1.24, 2.1, 0.12]} c={[AQUA, CORAL, "#ffd25a"][i % 3]} />
          <Blob at={[0.42, 1.05, 0.16]} r={0.07} c={BRASS} />
        </group>
      ))}
      {/* Loungers, every one of them with a towel on. */}
      {[2.4, 5.4, 8.4, 11.4, 14.4, 17.4, 20.4, 23.4, 26.4, 29.4].map((x, i) => <group key={x} position={[ox + x, G, oz + 32]} rotation={[0, Math.PI + ((i * 7) % 5) * 0.06 - 0.12, 0]} scale={1.05}><Lounger towel={[CORAL, AQUA, "#ffd25a", "#7a5ac8", "#5fae5a"][i % 5]} /></group>)}
      {[3.9, 12.9, 21.9, 30.6].map((x, i) => <group key={x} position={[ox + x, G, oz + 32.9]}><PottedPalm size={1.35} pot={i % 2 ? AQUA : CORAL} /></group>)}
      {[[-3.2, 9], [-3.2, 20], [-3.2, 27]].map(([x, z]) => (
        <group key={z} position={[ox + x, G, oz + z]}>
          <Tube at={[0, 0.45, 0]} r={0.7} r2={0.5} h={0.9} c={CORAL} n={20} />
          <Bush at={[0, 1.6, 0]} r={1.05} />
        </group>
      ))}
      {[14, 23.5].map((z, i) => <group key={z} position={[ox - 2.6, G, oz + z]} rotation={[0, 1.5 + i * 0.1, 0]}><Lounger towel={i ? "#ffd25a" : "#7a5ac8"} /></group>)}
      <Notice at={[ox + 9.4, 1.5, oz + 7.24]} w={2.6} h={1.5} k="pool" lines={[{ text: "NO RUNNING", size: 48 }, { text: "NO DIVING", size: 48 }, { text: "NO TOWELS BEFORE 6", size: 28, colour: "#ffd98a" }]} />
    </>
  );
}

function SpaNorth() {
  const [ox] = AT[11];
  return (
    <>
      {/* A row of tall windows on the pool side, and the products. */}
      {[4, 10].map((x) => (
        <group key={x} position={[ox + x, 4.6, N + 0.1]}>
          <Tube at={[0, 0, 0]} r={1.9} h={0.2} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={36} />
          <Tube at={[0, 0, 0.06]} r={1.6} h={0.2} rot={[Math.PI / 2, 0, 0]} c={lamp("#c9f0ea")} n={36} />
          <Bit at={[0, 0, 0.16]} size={[3.2, 0.12, 0.1]} c={CREAM} />
          <Bit at={[0, 0, 0.16]} size={[0.12, 3.2, 0.1]} c={CREAM} />
        </group>
      ))}
      <Notice at={[ox + 17.4, 5, N + 0.2]} w={5.4} h={2.2} k="spa" lines={[{ text: "THE SPA", size: 100 }, { text: "Ssh. Unclench", size: 50, colour: "#ffd98a" }]} />
      {[3.4, 4.8, 6.2].map((y, i) => (
        <group key={y} position={[ox + 24.4, y, N + 0.5]}>
          <Bit at={[0, 0, 0]} size={[4.4, 0.14, 0.9]} c="#b9803f" />
          {[-1.6, -0.8, 0, 0.8, 1.6].map((x, k) => <Tube key={x} at={[x, 0.42, 0]} r={0.2} r2={0.26} h={0.7} c={["#8fd3c8", "#ffffff", "#ffd3c0", "#e0a23a"][(k + i) % 4]} n={14} />)}
        </group>
      ))}
    </>
  );
}

function Spa() {
  const [ox, oz] = AT[11];
  return (
    <>
      {/* The plunge pool, in the middle of it all. */}
      <group position={[ox + 14.6, G, oz + 12.6]}>
        <Tube at={[0, 0.3, 0]} r={4.3} h={0.6} c={laid(tilesTexture(), 14, 1)} n={40} />
        <Tube at={[0, 0.62, 0]} r={4.4} h={0.1} c={CREAM} n={40} />
        <mesh position={[0, 0.69, 0]} rotation={[-Math.PI / 2, 0, 0]} material={laid(poolTexture(), 2, 2)}><circleGeometry args={[3.9, 40]} /></mesh>
        <Sheen r={3.9} y={0.7} shine={0.5} scale={1.1} />
        {[[-1.6, 0.6, "#ffd25a"], [1.4, -1, "#ff9ab8"], [1.6, 1.6, "#6fc3f0"]].map(([x, z, c]) => (
          <group key={c} position={[x as number, 0.72, z as number]}>
            <Blob at={[0, 0.02, 0]} r={0.55} scale={[1, 0.55, 0.8]} c="#f0b48c" />
            <Blob at={[0, 0.62, 0]} r={0.31} c="#f0b48c" />
            <Blob at={[0, 0.8, 0]} r={0.33} scale={[1, 0.65, 1]} c={c as string} />
            {[-0.1, 0.1].map((k) => <Blob key={k} at={[k, 0.62, 0.29]} r={0.04} c="#3a2a24" />)}
          </group>
        ))}
        {/* A little fountain. */}
        <Blob at={[0, 0.8, -0.2]} r={0.5} scale={[1, 0.7, 1]} c="#75818e" />
        <Tube at={[0, 1.3, -0.2]} r={0.05} r2={0.16} h={0.7} c="#e8fbff" n={10} />
      </group>
      {/* Bamboo, a gong, and a queue. */}
      {[[-0.2, 16], [0.4, 20], [-0.3, 23.6]].map(([x, z], i) => (
        <group key={z} position={[ox + x + 1.4, G, oz + z]}>
          <Bit at={[0, 0.4, 0]} size={[1.5, 0.8, 1.5]} c="#4f6a66" />
          {Array.from({ length: 7 }, (_, k) => <Tube key={k} at={[Math.sin(k * 2.4) * 0.5, 2.4 + (k % 3) * 0.3, Math.cos(k * 2.4) * 0.5]} r={0.07} h={4} rot={[Math.sin(k) * 0.07, 0, Math.cos(k) * 0.07]} c={k % 2 ? "#8ec06a" : "#a8d07c"} n={8} />)}
          {Array.from({ length: 6 }, (_, k) => <Blob key={k} at={[Math.sin(k * 1.9 + i) * 0.8, 3.1 + (k % 3) * 0.6, Math.cos(k * 1.9 + i) * 0.8]} r={0.42} scale={[1.4, 0.28, 0.6]} rot={[0.3, k * 1.3, 0.3]} c="#6fae5a" />)}
        </group>
      ))}
      <group position={[ox + 11.6, G, oz + 28.6]}>
        {[-1.3, 1.3].map((x) => <Tube key={x} at={[x, 1.6, 0]} r={0.12} h={3.2} c={MAHOGANY} n={10} />)}
        <Bit at={[0, 3.2, 0]} size={[3.4, 0.24, 0.3]} c={MAHOGANY} />
        <Tube at={[0, 1.8, 0]} r={1.05} h={0.12} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={36} />
        <Blob at={[0, 1.8, 0.05]} r={0.3} scale={[1, 1, 0.4]} c={BRASS} />
      </group>
      {[17, 19, 21].map((x, i) => (
        <group key={x} position={[ox + x, G, oz + 28.4]} rotation={[0, Math.PI + (i - 1) * 0.3, 0]} scale={1.3}><Person coat="#ffffff" legs="#ffffff" dress={i === 1} face={i === 1 ? undefined : { style: "short", glasses: i === 0 }} hair={["#8a8a94", "#6b4a3a", "#2a1a14"][i]} /></group>
      ))}
    </>
  );
}

function BallroomNorth() {
  const [ox] = AT[12];
  return (
    <>
      {/* Two banners, one for each party, and tall windows between. */}
      <Notice at={[ox + 7, 6, N + 0.24]} w={8} h={1.7} k="wedding" back="#ffe3ec" lines={[{ text: "MR & MRS PRINGLE", size: 100, colour: "#b4345a" }]} />
      <Notice at={[ox + 25.5, 6, N + 0.24]} w={8} h={1.7} k="sales" back="#2f4f8a" lines={[{ text: "REGIONAL SALES", size: 104 }]} />
      {[2, 12, 20.4, 31].map((x) => (
        <group key={x} position={[ox + x, 3.4, N + 0.14]}>
          <Bit at={[0, 0, 0]} size={[2.4, 3.8, 0.2]} c={CREAM} />
          <Bit at={[0, 0, 0.06]} size={[2, 3.4, 0.16]} c={lamp("#34407c")} />
          {[-1.1, 1.1].map((s) => <Bit key={s} at={[s, 0.1, 0.24]} size={[0.6, 4.2, 0.22]} c={laid(stripesTexture("#c9505a", "#b4342a"), 3, 1)} />)}
        </group>
      ))}
      {/* The lift, whose dial goes from 12 to 14. */}
      <group position={[ox + 16.2, G, N]}>
        <Bit at={[0, 2.2, 0.12]} size={[4.4, 4.4, 0.24]} c={CREAM} />
        {[-0.92, 0.92].map((x) => <Bit key={x} at={[x, 2, 0.24]} size={[1.76, 3.9, 0.12]} c={BRASS} />)}
        <Notice at={[0, 4.9, 0.26]} w={3.2} h={0.8} k="dial" lines={[{ text: "11 · 12 · 14 · 15", size: 72, colour: "#ffd98a" }]} />
      </group>
    </>
  );
}

function Ballroom() {
  const [ox, oz] = AT[12];
  return (
    <>
      {/* Balloons. */}
      {[[-0.2, 8.4], [33.6, 15], [-0.2, 21]].map(([x, z], i) => (
        <group key={i} position={[ox + x, 0, oz + z]}>
          {[0, 1, 2].map((k) => (
            <group key={k}>
              <Blob at={[Math.sin(k * 2.1 + i) * 0.6, 3.3 + k * 0.45, Math.cos(k * 2.1 + i) * 0.6]} r={0.48} scale={[1, 1.15, 1]} c={["#ff8fb0", "#ffd25a", "#8fb8f0"][(k + i) % 3]} />
              <Tube at={[Math.sin(k * 2.1 + i) * 0.3, 1.5 + k * 0.2, Math.cos(k * 2.1 + i) * 0.3]} r={0.015} h={3 + k * 0.4} c="#ffffff" n={4} />
            </group>
          ))}
        </group>
      ))}
      {[4, 28].map((x) => <group key={x} position={[ox + x, G, oz + 31.6]} rotation={[0, Math.PI, 0]} scale={1.35}><Person coat="#2a2d38" legs="#2a2d38" tie reach={0.6} /><Tube at={[0, 1.12, 0.5]} r={0.42} h={0.05} c="#d5dee8" n={20} />{[-0.16, 0.16].map((k) => <Tube key={k} at={[k, 1.3, 0.5]} r={0.07} r2={0.04} h={0.3} c="#ffd25a" n={10} />)}</group>)}
    </>
  );
}

/** A mirror ball, going round. (High up, and off to the back, so it's never in the way.) */
function MirrorBall() {
  const ball = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (ball.current) ball.current.rotation.y = gameRefs.physTime * 0.5;
  });
  const [ox, oz] = AT[12];
  return (
    <group position={[ox + 18.6, 6.9, oz - 3.2]}>
      <Tube at={[0, 2.6, 0]} r={0.04} h={4.2} c={BRASS} n={6} />
      <mesh ref={ball} material={facets}><icosahedronGeometry args={[0.95, 3]} /></mesh>
    </group>
  );
}
const facets = new THREE.MeshStandardMaterial({ color: "#eef4ff", metalness: 0.35, roughness: 0.25, flatShading: true });

export default function WestWing({ n }: { n: number }) {
  const from = middleOf(n);
  const away = (k: number) => (n === k ? undefined : from);
  // The pool's under glass.
  const baths: Decor = { paper: laid(wallpaperTexture("#e4f4f2", "#d2ebea", "#8fcfd6", "fans")), dado: laid(tilesTexture()), view: "sunrise", h: 11, ceiling: "glass" };
  const calm: Decor = { paper: laid(wallpaperTexture("#cfe9de", "#c4e3d8", "#9fcdbc", "sprig")), dado: laid(tilesTexture()), view: "sea", ceiling: "#eef8f2" };
  const grand: Decor = { paper: laid(wallpaperTexture("#8a4a78", "#935080", "#c987a8", "damask")), dado: laid(skirtingTexture()), view: "night", curtain: ["#c9505a", "#b4342a"], h: 11, ceiling: "#f6dfe4" };
  return (
    <>
      <Room room={POOL} look={baths} from={away(10)} inner="e" sides={{ e: [{ at: 311.5, kind: "way", label: "THE SPA" }] }} />
      <Room room={SPA} look={calm} from={away(11)} inner="ew" bare="n" sides={{ w: [{ at: 311.5, kind: "way", label: "THE POOL" }], e: [{ at: 314.5, kind: "way", label: "BALLROOM", c: "#8a3f5a" }] }}><SpaNorth /></Room>
      <Room room={BALLROOM} look={grand} from={away(12)} inner="w" bare="n" sides={{ w: [{ at: 314.5, kind: "way", label: "THE SPA" }] }}>{opensOn(n, 12) && <BallroomNorth />}</Room>
      {opensOn(n, 10) && <Static><Terrace /></Static>}
      <Static><Spa /></Static>
      {opensOn(n, 12) && <><Static><Ballroom /></Static><MirrorBall /></>}
    </>
  );
}
