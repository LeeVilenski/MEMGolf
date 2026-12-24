"use client";

// The set pieces on holes 16 to 18: the log and the rope bridge, the stones
// across the lava, and the crater. What they do to a ball is in mountain.ts.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { CraterPiece, DominoesPiece, LogBridgePiece } from "../holes/islandTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { plankTexture, repeated } from "../textures";
import { grumble, islandLive, sinceErupt, sinceKnock } from "./fx";
import { Monkey } from "./JunglePieces";
import { Bit, Blob, Crab, Fern, Log, Palm, Rock, Tube, driftwood, stone } from "./parts";
import { Torch } from "./TemplePieces";
import { TIMBER, TUMBLE } from "./mountain";
import { lavaTexture } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const scenery = { noCam: true, noFade: true };
const fades = { fade: true, noCam: true };
const planks = toonMap(plankTexture(), "#ffd9a0");
const DARK = "#8a7480";

/** A pool of lava, creeping along. */
function Lava({ at, size, speed = 0.03, pool }: { at: Vec3; size: Vec2; speed?: number; /** No straight edges: it's run out over open ground. */ pool?: boolean }) {
  const [w, h] = size;
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: repeated(lavaTexture(), pool ? 1 / 7 : w / 7, pool ? 1 / 7 : h / 7) }), [w, h, pool]);
  const blob = useMemo(() => {
    if (!pool) return null;
    const s = new THREE.Shape();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const k = 0.5 * (1 + 0.1 * Math.sin(a * 3 + w) + 0.07 * Math.sin(a * 7 + h));
      // (Between an ellipse and a box.)
      const [c, z] = [Math.cos(a), Math.sin(a)];
      s.lineTo(Math.sign(c) * Math.abs(c) ** 0.7 * w * k, Math.sign(z) * Math.abs(z) ** 0.7 * h * k);
    }
    return new THREE.ShapeGeometry(s);
  }, [w, h, pool]);
  useEffect(() => () => void (m.dispose(), blob?.dispose()), [m, blob]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    m.map!.offset.set(t * speed, Math.sin(t * 0.3) * 0.04);
    m.color.setScalar(0.92 + Math.sin(t * 1.7) * 0.08);
  });
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} material={m} userData={scenery}>
      {blob ? <primitive object={blob} attach="geometry" /> : <planeGeometry args={size} />}
    </mesh>
  );
}

