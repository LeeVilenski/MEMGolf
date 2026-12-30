"use client";

// What makes the hotel's rooms rooms: papered walls all the way round, with
// panelling, windows, pictures and lamps, a ceiling, and doorways through to
// whatever's next door. A wall is only drawn from inside its room (and the
// ceiling from below it), so nothing ever comes between you and the ball.
import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { wallGeometry } from "../haunted/House";
import type { Vec2, Vec3 } from "../holes/types";
import { toon } from "../materials";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CREAM, MAHOGANY, Notice, TEAL } from "./bits";
import { lamp } from "./lamp";
import { glassRoofTexture, laid, printTexture, stripesTexture, type View, unlit, viewTexture } from "./textures";

const G = GROUND_Y;
const glow = lamp("#ffe9b8");
/** How high the ceilings are, unless a room says. */
export const CEILING = 9;

type Mat = string | THREE.Material;
/** (Walls and what's on them don't cast shadows: the sun would only fill the room with them.) */
const Slab = ({ at, size, c, rot }: { at: Vec3; size: Vec3; c: Mat; rot?: Vec3 }) => (
  <mesh position={at} rotation={rot} material={typeof c === "string" ? toon(c) : c} receiveShadow>
    <boxGeometry args={size} />
  </mesh>
);

const pictures = new Map<THREE.Texture, THREE.Material>();
/** (One material each, so that a row of windows is drawn all at once.) */
const picture = (t: THREE.Texture, x = 1, y = 1) => {
  let m = pictures.get(t);
  if (!m) pictures.set(t, (m = unlit(x * y > 1 ? repeated(t, x, y) : t)));
  return m;
};

/** Which way through, or what's hung there. `at` is where along the wall: an x for the north and south walls, a z for the others. */
export interface Fitting {
  at: number;
  /** (A "gap" is a doorway with nothing round it: something else is.) */
  kind: "way" | "gap" | "shut" | "lift" | "window" | "print" | "lamp" | "clear";
  /** What it says over the door. */
  label?: string;
  /** Half its width (a doorway's, or how much wall to leave clear). */
  half?: number;
  c?: string;
}
type Edge = "n" | "e" | "s" | "w";
const REACH: Record<Fitting["kind"], number> = { way: 1.7, gap: 1.7, shut: 1.5, lift: 2.3, window: 2.2, print: 1.2, lamp: 0.4, clear: 1 };
const reach = (f: Fitting) => f.half ?? REACH[f.kind];
const WAY = 4.6;

/** Windows (or pictures) and lamps turn about, all along a wall from `a` to `b`, wherever nothing else is. */
function furnish(a: number, b: number, own: Fitting[], outer: boolean): Fitting[] {
  const n = Math.max(1, Math.floor((b - a - 3) / 3.6));
  const out = [...own];
  for (let i = 0; i < n; i++) {
    const f: Fitting = { at: a + ((b - a) * (i + 0.5)) / n, kind: i % 2 ? "lamp" : outer ? "window" : "print" };
    if (own.every((o) => Math.abs(o.at - f.at) > reach(o) + reach(f) + 0.3)) out.push(f);
  }
  return out;
}

export interface Decor {
  paper: THREE.Material;
  /** The panelling, or null for none. */
  dado: THREE.Material | null;
  /** What's out of the windows, and what they're hung with. */
  view: View;
  curtain?: [string, string];
  ceiling?: string | "glass" | null;
  h?: number;
}

function Window({ view, curtain }: { view: View; curtain?: [string, string] }) {
  const cloth = curtain && laid(stripesTexture(...curtain), 3, 1);
  return (
    <group position={[0, 4.75, 0]}>
      <Slab at={[0, 0, 0.05]} size={[3.4, 4.4, 0.14]} c={CREAM} />
      <mesh position={[0, 0, 0.13]} material={picture(viewTexture(view))}><planeGeometry args={[2.9, 3.9]} /></mesh>
      <Slab at={[0, 0, 0.15]} size={[0.12, 3.9, 0.08]} c={CREAM} />
      <Slab at={[0, 0.7, 0.15]} size={[2.9, 0.12, 0.08]} c={CREAM} />
      <Slab at={[0, -2.25, 0.24]} size={[3.8, 0.16, 0.5]} c={CREAM} />
      {cloth && [-1.7, 1.7].map((s) => <Slab key={s} at={[s, 0, 0.26]} size={[0.75, 4.7, 0.2]} c={cloth} />)}
      {cloth && <Slab at={[0, 2.4, 0.3]} size={[4.4, 0.5, 0.34]} c={curtain![1]} />}
    </group>
  );
}

