"use client";

// What the visitors have brought: a beam for cows, a tune to play, and rows and
// rows of them. (What they do is in far.ts, and when in clock.ts.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { AbductorPiece, InvadersPiece, TunePiece } from "../holes/spaceTypes";
import type { Vec3 } from "../holes/types";
import { toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { GREEN, clear, ease, glow } from "./bits";
import { BOARD, SAUCER_UP, beamAt, beamOn, facesOf, marching, saucerAt, trodden } from "./clock";
import { BEAM } from "./far";
import { cowTexture } from "./farTextures";
import { sinceSpace, spaceFx, spaceLive } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { spaceScript } from "./rules";
import { panelTexture, unlit } from "./textures";

const flatOn: Vec3 = [-Math.PI / 2, 0, 0];

/** One of them, about this tall. They all look the same to us. (And we all look like cows to them.) */
export function Visitor({ c = "#6fdc6a", s = 1 }: { c?: string; s?: number }) {
  return (
    <group scale={s}>
      <Tube at={[0, 0.5, 0]} r={0.16} r2={0.3} h={1} c={c} n={14} />
      <Blob at={[0, 1.24, 0]} r={0.42} c={c} scale={[1, 0.88, 0.9]} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Blob at={[k * 0.17, 1.28, 0.31]} r={0.15} c="#1d1a34" scale={[0.8, 1.2, 0.5]} />
          <Blob at={[k * 0.14, 1.36, 0.385]} r={0.035} c="#ffffff" />
          <Tube at={[k * 0.17, 1.72, 0]} r={0.02} h={0.4} rot={[0, 0, -k * 0.3]} c={c} n={6} />
          <Blob at={[k * 0.23, 1.92, 0]} r={0.075} c="#ffd23f" />
          <Tube at={[k * 0.28, 0.66, 0.08]} r={0.05} h={0.5} rot={[0.3, 0, k * 0.7]} c={c} n={8} />
        </group>
      ))}
      <Bit at={[0, 1.02, 0.36]} size={[0.16, 0.03, 0.04]} c="#1d1a34" />
    </group>
  );
}

// ------------------------------------------------------------------ 13. the beam

