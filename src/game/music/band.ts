// The band: plays a course's tune (tunes.ts) in whatever style the place calls
// for (styles.ts). Strings, drums, whistles and synths, all made up on the spot
// like the rest of the sound. The Haunted Mansion has its own (haunted/score.ts).
import type { Kit } from "../haunted/score";
import type { Bar } from "./tunes";

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** (Pitches are semitones from the A above middle C.) */
const hz = (n: number) => 440 * 2 ** (n / 12);

export type Voice =
  | "twang" | "nylon" | "banjo" | "uke" | "pizz"
  | "piano" | "bass"
  | "whistle" | "flute" | "harmonica" | "accordion" | "fiddle" | "brass" | "calliope" | "theremin"
  | "strings" | "pad"
  | "marimba" | "steel" | "vibes" | "celeste" | "tower"
  | "synth" | "chip";
export type Drum = "kick" | "snare" | "brush" | "hat" | "shaker" | "clop" | "clip" | "conga" | "slap" | "tom" | "timpani" | "cymbal" | "pick" | "gong" | "triangle";

/** Evens them out, measured with each of them playing the tune: a plucked string has much less in it than a whistle. */
const LOUD: Record<Voice, number> = {
  twang: 3.5, nylon: 2.2, banjo: 6, uke: 5, pizz: 5, piano: 1.4, bass: 1.6,
  whistle: 0.7, flute: 0.75, harmonica: 0.85, accordion: 1.5, fiddle: 1, brass: 1.45, calliope: 0.8, theremin: 0.7,
  strings: 1.3, pad: 1, marimba: 1.8, steel: 2.2, vibes: 1.6, celeste: 2, tower: 1.5, synth: 1.4, chip: 1.2,
};
/** How loud the tune is. */
const TUNE = 0.05;

/** Somebody in the band, going round and round under the tune. */
export interface Part {
  by: Voice | "drums";
  /**
   * What they play in each bar, as "beat:what" (and "*loudness" if it isn't 1).
   * What: `b` the bass note, `5` the fifth below it, `c` the whole chord, `0` to
   * `5` one note of the chord, going up. For the drums, which drum. "/" goes on
   * to another bar: they're played in turn.
   */
  plays: string;
  vol: number;
  /** How long each note's held, in beats. */
  hold?: number;
  octave?: number;
  pan?: number;
  /** Carries on when everybody else has a rest. */
  stays?: boolean;
}

export interface Style {
  tune: Bar[];
  /** Seconds to a beat. */
  beat: number;
  /** How late an off-beat comes, in beats (0.17 is a proper swing). */
  swing?: number;
  /** Who has the tune, verse by verse (null: nobody). A number after a name is octaves up or down. */
  leads: (Voice | [Voice, number] | null)[];
  parts: Part[];
  /** Bars of rest between verses. */
  rest: number;
  /** Up or down this many semitones. */
  shift?: number;
  /** The echo: seconds, how much of it comes back each time, and how bright it is. */
  echo?: [number, number, number];
  /** Heard through something: a radio, a floor. */
  through?: [BiquadFilterType, number, number];
}

// ------------------------------------------------------------------ recordings

/** A plucked string: a burst of noise going round and round, losing its edge as it goes. Returns the pitch it came out at. */
const pitchOf = (rate: number, f: number, soft: number) => rate / (Math.round(rate / f - soft) + soft);
function string(d: Float32Array, rate: number, f: number, soft: number, bright: number, fall: number, wobble = 0) {
  const n = Math.round(rate / f - soft);
  const loop = new Float32Array(n + 1);
  let y = 0;
  for (let i = 0; i <= n; i++) loop[i] = y += (Math.random() * 2 - 1 - y) * bright;
  // Plucked near one end, which is what makes it twang.
  const at = Math.max(1, Math.round(n * 0.14));
  const first = Float32Array.from(loop, (v, i) => v - loop[(i + at) % (n + 1)]);
  const keep = 0.001 ** (1 / (f * fall));
  let before = 0;
  let p = 0;
  for (let i = 0; i < d.length; i++) {
    const v = first[p % n];
    const next = i < n ? v : ((1 - soft) * v + soft * before) * keep;
    before = v;
    first[p % n] = next;
    p++;
    d[i] = next * (1 - wobble * (0.5 - 0.5 * Math.cos((TAU * 5.2 * i) / rate)));
  }
  finish(d, rate);
}

