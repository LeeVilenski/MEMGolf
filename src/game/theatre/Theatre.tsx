"use client";

// The Royal Albatross itself: the street, the front of it, the box office and the grand
// foyer, each where holes/theatre/plan.ts puts it, whichever hole you're on. The inside
// walls only show from the inside (the camera's often behind them), and the front of the
// house is only there while you're out on the pavement. (Past the foyer it's House.tsx.)
import { useMemo } from "react";
import * as THREE from "three";
import type { HoleDef, Vec3 } from "../holes/types";
import { CIRCLE, FOYER } from "../holes/theatre/plan";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Static } from "../Static";
import { boardsTexture, repeated } from "../textures";
import { outside } from "./look";
import { Cab, Trunk } from "./Pieces";
import { House as Auditorium } from "./House";
import { Stood } from "./People";
import { Room, ownRoom } from "./Rooms";
import { boardTexture, damaskTexture, facadeTexture, marbleTexture, panelTexture } from "./textures";

const GOLD = "#e6b450";
const still = { noCam: true, noFade: true };
/** The marble's a touch below the course laid on it. */
const MARBLE = FOYER - 0.07;
/** The front wall, the inside of it, and the back of the foyer. */
const FRONT = 0.2;
const BACK = -29;
const [WEST, EAST] = [-2.5, 24.5];
const HIGH = 15;
/** The box office wing. */
const WING = { x1: -31, x2: WEST, z1: -26.5, z2: -1.5, h: 7.5 };

/** A flat bit of wall from a to b (x, z), seen only from the side on the right as you go from a to b. */
export function Wall({ a, b, y1, y2, mat, u = 3 }: { a: [number, number]; b: [number, number]; y1: number; y2: number; mat: () => THREE.Texture; u?: number }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = useMemo(() => new THREE.MeshToonMaterial({ map: repeated(mat(), l / u, (y2 - y1) / (u * 1.4)), gradientMap: toonGradient() }), [mat, l, y1, y2, u]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (y1 + y2) / 2, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]} material={m} receiveShadow userData={still}>
      <planeGeometry args={[l, y2 - y1]} />
    </mesh>
  );
}
const crimson = () => damaskTexture();
const teal = () => damaskTexture("#1f5a60", "#2a6d72");

/** Trim along an inside wall: skirting, dado and cornice, as thin planes so they vanish from behind with it. */
function Trim({ a, b, y, h }: { a: [number, number]; b: [number, number]; y: number; h: number }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, turn, 0]} userData={still}>
      <mesh position={[0, y + 0.75, 0.03]} material={toonMap(repeated(panelTexture(), Math.round(l / 1.5), 1))}><planeGeometry args={[l, 1.5]} /></mesh>
      {([[y + 1.55, 0.14], [h - 0.35, 0.7], [h - 0.95, 0.1]] as const).map(([at, high]) => (
        <mesh key={at} position={[0, at, 0.05]} material={toon(GOLD)}><planeGeometry args={[l, high]} /></mesh>
      ))}
    </group>
  );
}

export function Slab({ x1, z1, x2, z2, y, tex, u = 4, tint = "#c4a9b4" }: { x1: number; z1: number; x2: number; z2: number; y: number; tex: () => THREE.Texture; u?: number; tint?: string }) {
  const m = useMemo(() => {
    const t = repeated(tex(), (x2 - x1) / u, (z2 - z1) / u);
    // (Lined up with everything else.)
    t.offset.set(x1 / u, -z2 / u);
    return new THREE.MeshToonMaterial({ map: t, color: tint, gradientMap: toonGradient() });
  }, [tint, x1, z1, x2, z2, tex, u]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x1 + x2) / 2, y, (z1 + z2) / 2]} material={m} receiveShadow userData={still}>
      <planeGeometry args={[x2 - x1, z2 - z1]} />
    </mesh>
  );
}

/** A lamp on the wall: a gilt arm and a globe. (Faces +z.) */
export const Sconce = ({ at, turn = 0 }: { at: Vec3; turn?: number }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <mesh position={[0, 0, 0.02]} material={toon(GOLD)}><planeGeometry args={[0.36, 0.9]} /></mesh>
    <mesh position={[0, 0.12, 0.22]} material={shining("#ffe9b8")}><sphereGeometry args={[0.2, 12, 8, 0, Math.PI, 0, Math.PI]} /></mesh>
  </group>
);