export function Abductor({ piece }: { piece: AbductorPiece }) {
  const pod = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const spots = useRef<THREE.Mesh>(null);
  const [beam, floor, lamp] = useMemo(() => [clear("#8dffd0", 0.3), clear("#d8fff0", 0.55), glow("#8dffd0")], []);
  const [ox, oz, rx, rz] = piece.oil;
  useFrame(() => {
    const t = gameRefs.physTime;
    const hole = useGame.getState().hole;
    let [x, z] = beamAt(piece, t);
    const up = sinceSpace("beamed", t);
    const ride = BEAM.up + BEAM.across + BEAM.down;
    if (up < ride) {
      // It's got what it came for.
      const u = Math.max(0, Math.min(1, (up - BEAM.up) / BEAM.across));
      x = piece.at[0] + (hole.cup[0] - piece.at[0]) * u;
      z = piece.at[1] + (hole.cup[2] - piece.at[1]) * u;
    } else if (up < ride + 1.5) {
      const u = (up - ride) / 1.5;
      x = hole.cup[0] + (x - hole.cup[0]) * u;
      z = hole.cup[2] + (z - hole.cup[2]) * u;
    }
    const on = up < ride || beamOn(piece, t);
    pod.current?.position.set(x, 5 + Math.sin(t * 2) * 0.08, z);
    if (pod.current) pod.current.children[0].rotation.y = t * 1.6;
    beam.opacity = on ? 0.42 + Math.sin(t * 14) * 0.05 : 0.14;
    lamp.color.set(on ? "#ffffff" : "#5fd8a8");
    if (ring.current) {
      ring.current.position.set(x, 0.03, z);
      ring.current.scale.setScalar(on ? 1 : 0.55);
    }
    // The ball's as good as a cow till it stops.
    const b = gameRefs.balls.get(useGame.getState().current);
    if (spots.current && b?.body) {
      const p = b.body.translation();
      const q = b.body.rotation();
      spots.current.visible = b.moving && !!(b.space?.oily || up < ride);
      spots.current.position.set(p.x, p.y, p.z);
      spots.current.quaternion.set(q.x, q.y, q.z, q.w);
      spots.current.scale.setScalar(b.radius * 1.05);
    }
  });
  return (
    <group>
      {/* The oil, and what's left of whatever was leaking it. */}
      {[1, 0.72].map((k, i) => (
        <mesh key={k} position={[ox + i * 0.2, 0.024 + i * 0.004, oz]} rotation={flatOn} scale={[rx * k, rz * k, 1]} material={i ? shiny : oily} raycast={() => null}>
          <circleGeometry args={[1, 36]} />
        </mesh>
      ))}
      <Static>
        <group position={[ox + 1.4, 0, oz + rz + 0.55]}>
          <Tube at={[0, 0.28, 0]} r={0.28} h={0.8} rot={[0, 0, Math.PI / 2]} c="#3b3550" n={16} />
          <Tube at={[-0.42, 0.28, 0]} r={0.22} h={0.03} rot={[0, 0, Math.PI / 2]} c="#1d1a24" n={16} />
          <Tube at={[0.1, 0.28, 0]} r={0.29} h={0.16} rot={[0, 0, Math.PI / 2]} c="#ffc23d" n={16} />
        </group>
      </Static>
      <mesh ref={spots} visible={false} material={toonMap(cowTexture())} raycast={() => null}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      <mesh ref={ring} rotation={flatOn} material={floor} renderOrder={1} raycast={() => null}>
        <ringGeometry args={[piece.r - 0.14, piece.r, 40]} />
      </mesh>
      {/* (Whether it's the one that matters or not, the cup's where it always comes back to.) */}
      <group ref={pod} userData={{ noCam: true, noFade: true }} position={[piece.at[0], 5, piece.at[1]]}>
        <group>
          <Static>
            <Blob at={[0, 0, 0]} r={1.1} c="#c3ccdf" scale={[1, 0.3, 1]} />
            <Blob at={[0, 0.24, 0]} r={0.5} c="#6ec8ff" />
            {Array.from({ length: 8 }, (_, i) => (
              <Blob key={i} at={[Math.cos(i * 0.785) * 0.95, 0, Math.sin(i * 0.785) * 0.95]} r={0.12} c={i % 2 ? "#ffd23f" : "#ff5ea8"} />
            ))}
          </Static>
        </group>
        <mesh position={[0, -0.32, 0]} material={lamp}>
          <cylinderGeometry args={[0.42, 0.42, 0.06, 24]} />
        </mesh>
        <mesh position={[0, -2.65, 0]} material={beam} renderOrder={3} raycast={() => null}>
          <cylinderGeometry args={[0.4, piece.r, 4.6, 32, 1, true]} />
        </mesh>
      </group>
    </group>
  );
}
const oily = new THREE.MeshBasicMaterial({ color: "#1b1626" });
const shiny = new THREE.MeshBasicMaterial({ color: "#3d2f5e" });

// ------------------------------------------------------------------ 14. the tune