/** Every recording comes out as loud as the next, with no click at either end. */
function finish(d: Float32Array, rate: number) {
  let mean = 0;
  for (const v of d) mean += v / d.length;
  let top = 0;
  for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs((d[i] -= mean)));
  const edge = Math.floor(rate * 0.001);
  const tail = Math.floor(Math.min(rate * 0.08, d.length * 0.2));
  for (let i = 0; i < d.length; i++) d[i] *= (Math.min(1, i / edge, (d.length - i) / tail) / (top || 1));
}

/** Something struck: a few pure notes together, each dying away (times the pitch, how loud, how many seconds). */
function struck(d: Float32Array, rate: number, f: number, notes: [number, number, number][], bend = 1) {
  for (const [k, v, l] of notes) {
    if (f * k > rate * 0.45) continue;
    const die = Math.exp(-7 / (l * rate));
    const settle = Math.exp(-1 / (0.02 * rate));
    const n = Math.min(d.length, Math.ceil(l * 1.2 * rate));
    let phase = 0;
    let loud = v;
    let off = bend - 1;
    for (let i = 0; i < n; i++) {
      phase += (TAU * f * k * (1 + off)) / rate;
      d[i] += Math.sin(phase) * loud;
      loud *= die;
      off *= settle;
    }
  }
}

/** An upright piano that could do with a visit from the tuner. */
function hammer(d: Float32Array, rate: number, f: number) {
  const notes: [number, number, number][] = [];
  for (let k = 1; k <= 9; k++) {
    const v = (1 / k ** 1.25) * (k === 7 ? 0.3 : 1);
    const l = 7 / (1 + k * 0.45) / (f / 262) ** 0.4;
    const g = k * Math.sqrt(1 + 0.0005 * k * k);
    notes.push([g, v * 0.75, l], [g * 1.0022, v * 0.75, l], [g, v * 0.4, l * 3]);
  }
  struck(d, rate, f, notes);
  finish(d, rate);
}

/** A puff of noise, for the drums: what it's filtered to (Hz, and how narrow), how loud and how long. */
function puff(d: Float32Array, rate: number, kind: "low" | "band" | "high", f: number, dur: number, v: number, attack = 0.002, q = 0.8) {
  const w = 2 * Math.sin((Math.PI * Math.min(f, rate / 6.5)) / rate);
  let low = 0;
  let band = 0;
  const n = Math.min(d.length, Math.ceil((attack + dur) * rate));
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    low += w * band;
    const high = Math.random() * 2 - 1 - low - band / q;
    band += w * high;
    d[i] += (kind === "low" ? low : kind === "band" ? band : high) * v * Math.min(1, t / attack) * Math.exp((-7 * Math.max(0, t - attack)) / dur);
  }
}
/** A skin or a block of wood: a note that drops as it's hit. */
function thump(d: Float32Array, rate: number, f0: number, f1: number, dur: number, v: number) {
  struck(d, rate, f1, [[1, v, dur], [2.01, v * 0.12, dur * 0.4]], f0 / f1);
}

