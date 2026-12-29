"use client";

// What the ways that have gone are shut with (Spent.tsx says which, where and
// what's on it): boards, ropes, speech bubbles, and the odd heap of laundry.
// Everything stands at the origin, facing +z, which is towards the golfer.
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { faceOf } from "./faces";
import type { HoleDef, Vec3 } from "./holes/types";
import { Bit, Blob, Tube } from "./island/parts";
import { toon } from "./materials";
import { gameRefs } from "./refs";
import { Static } from "./Static";
import { canvasTexture } from "./textures";

type Course = HoleDef["course"];
export interface Lettering {
  course: Course;
  /** The big line, and a smaller one under it. */
  text: string;
  small?: string;
}

/** Text as big as will go in, in the middle of a box. */
function letter(ctx: CanvasRenderingContext2D, { course, text, small }: Lettering, [x, y, w, h]: number[], ink: string, faint = ink) {
  const line = (s: string, cy: number, most: number) => {
    let size = most;
    do ctx.font = `${size}px ${faceOf(course)}`;
    while (ctx.measureText(s).width > w && (size -= 3) > 12);
    ctx.fillText(s, x + w / 2, cy);
  };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  const each = h / (lines.length + (small ? 0.6 : 0));
  ctx.fillStyle = ink;
  lines.forEach((s, i) => line(s, y + each * (i + 0.52), each * 0.84));
  ctx.fillStyle = faint;
  if (small) line(small, y + h - each * 0.3, each * 0.46);
}

type Look = "slate" | "paper" | "wood" | "stone" | "brass" | "tag" | "towel" | "blind" | "wet" | "holo" | "grim";
const INK: Record<Look, [back: string, ink: string, edge: string]> = {
  slate: ["#2b3436", "#f6f3e6", "#9a6a3c"],
  paper: ["#fffaf0", "#b4342a", "#e4d9c0"],
  wood: ["#c08a52", "#3b200d", "#7a4c26"],
  stone: ["#b98f5c", "#4a2f1c", "#8a6238"],
  brass: ["#e2b355", "#4a2c14", "#a87828"],
  tag: ["#f3dca8", "#7a2f1c", "#c99a52"],
  towel: ["#ffffff", "#ffffff", "#ef8a6a"],
  blind: ["#fff3d6", "#1f7a72", "#1f7a72"],
  wet: ["#ffd23f", "#1d1a12", "#1d1a12"],
  holo: ["#0c3a58", "#a8f4ff", "#58d8ff"],
  grim: ["#4a3a48", "#e8dcc4", "#241a28"],
};
function boardTexture(look: Look, words: Lettering, w: number, h: number) {
  const [back, ink, edge] = INK[look];
  const [W, H] = [512, Math.round((512 * h) / w)];
  return canvasTexture(`spent:${look}:${words.course}:${words.text}:${words.small}:${H}`, W, H, (ctx) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, W, H);
    if (look === "towel") {
      for (let i = 0; i < 9; i += 2) {
        ctx.fillStyle = edge;
        ctx.fillRect((i * W) / 9, 0, W / 9, H);
      }
      ctx.fillStyle = "#1f7a72";
      ctx.fillRect(0, H * 0.24, W, H * 0.52);
    } else if (look === "holo") {
      ctx.fillStyle = "#17547a";
      for (let y = 0; y < H; y += 12) ctx.fillRect(0, y, W, 5);
    } else if (look === "wood" || look === "grim") {
      ctx.fillStyle = edge;
      for (let i = 1; i < 3; i++) ctx.fillRect(0, (H * i) / 3 - 2, W, 4);
    }
    if (look !== "towel") {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 20;
      ctx.strokeRect(0, 0, W, H);
    }
    letter(ctx, words, [36, H * 0.1, W - 72, H * 0.8], ink, look === "paper" ? "#4a3a30" : ink);
  });
}

/** A flat board with writing on both sides, its middle at `at`. */
export function Board({ look, words, w, h, at = [0, 0, 0], rot = [0, 0, 0], thick = 0.07 }: { look: Look; words: Lettering; w: number; h: number; at?: Vec3; rot?: Vec3; thick?: number }) {
  const face = useMemo(() => new THREE.MeshBasicMaterial({ map: boardTexture(look, words, w, h), toneMapped: false, fog: false, transparent: look === "holo", opacity: look === "holo" ? 0.86 : 1 }), [look, words, w, h]);
  return (
    <group position={at} rotation={rot}>
      {look !== "holo" && <Bit at={[0, 0, 0]} size={[w, h, thick]} c={INK[look][2]} />}
      {[0, Math.PI].map((a) => (
        <mesh key={a} rotation={[0, a, 0]} position={[0, 0, (a ? -1 : 1) * (thick / 2 + 0.006)]} material={face}>
          <planeGeometry args={[w * 0.97, h * 0.97]} />
        </mesh>
      ))}
    </group>
  );
}

