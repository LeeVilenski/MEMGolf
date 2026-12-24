"use client";

// The rooms nobody in the audience ever sees: the dressing room corridors, wardrobe, the paint shop, the cellar
// under the stage and the thunder tower (holes 10 to 13, and 17). Each is only drawn while you're in it, and its walls
// only show from the inside, since the camera's often behind them.
import { useMemo } from "react";
import * as THREE from "three";
import type { HoleDef, Vec3 } from "../holes/types";
import { AT, CELLAR, GANTRY, STAGE } from "../holes/theatre/plan";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Static } from "../Static";
import { GOLD, Rod, still } from "./Backstage";
import { Stood } from "./People";
import { boardTexture, cellarTexture, corridorTexture, damaskTexture, linoTexture, panelTexture, shopfloorTexture, stageTexture } from "./textures";
import { Sconce, Slab, Wall } from "./Theatre";

type Box = [x1: number, z1: number, x2: number, z2: number];
/** Four walls, seen from inside, with a dado. */
function Walls({ box: [x1, z1, x2, z2], y, h, mat, dado, u }: { box: Box; y: number; h: number; mat: () => THREE.Texture; dado?: string; u?: number }) {
  const sides: [[number, number], [number, number]][] = [[[x1, z2], [x1, z1]], [[x1, z1], [x2, z1]], [[x2, z1], [x2, z2]], [[x2, z2], [x1, z2]]];
  return (
    <>
      {sides.map(([a, b], i) => <Wall key={i} a={a} b={b} y1={y} y2={y + h} mat={mat} u={u} />)}
      {dado && sides.map(([a, b], i) => (
        <group key={i} position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]} userData={still}>
          {([[0.7, 1.4, dado], [1.46, 0.12, GOLD]] as const).map(([at, high, c]) => <mesh key={at} position={[0, at, 0.04]} material={toon(c)}><planeGeometry args={[Math.hypot(b[0] - a[0], b[1] - a[1]), high]} /></mesh>)}
        </group>
      ))}
    </>
  );
}
/** A floor, with a well in it. */
function Around({ box: [x1, z1, x2, z2], well: [a, b, c, d], ...rest }: { box: Box; well: Box; y: number; tex: () => THREE.Texture; tint?: string; u?: number }) {
  return (
    <>
      <Slab x1={x1} z1={z1} x2={x2} z2={b} {...rest} />
      <Slab x1={x1} z1={d} x2={x2} z2={z2} {...rest} />
      <Slab x1={x1} z1={b} x2={a} z2={d} {...rest} />
      <Slab x1={c} z1={b} x2={x2} z2={d} {...rest} />
    </>
  );
}
/** The sides of a well, seen from inside it. */
const Sides = ({ well: [a, b, c, d], y, deep, tint }: { well: Box; y: number; deep: number; tint: string }) => (
  <group userData={still}>
    {([[[a, d], [a, b]], [[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]]] as [[number, number], [number, number]][]).map(([p, q], i) => (
      <mesh key={i} position={[(p[0] + q[0]) / 2, y - deep / 2, (p[1] + q[1]) / 2]} rotation={[0, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), 0]} material={toon(tint)}><planeGeometry args={[Math.hypot(q[0] - p[0], q[1] - p[1]), deep]} /></mesh>
    ))}
  </group>
);
const at = (hole: number, x: number, z: number, y = 0): Vec3 => [x + AT[hole][0], y, z + AT[hole][1]];
const box = (hole: number, x1: number, z1: number, x2: number, z2: number): Box => [x1 + AT[hole][0], z1 + AT[hole][1], x2 + AT[hole][0], z2 + AT[hole][1]];
const Notice = ({ p, lines, w = 1.6, h = 0.8, turn = 0, ground = "#fff0d8", ink = "#8e1a32" }: { p: Vec3; lines: string[]; w?: number; h?: number; turn?: number; ground?: string; ink?: string }) => (
  <mesh position={p} rotation={[0, turn, 0]} material={toonMap(boardTexture(lines, ground, ink, Math.round(w * 200), Math.round(h * 200)))} userData={still}><planeGeometry args={[w, h]} /></mesh>
);

