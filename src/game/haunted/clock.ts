// The clock strikes: every `period` seconds, for `on` seconds, something in the
// house changes. All on physics time, so the game, the CPU's practice putts and
// the drawing agree about when.
import type { ArcPiece, BellPiece, BookdoorPiece, DancePiece, FerryPiece, GearPiece, JackPiece, LidsPiece, MirrorPiece, PendulumPiece, PipesPiece, PufferPiece, Strike, TrainPiece } from "../holes/hauntedTypes";

/** The clock whirrs for this long before it strikes. */
export const WHIRR = 2;

/** Seconds since it last struck (it's still striking while this is under `on`). */
export function sinceStrike(s: Strike, t: number) {
  const u = (((t / s.period + (s.phase ?? 0)) % 1) + 1) % 1;
  return u * s.period;
}
export const striking = (s: Strike, t: number) => sinceStrike(s, t) < s.on;
export const untilStrike = (s: Strike, t: number) => s.period - sinceStrike(s, t);

/** How long the ghosts have been dancing for by time t (they stop while it strikes). */
function danced(s: Strike, t: number) {
  const c = t / s.period + (s.phase ?? 0);
  const n = Math.floor(c);
  return n * (s.period - s.on) + Math.max(0, (c - n) * s.period - s.on);
}

/** Where couple i of a ring is: its angle, place, and the way it's going (x, z). */
export function dancerAt(p: DancePiece, ring: number, i: number, t: number) {
  const g = p.rings[ring];
  const a = (i / g.n + (g.phase ?? 0) + (g.dir * danced(p.strike, t)) / g.period) * Math.PI * 2;
  return { a, x: p.at[0] + Math.cos(a) * g.r, z: p.at[2] + Math.sin(a) * g.r, dx: -Math.sin(a) * g.dir, dz: Math.cos(a) * g.dir };
}

/** How far round a swinging bookcase is (radians about y). It opens and shuts gently: there may be a ball behind it. */
export function bookdoorAngle(p: BookdoorPiece, t: number) {
  const s = sinceStrike(p.strike, t);
  const k = Math.max(0, Math.min(1, s / 1.1, (p.strike.on - s) / 1.1));
  return (p.flip ? Math.PI : 0) + p.open * k * k * (3 - 2 * k);
}

/** Seconds since Jack last sprang up. */
export const sinceJack = (p: JackPiece, t: number) => ((t % p.period) + p.period) % p.period;

/** Where car i of the train is, and its heading (a yaw: 0 is +z). */
export function carAt(p: TrainPiece, i: number, t: number) {
  // Evenly spaced along the track, near enough.
  const a = (t / p.period) * Math.PI * 2 - i * 0.36;
  const dx = -Math.sin(a) * p.rx;
  const dz = Math.cos(a) * p.rz;
  return { x: p.at[0] + Math.cos(a) * p.rx, z: p.at[2] + Math.sin(a) * p.rz, yaw: Math.atan2(dx, dz) };
}

/** How long a coffin lid takes to slide out (and back). */
const SLIDE = 0.28;
/** How far out lid i is: 0 on its coffin, 1 right across. */
export function lidOut(p: LidsPiece, i: number, t: number) {
  const s = sinceStrike(p.strike, t) - p.first - i * p.step;
  const k = Math.max(0, Math.min(1, s / SLIDE, (p.stay - s) / SLIDE));
  return k * k * (3 - 2 * k);
}
/** Which lid a ball at z is on. */
export const lidAt = (p: LidsPiece, z: number) => Math.max(0, Math.min(p.n - 1, Math.floor(((z - p.z1) / (p.z2 - p.z1)) * p.n)));

/** Where the ferry is: 0 at the jetty, 1 at the far bank; `rest` is how long it has left there (0 while it's crossing). */
export function ferryAt(p: FerryPiece, t: number) {
  const T = 2 * (p.wait + p.cross);
  const u = (((t / T + (p.phase ?? 0)) % 1) + 1) % 1 * T;
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (u < p.wait) return { k: 0, rest: p.wait - u };
  if (u < p.wait + p.cross) return { k: ease((u - p.wait) / p.cross), rest: 0 };
  if (u < 2 * p.wait + p.cross) return { k: 1, rest: 2 * p.wait + p.cross - u };
  return { k: 1 - ease((u - 2 * p.wait - p.cross) / p.cross), rest: 0 };
}

/** Is there lightning between two coils? */
export function arcing(p: ArcPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  return u * p.period < p.on;
}
/** Seconds until there next is (0 while there is). */
export function untilArc(p: ArcPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  return u * p.period < p.on ? 0 : (1 - u) * p.period;
}

/** Which way a mirror faces. A turning one is in line from the moment the clock strikes till it stops, then goes round. */
export function mirrorYaw(p: MirrorPiece, t: number) {
  if (!p.turns || !p.strike) return p.yaw;
  const s = sinceStrike(p.strike, t);
  if (s < p.strike.on) return p.yaw;
  const u = (s - p.strike.on) / (p.strike.period - p.strike.on);
  return p.yaw + p.turns * Math.PI * 2 * u * u * (3 - 2 * u);
}

/** Which pipe the next (or present) breath in belongs to. */
export function pipeOf(p: PipesPiece, t: number) {
  // (From the moment it starts to wind up, it's the next one's turn to glow.)
  const n = Math.floor((t + WHIRR) / p.strike.period + (p.strike.phase ?? 0));
  // (Never the one straight ahead: that would be too kind.)
  return [3, 0, 1, 4][((n % 4) + 4) % 4];
}

/** How far to the east of the beam a bell is, and how fast it's going. */
export function bellAt(p: BellPiece, t: number) {
  const s = sinceStrike(p.strike, t);
  const on = s < p.strike.on;
  const T = on ? p.strike.on / 2 : (p.strike.period - p.strike.on) / p.cycles;
  const w = (Math.PI * 2) / T;
  const a = (on ? s : s - p.strike.on) * w;
  return { x: Math.sin(a) * p.swing, v: Math.cos(a) * p.swing * w };
}

/** How fast a gear's turning (radians a second; it takes a moment to start and stop). */
export function gearSpeed(p: GearPiece, t: number) {
  const s = sinceStrike(p.strike, t);
  if (s < p.strike.on) return 0;
  const k = Math.max(0, Math.min(1, (s - p.strike.on) / 0.5));
  return p.dir * p.speed * k;
}

/** Where the pendulum is: 0 at `a`, 1 at `b`. */
export function pendulumAt(p: PendulumPiece, t: number) {
  const u = ((t % p.period) + p.period) % p.period;
  const go = p.period / 2 - p.dwell;
  const ease = (x: number) => x * x * (3 - 2 * x);
  if (u < p.dwell) return 0;
  if (u < p.dwell + go) return ease((u - p.dwell) / go);
  if (u < p.dwell * 2 + go) return 1;
  return 1 - ease((u - p.dwell * 2 - go) / go);
}

/** Is a chimney puffing? */
export function puffing(p: PufferPiece, t: number) {
  const u = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1;
  return u * p.period < p.on;
}