/** Double doors with a board over them, painted on the wall. (Facing +z.) */
function Doors({ at, turn = 0, label, w = 3.4, h = 3.7 }: { at: Vec3; turn?: number; label: string; w?: number; h?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      {/* (Clear of the dado rail that runs behind.) */}
      <group position={[0, 0, 0.035]}>
      <mesh position={[0, h / 2, 0.03]} material={toon(GOLD)}><planeGeometry args={[w + 0.4, h + 0.2]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * w) / 4, 0, 0]}>
          <mesh position={[0, h / 2, 0.05]} material={toon("#5d1d22")}><planeGeometry args={[w / 2 - 0.06, h]} /></mesh>
          {[0.27, 0.72].map((k) => <mesh key={k} position={[0, h * k, 0.06]} material={toon("#7a2a2c")}><planeGeometry args={[w / 2 - 0.5, h * 0.36]} /></mesh>)}
          <mesh position={[-s * (w / 4 - 0.22), h * 0.5, 0.08]} material={toon("#fbe08c")}><planeGeometry args={[0.09, 0.6]} /></mesh>
        </group>
      ))}
      <mesh position={[0, h + 0.5, 0.06]} material={toonMap(boardTexture([label], "#7d1229", "#ffe39a", 512, 110))}><planeGeometry args={[w, w * 0.215]} /></mesh>
      </group>
    </group>
  );
}

export const Column = ({ at, h, r = 0.55 }: { at: Vec3; h: number; r?: number }) => (
  <group position={at}>
    <Tube at={[0, 0.2, 0]} r={r * 1.4} h={0.4} c="#8e1a32" n={18} />
    <Tube at={[0, 0.48, 0]} r={r * 1.22} h={0.18} c={GOLD} n={18} />
    <Tube at={[0, h / 2, 0]} r={r * 0.9} r2={r} h={h - 1} c="#efe4d2" n={18} />
    <Tube at={[0, h - 0.5, 0]} r={r * 1.4} r2={r * 0.9} h={0.5} c={GOLD} n={18} />
    <Bit at={[0, h - 0.14, 0]} size={[r * 3, 0.28, r * 3]} c="#efe4d2" />
  </group>
);

/** A palm in a brass pot. Every foyer has them. */
const PottedPalm = ({ at }: { at: Vec3 }) => (
  <group position={at}>
    <Tube at={[0, 0.35, 0]} r={0.42} r2={0.3} h={0.7} c={GOLD} n={14} />
    {Array.from({ length: 9 }, (_, i) => (
      <group key={i} rotation={[0, i * 2.4, 0]}>
        <Blob at={[0.3, 1.25 + (i % 3) * 0.24, 0]} r={0.62} c={i % 2 ? "#2f8a55" : "#46a566"} scale={[0.14, 1, 0.3]} rot={[0, 0, -0.45 - (i % 3) * 0.14]} />
      </group>
    ))}
  </group>
);

const Settee = ({ at, turn = 0 }: { at: Vec3; turn?: number }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Bit at={[0, 0.42, 0]} size={[2.4, 0.3, 0.9]} c="#1f6d74" />
    <Bit at={[0, 0.95, -0.38]} size={[2.4, 0.9, 0.18]} c="#1f6d74" />
    <Bit at={[0, 1.44, -0.38]} size={[2.5, 0.1, 0.22]} c={GOLD} />
    {[-1, 1].map((s) => <Tube key={s} at={[s * 1.2, 0.66, 0]} r={0.16} h={0.9} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={12} />)}
    {[-1, 1].map((s) => <Bit key={s} at={[s * 1.05, 0.13, 0.3]} size={[0.1, 0.27, 0.1]} c={GOLD} />)}
  </group>
);

// ------------------------------------------------------------------ inside

/** The doors to the street are between these. */
const DOORS = { x1: 5.5, x2: 16.5, h: FOYER + 4.8 };

