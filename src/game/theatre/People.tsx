"use client";

// Everybody who works here, and everybody who's come. Built from a few round shapes, like the rest of the town.
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";

export interface PersonLook {
  coat: string;
  legs?: string;
  skin?: string;
  hair?: string;
  hat?: "top" | "pillbox" | "cap" | "bowler" | "bun";
  hatColour?: string;
  /** A long dress instead of trousers. */
  dress?: boolean;
  /** Dress shirt and bow tie. */
  tie?: boolean;
  /** Both arms held out in front (carrying, pushing). */
  reach?: number;
}

/** About 1.65 high, standing at the origin, facing +z. */
export function Person({ coat, legs = "#23213a", skin = "#f0b48c", hair = "#4a2c20", hat, hatColour, dress, tie, reach = 0 }: PersonLook) {
  return (
    <group>
      {dress ? (
        <Tube at={[0, 0.4, 0]} r={0.15} r2={0.36} h={0.8} c={coat} n={14} />
      ) : (
        [-1, 1].map((s) => (
          <group key={s}>
            <Tube at={[s * 0.09, 0.36, 0]} r={0.075} r2={0.06} h={0.68} c={legs} n={8} />
            <Blob at={[s * 0.09, 0.05, 0.05]} r={0.08} c="#1b1826" scale={[0.9, 0.6, 1.5]} />
          </group>
        ))
      )}
      <Tube at={[0, 0.92, 0]} r={0.17} r2={dress ? 0.14 : 0.19} h={0.48} c={coat} n={12} />
      <Blob at={[0, 1.15, 0]} r={0.18} c={coat} scale={[1.1, 0.5, 0.85]} />
      {tie && <Blob at={[0, 1.0, 0.13]} r={0.1} c="#fff6ea" scale={[0.7, 1.6, 0.5]} />}
      {tie && <Bit at={[0, 1.15, 0.17]} size={[0.12, 0.05, 0.04]} c="#1b1826" />}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.21, 1.12, 0]} rotation={[-1.35 * reach, 0, s * (0.14 - 0.1 * reach)]}>
          <Tube at={[0, -0.25, 0]} r={0.055} r2={0.045} h={0.5} c={coat} n={8} />
          <Blob at={[0, -0.53, 0]} r={0.06} c={skin} />
        </group>
      ))}
      <Blob at={[0, 1.42, 0]} r={0.17} c={skin} scale={[0.95, 1.05, 0.95]} />
      <Blob at={[0, 1.48, -0.045]} r={0.17} c={hair} scale={[1.02, 0.95, 0.95]} />
      {[-1, 1].map((s) => <Blob key={s} at={[s * 0.06, 1.42, 0.152]} r={0.022} c="#1b1826" />)}
      <Blob at={[0, 1.38, 0.17]} r={0.028} c={skin} />
      {hat === "top" && (
        <>
          <Tube at={[0, 1.58, 0]} r={0.23} h={0.03} c={hatColour ?? "#1b1826"} n={16} />
          <Tube at={[0, 1.74, 0]} r={0.155} r2={0.14} h={0.32} c={hatColour ?? "#1b1826"} n={16} />
          <Tube at={[0, 1.62, 0]} r={0.15} h={0.05} c="#8e1a32" n={16} />
        </>
      )}
      {hat === "bowler" && (
        <>
          <Tube at={[0, 1.57, 0]} r={0.22} h={0.03} c={hatColour ?? "#2b2333"} n={16} />
          <Blob at={[0, 1.6, 0]} r={0.155} c={hatColour ?? "#2b2333"} />
        </>
      )}
      {hat === "pillbox" && (
        <>
          <Tube at={[0, 1.6, 0]} r={0.12} h={0.11} c={hatColour ?? "#c9243c"} n={14} />
          <Tube at={[0, 1.56, 0]} r={0.125} h={0.03} c="#f2c34e" n={14} />
        </>
      )}
      {hat === "cap" && (
        <>
          <Blob at={[0, 1.57, 0]} r={0.18} c={hatColour ?? "#6b5a4a"} scale={[1.1, 0.45, 1.1]} />
          <Bit at={[0, 1.54, 0.18]} size={[0.2, 0.025, 0.12]} c={hatColour ?? "#6b5a4a"} />
        </>
      )}
      {hat === "bun" && <Blob at={[0, 1.65, -0.06]} r={0.09} c={hair} />}
    </group>
  );
}

export function Stood({ at, turn = 0, scale = 1, ...look }: { at: Vec3; turn?: number; scale?: number } & PersonLook) {
  return (
    <group position={at} rotation={[0, turn, 0]} scale={scale}>
      <Person {...look} />
    </group>
  );
}
