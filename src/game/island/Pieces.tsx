"use client";

// The island's playing pieces. What they do to a ball is in rules.ts; this is
// what they look like while they do it (the same clock drives both).
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BuoyPiece, IslandBankLook, IslandPiece, IslandPropPiece, ShellsPiece, SurfboardPiece, WavePiece } from "../holes/islandTypes";
import type { Vec3 } from "../holes/types";
import { GROUND_Y } from "../constants";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { logEndTexture, plankTexture, repeated } from "../textures";
import { islandFx, sinceIsland } from "./fx";
import { SEA, runUp, shellsAt, waterAt, waterline, waveAt } from "./clock";
import { BOARD, CLAW, PIPE, crabWay } from "./rules";
import { boardTexture, driftwoodTexture, duneTexture } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const scenery = { noCam: true, noFade: true };

type Mat = string | THREE.Material | THREE.Material[];
const mat = (c: Mat) => (typeof c === "string" ? toon(c) : c);
export function Bit({ at, size, c, rot = [0, 0, 0] }: { at: Vec3; size: Vec3; c: Mat; rot?: Vec3 }) {
  return (
    <mesh position={at} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}
export function Tube({ at, r, r2 = r, h, c, rot = [0, 0, 0], n = 10 }: { at: Vec3; r: number; r2?: number; h: number; c: Mat; rot?: Vec3; n?: number }) {
  return (
    <mesh position={at} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2, h, n]} />
    </mesh>
  );
}
export function Blob({ at, r, c, scale = [1, 1, 1], rot = [0, 0, 0] }: { at: Vec3; r: number; c: Mat; scale?: Vec3; rot?: Vec3 }) {
  return (
    <mesh position={at} scale={scale} rotation={rot} material={mat(c)} castShadow receiveShadow>
      <sphereGeometry args={[r, 14, 10]} />
    </mesh>
  );
}
export function Rock({ at, r, c = "#8b7d78", scale = [1, 0.7, 1], turn = 0 }: { at: Vec3; r: number; c?: string; scale?: Vec3; turn?: number }) {
  return (
    <mesh position={at} scale={scale} rotation={[0.2, turn, 0.1]} material={toon(c)} castShadow receiveShadow>
      <dodecahedronGeometry args={[r, 0]} />
    </mesh>
  );
}
const driftwood = () => [toonMap(driftwoodTexture()), toonMap(logEndTexture(), "#fff2e2"), toonMap(logEndTexture(), "#fff2e2")];
/** A log lying along x. */
export function Log({ at, r, l, turn = 0 }: { at: Vec3; r: number; l: number; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Tube at={[0, 0, 0]} r={r} r2={r * 1.08} h={l} rot={[0, 0, Math.PI / 2]} c={driftwood()} n={12} />
    </group>
  );
}

// ------------------------------------------------------------------ palms

const frond = (() => {
  // A curved leaf, along +z, drooping.
  const g = new THREE.BufferGeometry();
  const v: number[] = [];
  const ix: number[] = [];
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const w = 0.3 * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) + 0.01;
    const y = 0.32 * Math.sin(u * 2) - u * u * 1.05;
    const z = u * 2.3;
    v.push(-w, y - w * 0.5, z, 0, y, z, w, y - w * 0.5, z);
    if (i < n) {
      const a = i * 3;
      ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  // (Both sides show.)
  ix.push(...ix.slice().reverse());
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  // (The two faces' normals cancel out: light it from above.)
  const nn = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < nn.count; i++) nn.setXYZ(i, (i % 3) - 1, 1.4, 0.4);
  g.normalizeNormals();
  return g;
})();

export function Palm({ at, h = 5, lean = 0.5, turn = 0, nuts = true }: { at: Vec3; h?: number; lean?: number; turn?: number; nuts?: boolean }) {
  const n = 7;
  const bend = (u: number): Vec3 => [lean * h * 0.35 * u * u, h * u, 0];
  const top = bend(1);
  return (
    <group position={at} rotation={[0, turn, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = bend(i / n);
        const b = bend((i + 1) / n);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return <Tube key={i} at={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} r={0.15 - i * 0.008} r2={0.21 - i * 0.011} h={len + 0.04} rot={[0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])]} c={i % 2 ? "#a97b52" : "#94683f"} n={8} />;
      })}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} geometry={frond} position={[top[0], top[1] + 0.05, 0]} rotation={[i % 2 ? -0.28 : 0.14, (i / 11) * Math.PI * 2, 0, "YXZ"]} scale={[1, 1, 0.85 + (i % 3) * 0.14]} material={toon(["#3f9a4c", "#58b356", "#2f8646"][i % 3])} castShadow />
      ))}
      {nuts && [0, 2.1, 4.2].map((a) => <Blob key={a} at={[top[0] + Math.cos(a) * 0.2, top[1] - 0.14, Math.sin(a) * 0.2]} r={0.15} c="#7a4f2c" />)}
    </group>
  );
}

