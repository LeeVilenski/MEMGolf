"use client";

// Every horse in the game, in pieces: trunk, neck and head, legs and tail, each
// hanging from its own joint so that whoever's horse it is can graze it, gallop
// it or have it kick. About 1.55 to the back and 2.2 to the ears, hooves at
// z = 0.52 and -0.52, facing +z.
import * as THREE from "three";
import { toon } from "../materials";
import { Lump, mix } from "../people/Folk";
import { asStatic } from "../Static";
import { loft, once } from "./loft";

const trunk = () =>
  once("horse:trunk", () =>
    loft([[1.24, -0.86, 0.01, 0.01], [1.26, -0.82, 0.14, 0.17], [1.29, -0.66, 0.25, 0.28], [1.29, -0.44, 0.275, 0.3], [1.24, -0.12, 0.265, 0.27], [1.2, 0.18, 0.275, 0.31], [1.2, 0.42, 0.26, 0.33], [1.26, 0.6, 0.2, 0.28], [1.32, 0.72, 0.11, 0.16], [1.34, 0.76, 0.01, 0.01]], { long: 20, round: 14 }),
  );
const neck = () => once("horse:neck", () => loft([[-0.3, -0.06, 0.02, 0.02], [-0.2, -0.05, 0.17, 0.27], [0.05, -0.02, 0.145, 0.25], [0.35, 0, 0.105, 0.185], [0.62, 0.01, 0.088, 0.145], [0.82, 0.03, 0.085, 0.12], [0.94, 0.05, 0.05, 0.07], [0.97, 0.06, 0.01, 0.01]], { long: 12, round: 10 }));
/** From the poll down to the lips (it hangs from the poll, along +z, the face upwards). */
const skull = () => once("horse:skull", () => loft([[0.02, -0.15, 0.01, 0.01], [0.02, -0.12, 0.075, 0.09], [0, 0, 0.115, 0.15], [-0.015, 0.12, 0.112, 0.155], [0, 0.26, 0.08, 0.105], [0.005, 0.4, 0.068, 0.08], [-0.005, 0.5, 0.078, 0.085], [-0.015, 0.57, 0.06, 0.065], [-0.02, 0.6, 0.01, 0.01]], { long: 16, round: 12 }));
const foreleg = () => once("horse:fore", () => loft([[0.2, -0.02, 0.02, 0.02], [0.12, -0.02, 0.1, 0.17], [-0.12, 0, 0.082, 0.115], [-0.32, 0, 0.056, 0.068], [-0.4, 0.008, 0.058, 0.066], [-0.48, 0, 0.044, 0.05], [-0.72, -0.004, 0.039, 0.045], [-0.82, 0, 0.05, 0.057], [-0.9, 0.02, 0.05, 0.056], [-0.93, 0.025, 0.02, 0.02]], { long: 15, round: 8 }));
const hindleg = () => once("horse:hind", () => loft([[0.26, 0.02, 0.02, 0.02], [0.17, 0.02, 0.115, 0.22], [-0.05, 0.03, 0.1, 0.17], [-0.24, -0.02, 0.065, 0.09], [-0.36, -0.075, 0.056, 0.072], [-0.46, -0.075, 0.047, 0.056], [-0.7, -0.03, 0.041, 0.047], [-0.82, -0.01, 0.051, 0.058], [-0.9, 0.012, 0.05, 0.056], [-0.93, 0.02, 0.02, 0.02]], { long: 16, round: 8 }));
const tailHair = () => once("horse:tail", () => loft([[0.03, 0.03, 0.02, 0.02], [0.02, -0.05, 0.05, 0.05], [-0.12, -0.14, 0.075, 0.08], [-0.4, -0.19, 0.095, 0.1], [-0.68, -0.17, 0.07, 0.075], [-0.86, -0.13, 0.01, 0.01]], { long: 12, round: 8 }));

export interface HorseLook {
  /** Plain colour of the legs, and of the rest if `coat` is left out. */
  colour: string;
  coat?: THREE.Material;
  mane?: string;
  /** White legs behind. */
  socks?: boolean;
  /** A white stripe down the face. */
  blaze?: boolean;
}

export function HorseTrunk({ colour, coat }: HorseLook) {
  return <mesh geometry={trunk()} material={coat ?? toon(colour)} castShadow />;
}

