"use client";

// The hotel round the holes. Here it's the back of it: the yard, the laundry
// and the kitchens in a row, with the hotel itself going up behind. (The lobby's in GroundFloor.tsx, and the cheap rooms are in SecondFloor.tsx. The pool, the spa and the ballroom are in WestWing.tsx, and everything above that's in UpperFloors.tsx and TopFloors.tsx.)
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { KITCHEN, LAUNDRY, VAN, YARD, middleOf } from "../holes/hotel/plan";
import type { HoleDef } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon } from "../materials";
import { watching } from "../online/role";
import { Person } from "../people/Person";
import { Static } from "../Static";
import { useGame } from "../store";
import { BRASS, Bush, CREAM, Notice, TEAL } from "./bits";
import { hotelFx, hotelLive } from "./fx";
import GroundFloor from "./GroundFloor";
import { YardLife } from "./YardLife";
import { CEILING, OnNorth, Room, Wall, type Decor } from "./Room";
import SecondFloor from "./SecondFloor";
import { Landing, Outside, Wing } from "./UpperFloors";
import { Penthouse, Roof, Stairs } from "./TopFloors";
import WestWing from "./WestWing";
import { brickworkTexture, facadeTexture, laid, noticeTexture, stripesTexture, tilesTexture, unlit } from "./textures";

const G = GROUND_Y;
const [W, N] = YARD[0];
const E = KITCHEN[2][0];
const S = YARD[2][1];
/** The back wall of the hotel. */
const BACK = -7;

/** The hotel, going up. */
function Front() {
  const wide = E - W + 24;
  const mid = (W + E) / 2;
  const bays = 16;
  const floors = 4;
  const H = 20;
  const wall = laid(facadeTexture(), bays, floors);
  return (
    <>
      <mesh position={[mid, 5.5 + H / 2, BACK - 3]} material={[toon(CREAM), toon(CREAM), toon(CREAM), toon(CREAM), wall, toon(CREAM)]} receiveShadow>
        <boxGeometry args={[wide, H, 6]} />
      </mesh>
      {/* Below stairs it's brick. */}
      <Bit at={[mid, 2.7 + G, BACK - 3]} size={[wide + 0.4, 5.4, 6.4]} c={laid(brickworkTexture(), 26, 1.5)} />
      <Bit at={[mid, 5.5, BACK - 3]} size={[wide + 1, 0.34, 7]} c={BRASS} />
      <Bit at={[mid, 5.6 + H, BACK - 3]} size={[wide + 1.2, 0.6, 7.2]} c={BRASS} />
      {/* The roof, with a turret at each end. */}
      <Bit at={[mid, 7 + H, BACK - 3.4]} size={[wide - 1, 2.6, 5]} c="#3f9c96" />
      {[-1, 1].map((s) => (
        <group key={s} position={[mid + s * (wide / 2 - 3), 0, BACK - 2.4]}>
          <Tube at={[0, 16, 0]} r={4} h={21} c={CREAM} n={24} />
          <Tube at={[0, 26.7, 0]} r={4.4} h={0.6} c={BRASS} n={24} />
          <mesh position={[0, 29.9, 0]} material={toon("#3f9c96")} castShadow>
            <coneGeometry args={[4.4, 6, 24]} />
          </mesh>
          <Blob at={[0, 33.1, 0]} r={0.4} c={BRASS} />
        </group>
      ))}
      <group position={[mid, 10 + H, BACK - 0.6]}>
        <mesh material={unlit(noticeTexture("name", 1024, 192, [{ text: "The Grand Bogey", size: 128, colour: "#fff0b8" }], "#17444c"))}>
          <planeGeometry args={[24, 4.5]} />
        </mesh>
        <Bit at={[0, 0, -0.16]} size={[24.6, 5.1, 0.2]} c={BRASS} />
        {[-9, 0, 9].map((x) => <Bit key={x} at={[x, -2.6, -0.5]} size={[0.3, 4, 0.3]} c="#5a6472" />)}
      </group>
    </>
  );
}

