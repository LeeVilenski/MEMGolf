"use client";

// The things the station's got more than one of: cases, plants, benches and shuttles.
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";

export { Bit, Blob, Tube };

/** A suitcase lying on its side. */
export function Case({ at, c, turn = 0, s = 1 }: { at: Vec3; c: string; turn?: number; s?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]} scale={s}>
      <Bit at={[0, 0.35, 0]} size={[1.2, 0.66, 0.8]} c={c} />
      {[-0.36, 0.36].map((x) => (
        <Bit key={x} at={[x, 0.35, 0]} size={[0.1, 0.69, 0.83]} c="#fff3dc" />
      ))}
      <Tube at={[0, 0.35, 0.44]} r={0.04} h={0.36} rot={[0, 0, Math.PI / 2]} c="#3b3550" n={6} />
    </group>
  );
}

/** Something green in a white pot. It's doing well, considering. */
export function Plant({ at, s = 1 }: { at: Vec3; s?: number }) {
  return (
    <group position={at} scale={s}>
      <Tube at={[0, 0.2, 0]} r={0.27} r2={0.2} h={0.4} c="#f4f6fc" n={14} />
      <Blob at={[0, 0.62, 0]} r={0.32} c="#3fae6c" />
      <Blob at={[-0.22, 0.52, 0.1]} r={0.22} c="#58c77f" />
      <Blob at={[0.2, 0.58, -0.08]} r={0.24} c="#2f9459" />
      <Blob at={[0.06, 0.9, 0.05]} r={0.2} c="#58c77f" />
      <Blob at={[0.2, 0.76, 0.2]} r={0.07} c="#ff8fc0" />
      <Blob at={[-0.18, 0.78, 0.18]} r={0.07} c="#ffd23f" />
    </group>
  );
}

/** A row of seats nobody has ever been comfortable in. */
export function Seats({ at, turn = 0, n = 4, c = "#ff8a3d" }: { at: Vec3; turn?: number; n?: number; c?: string }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Bit at={[0, 0.42, 0]} size={[n * 0.95, 0.09, 0.14]} c="#c3ccdf" />
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[(i - (n - 1) / 2) * 0.95, 0, 0]}>
          <Bit at={[0, 0.54, 0.04]} size={[0.8, 0.14, 0.76]} c={c} />
          <Bit at={[0, 0.98, -0.36]} size={[0.8, 0.84, 0.13]} rot={[-0.18, 0, 0]} c={c} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <Bit key={s} at={[s * n * 0.36, 0.2, 0]} size={[0.1, 0.4, 0.6]} c="#c3ccdf" />
      ))}
    </group>
  );
}

/** A shuttle, nose along -z. */
export function Shuttle({ at, turn = 0, s = 1, c = "#ff8a3d" }: { at: Vec3; turn?: number; s?: number; c?: string }) {
  return (
    <group position={at} rotation={[0, turn, 0]} scale={s}>
      <Tube at={[0, 0, 0]} r={1.5} h={7} rot={[Math.PI / 2, 0, 0]} c="#f4f6fc" n={20} />
      <Blob at={[0, 0, -3.5]} r={1.5} c="#f4f6fc" scale={[1, 1, 1.4]} />
      <Blob at={[0, 0.5, -4]} r={0.95} c="#3b4a80" scale={[1.05, 0.8, 1.2]} />
      <Tube at={[0, 0, 1.4]} r={1.55} h={0.7} rot={[Math.PI / 2, 0, 0]} c={c} n={20} />
      <Bit at={[0, -0.4, 1.8]} size={[8, 0.25, 2.4]} c="#dfe5f2" />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Bit at={[k * 4, -0.1, 2.1]} size={[0.3, 1.1, 2.8]} c={c} />
          <Tube at={[k * 0.8, 0, 4]} r={0.55} r2={0.8} h={1.2} rot={[-Math.PI / 2, 0, 0]} c="#5b6690" n={14} />
          {[-1.8, -0.8, 0.2].map((z) => (
            <Blob key={z} at={[k * 1.38, 0.35, z]} r={0.24} c="#ffd98a" />
          ))}
        </group>
      ))}
      <Bit at={[0, 1.9, 2.5]} size={[0.25, 2, 1.7]} rot={[-0.35, 0, 0]} c={c} />
    </group>
  );
}