/** Sparks drifting up. */
function Embers({ at, size, n = 16 }: { at: Vec3; size: Vec2; n?: number }) {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb13d" }), []);
  useEffect(() => () => m.dispose(), [m]);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const u = (clock.elapsedTime * (0.12 + (i % 5) * 0.02) + i * 0.37) % 1;
      c.position.set((((i * 0.618) % 1) - 0.5) * size[0] + Math.sin(u * 7 + i) * 0.4, u * 5, (((i * 0.381) % 1) - 0.5) * size[1]);
      c.scale.setScalar(1 - u);
    });
  });
  return (
    <group ref={g} position={at} userData={scenery}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} material={m}>
          <sphereGeometry args={[0.06, 5, 4]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the log

export function LogBridge({ piece }: { piece: LogBridgePiece }) {
  const log = useRef<THREE.Group>(null);
  const ropes = useRef<(THREE.Group | null)[]>([]);
  const fire = useRef<THREE.Group>(null);
  const bridge = useRef<(THREE.Group | null)[]>([]);
  const near = piece.way[0];
  const far = piece.way[piece.way.length - 1];
  const l = Math.hypot(far[0] - near[0], far[2] - near[2]) - 1;
  const yaw = Math.atan2(near[0] - far[0], near[2] - far[2]);
  /** Where its foot is, and its top when it's up (leaning back a bit). */
  const foot: Vec3 = [far[0], far[1] + 0.42, far[2] + 0.5];
  const UP = 1.32;
  const top: Vec3 = [foot[0] + Math.sin(yaw) * Math.cos(UP) * l, foot[1] + Math.sin(UP) * l, foot[2] + Math.cos(yaw) * Math.cos(UP) * l];
  const lines = piece.stakes.map(([sx, sy, sz]) => ({
    at: [sx, sy + 0.7, sz] as Vec3,
    span: Math.hypot(top[0] - sx, top[1] - sy - 0.7, top[2] - sz),
    aim: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(top[0] - sx, top[1] - sy - 0.7, top[2] - sz).normalize()),
  }));
  const ends = piece.rope;
  const planksN = 12;
  useFrame(() => {
    const now = gameRefs.physTime;
    const t = sinceKnock("singed", now);
    const cut = TIMBER.fall * 0.45;
    if (log.current) {
      const u = clamp((t - cut) / (TIMBER.fall - cut));
      const back = clamp((t - 9) / 2);
      const a = t > 11 ? UP : t < cut ? UP : UP * (1 - u * u) + (u >= 1 ? Math.abs(Math.sin((t - TIMBER.fall) * 11)) * 0.06 * Math.exp(-(t - TIMBER.fall) * 5) : 0) + UP * back * back;
      log.current.rotation.x = -Math.min(UP, a);
    }
    // The flame runs up the first rope, and then the second; and they're both tied up again by and by.
    const burn = [sinceKnock("frayed", now), t];
    burn.forEach((s, i) => {
      const r = ropes.current[i];
      if (r) r.visible = s < cut || s > 11;
    });
    if (fire.current) {
      const i = t < cut ? 1 : 0;
      const u = clamp(burn[i] / cut);
      const [sx, sy, sz] = lines[i].at;
      fire.current.visible = burn[i] < cut;
      fire.current.position.set(sx + (top[0] - sx) * u, sy + (top[1] - sy) * u, sz + (top[2] - sz) * u);
      fire.current.scale.setScalar(1 + Math.sin(now * 40) * 0.2);
    }
    const twang = sinceKnock("twanged", now);
    bridge.current.forEach((g, i) => {
      if (!g) return;
      const u = (i + 0.5) / planksN;
      const mid = Math.sin(u * Math.PI);
      const buck = twang < 1.4 ? Math.sin(twang * 22 - u * 9) * 0.35 * Math.exp(-twang * 2.4) : 0;
      g.position.x = ends.from[0] + Math.sin(now * 2.1) * 0.12 * mid;
      g.position.y = ends.from[1] - 0.045 + Math.abs(buck) * mid;
      g.rotation.z = Math.sin(now * 2.1) * 0.05 * mid + buck * 0.2;
    });
  });
  const hollow = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.66, 0.72, l, 16, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, l / 2);
    return g;
  }, [l]);
  const dark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#2a1a16", side: THREE.BackSide }), []);
  useEffect(() => () => void (hollow.dispose(), dark.dispose()), [hollow, dark]);
  return (
    <>
      <group position={foot} rotation={[0, yaw, 0]} userData={fades}>
        <group ref={log} rotation={[-UP, 0, 0]}>
          <mesh geometry={hollow} material={driftwood()[0]} castShadow receiveShadow />
          <mesh geometry={hollow} material={dark} scale={[0.94, 0.94, 1]} />
          <Static>
            {/* A rim round the end that comes down, and a fern or two that never expected this. */}
            <mesh position={[0, 0, l]} material={toon("#f0c98a")}>
              <torusGeometry args={[0.7, 0.07, 6, 20]} />
            </mesh>
            {/* The hollow branch near the top: the way in. */}
            <group position={[-0.95, 0, l - 0.45]} rotation={[0, 0, Math.PI / 2]}>
              <mesh material={driftwood()[0]} castShadow>
                <cylinderGeometry args={[0.66, 0.6, 1, 16, 1, true]} />
              </mesh>
              <mesh material={dark} scale={[0.94, 1, 0.94]}>
                <cylinderGeometry args={[0.66, 0.6, 1, 16, 1, true]} />
              </mesh>
              <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#ffd34d")}>
                <torusGeometry args={[0.66, 0.08, 6, 20]} />
              </mesh>
            </group>
            <Tube at={[0, 0.8, l * 0.5]} r={0.12} r2={0.18} h={0.7} rot={[0.4, 0, 0.3]} c="#8a6442" n={7} />
            <Fern at={[0.1, 0.66, l * 0.3]} s={0.5} />
            <Fern at={[-0.1, 0.66, l * 0.72]} s={0.4} turn={2} />
          </Static>
        </group>
      </group>
      {lines.map(({ at, span, aim }, i) => (
        <group key={i} ref={(g) => void (ropes.current[i] = g)} userData={scenery}>
          <group position={at} quaternion={aim}>
            <Static>
              <Tube at={[0, span / 2 - 0.3, 0]} r={0.045} h={span - 0.6} c="#e8cf96" n={6} />
            </Static>
          </group>
        </group>
      ))}
      <group ref={fire} visible={false} userData={scenery}>
        <mesh>
          <coneGeometry args={[0.3, 0.9, 7]} />
          <meshBasicMaterial color="#ff8a1e" />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <coneGeometry args={[0.18, 0.55, 6]} />
          <meshBasicMaterial color="#ffe27a" />
        </mesh>
      </group>
      {/* The stakes: one in front of the bank, one up against the rail. */}
      {piece.stakes.map(([x, y, z], i) => (
        <group key={i} position={i ? [x, y, z - 0.42] : [x - 0.55, y, z - 0.55]} userData={scenery}>
          <Static>
            <Tube at={[0, 0.55, 0]} r={0.13} r2={0.17} h={1.3} c="#ff5a3c" n={9} />
            <Tube at={[0, 0.72, 0]} r={0.2} h={0.2} c="#e8cf96" n={10} />
            <Tube at={[0, 0.5, 0]} r={0.19} h={0.12} c="#e8cf96" n={10} />
          </Static>
        </group>
      ))}
      {/* The rope bridge. */}
      {Array.from({ length: planksN }, (_, i) => (
        <group key={i} ref={(g) => void (bridge.current[i] = g)} position={[ends.from[0], ends.from[1] - 0.045, ends.from[2] + ((ends.to[2] - ends.from[2]) * (i + 0.5)) / planksN]} userData={scenery}>
          <Static>
            <Bit at={[0, 0, 0]} size={[ends.width, 0.08, (Math.abs(ends.to[2] - ends.from[2]) / planksN) * 0.88]} c={planks} />
            {[-1, 1].map((k) => (
              <group key={k}>
                <Tube at={[k * (ends.width / 2 + 0.02), 0.35 + 0.28 * Math.abs((i + 0.5) / planksN - 0.5) * 2, 0]} r={0.03} h={0.52} rot={[Math.PI / 2, 0, 0]} c="#e8cf96" n={5} />
                {i % 2 === 0 && <Tube at={[k * (ends.width / 2 + 0.02), 0.22, 0]} r={0.018} h={0.48} c="#e8cf96" n={4} />}
              </group>
            ))}
          </Static>
        </group>
      ))}
      <group userData={scenery}>
        <Static>
          {[ends.from[2] + 1.5, ends.to[2] - 1.5].flatMap((z) =>
            [-1.5, 1.5].map((x) => (
              <group key={`${x}:${z}`} position={[ends.from[0] + x, ends.from[1], z]}>
                <Tube at={[0, 0.7, 0]} r={0.17} r2={0.2} h={1.4} c="#8a5a34" n={9} />
                <Tube at={[0, 1.42, 0]} r={0.22} r2={0.2} h={0.14} c="#ff5a3c" n={9} />
                <Tube at={[0, 0.8, 0]} r={0.21} h={0.16} c="#e8cf96" n={9} />
              </group>
            )),
          )}
        </Static>
      </group>
    </>
  );
}

