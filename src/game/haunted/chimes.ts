"use client";

// The clock, heard: it winds itself up for a couple of seconds, then strikes.
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Strike } from "../holes/hauntedTypes";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { useGame } from "../store";
import { WHIRR, sinceStrike, untilStrike } from "./clock";

/** Ticks and strikes in time with `strike`, and says `toast` (if there is one) the first time. */
export function useChimes(strike: Strike, toast: string | null, quiet: boolean) {
  const st = useRef({ last: -1, tick: 0, told: false });
  useFrame(() => {
    const now = gameRefs.physTime;
    const s = st.current;
    const since = sinceStrike(strike, now);
    const g = useGame.getState();
    if (!quiet && g.phase !== "menu" && !g.flyover) {
      const left = untilStrike(strike, now);
      const tick = Math.floor(left / 0.25);
      if (since >= strike.on && left < WHIRR && tick !== s.tick) {
        s.tick = tick;
        play("tick", 0.5);
      }
      if (since < strike.on && s.last > since + 1) {
        play("bong");
        if (toast && !s.told) g.showToast(toast, "event");
        s.told = true;
      }
    }
    s.last = since;
  });
}
