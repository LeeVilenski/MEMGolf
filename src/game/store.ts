import { create } from "zustand";
import type { HoleDef, Vec3 } from "./holes/types";
import { isClean } from "./challenges";
import { recordHole, type RecordNews } from "./records";
import { WILD_WEST } from "./holes/wildWest";
import { COURSES, courseOf, type CourseId } from "./holes/courses";
import { DEFAULT_PLAYERS, maxStrokes, type Player } from "./players";
import { MAX_CARRIED, MAX_PER_TURN, POWER_UPS, crateKind, cratesFor, type Crate, type PowerUpId } from "./powerups";
import { layoutOf, roundHoles, type SavedRound } from "./savedRound";
import { gameRefs, replayState } from "./refs";
import { watching } from "./online/role";
import { MAGNET_PULL } from "./constants";
import { applyRewind, applySwap, bombVictims, canTarget, clearTrails, resetCharge, sendToTee, springJump, zapInRange } from "./powerFx";

/**
 * menu      – setup screen
 * handover  – "pass the phone to X" screen between turns
 * ready     – current player can aim
 * aiming / swinging – current player is taking a shot
 * rolling   – waiting for every ball to settle
 * holeDone  – everyone has finished the hole
 */
export type Phase = "menu" | "handover" | "ready" | "effect" | "aiming" | "swinging" | "rolling" | "holeDone";

/** Power-up effects currently on a player. */
export interface Effects {
  /** Blocks attacks until this player's next turn starts. */
  shield: boolean;
  /** Next putt is capped at half power. */
  frozen: boolean;
  /** Stuck on a cactus: the next putt is a feeble one. */
  spiked: boolean;
  /** Can't see the aim arrow next turn. */
  fogged: boolean;
  /** This shot: through walls. */
  ghost: boolean;
  /** This shot: giant ball. */
  big: boolean;
  /** This shot: strong cup pull. */
  magnet: boolean;
  /** This shot: one JUMP available mid-roll. */
  spring: boolean;
  /** This shot: lightning-charged, zapping any ball that comes near. */
  charged: boolean;
  /** This shot: a bomb that goes off where the ball stops. */
  bomb: boolean;
  /** This shot: the ball leaves a trail of flames behind it. */
  fire: boolean;
  /** This shot: the ball leaves a trail of glue behind it. */
  glue: boolean;
}

const NO_EFFECTS: Effects = {
  shield: false,
  frozen: false,
  spiked: false,
  fogged: false,
  ghost: false,
  big: false,
  magnet: false,
  spring: false,
  charged: false,
  bomb: false,
  fire: false,
  glue: false,
};

/** A visual effect in progress (bomb falling, lightning strike...). */
export interface FxEvent {
  id: number;
  kind: "bomb" | "lightning" | "swap" | "blocked" | "rewind" | "pickup" | "freeze" | "fog";
  from: number;
  targets: number[];
  at?: Vec3;
}

export interface BallState {
  strokes: number;
  /** Ball has been placed on the tee (first turn of the hole). */
  teed: boolean;
  holed: boolean;
  /** Gave up at the stroke limit (par + 10). */
  pickedUp: boolean;
  /** Bounces off walls (or anything else) and penalties so far on this hole, for its challenge. */
  walls: number;
  penalties: number;
  /** Lifted off the tee to make way for another player's tee shot: re-teed at this player's next turn. */
  lifted: boolean;
  /** Where it last came to rest (for out-of-bounds resets). */
  lastRest: Vec3;
}

/** Something to say, up on the screen. */
export interface Toast {
  id: number;
  text: string;
  /** "score": how a hole was done, chalked up on a board (`under` par, or `over`). "event": a set piece, in the course's own lettering. "miss": the same, writ large, with what it cost. */
  style?: "event" | "miss" | "score";
  strokes?: number;
  whose?: string;
  tone?: ScoreTone;
}

