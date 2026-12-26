"use client";

// Every cat: one on its feet, in pieces that can be walked, and one curled up.
import type { ReactNode, Ref } from "react";
import * as THREE from "three";
import { paintedToon, toon } from "../materials";
import { Lump, mix } from "../people/Folk";
import { asStatic, Static } from "../Static";
import { loft, once } from "./loft";

/** The colour of the stripes. (A black cat hasn't any.) */
const striped = (fur: string) => (new THREE.Color(fur).getHSL({ h: 0, s: 0, l: 0 }).l < 0.12 ? fur : mix(fur, "#5a2408", 0.6));
/** Tabby: bars over the back that fade out down the sides, on a paler belly. */
function tabby(fur: string, bars: number) {
  const base = new THREE.Color(fur);
  const dark = new THREE.Color(striped(fur));
  const pale = new THREE.Color(mix(fur, "#fff4e0", 0.65));
  return (along: number, up: number) => {
    if (up < -0.55) return pale;
    return bars && up > -0.2 && Math.sin(along * Math.PI * 2 * bars) > 0.35 ? dark : base;
  };
}
const body = (fur: string) => once(`cat:body:${fur}`, () => loft([[0.98, -1.14, 0.01, 0.01], [1, -1.08, 0.18, 0.2], [0.99, -0.85, 0.32, 0.36], [0.96, -0.45, 0.32, 0.34], [0.96, 0, 0.3, 0.31], [0.97, 0.4, 0.31, 0.34], [1.01, 0.75, 0.28, 0.35], [1.1, 1, 0.21, 0.27], [1.22, 1.2, 0.17, 0.2], [1.3, 1.32, 0.02, 0.02]], { long: 60, round: 16, paint: tabby(fur, 8) }));
const foreleg = () => once("cat:fore", () => loft([[0.12, 0, 0.02, 0.02], [0.05, 0, 0.13, 0.19], [-0.2, 0, 0.11, 0.14], [-0.5, -0.01, 0.085, 0.09], [-0.76, 0.01, 0.08, 0.085], [-0.84, 0.02, 0.03, 0.03]], { long: 14, round: 10 }));
const hindleg = () => once("cat:hind", () => loft([[0.2, 0.02, 0.02, 0.02], [0.1, 0.02, 0.16, 0.3], [-0.14, 0.05, 0.14, 0.24], [-0.38, -0.03, 0.09, 0.13], [-0.54, -0.11, 0.075, 0.085], [-0.76, -0.03, 0.075, 0.08], [-0.84, 0, 0.03, 0.03]], { long: 16, round: 10 }));
const tail = (fur: string) => once(`cat:tail:${fur}`, () => loft([[-0.05, 0.08, 0.02, 0.02], [0, 0, 0.1, 0.1], [0.22, -0.22, 0.09, 0.09], [0.62, -0.34, 0.085, 0.085], [0.98, -0.26, 0.085, 0.085], [1.12, -0.04, 0.075, 0.075], [1.06, 0.1, 0.01, 0.01]], { long: 34, round: 9, paint: tabby(fur, 7) }));

