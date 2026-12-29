"use client";

// The sound of the ball rolling, by what it's rolling on. Works from where the
// balls are, so it's the same for somebody watching online. (And the sand or the
// spray it throws up as it goes.)
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";
import { ballInCart, gameRefs } from "./refs";
import { rollingOn, type Ground } from "./impact";
import { SLOW_MO } from "./constants";
import { roll } from "./sfx";
import { burst } from "./bursts";

export default function RollSound() {
  const wake = useRef(0);
  useEffect(() => () => roll(null, 0), []);
  useFrame((_, dt) => {
    const g = useGame.getState();
    let on: Ground | null = null;
    let fastest = 0;
    let at: { x: number; y: number; z: number } | null = null;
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
        const t = b.translation();
        at = { x: t.x, y: t.y - rt.radius * 0.8, z: t.z };
      }
    // A little every so often along the way, not so much a frame.
    wake.current = Math.min(0.5, wake.current + fastest * dt);
    if (at && wake.current > 0.35 && fastest > 1.4 && (on === "grit" || on === "wet")) {
      wake.current = 0;
      burst(on === "wet" ? "water" : "sand", at, 3, Math.min(0.8, fastest / 14));
    }
    roll(on, g.slowMo ? fastest * SLOW_MO : fastest);
  });
  return null;
}
