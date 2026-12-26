"use client";

// Somebody standing about, head to toe, made from the parts in Folk.tsx: the
// theatre's staff and players, the Wild West's townsfolk, coachmen.
import type { Ref } from "react";
import * as THREE from "three";
import { toon } from "../materials";
import { FarOff, Hand, Head, Lump, Shoe, Torso, mix, type Clothes, type Face, type HairStyle } from "./Folk";

export interface PersonLook extends Pick<Clothes, "belly" | "apron" | "over"> {
  coat: string;
  legs?: string;
  skin?: string;
  hair?: string;
  hat?: "top" | "pillbox" | "cap" | "bowler" | "bun" | "stetson" | "helmet";
  hatColour?: string;
  /** A long dress instead of trousers. */
  dress?: boolean;
  /** Dress shirt and bow tie. */
  tie?: boolean;
  /** Both arms held out in front (carrying, pushing). */
  reach?: number;
  /** Whiskers, glasses, a haircut and so on. (Left out, they're dealt by the colours, so a crowd isn't all the same man.) */
  face?: Partial<Pick<Face, "style" | "beard" | "moustache" | "glasses" | "mood">>;
  /** Draw no arms: whoever uses this has their own. */
  armless?: boolean | "right";
  /** Something to swing the right arm by (the caller's: it mustn't be inside a <Static>). */
  armRef?: Ref<THREE.Group>;
  /** Built from fewer triangles, which is plenty at the size people are on most holes. Say false for somebody seen close to. */
  far?: boolean;
}

/** The same number every time for the same words. */
const deal = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const MEN: Partial<Face>[] = [{ style: "short" }, { style: "parted", moustache: true }, { style: "quiff" }, { style: "short", beard: true }, { style: "parted" }, { style: "curly" }, { style: "parted", glasses: true }];

/** Where the shoulders are. */
export const SHOULDER = { x: 0.185, y: 1.13 };

/** One arm, hanging from the shoulder at the origin, hand 0.53 down. */
export function PersonArm({ coat, skin, side }: { coat: string; skin: string; side: number }) {
  return (
    <group userData={{ oneShadow: true }}>
      <mesh position={[0, -0.12, 0]} material={toon(coat)} castShadow>
        <capsuleGeometry args={[0.062, 0.22, 2, 8]} />
      </mesh>
      <group position={[0, -0.25, 0]} rotation={[-0.14, 0, 0]}>
        <mesh position={[0, -0.11, 0]} material={toon(coat)} castShadow>
          <cylinderGeometry args={[0.057, 0.05, 0.22, 9]} />
        </mesh>
        <mesh position={[0, -0.215, 0]} material={toon(mix(coat, "#ffffff", 0.55))}>
          <cylinderGeometry args={[0.052, 0.052, 0.03, 9]} />
        </mesh>
        <group position={[0, -0.275, 0]} rotation={[Math.PI, Math.PI, 0]} scale={0.056}>
          <Hand skin={skin} side={side} />
        </group>
      </group>
    </group>
  );
}

