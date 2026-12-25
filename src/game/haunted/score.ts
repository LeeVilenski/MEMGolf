// The Haunted Mansion's music, and the things that go bump in it. One creeping
// tune in D minor turns up all over the house, played by whatever would play it
// there: plucked strings in the halls, glass bells in the crypt, the works of
// the clock. On the roof at daybreak it comes out in the major.
//
// All made up as it goes, like the rest of the background sound (ambience.ts).

/** What ambience.ts lends us to play with. */
export interface Kit {
  ctx: BaseAudioContext;
  /** Where everything goes (put `pan` of the way to one side). */
  place: (pan: number) => AudioNode;
  often: (every: [number, number], go: (t: number) => void) => void;
  note: (t: number, type: OscillatorType, f0: number, f1: number, dur: number, vol: number, pan?: number, attack?: number) => void;
  puff: (t: number, type: BiquadFilterType, freq: number, dur: number, vol: number, pan?: number, attack?: number, q?: number) => void;
  /** A recording, made once and kept. */
  record: (name: string, seconds: number, fill: (d: Float32Array, rate: number) => void) => AudioBuffer;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const hz = (n: number) => 440 * 2 ** (n / 12);
const side = () => rnd(-0.9, 0.9);

// ------------------------------------------------------------------ the tune

type Note = [beat: number, pitch: number, length: number];
interface Bar {
  bass: number;
  chord: number[];
  tune: Note[];
}
// (Pitches are semitones from the A above middle C.)
const MINOR: Bar[] = [
  { bass: -19, chord: [-7, -4, 0], tune: [[0, 0, 0.5], [0.5, 1, 0.5], [1, 0, 1], [2, 5, 2]] },
  { bass: -19, chord: [-7, -4, 0], tune: [[0, 8, 0.5], [0.5, 7, 0.5], [1, 5, 1], [2, 4, 2]] },
  { bass: -23, chord: [-7, -4, 1], tune: [[0, 1, 0.5], [0.5, 2, 0.5], [1, 1, 1], [2, 8, 2]] },
  { bass: -24, chord: [-8, -5, -2], tune: [[0, 7, 0.5], [0.5, 8, 0.5], [1, 7, 1], [2, 4, 1], [3, 0, 1]] },
  { bass: -19, chord: [-7, -4, 0], tune: [[0, 0, 0.5], [0.5, 1, 0.5], [1, 0, 1], [2, 5, 2]] },
  { bass: -14, chord: [-11, -7, -2], tune: [[0, 10, 0.5], [0.5, 8, 0.5], [1, 7, 1], [2, 10, 1], [3, 13, 1]] },
  { bass: -24, chord: [-8, -5, -2], tune: [[0, 12, 1], [1, 11, 0.5], [1.5, 10, 0.5], [2, 7, 1], [3, 4, 1]] },
  { bass: -19, chord: [-7, -4, 0], tune: [[0, 5, 3]] },
];
/** The same tune with the sun on it. */
const MAJOR: Bar[] = [
  { bass: -19, chord: [-7, -3, 0], tune: [[0, 0, 0.5], [0.5, 2, 0.5], [1, 0, 1], [2, 5, 2]] },
  { bass: -22, chord: [-10, -7, -3], tune: [[0, 9, 0.5], [0.5, 7, 0.5], [1, 5, 1], [2, 2, 2]] },
  { bass: -14, chord: [-10, -7, -2], tune: [[0, 2, 0.5], [0.5, 5, 0.5], [1, 2, 1], [2, 10, 2]] },
  { bass: -24, chord: [-8, -5, 0], tune: [[0, 7, 0.5], [0.5, 9, 0.5], [1, 7, 1], [2, 4, 1], [3, 0, 1]] },
  { bass: -19, chord: [-7, -3, 0], tune: [[0, 0, 0.5], [0.5, 2, 0.5], [1, 0, 1], [2, 5, 2]] },
  { bass: -14, chord: [-10, -7, -2], tune: [[0, 10, 0.5], [0.5, 9, 0.5], [1, 7, 1], [2, 10, 1], [3, 14, 1]] },
  { bass: -24, chord: [-8, -5, 0], tune: [[0, 12, 1], [1, 10, 1], [2, 7, 1], [3, 4, 1]] },
  { bass: -19, chord: [-7, -3, 0], tune: [[0, 5, 3]] },
];

export type Style = "tiptoe" | "outside" | "deep" | "bubbling" | "dusty" | "bells" | "works" | "dawn";

/** Seconds to a beat; how loud the plucked bass and chords, the held strings, the bells and the wailing saw are; how many bars it rests after eight; and a clock ticking along with it, if there is one. */
const STYLES: Record<Style, { beat: number; pluck: number; strings: number; bells: number; saw: number; rest: number; major?: boolean; tick?: number }> = {
  tiptoe: { beat: 0.58, pluck: 1, strings: 0.55, bells: 0.5, saw: 0.8, rest: 2, tick: 0.013 },
  outside: { beat: 0.64, pluck: 0.55, strings: 0.8, bells: 0, saw: 1, rest: 3 },
  deep: { beat: 0.8, pluck: 0.4, strings: 1, bells: 0.9, saw: 0, rest: 2 },
  bubbling: { beat: 0.46, pluck: 0.8, strings: 0.6, bells: 0.8, saw: 0.6, rest: 2 },
  dusty: { beat: 0.66, pluck: 0.4, strings: 0.7, bells: 1, saw: 0.6, rest: 2 },
  bells: { beat: 0.6, pluck: 0.6, strings: 0.9, bells: 1, saw: 0, rest: 2 },
  works: { beat: 0.5, pluck: 1.1, strings: 0.5, bells: 0.7, saw: 0.5, rest: 2, tick: 0.035 },
  dawn: { beat: 0.62, pluck: 0.8, strings: 1.1, bells: 0.9, saw: 0, rest: 1, major: true },
};

/** The band against everything else: over the wind, under the golf. */
const MUSIC = 1.8;

export function music(kit: Kit, style: Style, vol = 1) {
  const { ctx, often, place } = kit;
  const s = STYLES[style];
  vol *= MUSIC;
  const bars = s.major ? MAJOR : MINOR;
  // A big empty room for it to play in: an echo that comes back duller each time.
  const room = ctx.createGain();
  const wait = ctx.createDelay(1);
  wait.delayTime.value = 0.34;
  const dull = ctx.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = 1500;
  const again = ctx.createGain();
  again.gain.value = 0.42;
  room.connect(place(0));
  room.connect(wait).connect(dull).connect(again).connect(wait);
  again.connect(place(0.5));

  // One tone control for each section of the band, not one for every note (phones have to play this too).
  const section = (cut: number) => {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cut;
    lp.connect(room);
    return lp;
  };
  const [plucked, held] = [section(1300), section(620)];

  /** One note, swelling to `v` and dying away. */
  const voice = (t: number, type: OscillatorType, f: number, dur: number, v: number, to: AudioNode, attack: number, hold: number, cents = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = cents;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * vol, t + attack);
    g.gain.setValueAtTime(v * vol, t + Math.max(attack, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  };
  const pluck = (t: number, n: number, v: number) => {
    voice(t, "triangle", hz(n), 0.42, v, plucked, 0.004, 0);
    voice(t, "sawtooth", hz(n), 0.16, v * 0.3, plucked, 0.003, 0);
  };
  const bell = (t: number, n: number, v: number) => {
    voice(t, "sine", hz(n), 1.7, v, room, 0.003, 0);
    voice(t, "sine", hz(n) * 2.76, 0.6, v * 0.28, room, 0.002, 0);
  };
  /** A musical saw (or somebody wailing): slides up to the note and wobbles on it. */
  let last = 0;
  const saw = (t: number, n: number, dur: number, v: number) => {
    const o = voice(t, "sine", hz(last || n), dur + 0.25, v, room, 0.09, dur * 0.7);
    o.frequency.setValueAtTime(hz(last || n), t);
    o.frequency.exponentialRampToValueAtTime(hz(n), t + 0.1);
    last = n;
    const w = ctx.createOscillator();
    w.frequency.value = 5.4;
    const d = ctx.createGain();
    d.gain.setValueAtTime(0, t);
    d.gain.linearRampToValueAtTime(20, t + Math.min(0.5, dur));
    w.connect(d).connect(o.detune);
    w.start(t);
    w.stop(t + dur + 0.3);
  };

  const len = s.beat * 4;
  let n = 0;
  often([len, len], (t) => {
    const k = n % (8 + s.rest);
    const verse = Math.floor(n / (8 + s.rest));
    n++;
    const resting = k >= 8;
    const bar = bars[resting ? 7 : k];
    if (s.tick) [0, 2].forEach((b) => kit.note(t + b * s.beat, "triangle", b ? 760 : 610, b ? 660 : 540, 0.045, s.tick!, -0.5, 0.001));
    // The strings hold on through the rests.
    for (const c of bar.chord) for (const cents of [-7, 7]) voice(t, "sawtooth", hz(c), len * 1.25, 0.006 * s.strings, held, len * 0.4, len * 0.75, cents);
    if (resting) {
      if (k === 8) pluck(t, bar.bass + 12, 0.05 * s.pluck);
      return;
    }
    // On tiptoe: bass, chord, bass, chord.
    [0, 2].forEach((b) => pluck(t + b * s.beat, b ? bar.bass + 19 : bar.bass + 12, 0.075 * s.pluck));
    [1, 3].forEach((b) => bar.chord.forEach((c) => pluck(t + b * s.beat, c, 0.024 * s.pluck)));
    // The first verse is the bells', the next the saw's, then nobody's, then both.
    const turn = verse % 4;
    const tune = (v: number, play: (t: number, n: number, d: number, v: number) => void) => bar.tune.forEach(([b, p, l]) => play(t + b * s.beat, p, l * s.beat, v));
    const [bells, wail] = [s.bells > 0, s.saw > 0];
    if (bells && (turn === 0 || turn === 3 || (!wail && turn === 1))) tune(0.03 * s.bells, (t, n, _, v) => bell(t, n + 12, v));
    if (wail && (turn === 1 || turn === 3 || (!bells && turn === 0))) tune(0.026 * s.saw, saw);
    // Something small running about on its own.
    if (turn === 2 && k % 2) [0, 0.5, 1, 1.5].forEach((b, i) => bell(t + (2 + b) * s.beat, bar.chord[i % bar.chord.length] + 24, 0.012));
  });
}

// ------------------------------------------------------------------ things that go bump

/**
 * A voice, sung through two filters (that's all a vowel is). `at` says what it's
 * doing at each moment: pitch, loudness, the two vowel notes, how breathy.
 */
export const sing = (d: Float32Array, rate: number, at: (t: number) => { f: number; v: number; a: number; b: number; breath: number }) => {
  const y = [0, 0, 0, 0];
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const s = at(i / rate);
    phase = (phase + s.f / rate) % 1;
    const x = ((phase * 2 - 1) * (1 - s.breath) + (Math.random() * 2 - 1) * s.breath) * s.v;
    const [q1, q2] = [0.985, 0.978];
    const y1 = x * 0.04 + 2 * q1 * Math.cos((2 * Math.PI * s.a) / rate) * y[0] - q1 * q1 * y[1];
    const y2 = x * 0.04 + 2 * q2 * Math.cos((2 * Math.PI * s.b) / rate) * y[2] - q2 * q2 * y[3];
    [y[1], y[0], y[3], y[2]] = [y[0], y1, y[2], y2];
    d[i] = (y1 + y2 * 0.9) * 0.8;
  }
  // All the same loudness, whatever the vowels did.
  let top = 0;
  for (const v of d) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] /= top || 1;
};

