"use client";

// What's in the corners and across the lanes on the last nine, and the gates and the messes.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { GatePiece, SpacePropPiece, SpillPiece } from "../holes/spaceTypes";
import type { Vec3 } from "../holes/types";
import { puddle } from "./RingPieces";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { repeated } from "../textures";
import { AMBER, GREEN, RED, ease, glow } from "./bits";
import { gateOpen } from "./clock";
import { spaceLive } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { hazardTexture, panelTexture, unlit } from "./textures";
import { Visitor } from "./VisitorPieces";

const Boulder = ({ at, r, c = "#a59db8", turn = 0 }: { at: Vec3; r: number; c?: string; turn?: number }) => (
  <mesh position={at} rotation={[turn * 0.7, turn, turn * 0.3]} material={toon(c)} castShadow receiveShadow>
    <dodecahedronGeometry args={[r, 0]} />
  </mesh>
);
export { Boulder };

/** What's standing on a bank: `on` says where, as fractions of its two legs from the corner. */
export function BankTop({ look, on }: { look: SpacePropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  const up = (x: number, z: number, y: number): Vec3 => [on(x, z)[0], on(x, z)[1] + y, on(x, z)[2]];
  if (look === "rocks")
    return (
      <>
        <Boulder at={up(0.17, 0.17, 0.45)} r={0.85} turn={1} />
        <Boulder at={up(0.42, 0.13, 0.3)} r={0.5} c="#bdb6cd" turn={2} />
        <Boulder at={up(0.13, 0.43, 0.32)} r={0.55} c="#8f87a4" turn={3} />
        <Boulder at={up(0.33, 0.32, 0.18)} r={0.32} c="#c9c3d6" turn={4} />
        <Boulder at={up(0.62, 0.1, 0.14)} r={0.26} turn={5} />
      </>
    );
  if (look === "aliens")
    return (
      <>
        <group position={on(0.18, 0.2)} rotation={[0, -2.36, 0]}>
          <Visitor />
        </group>
        <group position={on(0.46, 0.14)} rotation={[0, -2.1, 0]}>
          <Visitor c="#ff9ad0" s={0.72} />
        </group>
        <group position={on(0.13, 0.48)} rotation={[0, -2.6, 0]}>
          <Visitor c="#8fb4ff" s={0.8} />
        </group>
      </>
    );
  return (
    <>
      {/* A desk full of lights, and nobody at it. */}
      <group position={on(0.24, 0.24)} rotation={[0, -2.36, 0]}>
        <Bit at={[0, 0.4, 0]} size={[2, 0.8, 0.7]} c="#dfe5f2" />
        <Bit at={[0, 0.88, -0.1]} size={[2, 0.1, 0.75]} rot={[0.4, 0, 0]} c="#2a3260" />
        {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((x, i) => (
          <Blob key={x} at={[x, 0.95, i % 2 ? -0.02 : -0.2]} r={0.075} c={["#ff4d4d", "#ffd23f", "#4dff9a", "#6ec8ff"][i % 4]} />
        ))}
        <Bit at={[0, 1.4, -0.42]} size={[1.5, 0.8, 0.08]} c="#17204a" />
        <Bit at={[-0.3, 1.5, -0.37]} size={[0.6, 0.06, 0.02]} c="#4dff9a" />
        <Bit at={[0.1, 1.36, -0.37]} size={[0.9, 0.06, 0.02]} c="#6ec8ff" />
        <Bit at={[-0.15, 1.22, -0.37]} size={[0.7, 0.06, 0.02]} c="#ffd23f" />
      </group>
      <Tube at={up(0.12, 0.6, 0.12)} r={0.12} h={0.24} c="#ffffff" n={12} />
    </>
  );
}

/** A padded rail. */
export function Buffer({ piece }: { piece: SpacePropPiece }) {
  const l = piece.size ?? 2;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <Bit at={[0, 0.27, 0]} size={[0.22, 0.4, l]} c="#ff8a3d" />
        <Bit at={[0, 0.5, 0]} size={[0.3, 0.08, l]} c="#eef2fb" />
        {Array(Math.max(2, Math.round(l / 1.2))).fill(0).map((_, i, a) => (
          <Bit key={i} at={[0, 0.27, ((i + 0.5) / a.length - 0.5) * l]} size={[0.24, 0.42, 0.08]} c="#fff3dc" />
        ))}
      </Static>
    </group>
  );
}

