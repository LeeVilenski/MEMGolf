"use client";

// What more than one of the upper rooms has round it: a back wall with the
// hotel going up behind it, wall lights, doors, bushes, and what's down at street level.
import * as THREE from "three";
import { GROUND_Y } from "../constants";
import type { Vec2, Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { repeated } from "../textures";
import { BRASS, Bush, CORAL, CREAM, LowWall, Notice, TEAL } from "./bits";
import { lamp } from "./lamp";
import { facadeTexture, skirtingTexture, stripesTexture } from "./textures";

const G = GROUND_Y;
export const TALL = 8;
const glow = lamp("#ffe2a0");

export const Sconce = ({ at }: { at: Vec3 }) => (
  <group position={at}>
    <Bit at={[0, 0, 0]} size={[0.3, 0.5, 0.1]} c={BRASS} />
    <Tube at={[0, 0.35, 0.25]} r={0.36} r2={0.2} h={0.46} c={glow} n={16} />
  </group>
);

export function RoomDoor({ x, z, n, c = TEAL }: { x: number; z: number; n: string; c?: string }) {
  return (
    <group position={[x, G, z]}>
      <Bit at={[0, 2.15, 0.1]} size={[2.9, 4.3, 0.24]} c={CREAM} />
      <Bit at={[0, 2, 0.18]} size={[2.3, 4, 0.2]} c={c} />
      <Blob at={[0.86, 1.9, 0.34]} r={0.13} c={BRASS} />
      <Notice at={[0, 3.1, 0.28]} w={1} h={0.8} k={`room:${n}`} lines={[{ text: n, size: 84, colour: "#ffd98a" }]} />
    </group>
  );
}

/** Papered walls along the back (from, to and two stripes each), with the hotel above them. */
export function BackWall({ z, papers }: { z: number; papers: [number, number, string, string][] }) {
  const [w, e] = [papers[0][0], papers[papers.length - 1][1]];
  const [mid, wide] = [(w + e) / 2, e - w];
  return (
    <>
      {papers.map(([a, b, c, d]) => <Bit key={a} at={[(a + b) / 2, TALL / 2 + G, z - 0.3]} size={[b - a, TALL, 0.6]} c={toonMap(repeated(stripesTexture(c, d), Math.round((b - a) / 1.6), 1))} />)}
      <Bit at={[mid, 0.9 + G, z + 0.04]} size={[wide, 1.8, 0.16]} c={toonMap(repeated(skirtingTexture(), Math.round(wide / 4), 1))} />
      <Bit at={[mid, 1.86 + G, z + 0.08]} size={[wide, 0.12, 0.28]} c={BRASS} />
      <Bit at={[mid, TALL + G - 0.2, z + 0.05]} size={[wide + 0.6, 0.5, 0.6]} c={CREAM} />
      {[w + 0.4, ...papers.slice(1).map((p) => p[0]), e - 0.4].map((x) => <Bit key={x} at={[x, TALL / 2 + G, z + 0.2]} size={[0.8, TALL, 0.5]} c={CREAM} />)}
      <mesh position={[mid, TALL + 5, z - 3.4]} material={[toon(CREAM), toon(CREAM), toon("#3f9c96"), toon(CREAM), toonMap(repeated(facadeTexture(), Math.round(wide / 5), 2)), toon(CREAM)]}>
        <boxGeometry args={[wide + 8, 10, 6]} />
      </mesh>
      <Bit at={[mid, TALL + 10.2, z - 3.4]} size={[wide + 9, 0.5, 7]} c={BRASS} />
    </>
  );
}

/** Low walls round the other three sides of a room, and bushes outside it. */
export function Round({ room, map }: { room: Vec2[]; map: THREE.Material }) {
  const [[w, n], , [e, s]] = room;
  return (
    <>
      <LowWall a={[w, n]} b={[w, s]} map={map} />
      <LowWall a={[w, s]} b={[e, s]} map={map} />
      <LowWall a={[e, s]} b={[e, n]} map={map} />
      {Array.from({ length: 12 }, (_, i) => <Bush key={i} at={[i % 2 ? w - 8 - (i % 3) * 3 : e + 8 + (i % 3) * 3, 1.4, n + 4 + Math.floor(i / 2) * 7]} r={2 + (i % 3) * 0.7} />)}
    </>
  );
}

/** A beach hut, seen from a long way up. */
export function Hut({ at, c }: { at: Vec3; c: string }) {
  return (
    <group position={at}>
      <Bit at={[0, 0.9, 0]} size={[1.9, 1.8, 2.2]} c={toonMap(repeated(stripesTexture("#ffffff", c), 4, 1))} />
      {[-1, 1].map((s) => <Bit key={s} at={[s * 0.56, 2.15, 0]} size={[1.5, 0.12, 2.5]} rot={[0, 0, -s * 0.7]} c={c} />)}
      <Bit at={[0, 0.75, 1.12]} size={[0.8, 1.5, 0.06]} c={CREAM} />
    </group>
  );
}
export function Umbrella({ at, c = CORAL }: { at: Vec3; c?: string }) {
  return (
    <group position={at}>
      <Tube at={[0, 1.1, 0]} r={0.05} h={2.2} c={CREAM} n={6} />
      <Tube at={[0, 2.2, 0]} r={0.05} r2={1.4} h={0.6} c={toonMap(repeated(stripesTexture("#ffffff", c), 8, 1))} n={20} />
    </group>
  );
}
