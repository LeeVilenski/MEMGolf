"use client";

// The aftermath of a saloon brawl (Hole 15): upturned tables, kicked-over
// chairs, smashed bottles, a lost hat and a dealt-out hand of cards. Purely
// visual: an upturned table that's in play gets a hidden wall for its top.
import { useMemo } from "react";
import * as THREE from "three";
import { PALETTE, toon } from "./materials";

type V3 = [number, number, number];
interface PropProps {
  at: V3;
  rotation?: number;
  scale?: number;
}

/** Stable pseudo-random numbers per prop. */
function seeded(at: V3) {
  let s = Math.floor(Math.abs(at[0] * 7919 + at[2] * 104729)) % 2147483647 || 3;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * A round card table knocked on its side: the top stands on its edge across
 * local x (0.9 wide, facing ±z), the pedestal and feet sticking out behind it.
 */
export function UpturnedTable({ at, rotation = 0, scale = 1 }: PropProps) {
  const top = toon("#7a4421");
  const edge = toon(PALETTE.woodDark);
  const felt = toon("#2f6b3a");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <group position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {/* the top, on its edge (its playing face towards -z) */}
        <mesh material={top} castShadow>
          <cylinderGeometry args={[0.45, 0.45, 0.06, 20]} />
        </mesh>
        <mesh position={[0, -0.032, 0]} material={felt}>
          <cylinderGeometry args={[0.38, 0.38, 0.005, 20]} />
        </mesh>
        <mesh material={edge}>
          <torusGeometry args={[0.45, 0.025, 5, 24]} />
        </mesh>
        {/* pedestal sticking out behind */}
        <mesh position={[0, 0.3, 0]} material={edge} castShadow>
          <cylinderGeometry args={[0.05, 0.07, 0.55, 8]} />
        </mesh>
        {/* three splayed feet */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos((i * 2 * Math.PI) / 3) * 0.12, 0.58, Math.sin((i * 2 * Math.PI) / 3) * 0.12]} rotation={[0, -(i * 2 * Math.PI) / 3, 0.5]} material={edge}>
            <boxGeometry args={[0.32, 0.04, 0.06]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A ladder-back chair lying on its back (or side, by `rotation`), one leg snapped. */
export function ToppledChair({ at, rotation = 0, scale = 1 }: PropProps) {
  const wood = toon("#8a5228");
  const dark = toon(PALETTE.woodDark);
  const rnd = useMemo(() => seeded(at), [at]);
  const roll = rnd() > 0.5 ? Math.PI / 2 : 0.0;
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <group position={[0, roll ? 0.2 : 0.03, 0]} rotation={[roll ? 0 : -Math.PI / 2, 0, roll]}>
        {/* seat */}
        <mesh position={[0, 0.22, 0]} material={wood} castShadow>
          <boxGeometry args={[0.36, 0.04, 0.36]} />
        </mesh>
        {/* legs (one broken short) */}
        {[
          [-0.15, -0.15, 0.22],
          [0.15, -0.15, 0.22],
          [-0.15, 0.15, 0.22],
          [0.15, 0.15, 0.1],
        ].map(([x, z, h], i) => (
          <mesh key={i} position={[x, 0.2 - h / 2, z]} material={dark}>
            <boxGeometry args={[0.04, h, 0.04]} />
          </mesh>
        ))}
        {/* ladder back */}
        {[-0.15, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.45, -0.16]} material={dark}>
            <boxGeometry args={[0.04, 0.46, 0.04]} />
          </mesh>
        ))}
        {[0.36, 0.5, 0.64].map((y) => (
          <mesh key={y} position={[0, y, -0.16]} material={wood}>
            <boxGeometry args={[0.3, 0.05, 0.025]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Bits of a smashed chair: a seat and some splintered legs and rails. */
export function BrokenChair({ at, rotation = 0, scale = 1 }: PropProps) {
  const wood = toon("#8a5228");
  const dark = toon(PALETTE.woodDark);
  const rnd = useMemo(() => seeded(at), [at]);
  const bits = useMemo(() => Array.from({ length: 6 }, () => ({ x: (rnd() - 0.5) * 0.7, z: (rnd() - 0.5) * 0.7, r: rnd() * 6, l: 0.12 + rnd() * 0.18 })), [rnd]);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.02, 0]} rotation={[0, 0.4, 0.08]} material={wood} castShadow>
        <boxGeometry args={[0.36, 0.04, 0.32]} />
      </mesh>
      {bits.map((b, i) => (
        <mesh key={i} position={[b.x, 0.02, b.z]} rotation={[0, b.r, Math.PI / 2]} material={i % 2 ? wood : dark}>
          <cylinderGeometry args={[0.018, 0.022, b.l, 5]} />
        </mesh>
      ))}
    </group>
  );
}

const GLASS = ["#3f7a3a", "#7a4a1c", "#2f5f6b", "#5a7f2a"];

/** Broken bottles: a couple lying whole, a smashed neck, a spray of glass and a spilt puddle. */
export function BrokenBottles({ at, rotation = 0, scale = 1 }: PropProps) {
  const rnd = useMemo(() => seeded(at), [at]);
  const glass = useMemo(
    () => GLASS.map((c) => new THREE.MeshToonMaterial({ color: c, transparent: true, opacity: 0.85 })),
    [],
  );
  const label = toon("#efe0b8");
  const spill = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5a2e10", transparent: true, opacity: 0.45, depthWrite: false }), []);
  const { whole, shards } = useMemo(() => {
    const whole = Array.from({ length: 2 }, () => ({ x: (rnd() - 0.5) * 0.6, z: (rnd() - 0.5) * 0.6, r: rnd() * 6, c: Math.floor(rnd() * 4) }));
    const shards = Array.from({ length: 14 }, () => ({ x: (rnd() - 0.5) * 0.8, z: (rnd() - 0.5) * 0.8, r: rnd() * 6, s: 0.03 + rnd() * 0.05, c: Math.floor(rnd() * 4) }));
    return { whole, shards };
  }, [rnd]);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0.05, 0.004, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 0.8, 1]} material={spill}>
        <circleGeometry args={[0.28, 14]} />
      </mesh>
      {whole.map((b, i) => (
        <group key={i} position={[b.x, 0.045, b.z]} rotation={[0, b.r, Math.PI / 2]}>
          <mesh material={glass[b.c]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.2, 8]} />
          </mesh>
          <mesh position={[0, 0.14, 0]} material={glass[b.c]}>
            <cylinderGeometry args={[0.016, 0.04, 0.09, 8]} />
          </mesh>
          <mesh material={label}>
            <cylinderGeometry args={[0.047, 0.047, 0.07, 8]} />
          </mesh>
        </group>
      ))}
      {/* a smashed bottle: the base standing, its jagged top gone */}
      <mesh position={[-0.12, 0.05, 0.18]} material={glass[0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.1, 8, 1, true]} />
      </mesh>
      <mesh position={[-0.12, 0.11, 0.18]} rotation={[0.2, 0, 0.3]} material={glass[0]}>
        <coneGeometry args={[0.045, 0.06, 5, 1, true]} />
      </mesh>
      {shards.map((s, i) => (
        <mesh key={i} position={[s.x, 0.008, s.z]} rotation={[-Math.PI / 2, 0, s.r]} material={glass[s.c]}>
          <circleGeometry args={[s.s, 3]} />
        </mesh>
      ))}
    </group>
  );
}