/** Hangs from (0, 1.4, 0.62): lean it forward about x by half a radian or so. `bridle`: its colour. */
export function HorseNeck({ colour, coat, mane = "#2b1a0e", blaze, bridle, ears = 0 }: HorseLook & { bridle?: string; ears?: number }) {
  const hide = coat ?? toon(colour);
  const dark = mix(colour, "#1b120a", 0.55);
  return (
    <group>
      <mesh geometry={neck()} material={hide} castShadow />
      {/* The mane: locks down the crest, falling to one side. */}
      {Array.from({ length: 8 }, (_, i) => {
        const u = i / 7;
        return <Lump key={i} at={[0.045 + (i % 2) * 0.015, 0.92 - u * 0.86, -0.09 - u * 0.13]} s={[0.055, 0.12, 0.085]} turn={[-0.5, 0, 0.3]} c={mane} />;
      })}
      <group position={[0, 0.84, 0.08]} rotation={[0.62, 0, 0]}>
        <mesh geometry={skull()} material={hide} castShadow />
        {/* Dark about the muzzle. */}
        <Lump at={[0, -0.012, 0.52]} s={[0.083, 0.088, 0.09]} c={dark} />
        {blaze && <Lump at={[0, 0.085, 0.26]} s={[0.032, 0.03, 0.2]} turn={[0.17, 0, 0]} c="#efe6d6" />}
        {bridle && (
          <>
            <mesh position={[0, 0, 0.37]} scale={[0.95, 1.12, 1]} material={toon(bridle)}>
              <torusGeometry args={[0.078, 0.014, 6, 18]} />
            </mesh>
            <mesh position={[0, -0.005, -0.02]} rotation={[-0.25, 0, 0]} scale={[0.92, 1.18, 1]} material={toon(bridle)}>
              <torusGeometry args={[0.128, 0.013, 6, 20]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.1, -0.05, 0.18]} rotation={[Math.PI / 2, 0, s * 0.12]} material={toon(bridle)}>
                <cylinderGeometry args={[0.011, 0.011, 0.38, 5]} />
              </mesh>
            ))}
          </>
        )}
        <Lump at={[0, 0.115, -0.02]} s={[0.05, 0.035, 0.13]} turn={[0.35, 0, 0]} c={mane} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <group position={[s * 0.07, 0.1, -0.11]} rotation={[-0.35 - ears, s * 0.3, s * -0.22]}>
              <mesh position={[0, 0.08, 0]} scale={[1, 1, 0.65]} material={hide} castShadow>
                <coneGeometry args={[0.045, 0.19, 9]} />
              </mesh>
              <mesh position={[0, 0.07, 0.018]} scale={[0.6, 0.8, 0.5]} material={toon(dark)}>
                <coneGeometry args={[0.045, 0.17, 8]} />
              </mesh>
            </group>
            {/* A heavy lid over a big dark eye. */}
            <Lump at={[s * 0.1, 0.062, 0.08]} s={[0.026, 0.036, 0.042]} c="#17100b" />
            <Lump at={[s * 0.12, 0.078, 0.092]} s={0.009} c="#ffffff" />
            <Lump at={[s * 0.094, 0.09, 0.075]} s={[0.032, 0.022, 0.052]} c={mix(colour, "#1b120a", 0.2)} />
            <Lump at={[s * 0.055, 0.022, 0.575]} s={[0.018, 0.022, 0.018]} c="#17100b" />
          </group>
        ))}
      </group>
    </group>
  );
}

/** Hangs from the hip or the shoulder, 1 up. */
export function HorseLeg({ colour, socks, hind }: HorseLook & { hind?: boolean }) {
  const low = hind && socks ? "#efe6d6" : null;
  return (
    <group>
      <mesh geometry={hind ? hindleg() : foreleg()} material={toon(colour)} castShadow />
      {low && (
        <mesh position={[0, -0.78, -0.012]} material={toon(low)}>
          <cylinderGeometry args={[0.052, 0.062, 0.24, 10]} />
        </mesh>
      )}
      <mesh position={[0, -0.945, 0.03]} scale={[1, 1, 1.15]} material={toon("#2f241c")} castShadow>
        <cylinderGeometry args={[0.056, 0.08, 0.11, 12]} />
      </mesh>
    </group>
  );
}

/** Hangs from the dock: (0, 1.42, -0.8). */
export function HorseTail({ mane = "#2b1a0e" }: { mane?: string }) {
  return <mesh geometry={tailHair()} material={toon(mane)} castShadow />;
}

export const HORSE_LEGS: [number, number][] = [[-0.16, 0.5], [0.16, 0.5], [-0.17, -0.52], [0.17, -0.52]];

type Still = { colour: string; mane?: string; socks?: boolean; blaze?: boolean; bridle?: string; plume?: string; lean?: number };
/** A whole horse stood still. */
function StillHorseView({ lean = 0.5, bridle, plume, ...look }: Still) {
  return (
    <group>
      <HorseTrunk {...look} />
      <group position={[0, 1.4, 0.62]} rotation={[lean, 0, 0]}>
        <HorseNeck {...look} bridle={bridle} />
        {plume && [0, 1, 2].map((i) => <Lump key={i} at={[0, 1.05 + i * 0.1, -0.04 - i * 0.02]} s={[0.045 + i * 0.012, 0.09, 0.045 + i * 0.012]} c={plume} />)}
      </group>
      {HORSE_LEGS.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 1, z]}>
          <HorseLeg {...look} hind={z < 0} />
        </group>
      ))}
      <group position={[0, 1.42, -0.8]}>
        <HorseTail mane={look.mane} />
      </group>
    </group>
  );
}
export const StillHorse = asStatic(StillHorseView, true);
