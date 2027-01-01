"use client";

// The set pieces on holes 4 to 6: the jetty and its pelican, the treasure map
// and what's on it, and the ship. What they do to a ball is in cove.ts.
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { IslandPropPiece, Landmark, LooseBoardPiece, PelicanPiece, ShipDeckPiece, TreasurePiece } from "../holes/islandTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { SHIP } from "../holes/island/cove";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { plankTexture, repeated } from "../textures";
import { PELICAN, ROLL, crossing, dive, lean } from "./clock";
import { COIL, FISHED } from "./cove";
import { DIG, islandFx, islandLive, sinceIsland, sinceKnock } from "./fx";
import { Bit, Blob, Crab, Palm, Rock, Tube } from "./parts";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const scenery = { noCam: true, noFade: true };
const fades = { fade: true, noCam: true };

// ------------------------------------------------------------------ the jetty

export function Jetty({ points }: { points: Vec2[] }) {
  return (
    <Static>
      {points.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Tube at={[0, -1.7, 0]} r={0.17} r2={0.2} h={3.3} c={i % 2 ? "#7d5a3a" : "#8a6442"} n={8} />
          <Tube at={[0, -1.5, 0]} r={0.205} h={0.24} c="#5f7f4c" n={8} />
          {i % 3 === 0 && (
            <mesh position={[0, -0.75, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#e6cf9a")}>
              <torusGeometry args={[0.2, 0.05, 6, 14]} />
            </mesh>
          )}
        </group>
      ))}
      {/* The fisherman's hut, in the crook of it, and his net. */}
      <group position={[8.75, 0, 7]}>
        {[[-1.3, -1.2], [1.3, -1.2], [-1.3, 1.2], [1.3, 1.2]].map(([x, z]) => (
          <Tube key={`${x}${z}`} at={[x, -1.2, z]} r={0.12} h={2.6} c="#7d5a3a" n={7} />
        ))}
        <Bit at={[0, 0.05, 0]} size={[3.1, 0.14, 2.9]} c={toonMap(plankTexture(), "#e8c79a")} />
        <Bit at={[0, 1, 0]} size={[2.4, 1.8, 2.1]} c="#4fb0a8" />
        <Bit at={[0, 0.85, 1.07]} size={[0.7, 1.4, 0.05]} c="#f5e2b8" />
        <Bit at={[-0.85, 1.2, 1.07]} size={[0.42, 0.42, 0.05]} c="#2d5a66" />
        {[-1, 1].map((k) => (
          <Bit key={k} at={[k * 0.72, 2.25, 0]} size={[1.75, 0.12, 2.7]} rot={[0, 0, k * -0.6]} c="#e8a04f" />
        ))}
        <mesh position={[1.24, 1, 0]} rotation={[0, Math.PI / 2, 0]} material={toon("#ff6a5a")}>
          <torusGeometry args={[0.32, 0.09, 8, 20]} />
        </mesh>
      </group>
      {/* Rods over the rail. */}
      {[[16.7, 5], [16.7, 6.2]].map(([x, z]) => (
        <group key={z} position={[x, 0, z]}>
          <Tube at={[0.75, 0.75, 0]} r={0.02} r2={0.04} h={2.2} rot={[0, 0, -0.95]} c="#c98f4f" n={5} />
          <Tube at={[1.63, 0, 0]} r={0.008} h={2.7} c="#ffffff" n={4} />
          <Blob at={[1.63, -1.5, 0]} r={0.09} c="#ff5a4a" />
        </group>
      ))}
    </Static>
  );
}

function Fish({ at, turn = 0, c = "#7fb6d8" }: { at: Vec3; turn?: number; c?: string }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Blob at={[0, 0, 0]} r={0.15} c={c} scale={[1.7, 0.45, 0.75]} />
      <Blob at={[-0.28, 0, 0]} r={0.09} c={c} scale={[0.8, 0.3, 1.3]} />
      <Blob at={[0.16, 0.05, 0.05]} r={0.025} c="#1c2a33" />
    </group>
  );
}

function PelicanBody({ wings }: { wings: (k: 0 | 1, g: THREE.Group | null) => void }) {
  return (
    <>
      <Static>
        <Blob at={[0, 0, 0]} r={0.42} c="#fffaf0" scale={[0.85, 0.8, 1.35]} />
        <Blob at={[0, 0.05, -0.58]} r={0.2} c="#e8e0d2" scale={[0.9, 0.4, 1.4]} />
        <Tube at={[0, 0.32, 0.5]} r={0.1} r2={0.16} h={0.6} rot={[0.5, 0, 0]} c="#fffaf0" />
        <Blob at={[0, 0.62, 0.66]} r={0.19} c="#fffaf0" />
        <Blob at={[0, 0.78, 0.55]} r={0.09} c="#ffd873" scale={[0.6, 0.8, 1.4]} />
        {[-1, 1].map((k) => (
          <Blob key={k} at={[k * 0.13, 0.68, 0.78]} r={0.04} c="#1c1a22" />
        ))}
        {/* A beak that can hold more than her belly can. */}
        <Tube at={[0, 0.5, 1.12]} r={0.035} r2={0.1} h={0.85} rot={[Math.PI / 2 + 0.2, 0, 0]} c="#ffb03a" n={8} />
        <Blob at={[0, 0.36, 1.02]} r={0.17} c="#ff9d3a" scale={[0.75, 0.9, 1.9]} rot={[0.2, 0, 0]} />
        {[-1, 1].map((k) => (
          <Tube key={k} at={[k * 0.14, -0.38, -0.05]} r={0.03} h={0.24} c="#ff9d3a" n={5} />
        ))}
      </Static>
      {([-1, 1] as const).map((k, i) => (
        <group key={k} ref={(g) => wings(i as 0 | 1, g)} position={[k * 0.3, 0.12, 0]}>
          <Static>
            <Blob at={[k * 0.55, 0, 0]} r={0.55} c="#fffaf0" scale={[1.05, 0.12, 0.62]} />
            <Blob at={[k * 1.15, 0, -0.08]} r={0.45} c="#4a4a58" scale={[1, 0.12, 0.55]} />
          </Static>
        </group>
      ))}
    </>
  );
}

