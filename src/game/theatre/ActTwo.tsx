"use client";

// The set pieces of act two and the finale (holes 14 to 18), on the stage and up above it. Everything that
// moves here goes by the same clocks as the ball rules do (theatre/clock.ts and late.ts).
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BackstagePiece, ChariotsPiece, FinalePiece, LimelightPiece, ThunderPiece, TipplankPiece, TrapezePiece } from "../holes/theatreTypes";
import type { Vec3 } from "../holes/types";
import { Halo, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon } from "../materials";
import { play } from "../online/role";
import { Static } from "../Static";
import { Bridges, Farce, GOLD, Rails, Rod, Traps, now, still, useChange, useDeal, veil } from "./Backstage";
import { cannonballAt, chariotAt, downRun, flyerAt, outriderAt, spotAt } from "./clock";
import { sinceCarried, theatreFx } from "./fx";
import { TAKES, beltSpeed, curve, lampAt, pointsFor } from "./late";
import { HorseLeg, HorseNeck, HorseTail, HorseTrunk } from "../beasts/Horse";
import { FarOff, Head, Lump } from "../people/Folk";
import { Person } from "./People";

// ------------------------------------------------------------------ 14: the chariots

/** A horse at the gallop, facing north (-z). Its nose is about 1.3 in front. */
function Horse({ at, c, seed }: { at: Vec3; c: string; seed: number }) {
  const legs = useRef<(THREE.Group | null)[]>([]);
  const body = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = now() * 11 + seed;
    body.current!.position.y = Math.abs(Math.sin(t / 2)) * 0.1;
    legs.current.forEach((l, i) => l && (l.rotation.x = Math.sin(t + (i < 2 ? 0 : 2.2) + (i % 2) * 0.5) * 0.75));
  });
  return (
    <group position={at}>
      <group ref={body}>
        <Static>
          <group rotation={[0, Math.PI, 0]} scale={0.76}>
            <HorseTrunk colour={c} />
            <group position={[0, 1.4, 0.62]} rotation={[0.85, 0, 0]}>
              <HorseNeck colour={c} mane="#2b1a14" bridle="#c9243c" ears={0.3} />
              {[0, 1, 2].map((i) => <Lump key={i} at={[0, 1.05 + i * 0.1, -0.08 - i * 0.05]} s={[0.05 + i * 0.012, 0.1, 0.05 + i * 0.012]} c="#c9243c" />)}
            </group>
            <group position={[0, 1.42, -0.8]} rotation={[0.9, 0, 0]}><HorseTail mane="#2b1a14" /></group>
            {[0.36, -0.3].map((z) => <mesh key={z} position={[0, z > 0 ? 1.2 : 1.28, z]} scale={[z > 0 ? 0.82 : 0.86, 1, 1]} material={toon("#c9243c")}><torusGeometry args={[z > 0 ? 0.335 : 0.3, 0.035, 6, 22]} /></mesh>)}
          </group>
        </Static>
        {([[0.13, -0.38], [-0.13, -0.38], [0.13, 0.4], [-0.13, 0.4]] as const).map(([x, z], i) => (
          <group key={i} ref={(e) => void (legs.current[i] = e)} position={[x, 0.76, z]}>
            <Static><group rotation={[0, Math.PI, 0]} scale={0.76}><HorseLeg colour={c} hind={i > 1} /></group></Static>
          </group>
        ))}
      </group>
    </group>
  );
}
/** One of them, with the back of it at the origin. */
function Chariot({ c, robe, seed, best }: { c: string; robe: string; seed: number; best?: boolean }) {
  const wheels = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => wheels.current.forEach((w) => w && (w.rotation.x = -now() * 9)));
  return (
    <group>
      <Static>
        {/* The tailboard's where a ball gets on. */}
        <Bit at={[0, 0.3, -0.45]} size={[1.3, 0.1, 1]} c="#8a5a34" />
        {best && <Bit at={[0, 0.17, 0.04]} size={[0.66, 0.05, 0.5]} rot={[0.42, 0, 0]} c="#fff0b8" />}
        {best && <Bit at={[0, 0.36, -0.06]} size={[0.66, 0.03, 0.2]} c="#fff0b8" />}
        <mesh position={[0, 0.72, -0.72]} material={toon(c)} castShadow><cylinderGeometry args={[0.68, 0.56, 0.8, 20, 1, true, Math.PI / 2, Math.PI]} /></mesh>
        <mesh position={[0, 0.72, -0.72]} material={shining("#5a2a20")}><cylinderGeometry args={[0.66, 0.54, 0.78, 20, 1, true, Math.PI / 2, Math.PI]} /></mesh>
        <mesh position={[0, 1.12, -0.72]} rotation={[Math.PI / 2, 0, 0]} material={toon(GOLD)}><torusGeometry args={[0.68, 0.045, 8, 24, Math.PI]} /></mesh>
        <mesh position={[0, 1.12, -0.72]} rotation={[-Math.PI / 2, 0, 0]} material={toon(GOLD)}><torusGeometry args={[0.68, 0.045, 8, 24, Math.PI]} /></mesh>
        <Tube at={[0, 0.74, -1.4]} r={0.2} h={0.05} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={8} />
        <Bit at={[0, 0.42, -2.1]} size={[0.08, 0.08, 1.6]} c="#8a5a34" />
        <group position={[0, 0.34, -0.72]} rotation={[0, Math.PI, 0]}>
          <Person coat={robe} dress hair="#4a2c20" reach={0.7} />
          <Tube at={[0, 1.52, 0]} r={0.18} h={0.05} c="#6aa84a" n={12} />
        </group>
      </Static>
      {[-1, 1].map((s, i) => (
        <group key={s} ref={(e) => void (wheels.current[i] = e)} position={[s * 0.72, 0.4, -0.5]}>
          <Static>
            <mesh rotation={[0, Math.PI / 2, 0]} material={toon(GOLD)} castShadow><torusGeometry args={[0.38, 0.05, 8, 24]} /></mesh>
            {[0, 1, 2].map((k) => <Bit key={k} at={[0, 0, 0]} size={[0.04, 0.72, 0.06]} rot={[(k * Math.PI) / 3, 0, 0]} c="#fff0d8" />)}
            <Tube at={[0, 0, 0]} r={0.09} h={0.12} rot={[0, 0, Math.PI / 2]} c="#c9243c" n={10} />
          </Static>
        </group>
      ))}
      {[-0.4, 0.4].map((x, i) => <Horse key={x} at={[x, 0, -3.2]} c={best ? "#f2ece2" : i ? "#7a4a2c" : "#8d5a38"} seed={seed + i * 1.3} />)}
    </group>
  );
}
function Chariots({ piece: p }: { piece: ChariotsPiece }) {
  const cars = useRef<(THREE.Group | null)[]>([]);
  const slats = useRef<THREE.InstancedMesh>(null);
  const far = useRef(0);
  const last = useRef(0);
  const q = p.belt;
  const n = Math.floor((q.z2 - q.z1) / 1);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useChange(() => (chariotAt(p, now()).waiting ? 1 : 0), () => play("whirr", 0.35));
  useFrame(() => {
    const t = now();
    const c = chariotAt(p, t);
    cars.current[0]!.position.set(p.middle.x, q.y, c.z);
    p.sides.forEach(([x, z], i) => cars.current[i + 1]!.position.set(x, q.y, outriderAt(z, i, t)));
    far.current += Math.min(0.1, Math.max(0, t - last.current)) * beltSpeed(p, t);
    last.current = t;
    for (let i = 0; i < n; i++) slats.current!.setMatrixAt(i, m.makeTranslation((q.x1 + q.x2) / 2, q.y + 0.006, q.z1 + ((i + far.current) % n) * ((q.z2 - q.z1) / n)));
    slats.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={slats} args={[undefined, undefined, n]} material={toon("#5d3a28")} frustumCulled={false} userData={still}><boxGeometry args={[q.x2 - q.x1 - 0.4, 0.012, 0.16]} /></instancedMesh>
      <group ref={(e) => void (cars.current[0] = e)}><Chariot c="#f2c868" robe="#fff6ea" seed={0} best /></group>
      <group ref={(e) => void (cars.current[1] = e)}><Chariot c="#a8323c" robe="#c9243c" seed={2} /></group>
      <group ref={(e) => void (cars.current[2] = e)}><Chariot c="#2f6d9c" robe="#3f8fb8" seed={4} /></group>
      <Static>{[0.1, -0.1].map((o) => <Bit key={o} at={[(q.x1 + q.x2) / 2, q.y + 0.02, (o > 0 ? q.z2 : q.z1) + o]} size={[q.x2 - q.x1, 0.06, 0.24]} c={GOLD} />)}</Static>
    </>
  );
}

// ------------------------------------------------------------------ 15: the follow spot

/** One of the line, with a leg to kick with. (Facing south.) */
function Dancer({ at, i, k }: { at: Vec3; i: number; k: { current: { open: number; spot: number } } }) {
  const g = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = now();
    const beat = Math.floor(t * 2.4);
    const up = Math.abs(Math.sin(t * 2.4 * Math.PI)) * 1.5;
    legs.current.forEach((l, s) => l && (l.rotation.x = beat % 2 === s ? -up : 0));
    // They part either side of whoever it is.
    const d = at[0] - k.current.spot;
    const push = k.current.open * Math.max(0, 2.4 - Math.abs(d)) * (d < 0 ? -1 : 1);
    g.current!.position.set(at[0] + push * 0.8, at[1] + Math.abs(Math.sin(t * 2.4 * Math.PI)) * 0.06, at[2] - Math.abs(push) * 0.12);
  });
  const c = i % 2 ? "#f2c34e" : "#fff0d8";
  return (
    <group ref={g} position={at}>
      <Static>
        <Tube at={[0, 0.82, 0]} r={0.15} r2={0.27} h={0.24} c={c} n={12} />
        <Tube at={[0, 1.06, 0]} r={0.16} r2={0.13} h={0.34} c="#c9243c" n={12} />
        <Tube at={[0, 1.26, 0]} r={0.05} h={0.12} c={["#f0b48c", "#8a5a3c", "#d99a70"][i % 3]} n={10} />
        <group position={[0, 1.42, 0.01]} scale={0.17}><FarOff value><Head skin={["#f0b48c", "#8a5a3c", "#d99a70"][i % 3]} hair={["#2b1a14", "#e2b36b", "#8a4a22"][i % 3]} style="bob" hat="top" mood="grin" /></FarOff></group>
        {[-1, 1].map((s) => <Tube key={s} at={[s * 0.3, 1.16, -0.03]} r={0.045} h={0.44} rot={[0, 0, s * 1.35]} c="#fff6ea" n={7} />)}
      </Static>
      {[-1, 1].map((s, j) => (
        <group key={s} ref={(e) => void (legs.current[j] = e)} position={[s * 0.09, 0.74, 0]}>
          <Static><Tube at={[0, -0.33, 0]} r={0.075} r2={0.05} h={0.66} c={["#f0b48c", "#8a5a3c", "#d99a70"][i % 3]} n={8} /><Blob at={[0, -0.68, 0.05]} r={0.075} c="#c9243c" scale={[0.9, 0.6, 1.5]} /></Static>
        </group>
      ))}
    </group>
  );
}
function Limelight({ piece: p }: { piece: LimelightPiece }) {
  const pool = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const mats = useMemo(() => ({ pool: veil("#ffd070", 0.55), beam: veil("#ffdc90", 0.12), rim: veil("#ffffff", 0.7) }), []);
  const k = useRef({ open: 0, spot: 0 });
  const y = p.way[0][1];
  const lamp = useMemo(() => new THREE.Vector3(p.way[0][0] - 4, y + 15, p.way[0][2] + 10), [p, y]);
  const line = useMemo(() => {
    const n = Math.floor((p.line.x2 - p.line.x1 - 0.6) / 0.92);
    return Array.from({ length: n }, (_, i) => [p.line.x1 + 0.3 + ((p.line.x2 - p.line.x1 - 0.6) * (i + 0.5)) / n, y, p.line.z] as Vec3);
  }, [p, y]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useChange(() => (spotAt(p, now()).t < 0 ? 1 : 0), () => play("tick", 0.8));
  useFrame((_, dt) => {
    const t = now();
    const s = spotAt(p, t);
    pool.current!.position.set(s.x, y + 0.03, s.z);
    // It twitches on the tee, just before it goes.
    pool.current!.scale.setScalar(s.t < 0 ? 1 + Math.sin(t * 16) * 0.05 : 1);
    v.set(s.x, y, s.z);
    beam.current!.position.copy(lamp).add(v).multiplyScalar(0.5);
    beam.current!.quaternion.setFromUnitVectors(UP, v.sub(lamp).negate().normalize());
    beam.current!.scale.set(1, lamp.distanceTo(beam.current!.position) * 2, 1);
    const near = Math.abs(s.z - p.line.z) < 2.6 && !s.home && s.t > 0;
    k.current.open += ((near ? 1 : 0) - k.current.open) * (1 - Math.exp(-dt * 9));
    if (near) k.current.spot = s.x;
  });
  return (
    <>
      <group>
        <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} material={mats.pool} userData={still} renderOrder={2}>
          <circleGeometry args={[p.radius, 40]} />
          <mesh material={mats.rim} userData={still} renderOrder={2}><ringGeometry args={[p.radius - 0.07, p.radius, 48]} /></mesh>
        </mesh>
        <mesh ref={beam} material={mats.beam} userData={still}><cylinderGeometry args={[0.2, p.radius, 1, 28, 1, true]} /></mesh>
      </group>
      {line.map((at, i) => <Dancer key={i} at={at} i={i} k={k} />)}
    </>
  );
}
const UP = new THREE.Vector3(0, 1, 0);