function Foyer() {
  return (
    <>
      <Slab x1={WEST} z1={BACK} x2={EAST} z2={FRONT} y={MARBLE} tex={marbleTexture} />
      {/* North, east, and south either side of the doors and over them. (West is open to the box office, under an arch.) */}
      <Wall a={[WEST, BACK]} b={[EAST, BACK]} y1={MARBLE} y2={HIGH} mat={crimson} />
      <Trim a={[WEST, BACK]} b={[EAST, BACK]} y={CIRCLE} h={HIGH} />
      <Wall a={[EAST, BACK]} b={[EAST, FRONT]} y1={MARBLE} y2={HIGH} mat={crimson} />
      <Trim a={[EAST, BACK]} b={[EAST, FRONT]} y={MARBLE} h={HIGH} />
      <Wall a={[EAST, FRONT]} b={[DOORS.x2, FRONT]} y1={MARBLE} y2={HIGH} mat={crimson} />
      <Wall a={[DOORS.x1, FRONT]} b={[WEST, FRONT]} y1={MARBLE} y2={HIGH} mat={crimson} />
      <Wall a={[DOORS.x2, FRONT]} b={[DOORS.x1, FRONT]} y1={DOORS.h} y2={HIGH} mat={crimson} />
      <Wall a={[WEST, FRONT]} b={[WEST, BACK]} y1={WING.h - 0.5} y2={HIGH} mat={crimson} />
      <Wall a={[WEST, WING.z1]} b={[WEST, BACK]} y1={MARBLE} y2={WING.h} mat={crimson} />
      <Static>
        <group userData={still}>
          {/* On the front of the landing: the way in to the stalls. */}
          <Doors at={[11, FOYER - 0.05, -18.98]} label="STALLS" />
          <Doors at={[5.6, CIRCLE, BACK]} label="CIRCLE" />
          <Doors at={[16.4, CIRCLE, BACK]} label="CIRCLE" />
          <mesh position={[11, CIRCLE + 4.2, BACK + 0.06]} material={toonMap(boardTexture(["THE ROYAL", "ALBATROSS"], "#8e1a32", "#ffe39a", 512, 250))}><planeGeometry args={[5.4, 2.6]} /></mesh>
          {[1.4, 20.6].map((x) => <Sconce key={x} at={[x, CIRCLE + 3, BACK + 0.02]} />)}
          {[-22, -14, -6].map((z) => <Sconce key={z} at={[EAST - 0.02, z < -18 ? CIRCLE + 3 : FOYER + 3.4, z]} turn={-Math.PI / 2} />)}
          {[-17.6, 0].map((z) => <Column key={z} at={[WEST, MARBLE, z === 0 ? -0.6 : z]} h={WING.h - MARBLE + 0.3} />)}
        </group>
        <PottedPalm at={[-1.2, MARBLE, -18.4]} />
        <PottedPalm at={[23.3, MARBLE, -1]} />
        <PottedPalm at={[-1.1, MARBLE, -1.1]} />
        {[5.4, 16.6].map((x) => <PottedPalm key={x} at={[x, MARBLE, -18.2]} />)}
        {/* People who've come early. */}
        <Stood at={[-1.2, MARBLE, -9]} turn={1.3} coat="#1f1d33" hat="top" tie />
        <Stood at={[-1.1, MARBLE, -10]} turn={1.7} coat="#2f8f86" dress hat="bun" hair="#8a4a22" />
        <Stood at={[15.4, CIRCLE, -27.8]} turn={-0.3} coat="#c95f8a" dress hat="bun" hair="#e2b36b" />
        <Stood at={[14.5, CIRCLE, -27.9]} turn={0.4} coat="#1f1d33" tie skin="#a86a44" />
        {/* The lamplighter by his winch. */}
        <Stood at={[17.6, MARBLE, -17.5]} turn={0.5} coat="#4a6a4c" hat="cap" reach={0.4} />
        <Stood at={[9, MARBLE, -18.3]} turn={0.1} coat="#8e1a32" hat="pillbox" hatColour="#8e1a32" />
      </Static>
      {[1.4, 20.6].map((x) => <Halo key={x} at={[x, CIRCLE + 3.1, BACK + 0.5]} size={3.4} />)}
      {[-14, -6].map((z) => <Halo key={z} at={[EAST - 0.5, FOYER + 3.5, z]} size={3.4} />)}
    </>
  );
}