// ------------------------------------------------------------------ 10: the dressing room corridors

const rose = () => damaskTexture("#b8606c", "#c77380");
function Corridors() {
  const Y = STAGE - 0.06;
  const b = box(10, -3, -2.5, 33, 27);
  const [x1, z1, x2] = b;
  return (
    <>
      <Slab x1={b[0]} z1={b[1]} x2={b[2]} z2={b[3]} y={Y} tex={corridorTexture} u={2.5} tint="#a89aa0" />
      <Walls box={b} y={Y} h={7} mat={rose} dado="#6a3a4c" />
      <Static>
        {[4, 11, 18, 25].map((x) => <Sconce key={x} at={[x + AT[10][0], STAGE + 3.6, z1 + 0.05]} />)}
        {/* The company's posters, and the call sheet. */}
        {([[7.5, ["HAMLET", "with jokes"], "#23456a", "#ffe39a"], [14.5, ["OTHELLO", "ON ICE"], "#2f6d74", "#fff6ea"], [21.5, ["MACBETH!", "the panto"], "#8e1a32", "#ffe39a"], [28.5, ["CALL SHEET", "you are late"], "#fff0d8", "#23213a"]] as const).map(([x, lines, g, ink]) => (
          <group key={x}>
            <Bit at={[x + AT[10][0], STAGE + 3.3, z1 + 0.05]} size={[2, 2.6, 0.06]} c={GOLD} />
            <Notice p={[x + AT[10][0], STAGE + 3.3, z1 + 0.1]} lines={[...lines]} w={1.8} h={2.4} ground={g} ink={ink} />
          </group>
        ))}
        {/* Hampers, flowers and a stage door keeper round the edges. */}
        {[3, 9, 15.5].map((z, i) => <group key={z} position={at(10, 31.6, z, STAGE)}><Bit at={[0, 0.5, 0]} size={[1.3, 1, 1.9]} c={i % 2 ? "#c99a5c" : "#b5854a"} /><Bit at={[0, 1.05, 0]} size={[1.4, 0.14, 2]} c="#8a5a34" /></group>)}
        <Stood at={at(10, -1.4, 20, STAGE)} turn={Math.PI / 2} coat="#4a5a7c" hat="cap" hair="#cfcad6" />
        <Stood at={at(10, 31.4, 21, STAGE)} turn={-Math.PI / 2} coat="#d14b8a" dress hat="bun" hair="#e2b36b" />
        <group position={at(10, -1.3, 5, STAGE)}><Tube at={[0, 0.4, 0]} r={0.4} r2={0.28} h={0.8} c="#3f8f9c" n={14} />{[0, 1, 2, 3, 4, 5].map((i) => <Blob key={i} at={[Math.cos(i * 1.9) * 0.34, 1.1 + (i % 3) * 0.24, Math.sin(i * 1.9) * 0.34]} r={0.24} c={i % 2 ? "#ff9db0" : "#d8323f"} />)}</group>
      </Static>
      {[[8, 20.3], [21, 20.3], [21, 12.2], [14, 4.2]].map(([x, z]) => <LightPool key={`${x}${z}`} at={at(10, x, z, STAGE + 0.01)} size={8} colour="#ffcf8a" strength={0.22} />)}
      <Notice p={[(x1 + x2) / 2, STAGE + 6, z1 + 0.1]} lines={["SILENCE!", "unless you are funny"]} w={5} h={1.2} ground="#5d1d22" ink="#ffe39a" />
    </>
  );
}

// ------------------------------------------------------------------ 11: wardrobe