const Grass = ({ at, s = 1 }: { at: Vec3; s?: number }) => (
  <group position={at} scale={s}>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[Math.sin(i * 2.4) * 0.1, 0.22, Math.cos(i * 2.4) * 0.1]} rotation={[Math.cos(i * 2.4) * 0.4, 0, -Math.sin(i * 2.4) * 0.4]} material={toon(i % 2 ? "#7fae4e" : "#94bf5c")}>
        <coneGeometry args={[0.035, 0.55, 4]} />
      </mesh>
    ))}
  </group>
);

// ------------------------------------------------------------------ the banks

/** What's in front (what you play off), and what's heaped behind it. `s` is how far the corner's cut back; it faces +z. */
function BankDressing({ look, s }: { look: IslandBankLook; s: number }) {
  if (look === "nest")
    return (
      <>
        {/* A turtle's nest, and the turtle. */}
        <Blob at={[-s * 0.18, 0.02, -0.1]} r={0.5} c="#d9a964" scale={[1.2, 0.3, 1]} />
        {[[-0.1, 0.1], [0.06, 0.16], [0.02, -0.02], [-0.04, 0.05]].map(([x, z], i) => (
          <Blob key={i} at={[-s * 0.18 + x, 0.19 + (i === 3 ? 0.08 : 0), -0.05 + z]} r={0.1} c="#fff8ea" />
        ))}
        <group position={[s * 0.17, 0.1, 0.05]} rotation={[0, -0.6, 0]}>
          <Blob at={[0, 0.12, 0]} r={0.36} c="#4f9a68" scale={[1, 0.55, 1.15]} />
          <Blob at={[0, 0.17, 0]} r={0.28} c="#7cc07a" scale={[1, 0.6, 1.1]} />
          <Blob at={[0, 0.14, 0.5]} r={0.13} c="#a8d08a" />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Blob at={[k * 0.05, 0.19, 0.6]} r={0.025} c="#1c2a22" />
              <Blob at={[k * 0.38, 0.03, 0.24]} r={0.16} c="#a8d08a" scale={[1.3, 0.3, 0.6]} rot={[0, k * 0.5, 0]} />
              <Blob at={[k * 0.28, 0.03, -0.34]} r={0.11} c="#a8d08a" scale={[1, 0.3, 0.8]} />
            </group>
          ))}
        </group>
        <Grass at={[0, 0, -s * 0.17]} />
      </>
    );
  if (look === "castle")
    return (
      <>
        {[-0.3, 0, 0.3].map((k, i) => (
          <Tower key={k} at={[k * s * 0.7, 0, i === 1 ? -s * 0.1 : 0]} r={0.23} h={i === 1 ? 0.95 : 0.6} flag={i === 1} />
        ))}
        <Bit at={[0, 0.17, 0.02]} size={[s * 0.42, 0.34, 0.2]} c="#e9bd74" />
      </>
    );
  if (look === "reef")
    return (
      <>
        <Rock at={[-s * 0.16, 0.15, -0.1]} r={0.48} c="#7f8b94" />
        <Rock at={[s * 0.15, 0.1, 0]} r={0.36} c="#93a0a6" turn={1} />
        {/* Coral, and a starfish on it. */}
        {[[-0.02, "#ff7f7a"], [0.3, "#ffb05c"], [-0.36, "#c98be0"]].map(([x, c], i) => (
          <group key={i} position={[(x as number) * s, 0, 0.12]}>
            {[-0.5, 0, 0.5].map((a) => (
              <group key={a} rotation={[0, i, a]}>
                <Tube at={[0, 0.24, 0]} r={0.035} r2={0.06} h={0.5} c={c as string} n={6} />
                <Blob at={[0, 0.5, 0]} r={0.06} c={c as string} />
              </group>
            ))}
          </group>
        ))}
        <Starfish at={[-s * 0.13, 0.5, 0.18]} rot={[0.9, 0, 0]} />
      </>
    );
  return (
    <>
      <Log at={[0.1, 0.17, -0.12]} r={0.17} l={s * 0.55} turn={0.16} />
      <Tube at={[s * 0.15, 0.45, -0.1]} r={0.04} r2={0.09} h={0.75} rot={[0.3, 0, -0.5]} c={driftwood()} n={7} />
      <Grass at={[-s * 0.24, 0, -0.05]} s={1.2} />
      <Grass at={[s * 0.05, 0, -s * 0.2]} />
      <group position={[-s * 0.1, 0.38, -0.05]}>
        <Crab scale={0.55} />
      </group>
    </>
  );
}