export function Pelican({ piece }: { piece: PelicanPiece }) {
  const showcase = useContext(ShowcaseContext);
  const bird = useRef<THREE.Group>(null);
  const crate = useRef<THREE.Group>(null);
  /** When the ball got into the crate, if it's in it. */
  const landed = useRef<number | null>(null);
  const shade = useRef<THREE.Mesh>(null);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const shadow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#20303a", transparent: true, opacity: 0.4, depthWrite: false }), []);
  const [cx, cy, cz] = piece.crate;
  useFrame(() => {
    const g = bird.current;
    if (!g) return;
    const t = gameRefs.physTime;
    const fished = showcase ? 1e6 : sinceIsland("fished", t);
    const carry = FISHED.up + FISHED.fly + FISHED.gasp;
    let flap = 0.35 + Math.sin(t * 9) * 0.5;
    const ball = gameRefs.ball?.translation();
    if (fished < carry && ball) {
      // (The ball's in her beak.)
      const u = clamp(fished / carry);
      const turn = u < 0.3 ? 0.6 + u * 4 : Math.PI + (u - 0.3) * 0.9;
      g.rotation.set(0, turn, 0);
      g.position.set(ball.x - Math.sin(turn) * 1.02, ball.y - 0.4, ball.z - Math.cos(turn) * 1.02);
    } else {
      const d = showcase ? 0 : dive(t);
      const back = fished < carry + 2 ? 1 - clamp((fished - carry) / 2) : 0;
      // Round and round above the crate, then straight down into it.
      const a = t * 1.3;
      const R = 1.9 * (1 - d);
      g.position.set(cx + Math.cos(a) * R + back * 6, cy + 0.42 + (1 - d) * 4.6 + back * 3, cz + Math.sin(a) * R * 0.8 - 0.75 * d - back * 8);
      g.rotation.set(d * 0.85, -a * (1 - Math.min(1, d * 2)) + 0, 0, "YXZ");
      if (d > 0.05) flap = -0.9 * d + 0.35 * (1 - d);
    }
    wings.current[0]?.rotation.set(0, 0, -flap);
    wings.current[1]?.rotation.set(0, 0, flap);
    if (shade.current) {
      // Her shadow on the fish: it draws in as she comes down.
      const h = Math.max(0, g.position.y - cy);
      const s = 0.45 + h * 0.13;
      shade.current.scale.set(s, s, s);
      shade.current.position.set(cx + (g.position.x - cx) * 0.35, cy + 0.05, cz + (g.position.z - cz) * 0.35);
      shadow.opacity = Math.max(0, 0.6 - h * 0.09);
      shade.current.visible = !showcase && fished > carry;
    }
    if (crate.current) {
      const tip = showcase ? 1e6 : sinceIsland("tipped", t);
      // With a ball in it, it teeters further and further over until it goes.
      const inside = !showcase && ball && Math.abs(ball.x - cx) < piece.size / 2 && Math.abs(ball.z - cz) < piece.size / 2 && ball.y < cy + piece.depth;
      if (!inside) landed.current = null;
      else landed.current ??= t;
      const k = landed.current === null ? 0 : clamp((t - landed.current) / PELICAN.wait);
      const teeter = k * (0.1 + Math.sin(t * 24) * 0.04);
      crate.current.rotation.x = tip < 1.6 ? Math.max(teeter, Math.sin(clamp(tip / 1.6) * Math.PI) * 1.1) : teeter + Math.sin(t * 2.1) * 0.015;
    }
  });
  const h = piece.size / 2;
  const slat = toonMap(plankTexture(), "#ffe2b8");
  return (
    <>
      <group userData={scenery}>
        <group ref={crate} position={[cx, cy, cz + h]}>
          <group position={[0, 0, -h]}>
            <Static>
              {[0.12, 0.34, 0.55].map((y) => (
                <group key={y}>
                  <Bit at={[0, y, h + 0.06]} size={[piece.size + 0.24, 0.16, 0.08]} c={slat} />
                  <Bit at={[0, y, -h - 0.06]} size={[piece.size + 0.24, 0.16, 0.08]} c={slat} />
                  <Bit at={[h + 0.06, y, 0]} size={[0.08, 0.16, piece.size + 0.24]} c={slat} />
                  <Bit at={[-h - 0.06, y, 0]} size={[0.08, 0.16, piece.size + 0.24]} c={slat} />
                </group>
              ))}
              {([[-0.5, -0.45, 0.4], [0.35, -0.55, 2], [0.55, 0.3, 4.2], [-0.35, 0.55, 5.5], [0.05, 0, 1.1]] as const).map(([x, z, a], i) => (
                <Fish key={i} at={[x, 0.05, z]} turn={a} c={i % 2 ? "#9fc6d8" : "#6fa8cf"} />
              ))}
            </Static>
          </group>
        </group>
        <Static>
          {[-1, 1].map((k) => (
            <Tube key={k} at={[cx + k * (h - 0.1), -0.7, cz]} r={0.13} h={2} c="#7d5a3a" n={7} />
          ))}
          <Tube at={[piece.perch[0], 0.2, piece.perch[2]]} r={0.2} r2={0.24} h={3.2} c="#7d5a3a" n={8} />
          <Blob at={[piece.perch[0], 1.85, piece.perch[2]]} r={0.24} c="#fff4e4" scale={[1, 0.4, 1]} />
        </Static>
        <mesh ref={shade} rotation={[-Math.PI / 2, 0, 0]} material={shadow} renderOrder={3}>
          <circleGeometry args={[1, 20]} />
        </mesh>
        <group ref={bird} position={[cx, cy + 5, cz]}>
          <PelicanBody wings={(k, g) => void (wings.current[k] = g)} />
        </group>
      </group>
    </>
  );
}

