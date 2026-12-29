"use client";

// What's round about on the last nine: the Moon, the inside of a flying
// saucer, an asteroid, the edge of a black hole, and the bridge.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { DESERT_Y, GROUND_Y } from "../constants";
import { AT, spot } from "../holes/space/plan";
import type { Vec3 } from "../holes/types";
import { toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { repeated } from "../textures";
import { clear, glow } from "./bits";
import { Boulder } from "./FarProps";
import { discTexture, moondustTexture } from "./farTextures";
import { Astronaut } from "./HullPieces";
import { Buggy, Cow } from "./MoonPieces";
import { Bit, Blob, Plant, Shuttle, Tube } from "./parts";
import { earthTexture, panelTexture, unlit, windowsTexture } from "./textures";
import { Visitor } from "./VisitorPieces";

const still = { noCam: true, noFade: true };
const g = GROUND_Y;
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function Sign({ at, turn = 0, size, tex }: { at: Vec3; turn?: number; size: [number, number]; tex: THREE.Texture }) {
  const m = useMemo(() => unlit(tex), [tex]);
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <mesh material={m}>
        <planeGeometry args={size} />
      </mesh>
      <Bit at={[0, 0, -0.1]} size={[size[0] + 0.2, size[1] + 0.2, 0.16]} c="#eef2fb" />
      {[-1, 1].map((s) => (
        <Tube key={s} at={[s * size[0] * 0.38, -at[1] / 2 - size[1] / 4, -0.12]} r={0.08} h={at[1] - size[1] / 2} c="#c3ccdf" n={8} />
      ))}
    </group>
  );
}