/** A board on a stake. */
export function Stake({ look, words, w = 1.5, h = 0.75, up = 1.3, lean = 0.05, c = "#7a4c26" }: { look: Look; words: Lettering; w?: number; h?: number; up?: number; lean?: number; c?: string }) {
  return (
    <group rotation={[0, 0, lean]}>
      <Tube at={[0, up / 2, -0.07]} r={0.06} h={up} c={c} n={8} />
      <Board look={look} words={words} w={w} h={h} at={[0, up, 0]} />
    </group>
  );
}

/** A board hung from two lines, swinging a little. The lines go up from its top for `line`. */
export function Hung({ up, line = 0.7, ...board }: { look: Look; words: Lettering; w: number; h: number; up: number; line?: number }) {
  return (
    <group position={[0, up + board.h / 2 + line, 0]}>
      <Bit at={[0, 0, 0]} size={[board.w + 0.5, 0.07, 0.07]} c="#e2b355" />
      <Swaying by={0.05}>
        {[-1, 1].map((s) => <Bit key={s} at={[s * board.w * 0.36, -line / 2, 0]} size={[0.03, line, 0.03]} c="#3a3f4c" />)}
        <Board {...board} at={[0, -line - board.h / 2, 0]} />
      </Swaying>
    </group>
  );
}

/** Something that rocks from side to side about the origin; or that's adrift, with nothing to hold it down. */
export function Swaying({ by, adrift, children }: { by: number; adrift?: boolean; children: ReactNode }) {
  const it = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime;
    if (!it.current) return;
    it.current.rotation.z = Math.sin(t * (adrift ? 0.7 : 1.6)) * by;
    if (!adrift) return;
    it.current.rotation.y = Math.sin(t * 0.5) * by * 1.5;
    it.current.position.y = Math.sin(t * 0.9) * 0.12;
  });
  return <group ref={it}>{children}</group>;
}

/** Two brass posts with a red rope between them, and a card on it. */
export function Rope({ wide, words }: { wide: number; words: Lettering }) {
  const rope = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.5, -0.25, 0, 0.25, 0.5].map((x) => new THREE.Vector3(x * wide, 0.92 - 0.3 * (1 - 4 * x * x), 0))), 20, 0.055, 8), [wide]);
  return (
    <>
      <Static>
        {[-0.5, 0.5].map((s) => (
          <group key={s} position={[s * wide, 0, 0]}>
            <Tube at={[0, 0.04, 0]} r={0.2} r2={0.23} h={0.08} c="#e2b355" n={18} />
            <Tube at={[0, 0.5, 0]} r={0.045} h={1} c="#e2b355" n={10} />
            <Blob at={[0, 1.05, 0]} r={0.1} c="#e2b355" />
          </group>
        ))}
        <mesh geometry={rope} material={toon("#b4342a")} castShadow />
      </Static>
      <Board look="paper" words={words} w={Math.min(1.3, wide * 0.7)} h={0.5} at={[0, 0.42, 0.06]} thick={0.03} />
    </>
  );
}

/** Pillows, piled up across a way `wide` across. */
export function Pillows({ wide }: { wide: number }) {
  return (
    <Static>
      {[[-0.27, 0.2, 0, "#ffffff"], [0.27, 0.2, 0.06, "#ffe0ea"], [0, 0.56, 0, "#dff1ff"]].map(([x, y, z, c]) => (
        <Blob key={`${x}`} at={[(x as number) * wide, y as number, z as number]} r={0.5} scale={[wide * 0.56, 0.42, 0.42]} rot={[0, 0, (x as number) * 0.25]} c={c as string} />
      ))}
    </Static>
  );
}

/** Chains corner to corner over a door, and a padlock where they cross. */
export function Chained({ wide, high }: { wide: number; high: number }) {
  const n = 11;
  const lean = Math.atan2(high, wide);
  return (
    <Static>
      {[-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => {
        const u = (i + 0.5) / n - 0.5;
        return (
          <mesh key={`${s}${i}`} position={[u * wide, s * u * high, s * 0.02]} rotation={[(i % 2) * 1.2, 0, s * lean]} scale={[1.5, 1, 1]} material={toon("#8d98a8")} castShadow>
            <torusGeometry args={[0.1, 0.032, 6, 12]} />
          </mesh>
        );
      }))}
      <mesh position={[0, 0.2, 0.1]} material={toon("#6b7686")}><torusGeometry args={[0.16, 0.045, 8, 16, Math.PI]} /></mesh>
      <Bit at={[0, 0.02, 0.12]} size={[0.46, 0.38, 0.16]} c="#e2b355" />
      <Tube at={[0, 0.04, 0.2]} r={0.05} h={0.03} rot={[Math.PI / 2, 0, 0]} c="#3a2a24" n={12} />
    </Static>
  );
}