export function LooseBoard({ piece }: { piece: LooseBoardPiece }) {
  const g = useRef<THREE.Group>(null);
  const [a, b] = [piece.from, piece.to];
  const mid: Vec3 = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  useFrame(() => {
    const k = islandFx.knocks.boarded_loose;
    if (!g.current) return;
    const t = gameRefs.physTime - (k?.t ?? -99);
    const mine = k && Math.hypot(k.at[0] - mid[0], k.at[2] - mid[2]) < l;
    // The end you didn't land on comes up.
    const s = k && Math.hypot(k.at[0] - a[0], k.at[2] - a[2]) < 0.9 ? 1 : -1;
    g.current.rotation.z = mine && t < 0.9 ? s * Math.sin(clamp(t / 0.9) * Math.PI) * 0.4 : 0;
    g.current.position.y = mine && t < 0.9 ? Math.sin(clamp(t / 0.9) * Math.PI) * 0.5 : 0;
  });
  return (
    <group position={[mid[0], mid[1] + 0.015, mid[2]]} rotation={[0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0]} userData={scenery}>
      <group ref={g}>
        <Static>
          <Bit at={[0, 0, 0]} size={[l + 0.5, 0.03, 0.62]} c={toonMap(plankTexture(), "#ffcf96")} />
          {[-1, 1].map((k) => (
            <Tube key={k} at={[(k * l) / 2, 0.016, 0]} r={0.2} h={0.012} c="#ff8a5a" n={18} />
          ))}
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the treasure

function Skull({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      <Blob at={[0, 0.95, 0]} r={0.75} c="#f4ead2" scale={[1, 0.95, 1.05]} />
      <Bit at={[0, 0.3, 0.32]} size={[0.8, 0.5, 0.62]} c="#f4ead2" />
      {[-1, 1].map((k) => (
        <Blob key={k} at={[k * 0.28, 0.92, 0.62]} r={0.2} c="#3a2c30" scale={[1, 1.1, 0.5]} />
      ))}
      <Blob at={[0, 0.62, 0.74]} r={0.09} c="#3a2c30" scale={[1, 1.3, 0.5]} />
      {[-0.24, -0.08, 0.08, 0.24].map((x) => (
        <Bit key={x} at={[x, 0.22, 0.64]} size={[0.1, 0.22, 0.05]} c="#fffaf0" />
      ))}
    </group>
  );
}

export function LandmarkView({ mark }: { mark: Landmark }) {
  switch (mark) {
    case "skull":
      return (
        <>
          <Rock at={[0, 0.1, -0.1]} r={1.1} c="#a08e86" />
          <group position={[0, 0.5, 0.1]}>
            <Skull />
          </group>
        </>
      );
    case "palm":
      return <Palm at={[0, 0, 0]} h={5} lean={0.7} turn={2.4} />;
    case "anchor":
      return (
        <group position={[0, 0, 0]} rotation={[0, 1.1, 0.25]}>
          <Tube at={[0, 1.1, 0]} r={0.1} h={2.1} c="#5a6772" />
          <Tube at={[0, 1.8, 0]} r={0.07} h={1.2} rot={[0, 0, Math.PI / 2]} c="#5a6772" />
          <mesh position={[0, 2.3, 0]} material={toon("#5a6772")} castShadow>
            <torusGeometry args={[0.18, 0.06, 8, 18]} />
          </mesh>
          <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI + 0.5]} material={toon("#5a6772")} castShadow>
            <torusGeometry args={[0.8, 0.1, 8, 20, Math.PI - 1]} />
          </mesh>
          <Blob at={[0, 0.02, 0]} r={0.7} c="#e6b873" scale={[1.3, 0.25, 1]} />
        </group>
      );
    case "cannon":
      return (
        <group rotation={[0, 0.7, 0]}>
          <Tube at={[0, 0.72, 0.2]} r={0.2} r2={0.3} h={1.9} rot={[Math.PI / 2 - 0.2, 0, 0]} c="#3f4650" n={14} />
          <Bit at={[0, 0.35, -0.1]} size={[0.62, 0.36, 1.2]} c="#a5683c" />
          {[[-0.42, 0.3], [0.42, 0.3], [-0.42, -0.5], [0.42, -0.5]].map(([x, z]) => (
            <Tube key={`${x}${z}`} at={[x, 0.24, z]} r={0.24} h={0.12} rot={[0, 0, Math.PI / 2]} c="#7d4c2c" n={14} />
          ))}
          {[[0.9, 0], [1.2, 0.1], [1.03, 0.28]].map(([x, z], i) => (
            <Blob key={i} at={[x, i === 2 ? 0.16 : 0.14, z]} r={0.15} c="#3f4650" />
          ))}
        </group>
      );
    case "ribs":
      return (
        <group rotation={[0, 0.5, 0]}>
          {[-0.9, -0.3, 0.3, 0.9].map((z, i) => (
            <mesh key={z} position={[0, 0, z]} material={toon(i % 2 ? "#f4ead2" : "#eadfc4")} castShadow>
              <torusGeometry args={[0.95 - Math.abs(z) * 0.2, 0.09, 7, 16, Math.PI * (0.78 + i * 0.03)]} />
            </mesh>
          ))}
          <Tube at={[0, 0.9, 0]} r={0.09} h={2.4} rot={[Math.PI / 2, 0, 0]} c="#f4ead2" />
        </group>
      );
    case "totem":
      return (
        <group rotation={[0, -0.5, 0]}>
          {["#d9683f", "#4fa894", "#efb24a"].map((c, i) => (
            <group key={c} position={[0, 0.45 + i * 0.78, 0]}>
              <Tube at={[0, 0, 0]} r={0.42} h={0.76} c={c} n={12} />
              {[-1, 1].map((k) => (
                <group key={k}>
                  <Blob at={[k * 0.16, 0.12, 0.36]} r={0.11} c="#fffaf0" scale={[1, 1, 0.5]} />
                  <Blob at={[k * 0.16, 0.12, 0.42]} r={0.05} c="#2a1c18" scale={[1, 1, 0.5]} />
                </group>
              ))}
              <Bit at={[0, -0.18, 0.4]} size={[0.4, 0.13, 0.08]} c="#fffaf0" />
              {i === 1 && [-1, 1].map((k) => <Bit key={k} at={[k * 0.68, 0.1, 0]} size={[0.66, 0.24, 0.1]} rot={[0, 0, k * 0.35]} c="#efb24a" />)}
            </group>
          ))}
        </group>
      );
    case "keg":
      return (
        <group>
          <Tube at={[0, 0.5, 0]} r={0.45} h={1} c="#a5683c" n={14} />
          {[0.18, 0.82].map((y) => (
            <Tube key={y} at={[0, y, 0]} r={0.475} h={0.08} c="#5a6772" n={14} />
          ))}
          <Tube at={[0, 1.01, 0]} r={0.4} h={0.04} c="#c98f5c" n={14} />
          <group position={[0.05, 1.03, 0]}>
            <Crab scale={0.7} />
          </group>
        </group>
      );
  }
}

