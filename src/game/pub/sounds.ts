// What the pub sounds like: a low murmur of company, the fire, and the odd
// thing going on across the room (a pint being pulled, a shot on the pool
// table, a dart going in). Quiet and unhurried, so there's room between them.
//
// Each sound is made up once as a short recording, then played now and then at
// a slightly different speed so no two are quite alike. ambience.ts plays them.
import type { Kit } from "../haunted/score";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

/** Bring a recording's loudest moment to `peak`. */
function level(d: Float32Array, peak: number) {
  let top = 0;
  for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]));
  if (top > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / top;
}

/** Add a struck note that dies away: frequency, loudness, and how long it rings (seconds). */
function ring(d: Float32Array, rate: number, at: number, f: number, vol: number, fall: number, bend = 0) {
  const i0 = Math.floor(at * rate);
  const n = Math.min(d.length - i0, Math.floor(fall * 7 * rate));
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    phase += (TAU * f * (1 + bend * (t / fall))) / rate;
    d[i0 + i] += Math.sin(phase) * vol * Math.exp(-t / fall) * Math.min(1, t / 0.0006);
  }
}

/** Add a dull knock or scrape: noise with the top rolled off at `cut` Hz. */
function thump(d: Float32Array, rate: number, at: number, cut: number, vol: number, fall: number) {
  const i0 = Math.floor(at * rate);
  const n = Math.min(d.length - i0, Math.floor(fall * 7 * rate));
  const k = 1 - Math.exp((-TAU * cut) / rate);
  let a = 0;
  let b = 0;
  for (let i = 0; i < n; i++) {
    a += (Math.random() * 2 - 1 - a) * k;
    b += (a - b) * k;
    d[i0 + i] += (b / Math.sqrt(k)) * vol * Math.exp(-i / rate / fall);
  }
}

// ---------------------------------------------------------------- recordings that loop

/**
 * Three quiet conversations, each further off than the last. In each, one person
 * talks at a time, in phrases, with a pause before the other answers. The
 * voices are soft and rounded, and glide from one sound to the next: it's the
 * rise and fall of talk that carries, not the words.
 */
export function murmur(d: Float32Array, rate: number) {
  for (let table = 0; table < 3; table++) {
    const people = [rnd(95, 120), table === 1 ? rnd(165, 190) : rnd(120, 140)];
    let who = 0;
    let at = table * rnd(1.5, 3);
    while (at * rate < d.length) {
      const long = rnd(1.2, 3.4);
      say(d, rate, at, long, people[who], [1, 0.65, 0.45][table]);
      at += long + rnd(0.5, 2.4);
      if (Math.random() < 0.75) who = 1 - who;
    }
  }
  level(d, 0.8);
}

function say(d: Float32Array, rate: number, at: number, long: number, pitch: number, vol: number) {
  const i0 = Math.floor(at * rate);
  const n = Math.min(d.length - i0, Math.floor(long * rate));
  const near = 1 - Math.exp(-1 / (rate * 0.035)); // how fast the mouth moves
  const round = 1 - Math.exp((-TAU * 320) / rate);
  const mouth = [500, 1200];
  const want = [500, 1200];
  const y = [0, 0, 0, 0];
  const c = [0, 0];
  let phase = 0;
  let soft = 0;
  let loud = 0;
  let wantLoud = 0;
  let tune = 1;
  let wantTune = 1;
  let left = 0;
  let open = true;
  for (let i = 0; i < n; i++) {
    if (left-- <= 0) {
      // Open on a vowel, then nearly shut for the consonant after it.
      open = !open;
      left = Math.floor(rate * (open ? rnd(0.09, 0.2) : rnd(0.04, 0.08)));
      wantLoud = open ? rnd(0.55, 1) : rnd(0.08, 0.25);
      if (open) {
        want[0] = rnd(320, 620);
        want[1] = rnd(850, 1500);
        wantTune = rnd(0.93, 1.1);
      }
    }
    loud += (wantLoud - loud) * near;
    tune += (wantTune - tune) * near * 0.4;
    // Everyone's voice drops towards the end of a sentence.
    phase += (pitch * tune * (1.08 - 0.2 * (i / n))) / rate;
    if (phase > 1) phase -= 1;
    const breath = (Math.random() * 2 - 1) * 0.4;
    soft += (phase * 2 - 1 + breath - soft) * round;
    const ends = Math.min(1, i / (rate * 0.08), (n - i) / (rate * 0.2));
    let out = 0;
    for (let k = 0; k < 2; k++) {
      mouth[k] += (want[k] - mouth[k]) * near;
      const q = k ? 0.93 : 0.95;
      if (i % 16 === 0) c[k] = 2 * q * Math.cos((TAU * mouth[k]) / rate);
      const v = soft * 0.06 + c[k] * y[k * 2] - q * q * y[k * 2 + 1];
      y[k * 2 + 1] = y[k * 2];
      y[k * 2] = v;
      out += v * (k ? 0.5 : 1);
    }
    d[i0 + i] += out * loud * ends * vol;
  }
}

