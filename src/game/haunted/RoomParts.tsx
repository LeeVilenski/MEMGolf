"use client";

// What the mansion's rooms are made of: walls that are only there from inside,
// doorways, candle brackets, portraits, banners and windows.
import { createContext, useContext, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import type { Vec2, Vec3 } from "../holes/types";
import { DOORWAY, FLOOR_Y as Y, HOUSE_X as X } from "../holes/haunted/plan";
import { Beam, wallGeometry } from "./House";
import { Flame, Halo, shining } from "./Glow";
import { ebonyTexture, moonWindowTexture, tiled, windowTexture } from "./textures";

export const BRASS = "#d9a441";
export const TRIM = "#6f5060";
export const DARK = "#4a3658";

export const box = (x1: number, y1: number, x2: number, y2: number): Vec2[] => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
/** A round-topped doorway, its middle at x. */
export function archway(x: number, half: number, h: number): Vec2[] {
  const spring = h - half * 0.7;
  const top: Vec2[] = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return [x + Math.cos(a) * half, spring + Math.sin(a) * half * 0.7];
  });
  return [[x - half, 0], [x + half, 0], ...top];
}

/** For a room you're only seeing into: where from. (It's baked, so its walls are picked once.) */
export const SeenFrom = createContext<Vec2 | null>(null);

/**
 * One wall, from a to b (left to right as you stand in the room facing it).
 * Inside it x runs along the wall from its middle, y up from the floor and z out
 * into the room.
 */
export function Side({ a, b, h, paper, door, gap = DOORWAY, cut = [], dado = 1.5, children }: { a: Vec2; b: Vec2; h: number; paper: THREE.Material; door?: number; gap?: { half: number; h: number }; cut?: Vec2[][]; dado?: number; children?: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // Into the room.
  const n: Vec2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const from = useContext(SeenFrom);
  useFrame(({ camera }) => {
    if (g.current && !from) g.current.visible = (camera.position.x - mid[0]) * n[0] + (camera.position.z - mid[1]) * n[1] > 0.05;
  });
  if (from && (from[0] - mid[0]) * n[0] + (from[1] - mid[1]) * n[1] < 0) return null;
  const wood = toonMap(tiled(ebonyTexture(), 1, 1.6));
  // The panelling and rails stop either side of a doorway.
  const gaps = [...cut.map((c): [number, number] => [Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[0]))]), ...(door === undefined ? [] : [[door - gap.half - 0.3, door + gap.half + 0.3] as [number, number]])].sort((p, q) => p[0] - q[0]);
  const runs: [number, number][] = !dado ? [] : [...gaps, [l / 2, l / 2] as [number, number]].map(([to], i): [number, number] => [i ? gaps[i - 1][1] : -l / 2, to]);
  return (
    <group ref={g} position={[mid[0], Y, mid[1]]} rotation={[0, Math.atan2(n[0], n[1]), 0]} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh geometry={wallGeometry(box(-l / 2, -0.1, l / 2, h), [...cut, ...(door === undefined ? [] : [archway(door, gap.half, gap.h).map(([x, y]): Vec2 => [x, Math.max(y, -0.09)])])])} material={paper} receiveShadow />
        {runs.map(([p, q]) => (
          <group key={p} position={[(p + q) / 2, 0, 0]}>
            <mesh position={[0, dado / 2, 0.04]} material={wood} receiveShadow>
              <boxGeometry args={[q - p, dado, 0.12]} />
            </mesh>
            <Beam at={[0, dado + 0.05, 0.08]} size={[q - p, 0.12, 0.22]} c={TRIM} />
          </group>
        ))}
        <Beam at={[0, h - 0.1, 0.08]} size={[l, 0.34, 0.34]} c="#5c4150" />
        {door !== undefined && <DoorSurround at={door} gap={gap} />}
      </Static>
      {children}
    </group>
  );
}

