"use client";

// The set pieces on holes 13 to 15: the blowholes, the windsock and the vane,
// and the jellyfish. What they do to a ball is in cliffs.ts.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BlowholesPiece, JelliesPiece, TradeWindPiece } from "../holes/islandTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { toon } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { repeated, waterTexture } from "../textures";
import { BLOW, gust, jellyAt, sinceBlow } from "./clock";
import { JELLY, WIND } from "./cliffs";
import { sinceIsland, sinceKnock } from "./fx";
import { alongLine } from "./lines";
import { Bit, Blob, Fern, Palm, Rock, Tube, stone, leaves } from "./parts";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const scenery = { noCam: true, noFade: true };
const fades = { fade: true, noCam: true };

// ------------------------------------------------------------------ the blowholes

export function Blowholes({ piece }: { piece: BlowholesPiece }) {
  const jets = useRef<(THREE.Group | null)[]>([]);
  const wet = useMemo(() => new THREE.MeshBasicMaterial({ color: "#dff8fc", transparent: true, opacity: 0.8, depthWrite: false }), []);
  const core = useMemo(() => new THREE.MeshBasicMaterial({ color: "#8fdcea", transparent: true, opacity: 0.75, depthWrite: false }), []);
  useEffect(() => () => void (wet.dispose(), core.dispose()), [wet, core]);
  useFrame(() => {
    piece.at.forEach((_, i) => {
      const g = jets.current[i];
      if (!g) return;
      const s = sinceBlow(i, gameRefs.physTime);
      const [jet, spray, gurgle] = g.children;
      // Up like a shot, and slowly down again; and a gurgle just before.
      const up = s < 0.12 ? s / 0.12 : 1 - clamp((s - BLOW.open) / 0.7);
      jet.visible = up > 0.02;
      jet.scale.set(0.6 + up * 0.4, Math.max(0.01, up), 0.6 + up * 0.4);
      spray.visible = s < 1.3;
      spray.children.forEach((d, k) => {
        const a = k * 0.785;
        const t = s;
        d.position.set(Math.cos(a) * t * 1.7, Math.max(0, 0.4 + 6.4 * t - 7.5 * t * t), Math.sin(a) * t * 1.7);
        d.scale.setScalar(1 - t * 0.5);
      });
      const soon = clamp((s - (BLOW.period - 1)) / 1);
      gurgle.visible = soon > 0;
      gurgle.children.forEach((d, k) => {
        const u = (s * 3 + k / 5) % 1;
        d.position.set(Math.cos(k * 1.26) * 0.28, u * 0.4 * soon, Math.sin(k * 1.26) * 0.28);
      });
    });
  });
  return (
    <>
      {piece.at.map((at, i) => (
        <group key={i} position={at} userData={scenery}>
          <Static>
            <Tube at={[0, 0.006, 0]} r={piece.radius} h={0.012} c="#79c9d6" n={26} />
            <Tube at={[0, 0.012, 0]} r={piece.radius * 0.72} h={0.014} c="#17323f" n={24} />
            {/* (As many bright stones round it as its number.) */}
            {Array.from({ length: 14 }, (_, k) => (
              <Blob key={k} at={[Math.cos(k * 0.449) * (piece.radius + 0.04), 0, Math.sin(k * 0.449) * (piece.radius + 0.04)]} r={0.075} c={k <= i ? "#ffd34d" : "#a7b3bb"} scale={[1.3, 0.35, 1]} />
            ))}
          </Static>
          <group ref={(g) => void (jets.current[i] = g)}>
            <group>
              <mesh position={[0, 1.7, 0]} material={wet}>
                <cylinderGeometry args={[0.62, 0.34, 3.4, 12, 1, true]} />
              </mesh>
              <mesh position={[0, 1.5, 0]} material={core}>
                <cylinderGeometry args={[0.3, 0.24, 3, 10]} />
              </mesh>
            </group>
            <group>
              {Array.from({ length: 8 }, (_, k) => (
                <mesh key={k} material={wet}>
                  <sphereGeometry args={[0.15, 7, 5]} />
                </mesh>
              ))}
            </group>
            <group>
              {Array.from({ length: 5 }, (_, k) => (
                <mesh key={k} material={wet}>
                  <sphereGeometry args={[0.1, 7, 5]} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      ))}
    </>
  );
}

/** Rock heaped up out of the sea, with a collar of foam. */
function Stack({ at, r, h, c = "#8d8698", green }: { at: Vec3; r: number; h: number; c?: string; green?: boolean }) {
  return (
    <group position={at}>
      <Tube at={[0, h / 2 - 0.6, 0]} r={r * 0.7} r2={r} h={h + 1.2} c={stone(c)} n={9} />
      <Tube at={[r * 0.45, h * 0.32 - 0.6, r * 0.3]} r={r * 0.45} r2={r * 0.66} h={h * 0.64 + 1.2} c={stone(c)} n={7} />
      <Blob at={[0, h, 0]} r={r * 0.72} c={green ? leaves("#7cc96c") : c} scale={[1, 0.3, 1]} />
      <Tube at={[r * 0.12, -0.1, r * 0.08]} r={r * 1.2} h={0.03} c="#eafcff" n={18} />
    </group>
  );
}

/** The sea caves: an arch, stacks, and the dark mouth the water booms about in. */
export function Caves() {
  return (
    <group userData={fades}>
      <Static>
        {([[-3.4, 3, 1.8, 5], [-2.6, 17, 1.5, 3.4], [23, 23.4, 1.5, 1.1], [10, 21, 1.3, 1], [10.2, 15, 1.2, 0.9], [27, 12, 1.7, 3], [36, 14, 2, 5.4], [10, 34, 1.8, 2.8], [24, 34, 1.4, 1.6]] as const).map(([x, z, r, h], i) => (
          <Stack key={i} at={[x, 0, z]} r={r} h={h} c={i % 2 ? "#8d8698" : "#7c7588"} green={i % 3 === 0} />
        ))}
        {/* The arch behind the green. */}
        <Stack at={[7, 0, 0.6]} r={2.2} h={6.4} green />
        <Stack at={[24, 0, 1]} r={2.6} h={7.4} green />
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * Math.PI;
          return <Rock key={i} at={[15.5 - Math.cos(a) * 7.4, 5.6 + Math.sin(a) * 2.5, 0.6]} r={1.6} c={i % 2 ? "#8d8698" : "#7c7588"} scale={[1.1, 0.85, 1]} turn={i} />;
        })}
        <Blob at={[15.5, 1.4, -1.8]} r={5} c="#2b2a3c" scale={[1.2, 0.95, 0.2]} />
        <Fern at={[24, 7.4, 1]} s={1.5} />
        <Fern at={[7, 6.4, 0.6]} s={1.2} />
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ the wind

export function TradeWind({ piece }: { piece: TradeWindPiece }) {
  const sock = useRef<THREE.Group>(null);
  const vane = useRef<THREE.Group>(null);
  const streaks = useRef<THREE.Group>(null);
  const hoop = useRef<THREE.Group>(null);
  const breeze = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }), []);
  const gale = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, depthWrite: false }), []);
  useEffect(() => () => void (breeze.dispose(), gale.dispose()), [breeze, gale]);
  const line = useMemo(() => alongLine(piece.way), [piece]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const vaned = sinceKnock("vaned", gameRefs.physTime);
    const g = gust(gameRefs.physTime);
    if (sock.current) {
      // Hanging down, till the wind gets into it.
      sock.current.rotation.z = -(1 - g) * 1.25 + Math.sin(t * (5 + g * 14)) * (0.09 - g * 0.05);
      sock.current.rotation.y = Math.sin(t * 1.3) * 0.12;
    }
    if (hoop.current) {
      // Only there to jump through while the wind's up.
      const k = clamp((g - 0.5) / (WIND.carry - 0.5));
      hoop.current.visible = k > 0.02;
      hoop.current.rotation.x = t * 5;
      hoop.current.scale.setScalar(0.4 + k * 0.6);
    }
    if (vane.current) vane.current.rotation.y = vaned < 2.5 ? vaned * 12 * Math.exp(-vaned) : Math.sin(t * 0.8) * 0.25;
    if (streaks.current) {
      const ride = sinceIsland("winded", gameRefs.physTime) < 3.4 ? 1 : g;
      streaks.current.visible = ride > 0.3 || vaned < 1.4;
      streaks.current.children.forEach((s, i) => {
        const u = (t * 0.42 + i / 14) % 1;
        const [x, y, z] = line(u);
        const [x2, , z2] = line(Math.min(1, u + 0.02));
        const off = ((i * 7) % 5) * 0.35 - 0.7;
        s.position.set(x + off, y + 1 + Math.sin(Math.PI * u) * 1.2 + ((i * 3) % 4) * 0.35, z + off * 0.5);
        s.rotation.set(0, Math.atan2(x2 - x, z2 - z), 0);
        s.scale.set(1, 1, ride * Math.min(1, u * 6, (1 - u) * 6));
      });
    }
  });
  const [rx, ry, rz] = piece.ring;
  const [sx, sy, sz] = piece.sock;
  const [vx, vy, vz] = piece.vane;
  return (
    <>
      <group position={[sx, sy, sz]} userData={scenery}>
        <Static>
          <Tube at={[0, 1.5, 0]} r={0.05} r2={0.08} h={3} c="#f5f1e6" n={7} />
          <Blob at={[0, 3.05, 0]} r={0.09} c="#ffc62e" />
        </Static>
        <group position={[0, 2.8, 0]} rotation={[0, Math.PI, 0]}>
          <group ref={sock}>
            <Static>
              {[0, 1, 2, 3, 4].map((i) => (
                <Tube key={i} at={[0.25 + i * 0.4, 0, 0]} r={0.26 - i * 0.035} r2={0.225 - i * 0.035} h={0.4} rot={[0, 0, Math.PI / 2]} c={i % 2 ? "#ffffff" : "#ff5a3c"} n={12} />
              ))}
            </Static>
          </group>
        </group>
      </group>
      <group position={[vx, vy, vz]} userData={scenery}>
        <Static>
          <Tube at={[0, 0.95, 0]} r={0.12} r2={0.2} h={1.9} c="#8a5a34" n={9} />
          <Tube at={[0, 0.4, 0]} r={0.215} h={0.16} c="#ff5a3c" n={12} />
        </Static>
        <group ref={vane} position={[0, 2, 0]}>
          <Static>
            {/* A cockerel on an arrow. */}
            <Tube at={[0, 0.1, 0]} r={0.035} h={1.5} rot={[Math.PI / 2, 0, 0]} c="#c9a227" n={6} />
            <mesh position={[0, 0.1, 0.8]} rotation={[Math.PI / 2, 0, 0]} material={toon("#c9a227")}>
              <coneGeometry args={[0.14, 0.32, 5]} />
            </mesh>
            <Bit at={[0, 0.1, -0.7]} size={[0.03, 0.36, 0.34]} c="#c9a227" />
            <Blob at={[0, 0.42, 0]} r={0.24} c="#e0b92e" scale={[0.35, 0.8, 1.2]} />
            <Blob at={[0, 0.72, 0.24]} r={0.13} c="#e0b92e" scale={[0.4, 1, 1]} />
            <Bit at={[0, 0.88, 0.24]} size={[0.04, 0.14, 0.2]} c="#ff5a3c" />
            <Bit at={[0, 0.62, -0.32]} size={[0.04, 0.44, 0.26]} rot={[-0.4, 0, 0]} c="#c9a227" />
          </Static>
        </group>
      </group>
      <group ref={hoop} position={[rx, ry, rz]} userData={scenery}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[(i % 2) * 0.16 - 0.08, 0, 0]} rotation={[(i * Math.PI) / 3, Math.PI / 2, 0]} material={gale}>
            <torusGeometry args={[piece.ringRadius + (i % 2) * 0.14, 0.055, 6, 14, 0.85]} />
          </mesh>
        ))}
      </group>
      <group ref={streaks} userData={scenery}>
        {Array.from({ length: 14 }, (_, i) => (
          <mesh key={i} material={breeze}>
            <boxGeometry args={[0.035, 0.035, 1.8]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** The cliffs, and the stack the wind goes round the outside of. */
export function Cliffs() {
  const chalk = "#e8cfae";
  return (
    <group userData={fades}>
      <Static>
        {/* The stack. */}
        <Stack at={[6.6, 0, 16.6]} r={2.4} h={8.6} c={chalk} green />
        <Palm at={[6.4, 8.6, 16.6]} h={3} lean={0.8} turn={2.4} />
        {/* What the ledges are cut out of. */}
        {([[44.5, 5, 3.2, 5.2], [42, 12, 3.2, 4.6], [38.6, 19, 3, 6], [38.4, 26, 2.8, 4.6], [30, 0.4, 3, 7.6], [21, -0.6, 3.2, 8.4], [36.6, 0, 3, 9.4]] as const).map(([x, z, r, h], i) => (
          <group key={i}>
            <Tube at={[x, h / 2 - 0.6, z]} r={r * 0.8} r2={r} h={h + 1.2} c={stone(i % 2 ? chalk : "#d9bd98")} n={9} />
            <Blob at={[x, h, z]} r={r * 0.82} c={leaves(i % 2 ? "#8ad274" : "#7cc96c")} scale={[1, 0.26, 1]} />
            {x < 36.5 || z > 20 ? <Fern at={[x - 0.4, h + 0.1, z - 0.6]} s={0.7} turn={i} /> : null}
          </group>
        ))}
        <Palm at={[42, 4.7, 11.6]} h={4.4} lean={0.9} turn={3} />
        <Palm at={[22, 8.6, -0.8]} h={4} lean={0.9} turn={3.4} />
        {/* Boards down from one ledge to the next. */}
        {([[23.2, 17.9, 1.8], [23.6, 26, 1.2]] as const).map(([x, z, r], i) => (
          <Rock key={i} at={[x, 0.2, z]} r={r} c="#d9bd98" turn={i} />
        ))}
        {([[0, 27], [-1, 9], [18, 31], [27, 29]] as Vec2[]).map(([x, z], i) => (
          <Stack key={i} at={[x, 0, z]} r={0.9 + (i % 2) * 0.4} h={0.8 + (i % 3) * 0.7} c={chalk} />
        ))}
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ the jellyfish

export function Jellies({ piece }: { piece: JelliesPiece }) {
  const all = useRef<(THREE.Group | null)[]>([]);
  const { bell, awake, tail, water, ripple } = useMemo(
    () => ({
      bell: new THREE.MeshBasicMaterial({ color: "#7fe9ff", transparent: true, opacity: 0.62, depthWrite: false }),
      awake: new THREE.MeshBasicMaterial({ color: "#f3a6ff", transparent: true, opacity: 0.9 }),
      tail: new THREE.MeshBasicMaterial({ color: "#b78bff", transparent: true, opacity: 0.7 }),
      water: new THREE.MeshBasicMaterial({ color: "#1b62a8", transparent: true, opacity: 0.72, depthWrite: false }),
      ripple: new THREE.MeshBasicMaterial({ map: repeated(waterTexture(), 0.5, 0.5), color: "#6ff2ff", transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }),
    }),
    [],
  );
  useEffect(() => () => [bell, awake, tail, water, ripple].forEach((m) => m.dispose()), [bell, awake, tail, water, ripple]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const now = gameRefs.physTime;
    const hit = sinceIsland("jellied", now);
    ripple.map!.offset.set(t * 0.02, Math.sin(t * 0.4) * 0.04);
    piece.at.forEach((_, i) => {
      const g = all.current[i];
      if (!g) return;
      const [x, y, z] = jellyAt(piece, i, hit < 3 && i === 0 ? now - hit : now);
      // Squashed flat as the ball lands on it, and up again.
      const at = i * (JELLY.hop + JELLY.squash);
      const s = hit - at;
      const squash = s > 0 && s < 1.2 ? Math.sin(Math.min(1, s / JELLY.squash) * Math.PI * 0.5) * Math.exp(-s * 4) * Math.cos(Math.max(0, s - JELLY.squash) * 16) : 0;
      const beat = Math.sin(t * 2.4 + i * 1.7) * 0.05;
      g.position.set(x, y - 0.12 + Math.sin(t * 1.3 + i) * 0.04, z);
      g.scale.set(1 + squash * 0.25 + beat, 1 - squash * 0.6 - beat, 1 + squash * 0.25 + beat);
      (g.children[1] as THREE.Mesh).visible = s > 0 && s < 0.7;
    });
  });
  const [x1, z1, x2, z2] = piece.pool;
  return (
    <>
      <group position={[(x1 + x2) / 2, 0, (z1 + z2) / 2]} userData={scenery}>
        <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]} material={water}>
          <planeGeometry args={[x2 - x1, z2 - z1]} />
        </mesh>
        <mesh position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ripple}>
          <planeGeometry args={[x2 - x1, z2 - z1]} />
        </mesh>
      </group>
      {piece.at.map((_, i) => (
        <group key={i} ref={(g) => void (all.current[i] = g)} userData={scenery}>
          <mesh material={bell} renderOrder={2}>
            <sphereGeometry args={[piece.radius, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={awake} scale={0.93} renderOrder={1} visible={false}>
            <sphereGeometry args={[piece.radius, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <group scale={[1, 0.6, 1]}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} material={tail} position={[Math.cos(k * 1.57) * piece.radius * 0.4, piece.radius * 0.45, Math.sin(k * 1.57) * piece.radius * 0.4]}>
                <sphereGeometry args={[piece.radius * 0.24, 10, 8]} />
              </mesh>
            ))}
          </group>
          {Array.from({ length: 10 }, (_, k) => (
            <mesh key={`t${k}`} material={tail} position={[Math.cos(k * 0.628) * piece.radius * 0.8, -0.25, Math.sin(k * 0.628) * piece.radius * 0.8]}>
              <cylinderGeometry args={[0.04, 0.015, 0.6, 5]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

/** The grotto: rock all round, things hanging and things growing, and everything that can glow doing it. */
export function Grotto() {
  const motes = useRef<THREE.Group>(null);
  const spark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9dfcff" }), []);
  const lit = useMemo(() => ["#5ff0ff", "#c08bff", "#7dffb0"].map((c) => new THREE.MeshBasicMaterial({ color: c })), []);
  useEffect(() => () => [spark, ...lit].forEach((m) => m.dispose()), [spark, lit]);
  useFrame(({ clock }) => {
    motes.current?.children.forEach((m, i) => {
      const t = clock.elapsedTime * 0.25 + i * 2.1;
      m.position.set(16 + Math.sin(t + i) * 10, 1.6 + Math.sin(t * 2.3) * 1.1 + (i % 4) * 0.5, 16 + Math.cos(t * 0.8 + i * 1.7) * 10);
    });
  });
  const wall: [number, number, number, number][] = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    // (Open to the south-east, where you come in; low in front, so you can see over it.)
    if (a > 0.5 && a < 1.1) continue;
    const south = Math.sin(a) > 0.3;
    wall.push([16 + Math.cos(a) * 17.5, 15 + Math.sin(a) * 18.5, 2.4 + (i % 3) * 0.5, south ? 1.6 + (i % 2) : 5.5 + ((i * 5) % 4)]);
  }
  return (
    <>
      <group userData={fades}>
        <Static>
          {wall.map(([x, z, r, h], i) => (
            <Tube key={i} at={[x, h / 2 - 0.3, z]} r={r * 0.6} r2={r} h={h + 0.6} c={stone(i % 2 ? "#5a6cae" : "#4a5a98")} n={8} />
          ))}
          {/* What's left of the roof. */}
          {Array.from({ length: 11 }, (_, i) => {
            const a = Math.PI * (i / 10);
            return <Rock key={i} at={[16 - Math.cos(a) * 16, 6 + Math.sin(a) * 5, -2.5]} r={2.7} c={i % 2 ? "#4a5a98" : "#3f4d86"} scale={[1.1, 0.9, 1]} turn={i} />;
          })}
          {[[5, 8], [9, 9.6], [13, 10.6], [18, 10.8], [22, 10], [26, 8.6]].map(([x, y], i) => (
            <mesh key={i} position={[x, y - 1.3, -1.6]} rotation={[Math.PI, 0, 0]} material={toon("#5a6cae")}>
              <coneGeometry args={[0.5, 2.6 + (i % 3) * 0.7, 7]} />
            </mesh>
          ))}
          <Tube at={[21.8, 0.4, 12.4]} r={0.18} r2={0.5} h={1.9} c="#4a5a98" n={7} />
          <Tube at={[11, 0.3, 18.6]} r={0.14} r2={0.4} h={1.4} c="#4a5a98" n={7} />
        </Static>
      </group>
      <group userData={scenery}>
        <Static>
          {/* Toadstools, all lit up. */}
          {([[1.6, 5.4], [1.4, 14], [1.7, 21.4], [4, 30.4], [12.6, 30.2], [22, 30.4], [30.4, 24], [30.2, 14], [29.8, 7], [22, 2.8], [12, 2.6], [11.8, 9]] as Vec2[]).map(([x, z], i) => (
            <group key={i} position={[x, 0, z]} scale={0.8 + (i % 3) * 0.3}>
              {[[0, 0, 1.3], [0.5, 0.3, 0.8], [-0.4, 0.4, 0.6]].map(([a, b, h], k) => (
                <group key={k} position={[a, 0, b]}>
                  <Tube at={[0, h / 2, 0]} r={0.06} r2={0.1} h={h} c="#dfe6ff" n={6} />
                  <mesh position={[0, h, 0]} scale={[1, 0.6, 1]} material={lit[(i + k) % 3]}>
                    <sphereGeometry args={[0.3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
          {/* A thread of light along the edge there's no rail on. */}
          {Array.from({ length: 16 }, (_, i) => (
            <mesh key={i} material={lit[0]} position={[7.06, 0.9, 8.6 + i * 1.06]}>
              <sphereGeometry args={[0.06, 6, 5]} />
            </mesh>
          ))}
          {Array.from({ length: 16 }, (_, i) => (
            <mesh key={`s${i}`} material={lit[0]} position={[8 + i * 1.06, 0.9, 24.94]}>
              <sphereGeometry args={[0.06, 6, 5]} />
            </mesh>
          ))}
        </Static>
      </group>
      <group ref={motes} userData={scenery}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} material={spark}>
            <sphereGeometry args={[0.05, 6, 5]} />
          </mesh>
        ))}
      </group>
    </>
  );
}
