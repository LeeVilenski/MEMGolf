// What the station's machinery is doing at a given moment. All on physics time,
// so the game, the CPU's practice putts and the drawing agree about it.
import type { AbductorPiece, AlarmPiece, CorePiece, InvadersPiece, LanderPiece, RaftPiece, RoamerPiece, RocketPiece, WellPiece, AirlockPiece, BubblePiece, CarouselPiece, GatePiece, MirrorsPiece, PodPiece, RadarPiece, TetherPiece } from "../holes/spaceTypes";
import type { Vec2, Vec3 } from "../holes/types";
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

// ------------------------------------------------------------------ on the ring

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Is the hatch open? */
export const gateOpen = (p: GatePiece, t: number) => mod(t - (p.phase ?? 0), p.period) < p.open;

/** The bubble: 0 while it's down on the floor, and then how far through its trip round the galley it is. */
export function bubbleTrip(p: BubblePiece, t: number) {
  const s = mod(t, p.period);
  return s < p.down ? 0 : (s - p.down) / (p.period - p.down);
}
/** Where the bubble is. */
export function bubbleAt(p: BubblePiece, t: number): Vec3 {
  const u = bubbleTrip(p, t);
  const k = Math.sin(Math.PI * u);
  const [x1, z1, x2, z2] = p.galley;
  const [cx, cz] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const a = u * Math.PI * 2;
  const e = Math.min(1, k * 1.6);
  return [
    p.dip[0] + (cx + (Math.sin(a) * (x2 - x1)) / 3 - p.dip[0]) * e,
    0.5 + k * 1.7 + Math.sin(t * 2.6) * 0.05,
    p.dip[1] + (cz - (Math.sin(a / 2) * (z2 - z1)) / 4 - p.dip[1]) * e,
  ];
}

/** Is the freezer pod's lid up? */
export const podOpen = (p: PodPiece, t: number) => mod(t, p.period) < p.open;

/** A flat face that turns a ball round: its middle (as far as the ball's middle's concerned), and the way it faces. */
export interface Face {
  at: Vec2;
  n: Vec2;
}
/** What a face like that gives back of a ball's pace: straight on, and along it. (As the banks do.) */
/** Half how wide each sort of bumper is: only as wide as it's drawn, so a ball that's off the line goes by the end of it. */
export const BOARD = { crops: 0.35, mirror: 0.6, tune: 0.65, alarm: 0.35 };
export const FACE = { off: 0.92, along: 0.98 };
const aim = (a: Vec2, b: Vec2): Vec2 => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
/** Something at `b` to send a ball coming from `a` on to `c`. */
function faceFor(a: Vec2, b: Vec2, c: Vec2): Face {
  const [i, o] = [aim(a, b), aim(b, c)];
  const base = Math.atan2(o[1] - i[1], o[0] - i[0]);
  const err = (t: number) => {
    const n = [Math.cos(t), Math.sin(t)];
    const v = i[0] * n[0] + i[1] * n[1];
    const x = FACE.along * (i[0] - v * n[0]) - FACE.off * v * n[0];
    const z = FACE.along * (i[1] - v * n[1]) - FACE.off * v * n[1];
    return x * o[1] - z * o[0];
  };
  let [lo, hi] = [base - 0.3, base + 0.3];
  const up = err(lo) < err(hi);
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (err(m) < 0 === up) lo = m;
    else hi = m;
  }
  return { at: b, n: [Math.cos(lo), Math.sin(lo)] };
}
const FACES = new WeakMap<Vec2[], Face[]>();
/** The faces that take a ball along a line, one at each bend. */
export function facesOf(line: Vec2[]) {
  let f = FACES.get(line);
  if (!f) FACES.set(line, (f = line.slice(1, -1).map((b, i) => faceFor(line[i], b, line[i + 2]))));
  return f;
}
/** This round's version: the way through the corn, and anything else that has one of its own. */
export const trodden = (p: { lines: Vec2[][] }) => p.lines[spaceLive.crop % p.lines.length];
/** How wide the way through is, each side of the middle. */
export const TRODDEN = 0.55;
/** How far (x, z) is from a line. */
export function offLine(line: Vec2[], x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u));
  }
  return best;
}

// ------------------------------------------------------------------ outside

/** Seconds since the last sunrise. */
export const sinceDawn = (p: Pick<MirrorsPiece, "period">, t: number) => mod(t, p.period);
/** How far round from lined up mirror `i` is. */
export function mirrorTurn(p: MirrorsPiece, i: number, t: number) {
  const s = sinceDawn(p, t);
  if (s < p.hold) return 0;
  const u = (s - p.hold) / (p.period - p.hold);
  return Math.sin(Math.PI * u) ** 2 * (i % 2 ? -1.1 : 1.1);
}
/** Where round his circle the astronaut is. (Anticlockwise, from above.) */
export const tetherAngle = (p: TetherPiece, t: number) => p.meet - (mod(t, p.lap) / p.lap) * Math.PI * 2;
export const onTether = (p: TetherPiece, a: number): Vec2 => [p.mast[0] + Math.cos(a) * p.r, p.mast[1] + Math.sin(a) * p.r];
/** How far round the dish has swung. (It lingers in the middle, where it's pointing straight down the gangway.) */
export const radarTurn = (p: RadarPiece, t: number) => {
  const u = Math.sin((t / p.period) * Math.PI * 2);
  return p.swing * Math.sign(u) * Math.abs(u) ** 1.7;
};
/** How high up the dish's own axis its face is, `x` across from the middle. (Its focus is at 0, 0.) */
export const radarCurve = (p: RadarPiece, x: number) => -p.focal + (x * x) / (4 * p.focal);

