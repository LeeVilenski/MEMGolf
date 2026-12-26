"use client";

// Everybody who works here, and everybody who's come. (What they're made of: ../people.)
import type { Vec3 } from "../holes/types";
import { Person, type PersonLook } from "../people/Person";

export { Person, type PersonLook };

export function Stood({ at, turn = 0, scale = 1, ...look }: { at: Vec3; turn?: number; scale?: number } & PersonLook) {
  return (
    <group position={at} rotation={[0, turn, 0]} scale={scale}>
      <Person {...look} />
    </group>
  );
}