function BoxOffice() {
  const { x1, x2, z1, z2, h } = WING;
  // The clerks' side, sunk between the counters.
  const pit = { x1: -22, x2: -8, z1: -18, z2: -4 };
  return (
    <>
      <Slab x1={x1} z1={z1} x2={x2} z2={pit.z1} y={MARBLE} tex={marbleTexture} />
      <Slab x1={x1} z1={pit.z1} x2={pit.x1} z2={z2} y={MARBLE} tex={marbleTexture} />
      <Slab x1={pit.x2} z1={pit.z1} x2={x2} z2={z2} y={MARBLE} tex={marbleTexture} />
      <Slab x1={pit.x1} z1={pit.z1} x2={pit.x2} z2={z2} y={-0.05} tex={boardsTexture} u={2.4} />
      {/* (The sides of the pit.) */}
      <Wall a={[pit.x1, pit.z1]} b={[pit.x2, pit.z1]} y1={-0.05} y2={MARBLE} mat={panelTexture} u={1.4} />
      <Wall a={[pit.x2, pit.z1]} b={[pit.x2, z2]} y1={-0.05} y2={MARBLE} mat={panelTexture} u={1.4} />
      <Wall a={[pit.x1, z2]} b={[pit.x1, pit.z1]} y1={-0.05} y2={MARBLE} mat={panelTexture} u={1.4} />
      <Wall a={[x1, z1]} b={[x2, z1]} y1={MARBLE} y2={h} mat={teal} />
      <Trim a={[x1, z1]} b={[x2, z1]} y={MARBLE} h={h} />
      <Wall a={[x1, z2]} b={[x1, z1]} y1={MARBLE} y2={h} mat={teal} />
      <Trim a={[x1, z2]} b={[x1, z1]} y={MARBLE} h={h} />
      <Wall a={[x2, z2]} b={[x1, z2]} y1={-0.05} y2={h} mat={teal} />
      <Static>
        <group userData={still}>
          <mesh position={[-15, 5.5, z1 + 0.06]} material={toonMap(boardTexture(["BOX OFFICE"], "#8e1a32", "#ffe39a", 1024, 200))}><planeGeometry args={[7.6, 1.5]} /></mesh>
          {/* Tonight's prices. */}
          <mesh position={[-24, 4.2, z1 + 0.06]} material={toonMap(boardTexture(["STALLS  2s", "CIRCLE  3s", "THE GODS  4d"], "#23213a", "#fff0cf", 400, 330))}><planeGeometry args={[2.7, 2.2]} /></mesh>
          <Doors at={[-6, FOYER - 0.06, z1]} label="CLOAKS" w={2.6} h={3.2} />
          {[-19.5, -10.5].map((x) => <Sconce key={x} at={[x, 4.3, z1 + 0.02]} />)}
          {[-20, -7].map((z) => <Sconce key={z} at={[x1 + 0.02, 4.3, z]} turn={Math.PI / 2} />)}
        </group>
        {/* Posts and the arch of the ticket hatch over the counter. */}
        {[-20, -10].map((x) => [-13.1, -10.9].map((z) => <Tube key={`${x}${z}`} at={[x, 1.2, z]} r={0.12} h={2.6} c={GOLD} n={10} />))}
        {[-20, -10].map((x) => (
          <group key={x}>
            <mesh position={[x, 2.5, -12]} rotation={[0, Math.PI / 2, 0]} material={toon(GOLD)} castShadow><torusGeometry args={[1.1, 0.08, 8, 24, Math.PI]} /></mesh>
            {[-0.7, -0.35, 0, 0.35, 0.7].map((o) => <Tube key={o} at={[x, 2.5 + Math.sqrt(1.1 - o * o) / 2, -12 + o]} r={0.03} h={Math.sqrt(1.1 - o * o)} c={GOLD} n={6} />)}
          </group>
        ))}
        {/* Ticket rolls as tall as you, and the clerks' desks. */}
        {([[-20.4, -15.9, "#f2a83c"], [-18.6, -16.4, "#ff9db0"], [-10, -6.4, "#7fc4c4"], [-11.8, -5.6, "#f2a83c"], [-19.8, -6.3, "#a7d38a"]] as const).map(([x, z, c]) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <Tube at={[0, 0.7, 0]} r={0.78} h={1.4} c={c} n={24} />
            <Tube at={[0, 1.41, 0]} r={0.3} h={0.06} c="#5d2f16" n={16} />
            <Tube at={[0, 0.7, 0]} r={0.795} h={0.16} c="#fff6ea" n={24} />
          </group>
        ))}
        {([[-15, -15.4], [-15.4, -7]] as const).map(([x, z]) => (
          <group key={z} position={[x, -0.05, z]}>
            <Bit at={[0, 0.75, 0]} size={[3, 0.12, 1.4]} c="#8a4a22" />
            {[-1, 1].map((s) => <Bit key={s} at={[s * 1.2, 0.36, 0]} size={[0.4, 0.72, 1.2]} c="#6a3418" />)}
            <Bit at={[-0.6, 0.86, 0.1]} size={[0.8, 0.1, 0.6]} c="#fff0cf" rot={[0, 0.2, 0]} />
            <Bit at={[-0.6, 0.94, 0.12]} size={[0.7, 0.08, 0.5]} c="#c95f5f" rot={[0, -0.1, 0]} />
            <Tube at={[0.8, 0.98, 0]} r={0.03} h={0.36} c={GOLD} n={6} />
            <Blob at={[0.8, 1.2, 0]} r={0.2} c="#4aa57f" scale={[1.4, 0.6, 1]} />
          </group>
        ))}
        <Stood at={[-15, -0.05, -16.7]} coat="#e9e2d4" legs="#23213a" hat="cap" hatColour="#2f8f55" tie />
        <Stood at={[-15.4, -0.05, -8.3]} coat="#c95f8a" dress hat="bun" hair="#5a3a2a" />
        <Settee at={[-29.7, MARBLE, -5]} turn={Math.PI / 2} />
        <PottedPalm at={[-29.8, MARBLE, -25.2]} />
        <PottedPalm at={[-3.8, MARBLE, -25.3]} />
      </Static>
      {[-19.5, -10.5].map((x) => <Halo key={x} at={[x, 4.4, z1 + 0.5]} size={3} />)}
      {[-20, -7].map((z) => <Halo key={z} at={[x1 + 0.5, 4.4, z]} size={3} />)}
    </>
  );
}

