"use client";

// The Wild West's own dressing: the small things that make each hole a place.
// Nothing here is solid. The still pieces are baked together; the rest (Live)
// keep time with whatever it is on the hole they belong to.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { WestDecorPiece } from "../holes/westTypes";
import { PALETTE, SANDSTONE, toon } from "../materials";
import { signTexture } from "../textures";
import { asStatic } from "../Static";
import { gameRefs } from "../refs";
import { useGame } from "../store";
import { play } from "../sfx";

type P = { piece: WestDecorPiece };
type V3 = [number, number, number];

/** The same scatter every time for the same spot. */
function dice(at: readonly number[], salt = 1) {
  let s = Math.abs(Math.round(at[0] * 971 + at[2] * 577 + salt * 131)) + 11;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const Box = ({ at, size, c, rot }: { at: V3; size: V3; c: string; rot?: V3 }) => (
  <mesh position={at} rotation={rot} material={toon(c)} castShadow receiveShadow>
    <boxGeometry args={size} />
  </mesh>
);
const Rod = ({ at, r, h, c, rot, top }: { at: V3; r: number; h: number; c: string; rot?: V3; top?: number }) => (
  <mesh position={at} rotation={rot} material={toon(c)} castShadow>
    <cylinderGeometry args={[top ?? r, r, h, 8]} />
  </mesh>
);

/** Painted or scattered on the ground: always wins over the floor under it. */
const decals = new Map<string, THREE.MeshBasicMaterial>();
function decal(color: string, opacity = 1, soft = false) {
  const key = `${color}${opacity}${soft}`;
  let m = decals.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    if (soft) m.alphaMap = blob();
    decals.set(key, m);
  }
  return m;
}
let blobTex: THREE.Texture | null = null;
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.5, "#777");
  g.addColorStop(1, "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (blobTex = new THREE.CanvasTexture(c));
}

/** Somebody from the town, about waist high to the buildings. */
function Folk({ coat, hat = "#3a2616", armRef }: { coat: string; hat?: string; armRef?: React.Ref<THREE.Group> }) {
  return (
    <group>
      {[-0.09, 0.09].map((x) => (
        <Box key={x} at={[x, 0.22, 0]} size={[0.13, 0.44, 0.15]} c="#3b3f52" />
      ))}
      <Box at={[0, 0.65, 0]} size={[0.38, 0.46, 0.22]} c={coat} />
      <Box at={[-0.24, 0.63, 0]} size={[0.1, 0.4, 0.12]} c={coat} />
      <group position={[0.24, 0.83, 0]} ref={armRef}>
        <Box at={[0, -0.2, 0]} size={[0.1, 0.4, 0.12]} c={coat} />
        <Box at={[0, -0.42, 0]} size={[0.09, 0.08, 0.1]} c="#d9a37c" />
      </group>
      <mesh position={[0, 1.02, 0]} material={toon("#d9a37c")} castShadow>
        <sphereGeometry args={[0.15, 10, 8]} />
      </mesh>
      <Rod at={[0, 1.11, 0]} r={0.29} h={0.03} c={hat} />
      <Rod at={[0, 1.2, 0]} r={0.16} top={0.12} h={0.17} c={hat} />
    </group>
  );
}

