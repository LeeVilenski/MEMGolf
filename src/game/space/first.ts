import { useGame } from "../store";

/** Is whoever's up on their first putt? (The airlock and the baggage hatch are only open for that.) */
export function firstPutt() {
  const s = useGame.getState();
  const n = s.balls[s.current]?.strokes ?? 0;
  return s.phase === "rolling" ? n <= 1 : n < 1;
}