interface GameState {
  /** Which course is being played (or shown behind the menu); null for a round mixed from several. */
  courseId: CourseId | null;
  /** The holes of the round, in the order they're played. */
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
  /** Showing a new hole from above, along its route from the tee to the cup; play waits until it ends (or is skipped). */
  flyover: boolean;
  /** Slow motion (a ball heading into the cup at speed): the physics runs at SLOW_MO speed. */
  slowMo: boolean;
  showScorecard: boolean;
  /** Short-lived message, e.g. "Out of bounds +1". `id` changes to retrigger. */
  toast: Toast | null;
  /** Bumped on every new hole / restart (camera intro, ball resets). */
  resetId: number;
  /** Bumped on every new turn. */
  turnId: number;
  /** Most recent ball to drop: drives the celebration. */
  lastHoled: { player: number; strokes: number; id: number; news?: RecordNews } | null;
  /** Cup "suck" multiplier per player (1 = normal). Power-ups can raise it. */
  cupPull: number[];
  /** Power-ups each player is carrying (kept between holes). */
  inventory: PowerUpId[][];
  effects: Effects[];
  crates: Crate[];
  /** Power-ups used this turn (you can use everything you're carrying in one go). */
  usedThisTurn: number;
  /** Where each ball was before its last shot (for Rewind). */
  prevShot: ({ pos: Vec3; strokes: number } | null)[];
  fx: FxEvent | null;
  /** Watching the last shot again. */
  replaying: boolean;
  /** Bumped whenever a new shot has been recorded (0 = nothing to replay yet). */
  replayId: number;
  /** Practice: play any hole on your own; nothing counts towards your best. */
  practice: boolean;
  /** A whole round, kept so it can be carried on later (savedRound.ts): when it began. Null for practice, a one-off challenge and test links. */
  round: number | null;
  /** Just picked up a saved round: where each ball goes back down (null = not on the course). */
  putBack: (Vec3 | null)[] | null;

  // ----- actions -----
  /** `holes`: what to play, in order (otherwise the course that's picked). `hole`: which of them to start on. */
  startGame: (players: Player[], opts?: { holes?: HoleDef[]; practice?: boolean; hole?: number; round?: boolean }) => void;
  /** Carry on with a saved round. */
  resumeRound: (r: SavedRound) => void;
  backToMenu: () => void;
  /** Menu: switch course (the backdrop starts flying round its first hole). */
  setCourse: (id: CourseId) => void;
  /** Menu backdrop: show another hole behind the menu (stays on the menu). */
  previewHole: (index: number) => void;
  setPhase: (p: Phase) => void;
  setPower: (p: number) => void;
  showToast: (text: string, style?: Toast["style"]) => void;
  toggleOverview: () => void;
  /** Fly over the hole again (from the options menu). */
  playFlyover: () => void;
  /** The flyover is over (finished or skipped). */
  endFlyover: () => void;
  setSlowMo: (on: boolean) => void;
  setScorecard: (open: boolean) => void;
  /** The current player putts. */
  shotTaken: () => void;
  /** The ball bounced off a wall (or anything else standing on the course). */
  /** Stuck on a cactus's spines (or off them again). */
  spike: (player: number, on: boolean) => void;
  touchedWall: (player: number) => void;
  /** `whose`: a line above it, when it isn't the player's own. */
  penalty: (player: number, strokes: number, text: string, whose?: string) => void;
  setRest: (player: number, at: Vec3) => void;
  setLifted: (player: number, lifted: boolean) => void;
  ballHoled: (player: number) => void;
  /** Every ball has stopped: work out whose turn is next. */
  endTurn: () => void;
  /** Dismiss the handover screen. */
  beginTurn: () => void;
  nextHole: () => void;
  goToHole: (index: number) => void;
  restartHole: () => void;
  restartCourse: () => void;
  collectCrate: (index: number, player: number) => void;
  /** Online: carry on without somebody who's gone (their ball's picked up, on this hole and the ones after). */
  playWithout: (player: number) => void;
  /** Online: they're back, and join in again from the next hole. */
  welcomeBack: (player: number) => void;
  /** Use a carried power-up (current player only). Returns false if it can't be used now. */
  usePowerUp: (slot: number, target?: number) => boolean;
  setEffect: (player: number, patch: Partial<Effects>) => void;
  /** A charged ball zaps anything that's come within range. */
  zapNearby: () => void;
  /** Remember where the ball was before this shot. */
  setPrevShot: (player: number, pos: Vec3) => void;
  setReplaying: (on: boolean) => void;
  /** A shot has finished recording. */
  shotRecorded: () => void;
}