// ------------------------------------------------------------------ 16: the flyers

/** Hanging by the knees from a trapeze, arms down: the hands are at the origin. */
function Flyer({ p, who, coat, hair }: { p: TrapezePiece; who: "first" | "second"; coat: string; hair: string }) {
  const g = useRef<THREE.Group>(null);
  const ropes = useRef<THREE.Group>(null);
  const q = p[who];
  const pivot = useMemo<Vec3>(() => [(q.near[0] + q.far[0]) / 2, q.near[1] + 9, (q.near[2] + q.far[2]) / 2], [q]);
  const yaw = Math.atan2(q.far[0] - q.near[0], q.far[2] - q.near[2]);
  useFrame(() => {
    const [x, y, z] = flyerAt(p, who, now()).at;
    const along = (x - pivot[0]) * Math.sin(yaw) + (z - pivot[2]) * Math.cos(yaw);
    const a = -Math.atan2(along, pivot[1] - y);
    g.current!.position.set(x, y, z);
    g.current!.rotation.set(a, yaw, 0, "YXZ");
    ropes.current!.position.set(x, y, z);
    ropes.current!.rotation.set(a, yaw, 0, "YXZ");
  });
  const face = who === "first" ? 1 : -1;
  return (
    <>
      <group ref={ropes}>
        <Static><group userData={still}>{[-1, 1].map((s) => <Tube key={s} at={[s * 0.36, 5.4, 0]} r={0.018} h={7} c="#fff0d8" n={5} />)}<Tube at={[0, 1.9, 0]} r={0.04} h={0.9} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} /></group></Static>
      </group>
      <group ref={g}>
        <Static>
          {[-1, 1].map((s) => <Tube key={s} at={[s * 0.14, 0.3, 0]} r={0.045} h={0.58} rot={[0, 0, s * 0.12]} c="#f0b48c" n={8} />)}
          {[-1, 1].map((s) => <Blob key={s} at={[s * 0.1, 0, 0]} r={0.065} c="#f0b48c" />)}
          {/* Upside down, of course. */}
          <group position={[0, 0.47, 0]} rotation={[0, face > 0 ? 0 : Math.PI, Math.PI]} scale={0.175}><Head skin="#f0b48c" hair={hair} style={who === "first" ? "bob" : "quiff"} moustache={who !== "first"} mood="grin" /></group>
          {who === "first" && <Tube at={[0, 0.2, -face * 0.08]} r={0.05} r2={0.02} h={0.4} c={hair} n={7} />}
          <Tube at={[0, 0.92, 0]} r={0.15} r2={0.19} h={0.56} c={coat} n={12} />
          <Tube at={[0, 1.22, 0]} r={0.17} h={0.08} c={GOLD} n={12} />
          {[-1, 1].map((s) => <Tube key={s} at={[s * 0.09, 1.56, 0]} r={0.065} r2={0.085} h={0.66} c="#fff6ea" n={8} />)}
          {[-1, 1].map((s) => <Tube key={s} at={[s * 0.09, 1.72, -face * 0.22]} r={0.05} h={0.5} rot={[face * 1.2, 0, 0]} c="#fff6ea" n={8} />)}
        </Static>
      </group>
    </>
  );
}
function Trapeze({ piece: p }: { piece: TrapezePiece }) {
  const board = useRef<THREE.Group>(null);
  const [bx, by] = p.back;
  const tip = p.back[2] - 3.2;
  useFrame(() => {
    const s = sinceCarried("swung", now());
    board.current!.rotation.x = s < 1.2 ? Math.sin(s * 30) * 0.05 * (1 - s / 1.2) : 0;
  });
  return (
    <>
      <group ref={board} position={[bx, by, tip + 1.5]}>
        <Static>
          <Bit at={[0, 0.012, -0.75]} size={[1.5, 0.03, 1.5]} c="#c9243c" />
          {[-0.5, -1, -1.42].map((z) => <Bit key={z} at={[0, 0.03, z]} size={[1.5, 0.012, 0.09]} c="#fff0d8" />)}
        </Static>
      </group>
      <Flyer p={p} who="first" coat="#c9243c" hair="#e2b36b" />
      <Flyer p={p} who="second" coat="#2f6d9c" hair="#4a2c20" />
    </>
  );
}
function Tipplank({ piece: p }: { piece: TipplankPiece }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = now();
    const s = sinceCarried("upended", t);
    g.current!.rotation.x = s < 2.4 ? Math.sin(Math.min(1, s / 0.4) * 1.2) * (1 - Math.max(0, s - 1.6) / 0.8) : Math.sin(t * 2.2) * 0.012;
  });
  return (
    <group ref={g} position={[p.at[0], p.at[1] + 0.012, p.at[2]]}>
      <Static>
        {[-0.3, 0.3].map((x) => <Bit key={x} at={[x * p.size[0] * 0.84, 0, 0]} size={[p.size[0] * 0.47, 0.03, p.size[1] + 0.5]} c="#e2b36b" />)}
        {[-1, 1].map((s) => <Bit key={s} at={[0, 0.02, s * (p.size[1] / 2 - 0.2)]} size={[p.size[0], 0.02, 0.12]} c="#c9243c" />)}
        {[-0.35, 0.35].map((x) => <Tube key={x} at={[x, 0.05, 0.9]} r={0.03} h={0.1} rot={[0.5, 0, 0.4]} c="#4a4458" n={6} />)}
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ 17: the thunder run

function Thunder({ piece: p }: { piece: ThunderPiece }) {
  const balls = useRef<(THREE.Mesh | null)[]>([]);
  const points = useRef<(THREE.Group | null)[]>([]);
  const next = useRef<THREE.Group>(null);
  useDeal(() => void (theatreFx.flips = []));
  useChange(() => cannonballAt(p, now()).n, () => play("thud", 0.35));
  useFrame(() => {
    const t = now();
    const { n, since } = cannonballAt(p, t);
    const lengths = p.way.length - 1;
    balls.current.forEach((b, i) => {
      if (!b) return;
      const age = since + i * p.every;
      const where = pointsFor(n - i, t - age);
      const stop = where === 0 ? 1 : (where + 1) / lengths;
      const u = age / p.ride;
      b.visible = u < stop + 0.12;
      const [x, y, z] = downRun(p, where, Math.min(u, stop * 0.9999));
      b.position.set(x, y + 0.27 - Math.max(0, u - stop) * 8, z);
      b.rotation.x = -age * 9;
    });
    // Which way the points are set for whatever goes in next.
    const to = pointsFor(n + 1, t);
    points.current.forEach((g, i) => {
      if (!g) return;
      const wrong = i === 0 ? to === 1 : to === 2;
      const go = wrong ? (i === 0 ? p.net : p.bucket) : p.way[i + 2];
      const from = p.way[i + 1];
      g.rotation.y = Math.atan2(go[0] - from[0], go[2] - from[2]);
    });
    next.current!.children.forEach((c, i) => (c.visible = i === (to === 0 ? 0 : 1)));
  });
  const runs: [Vec3, Vec3][] = [[p.way[0], p.way[1]], [p.way[1], p.way[2]], [p.way[2], p.way[3]], [p.way[3], p.way[4]], [p.way[1], p.net], [p.way[2], p.bucket]];
  const [mx, my, mz] = p.way[0];
  return (
    <>
      <Static>
        {runs.map(([a, b], i) => <Gutter key={i} a={a} b={b} />)}
        {/* The mouth of it: a tin funnel through the wall. */}
        {[-1, 1].map((s) => <Bit key={s} at={[mx + s * (p.mouth + 0.08), my + 0.42, mz + 0.1]} size={[0.16, 0.84, 0.5]} c={GOLD} />)}
        <Bit at={[mx, my + 1.02, mz + 0.1]} size={[2 * p.mouth + 0.32, 0.36, 0.5]} c="#5a3a9c" />
        {/* The net, and the bucket. */}
        <Tube at={[p.net[0], p.net[1] - 0.9, p.net[2]]} r={0.95} r2={0.5} h={0.8} c="#fff0d8" n={16} />
        <mesh position={[p.net[0], p.net[1] - 0.45, p.net[2]]} rotation={[Math.PI / 2, 0, 0]} material={toon(GOLD)}><torusGeometry args={[0.95, 0.07, 8, 28]} /></mesh>
        <mesh position={[p.bucket[0], p.bucket[1] - 0.75, p.bucket[2]]} material={toon("#d8323f")}><cylinderGeometry args={[0.7, 0.5, 1, 20]} /></mesh>
        <mesh position={[p.bucket[0], p.bucket[1] - 0.24, p.bucket[2]]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#4fa6d2")}><circleGeometry args={[0.66, 20]} /></mesh>
      </Static>
      {[0, 1, 2].map((i) => <mesh key={i} ref={(e) => void (balls.current[i] = e)} material={toon("#3a3a4c")} castShadow><sphereGeometry args={[0.25, 16, 12]} /></mesh>)}
      {[0, 1].map((i) => (
        <group key={i} ref={(e) => void (points.current[i] = e)} position={[p.way[i + 1][0], p.way[i + 1][1] + 0.3, p.way[i + 1][2]]}>
          <Bit at={[0, 0.2, 0.5]} size={[0.12, 0.08, 1.2]} c="#6af08a" />
          <Tube at={[0, 0.2, 1.2]} r={0} r2={0.24} h={0.4} rot={[Math.PI / 2, 0, 0]} c="#6af08a" n={4} />
        </group>
      ))}
      {/* A lamp over the mouth: green if the next one's going all the way. */}
      <group ref={next} position={[mx, my + 1.42, mz + 0.1]}>
        {["#6af08a", "#ff5a4a"].map((c) => <group key={c}><mesh material={shining(c)}><sphereGeometry args={[0.15, 12, 8]} /></mesh><Halo at={[0, 0, 0]} size={1.6} colour={c} strength={0.6} /></group>)}
      </group>
    </>
  );
}
/** A wooden trough from a to b, on trestles. */
function Gutter({ a, b }: { a: Vec3; b: Vec3 }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
  return (
    <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[Math.atan2(a[1] - b[1], flat), Math.atan2(b[0] - a[0], b[2] - a[2]), 0, "YXZ"]}>
      <Bit at={[0, -0.05, 0]} size={[0.62, 0.08, l]} c="#a87a4a" />
      {[-1, 1].map((s) => <Bit key={s} at={[s * 0.33, 0.1, 0]} size={[0.07, 0.3, l]} c="#8a5a34" />)}
      {Array.from({ length: Math.max(1, Math.round(l / 2.4)) }, (_, i) => <Bit key={i} at={[0, -0.02, ((i + 0.5) / Math.max(1, Math.round(l / 2.4)) - 0.5) * l]} size={[0.84, 0.1, 0.12]} c="#5d3a28" />)}
    </group>
  );
}

// ------------------------------------------------------------------ 18: the Royal Albatross

/** Eight across, facing north. `wings` are flapped, `head` goes up when she's awake. */
function Albatross({ piece: p }: { piece: FinalePiece }) {
  const bird = useRef<THREE.Group>(null);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const fire = useRef<THREE.Group>(null);
  const zzz = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = now();
    const s = sinceCarried("flown", t);
    const away = s < 1.3 + TAKES.lap + 0.6;
    const u = Math.min(1, Math.max(0, (s - 1.3) / TAKES.lap));
    const g = bird.current!;
    zzz.current!.visible = !away;
    fire.current!.visible = away && s > 0.7;
    if (!away) {
      g.position.set(p.nest[0] + 0.5, p.nest[1] + 0.62 + Math.sin(t * 1.6) * 0.03, p.nest[2]);
      g.rotation.set(0, -Math.PI / 2, 0);
      head.current!.rotation.x = 0.9;
      wings.current.forEach((w, i) => {
        w?.rotation.set(0.12, (i ? 1 : -1) * -1.42, 0);
        w?.scale.setScalar(0.62);
      });
      zzz.current!.children.forEach((c, i) => {
        const k = (t * 0.45 + i / 3) % 1;
        c.position.set(0.3 + k * 0.7, 1.7 + k * 1.3, Math.sin(k * 6 + i) * 0.2);
        c.scale.setScalar(0.4 + k * 0.8);
      });
      return;
    }
    const fly = u < 0.9 ? smooth(u / 0.9) * 0.93 : 0.93 + (u - 0.9) * 0.7;
    const from: Vec3 = [theatreFx.from[0], theatreFx.from[1] + 0.6, theatreFx.from[2]];
    const way = [from, ...p.lap.slice(1)];
    const [x, y, z] = curve(way, fly);
    const [nx, ny, nz] = curve(way, Math.min(1, fly + 0.01));
    g.position.set(x, y + 0.1, z);
    v.set(nx - x, ny - y, nz - z);
    if (v.lengthSq() > 1e-6) g.rotation.set(THREE.MathUtils.clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.6), Math.atan2(-v.x, -v.z), 0, "YXZ");
    if (s > 11) g.position.y += (s - 11) * 3;
    head.current!.rotation.x = 0.9 * (1 - Math.min(1, s / 0.8));
    const open = Math.min(1, s / 1.2);
    wings.current.forEach((w, i) => {
      w?.rotation.set(0.12 * (1 - open), (i ? 1 : -1) * -1.42 * (1 - open), (i ? 1 : -1) * Math.sin(t * 7) * 0.38 * open);
      w?.scale.setScalar(0.62 + 0.38 * open);
    });
  });
  return (
    <>
      <group ref={bird}>
        <Static>
          <Blob at={[0, 0, 0.1]} r={0.62} c="#fff8ee" scale={[0.9, 0.8, 1.6]} />
          <Blob at={[0, -0.16, -0.1]} r={0.56} c="#e6dccc" scale={[0.85, 0.7, 1.4]} />
          <Bit at={[0, 0.06, 1.2]} size={[0.7, 0.08, 0.6]} rot={[-0.15, 0, 0]} c="#3a3a5c" />
          {/* Her saddle, and the rocket strapped underneath. */}
          <Bit at={[0, 0.5, 0.12]} size={[0.7, 0.08, 0.8]} c="#8e1a32" />
          {[-1, 1].map((s) => <Bit key={s} at={[s * 0.37, 0.5, 0.12]} size={[0.06, 0.14, 0.84]} c={GOLD} />)}
          <Tube at={[0, -0.66, 0.35]} r={0.2} h={1.6} rot={[Math.PI / 2, 0, 0]} c="#d8323f" n={14} />
          <Tube at={[0, -0.66, -0.62]} r={0} r2={0.22} h={0.42} rot={[-Math.PI / 2, 0, 0]} c={GOLD} n={14} />
          {[-0.2, 0.5].map((z) => <Tube key={z} at={[0, -0.4, z]} r={0.62} h={0.08} rot={[Math.PI / 2, 0, 0]} c="#5d2f16" n={16} />)}
        </Static>
        <group ref={head} position={[0, 0.24, -0.8]}>
          <Static>
            <Tube at={[0, 0.26, -0.12]} r={0.2} r2={0.32} h={0.7} rot={[-0.4, 0, 0]} c="#fff8ee" n={12} />
            <Blob at={[0, 0.62, -0.28]} r={0.32} c="#fff8ee" />
            <Tube at={[0, 0.56, -0.78]} r={0.05} r2={0.13} h={0.74} rot={[-Math.PI / 2 - 0.08, 0, 0]} c="#f2a83c" n={9} />
            <Blob at={[0, 0.5, -1.12]} r={0.07} c="#d98a2c" />
            {[-1, 1].map((s) => <Bit key={s} at={[s * 0.25, 0.68, -0.44]} size={[0.05, 0.03, 0.16]} c="#1b1826" />)}
            {/* A crown, of course. */}
            <Tube at={[0, 0.94, -0.24]} r={0.2} r2={0.17} h={0.14} c={GOLD} n={12} />
            {[0, 1, 2, 3, 4].map((i) => <Tube key={i} at={[Math.cos(i * 1.257) * 0.17, 1.06, -0.24 + Math.sin(i * 1.257) * 0.17]} r={0} r2={0.05} h={0.14} c={GOLD} n={5} />)}
          </Static>
        </group>
        {[-1, 1].map((s, i) => (
          <group key={s} ref={(e) => void (wings.current[i] = e)} position={[s * 0.42, 0.24, -0.35]}>
            <Static>
              <Blob at={[s * 1, 0, 0.05]} r={1.1} c="#fff8ee" scale={[1.05, 0.1, 0.5]} />
              <Blob at={[s * 2.6, 0.02, 0.16]} r={1.2} c="#efe6d8" scale={[1.1, 0.07, 0.34]} rot={[0, s * -0.12, 0]} />
              <Blob at={[s * 3.6, 0.02, 0.3]} r={0.6} c="#3a3a5c" scale={[1.1, 0.1, 0.4]} rot={[0, s * -0.3, 0]} />
            </Static>
          </group>
        ))}
        <group ref={fire} position={[0, -0.66, 1.5]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={shining("#ffb03c")}><coneGeometry args={[0.24, 1.3, 10]} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} material={shining("#fff6c4")}><coneGeometry args={[0.13, 0.8, 10]} /></mesh>
          <Halo at={[0, 0, 0.3]} size={5} colour="#ffb03c" strength={0.7} />
        </group>
      </group>
      <group ref={zzz} position={p.nest}>
        {[0, 1, 2].map((i) => <group key={i}><Bit at={[0, 0.16, 0]} size={[0.3, 0.06, 0.04]} c="#fff6ea" /><Bit at={[0, 0, 0]} size={[0.36, 0.06, 0.04]} rot={[0, 0, 0.85]} c="#fff6ea" /><Bit at={[0, -0.16, 0]} size={[0.3, 0.06, 0.04]} c="#fff6ea" /></group>)}
      </group>
    </>
  );
}
const smooth = (u: number) => u * u * (3 - 2 * u);