// ------------------------------------------------------------------ on the Moon

/** Seconds since the lander last let off steam. */
export const sincePuff = (p: LanderPiece, t: number) => mod(t, p.period);
/** How far round from facing the ramp the flag is. (It's blown straight, holds for a second and a bit, and flops round again.) */
export function flagTurn(p: LanderPiece, t: number) {
  const s = sincePuff(p, t);
  if (s < 0.25) return 1.45 * (1 - s / 0.25);
  if (s < 1.6) return 0;
  return Math.min(1.45, (s - 1.6) * 1.6) + (s > 2.6 ? Math.sin((s - 2.6) * 2.2) * 0.12 : 0);
}
export const FLAG_ON = 0.35;

/** Seconds since the count last got to nothing, and how long the engines stay lit for. */
export const sinceZero = (p: RocketPiece, t: number) => mod(t, p.period);
export const BURN = 0.5;
/** The number on the board. */
export const countOf = (p: RocketPiece, t: number) => Math.ceil(p.period - sinceZero(p, t)) % p.period;

/** Where something that goes to and fro has got to. */
export function roamerAt(p: RoamerPiece, t: number): Vec2 {
  const u = (1 - Math.cos((t / p.period + (p.phase ?? 0)) * Math.PI * 2)) / 2;
  return [p.from[0] + (p.to[0] - p.from[0]) * u, p.from[1] + (p.to[1] - p.from[1]) * u];
}

/** The saucer with the cloak: how far back from the flat of its hull its middle is, half that flat, and so how big it is. */
export const CLOAK = { back: 1.35, half: 0.5, r: Math.hypot(1.35, 0.5) };

// ------------------------------------------------------------------ with the visitors

/** The beam: is it on the spot that matters, and where is it otherwise? (Up and down the paddock.) */
export const beamOn = (p: AbductorPiece, t: number) => mod(t, p.period) < p.on;
export function beamAt(p: AbductorPiece, t: number): Vec2 {
  const s = mod(t, p.period);
  if (s < p.on) return p.at;
  const u = (s - p.on) / (p.period - p.on);
  const k = Math.sin(Math.PI * u) ** 2;
  return [p.at[0] + (p.over[2] - 3 - p.at[0]) * k, p.at[1] + Math.sin(u * Math.PI * 4) * 1.2 * Math.min(1, k * 4)];
}

/** How far over they've all stepped. They go one step a second. */
const STEPS = [0, 0.55, 1.1, 0.55, 0, -0.55, -1.1, -0.55];
export const marching = (t: number) => STEPS[mod(Math.floor(t), STEPS.length)];
/** Where the red one is, if it's over the hall, and how high up it is. */
export function saucerAt(p: InvadersPiece, t: number): number | null {
  const s = mod(t, p.saucer.period);
  return s < p.saucer.pass ? p.hall[0] + 0.5 + (s / p.saucer.pass) * (p.hall[2] - p.hall[0] - 1) : null;
}
export const SAUCER_UP = 1.5;

// ------------------------------------------------------------------ in trouble

/** How far round from the cup the crack's pointing. */
export function crackTurn(p: CorePiece, t: number) {
  const s = mod(t, p.period);
  if (s < p.hold) return 0;
  const u = (s - p.hold) / (p.period - p.hold);
  // (It doesn't hang about when it's lined up: half eased, so there's only a moment.)
  return (u * 0.9 + u * u * (3 - 2 * u) * 0.1) * Math.PI * 2;
}
/** The flat rock: 0 at the near side, 1 at the far one. */
export function raftAt(p: RaftPiece, t: number) {
  const s = mod(t, p.period);
  const cross = p.period / 2 - p.wait;
  const smooth = (u: number) => u * u * (3 - 2 * u);
  if (s < p.wait) return 0;
  if (s < p.period / 2) return smooth((s - p.wait) / cross);
  if (s < p.period / 2 + p.wait) return 1;
  return 1 - smooth((s - p.period / 2 - p.wait) / cross);
}
/** Which version of it the black hole is this round. */
export const wellAt = (p: WellPiece) => {
  const i = spaceLive.crop % p.at.length;
  return { at: p.at[i], pull: p.pull[i], ghost: p.ghosts[i] };
};
/** Has the cleaner got the cover up? */
export const coverUp = (p: AlarmPiece, t: number) => mod(t, p.period) < p.open;
