// The testing links: ?course=pub&hole=7&players=2&cpus=1&cpu=hard&cpuonly.
// Anything out of range or misspelt is pulled back to something playable.
import { COURSES, isCourseId, type CourseId } from "./holes/courses";
import { CPU_PLAYERS, DEFAULT_PLAYERS, type Player } from "./players";

const MAX_PLAYERS = DEFAULT_PLAYERS.length;
const LEVELS = ["easy", "medium", "hard"] as const;

/** A whole number from a link, kept within lo..hi; 0 if it's missing, not a number or below 1. */
function count(s: string | null, hi: number) {
  const n = Math.floor(Number(s));
  return n >= 1 ? Math.min(hi, n) : 0;
}

export interface TestLink {
  course: CourseId | null;
  /** Hole to jump to (1 = the first), or 0. */
  hole: number;
  /** Who's playing, or null to stay on the menu. */
  players: Player[] | null;
}

export function readTestLink(search: string, saved: Player[] | null): TestLink {
  const q = new URLSearchParams(search);
  const asked = q.get("course");
  const course = isCourseId(asked) && COURSES[asked].holes.length ? asked : null;
  const hole = count(q.get("hole"), COURSES[course ?? "wild-west"].holes.length);
  const level = LEVELS.find((l) => l === q.get("cpu"));
  const people = count(q.get("players"), MAX_PLAYERS);
  const cpus = q.has("cpus") ? count(q.get("cpus"), CPU_PLAYERS.length) : level ? 1 : 0;
  if (!hole && !people && !cpus) return { course, hole, players: null };

  const players = (saved ?? DEFAULT_PLAYERS).slice(0, people || 1);
  while (players.length < (people || 1)) players.push(DEFAULT_PLAYERS[players.length]);
  // CPUs take whatever places are left.
  for (let i = 0; i < cpus && players.length < MAX_PLAYERS; i++) players.push({ ...CPU_PLAYERS[i], cpu: level ?? "medium" });
  // ?cpuonly: every player is a CPU.
  const all = q.has("cpuonly") ? players.map((p) => ({ ...p, cpu: p.cpu ?? level ?? "medium" })) : players;
  return { course, hole, players: all };
}