function Tower({ at, r, h, flag }: { at: Vec3; r: number; h: number; flag?: boolean }) {
  return (
    <group position={at}>
      <Tube at={[0, h / 2, 0]} r={r * 0.86} r2={r} h={h} c="#efc680" n={14} />
      <Tube at={[0, h + 0.05, 0]} r={r} h={0.1} c="#e2b266" n={14} />
      {Array.from({ length: 6 }, (_, i) => (
        <Bit key={i} at={[Math.cos(i * 1.047) * r * 0.84, h + 0.14, Math.sin(i * 1.047) * r * 0.84]} size={[0.09, 0.1, 0.09]} rot={[0, -i * 1.047, 0]} c="#efc680" />
      ))}
      {flag && (
        <>
          <Tube at={[0, h + 0.4, 0]} r={0.018} h={0.62} c="#8a5a34" n={5} />
          <Bit at={[0.14, h + 0.61, 0]} size={[0.27, 0.17, 0.015]} c="#ff5a5a" />
        </>
      )}
    </group>
  );
}

function Starfish({ at, rot = [0, 0, 0], c = "#ff8a4c" }: { at: Vec3; rot?: Vec3; c?: string }) {
  return (
    <group position={at} rotation={rot}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Blob key={i} at={[Math.sin(i * 1.257) * 0.12, 0.03, Math.cos(i * 1.257) * 0.12]} r={0.1} c={c} scale={[0.5, 0.35, 1.3]} rot={[0, i * 1.257, 0]} />
      ))}
      <Blob at={[0, 0.045, 0]} r={0.08} c={c} scale={[1, 0.6, 1]} />
    </group>
  );
}

/** (The corner's at the origin; its walls run off along -x and -z.) */
function Bank({ size, look }: { size: number; look: IslandBankLook }) {
  const h = 0.4;
  const [prism] = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.1, -0.1], [-size - 0.02, -0.1], [0.1, size + 0.02]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return [g];
  }, [size]);
  const long = size * Math.SQRT2;
  const m = size * 0.27;
  const sand = useMemo(() => toonMap(repeated(duneTexture(), 0.4, 0.4)), []);
  return (
    <group userData={scenery}>
      <Static>
        <mesh geometry={prism} material={sand} castShadow receiveShadow />
        {/* The log along its front: this is what you're aiming at. */}
        <group position={[-size / 2, 0, -size / 2]} rotation={[0, (-Math.PI * 3) / 4, 0]}>
          <Log at={[0, 0.16, -0.06]} r={0.16} l={long - 0.1} />
          <Log at={[0.05, 0.43, -0.09]} r={0.14} l={long - 0.55} />
        </group>
        <group position={[-m, h, -m]} rotation={[0, (-Math.PI * 3) / 4, 0]}>
          <BankDressing look={look} s={size} />
        </group>
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ crabs

/** A crab, facing +z. Its legs are still: whoever moves it can wiggle the group. */
export function Crab({ scale = 1, c = "#f0563f", holding }: { scale?: number; c?: string; holding?: boolean }) {
  return (
    <group scale={scale}>
      <Blob at={[0, 0.2, 0]} r={0.28} c={c} scale={[1.25, 0.6, 0.9]} />
      <Blob at={[0, 0.15, 0.06]} r={0.24} c="#ffb694" scale={[1.1, 0.45, 0.9]} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Tube at={[k * 0.1, 0.4, 0.17]} r={0.02} h={0.18} c={c} n={5} />
          <Blob at={[k * 0.1, 0.52, 0.18]} r={0.065} c="#ffffff" />
          <Blob at={[k * 0.1, 0.525, 0.235]} r={0.03} c="#1d1a24" />
          {[-0.12, 0.02, 0.16].map((z, i) => (
            <Tube key={z} at={[k * 0.38, 0.12, -z]} r={0.022} r2={0.035} h={0.34} rot={[(i - 1) * 0.3, 0, k * 1.05]} c={c} n={5} />
          ))}
          <Tube at={[k * 0.34, 0.2, 0.25]} r={0.045} h={0.26} rot={[0.9, 0, k * -0.5]} c={c} n={6} />
          <group position={holding ? [k * 0.2, 0.4, 0.5] : [k * 0.38, 0.28, 0.4]} rotation={[0, holding ? k * -0.7 : 0, 0]}>
            <Blob at={[0, 0, 0]} r={0.12} c={c} scale={[0.8, 0.7, 1.2]} />
            <Blob at={[k * -0.06, 0.03, 0.14]} r={0.06} c={c} scale={[0.6, 0.6, 1.5]} />
            <Blob at={[k * 0.06, 0.03, 0.13]} r={0.05} c={c} scale={[0.6, 0.6, 1.5]} />
          </group>
        </group>
      ))}
    </group>
  );
}

