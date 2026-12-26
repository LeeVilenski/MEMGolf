"use client";

// The sound of the ball rolling, by what it's rolling on. Works from where the
// balls are, so it's the same for somebody watching online.
import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";
import { ballInCart, gameRefs } from "./refs";
import { rollingOn, type Ground } from "./impact";
import { SLOW_MO } from "./constants";
import { roll } from "./sfx";

export default function RollSound() {
  useEffect(() => () => roll(null, 0), []);
  useFrame(() => {
    const g = useGame.getState();
    let on: Ground | null = null;
    let fastest = 0;
    if (g.phase !== "menu" && !g.replaying)
      // Just the one you'd notice: the fastest that's on the ground.
      for (const [player, rt] of gameRefs.balls) {
        const b = rt.body;
        if (!b?.isEnabled() || !rt.moving || g.balls[player]?.holed) continue;
        // (Being carried, or in the air, isn't rolling. Down a glass or the inside of a table is.)
        if (rt.cannon || rt.haunt || rt.pour || ballInCart(player)) continue;
        const v = b.linvel();
        const speed = Math.hypot(v.x, v.y, v.z);
        if (speed <= fastest) continue;
        const under = rt.tube ? "glass" : rt.chute ? "wood" : rollingOn(g.hole, b.translation(), rt.radius);
        if (!under) continue;
        on = under;
        fastest = speed;
      }
    roll(on, g.slowMo ? fastest * SLOW_MO : fastest);
  });
  return null;
}