function Print({ n }: { n: number }) {
  const tall = n % 2;
  const [w, h] = tall ? [1.5, 2] : [2, 1.5];
  return (
    <group position={[0, 4.5, 0]}>
      <Slab at={[0, 0, 0.06]} size={[w + 0.3, h + 0.3, 0.12]} c={n % 3 ? BRASS : MAHOGANY} />
      <mesh position={[0, 0, 0.125]} material={picture(printTexture(n % 6))}><planeGeometry args={[w, h]} /></mesh>
    </group>
  );
}

const WallLamp = () => (
  <group position={[0, 4.6, 0]}>
    <Slab at={[0, 0, 0.05]} size={[0.3, 0.5, 0.1]} c={BRASS} />
    <mesh position={[0, 0.35, 0.28]} material={glow}><cylinderGeometry args={[0.36, 0.2, 0.46, 16]} /></mesh>
  </group>
);

/** The lift: on every floor it stops at, with a dial over it saying where it's been. */
export const Lift = ({ label }: { label: string }) => (
  <>
    <Slab at={[0, 2.25, 0.1]} size={[4.5, 4.5, 0.24]} c={CREAM} />
    {[-0.92, 0.92].map((x) => (
      <group key={x}>
        <Slab at={[x, 2.05, 0.22]} size={[1.78, 4, 0.12]} c={BRASS} />
        {[0, 1, 2].map((k) => <Slab key={k} at={[x, 1 + k * 1.1, 0.29]} size={[1.2 - k * 0.3, 0.1, 0.04]} c="#b9862f" />)}
      </group>
    ))}
    <Notice at={[0, 5, 0.2]} w={3.4} h={0.85} k={`lift:${label}`} lines={[{ text: label, size: 76, colour: "#ffd98a" }]} />
  </>
);

/** A frame round a doorway, with a name over it; and the door itself, shut or folded back against the wall. */
function Doorway({ half, label, c = TEAL, shut }: { half: number; label?: string; c?: string; shut?: boolean }) {
  return (
    <>
      {[-1, 1].map((s) => <Slab key={s} at={[s * (half + 0.18), WAY / 2, 0.08]} size={[0.36, WAY, 0.3]} c={CREAM} />)}
      <Slab at={[0, WAY + 0.18, 0.1]} size={[half * 2 + 0.9, 0.4, 0.36]} c={CREAM} />
      {(shut ? [-half / 2, half / 2] : [-half * 1.5 - 0.4, half * 1.5 + 0.4]).map((x) => (
        <group key={x} position={[x, 0, shut ? 0.02 : 0.2]}>
          <Slab at={[0, WAY / 2, 0]} size={[half - 0.04, WAY - 0.06, 0.14]} c={c} />
          <Slab at={[0, 1.2, 0.08]} size={[half * 0.7, 1.5, 0.05]} c={MAHOGANY} />
          <mesh position={[0, 3.3, 0.09]} material={shut ? glow : toon("#bfeaf5")}><planeGeometry args={[half * 0.66, 1.4]} /></mesh>
          <Slab at={[(shut ? -Math.sign(x) : Math.sign(x)) * half * 0.38, 2.2, 0.12]} size={[0.1, 0.5, 0.1]} c={BRASS} />
        </group>
      ))}
      {label && <Notice at={[0, WAY + 0.95, 0.14]} w={Math.max(3, label.length * 0.34)} h={0.9} k={`way:${label}`} lines={[{ text: label, size: 84, colour: "#ffd98a" }]} />}
    </>
  );
}

/** Whether whatever's on a wall at (x, z), facing (nx, nz), can be seen from here. */
const facing = (p: { x: number; z: number }, x: number, z: number, nx: number, nz: number) => (p.x - x) * nx + (p.z - z) * nz > 0.05;

