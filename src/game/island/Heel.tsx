"use client";

import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { SHIP } from "../holes/island/cove";
import { gameRefs } from "../refs";
import { ROLL, lean } from "./clock";

/**
 * Everything that isn't the ship, on the hole that's played aboard her. It's
 * the world that rolls and not the deck, which looks just the same from where
 * you're standing and keeps the deck flat for the ball.
 */
export function Heel({ on, children }: { on: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const y = SHIP.y - 2;
  const z = SHIP.middle[2];
  useFrame(() => {
    if (!g.current) return;
    const a = on ? -lean(gameRefs.physTime) * ROLL.lean : 0;
    // About the ship's own middle line.
    g.current.rotation.x = a;
    g.current.position.set(0, y - (y * Math.cos(a) - z * Math.sin(a)), z - (y * Math.sin(a) + z * Math.cos(a)));
  });
  return <group ref={g}>{children}</group>;
}
