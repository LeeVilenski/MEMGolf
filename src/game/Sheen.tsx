"use client";

// The light on a flat bit of water (water.ts), laid just over whatever it's painted with.
import { useEffect, useMemo } from "react";
import { waterMaterial, type WaterLook } from "./water";

export { waterMaterial };

export function Sheen({ w, d, r, at = [0, 0, 0], y = 0, shine = 0.4, scale = 0.8, flow }: { w?: number; d?: number; /** Round, this big. */ r?: number; at?: [number, number, number]; y?: number } & Pick<WaterLook, "shine" | "scale" | "flow">) {
  const [fx, fz] = flow ?? [0, 0];
  const mat = useMemo(() => waterMaterial({ shine, scale, flow: [fx, fz] }), [shine, scale, fx, fz]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh position={[at[0], at[1] + y, at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={1} raycast={() => null} userData={{ noCam: true, noFade: true }}>
      {r ? <circleGeometry args={[r, 40]} /> : <planeGeometry args={[w ?? 1, d ?? 1]} />}
    </mesh>
  );
}