// ------------------------------------------------------------------ outside

const Gaslamp = ({ at }: { at: Vec3 }) => (
  <>
    <Static>
      <group position={at}>
        <Tube at={[0, 0.15, 0]} r={0.2} r2={0.26} h={0.3} c="#23213a" n={10} />
        <Tube at={[0, 1.9, 0]} r={0.055} r2={0.09} h={3.6} c="#23213a" n={8} />
        <Bit at={[0, 3.2, 0]} size={[0.8, 0.05, 0.05]} c="#23213a" />
        <mesh position={[0, 3.98, 0]} material={shining("#ffe39a")}><cylinderGeometry args={[0.26, 0.17, 0.5, 6]} /></mesh>
        <Tube at={[0, 4.34, 0]} r={0.03} r2={0.32} h={0.24} c="#23213a" n={6} />
      </group>
    </Static>
    <Halo at={[at[0], at[1] + 4, at[2]]} size={3.6} strength={0.5} />
    <LightPool at={[at[0], at[1] + 0.03, at[2]]} size={6} strength={0.35} />
  </>
);

/** A house across the way: a front with lit windows, and a roof. */
function House({ x, z, w, h, c, turn = 0 }: { x: number; z: number; w: number; h: number; c: string; turn?: number }) {
  const cols = Math.max(2, Math.floor(w / 1.9));
  const rows = Math.max(2, Math.floor(h / 2.6));
  return (
    <group position={[x, -0.07, z]} rotation={[0, turn, 0]}>
      <Bit at={[0, h / 2, -2]} size={[w, h, 4]} c={c} />
      <Bit at={[0, h + 0.1, -2]} size={[w + 0.3, 0.3, 4.3]} c="#2b2747" />
      <mesh position={[0, h + 0.95, -2]} rotation={[0, Math.PI / 4, 0]} scale={[w / 4, 1, 1]} material={toon("#2b2747")}><coneGeometry args={[2.9, 1.5, 4]} /></mesh>
      <Bit at={[w * 0.3, h + 1.5, -2.4]} size={[0.6, 1.6, 0.6]} c="#4a3a5c" />
      {Array.from({ length: cols * rows }, (_, i) => {
        const [k, r] = [i % cols, Math.floor(i / cols)];
        const lit = (i * 7 + Math.round(x)) % 3 !== 0;
        return (
          <mesh key={i} position={[(k - (cols - 1) / 2) * (w / cols), 1.5 + r * 2.5, 0.02]} material={lit ? shining(i % 2 ? "#ffd27a" : "#ffbe6a") : toon("#3a3a62")}>
            <planeGeometry args={[0.8, 1.3]} />
          </mesh>
        );
      })}
    </group>
  );
}

