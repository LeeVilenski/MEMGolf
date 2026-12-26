"use client";

// The big soft dog that lies about in the Pub (and is wagged, stepped round and
// played over).
import type { Ref } from "react";
import * as THREE from "three";
import { paintedToon, toon } from "../materials";
import { Lump, mix } from "../people/Folk";
import { asStatic } from "../Static";
import { loft, once } from "./loft";

const body = (coat: string) =>
  once(`dog:body:${coat}`, () => {
    const base = new THREE.Color(coat);
    const saddle = new THREE.Color(mix(coat, "#3a2010", 0.38));
    const pale = new THREE.Color(mix(coat, "#fff2dc", 0.55));
    return loft([[0.72, -2.72, 0.02, 0.02], [0.76, -2.6, 0.55, 0.45], [0.84, -2.15, 0.98, 0.8], [0.88, -1.4, 1.1, 0.88], [0.8, -0.5, 0.94, 0.8], [0.86, 0.5, 0.98, 0.86], [0.98, 1.4, 0.98, 0.96], [1.08, 2.05, 0.8, 0.86], [1.12, 2.6, 0.6, 0.64], [1.1, 3, 0.48, 0.5], [1.08, 3.2, 0.02, 0.02]], {
      long: 40,
      round: 20,
      paint: (u, up) => (up < -0.45 || (u > 0.8 && up < 0.05) ? pale : up > 0.35 && u > 0.12 && u < 0.72 ? saddle : base),
    });
  });
const muzzle = () => once("dog:muzzle", () => loft([[0, 0.1, 0.02, 0.02], [-0.02, 0.2, 0.46, 0.42], [-0.1, 0.65, 0.4, 0.34], [-0.13, 1.1, 0.34, 0.27], [-0.12, 1.36, 0.24, 0.19], [-0.11, 1.45, 0.02, 0.02]], { long: 16, round: 14 }));
const ear = () => once("dog:ear", () => loft([[0.1, 0, 0.02, 0.02], [0.04, 0, 0.13, 0.22], [-0.3, 0.02, 0.12, 0.34], [-0.7, 0.04, 0.1, 0.36], [-0.98, 0.04, 0.07, 0.2], [-1.06, 0.04, 0.01, 0.01]], { long: 14, round: 10 }));