const duck = () => damaskTexture("#7fb4b0", "#8fc2be");
const FROCKS = ["#d14b8a", "#fff0d8", "#3f8fb8", "#e2b04a", "#6a4a9c", "#c9424e", "#4f9a6a", "#1f1d33"];
/** A long rail of clothes, along x. */
const Rack = ({ p, l, turn = 0 }: { p: Vec3; l: number; turn?: number }) => (
  <group position={p} rotation={[0, turn, 0]}>
    <Rod a={[-l / 2, 2, 0]} b={[l / 2, 2, 0]} r={0.05} c={GOLD} />
    {[-l / 2, l / 2].map((x) => <Tube key={x} at={[x, 1, 0]} r={0.05} h={2} c={GOLD} n={6} />)}
    {Array.from({ length: Math.floor(l / 0.42) }, (_, i) => <group key={i} position={[-l / 2 + 0.3 + i * 0.42, 0, 0]}><Tube at={[0, 1.6, 0]} r={0.1} r2={0.16} h={0.62} c={FROCKS[(i * 5) % 8]} n={7} /><Tube at={[0, 0.86, 0]} r={0.13} r2={i % 3 ? 0.4 : 0.22} h={0.9} c={FROCKS[(i * 5) % 8]} n={8} /></group>)}
  </group>
);
function Wardrobe() {
  const Y = STAGE - 0.06;
  const b = box(11, -3, -3, 33, 34);
  const well = box(11, 1, 6.5, 12.4, 22.9);
  const floor = STAGE - 3.2;
  return (
    <>
      <Around box={b} well={well} y={Y} tex={linoTexture} u={4} tint="#b8a4a8" />
      <Sides well={well} y={Y} deep={3.2} tint="#7a5a6c" />
      <Slab x1={well[0]} z1={well[1]} x2={well[2]} z2={well[3]} y={floor} tex={cellarTexture} tint="#8a86a4" />
      <Walls box={b} y={Y} h={7.5} mat={duck} dado="#fff0d8" />
      <Static>
        {/* The laundry, down the stairwell. */}
        {([[3.2, 9.4, "#fff6ea"], [6, 15, "#bfe0f2"], [9.6, 11.6, "#ffd0dc"], [3.4, 18.6, "#fff0d8"], [10, 19.4, "#d8ccf2"]] as const).map(([x, z, c], i) => (
          <group key={i} position={at(11, x, z, floor)}>
            <Tube at={[0, 0.5, 0]} r={0.95} r2={0.75} h={1} c="#c99a5c" n={16} />
            {[0, 1, 2, 3, 4].map((k) => <Blob key={k} at={[Math.cos(k * 1.26) * 0.42, 1.06, Math.sin(k * 1.26) * 0.42]} r={0.42} c={k % 2 ? "#ffffff" : c} scale={[1, 0.6, 1]} />)}
          </group>
        ))}
        {Array.from({ length: 11 }, (_, i) => <Bit key={i} at={at(11, 11.6, 21.6 - i * 0.62, STAGE - 0.24 - i * 0.28)} size={[1.5, 0.14, 0.6]} c="#a8743c" />)}
        <Rack p={at(11, 9, -1.6, STAGE)} l={9} />
        <Rack p={at(11, 22, -1.6, STAGE)} l={9} />
        <Rack p={at(11, 14, 32.4, STAGE)} l={12} />
        <Rack p={at(11, 31.4, 11, STAGE)} l={9} turn={Math.PI / 2} />
        {/* Hats, on a shelf over them. */}
        <Bit at={at(11, 15.5, -2.6, STAGE + 3.3)} size={[24, 0.1, 0.8]} c="#a8743c" />
        {Array.from({ length: 15 }, (_, i) => (
          <group key={i} position={at(11, 5 + i * 1.5, -2.6, STAGE + 3.4)}><Tube at={[0, 0, 0]} r={0.42} h={0.05} c={FROCKS[(i * 3) % 8]} n={16} />{i % 3 ? <Blob at={[0, 0.06, 0]} r={0.27} c={FROCKS[(i * 3) % 8]} /> : <Tube at={[0, 0.28, 0]} r={0.27} h={0.55} c={FROCKS[(i * 3) % 8]} n={14} />}{i % 2 === 0 && <Blob at={[0.24, 0.24, 0]} r={0.14} c="#fff6ea" scale={[0.6, 1.8, 0.4]} />}</group>
        ))}
        {/* The wardrobe mistress, and the last person who couldn't sit still. */}
        <Stood at={at(11, 31, 20, STAGE)} turn={-Math.PI / 2} coat="#6a4a9c" dress hat="bun" hair="#e9e4ea" reach={0.5} />
        <Stood at={at(11, 31, 22, STAGE)} turn={-Math.PI / 2} scale={1.05} coat="#e2b04a" legs="#fff0d8" hair="#2b1a14" />
        {/* Her sewing machine, on its own table by the door. */}
        <group position={at(11, -1.4, 26.4, STAGE)} rotation={[0, Math.PI / 2, 0]}><Bit at={[0, 0.75, 0]} size={[1.9, 0.1, 0.9]} c="#a8743c" />{[-0.8, 0.8].map((x) => <Bit key={x} at={[x, 0.37, 0]} size={[0.1, 0.74, 0.7]} c="#23213a" />)}<Bit at={[0, 0.86, 0]} size={[1, 0.12, 0.34]} c="#23213a" /><Bit at={[0.4, 1.12, 0]} size={[0.2, 0.5, 0.24]} c="#23213a" /><Bit at={[0, 1.32, 0]} size={[0.95, 0.18, 0.22]} c="#23213a" /><Tube at={[0.56, 1.18, 0]} r={0.2} h={0.06} rot={[0, 0, Math.PI / 2]} c={GOLD} n={16} /></group>
      </Static>
      {[[5, 26.5], [21, 26.5], [20, 11.5], [8, 3.8], [22, 3.8]].map(([x, z]) => <LightPool key={`${x}${z}`} at={at(11, x, z, STAGE + 0.01)} size={9} colour="#ffe0b0" strength={0.2} />)}
    </>
  );
}

