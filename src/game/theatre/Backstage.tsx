"use client";

// The set pieces through the stage door and under the stage (holes 10 to 13). Everything that moves
// here goes by the same clocks as the ball rules do (theatre/clock.ts and late.ts).
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BridgesPiece, FarcePiece, RailsPiece, TrapsPiece } from "../holes/theatreTypes";
import type { Vec3 } from "../holes/types";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { play, watching } from "../online/role";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { useGame } from "../store";
import { Static } from "../Static";
import { butlerAt, doorAt, trapsAt } from "./clock";
import { MESSY, sinceKnocked, theatreFx } from "./fx";
import { lockedPair, realBridge } from "./late";
import { Person } from "./People";
import { boardTexture } from "./textures";

export const GOLD = "#e6b450";
export const now = () => gameRefs.physTime;
export const still = { noCam: true, noFade: true };
const clamp = THREE.MathUtils.clamp;
const ramp = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);

/** A rod from a to b. */
export function Rod({ a, b, r, c, n = 8 }: { a: Vec3; b: Vec3; r: number; c: string | THREE.Material; n?: number }) {
  const { at, q, l } = useMemo(() => {
    const [p, s] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const d = s.clone().sub(p);
    const l = d.length();
    return { at: p.add(s).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), l };
  }, [a, b]);
  return <mesh position={at} quaternion={q} material={typeof c === "string" ? toon(c) : c} castShadow><cylinderGeometry args={[r, r, l, n]} /></mesh>;
}

/** See-through light, or shade. */
export const veil = (color: string, opacity: number, add = true) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });

/** Said once each time something comes round, if there's somebody playing the hole to hear it. */
export function useChange(what: () => number, go: () => void) {
  const showcase = useContext(ShowcaseContext);
  const last = useRef<number | null>(null);
  useFrame(() => {
    const n = what();
    if (last.current !== null && n !== last.current && !showcase) go();
    last.current = n;
  });
}

/** Once, as a hole's set up. (Online it's done by whoever's running the game, and copied to everybody else.) */
export function useDeal(deal: () => void) {
  const showcase = useContext(ShowcaseContext);
  useEffect(() => {
    if (!showcase && !watching(useGame.getState())) deal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// ------------------------------------------------------------------ 10: the butler

let starry: THREE.ExtrudeGeometry | null = null;
const star = () => {
  if (starry) return starry;
  const pts = Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)).multiplyScalar(i % 2 ? 0.12 : 0.27));
  starry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.08, bevelEnabled: false });
  return starry;
};
const DOORS = ["#c9546a", "#3f8f9c", "#e0a23c"];
/** One door in its frame, on a wall facing `faces` (1: south). They all open inwards, on the left. */
function Doorway({ p, row, i, z, faces }: { p: FarcePiece; row: "a" | "b" | "c"; i: number; z: number; faces: 1 | -1 }) {
  const leaf = useRef<THREE.Group>(null);
  const light = useRef<THREE.Mesh>(null);
  const bolt = useRef<THREE.Mesh>(null);
  const x = p.ways[i][row];
  const w = p.half * 2;
  useFrame(() => {
    const t = now();
    const locked = i === lockedPair(t);
    const k = locked ? 0 : doorAt(p, row, i, t);
    leaf.current!.rotation.y = -k * 1.9;
    light.current!.visible = k > 0.05;
    bolt.current!.visible = locked;
  });
  const h = 1.5;
  return (
    <group position={[x, p.y, z]} rotation={[0, faces > 0 ? 0 : Math.PI, 0]}>
      <Static>
        {[-1, 1].map((s) => <Bit key={s} at={[s * (p.half + 0.07), h / 2, 0]} size={[0.14, h + 0.1, 0.2]} c="#fff0d8" />)}
        <Bit at={[0, h + 0.1, 0]} size={[w + 0.36, 0.16, 0.24]} c="#fff0d8" />
        <mesh position={[0, h / 2, -0.03]} material={shining("#2a1420")}><planeGeometry args={[w, h]} /></mesh>
        {/* A star over it, in the colour of the door it goes with. */}
        <mesh position={[0, h + 0.36, 0]} geometry={star()} material={toon(DOORS[i])} castShadow />
      </Static>
      <mesh ref={light} position={[0, h / 2, -0.015]} material={shining("#ffdf94")}><planeGeometry args={[w, h]} /></mesh>
      <group ref={leaf} position={[-p.half, 0, 0.02]}>
        <Static>
          <Bit at={[p.half, h / 2, 0]} size={[w - 0.04, h - 0.03, 0.07]} c={DOORS[i]} />
          {[0.42, 1.06].map((y) => <Bit key={y} at={[p.half, y, 0.04]} size={[w - 0.44, 0.46, 0.03]} c="#fff0d8" />)}
          {[0.42, 1.06].map((y) => <Bit key={`i${y}`} at={[p.half, y, 0.05]} size={[w - 0.54, 0.36, 0.03]} c={DOORS[i]} />)}
          <Blob at={[w - 0.16, 0.74, 0.08]} r={0.06} c={GOLD} />
        </Static>
      </group>
      <mesh ref={bolt} position={[0, 0.76, 0.12]} material={toon("#23213a")}><boxGeometry args={[w + 0.3, 0.12, 0.06]} /></mesh>
    </group>
  );
}

