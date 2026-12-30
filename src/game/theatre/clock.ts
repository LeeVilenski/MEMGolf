// When things happen in the theatre, as plain functions of physics time: the
// game, the computer players' practice putts and the drawing all go by these.
import type { BaronPiece, BoatPiece, CarpetPiece, ChandelierPiece, ChariotsPiece, FarcePiece, GlassesPiece, LimelightPiece, RowsPiece, SawboxPiece, SlidePiece, ThunderPiece, TrapezePiece, TrapsPiece } from "../holes/theatreTypes";
import type { Vec2 } from "../holes/types";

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
/** The target painted on the boards in front of it: from here to here along the line, and as wide as the cup on the end of the slide. */
export const MARK = { from: -0.2, to: 2.5 };
/** Is a ball on it? (Overlapping the edge by half counts, but it can't be behind the slide.) */
export const onMark = (along: number, off: number, r: number) => along > MARK.from && along < MARK.to + r * 0.5 && Math.abs(off) < TROMBONE.half + r * 0.5;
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
/** Which way it's pointing: where it'll be in a moment, or if it's hardly moving, the way it came. */
export function boatHeading(p: Pick<BoatPiece, "way" | "quay">, time: number): Vec2 {
  const a = boatAt(p, time);
  const b = boatAt(p, time + 0.4);
  let [dx, dz] = [b.x - a.x, b.z - a.z];
  for (let i = a.leg; Math.hypot(dx, dz) < 0.3; i--) {
    const n = p.way.length;
    const [q, o] = [p.way[(i + n) % n].at, p.way[(i - 1 + n) % n].at];
    [dx, dz] = [q[0] - o[0], q[1] - o[1]];
  }
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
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

// ------------------------------------------------------------------ something different every time round

/** One of `of`, for the nth time round: the same for everybody, and in no order anyone can learn. */
export function dealt(n: number, of: number) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) % of;
}

// ------------------------------------------------------------------ the butler

/** How long a door takes to swing. */
const SWING = 0.16;
export interface ButlerNow {
  /** Which way through he's using this time, and the vicar's wrong door. */
  way: number;
  wrong: number;
  /** Seconds into it. */
  t: number;
}
export function butlerAt(p: Pick<FarcePiece, "period" | "ways">, time: number): ButlerNow {
  const n = Math.floor(time / p.period);
  const way = dealt(n, p.ways.length);
  return { way, wrong: (way + 1) % p.ways.length, t: time - n * p.period };
}
/** How far open is a door that's used at `at` and shuts at `shut` (0 to 1)? */
const ajar = (t: number, at: number, shut: number) => smooth(Math.max(0, Math.min(1, (t - at + SWING) / SWING, (shut + SWING - t) / SWING)));
/** How far open is door `i` of a row: "a" the way in, "b" the way out, "c" the top row? (They all go together, so only the butler gives away which is his.) */
export function doorAt(p: FarcePiece, row: "a" | "b" | "c", i: number, time: number): number {
  const b = butlerAt(p, time);
  if (row === "a" && i === b.wrong && b.t > p.vicar - 0.5) return ajar(b.t, p.vicar, p.vicar + 1);
  return row === "c" ? ajar(b.t, p.second, p.shut[1]) : ajar(b.t, p.first + (row === "b" ? 0.4 : 0), p.shut[0] + (row === "b" ? 0.4 : 0));
}

// ------------------------------------------------------------------ the star traps

const ORDERS = [[0, 2, 1, 3], [3, 1, 0, 2], [1, 3, 2, 0], [2, 0, 3, 1], [0, 3, 1, 2], [2, 1, 3, 0]];
/** The next trap to go, how long till it does, and the one that's just been (and how long ago). */
export function trapsAt(p: Pick<TrapsPiece, "every" | "standby">, time: number): { next: number; left: number; red: boolean; last: number; since: number } {
  const n = Math.floor(time / p.every);
  const which = (k: number) => ORDERS[dealt(Math.floor(k / 4), ORDERS.length)][((k % 4) + 4) % 4];
  const since = time - n * p.every;
  return { next: which(n), left: p.every - since, red: p.every - since <= p.standby, last: which(n - 1), since };
}

// ------------------------------------------------------------------ the chariots

