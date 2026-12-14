import { create } from "zustand";
import type { HoleDef, Vec3 } from "./holes/types";
import { WILD_WEST } from "./holes/wildWest";
import { DEFAULT_PLAYERS, MAX_STROKES, type Player } from "./players";

/**
 * menu      – setup screen
 * handover  – "pass the phone to X" screen between turns
 * ready     – current player can aim
 * aiming / swinging – current player is taking a shot
 * rolling   – waiting for every ball to settle
 * holeDone  – everyone has finished the hole
 */
export type Phase = "menu" | "handover" | "ready" | "aiming" | "swinging" | "rolling" | "holeDone";

export interface BallState {
  strokes: number;
  /** Ball has been placed on the tee (first turn of the hole). */
  teed: boolean;
  holed: boolean;
  /** Gave up at MAX_STROKES. */
  pickedUp: boolean;
  /** Where it last came to rest (for out-of-bounds resets). */
  lastRest: Vec3;
}

interface GameState {
  course: HoleDef[];
  holeIndex: number;
  hole: HoleDef;
  players: Player[];
  /** Per hole, per player: ball state. */
  balls: BallState[];
  /** scores[player][hole] */
  scores: (number | null)[][];
  /** Tee order this hole (player indices). */
  order: number[];
  current: number;
  phase: Phase;
  /** 0..1 while aiming, for the power meter. */
  power: number;
  overview: boolean;
  showScorecard: boolean;
  /** Short-lived message, e.g. "Out of bounds +1". `id` changes to retrigger. */
  toast: { id: number; text: string } | null;
  /** Bumped on every new hole / restart (camera intro, ball resets). */
  resetId: number;
  /** Bumped on every new turn. */
  turnId: number;
  /** Most recent ball to drop: drives the celebration. */
  lastHoled: { player: number; strokes: number; id: number } | null;
  /** Cup "suck" multiplier per player (1 = normal). Power-ups can raise it. */
  cupPull: number[];

  // ----- actions -----
  startGame: (players: Player[]) => void;
  backToMenu: () => void;
  setPhase: (p: Phase) => void;
  setPower: (p: number) => void;
  showToast: (text: string) => void;
  toggleOverview: () => void;
  setScorecard: (open: boolean) => void;
  /** The current player putts. */
  shotTaken: () => void;
  penalty: (player: number, strokes: number, text: string) => void;
  setRest: (player: number, at: Vec3) => void;
  ballHoled: (player: number) => void;
  /** Every ball has stopped: work out whose turn is next. */
  endTurn: () => void;
  /** Dismiss the handover screen. */
  beginTurn: () => void;
  nextHole: () => void;
  goToHole: (index: number) => void;
  restartHole: () => void;
  restartCourse: () => void;
}

let toastCounter = 0;
let holedCounter = 0;

function freshBalls(hole: HoleDef, n: number): BallState[] {
  return Array.from({ length: n }, () => ({
    strokes: 0,
    teed: false,
    holed: false,
    pickedUp: false,
    lastRest: hole.tee,
  }));
}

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

