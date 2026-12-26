import { useRef } from "react";
import { useGame } from "../store";

/** Make a noise when `now` changes to something (if this is the hole being played, not just one in view). */
export function useCue(hole: string, sound: (now: number) => void) {
  const was = useRef(-1);
  return (now: number) => {
    if (now === was.current) return;
    const first = was.current < 0;
    was.current = now;
    const g = useGame.getState();
    if (!first && g.hole.id === hole && (g.phase === "ready" || g.phase === "rolling")) sound(now);
  };
}
