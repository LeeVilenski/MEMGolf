"use client";

// The last three's machinery: an asteroid with a crack in it, a black hole, and
// a big red button. (What they do is in far.ts, and when in clock.ts.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { AlarmPiece, CorePiece, RaftPiece, WellPiece } from "../holes/spaceTypes";
import type { Vec3 } from "../holes/types";
import { BALL_RADIUS } from "../constants";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { AMBER, GREEN, RED, clear, ease, glow } from "./bits";
import { coverUp, crackTurn, facesOf, raftAt, wellAt } from "./clock";
import { FUSE, LINED_UP, POD } from "./far";
import { discTexture } from "./farTextures";
import { sinceSpace, sinceSpaceKnock, spaceFx } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { spaceScript } from "./rules";
import { hazardTexture, panelTexture, unlit } from "./textures";

const mod = (a: number, n: number) => ((a % n) + n) % n;
const flatOn: Vec3 = [-Math.PI / 2, 0, 0];

// ------------------------------------------------------------------ 16. the soft bit in the middle

export function Core({ piece, cup }: { piece: CorePiece; cup: Vec3 }) {
  const crack = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Mesh>(null);
  const [hot, seam, ring, bang] = useMemo(() => [clear("#ff7a3d", 0.45), glow("#ffb04a"), clear("#ffd9a0", 0.7), clear("#fff3c4", 0.9)], []);
  const line = Math.atan2(cup[2] - piece.at[1], cup[0] - piece.at[0]);
  // A jagged sort of a line, out from the middle.
  const jag = useMemo(() => {
    const at = [0, 0.7, 1.3, 2, 2.7, 3.4, 4.1, 4.9];
    const off = [0, 0.16, -0.14, 0.2, -0.18, 0.13, -0.1, 0];
    const up = at.map((x, i) => new THREE.Vector2(x, off[i] + 0.17 * (1 - i / 9)));
    const down = at.map((x, i) => new THREE.Vector2(x, off[i] - 0.17 * (1 - i / 9))).reverse();
    return new THREE.ShapeGeometry(new THREE.Shape([...up, ...down])).rotateX(-Math.PI / 2);
  }, []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const turn = crackTurn(piece, t);
    const hit = sinceSpace("cracked", t);
    if (crack.current) crack.current.rotation.y = -(line + (hit < FUSE + 1 && hit > FUSE ? crackTurn(piece, spaceFx.at + FUSE) : turn));
    const good = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < LINED_UP;
    seam.color.set(good ? "#fff3b0" : "#ff8a3d");
    hot.opacity = 0.35 + Math.sin(t * 2.4) * 0.08;
    if (flash.current) {
      const u = (hit - FUSE) / 0.6;
      flash.current.visible = u > 0 && u < 1;
      flash.current.scale.setScalar(0.5 + u * 4.5);
      bang.opacity = Math.max(0, 0.9 * (1 - u));
    }
  });
  return (
    <group position={[piece.at[0], 0, piece.at[1]]}>
      <mesh position={[0, 0.03, 0]} rotation={flatOn} material={hot} raycast={() => null}>
        <circleGeometry args={[piece.r, 40]} />
      </mesh>
      <mesh position={[0, 0.035, 0]} rotation={flatOn} material={ring} raycast={() => null}>
        <ringGeometry args={[piece.r - 0.07, piece.r, 48]} />
      </mesh>
      <group ref={crack}>
        <mesh position={[0, 0.045, 0]} geometry={jag} material={seam} raycast={() => null} />
      </group>
      <mesh ref={flash} visible={false} material={bang} renderOrder={4} raycast={() => null}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
    </group>
  );
}