/** Logs burning: little ticks that come in flurries, mostly faint, with a sharper crack here and there. */
export function crackle(d: Float32Array, rate: number) {
  const seconds = d.length / rate;
  let t = 0;
  let busy = 5;
  let until = 0;
  while (t < seconds - 0.1) {
    if (t > until) {
      busy = Math.random() < 0.3 ? rnd(14, 26) : rnd(2, 7);
      until = t + (busy > 10 ? rnd(0.2, 0.7) : rnd(0.8, 2.5));
    }
    t += -Math.log(1 - Math.random()) / busy;
    if (t > seconds - 0.1) break;
    const loud = 0.06 + 0.94 * Math.random() ** 5;
    thump(d, rate, t, rnd(1800, 6000), loud * 0.5, rnd(0.0008, 0.004));
    ring(d, rate, t, rnd(700, 2600), loud * 0.35, rnd(0.001, 0.004));
  }
  level(d, 0.9);
}

// ---------------------------------------------------------------- recordings that play once

/**
 * Pulling a pint: three long strokes of the hand pump, the beer going in each
 * time. It's the bubbles you hear, and they rise in pitch as the glass fills.
 * Then it's put down on the bar.
 */
const PINT = 5.6;
function pint(d: Float32Array, rate: number) {
  const strokes = [[0.15, 1.15], [1.65, 1.15], [3.15, 0.95]];
  const poured = strokes.reduce((s, [, l]) => s + l, 0);
  let full = 0;
  for (const [at, long] of strokes) {
    const i0 = Math.floor(at * rate);
    const n = Math.floor(long * rate);
    let y1 = 0;
    let y2 = 0;
    let slow = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const fill = (full + long * k) / poured;
      const f = 420 + 900 * fill ** 1.6;
      const flow = Math.min(1, k / 0.12, (1 - k) / 0.25);
      slow += (Math.random() * 2 - 1 - slow) * 0.02;
      // The rush of it, ringing in the empty part of the glass.
      const x = (Math.random() * 2 - 1) * (0.045 + Math.abs(slow) * 0.25);
      const y = x + 2 * 0.975 * Math.cos((TAU * f) / rate) * y1 - 0.975 * 0.975 * y2;
      y2 = y1;
      y1 = y;
      d[i0 + i] += (y * 0.2 + x * 0.35) * flow;
      if (Math.random() < (75 * flow) / rate) ring(d, rate, at + i / rate, f * rnd(0.75, 1.7), rnd(0.03, 0.16) * flow, rnd(0.006, 0.018), 0.05);
    }
    // The pump handle going back.
    thump(d, rate, at + long + 0.12, 500, 0.16, 0.02);
    full += long;
  }
  setDown(d, rate, 4.95);
  level(d, 0.8);
}

/** A full glass put down on wood. */
function setDown(d: Float32Array, rate: number, at: number) {
  thump(d, rate, at, 420, 0.5, 0.03);
  ring(d, rate, at, 190, 0.3, 0.035);
  ring(d, rate, at, 1240, 0.05, 0.03);
}

/** Two pool balls meeting: a hard, dry click. */
function click(d: Float32Array, rate: number, at: number, vol: number) {
  const f = rnd(2300, 2700);
  ring(d, rate, at, f, vol, 0.006);
  ring(d, rate, at, f * 1.83, vol * 0.45, 0.004);
  thump(d, rate, at, 3500, vol * 0.4, 0.002);
}