function YardNorth() {
  const z = BACK + 0.2;
  return (
    <>
      {/* The tradesmen's door, and its awning. */}
      <Bit at={[3, 1.6 + G, z]} size={[2.5, 3.3, 0.24]} c={CREAM} />
      <Bit at={[3, 1.5 + G, z + 0.08]} size={[2, 3, 0.2]} c={TEAL} />
      <Blob at={[3.75, 1.5, z + 0.24]} r={0.1} c={BRASS} />
      <Bit at={[3, 3.7, z + 0.75]} size={[3.4, 0.12, 1.7]} rot={[0.35, 0, 0]} c={laid(stripesTexture("#ffffff", "#f07a6b"), 5, 1)} />
      <Notice at={[7.6, 2.7, z + 0.1]} w={4} h={1.5} k="round" lines={[{ text: "NO HAWKERS", size: 80 }, { text: "NO GOLFERS", size: 80, colour: "#ffd98a" }]} />
      {/* Barrels, and a bike. */}
      {[[12, 0], [13.5, 0.2], [12.7, 0.1]].map(([x, d], i) => (
        <group key={i} position={[x, G + (i === 2 ? 1.5 : 0), z + 1 + d]}>
          <Tube at={[0, 0.75, 0]} r={0.62} h={1.5} c="#a5642f" n={16} />
          {[0.3, 1.2].map((y) => <Tube key={y} at={[0, y, 0]} r={0.66} h={0.12} c="#5a6472" n={16} />)}
        </group>
      ))}
      <group position={[19, G, z + 1.1]}>
        {[-0.95, 0.95].map((x) => (
          <mesh key={x} position={[x, 0.68, 0]} material={toon("#2a2d38")} castShadow>
            <torusGeometry args={[0.62, 0.06, 8, 26]} />
          </mesh>
        ))}
        <Bit at={[-0.1, 1.15, 0]} size={[1.3, 0.08, 0.08]} c={RED} />
        <Bit at={[-0.5, 0.95, 0]} size={[0.08, 0.9, 0.08]} rot={[0, 0, 0.3]} c={RED} />
        <Bit at={[0.25, 0.92, 0]} size={[0.08, 1, 0.08]} rot={[0, 0, -0.7]} c={RED} />
        <Bit at={[0.75, 1.2, 0]} size={[0.08, 1.1, 0.08]} rot={[0, 0, 0.3]} c={RED} />
        <Bit at={[-0.62, 1.44, 0]} size={[0.44, 0.1, 0.24]} c="#5a3a24" />
        <Bit at={[1.05, 1.5, 0]} size={[0.8, 0.55, 0.7]} c="#d9a860" />
      </group>
    </>
  );
}

/** Odds and ends in the corners. */
function Yard() {
  return (
    <>
      <group position={[-4.6, G, 5]}>
        <Bush at={[0, 1.1, 0]} r={1.1} />
        <Tube at={[0, 0.35, 0]} r={0.8} r2={0.6} h={0.7} c="#d8775a" n={18} />
      </group>
      <group position={[-4.8, G, 20]} rotation={[0, 1.2, 0]} scale={1.35}>
        <Person coat="#fff3d6" legs="#5a6472" hat="cap" hatColour="#fff3d6" apron="#f07a6b" />
      </group>
      {[[-4.9, 11.4, 0.4], [-5.2, 12.8, -0.2]].map(([x, y, t]) => (
        <group key={y} position={[x, G, y]} rotation={[0, t, 0]}>
          {[0, 1].map((k) => <Bit key={k} at={[0, 0.4 + k * 0.76, 0]} size={[1.2, 0.72, 0.95]} c={k ? "#d9a860" : "#c98f55"} />)}
          {[-0.3, 0, 0.3].map((k) => <Blob key={k} at={[k, 1.6, 0]} r={0.2} scale={[1.2, 0.8, 1.8]} c="#e0a050" />)}
        </group>
      ))}
    </>
  );
}
const RED = "#d0453a";