/** The map: the diggings from above, the landmarks round them, and two lines. */
function drawMap(ctx: CanvasRenderingContext2D, p: TreasurePiece, spot: number, W: number, H: number) {
  const xs = p.marks.map((m) => m.at[0]);
  const zs = p.marks.map((m) => m.at[1]);
  const [x1, x2, z1, z2] = [Math.min(...xs) - 1.6, Math.max(...xs) + 1.6, Math.min(...zs) - 2.4, Math.max(...zs) + 1.4];
  const k = Math.min(W / (x2 - x1), H / (z2 - z1));
  const X = (x: number) => W / 2 + (x - (x1 + x2) / 2) * k;
  const Z = (z: number) => H / 2 + (z - (z1 + z2) / 2) * k;
  ctx.fillStyle = "#f3dfae";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(170,120,60,0.18)";
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc((i * 137) % W, (i * 211) % H, 18 + (i % 5) * 16, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = "#a9783f";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, W - 14, H - 14);
  const [a, b, c, d] = p.field;
  ctx.fillStyle = "#e9c57c";
  ctx.fillRect(X(a), Z(b), (c - a) * k, (d - b) * k);
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#8a5c33";
  ctx.strokeRect(X(a), Z(b), (c - a) * k, (d - b) * k);
  ctx.strokeStyle = "#d8402e";
  ctx.lineWidth = 9;
  ctx.setLineDash([22, 14]);
  for (const [i, j] of p.lines[spot]) {
    ctx.beginPath();
    ctx.moveTo(X(p.marks[i].at[0]), Z(p.marks[i].at[1]));
    ctx.lineTo(X(p.marks[j].at[0]), Z(p.marks[j].at[1]));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const used = new Set(p.lines[spot].flat());
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  p.marks.forEach(({ mark, at: [x, z] }, i) => {
    ctx.save();
    ctx.translate(X(x), Z(z));
    ctx.fillStyle = used.has(i) ? "#fff6dc" : "rgba(255,246,220,0.55)";
    ctx.strokeStyle = "#5a3a24";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 37, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = used.has(i) ? 1 : 0.55;
    ctx.fillStyle = ctx.strokeStyle = "#5a3a24";
    ctx.lineCap = "round";
    const line = (...pts: number[]) => {
      ctx.beginPath();
      for (let n = 0; n < pts.length; n += 2) ctx.lineTo(pts[n], pts[n + 1]);
      ctx.stroke();
    };
    const dot = (px: number, py: number, r: number, fill = "#5a3a24") => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, 7);
      ctx.fill();
    };
    ctx.lineWidth = 6;
    if (mark === "skull") {
      dot(0, -5, 18);
      ctx.fillRect(-10, 8, 20, 13);
      dot(-7, -5, 5, "#fff6dc");
      dot(7, -5, 5, "#fff6dc");
    } else if (mark === "palm") {
      line(-4, 24, 0, 6, 4, -8);
      ctx.strokeStyle = "#2f8a46";
      for (const q of [-2.9, -2.2, -1.2, -0.4, 0.3]) line(4, -8, 4 + Math.cos(q) * 21, -6 + Math.sin(q) * 14);
    } else if (mark === "anchor") {
      line(0, -22, 0, 20);
      line(-12, -12, 12, -12);
      line(-19, 6, -11, 18, 0, 21, 11, 18, 19, 6);
    } else if (mark === "cannon") {
      ctx.lineWidth = 14;
      line(-16, 2, 18, -9);
      dot(-6, 14, 9);
    } else if (mark === "ribs") {
      for (const q of [-15, -5, 5, 15]) line(q - 4, 17, q, -6, q + 6, -16);
    } else if (mark === "totem") {
      ctx.fillRect(-9, -24, 18, 48);
      for (const y of [-16, 0, 16]) {
        dot(-4, y, 2.6, "#fff6dc");
        dot(4, y, 2.6, "#fff6dc");
      }
      line(-19, -4, 19, -4);
    } else {
      ctx.fillRect(-13, -19, 26, 38);
      ctx.strokeStyle = "#fff6dc";
      ctx.lineWidth = 3;
      line(-13, -9, 13, -9);
      line(-13, 9, 13, 9);
    }
    ctx.restore();
  });
  ctx.fillStyle = "#5a3a24";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText("N", W - 46, 78);
  ctx.beginPath();
  ctx.moveTo(W - 46, 26);
  ctx.lineTo(W - 58, 54);
  ctx.lineTo(W - 34, 54);
  ctx.fill();
}

