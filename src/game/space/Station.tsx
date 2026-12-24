"use client";

// Eagle Station: the hall the holes are in, and what's outside it. All of it is
// where holes/space/plan.ts puts it, whichever hole you're on.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { DECK, MOON, flat } from "../holes/space/plan";
import type { HoleDef, Vec3 } from "../holes/types";
import { toon, toonGradient, toonMap } from "../materials";
import { watching } from "../online/role";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { repeated } from "../textures";
import { CASES, sinceTest } from "./clock";
import { sinceSpaceKnock, spaceFx, spaceLive } from "./fx";
import { Bit, Blob, Case, Plant, Seats, Shuttle, Tube } from "./parts";
import { earthTexture, hazardTexture, moonTexture, panelTexture, platingTexture, unlit, windowsTexture } from "./textures";

const still = { noCam: true, noFade: true };

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ------------------------------------------------------------------ outside

/** Two sizes of star, and a haze of far-off ones. */
function Stars() {
  const group = useRef<THREE.Group>(null);
  const layers = useMemo(() => {
    const r = rng(42);
    const make = (n: number, size: number, band: boolean) => {
      const v: number[] = [];
      const c: number[] = [];
      const tint = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const y = band ? (r() - 0.5) * (r() - 0.5) * 1.3 : r() * 2 - 1;
        const k = Math.sqrt(Math.max(0, 1 - y * y));
        // (The band's tipped over a bit: it's the Milky Way.)
        const p = new THREE.Vector3(Math.cos(a) * k, y, Math.sin(a) * k).multiplyScalar(330);
        if (band) p.applyEuler(new THREE.Euler(0.7, 0, 0.5));
        v.push(p.x, p.y, p.z);
        tint.set(["#ffffff", "#cfe0ff", "#ffe3bd", "#ffd0e0"][Math.floor(r() * 4)]).multiplyScalar(band ? 0.45 + r() * 0.3 : 0.6 + r() * 0.4);
        c.push(tint.r, tint.g, tint.b);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
      return { g, m: new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false, depthWrite: false }) };
    };
    return [make(1300, 1.7, false), make(170, 3.4, false), make(2600, 1.5, true)];
  }, []);
  useFrame(({ camera }) => void group.current?.position.copy(camera.position));
  return (
    <group ref={group} userData={still}>
      {layers.map(({ g, m }, i) => (
        <points key={i} geometry={g} material={m} frustumCulled={false} renderOrder={-0.5} raycast={() => null} />
      ))}
    </group>
  );
}

const ball = (map: THREE.Texture) => new THREE.MeshToonMaterial({ map, gradientMap: toonGradient(), fog: false });

