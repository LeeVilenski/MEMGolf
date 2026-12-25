"use client";

// What's on the Moon: a ramp, a lander, a flag, a rocket, some buggies, and a
// flying saucer that isn't there. (What they do is in far.ts, and when in clock.ts.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { CloakPiece, DeflectorPiece, LanderPiece, LeapPiece, RoamerPiece, RocketPiece } from "../holes/spaceTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { DESERT_Y } from "../constants";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { AMBER, GREEN, RED, clear, ease, glow } from "./bits";
import { BURN, CLOAK, FLAG_ON, countOf, facesOf, flagTurn, roamerAt, sincePuff, sinceZero, trodden } from "./clock";
import { BULLSEYE, EXHAUST } from "./far";
import { cowTexture } from "./farTextures";
import { sinceSpace, sinceSpaceKnock, spaceFx } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { hazardTexture, panelTexture, unlit } from "./textures";

const flatOn: Vec3 = [-Math.PI / 2, 0, 0];
const yawOf = ([x, z]: Vec2) => Math.atan2(x, z);

// ------------------------------------------------------------------ 10. the ramp

/** The lander's flag: it's on the end of a pole, and it only faces the ramp when it's just been blown round. */
function Flag({ at, dir, half, low, high }: NonNullable<LeapPiece["flag"]> & { dir: Vec2 }) {
  const cloth = useRef<THREE.Group>(null);
  const face = useMemo(() => ({ on: glow("#ffe27a"), off: glow("#ff8a3d") }), []);
  const mesh = useRef<THREE.Mesh>(null);
  const lander = useGame.getState().hole.pieces.find((p) => p.kind === "lander") as LanderPiece | undefined;
  useFrame(() => {
    const t = gameRefs.physTime;
    const turn = lander ? flagTurn(lander, t) : 0;
    if (cloth.current) cloth.current.rotation.y = -turn;
    if (mesh.current) mesh.current.material = turn < FLAG_ON ? face.on : face.off;
  });
  const h = high - low;
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, yawOf(dir), 0]}>
      <group position={[-half - 0.05, 0, 0]}>
        <Static>
          <Tube at={[0, high / 2 + 0.1, 0]} r={0.035} h={high + 0.2} c="#f4f6fc" n={8} />
          <Blob at={[0, high + 0.24, 0]} r={0.08} c="#ffc23d" />
        </Static>
        <group ref={cloth}>
          <Bit at={[half, high + 0.02, 0]} size={[half * 2, 0.04, 0.04]} c="#f4f6fc" />
          <mesh ref={mesh} position={[half, low + h / 2, 0]} castShadow>
            <boxGeometry args={[half * 2, h, 0.03]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[half, low + h / 2, s * 0.02]} rotation={[0, s < 0 ? Math.PI : 0, 0]}>
              <mesh material={toonMap(flagTexture())}>
                <planeGeometry args={[half * 1.86, h * 0.86]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
const flagTexture = () => panelTexture("smallputt", 256, 160, [{ text: "ONE", size: 44, colour: "#ffc23d" }, { text: "SMALL PUTT", size: 38 }], "#2f3f9e", "#ffffff");

export function Leap({ piece }: { piece: LeapPiece }) {
  const { half: w, run } = piece;
  const arrows = useRef<(THREE.Mesh | null)[]>([]);
  const lit = useMemo(() => [0, 1, 2].map(() => glow("#ff8a3d")), []);
  const chevron = useMemo(() => {
    const s = new THREE.Shape(([[-0.5, -0.2], [0, 0.18], [0.5, -0.2], [0.5, 0], [0, 0.4], [-0.5, 0]] as const).map(([x, y]) => new THREE.Vector2(x * w * 1.2, y)));
    // (Its point towards +z.)
    return new THREE.ShapeGeometry(s).rotateX(Math.PI / 2);
  }, [w]);
  useFrame(() => lit.forEach((m, i) => m.color.set(Math.floor(gameRefs.physTime * 4) % 4 === i ? "#fff3b0" : "#ff8a3d")));
  return (
    <group>
      <group position={[piece.at[0], 0, piece.at[1]]} rotation={[0, yawOf(piece.dir), 0]}>
        <Static>
          <Bit at={[0, 0.02, 0.05]} size={[w * 2, 0.05, 0.16]} rot={[-0.35, 0, 0]} c={toonMap(hazardTexture())} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Tube at={[s * (w + 0.1), 0.35, 0]} r={0.06} h={0.7} c="#eef2fb" n={10} />
              <Blob at={[s * (w + 0.1), 0.76, 0]} r={0.12} c="#ff8a3d" />
            </group>
          ))}
        </Static>
        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(m) => void (arrows.current[i] = m)} geometry={chevron} material={lit[i]} position={[0, 0.02, -run + 0.35 + (i * run) / 3.4]} raycast={() => null} />
        ))}
      </group>
      {piece.flag && <Flag {...piece.flag} dir={piece.dir} />}
    </group>
  );
}