function Finale({ piece: p }: { piece: FinalePiece }) {
  const flames = useRef<(THREE.Group | null)[]>([]);
  useDeal(() => void (theatreFx.lamps = 0));
  const lights = useMemo(() => Array.from({ length: p.lights.count }, (_, i) => [lampAt(p.lights, i), p.lights.y, p.lights.z] as Vec3), [p]);
  useFrame(() => {
    const t = now();
    const on = t - theatreFx.lampsAt < 14;
    flames.current.forEach((f, i) => {
      if (!f) return;
      f.visible = on && !!(theatreFx.lamps & (1 << i));
      f.scale.setScalar(1 + Math.sin(t * 19 + i * 2) * 0.12);
    });
  });
  const [nx, ny, nz] = p.nest;
  return (
    <>
      <Static>
        {/* Each in its shell, facing upstage. */}
        {lights.map((at) => (
          <group key={at[0]} position={at}>
            <Tube at={[0, 0.03, 0]} r={0.26} h={0.06} c="#b9812f" n={16} />
            <mesh position={[0, 0.05, 0.06]} material={toon(GOLD)} castShadow><sphereGeometry args={[0.3, 14, 8, 0, Math.PI, 0, Math.PI / 2]} /></mesh>
            <Tube at={[0, 0.14, -0.04]} r={0.05} h={0.2} c="#fff6ea" n={8} />
          </group>
        ))}
        {/* A line of brass let into the boards, to keep to. */}
        <Bit at={[(p.lights.x1 + nx) / 2, ny + 0.006, p.line]} size={[nx - p.lights.x1 - 1.2, 0.012, 0.05]} c={GOLD} />
        {/* The nest: a wing chair's worth of old programmes and twigs. */}
        {Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * Math.PI * 2;
          // (Open to the west, for a ball to roll in.)
          if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.55) return null;
          return <Tube key={i} at={[nx + 0.5 + Math.cos(a) * 1.25, ny + 0.1 + (i % 3) * 0.1, nz + Math.sin(a) * 1.05]} r={0.07} h={1.1} rot={[Math.PI / 2, 0, -a + (i % 2 ? 0.3 : -0.3)]} c={["#a8743c", "#8a5a34", "#c99a5c"][i % 3]} n={6} />;
        })}
        {[0.9, 2, 4.2, 5.3].map((a, i) => <Bit key={a} at={[nx + 0.5 + Math.cos(a) * 1.2, ny + 0.34, nz + Math.sin(a) * 1]} size={[0.5, 0.03, 0.36]} rot={[0.3, a, 0.2]} c={i % 2 ? "#fff6ea" : "#c9243c"} />)}
      </Static>
      {lights.map((at, i) => (
        <group key={i} ref={(e) => void (flames.current[i] = e)} position={[at[0], at[1] + 0.34, at[2] - 0.04]} visible={false}>
          <mesh material={shining("#fff0b0")}><octahedronGeometry args={[0.13, 1]} /></mesh>
          <Halo at={[0, 0, 0]} size={2.2} colour="#ffd36b" strength={0.7} />
        </group>
      ))}
      <Albatross piece={p} />
    </>
  );
}

/** The machines of holes 10 to 18. */
export function LatePieceView({ piece }: { piece: BackstagePiece }) {
  switch (piece.kind) {
    case "farce":
      return <Farce piece={piece} />;
    case "rails":
      return <Rails piece={piece} />;
    case "bridges":
      return <Bridges piece={piece} />;
    case "traps":
      return <Traps piece={piece} />;
    case "chariots":
      return <Chariots piece={piece} />;
    case "limelight":
      return <Limelight piece={piece} />;
    case "trapeze":
      return <Trapeze piece={piece} />;
    case "tipplank":
      return <Tipplank piece={piece} />;
    case "thunder":
      return <Thunder piece={piece} />;
    case "finale":
      return <Finale piece={piece} />;
  }
}