function Heavens() {
  const moon = useRef<THREE.Mesh>(null);
  const earth = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const w = repeated(windowsTexture(), 60, 1);
    return {
      moon: ball(moonTexture()),
      earth: ball(earthTexture()),
      air: new THREE.MeshBasicMaterial({ color: "#7cc4ff", transparent: true, opacity: 0.22, side: THREE.BackSide, fog: false, depthWrite: false }),
      windows: new THREE.MeshBasicMaterial({ map: w, fog: false, toneMapped: false, side: THREE.DoubleSide }),
      hull: new THREE.MeshToonMaterial({ color: "#e4e9f5", gradientMap: toonGradient(), fog: false }),
      trim: new THREE.MeshToonMaterial({ color: "#ff8a3d", gradientMap: toonGradient(), fog: false }),
    };
  }, []);
  useFrame((_, dt) => {
    if (moon.current) moon.current.rotation.y += dt * 0.004;
    if (earth.current) earth.current.rotation.y += dt * 0.012;
    if (ring.current) ring.current.rotation.z += dt * 0.02;
  });
  return (
    <group userData={still}>
      <mesh ref={moon} position={MOON.at} material={mats.moon} rotation={[0.3, 0, 0.1]}>
        <sphereGeometry args={[MOON.r, 64, 40]} />
      </mesh>
      <group position={[-105, 78, -210]}>
        <mesh ref={earth} material={mats.earth} rotation={[0.2, 1, 0.4]}>
          <sphereGeometry args={[34, 48, 32]} />
        </mesh>
        <mesh material={mats.air}>
          <sphereGeometry args={[36.2, 40, 26]} />
        </mesh>
      </group>
      {/* The rest of the station: a wheel, turning to keep everybody's feet on the floor. */}
      <group position={[72, 54, -165]} rotation={[0.35, -0.42, 0]}>
        <group ref={ring}>
          <mesh material={mats.windows}>
            <cylinderGeometry args={[52, 52, 9, 96, 1, true]} />
          </mesh>
          {[-4.8, 4.8].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.trim}>
              <torusGeometry args={[52, 1.1, 8, 72]} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation={[Math.PI / 2, 0, (i * Math.PI) / 3]} material={mats.hull}>
              <boxGeometry args={[104, 3, 3]} />
            </mesh>
          ))}
          <mesh material={mats.hull}>
            <cylinderGeometry args={[10, 10, 16, 32]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Shuttles coming and going, well out of the way. */
function Traffic() {
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (a.current) a.current.position.set(-130 + ((t * 7) % 300), 22 + Math.sin(t * 0.2) * 3, -82);
    if (b.current) b.current.position.set(170 - ((t * 5) % 300), 9, 74);
  });
  return (
    <group userData={still}>
      <group ref={a}>
        <Static>
          <Shuttle at={[0, 0, 0]} turn={-Math.PI / 2} s={1.3} c="#3fa7e0" />
        </Static>
      </group>
      <group ref={b}>
        <Static>
          <Shuttle at={[0, 0, 0]} turn={Math.PI / 2} s={1.2} c="#46b983" />
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the hall

/** The deck's edge: what holds it up, and a handrail to stop you falling off it. */
function Edge() {
  const skirt = useMemo(() => {
    const v: number[] = [];
    const ix: number[] = [];
    DECK.forEach((a, i) => {
      const b = DECK[(i + 1) % DECK.length];
      const n = v.length / 3;
      v.push(a[0], GROUND_Y, a[1], b[0], GROUND_Y, b[1], b[0], GROUND_Y - 2.4, b[1], a[0], GROUND_Y - 2.4, a[1]);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, []);
  const side = useMemo(() => new THREE.MeshToonMaterial({ color: "#8d99bd", gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }), []);
  const runs = DECK.map((a, i) => {
    const b = DECK[(i + 1) % DECK.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, l, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), n: Math.max(1, Math.round(l / 4)) };
  });
  return (
    <group userData={still}>
      <mesh geometry={skirt} material={side} />
      <Static>
        {runs.map(({ a, b, l, yaw, n }, i) => (
          <group key={i}>
            <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, yaw, 0]}>
              <Bit at={[0, 1.25, 0]} size={[0.16, 0.12, l]} c="#ff8a3d" />
              <Bit at={[0, 0.05, 0]} size={[0.3, 0.24, l]} c="#eef2fb" />
            </group>
            {Array.from({ length: n }, (_, k) => (
              <Bit key={k} at={[a[0] + ((b[0] - a[0]) * k) / n, 0.6, a[1] + ((b[1] - a[1]) * k) / n]} size={[0.18, 1.3, 0.18]} c="#eef2fb" />
            ))}
          </group>
        ))}
      </Static>
      {runs.map(({ a, b, l, yaw }, i) => (
        <mesh key={i} position={[(a[0] + b[0]) / 2, 0.68, (a[1] + b[1]) / 2]} rotation={[0, yaw + Math.PI / 2, 0]} material={glass}>
          <planeGeometry args={[l, 1.05]} />
        </mesh>
      ))}
    </group>
  );
}

/** Ribs over the hall. The glass between them is very clean. (One right in front of the camera fades away.) */
function Ribs() {
  const ribs = useMemo(
    () =>
      [-4, 15.8, 36.8, 62].map((x) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * Math.PI;
          pts.push(new THREE.Vector3(x, Math.sin(a) ** 0.7 * 15 - 0.4, -Math.cos(a) * 20));
        }
        const m = new THREE.MeshToonMaterial({ color: "#eef2fb", gradientMap: toonGradient(), transparent: true });
        return { pts, g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.32, 8), m };
      }),
    [],
  );
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ camera }) => {
    ribs.forEach(({ pts, m }, i) => {
      let d = Infinity;
      for (const p of pts) d = Math.min(d, p.distanceTo(camera.position));
      m.opacity = Math.max(0, Math.min(1, (d - 9) / 6));
      const mesh = meshes.current[i];
      if (mesh) mesh.visible = m.opacity > 0.01;
    });
  });
  return (
    <group userData={still}>
      {ribs.map(({ g, m }, i) => (
        <mesh key={i} ref={(o) => void (meshes.current[i] = o)} geometry={g} material={m} />
      ))}
    </group>
  );
}