/** A plug that's been pulled out, with its flex trailing off. */
export function Plug() {
  const flex = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.1, 0], [0.4, 0.05, 0.25], [0.8, 0.05, -0.05], [1.15, 0.05, 0.2], [1.5, 0.3, -0.3]].map((p) => new THREE.Vector3(...p))), 30, 0.035, 6), []);
  return (
    <Static>
      <mesh geometry={flex} material={toon("#2a2d38")} castShadow />
      <Bit at={[-0.1, 0.13, 0]} size={[0.26, 0.22, 0.3]} c="#ffffff" />
      {[-0.08, 0.08].map((z) => <Bit key={z} at={[-0.32, 0.13, z]} size={[0.2, 0.05, 0.04]} c="#e2b355" />)}
    </Static>
  );
}

/** Letters, crammed in any old how. */
export function Letters() {
  return (
    <Static>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[((i * 7) % 9) * 0.07 - 0.28, ((i * 4) % 9) * 0.07 - 0.28, (i % 3) * 0.05]} rotation={[0.3 - (i % 4) * 0.2, 0.5 - (i % 5) * 0.25, i * 0.9]}>
          <Bit at={[0, 0, 0]} size={[0.5, 0.32, 0.03]} c={["#ffffff", "#f3dca8", "#ffd3df"][i % 3]} />
          <Bit at={[0.17, 0.09, 0.02]} size={[0.09, 0.1, 0.01]} c="#b4342a" />
        </group>
      ))}
    </Static>
  );
}

export function Parcels() {
  return (
    <Static>
      {[[0, 0.3, 0, 1.05, 0.6, 0.55, "#c98f55", 0.08], [0.08, 0.82, 0, 0.75, 0.44, 0.46, "#e0b070", -0.12]].map(([x, y, z, w, h, d, c, a]) => (
        <group key={c as string} position={[x, y, z] as Vec3} rotation={[0, a as number, 0]}>
          <Bit at={[0, 0, 0]} size={[w, h, d] as Vec3} c={c as string} />
          <Bit at={[0, 0, 0]} size={[0.08, (h as number) + 0.02, (d as number) + 0.02]} c="#b4342a" />
          <Bit at={[0, 0, 0]} size={[(w as number) + 0.02, 0.08, (d as number) + 0.02]} c="#b4342a" />
        </group>
      ))}
    </Static>
  );
}

/** Far too much washing for one chute, `wide` across. */
export function Washing({ wide }: { wide: number }) {
  const cs = ["#ffffff", "#ffd3df", "#bfe2f7", "#fff0b8", "#ffffff", "#d9c8f5"];
  return (
    <Static>
      {Array.from({ length: 13 }, (_, i) => (
        <Blob key={i} at={[(((i * 5) % 13) / 12 - 0.5) * wide * 0.8, 0.3 + (i % 4) * 0.36, ((i * 3) % 5) * 0.07 - 0.1]} r={0.36} scale={[1.2, 0.75, 0.8]} rot={[0, 0, i * 0.7]} c={cs[i % cs.length]} />
      ))}
      {/* A sock, and somebody's bloomers. */}
      <Tube at={[-wide * 0.3, 0.62, 0.42]} r={0.09} h={0.6} c="#b4342a" n={10} />
      <Blob at={[-wide * 0.3, 0.32, 0.5]} r={0.12} scale={[0.9, 0.8, 1.6]} c="#b4342a" />
      {[-0.12, 0.12].map((s) => <Tube key={s} at={[wide * 0.28 + s, 0.72, 0.44]} r={0.11} r2={0.17} h={0.45} rot={[0, 0, s]} c="#ffb0c4" n={12} />)}
    </Static>
  );
}