/** Whatever's across a lane, `size` long. */
export function Across({ piece }: { piece: SpacePropPiece }) {
  const l = (piece.size ?? 2) + 0.5;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        {piece.item === "boulders" && Array(Math.round(l / 0.42)).fill(0).map((_, i, a) => (
          <Boulder key={i} at={[(i % 2) * 0.08 - 0.04, 0.22 + (i % 3) * 0.05, ((i + 0.5) / a.length - 0.5) * (l - 0.2)]} r={0.31 + (i % 3) * 0.03} c={["#a59db8", "#bdb6cd", "#8f87a4"][i % 3]} turn={i} />
        ))}
        {piece.item === "probe" && (
          <>
            <Tube at={[0, 0.3, 0]} r={0.28} h={l} rot={[Math.PI / 2, 0, 0]} c="#b6a2f2" n={16} />
            {[-0.42, -0.14, 0.14, 0.42].map((u, i) => (
              <Tube key={u} at={[0, 0.3, u * l]} r={0.3} h={0.14} rot={[Math.PI / 2, 0, 0]} c={i % 2 ? "#ff5ea8" : "#4dff9a"} n={16} />
            ))}
            {[-0.3, 0, 0.3].map((u) => (
              <group key={u}>
                <Tube at={[0, 0.78, u * l]} r={0.03} h={0.5} c="#eef2fb" n={6} />
                <Blob at={[0, 1.06, u * l]} r={0.11} c="#ffd23f" />
              </group>
            ))}
          </>
        )}
        {piece.item === "console" && (
          <>
            <Bit at={[0, 0.36, 0]} size={[0.5, 0.72, l]} c="#dfe5f2" />
            <Bit at={[0, 0.76, 0]} size={[0.56, 0.08, l + 0.06]} c="#2a3260" />
            {Array(Math.round(l / 0.3)).fill(0).map((_, i, a) => (
              <Blob key={i} at={[i % 2 ? 0.12 : -0.12, 0.81, ((i + 0.5) / a.length - 0.5) * l]} r={0.06} c={["#ff4d4d", "#ffd23f", "#4dff9a", "#6ec8ff"][i % 4]} />
            ))}
          </>
        )}
      </Static>
    </group>
  );
}