function Panel({ at, turn, size, tex }: { at: Vec3; turn: number; size: [number, number]; tex: THREE.Texture }) {
  const m = useMemo(() => unlit(tex), [tex]);
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh material={m}>
        <planeGeometry args={size} />
      </mesh>
      <Bit at={[0, 0, -0.1]} size={[size[0] + 0.2, size[1] + 0.2, 0.16]} c="#eef2fb" />
      {[-1, 1].map((s) => (
        <Tube key={s} at={[s * size[0] * 0.38, -at[1] / 2 - size[1] / 4, -0.12]} r={0.09} h={at[1] - size[1] / 2} c="#c3ccdf" n={8} />
      ))}
    </group>
  );
}

const board = () =>
  panelTexture("departures", 1024, 512, [
    { text: "DEPARTURES", size: 70, colour: "#ffc23d" },
    { text: "MOON          09:14      DELAYED", size: 50 },
    { text: "MARS          09:20      SEVEN MONTHS", size: 50 },
    { text: "THE SUN          09:35      NOT ADVISED", size: 50 },
    { text: "SWINDON          09:41      CANCELLED", size: 50, colour: "#ff6b7a" },
  ]);
const welcome = () => panelTexture("welcome", 1024, 256, [{ text: "EAGLE STATION", size: 120 }, { text: "You are here. Sorry about that.", size: 54, colour: "#ffc23d" }]);
const lift = () => panelTexture("lift", 512, 256, [{ text: "LIFT", size: 90 }, { text: "Out of order", size: 52, colour: "#ff6b7a" }, { text: "Please use the stairs (238,855 miles)", size: 26 }]);
const teas = () => panelTexture("teas", 512, 128, [{ text: "TEAS", size: 92, colour: "#ffc23d" }]);