/** Toy blocks, spelling something. */
export function ToyBlocks({ word, size }: { word: string; size: number }) {
  const cs = ["#4c6fae", "#b8425a", "#4d9a62", "#8a5fae"];
  const faces = useMemo(() => [...word].map((l, i) => new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(`spent:block:${l}${i}`, 128, 128, (ctx) => {
    ctx.fillStyle = "#f7ecd2";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = ctx.fillStyle = cs[i % 4];
    ctx.lineWidth = 16;
    ctx.strokeRect(6, 6, 116, 116);
    ctx.font = "900 92px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(l, 64, 70);
  }) })), [word]);
  return faces.map((m, i) => (
    <mesh key={i} position={[(i - (word.length - 1) / 2) * size * 1.08, size / 2, 0]} rotation={[0, [0.12, -0.1, 0.16, -0.05][i % 4], 0]} material={m} castShadow>
      <boxGeometry args={[size, size, size]} />
    </mesh>
  ));
}

/** All bones, up out of the ground, and holding on tight. */
export function BonyHand() {
  return (
    <Static>
      <Tube at={[0, 0.2, 0]} r={0.05} r2={0.07} h={0.5} c="#efe6cf" n={8} />
      <Blob at={[0, 0.5, 0.02]} r={0.13} scale={[1, 0.9, 0.6]} c="#efe6cf" />
      {[-0.09, -0.03, 0.03, 0.09].map((x) => <Tube key={x} at={[x, 0.6, 0.1]} r={0.025} h={0.2} rot={[1.2, 0, 0]} c="#efe6cf" n={6} />)}
    </Static>
  );
}

/** A yellow board that stands on its own two feet. */
export function WetFloor({ words }: { words: Lettering }) {
  return (
    <>
      {[1, -1].map((s) => <Board key={s} look="wet" words={words} w={0.95} h={1.25} at={[0, 0.6, s * 0.2]} rot={[-s * 0.3, 0, 0]} thick={0.05} />)}
    </>
  );
}

/** A little red flag on a cane. */
export function Pennant() {
  return (
    <Swaying by={0.08}>
      <Tube at={[0, 0.55, 0]} r={0.025} h={1.1} c="#c9a55a" n={6} />
      <mesh position={[0.2, 0.95, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.15]} material={toon("#d8322c")} castShadow><coneGeometry args={[0.16, 0.42, 4]} /></mesh>
    </Swaying>
  );
}

/** Crossed batons, lit. */
export function Batons() {
  return (
    <Static>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 1.75, 0.25]} rotation={[0, 0, s * 0.75]}>
          <Tube at={[0, 0.1, s * 0.05]} r={0.05} h={0.75} c="#ff5a2a" n={10} />
          <Tube at={[0, -0.36, s * 0.05]} r={0.055} h={0.2} c="#1d1a12" n={10} />
        </group>
      ))}
    </Static>
  );
}

const BUBBLE = 2.1;
/** Somebody saying something (or, `loud`, shouting it), the tail of the bubble at `at`. It turns to whoever's looking, and is a bit bigger from far off. */
export function Says({ words, at, loud }: { words: Lettering; at: Vec3; loud?: boolean }) {
  const it = useRef<THREE.Sprite>(null);
  const mat = useMemo(() => new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.05, toneMapped: false, fog: false, map: canvasTexture(`spent:says:${words.course}:${words.text}:${loud}`, 512, 320, (ctx) => {
    ctx.beginPath();
    if (loud) {
      const n = 28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = i % 2 ? 0.8 : 1;
        ctx.lineTo(256 + Math.cos(a) * 246 * k, 134 + Math.sin(a) * 126 * k);
      }
      ctx.closePath();
    } else ctx.roundRect(10, 10, 492, 226, 70);
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#24160f";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    // (The tail goes on between the outline and the white, so there's no line across the top of it.)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(214, 222);
    ctx.lineTo(256, 308);
    ctx.lineTo(300, 222);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    if (loud) ctx.ellipse(256, 134, 208, 104, 0, 0, Math.PI * 2);
    else ctx.roundRect(14, 14, 484, 218, 66);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    letter(ctx, words, loud ? [92, 62, 328, 144] : [44, 34, 424, 178], loud ? "#b4342a" : "#24160f");
  }) }), [words, loud]);
  const here = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const o = it.current;
    if (!o) return;
    if (!o.parent) return;
    const far = o.parent.localToWorld(here.set(...at)).distanceTo(camera.position);
    // A step nearer whoever's looking: in the same place to them, but in front of any arch or door it'd be half inside.
    o.position.copy(o.parent.worldToLocal(here.lerp(camera.position, Math.min(0.3, 1.2 / far))));
    const k = BUBBLE * THREE.MathUtils.clamp(far / 10, 0.85, 1.7) * (1 + Math.sin(gameRefs.physTime * 3) * 0.015);
    o.scale.set(k, k * 0.625, 1);
  });
  // (Its middle is near the foot, so it grows upwards.)
  return <sprite ref={it} position={at} center={[0.5, 0.04] as never} material={mat} raycast={() => null} />;
}
