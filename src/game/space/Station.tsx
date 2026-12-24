"use client";

// Eagle Station: the hall the holes are in, and what's outside it. All of it is
// where holes/space/plan.ts puts it, whichever hole you're on.
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { DECK, HULL, MOON, RING, decksOf, flat, spot } from "../holes/space/plan";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { toon, toonGradient, toonMap } from "../materials";
import { watching } from "../online/role";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { repeated } from "../textures";
import { CASES, sinceDawn, sinceTest } from "./clock";
import { Far } from "./Far";
import { sinceSpaceKnock, spaceFx, spaceLive } from "./fx";
import { Astronaut } from "./HullPieces";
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
              <boxGeometry args={[103, 3, 3]} />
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

/** A deck's edge: what holds it up, and a handrail to stop you falling off it. (Nobody's put one round the hull.) */
function Edge({ deck, rail = true }: { deck: Vec2[]; rail?: boolean }) {
  const skirt = useMemo(() => {
    const v: number[] = [];
    const ix: number[] = [];
    deck.forEach((a, i) => {
      const b = deck[(i + 1) % deck.length];
      const n = v.length / 3;
      v.push(a[0], GROUND_Y, a[1], b[0], GROUND_Y, b[1], b[0], GROUND_Y - 2.4, b[1], a[0], GROUND_Y - 2.4, a[1]);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [deck]);
  const side = useMemo(() => new THREE.MeshToonMaterial({ color: "#8d99bd", gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }), []);
  const runs = deck.map((a, i) => {
    const b = deck[(i + 1) % deck.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, l, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), n: Math.max(1, Math.round(l / (rail ? 4 : 8))) };
  });
  return (
    <group userData={still}>
      <mesh geometry={skirt} material={side} />
      <Static>
        {runs.map(({ a, b, l, yaw, n }, i) => (
          <group key={i}>
            <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, yaw, 0]}>
              {rail && <Bit at={[0, 1.25, 0]} size={[0.16, 0.12, l]} c="#ff8a3d" />}
              <Bit at={[0, 0.05, 0]} size={[0.3, 0.24, l]} c="#eef2fb" />
            </group>
            {Array.from({ length: n }, (_, k) => {
              const at: Vec3 = [a[0] + ((b[0] - a[0]) * k) / n, rail ? 0.6 : 0.2, a[1] + ((b[1] - a[1]) * k) / n];
              // (Just lamps, outside.)
              return rail ? <Bit key={k} at={at} size={[0.18, 1.3, 0.18]} c="#eef2fb" /> : <Blob key={k} at={at} r={0.2} c={k % 2 ? "#ff4a5e" : "#ffc23d"} />;
            })}
          </group>
        ))}
      </Static>
      {rail &&
        runs.map(({ a, b, l, yaw }, i) => (
          <mesh key={i} position={[(a[0] + b[0]) / 2, 0.68, (a[1] + b[1]) / 2]} rotation={[0, yaw + Math.PI / 2, 0]} material={glass}>
            <planeGeometry args={[l, 1.05]} />
          </mesh>
        ))}
    </group>
  );
}

