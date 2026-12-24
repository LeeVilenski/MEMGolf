// When things happen in the theatre, as plain functions of physics time: the
// game, the computer players' practice putts and the drawing all go by these.
import type { BaronPiece, BoatPiece, CarpetPiece, ChandelierPiece, GlassesPiece, RowsPiece, SawboxPiece, SlidePiece } from "../holes/theatreTypes";

const wrap = (t: number, period: number) => ((t % period) + period) % period;
const smooth = (u: number) => u * u * (3 - 2 * u);

// ------------------------------------------------------------------ the red carpet

export const CARPET = { unroll: 1.8, lie: 0.6, roll: 2.2, carry: 1.8, tell: 0.9, thick: 0.34 };

export interface CarpetNow {
  phase: "unroll" | "lie" | "roll" | "carry" | "wait";
  /** The stretch of it that's lying flat: from `tail` (the street end) up to `front`. */
  tail: number;
  front: number;
  /** Where the roll is, how fat (1: all of it's on the roll), and which way it's going (z per second). */
  at: number;
  fat: number;
  going: number;
  /** While it's carried: how far down. While they wait: how far they've drawn back to kick it (0 to 1). */
  u: number;
}

export function carpetAt(p: Pick<CarpetPiece, "from" | "to" | "period">, time: number): CarpetNow {
  let t = wrap(time, p.period);
  const len = p.from - p.to;
  if (t < CARPET.unroll) {
    // Kicked hard, and slowing up as it runs out.
    const s = t / CARPET.unroll;
    const at = p.from - len * (1 - Math.pow(1 - s, 1.6));
    return { phase: "unroll", tail: p.from, front: at, at, fat: (at - p.to) / len, going: (-len * 1.6 * Math.pow(1 - s, 0.6)) / CARPET.unroll, u: s };
  }
  t -= CARPET.unroll;
  if (t < CARPET.lie) return { phase: "lie", tail: p.from, front: p.to, at: p.to, fat: 0, going: 0, u: t / CARPET.lie };
  t -= CARPET.lie;
  if (t < CARPET.roll) {
    const s = t / CARPET.roll;
    const at = p.from - len * s;
    return { phase: "roll", tail: at, front: p.to, at, fat: s, going: -len / CARPET.roll, u: s };
  }
  t -= CARPET.roll;
  if (t < CARPET.carry) {
    const u = smooth(t / CARPET.carry);
    return { phase: "carry", tail: p.from, front: p.from, at: p.to + len * u, fat: 1, going: 0, u };
  }
  const left = p.period - (CARPET.unroll + CARPET.lie + CARPET.roll + CARPET.carry) - (t - CARPET.carry);
  return { phase: "wait", tail: p.from, front: p.from, at: p.from, fat: 1, going: 0, u: Math.max(0, 1 - left / CARPET.tell) };
}
/** How thick the roll is (its radius). */
export const rollRadius = (c: CarpetNow) => 0.1 + (CARPET.thick - 0.1) * Math.sqrt(Math.max(0, c.fat));

// ------------------------------------------------------------------ the till

export const DRAWER = { out: 0.09, open: 0.7, shut: 0.6 };
/** How far out the drawer is (0 to 1), this long after it went. */
export function drawerAt(since: number) {
  if (since < 0 || since > DRAWER.out + DRAWER.open + DRAWER.shut) return 0;
  if (since < DRAWER.out) return since / DRAWER.out;
  return 1 - smooth(Math.max(0, (since - DRAWER.out - DRAWER.open) / DRAWER.shut));
}

// ------------------------------------------------------------------ the chandelier

export const WINCH = { lower: 1.1, raise: 1.7, high: 8.5 };
/** Is it down, and how high its platform is off the floor. */
export function ringAt(p: Pick<ChandelierPiece, "period" | "down">, time: number): { down: boolean; h: number; left: number; /** On its way down. */ coming?: boolean } {
  const t = wrap(time, p.period);
  if (t < p.down) return { down: true, h: 0, left: p.down - t };
  if (t < p.down + WINCH.raise) return { down: false, h: WINCH.high * smooth((t - p.down) / WINCH.raise), left: 0 };
  if (t > p.period - WINCH.lower) return { down: false, h: WINCH.high * (1 - smooth((t - p.period + WINCH.lower) / WINCH.lower)), left: 0, coming: true };
  return { down: false, h: WINCH.high, left: 0 };
}

// ------------------------------------------------------------------ the stalls: a wave of applause

/** The seats take this long to tip up and down, either side of being out of a ball's way. */
const RISE = 0.22;
/** Is row `i` out of a ball's way, and how far up they are (0 to 1). What you see is what counts: once there's room for a ball under the seats, it goes under. */
export function rowAt(p: Pick<RowsPiece, "rows" | "period" | "up">, i: number, time: number): { open: boolean; k: number } {
  const t = wrap(time - p.rows[i].at + RISE, p.period) - RISE;
  const k = t < 0 ? smooth(1 + t / RISE) : t < p.up ? 1 : t < p.up + RISE ? smooth(1 - (t - p.up) / RISE) : 0;
  return { open: k > 0.36, k };
}

// ------------------------------------------------------------------ the opera glasses