function Furniture() {
  const [sx, sz] = flat(3, 10, 10);
  return (
    <group userData={still}>
      <Static>
        {/* The lounge, south of the first. */}
        <Seats at={[4, GROUND_Y, 17.6]} turn={Math.PI} n={5} />
        <Seats at={[10.6, GROUND_Y, 17.6]} turn={Math.PI} n={4} c="#3fa7e0" />
        <Plant at={[14.4, GROUND_Y, 17.4]} s={1.6} />
        <Case at={[7.6, GROUND_Y, 16.7]} c="#46b983" turn={0.4} s={0.8} />
        <Plant at={[-5.6, GROUND_Y, 12.5]} s={1.9} />
        <Plant at={[-6, GROUND_Y, -7]} s={2} />
        <Seats at={[-5.6, GROUND_Y, 3]} turn={Math.PI / 2} n={4} c="#46b983" />
        {/* Check-in, north of it. */}
        {[2, 7, 12].map((x, i) => (
          <group key={x} position={[x, GROUND_Y, -5.6]}>
            <Bit at={[0, 0.6, 0]} size={[3.2, 1.2, 0.9]} c="#eef2fb" />
            <Bit at={[0, 1.24, 0]} size={[3.4, 0.1, 1.1]} c={["#ff8a3d", "#3fa7e0", "#46b983"][i]} />
            <Bit at={[0.6, 1.6, -0.1]} size={[0.8, 0.55, 0.1]} c="#3b4a80" />
            <Bit at={[2.2, 0.14, 0.2]} size={[0.9, 0.24, 1.5]} c={toonMap(hazardTexture())} />
          </group>
        ))}
        <Case at={[14.2, 0.2, -5.4]} c="#ff6b5e" s={0.8} turn={1.5} />
        <Plant at={[17, GROUND_Y, -10]} s={2} />
        {/* The tea stall, south of the second. */}
        <group position={[25.5, GROUND_Y, 13.4]}>
          <Bit at={[0, 0.65, 0]} size={[5, 1.3, 1.6]} c="#ff8a3d" />
          <Bit at={[0, 1.36, 0]} size={[5.3, 0.12, 1.9]} c="#fff3dc" />
          {[-2.4, 2.4].map((x) => (
            <Tube key={x} at={[x, 2.1, 0]} r={0.08} h={1.6} c="#eef2fb" n={8} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <Bit key={i} at={[-2.25 + i * 0.9, 3, 0]} size={[0.9, 0.12, 2.3]} rot={[0.12, 0, 0]} c={i % 2 ? "#fff3dc" : "#ff6b5e"} />
          ))}
          <Tube at={[-1.4, 1.75, 0]} r={0.32} h={0.7} c="#c3ccdf" n={16} />
          <Blob at={[-1.4, 2.12, 0]} r={0.31} c="#c3ccdf" scale={[1, 0.5, 1]} />
          {[0, 0.45, 0.9, 1.35].map((x) => (
            <Tube key={x} at={[x, 1.52, 0.3]} r={0.13} r2={0.09} h={0.2} c="#f4f6fc" n={12} />
          ))}
        </group>
        <Seats at={[33, GROUND_Y, 14.4]} turn={Math.PI} n={4} c="#8d63d6" />
        <Plant at={[37, GROUND_Y, 11.6]} s={1.7} />
        <Plant at={[37, GROUND_Y, -11]} s={1.9} />
        <Seats at={[28, GROUND_Y, -13]} n={5} />
        {/* Round the lift. */}
        <Seats at={[63.6, GROUND_Y, 4]} turn={-Math.PI / 2} n={4} c="#3fa7e0" />
        <Plant at={[64, GROUND_Y, -13]} s={2.1} />
        <Plant at={[54, GROUND_Y, 11.5]} s={1.6} />
        <Bit at={[60, 0.5, 11.6]} size={[1.1, 1.1, 1.1]} rot={[0, 0.3, 0]} c="#f2a33a" />
        <Bit at={[61.4, 0.4, 12.4]} size={[0.9, 0.9, 0.9]} rot={[0, -0.4, 0]} c="#46b983" />
        {/* The shaft goes down through the deck. */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = ((i + 0.5) * Math.PI) / 4;
          return <Bit key={i} at={[sx + Math.cos(a) * 5.32, -1.9, sz + Math.sin(a) * 5.32]} size={[0.24, 3.2, 0.24]} rot={[0, -a, 0]} c="#ffd98a" />;
        })}
        {([[[5.53, 7.4], [5, 7.93]], [[5, 7.93], [5, 12.07]], [[5, 12.07], [7.2, 14.27]]] as const).map(([p, q], i) => {
          const [a, b] = [flat(3, p[0], p[1]), flat(3, q[0], q[1])];
          return (
            <group key={i} position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0]}>
              <Bit at={[0, 0.85, 0]} size={[0.12, 0.1, Math.hypot(b[0] - a[0], b[1] - a[1])]} c="#ff8a3d" />
              <Bit at={[0, 0.38, 0]} size={[0.14, 0.9, 0.14]} c="#eef2fb" />
            </group>
          );
        })}
      </Static>
      <Panel at={[7, 4.1, -6.9]} turn={0} size={[7, 3.4]} tex={board()} />
      <Panel at={[-5.8, 3.1, 7.6]} turn={Math.PI / 2 - 0.3} size={[5, 1.25]} tex={welcome()} />
      <Panel at={[42.2, 2.3, 9.4]} turn={0.3} size={[2.6, 1.3]} tex={lift()} />
      <mesh position={[25.5, 2.55, 12.2]} rotation={[0, Math.PI, 0]} material={useMemo(() => unlit(teas()), [])}>
        <planeGeometry args={[2.4, 0.6]} />
      </mesh>
    </group>
  );
}

/** A robot that's been polishing the same bit of floor since it opened. */
function Cleaner() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime * 0.09;
    const u = (t % 1) * Math.PI * 2;
    if (!g.current) return;
    g.current.position.set(20 + Math.cos(u) * 16, GROUND_Y, -10.6 + Math.sin(u) * 1.5);
    g.current.rotation.y = -u;
  });
  return (
    <group ref={g} userData={still}>
      <Static>
        <Tube at={[0, 0.25, 0]} r={0.55} h={0.3} c="#eef2fb" n={20} />
        <Tube at={[0, 0.09, 0]} r={0.66} h={0.1} c="#3fa7e0" n={20} />
        <Blob at={[0, 0.4, 0]} r={0.42} c="#ff8a3d" scale={[1, 0.8, 1]} />
        {[-0.14, 0.14].map((x) => (
          <Blob key={x} at={[x, 0.56, 0.32]} r={0.09} c="#ffffff" />
        ))}
      </Static>
    </group>
  );
}