/** The gorge under it all, and what's running along the bottom. */
export function Gorge() {
  return (
    <>
      <Lava at={[17, 0.2, 19]} size={[44, 6.4]} speed={0.05} />
      <Lava at={[20, 0.2, 9.2]} size={[34, 5]} speed={0.05} />
      <Embers at={[18, 0.6, 19]} size={[34, 4]} />
      <Embers at={[20, 0.6, 9]} size={[26, 3]} n={10} />
      <group userData={fades}>
        <Static>
          {([[-1.6, 27, 2.6, 7.6], [-1.4, 34, 2.8, 6.6], [36.4, 25, 2.8, 8], [37, 14, 2.6, 7.4], [27.4, 5, 2.6, 8.6], [31, 8.4, 2, 5], [2, 9.4, 2.2, 8.4], [11, 32, 3, 4], [20, 31, 3.2, 3.6], [29, 31, 3, 4.2], [14, -1, 3, 8], [4, 1, 2.4, 7]] as const).map(([x, z, r, h], i) => (
            <Tube key={i} at={[x, h / 2 - 0.4, z]} r={r * 0.62} r2={r} h={h + 0.8} c={stone(i % 2 ? DARK : "#7a6470")} n={8} />
          ))}
          {[[11, 32, 4], [29, 31, 4.2], [20, 31, 3.6]].map(([x, z, h], i) => (
            <Fern key={i} at={[x, h - 0.1, z]} s={1.2} turn={i} />
          ))}
        </Static>
      </group>
      {[[7.4, 28], [33.6, 27.4], [24.6, 1.4], [3, 17.4]].map(([x, z]) => (
        <Torch key={x} at={[x, 4.4, z]} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the stones

export function Dominoes({ piece }: { piece: DominoesPiece }) {
  const stones = useRef<(THREE.Group | null)[]>([]);
  const spare = useRef<THREE.Group>(null);
  const at = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(piece.way.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "centripetal");
    const n = piece.count;
    return Array.from({ length: n }, (_, i) => {
      const a = curve.getPointAt(i / n);
      const b = curve.getPointAt(Math.min(1, (i + 1) / n));
      return { x: a.x, y: a.y, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z), l: Math.hypot(b.x - a.x, b.z - a.z) };
    });
  }, [piece]);
  useFrame(() => {
    const now = gameRefs.physTime;
    const t = sinceKnock("toppled", now);
    at.forEach((_, i) => {
      const g = stones.current[i];
      if (!g) return;
      const s = t - i * TUMBLE.each;
      const u = clamp(s / TUMBLE.down);
      const sunk = clamp((s - TUMBLE.down - TUMBLE.last) / 0.8);
      const back = clamp((t - 10 - i * 0.12) / 0.8);
      if (back > 0) {
        // Up out of the lava again, for whoever's next.
        g.rotation.x = 0;
        g.position.y = -4 * (1 - back);
      } else {
        g.rotation.x = u * u * (Math.PI / 2);
        g.position.y = -0.02 - u * u * 0.3 - (s > 0 ? sunk * 3 : 0);
      }
    });
    if (spare.current) {
      const over = islandLive.block >= islandLive.turn && islandLive.block >= 0;
      spare.current.rotation.z += ((over ? Math.PI / 2 : 0) - spare.current.rotation.z) * 0.15;
      spare.current.position.z += ((over ? piece.across[2] - piece.spare[2] : 0) - spare.current.position.z) * 0.15;
    }
  });
  return (
    <>
      {at.map((s, i) => (
        <group key={i} position={[s.x, s.y, s.z]} rotation={[0, s.yaw, 0]} userData={fades}>
          {/* What it's standing on, up out of the lava. */}
          <Static>
            <Bit at={[0, -0.42, -0.16]} size={[2.1, 0.78, 0.7]} c={stone("#6d5a68", 1, 1)} />
            <Bit at={[0, -0.6, -0.16]} size={[2.5, 0.42, 1.1]} c={stone("#5a4856", 1, 1)} />
            {/* (And a step out to the first from the path.) */}
            {i === 0 && <Bit at={[0, -0.43, -0.7]} size={[2.1, 0.8, 1]} c={stone("#6d5a68", 1, 1)} />}
          </Static>
          <group ref={(g) => void (stones.current[i] = g)}>
            <Static>
              <Bit at={[0, s.l * 0.5 + 0.02, -0.16]} size={[1.96, s.l + 0.08, 0.32]} c={stone(i % 2 ? "#d3c6cf" : "#bfb0bd", 1, 1)} />
              {/* A face on every one, and a frown. */}
              {[-1, 1].map((k) => (
                <group key={k}>
                  <Bit at={[k * 0.42, s.l * 0.66, -0.34]} size={[0.44, 0.24, 0.05]} c="#4a3a46" />
                  <Bit at={[k * 0.42, s.l * 0.66 + 0.2, -0.35]} size={[0.6, 0.12, 0.1]} rot={[0, 0, k * 0.2]} c="#8d7d8a" />
                </group>
              ))}
              <Bit at={[0, s.l * 0.5, -0.37]} size={[0.26, 0.7, 0.14]} c="#8d7d8a" />
              <Bit at={[0, s.l * 0.26, -0.34]} size={[0.8, 0.14, 0.05]} c="#4a3a46" />
            </Static>
          </group>
        </group>
      ))}
      <group position={piece.spare} userData={fades}>
        <group ref={spare}>
          <Static>
            {[-0.24, 0.06, 0.36].map((x, i) => (
              <Bit key={x} at={[x, 1.6 - i * 0.12, 0]} size={[0.24, 3.2 - i * 0.24, 0.72]} c={stone(i % 2 ? "#d3c6cf" : "#bfb0bd", 1, 1)} />
            ))}
          </Static>
        </group>
      </group>
    </>
  );
}

/** One of the giants, up to his chest in it. */
function Giant({ at, turn, s = 1 }: { at: Vec3; turn: number; s?: number }) {
  const c = stone("#b3a3b0", 1, 1);
  return (
    <group position={at} rotation={[0, turn, 0]} scale={s}>
      <Bit at={[0, 0.8, -0.2]} size={[3.4, 1.8, 1.8]} c={c} />
      <Bit at={[0, 3.2, 0]} size={[2.2, 3.4, 1.9]} c={c} />
      <Bit at={[0, 4.4, 0.95]} size={[2.4, 0.5, 0.6]} c={c} />
      <Bit at={[0, 3.3, 1.15]} size={[0.6, 1.8, 0.7]} c={c} />
      <Bit at={[0, 2, 1.05]} size={[1.2, 0.26, 0.3]} c="#7b6a78" />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Bit at={[k * 0.65, 3.9, 0.96]} size={[0.5, 0.36, 0.05]} c="#ff9a2e" />
          <Bit at={[k * 1.2, 3.4, 0]} size={[0.3, 1.7, 0.7]} c={c} />
        </group>
      ))}
      <Bit at={[0, 5.1, -0.1]} size={[1.9, 0.7, 1.82]} c="#a8473a" />
    </group>
  );
}