export function Raft({ piece }: { piece: RaftPiece }) {
  const rock = useRef<THREE.Group>(null);
  const lamp = useMemo(() => glow(GREEN), []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const u = raftAt(piece, t);
    if (rock.current) {
      const away = Math.min(1, u * 8, (1 - u) * 8);
      rock.current.position.set(piece.from[0] + (piece.to[0] - piece.from[0]) * u, away * (0.32 + Math.sin(t * 2) * 0.05), piece.from[1] + (piece.to[1] - piece.from[1]) * u);
      rock.current.rotation.y = u * 0.8;
    }
    const s = mod(t, piece.period);
    lamp.color.set(s < piece.wait - 0.8 ? GREEN : s < piece.wait ? (Math.floor(t * 8) % 2 ? AMBER : "#5b4a20") : RED);
  });
  return (
    <group>
      <group ref={rock}>
        <Static>
          <Tube at={[0, 0.0, 0]} r={1} r2={0.8} h={0.1} c="#a98468" n={9} />
          <Tube at={[0, -0.12, 0]} r={0.8} r2={0.3} h={0.2} c="#7c5c4c" n={9} />
          <Tube at={[0.84, 0.5, 0]} r={0.03} h={0.9} c="#eef2fb" n={6} />
          <Bit at={[0.84, 0.8, 0.22]} size={[0.03, 0.28, 0.42]} c="#ff8a3d" />
        </Static>
      </group>
      {[piece.from, piece.to].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.02, 0]} rotation={flatOn} material={toonMap(hazardTexture())}>
            <ringGeometry args={[1.02, 1.18, 32]} />
          </mesh>
          {i === 0 && (
            <group position={[-1.5, 0, 0.75]}>
              <Tube at={[0, 0.6, 0]} r={0.05} h={1.2} c="#eef2fb" n={8} />
              <mesh position={[0, 1.28, 0]} material={lamp}>
                <sphereGeometry args={[0.13, 12, 8]} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 17. the black hole

const black = new THREE.MeshBasicMaterial({ color: "#000000", fog: false });
export function Well({ piece }: { piece: WellPiece }) {
  const hole = useRef<THREE.Group>(null);
  const swirl = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const ghosts = useRef<(THREE.Mesh | null)[]>([]);
  const clock = useRef<THREE.Group>(null);
  const m = useMemo(() => ({
    disc: new THREE.MeshBasicMaterial({ map: discTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    halo: glow("#fff0c4"),
    ghosts: Array.from({ length: 9 }, (_, i) => clear(i ? "#8dfff0" : "#e8fffb", (1 - i / 9) * 0.85)),
    rim: glow("#ff8a5a"),
    lines: clear("#a58bff", 0.4),
  }), []);
  useFrame(({ camera }) => {
    const t = gameRefs.physTime;
    const { at, ghost } = wellAt(piece);
    hole.current?.position.set(at[0], 0, at[1]);
    if (swirl.current) swirl.current.rotation.z = t * 0.9;
    halo.current?.quaternion.copy(camera.quaternion);
    // Every so often, the perfect shot: backwards. (Not while there's one going the right way round.)
    const s = mod(t, piece.period) - 1;
    const long = (ghost.length - 1) * piece.every;
    const busy = useGame.getState().phase === "rolling";
    ghosts.current.forEach((g, i) => {
      if (!g) return;
      const u = long - (s - i * 0.09);
      g.visible = !busy && u >= 0 && u <= long;
      if (!g.visible) return;
      const k = Math.min(ghost.length - 2, Math.floor(u / piece.every));
      const [a, b] = [ghost[k], ghost[k + 1]];
      const f = u / piece.every - k;
      g.position.set(a[0] + (b[0] - a[0]) * f, BALL_RADIUS * 1.6, a[1] + (b[1] - a[1]) * f);
    });
    if (clock.current) clock.current.rotation.y = -t * 0.6;
  });
  return (
    <group>
      <group ref={hole}>
        <mesh position={[0, 0.3, 0]} material={black}>
          <sphereGeometry args={[piece.r * 0.94, 40, 28]} />
        </mesh>
        <mesh ref={halo} position={[0, 0.3, 0]} material={m.halo} raycast={() => null}>
          <torusGeometry args={[piece.r * 0.99, 0.045, 8, 64]} />
        </mesh>
        <mesh ref={swirl} position={[0, 0.05, 0]} rotation={flatOn} material={m.disc} renderOrder={1} raycast={() => null}>
          <planeGeometry args={[8.4, 8.4]} />
        </mesh>
        {/* (Space, going down the plughole.) */}
        {[2.2, 3.1, 4.4].map((r) => (
          <mesh key={r} position={[0, 0.025, 0]} rotation={flatOn} material={m.lines} raycast={() => null}>
            <ringGeometry args={[r - 0.03, r + 0.03, 64]} />
          </mesh>
        ))}
        {/* Everybody's watches, still going round. */}
        <group ref={clock}>
          {[0, 2.1, 4.2].map((a, i) => (
            <group key={a} position={[Math.cos(a) * (2.6 + i * 0.5), 1.5 + i * 0.4, Math.sin(a) * (2.6 + i * 0.5)]} rotation={[0.5 * i, a, 0.4]}>
              <Static>
                <Tube at={[0, 0, 0]} r={0.36} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#fff6dc" n={24} />
                <Tube at={[0, 0, -0.02]} r={0.42} h={0.1} rot={[Math.PI / 2, 0, 0]} c={["#ff6b5e", "#3fa7e0", "#ffc23d"][i]} n={24} />
                <Bit at={[0, 0.1, 0.06]} size={[0.04, 0.22, 0.02]} c="#2a2638" />
                <Bit at={[0.07, 0, 0.06]} size={[0.16, 0.04, 0.02]} c="#2a2638" />
                <Tube at={[0, 0.47, 0]} r={0.06} h={0.1} c="#ffc23d" n={8} />
              </Static>
            </group>
          ))}
        </group>
      </group>
      {/* Something to stop you falling off the edge of it. */}
      {([[0.66, 0.81], [-2.1, 1.44]] as const).map(([from, arc]) => (
        <group key={from} position={[piece.disc[0], 0, piece.disc[1]]} rotation={[Math.PI / 2, 0, 0]}>
          {[-0.1, -0.32].map((y, i) => (
            <mesh key={y} position={[0, 0, y]} rotation={[0, 0, from]} material={i ? m.rim : m.halo}>
              <torusGeometry args={[piece.rim, i ? 0.07 : 0.04, 8, 48, arc]} />
            </mesh>
          ))}
        </group>
      ))}
      {m.ghosts.map((g, i) => (
        <mesh key={i} ref={(o) => void (ghosts.current[i] = o)} material={g} visible={false} renderOrder={4} raycast={() => null}>
          <sphereGeometry args={[BALL_RADIUS * (1.7 - i * 0.1), 14, 10]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 18. the button

function Pod() {
  return (
    <Static>
      <Blob at={[0, 0, 0]} r={0.62} c="#f4f6fc" scale={[1, 0.9, 1.25]} />
      <Blob at={[0, 0.2, 0.5]} r={0.36} c="#6ec8ff" />
      <Tube at={[0, 0, 0]} r={0.62} h={0.16} rot={[Math.PI / 2, 0, 0]} c="#ff4d4d" n={22} />
      <Tube at={[0, 0, -0.86]} r={0.24} r2={0.36} h={0.4} rot={[Math.PI / 2, 0, 0]} c="#5b6690" n={14} />
    </Static>
  );
}
export function Alarm({ piece }: { piece: AlarmPiece }) {
  const f = facesOf(piece.line)[0];
  const cover = useRef<THREE.Group>(null);
  const knob = useRef<THREE.Mesh>(null);
  const cleaner = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const pod = useRef<THREE.Group>(null);
  const board = useRef<THREE.Mesh>(null);
  const [glass, lamp, hot, siren] = useMemo(() => [clear("#bfeaff", 0.4), glow(RED), glow("#ff2f3f"), clear("#ff4a5e", 0)], []);
  const boards = useMemo(() => ["DO NOT PRESS", "WELL, NOW YOU'VE DONE IT"].map((s, i) => unlit(panelTexture(`press${i}`, 768, 160, [{ text: s, size: i ? 58 : 92, colour: i ? AMBER : "#ffffff" }], "#a8202e", "#ffd23f"))), []);
  const { z, x1, x2 } = piece.hatch;
  const w = x2 - x1;
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const up = coverUp(piece, t);
    const soon = piece.period - mod(t, piece.period) < 1.2;
    const pressed = sinceSpaceKnock("pressed", t);
    const alarm = pressed < piece.hatch.secs;
    if (cover.current) cover.current.rotation.x = ease(cover.current.rotation.x, up ? -1.9 : 0, dt, 9);
    if (knob.current) knob.current.position.z = ease(knob.current.position.z, pressed < 0.5 ? -0.02 : 0.07, dt, 24);
    hot.color.set(up || alarm ? "#ff2f3f" : "#b02434");
    // The cleaner's got the cover up in one hand and a duster in the other.
    if (cleaner.current) cleaner.current.position.y = up || soon ? Math.abs(Math.sin(t * 6)) * 0.06 : 0;
    if (arm.current) arm.current.rotation.z = up ? Math.sin(t * 12) * 0.35 - 0.2 : -0.9;
    if (door.current) door.current.position.y = ease(door.current.position.y, alarm ? 1.05 : 0, dt, 14);
    lamp.color.set(alarm ? (Math.floor(t * 6) % 2 ? GREEN : "#ffffff") : RED);
    siren.opacity = alarm ? 0.1 + 0.1 * Math.sin(t * 9) : 0;
    if (board.current) board.current.material = boards[pressed < 6 ? 1 : 0];
    const ride = sinceSpace("podded", t);
    const p = pod.current;
    if (p) {
      p.visible = ride > POD.in * 0.6 && ride < POD.in + POD.lap + POD.land;
      if (p.visible) {
        const [x, y, zz] = spaceFx.from;
        const legs = spaceScript(useGame.getState().hole, "podded", { x, y, z: zz }, 0.072, spaceFx.at).legs;
        const at = legs[1].path!;
        const u = Math.max(0, Math.min(1, (ride - POD.in) / POD.lap));
        const [a, b] = [at(Math.max(0, u - 0.01)), at(Math.min(1, u + 0.01))];
        const last = Math.max(0, (ride - POD.in - POD.lap) / POD.land);
        const here = at(u);
        p.position.set(here[0], here[1] * (1 - last) + 0.25 * last, here[2]);
        p.rotation.set(0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0);
        // (Life size when it's a long way off; it's got to fit in the corridor at the end.)
        p.scale.setScalar(1 + Math.sin(Math.PI * u) * 1.6);
      }
    }
  });
  return (
    <group>
      <group position={[f.at[0], 0, f.at[1]]} rotation={[0, Math.atan2(f.n[0], f.n[1]), 0]}>
        <Static>
          <Bit at={[0, 0.5, -0.24]} size={[1.5, 1, 0.3]} c="#eef2fb" />
          <Bit at={[0, 0.42, -0.1]} size={[1.24, 0.78, 0.05]} c={toonMap(hazardTexture())} />
          <Tube at={[0, 0.38, -0.07]} r={0.38} h={0.08} rot={[Math.PI / 2, 0, 0]} c="#dfe5f2" n={28} />
          {[-1, 1].map((s) => (
            <Tube key={s} at={[s * 0.68, 1.4, -0.28]} r={0.05} h={1.2} c="#c3ccdf" n={8} />
          ))}
          <Bit at={[0, 2.2, -0.34]} size={[2.7, 0.66, 0.14]} c="#eef2fb" />
        </Static>
        <mesh ref={knob} position={[0, 0.38, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={hot} castShadow>
          <cylinderGeometry args={[0.28, 0.31, 0.16, 28]} />
        </mesh>
        <mesh ref={board} position={[0, 2.2, -0.26]} material={boards[0]}>
          <planeGeometry args={[2.6, 0.56]} />
        </mesh>
        <group ref={cover} position={[0, 0.84, -0.06]}>
          <mesh position={[0, -0.42, 0.24]} material={glass} renderOrder={3}>
            <boxGeometry args={[0.98, 0.8, 0.4]} />
          </mesh>
          <Bit at={[0, 0, 0.02]} size={[1.02, 0.06, 0.08]} c="#ffc23d" />
        </group>
        {/* The cleaner. */}
        <group ref={cleaner} position={[-1.35, 0, -0.1]} rotation={[0, 0.7, 0]}>
          <Static>
            <Tube at={[0, 0.62, 0]} r={0.2} r2={0.34} h={1.1} c="#6fc3e8" n={16} />
            <Bit at={[0, 0.62, 0.22]} size={[0.36, 0.7, 0.14]} c="#fff6ee" />
            <Blob at={[0, 1.42, 0]} r={0.28} c="#d79a6c" />
            <Blob at={[0, 1.6, -0.06]} r={0.28} c="#ff8fc0" scale={[1.08, 0.7, 1]} />
            {[-1, 1].map((s) => (
              <Blob key={s} at={[s * 0.1, 1.44, 0.25]} r={0.035} c="#1d1a24" />
            ))}
            <Tube at={[-0.5, 0.75, -0.2]} r={0.03} h={1.5} rot={[0, 0, 0.12]} c="#b98a5a" n={6} />
            <Blob at={[-0.6, 0.08, -0.2]} r={0.2} c="#f4f6fc" scale={[1, 0.5, 1]} />
          </Static>
          <group ref={arm} position={[0.24, 1.05, 0.06]}>
            <Static>
              <Tube at={[0.26, 0, 0]} r={0.07} h={0.5} rot={[0, 0, Math.PI / 2]} c="#d79a6c" n={8} />
              <Tube at={[0.52, 0.14, 0]} r={0.02} h={0.32} c="#b98a5a" n={6} />
              <Blob at={[0.52, 0.36, 0]} r={0.14} c="#ffd23f" />
            </Static>
          </group>
        </group>
      </group>
      {/* The way out. */}
      <group position={[(x1 + x2) / 2, 0, z]}>
        <Static>
          {[-1, 1].map((s) => (
            <Bit key={s} at={[s * (w / 2 + 0.14), 0.9, 0]} size={[0.28, 1.8, 0.5]} c="#eef2fb" />
          ))}
          <Bit at={[0, 1.8, 0]} size={[w + 0.56, 0.36, 0.54]} c="#eef2fb" />
          <Tube at={[0, 0.95, -0.75]} r={0.85} h={0.9} rot={[Math.PI / 2, 0, 0]} c={toon("#dfe5f2")} n={24} />
        </Static>
        <mesh position={[0, 0.6, -0.28]} material={black}>
          <planeGeometry args={[w, 1.2]} />
        </mesh>
        <group ref={door}>
          <Bit at={[0, 0.5, 0.06]} size={[w, 0.96, 0.12]} c={toonMap(hazardTexture())} />
        </group>
        <mesh position={[0, 1.8, 0.28]} material={escape()}>
          <planeGeometry args={[w * 0.96, 0.28]} />
        </mesh>
        <mesh position={[0, 2.12, 0]} material={lamp}>
          <sphereGeometry args={[0.15, 14, 10]} />
        </mesh>
      </group>
      <mesh position={[x1 - 2.6, 0.04, z + 5.2]} rotation={flatOn} material={siren} renderOrder={2} raycast={() => null}>
        <planeGeometry args={[26, 9.4]} />
      </mesh>
      <group ref={pod} visible={false} userData={{ noCam: true, noFade: true }}>
        <Pod />
      </group>
    </group>
  );
}
const escape = () => unlit(panelTexture("escape", 512, 92, [{ text: "ESCAPE POD", size: 62, colour: GREEN }]));