/** Anything stood against a north wall (or hung on it), gone when you're looking from behind it. */
export function OnNorth({ z, children }: { z: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (g.current) g.current.visible = camera.position.z > z + 0.05;
  });
  return <group ref={g} userData={{ noCam: true, noFade: true }}><Static>{children}</Static></group>;
}

/** One wall, from a to b (left to right as you face it from inside). `from`: where the player's room is, for a room that's only being looked into. */
export function Wall({ a, b, look, h, fittings, from, y = G, children }: { a: Vec2; b: Vec2; look: Decor; h: number; fittings: Fitting[]; from?: Vec2; y?: number; children?: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  useFrame(({ camera }) => {
    if (g.current) g.current.visible = facing(camera.position, x, z, nx, nz);
  });
  if (from && !facing({ x: from[0], z: from[1] }, x, z, nx, nz)) return null;
  // Along the wall from its middle.
  const along = (at: number) => (nz ? (at - x) * Math.sign(nz) : (at - z) * -Math.sign(nx));
  const ways = fittings.filter((f) => f.kind === "way" || f.kind === "gap" || f.kind === "shut");
  const holes = ways.filter((f) => f.kind !== "shut").map((f): Vec2[] => [[along(f.at) - reach(f), -0.04], [along(f.at) + reach(f), -0.04], [along(f.at) + reach(f), WAY], [along(f.at) - reach(f), WAY]]);
  const gaps = ways.map((f): [number, number] => [along(f.at) - reach(f) - 0.3, along(f.at) + reach(f) + 0.3]).sort((p, q) => p[0] - q[0]);
  const runs = [...gaps, [l / 2, l / 2]].map(([to], i): [number, number] => [i ? gaps[i - 1][1] : -l / 2, to]).filter(([p, q]) => q - p > 0.05);
  const deep = look.dado ? 1.8 : 0.3;
  return (
    <group ref={g} position={[x, y, z]} rotation={[0, Math.atan2(nx, nz), 0]} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh geometry={wallGeometry([[-l / 2, -0.05], [l / 2, -0.05], [l / 2, h], [-l / 2, h]], holes)} material={look.paper} receiveShadow />
        {runs.map(([p, q]) => (
          <group key={p} position={[(p + q) / 2, 0, 0]}>
            <mesh position={[0, deep / 2, 0.08]} material={toon(MAHOGANY)}><boxGeometry args={[q - p, deep, 0.1]} /></mesh>
            {look.dado && <mesh position={[0, 0.9, 0.14]} material={laid((look.dado as THREE.MeshToonMaterial).map!, Math.max(1, Math.round((q - p) / 3.6)), 1)} receiveShadow><planeGeometry args={[q - p, 1.8]} /></mesh>}
            {look.dado && <Slab at={[0, 1.86, 0.1]} size={[q - p, 0.12, 0.28]} c={BRASS} />}
          </group>
        ))}
        <Slab at={[0, h - 0.25, 0.14]} size={[l, 0.5, 0.36]} c={CREAM} />
        <Slab at={[0, h - 0.56, 0.1]} size={[l, 0.12, 0.26]} c={BRASS} />
        {[-l / 2 + 0.3, l / 2 - 0.3].map((k) => <Slab key={k} at={[k, h / 2, 0.12]} size={[0.6, h, 0.28]} c={CREAM} />)}
        {fittings.map((f, i) => (
          <group key={`${f.kind}${f.at}`} position={[along(f.at), 0, 0]}>
            {f.kind === "window" ? <Window view={look.view} curtain={look.curtain} />
              : f.kind === "print" ? <Print n={i + Math.round(Math.abs(x))} />
              : f.kind === "lamp" ? <WallLamp />
              : f.kind === "lift" ? <Lift label={f.label ?? ""} />
              : f.kind === "clear" || f.kind === "gap" ? null
              : <Doorway half={reach(f)} label={f.label} c={f.c} shut={f.kind === "shut"} />}
          </group>
        ))}
        {children}
      </Static>
    </group>
  );
}

function Chandelier({ at, r }: { at: Vec3; r: number }) {
  const n = Math.round(r * 7);
  return (
    <group position={at}>
      <mesh position={[0, 1.2, 0]} material={toon(BRASS)}><cylinderGeometry args={[0.05, 0.05, 2.4, 8]} /></mesh>
      <mesh material={toon(BRASS)} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.08, 8, 30]} /></mesh>
      <mesh position={[0, -0.1, 0]} material={toon(BRASS)}><sphereGeometry args={[0.26, 14, 10]} /></mesh>
      {Array.from({ length: n }, (_, i, t = (i / n) * Math.PI * 2) => (
        <group key={i}>
          <mesh position={[Math.cos(t) * r, 0.24, Math.sin(t) * r]} material={glow}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
          {i % 2 === 0 && <mesh position={[(Math.cos(t) * r) / 2, 0.02, (Math.sin(t) * r) / 2]} rotation={[0, -t, 0]} material={toon(BRASS)}><boxGeometry args={[r, 0.06, 0.06]} /></mesh>}
        </group>
      ))}
    </group>
  );
}