const WASH = ["#ffffff", "#bfe2f7", "#ffd3df", "#fff0b8", "#ffffff", "#c9efcf"];
function LaundryNorth() {
  const z = BACK + 0.3;
  const [x] = LAUNDRY[0];
  return (
    <>
      {/* A row of washing machines. */}
      {[3, 6, 9, 12].map((k, i) => (
        <group key={k} position={[x + k, G, z + 1.1]}>
          <Bit at={[0, 1.4, 0]} size={[2.6, 2.8, 2]} c="#eef6f8" />
          <Bit at={[0, 2.86, 0]} size={[2.7, 0.12, 2.1]} c={TEAL} />
          <mesh position={[0, 1.25, 1.02]} material={toon(BRASS)}>
            <torusGeometry args={[0.78, 0.1, 10, 28]} />
          </mesh>
          <mesh position={[0, 1.25, 1.01]} material={toon(["#8fd0f0", "#a8dff5", "#f5b8cc", "#8fd0f0"][i])}>
            <circleGeometry args={[0.75, 26]} />
          </mesh>
          <Blob at={[0.1, 1, 1]} r={0.4} scale={[1.3, 0.7, 0.3]} c={WASH[(i * 2 + 1) % 6]} />
          {[-0.8, 0.8].map((s) => <Tube key={s} at={[s, 2.45, 1.02]} r={0.13} h={0.1} rot={[Math.PI / 2, 0, 0]} c={s < 0 ? RED : BRASS} />)}
        </group>
      ))}
      {/* Shelves of towels. */}
      <group position={[x + 20.5, G, z + 0.7]}>
        {[0.3, 1.5, 2.7, 3.9].map((y) => <Bit key={y} at={[0, y, 0]} size={[8, 0.12, 1.2]} c="#c98f55" />)}
        {[-4, 4].map((k) => <Bit key={k} at={[k, 2, 0]} size={[0.14, 4, 1.2]} c="#b98449" />)}
        {[0.36, 1.56, 2.76].flatMap((y, j) => [-3, -1.5, 0, 1.5, 3].map((k, i) => [0, 1, 2].map((q) => (q + i + j) % 4 === 3 ? null : <Bit key={`${y}${k}${q}`} at={[k, y + 0.16 + q * 0.27, 0]} size={[1.1, 0.24, 0.9]} c={WASH[(i + j + q) % 6]} />)))}
      </group>
    </>
  );
}

function LaundryRoom() {
  const [x] = LAUNDRY[0];
  return (
    <>
      {/* And the sheets, hung up to dry over the middle of the island. */}
      {[[x + 27.6, 8], [x + 27.6, 18]].map(([px, pz], i) => <Tube key={i} at={[px, 2.5, pz]} r={0.1} h={5} c="#b98449" />)}
      <Bit at={[x + 27.6, 4.6, 13]} size={[0.04, 0.04, 10]} c="#5a6472" />
      {[9.2, 11.7, 14.2, 16.5].map((pz, i) => (
        <group key={pz} position={[x + 27.6, 3.5, pz]}>
          <Bit at={[0, 0, 0]} size={[0.06, 2.1, 2]} c={WASH[(i * 2 + 1) % 6]} />
          {[-0.8, 0.8].map((s) => <Bit key={s} at={[0, 1.08, s]} size={[0.12, 0.24, 0.08]} c="#d9a860" />)}
        </group>
      ))}
      <group position={[x + 26.6, G, 23.5]} rotation={[0, -2.2, 0]} scale={1.35}>
        <Person coat="#6fa8dc" dress apron="#ffffff" hat="bun" />
      </group>
    </>
  );
}