/** Home, from here. */
function Earth({ at, r }: { at: Vec3; r: number }) {
  const ball = useRef<THREE.Mesh>(null);
  const m = useMemo(() => ({
    earth: new THREE.MeshToonMaterial({ map: earthTexture(), gradientMap: toonGradient(), fog: false }),
    air: new THREE.MeshBasicMaterial({ color: "#7cc4ff", transparent: true, opacity: 0.22, side: THREE.BackSide, fog: false, depthWrite: false }),
  }), []);
  useFrame((_, dt) => void (ball.current && (ball.current.rotation.y += dt * 0.012)));
  return (
    <group position={at}>
      <mesh ref={ball} material={m.earth} rotation={[0.2, 1, 0.4]}>
        <sphereGeometry args={[r, 48, 32]} />
      </mesh>
      <mesh material={m.air}>
        <sphereGeometry args={[r * 1.065, 40, 26]} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ 10 to 12

/** Lay the dust on something standing at (x, z) the way it lies on the ground, instead of stretching one picture of it round the whole thing. */
function dusted(o: THREE.BufferGeometry, x: number, z: number) {
  const p = o.attributes.position;
  const uv = o.attributes.uv;
  // (Up a slope counts as further off, or it would smear down the steep sides.)
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / 14, -(p.getZ(i) + z + p.getY(i) * 0.9) / 14);
  return o;
}

function Moon() {
  const wave = useRef<THREE.Group>(null);
  const ground = useMemo(() => toonMap(repeated(moondustTexture(), 1, 1)), []);
  const { rocks, craters, hills } = useMemo(() => {
    const r = rng(17);
    const clearOf = (x: number, z: number, by: number) => x < -4 - by || x > 119 + by || z < 595 - by || z > 634 + by;
    const rocks: [Vec3, number, string, number][] = [];
    while (rocks.length < 90) {
      const [x, z] = [58 + (r() - 0.5) * 230, 614 + (r() - 0.5) * 190];
      const s = 0.25 + r() ** 3 * 2.2;
      if (clearOf(x, z, s + 1)) rocks.push([[x, g + s * 0.25, z], s, ["#a59db8", "#bdb6cd", "#8f87a4"][Math.floor(r() * 3)], r() * 6]);
    }
    const craters: [number, number, number][] = [];
    while (craters.length < 26) {
      const [x, z, s] = [58 + (r() - 0.5) * 240, 614 + (r() - 0.5) * 210, 2 + r() ** 2 * 10];
      if (clearOf(x, z, s + 1.5) && craters.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + s + 1)) craters.push([x, z, s]);
    }
    // (The Moon doesn't go on for ever: hills hide where it stops.)
    const hills = Array.from({ length: 44 }, (_, i) => {
      const a = (i / 44) * Math.PI * 2;
      const d = 150 + r() * 18;
      return [58 + Math.cos(a) * d, 614 + Math.sin(a) * d, 13 + r() * 12, 5 + r() * 13] as const;
    });
    return { rocks, craters, hills };
  }, []);
  const { rims, mounds } = useMemo(
    () => ({
      rims: craters.map(([x, z, r]) => dusted(new THREE.TorusGeometry(r, 0.14 * r + 0.12, 9, 34).scale(1, 1, 0.7).rotateX(Math.PI / 2), x, z)),
      mounds: hills.map(([x, z, r, h]) => dusted(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, h, r), x, z)),
    }),
    [craters, hills],
  );
  useEffect(() => () => [...rims, ...mounds].forEach((x) => x.dispose()), [rims, mounds]);
  const dark = useMemo(() => new THREE.MeshToonMaterial({ color: "#6f6886", gradientMap: toonGradient() }), []);
  useFrame(({ clock }) => {
    if (wave.current) wave.current.rotation.z = Math.sin(clock.elapsedTime * 4) * 0.4;
  });
  return (
    <group userData={still}>
      <Earth at={[10, 74, 395]} r={30} />
      <Static>
        {rocks.map(([at, r, c, t], i) => (
          <Boulder key={i} at={at} r={r} c={c} turn={t} />
        ))}
        {craters.map(([x, z, r], i) => (
          <group key={i} position={[x, g, z]}>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={dark}>
              <circleGeometry args={[r, 28]} />
            </mesh>
            <mesh geometry={rims[i]} material={ground} receiveShadow />
          </group>
        ))}
        {hills.map(([x, z, r, h], i) => (
          <mesh key={i} position={[x, g - 1, z]} geometry={mounds[i]} material={ground} />
        ))}
        {/* The rim of the one on the tenth. */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 0.7 + 0.2;
          return <Boulder key={i} at={[...([AT[10][0] + 14.6 + Math.cos(a) * (3 + (i % 3) * 1.4), DESERT_Y + 0.1, AT[10][1] + 12 + Math.sin(a) * (2 + (i % 2))] as const)]} r={0.3 + (i % 3) * 0.16} turn={i} />;
        })}
        {/* Where everybody lives. */}
        {[[34, 588, 5], [43, 584, 3.4], [97, 640, 4.4]].map(([x, z, r], i) => (
          <group key={i} position={[x, g, z]}>
            <Blob at={[0, 0.2, 0]} r={r} c="#eef2fb" scale={[1, 0.8, 1]} />
            <Tube at={[0, 0.5, 0]} r={r * 1.02} h={0.9} c="#ff8a3d" n={30} />
            {[-0.6, 0, 0.6].map((a) => (
              <Blob key={a} at={[Math.sin(a) * r * 0.86, r * 0.42, Math.cos(a) * r * 0.86]} r={r * 0.14} c="#ffd98a" />
            ))}
          </group>
        ))}
        <Tube at={[38.8, g + 0.9, 586]} r={0.9} h={5} rot={[0, 0.42, Math.PI / 2]} c="#c3ccdf" n={16} />
        {/* A buggy that didn't make it, and one that's having a rest. */}
        <group position={[36, g, 636]} rotation={[0, 0.8, 2.6]}>
          <Buggy />
        </group>
        <group position={[80, g, 598]} rotation={[0, 2.2, 0]} scale={1.3}>
          <Buggy />
        </group>
        <Shuttle at={[134, 1.1, 606]} turn={0.8} c="#3fa7e0" />
      </Static>
      {/* Somebody waving at the tenth tee, and somebody having a sit down. */}
      <group position={[-4.5, 1, 612]} rotation={[0, 1.2, 0]}>
        <Astronaut wave={wave} />
      </group>
      <group position={[73.4, 1, 599.4]} rotation={[0, 0.3, 0]}>
        <Astronaut />
      </group>
      <Sign at={[8, 2.4, 597]} size={[4.6, 1.55]} tex={panelTexture("moon", 768, 256, [{ text: "THE MOON", size: 104 }, { text: "Population 3. One's on holiday", size: 44, colour: "#ffc23d" }])} />
      <Sign at={[60, 2.5, 604]} size={[4.4, 1.5]} tex={panelTexture("launch", 768, 256, [{ text: "LAUNCH TODAY", size: 92, colour: "#4dff9a" }, { text: "Every ten seconds, weather permitting", size: 40 }])} />
      <Sign at={[109, 2.3, 609]} turn={-0.4} size={[4.2, 1.4]} tex={panelTexture("nothing", 768, 256, [{ text: "NOTHING TO SEE HERE", size: 68 }, { text: "Please stop looking", size: 48, colour: "#ff6b7a" }])} />
    </group>
  );
}