/** Its middle at the origin, looking along +z. */
function DogHeadView({ coat, awake }: { coat: string; awake?: boolean }) {
  const dark = mix(coat, "#2a1408", 0.5);
  const pale = mix(coat, "#fff2dc", 0.55);
  return (
    <group>
      <Lump at={[0, 0.08, 0]} s={[0.76, 0.64, 0.78]} c={coat} />
      <mesh geometry={muzzle()} material={toon(pale)} castShadow />
      {/* The white goes on up between his eyes. */}
      <Lump at={[0, 0.42, 0.55]} s={[0.12, 0.1, 0.42]} turn={[0.75, 0, 0]} c={pale} />
      <Lump at={[0, 0.06, 1.38]} s={[0.19, 0.14, 0.14]} c="#1a1010" />
      <Lump at={[0.05, 0.13, 1.46]} s={[0.05, 0.025, 0.03]} c="#8a7a78" />
      {/* Jowls, and his mouth between them. */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <Lump at={[k * 0.21, -0.22, 0.98]} s={[0.2, 0.26, 0.36]} turn={[0.1, k * 0.15, k * 0.1]} c={pale} />
          <group position={[k * 0.62, 0.42, -0.08]} rotation={[0, k * 0.15, k * 0.3]}>
            <mesh geometry={ear()} material={toon(dark)} castShadow />
          </group>
          {/* Brow. */}
          <Lump at={[k * 0.33, 0.44, 0.58]} s={[0.17, 0.09, 0.14]} turn={[0.4, 0, k * -0.25]} c={mix(coat, "#ffe0b0", 0.4)} />
          {awake ? (
            <>
              <Lump at={[k * 0.33, 0.27, 0.66]} s={[0.13, 0.13, 0.09]} c="#fff8ec" />
              <Lump at={[k * 0.325, 0.27, 0.72]} s={[0.095, 0.105, 0.06]} c="#2a1508" />
              <Lump at={[k * 0.325 + 0.035, 0.31, 0.775]} s={0.026} c="#ffffff" />
            </>
          ) : (
            <mesh position={[k * 0.34, 0.3, 0.695]} rotation={[0, k * 0.35, Math.PI]} material={toon("#2a1508")}>
              <torusGeometry args={[0.12, 0.024, 5, 12, Math.PI]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}
export const DogHead = asStatic(DogHeadView, true);

function DogBodyView({ coat, collar }: { coat: string; collar?: string }) {
  const pale = mix(coat, "#fff2dc", 0.55);
  return (
    <group>
      <mesh geometry={body(coat)} material={paintedToon()} castShadow receiveShadow />
      {[-1, 1].map((k) => (
        <group key={k}>
          {/* Forelegs out in front, haunches folded, big feet. */}
          <Lump at={[k * 0.62, 0.3, 2.1]} s={[0.3, 0.29, 1.0]} c={coat} />
          <Lump at={[k * 0.6, 0.22, 3.1]} s={[0.33, 0.23, 0.46]} c={pale} />
          <Lump at={[k * 0.86, 0.72, -1.45]} s={[0.46, 0.72, 0.92]} turn={[-0.2, 0, k * -0.12]} c={coat} />
          <Lump at={[k * 1.08, 0.2, -0.75]} s={[0.29, 0.2, 0.62]} turn={[0, k * 0.2, 0]} c={pale} />
          {[-0.12, 0.12].map((x) => <Lump key={x} at={[k * 0.6 + x, 0.25, 3.5]} s={[0.025, 0.1, 0.06]} c={mix(coat, "#2a1408", 0.5)} />)}
        </group>
      ))}
      {collar && (
        <>
          <mesh position={[0, 1.12, 2.42]} rotation={[-0.12, 0, 0]} scale={[1, 1.04, 1]} material={toon(collar)} castShadow>
            <torusGeometry args={[0.68, 0.09, 8, 22]} />
          </mesh>
          <Lump at={[0, 0.4, 2.62]} s={[0.15, 0.15, 0.06]} c="#e6c040" />
        </>
      )}
    </group>
  );
}
// (Not one shadow for the lot: he lies under tables, and has to be in their shade.)
export const DogBody = asStatic(DogBodyView);

/** Lying down, nose along +z: about 7 long. `head` lifts it (it rests at 0.8 up). */
export function LyingDog({ coat, collar, awake, head }: { coat: string; collar?: string; awake?: boolean; head?: Ref<THREE.Group> }) {
  return (
    <group>
      <DogBody coat={coat} collar={collar} />
      <group ref={head} position={[0, 0.85, 3]}>
        <DogHead coat={coat} awake={awake} />
      </group>
    </group>
  );
}

const trunk = (coat: string) =>
  once(`dog:trunk:${coat}`, () => {
    const base = new THREE.Color(coat);
    const saddle = new THREE.Color(mix(coat, "#3a2010", 0.38));
    const pale = new THREE.Color(mix(coat, "#fff2dc", 0.55));
    return loft([[0.32, -0.33, 0.005, 0.005], [0.32, -0.31, 0.07, 0.07], [0.31, -0.2, 0.105, 0.105], [0.32, -0.04, 0.095, 0.095], [0.3, 0.12, 0.115, 0.13], [0.33, 0.23, 0.09, 0.11], [0.4, 0.29, 0.066, 0.075], [0.45, 0.31, 0.01, 0.01]], { long: 26, round: 14, paint: (u, up) => (up < -0.5 || (u > 0.68 && up < 0.2) ? pale : up > 0.3 && u > 0.12 && u < 0.6 ? saddle : base) });
  });
const leg = (hind: boolean) =>
  once(`dog:leg:${hind}`, () => loft(hind ? [[0.09, 0.01, 0.01, 0.01], [0.06, 0.01, 0.05, 0.085], [-0.03, 0.02, 0.043, 0.065], [-0.11, -0.02, 0.028, 0.035], [-0.15, -0.035, 0.024, 0.027], [-0.22, -0.01, 0.023, 0.025], [-0.24, 0, 0.01, 0.01]] : [[0.06, 0, 0.01, 0.01], [0.03, 0, 0.04, 0.06], [-0.06, 0, 0.032, 0.038], [-0.16, 0, 0.024, 0.026], [-0.22, 0, 0.024, 0.026], [-0.24, 0, 0.01, 0.01]], { long: 14, round: 9 }));
const wag = () => once("dog:wag", () => loft([[-0.02, 0.03, 0.01, 0.01], [0, 0, 0.028, 0.028], [0.07, -0.07, 0.025, 0.025], [0.17, -0.1, 0.02, 0.02], [0.23, -0.08, 0.004, 0.004]], { long: 14, round: 8 }));
const StillLeg = asStatic(({ coat, hind }: { coat: string; hind: boolean }) => (
  <group>
    <mesh geometry={leg(hind)} material={toon(coat)} castShadow />
    <Lump at={[0, -0.222, 0.018]} s={[0.033, 0.022, 0.048]} c={mix(coat, "#fff2dc", 0.55)} />
  </group>
));

const DogTrunk = asStatic(({ coat, collar }: { coat: string; collar: string }) => (
  <group>
    <mesh geometry={trunk(coat)} material={paintedToon()} castShadow />
    <mesh position={[0, 0.385, 0.275]} rotation={[-0.75, 0, 0]} material={toon(collar)}>
      <torusGeometry args={[0.076, 0.014, 6, 18]} />
    </mesh>
    <Lump at={[0, 0.315, 0.345]} s={[0.018, 0.018, 0.008]} c="#e6c040" />
    <group position={[0, 0.48, 0.34]} scale={0.165}>
      <DogHead coat={coat} awake />
    </group>
  </group>
), true);

/** Up and about, facing +z: 0.6 to the top of his head. The refs are his joints (forelegs, then hind). */
export function DogOnFeet({ coat, collar, legs, tail }: { coat: string; collar: string; legs: (i: number, g: THREE.Group | null) => void; tail?: Ref<THREE.Group> }) {
  return (
    <group>
      <DogTrunk coat={coat} collar={collar} />
      {[[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.2], [0.07, -0.2]].map(([x, z], i) => (
        <group key={i} position={[x, 0.24, z]} ref={(g) => legs(i, g)}>
          <StillLeg coat={coat} hind={i > 1} />
        </group>
      ))}
      <group ref={tail} position={[0, 0.37, -0.3]}>
        <mesh geometry={wag()} material={toon(coat)} castShadow />
      </group>
    </group>
  );
}