function KitchenNorth() {
  const z = BACK + 0.3;
  const [x] = KITCHEN[0];
  return (
    <>
      {/* The ranges, under a copper hood. */}
      <group position={[x + 9, G, z + 1.3]}>
        <Bit at={[0, 1.1, 0]} size={[11, 2.2, 2.3]} c="#3d4656" />
        <Bit at={[0, 2.25, 0]} size={[11.2, 0.14, 2.5]} c="#c9d3de" />
        {[-4, -1.35, 1.35, 4].map((k, i) => (
          <group key={k}>
            <Bit at={[k, 1.05, 1.16]} size={[2, 1.3, 0.08]} c="#596476" />
            <Bit at={[k, 1.5, 1.26]} size={[1.5, 0.08, 0.08]} c={BRASS} />
            <Tube at={[k, 2.75, 0]} r={0.62} h={0.86} c={i % 2 ? "#c9d3de" : "#e08a4a"} n={20} />
            <Tube at={[k, 3.2, 0]} r={0.66} h={0.08} c={i % 2 ? "#e6edf2" : "#f4b27a"} n={20} />
          </group>
        ))}
        <mesh position={[0, 5.4, 0.1]} material={toon("#e08a4a")} castShadow>
          <cylinderGeometry args={[0.9, 1.6, 1.3, 4, 1, false, Math.PI / 4]} />
        </mesh>
        <Bit at={[0, 4.66, 0.1]} size={[11, 0.26, 2.6]} c="#f4b27a" />
      </group>
      {/* Pans on hooks. */}
      <Bit at={[x + 21.5, 4.4, z + 0.4]} size={[9, 0.12, 0.12]} c={BRASS} />
      {[17.8, 19.3, 20.8, 22.3, 23.8, 25.3].map((k, i) => (
        <group key={k} position={[x + k, 3.2, z + 0.4]}>
          <Bit at={[0, 0.7, 0]} size={[0.12, 0.9, 0.06]} c="#4a5260" />
          <Tube at={[0, -0.12, 0]} r={0.62 - (i % 3) * 0.09} h={0.16} rot={[Math.PI / 2, 0, 0]} c={i % 2 ? "#f4b27a" : "#e08a4a"} n={24} />
        </group>
      ))}
      <Bit at={[x + 21.5, 0.95, z + 0.9]} size={[9.4, 1.9, 1.7]} c={CREAM} />
      <Bit at={[x + 21.5, 1.94, z + 0.9]} size={[9.6, 0.12, 1.9]} c="#c98f55" />
      {[18.3, 19.4, 20.5].map((k) => <Blob key={k} at={[x + k, 2.3, z + 1]} r={0.36} scale={[1.2, 0.8, 1]} c="#e9a95a" />)}
      <Tube at={[x + 23.6, 2.35, z + 1]} r={0.5} h={0.7} c="#ffffff" n={20} />
      <Tube at={[x + 23.6, 2.72, z + 1]} r={0.46} h={0.06} c="#ff8ab8" n={20} />
    </>
  );
}

function KitchenRoom() {
  const [x] = KITCHEN[0];
  return (
    <>
      {/* The chef. He's just been told about the soup. */}
      <group position={[x + 28, G, 12.4]} rotation={[0, -1.57, 0]} scale={1.5}>
        <Person coat="#ffffff" legs="#4a5260" belly={0.8} apron="#ffffff" face={{ style: "short", moustache: true }} />
        <Tube at={[0, 1.72, 0]} r={0.17} r2={0.14} h={0.26} c="#ffffff" n={14} />
        <Blob at={[0, 1.9, 0]} r={0.21} scale={[1, 0.6, 1]} c="#ffffff" />
      </group>
      <Notice at={[x + 28.9, 3, 18]} w={3.6} h={1.7} k="chef" turn={-Math.PI / 2} lines={[{ text: "IF YOU CAN'T STAND", size: 52 }, { text: "THE HEAT", size: 76, colour: "#ffd98a" }, { text: "hold the door open", size: 44 }]} back="#8e2a2a" />
      <Tube at={[x + 29, 1, 18]} r={0.08} h={2.2} c={BRASS} />
    </>
  );
}

/** The backs of the houses over the wall. */
function Rooftops() {
  return (
    <>
      {Array.from({ length: 13 }, (_, i) => {
        const west = i < 6;
        const h = 6 + (i % 3) * 1.6;
        return (
          <group key={i} position={west ? [W - 13, G, N + 2 + i * 8] : [W - 6 + (i - 6) * 8, G, S + 15]} rotation={[0, west ? Math.PI / 2 : Math.PI, 0]}>
            <Bit at={[0, h / 2, 0]} size={[7.9, h, 6]} c={laid(brickworkTexture(), 2, h / 4)} />
            {[-1, 1].map((k) => <Bit key={k} at={[0, h + 1, k * 1.6]} size={[8.1, 0.24, 4.2]} rot={[k * 0.62, 0, 0]} c={i % 2 ? "#6d5a68" : "#7d6a72"} />)}
            <Bit at={[2.6, h + 2.6, 0]} size={[1.1, 2, 1.1]} c="#b9674a" />
            {[-2, 2].flatMap((x) => [2.2, 5].map((y) => <Bit key={`${x}${y}`} at={[x, y, 3.02]} size={[1.4, 1.7, 0.1]} c={(x + y + i) % 3 > 1 ? "#ffe9b0" : "#a8dff5"} />))}
          </group>
        );
      })}
    </>
  );
}

/** Whatever's been left for the others is only there on their turn (and not if they've got a Shield up). */
function Jinx() {
  useFrame(() => {
    const g = useGame.getState();
    if (watching(g)) return;
    const { by, from, to } = hotelLive.jinx;
    hotelLive.jinxed = g.turnId > from && g.turnId <= to && g.current !== by && !g.effects[g.current]?.shield;
  });
  return null;
}