/** What using these leaves switched on for the rest of the shot (the ones a shortcut's own crate can hold). */
const SHOT_EFFECT: Partial<Record<PowerUpId, keyof Effects>> = { ghost: "ghost", spring: "spring", lightning: "charged", fire: "fire", magnet: "magnet", ballgrow: "big" };

/** How long time slows for after picking up a crate a shortcut turns on (ms). */
const BREATHER_MS = 2600;

let toastCounter = 0;
let holedCounter = 0;
let fxCounter = 0;

function freshBalls(hole: HoleDef, n: number): BallState[] {
  return Array.from({ length: n }, () => ({
    strokes: 0,
    teed: false,
    holed: false,
    pickedUp: false,
    walls: 0,
    penalties: 0,
    lifted: false,
    lastRest: hole.tee,
  }));
}

export type ScoreTone = "ace" | "under" | "level" | "over";
export const scoreTone = (strokes: number, par: number): ScoreTone => (strokes === 1 ? "ace" : strokes < par ? "under" : strokes === par ? "level" : "over");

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

/** Pass-the-phone screen only between different humans; CPUs just play. */
function turnPhase(players: Player[], next: number): Phase {
  if (players[next]?.cpu) return "ready";
  return players.filter((p) => !p.cpu).length > 1 ? "handover" : "ready";
}

