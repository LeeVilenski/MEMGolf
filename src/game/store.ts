import { create } from "zustand";
import type { HoleDef, Vec3 } from "./holes/types";
import { WILD_WEST } from "./holes/wildWest";
import { HAUNTED_MANSION } from "./holes/hauntedMansion";

export type Phase = "ready" | "aiming" | "swinging" | "rolling" | "sunk";

interface GameState {
  course: HoleDef[];
  holeIndex: number;
  hole: HoleDef;
  /** Strokes per hole for the round (null = not played yet). */
  scores: (number | null)[];
  phase: Phase;
  strokes: number;
  /** 0..1 while aiming, for the power meter. */
  power: number;
  /** Where the ball last came to rest (for out-of-bounds resets). */
  lastRest: Vec3;
  overview: boolean;
  showScorecard: boolean;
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
  setScorecard: (open: boolean) => void;
  restartHole: () => void;
  /** Move on to the next hole (or show the final card after the last). */
  nextHole: () => void;
  goToHole: (index: number) => void;
  restartCourse: () => void;
  selectCourse: (course: HoleDef[]) => void;
}

let toastCounter = 0;

function freshHole(course: HoleDef[], index: number, resetId: number) {
  const hole = course[index];
  return {
    holeIndex: index,
    hole,
    phase: "ready" as Phase,
    strokes: 0,
    power: 0,
    lastRest: hole.tee,
    toast: null,
    overview: false,
    resetId: resetId + 1,
  };
}

export const useGame = create<GameState>((set) => ({
  course: WILD_WEST,
  scores: WILD_WEST.map(() => null),
  ...freshHole(WILD_WEST, 0, 0),
  showScorecard: false,
  cupPull: 1,

  setPhase: (phase) =>
    set((s) => {
      if (phase === "sunk" && s.phase !== "sunk") {
        const scores = s.scores.slice();
        scores[s.holeIndex] = s.strokes;
        return { phase, scores };
      }
      return { phase };
    }),
  setPower: (power) => set({ power }),
  addStroke: (n = 1) => set((s) => ({ strokes: s.strokes + n })),
  setLastRest: (lastRest) => set({ lastRest }),
  showToast: (text) => set({ toast: { id: ++toastCounter, text } }),
  toggleOverview: () => set((s) => ({ overview: !s.overview })),
  setScorecard: (showScorecard) => set({ showScorecard }),
  restartHole: () => set((s) => freshHole(s.course, s.holeIndex, s.resetId)),
  nextHole: () =>
    set((s) => {
      const next = s.holeIndex + 1;
      if (next >= s.course.length) return { showScorecard: true };
      return { ...freshHole(s.course, next, s.resetId), showScorecard: false };
    }),
  goToHole: (index) =>
    set((s) => ({
      ...freshHole(s.course, Math.max(0, Math.min(s.course.length - 1, index)), s.resetId),
      showScorecard: false,
    })),
  restartCourse: () =>
    set((s) => ({ ...freshHole(s.course, 0, s.resetId), scores: s.course.map(() => null), showScorecard: false })),
  selectCourse: (course) =>
    set((s) => ({ ...freshHole(course, 0, s.resetId), course, scores: course.map(() => null), showScorecard: false })),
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