export function Lake() {
  return (
    <>
      <Lava at={[27.4, 0.42, 19]} size={[21.4, 25.6]} />
      <Lava at={[9.7, 0.42, 8.3]} size={[5, 4.4]} />
      <Embers at={[27, 0.7, 18]} size={[18, 22]} n={26} />
      <group userData={fades}>
        <Static>
          <Giant at={[20.4, 0, 12.6]} turn={0.7} s={0.9} />
          <Giant at={[39.6, 0, 9]} turn={-1.2} s={1.15} />
          <Giant at={[20.6, 0, 26.4]} turn={1.1} s={0.75} />
          <Giant at={[-0.8, 0, 16.8]} turn={1.3} />
          {([[33, 2, 2.4, 6], [40.4, 18, 2.6, 7], [40.6, 27, 2.4, 5], [0.6, 29, 2.2, 5], [16, -1.4, 2.8, 6.6], [25, -1.8, 2.8, 7.6], [8, 17.6, 1.6, 2.6], [40.6, 34.4, 1.8, 3]] as const).map(([x, z, r, h], i) => (
            <Tube key={i} at={[x, h / 2 - 0.4, z]} r={r * 0.6} r2={r} h={h + 0.8} c={stone(i % 2 ? DARK : "#7a6470")} n={8} />
          ))}
          {[[36, 12.6], [22, 18.6], [36.6, 21], [23.6, 8.6]].map(([x, z], i) => (
            <Rock key={i} at={[x, 0.4, z]} r={0.7} c="#5a4450" turn={i} />
          ))}
        </Static>
      </group>
      {[[3, 38], [17.4, 37.4], [2.2, 9]].map(([x, z]) => (
        <Torch key={x} at={[x, 0, z]} h={2.2} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the crater

export function Crater({ piece }: { piece: CraterPiece }) {
  const fountain = useRef<THREE.Group>(null);
  const pool = useRef<THREE.Mesh>(null);
  const vents = useRef<(THREE.Group | null)[]>([]);
  const { hot, bright, smoke } = useMemo(
    () => ({ hot: new THREE.MeshBasicMaterial({ color: "#ff6a1a" }), bright: new THREE.MeshBasicMaterial({ color: "#ffd34d" }), smoke: new THREE.MeshBasicMaterial({ color: "#6a5560", transparent: true, opacity: 0.55, depthWrite: false }) }),
    [],
  );
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ map: repeated(lavaTexture(), 1, 1) }), []);
  useEffect(() => () => [hot, bright, smoke, glow].forEach((m) => m.dispose()), [hot, bright, smoke, glow]);
  const [x, y, z] = piece.at;
  const floor = y - 1.7;
  useFrame(({ clock }) => {
    const now = gameRefs.physTime;
    const t = sinceErupt(now);
    const g = grumble(now);
    glow.map!.offset.set(clock.elapsedTime * 0.03, 0);
    // It swells and brightens while it's getting ready to go.
    glow.color.setRGB(1 + g * 0.5, 0.85 + g * 0.6, 0.8 + g * 0.5);
    if (pool.current) {
      pool.current.position.y = floor + 0.04 + (g > 0 ? g * 0.16 + Math.sin(now * 30) * 0.02 * g : 0);
      pool.current.scale.setScalar(piece.throat * (1 + g * 0.22));
    }
    fountain.current?.children.forEach((c, i) => {
      const s = t < 4 ? t - (i % 9) * 0.11 : -1;
      // (Spitting a bit, beforehand.)
      const spit = g > 0.05 && i < 8 ? (now * 1.7 + i / 8) % 1 : -1;
      const a = i * 2.4;
      const out = 0.6 + (i % 5) * 0.8;
      if (s > 0) {
        c.visible = true;
        c.position.set(Math.cos(a) * out * s, 15 * s * (0.7 + (i % 4) * 0.13) - 5.4 * s * s, Math.sin(a) * out * s);
        c.scale.setScalar(Math.max(0.05, 1.6 - s * 0.5));
      } else if (spit > 0) {
        c.visible = true;
        c.position.set(Math.cos(a) * spit * 0.8, (4 * spit - 4.4 * spit * spit) * g * 1.4, Math.sin(a) * spit * 0.8);
        c.scale.setScalar(0.45);
      } else c.visible = false;
    });
    const v = sinceKnock("vented", now);
    piece.vents.forEach((_, i) => {
      const p = vents.current[i];
      if (!p) return;
      p.children.forEach((c, k) => {
        const u = (clock.elapsedTime * 0.5 + k / 3) % 1;
        c.position.y = u * 1.1;
        c.scale.setScalar((0.5 + u) * (v < 0.8 ? 2.2 : 1));
      });
    });
  });
  return (
    <>
      <mesh ref={pool} position={[x, floor + 0.04, z]} rotation={[-Math.PI / 2, 0, 0]} material={glow} userData={scenery}>
        <circleGeometry args={[1, 30]} />
      </mesh>
      <group ref={fountain} position={[x, floor, z]} userData={scenery}>
        {Array.from({ length: 44 }, (_, i) => (
          <mesh key={i} material={i % 3 ? hot : bright} visible={false}>
            <sphereGeometry args={[0.42, 9, 7]} />
          </mesh>
        ))}
      </group>
      {piece.vents.map((at, i) => (
        <group key={i} position={at} userData={scenery}>
          <Static>
            <Tube at={[0, 0.01, 0]} r={0.55} h={0.02} c="#3a2a33" n={18} />
            <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} material={hot}>
              <ringGeometry args={[0.18, 0.36, 7]} />
            </mesh>
          </Static>
          <group ref={(g) => void (vents.current[i] = g)}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} material={smoke}>
                <sphereGeometry args={[0.16, 8, 6]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </>
  );
}

/** The mountainside, and the raft with everybody already on it. */
export function CraterSide() {
  const crowd = useRef<THREE.Group>(null);
  const sail = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = grumble(gameRefs.physTime) + (sinceErupt(gameRefs.physTime) < 2 ? 1 : 0);
    // Hopping up and down, the more it grumbles.
    crowd.current?.children.forEach((c, i) => {
      c.position.y = Math.abs(Math.sin(t * (4 + g * 5) + i * 1.3)) * (0.05 + Math.min(1, g) * 0.3);
    });
    if (sail.current) sail.current.scale.x = 1 + Math.sin(t * 1.8) * 0.05;
  });
  const slope = useMemo(() => {
    const g = new THREE.CylinderGeometry(10.5, 17.5, 6.9, 44, 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) continue;
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 9 + 1);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => slope.dispose(), [slope]);
  return (
    <>
      <group userData={scenery}>
        <mesh geometry={slope} position={[24, 3.02, 11]} material={stone("#a08894", 8, 1)} receiveShadow />
      </group>
      {/* What's run down the side of it. */}
      <Lava at={[8.4, 0.12, 35.4]} size={[3, 7]} speed={0.08} pool />
      <Lava at={[14.8, 0.13, 34.8]} size={[10.4, 7]} speed={0.08} pool />
      <Lava at={[30.4, 0.12, 31]} size={[4.4, 6]} speed={0.08} pool />
      <Embers at={[13, 0.4, 35]} size={[10, 5]} n={14} />
      <Embers at={[24, 5, 11]} size={[7, 7]} n={14} />
      <group userData={fades}>
        <Static>
          {([[0, 33.4, 1.6, 4], [0.6, 41, 1.6, 3.4], [30, 28, 2, 4.2], [24, 34.4, 1.9, 2.8], [0, 26, 1.8, 5.4], [6, 46.4, 1.5, 2]] as const).map(([x, z, r, h], i) => (
            <Tube key={i} at={[x, h / 2 - 0.4, z]} r={r * 0.6} r2={r} h={h + 0.8} c={stone(i % 2 ? DARK : "#7a6470")} n={8} />
          ))}
          <Palm at={[30.6, 0, 36.4]} h={5.6} lean={0.7} turn={0.6} />
          <Palm at={[13.6, 0, 46]} h={5} lean={0.7} turn={3.8} />
        </Static>
      </group>
      {/* The last boat. */}
      <group position={[0, 0.2, 0]} userData={scenery}>
        <Static>
          {Array.from({ length: 6 }, (_, i) => (
            <Log key={i} at={[22.2, 0.02, 38.5 + i * 1.08]} r={0.24} l={10.4 + Math.sin(i * 4) * 0.4} />
          ))}
          <Tube at={[26.2, 2.4, 43.95]} r={0.08} r2={0.12} h={4.8} c="#9a6c42" n={8} />
          <Tube at={[26.2, 4, 43.95]} r={0.05} h={2.6} rot={[0, 0, Math.PI / 2]} c="#9a6c42" n={6} />
          <Bit at={[27.6, 0.5, 39.6]} size={[0.8, 0.7, 0.8]} c={planks} />
          <Bit at={[27.7, 0.42, 40.6]} size={[0.6, 0.5, 0.6]} rot={[0, 0.4, 0]} c={planks} />
        </Static>
        <mesh ref={sail} position={[26.2, 2.95, 44]} material={toon("#ff6a5a")}>
          <boxGeometry args={[2.3, 1.9, 0.04]} />
        </mesh>
      </group>
      <group ref={crowd} position={[0, 0.2, 0]} userData={scenery}>
        <group>
          <group position={[27.5, 0.85, 39.6]} rotation={[0, -1.7, 0]}>
            <Static>
              <Monkey scale={0.8} />
            </Static>
          </group>
        </group>
        <group>
          <group position={[24.4, 0.3, 44.1]} rotation={[0, Math.PI, 0]}>
            <Static>
              <Crab scale={0.9} />
            </Static>
          </group>
        </group>
        <group>
          <group position={[22.8, 0.3, 44.2]} rotation={[0, Math.PI, 0]}>
            <Static>
              <Crab scale={0.7} c="#ff8a5a" />
            </Static>
          </group>
        </group>
        <group>
          {/* The turtle, with his bag. */}
          <group position={[27.6, 0.3, 42]} rotation={[0, -1.5, 0]}>
            <Static>
              <Blob at={[0, 0.2, 0]} r={0.4} c="#4f9a68" scale={[1, 0.6, 1.15]} />
              <Blob at={[0, 0.2, 0.56]} r={0.15} c="#a8d08a" />
              {[-1, 1].map((k) => (
                <Blob key={k} at={[k * 0.07, 0.26, 0.67]} r={0.03} c="#1c2a22" />
              ))}
              <Bit at={[0, 0.55, -0.05]} size={[0.4, 0.28, 0.3]} c="#c9622e" />
            </Static>
          </group>
        </group>
      </group>
    </>
  );
}