/** What's behind the doors: a run of dressing rooms, with the lids off. */
function DressingRooms({ x1, x2, z1, z2, y }: { x1: number; x2: number; z1: number; z2: number; y: number }) {
  const n = Math.round((x2 - x1) / 3.8);
  const d = (x2 - x1) / n;
  const mid = (z1 + z2) / 2;
  const deep = z2 - z1;
  const h = 1.15;
  return (
    <Static>
      <Bit at={[(x1 + x2) / 2, y - 0.03, mid]} size={[x2 - x1, 0.06, deep - 0.3]} c="#8a5a6a" />
      {[z1 + 0.16, z2 - 0.16].map((z) => <Bit key={z} at={[(x1 + x2) / 2, y + h / 2, z]} size={[x2 - x1, h, 0.16]} c="#d9a3a0" />)}
      {[z1 + 0.16, z2 - 0.16].map((z) => <Bit key={`r${z}`} at={[(x1 + x2) / 2, y + h, z]} size={[x2 - x1, 0.09, 0.24]} c={GOLD} />)}
      {Array.from({ length: n + 1 }, (_, i) => <Bit key={i} at={[x1 + i * d, y + h / 2, mid]} size={[0.12, h, deep - 0.4]} c="#c98f94" />)}
      {Array.from({ length: n }, (_, i) => {
        const x = x1 + (i + 0.5) * d;
        return (
          <group key={i} position={[x, y, mid]}>
            {i % 3 === 0 ? (
              // A dressing table, with bulbs round the glass.
              <group position={[d / 2 - 0.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <Bit at={[0, 0.55, 0]} size={[1.2, 0.1, 0.5]} c="#fff0d8" />
                {[-0.5, 0.5].map((o) => <Bit key={o} at={[o, 0.27, 0]} size={[0.08, 0.5, 0.4]} c="#fff0d8" />)}
                <Bit at={[0, 1, -0.22]} size={[0.86, 0.72, 0.05]} c={shining("#cfe6f2")} />
                {[-0.48, 0.48].map((o) => [0.75, 1, 1.25].map((q) => <Blob key={`${o}${q}`} at={[o, q, -0.2]} r={0.055} c={shining("#fff0b8")} />))}
              </group>
            ) : i % 3 === 1 ? (
              // A chaise longue.
              <group>
                <Bit at={[0, 0.3, 0]} size={[1.7, 0.24, 0.7]} c="#6a4a9c" />
                <Tube at={[-0.8, 0.5, 0]} r={0.17} h={0.7} rot={[Math.PI / 2, 0, 0]} c="#7d5cb4" n={12} />
                {[-0.7, 0.7].map((o) => <Tube key={o} at={[o, 0.1, 0.2]} r={0.05} h={0.2} c={GOLD} n={6} />)}
              </group>
            ) : (
              // A screen, with somebody's stockings over it.
              <group>
                {[-0.55, 0, 0.55].map((o, k) => <Bit key={o} at={[o, 0.6, k % 2 ? 0.1 : -0.1]} size={[0.58, 1.2, 0.05]} rot={[0, k % 2 ? 0.35 : -0.35, 0]} c={k % 2 ? "#4f9a8c" : "#5cad9c"} />)}
                <Bit at={[-0.1, 1.06, 0.12]} size={[0.14, 0.4, 0.04]} c="#fff0d8" />
              </group>
            )}
          </group>
        );
      })}
    </Static>
  );
}

export function Farce({ piece: p }: { piece: FarcePiece }) {
  const man = useRef<THREE.Group>(null);
  const vicar = useRef<THREE.Group>(null);
  const [wx, ex] = useMemo(() => {
    const xs = p.ways.flatMap((w) => [w.a, w.b, w.c]);
    return [Math.min(...xs), Math.max(...xs)];
  }, [p]);
  useChange(() => {
    const b = butlerAt(p, now());
    return b.t > p.first ? 1 : 0;
  }, () => play("creak", 0.4));
  useFrame(() => {
    const t = now();
    const b = butlerAt(p, t);
    const w = p.ways[b.way];
    const s = b.t;
    // Along the first corridor to his door (and there he stops, and straightens his tie); in, out, across, and through.
    const near = p.lower[0] + 0.75;
    const start = ex - 2.6;
    const g = man.current!;
    const stop = p.first - 1.5;
    let [x, z, turn] = [w.a, near, Math.PI];
    if (s < stop) {
      x = start + (w.a - start) * clamp(s / stop, 0, 1);
      turn = w.a < start ? -Math.PI / 2 : Math.PI / 2;
    } else if (s < p.first + 0.7) z = near + (p.lower[1] - 0.2 - near) * ramp(s, p.first + 0.1, p.first + 0.7);
    if (s >= p.first + 0.45) {
      const k = ramp(s, p.first + 0.45, p.second - 0.3);
      x = w.b + (w.c - w.b) * k;
      z = p.lower[1] - 0.6 + (p.upper[0] + 0.7 - p.lower[1] + 0.6) * k;
      if (k < 0.96) turn = Math.atan2(w.c - w.b, p.upper[0] - p.lower[1]);
      if (s > p.second) z = p.upper[0] + 0.7 + (p.upper[1] - 0.7 - p.upper[0] - 0.7) * ramp(s, p.second + 0.1, p.second + 0.8);
    }
    g.visible = s < p.second + 0.9;
    g.position.set(x, p.y + Math.abs(Math.sin(s * 9)) * (s < stop || (s > p.first && s < p.second - 0.3) ? 0.05 : 0), z);
    g.rotation.y = turn;
    const v = p.ways[b.wrong];
    const out = Math.min(ramp(s, p.vicar, p.vicar + 0.3), 1 - ramp(s, p.vicar + 0.8, p.vicar + 1.1));
    vicar.current!.visible = out > 0.02;
    vicar.current!.position.set(v.a, p.y, p.lower[0] - 0.7 + out * 1.1);
  });
  return (
    <>
      <DressingRooms x1={wx - 6} x2={ex - 0.2 + (p.ways[0].c - ex)} z1={p.lower[1]} z2={p.lower[0]} y={p.y} />
      <DressingRooms x1={wx - 2.5} x2={ex + 4.8} z1={p.upper[1]} z2={p.upper[0]} y={p.y} />
      {p.ways.map((_, i) => (
        <group key={i}>
          <Doorway p={p} row="a" i={i} z={p.lower[0] + 0.22} faces={1} />
          <Doorway p={p} row="b" i={i} z={p.lower[1] - 0.22} faces={-1} />
          <Doorway p={p} row="c" i={i} z={p.upper[0] + 0.22} faces={1} />
          <Doorway p={p} row="c" i={i} z={p.upper[1] - 0.22} faces={-1} />
        </group>
      ))}
      <group ref={man}>
        <Static>
          <Person coat="#1f1d33" tie hair="#cfcad6" reach={0.75} />
          {/* The silver tray, held out in front. */}
          <Tube at={[0, 1.02, 0.55]} r={0.3} h={0.03} c="#dfe4ee" n={20} />
          <mesh position={[0, 1.04, 0.55]} material={toon("#c4cbdb")} castShadow><sphereGeometry args={[0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <Blob at={[0, 1.28, 0.55]} r={0.04} c={GOLD} />
        </Static>
      </group>
      <group ref={vicar}>
        <Static>
          <Person coat="#23213a" dress hair="#8a4a22" hat="bowler" />
          <Bit at={[0, 1.18, 0.15]} size={[0.16, 0.06, 0.05]} c="#ffffff" />
        </Static>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ 11: the clothes rails

const FROCKS = ["#d14b8a", "#3f8fb8", "#e2b04a", "#6a4a9c", "#c9424e", "#4f9a6a", "#fff0d8"];
export function Rails({ piece: p }: { piece: RailsPiece }) {
  const sides = useMemo(() => [-1, 1].map((s) => p.way.map(([x, y, z]) => [x + (s * p.gap) / 2, y + 0.06, z] as Vec3)), [p]);
  const [a] = p.way;
  return (
    <Static>
      {sides.map((q, s) => (
        <group key={s}>
          {q.slice(1).map((b, i) => <Rod key={i} a={q[i]} b={b} r={0.035} c={GOLD} />)}
          {q.map((b, i) => <Blob key={i} at={b} r={0.055} c="#fbe08c" />)}
        </group>
      ))}
      {/* The ironing board it starts from. */}
      <Bit at={[a[0], a[1] + 0.02, a[2] + 0.3]} size={[1.1, 0.05, 1]} c="#efe4d2" />
      <Bit at={[a[0], a[1] + 0.03, a[2] + 0.3]} size={[0.9, 0.05, 0.86]} c="#7fb4c4" />
      {/* Hangers and frocks, along the outside of them, over the drop. */}
      {p.way.slice(1).flatMap((b, i) => {
        const c = p.way[i];
        const l = Math.hypot(b[0] - c[0], b[2] - c[2]);
        return Array.from({ length: Math.floor(l / 0.62) }, (_, k) => {
          const u = (k + 0.5) / Math.floor(l / 0.62);
          const s = k % 2 ? 1 : -1;
          const at: Vec3 = [c[0] + (b[0] - c[0]) * u + s * (p.gap / 2 + 0.01), c[1] - 0.02, c[2] + (b[2] - c[2]) * u];
          return (
            <group key={`${i}${k}`} position={at}>
              <Tube at={[0, -0.05, 0]} r={0.012} h={0.14} c="#23213a" n={5} />
              <Tube at={[0, -0.42, 0]} r={0.1} r2={k % 3 ? 0.3 : 0.18} h={0.68} c={FROCKS[(k * 3 + i) % 7]} n={9} />
              <Blob at={[0, -0.12, 0]} r={0.15} c={FROCKS[(k * 3 + i) % 7]} scale={[0.6, 0.5, 1.2]} />
            </group>
          );
        });
      })}
    </Static>
  );
}

// ------------------------------------------------------------------ 12: the painted bridges

/** Boards seen from above, painted on canvas: the paint's all there, but nothing's holding it up. */
export function Bridges({ piece: p }: { piece: BridgesPiece }) {
  const lamp = useRef<THREE.Group>(null);
  const shades = useRef<(THREE.Mesh | null)[]>([]);
  const spilt = useRef<THREE.Group>(null);
  const torn = useRef<THREE.Mesh>(null);
  const below = p.ways[0].from[1];
  // Which of them the carpenter's built, this time.
  useDeal(() => void (theatreFx.deal = Math.floor(Math.random() * p.ways.length)));
  const shade = useMemo(() => veil("#1a1230", 0.42, false), []);
  const shape = useMemo(() => p.ways.map(({ from, to }) => {
    const g = new THREE.BufferGeometry();
    const w = (p.width / 2) * Math.hypot(1, (to[0] - from[0]) / (to[2] - from[2]));
    g.setAttribute("position", new THREE.Float32BufferAttribute([from[0] - w, 0, from[2], from[0] + w, 0, from[2], to[0] + w, 0, to[2], to[0] - w, 0, to[2]], 3));
    const l = Math.hypot(to[0] - from[0], to[2] - from[2]) / 2.8;
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, l, 0, l], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  }), [p]);
  const boards = useMemo(() => new THREE.MeshToonMaterial({ map: bridgeTexture(), gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  useFrame(() => {
    const t = now();
    const swing = Math.sin(t * 1.5);
    lamp.current!.rotation.z = swing * 0.32;
    // Every bridge has a shadow painted under it. Only one of them moves.
    const real = realBridge(p.ways.length);
    shades.current.forEach((m, i) => m && m.position.set(0.55 + (i === real ? swing * 0.75 : 0), below - 0.92, 0.25));
    const s = sinceKnocked("spilt", t);
    spilt.current!.visible = s >= 0 && s < MESSY;
    spilt.current!.scale.x = Math.min(1, s / 0.8) || 0.01;
    const hole = theatreFx.event === "torn" && t - theatreFx.at < 6;
    torn.current!.visible = hole;
    if (hole) torn.current!.position.set(theatreFx.from[0], below + 0.02, theatreFx.from[2] - 0.2);
  });
  const [x1, z1, x2, z2] = p.spill;
  return (
    <>
      {shape.map((g, i) => (
        <group key={i}>
          <mesh ref={(e) => void (shades.current[i] = e)} geometry={g} material={shade} userData={still} renderOrder={1} />
          <mesh geometry={g} material={boards} position={[0, below + 0.004, 0]} receiveShadow userData={still} />
        </group>
      ))}
      <mesh ref={torn} rotation={[-Math.PI / 2, 0, 0.4]} material={shining("#140c18")} visible={false}><circleGeometry args={[0.34, 7]} /></mesh>
      <group ref={lamp} position={[p.lamp[0], p.lamp[1] + 5, p.lamp[2]]}>
        <Static>
          <group userData={still}>
            <Tube at={[0, -2.5, 0]} r={0.02} h={5} c="#23213a" n={5} />
            <Tube at={[0, -5, 0]} r={0.1} r2={0.7} h={0.45} c="#2f6d74" n={20} />
            <Blob at={[0, -5.24, 0]} r={0.2} c={shining("#fff0b8")} />
          </group>
        </Static>
        <Halo at={[0, -5.3, 0]} size={4.5} strength={0.5} />
      </group>
      <group ref={spilt} position={[x1, below, 0]} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x2 - x1) / 2, 0.02, (z1 + z2) / 2]} material={toon("#c02f40")} userData={still}><planeGeometry args={[x2 - x1, z2 - z1 - 0.5]} /></mesh>
        {[0.4, 1.5, 2.6, 3.7, 4.6].map((x, i) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.021, i % 2 ? z1 + 0.35 : z2 - 0.35]} material={toon("#c02f40")} userData={still}><circleGeometry args={[0.45, 14]} /></mesh>)}
      </group>
    </>
  );
}
let bt: THREE.CanvasTexture | null = null;
const bridgeTexture = () => {
  if (bt) return bt;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ["#c08a52", "#b27c46", "#cb965e"][i % 3];
    g.fillRect(0, i * 32, 128, 30);
    g.fillStyle = "#5d3a20";
    g.fillRect(0, i * 32 + 30, 128, 2);
    g.fillStyle = "#3a2418";
    for (const x of [16, 110]) g.fillRect(x, i * 32 + 13, 4, 4);
  }
  g.fillStyle = "#8a5a30";
  g.fillRect(0, 0, 9, 256);
  g.fillRect(119, 0, 9, 256);
  bt = new THREE.CanvasTexture(c);
  bt.colorSpace = THREE.SRGBColorSpace;
  bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  return bt;
};

// ------------------------------------------------------------------ 13: the star traps

/** Six flaps that meet in a point, and spring up as something comes through. */
function Trap({ p, i }: { p: TrapsPiece; i: number }) {
  const lift = useRef<THREE.Group>(null);
  const lamps = useRef<(THREE.Mesh | null)[]>([]);
  const glow = useRef<THREE.Group>(null);
  const [x, y, z] = p.at[i];
  useFrame(() => {
    const t = now();
    const s = trapsAt(p, t);
    const all = sinceKnocked("levered", t);
    const up = Math.max(s.last === i ? 1 - ramp(s.since, 0.25, 0.9) : 0, all >= 0 && all < 0.8 ? 1 - all / 0.8 : 0);
    lift.current!.position.y = up * 1.9;
    const red = s.next === i && s.red;
    const green = s.last === i && s.since < 0.6;
    lamps.current[0]!.visible = red && (s.left > 1 || Math.sin(t * 24) > 0);
    lamps.current[1]!.visible = green;
    glow.current!.visible = red;
  });
  const [w, d] = p.half;
  // (The frame fills the back of the bay, however small the trap in it is.)
  const [W, D] = [1.23, 1.05];
  return (
    <group position={[x, y, z]}>
      <Static>
        {/* The posts it runs up, and the counterweights either side. */}
        {[-1, 1].map((s) => <Bit key={s} at={[s * (W + 0.09), 1.5, -D - 0.02]} size={[0.14, 3, 0.14]} c="#7a4a26" />)}
        {[-1, 1].map((s) => <Tube key={s} at={[s * (W - 0.1), 1.2, -D - 0.12]} r={0.13} h={0.7} c="#4a4458" n={12} />)}
        <Bit at={[0, 3, -D - 0.02]} size={[2 * W + 0.4, 0.16, 0.2]} c="#7a4a26" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
          const a = (k * Math.PI) / 4;
          return <Bit key={k} at={[Math.cos(a) * 0.62, 0.012, Math.sin(a) * 0.62]} size={[0.5, 0.014, 0.05]} rot={[0, -a, 0]} c={GOLD} />;
        })}
        <Tube at={[-0.24, 3.4, -D]} r={0.17} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#3a1620" n={14} />
        <Tube at={[0.24, 3.4, -D]} r={0.17} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#16301e" n={14} />
      </Static>
      {[["#ff5a4a", -0.24], ["#6af08a", 0.24]].map(([c, o], k) => (
        <mesh key={k} ref={(e) => void (lamps.current[k] = e)} position={[o as number, 3.4, -D + 0.07]} material={shining(c as string)}><circleGeometry args={[0.15, 16]} /></mesh>
      ))}
      <group ref={glow}><LightPool at={[0, 0.02, 0]} size={3.2} colour="#ff5a4a" strength={0.5} /></group>
      <group ref={lift}>
        <Bit at={[0, -0.02, 0]} size={[2 * w - 0.05, 0.04, 2 * d - 0.05]} c="#a87a3c" />
        <Bit at={[0, -1, 0]} size={[0.3, 1.94, 0.3]} c="#5d3a20" />
      </group>
    </group>
  );
}
export function Traps({ piece: p }: { piece: TrapsPiece }) {
  useChange(() => Math.floor(now() / p.every), () => play("wood", 0.5));
  const [x, y, z] = p.board;
  return (
    <>
      {p.at.map((_, i) => <Trap key={i} p={p} i={i} />)}
      <Static>
        <mesh position={[x, y + 0.6, z]} material={toonMap(boardTexture(["STAND BY ON RED", "UP ON GREEN"], "#1f1d33", "#ffe39a", 512, 160))} userData={still}><planeGeometry args={[3.6, 1.1]} /></mesh>
      </Static>
    </>
  );
}