const shellGeometry = (() => {
  // A fat spiral, wound up to a point.
  const g = new THREE.LatheGeometry(
    Array.from({ length: 25 }, (_, i) => {
      const u = i / 24;
      const r = (1 - u) * 0.5 * (1 + 0.13 * Math.abs(Math.sin(u * Math.PI * 4)));
      return new THREE.Vector2(Math.max(0.001, r), u * 0.92);
    }),
    18,
  );
  return g;
})();

function HermitShell() {
  return (
    <Static>
      <mesh geometry={shellGeometry} material={toon("#ffd9b0")} castShadow receiveShadow />
      {[[0.485, 0.06], [0.42, 0.27], [0.3, 0.49], [0.17, 0.7]].map(([r, y], i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#ff9d7a" : "#e8736a")} castShadow>
          <torusGeometry args={[r, 0.045, 6, 20]} />
        </mesh>
      ))}
    </Static>
  );
}

/** How far in front of itself a crab holds a ball. */
const HOLD = 0.56;
/** How long the pipe's uncovered for a ball to go down it. */
const DOWN = PIPE.roll + PIPE.swirl + PIPE.in + 0.7;

function Shells({ piece }: { piece: ShellsPiece }) {
  const showcase = useContext(ShowcaseContext);
  const crabs = useRef<(THREE.Group | null)[]>([]);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const pipe = useRef<THREE.Group>(null);
  const runner = useRef<THREE.Group>(null);
  const way = useRef<{ at: number; go: (u: number) => Vec3 } | null>(null);
  const heading = useRef(0);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const right = showcase ? 1e6 : sinceIsland("shelled", t);
    // (They stop and watch while a ball goes down the pipe.)
    const s = shellsAt(piece, showcase ? 8 : right < DOWN ? islandFx.at : t);
    const wrong = showcase ? 1e6 : Math.min(sinceIsland("clawed", t), sinceIsland("peeked", t));
    const busy = wrong < CLAW.grab + CLAW.run + CLAW.bow + 0.8;
    // (Whichever's got the ball: the nearest to where it went in.)
    const near = s.at.map((c) => Math.hypot(c.x - islandFx.from[0], c.z - islandFx.from[2]));
    s.at.forEach((c, i) => {
      const g = crabs.current[i];
      const lid = lids.current[i];
      if (!g || !lid) return;
      const moving = s.phase === "shuffle";
      g.position.set(c.x, 0.02 + (moving ? Math.abs(Math.sin(t * 22 + i)) * 0.05 : 0), c.z);
      g.rotation.z = moving ? Math.sin(t * 22 + i * 2) * 0.06 : Math.sin(t * 1.7 + i * 2) * 0.02;
      // Hop back off the pipe, and on again after.
      const off = i === 0 && right < DOWN ? ease(right / 0.35) * (1 - ease((right - DOWN + 0.4) / 0.35)) : 0;
      const lift = Math.max(i === 0 ? s.lift : 0, off * 0.35);
      g.position.z -= off * 1.05;
      g.position.y += Math.sin(off * Math.PI) * 0.35;
      lid.position.y = 0.16 + lift * 0.85;
      lid.rotation.x = -lift * 0.45;
      g.visible = !(busy && near[i] === Math.min(...near));
      if (i === 0 && pipe.current) {
        // Only there to be seen when the shell's up. (No peeking from a low angle.)
        pipe.current.visible = lift > 0.03 || off > 0;
        pipe.current.position.set(c.x, 0.012, c.z);
      }
    });
    if (runner.current) {
      runner.current.visible = busy;
      if (busy) {
        const at = islandFx.at;
        if (way.current?.at !== at) heading.current = 0;
        if (way.current?.at !== at) way.current = { at, go: crabWay(piece, islandFx.from, useGame.getState().hole.tee) };
        const u = clamp((wrong - CLAW.grab) / CLAW.run);
        const p = way.current.go(u);
        const q = way.current.go(Math.min(1, u + 0.02));
        // Sideways, as crabs do, holding the ball out in front; then round to face you for a bow.
        const run = u < 0.98 && u > 0 ? Math.atan2(q[0] - p[0], q[2] - p[2]) + Math.PI / 2 : 0;
        heading.current += Math.atan2(Math.sin(run - heading.current), Math.cos(run - heading.current)) * Math.min(1, dt * 9);
        const h = heading.current;
        const bow = Math.sin(clamp((wrong - CLAW.grab - CLAW.run) / (CLAW.bow + 0.4)) * Math.PI);
        runner.current.position.set(p[0] - Math.sin(h) * HOLD, 0.02 + (u > 0 && u < 1 ? Math.abs(Math.sin(u * 40)) * 0.04 : 0), p[2] - Math.cos(h) * HOLD);
        runner.current.rotation.set(bow * 0.45, h, 0, "YXZ");
      }
    }
  });
  return (
    <>
      <group ref={pipe} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={toon("#2b1d1a")}>
          <circleGeometry args={[0.2, 20]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={toon("#8fae4e")} position={[0, 0.03, 0]}>
          <torusGeometry args={[0.22, 0.05, 8, 20]} />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <group key={i} ref={(g) => void (crabs.current[i] = g)} position={[piece.at[0] + (i - 1) * piece.gap, 0, piece.at[2]]}>
          <Static>
            <Crab scale={0.92} />
          </Static>
          <group ref={(g) => void (lids.current[i] = g)} position={[0, 0.16, -0.12]}>
            <HermitShell />
          </group>
        </group>
      ))}
      <group ref={runner} visible={false}>
        <Static>
          <Crab scale={0.92} holding />
          <group position={[0, 0.16, -0.2]} rotation={[-0.5, 0, 0]} scale={0.95}>
            <mesh geometry={shellGeometry} material={toon("#ffd9b0")} castShadow />
          </group>
        </Static>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the waves