/** A cowboy hat dropped in the fight. */
export function LostHat({ at, rotation = 0, scale = 1 }: PropProps) {
  const felt = toon("#5b3a22");
  return (
    <group position={at} rotation={[0.25, rotation, 0.15]} scale={scale}>
      <mesh position={[0, 0.02, 0]} scale={[1.25, 1, 1]} material={felt} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.02, 16]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[1.15, 1, 1]} material={felt} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.16, 12]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} scale={[1.15, 1, 1]} material={toon("#2b1a0e")}>
        <cylinderGeometry args={[0.123, 0.123, 0.03, 12]} />
      </mesh>
    </group>
  );
}

/** A poker hand and some chips scattered across the floor. */
export function Cards({ at, rotation = 0, scale = 1 }: PropProps) {
  const rnd = useMemo(() => seeded(at), [at]);
  const white = toon("#f6f1e4");
  const red = toon("#c0392b");
  const back = toon("#2f4f8f");
  const chipCols = useMemo(() => ["#c0392b", "#f6f1e4", "#2f4f8f", "#2a2a2a"].map((c) => toon(c)), []);
  const cards = useMemo(() => Array.from({ length: 7 }, () => ({ x: (rnd() - 0.5) * 0.9, z: (rnd() - 0.5) * 0.9, r: rnd() * 6, up: rnd() > 0.4 })), [rnd]);
  const chips = useMemo(() => Array.from({ length: 9 }, () => ({ x: (rnd() - 0.5) * 0.8, z: (rnd() - 0.5) * 0.8, c: Math.floor(rnd() * 4) })), [rnd]);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {cards.map((c, i) => (
        <group key={i} position={[c.x, 0.005 + i * 0.001, c.z]} rotation={[0, c.r, 0]}>
          <mesh material={c.up ? white : back}>
            <boxGeometry args={[0.1, 0.004, 0.14]} />
          </mesh>
          {c.up && (
            <mesh position={[0, 0.003, 0]} material={red}>
              <boxGeometry args={[0.03, 0.002, 0.03]} />
            </mesh>
          )}
        </group>
      ))}
      {chips.map((c, i) => (
        <mesh key={i} position={[c.x, 0.008, c.z]} material={chipCols[c.c]}>
          <cylinderGeometry args={[0.035, 0.035, 0.014, 10]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Shelves of bottles behind the bar, against a wall (local +z faces the room),
 * with a cracked mirror above. `scale` stretches it along the wall.
 */
export function BackBar({ at, rotation = 0, scale = 1 }: PropProps) {
  const len = 4 * scale;
  const wood = toon(PALETTE.woodDark);
  const mirror = toon("#9fb8c4");
  const rnd = useMemo(() => seeded(at), [at]);
  const glass = useMemo(() => GLASS.map((c) => toon(c)), []);
  const bottles = useMemo(
    () =>
      [0.55, 1.05].flatMap((y) =>
        Array.from({ length: Math.round(len / 0.22) }, (_, i) => ({ x: -len / 2 + 0.15 + i * 0.22 + (rnd() - 0.5) * 0.05, y, c: Math.floor(rnd() * 4), h: 0.16 + rnd() * 0.1, gone: rnd() < 0.3 })),
      ),
    [len, rnd],
  );
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.8, -0.05]} material={wood} castShadow>
        <boxGeometry args={[len, 1.6, 0.06]} />
      </mesh>
      {[0.5, 1.0].map((y) => (
        <mesh key={y} position={[0, y, 0.08]} material={wood} castShadow>
          <boxGeometry args={[len, 0.04, 0.26]} />
        </mesh>
      ))}
      {bottles
        .filter((b) => !b.gone)
        .map((b, i) => (
          <group key={i} position={[b.x, b.y + 0.02, 0.08]}>
            <mesh position={[0, b.h / 2, 0]} material={glass[b.c]}>
              <cylinderGeometry args={[0.04, 0.04, b.h, 7]} />
            </mesh>
            <mesh position={[0, b.h + 0.04, 0]} material={glass[b.c]}>
              <cylinderGeometry args={[0.014, 0.035, 0.08, 6]} />
            </mesh>
          </group>
        ))}
      {/* the mirror, cracked from a flying bottle */}
      <mesh position={[0, 1.95, -0.01]} material={wood}>
        <boxGeometry args={[Math.min(len * 0.6, 2.4) + 0.12, 0.82, 0.04]} />
      </mesh>
      <mesh position={[0, 1.95, 0.015]} material={mirror}>
        <boxGeometry args={[Math.min(len * 0.6, 2.4), 0.7, 0.01]} />
      </mesh>
      {[0.3, 1.2, 2.3, 3.5, 4.6].map((a, i) => (
        <mesh key={i} position={[0.35 + Math.cos(a) * 0.12, 2.05 + Math.sin(a) * 0.1, 0.022]} rotation={[0, 0, a]} material={toon("#e8f2f6")}>
          <boxGeometry args={[0.3, 0.012, 0.004]} />
        </mesh>
      ))}
    </group>
  );
}
