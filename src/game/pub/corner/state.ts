// Little bits of game state for the games corner that outlive a single frame.
import type { HoleDef, Vec3 } from "../../holes/types";
import { useGame } from "../../store";
import type { PowerUpId } from "../../powerups";
import type { ReelSymbol } from "../../holes/pubCornerTypes";

/** The bell pays out one of these, in turn. */
const BELL_PRIZES: PowerUpId[] = ["magnet", "ghost", "spring", "lightning"];
let bellCount = 0;

/**
 * Real (not practice) things that have just happened, for the set pieces to
 * show: physics time and what came up. Written by the ball (never by the
 * CPU's practice putts).
 */
export const cornerFx: { slotAt: number; symbol: ReelSymbol | null; bowledAt: number } = { slotAt: -100, symbol: null, bowledAt: -100 };

/** Three bells on the fruit machine: a power-up crate drops out beside the lemons chute. */
export function dropBellCrate(hole: HoleDef) {
  const fm = hole.pieces.find((p) => p.kind === "fruitmachine");
  if (!fm || fm.kind !== "fruitmachine") return;
  const [dx, dz] = fm.lemons.dir;
  const l = Math.hypot(dx, dz) || 1;
  // A little way along the chute's line, off to one side, so the ball doesn't land on it.
  const at: Vec3 = [fm.lemons.at[0] + (dx / l) * 1.6 - (dz / l) * 0.9, fm.lemons.at[1], fm.lemons.at[2] + (dz / l) * 1.6 + (dx / l) * 0.9];
  const kind = BELL_PRIZES[bellCount++ % BELL_PRIZES.length];
  useGame.setState((s) => ({ crates: [...s.crates, { at, kind, available: true, respawnTurn: 0 }] }));
}