// ------------------------------------------------------------------ 13 to 15

const SX = 56;
const SZ = -585;
function Aboard() {
  const beams = useRef<THREE.Group>(null);
  const bobbers = useRef<(THREE.Group | null)[]>([]);
  const m = useMemo(() => ({
    wall: new THREE.MeshToonMaterial({ color: "#6a4fc0", gradientMap: toonGradient(), side: THREE.BackSide }),
    band: new THREE.MeshBasicMaterial({ color: "#4dffc0", side: THREE.BackSide, toneMapped: false }),
    rib: new THREE.MeshToonMaterial({ color: "#8f74e6", gradientMap: toonGradient() }),
    glass: clear("#8dffd0", 0.28),
    light: glow("#ff8ad6"),
  }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (beams.current) beams.current.rotation.y = t * 0.05;
    bobbers.current.forEach((b, i) => b && (b.position.y = 1.6 + Math.sin(t * 1.1 + i * 2) * 0.22));
  });
  const watching: [Vec3, number, string, number][] = [
    [spot(13, 9, 28, g), 3.1, "#6fdc6a", 1.5], [spot(13, 12, 28.6, g), 3.1, "#ff9ad0", 1.2], [spot(13, 34, 12, g), -1.7, "#8fb4ff", 1.6],
    [spot(14, 16, 33, g), 3.14, "#6fdc6a", 1.7], [spot(14, 19, 33.6, g), 3, "#ffd23f", 1.3], [spot(14, 10, 32.6, g), 2.9, "#ff9ad0", 1.5], [spot(14, 14, -3, g), 0, "#8fb4ff", 1.6], [spot(14, 19, -3.6, g), -0.2, "#6fdc6a", 1.4],
    [spot(15, 25, 27, g), -2.6, "#6fdc6a", 1.6], [spot(15, 28, 25, g), -2.4, "#ffd23f", 1.3], [spot(15, 14, 34, g), 3.14, "#ff9ad0", 1.6], [spot(15, 9, 34.4, g), 3, "#6fdc6a", 1.4],
  ];
  const jars = [spot(13, 21, 29.5, g), spot(13, 26, 30, g), spot(14, 27, 31, g), spot(15, 32, 8, g)];
  return (
    <group userData={still}>
      <mesh position={[SX, 5.5, SZ]} material={m.wall}>
        <cylinderGeometry args={[52, 65, 11.2, 72, 1, true]} />
      </mesh>
      <mesh position={[SX, 4, SZ]} material={m.band}>
        <cylinderGeometry args={[60, 60.6, 0.5, 72, 1, true]} />
      </mesh>
      <group ref={beams} position={[SX, 0, SZ]}>
        {Array.from({ length: 18 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.349) * 57, 7.4, Math.sin(i * 0.349) * 57]} material={m.light}>
            <sphereGeometry args={[0.6, 12, 8]} />
          </mesh>
        ))}
      </group>
      <Static>
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <group key={i} position={[SX + Math.cos(a) * 60, g, SZ + Math.sin(a) * 60]} rotation={[0, -a, 0]}>
              <mesh position={[-0.6, 4.4, 0]} rotation={[0, 0, 0.42]} material={m.rib}>
                <boxGeometry args={[1, 9.6, 1.4]} />
              </mesh>
            </group>
          );
        })}
        {watching.map(([at, turn, c, s], i) => (
          <group key={i} position={at} rotation={[0, turn, 0]}>
            <Visitor c={c} s={s} />
          </group>
        ))}
        {jars.map((at, i) => (
          <group key={i} position={at}>
            <Tube at={[0, 0.25, 0]} r={1.35} h={0.5} c="#d3c4ff" n={24} />
            <Tube at={[0, 3.9, 0]} r={1.35} h={0.4} c="#d3c4ff" n={24} />
          </group>
        ))}
        {/* The paddock's feed. */}
        <group position={spot(13, 33.4, 7, g)}>
          <Tube at={[0, 0.7, 0]} r={0.75} h={1.5} rot={[Math.PI / 2, 0, 0]} c="#ffd98a" n={20} />
          <Tube at={[1.7, 0.7, 0.4]} r={0.75} h={1.5} rot={[Math.PI / 2, 0, 0.4]} c="#f2c25a" n={20} />
        </group>
        {/* Loudspeakers, for the fourteenth. */}
        {[[2, 0], [30, 30], [30.5, 1]].map(([x, z], i) => (
          <group key={i} position={spot(14, x, z, g)} rotation={[0, Math.atan2(16 - x, 15 - z), 0]}>
            <Bit at={[0, 1.4, 0]} size={[1.5, 2.8, 1.1]} c="#2a1f55" />
            {[0.8, 2.05].map((y, k) => (
              <Tube key={y} at={[0, y, 0.55]} r={k ? 0.36 : 0.55} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#ff5ea8" n={20} />
            ))}
          </group>
        ))}
      </Static>
      {jars.map((at, i) => (
        <group key={i} position={[at[0], 0, at[2]]}>
          <mesh position={[0, 2, 0]} material={m.glass} raycast={() => null}>
            <cylinderGeometry args={[1.28, 1.28, 3.5, 24, 1, true]} />
          </mesh>
          <group ref={(b) => void (bobbers.current[i] = b)} position={[0, 1.6, 0]} rotation={[0.3, i, 0.2]}>
            {i === 0 ? (
              <group position={[0, -0.6, 0]}>
                <Cow />
              </group>
            ) : i === 1 ? (
              // A postbox. They're going to be very disappointed.
              <Static>
                <Tube at={[0, 0, 0]} r={0.42} h={1.5} c="#e0303a" n={18} />
                <Blob at={[0, 0.75, 0]} r={0.46} c="#e0303a" scale={[1, 0.45, 1]} />
                <Bit at={[0, 0.42, 0.4]} size={[0.44, 0.08, 0.06]} c="#1d1a24" />
              </Static>
            ) : i === 2 ? (
              <Plant at={[0, -0.6, 0]} s={1.3} />
            ) : (
              // A garden gnome.
              <Static>
                <Tube at={[0, -0.2, 0]} r={0.22} r2={0.42} h={0.8} c="#3fa7e0" n={14} />
                <Blob at={[0, 0.34, 0]} r={0.27} c="#f2c6a0" />
                <Blob at={[0, 0.2, 0.16]} r={0.22} c="#ffffff" />
                <Tube at={[0, 0.82, 0]} r={0.02} r2={0.3} h={0.75} c="#ff4d4d" n={14} />
              </Static>
            )}
          </group>
        </group>
      ))}
      <Sign at={spot(13, 17, -2, 2.5)} size={[4.8, 1.6]} tex={panelTexture("paddock", 768, 256, [{ text: "EARTHLINGS", size: 96, colour: "#4dff9a" }, { text: "Please do not feed", size: 52 }], "#2a1f55", "#ff5ea8")} />
      <Sign at={spot(14, 16, -5.5, 3.4)} size={[5.4, 1.6]} tex={panelTexture("greet", 768, 228, [{ text: "WE COME IN C MAJOR", size: 72, colour: "#ffd23f" }], "#2a1f55", "#ff5ea8")} />
    </group>
  );
}