function Street() {
  const bulbs = useMemo(() => {
    const out: Vec3[] = [];
    for (let i = 0; i <= 26; i++) out.push([4.5 + (i * 13) / 26, 6.3, 1.72]);
    return out;
  }, []);
  // The front: a wall with the doors' opening left out of it.
  const front = useMemo(() => {
    const s = new THREE.Shape([[WING.x1, -0.1], [EAST + 5, -0.1], [EAST + 5, 14], [EAST - 2, 14], [EAST - 2, 15.2], [11, 18], [0, 15.2], [0, 14], [WING.x1, 14]].map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes.push(new THREE.Path([[DOORS.x1, FOYER], [DOORS.x2, FOYER], [DOORS.x2, DOORS.h], [DOORS.x1, DOORS.h]].map(([x, y]) => new THREE.Vector2(x, y))));
    return new THREE.ShapeGeometry(s);
  }, []);
  const stone = useMemo(() => new THREE.MeshToonMaterial({ map: repeated(facadeTexture(), 0.25, 0.42), gradientMap: toonGradient() }), []);
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffe6b0", transparent: true, opacity: 0.1, depthWrite: false }), []);
  const bay = (DOORS.x2 - DOORS.x1) / 4;
  return (
    <>
      <mesh geometry={front} material={stone} position={[0, 0, FRONT]} receiveShadow userData={still} />
      {/* The glass doors: frames, brass handles, and hardly any glass to speak of. */}
      <Static>
        <group userData={still}>
          {[0, 1, 2, 3, 4].map((i) => <Bit key={i} at={[DOORS.x1 + i * bay, (FOYER + DOORS.h) / 2, FRONT]} size={[0.16, DOORS.h - FOYER, 0.14]} c="#8e1a32" />)}
          <Bit at={[11, DOORS.h, FRONT]} size={[DOORS.x2 - DOORS.x1 + 0.3, 0.24, 0.24]} c={GOLD} />
          <Bit at={[11, DOORS.h - 1.15, FRONT]} size={[DOORS.x2 - DOORS.x1, 0.12, 0.14]} c="#8e1a32" />
          {[0, 1, 2, 3].map((i) => <Bit key={i} at={[DOORS.x1 + (i + 0.5) * bay, FOYER + 0.2, FRONT]} size={[bay - 0.16, 0.4, 0.08]} c="#8e1a32" />)}
          {[1, 3].map((i) => [-0.22, 0.22].map((o) => <Tube key={`${i}${o}`} at={[DOORS.x1 + i * bay + o, FOYER + 1.6, FRONT + 0.12]} r={0.035} h={0.9} c={GOLD} n={6} />))}
          {/* The canopy, and the name in lights over it. */}
          <Bit at={[11, 6.55, 0.95]} size={[13.4, 0.5, 1.5]} c="#8e1a32" />
          <Bit at={[11, 6.83, 0.95]} size={[13.6, 0.1, 1.64]} c={GOLD} />
          <Bit at={[11, 6.28, 0.95]} size={[13.6, 0.08, 1.64]} c={GOLD} />
          {bulbs.map((q, i) => <mesh key={i} position={[q[0], 6.55, 1.76]} material={shining(i % 2 ? "#fff3c4" : "#ffd36b")}><sphereGeometry args={[0.11, 8, 6]} /></mesh>)}
          <mesh position={[11, 8.7, FRONT + 0.12]} material={shining(boardTexture(["THE ROYAL ALBATROSS"], "#6b0e22", "#ffe9a8", 1400, 260))}><planeGeometry args={[15, 2.8]} /></mesh>
          {Array.from({ length: 34 }, (_, i) => [7.2, 10.2].map((y) => <mesh key={`${i}${y}`} position={[3.4 + i * 0.46, y, FRONT + 0.16]} material={shining((i + (y > 9 ? 1 : 0)) % 2 ? "#fff3c4" : "#ffb84a")}><sphereGeometry args={[0.085, 6, 5]} /></mesh>))}
          {/* Columns, and the gods' windows. */}
          {[2.6, 4.4, 17.6, 19.4].map((x) => <Column key={x} at={[x, FOYER, 0.55]} h={5.3} r={0.34} />)}
          {[3.5, 18.5].map((x) => <mesh key={x} position={[x, 3.3, FRONT + 0.05]} material={toonMap(boardTexture(["TONIGHT", "8 o'clock", "CARRIAGES", "11"], "#fff0cf", "#8e1a32", 220, 300))}><planeGeometry args={[1.05, 1.5]} /></mesh>)}
          {[5, 8, 11, 14, 17].map((x) => <mesh key={x} position={[x, 12.2, FRONT + 0.05]} material={shining("#ffcf7a")}><circleGeometry args={[0.6, 20]} /></mesh>)}
          {[-27, -22, -17, -12, -7].map((x) => [3.4, 9].map((y) => <mesh key={`${x}${y}`} position={[x, y, FRONT + 0.05]} material={shining("#ffca70")}><planeGeometry args={[1.8, 2.8]} /></mesh>))}
          <Bit at={[(WING.x1 + EAST + 5) / 2, 14, FRONT + 0.15]} size={[EAST + 5 - WING.x1, 0.5, 0.5]} c="#c9ab86" />
          {/* An albatross on the roof. */}
          <group position={[11, 18.4, FRONT]}>
            <Blob at={[0, 0, 0]} r={0.6} c="#f6f1e6" scale={[0.9, 0.9, 1.3]} />
            {[-1, 1].map((s) => <Blob key={s} at={[s * 1.9, 0.55, 0]} r={1.7} c="#f6f1e6" scale={[1.1, 0.12, 0.36]} rot={[0, 0, s * 0.26]} />)}
            <Blob at={[0, 0.6, 0.4]} r={0.34} c="#f6f1e6" />
            <Tube at={[0, 0.56, 0.9]} r={0.04} r2={0.13} h={0.6} rot={[Math.PI / 2, 0, 0]} c="#f2a83c" n={8} />
          </group>
        </group>
        {/* Box hedges between the pavement and the terrace. */}
        {([[1.05, 9.1], [12.9, 16.75]] as const).map(([a, b]) => (
          <group key={a}>
            <Bit at={[(a + b) / 2, 0.42, 9.5]} size={[b - a, 1, 2.4]} c="#6a4a3c" />
            <Bit at={[(a + b) / 2, 1.08, 9.5]} size={[b - a - 0.2, 0.5, 2.1]} c="#2f7a50" />
            {Array.from({ length: Math.floor((b - a) / 1.1) }, (_, i) => <Blob key={i} at={[a + 0.7 + i * 1.1, 1.42, 9.5]} r={0.3} c={i % 2 ? "#ff9db0" : "#fff0cf"} scale={[1, 0.7, 1]} />)}
          </group>
        ))}
        {/* The crowd behind the rope, along the front of the house. */}
        {([["#2f8f86", 0], ["#1f1d33", 1], ["#c95f8a", 0], ["#3a4a7c", 1], ["#d98a3c", 0]] as const).map(([c, man], i) => (
          <Stood key={i} at={[-0.4, 0, 12.2 + i * 1.15]} turn={Math.PI / 2 + (i % 3) * 0.2 - 0.2} coat={c} dress={!man} tie={!!man} hat={man ? (i % 4 === 1 ? "top" : "bowler") : "bun"} hair={["#8a4a22", "#2b1a14", "#e2b36b"][i % 3]} skin={["#f0b48c", "#8a5a3c", "#d99a70"][i % 3]} />
        ))}
        <Stood at={[2.2, FOYER, 2.2]} turn={0.3} coat="#8e1a32" hat="top" hatColour="#8e1a32" />
        {/* A cab at the kerb, with its luggage coming off (the porter's a mover: holes/theatre/front.ts). */}
        <group position={[15.6, -0.07, 21.1]}><Cab /></group>
        <Trunk at={[16.4, 0.2, 19.75]} size={[1, 0.5, 0.6]} c="#8a4a22" />
        <Trunk at={[16.5, 0.62, 19.75]} size={[0.7, 0.34, 0.5]} c="#4a6a4c" />
        <Trunk at={[17.7, 0.15, 19.8]} size={[0.8, 0.4, 0.55]} c="#c9923a" />
        <Stood at={[18.7, -0.07, 20]} turn={-2.4} coat="#6a4a8c" dress hat="bun" hair="#c98a4a" />
        <House x={-14} z={34} w={9} h={9} c="#5a4a78" turn={Math.PI} />
        <House x={-3} z={35} w={11} h={12} c="#6a4a6c" turn={Math.PI} />
        <House x={9} z={34} w={10} h={8.5} c="#4a4a7c" turn={Math.PI} />
        <House x={21} z={35} w={12} h={11} c="#6c4f60" turn={Math.PI} />
        <House x={33} z={34} w={9} h={9.5} c="#54507e" turn={Math.PI} />
        <House x={36} z={8} w={11} h={12} c="#5c4870" turn={-Math.PI / 2} />
        <House x={-19} z={12} w={11} h={11} c="#54507e" turn={Math.PI / 2} />
      </Static>
      <mesh position={[11, (FOYER + DOORS.h) / 2, FRONT]} material={glass} userData={still}><planeGeometry args={[DOORS.x2 - DOORS.x1, DOORS.h - FOYER]} /></mesh>
      <LightPool at={[11, FOYER + 0.02, 4.4]} size={[14, 7]} colour="#ffc46a" strength={0.35} />
      {[5, 11, 17].map((x) => <Halo key={x} at={[x, 6.5, 2]} size={5} colour="#ffcf7a" strength={0.34} />)}
      <Gaslamp at={[-0.6, -0.07, 20]} />
      <Gaslamp at={[9, -0.07, 20.2]} />
      <Gaslamp at={[22.8, -0.07, 14]} />
      <Moon />
    </>
  );
}
const Moon = () => (
  <>
    <mesh position={[-70, 74, -150]} material={shining("#fff3d0")} userData={still}><sphereGeometry args={[9, 24, 16]} /></mesh>
    <Halo at={[-70, 74, -149]} size={52} colour="#ffd9b0" strength={0.4} />
  </>
);

/** From inside, what's to be seen of the street through the doors: the dark, and lamps. */
const ThroughTheDoors = () => (
  <Static>
    <group userData={still}>
      <mesh position={[11, (DOORS.h + MARBLE) / 2, FRONT + 0.1]} rotation={[0, Math.PI, 0]} material={shining("#2a2a5c")}>
        <planeGeometry args={[DOORS.x2 - DOORS.x1, DOORS.h - MARBLE]} />
      </mesh>
      {[6.7, 9.4, 12.6, 15.3].map((x, i) => (
        <mesh key={x} position={[x, 3.4 + (i % 2) * 0.5, FRONT + 0.06]} rotation={[0, Math.PI, 0]} material={shining("#ffd98a")}><circleGeometry args={[0.16, 12]} /></mesh>
      ))}
      {[0, 1, 2, 3, 4].map((i) => <Bit key={i} at={[DOORS.x1 + (i * (DOORS.x2 - DOORS.x1)) / 4, (MARBLE + DOORS.h) / 2, FRONT - 0.02]} size={[0.16, DOORS.h - MARBLE, 0.1]} c="#8e1a32" />)}
      <Bit at={[11, DOORS.h, FRONT - 0.02]} size={[DOORS.x2 - DOORS.x1 + 0.3, 0.24, 0.16]} c={GOLD} />
    </group>
  </Static>
);

export default function Theatre({ hole }: { hole: HoleDef }) {
  if (ownRoom(hole.number)) return <Room hole={hole} />;
  if (hole.number > 3) return <Auditorium hole={hole} />;
  return (
    <>
      <Foyer />
      <BoxOffice />
      {outside(hole) ? <Street /> : <ThroughTheDoors />}
    </>
  );
}