/** Heavy carved jambs, an arch over them and something leering off the keystone. */
export function DoorSurround({ at, gap }: { at: number; gap: { half: number; h: number } }) {
  const { half, h } = gap;
  const spring = h - half * 0.7;
  return (
    <group position={[at, 0, 0]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[s * (half + 0.17), spring / 2, 0.1]} size={[0.34, spring, 0.36]} c={DARK} />
          <Beam at={[s * (half + 0.17), 0.3, 0.14]} size={[0.46, 0.6, 0.42]} c="#5c4150" />
          <Beam at={[s * (half + 0.17), spring, 0.14]} size={[0.5, 0.2, 0.44]} c="#5c4150" />
        </group>
      ))}
      {Array.from({ length: 11 }, (_, i) => {
        const a = ((i + 0.5) / 11) * Math.PI;
        const r = half + 0.17;
        return <Beam key={i} at={[Math.cos(a) * r, spring + Math.sin(a) * (half * 0.7 + 0.17), 0.1]} size={[0.34, 0.74, 0.34]} rot={[0, 0, Math.atan2(Math.cos(a) * half * 0.7, -Math.sin(a) * half) - Math.PI / 2]} c={i % 2 ? DARK : "#5c4150"} />;
      })}
      <group position={[0, h + 0.3, 0.32]} scale={half < 2 ? 0.7 : 1}>
        <mesh scale={[0.9, 1.05, 0.7]} material={toon("#8f86a6")}>
          <sphereGeometry args={[0.36, 12, 10]} />
        </mesh>
        <mesh position={[0, -0.27, 0.06]} scale={[0.75, 0.6, 0.7]} material={toon("#8f86a6")}>
          <sphereGeometry args={[0.28, 10, 8]} />
        </mesh>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.25]} material={toon("#1a1424")}>
            <sphereGeometry args={[0.085, 8, 6]} />
          </mesh>
        ))}
        {[-0.32, 0.32].map((x) => (
          <mesh key={x} position={[x, 0.32, 0]} rotation={[0, 0, -x * 1.4]} material={toon("#6d6584")}>
            <coneGeometry args={[0.08, 0.42, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The step between two rooms, and the thickness of the wall it goes through. */
export function Threshold({ z1, z2, half = DOORWAY.half, x = X }: { z1: number; z2: number; half?: number; x?: number }) {
  const d = z2 - z1;
  return (
    <group position={[x, Y, (z1 + z2) / 2]} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh position={[0, -0.035, 0]} material={toonMap(tiled(ebonyTexture(), 1, 1))} receiveShadow>
          <boxGeometry args={[half * 2, 0.07, d]} />
        </mesh>
      </Static>
    </group>
  );
}

/** A candle bracket. (Its light is painted on: see Glow.tsx.) */
export function Sconce({ at, colour = "#ffb65c", flame = "#ffd36b", s = 1 }: { at: Vec3; colour?: string; flame?: string; s?: number }) {
  return (
    <>
      <Bracket at={at} s={s} />
      <Light at={at} s={s} colour={colour} flame={flame} />
    </>
  );
}
/** The brass of one, to go in with the rest of a wall... */
export function Bracket({ at, s = 1 }: { at: Vec3; s?: number }) {
  return (
    <group position={at} scale={s}>
      <Static>
        <Beam at={[0, -0.3, 0.05]} size={[0.2, 0.5, 0.06]} c={BRASS} />
        <Beam at={[0, -0.22, 0.17]} size={[0.06, 0.06, 0.3]} c={BRASS} />
        <mesh position={[0, -0.06, 0.3]} material={toon("#efe7d2")}>
          <cylinderGeometry args={[0.055, 0.065, 0.3, 8]} />
        </mesh>
      </Static>
    </group>
  );
}
/** ...and the flame on it. */
export function Light({ at, colour = "#ffb65c", flame = "#ffd36b", s = 1 }: { at: Vec3; colour?: string; flame?: string; s?: number }) {
  return (
    <group position={at} scale={s}>
      <Flame at={[0, 0.08, 0.3]} size={0.2} colour={flame} />
      <Halo at={[0, 0.2, 0.4]} size={3} strength={0.45} colour={colour} />
    </group>
  );
}

/** Another of the family. None of them look pleased. */
export function Portrait({ at, w = 1.7, h = 2.2, coat, face = "#c9c7a4", hair, beard = false }: { at: Vec3; w?: number; h?: number; coat: string; face?: string; hair: string; beard?: boolean }) {
  return (
    <group position={at} rotation={[0, 0, Math.sin(at[0] * 9) * 0.03]}>
      <Beam at={[0, 0, 0.05]} size={[w, h, 0.12]} c="#c08f3a" />
      <Beam at={[0, 0, 0.09]} size={[w - 0.3, h - 0.3, 0.08]} c="#33263c" />
      <group position={[0, -0.1, 0.14]} scale={[w / 2.2, h / 2.9, 1]}>
        <mesh position={[0, -0.75, 0]} scale={[1, 0.8, 0.05]} material={toon(coat)}>
          <sphereGeometry args={[0.75, 14, 8]} />
        </mesh>
        <mesh position={[0, 0.52, 0]} scale={[1.05, 1, 0.05]} material={toon(hair)}>
          <sphereGeometry args={[0.5, 14, 8]} />
        </mesh>
        <mesh position={[0, 0.3, 0.02]} scale={[0.8, 1.1, 0.07]} material={toon(face)}>
          <sphereGeometry args={[0.48, 14, 8]} />
        </mesh>
        {beard && (
          <mesh position={[0, -0.15, 0.05]} scale={[0.75, 1, 0.05]} material={toon(hair)}>
            <sphereGeometry args={[0.36, 12, 8]} />
          </mesh>
        )}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.16, 0.38, 0.09]}>
            <mesh material={toon("#f7f1cf")}>
              <circleGeometry args={[0.075, 10]} />
            </mesh>
            <mesh position={[0.02, 0, 0.004]} material={toon("#1b1020")}>
              <circleGeometry args={[0.036, 8]} />
            </mesh>
            <mesh position={[0, 0.12, 0.004]} rotation={[0, 0, s * 0.3]} material={toon(hair)}>
              <planeGeometry args={[0.2, 0.045]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const cloths = new Map<string, THREE.Material>();
export const cloth = (c: string) => {
  let m = cloths.get(c);
  if (!m) {
    m = toon(c).clone();
    m.side = THREE.DoubleSide;
    cloths.set(c, m);
  }
  return m;
};
const TATTERS: Vec2[] = [[-0.7, 0], [-0.7, -2.7], [-0.55, -2.2], [-0.38, -3.1], [-0.2, -2.6], [0, -3.5], [0.14, -2.9], [0.32, -3.2], [0.42, -2.5], [0.6, -2.9], [0.7, -2.3], [0.7, 0]];
/** A battle standard that's been at the moths, stirring in a draught. */
export function Banner({ at, c, trim }: { at: Vec3; c: string; trim: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.x = Math.sin(clock.elapsedTime * 0.9 + at[0] * 3) * 0.035 - 0.03;
  });
  return (
    <group position={at}>
      <group ref={g}>
        <Static>
          <mesh geometry={wallGeometry(TATTERS)} material={cloth(c)} castShadow />
          <mesh position={[0, -1.25, 0.012]} rotation={[0, 0, Math.PI / 4]} material={cloth(trim)}>
            <planeGeometry args={[0.72, 0.72]} />
          </mesh>
          <mesh position={[0, -1.25, 0.02]} rotation={[0, 0, Math.PI / 4]} material={cloth(c)}>
            <planeGeometry args={[0.44, 0.44]} />
          </mesh>
          <mesh position={[0, -0.24, 0.012]} material={cloth(trim)}>
            <planeGeometry args={[1.4, 0.14]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={toon(BRASS)}>
            <cylinderGeometry args={[0.05, 0.05, 1.8, 8]} />
          </mesh>
          {[-0.94, 0.94].map((x) => (
            <mesh key={x} position={[x, 0, 0]} material={toon(BRASS)}>
              <sphereGeometry args={[0.1, 8, 6]} />
            </mesh>
          ))}
        </Static>
      </group>
    </group>
  );
}

/** A tall window with a pointed top, its glass lit from outside. */
export function TallWindow({ at, w = 1.5, h = 3.2, moon = false }: { at: Vec3; w?: number; h?: number; moon?: boolean }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.05]} material={shining(moon ? moonWindowTexture() : windowTexture("dark"))}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {[-1, 1].map((s) => (
        <Beam key={s} at={[s * (w / 2 + 0.08), 0, 0.09]} size={[0.18, h + 0.2, 0.2]} c={DARK} />
      ))}
      <Beam at={[0, -h / 2 - 0.08, 0.14]} size={[w + 0.5, 0.18, 0.34]} c="#5c4150" />
      {[-1, 1].map((s) => (
        <Beam key={s} at={[s * w * 0.27, h / 2 + 0.2, 0.1]} size={[w * 0.72, 0.16, 0.22]} rot={[0, 0, -s * 0.5]} c={DARK} />
      ))}
    </group>
  );
}