const SIGNS = { gantry: "STAND CLEAR", cattle: "MOO", fan: "AIR DUCT" };
export function FarGate({ piece }: { piece: GatePiece & { look: NonNullable<GatePiece["look"]> } }) {
  const leaf = useRef<THREE.Group>(null);
  const lamp = useMemo(() => glow(RED), []);
  const [dx, dz] = [piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]];
  const w = Math.hypot(dx, dz);
  const spin = useRef(0);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const open = gateOpen(piece, t);
    const s = (((t - (piece.phase ?? 0)) % piece.period) + piece.period) % piece.period;
    const g = leaf.current;
    if (g) {
      if (piece.look === "gantry") g.rotation.z = ease(g.rotation.z, open ? 1.35 : 0, dt, 8);
      else if (piece.look === "cattle") g.rotation.y = ease(g.rotation.y, open ? 1.45 : 0, dt, 8);
      else {
        // (Slows right down, with a gap at the bottom, when it's letting things by.)
        spin.current = ease(spin.current, open ? 0 : 13, dt, 6);
        g.rotation.z = open ? ease(g.rotation.z % (Math.PI / 2), Math.PI / 4, dt, 10) : g.rotation.z + spin.current * dt;
      }
    }
    lamp.color.set(open ? (piece.open - s < 0.7 && Math.floor(t * 8) % 2 ? AMBER : GREEN) : RED);
  });
  return (
    <group position={[(piece.from[0] + piece.to[0]) / 2, 0, (piece.from[1] + piece.to[1]) / 2]} rotation={[0, Math.atan2(-dz, dx), 0]}>
      <Static>
        {[-1, 1].map((s) => (
          <Tube key={s} at={[s * (w / 2 + 0.06), 0.8, 0]} r={0.12} h={1.6} c={piece.look === "cattle" ? "#b6a2f2" : "#eef2fb"} n={12} />
        ))}
        {piece.look === "fan" && (
          <mesh position={[0, 0.98, 0]} material={toon("#c3ccdf")}>
            <torusGeometry args={[w / 2, 0.09, 8, 36]} />
          </mesh>
        )}
      </Static>
      {piece.look === "gantry" && (
        <group ref={leaf} position={[-w / 2, 0.42, 0]}>
          <Bit at={[w / 2, 0, 0]} size={[w, 0.22, 0.14]} c={toonMap(repeated(hazardTexture(), 2, 0.3))} />
          <Bit at={[w / 2, -0.24, 0]} size={[w, 0.08, 0.08]} c="#eef2fb" />
        </group>
      )}
      {piece.look === "cattle" && (
        <group ref={leaf} position={[-w / 2, 0, 0]}>
          {[0.18, 0.44, 0.7].map((y) => (
            <Bit key={y} at={[w / 2, y, 0]} size={[w, 0.1, 0.07]} c="#ff5ea8" />
          ))}
          <Bit at={[w / 2, 0.44, 0]} size={[w * 1.02, 0.09, 0.06]} rot={[0, 0, 0.26]} c="#ffd23f" />
        </group>
      )}
      {piece.look === "fan" && (
        <group position={[0, 0.98, 0]}>
          <group ref={leaf}>
            {[0, 1, 2, 3].map((i) => (
              <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
                <Bit at={[w * 0.24, 0, 0]} size={[w * 0.46, 0.36, 0.05]} rot={[0.5, 0, 0]} c="#ff8a3d" />
              </group>
            ))}
            <Tube at={[0, 0, 0]} r={0.17} h={0.2} rot={[Math.PI / 2, 0, 0]} c="#5b6690" n={14} />
          </group>
        </group>
      )}
      <mesh position={[w / 2 + 0.06, 1.74, 0]} material={lamp}>
        <sphereGeometry args={[0.14, 14, 10]} />
      </mesh>
      {piece.look !== "fan" && [0, Math.PI].map((r) => (
        <mesh key={r} rotation={[0, r, 0]} position={[-w / 2 - 0.06, 1.42, Math.cos(r) * 0.14]} material={unlit(panelTexture(`gate-${piece.look}`, 256, 72, [{ text: SIGNS[piece.look], size: 38 }]))}>
          <planeGeometry args={[0.95, 0.27]} />
        </mesh>
      ))}
    </group>
  );
}

const MESS = { dust: ["#8f87a4", 0.9], goo: ["#58d638", 0.88], oil: ["#1b1626", 0.92] } as const;
export function FarSpill({ piece }: { piece: SpillPiece & { what: NonNullable<SpillPiece["what"]> } }) {
  const g = useRef<THREE.Group>(null);
  const [x1, z1, x2, z2] = piece.over;
  const m = useMemo(() => {
    const [color, opacity] = MESS[piece.what];
    return new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
  }, [piece.what]);
  const blobs = useMemo(
    () => Array.from({ length: 22 }, (_, i) => [x1 + 0.7 + ((i * 0.618) % 1) * (x2 - x1 - 1.4), z1 + 0.7 + ((i * 0.381 + 0.2) % 1) * (z2 - z1 - 1.4), 0.4 + ((i * 0.27) % 1) * 0.35] as const).map(([x, z, r], i) => ({ x, z, shape: puddle(piece.land, x, z, r, i) })),
    [x1, z1, x2, z2, piece.land],
  );
  useFrame(() => {
    if (g.current) g.current.visible = spaceLive.jinxed;
  });
  return (
    <group ref={g} visible={false}>
      {blobs.map(({ x, z, shape }, i) => (
        <mesh key={i} geometry={shape} position={[x, 0.018 + i * 0.0005, z]} material={m} renderOrder={1} raycast={() => null} />
      ))}
    </group>
  );
}