/** Each drum: how long, how to make it, and how loud it is against the others. */
const DRUMS: Record<Drum, [number, number, (d: Float32Array, rate: number) => void]> = {
  kick: [0.2, 1, (d, r) => { thump(d, r, 200, 95, 0.18, 1); puff(d, r, "low", 500, 0.03, 0.4); }],
  snare: [0.2, 0.6, (d, r) => { thump(d, r, 250, 180, 0.09, 0.5); puff(d, r, "high", 1500, 0.14, 0.5); }],
  brush: [0.24, 0.4, (d, r) => puff(d, r, "band", 3000, 0.18, 1, 0.03, 0.6)],
  hat: [0.06, 0.35, (d, r) => puff(d, r, "high", 6500, 0.045, 1)],
  shaker: [0.1, 0.35, (d, r) => puff(d, r, "high", 5200, 0.06, 1, 0.018)],
  clop: [0.1, 1, (d, r) => { thump(d, r, 640, 490, 0.07, 1); puff(d, r, "band", 900, 0.03, 0.3, 0.001, 2); }],
  clip: [0.08, 0.8, (d, r) => { thump(d, r, 880, 710, 0.05, 1); puff(d, r, "band", 1300, 0.025, 0.3, 0.001, 2); }],
  conga: [0.3, 1, (d, r) => { thump(d, r, 255, 192, 0.27, 1); puff(d, r, "low", 900, 0.02, 0.4); }],
  slap: [0.16, 0.8, (d, r) => { thump(d, r, 410, 335, 0.13, 0.8); puff(d, r, "band", 1900, 0.035, 0.6, 0.001, 1.2); }],
  tom: [0.55, 1, (d, r) => { thump(d, r, 175, 106, 0.5, 1); thump(d, r, 340, 214, 0.18, 0.3); puff(d, r, "low", 700, 0.03, 0.3); }],
  timpani: [1.1, 1, (d, r) => { struck(d, r, 128, [[1, 1, 1.05], [1.5, 0.5, 0.7], [1.99, 0.25, 0.5]], 1.05); puff(d, r, "low", 600, 0.06, 0.4); }],
  cymbal: [1.8, 0.5, (d, r) => { puff(d, r, "high", 4200, 1.7, 0.7); puff(d, r, "band", 2600, 0.8, 0.4); }],
  pick: [0.4, 0.8, (d, r) => { struck(d, r, 2180, [[1, 0.7, 0.35], [1.47, 0.4, 0.24]]); puff(d, r, "band", 3200, 0.02, 0.5, 0.001, 1.5); }],
  gong: [4, 1, (d, r) => { struck(d, r, 148, [[1, 1, 3.8], [1.37, 0.7, 3.2], [2.13, 0.5, 2.4], [2.9, 0.35, 1.5], [4.3, 0.2, 0.8]]); for (let i = 0; i < r * 0.06; i++) d[i] *= i / (r * 0.06); }],
  triangle: [0.8, 0.5, (d, r) => struck(d, r, 4700, [[1, 0.6, 0.75], [1.47, 0.4, 0.5]])],
};

// ------------------------------------------------------------------ playing