/** A shot: the tip on the cue ball, the click, then off a cushion or down a pocket. */
const SHOT = 2.8;
const shot = (potted: boolean) => (d: Float32Array, rate: number) => {
  ring(d, rate, 0.02, 760, 0.3, 0.009);
  thump(d, rate, 0.02, 1300, 0.3, 0.006);
  const hit = rnd(0.32, 0.5);
  click(d, rate, hit, 0.8);
  if (potted) {
    const drop = hit + 0.5;
    thump(d, rate, drop, 380, 0.5, 0.03);
    click(d, rate, drop + 0.12, 0.16);
    // Away down the ball return, and up against the others.
    const i0 = Math.floor((drop + 0.2) * rate);
    const n = Math.floor(1.1 * rate);
    let a = 0;
    let b = 0;
    for (let i = 0; i < n && i0 + i < d.length; i++) {
      a += (Math.random() * 2 - 1 - a) * 0.09;
      b += (a - b) * 0.09;
      d[i0 + i] += b * 0.5 * Math.sin((Math.PI * i) / n) * (0.7 + 0.3 * Math.sin((TAU * 13 * i) / rate));
    }
    click(d, rate, drop + 1.3, 0.2);
  } else {
    thump(d, rate, hit + 0.45, 260, 0.45, 0.04);
    click(d, rate, hit + 0.95, 0.22);
  }
  level(d, 0.8);
};

/** Three darts, one after another, into the board. */
const DARTS = 3.6;
function darts(d: Float32Array, rate: number) {
  let at = 0.05;
  for (let i = 0; i < 3; i++) {
    const v = rnd(0.7, 1);
    thump(d, rate, at, 900, 0.6 * v, 0.012);
    ring(d, rate, at, rnd(230, 280), 0.4 * v, 0.03);
    if (Math.random() < 0.3) ring(d, rate, at, 3100, 0.05, 0.04); // clipped the wire
    at += rnd(0.95, 1.3);
  }
  level(d, 0.8);
}

/** Glasses touched together. */
const CHEERS = 0.9;
function cheers(d: Float32Array, rate: number) {
  for (const [at, v] of [[0.01, 1], [0.01 + rnd(0.09, 0.16), 0.5]]) {
    const f = rnd(1750, 2150);
    ring(d, rate, at, f, 0.5 * v, 0.07);
    ring(d, rate, at, f * 1.52, 0.2 * v, 0.045);
    ring(d, rate, at, f * 2.31, 0.1 * v, 0.025);
  }
  level(d, 0.8);
}

const PUT_DOWN = 0.5;
const putDown = (d: Float32Array, rate: number) => {
  setDown(d, rate, 0.01);
  level(d, 0.8);
};

// ---------------------------------------------------------------- the room

/** How a room full of wood and carpet answers: short, and duller as it dies. */
export function roomEcho(d: Float32Array, rate: number) {
  let y = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const k = 1 - Math.exp((-TAU * (3200 * Math.exp(-t / 0.16) + 350)) / rate);
    y += (Math.random() * 2 - 1 - y) * k;
    d[i] = y * Math.exp(-t / 0.11);
  }
}

export type PubSound = "pint" | "shot" | "darts" | "cheers" | "putDown";

/** Now and then (`every` so many seconds), one of these somewhere in the room. */
export function pubSound(kit: Kit, sound: PubSound, every: [number, number], vol: number, pan?: number) {
  const make: Record<PubSound, () => AudioBuffer[]> = {
    pint: () => [kit.record("pub-pint", PINT, pint)],
    shot: () => [kit.record("pub-shot", SHOT, shot(false)), kit.record("pub-pot", SHOT, shot(true))],
    darts: () => [kit.record("pub-darts", DARTS, darts)],
    cheers: () => [kit.record("pub-cheers", CHEERS, cheers)],
    putDown: () => [kit.record("pub-putdown", PUT_DOWN, putDown)],
  };
  // Made now, as the hole loads, so there's no hitch in the middle of a putt.
  const takes = make[sound]();
  kit.often(every, (t) => {
    const s = kit.ctx.createBufferSource();
    s.buffer = takes[Math.floor(Math.random() * takes.length)];
    s.playbackRate.value = rnd(0.92, 1.08);
    const g = kit.ctx.createGain();
    g.gain.value = vol * rnd(0.6, 1);
    s.connect(g).connect(kit.place(pan ?? rnd(-0.8, 0.8)));
    s.start(t);
  });
}