/** Ribs over the halls. The glass between them is very clean. (One right in front of the camera fades away.) */
const RIBS = [...[-4, 15.8, 36.8, 62].map((x) => [x, 20] as const), ...[81, 109, 137, 165].map((x) => [x, 17.6] as const)];
function Ribs() {
  const ribs = useMemo(
    () =>
      RIBS.map(([x, w]) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * Math.PI;
          pts.push(new THREE.Vector3(x, Math.sin(a) ** 0.7 * 15 - 0.4, -Math.cos(a) * w));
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
        {([[20, -20], [46, -22.5]] as const).map(([x, z]) => (
          <Bit key={x} at={[x, 0.2, z]} size={[2.2, 0.3, 5]} c={toonMap(repeated(platingTexture(), 1, 2))} />
        ))}
        {/* Through to the ring, and out of the airlock at the end of that. */}
        <Bit at={[74, GROUND_Y - 0.13, 0]} size={[8.2, 0.3, 5]} c={toonMap(repeated(platingTexture(), 2, 1))} />
        <Bit at={[123, GROUND_Y - 0.13, 23]} size={[5, 0.3, 10.2]} c={toonMap(repeated(platingTexture(), 1, 2))} />
        {[70.4, 77.6].map((x) => (
          <group key={x}>
            {[-2.8, 2.8].map((z) => (
              <Bit key={z} at={[x, 1.6, z]} size={[0.5, 3.6, 0.6]} c="#eef2fb" />
            ))}
            <Bit at={[x, 3.5, 0]} size={[0.6, 0.5, 6.4]} c="#ff8a3d" />
          </group>
        ))}
      </Static>
    </group>
  );
}

const menu = () => panelTexture("menu", 768, 512, [{ text: "TODAY'S MENU", size: 74, colour: "#ffc23d" }, { text: "Sausages (loose)", size: 52 }, { text: "Peas (very loose)", size: 52 }, { text: "Soup: stand well back", size: 52, colour: "#ff6b7a" }]);
const corn = () => panelTexture("corn", 768, 320, [{ text: "HYDROPONICS", size: 84, colour: "#4dff9a" }, { text: "Days since crop circle: 0", size: 50 }]);
const cold = () => panelTexture("cold", 768, 320, [{ text: "CRYO BAY", size: 88, colour: "#8dfff0" }, { text: "Quiet please. 412 asleep", size: 50 }]);
const outside = () => panelTexture("outside", 768, 256, [{ text: "MIND THE STEP", size: 88, colour: "#ffc23d" }, { text: "It is quite a big one", size: 50 }]);

/** Tables, tanks and sleepers: round the ring. */
function Ring() {
  const nap = useMemo(() => new THREE.MeshBasicMaterial({ color: "#8fe3ff", transparent: true, opacity: 0.45, depthWrite: false }), []);
  const g = GROUND_Y;
  const sleepers: Vec3[] = [spot(6, 10.4, 0.6, g), spot(6, 13.4, 0.6, g), spot(6, 16.4, 0.6, g), spot(6, 8.6, 21.5, g), spot(6, 11.6, 21.5, g), spot(6, 14.6, 21.5, g), spot(6, 22.6, 3, g), spot(6, 22.6, 8, g), spot(6, 22.6, 13, g)];
  return (
    <group userData={still}>
      <Static>
        {/* The canteen's tables, south and north of it. */}
        {[[3, 20.4], [9, 20.8], [15, 20.4], [6, -4], [13, -4]].map(([x, z], i) => (
          <group key={i} position={spot(4, x, z, g)}>
            <Tube at={[0, 0.5, 0]} r={0.14} h={1} c="#c3ccdf" n={10} />
            <Tube at={[0, 1.02, 0]} r={1.15} h={0.1} c={["#ff8a3d", "#fff3dc", "#46b983"][i % 3]} n={24} />
            {[0, 1, 2, 3].map((k) => (
              <Tube key={k} at={[Math.cos(k * 1.57 + 0.4) * 1.6, 0.3, Math.sin(k * 1.57 + 0.4) * 1.6]} r={0.34} r2={0.2} h={0.6} c="#ff6b5e" n={14} />
            ))}
            <Tube at={[0.3, 1.16, 0.2]} r={0.1} h={0.2} c="#ffffff" n={10} />
            <Tube at={[-0.35, 1.1, -0.2]} r={0.3} h={0.04} c="#ffffff" n={16} />
          </group>
        ))}
        <Plant at={spot(4, -3.6, 4, g)} s={1.8} />
        <Plant at={spot(4, 22.6, 6, g)} s={2} />
        {/* The farm's tanks. */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={spot(5, 19.4 + (i % 2) * 2.2, 18.2 + Math.floor(i / 2) * 2.6, g)}>
            <Tube at={[0, 1.1, 0]} r={0.85} h={2.2} c={i % 2 ? "#8fe3ff" : "#a4dc7c"} n={20} />
            <Tube at={[0, 2.25, 0]} r={0.92} h={0.16} c="#eef2fb" n={20} />
          </group>
        ))}
        {[2, 6, 10, 14, 18].map((x) => (
          <group key={x} position={spot(5, x, -4.4, g)}>
            <Bit at={[0, 0.6, 0]} size={[3, 0.5, 1.2]} c="#eef2fb" />
            {[-1, -0.33, 0.33, 1].map((k) => (
              <Blob key={k} at={[k, 1.08, 0]} r={0.36} c={x % 4 ? "#ff6b5e" : "#6fcf5a"} />
            ))}
          </group>
        ))}
        {/* Sleepers. */}
        {sleepers.map((at, i) => (
          <group key={i} position={at}>
            <Tube at={[0, 0.2, 0]} r={1} h={0.4} c="#eef2fb" n={20} />
            <Tube at={[0, 3, 0]} r={1} h={0.3} c="#eef2fb" n={20} />
            <Tube at={[0, 1.2, 0]} r={0.42} r2={0.3} h={1.7} c={["#ff8a3d", "#8d63d6", "#46b983"][i % 3]} n={12} />
            <Blob at={[0, 2.3, 0]} r={0.36} c={["#f2c6a0", "#9a6644", "#e0a878"][i % 3]} />
            <Tube at={[0, 2.62, 0]} r={0.05} r2={0.34} h={0.5} c={i % 2 ? "#ff6b5e" : "#3fa7e0"} n={12} />
          </group>
        ))}
      </Static>
      {sleepers.map((at, i) => (
        <mesh key={i} position={[at[0], at[1] + 1.6, at[2]]} material={nap}>
          <cylinderGeometry args={[0.92, 0.92, 2.6, 20, 1, true]} />
        </mesh>
      ))}
      <Panel at={spot(4, 9.5, -1.6, 3)} turn={0} size={[3.6, 2.4]} tex={menu()} />
      <Panel at={spot(5, 11, -2, 3)} turn={0} size={[4.4, 1.83]} tex={corn()} />
      <Panel at={spot(6, 13.4, 2.6, 2.6)} turn={0} size={[3.8, 1.58]} tex={cold()} />
    </group>
  );
}