// ------------------------------------------------------------------ 16

function Asteroid() {
  const drift = useRef<THREE.Group>(null);
  const sun = useMemo(() => [new THREE.MeshBasicMaterial({ color: "#fffbe0", fog: false, toneMapped: false }), new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.35, fog: false, toneMapped: false, depthWrite: false })], []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (drift.current) drift.current.rotation.y = t * 0.02;
  });
  const [cx, cz] = [17.2, 916];
  const edge = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    return [[cx + Math.cos(a) * 26, g - 0.7, cz + Math.sin(a) * 26] as Vec3, 1.5 + (i % 4) * 0.45, i] as const;
  });
  const far = useMemo(() => {
    const r = rng(29);
    return Array.from({ length: 60 }, (_, i) => {
      const [a, d] = [r() * 6.3, 55 + r() * 120];
      return [[Math.cos(a) * d, (r() - 0.45) * 60, Math.sin(a) * d] as Vec3, 1 + r() ** 2 * 6, i] as const;
    });
  }, []);
  return (
    <group userData={still}>
      <Earth at={[-80, 60, 700]} r={13} />
      {sun.map((m, i) => (
        <mesh key={i} position={[150, 70, 740]} material={m}>
          <sphereGeometry args={[i ? 13 : 9, 32, 20]} />
        </mesh>
      ))}
      <Static>
        {edge.map(([at, r, i]) => (
          <Boulder key={i} at={at} r={r} c={i % 2 ? "#8a6a5a" : "#7c5c4c"} turn={i} />
        ))}
        <mesh position={[cx, g - 9.6, cz]} scale={[26.5, 9.4, 26.5]} material={toonMap(repeated(moondustTexture(), 4, 2), "#c9a088")}>
          <icosahedronGeometry args={[1, 3]} />
        </mesh>
        {/* The miners' hut, and what they've dug out so far. */}
        <group position={[34.2 + 3, g, 904]} rotation={[0, -1.2, 0]}>
          <Bit at={[0, 1, 0]} size={[2.6, 2, 2]} c="#c3ccdf" />
          <Bit at={[0, 2.1, 0]} size={[3, 0.24, 2.4]} c="#ff8a3d" />
          <Bit at={[0, 0.75, 1.02]} size={[0.8, 1.5, 0.06]} c="#3b4a80" />
        </group>
      </Static>
      <group ref={drift} position={[cx, 0, cz]}>
        <Static>
          {far.map(([at, r, i]) => (
            <Boulder key={i} at={at} r={r} c={i % 3 ? "#7c6a72" : "#9a7a68"} turn={i} />
          ))}
        </Static>
      </group>
      <group position={[-3.6, 1.05, 917]} rotation={[0, 1.4, 0]}>
        <Astronaut />
      </group>
      <Sign at={[17, 2.4, 898]} size={[4.8, 1.6]} tex={panelTexture("rock", 768, 256, [{ text: "MIND THE CRACK", size: 88, colour: "#ffc23d" }, { text: "It's going to mind you", size: 48 }])} />
    </group>
  );
}

