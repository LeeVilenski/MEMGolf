// What's just been hit, so that it can show it: a cactus shudders, a
// headstone rocks (and complains). For show: nothing here affects play.
import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import type { Group } from "three";
import { gameRefs } from "./refs";

/** By its place in the hole's pieces: when (physics time) and how hard. */
const struck = new Map<number, { at: number; force: number }>();

export const strike = (piece: number, speed: number) => {
  if (piece >= 0 && speed > 1.2) struck.set(piece, { at: gameRefs.physTime, force: Math.min(1, speed / 12) });
};
export const forgetStrikes = () => struck.clear();

const SHAKE = 0.9;

/** Rock this about its foot when piece `i` is hit. `give`: how bendy it is (radians). `onHit`: once for each hit. */
export function useWobble(ref: RefObject<Group | null>, i: number | undefined, give: number, onHit?: (force: number) => void) {
  useFrame(() => {
    const g = ref.current;
    if (!g || i === undefined) return;
    const s = struck.get(i);
    const t = s ? gameRefs.physTime - s.at : SHAKE;
    if (s && g.userData.heard !== s.at) {
      g.userData.heard = s.at;
      if (t < SHAKE) onHit?.(s.force);
    }
    const swing = s && t < SHAKE ? give * s.force * Math.sin(t * 26) * (1 - t / SHAKE) ** 2 : 0;
    g.rotation.x = swing;
    g.rotation.z = swing * 0.7;
  });
}
