"use client";

// What more than one of the upper rooms has in it: wall lights, doors, and
// what's down at street level. (The walls themselves are in Room.tsx.)
import { GROUND_Y } from "../constants";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toonMap } from "../materials";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, Notice, TEAL } from "./bits";
import { lamp } from "./lamp";
import { stripesTexture } from "./textures";

const G = GROUND_Y;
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