// ------------------------------------------------------------------ 17

function Brink() {
  const bits = useRef<(THREE.Group | null)[]>([]);
  const sky = useRef<THREE.Mesh>(null);
  const galaxy = useMemo(() => new THREE.MeshBasicMaterial({ map: discTexture(), transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false }), []);
  const loose = useMemo(() => {
    const r = rng(37);
    return Array.from({ length: 22 }, () => {
      const [a, d] = [r() * 6.3, 27 + r() * 26];
      return { a, d, y: -5 + r() * 14, s: 0.7 + r() * 1.8, v: 0.02 + r() * 0.05, c: ["#dfe2ff", "#8d63d6", "#ff8a3d", "#6ee2e0"][Math.floor(r() * 4)] };
    });
  }, []);
  useFrame(() => {
    const t = gameRefs.physTime;
    if (sky.current) sky.current.rotation.z = t * 0.03;
    bits.current.forEach((b, i) => {
      if (!b) return;
      const l = loose[i];
      const a = l.a + t * l.v;
      b.position.set(315 + Math.cos(a) * l.d, l.y, 615.5 + Math.sin(a) * l.d);
      b.rotation.set(a * 3, a * 2, a);
    });
  });
  return (
    <group userData={still}>
      <mesh ref={sky} position={[270, 62, 420]} rotation={[0.9, 0.3, 0]} material={galaxy} raycast={() => null}>
        <planeGeometry args={[150, 150]} />
      </mesh>
      {loose.map((l, i) => (
        <group key={i} ref={(b) => void (bits.current[i] = b)} scale={l.s}>
          <Bit at={[0, 0, 0]} size={[1.6, 0.16, 1.2]} c={l.c} />
        </group>
      ))}
      <Sign at={[309, 2.6, 598.1]} size={[4.8, 1.6]} tex={panelTexture("event", 768, 256, [{ text: "EVENT HORIZON", size: 88, colour: "#ffc23d" }, { text: "No re-entry", size: 52 }])} />
      <Sign at={[325, 2.4, 598.1]} size={[4.2, 1.4]} tex={panelTexture("yesterday", 768, 256, [{ text: "BACK IN FIVE MINUTES", size: 62 }, { text: "(Five minutes ago)", size: 46, colour: "#8dfff0" }])} />
    </group>
  );
}

