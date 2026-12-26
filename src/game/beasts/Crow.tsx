"use client";

// The crows on the fence posts and gateposts.
import type { Ref } from "react";
import { toon } from "../materials";
import { Lump } from "../people/Folk";
import { asStatic } from "../Static";
import { loft, once } from "./loft";

const BLACK = "#1c1a2c";
const SHEEN = "#34325a";
const body = () => once("crow:body", () => loft([[0.13, -0.27, 0.01, 0.01], [0.145, -0.22, 0.055, 0.045], [0.2, -0.08, 0.115, 0.11], [0.26, 0.04, 0.128, 0.135], [0.34, 0.12, 0.1, 0.108], [0.42, 0.145, 0.078, 0.08], [0.47, 0.15, 0.01, 0.01]], { long: 14, round: 10 }));
const beak = () => once("crow:beak", () => loft([[0, 0.05, 0.01, 0.01], [0, 0.07, 0.042, 0.05], [-0.002, 0.14, 0.032, 0.038], [-0.02, 0.22, 0.013, 0.016], [-0.034, 0.25, 0.002, 0.002]], { long: 12, round: 8 }));

/** Perched on the origin, facing +z, about half a unit high: all but its head and (unless `folded`) its wings. */
function CrowBodyView({ folded }: { folded?: boolean }) {
  return (
    <group>
      <mesh geometry={body()} material={toon(BLACK)} castShadow />
      {/* Tail feathers. */}
      {[-0.22, 0, 0.22].map((a) => <Lump key={a} at={[a * 0.22, 0.1, -0.34]} s={[0.032, 0.012, 0.13]} turn={[-0.32, a, 0]} c={a ? BLACK : SHEEN} />)}
      {[-1, 1].map((k) => (
        <group key={k}>
          {folded && (
            <>
              <Lump at={[k * 0.112, 0.25, -0.04]} s={[0.035, 0.1, 0.17]} turn={[-0.6, k * 0.12, 0]} c={SHEEN} />
              <Lump at={[k * 0.07, 0.165, -0.2]} s={[0.025, 0.045, 0.16]} turn={[-0.4, k * -0.2, 0]} c={BLACK} />
            </>
          )}
          <mesh position={[k * 0.05, 0.06, 0.01]} material={toon("#5c5470")}>
            <cylinderGeometry args={[0.01, 0.011, 0.13, 5]} />
          </mesh>
          {[-0.5, 0, 0.5].map((a) => <Lump key={a} at={[k * 0.05 + Math.sin(a) * 0.03, 0.006, 0.01 + Math.cos(a) * 0.035]} s={[0.008, 0.007, 0.035]} turn={[0, a, 0]} c="#5c5470" />)}
        </group>
      ))}
    </group>
  );
}
export const CrowBody = asStatic(CrowBodyView, true);

/** Its middle at the origin; it goes at (0, 0.47, 0.15). */
function CrowHeadView() {
  return (
    <group>
      <Lump at={[0, 0, 0]} s={[0.1, 0.095, 0.115]} c={BLACK} />
      <mesh geometry={beak()} material={toon("#6b6478")} castShadow />
      <Lump at={[0, 0.03, 0.07]} s={[0.05, 0.035, 0.06]} c={SHEEN} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Lump at={[k * 0.078, 0.028, 0.06]} s={[0.022, 0.026, 0.026]} c="#ffd23f" />
          <Lump at={[k * 0.094, 0.028, 0.068]} s={[0.01, 0.014, 0.014]} c="#0d0b14" />
        </group>
      ))}
    </group>
  );
}
export const CrowHead = asStatic(CrowHeadView, true);

/** One wing out: it hinges at the origin and reaches along x (`side` 1 or -1), with fingers at the tip. */
function CrowWingView({ side }: { side: number }) {
  return (
    <group>
      <Lump at={[side * 0.12, 0, -0.02]} s={[0.16, 0.014, 0.1]} c={SHEEN} />
      {[0, 1, 2, 3].map((i) => <Lump key={i} at={[side * (0.33 - i * 0.045), 0, -0.02 - i * 0.045]} s={[0.12, 0.009, 0.026]} turn={[0, side * (0.1 + i * 0.32), 0]} c={BLACK} />)}
    </group>
  );
}
export const CrowWing = asStatic(CrowWingView, true);

/** Sat still but for its head. */
export function PerchedCrow({ head }: { head?: Ref<import("three").Group> }) {
  return (
    <group>
      <CrowBody folded />
      <group ref={head} position={[0, 0.47, 0.15]}>
        <CrowHead />
      </group>
    </group>
  );
}