// ------------------------------------------------------------------ 12: the paint shop

/** The backcloth they're working on: a summer sky, all the way round the far side. */
function Cyclorama({ hole }: { hole: HoleDef }) {
  const geo = useMemo(() => {
    // (The bit of wall that a ball comes off is just behind it.)
    const run = hole.pieces.filter((p) => p.kind === "wall" && p.style === "shield" && p.height === 1.4).map((p) => (p.kind === "wall" ? [p.from, p.to] : []) as [number, number][]);
    const pts = [run[0][0], ...run.map((q) => q[1])];
    const [pos, uv, idx]: number[][] = [[], [], []];
    const [lo, hi] = [STAGE - 1, STAGE + 7.5];
    pts.forEach(([x, z], i) => {
      pos.push(x, lo, z + 0.12, x, hi, z + 0.12);
      uv.push(i / (pts.length - 1), 0, i / (pts.length - 1), 1);
      if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i, 2 * i + 1, 2 * i - 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [hole]);
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [1536, 512];
    const g = c.getContext("2d")!;
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#3f8fd0");
    sky.addColorStop(0.7, "#a9dcf0");
    sky.addColorStop(1, "#ffe9c4");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1536, 512);
    const blob = (x: number, y: number, rx: number, ry: number, ink: string) => {
      g.fillStyle = ink;
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    };
    blob(1180, 120, 56, 56, "#fff0b0");
    for (const [x, y, s] of [[180, 110, 1], [470, 170, 0.8], [800, 90, 1.2], [1040, 210, 0.7]]) for (const [dx, dy, r] of [[-60, 8, 38], [0, -10, 56], [62, 10, 36]]) blob(x + dx * s, y + dy * s, r * s * 1.4, r * s * 0.7, "#ffffff");
    for (let i = 0; i < 9; i++) blob(i * 200 + 40, 440, 170, 74, i % 2 ? "#7fb86a" : "#6aa65c");
    for (let i = 0; i < 12; i++) blob(i * 140, 510, 130, 66, i % 2 ? "#4f9350" : "#5a9f58");
    // The bit nobody's got to yet: bare canvas, and the pencil lines.
    g.fillStyle = "#efe4cc";
    g.beginPath();
    g.moveTo(1536, 0);
    g.lineTo(1330, 0);
    for (let y = 0; y <= 512; y += 32) g.lineTo(1310 + ((y / 32) % 2) * 46 + y * 0.08, y);
    g.lineTo(1536, 512);
    g.fill();
    g.strokeStyle = "#b8a88c";
    g.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(1450, 440 + i * 10, 70 + i * 26, Math.PI, 0);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: t });
  }, []);
  return <mesh geometry={geo} material={map} userData={still} />;
}
function PaintShop({ hole }: { hole: HoleDef }) {
  const Y = STAGE - 0.06;
  const b = box(12, -4, -5, 43, 38);
  const well = box(12, 1.1, 15.1, 26.4, 26.9);
  const inks = ["#c9424e", "#3f7fb8", "#e2b04a", "#4f9a6a", "#6a4a9c", "#f2ead8"];
  return (
    <>
      <Around box={b} well={well} y={Y} tex={shopfloorTexture} tint="#b0a6a4" />
      {/* Down the slot in the floor that the cloths go up and down in: the last one, on its way out. */}
      <Sides well={well} y={Y} deep={0.95} tint="#5a4a5c" />
      <Slab x1={well[0]} z1={well[1]} x2={well[2]} z2={well[3]} y={STAGE - 0.95} tex={canvasRiver} u={12} tint="#ffffff" />
      <Walls box={b} y={Y} h={11} mat={panelTexture} u={6} dado="#7f8fa8" />
      <Cyclorama hole={hole} />
      <Static>
        {/* Pots on shelves, a ladder, and the cloths that didn't sell. */}
        {[1.4, 2.6].map((y) => <Bit key={y} at={at(12, 42.4, 20, STAGE + y)} size={[0.9, 0.1, 22]} c="#8a5a34" />)}
        {Array.from({ length: 26 }, (_, i) => <group key={i} position={at(12, 42.4, 10 + (i % 13) * 1.6, STAGE + (i < 13 ? 1.45 : 2.65))}><Tube at={[0, 0.32, 0]} r={0.36} h={0.64} c="#cfd4e4" n={12} /><Tube at={[0, 0.66, 0]} r={0.33} h={0.05} c={inks[(i * 5) % 6]} n={12} /></group>)}
        {[36, 38.5].map((x, i) => <group key={x} position={at(12, x, 11 - i, STAGE)} rotation={[0, 0.2 - i * 0.5, 0]}><Bit at={[0, 2.2, 0]} size={[2.4, 4.4, 0.14]} c={i ? "#4f9a6a" : "#c9756a"} /><Bit at={[0, 2.6, 0.09]} size={[1.2, 1.6, 0.04]} c={i ? "#fff0d8" : "#6fc0d8"} /></group>)}
        {[-0.45, 0.45].map((x) => <Rod key={x} a={at(12, -2 + x, 8, STAGE)} b={at(12, -2 + x, 5, STAGE + 6)} r={0.06} c="#e2b36b" />)}
        {Array.from({ length: 9 }, (_, i) => <Rod key={i} a={at(12, -2.45, 7.7 - i * 0.32, STAGE + 0.6 + i * 0.64)} b={at(12, -1.55, 7.7 - i * 0.32, STAGE + 0.6 + i * 0.64)} r={0.045} c="#c98f55" />)}
        <Notice p={at(12, 20, 37.9, STAGE + 3)} turn={Math.PI} lines={["WET PAINT", "(all of it)"]} w={3} h={1.4} />
        <Stood at={at(12, 41, 32, STAGE)} turn={-Math.PI / 2} coat="#fff0d8" hat="cap" hatColour="#c9424e" hair="#e9e4ea" />
      </Static>
      {[[8, 30.5], [30, 30.5], [33, 22], [14, 10]].map(([x, z]) => <LightPool key={x} at={at(12, x, z, STAGE + 0.01)} size={11} colour="#ffe0b0" strength={0.18} />)}
    </>
  );
}
let river: THREE.CanvasTexture | null = null;
/** A painted river, seen from above: it's what you're pretending to cross. */
const canvasRiver = () => {
  if (river) return river;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#6fc0dc";
  g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = ["#8fd3ea", "#58aecd", "#b9e8f4"][i % 3];
    g.lineWidth = 5 + (i % 3) * 3;
    const [x, y] = [(i * 173) % 440, (i * 97) % 500 + 6];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 26, y - 12, x + 54, y);
    g.stroke();
  }
  river = new THREE.CanvasTexture(c);
  river.colorSpace = THREE.SRGBColorSpace;
  river.wrapS = river.wrapT = THREE.RepeatWrapping;
  return river;
};