/** A sheet of water over the wet sand, foam along its front. */
function Wave({ piece }: { piece: WavePiece }) {
  const [x1, , x2, z2] = piece.wet;
  const W = 28.4;
  const N = 64;
  const mid = (x1 + x2) / 2;
  const { sheet, foam, sheetMat, foamMat, lip, lipMat } = useMemo(() => {
    const strip = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 6), 3));
      const ix: number[] = [];
      for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      g.setIndex(ix);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(mid, 0, z2), 60);
      return g;
    };
    return {
      sheet: strip(),
      foam: strip(),
      lip: strip(),
      sheetMat: new THREE.MeshBasicMaterial({ color: "#8fe0da", transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
      foamMat: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide }),
      lipMat: new THREE.MeshBasicMaterial({ color: "#c4f4ee", transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
    };
  }, [mid, z2]);
  useFrame(() => {
    const t = gameRefs.physTime;
    const called = t - islandFx.buoy;
    // (The buoy's goes right up the beach. It's for show: only other people's balls are taken by it.)
    const big = called >= 0 && called < SEA.up + SEA.hang + SEA.back;
    const w = { since: big ? called : waveAt(t).since, big };
    const edge = (x: number) => (big ? piece.wet[3] - runUp(called) * 7.2 : waterline(piece, x, t));
    const up = w.since < SEA.up;
    const a = sheet.attributes.position as THREE.BufferAttribute;
    const f = foam.attributes.position as THREE.BufferAttribute;
    const l = lip.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) {
      const x = mid - W / 2 + (W * i) / N;
      const wob = Math.sin(x * 1.3 + t * 0.8) * 0.12 + Math.sin(x * 2.9 - t) * 0.07;
      // (It fades out past the ends of the straight.)
      const off = Math.max(0, Math.abs(x - mid) - 12.7) * 2.6;
      const reach = z2 - edge(x);
      const held = !big && x > piece.lee[0] && x < piece.lee[2] && reach > 3;
      const z = z2 - Math.max(-0.35, reach + (held ? 0 : wob * Math.min(1, reach)) - off);
      a.setXYZ(i * 2, x, 0.022, z);
      a.setXYZ(i * 2 + 1, x, 0.014, z2 + 0.08);
      const wide = (w.big ? 0.5 : 0.36) * (0.8 + 0.35 * Math.sin(x * 4.1 + t * 1.5));
      f.setXYZ(i * 2, x, 0.03, z - 0.04);
      f.setXYZ(i * 2 + 1, x, 0.03, z + wide);
      // The body of the wave, standing up behind its front as it runs in.
      const tall = up ? (w.big ? 0.5 : 0.24) * Math.sin(clamp(w.since / SEA.up) * Math.PI) * Math.max(0, 1 - off) : 0;
      l.setXYZ(i * 2, x, 0.03 + tall, z + 0.25 + tall * 0.3);
      l.setXYZ(i * 2 + 1, x, 0.02, z + 1.5);
    }
    a.needsUpdate = f.needsUpdate = l.needsUpdate = true;
    foamMat.opacity = 0.35 + 0.6 * runUp(w.since);
    lipMat.opacity = up ? 0.8 : 0;
  });
  return (
    <group userData={scenery}>
      <mesh geometry={sheet} material={sheetMat} renderOrder={2} />
      <mesh geometry={lip} material={lipMat} renderOrder={3} />
      <mesh geometry={foam} material={foamMat} renderOrder={4} />
      <Coconut piece={piece} />
    </group>
  );
}