/** How far up the loose things are: they go when the gravity does. */
function lifted(i: number) {
  // (When somebody turns it off, and when the station tests it.)
  const t = Math.min(sinceSpaceKnock("unswitched", gameRefs.physTime), sinceTest(gameRefs.physTime));
  if (t > 5.4 || t < 0) return 0;
  const k = t < 4.2 ? Math.min(1, t / 1.6) : Math.max(0, 1 - ((t - 4.2) / 0.55) ** 2);
  return k * k * (3 - 2 * k) * (1.1 + (i % 3) * 0.5) + (t < 4.2 ? Math.sin(t * 2 + i) * 0.08 * k : 0);
}

const LOOSE: { at: Vec3; what: "case" | "plant" | "crate"; c: string }[] = [
  { at: [61.6, GROUND_Y, -5], what: "case", c: "#ff6b5e" },
  { at: [61.8, GROUND_Y, 0.4], what: "crate", c: "#8d63d6" },
  { at: [61.4, GROUND_Y, 8.4], what: "case", c: "#3fa7e0" },
  { at: [51.5, GROUND_Y, 10], what: "case", c: "#f2a33a" },
  { at: [47, GROUND_Y, 10.6], what: "plant", c: "" },
  { at: [43.6, GROUND_Y, 3], what: "crate", c: "#46b983" },
  { at: [37.4, GROUND_Y, 3.4], what: "case", c: "#e56aa8" },
  { at: [52, GROUND_Y, -15.4], what: "plant", c: "" },
];
function Loose() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      const y = lifted(i);
      g.position.y = LOOSE[i].at[1] + y;
      g.rotation.set(y * 0.25 * (i % 2 ? 1 : -1), i * 1.3, y * 0.3);
    });
  });
  return (
    <group userData={still}>
      {LOOSE.map((l, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} position={l.at}>
          <Static>
            {l.what === "case" ? <Case at={[0, 0, 0]} c={l.c} /> : l.what === "plant" ? <Plant at={[0, 0, 0]} s={1.4} /> : <Bit at={[0, 0.45, 0]} size={[0.9, 0.9, 0.9]} c={l.c} />}
          </Static>
        </group>
      ))}
    </group>
  );
}

/** Docked outside, with a gangway to each. */
function Docked() {
  return (
    <group userData={still}>
      <Static>
        <Shuttle at={[20, 1.4, -27]} turn={Math.PI} s={1.5} />
        <Shuttle at={[46, 1.4, -30]} turn={Math.PI} s={1.5} c="#8d63d6" />
        <Shuttle at={[79, 1.4, -4]} turn={Math.PI / 2} s={1.5} c="#46b983" />
        {([[20, -20], [46, -22.5]] as const).map(([x, z]) => (
          <Bit key={x} at={[x, 0.2, z]} size={[2.2, 0.3, 5]} c={toonMap(repeated(platingTexture(), 1, 2))} />
        ))}
        <Bit at={[72.6, 0.2, -4]} size={[5, 0.3, 2.2]} c={toonMap(repeated(platingTexture(), 1, 2))} />
      </Static>
    </group>
  );
}

/** Start each hole with everything where it belongs. */
function useFreshHole(hole: HoleDef) {
  const reset = useGame((s) => s.resetId);
  useLayoutEffect(() => {
    // (Online, whoever's turn it is picks for everybody.)
    if (watching(useGame.getState())) return;
    spaceLive.empty = Math.floor(Math.random() * CASES);
    spaceLive.messed = [];
    spaceFx.event = null;
    spaceFx.knocks = {};
  }, [hole, reset]);
}

export default function Station({ hole }: { hole: HoleDef }) {
  useFreshHole(hole);
  return (
    <group>
      <Stars />
      <Heavens />
      <Traffic />
      <Edge />
      <Ribs />
      <Docked />
      <Furniture />
      <Cleaner />
      <Loose />
    </group>
  );
}
