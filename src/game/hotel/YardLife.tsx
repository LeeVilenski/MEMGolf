"use client";

// What's going on in the yard while you putt: the cat doing its rounds along
// the wall, pigeons after the crumbs, bunting, and a flower cart. All of it goes
// by the physics clock, and none of it's anywhere a ball can get to.
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CatOnFeet } from "../beasts/Cat";
import { GROUND_Y as G } from "../constants";
import { YARD } from "../holes/hotel/plan";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { hotelLive } from "./fx";

const BRASS = "#e2b355";
const FLAGS = ["#ff7a6b", "#ffd25a", "#6fc3f0", "#fff3d6", "#8ecb5a"];

/** A string of flags from a to b, hanging down a bit in the middle. */
function Bunting({ a, b, sag = 1 }: { a: Vec3; b: Vec3; sag?: number }) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.round(l / 1.1);
  const turn = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  const at = (u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * sag, a[2] + (b[2] - a[2]) * u];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const [x, y, z] = at((i + 0.5) / n);
        const tilt = Math.atan2(at((i + 1) / n)[1] - at(i / n)[1], l / n);
        return (
          <group key={i} position={[x, y, z]} rotation={[0, turn, tilt]}>
            <Bit at={[0, 0, 0]} size={[l / n + 0.06, 0.04, 0.04]} c="#fff3d6" />
            {/* (A flag: a flat three-sided cone, point down.) */}
            <group position={[0, -0.3, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.12]}>
              <Tube at={[0, 0, 0]} r={0.02} r2={0.32} h={0.56} c={FLAGS[i % FLAGS.length]} n={4} />
            </group>
          </group>
        );
      })}
    </>
  );
}

const BLOOMS = ["#ff7a6b", "#ffd25a", "#f29ac0", "#ffffff", "#c98be0"];
function FlowerCart({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Bit at={[0, 0.72, 0]} size={[2.3, 0.3, 1.3]} c="#2f8f86" />
      <Bit at={[0, 0.9, 0]} size={[2.42, 0.08, 1.42]} c={BRASS} />
      {[-0.68, 0.68].map((z) => (
        <group key={z}>
          <Tube at={[-0.35, 0.5, z]} r={0.5} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#b4342a" n={22} />
          <Tube at={[-0.35, 0.5, z * 1.04]} r={0.16} h={0.12} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={12} />
          <Bit at={[1.5, 0.78, z * 0.7]} size={[0.9, 0.08, 0.08]} c="#a5642f" />
        </group>
      ))}
      <Bit at={[0.95, 0.35, 0]} size={[0.1, 0.7, 0.9]} c="#a5642f" />
      {[-0.75, 0, 0.75].flatMap((x, i) => [-0.33, 0.33].map((z, j) => (
        <group key={`${x}${z}`} position={[x, 0.94, z]}>
          <Tube at={[0, 0.17, 0]} r={0.24} r2={0.19} h={0.34} c={j ? "#c3ced9" : "#d8775a"} n={14} />
          <Blob at={[0, 0.44, 0]} r={0.27} c="#5fae5a" />
          {[0, 1, 2, 3, 4].map((k) => <Blob key={k} at={[Math.cos(k * 1.26) * 0.2, 0.58 + (k % 2) * 0.1, Math.sin(k * 1.26) * 0.2]} r={0.115} c={BLOOMS[(i * 2 + j) % BLOOMS.length]} />)}
        </group>
      )))}
    </group>
  );
}

/** Where each pigeon's pecking about, and which way it faces. (Clear of where the van goes.) */
const PIGEONS: [x: number, z: number, turn: number][] = [[9.2, 13.1, 0.6], [10.6, 12.7, -1.2], [14.6, 13.2, 2.2], [15.4, 7.5, 0.2], [9.4, 7.3, -2.4]];
function Pigeon({ x, z, turn, i, period }: { x: number; z: number; turn: number; i: number; period: number }) {
  const bird = useRef<THREE.Group>(null);
  const wings = useRef<THREE.Group>(null);
  useFrame(() => {
    const b = bird.current;
    if (!b) return;
    const t = gameRefs.physTime;
    // Up in the air when the shutter goes, one after another; pecking the rest of the time.
    const s = ((((t - i * 0.07) % period) + period) % period) / 0.9;
    const up = s < 1 ? Math.sin(Math.PI * s) : 0;
    const k = t * 0.8 + i * 1.7;
    b.position.y = G + up * (0.9 + (i % 3) * 0.3);
    b.rotation.y = turn + Math.floor(k) * 1.9 * (i % 2 ? 1 : -1);
    b.rotation.x = up ? -0.3 * up : Math.max(0, Math.sin((k % 1) * Math.PI * 6)) * ((k % 1) < 0.5 ? 0.6 : 0);
    if (wings.current) wings.current.scale.set(up ? 1 : 0.35, 1, 1);
    if (wings.current) wings.current.rotation.x = up ? Math.sin(t * 48) * 0.5 : 0;
  });
  return (
    <group ref={bird} position={[x, G, z]} scale={0.95}>
      <Static>
        <Blob at={[0, 0.32, 0]} r={0.24} scale={[0.85, 0.85, 1.35]} c="#8f9bb0" />
        <Bit at={[0, 0.34, -0.4]} size={[0.2, 0.05, 0.3]} c="#5a6680" />
        <Blob at={[0, 0.48, 0.24]} r={0.14} c="#4f9c8c" />
        <Blob at={[0, 0.61, 0.3]} r={0.125} c="#7886a0" />
        <Bit at={[0, 0.59, 0.45]} size={[0.05, 0.05, 0.12]} c="#ffb43a" />
        {[-0.1, 0.1].map((s) => <Blob key={s} at={[s, 0.64, 0.35]} r={0.028} c="#1c2030" />)}
        {[-0.09, 0.09].map((s) => <Bit key={s} at={[s, 0.07, 0.04]} size={[0.04, 0.16, 0.1]} c="#ff7a5a" />)}
      </Static>
      <group ref={wings} position={[0, 0.4, 0]}>
        <Static>{[-1, 1].map((s) => <Blob key={s} at={[s * 0.34, 0, -0.04]} r={0.28} scale={[1, 0.16, 0.8]} c="#b9c3d4" />)}</Static>
      </group>
    </group>
  );
}