/** Honours: best score on the previous hole tees off first (ties keep the old order). */
function honours(order: number[], scores: (number | null)[][], prevHole: number) {
  if (prevHole < 0) return order.slice();
  return order
    .map((p, i) => ({ p, i, s: scores[p][prevHole] ?? 99 }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.p);
}

/** Flyovers can be turned off with ?flyover=0 (for tests). */
function flyoversOn() {
  return typeof window === "undefined" || new URLSearchParams(window.location.search).get("flyover") !== "0";
}

export const useGame = create<GameState>((set, get) => {
  /** State for starting hole `index` with the given tee order. */
  const holeStart = (index: number, order: number[], resetId: number, flyover = true) => {
    const s = get();
    const hole = s.course[index];
    const balls = freshBalls(hole, s.players.length);
    clearTrails();
    gameRefs.websBurnt.clear();
    // (Anybody who's left an online game sits it out.)
    const first = order.find((p) => !s.players[p].gone) ?? order[0];
    const scores = s.scores.map((r, p) => (s.players[p].gone ? r.map((x, i) => (i === index ? maxStrokes(hole) : x)) : r));
    s.players.forEach((p, i) => (balls[i].pickedUp = !!p.gone));
    balls[first].teed = true;
    return {
      holeIndex: index,
      hole,
      balls,
      scores,
      order,
      current: first,
      phase: turnPhase(s.players, first),
      power: 0,
      toast: null,
      overview: false,
      flyover: flyover && flyoversOn(),
      slowMo: false,
      showScorecard: false,
      lastHoled: null,
      resetId: resetId + 1,
      turnId: s.turnId + 1,
      crates: cratesFor(hole),
      effects: s.players.map(() => ({ ...NO_EFFECTS })),
      cupPull: s.players.map(() => 1),
      usedThisTurn: 0,
      prevShot: s.players.map(() => null),
      fx: null,
      replaying: false,
      replayId: 0,
      putBack: null,
    };
  };

  return {
    courseId: "wild-west",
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
    flyover: false,
    slowMo: false,
    showScorecard: false,
    toast: null,
    resetId: 0,
    turnId: 0,
    lastHoled: null,
    cupPull: [1],
    inventory: [[]],
    effects: [{ ...NO_EFFECTS }],
    crates: [],
    usedThisTurn: 0,
    prevShot: [null],
    fx: null,
    replaying: false,
    replayId: 0,
    practice: false,
    round: null,
    putBack: null,

    startGame: (players, opts) => {
      const course = opts?.holes?.length ? opts.holes : get().course;
      set({
        players,
        course,
        courseId: courseOf(course),
        scores: players.map(() => course.map(() => null)),
        cupPull: players.map(() => 1),
        inventory: players.map(() => []),
        practice: !!opts?.practice,
        round: opts?.round ? Date.now() : null,
      });
      const first = Math.max(0, Math.min(course.length - 1, opts?.hole ?? 0));
      set(holeStart(first, players.map((_, i) => i), get().resetId));
    },

    resumeRound: (r) => {
      const course = roundHoles(r);
      set({
        courseId: courseOf(course),
        course,
        players: r.players,
        scores: r.scores,
        inventory: r.inventory,
        cupPull: r.cupPull,
        practice: false,
        round: r.id,
      });
      const hole = course[r.holeIndex];
      const over = r.balls.every((b) => b.holed || b.pickedUp);
      if (over && r.holeIndex + 1 < course.length) {
        // They'd finished the hole: on to the next.
        set(holeStart(r.holeIndex + 1, honours(r.order, r.scores, r.holeIndex), get().resetId));
        return;
      }
      if (over) {
        set({ ...holeStart(r.holeIndex, r.order, get().resetId, false), balls: r.balls, phase: "holeDone", showScorecard: true });
        return;
      }
      // The hole's been rebuilt since: play it again from the tee.
      if (r.layout !== layoutOf(hole)) {
        set(holeStart(r.holeIndex, r.order, get().resetId));
        return;
      }
      const start = holeStart(r.holeIndex, r.order, get().resetId, false);
      set({
        ...start,
        balls: r.balls,
        current: r.current,
        phase: turnPhase(r.players, r.current),
        effects: r.effects,
        cupPull: r.cupPull,
        crates: r.crates.map((c) => (c.available ? c : { ...c, respawnTurn: start.turnId + 1 })),
        usedThisTurn: r.usedThisTurn,
        prevShot: r.prevShot,
        putBack: r.balls.map((b) => (b.teed && !b.holed && !b.pickedUp && !b.lifted ? b.lastRest : null)),
      });
    },

    backToMenu: () => set({ phase: "menu", showScorecard: false, overview: false, flyover: false, slowMo: false, replaying: false }),

    setCourse: (id) => {
      const s = get();
      if (id === s.courseId || !COURSES[id].holes.length) return;
      const course = COURSES[id].holes;
      set({ courseId: id, course, scores: s.players.map(() => course.map(() => null)) });
      set({ ...holeStart(0, get().players.map((_, k) => k), get().resetId), phase: s.phase === "menu" ? "menu" : get().phase });
    },

    previewHole: (index) => {
      const s = get();
      if (s.phase !== "menu") return;
      const i = ((index % s.course.length) + s.course.length) % s.course.length;
      set({ ...holeStart(i, s.players.map((_, k) => k), s.resetId, false), phase: "menu" });
    },

    setPhase: (phase) => set({ phase }),
    setPower: (power) => set({ power }),
    // (Watching somebody else's turn online: what's said comes from their device.)
    showToast: (text, style) => {
      if (!watching(get())) set({ toast: { id: ++toastCounter, text, style } });
    },
    toggleOverview: () => set((s) => ({ overview: !s.overview })),
    playFlyover: () => set({ flyover: true, overview: false }),
    endFlyover: () => set({ flyover: false }),
    setSlowMo: (on) => {
      if (get().slowMo !== on && !watching(get())) set({ slowMo: on });
    },
    setScorecard: (showScorecard) => set({ showScorecard }),

    shotTaken: () =>
      set((s) => {
        const balls = s.balls.slice();
        balls[s.current] = { ...balls[s.current], strokes: balls[s.current].strokes + 1 };
        const effects = s.effects.slice();
        // The ice shatters as you putt; the fog hangs about until your turn ends.
        effects[s.current] = { ...effects[s.current], frozen: false, spiked: false };
        return { balls, effects, phase: "rolling", power: 0 };
      }),

    spike: (player, on) =>
      set((s) => {
        const effects = s.effects.slice();
        effects[player] = { ...effects[player], spiked: on };
        return { effects };
      }),

    touchedWall: (player) => {
      set((s) => {
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], walls: balls[player].walls + 1 };
        return { balls };
      });
    },

    penalty: (player, strokes, text, whose) =>
      set((s) => {
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], strokes: balls[player].strokes + strokes, penalties: balls[player].penalties + 1 };
        return { balls, toast: { id: ++toastCounter, text, style: "miss", strokes, whose } };
      }),

    setRest: (player, at) =>
      set((s) => {
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], lastRest: at };
        return { balls };
      }),

    setLifted: (player, lifted) =>
      set((s) => {
        if (!s.balls[player] || s.balls[player].lifted === lifted) return {};
        const balls = s.balls.slice();
        balls[player] = { ...balls[player], lifted };
        return { balls };
      }),

    ballHoled: (player) => {
      const was = get();
      if (was.balls[player].holed) return;
      // The one person playing: does it go down in the records?
      const mine = !was.players[player].cpu && was.players.filter((p) => !p.cpu).length === 1;
      const news = mine && !was.practice && was.balls[player].strokes > 0 ? recordHole(was.hole, was.balls[player].strokes, isClean(was.hole, { ...was.balls[player], holed: true }), was.effects[player]?.magnet) : undefined;
      set((s) => {
        const balls = s.balls.slice();
        const strokes = balls[player].strokes;
        balls[player] = { ...balls[player], holed: true };
        const scores = s.scores.map((r) => r.slice());
        scores[player][s.holeIndex] = strokes;
        return {
          balls,
          scores,
          lastHoled: { player, strokes, id: ++holedCounter, news },
          toast: { id: ++toastCounter, text: scoreName(strokes, s.hole.par), style: "score", tone: scoreTone(strokes, s.hole.par), strokes, whose: s.players.length > 1 ? s.players[player].name : undefined },
          // If the current player's ball topples in while they're lining up, end their turn.
          phase: player === s.current && s.phase !== "rolling" ? "rolling" : s.phase,
        };
      });
    },

    endTurn: () => {
      const s = get();
      const balls = s.balls.slice();
      const scores = s.scores.map((r) => r.slice());
      let toast = s.toast;

      // An armed bomb goes off where the shot finished: anyone caught goes back to the tee.
      let fx = s.fx;
      if (s.effects[s.current]?.bomb) {
        const b = gameRefs.balls.get(s.current)?.body;
        const at = b && b.isEnabled() ? b.translation() : { x: s.hole.cup[0], y: s.hole.cup[1] + 0.07, z: s.hole.cup[2] };
        const hit = bombVictims(s.current, at, s.effects);
        for (const p of hit) {
          sendToTee(p, s.hole.tee);
          balls[p] = { ...balls[p], lastRest: s.hole.tee };
        }
        const names = hit.map((p) => s.players[p].name).join(" & ");
        toast = { id: ++toastCounter, text: hit.length ? `BOOM! ${names} blown back to the tee!` : "BOOM! (nobody close enough)" };
        fx = { id: ++fxCounter, kind: "bomb", from: s.current, targets: hit, at: [at.x, at.y, at.z] };
      }

      // Out of strokes? Pick the ball up.
      const cur = balls[s.current];
      const limit = maxStrokes(s.hole);
      if (!cur.holed && !cur.pickedUp && cur.strokes >= limit) {
        balls[s.current] = { ...cur, pickedUp: true };
        scores[s.current][s.holeIndex] = limit;
        toast = { id: ++toastCounter, text: `${s.players.length > 1 ? s.players[s.current].name + ": " : ""}Max ${limit} strokes` };
      }

      const playing = (p: number) => !balls[p].holed && !balls[p].pickedUp;
      if (!s.order.some(playing)) {
        set({ balls, scores, toast, fx, phase: "holeDone", effects: s.players.map(() => ({ ...NO_EFFECTS })) });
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
      const effects = s.effects.slice();
      // This shot's boosts wear off; the next player's shield drops as their turn starts.
      effects[s.current] = { ...effects[s.current], ghost: false, big: false, magnet: false, spring: false, fogged: false, charged: false, bomb: false, fire: false, glue: false };
      effects[next] = { ...effects[next], shield: false };
      const cupPull = s.cupPull.slice();
      cupPull[s.current] = 1;
      const turnId = s.turnId + 1;
      // The spiders spin their webs back between turns.
      gameRefs.websBurnt.clear();
      // Crates come back after every shot.
      const crates = s.crates.map((c) => (!c.available && c.respawnTurn <= turnId ? { ...c, available: true } : c));
      set({
        balls,
        scores,
        toast,
        fx,
        effects,
        cupPull,
        crates,
        usedThisTurn: 0,
        current: next,
        phase: turnPhase(s.players, next),
        turnId,
      });
    },

    playWithout: (player) => {
      const s = get();
      if (s.phase === "menu" || !s.players[player] || s.players[player].gone) return;
      const players = s.players.map((p, i) => (i === player ? { ...p, gone: true } : p));
      if (s.phase === "holeDone" || s.balls[player].holed) {
        set({ players });
        if (s.phase !== "holeDone" && s.current === player) get().endTurn();
        return;
      }
      const balls = s.balls.map((b, i) => (i === player ? { ...b, pickedUp: true } : b));
      const scores = s.scores.map((r, p) => (p === player ? r.map((x, i) => (i === s.holeIndex ? maxStrokes(s.hole) : x)) : r));
      // (A bomb they'd armed doesn't go off.)
      const effects = s.effects.map((e, i) => (i === player ? { ...e, bomb: false } : e));
      set({ players, balls, scores, effects, power: 0 });
      if (s.current === player) get().endTurn();
    },
    welcomeBack: (player) => set((s) => ({ players: s.players.map((p, i) => (i === player ? { ...p, gone: undefined } : p)) })),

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
      // Same hole again: straight back to the tee, no flyover.
      set(holeStart(s.holeIndex, s.order, s.resetId, false));
    },

    restartCourse: () => {
      const s = get();
      set({ scores: s.players.map(() => s.course.map(() => null)), inventory: s.players.map(() => []) });
      set(holeStart(0, s.players.map((_, i) => i), s.resetId));
    },

    collectCrate: (index, player) => {
      const s = get();
      const c = s.crates[index];
      if (!c || !c.available) return;
      const full = s.inventory[player].length >= MAX_CARRIED;
      // Pockets full: leave it for someone else. (Unless it's the one this hole's shortcut turns on: that
      // swaps with the oldest thing you're carrying.)
      if (full && !c.keep) return;
      if (full && s.inventory[player].includes(c.kind)) return;
      const kind = crateKind(c.kind, s.players.length === 1, c.keep);
      const inventory = s.inventory.map((r) => r.slice());
      if (full) inventory[player].shift();
      inventory[player].push(kind);
      // A beat to use it in, if you've picked it up on the run. (Not if there's nothing to do with it:
      // you've one going already this shot, or you've used all you can this turn.)
      const active = SHOT_EFFECT[kind];
      const usable = s.usedThisTurn < MAX_PER_TURN && !(active && s.effects[player][active]);
      const breather = !!c.keep && usable && player === s.current && s.phase === "rolling" && !s.players[player].cpu;
      if (breather) gameRefs.breatherUntil = performance.now() + BREATHER_MS;
      const crates = s.crates.slice();
      crates[index] = { ...c, available: false, respawnTurn: s.turnId + 1 };
      const who = s.players.length > 1 ? `${s.players[player].name} got ` : "";
      set({
        inventory,
        crates,
        toast: { id: ++toastCounter, text: `${who}${POWER_UPS[kind].name}!` },
        fx: { id: ++fxCounter, kind: "pickup", from: player, targets: [], at: c.at },
        ...(breather ? { slowMo: true } : {}),
      });
    },

    setEffect: (player, patch) =>
      set((s) => {
        const effects = s.effects.slice();
        effects[player] = { ...effects[player], ...patch };
        return { effects };
      }),

    setReplaying: (replaying) => {
      replayState.t = 0;
      set((s) => ({ replaying: replaying && s.replayId > 0, overview: false }));
    },
    shotRecorded: () => set((s) => ({ replayId: s.replayId + 1 })),

    setPrevShot: (player, pos) =>
      set((s) => {
        const prevShot = s.prevShot.slice();
        prevShot[player] = { pos, strokes: s.balls[player].strokes };
        return { prevShot };
      }),

    zapNearby: () => {
      const s = get();
      const me = s.current;
      if (!s.effects[me]?.charged || watching(s)) return;
      const hit = zapInRange(me, s.effects);
      if (!hit.length) return;
      set({
        phase: s.phase === "ready" ? "effect" : s.phase,
        toast: { id: ++toastCounter, text: `Zapped ${hit.map((p) => s.players[p].name).join(" & ")}!` },
        fx: { id: ++fxCounter, kind: "lightning", from: me, targets: hit },
      });
    },

    usePowerUp: (slot, target) => {
      const s = get();
      const me = s.current;
      const kind = s.inventory[me]?.[slot];
      // Usable on your turn: before you putt, or while your shot is still rolling.
      const rolling = s.phase === "rolling";
      if (!kind || s.usedThisTurn >= MAX_PER_TURN || !(s.phase === "ready" || rolling)) return false;
      if (s.balls[me].holed) return false;
      const def = POWER_UPS[kind];
      if (def.needsTarget && (target === undefined || !canTarget(kind, me, target))) return false;
      if (kind === "rewind" && !s.prevShot[me]) return false;

      const inventory = s.inventory.map((r) => r.slice());
      inventory[me].splice(slot, 1);
      const base = { inventory, usedThisTurn: s.usedThisTurn + 1 };
      gameRefs.breatherUntil = 0;
      const name = (p: number) => s.players[p].name;
      const toast = (text: string) => ({ id: ++toastCounter, text });

      // Attacks bounce off a shield (the power-up is still used up).
      if (def.attack && def.needsTarget && target !== undefined && s.effects[target].shield) {
        set({
          ...base,
          toast: toast(`Blocked by ${name(target)}'s shield!`),
          fx: { id: ++fxCounter, kind: "blocked", from: me, targets: [target] },
        });
        return true;
      }

      switch (kind) {
        case "spring":
          if (rolling) {
            springJump(me);
            set({ ...base, toast: toast("Boing!") });
            return true;
          }
        // falls through: armed for the coming shot (JUMP button)
        case "shield":
        case "ballgrow":
        case "ghost":
        case "magnet": {
          const effects = s.effects.slice();
          const key = kind === "ballgrow" ? "big" : kind;
          effects[me] = { ...effects[me], [key]: true };
          const cupPull = s.cupPull.slice();
          if (kind === "magnet") cupPull[me] = MAGNET_PULL;
          set({ ...base, effects, cupPull, toast: toast(`${def.name}: ${def.blurb}`) });
          return true;
        }
        case "freeze":
        case "fog": {
          const effects = s.effects.slice();
          effects[target!] = { ...effects[target!], [kind === "freeze" ? "frozen" : "fogged"]: true };
          set({
            ...base,
            effects,
            toast: toast(
              kind === "freeze"
                ? `${name(target!)} is frozen — their next power meter will race!`
                : `${name(target!)} is fogged in — they won't see a thing next turn!`,
            ),
            fx: { id: ++fxCounter, kind, from: me, targets: [target!] },
          });
          return true;
        }
        case "swap": {
          applySwap(me, target!);
          set({ ...base, toast: toast(`Swapped with ${name(target!)}!`), fx: { id: ++fxCounter, kind: "swap", from: me, targets: [target!] } });
          return true;
        }
        case "rewind": {
          const prev = s.prevShot[me]!;
          applyRewind(me, prev.pos);
          const balls = s.balls.slice();
          // A putt off the tee still counts, or you could keep rewinding till you got your ace.
          balls[me] = { ...balls[me], strokes: Math.max(1, prev.strokes), lastRest: prev.pos };
          const prevShot = s.prevShot.slice();
          prevShot[me] = null;
          // Then it's your shot again.
          set({
            ...base,
            balls,
            prevShot,
            phase: "effect",
            toast: toast(rolling ? "Shot rewound — go again" : "Rewound your last shot"),
            fx: { id: ++fxCounter, kind: "rewind", from: me, targets: [] },
          });
          return true;
        }
        case "lightning": {
          const effects = s.effects.slice();
          effects[me] = { ...effects[me], charged: true };
          resetCharge();
          set({ ...base, effects, toast: toast("Charged! Your ball zaps anyone it gets near this shot") });
          get().zapNearby();
          return true;
        }
        case "fire":
        case "glue": {
          const effects = s.effects.slice();
          effects[me] = { ...effects[me], [kind]: true };
          set({
            ...base,
            effects,
            toast: toast(kind === "fire" ? "On fire! Your ball leaves flames that burn until your next turn" : "Sticky! Your ball leaves glue that stays until your next turn"),
          });
          return true;
        }
        case "bomb": {
          const effects = s.effects.slice();
          effects[me] = { ...effects[me], bomb: true };
          set({ ...base, effects, toast: toast("Bomb armed: it goes off where your ball stops") });
          return true;
        }
      }
      return false;
    },
  };
});

/** Convenience selectors. */
export const currentBall = (s: GameState) => s.balls[s.current];
export const currentPlayer = (s: GameState) => s.players[s.current];
