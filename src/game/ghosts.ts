// Your best go at every hole, kept as the path the ball took, so that you can
// play against it: a pale ball that takes its shots when you take yours. Built
// from the replay's recordings (Replay.tsx), and kept on this device.
import { create } from "zustand";
import { counted } from "./badges";
import type { HoleDef } from "./holes/types";
import { replayState } from "./refs";
import { layoutOf } from "./savedRound";
import { useGame } from "./store";

/** One shot: a flat list of time (hundredths of a second) and x, y, z (hundredths of a unit), over and over. */
type Shot = number[];
interface Ghost {
  strokes: number;
  /** What the hole looked like: if it's changed since, the ghost would go through the walls. */
  layout: string;
  shots: Shot[];
}

const KEY = "memgolf.ghosts.v1";
const ON_KEY = "memgolf.ghosts.on";
/** Seconds between the points kept, and the most of them for one hole: enough for a long one, and room for every hole there is. */
const GAP = 0.09;
const MOST = 420;

function loadAll(): Record<string, Ghost | undefined> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return all && typeof all === "object" ? all : {};
  } catch {
    return {};
  }
}

export const useGhosts = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({
  on: typeof window === "undefined" || window.localStorage?.getItem(ON_KEY) !== "0",
  set: (on) => {
    try {
      localStorage.setItem(ON_KEY, on ? "1" : "0");
    } catch {
      /* private mode etc. */
    }
    set({ on });
  },
}));

export function ghostOf(hole: HoleDef): Ghost | null {
  const g = loadAll()[hole.id];
  return g && Array.isArray(g.shots) && g.shots.length && g.layout === layoutOf(hole) ? g : null;
}

/** The last recorded shot, as `player`'s ball went. */
function shotBy(player: number): Shot {
  const out: Shot = [];
  let last = -1;
  const f = replayState.frames;
  f.forEach((frame, i) => {
    const b = frame.balls.find((e) => e[0] === player);
    if (!b || (frame.t - last < GAP && i < f.length - 1 && i > 0)) return;
    last = frame.t;
    out.push(Math.round(frame.t * 100), Math.round(b[1] * 100), Math.round(b[2] * 100), Math.round(b[3] * 100));
  });
  return out;
}

/** Where a shot's ball is, `t` seconds in. False once it's come to its end. */
export function ghostAt(shot: Shot, t: number, out: { set: (x: number, y: number, z: number) => unknown }) {
  const n = shot.length / 4;
  const at = t * 100;
  let i = 0;
  while (i + 1 < n && shot[(i + 1) * 4] <= at) i++;
  const j = Math.min(i + 1, n - 1);
  const [a, b] = [i * 4, j * 4];
  // (Too far to have rolled: it was put there.)
  const jump = Math.hypot(shot[b + 1] - shot[a + 1], shot[b + 2] - shot[a + 2], shot[b + 3] - shot[a + 3]) > 330;
  const k = j === i || jump ? 0 : (at - shot[a]) / (shot[b] - shot[a] || 1);
  const mix = (c: number) => (shot[a + c] + (shot[b + c] - shot[a + c]) * Math.max(0, Math.min(1, k))) / 100;
  out.set(mix(1), mix(2), mix(3));
  return j !== i;
}

/** Record each go, and keep it if it's the best yet. Returns how to stop. */
export function watchGhosts() {
  let shots: Shot[] = [];
  let whole = false;
  return useGame.subscribe((s, was) => {
    if (s.resetId !== was.resetId) {
      shots = [];
      // (A round picked up part way through a hole has shots missing.)
      whole = !s.putBack;
    }
    // Undone: it never happened. (If it was still rolling, there's nothing recorded of it yet, but there will be.)
    if (s.fx !== was.fx && s.fx?.kind === "rewind") whole = false;
    if (s.replayId === was.replayId || s.replayId === 0 || !whole) return;
    const me = counted(s);
    if (me < 0 || replayState.hole !== s.hole.id) return;
    if (replayState.shooter === me) shots.push(shotBy(me));
    const ball = s.balls[me];
    if (!ball.holed || !shots.length) return;
    whole = false;
    const all = loadAll();
    const layout = layoutOf(s.hole);
    const old = all[s.hole.id];
    if (old?.layout === layout && old.strokes < ball.strokes) return;
    if (shots.reduce((n, x) => n + x.length / 4, 0) > MOST) return;
    all[s.hole.id] = { strokes: ball.strokes, layout, shots };
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      /* no room, or private browsing: just don't keep it */
    }
  });
}