// ------------------------------------------------------------------ 18

function Bridge() {
  const m = useMemo(() => ({ windows: new THREE.MeshBasicMaterial({ map: repeated(windowsTexture(), 5, 1), toneMapped: false }), glass: clear("#6ec8ff", 0.1) }), []);
  const crew = ["#ff4d4d", "#ffc23d", "#3fa7e0"];
  return (
    <group userData={still}>
      <Earth at={[330, 46, 730]} r={26} />
      <Static>
        {/* The big window, and the desks along it. */}
        {[396, 407, 418, 429, 440].map((x) => (
          <Bit key={x} at={[x, 4.6, 893]} size={[0.5, 9.4, 0.5]} c="#dfe5f2" />
        ))}
        <Bit at={[418, 9.3, 893]} size={[46, 0.6, 0.8]} c="#ff8a3d" />
        <Bit at={[418, 0.3, 893]} size={[46, 0.9, 0.8]} c="#dfe5f2" />
        {/* Where the captain sits, and the captain. */}
        <group position={[437.6, g, 907]} rotation={[0, -1.9, 0]}>
          <Tube at={[0, 0.2, 0]} r={1.2} h={0.4} c="#dfe5f2" n={24} />
          <Bit at={[0, 0.9, 0]} size={[1.2, 0.3, 1.1]} c="#a8202e" />
          <Bit at={[0, 1.8, -0.5]} size={[1.2, 1.7, 0.24]} c="#a8202e" />
          {[-0.7, 0.7].map((x) => (
            <Bit key={x} at={[x, 1.25, 0]} size={[0.22, 0.2, 1.1]} c="#2a3260" />
          ))}
          <Tube at={[0, 1.6, -0.1]} r={0.26} r2={0.36} h={1.1} c="#ffc23d" n={14} />
          <Blob at={[0, 2.4, -0.1]} r={0.32} c="#e0a878" />
          <Tube at={[0, 2.72, -0.1]} r={0.36} h={0.18} c="#2a3260" n={18} />
        </group>
        {/* (Everybody else is looking the other way.) */}
        {([[407, 0], [413, 1], [423, 2], [431, 0]] as const).map(([x, c], i) => (
          <group key={i} position={[x, g, 894.4]}>
            <Bit at={[0, 0.6, -0.4]} size={[3.4, 1.2, 0.8]} c="#c3ccdf" />
            <Bit at={[0, 1.25, -0.4]} size={[3.4, 0.1, 0.9]} rot={[0.3, 0, 0]} c="#2a3260" />
            <Tube at={[0, 0.8, 0.5]} r={0.24} r2={0.34} h={1.1} c={crew[c]} n={14} />
            <Blob at={[0, 1.6, 0.5]} r={0.29} c={["#f2c6a0", "#9a6644", "#e0a878", "#6b442c"][i]} />
            <Blob at={[0, 1.72, 0.56]} r={0.29} c={["#5b3d2e", "#1d1a24", "#ffb24d", "#1d1a24"][i]} />
          </group>
        ))}
        <Plant at={[395.6, g, 932]} s={2} />
        <Plant at={[438.6, g, 933]} s={1.8} />
      </Static>
      {[401.5, 412.5, 423.5, 434.5].map((x) => (
        <mesh key={x} position={[x, 5, 893]} material={m.glass} raycast={() => null}>
          <planeGeometry args={[10.5, 8.4]} />
        </mesh>
      ))}
      <Sign at={[402, 2.6, 933.4]} turn={Math.PI} size={[4.8, 1.6]} tex={panelTexture("bridge", 768, 256, [{ text: "THE BRIDGE", size: 96 }, { text: "Days since self-destruct: 0", size: 48, colour: "#ff6b7a" }])} />
    </group>
  );
}

export function Far({ n }: { n: number }) {
  return n < 13 ? <Moon /> : n < 16 ? <Aboard /> : n === 16 ? <Asteroid /> : n === 17 ? <Brink /> : <Bridge />;
}