/** A coconut the sea's playing with. It goes where the water takes it, by the same rules as a ball: along the shore, round the wreck and in towards the cup. */
function Coconut({ piece }: { piece: WavePiece }) {
  const g = useRef<THREE.Group>(null);
  const way = useMemo(() => {
    // (Worked out once: from the moment a wave breaks.)
    const pts: [number, number][] = [];
    let x = 8.6;
    let z = 13.1;
    let vx = 2;
    let vz = 0;
    const dt = 1 / 60;
    for (let t = 0.12; t < SEA.swell; t += dt) {
      const w = waterAt(piece, x, z, t);
      if (!w?.coming) {
        vx *= 1 - 0.6 * dt;
        vz *= 1 - 3 * dt;
      } else {
        vx += (w.x - vx) * SEA.grip * dt;
        vz += (w.z - vz) * SEA.grip * dt;
      }
      x += vx * dt;
      z += vz * dt;
      if (x > 8 && x < piece.lee[2] - 0.6) z = Math.max(z, piece.lee[3] + 0.32);
      pts.push([x, z]);
    }
    return pts;
  }, [piece]);
  useFrame(() => {
    if (!g.current) return;
    const { n, since } = waveAt(gameRefs.physTime);
    // Every third wave has it.
    const i = Math.floor((since - 0.12) * 60);
    const on = n % 3 === 0 && i >= 0 && i < way.length;
    g.current.visible = on;
    if (!on) return;
    const [x, z] = way[i];
    const fade = Math.min(1, i / 12, (way.length - i) / 20);
    g.current.position.set(x, 0.12 + Math.sin(since * 9) * 0.03, z);
    g.current.rotation.set(z * 5, 0, -x * 5);
    g.current.scale.setScalar(Math.max(0.01, fade));
  });
  return (
    <group ref={g} visible={false}>
      <Blob at={[0, 0, 0]} r={0.15} c="#7a4f2c" />
      {[-0.5, 0, 0.5].map((a) => (
        <Blob key={a} at={[Math.sin(a) * 0.1, 0.08, 0.115]} r={0.025} c="#2c1a10" />
      ))}
    </group>
  );
}

function Buoy({ piece }: { piece: BuoyPiece }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime - islandFx.buoy;
    if (g.current) g.current.rotation.z = 0.1 + (t >= 0 && t < 2.5 ? Math.sin(t * 16) * 0.28 * Math.exp(-t * 1.6) : 0);
  });
  const r = piece.radius;
  return (
    <group position={piece.at}>
      <group ref={g}>
        <Static>
          <Tube at={[0, 0.16, 0]} r={r} r2={r * 0.85} h={0.36} c="#ff5a4a" n={18} />
          <Tube at={[0, 0.37, 0]} r={r * 0.96} h={0.08} c="#fff4e4" n={18} />
          <Tube at={[0, 0.75, 0]} r={0.08} r2={r * 0.72} h={0.7} c="#ff5a4a" n={6} />
          <Tube at={[0, 0.72, 0]} r={0.16} r2={0.22} h={0.13} c="#fff4e4" n={6} />
          <Blob at={[0, 1.15, 0]} r={0.12} c="#ffd34d" />
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the surfboard

function Surfboard({ piece }: { piece: SurfboardPiece }) {
  const g = useRef<THREE.Group>(null);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    const w = piece.width / 2;
    s.moveTo(0, -0.4);
    s.bezierCurveTo(w * 0.7, -0.3, w * 1.02, 0.5, w, 1.3);
    s.bezierCurveTo(w * 0.95, 2.1, w * 0.4, 2.8, 0, 3);
    s.bezierCurveTo(-w * 0.4, 2.8, -w * 0.95, 2.1, -w, 1.3);
    s.bezierCurveTo(-w * 1.02, 0.5, -w * 0.7, -0.3, 0, -0.4);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 12 });
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / piece.width + 0.5, (p.getY(i) + 0.4) / 3.4);
    geo.translate(0, 0, -0.025);
    return geo;
  }, [piece.width]);
  useFrame(() => {
    if (!g.current) return;
    const t = Math.min(sinceIsland("boarded", gameRefs.physTime), sinceIsland("overboard", gameRefs.physTime));
    // Bends back, and twangs.
    g.current.rotation.x = -0.12 - (t < BOARD.bend ? Math.sin((t / BOARD.bend) * Math.PI * 0.5) * 0.55 : t < 3 ? Math.cos((t - BOARD.bend) * 26) * 0.5 * Math.exp(-(t - BOARD.bend) * 3) : 0);
  });
  return (
    <group position={piece.at} rotation={[0, Math.atan2(piece.facing[0], piece.facing[1]), 0]} userData={{ fade: true, noCam: true }}>
      <group ref={g} rotation={[-0.12, 0, 0]}>
        <mesh geometry={geometry} material={toonMap(boardTexture())} castShadow receiveShadow />
      </group>
      <Blob at={[0, -0.02, 0]} r={0.5} c="#e6b873" scale={[1.5, 0.3, 0.8]} />
    </group>
  );
}