const NOTES = ["#ff5ea8", "#ffd23f", "#3fd0ff"];
export function Tune({ piece }: { piece: TunePiece }) {
  const pads = useRef<(THREE.Group | null)[]>([]);
  const lamps = useMemo(() => NOTES.map((c) => glow(c)), []);
  const pips = useMemo(() => NOTES.map((c) => glow(c)), []);
  const door = useRef<THREE.Group>(null);
  const [a, b] = piece.door;
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tint = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const rolling = useGame.getState().phase === "rolling";
    const got = rolling ? spaceLive.notes : 0;
    // One, two, three, and a rest: over and over till somebody has a go.
    const beat = Math.floor((((t % 4) + 4) % 4) / 0.65);
    facesOf(trodden(piece)).forEach((f, i) => {
      const g = pads.current[i];
      if (g) {
        g.position.set(f.at[0], 0, f.at[1]);
        g.rotation.y = Math.atan2(f.n[0], f.n[1]);
      }
      const lit = got > i || (got === 0 && beat === i);
      tint.set(NOTES[i]).multiplyScalar(lit ? 1.15 : 0.42);
      if (lit) tint.lerp(WHITE, 0.45);
      lamps[i].color.lerp(tint, 1 - Math.exp(-dt * 16));
      pips[i].color.set(got > i ? NOTES[i] : "#3a3166");
    });
    if (door.current) door.current.position.y = ease(door.current.position.y, got === 3 ? -1.1 : 0, dt, 10);
  });
  return (
    <group>
      {NOTES.map((c, i) => (
        <group key={c} ref={(g) => void (pads.current[i] = g)}>
          <mesh position={[0, 0.36, -0.1]} material={lamps[i]}>
            <boxGeometry args={[BOARD.tune * 2 - 0.1, 0.6, 0.1]} />
          </mesh>
          <Static>
            <Bit at={[0, 0.36, -0.19]} size={[BOARD.tune * 2, 0.72, 0.09]} c="#f4f0ff" />
            {[-0.55, 0.55].map((x) => (
              <Tube key={x} at={[x, 0.5, -0.2]} r={0.09} h={1} c="#f4f0ff" n={10} />
            ))}
          </Static>
          {/* One spot, two spots, three: that's the order, too. */}
          {Array.from({ length: i + 1 }, (_, k) => (
            <mesh key={k} position={[(k - i / 2) * 0.42, 1.12, -0.18]} material={lamps[i]}>
              <sphereGeometry args={[0.15, 14, 10]} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]}>
        <Static>
          {[-1, 1].map((s) => (
            <Tube key={s} at={[s * (w / 2 + 0.06), 0.95, 0]} r={0.15} h={1.9} c="#f4f0ff" n={14} />
          ))}
          <Bit at={[0, 1.9, 0]} size={[w + 0.5, 0.34, 0.34]} c="#f4f0ff" />
        </Static>
        <group ref={door}>
          {[0.2, 0.42, 0.64, 0.86].map((y, i) => (
            <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} material={i % 2 ? bar : bar2}>
              <cylinderGeometry args={[0.05, 0.05, w, 8]} />
            </mesh>
          ))}
        </group>
        {[1, -1].map((f) => pips.map((m, i) => (
          <mesh key={`${f}${i}`} position={[(i - 1) * 0.5 * f, 1.9, f * 0.18]} material={m}>
            <sphereGeometry args={[0.11, 12, 8]} />
          </mesh>
        )))}
      </group>
    </group>
  );
}
const WHITE = new THREE.Color("#ffffff");
const bar = glow("#ff5ea8");
const bar2 = glow("#c04bff");

// ------------------------------------------------------------------ 15. the rows

const SHAPES: string[][][] = [
  [["..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##..."], ["..#.....#..", "#..#...#..#", "#.#######.#", "###.###.###", "###########", ".#########.", "..#.....#..", ".#.......#."]],
  [["...##...", "..####..", ".######.", "##.##.##", "########", "..#..#..", ".#.##.#.", "#.#..#.#"], ["...##...", "..####..", ".######.", "##.##.##", "########", ".#.##.#.", "#......#", ".#....#."]],
  [["....####....", ".##########.", "############", "###..##..###", "############", "...##..##...", "..##.##.##..", "##........##"], ["....####....", ".##########.", "############", "###..##..###", "############", "..###..###..", ".##..##..##.", "..##....##.."]],
];
const COLOURS = ["#4dff9a", "#6ee2ff", "#ff7ad0"];
function pixels(rows: string[], px: number) {
  const v: number[] = [];
  const n: number[] = [];
  const ix: number[] = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; ) {
      if (row[i] !== "#") {
        i++;
        continue;
      }
      let l = 1;
      while (row[i + l] === "#") l++;
      const g = new THREE.BoxGeometry(l * px, px, 0.2).translate((i + l / 2 - row.length / 2) * px, (rows.length - j - 0.5) * px + 0.06, 0);
      const o = v.length / 3;
      v.push(...(g.attributes.position.array as Float32Array));
      n.push(...(g.attributes.normal.array as Float32Array));
      ix.push(...Array.from(g.index!.array, (k) => k + o));
      i += l;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
}
const SAUCER = ["......####......", "...##########...", "..############..", ".##.##.##.##.##.", "################", "..###..##..###..", "...#........#..."];
/** What's left of a shield, after all that. */
const SHIELD = ["...#######...", "..#########..", ".####.######.", "#######.#####", "##.##########", "######.######", "###.......###"];
export function Invaders({ piece }: { piece: InvadersPiece }) {
  const block = useRef<THREE.Group>(null);
  const frames = useRef<(THREE.Mesh | null)[]>([]);
  const red = useRef<THREE.Group>(null);
  const [shapes, saucer, shield] = useMemo(() => [SHAPES.map((s) => s.map((f) => pixels(f, 1.24 / f[0].length))), pixels(SAUCER, 0.15), pixels(SHIELD, 0.1)], []);
  const mats = useMemo(() => ({ rows: COLOURS.map((c) => glow(c)), red: glow("#ff4a5e"), green: glow("#3fd07a"), beam: clear("#ff8a9a", 0.22) }), []);
  const score = useMemo(() => unlit(panelTexture("score", 768, 160, [{ text: "HI-SCORE 0009990", size: 74, colour: GREEN }], "#0d0c28", "#4dff9a")), []);
  const [x1, z1, x2] = piece.hall;
  useFrame(() => {
    const t = gameRefs.physTime;
    if (block.current) block.current.position.x = marching(t);
    const f = Math.abs(Math.floor(t)) % 2;
    frames.current.forEach((m, i) => m && (m.geometry = shapes[Math.floor(i / piece.cols.length) % 3][f]));
    if (red.current) {
      const ride = sinceSpace("scooped", t);
      if (ride < 3.8) {
        const [x, y, z] = spaceFx.from;
        const legs = spaceScript(useGame.getState().hole, "scooped", { x, y, z }, 0.072, spaceFx.at).legs;
        const p = legs[1].path!(Math.max(0, Math.min(1, (ride - legs[0].dur) / legs[1].dur)));
        red.current.position.set(p[0], p[1] + 0.35, p[2]);
        red.current.visible = true;
      } else {
        const x = saucerAt(piece, t);
        red.current.visible = x !== null;
        if (x !== null) red.current.position.set(x, SAUCER_UP + Math.sin(t * 9) * 0.05, piece.saucer.z);
      }
    }
  });
  return (
    <group>
      <group ref={block}>
        {piece.rows.map((z, j) => piece.cols.map((x, i) => (
          <mesh key={`${i}${j}`} ref={(m) => void (frames.current[j * piece.cols.length + i] = m)} geometry={shapes[j % 3][0]} material={mats.rows[j % 3]} position={[x, 0, z]} castShadow />
        )))}
      </group>
      {[2.4, 6, 12.2, 15.6].map((x) => (
        <group key={x} position={[x1 + x, 0, z1 + 16.3]}>
          {[-0.45, 0, 0.45].map((z) => (
            <mesh key={z} geometry={shield} material={mats.green} position={[0, 0.1, z]} castShadow />
          ))}
          <Bit at={[0, 0.07, 0]} size={[1.3, 0.14, 1.3]} c="#2f9459" />
        </group>
      ))}
      <group ref={red} visible={false} userData={{ noCam: true, noFade: true }}>
        <mesh geometry={saucer} material={mats.red} castShadow />
        <mesh position={[0, -0.7, 0]} material={mats.beam} renderOrder={3} raycast={() => null}>
          <cylinderGeometry args={[0.3, 1.1, 1.5, 20, 1, true]} />
        </mesh>
      </group>
      {/* Where it's going to be. */}
      <mesh position={[(x1 + x2) / 2, 0.02, piece.saucer.z]} rotation={flatOn} material={mats.beam} raycast={() => null}>
        <planeGeometry args={[x2 - x1 - 0.4, 0.5]} />
      </mesh>
      <group position={[(x1 + x2) / 2, 2.6, z1 + 0.1]}>
        <mesh material={score}>
          <planeGeometry args={[7.2, 1.5]} />
        </mesh>
        <Bit at={[0, 0, -0.1]} size={[7.4, 1.7, 0.16]} c="#eef2fb" />
        {[-3.4, 3.4].map((x) => (
          <Tube key={x} at={[x, -1.6, -0.1]} r={0.09} h={2.2} c="#c3ccdf" n={8} />
        ))}
      </group>
    </group>
  );
}