/** What's bolted to the outside, and who's out there bolting it. */
function Outside() {
  const sun = useRef<THREE.Group>(null);
  const man = useRef<THREE.Group>(null);
  const wave = useRef<THREE.Group>(null);
  const [disc, halo] = useMemo(() => [new THREE.MeshBasicMaterial({ color: "#fffbe0", fog: false, toneMapped: false }), new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.35, fog: false, toneMapped: false, depthWrite: false })], []);
  useFrame(() => {
    const t = gameRefs.physTime;
    // (It comes up in line with the mirrors on the seventh, and goes back round.)
    const s = sinceDawn({ period: 20 }, t);
    const up = s < 4 ? 1 : s < 9 ? 1 - ((s - 4) / 5) ** 2 : s > 18.5 ? 1 - ((20 - s) / 1.5) ** 2 : 0;
    if (sun.current) sun.current.position.set(-116, -40 + up * 62, -158);
    if (man.current) man.current.rotation.set(Math.sin(t * 0.3) * 0.3, t * 0.12, Math.sin(t * 0.23) * 0.4);
    if (wave.current) wave.current.rotation.z = Math.sin(t * 4) * 0.4;
  });
  const g = GROUND_Y;
  return (
    <group userData={still}>
      <group ref={sun}>
        <mesh material={disc}>
          <sphereGeometry args={[9, 32, 20]} />
        </mesh>
        <mesh material={halo}>
          <sphereGeometry args={[13, 32, 20]} />
        </mesh>
      </group>
      <Static>
        {/* Aerials, tanks and vents. */}
        {[[100, 63], [140, 61.5], [115, 31], [143.5, 40], [174, 40]].map(([x, z], i) => (
          <group key={i} position={[x, g, z]}>
            <Tube at={[0, 1.6, 0]} r={0.09} h={3.2} c="#c3ccdf" n={8} />
            {[0.9, 1.8, 2.6].map((y, k) => (
              <Bit key={y} at={[0, y, 0]} size={[1.6 - k * 0.4, 0.08, 0.08]} rot={[0, i, 0]} c="#eef2fb" />
            ))}
            <Blob at={[0, 3.3, 0]} r={0.16} c="#ff4a5e" />
          </group>
        ))}
        {[[91, 62], [95, 62.4], [112.4, 63.6], [131, 62.4]].map(([x, z], i) => (
          <group key={i} position={[x, g, z]}>
            <Blob at={[0, 1, 0]} r={1.3} c={i % 2 ? "#eef2fb" : "#ffc23d"} />
            <Tube at={[0, 0.2, 0]} r={1.35} h={0.4} c="#c3ccdf" n={20} />
          </group>
        ))}
        <Shuttle at={[186, 1, 44]} turn={Math.PI} s={1.1} c="#46b983" />
      </Static>
      {/* Somebody's been out here since Tuesday. */}
      <group ref={man} position={[114.5, 4.6, 57]}>
        <Astronaut wave={wave} />
      </group>
      <Panel at={[84.2, 2.6, 47]} turn={Math.PI / 2} size={[3.9, 1.3]} tex={outside()} />
    </group>
  );
}

/** Whatever's been left for the others is only there on their turn (and not if they've got a Shield up). */
function Jinx() {
  useFrame(() => {
    const g = useGame.getState();
    if (watching(g)) return;
    if (g.phase !== "rolling") spaceLive.notes = 0;
    const { by, from, to } = spaceLive.jinx;
    spaceLive.jinxed = g.turnId > from && g.turnId <= to && g.current !== by && !g.effects[g.current]?.shield;
  });
  return null;
}

/** Start each hole with everything where it belongs. */
function useFreshHole(hole: HoleDef) {
  const reset = useGame((s) => s.resetId);
  useLayoutEffect(() => {
    // (Online, whoever's turn it is picks for everybody.)
    if (watching(useGame.getState())) return;
    spaceLive.empty = Math.floor(Math.random() * CASES);
    spaceLive.messed = [];
    spaceLive.crop = Math.floor(Math.random() * 3);
    spaceLive.jinx = { by: -1, from: 0, to: -1 };
    spaceLive.jinxed = false;
    spaceFx.event = null;
    spaceFx.knocks = {};
  }, [hole, reset]);
}

export default function Station({ hole }: { hole: HoleDef }) {
  useFreshHole(hole);
  // (Only the furniture near enough to see.)
  const n = hole.number;
  // (And none of it from the last nine.)
  if (n > 9)
    return (
      <group>
        <Stars />
        <Jinx />
        {n > 16 && <Edge deck={decksOf(n)[0]} rail={false} />}
        <Far n={n} />
      </group>
    );
  return (
    <group>
      <Stars />
      <Heavens />
      <Traffic />
      <Jinx />
      <Edge deck={DECK} />
      <Edge deck={RING} />
      <Edge deck={HULL} rail={false} />
      <Ribs />
      <Docked />
      {n < 5 && <Furniture />}
      {n < 5 && <Cleaner />}
      {n < 5 && <Loose />}
      {n > 2 && <Ring />}
      {n > 3 && <Outside />}
    </group>
  );
}