export function Treasure({ piece }: { piece: TreasurePiece }) {
  const digs = useRef<THREE.Group>(null);
  const give = useRef<THREE.Mesh>(null);
  const shown = useRef(-1);
  const { ctx, tex, W, H } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 720;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { ctx: c.getContext("2d")!, tex: t, W: c.width, H: c.height };
  }, []);
  const paper = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);
  const pit = useMemo(() => new THREE.MeshBasicMaterial({ color: "#7d5330", transparent: true, opacity: 0.85, depthWrite: false }), []);
  useEffect(() => () => [tex, paper, pit].forEach((x) => x.dispose()), [tex, paper, pit]);
  useFrame(() => {
    if (shown.current !== islandLive.spot) {
      shown.current = islandLive.spot;
      drawMap(ctx, piece, islandLive.spot, W, H);
      tex.needsUpdate = true;
    }
    digs.current?.children.forEach((g, i) => {
      const d = islandLive.digs[i];
      g.visible = !!d;
      if (d) g.position.set(d.x, 0.012, d.z);
    });
    const t = sinceIsland("buried", gameRefs.physTime);
    if (give.current) {
      give.current.visible = t < 5;
      const [x, z] = crossing(piece, islandLive.spot);
      give.current.position.set(x, 0.014, z);
      give.current.scale.setScalar(Math.max(0.01, clamp(t / 0.7)));
    }
  });
  const [w, h] = [4.3, 4.03];
  return (
    <>
      <group position={piece.map} rotation={[-0.16, piece.rotation, 0]} userData={scenery}>
        <Static>
          {[-1, 1].map((k) => (
            <Tube key={k} at={[k * (w / 2 + 0.12), 1.9, -0.06]} r={0.1} r2={0.13} h={4.6} c="#8a5c38" n={8} />
          ))}
          <Bit at={[0, 2.35, -0.06]} size={[w + 0.3, h + 0.25, 0.08]} c="#a9783f" />
        </Static>
        <mesh position={[0, 2.35, 0]} material={paper}>
          <planeGeometry args={[w, h]} />
        </mesh>
      </group>
      <group ref={digs} userData={scenery}>
        {Array.from({ length: 12 }, (_, i) => (
          <group key={i} visible={false}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={pit} renderOrder={1}>
              <circleGeometry args={[DIG * 0.85, 20]} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((j) => (
              <Blob key={j} at={[Math.cos(j * 1.05) * DIG * 0.95, 0, Math.sin(j * 1.05) * DIG * 0.95]} r={0.13} c="#e0b06a" scale={[1.3, 0.5, 1.3]} />
            ))}
          </group>
        ))}
      </group>
      <mesh ref={give} rotation={[-Math.PI / 2, 0, 0]} visible={false} userData={scenery} renderOrder={1}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial color="#3a2418" depthWrite={false} transparent />
      </mesh>
    </>
  );
}