/** Its middle at the origin, looking along +z; about 0.45 in radius. */
function CatHeadView({ fur, eyes = "#8fd04a", asleep }: { fur: string; eyes?: string; asleep?: boolean }) {
  const pale = mix(fur, "#fff4e0", 0.7);
  const dark = striped(fur);
  const pink = "#e88a9a";
  return (
    <group>
      <Lump at={[0, 0, 0]} s={[0.45, 0.39, 0.4]} c={fur} />
      <Lump at={[0, -0.24, 0.2]} s={[0.16, 0.1, 0.14]} c={pale} />
      {/* Forehead stripes. */}
      {[-0.11, 0, 0.11].map((x) => <Lump key={x} at={[x, 0.31, 0.24]} s={[0.028, 0.03, 0.12]} turn={[0.85, x * 2, 0]} c={dark} />)}
      <Lump at={[0, -0.04, 0.42]} s={[0.055, 0.038, 0.04]} c={pink} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Lump at={[k * 0.1, -0.13, 0.33]} s={[0.14, 0.11, 0.12]} c={pale} />
          <group position={[k * 0.25, 0.33, 0]} rotation={[-0.1, k * 0.35, k * -0.3]}>
            <mesh position={[0, 0.06, 0]} scale={[1, 1, 0.5]} material={toon(fur)} castShadow>
              <coneGeometry args={[0.16, 0.34, 12]} />
            </mesh>
            <mesh position={[0, 0.04, 0.045]} scale={[0.62, 0.75, 0.35]} material={toon(pink)}>
              <coneGeometry args={[0.16, 0.34, 10]} />
            </mesh>
          </group>
          {asleep ? (
            <mesh position={[k * 0.18, 0.05, 0.365]} rotation={[0, k * 0.4, Math.PI]} material={toon("#17100b")}>
              <torusGeometry args={[0.075, 0.016, 5, 10, Math.PI]} />
            </mesh>
          ) : (
            <>
              <Lump at={[k * 0.18, 0.07, 0.325]} s={[0.1, 0.105, 0.06]} turn={[0, k * 0.4, 0]} c={eyes} />
              <Lump at={[k * 0.183, 0.07, 0.375]} s={[0.03, 0.085, 0.022]} turn={[0, k * 0.4, 0]} c="#101010" />
              <Lump at={[k * 0.183 + 0.028, 0.108, 0.392]} s={0.017} c="#ffffff" />
            </>
          )}
          {[-1, 0, 1].map((w) => (
            <mesh key={w} position={[k * 0.33, -0.12 + w * 0.045, 0.36]} rotation={[0, k * -0.35, Math.PI / 2 + k * w * 0.16]} material={toon("#fff8ec")}>
              <cylinderGeometry args={[0.007, 0.007, 0.36, 3]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
export const CatHead = asStatic(CatHeadView, true);

const CatTrunk = asStatic(({ fur }: { fur: string }) => (
  <group>
    <mesh geometry={body(fur)} material={paintedToon()} castShadow />
    <Lump at={[0, 0.98, 0.98]} s={[0.17, 0.26, 0.17]} c={mix(fur, "#fff4e0", 0.7)} />
  </group>
), true);

export const CAT_LEGS: [number, number][] = [[0.17, 0.72], [-0.17, 0.72], [0.19, -0.78], [-0.19, -0.78]];

/** On its feet, facing +z: about 2.9 nose to rump, 1.9 to the ear tips. The refs are its joints: legs (as CAT_LEGS), tail and head. */
export function CatOnFeet({ fur, eyes, legs, tail: tailRef, head }: { fur: string; eyes?: string; legs?: (i: number, g: THREE.Group | null) => void; tail?: Ref<THREE.Group>; head?: Ref<THREE.Group> }) {
  const pale = mix(fur, "#fff4e0", 0.7);
  return (
    <group>
      <CatTrunk fur={fur} />
      {CAT_LEGS.map(([x, z], i) => (
        <group key={i} position={[x, 0.88, z]} ref={(g) => legs?.(i, g)}>
          <Static>
            <mesh geometry={i < 2 ? foreleg() : hindleg()} material={toon(fur)} castShadow />
            <Lump at={[0, -0.81, 0.05]} s={[0.1, 0.075, 0.15]} c={pale} />
          </Static>
        </group>
      ))}
      <group ref={head} position={[0, 1.46, 1.38]}>
        <CatHead fur={fur} eyes={eyes} />
      </group>
      <group ref={tailRef} position={[0, 1.08, -1.05]}>
        <mesh geometry={tail(fur)} material={paintedToon()} castShadow />
      </group>
    </group>
  );
}

/** Round in a ring, nose to tail: about 1.2 in radius. */
function CurledCatView({ fur, children }: { fur: string; children?: ReactNode }) {
  // (Bent in the y-z plane, then laid flat.)
  const ring = (key: string, r: number, from: number, to: number, fat: (u: number) => number, tall: number, bars: number) =>
    once(`cat:${key}:${fur}`, () => {
      const n = 14;
      const stripe = tabby(fur, bars);
      return loft(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = from + ((to - from) * i) / n;
          const f = Math.max(0.01, fat(i / n));
          return [Math.cos(a) * r, Math.sin(a) * r, f * tall, f];
        }),
        { long: 44, round: 12, paint: (u, _up, side) => stripe(u, -side) },
      ).rotateZ(-Math.PI / 2);
    });
  return (
    <group>
      <group position={[0, 0.42, 0]}>
        <mesh geometry={ring("curl", 0.62, -2.2, 2.2, (u) => 0.56 * Math.sin((u * 0.72 + 0.14) * Math.PI) ** 0.42 * Math.min(1, u * 9, (1 - u) * 9) ** 0.5, 0.95, 9)} material={paintedToon()} castShadow />
      </group>
      <group position={[0, 0.2, 0]}>
        <mesh geometry={ring("wrap", 1.02, -3.0, -0.3, (u) => 0.16 * Math.min(1, u * 8, (1 - u) * 6 + 0.1), 1, 7)} material={paintedToon()} castShadow />
      </group>
      {children}
    </group>
  );
}
function CurledCatAll({ fur }: { fur: string }) {
  return (
    <group>
      <CurledCatView fur={fur} />
      <group position={[-0.62, 0.62, 0.55]} rotation={[0.35, 0.6, 0.15]} scale={1.15}>
        <CatHead fur={fur} asleep />
      </group>
    </group>
  );
}
export const CurledCat = asStatic(CurledCatAll, true);