/** About 1.65 high, standing at the origin, facing +z. */
export function Person({ coat, legs = "#23213a", skin = "#f0b48c", hair = "#4a2c20", hat, hatColour, dress, tie, reach = 0, face, belly, apron, over, armless, armRef, far = true }: PersonLook) {
  const n = deal(coat + hair + (hat ?? "") + skin);
  const dealt: Partial<Face> = dress ? { style: (hat === "bun" ? "bun" : "bob") as HairStyle } : MEN[n % MEN.length];
  const wears = hat === "cap" ? { cap: hatColour ?? "#6b5a4a" } : hat && hat !== "bun" ? { hat, hatColour: hatColour ?? (hat === "pillbox" ? "#c9243c" : undefined) } : {};
  const fat = belly ?? (dress ? 0 : [0.1, 0.5, 0.25, 0.8][(n >> 3) % 4]);
  return (
    <FarOff value={far}>
      <group userData={{ oneShadow: true }}>
        {dress ? (
          <>
            <mesh position={[0, 0.38, 0]} scale={[1, 1, 0.88]} material={toon(coat)} castShadow>
              <cylinderGeometry args={[0.135, 0.33, 0.7, 14]} />
            </mesh>
            {/* A hem. */}
            <mesh position={[0, 0.045, 0]} scale={[1, 1, 0.88]} material={toon(mix(coat, "#ffffff", 0.3))} castShadow>
              <cylinderGeometry args={[0.328, 0.34, 0.06, 14]} />
            </mesh>
            {[-1, 1].map((s) => <group key={s} position={[s * 0.09, 0, 0.2]}><Shoe l={0.18} c="#1b1826" /></group>)}
          </>
        ) : (
          <>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.088, 0, 0]}>
                <mesh position={[0, 0.39, 0]} material={toon(legs)} castShadow>
                  <cylinderGeometry args={[0.088, 0.066, 0.68, 9]} />
                </mesh>
                <Shoe l={0.22} c="#1b1826" />
              </group>
            ))}
            <Lump at={[0, 0.72, 0]} s={[0.165, 0.1, 0.12]} c={legs} />
          </>
        )}
        <group position={[0, 0.69, 0]}>
          <Torso w={dress ? 0.172 : 0.195} h={0.57} shirt={coat} over={over ?? (tie ? "#fff6ea" : undefined)} apron={apron} belly={fat} waist={dress} />
        </group>
        {tie && [-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.034, 1.2, 0.105]} rotation={[0, 0, s * 1.57]} material={toon("#1b1826")}>
            <coneGeometry args={[0.032, 0.066, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 1.25, 0]} material={toon(skin)}>
          <cylinderGeometry args={[0.056, 0.06, 0.1, 9]} />
        </mesh>
        {armless !== true && [-1, 1].filter((s) => !armless || s < 0).map((s) => (
          <group key={s} ref={s > 0 ? armRef : undefined} position={[s * SHOULDER.x, SHOULDER.y, 0]} rotation={[-1.35 * reach, 0, s * (0.16 - 0.12 * reach)]}>
            <PersonArm coat={coat} skin={skin} side={-s} />
          </group>
        ))}
        <group position={[0, 1.425, 0.015]} scale={0.18}>
          <Head skin={skin} hair={hair} {...dealt} {...face} {...wears} />
        </group>
      </group>
    </FarOff>
  );
}

/** Sat down, on a seat at the origin, facing +z, with both hands out in front (driving, say). Their feet are 0.42 down. */
export function Sitting({ coat, legs = "#23213a", skin = "#f0b48c", hair = "#4a2c20", hat, hatColour, over, face }: Pick<PersonLook, "coat" | "legs" | "skin" | "hair" | "hatColour" | "over" | "face"> & { hat?: Face["hat"] }) {
  return (
    <FarOff value>
    <group userData={{ oneShadow: true }}>
      <Lump at={[0, 0.06, 0]} s={[0.17, 0.11, 0.14]} c={legs} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.09, 0, 0]}>
          <mesh position={[0, 0.07, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={toon(legs)} castShadow>
            <capsuleGeometry args={[0.078, 0.26, 3, 9]} />
          </mesh>
          <mesh position={[0, -0.14, 0.31]} material={toon(legs)} castShadow>
            <cylinderGeometry args={[0.072, 0.058, 0.44, 9]} />
          </mesh>
          <group position={[0, -0.42, 0.31]}><Shoe l={0.2} c="#1b1826" /></group>
          <group position={[s * 0.095, 0.46, 0]} rotation={[-1.05, 0, s * -0.12]}><PersonArm coat={coat} skin={skin} side={-s} /></group>
        </group>
      ))}
      <Torso w={0.195} h={0.57} shirt={coat} over={over} belly={0.4} />
      <mesh position={[0, 0.57, 0]} material={toon(skin)}>
        <cylinderGeometry args={[0.056, 0.06, 0.1, 9]} />
      </mesh>
      <group position={[0, 0.745, 0.015]} scale={0.18}>
        <Head skin={skin} hair={hair} {...face} hat={hat} hatColour={hatColour} />
      </group>
    </group>
    </FarOff>
  );
}