// ------------------------------------------------------------------ things to look at

/** What's left of your boat: on her side, a hole in her, and the mast over. */
function Boat() {
  const planks = toonMap(repeated(plankTexture(), 1.2, 0.8), "#ffe2c4");
  const hull = useMemo(() => {
    // Ribs along z, half round, pointed at the bow.
    const g = new THREE.BufferGeometry();
    const v: number[] = [];
    const uv: number[] = [];
    const ix: number[] = [];
    const n = 14;
    const m = 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const w = 1.25 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.22 + u * 0.78)), 0.6);
      const d = 1.05 - 0.15 * u;
      for (let k = 0; k <= m; k++) {
        const a = (k / m) * Math.PI;
        v.push(Math.cos(a) * w, 1.05 - Math.sin(a) * d + 0.35 * u * u, -2.3 + u * 4.7);
        uv.push(u * 4, (k / m) * 3);
      }
    }
    // (Two planks are stove in amidships.)
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) if (!(i > 4 && i < 8 && k > 6 && k < 9)) ix.push(i * (m + 1) + k, i * (m + 1) + k + 1, (i + 1) * (m + 1) + k, (i + 1) * (m + 1) + k, i * (m + 1) + k + 1, (i + 1) * (m + 1) + k + 1);
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, []);
  const wood = useMemo(() => {
    const k = (planks as THREE.MeshToonMaterial).clone();
    k.side = THREE.DoubleSide;
    return k;
  }, [planks]);
  const sail = useMemo(() => {
    const s = new THREE.Shape([[0, 0], [0, 2.3], [1.5, 0.15], [1.05, 0.3], [0.85, 0.02], [0.45, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  }, []);
  return (
    <group position={[0, GROUND_Y, 0]}>
      <group rotation={[0, 0.06, 0.34]} position={[0.1, -0.12, -0.2]}>
        <mesh geometry={hull} material={wood} castShadow receiveShadow />
        {/* Gunwales, thwarts and a red stripe. */}
        {[-1, 1].map((k) => (
          <Tube key={k} at={[k * 1.22, 1.2, -0.5]} r={0.07} h={2.8} rot={[Math.PI / 2 - 0.05, 0, 0]} c="#e8574c" n={7} />
        ))}
        {[-1.4, 0, 1.2].map((z) => (
          <Bit key={z} at={[0, 0.88, z]} size={[2, 0.08, 0.34]} c="#b98552" />
        ))}
        <Tube at={[0.1, 2, -0.4]} r={0.07} r2={0.1} h={2.8} rot={[0.1, 0, 0.2]} c="#a8764a" n={8} />
        <mesh geometry={sail} position={[-0.2, 1.1, -0.34]} rotation={[0, 0.5, 0.2]} material={toon("#fff6e2")} castShadow />
        <Tube at={[-0.62, 3.0, -0.05]} r={0.03} h={0.1} c="#fff" n={6} />
      </group>
      {/* What came ashore with you. */}
      <Bit at={[-1.35, 0.28, -2.1]} size={[0.6, 0.56, 0.6]} rot={[0, 0.4, 0]} c={toonMap(plankTexture())} />
      <Bit at={[1.4, 0.24, -1.9]} size={[0.48, 0.48, 0.48]} rot={[0, -0.3, 0.12]} c={toonMap(plankTexture())} />
      <Tube at={[1.45, 0.3, 1.7]} r={0.26} h={0.62} rot={[0, 0.3, Math.PI / 2]} c="#a8703f" n={12} />
      <mesh position={[-1.35, 0.2, 1.75]} rotation={[-1.25, 0.2, 0]} material={toon("#fff4e6")} castShadow>
        <torusGeometry args={[0.32, 0.1, 8, 20]} />
      </mesh>
    </group>
  );
}

/** The one in the middle of the fairway. */
function Castle() {
  return (
    <>
      <Tube at={[0, 0.16, 0]} r={0.74} r2={0.8} h={0.34} c="#e9bd74" n={20} />
      {[0, 1, 2, 3].map((i) => (
        <Tower key={i} at={[Math.cos(i * 1.571 + 0.78) * 0.5, 0.2, Math.sin(i * 1.571 + 0.78) * 0.5]} r={0.19} h={0.5} />
      ))}
      <Tower at={[0, 0.3, 0]} r={0.27} h={0.72} flag />
      <Bit at={[0, 0.3, 0.72]} size={[0.24, 0.32, 0.06]} c="#8a5a34" />
      <Blob at={[0.3, 0.36, 0.62]} r={0.08} c="#fff1dc" scale={[1, 1, 0.5]} />
      <Blob at={[-0.3, 0.36, 0.62]} r={0.08} c="#ffb0a0" scale={[1, 1, 0.5]} />
    </>
  );
}

/** Where the crabs' pipe comes out: a bamboo elbow sticking out of the sand. */
function PipeEnd() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = sinceIsland("shelled", gameRefs.physTime) - (PIPE.roll + PIPE.swirl + PIPE.in + PIPE.under);
    if (g.current) g.current.scale.setScalar(t > -1 && t < 0.6 ? 1 + Math.max(0, Math.sin((t + 1) * 14)) * 0.08 : 1);
  });
  return (
    <group ref={g}>
      <Static>
        <Tube at={[0, 0.3, 0]} r={0.17} h={0.8} c="#9fbe5a" />
        <Tube at={[0, 0.68, 0.16]} r={0.17} h={0.5} rot={[Math.PI / 2 - 0.2, 0, 0]} c="#b3cf6a" />
        {[0.12, 0.5].map((y) => (
          <Tube key={y} at={[0, y, 0]} r={0.19} h={0.06} c="#7e9c42" />
        ))}
        <Tube at={[0, 0.635, 0.405]} r={0.13} h={0.02} rot={[Math.PI / 2 - 0.2, 0, 0]} c="#2b1d1a" />
      </Static>
    </group>
  );
}