/** Up and down the west wall, all morning. (Unless somebody's put a saucer out: see mess.ts.) */
const BEAT = { from: 3, to: 24, pace: 1.5, sit: 4 };
function WallCat() {
  const cat = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!cat.current) return;
    const t = gameRefs.physTime;
    const long = BEAT.to - BEAT.from;
    const walk = long / BEAT.pace;
    const lap = t % (2 * (walk + BEAT.sit));
    const back = lap > walk + BEAT.sit;
    const s = back ? lap - walk - BEAT.sit : lap;
    const going = s < walk;
    const u = Math.min(1, s / walk);
    // It turns round while it's stopped.
    const spin = going ? 0 : THREE.MathUtils.smoothstep(s - walk, BEAT.sit - 1.2, BEAT.sit);
    cat.current.visible = !hotelLive.jinxed;
    cat.current.position.z = back ? BEAT.to - u * long : BEAT.from + u * long;
    cat.current.rotation.y = (back ? Math.PI : 0) + spin * Math.PI;
    legs.current.forEach((l, i) => l && (l.rotation.x = going ? Math.sin(t * 7 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 : 0));
    if (tail.current) tail.current.rotation.set(0.5, 0, Math.sin(t * 1.8) * 0.4);
    // It stops to see how you're getting on.
    if (head.current) head.current.rotation.y = going ? 0 : (back ? -1 : 1) * 1.1 * (1 - spin);
  });
  return (
    <group ref={cat} position={[YARD[0][0], G + 1.09, BEAT.from]} scale={0.55}>
      <CatOnFeet fur="#e8913a" legs={(i, g) => void (legs.current[i] = g)} tail={tail} head={head} />
    </group>
  );
}

export function YardLife({ period }: { period: number }) {
  const [W] = YARD[0];
  const [E] = YARD[1];
  return (
    <>
      <Static>
        {/* Bunting for the season, from the hotel to a couple of posts. */}
        {[W + 0.6, E - 0.8].map((x) => (
          <group key={x} position={[x, G, 23]}>
            <Tube at={[0, 3.4, 0]} r={0.11} h={6.8} c="#2f8f86" />
            <Blob at={[0, 6.9, 0]} r={0.2} c={BRASS} />
          </group>
        ))}
        <Bunting a={[W + 0.6, 6.5, 23]} b={[5, 7.4, -6.8]} sag={1.3} />
        <Bunting a={[E - 0.8, 6.5, 23]} b={[14, 7.4, -6.8]} sag={1.3} />
        <Bunting a={[5, 7.4, -6.8]} b={[14, 7.4, -6.8]} sag={0.7} />
        <FlowerCart at={[2.5, G, 10.2]} turn={0.5} />
        {/* Tubs either side of the tradesmen's door. */}
        {[1.1, 4.9].map((x, i) => (
          <group key={x} position={[x, G, -6]}>
            <Tube at={[0, 0.32, 0]} r={0.46} r2={0.36} h={0.64} c="#d8775a" n={16} />
            <Blob at={[0, 0.82, 0]} r={0.48} c="#5fae5a" />
            {[0, 1, 2, 3, 4, 5].map((k) => <Blob key={k} at={[Math.cos(k * 1.05) * 0.34, 1 + (k % 2) * 0.16, Math.sin(k * 1.05) * 0.34]} r={0.13} c={BLOOMS[i ? 1 : 2]} />)}
          </group>
        ))}
      </Static>
      {PIGEONS.map(([x, z, turn], i) => <Pigeon key={i} x={x} z={z} turn={turn} i={i} period={period} />)}
      <WallCat />
    </>
  );
}