const RACE = { wait: 0.11, surge: 0.54, lead: 0.62 };
/** The back of the middle chariot (z), and how fast it's going. It drops back, waits, then surges to the front. */
export function chariotAt(p: Pick<ChariotsPiece, "middle" | "period">, time: number): { z: number; v: number; waiting: boolean; toFront: number } {
  const at = (t: number) => {
    const u = wrap(t, p.period) / p.period;
    const { back, front } = p.middle;
    if (u < RACE.wait) return back;
    if (u < RACE.surge) return back + (front - back) * smooth((u - RACE.wait) / (RACE.surge - RACE.wait));
    if (u < RACE.lead) return front;
    return front + (back - front) * smooth((u - RACE.lead) / (1 - RACE.lead));
  };
  const u = wrap(time, p.period) / p.period;
  const z = at(time);
  return { z, v: (at(time + 0.02) - z) / 0.02, waiting: u < RACE.wait, toFront: (RACE.surge - u) * p.period };
}
/** The other two, nose to tail with nobody. */
export const outriderAt = (z: number, i: number, time: number) => z + 1.1 * Math.sin(time * (0.7 + i * 0.23) + i * 2);

// ------------------------------------------------------------------ the follow spot

/** How a rolling ball slows on the black glass, for the spot to do the same. */
const [DRAG, FELT] = [0.4, 0.8 * 0.8];
/** What the mirrored panel leaves it. */
const OFF_GLASS = 0.95;
const run = (v: number, t: number) => ((v + FELT / DRAG) / DRAG) * (1 - Math.exp(-DRAG * t)) - (FELT / DRAG) * t;
const until = (v: number, d: number) => {
  let [lo, hi] = [0, Math.log(1 + (v * DRAG) / FELT) / DRAG];
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (run(v, m) < d) lo = m;
    else hi = m;
  }
  return lo;
};
/** How long the spot waits on the tee before setting off. */
export const READY = 1.2;
export interface SpotNow {
  x: number;
  z: number;
  /** Seconds since it set off (less than none: it's about to), and whether it's got to the cup. */
  t: number;
  home: boolean;
}
export function spotAt(p: Pick<LimelightPiece, "way" | "speed" | "period">, time: number): SpotNow {
  // (It sits on the tee for the last moment of each go, for anybody who's ready.)
  const t = wrap(time + READY, p.period) - READY;
  const [a, b, c] = p.way;
  if (t < 0) return { x: a[0], z: a[2], t, home: false };
  const [l1, l2] = [Math.hypot(b[0] - a[0], b[2] - a[2]), Math.hypot(c[0] - b[0], c[2] - b[2])];
  const t1 = until(p.speed, l1);
  if (t < t1) {
    const u = run(p.speed, t) / l1;
    return { x: a[0] + (b[0] - a[0]) * u, z: a[2] + (b[2] - a[2]) * u, t, home: false };
  }
  const v = ((p.speed + FELT / DRAG) * Math.exp(-DRAG * t1) - FELT / DRAG) * OFF_GLASS;
  const t2 = until(v, l2);
  const u = t - t1 < t2 ? Math.min(1, run(v, t - t1) / l2) : 1;
  return { x: b[0] + (c[0] - b[0]) * u, z: b[2] + (c[2] - b[2]) * u, t, home: u >= 1 };
}

// ------------------------------------------------------------------ the trapezes

/** When the brother's nearest: just once in four of her swings, he's there as she's furthest out. */
const BROTHER = 2.5;
const swing = (a: number[], b: number[], k: number): [number, number, number] => {
  // (Down through the bottom of the swing in the middle.)
  const sag = 0.7 * 4 * k * (1 - k);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag, a[2] + (b[2] - a[2]) * k];
};
/** How far out they are (0: nearest, 1: furthest), and where their hands are. */
export function flyerAt(p: Pick<TrapezePiece, "first" | "second">, who: "first" | "second", time: number): { k: number; at: [number, number, number] } {
  const q = p[who];
  const k = (1 - Math.cos((2 * Math.PI * (time - (who === "second" ? BROTHER : 0))) / q.period)) / 2;
  return { k, at: swing(q.near, q.far, k) };
}

// ------------------------------------------------------------------ the thunder run

/** Where the nth thing down it goes: 0 all the way, 1 into the net, 2 into the bucket. (Each set of points flips as it's gone over, and only what gets by the first set reaches the second.) */
export const turning = (n: number) => [0, 1, 2, 1][((n % 4) + 4) % 4];
/** Which cannonball went in last, and how long ago. */
export function cannonballAt(p: Pick<ThunderPiece, "every">, time: number) {
  const n = Math.floor(time / p.every);
  return { n, since: time - n * p.every };
}
/** How far along its lengths a ball is, `u` of the way through its ride: which length, and how far down that. */
export function downRun(p: Pick<ThunderPiece, "way" | "net" | "bucket">, where: number, u: number): [number, number, number] {
  const way = where === 1 ? [p.way[0], p.way[1], p.net] : where === 2 ? [p.way[0], p.way[1], p.way[2], p.bucket] : p.way;
  const s = Math.min(way.length - 1.0001, u * (p.way.length - 1));
  const i = Math.floor(s);
  const k = s - i;
  return [0, 1, 2].map((j) => way[i][j] + (way[i + 1][j] - way[i][j]) * k) as [number, number, number];
}