export function perform(kit: Kit, s: Style, vol = 1) {
  const { ctx, often, place } = kit;

  // Everybody goes through here, and out by way of the echo.
  const mix = ctx.createGain();
  mix.gain.value = s.through ? vol : 1;
  const outFor = (pan: number) => {
    const g = ctx.createGain();
    if (s.through) g.connect(mix);
    else {
      g.connect(place(pan));
      g.connect(mix);
    }
    g.gain.value = s.through ? 1 : vol;
    return g;
  };
  const [wait, back, cut] = s.echo ?? [0.26, 0.25, 1800];
  const send = ctx.createGain();
  send.gain.value = 0.5;
  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = wait;
  const dull = ctx.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = cut;
  const again = ctx.createGain();
  again.gain.value = back;
  if (s.through) {
    const [type, freq, q] = s.through;
    const wall = ctx.createBiquadFilter();
    wall.type = type;
    wall.frequency.value = freq;
    wall.Q.value = q;
    mix.connect(wall).connect(place(0.25));
    wall.connect(send);
  } else mix.connect(send);
  send.connect(delay).connect(dull).connect(again).connect(delay);
  again.connect(place(-0.5));

  /** One tone control for each player, not one for every note (phones have to play this too). */
  const tone = (to: AudioNode, type: BiquadFilterType, freq: number, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(to);
    return f;
  };

  /** One note: up to `v`, held until `hold`, and gone by `dur`. */
  const osc = (to: AudioNode, t: number, type: OscillatorType, f: number, dur: number, v: number, attack: number, hold = 0, cents = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = cents;
    const g = ctx.createGain();
    const full = t + Math.max(attack, hold);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.setValueAtTime(v, full);
    g.gain.exponentialRampToValueAtTime(0.0001, Math.max(t + dur, full + 0.05));
    o.connect(g).connect(to);
    o.start(t);
    o.stop(Math.max(t + dur, full + 0.05) + 0.03);
    return o;
  };
  const wobble = (o: OscillatorNode, t: number, dur: number, cents: number, rate: number, after = 0.15) => {
    const w = ctx.createOscillator();
    w.frequency.value = rate;
    const d = ctx.createGain();
    d.gain.setValueAtTime(0, t);
    d.gain.linearRampToValueAtTime(cents, t + after + 0.2);
    w.connect(d).connect(o.detune);
    w.start(t);
    w.stop(t + dur + 0.1);
  };

  /** One hiss, thump or breath of noise. */
  const hiss = (to: AudioNode, t: number, type: BiquadFilterType, f: number, dur: number, v: number, attack = 0.002, q = 0.8) => {
    const src = ctx.createBufferSource();
    src.buffer = kit.record("hiss", 2.5, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    });
    const bq = ctx.createBiquadFilter();
    bq.type = type;
    bq.frequency.value = f;
    bq.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    src.connect(bq).connect(g).connect(to);
    src.start(t, rnd(0, 0.7));
    src.stop(t + attack + dur + 0.02);
  };

  type Play = (t: number, n: number, dur: number, v: number) => void;
  /** From recordings of a few notes, each one stretched to reach the notes near it. */
  const sampler = (to: AudioNode, takes: { n: number; f: number; b: AudioBuffer }[], ring: number): Play => (t, n, dur, v) => {
    const take = takes.reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a));
    const src = ctx.createBufferSource();
    src.buffer = take.b;
    src.playbackRate.value = hz(n) / take.f;
    const g = ctx.createGain();
    const off = t + Math.max(dur, 0.1) + ring;
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + Math.max(dur, 0.1));
    g.gain.exponentialRampToValueAtTime(0.0001, off);
    src.connect(g).connect(to);
    src.start(t);
    src.stop(off + 0.02);
  };
  const strung = (name: string, to: AudioNode, notes: number[], soft: number, bright: number, fall: number, ring: number, wob = 0) =>
    sampler(
      to,
      notes.map((n) => ({ n, f: pitchOf(22050, hz(n), soft), b: kit.record(`${name}${n}`, Math.min(2.6, fall), (d, rate) => string(d, rate, hz(n), soft, bright, fall, wob)) })),
      ring,
    );
  const mallet = (name: string, to: AudioNode, seconds: number, notes: [number, number, number][], bend = 1): Play =>
    sampler(
      to,
      [-12, 0, 12].map((n) => ({
        n,
        f: hz(n),
        b: kit.record(`${name}${n}`, seconds, (d, rate) => {
          struck(d, rate, hz(n), notes, bend);
          finish(d, rate);
        }),
      })),
      seconds,
    );
  let slid: number | null = null;

  const players: Record<Voice, (out: AudioNode) => Play> = {
    twang: (out) => strung("twang", tone(out, "lowpass", 3600), [-24, -12, 0], 0.3, 0.75, 2.6, 0.5, 0.3),
    nylon: (out) => strung("nylon", tone(out, "lowpass", 2600), [-24, -12, 0], 0.5, 0.3, 2.2, 0.35),
    banjo: (out) => strung("banjo", tone(out, "highpass", 260), [-12, 0, 12], 0.4, 0.95, 0.9, 0.15),
    uke: (out) => strung("uke", tone(out, "highpass", 200), [-12, 0, 12], 0.5, 0.5, 1, 0.15),
    pizz: (out) => strung("pizz", tone(out, "lowpass", 2200), [-24, -12, 0], 0.5, 0.35, 0.45, 0.1),
    piano: (out) => sampler(out, [-24, -12, 0, 12].map((n) => ({ n, f: hz(n), b: kit.record(`upright${n}`, 2.2, (d, rate) => hammer(d, rate, hz(n))) })), 0.25),
    bass: (out) => {
      const lp = tone(out, "lowpass", 900);
      return (t, n, dur, v) => {
        osc(lp, t, "triangle", hz(n), dur + 0.12, v, 0.008, dur * 0.4);
        osc(lp, t, "sawtooth", hz(n), 0.18, v * 0.35, 0.004);
      };
    },
    // Somebody whistling through his teeth: a clear note, a scoop up to it, and a little breath.
    whistle: (out) => (t, n, dur, v) => {
      const o = osc(out, t, "sine", hz(n), dur + 0.08, v, 0.045, dur * 0.75);
      o.frequency.setValueAtTime(hz(n - 0.8), t);
      o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.07);
      if (dur > 0.45) wobble(o, t, dur, 22, 5.6);
      hiss(out, t, "bandpass", hz(n), Math.min(dur, 0.6), v * 0.7, 0.03, 9);
    },
    flute: (out) => (t, n, dur, v) => {
      const o = osc(out, t, "triangle", hz(n), dur + 0.06, v, 0.04, dur * 0.8);
      osc(out, t, "sine", hz(n + 12), dur, v * 0.18, 0.03, dur * 0.5);
      if (dur > 0.4) wobble(o, t, dur, 16, 5);
      hiss(out, t, "bandpass", hz(n) * 2, 0.08, v * 0.8, 0.01, 2);
    },
    harmonica: (out) => {
      const body = tone(tone(out, "lowpass", 2600), "peaking", 1250, 1.2);
      body.gain.value = 7;
      return (t, n, dur, v) => {
        const o = osc(body, t, "sawtooth", hz(n), dur + 0.1, v * 0.5, 0.07, dur * 0.75);
        o.frequency.setValueAtTime(hz(n - 0.6), t);
        o.frequency.linearRampToValueAtTime(hz(n), t + 0.12);
        osc(body, t, "square", hz(n), dur + 0.06, v * 0.3, 0.09, dur * 0.7, 6);
        if (dur > 0.5) wobble(o, t, dur, 18, 5.2);
      };
    },
    accordion: (out) => {
      const reeds = tone(out, "lowpass", 2300);
      return (t, n, dur, v) => {
        for (const c of [-9, 8]) osc(reeds, t, "sawtooth", hz(n), dur + 0.05, v * 0.42, 0.035, dur * 0.85, c);
        osc(reeds, t, "square", hz(n - 12), dur + 0.03, v * 0.16, 0.05, dur * 0.8);
      };
    },
    fiddle: (out) => {
      const box = tone(tone(out, "lowpass", 3400), "peaking", 950, 1);
      box.gain.value = 5;
      return (t, n, dur, v) => {
        const o = osc(box, t, "sawtooth", hz(n), dur + 0.08, v * 0.7, dur < 0.3 ? 0.025 : 0.07, dur * 0.8);
        if (dur > 0.3) wobble(o, t, dur, 20, 5.8);
      };
    },
    brass: (out) => (t, n, dur, v) => {
      // It opens up as it's blown.
      const lp = tone(out, "lowpass", 500);
      lp.frequency.setValueAtTime(500, t);
      lp.frequency.linearRampToValueAtTime(700 + hz(n) * 2.6, t + 0.09);
      lp.frequency.linearRampToValueAtTime(500 + hz(n) * 1.5, t + Math.max(0.12, dur));
      for (const c of [-5, 5]) osc(lp, t, "sawtooth", hz(n), dur + 0.08, v * 0.5, 0.035, dur * 0.7, c);
    },
    // A fairground organ.
    calliope: (out) => (t, n, dur, v) => {
      for (const [k, w] of [[0, 1], [12, 0.45], [19, 0.2]]) osc(out, t, "triangle", hz(n + k), dur * 0.85 + 0.04, v * w, 0.015, dur * 0.7, k ? 5 : -4);
      hiss(out, t, "bandpass", hz(n) * 3, 0.03, v * 0.5, 0.004, 1.5);
    },
    theremin: (out) => (t, n, dur, v) => {
      const o = osc(out, t, "sine", hz(slid ?? n), dur + 0.2, v, 0.09, dur * 0.8);
      o.frequency.setValueAtTime(hz(slid ?? n), t);
      o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.13);
      slid = n;
      wobble(o, t, dur + 0.1, 26, 5.8, 0.05);
    },
    strings: (out) => {
      const desk = tone(out, "lowpass", 1500);
      return (t, n, dur, v) => {
        for (const c of [-8, 7]) osc(desk, t, "sawtooth", hz(n), dur * 1.2, v * 0.5, Math.min(0.5, dur * 0.35), dur * 0.75, c);
      };
    },
    pad: (out) => {
      const soft = tone(out, "lowpass", 800);
      return (t, n, dur, v) => {
        osc(soft, t, "sawtooth", hz(n), dur * 1.4, v * 0.45, dur * 0.4, dur * 0.8, -6);
        osc(soft, t, "triangle", hz(n), dur * 1.4, v * 0.8, dur * 0.4, dur * 0.8, 7);
      };
    },
    marimba: (out) => mallet("marimba", out, 0.6, [[1, 1, 0.55], [3.93, 0.3, 0.13], [9.5, 0.12, 0.035]]),
    // An oil drum, a little sharp as it's struck.
    steel: (out) => mallet("steel", out, 0.95, [[1, 1, 0.9], [2.003, 0.6, 0.65], [2.99, 0.28, 0.34], [4.1, 0.16, 0.1]], 1.012),
    vibes: (out) => mallet("vibes", out, 1.8, [[0.998, 1, 1.7], [1.004, 0.5, 1.7], [4, 0.2, 0.25]]),
    celeste: (out) => mallet("celeste", out, 1.3, [[1, 1, 1.2], [2.76, 0.22, 0.45], [4, 0.16, 0.2]]),
    /** A church bell, over the rooftops. */
    tower: (out) => mallet("tower", out, 4, [[0.5, 0.5, 4], [1, 1, 3.2], [1.19, 0.6, 2.4], [2, 0.6, 1.6], [3.01, 0.2, 0.7]]),
    synth: (out) => {
      const lp = tone(out, "lowpass", 1500, 3);
      return (t, n, dur, v) => {
        osc(lp, t, "sawtooth", hz(n), dur + 0.12, v * 0.6, 0.006, dur * 0.4, -6);
        osc(lp, t, "square", hz(n), dur + 0.08, v * 0.4, 0.006, dur * 0.3, 6);
      };
    },
    chip: (out) => {
      const lp = tone(out, "lowpass", 4200);
      return (t, n, dur, v) => void osc(lp, t, "square", hz(n), dur * 0.8 + 0.02, v * 0.5, 0.002, dur * 0.7);
    },
  };

  const drum = (out: AudioNode, name: Drum) => {
    const [seconds, loud, make] = DRUMS[name];
    const b = kit.record(`drum-${name}`, seconds, (d, rate) => {
      make(d, rate);
      finish(d, rate);
    });
    return (t: number, v: number) => {
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = rnd(0.97, 1.03);
      const g = ctx.createGain();
      g.gain.value = v * loud;
      src.connect(g).connect(out);
      src.start(t);
    };
  };

  // Everybody sits down and gets their music out.
  const beats = s.tune[0].beats;
  const parts = s.parts.map((p) => {
    const out = outFor(p.pan ?? 0);
    const bars = p.plays.split("/").map((bar) =>
      bar.trim().split(/\s+/).filter(Boolean).map((h) => {
        const [, b, what, v] = h.match(/^([\d.]+):(\w+)(?:\*([\d.]+))?$/)!;
        return { b: +b, what, v: v ? +v : 1 };
      }),
    );
    return p.by === "drums" ? { ...p, bars, drums: new Map(bars.flat().map((h) => [h.what, drum(out, h.what as Drum)])), play: null } : { ...p, bars, drums: null, play: players[p.by](out) };
  });
  const front = outFor(0);
  const cast = new Map<Voice, Play>();
  for (const l of s.leads) {
    const who = Array.isArray(l) ? l[0] : l;
    if (who && !cast.has(who)) cast.set(who, players[who](front));
  }

  const shift = s.shift ?? 0;
  const when = (t: number, b: number) => t + (b + (s.swing && b % 1 > 0.4 && b % 1 < 0.6 ? s.swing : 0)) * s.beat;
  /** Nobody's a machine. */
  const human = () => rnd(0, 0.012);
  const verse = s.tune.length + s.rest;
  let n = 0;
  often([beats * s.beat, beats * s.beat], (t) => {
    const k = n % verse;
    const lead = s.leads[Math.floor(n / verse) % s.leads.length];
    const resting = k >= s.tune.length;
    const bar = s.tune[resting ? s.tune.length - 1 : k];
    for (const p of parts) {
      if (resting && !p.stays) continue;
      const up = shift + (p.octave ?? 0) * 12;
      for (const { b, what, v } of p.bars[n % p.bars.length]) {
        const at = when(t, b) + human();
        const loud = p.vol * v * rnd(0.86, 1);
        if (p.drums) {
          p.drums.get(what)!(at, loud);
          continue;
        }
        const notes = what === "b" ? [bar.bass] : what === "5" ? [bar.bass + (bar.bass > -23 ? -5 : 7)] : what === "c" ? bar.chord : [bar.chord[+what % bar.chord.length] + 12 * Math.floor(+what / bar.chord.length)];
        // (A chord's strummed, just.)
        notes.forEach((q, i) => p.play!(at + i * 0.011, q + up, (p.hold ?? 1) * s.beat, loud * LOUD[p.by as Voice]));
      }
    }
    if (!resting && lead) {
      const [who, oct] = Array.isArray(lead) ? lead : [lead, 0];
      const play = cast.get(who)!;
      for (const [b, p, l] of bar.tune) play(when(t, b) + human(), p + shift + oct * 12, l * s.beat * 0.94, TUNE * LOUD[who] * rnd(0.88, 1));
    }
    n++;
  });
}