/** The ceiling, and what hangs from it. (From above, it's not there.) */
function Ceiling({ room, h, c, y }: { room: Vec2[]; h: number; c: string; y: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (g.current) g.current.visible = camera.position.y < y + h - 0.3;
  });
  const [[x1, z1], , [x2, z2]] = room;
  const [w, d] = [x2 - x1, z2 - z1];
  const glass = c === "glass";
  const [nx, nz] = [Math.max(1, Math.round(w / 17)), Math.max(1, Math.round(d / 17))];
  return (
    <group ref={g} position={[(x1 + x2) / 2, y + h, (z1 + z2) / 2]} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={glass ? picture(glassRoofTexture(), Math.round(w / 5), Math.round(d / 5)) : toon(c)}><planeGeometry args={[w, d]} /></mesh>
        {!glass && Array.from({ length: nx * nz }, (_, i) => {
          const at: Vec3 = [((i % nx) + 0.5) * (w / nx) - w / 2, 0, (Math.floor(i / nx) + 0.5) * (d / nz) - d / 2];
          return (
            <group key={i} position={at}>
              <mesh position={[0, -0.06, 0]} material={toon(CREAM)}><cylinderGeometry args={[1.5, 1.7, 0.12, 30]} /></mesh>
              <Chandelier at={[0, -2, 0]} r={1.3} />
            </group>
          );
        })}
      </Static>
    </group>
  );
}

/**
 * A room, all the way round. Each side takes what's fitted there; windows (or
 * pictures, on an inside wall) and lamps fill in the rest. `null` for a side with no wall.
 */
export function Room({ room, look, from, inner = "", sides = {}, bare = "", y = G, children }: {
  room: Vec2[];
  look: Decor;
  from?: Vec2;
  /** The sides with another room beyond, so no windows. */
  inner?: string;
  sides?: Partial<Record<Edge, Fitting[] | null>>;
  /** The sides that have only what's given. */
  bare?: string;
  /** The height of its floor. */
  y?: number;
  /** What's stood against the north wall, or hung on it. */
  children?: ReactNode;
}) {
  const [[x1, z1], , [x2, z2]] = room;
  const h = look.h ?? CEILING;
  const ends: Record<Edge, [Vec2, Vec2, number, number]> = { n: [[x1, z1], [x2, z1], x1, x2], e: [[x2, z1], [x2, z2], z1, z2], s: [[x2, z2], [x1, z2], x1, x2], w: [[x1, z2], [x1, z1], z1, z2] };
  return (
    <>
      {(Object.keys(ends) as Edge[]).map((k) => {
        const own = sides[k];
        if (own === null) return null;
        const [a, b, lo, hi] = ends[k];
        return <Wall key={k} a={a} b={b} look={look} h={h} y={y} from={from} fittings={bare.includes(k) ? own ?? [] : furnish(lo, hi, own ?? [], !inner.includes(k))} />;
      })}
      {look.ceiling !== null && <Ceiling room={room} h={h} y={y} c={look.ceiling ?? "#fbeed6"} />}
      {children && <OnNorth z={z1}>{children}</OnNorth>}
    </>
  );
}