/** A flat slab at the lagoon's edge, tipped up toward the far side. Runs along +z from its near end. */
function FlatRock() {
  const g = useMemo(() => {
    const s = new THREE.Shape([[-0.76, 0], [-0.7, 1.1], [-0.55, 1.86], [0.2, 1.8], [0.62, 1.84], [0.78, 1], [0.72, 0]].map(([x, z]) => new THREE.Vector2(x, z)));
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
    e.rotateX(Math.PI / 2);
    // Its top climbs like the ramp under the ball.
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.006 + 0.16 * ease(p.getZ(i) / 1.8));
    e.computeVertexNormals();
    return e;
  }, []);
  return (
    <>
      <mesh geometry={g} material={toon("#9aa3a8")} castShadow receiveShadow />
      <Rock at={[-0.75, -0.05, 1.9]} r={0.3} c="#7f8b90" />
      <Rock at={[0.8, -0.08, 1.7]} r={0.26} c="#8b979c" turn={2} />
    </>
  );
}

function Prop({ piece }: { piece: IslandPropPiece }) {
  const inner = () => {
    switch (piece.item) {
      case "bank":
        return <Bank size={piece.size ?? 2.4} look={piece.look ?? "driftwood"} />;
      case "pipe":
        return <PipeEnd />;
      case "boat":
        return (
          <Static>
            <Boat />
          </Static>
        );
      case "castle":
        return (
          <Static>
            <Castle />
          </Static>
        );
      case "flatrock":
        return (
          <Static>
            <FlatRock />
          </Static>
        );
      case "palm":
        return (
          <Static>
            <Palm at={[0, 0, 0]} />
          </Static>
        );
      case "rocks":
        return (
          <Static>
            <Rock at={[0, 0, 0]} r={0.5} />
          </Static>
        );
      case "starfish":
        return (
          <Static>
            <Starfish at={[0, 0, 0]} />
          </Static>
        );
    }
  };
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      {inner()}
    </group>
  );
}

export function IslandPieceView({ piece }: { piece: IslandPiece }) {
  switch (piece.kind) {
    case "wave":
      return <Wave piece={piece} />;
    case "buoy":
      return <Buoy piece={piece} />;
    case "shells":
      return <Shells piece={piece} />;
    case "surfboard":
      return <Surfboard piece={piece} />;
    case "isleprop":
      return <Prop piece={piece} />;
    case "lagoon":
      // (Its water's the same as the sea's: see Island.tsx.)
      return null;
  }
}