export function Chest() {
  const lid = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = sinceIsland("buried", gameRefs.physTime) - 2.35;
    if (lid.current) lid.current.rotation.x = -0.12 - (t > 0 && t < 4 ? Math.min(1, t * 7) * 1.3 * (1 - clamp(t - 3)) : 0);
  });
  return (
    <group userData={scenery}>
      <Static>
        <Bit at={[0, 0.36, 0]} size={[1.5, 0.7, 0.85]} c="#a5683c" />
        {[-0.62, 0, 0.62].map((x) => (
          <Bit key={x} at={[x, 0.37, 0]} size={[0.12, 0.74, 0.9]} c="#ffcf4a" />
        ))}
        {[[-0.4, 0.1], [0.3, -0.1], [0.05, 0.15], [-0.15, -0.15], [0.5, 0.15]].map(([x, z], i) => (
          <Blob key={i} at={[x, 0.72, z]} r={0.17} c={i === 2 ? "#ff6a8a" : "#ffd84a"} scale={[1, 0.6, 1]} />
        ))}
        {[-1, 1].map((k) => (
          <Rock key={k} at={[k * 1.34, 0.1, -0.1]} r={0.5} c="#a08e86" turn={k} />
        ))}
      </Static>
      <group ref={lid} position={[0, 0.72, -0.42]}>
        <Static>
          <Tube at={[0, 0, 0.42]} r={0.43} h={1.48} rot={[0, 0, Math.PI / 2]} c="#8f5530" n={18} />
          {[-0.62, 0, 0.62].map((x) => (
            <Tube key={x} at={[x, 0, 0.42]} r={0.455} h={0.12} rot={[0, 0, Math.PI / 2]} c="#ffcf4a" n={18} />
          ))}
          <Bit at={[0, -0.02, 0.88]} size={[0.24, 0.26, 0.08]} c="#ffe28a" />
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the ship

/** The hull, from the deck down to the water, drawn in towards the keel. */
function useHull(deck: Vec2[], y: number) {
  return useMemo(() => {
    let mz = 0;
    deck.forEach(([, z]) => (mz += z / deck.length));
    const rings: [number, number, number][] = [[y + 0.02, 1, 0.12], [y - 0.9, 1, 0.3], [y - 2.2, 0.92, 0], [y - 4.4, 0.7, -0.4]];
    const v: number[] = [];
    const uv: number[] = [];
    const ix: number[] = [];
    const n = deck.length;
    rings.forEach(([ry, k, out]) => {
      for (let i = 0; i <= n; i++) {
        const [x, z] = deck[i % n];
        const s = Math.sign(z - mz);
        v.push(x + (i % n > 1 && i % n < 5 ? out * 0.5 : 0), ry, mz + (z - mz) * k + s * out);
        uv.push(x / 5 + (i === n ? 0.001 : 0), ry / 2.4);
      }
    });
    for (let r = 0; r + 1 < rings.length; r++)
      for (let i = 0; i < n; i++) {
        const a = r * (n + 1) + i;
        const b = a + n + 1;
        ix.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [deck, y]);
}

const Barrel = ({ at, lying }: { at: Vec3; lying?: boolean }) => (
  <group position={at} rotation={lying ? [Math.PI / 2, 0, 0.3] : [0, 0, 0]}>
    <Tube at={[0, 0.42, 0]} r={0.36} h={0.84} c="#a5683c" n={14} />
    {[0.14, 0.7].map((y) => (
      <Tube key={y} at={[0, y, 0]} r={0.385} h={0.07} c="#5a6772" n={14} />
    ))}
  </group>
);

/** A stack of crates and barrels lashed down across the deck, with a mast up through it. */
function Cargo({ x, z1, z2, y, i }: { x: number; z1: number; z2: number; y: number; i: number }) {
  const crate = toonMap(plankTexture(), "#ffdca8");
  const l = z2 - z1;
  const n = Math.max(1, Math.floor(l / 1.35));
  return (
    <Static>
      {Array.from({ length: n }, (_, k) => {
        const z = z1 + ((k + 0.5) * l) / n;
        const s = l / n;
        if ((k + i) % 3 === 1)
          return (
            <group key={k}>
              <Barrel at={[x - 0.28, y, z - s * 0.22]} />
              <Barrel at={[x + 0.28, y, z + s * 0.2]} />
            </group>
          );
        return (
          <group key={k}>
            <Bit at={[x, y + 0.55, z]} size={[1.24, 1.1, s * 0.94]} c={crate} />
            {[-1, 1].map((q) => (
              <Bit key={q} at={[x, y + 0.55 + q * 0.47, z]} size={[1.3, 0.13, s * 0.98]} c="#8a5c38" />
            ))}
            {(k * 7 + i) % 4 === 0 && <Bit at={[x + 0.1, y + 1.45, z]} size={[0.8, 0.7, s * 0.6]} rot={[0, 0.3, 0]} c={crate} />}
          </group>
        );
      })}
    </Static>
  );
}

function Mast({ x, z, y, h }: { x: number; z: number; y: number; h: number }) {
  return (
    <Static>
      <Tube at={[x, y + h / 2, z]} r={0.16} r2={0.3} h={h} c="#8a5c38" n={12} />
      {[0.6, 0.88].map((k, i) => (
        <group key={k} position={[x, y + h * k, z]}>
          <Tube at={[0.2, 0, 0]} r={0.11} h={11 - i * 4} rot={[Math.PI / 2, 0, 0]} c="#8a5c38" n={8} />
          {/* The sails, furled: she isn't going anywhere. */}
          {Array.from({ length: 7 - i * 2 }, (_, j, q = 7 - i * 2) => (
            <Blob key={j} at={[0.2, -0.32, ((j + 0.5) / q - 0.5) * (10 - i * 4)]} r={0.42} c={j % 2 ? "#fff3dc" : "#f3e2c2"} scale={[0.85, 0.8, 1.9]} />
          ))}
        </group>
      ))}
      <Tube at={[x, y + h * 0.75, z]} r={0.55} r2={0.42} h={0.6} c="#a5683c" n={14} />
    </Static>
  );
}

export function ShipDeck({ piece }: { piece: ShipDeckPiece }) {
  const showcase = useContext(ShowcaseContext);
  const lamps = useRef<(THREE.Group | null)[]>([]);
  const bell = useRef<THREE.Group>(null);
  const roller = useRef<THREE.Group>(null);
  const hull = useHull(SHIP.deck, piece.y);
  const planks = useMemo(() => {
    const m = toonMap(repeated(plankTexture(), 1, 1), "#d99a68") as THREE.MeshToonMaterial;
    const c = m.clone();
    c.side = THREE.DoubleSide;
    return c;
  }, []);
  const { y } = piece;
  const [hx1, hz1, hx2, hz2] = piece.hold;
  const mid = SHIP.middle[2];
  useFrame(() => {
    const t = gameRefs.physTime;
    // The lamps go first: they swing a moment before the deck does.
    const a = showcase ? 0 : lean(t + 0.55) * 0.55;
    lamps.current.forEach((g) => g && (g.rotation.x = -a));
    const rung = sinceKnock("tolled", t);
    if (bell.current) bell.current.rotation.x = rung < 2.5 ? Math.sin(rung * 15) * 0.7 * Math.exp(-rung * 1.5) : -a * 0.4;
    // A cannonball nobody's tied down, along the foot of the stern rail.
    if (roller.current && !showcase) {
      const s = -Math.cos(((t - 0.7) / ROLL.period) * Math.PI * 2);
      roller.current.position.z = mid + s * 4.6;
      roller.current.children[0].rotation.x = (s * 4.6) / 0.2;
    }
  });
  const x0 = SHIP.deck[0][0];
  const cup = useMemo(() => {
    const c = SHIP.cup;
    return [c[0], c[1], c[2]] as Vec3;
  }, []);
  return (
    <>
      <group userData={scenery}>
        <mesh geometry={hull} material={planks} castShadow receiveShadow />
        <Static>
          {/* Stripes, gunports, and a figurehead. */}
          {[-1, 1].map((k) =>
            [5, 10, 15, 20, 25].map((x) => {
              const z = k > 0 ? piece.deck[3] - 0.95 + (x / 28) * 1.1 : piece.deck[1] + 1 - (x / 28) * 0.95;
              return (
                <group key={`${k}${x}`} position={[x0 + x, y - 1.25, z + k * 0.24]}>
                  <Bit at={[0, 0, 0]} size={[0.95, 0.8, 0.16]} c="#ffcf4a" />
                  <Bit at={[0, 0, k * 0.04]} size={[0.72, 0.58, 0.16]} c="#3a2420" />
                  <Tube at={[0, 0, k * 0.3]} r={0.16} h={0.6} rot={[Math.PI / 2, 0, 0]} c="#3f4650" />
                </group>
              );
            }),
          )}
          <Bit at={[x0 - 0.1, y - 1.6, mid]} size={[0.3, 3.4, 11.4]} c={planks} />
          {[-3.4, 0, 3.4].map((z) => (
            <group key={z} position={[x0 - 0.3, y - 1, mid + z]}>
              <Bit at={[0, 0, 0]} size={[0.12, 1.1, 1.7]} c="#ffcf4a" />
              <Bit at={[-0.05, 0, 0]} size={[0.12, 0.85, 1.4]} c="#7fd0e0" />
            </group>
          ))}
          <Tube at={[piece.deck[2] + 2.4, y + 1.7, mid]} r={0.12} r2={0.3} h={8} rot={[0, 0, -1.15]} c="#8a5c38" />
          <group position={[piece.deck[2] + 0.5, y - 0.5, mid]}>
            <Blob at={[0, 0, 0]} r={0.5} c="#ffd84a" scale={[1, 1.3, 0.8]} />
            <Blob at={[0.35, 0.8, 0]} r={0.35} c="#ffd84a" />
          </group>
          {/* The hold: a dark room with a ladder down to it. */}
          <Bit at={[(hx1 + hx2) / 2, y - 2.3, (hz1 + hz2) / 2]} size={[hx2 - hx1 + 0.3, 0.1, hz2 - hz1 + 0.3]} c="#2c1c1c" />
          <Bit at={[(hx1 + hx2) / 2, y - 1.3, hz1 - 0.05]} size={[hx2 - hx1 + 0.2, 2, 0.1]} c="#4a3026" />
          <Bit at={[(hx1 + hx2) / 2, y - 1.3, hz2 + 0.05]} size={[hx2 - hx1 + 0.2, 2, 0.1]} c="#4a3026" />
          <Bit at={[hx1 - 0.05, y - 1.3, (hz1 + hz2) / 2]} size={[0.1, 2, hz2 - hz1 + 0.2]} c="#402820" />
          <Bit at={[hx2 + 0.05, y - 1.3, (hz1 + hz2) / 2]} size={[0.1, 2, hz2 - hz1 + 0.2]} c="#402820" />
          {[-0.3, 0.3].map((z) => (
            <Bit key={z} at={[hx2 - 0.35, y - 1.1, (hz1 + hz2) / 2 + z]} size={[0.08, 2.4, 0.08]} rot={[0, 0, -0.2]} c="#c98f5c" />
          ))}
          {[0.35, 0.8, 1.25, 1.7].map((d) => (
            <Bit key={d} at={[hx2 - 0.28 - d * 0.1, y - d, (hz1 + hz2) / 2]} size={[0.07, 0.07, 0.6]} c="#c98f5c" />
          ))}
          <Barrel at={[hx1 + 0.9, y - 2.25, hz1 + 0.8]} />
          <Barrel at={[hx1 + 1.8, y - 2.25, hz1 + 1.7]} />
          {([[hx1, hz1, hx2, hz1], [hx1, hz2, hx2, hz2], [hx1, hz1, hx1, hz2], [hx2, hz1, hx2, hz2]] as const).map(([a, b, c, d], i) => (
            <Bit key={i} at={[(a + c) / 2, y + 0.006, (b + d) / 2]} size={[c - a + 0.16, 0.012, d - b + 0.16]} c="#ffcf4a" />
          ))}
          {/* The coil of rope round the cup. */}
          {[0.36, 0.52, 0.68, 0.84, 1].map((r, i) => (
            <mesh key={r} position={[cup[0], cup[1] + 0.008, cup[2]]} rotation={[-Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#e6cf9a" : "#d3b678")}>
              <ringGeometry args={[(r - 0.15) * COIL, r * COIL, 36]} />
            </mesh>
          ))}
          <Tube at={[piece.bell[0], y + 0.6, piece.bell[2] - 0.45]} r={0.07} h={1.2} c="#8a5c38" />
          <Tube at={[piece.bell[0], y + 0.6, piece.bell[2] + 0.45]} r={0.07} h={1.2} c="#8a5c38" />
          <Tube at={[piece.bell[0], y + 1.22, piece.bell[2]]} r={0.07} h={1.05} rot={[Math.PI / 2, 0, 0]} c="#8a5c38" />
        </Static>
        <group ref={bell} position={[piece.bell[0], y + 1.18, piece.bell[2]]}>
          <Static>
            <Tube at={[0, -0.3, 0]} r={0.12} r2={0.3} h={0.46} c="#ffcf4a" n={16} />
            <Blob at={[0, -0.56, 0]} r={0.09} c="#7d5a3a" />
          </Static>
        </group>
        <group ref={roller} position={[x0 + 0.42, y + 0.2, mid]}>
          <Static>
            <Blob at={[0, 0, 0]} r={0.2} c="#3f4650" />
            <Blob at={[0.1, 0.12, 0]} r={0.06} c="#8b97a2" />
          </Static>
        </group>
      </group>
      <group userData={fades}>
        {piece.cargo.map(([x, z1, z2], i) => (
          <Cargo key={x} x={x} z1={z1} z2={z2} y={y} i={i} />
        ))}
      </group>
      <group userData={fades}>
        {piece.cargo.map(([x, z1, z2], i) => (
          <Mast key={x} x={x} z={i === 1 ? z1 + 0.9 : i ? z1 + 3.4 : z2 - 2.4} y={y} h={i === 1 ? 19 : 15.5} />
        ))}
      </group>
      <group userData={fades}>
        {/* Lamps on brackets off the masts. */}
        {piece.cargo.flatMap(([x, z1, z2], i) => {
          const z = i === 1 ? z1 + 0.9 : i ? z1 + 3.4 : z2 - 2.4;
          return [-1.9, 1.9].map((dz, k) => (
            <group key={`${x}${dz}`} ref={(g) => void (lamps.current[i * 2 + k] = g)} position={[x, y + 5, z + dz]}>
              <Static>
                <Tube at={[0, -0.5, 0]} r={0.025} h={1} c="#5a6772" n={5} />
                <Tube at={[0, -1.2, 0]} r={0.19} r2={0.24} h={0.44} c="#ffd873" n={10} />
                <Tube at={[0, -0.95, 0]} r={0.08} r2={0.26} h={0.14} c="#5a6772" n={10} />
                <Tube at={[0, -1.46, 0]} r={0.26} h={0.08} c="#5a6772" n={10} />
              </Static>
            </group>
          ));
        })}
        <Static>
          {piece.cargo.map(([x, z1, z2], i) => (
            <Tube key={x} at={[x, y + 5, i === 1 ? z1 + 0.9 : i ? z1 + 3.4 : z2 - 2.4]} r={0.06} h={4} rot={[Math.PI / 2, 0, 0]} c="#8a5c38" n={7} />
          ))}
          {/* Jolly Roger. */}
          <Bit at={[piece.cargo[1][0] - 1, y + 18.2, piece.cargo[1][1] + 0.9]} size={[1.9, 1.2, 0.05]} c="#26202e" />
          <Blob at={[piece.cargo[1][0] - 1, y + 18.3, piece.cargo[1][1] + 0.9]} r={0.28} c="#fffaf0" scale={[1, 1, 0.35]} />
          <Bit at={[piece.cargo[1][0] - 1, y + 17.95, piece.cargo[1][1] + 0.9]} size={[0.3, 0.2, 0.12]} c="#fffaf0" />
          {/* The reef she's sitting on. */}
          {([[-2, 3, 1.6], [6, 1.2, 1.3], [16, 0.4, 1.9], [30, 0.6, 1.5], [43, 5, 1.7], [42, 14, 1.4], [28, 18.4, 1.8], [12, 17.6, 1.3], [0, 16.8, 1.7]] as const).map(([x, z, r], i) => (
            <group key={i}>
              <Rock at={[x0 - 1 + x, -0.3, piece.deck[1] - 2.2 + z]} r={r} c={i % 2 ? "#7f8b94" : "#6c7780"} turn={i} />
              <Blob at={[x0 - 0.4 + x, 0.35, piece.deck[1] - 1.8 + z]} r={0.35} c={["#ff7f7a", "#ffb05c", "#c98be0"][i % 3]} scale={[1, 0.8, 1]} />
            </group>
          ))}
        </Static>
      </group>
    </>
  );
}

export function CoveProp({ piece }: { piece: IslandPropPiece }) {
  if (piece.item === "jetty") return <Jetty points={piece.points ?? []} />;
  if (piece.item === "chest") return <Chest />;
  return (
    <group userData={piece.mark === "palm" ? fades : scenery}>
      <Static>
        <LandmarkView mark={piece.mark ?? "skull"} />
      </Static>
    </group>
  );
}