export function Lander({ piece }: { piece: LanderPiece }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  const lamp = useMemo(() => glow(RED), []);
  const cloud = useMemo(() => clear("#ece8f6", 0.5), []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const s = sincePuff(piece, t);
    // (It gets itself worked up first.)
    lamp.color.set(piece.period - s < 1.2 ? (Math.floor(t * 8) % 2 ? "#ffffff" : AMBER) : s < 1.6 ? GREEN : RED);
    cloud.opacity = Math.max(0, 0.6 * (1 - s / 1.4));
    puffs.current.forEach((p, i) => {
      if (!p) return;
      p.visible = s < 1.4;
      const a = Math.atan2(-6, -6.5) + (i - 4) * 0.16;
      const d = 1 + (1 - Math.exp(-s * 4)) * (3 + (i % 3) * 1.5);
      p.position.set(Math.cos(a) * d, 1.9 + (i % 2) * 0.4, Math.sin(a) * d);
      p.scale.setScalar(0.3 + s * (0.9 + (i % 3) * 0.3));
    });
  });
  return (
    <group position={[piece.at[0], DESERT_Y, piece.at[1]]}>
      <Static>
        <Tube at={[0, 1.9, 0]} r={1.35} h={1} c="#ffc23d" n={8} />
        <Tube at={[0, 1.36, 0]} r={1.38} h={0.12} c="#c98a2a" n={8} />
        <Tube at={[0, 1.05, 0]} r={0.35} r2={0.62} h={0.6} c="#5b6690" n={16} />
        <Tube at={[0, 2.9, 0]} r={0.85} r2={1.15} h={1.1} c="#eef2fb" n={8} />
        <Bit at={[-0.5, 3, 0.86]} size={[0.5, 0.42, 0.2]} rot={[0, -0.4, 0]} c="#2a3260" />
        <Bit at={[0.5, 3, 0.86]} size={[0.5, 0.42, 0.2]} rot={[0, 0.4, 0]} c="#2a3260" />
        <Tube at={[0.4, 3.8, 0]} r={0.03} h={0.9} c="#eef2fb" n={6} />
        <Tube at={[0.4, 4.2, 0]} r={0.4} r2={0.05} h={0.18} rot={[0.5, 0, 0.5]} c="#eef2fb" n={16} />
        {[0, 1, 2, 3].map((i) => {
          const a = i * 1.571 + 0.785;
          const [c, s] = [Math.cos(a), Math.sin(a)];
          return (
            <group key={i}>
              <group position={[c * 1.75, 0.95, s * 1.75]} rotation={[0, -a, 0]}>
                <Tube at={[0, 0, 0]} r={0.07} h={2} rot={[0, 0, 0.5]} c="#c3ccdf" n={8} />
              </group>
              <Tube at={[c * 2.22, 0.08, s * 2.22]} r={0.42} r2={0.5} h={0.14} c="#ffc23d" n={16} />
            </group>
          );
        })}
        {/* The one that does the puffing. */}
        <group position={[-0.95, 2.6, -0.85]} rotation={[0, 0.83, 0]}>
          <Tube at={[-0.25, 0, 0]} r={0.12} r2={0.24} h={0.5} rot={[0, 0, Math.PI / 2]} c="#ff8a3d" n={12} />
        </group>
      </Static>
      <mesh position={[-0.2, 3.62, 0.2]} material={lamp}>
        <sphereGeometry args={[0.16, 12, 8]} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} ref={(m) => void (puffs.current[i] = m)} material={cloud} visible={false} renderOrder={3} raycast={() => null}>
          <sphereGeometry args={[0.4, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ something to come off

export function Deflector({ piece }: { piece: DeflectorPiece }) {
  const f = facesOf(piece.line)[0];
  const w = piece.half;
  return (
    <group position={[f.at[0], 0, f.at[1]]} rotation={[0, yawOf(f.n), 0]}>
      <Static>
        {/* (The face of it is a ball's radius behind where the ball turns round.) */}
        <Bit at={[0, 0.3, -0.13]} size={[w * 2, 0.6, 0.12]} c={toonMap(hazardTexture())} />
        {piece.look === "drum" && (
          <>
            {[-0.24, 0.24].map((x, i) => (
              <group key={x} position={[x * 1.3, 0, -0.56]}>
                <Tube at={[0, 0.55, 0]} r={0.33} h={1.1} c={i ? "#3fa7e0" : "#ff6b5e"} n={18} />
                {[0.2, 0.55, 0.9].map((y) => (
                  <Tube key={y} at={[0, y, 0]} r={0.35} h={0.05} c="#fff3dc" n={18} />
                ))}
              </group>
            ))}
            <Tube at={[0, 1.42, -0.56]} r={0.33} h={0.6} c="#ffc23d" n={18} />
          </>
        )}
        {piece.look === "trough" && (
          <>
            <Bit at={[0, 0.34, -0.5]} size={[w * 2.1, 0.5, 0.66]} c="#c3ccdf" />
            <Bit at={[0, 0.56, -0.5]} size={[w * 1.94, 0.1, 0.5]} c="#4cb8f0" />
            {[-1, 1].map((s) => (
              <Bit key={s} at={[s * w * 0.8, 0.12, -0.5]} size={[0.14, 0.24, 0.8]} c="#7a86ac" />
            ))}
          </>
        )}
        {piece.look === "rig" && (
          <group position={[0, 0, -0.85]}>
            {[[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].map(([x, z]) => (
              <Tube key={`${x}${z}`} at={[x * 0.62, 1.9, z * 0.62]} r={0.06} h={3.9} rot={[-z * 0.24, 0, x * 0.2]} c="#ffc23d" n={6} />
            ))}
            {[0.9, 1.8, 2.7].map((y, i) => (
              <Bit key={y} at={[0, y, 0]} size={[1.05 - i * 0.26, 0.09, 0.9 - i * 0.24]} c="#ff8a3d" />
            ))}
            <Tube at={[0, 1.7, 0]} r={0.09} h={3.4} c="#5b6690" n={8} />
            <Tube at={[0, 3.9, 0]} r={0.3} h={0.3} c="#ff4d4d" n={14} />
          </group>
        )}
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ 11. the rocket

const numbers = () => Array.from({ length: 10 }, (_, n) => unlit(panelTexture(`count${n}`, 192, 192, [{ text: String(n), size: 170, colour: n === 0 ? GREEN : n < 4 ? AMBER : "#f4f8ff" }])));
export function Rocket({ piece, cup }: { piece: RocketPiece; cup: Vec3 }) {
  const board = useRef<THREE.Mesh>(null);
  const boards = useMemo(numbers, []);
  const ship = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Group>(null);
  const blast = useRef<(THREE.Mesh | null)[]>([]);
  const [hot, core, smoke] = useMemo(() => [clear("#ff8a3d", 0.75), clear("#fff3b0", 0.95), clear("#ffd9b0", 0.6)], []);
  const pipe = useMemo(() => glow("#ff8a3d"), []);
  const [px, pz] = piece.pad;
  useFrame(() => {
    const t = gameRefs.physTime;
    const s = sinceZero(piece, t);
    if (board.current) board.current.material = boards[countOf(piece, t)];
    const since = sinceSpace("ignited", t);
    const legs = since < 9 ? sinceZero(piece, spaceFx.at) : 0;
    // (Lit at nothing, or as near after it as the ball got there.)
    const go = since - (legs < BURN ? 0.05 : piece.period - legs);
    const up = go > 0 && since < 9;
    if (ship.current) {
      ship.current.position.y = up ? (go < 1.2 ? 0 : 1.6 * (go - 1.2) ** 2.4) : 0;
      // (Next one, please. It comes up out of the floor.)
      if (up && go > 6) ship.current.position.y = Math.min(0, -11 + (go - 6) * 5.5);
      ship.current.position.x = up && go < 2 ? Math.sin(t * 70) * 0.04 : 0;
      ship.current.visible = !up || go < 5 || go > 6;
    }
    const k = up && go < 5 ? 2.4 : s < BURN ? 0.8 + Math.sin(t * 40) * 0.12 : piece.period - s < 3 ? 0.2 + Math.sin(t * 30) * 0.05 : 0.001;
    flame.current?.scale.set(Math.min(k, 1.3), k, Math.min(k, 1.3));
    pipe.color.set(up && go < 2.4 ? "#fff3b0" : s < BURN ? "#ffc23d" : "#8a5a4a");
    blast.current.forEach((m, i) => {
      if (!m) return;
      const u = (go - 0.55 - i * 0.05) / (EXHAUST + 0.3);
      m.visible = up && u > 0 && u < 1;
      m.position.set(piece.vent[0] + (cup[0] - piece.vent[0]) * u, 0.7 + Math.sin(i * 3) * 0.35 + u * 0.6, piece.vent[1] + Math.cos(i * 2) * 0.6);
      m.scale.setScalar(0.5 + u * 1.8);
    });
  });
  return (
    <group>
      <group position={[px, 0, pz]}>
        <Static>
          {/* The pad, on legs, with room for a ball underneath. */}
          <mesh position={[0, 0.03, 0]} rotation={flatOn} material={toonMap(hazardTexture())}>
            <ringGeometry args={[piece.r - 0.18, piece.r, 40]} />
          </mesh>
          {/* Where to be when it goes. */}
          <mesh position={[0, 0.032, 0]} rotation={flatOn} material={toon("#ff4d4d")}>
            <ringGeometry args={[BULLSEYE - 0.13, BULLSEYE, 32]} />
          </mesh>
          <mesh position={[0, 0.032, 0]} rotation={flatOn} material={toon("#ff4d4d")}>
            <circleGeometry args={[0.2, 20]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <Tube key={i} at={[Math.cos(i * 1.571 + 0.785) * 1.85, 0.6, Math.sin(i * 1.571 + 0.785) * 1.85]} r={0.11} h={1.2} c="#7a86ac" n={8} />
          ))}
          {/* The gantry. */}
          <group position={[-3.2, 0, 0]}>
            {[-0.5, 0.5].map((z) => (
              <Bit key={z} at={[0, 4.6, z]} size={[0.14, 9.2, 0.14]} c="#ff6b5e" />
            ))}
            {[1, 2.6, 4.2, 5.8, 7.4, 9].map((y) => (
              <Bit key={y} at={[0, y, 0]} size={[0.16, 0.12, 1.1]} c="#ff6b5e" />
            ))}
            <Bit at={[0.75, 7.4, 0]} size={[1.5, 0.12, 0.5]} c="#c3ccdf" />
          </group>
          {/* Where the exhaust goes. */}
          <Bit at={[piece.vent[0] - px - 1.55, 0.55, piece.vent[1] - pz]} size={[2.1, 1, 1.9]} c="#7a86ac" />
        </Static>
        <mesh position={[piece.vent[0] - px - 0.48, 0.55, piece.vent[1] - pz]} rotation={[0, Math.PI / 2, 0]} material={pipe}>
          <circleGeometry args={[0.42, 24]} />
        </mesh>
        <group ref={ship} userData={{ noCam: true, noFade: true }}>
          <Static>
            <Tube at={[0, 1.55, 0]} r={0.55} r2={0.95} h={0.8} c="#5b6690" n={20} />
            <Tube at={[0, 4.1, 0]} r={1.25} r2={1.1} h={4.4} c="#f4f6fc" n={24} />
            <Tube at={[0, 3, 0]} r={1.2} h={0.5} c="#ff8a3d" n={24} />
            <Tube at={[0, 7.3, 0]} r={0.05} r2={1.25} h={2} c="#ff4d4d" n={24} />
            <Tube at={[0, 5.2, 1.1]} r={0.48} h={0.3} rot={[Math.PI / 2, 0, 0]} c="#ff8a3d" n={20} />
            <Tube at={[0, 5.2, 1.15]} r={0.36} h={0.3} rot={[Math.PI / 2, 0, 0]} c="#6ec8ff" n={20} />
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, i * 2.094 + 0.5, 0]}>
                <Bit at={[1.35, 2.1, 0]} size={[0.9, 1.5, 0.14]} rot={[0, 0, 0.35]} c="#ff4d4d" />
              </group>
            ))}
          </Static>
          <group ref={flame} position={[0, 1.2, 0]}>
            <mesh position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]} material={hot} renderOrder={2} raycast={() => null}>
              <coneGeometry args={[0.7, 1.1, 18, 1, true]} />
            </mesh>
            <mesh position={[0, -0.3, 0]} rotation={[Math.PI, 0, 0]} material={core} renderOrder={3} raycast={() => null}>
              <coneGeometry args={[0.4, 0.7, 14, 1, true]} />
            </mesh>
          </group>
        </group>
      </group>
      {/* The count, where you can see it from the tee. */}
      <group position={[px + 1.9, 0, pz + 4.4]} rotation={[0, 0.25, 0]}>
        <Static>
          <Tube at={[0, 1.2, -0.1]} r={0.1} h={2.4} c="#c3ccdf" n={8} />
          <Bit at={[0, 3.2, -0.12]} size={[2, 2, 0.2]} c="#eef2fb" />
        </Static>
        <mesh ref={board} position={[0, 3.2, 0]} material={boards[9]}>
          <planeGeometry args={[1.8, 1.8]} />
        </mesh>
      </group>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} ref={(m) => void (blast.current[i] = m)} material={i % 3 ? smoke : core} visible={false} renderOrder={3} raycast={() => null}>
          <sphereGeometry args={[0.5, 10, 8]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 12. nothing

export function Cloak({ piece, cup }: { piece: CloakPiece; cup: Vec3 }) {
  const ship = useRef<THREE.Group>(null);
  const all = useRef<THREE.Group>(null);
  const falling = useRef<(THREE.Mesh | null)[]>([]);
  const steps = useRef<(THREE.Mesh | null)[]>([]);
  const show = useRef(0);
  const m = useMemo(() => {
    const skin = (color: string) => new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), transparent: true });
    return { hull: skin("#b9a4ff"), dome: skin("#8dfff0"), trim: skin("#ffc23d"), dust: clear("#e8e4f2", 0.75), foot: clear("#6e6783", 0.8) };
  }, []);
  const motes = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const [a, d] = [i * 2.399, Math.sqrt((i + 0.5) / 46)];
    return [Math.cos(a) * d * CLOAK.r * 1.02, Math.sin(a) * d * CLOAK.r * 1.02, 0.45 + Math.sqrt(1 - d * d * 0.96) * 0.75, (i * 0.37) % 1] as const;
  }), []);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const f = facesOf(trodden(piece))[0];
    const at: Vec2 = [f.at[0] - f.n[0] * CLOAK.back, f.at[1] - f.n[1] * CLOAK.back];
    if (all.current) {
      all.current.position.set(at[0], 0, at[1]);
      all.current.rotation.y = yawOf(f.n);
    }
    const g = useGame.getState();
    const holed = g.balls.length > 0 && g.balls.every((b) => b.holed);
    const hit = sinceSpaceKnock("decloaked", t);
    show.current = ease(show.current, holed ? 1 : hit < 1.6 ? 0.85 : 0, dt, hit < 0.3 ? 20 : 5);
    const s = show.current * (hit < 1.6 && !holed ? 0.75 + Math.sin(t * 40) * 0.25 : 1);
    m.hull.opacity = m.dome.opacity = m.trim.opacity = s;
    if (ship.current) ship.current.visible = s > 0.02;
    // A sprinkling of dust, that stops short of the ground.
    const d = ((t % 10) + 10) % 10;
    falling.current.forEach((p, i) => {
      if (!p) return;
      const [x, z, y, o] = motes[i];
      const fall = 3.6 - (d - o * 0.6) * 2.4;
      const slid = Math.max(0, d - 2.6 - o * 0.5);
      p.visible = d > o * 0.6 && slid < 0.8;
      const k = 1 + slid * 0.5;
      p.position.set(x * k, Math.max(0.03, Math.max(y, fall) - slid * slid * 3), z * k);
    });
    // Whoever it belongs to went for a walk, and came back.
    steps.current.forEach((p, i) => {
      if (!p) return;
      const u = i / 11;
      const from: Vec2 = [cup[0] + 1.6, cup[2] + 4.6];
      const to: Vec2 = [at[0] + (from[0] - at[0]) * 0.02, at[1] + (from[1] - at[1]) * 0.02];
      const l = Math.hypot(from[0] - to[0], from[1] - to[1]) || 1;
      const k = 1 - (u * (l - CLOAK.r - 0.3)) / l;
      const [nx, nz] = [(from[0] - to[0]) / l, (from[1] - to[1]) / l];
      const side = i % 2 ? 0.17 : -0.17;
      p.position.set(to[0] + (from[0] - to[0]) * k - nz * side, 0.022, to[1] + (from[1] - to[1]) * k + nx * side);
      p.rotation.set(-Math.PI / 2, 0, Math.atan2(-nx, -nz));
    });
  });
  return (
    <group>
      <group ref={all}>
        <group ref={ship} visible={false} userData={{ noCam: true, noFade: true }}>
          <mesh position={[0, 0.5, 0]} scale={[1, 0.34, 1]} material={m.hull} castShadow>
            <sphereGeometry args={[CLOAK.r, 32, 16]} />
          </mesh>
          <mesh position={[0, 0.82, 0]} material={m.dome}>
            <sphereGeometry args={[0.68, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.trim}>
            <torusGeometry args={[CLOAK.r * 0.98, 0.07, 8, 40]} />
          </mesh>
          {/* The flat bit: the door. */}
          <mesh position={[0, 0.4, CLOAK.back - 0.12]} material={m.trim}>
            <boxGeometry args={[CLOAK.half * 2, 0.7, 0.1]} />
          </mesh>
        </group>
        {motes.map((_, i) => (
          <mesh key={i} ref={(p) => void (falling.current[i] = p)} material={m.dust} visible={false} raycast={() => null}>
            <sphereGeometry args={[0.055, 6, 5]} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} ref={(p) => void (steps.current[i] = p)} scale={[0.11, 0.19, 1]} material={m.foot} raycast={() => null}>
          <circleGeometry args={[1, 14]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ things that wander about

export function Roamer({ piece }: { piece: RoamerPiece }) {
  const g = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const way = Math.atan2(piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]);
  useFrame(() => {
    const t = gameRefs.physTime;
    const [x, z] = roamerAt(piece, t);
    if (!g.current || !body.current) return;
    g.current.position.set(x, 0, z);
    const u = (t / piece.period + (piece.phase ?? 0)) % 1;
    if (piece.item === "buggy") body.current.rotation.set(Math.sin(t * 9) * 0.03, way, Math.sin(t * 7) * 0.03);
    else if (piece.item === "rock") {
      const d = Math.hypot(x - piece.from[0], z - piece.from[1]);
      body.current.rotation.set(d / piece.r, 0, 0);
      g.current.rotation.y = way;
    } else {
      body.current.position.y = sinceSpaceKnock("bonked", t) < 0.4 ? 0.12 : 0;
      if (head.current) head.current.rotation.x = u < 0.6 ? 0.95 + Math.sin(t * 5) * 0.08 : 0;
    }
  });
  return (
    <group ref={g}>
      <group ref={body} rotation={[0, piece.item === "cow" ? piece.period : 0, 0]}>
        {piece.item === "cow" && <Cow head={head} />}
        {piece.item === "rock" && (
          <group position={[0, 0, 0]}>
            <mesh material={toon("#8a6a5a")} scale={[1, 1, 0.95]} castShadow>
              <dodecahedronGeometry args={[piece.r * 1.05, 1]} />
            </mesh>
          </group>
        )}
        {piece.item === "buggy" && <Buggy />}
      </group>
    </group>
  );
}

export function Buggy() {
  return (
    <Static>
      <Bit at={[0, 0.36, 0]} size={[0.85, 0.12, 1.5]} c="#eef2fb" />
      {[[-0.52, -0.5], [0.52, -0.5], [-0.52, 0.5], [0.52, 0.5]].map(([x, z]) => (
        <group key={`${x}${z}`}>
          <Tube at={[x, 0.27, z]} r={0.27} h={0.2} rot={[0, 0, Math.PI / 2]} c="#4b5275" n={16} />
          <Tube at={[x * 1.02, 0.27, z]} r={0.13} h={0.2} rot={[0, 0, Math.PI / 2]} c="#ffc23d" n={12} />
          <Bit at={[x, 0.58, z]} size={[0.26, 0.05, 0.5]} c="#ff8a3d" />
        </group>
      ))}
      {[-0.2, 0.2].map((x) => (
        <group key={x}>
          <Bit at={[x, 0.52, -0.1]} size={[0.34, 0.08, 0.34]} c="#ff8a3d" />
          <Bit at={[x, 0.76, -0.28]} size={[0.34, 0.44, 0.07]} rot={[-0.15, 0, 0]} c="#ff8a3d" />
        </group>
      ))}
      <Blob at={[-0.2, 0.86, -0.08]} r={0.2} c="#f4f6fc" scale={[0.9, 1.1, 0.8]} />
      <Blob at={[-0.2, 1.17, -0.06]} r={0.2} c="#f4f6fc" />
      <Blob at={[-0.2, 1.18, 0.02]} r={0.15} c="#3b4a80" />
      <Tube at={[0.3, 0.95, 0.55]} r={0.025} h={1.1} c="#c3ccdf" n={6} />
      <Tube at={[0.3, 1.5, 0.6]} r={0.3} r2={0.05} h={0.14} rot={[0.8, 0, 0]} c="#ffc23d" n={16} />
    </Static>
  );
}

export function Cow({ head }: { head?: React.RefObject<THREE.Group | null> }) {
  const hide = toonMap(cowTexture());
  return (
    <group>
      <Static>
        <Blob at={[0, 0.72, -0.05]} r={0.42} c={hide} scale={[0.82, 0.82, 1.45]} />
        {[[-0.2, 0.36], [0.2, 0.36], [-0.2, -0.42], [0.2, -0.42]].map(([x, z]) => (
          <group key={`${x}${z}`}>
            <Tube at={[x, 0.24, z]} r={0.09} h={0.5} c="#fff6ee" n={8} />
            <Tube at={[x, 0.05, z]} r={0.1} h={0.1} c="#3b3550" n={8} />
          </group>
        ))}
        <Blob at={[0, 0.42, -0.3]} r={0.16} c="#ffb0b8" />
        <Tube at={[0, 0.72, -0.68]} r={0.025} h={0.5} rot={[0.35, 0, 0]} c="#fff6ee" n={6} />
        <Blob at={[0, 0.46, -0.78]} r={0.07} c="#3b3550" />
      </Static>
      <group ref={head} position={[0, 0.92, 0.5]}>
        <Static>
          <Blob at={[0, 0.06, 0.2]} r={0.23} c="#fff6ee" scale={[0.9, 0.95, 1.15]} />
          <Blob at={[0, -0.04, 0.4]} r={0.16} c="#ffb0b8" scale={[1.1, 0.8, 0.8]} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Blob at={[s * 0.13, 0.14, 0.36]} r={0.045} c="#1d1a24" />
              <Blob at={[s * 0.06, -0.02, 0.53]} r={0.025} c="#b0606a" />
              <Blob at={[s * 0.28, 0.13, 0.12]} r={0.12} c="#3b3550" scale={[1.2, 0.6, 0.6]} />
              <Tube at={[s * 0.13, 0.31, 0.14]} r={0.02} r2={0.05} h={0.18} rot={[0, 0, -s * 0.4]} c="#ffe9b8" n={8} />
            </group>
          ))}
          <Tube at={[0, -0.22, 0.2]} r={0.08} r2={0.11} h={0.16} c="#ffc23d" n={10} />
        </Static>
      </group>
    </group>
  );
}