export type Bump = "cackle" | "chuckle" | "ghost" | "boards" | "steps" | "thunder" | "door" | "chains" | "whispers" | "bats";

/** (Evened out by measuring them: a whisper has much less in it than a door.) */
const LOUD: Record<Bump, number> = { cackle: 1.15, chuckle: 1.7, ghost: 1.1, boards: 1.6, steps: 1.7, thunder: 2.3, door: 1.3, chains: 3.6, whispers: 3.4, bats: 4 };

export function bumps(kit: Kit, every: [number, number], list: Bump[], level = 1) {
  let vol = level;
  const { ctx, place, note, puff, record, often } = kit;
  /** Play a recording, a long way off (with the echo of the passage it's in). */
  const far = (t: number, b: AudioBuffer, v: number, pan: number, rate: number, cut: number) => {
    [1, 0.4, 0.18].forEach((k, i) => {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.playbackRate.value = rate;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = cut * (1 - i * 0.25);
      const g = ctx.createGain();
      g.gain.value = v * k * vol;
      s.connect(lp).connect(g).connect(place(i % 2 ? -pan : pan));
      s.start(t + i * 0.27);
    });
  };
  const play: Record<Bump, (t: number) => void> = {
    // "Eee-hee-hee-hee-hee": higher first, then tumbling down.
    cackle: (t) =>
      far(
        t,
        record("cackle", 1.9, (d, rate) =>
          sing(d, rate, (u) => {
            const k = u < 0.42 ? 0 : 1 + Math.floor((u - 0.42) / 0.155);
            const w = k ? ((u - 0.42) % 0.155) / 0.155 : u / 0.42;
            const f = k ? (590 - k * 31) * (1.1 - w * 0.22) : 430 + w * 220;
            return { f, v: k > 8 ? 0 : k ? Math.sin(Math.PI * Math.min(1, w * 1.5)) * (1 - k * 0.075) : Math.sin(Math.PI * w) * 0.75, a: 520, b: 2100, breath: k ? 0.16 + (w > 0.6 ? 0.4 : 0) : 0.1 };
          }),
        ),
        0.075, side(), rnd(0.88, 1.12), 2600,
      ),
    // "Mwah, hah, hah, hah."
    chuckle: (t) =>
      far(
        t,
        record("chuckle", 2.1, (d, rate) =>
          sing(d, rate, (u) => {
            const k = Math.floor(u / 0.36);
            const w = (u % 0.36) / 0.36;
            return { f: (138 - k * 8) * (1.08 - w * 0.2), v: k > 4 ? 0 : Math.sin(Math.PI * Math.min(1, w * 1.35)) * (1 - k * 0.12), a: 640, b: 1080, breath: 0.12 + (w < 0.12 ? 0.6 : 0) };
          }),
        ),
        0.085, side(), rnd(0.88, 1.08), 1500,
      ),
    // "Ooo-OOO-ooo."
    ghost: (t) =>
      far(
        t,
        record("ghost", 2.8, (d, rate) =>
          sing(d, rate, (u) => {
            const w = u / 2.8;
            return { f: 290 + Math.sin(Math.PI * w) * 150 + Math.sin(u * 33) * 6, v: Math.sin(Math.PI * w) ** 1.4, a: 380, b: 820, breath: 0.24 };
          }),
        ),
        0.06, side(), rnd(0.85, 1.2), 1400,
      ),
    // A floorboard: it doesn't slide, it sticks and slips, quicker and quicker.
    boards: (t) =>
      far(
        t,
        record("boards", 0.95, (d, rate) => {
          let phase = 0;
          let a = 0, b = 0, c = 0, e = 0;
          for (let i = 0; i < d.length; i++) {
            const w = i / d.length;
            phase += (34 + Math.sin(w * Math.PI * 0.8) * 88 + Math.sin(w * 31) * 9) / rate;
            let x = 0;
            if (phase >= 1) {
              phase -= 1;
              x = 0.7 + Math.random() * 0.3;
            }
            x *= Math.sin(Math.PI * w) ** 0.7;
            const y1 = x + 2 * 0.975 * Math.cos((2 * Math.PI * 470) / rate) * a - 0.95 * b;
            const y2 = x + 2 * 0.96 * Math.cos((2 * Math.PI * 1240) / rate) * c - 0.92 * e;
            [b, a, e, c] = [a, y1, c, y2];
            d[i] = (y1 + y2 * 0.6) * 0.16;
          }
        }),
        0.1, side(), rnd(0.75, 1.3), 2200,
      ),
    // Somebody walking about upstairs. One of the boards is loose.
    steps: (t) => {
      const from = side();
      const n = Math.floor(rnd(4, 7));
      for (let i = 0; i < n; i++) {
        const at = t + i * 0.52 + (i % 2) * 0.05;
        const pan = from * (1 - (2 * i) / n);
        puff(at, "lowpass", 260, 0.11, 0.09 * vol, pan, 0.004);
        note(at, "sine", 150, 105, 0.12, 0.028 * vol, pan, 0.004);
      }
      if (Math.random() < 0.6) play.boards(t + n * 0.52 + 0.1);
    },
    // Lightning close by: a crack first, and then the hills.
    thunder: (t) => {
      const pan = side();
      if (Math.random() < 0.6) [0, 0.07, 0.17].forEach((d, i) => puff(t + d, "bandpass", 1500 - i * 350, 0.13, (0.05 - i * 0.011) * vol, pan, 0.002, 0.7));
      puff(t + 0.12, "lowpass", 230, 2.8, 0.15 * vol, pan, 0.12);
      puff(t + rnd(0.8, 1.3), "lowpass", 170, 2.8, 0.13 * vol, -pan, 0.4);
    },
    door: (t) => {
      const pan = side();
      play.boards(t);
      puff(t + 1.15, "lowpass", 340, 0.24, 0.11 * vol, pan, 0.003);
      note(t + 1.15, "sine", 130, 96, 0.26, 0.036 * vol, pan, 0.003);
      puff(t + 1.2, "bandpass", 1700, 0.04, 0.02 * vol, pan, 0.002, 3);
    },
    chains: (t) => {
      const pan = side();
      let at = t;
      for (let i = 0; i < 13; i++) {
        const f = rnd(1700, 3500);
        note(at, "triangle", f, f * 0.98, rnd(0.05, 0.13), rnd(0.004, 0.011) * vol, pan, 0.001);
        note(at, "sine", f * 1.53, f * 1.5, 0.06, 0.003 * vol, pan, 0.001);
        at += rnd(0.035, 0.15);
      }
      puff(t, "bandpass", 2300, 0.9, 0.007 * vol, pan, 0.2, 1.5);
    },
    whispers: (t) => {
      const pan = side();
      let at = t;
      for (let i = 0; i < 8; i++) {
        const l = rnd(0.14, 0.3);
        puff(at, "bandpass", rnd(1300, 3600), l, rnd(0.012, 0.028) * vol, pan * (i % 2 ? 1 : 0.6), 0.08, 2.4);
        at += l * 0.8 + rnd(0.03, 0.1);
      }
    },
    bats: (t) => {
      const pan = side();
      for (let i = 0; i < 9; i++) puff(t + i * 0.075, "bandpass", 700, 0.035, 0.026 * vol * Math.sin((Math.PI * (i + 1)) / 10), pan * (1 - i / 5), 0.012, 0.9);
      [0.1, 0.24, 0.5].forEach((d) => note(t + d, "sine", rnd(4200, 5200), 3700, 0.045, 0.006 * vol, pan, 0.006));
    },
  };
  // Dealt like cards, so nothing turns up twice running.
  let pack: Bump[] = [];
  let last: Bump | null = null;
  often(every, (t) => {
    if (!pack.length) {
      pack = [...list].sort(() => Math.random() - 0.5);
      if (pack.length > 1 && pack[pack.length - 1] === last) pack.reverse();
    }
    last = pack.pop()!;
    vol = level * LOUD[last];
    play[last](t);
  });
}
