"use client";

// Bits and pieces the hotel's rooms are built from, below stairs and in the lobby.
import type { Vec3 } from "../holes/types";
import { Bit, canopy, leaves } from "../island/parts";
import { noticeTexture, unlit } from "./textures";

export const BRASS = "#e2b355";
export const CREAM = "#fff3d6";
export const TEAL = "#1f7a72";
export const MAHOGANY = "#8a3f2a";
export const CORAL = "#ef8a6a";

export function Notice({ at, w, h, k, lines, back, turn = 0 }: { at: Vec3; w: number; h: number; k: string; lines: Parameters<typeof noticeTexture>[3]; back?: string; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh position={[0, 0, 0.06]} material={unlit(noticeTexture(k, Math.round(w * 160), Math.round(h * 160), lines, back))}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <Bit at={[0, 0, 0]} size={[w + 0.12, h + 0.12, 0.08]} c={BRASS} />
    </group>
  );
}

export const Bush = ({ at, r }: { at: Vec3; r: number }) => <mesh geometry={canopy} position={at} scale={r} material={leaves("#5fae5a")} castShadow receiveShadow />;
