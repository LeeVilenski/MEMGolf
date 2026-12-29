// The round in progress, kept on this device: shut the page (or have the phone
// shut it for you) and it can be picked up from the menu, balls where they lay.
//
// Saved whenever play settles: at the start of each turn and the end of each
// hole. Shut it with a ball still rolling and that shot is taken again.
import { useGame, type BallState, type Effects } from "./store";
import type { Crate } from "./powerups";
import { isTwist, type Twist } from "./twists";
import type { HoleDef, Vec3 } from "./holes/types";
import type { Player } from "./players";
import { COURSES, holesById, isCourseId, type CourseId } from "./holes/courses";

export interface SavedRound {
  /** When the round began: tells one round from the next. */
  id: number;
  /** What's being played, in order (hole ids). */
  holes?: string[];
  /** Rounds saved before holes could be mixed have the course instead. */
  course?: CourseId;
  holeIndex: number;
  /** What the hole looked like: if it's been changed since, a ball can't go back where it was. */
  layout: string;
  players: Player[];
  scores: (number | null)[][];
  balls: BallState[];
  order: number[];
  current: number;
  inventory: Crate["kind"][][];
  effects: Effects[];
  cupPull: number[];
  crates: Crate[];
  usedThisTurn: number;
  prevShot: ({ pos: Vec3; strokes: number } | null)[];
  twist?: Twist | null;
  daily?: string | null;
}

const KEY = "memgolf.round.v1";

/** A short fingerprint of a hole's layout. */
export function layoutOf(hole: HoleDef): string {
  const s = JSON.stringify([hole.id, hole.tee, hole.cup, hole.pieces]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** The holes of a saved round; none if any of them aren't there any more. */
export function roundHoles(r: SavedRound): HoleDef[] {
  if (!Array.isArray(r.holes)) return isCourseId(r.course) ? COURSES[r.course].holes : [];
  const holes = holesById(r.holes);
  return holes.length === r.holes.length ? holes : [];
}

export function loadRound(): SavedRound | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? "null") as SavedRound | null;
    if (!r) return null;
    const holes = roundHoles(r);
    const n = r.players?.length;
    const perPlayer = [r.scores, r.balls, r.order, r.inventory, r.effects, r.cupPull, r.prevShot];
    if (!(n >= 1 && n <= 4) || !perPlayer.every((a) => Array.isArray(a) && a.length === n)) return null;
    if (!holes[r.holeIndex] || !r.players[r.current] || !Array.isArray(r.crates)) return null;
    if (!r.scores.every((row) => Array.isArray(row) && row.length === holes.length)) return null;
    if (!r.order.every((p) => r.players[p])) return null;
    if (r.twist && !isTwist(r.twist.id)) return null;
    return r;
  } catch {
    return null;
  }
}

export function clearRound() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* private mode etc. */
  }
}

/** Keep the saved round up to date as the game goes on. Returns how to stop. */
export function watchRound() {
  let savedId = loadRound()?.id ?? null;
  return useGame.subscribe((s, was) => {
    if (s.round === null || s.phase === "menu") return;
    if (s.showScorecard && s.scores.every((row) => row.every((x) => x !== null))) {
      // All done: nothing to come back to.
      if (!was.showScorecard && savedId === s.round) clearRound();
      return;
    }
    if (s.phase !== "ready" && s.phase !== "handover" && s.phase !== "holeDone") return;
    const same = (["phase", "resetId", "turnId", "balls", "scores", "inventory", "effects", "crates", "usedThisTurn", "round"] as const).every((k) => s[k] === was[k]);
    if (same) return;
    // A new round doesn't replace the last one until somebody's had a putt.
    if (savedId !== s.round && !s.balls.some((b) => b.strokes > 0) && !s.scores.some((row) => row.some((x) => x !== null))) return;
    const r: SavedRound = {
      id: s.round,
      holes: s.course.map((h) => h.id),
      holeIndex: s.holeIndex,
      layout: layoutOf(s.hole),
      players: s.players,
      scores: s.scores,
      balls: s.balls,
      order: s.order,
      current: s.current,
      inventory: s.inventory,
      effects: s.effects,
      cupPull: s.cupPull,
      crates: s.crates,
      usedThisTurn: s.usedThisTurn,
      prevShot: s.prevShot,
      twist: s.twist,
      daily: s.daily,
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(r));
      savedId = s.round;
    } catch {
      /* private mode etc. */
    }
  });
}