/** Start each hole with everything where it belongs. */
function useFreshHole(hole: HoleDef) {
  const reset = useGame((s) => s.resetId);
  useLayoutEffect(() => {
    if (watching(useGame.getState())) return;
    hotelLive.messed = [];
    hotelLive.jinx = { by: -1, from: 0, to: -1 };
    hotelLive.jinxed = false;
    hotelFx.event = null;
    hotelFx.knocks = {};
    hotelFx.trolley = { player: -1, at: -100 };
    hotelFx.billed = -1;
  }, [hole, reset]);
}

export default function Hotel({ hole }: { hole: HoleDef }) {
  useFreshHole(hole);
  const n = hole.number;
  return (
    <group>
      <Jinx />
      {n < 4 ? <BelowStairs n={n} /> : n < 7 ? <GroundFloor n={n} /> : n < 10 ? <SecondFloor n={n} /> : n < 13 ? <WestWing n={n} /> : n === 13 ? <Landing /> : n === 15 ? <Wing /> : n === 14 ? <Outside /> : n === 16 ? <Penthouse /> : n === 17 ? <Roof /> : <Stairs />}
    </group>
  );
}

function BelowStairs({ n }: { n: number }) {
  const from = middleOf(n);
  const [x1] = LAUNDRY[0];
  const tile = laid(tilesTexture());
  const brick: Decor = { paper: laid(brickworkTexture(), 0.8, 0.8), dado: null, view: "yard", curtain: ["#ffffff", "#f07a6b"], ceiling: null, h: 5 };
  const scullery: Decor = { paper: tile, dado: null, view: "yard", ceiling: "#eef4ee" };
  return (
    <group>
      {n === 1 ? (
        <>
          <OnNorth z={BACK}><Front /><YardNorth /></OnNorth>
          <Room room={YARD} look={brick} bare="sw" sides={{ n: null, e: null, w: [{ at: 21, kind: "shut", half: 2.4, label: "DELIVERIES" }] }} />
          {/* The back of the hotel: that's the way in. */}
          <Wall a={[x1, BACK]} b={[x1, S]} look={brick} h={CEILING} fittings={[{ at: 10.5, kind: "way", half: 2.4, label: "LAUNDRY" }, { at: -2, kind: "window" }, { at: 4, kind: "window" }, { at: 17, kind: "window" }, { at: 23, kind: "window" }]} />
          <WingRoof />
          <Static><Yard /></Static>
          <YardLife period={VAN} />
          <Static><Rooftops /></Static>
        </>
      ) : null}
      <Room room={LAUNDRY} look={scullery} from={n === 2 ? undefined : from} bare="n" inner="e" sides={{ w: [{ at: 10.5, kind: n === 1 ? "way" : "shut", half: 2.4, label: "YARD" }], e: [{ at: 10.5, kind: "way", half: 2.4, label: "KITCHENS" }] }}>
        <LaundryNorth />
      </Room>
      <Static><LaundryRoom /></Static>
      <Room room={KITCHEN} look={{ ...scullery, ceiling: "#f6ead6" }} from={n === 3 ? undefined : from} bare="n" sides={{ w: [{ at: 10.5, kind: "way", half: 2.4, label: "LAUNDRY" }], e: [{ at: 2, kind: "lift", label: "B · G · 2" }] }} inner="w">
        {n > 1 && <KitchenNorth />}
      </Room>
      {n > 1 && <Static><KitchenRoom /></Static>}
    </group>
  );
}

/** The roof of the laundry and the kitchens, seen from the yard. (From indoors, there's a ceiling.) */
function WingRoof() {
  const g = useRef<THREE.Group>(null);
  const [x1] = LAUNDRY[0];
  useFrame(({ camera }) => {
    if (g.current) g.current.visible = camera.position.x < x1;
  });
  return (
    <group ref={g} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh position={[(x1 + E) / 2, CEILING + G + 0.15, (BACK + S) / 2]} material={toon("#7d8a92")}><boxGeometry args={[E - x1 + 0.6, 0.3, S - BACK + 0.6]} /></mesh>
        {[8, 20].map((z) => <mesh key={z} position={[x1 + 5, CEILING + 1.2, z]} material={toon("#b9674a")}><boxGeometry args={[1.4, 2.6, 1.4]} /></mesh>)}
      </Static>
    </group>
  );
}
