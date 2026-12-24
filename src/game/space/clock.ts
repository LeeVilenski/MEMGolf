// What the station's machinery is doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { AirlockPiece, CarouselPiece } from "../holes/spaceTypes";
import type { Vec2 } from "../holes/types";
import { spaceLive } from "./fx";

// ------------------------------------------------------------------ the airlock

/** Which door's open, and how long till that changes. ("shut": neither, `next` is the one about to open.) */
export function airlockAt(p: AirlockPiece, t: number): { open: "near" | "far" | "shut"; next: "near" | "far"; left: number } {
  const half = p.open + p.shut;
  const m = ((t % (half * 2)) + half * 2) % (half * 2);
  const near = m < half;
  const s = near ? m : m - half;
  if (s < p.open) return { open: near ? "near" : "far", next: near ? "far" : "near", left: p.open - s };
  return { open: "shut", next: near ? "far" : "near", left: half - s };
}
/** Seconds till the far door starts to open. */
export function tillBlow(p: AirlockPiece, t: number) {
  const half = p.open + p.shut;
  const m = ((t % (half * 2)) + half * 2) % (half * 2);
  return m < half ? half - m : 0;
}

// ------------------------------------------------------------------ the gravity

/** Now and then the station tests it, on the luggage: how often, in seconds. (Balls stay put, but you can see how long it's off for.) */
const TEST = 13;
/** How long since the last test began... */
export const sinceTest = (t: number) => ((t % TEST) + TEST) % TEST;
/** ...and how many seconds of it are left, if it's still going on. */
export const testLeft = (secs: number, t: number) => Math.max(0, secs - sinceTest(t));

// ------------------------------------------------------------------ the carousel

export const CASES = 6;
/** How long a case is, along the belt. */
export const CASE = 1.5;
const lengthOf = ([x1, z1, x2, z2]: CarouselPiece["loop"]) => (x2 - x1 + z2 - z1) * 2;

/** `d` feet round the belt from its south-west corner: where that is (x, z), and which way it's going (a yaw). */
export function beltPoint(p: CarouselPiece, d: number): { at: Vec2; yaw: number } {
  const [x1, z1, x2, z2] = p.loop;
  const [w, h] = [x2 - x1, z2 - z1];
  const l = lengthOf(p.loop);
  let s = ((d % l) + l) % l;
  if (s < h) return { at: [x1, z2 - s], yaw: Math.PI };
  if ((s -= h) < w) return { at: [x1 + s, z1], yaw: Math.PI / 2 };
  if ((s -= w) < h) return { at: [x2, z1 + s], yaw: 0 };
  return { at: [x2 - (s - h), z2], yaw: -Math.PI / 2 };
}
/** How far round the hatch is, and the corner where a case tips its ball out. */
export const hatchAt = (p: CarouselPiece) => p.loop[3] - p.hatch[1];
export const chuteAt = (p: CarouselPiece) => p.loop[3] - p.loop[1] + p.loop[2] - p.loop[0] + (p.loop[3] - p.loop[1]);

/** How far round case `i` is. */
export const caseAt = (p: CarouselPiece, i: number, t: number) => {
  const l = lengthOf(p.loop);
  return (((t * p.speed + (i * l) / CASES) % l) + l) % l;
};
/** The case nearest to `d` feet round, and how far past it (or, below 0, short of it) that case is. */
export function caseNear(p: CarouselPiece, d: number, t: number) {
  const l = lengthOf(p.loop);
  let best = { i: 0, off: Infinity };
  for (let i = 0; i < CASES; i++) {
    const off = ((((caseAt(p, i, t) - d + l / 2) % l) + l) % l) - l / 2;
    if (Math.abs(off) < Math.abs(best.off)) best = { i, off };
  }
  return best;
}
/** Where the X-ray is: `warning` seconds up the belt from the hatch. */
export const xrayAt = (p: CarouselPiece) => hatchAt(p) - p.warning * p.speed;

/** What's in the cases, counting on from the empty one. */
export const CONTENTS = ["nothing", "a rubber chicken", "two bowling balls", "a tuba", "somebody's aunt's teapot", "another suitcase"] as const;
export const contentsOf = (i: number) => (i - spaceLive.empty + CASES) % CASES;