/** How much of each swing she holds them straight for, having a good look. */
const STARE = 0.4;
/** Which way they point (radians; 0: straight along the circle). */
export function glassesAt(p: Pick<GlassesPiece, "swing" | "period">, time: number) {
  const s = Math.sin((time / p.period) * Math.PI * 2);
  return p.swing * Math.sign(s) * smooth(Math.max(0, (Math.abs(s) - STARE) / (1 - STARE)));
}

// ------------------------------------------------------------------ the trombone

/** Out: it gets up to full speed, slows to `last` of that by the end, and stops dead. */
export const SLIDE = { start: 0.25, out: 1.54, last: 0.456, hold: 0.4, back: 1.2, tell: 1.5 };
const RUN = SLIDE.start / 2 + ((SLIDE.out - SLIDE.start) * (1 + SLIDE.last)) / 2;
/** How far out the slide is (0 to 1) `t` seconds into the note. */
function slid(t: number) {
  const u = t - SLIDE.start;
  return (u < 0 ? t ** 2 / (2 * SLIDE.start) : SLIDE.start / 2 + u - ((1 - SLIDE.last) * u ** 2) / (2 * (SLIDE.out - SLIDE.start))) / RUN;
}
/** How fast it leaves a ball going, for a slide this long. */
export const slideSpeed = (l: number) => (SLIDE.last / RUN) * l;
/** How far out the slide is (0 to 1), and whether it's pushing; `tell` counts up to 1 as he gets ready to play it. */
export function slideAt(p: Pick<SlidePiece, "period">, time: number): { k: number; tell: number; t: number; push: boolean } {
  const t = wrap(time, p.period);
  const left = p.period - t;
  const tell = left < SLIDE.tell ? 1 - left / SLIDE.tell : 0;
  if (t < SLIDE.out) return { k: slid(t), tell: 1, t, push: true };
  return { k: 1 - smooth(Math.min(1, Math.max(0, (t - SLIDE.out - SLIDE.hold) / SLIDE.back))), tell, t, push: false };
}
/** The slide's drawn (and gets in the way) as it lies: from his mouth, `reach` back and `mouth` up, down to `low` off the floor at the end. */
export const TROMBONE = { reach: 6.4, mouth: 1.75, low: 0.15, half: 0.52 };
/** How high its tubes are over a point this far along the line, with the end `out` along. */
export const slideOver = (along: number, out: number) => TROMBONE.low + (TROMBONE.mouth - TROMBONE.low) * Math.max(0, 1 - (TROMBONE.reach + along) / (TROMBONE.reach + out));

// ------------------------------------------------------------------ the wicked baron

/** Is he looking, and how far round he's turned (0: his back to the glade, 1: facing it). */
export function baronAt(p: Pick<BaronPiece, "period" | "looks" | "look" | "stare">, time: number): { looking: boolean; k: number } {
  const t = wrap(time, p.period);
  const turn = 0.25;
  if (t >= p.stare) return { looking: true, k: 1 };
  if (t < turn) return { looking: false, k: 1 - smooth(t / turn) };
  let k = smooth(Math.max(0, 1 - (p.stare - t) / turn));
  for (const at of p.looks) {
    if (t >= at && t < at + p.look) return { looking: true, k: 1 };
    if (t < at) k = Math.max(k, smooth(Math.max(0, 1 - (at - t) / turn)));
    else k = Math.max(k, smooth(Math.max(0, 1 - (t - at - p.look) / turn)));
  }
  return { looking: false, k };
}

// ------------------------------------------------------------------ the boat

export const boatPeriod = (p: Pick<BoatPiece, "way">) => p.way.reduce((a, q) => a + q.secs, 0);
/** Where the boat is, which leg of its way it's on, and how much of that's left (seconds). */
export function boatAt(p: Pick<BoatPiece, "way">, time: number): { x: number; z: number; leg: number; left: number } {
  let t = wrap(time, boatPeriod(p));
  for (let i = 0; i < p.way.length; i++) {
    const { at: a, secs } = p.way[i];
    if (t < secs) {
      const b = p.way[(i + 1) % p.way.length].at;
      const u = t / secs;
      return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, leg: i, left: secs - t };
    }
    t -= secs;
  }
  return { x: p.way[0].at[0], z: p.way[0].at[1], leg: 0, left: 0 };
}
/** Up and down with the waves. */
export const swell = (x: number, time: number) => 0.13 * Math.sin(x * 0.9 + time * 2.4);

// ------------------------------------------------------------------ the magician's box

/** Which way the feet half is pointing, and whether it's stopped. */
export function feetAt(p: Pick<SawboxPiece, "stops">, time: number): { a: number; stopped: boolean } {
  let t = wrap(time, p.stops.reduce((s, q) => s + q.wait + q.move, 0));
  for (let i = 0; i < p.stops.length; i++) {
    const s = p.stops[i];
    if (t < s.wait) return { a: s.a, stopped: true };
    t -= s.wait;
    if (t < s.move) {
      const next = i + 1 < p.stops.length ? p.stops[i + 1].a : p.stops[0].a + Math.PI * 2;
      return { a: s.a + (next - s.a) * smooth(t / s.move), stopped: false };
    }
    t -= s.move;
  }
  return { a: p.stops[0].a, stopped: true };
}