// ------------------------------------------------------------------ 13: under the stage

function Cellar() {
  const b = box(13, -3, -4, 37, 35);
  const up = box(13, -3, -4, 37, 6.95);
  const Y = CELLAR - 0.06;
  return (
    <>
      <Slab x1={b[0]} z1={up[3]} x2={b[2]} z2={b[3]} y={Y} tex={cellarTexture} tint="#7d7494" />
      <Walls box={b} y={Y} h={9} mat={cellarTexture} u={3} />
      {/* The front of the stage, and what's on it. */}
      <Wall a={[b[0], up[3]]} b={[b[2], up[3]]} y1={Y} y2={CELLAR + 2.94} mat={panelTexture} />
      <Slab x1={up[0]} z1={up[1]} x2={up[2]} z2={up[3]} y={CELLAR + 2.94} tex={stageTexture} tint="#b99a88" />
      <Static>
        {[8, 14, 20, 26, 32].map((x) => <Bit key={x} at={at(13, x, 7.2, CELLAR + 1.45)} size={[0.4, 2.9, 0.34]} c="#5d3a28" />)}
        {/* Hell's mouth, waiting for the last act: a painted dragon, on wheels. */}
        <group position={at(13, 15, -2.8, CELLAR + 3)}>
          <Blob at={[0, 2.2, 0]} r={2.4} c="#a8323c" scale={[1.7, 0.95, 0.12]} />
          <Blob at={[0, 1.5, 0.24]} r={1.5} c={shining("#ff9a3c")} scale={[1.7, 0.7, 0.05]} />
          {[-1, 1].map((s) => <Blob key={s} at={[s * 1.5, 3.5, 0.3]} r={0.5} c="#ffe39a" scale={[1, 1.1, 0.3]} />)}
          {[-1, 1].map((s) => <Blob key={s} at={[s * 1.4, 3.45, 0.5]} r={0.18} c="#23213a" />)}
          {[-1.6, -0.8, 0, 0.8, 1.6].map((x) => <mesh key={x} position={[x, 2.4 - Math.abs(x) * 0.24, 0.4]} rotation={[Math.PI, 0, 0]} material={toon("#fff6ea")}><coneGeometry args={[0.26, 0.7, 4]} /></mesh>)}
        </group>
        {/* Big wooden drums and shafts along the walls, and boxes of old thunder. */}
        {[27, 20, 13].map((z) => <group key={z} position={at(13, -1.6, z, CELLAR + 1.8)}><Tube at={[0, 0, 0]} r={1.2} h={2.2} rot={[Math.PI / 2, 0, 0]} c="#7a4e2c" n={20} />{[-0.7, -0.2, 0.3, 0.8].map((k) => <mesh key={k} position={[0, 0, k]} material={toon("#e6cf9a")}><torusGeometry args={[1.22, 0.07, 6, 24]} /></mesh>)}<Bit at={[0, -0.9, 0]} size={[0.3, 1.8, 2.8]} c="#5d3a28" /></group>)}
        {[[35, 28, 1.4], [35.2, 25.8, 1.1], [35, 16, 1.5], [35.2, 13.6, 1]].map(([x, z, s], i) => <Bit key={i} at={at(13, x, z, CELLAR + s / 2)} size={[s, s, s]} rot={[0, i * 0.3, 0]} c={i % 2 ? "#a8743c" : "#8a5a34"} />)}
        <Stood at={at(13, 34.6, 21.4, CELLAR)} turn={-Math.PI / 2} coat="#c9243c" legs="#c9243c" hair="#2b1a14" />
        {[-0.08, 0.08].map((o) => <Tube key={o} at={at(13, 34.6, 21.4 + o, CELLAR + 1.68)} r={0.01} r2={0.04} h={0.16} c="#8e1a32" n={6} />)}
      </Static>
      {[[6, 27.5], [18, 27.6], [30, 27.5], [30, 16], [16, 16]].map(([x, z]) => <LightPool key={`${x}${z}`} at={at(13, x, z, CELLAR + 0.01)} size={9} colour="#ffb86a" strength={0.32} />)}
      <Halo at={at(13, 15, -2, CELLAR + 4.6)} size={9} colour="#ff8a3c" strength={0.35} />
    </>
  );
}