function StillItem({ piece }: P) {
  const rot = piece.rotation ?? 0;
  const s = piece.scale ?? 1;
  const [w, d] = piece.size ?? [1, 1];
  const n = piece.n ?? 10;
  const bits = useMemo(() => {
    const r = dice(piece.at, piece.item.length);
    return Array.from({ length: n }, () => [r(), r(), r(), r()]);
  }, [piece, n]);
  const pts = piece.points ?? [];
  const place = (children: React.ReactNode) => (
    <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
      {children}
    </group>
  );
  switch (piece.item) {
    case "rope": {
      // Posts with a sagging rope between them.
      const tubes = pts.slice(1).map((b, i) => {
        const a = new THREE.Vector3(...pts[i]).setY(pts[i][1] + 0.4);
        const c = new THREE.Vector3(...b).setY(b[1] + 0.4);
        const m = a.clone().lerp(c, 0.5);
        m.y -= 0.14;
        return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, c), 8, 0.018, 5, false);
      });
      return (
        <group>
          {pts.map((p, i) => (
            <Rod key={i} at={[p[0], p[1] + 0.12, p[2]]} r={0.045} h={0.66} c={PALETTE.woodDark} />
          ))}
          {tubes.map((g, i) => (
            <mesh key={i} geometry={g} material={toon("#cdb07a")} />
          ))}
        </group>
      );
    }
    case "snapped":
      // Boards that gave way.
      return place(
        bits.slice(0, 5).map(([a, b, c], i) => (
          <Box key={i} at={[(i - 2) * 0.24, 0.05 + a * 0.1, b * 0.3]} size={[0.2, 0.05, 0.7 + c * 0.5]} c={i % 2 ? PALETTE.wood : PALETTE.woodDark} rot={[0.3 + a * 0.5, (b - 0.5) * 0.5, 0.1]} />
        )),
      );
    case "dock":
      // A loading dock with the next load on it, stencilled up.
      return place(
        <>
          <Box at={[0, 0.5, 0]} size={[2.2, 0.12, 3.4]} c={PALETTE.wood} />
          {[-0.95, 0.95].flatMap((x) => [-1.5, 0, 1.5].map((z) => <Box key={`${x}${z}`} at={[x, 0.22, z]} size={[0.16, 0.45, 0.16]} c={PALETTE.woodDark} />))}
          {[[-0.5, -1, 0.56], [0.3, -0.9, 0.56], [-0.1, -0.95, 1.2], [0.4, 0.9, 0.56]].map(([x, z, y], i) => (
            <group key={i} position={[x, y, z]}>
              <Rod at={[0, 0.32, 0]} r={0.32} h={0.62} c="#8a5a2b" />
              <Rod at={[0, 0.18, 0]} r={0.335} h={0.05} c="#3c3f45" />
              <Rod at={[0, 0.48, 0]} r={0.335} h={0.05} c="#3c3f45" />
              <Box at={[0.31, 0.32, 0]} size={[0.04, 0.16, 0.24]} c="#f1e2c0" />
            </group>
          ))}
          <Box at={[-0.45, 0.8, 0.6]} size={[0.7, 0.5, 0.7]} c="#a9743d" rot={[0, 0.3, 0]} />
        </>,
      );
    case "straw":
      return place(
        bits.map(([a, b, c], i) => (
          <mesh key={i} position={[(a - 0.5) * w, 0.012, (b - 0.5) * d]} rotation={[-Math.PI / 2, 0, c * 6]} material={decal("#e2c05e", 0.9)}>
            <planeGeometry args={[0.22, 0.02]} />
          </mesh>
        )),
      );
    case "pebbles":
      return place(
        bits.map(([a, b, c], i) => (
          <mesh key={i} position={[(a - 0.5) * w, 0.02, (b - 0.5) * d]} rotation={[a * 3, b * 3, c * 3]} material={toon(i % 3 ? "#a5866a" : "#7f6a58")} castShadow>
            <dodecahedronGeometry args={[0.03 + c * 0.06, 0]} />
          </mesh>
        )),
      );
    case "stakes":
      return (
        <group>
          {pts.map((p, i) => (
            <group key={i} position={p} rotation={[0.06 * (i % 2 ? 1 : -1), i, 0.08]}>
              <Rod at={[0, 0.25, 0]} r={0.03} h={0.5} c="#d8c39a" />
              <Box at={[0, 0.42, 0]} size={[0.085, 0.09, 0.085]} c="#c8372d" />
            </group>
          ))}
        </group>
      );
    case "scrub":
      return place(
        bits.map(([a, b, c], i) => (
          <group key={i} position={[(a - 0.5) * w, 0, (b - 0.5) * d]} rotation={[0, c * 6, 0]}>
            {[-0.5, 0, 0.5].map((k) => (
              <mesh key={k} position={[k * 0.08, 0.09, 0]} rotation={[0, 0, -k * 0.9]} material={toon(i % 2 ? "#8c9a4a" : "#a89b52")}>
                <coneGeometry args={[0.03, 0.18 + c * 0.14, 4]} />
              </mesh>
            ))}
          </group>
        )),
      );
    case "nuggets":
      return place(
        bits.map(([a, b, c], i) => (
          <mesh key={i} position={[(a - 0.5) * w, b * 0.05, (c - 0.5) * d]} rotation={[a * 6, b * 6, 0]}>
            <dodecahedronGeometry args={[0.03 + b * 0.05, 0]} />
            <meshBasicMaterial color={i % 2 ? "#ffd44a" : "#ffb92e"} />
          </mesh>
        )),
      );
    case "coins":
      return place(
        <>
          {bits.map(([a, b, c], i) => (
            <Rod key={i} at={[(a - 0.5) * w, 0.012 + (i % 3) * 0.015, (b - 0.5) * d]} r={0.055} h={0.016} c={c > 0.5 ? "#f5c93b" : "#dba521"} />
          ))}
          <mesh position={[w * 0.3, 0.13, 0]} scale={[1, 1.1, 1]} material={toon("#c9ad7a")} castShadow>
            <sphereGeometry args={[0.15, 8, 7]} />
          </mesh>
          <Rod at={[w * 0.3, 0.3, 0]} r={0.05} top={0.09} h={0.08} c="#c9ad7a" />
        </>,
      );
    case "scorch":
      return place(
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={decal("#1c120b", 0.85, true)}>
            <planeGeometry args={[w, d]} />
          </mesh>
          {bits.map(([a, b, c], i) => (
            <Box key={i} at={[(a - 0.5) * w * 0.7, 0.03, (b - 0.5) * d * 0.7]} size={[0.07 + c * 0.08, 0.05, 0.08]} c="#8d5a3c" rot={[0, c * 6, 0]} />
          ))}
        </>,
      );
    case "strata":
      // Darker bands of rock low down in the canyon.
      return place(
        [0, 1, 2].map((i) => (
          <Box key={i} at={[0, 0.12 + i * 0.27, i * -0.06]} size={[w, 0.2, 0.12]} c={["#6d3a20", "#8c4c2a", SANDSTONE[3]][i]} />
        )),
      );
    case "marker":
      // A prospector's faded arrow, painted on the boards, and his claim post.
      return place(
        <>
          <mesh position={[0, 0.24, 0]} rotation={[0, 0, 0]} material={decal("#f3e2b8", 0.75)}>
            <planeGeometry args={[0.5, 0.06]} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[-0.2, 0.24 + k * 0.05, 0]} rotation={[0, 0, k * 0.7]} material={decal("#f3e2b8", 0.75)}>
              <planeGeometry args={[0.2, 0.05]} />
            </mesh>
          ))}
        </>,
      );
    case "flowers":
      return place(
        bits.map(([a, b, c], i) => (
          <group key={i} position={[(a - 0.5) * w, 0, (b - 0.5) * d]}>
            <Rod at={[0, 0.04, 0]} r={0.008} h={0.08} c="#5f8a3c" />
            <mesh position={[0, 0.09, 0]} material={toon(["#ff7fb0", "#ffd23f", "#ff8f3a", "#fff1de"][Math.floor(c * 4)])}>
              <octahedronGeometry args={[0.032, 0]} />
            </mesh>
          </group>
        )),
      );
    case "sandpath": {
      // Where feet have worn the green through: a sandy trail along the points.
      const g = ribbon(pts, w);
      return <mesh geometry={g} material={decal("#dcbb7c", 0.55)} />;
    }
    case "roots":
      // A freshly dug grave: dark earth walls with roots hanging out of them.
      return place(
        <>
          {[-1, 1].map((k) => (
            <Box key={k} at={[(k * (w - 0.06)) / 2, -0.4, 0]} size={[0.05, 0.75, d]} c="#2e1b10" />
          ))}
          <Box at={[0, -0.4, -d / 2 + 0.03]} size={[w, 0.75, 0.05]} c="#3a2214" />
          {bits.map(([a, b, c], i) => (
            <Rod key={i} at={[(a - 0.5) * w * 0.9, -0.25 - b * 0.2, -d / 2 + 0.07]} r={0.01} top={0.02} h={0.2 + c * 0.25} c="#7a5a3c" rot={[0.3, 0, (a - 0.5) * 1.2]} />
          ))}
        </>,
      );
    case "coffinlid":
      // The kicker's a coffin lid, propped up: a cross and nails on it.
      return place(
        <group rotation={[piece.phase ?? 0, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={decal("#5a3418", 0.92)}>
            <planeGeometry args={[w, d]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={decal("#c9a05a", 0.95)}>
            <planeGeometry args={[0.07, d * 0.6]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -d * 0.1]} material={decal("#c9a05a", 0.95)}>
            <planeGeometry args={[0.34, 0.07]} />
          </mesh>
          {[-1, 1].flatMap((x) => [-1, 0, 1].map((z) => (
            <mesh key={`${x}${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x * (w / 2 - 0.07), 0.002, z * (d / 2 - 0.08)]} material={decal("#d9c9a0")}>
              <circleGeometry args={[0.022, 8]} />
            </mesh>
          )))}
        </group>,
      );
    case "bales":
      // Hay bales end to end (along z), strapped tight.
      return place(
        [0, 1, 2].map((i) => (
          <group key={i} position={[0, 0.2, ((i + 0.5) / 3 - 0.5) * w]}>
            <Box at={[0, 0, 0]} size={[d, 0.4, w / 3 - 0.02]} c={i % 2 ? "#d9b04a" : "#cfa440"} />
            {[-1, 1].map((k) => (
              <Box key={k} at={[0, 0, (k * w) / 14]} size={[d + 0.012, 0.412, 0.025]} c="#8a4a26" />
            ))}
          </group>
        )),
      );
    case "warning":
      return place(
        <>
          <Rod at={[0, 0.3, 0]} r={0.025} h={0.6} c={PALETTE.woodDark} />
          <Box at={[0, 0.52, 0]} size={[0.62, 0.24, 0.04]} c="#c22a20" />
          <mesh position={[0, 0.52, 0.022]}>
            <planeGeometry args={[0.56, 0.19]} />
            <meshBasicMaterial map={signTexture(piece.text ?? "DANGER")} />
          </mesh>
        </>,
      );
    default:
      return null;
  }
}

/** A flat strip along some points. */
function ribbon(pts: V3[], width: number) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const n = Math.max(8, pts.length * 8);
  const v: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n);
    const t = curve.getTangent(i / n);
    const l = Math.hypot(t.x, t.z) || 1;
    const k = (width / 2) * (0.8 + 0.3 * Math.sin(i * 1.7)) * Math.min(1, i / 2 + 0.2, (n - i) / 2 + 0.2);
    v.push(p.x - (t.z / l) * k, p.y + 0.004, p.z + (t.x / l) * k, p.x + (t.z / l) * k, p.y + 0.004, p.z - (t.x / l) * k);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) g.setIndex(idx.flatMap((_, i) => (i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]])));
  return g;
}

/** How hard it's blowing (0..1) on something timed with a windy tumbleweed: it stirs just before the gust. */
function stir(piece: WestDecorPiece, t: number) {
  const u = (t + 0.6) / (piece.period ?? 4) + (piece.phase ?? 0);
  return Math.max(0, Math.abs(Math.sin(u * Math.PI * 2)) - 0.3) / 0.7;
}
const aced = () => useGame.getState().balls.some((b) => b.holed && b.strokes === 1);

function Lamp({ piece }: P) {
  // A lantern: on a post, or (shaftlamp) swinging from a beam over the way in.
  const hung = piece.item === "shaftlamp";
  const swing = useRef<THREE.Group>(null);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffc561", transparent: true, opacity: 0.3, alphaMap: blob(), depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + piece.at[0];
    if (swing.current && hung) swing.current.rotation.z = Math.sin(t * 1.3) * 0.22;
    glow.opacity = 0.42 + 0.08 * Math.sin(t * 7) + 0.05 * Math.sin(t * 17);
  });
  const h = hung ? 0.95 : 1.25;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1} userData={{ fadeWhole: true }}>
      {hung ? (
        <Box at={[0, h, 0]} size={[0.9, 0.07, 0.07]} c={PALETTE.woodDark} />
      ) : (
        <>
          <Rod at={[0, h / 2, 0]} r={0.05} h={h} c={PALETTE.woodDark} />
          <Box at={[0.14, h - 0.03, 0]} size={[0.36, 0.05, 0.05]} c={PALETTE.woodDark} />
        </>
      )}
      <group ref={swing} position={[hung ? 0 : 0.28, h, 0]}>
        <Rod at={[0, -0.12, 0]} r={0.008} h={0.2} c="#2b2b2b" />
        <Box at={[0, -0.24, 0]} size={[0.15, 0.04, 0.15]} c="#3a3d44" />
        <mesh position={[0, -0.33, 0]}>
          <boxGeometry args={[0.1, 0.14, 0.1]} />
          <meshBasicMaterial color="#ffdc8a" />
        </mesh>
        <Box at={[0, -0.42, 0]} size={[0.15, 0.04, 0.15]} c="#3a3d44" />
      </group>
      <mesh position={[hung ? 0 : 0.28, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={glow}>
        <planeGeometry args={[2.2, 2.2]} />
      </mesh>
    </group>
  );
}

function VaultClock({ piece }: P) {
  // Its hand goes round once a swing of the door below; the green wedge is when that's open.
  const hand = useRef<THREE.Group>(null);
  useFrame(() => {
    const u = gameRefs.physTime / (piece.period ?? 4) + (piece.phase ?? 0);
    if (hand.current) hand.current.rotation.z = -u * Math.PI * 2;
  });
  return (
    <group position={piece.at} rotation={[piece.scale ?? -0.35, piece.rotation ?? 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={toon("#c9a640")} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.07, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.037]}>
        <circleGeometry args={[0.26, 24]} />
        <meshBasicMaterial color="#f7ecd2" />
      </mesh>
      {/* Open around the bottom half of the dial (half way through its swing). */}
      <mesh position={[0, 0, 0.039]}>
        <circleGeometry args={[0.25, 24, -Math.PI / 2 - 0.95, 1.9]} />
        <meshBasicMaterial color="#58c46a" />
      </mesh>
      <group ref={hand} position={[0, 0, 0.045]}>
        <mesh position={[0, 0.1, 0]}>
          <planeGeometry args={[0.035, 0.24]} />
          <meshBasicMaterial color="#1d1a16" />
        </mesh>
      </group>
    </group>
  );
}

function Creek({ piece }: P) {
  // A thin river, a long way down.
  const g = useMemo(() => ribbon(piece.points ?? [], piece.size?.[0] ?? 0.8), [piece]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#3f8fa6", transparent: true, opacity: 0.9 }), []);
  useFrame(({ clock }) => void m.color.setHSL(0.54, 0.45, 0.42 + 0.03 * Math.sin(clock.elapsedTime * 2)));
  return <mesh geometry={g} material={m} />;
}

function HangSign({ piece }: P) {
  const g = useRef<THREE.Group>(null);
  const [w, h] = piece.size ?? [0.9, 0.34];
  const shutters = piece.item === "shutters";
  const leaves = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const k = piece.period ? stir(piece, gameRefs.physTime) : 0.25;
    const t = clock.elapsedTime;
    if (g.current) g.current.rotation.x = Math.sin(t * (2 + k * 5)) * (0.06 + k * 0.5);
    leaves.current.forEach((l, i) => l && (l.rotation.y = (i ? -1 : 1) * (0.25 + k * (0.7 + 0.5 * Math.sin(t * 11 + i)))));
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      {shutters ? (
        <>
          <mesh>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial color="#2b2019" />
          </mesh>
          {[-1, 1].map((k, i) => (
            <group key={k} position={[(k * w) / 2, 0, 0.02]} ref={(l) => void (leaves.current[i] = l)}>
              <Box at={[(-k * w) / 4, 0, 0]} size={[w / 2, h, 0.04]} c="#5f7f6b" />
            </group>
          ))}
        </>
      ) : (
        <>
          <Box at={[0, 0.05, 0]} size={[w + 0.2, 0.05, 0.05]} c={PALETTE.woodDark} />
          <group ref={g}>
            {[-1, 1].map((k) => (
              <Rod key={k} at={[k * w * 0.4, -0.07, 0]} r={0.01} h={0.16} c="#2b2b2b" />
            ))}
            <Box at={[0, -0.15 - h / 2, 0]} size={[w, h, 0.05]} c="#8a5a2b" />
            {[-1, 1].map((k) => (
              <mesh key={k} position={[0, -0.15 - h / 2, k * 0.027]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
                <planeGeometry args={[w * 0.94, h * 0.86]} />
                <meshBasicMaterial map={signTexture(piece.text ?? "SALOON")} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </group>
  );
}

function Townsfolk({ piece }: P) {
  // Gunslingers by the gully; the two duellists, who draw on an ace; and folk on the balconies, who cheer one.
  const arms = useRef<(THREE.Group | null)[]>([]);
  const all = useRef<THREE.Group>(null);
  const many = piece.item === "balcony" ? (piece.n ?? 3) : 1;
  const coats = ["#8c3b2e", "#3f5f7a", "#7a6a3a", "#5b3f66", "#2f5d4a"];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const ace = aced();
    arms.current.forEach((a, i) => {
      if (!a) return;
      const up = piece.item === "duellist" ? (ace ? -1.57 : 0.12) : piece.item === "balcony" ? (ace ? -2.6 + Math.sin(t * 12 + i) * 0.4 : -0.2) : -0.9;
      a.rotation.x += (up - a.rotation.x) * 0.25;
    });
    if (all.current && piece.item === "balcony") all.current.children.forEach((c, i) => (c.position.y = ace ? Math.abs(Math.sin(t * 7 + i)) * 0.12 : 0));
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      {piece.item === "balcony" && (
        <>
          <Box at={[0, -0.05, 0]} size={[many * 0.7 + 0.4, 0.09, 0.9]} c={PALETTE.wood} />
          <Box at={[0, 0.5, 0.42]} size={[many * 0.7 + 0.4, 0.05, 0.05]} c={PALETTE.woodDark} />
          {Array.from({ length: many + 2 }, (_, i) => (
            <Box key={i} at={[((i / (many + 1)) * 2 - 1) * (many * 0.35 + 0.18), 0.24, 0.42]} size={[0.05, 0.5, 0.05]} c={PALETTE.woodDark} />
          ))}
        </>
      )}
      <group ref={all}>
        {Array.from({ length: many }, (_, i) => (
          <group key={i} position={[(i - (many - 1) / 2) * 0.7, 0, 0]}>
            <Folk coat={coats[(i + Math.abs(Math.round(piece.at[2]))) % 5]} hat={i % 2 ? "#e2cfa0" : "#2b2019"} armRef={(a) => void (arms.current[i] = a)} />
          </group>
        ))}
      </group>
    </group>
  );
}

function TownClock({ piece }: P) {
  // Counts down the gun's fuse, and stands at noon when it goes off.
  const hour = useRef<THREE.Group>(null);
  const minute = useRef<THREE.Group>(null);
  const struck = useRef(-100);
  useFrame(() => {
    const now = gameRefs.physTime;
    const p = piece.period ?? 4;
    const left = p - (((now % p) + p) % p);
    if (minute.current) minute.current.rotation.z = (left / p) * Math.PI * 2;
    if (hour.current) hour.current.rotation.z = (left / p) * 0.52;
    if (gameRefs.cannonFired > struck.current && now - gameRefs.cannonFired < 1) {
      struck.current = gameRefs.cannonFired;
      play("bong", 0.6);
    }
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={toon("#4a2f1b")} castShadow>
        <cylinderGeometry args={[0.66, 0.66, 0.12, 28]} />
      </mesh>
      <mesh position={[0, 0, 0.09]}>
        <circleGeometry args={[0.58, 28]} />
        <meshBasicMaterial color="#fbf1d8" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[Math.sin((i / 6) * Math.PI) * 0.49, Math.cos((i / 6) * Math.PI) * 0.49, 0.105]} rotation={[0, 0, (-i / 6) * Math.PI]}>
          <planeGeometry args={[i % 3 ? 0.025 : 0.05, 0.1]} />
          <meshBasicMaterial color={i ? "#1d1a16" : "#c22a20"} />
        </mesh>
      ))}
      <group ref={hour} position={[0, 0, 0.12]}>
        <mesh position={[0, 0.14, 0]}>
          <planeGeometry args={[0.07, 0.3]} />
          <meshBasicMaterial color="#1d1a16" />
        </mesh>
      </group>
      <group ref={minute} position={[0, 0, 0.135]}>
        <mesh position={[0, 0.21, 0]}>
          <planeGeometry args={[0.04, 0.46]} />
          <meshBasicMaterial color="#1d1a16" />
        </mesh>
      </group>
    </group>
  );
}

function Mist({ piece }: P) {
  const g = useRef<THREE.Group>(null);
  const [w, d] = piece.size ?? [8, 8];
  const n = piece.n ?? 7;
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#dfe6ee", alphaMap: blob(), transparent: true, opacity: 0.2, depthWrite: false }), []);
  const spots = useMemo(() => {
    const r = dice(piece.at, 3);
    return Array.from({ length: n }, () => [r() * w, (r() - 0.5) * d, 2 + r() * 2.5, 0.15 + r() * 0.3]);
  }, [piece, n, w, d]);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const [x0, z, , sp] = spots[i];
      c.position.x = (((x0 + clock.elapsedTime * sp) % w) + w) % w - w / 2;
      c.position.z = z + Math.sin(clock.elapsedTime * 0.3 + i) * 0.4;
    });
  });
  return (
    <group position={piece.at} ref={g}>
      {spots.map(([x, z, s], i) => (
        <mesh key={i} position={[x - w / 2, 0.12 + (i % 3) * 0.08, z]} rotation={[-Math.PI / 2, 0, 0]} material={m} renderOrder={3}>
          <planeGeometry args={[s * 1.6, s]} />
        </mesh>
      ))}
    </group>
  );
}

function Crow({ piece }: P) {
  // Watches the ball, and hops off its perch as it comes by.
  const g = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const up = useRef(0);
  useFrame(({ clock }, dt) => {
    const b = gameRefs.ball?.isValid() ? gameRefs.ball.translation() : null;
    const near = b ? Math.hypot(b.x - piece.at[0], b.z - piece.at[2]) < 1.4 && useGame.getState().phase === "rolling" : false;
    up.current += ((near ? 1 : 0) - up.current) * Math.min(1, dt * 4);
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.position.y = piece.at[1] + up.current * 0.9 + (up.current > 0.1 ? Math.sin(t * 9) * 0.05 : 0);
      g.current.children.forEach((c) => c.userData.wing && (c.rotation.z = c.userData.wing * (0.15 + up.current * (0.6 + 0.8 * Math.sin(t * 22)))));
    }
    if (head.current) head.current.rotation.y = Math.sin(Math.floor(t * 0.7) * 2.4) * 0.9;
  });
  const c = "#1a1a22";
  return (
    <group ref={g} position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      <mesh position={[0, 0.12, 0]} rotation={[0.4, 0, 0]} scale={[0.7, 0.75, 1.3]} material={toon(c)} castShadow>
        <sphereGeometry args={[0.1, 8, 6]} />
      </mesh>
      <group ref={head} position={[0, 0.22, 0.09]}>
        <mesh material={toon(c)}>
          <sphereGeometry args={[0.06, 8, 6]} />
        </mesh>
        <mesh position={[0, -0.01, 0.08]} rotation={[Math.PI / 2, 0, 0]} material={toon("#6b5a3a")}>
          <coneGeometry args={[0.02, 0.09, 5]} />
        </mesh>
      </group>
      {[-1, 1].map((k) => (
        <group key={k} position={[k * 0.05, 0.15, 0]} userData={{ wing: k }}>
          <Box at={[k * 0.08, 0, -0.03]} size={[0.16, 0.015, 0.16]} c="#24242e" />
        </group>
      ))}
      <Box at={[0, 0.07, -0.17]} size={[0.07, 0.015, 0.14]} c={c} />
    </group>
  );
}

function Water({ piece }: P) {
  // foam: white lines running down a stream. spray: where it goes over. drift: a log and a pan going past on it.
  const g = useRef<THREE.Group>(null);
  const [len, wide] = piece.size ?? [12, 4];
  const n = piece.n ?? 12;
  const sp = piece.period ?? 4;
  const bits = useMemo(() => {
    const r = dice(piece.at, 5);
    return Array.from({ length: n }, () => [r(), r(), r()]);
  }, [piece, n]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f3fbff", transparent: true, opacity: 0.55, depthWrite: false }), []);
  const puff = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f3fbff", alphaMap: blob(), transparent: true, opacity: 0.4, depthWrite: false }), []);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    g.current?.children.forEach((c, i) => {
      const [a, b, k] = bits[i % n];
      if (piece.item === "spray") {
        const u = (t * (0.5 + k * 0.4) + a) % 1;
        c.position.set((k - 0.5) * 0.5 + u * 0.7, 0.1 + u * 0.7, (b - 0.5) * wide);
        c.scale.setScalar(0.25 + u * 0.8);
        c.quaternion.copy(camera.quaternion);
      } else if (piece.item === "foam") {
        const x = (a * len + t * sp * (0.8 + k * 0.4)) % len;
        c.position.set(x - len / 2, 0.012, (b - 0.5) * wide + Math.sin(x * 1.5 + i) * 0.08);
        c.scale.x = Math.min(1, x * 1.5, (len - x) * 1.5);
      } else {
        const x = ((a * 0.4 + i * 0.5) * len + t * sp) % (len + 3);
        c.position.set(Math.min(x, len) - len / 2, 0.03 - Math.max(0, x - len) * 1.2, (b - 0.5) * wide);
        c.rotation.y = Math.sin(t * 0.8 + i) * 0.4;
        c.rotation.x = Math.sin(t * 2 + i) * 0.1;
      }
    });
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <group ref={g}>
        {piece.item === "drift"
          ? [
              <group key="log">
                <Rod at={[0, 0, 0]} r={0.1} h={0.9} c="#7a5230" rot={[0, 0, Math.PI / 2]} />
              </group>,
              <group key="pan">
                <Rod at={[0, 0.02, 0]} r={0.15} top={0.22} h={0.07} c="#8f959c" />
              </group>,
            ]
          : bits.map(([, , k], i) => (
              <mesh key={i} rotation={piece.item === "foam" ? [-Math.PI / 2, 0, 0] : undefined} material={piece.item === "foam" ? m : puff} renderOrder={3}>
                <planeGeometry args={piece.item === "foam" ? [0.4 + k * 0.7, 0.03] : [1, 1]} />
              </mesh>
            ))}
      </group>
    </group>
  );
}

function WindowLight({ piece }: P) {
  // One window still lit, with somebody (or something) passing it.
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffcf73", transparent: true }), []);
  const shade = useRef<THREE.Mesh>(null);
  const [w, h] = piece.size ?? [0.7, 0.8];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    m.opacity = 0.8 + 0.12 * Math.sin(t * 9) * Math.sin(t * 2.3);
    if (shade.current) {
      const u = (t / 11) % 1;
      shade.current.visible = u < 0.25;
      shade.current.position.x = (u * 4 - 0.5) * w * 0.7;
    }
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <mesh material={m}>
        <planeGeometry args={[w, h]} />
      </mesh>
      <mesh ref={shade} position={[0, -h * 0.1, 0.005]}>
        <planeGeometry args={[w * 0.25, h * 0.75]} />
        <meshBasicMaterial color="#3a2510" transparent opacity={0.75} />
      </mesh>
      <Box at={[0, 0, 0.012]} size={[0.04, h, 0.02]} c="#2b2019" />
      <Box at={[0, 0, 0.012]} size={[w, 0.04, 0.02]} c="#2b2019" />
    </group>
  );
}

function Piano({ piece }: P) {
  // Plays itself in Ghost Town (n: seconds between bars); in the brawl it only jangles when a ball comes into it.
  const keys = useRef<THREE.Group>(null);
  const last = useRef(0);
  const jangle = useRef(-10);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = useGame.getState();
    if (piece.n) {
      if (t - last.current > piece.n && g.phase !== "menu") {
        last.current = t;
        jangle.current = t;
        play("piano", 0.22);
      }
    } else if (gameRefs.ball?.isValid() && g.phase === "rolling" && t - jangle.current > 1.2) {
      const b = gameRefs.ball.translation();
      const v = gameRefs.ball.linvel();
      if (Math.abs(b.x - piece.at[0]) < 1.15 && Math.abs(b.z - piece.at[2]) < 0.55 && Math.hypot(v.x, v.z) > 1.5) {
        jangle.current = t;
        play("piano", 0.7);
      }
    }
    const on = t - jangle.current < 1.6;
    keys.current?.children.forEach((k, i) => (k.position.y = on && Math.sin(t * 16 + i * 2.1) > 0.4 ? -0.025 : 0));
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} scale={piece.scale ?? 1}>
      <Box at={[0, 0.55, -0.12]} size={[1.5, 1.1, 0.42]} c="#5a3418" />
      <Box at={[0, 0.5, 0.18]} size={[1.5, 0.1, 0.3]} c="#6d4220" />
      <group ref={keys} position={[0, 0.56, 0.2]}>
        {Array.from({ length: 14 }, (_, i) => (
          <group key={i}>
            <Box at={[(i - 6.5) * 0.1, 0, 0]} size={[0.09, 0.03, 0.2]} c={i % 5 === 1 || i % 5 === 3 ? "#1d1a16" : "#fbf4e2"} />
          </group>
        ))}
      </group>
    </group>
  );
}

function LowSun({ piece }: P) {
  const s = piece.scale ?? 1;
  const halo = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff7a3a", alphaMap: blob(), transparent: true, opacity: 0.75, depthWrite: false, fog: false }), []);
  return (
    <group position={piece.at} scale={s}>
      <mesh material={halo} position={[0, 0, -0.1]}>
        <planeGeometry args={[11, 8]} />
      </mesh>
      <mesh>
        <circleGeometry args={[1.7, 40]} />
        <meshBasicMaterial color="#ff5a2e" fog={false} />
      </mesh>
    </group>
  );
}

const Still = asStatic(StillItem);

export function WestDecor({ piece }: P) {
  switch (piece.item) {
    case "lamppost":
    case "shaftlamp":
      return <Lamp piece={piece} />;
    case "vaultclock":
      return <VaultClock piece={piece} />;
    case "creek":
      return <Creek piece={piece} />;
    case "hangsign":
    case "shutters":
      return <HangSign piece={piece} />;
    case "gunslinger":
    case "duellist":
    case "balcony":
      return <Townsfolk piece={piece} />;
    case "townclock":
      return <TownClock piece={piece} />;
    case "mist":
      return <Mist piece={piece} />;
    case "crow":
      return <Crow piece={piece} />;
    case "foam":
    case "spray":
    case "drift":
      return <Water piece={piece} />;
    case "windowlight":
      return <WindowLight piece={piece} />;
    case "ghostpiano":
      return <Piano piece={piece} />;
    case "lowsun":
      return <LowSun piece={piece} />;
    default:
      return <Still piece={piece} />;
  }
}
