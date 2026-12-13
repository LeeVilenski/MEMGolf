import { create } from "zustand";
import type { HoleDef, Vec3 } from "./holes/types";
import { wildWest01 } from "./holes/wildWest01";

export type Phase = "ready" | "aiming" | "swinging" | "rolling" | "sunk";

interface GameState {
  hole: HoleDef;
  phase: Phase;
  strokes: number;
  /** 0..1 while aiming, for the power meter. */
  power: number;
  /** Where the ball last came to rest (for out-of-bounds resets). */
  lastRest: Vec3;
  overview: boolean;
  /** Short-lived message, e.g. "Out of bounds +1". `id` changes to retrigger. */
  toast: { id: number; text: string } | null;
  /** Bumped to force the ball back to the tee. */
  resetId: number;
  /** Cup "suck" multiplier for the current player (1 = normal). Power-ups can raise it. */
  cupPull: number;

  setPhase: (p: Phase) => void;
  setPower: (p: number) => void;
  addStroke: (n?: number) => void;
  setLastRest: (v: Vec3) => void;
  showToast: (text: string) => void;
  toggleOverview: () => void;
  restartHole: () => void;
}

let toastCounter = 0;

export const useGame = create<GameState>((set) => ({
  hole: wildWest01,
  phase: "ready",
  strokes: 0,
  power: 0,
  lastRest: wildWest01.tee,
  overview: false,
  toast: null,
  resetId: 0,
  cupPull: 1,

  setPhase: (phase) => set({ phase }),
  setPower: (power) => set({ power }),
  addStroke: (n = 1) => set((s) => ({ strokes: s.strokes + n })),
  setLastRest: (lastRest) => set({ lastRest }),
  showToast: (text) => set({ toast: { id: ++toastCounter, text } }),
  toggleOverview: () => set((s) => ({ overview: !s.overview })),
  restartHole: () =>
    set((s) => ({
      phase: "ready",
      strokes: 0,
      power: 0,
      lastRest: s.hole.tee,
      toast: null,
      overview: false,
      resetId: s.resetId + 1,
    })),
}));

export function scoreName(strokes: number, par: number): string {
  if (strokes === 1) return "HOLE IN ONE!";
  const diff = strokes - par;
  if (diff <= -3) return "Albatross!";
  if (diff === -2) return "Eagle!";
  if (diff === -1) return "Birdie!";
  if (diff === 0) return "Par";
  if (diff === 1) return "Bogey";
  if (diff === 2) return "Double Bogey";
  return `+${diff}`;
}