// ------------------------------------------------------------------ 17: the thunder tower

function Tower() {
  const b = box(17, -3, -4, 41, 39);
  const legs: [number, number, number][] = [[1.3, 34.6, 3], [14, 34.6, 3], [27.6, 34.6, 3], [14, 31.4, 3], [27.6, 31.4, 3], [1.3, 22.6, 2], [14.7, 22.6, 2], [1.3, 13.6, 1], [14.7, 13.6, 1], [14.7, 9.4, 1], [1.3, 1.4, 0], [12, 1.4, 0], [23, 1.4, 0], [33.6, 1.4, 0], [23, 5.6, 0], [33.6, 5.6, 0]];
  const m = useMemo(() => new THREE.MeshToonMaterial({ color: "#4a4058", gradientMap: toonGradient() }), []);
  return (
    <>
      <Slab x1={b[0]} z1={b[1]} x2={b[2]} z2={b[3]} y={0} tex={stageTexture} tint="#6a5a70" />
      <Walls box={b} y={0} h={27} mat={cellarTexture} u={5} />
      <Static>
        <group userData={still}>
          {legs.map(([x, z, up]) => <Bit key={`${x}${z}`} at={at(17, x, z, (GANTRY + up - 0.3) / 2)} size={[0.26, GANTRY + up - 0.3, 0.26]} c={m} />)}
          {/* The posts that hold the runs up. */}
          {([[33, 24, GANTRY + 2.1], [25, 15, GANTRY + 1.3], [31, 7, GANTRY + 0.5], [37, 19.5, GANTRY - 0.3], [19, 9.5, GANTRY - 1.7]] as const).map(([x, z, h]) => <Bit key={x} at={at(17, x, z, h / 2)} size={[0.3, h, 0.3]} c="#7a4e2c" />)}
          {/* The thunder sheet, the rain, and the horses' hooves. */}
          {[-0.9, 0.9].map((o) => <Tube key={o} at={at(17, 20 + o, -3, GANTRY + 9)} r={0.03} h={7} c="#cfd4e4" n={5} />)}
          <Bit at={at(17, 20, -3.2, GANTRY + 3.4)} size={[3, 5, 0.08]} rot={[0.04, 0, 0]} c="#9aa8c4" />
          <Bit at={at(17, 20, -3.14, GANTRY + 0.8)} size={[3.1, 0.16, 0.14]} c="#7a4e2c" />
          {/* Stacks of cannonballs down below. */}
          {[[20, 27], [8, 4]].map(([x, z]) => [[0, 0, 0], [1.3, 0, 0], [0.65, 0, 1.1], [0.65, 1.05, 0.4]].map(([a, h, c], i) => <Blob key={`${x}${i}`} at={at(17, x + a, z + c, 0.65 + h)} r={0.65} c="#3a3a4c" />))}
          <Stood at={at(17, 34.6, 26.6, 0)} coat="#4a5a7c" hat="cap" />
        </group>
      </Static>
      <Notice p={at(17, 20, 38.9, GANTRY + 6)} turn={Math.PI} lines={["CANNONBALLS", "look both ways"]} w={4} h={1.7} ground="#d8323f" ink="#fff6ea" />
      {([[8, 33, 3], [22, 33, 3], [7, 20.4, 2], [8, 11.4, 1], [10, 3.5, 0], [26, 3.5, 0]] as const).map(([x, z, up]) => <LightPool key={`${x}${z}`} at={at(17, x, z, GANTRY + up + 0.01)} size={[8, 4.4]} colour="#ffcf8a" strength={0.25} />)}
    </>
  );
}

/** Whether this hole's in a room of its own, rather than in the house. */
export const ownRoom = (n: number) => (n >= 10 && n <= 13) || n === 17;
export function Room({ hole }: { hole: HoleDef }) {
  switch (hole.number) {
    case 10:
      return <Corridors />;
    case 11:
      return <Wardrobe />;
    case 12:
      return <PaintShop hole={hole} />;
    case 13:
      return <Cellar />;
    default:
      return <Tower />;
  }
}