/** Honours: best score on the previous hole tees off first (ties keep the old order). */
function honours(order: number[], scores: (number | null)[][], prevHole: number) {
  if (prevHole < 0) return order.slice();
  return order
    .map((p, i) => ({ p, i, s: scores[p][prevHole] ?? 99 }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.p);
}

export const useGame = create<GameState>((set, get) => {
  /** State for starting hole `index` with the given tee order. */
  const holeStart = (index: number, order: number[], resetId: number) => {
    const s = get();
    const hole = s.course[index];
    const balls = freshBalls(hole, s.players.length);
    const first = order[0];
    balls[first].teed = true;
    return {
      holeIndex: index,
      hole,
      balls,
      order,
      current: first,
      phase: (s.players.length > 1 ? "handover" : "ready") as Phase,
      power: 0,
      toast: null,
      overview: false,
      showScorecard: false,
      lastHoled: null,
      resetId: resetId + 1,
      turnId: s.turnId + 1,
    };
  };

  return {
    course: WILD_WEST,
    holeIndex: 0,
    hole: WILD_WEST[0],
    players: DEFAULT_PLAYERS.slice(0, 1),
    balls: freshBalls(WILD_WEST[0], 1),
    scores: [WILD_WEST.map(() => null)],
    order: [0],
    current: 0,
    phase: "menu",
    power: 0,
    overview: false,
    showScorecard: false,
    toast: null,
    resetId: 0,
    turnId: 0,
    lastHoled: null,
    cupPull: [1],

    startGame: (players) => {
      set({
        players,
        scores: players.map(() => WILD_WEST.map(() => null)),
        cupPull: players.map(() => 1),
        course: WILD_WEST,
      });
      set(holeStart(0, players.map((_, i) => i), get().resetId));
    },

    backToMenu: () => set({ phase: "menu", showScorecard: false, overview: false }),

    setPhase: (phase) => set({ phase }),
    setPower: (power) => set({ power }),
    showToast: (text) => set({ toast: { id: ++toastCounter, text } }),
    toggleOverview: () => set((s) => ({ overview: !s.overview })),
    setScorecard: (showScorecard) => set({ showScorecard }),

    shotTaken: () =>
      set((s) => {
        const balls = s.balls.slice();
        balls[s.current] = { ...balls[s.current], strokes: balls[s.current].strokes + 1 };
        return { balls, phase: "rolling", power: 0 };
      }),

    penalty: (player, strokes, text) =>
      set((s) => {
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], strokes: balls[player].strokes + strokes };
        return { balls, toast: { id: ++toastCounter, text } };
      }),

    setRest: (player, at) =>
      set((s) => {
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], lastRest: at };
        return { balls };
      }),

    ballHoled: (player) =>
      set((s) => {
        if (s.balls[player].holed) return {};
        const balls = s.balls.slice();
        const strokes = balls[player].strokes;
        balls[player] = { ...balls[player], holed: true };
        const scores = s.scores.map((r) => r.slice());
        scores[player][s.holeIndex] = strokes;
        const name = s.players.length > 1 ? `${s.players[player].name}: ` : "";
        return {
          balls,
          scores,
          lastHoled: { player, strokes, id: ++holedCounter },
          toast: { id: ++toastCounter, text: name + scoreName(strokes, s.hole.par) },
          // If the current player's ball topples in while they're lining up, end their turn.
          phase: player === s.current && s.phase !== "rolling" ? "rolling" : s.phase,
        };
      }),

    endTurn: () => {
      const s = get();
      const balls = s.balls.slice();
      const scores = s.scores.map((r) => r.slice());
      let toast = s.toast;

      // Out of strokes? Pick the ball up.
      const cur = balls[s.current];
      if (!cur.holed && !cur.pickedUp && cur.strokes >= MAX_STROKES) {
        balls[s.current] = { ...cur, pickedUp: true };
        scores[s.current][s.holeIndex] = MAX_STROKES;
        toast = { id: ++toastCounter, text: `${s.players.length > 1 ? s.players[s.current].name + ": " : ""}Max ${MAX_STROKES} strokes` };
      }

      const playing = (p: number) => !balls[p].holed && !balls[p].pickedUp;
      if (!s.order.some(playing)) {
        set({ balls, scores, toast, phase: "holeDone" });
        return;
      }
      // Next in tee order after the current player who's still playing.
      const at = s.order.indexOf(s.current);
      let next = s.current;
      for (let k = 1; k <= s.order.length; k++) {
        const p = s.order[(at + k) % s.order.length];
        if (playing(p)) {
          next = p;
          break;
        }
      }
      if (!balls[next].teed) balls[next] = { ...balls[next], teed: true };
      set({
        balls,
        scores,
        toast,
        current: next,
        phase: s.players.length > 1 ? "handover" : "ready",
        turnId: s.turnId + 1,
      });
    },

    beginTurn: () => set({ phase: "ready" }),

    nextHole: () => {
      const s = get();
      const next = s.holeIndex + 1;
      if (next >= s.course.length) {
        set({ showScorecard: true });
        return;
      }
      set(holeStart(next, honours(s.order, s.scores, s.holeIndex), s.resetId));
    },

    goToHole: (index) => {
      const s = get();
      const i = Math.max(0, Math.min(s.course.length - 1, index));
      set(holeStart(i, s.order.length === s.players.length ? s.order : s.players.map((_, k) => k), s.resetId));
    },

    restartHole: () => {
      const s = get();
      const scores = s.scores.map((r) => {
        const c = r.slice();
        c[s.holeIndex] = null;
        return c;
      });
      set({ scores });
      set(holeStart(s.holeIndex, s.order, s.resetId));
    },

    restartCourse: () => {
      const s = get();
      set({ scores: s.players.map(() => s.course.map(() => null)) });
      set(holeStart(0, s.players.map((_, i) => i), s.resetId));
    },
  };
});

/** Convenience selectors. */
export const currentBall = (s: GameState) => s.balls[s.current];
export const currentPlayer = (s: GameState) => s.players[s.current];
