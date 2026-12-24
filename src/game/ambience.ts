// Background sound: what each place sounds like when nobody's putting. The
// desert's wind, with birds in the morning and crickets at dusk; the pub's fire,
// with pints being pulled and a quiet murmur (pub/sounds.ts); dripping cellars and the mine. Like the sound
// effects (sfx.ts) it's all synthesised, so there's nothing to download.
//
// A scene is a few "beds" that run all the time (wind, chatter, a hum) and some
// "events" that turn up now and then (a chirp, a chink of glasses, a drip).
import type { HoleDef } from "./holes/types";
import { bumps, music, type Kit } from "./haunted/score";
import { crackle, murmur, pubSound, roomEcho } from "./pub/sounds";
import { pubAreaOf } from "./pub/time";
import { timeOfDay } from "./timeOfDay";

export type Scene = "morning" | "noon" | "sunset" | "mine" | "fireside" | "bar" | "games" | "corner" | "cellar" | "kitchen" | "garden" | "lastOrders" | "gates" | "graveyard" | "porch" | "manor" | "ballroom" | "nursery" | "crypt" | "river" | "lab" | "attic" | "chapel" | "belfry" | "clock" | "daybreak" | "beach" | "foyer" | "street" | "station" | "house" | "storm";

export function sceneFor(hole: HoleDef): Scene {
  if (hole.setting === "mine") return "mine";
  if (hole.course === "haunted") return hole.id === "haunted-6" ? "ballroom" : hole.id === "haunted-9" ? "nursery" : hole.id === "haunted-11" ? "crypt" : hole.id === "haunted-12" ? "river" : hole.id === "haunted-13" ? "lab" : hole.id === "haunted-14" ? "attic" : hole.id === "haunted-15" ? "chapel" : hole.id === "haunted-16" ? "belfry" : hole.id === "haunted-17" ? "clock" : hole.id === "haunted-18" ? "daybreak" : hole.setting === "manor" ? "manor" : (["gates", "graveyard", "porch"] as const)[Math.min(2, hole.number - 1)];
  if (hole.course === "island") return "beach";
  if (hole.course === "theatre") return hole.number === 1 ? "street" : hole.number < 4 ? "foyer" : hole.number === 8 ? "storm" : "house";
  if (hole.course === "space") return "station";
  if (hole.course !== "pub") return timeOfDay(hole.number);
  if (hole.outdoors) return "garden";
  switch (hole.pubArea ?? pubAreaOf(hole.number)) {
    case "front":
      return "fireside";
    case "games":
      return "games";
    case "corner":
      return "corner";
    case "cellar":
      return hole.number === 15 ? "kitchen" : "cellar";
    case "garden":
      return "lastOrders";
    default:
      return "bar";
  }
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- recordings (made once, then looped)

const buffers = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();
function buffer(ctx: BaseAudioContext, name: string, seconds: number, rate: number, fill: (d: Float32Array, rate: number) => void) {
  let all = buffers.get(ctx);
  if (!all) buffers.set(ctx, (all = new Map()));
  let b = all.get(name);
  if (!b) {
    // A little extra on the end is faded over the start, so the loop has no join.
    const lap = Math.floor(rate * 0.4);
    const n = Math.floor(seconds * rate);
    const raw = new Float32Array(n + lap);
    fill(raw, rate);
    b = ctx.createBuffer(1, n, rate);
    const d = b.getChannelData(0);
    d.set(raw.subarray(0, n));
    for (let i = 0; i < lap; i++) {
      const k = i / lap;
      d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k);
    }
    all.set(name, b);
  }
  return b;
}

/** A sound that's played once through, not looped (so there's nothing to join up). */
function recording(ctx: BaseAudioContext, name: string, seconds: number, fill: (d: Float32Array, rate: number) => void, rate = 22050) {
  let all = buffers.get(ctx);
  if (!all) buffers.set(ctx, (all = new Map()));
  let b = all.get(name);
  if (!b) {
    b = ctx.createBuffer(1, Math.floor(seconds * rate), rate);
    fill(b.getChannelData(0), rate);
    all.set(name, b);
  }
  return b;
}

/** Soft, rumbly noise (each step a small change from the last): wind, a room, a fire's roar. */
const brown = (ctx: BaseAudioContext) =>
  buffer(ctx, "brown", 7, 22050, (d) => {
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      v = (v + (Math.random() * 2 - 1) * 0.06) / 1.006;
      d[i] = v * 1.6;
    }
  });

const white = (ctx: BaseAudioContext) =>
  buffer(ctx, "white", 3, 22050, (d) => {
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  });

/** A quiet bit of conversation across the room (pub/sounds.ts). */
const chatter = (ctx: BaseAudioContext) => buffer(ctx, "chatter", 29, 11025, murmur);
const logs = (ctx: BaseAudioContext) => buffer(ctx, "logs", 19, 22050, crackle);

// ---------------------------------------------------------------- a scene, playing

type Event = { every: [number, number]; next: number; go: (t: number) => void };

export interface Playing {
  scene: Scene;
  out: GainNode;
  /** Line up everything due before `until` (context time). */
  schedule: (until: number) => void;
  stop: (after: number) => void;
}

/** Evens the scenes out by ear-level (measured above 200 Hz): a busy bar louder than a cellar, but no jumps between holes. */
const TRIM: Record<Scene, number> = {
  morning: 0.7,
  noon: 0.5,
  sunset: 0.75,
  mine: 1.9,
  fireside: 0.95,
  bar: 1.15,
  games: 1.4,
  corner: 1.35,
  cellar: 1.8,
  kitchen: 1.6,
  garden: 0.9,
  lastOrders: 1.1,
  gates: 1.01,
  graveyard: 1.08,
  porch: 1.08,
  manor: 1.76,
  ballroom: 1.49,
  nursery: 1.49,
  crypt: 1.76,
  river: 1.35,
  lab: 1.49,
  attic: 1.62,
  chapel: 1.62,
  belfry: 1.49,
  clock: 1.49,
  daybreak: 1.35,
  beach: 0.75,
  foyer: 1.2,
  street: 0.9,
  station: 1.1,
  house: 1,
  storm: 0.9,
};
/** The passing sounds against the steady ones. */
const EVENTS = 2.2;

/** Start a scene, into `dest`. Works in a live context or an offline one (for tests). */
export function startScene(ctx: BaseAudioContext, dest: AudioNode, scene: Scene): Playing {
  // Nothing below what a phone can play: it would only eat into the room for everything else.
  const floor = ctx.createBiquadFilter();
  floor.type = "highpass";
  floor.frequency.value = 95;
  const trim = ctx.createGain();
  trim.gain.value = TRIM[scene];
  const out = ctx.createGain();
  floor.connect(trim).connect(out).connect(dest);
  // The passing sounds go in here, so a room can echo them.
  const passing = ctx.createGain();
  passing.connect(floor);
  const running: AudioScheduledSourceNode[] = [];
  const events: Event[] = [];

  /** Something that plays all the time, through a filter, swelling and dying away if `sway` is given. */
  const bed = (buf: AudioBuffer, vol: number, type: BiquadFilterType, freq: number, opts: { q?: number; sway?: number; period?: number; sweep?: number; rate?: number; into?: AudioNode } = {}) => {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.playbackRate.value = opts.rate ?? 1;
    const bq = ctx.createBiquadFilter();
    bq.type = type;
    bq.frequency.value = freq;
    bq.Q.value = opts.q ?? 0.7;
    const g = ctx.createGain();
    g.gain.value = vol;
    s.connect(bq).connect(g).connect(opts.into ?? floor);
    s.start(ctx.currentTime, Math.random() * buf.duration);
    running.push(s);
    // Two slow waves out of step, so it never settles into a pattern.
    [1, 0.37].forEach((k) => {
      if (!opts.sway && !opts.sweep) return;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = k / (opts.period ?? 9);
      if (opts.sway) {
        const a = ctx.createGain();
        a.gain.value = vol * opts.sway * 0.5;
        lfo.connect(a).connect(g.gain);
      }
      if (opts.sweep) {
        const a = ctx.createGain();
        a.gain.value = opts.sweep * 0.5;
        lfo.connect(a).connect(bq.frequency);
      }
      lfo.start();
      running.push(lfo);
    });
  };

  const hum = (freq: number, vol: number) => {
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = vol;
    o.connect(g).connect(floor);
    o.start();
    running.push(o);
  };

  const often = (every: [number, number], go: (t: number) => void) => events.push({ every, next: ctx.currentTime + rnd(0.3, every[1]), go });

  /** One short note, somewhere to the left or right. */
  const note = (t: number, type: OscillatorType, f0: number, f1: number, dur: number, vol: number, pan = 0, attack = 0.005) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * EVENTS, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(place(pan));
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const puff = (t: number, type: BiquadFilterType, freq: number, dur: number, vol: number, pan = 0, attack = 0.002, q = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = white(ctx);
    s.loop = true; // (a roll of thunder is longer than the recording)
    const bq = ctx.createBiquadFilter();
    bq.type = type;
    bq.frequency.value = freq;
    bq.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * EVENTS, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    s.connect(bq).connect(g).connect(place(pan));
    s.start(t, Math.random() * 2);
    s.stop(t + attack + dur + 0.05);
  };
  const spots = new Map<number, AudioNode>();
  function place(pan: number): AudioNode {
    const k = Math.round(pan * 4) / 4;
    if (!k || !ctx.createStereoPanner) return passing;
    let p = spots.get(k);
    if (!p) {
      const s = ctx.createStereoPanner();
      s.pan.value = k;
      s.connect(passing);
      spots.set(k, (p = s));
    }
    return p;
  }
  const side = () => rnd(-0.9, 0.9);

  // ---- the things you hear
  const wind = (vol: number, freq = 420) => {
    bed(brown(ctx), vol, "lowpass", freq, { sway: 0.9, period: 11, sweep: freq * 0.7 });
    bed(white(ctx), vol * 0.035, "bandpass", 900, { q: 2.5, sway: 1, period: 7, sweep: 500 });
  };
  /** A songbird: a phrase of quick swoops, repeated the way birds do. */
  const birds = (every: [number, number], vol: number) =>
    often(every, (t) => {
      const pan = side();
      const f = rnd(2400, 3800);
      const phrase = Array.from({ length: Math.floor(rnd(2, 5)) }, () => ({ f: f * rnd(0.8, 1.25), to: rnd(0.75, 1.3), d: rnd(0.06, 0.14) }));
      let at = t;
      for (let r = 0; r < rnd(1, 3); r++) {
        for (const n of phrase) {
          note(at, "sine", n.f, n.f * n.to, n.d, vol, pan, 0.015);
          at += n.d + 0.05;
        }
        at += 0.22;
      }
    });
  /** Crickets: bursts of three fast pulses, one insect after another. */
  const crickets = (vol: number) => {
    for (let k = 0; k < 3; k++) {
      const f = rnd(4100, 4900);
      const pan = [-0.75, 0.5, 0.25][k];
      const gap = rnd(0.62, 0.95);
      often([gap, gap * 1.06], (t) => {
        if ((Math.floor(t / 7) + k) % 4 === 0) return; // each has a rest now and then
        for (let i = 0; i < 3; i++) note(t + i * 0.045, "sine", f, f, 0.035, vol, pan, 0.008);
      });
    }
  };
  const hawk = () =>
    often([22, 45], (t) => {
      note(t, "sawtooth", 2500, 1500, 1.1, 0.006, side(), 0.08);
      note(t, "sine", 2520, 1500, 1.1, 0.014, 0, 0.08);
    });
  const cicada = () => bed(white(ctx), 0.012, "bandpass", 5200, { q: 9, sway: 1, period: 5 });
  /** Indoors at the pub: everything that goes on sounds as if it's across the room. */
  const room = (vol: number) => {
    const echo = ctx.createConvolver();
    echo.buffer = recording(ctx, "room", 0.6, roomEcho, ctx.sampleRate);
    const g = ctx.createGain();
    g.gain.value = vol;
    passing.connect(echo).connect(g).connect(floor);
  };
  /** Company: a murmur that comes and goes, never in front. */
  const talk = (vol: number, cut = 800) => bed(chatter(ctx), vol, "lowpass", cut, { sway: 0.5, period: 23, into: passing });
  const fire = (vol: number) => {
    bed(brown(ctx), vol * 0.7, "lowpass", 320, { sway: 0.5, period: 4 });
    bed(logs(ctx), vol, "lowpass", 5000, { into: place(0.5) });
    // A log settling.
    often([14, 34], (t) => {
      puff(t, "lowpass", 420, 0.12, vol * 0.5, 0.5, 0.004);
      puff(t + 0.05, "bandpass", 1600, 0.5, vol * 0.05, 0.5, 0.05);
    });
  };
  /** The piano nobody's playing: a slow waltz in A minor, a bar at a time, a little out of tune. */
  const waltz = (vol: number) => {
    const hz = (n: number) => 440 * 2 ** (n / 12);
    // Each bar: the bass note, the chord on two and three, and the tune over it (beat, note).
    const bars: [number, number[], [number, number][]][] = [
      [-24, [-9, -5], [[0, 7], [2, 8]]],
      [-24, [-9, -5], [[0, 7], [2, 3]]],
      [-19, [-7, -4], [[0, 5], [2, 7]]],
      [-19, [-7, -4], [[0, 5]]],
      [-17, [-10, -5], [[0, 2], [1, 5], [2, 8]]],
      [-17, [-10, -5], [[0, 7], [2, 5]]],
      [-24, [-9, -5], [[0, 3], [2, 2]]],
      [-24, [-9, -5], [[0, 0]]],
    ];
    const beat = 0.62;
    let n = 0;
    const key = (t: number, k: number, v: number, dur: number) => {
      note(t, "triangle", hz(k), hz(k) * 0.999, dur, v, -0.25, 0.004);
      note(t, "sine", hz(k + 12) * 1.004, hz(k + 12), dur * 0.5, v * 0.3, -0.25, 0.003);
    };
    often([beat * 3, beat * 3], (t) => {
      const [bass, chord, tune] = bars[n++ % bars.length];
      key(t, bass + 12, vol * 0.8, 1.3);
      for (const b of [1, 2]) for (const c of chord) key(t + b * beat, c, vol * 0.4, 0.5);
      for (const [b, k] of tune) key(t + b * beat + 0.02, k, vol, 1.4);
    });
  };
  /** An A from the oboe, and the strings finding it. */
  const tuneUp = (vol: number) =>
    often([13, 26], (t) => {
      note(t, "triangle", 440, 440, 2.6, vol, 0.1, 0.3);
      [220, 293.7, 440, 659.3].forEach((f, i) => note(t + 0.9 + i * 0.35, "sawtooth", f * 0.985, f, 2.2, vol * 0.35, i % 2 ? 0.4 : -0.4, 0.4));
    });
  /** A music box. It slows down as it goes, and never quite gets to the last note. */
  const musicBox = (vol: number) => {
    const tune: [number, number][] = [[0, 7], [1, 12], [2, 12], [3, 14], [4, 14], [5, 16], [5.7, 19], [6.3, 16], [7, 12], [8, 7], [9, 12], [10, 12], [11, 14], [12, 17], [13.5, 16]];
    often([15, 21], (t) => {
      for (const [b, k] of tune) {
        const f = 440 * 2 ** ((k + 3) / 12);
        // (The spring's running down.)
        const at = t + b * 0.3 + b * b * 0.022;
        note(at, "sine", f, f * 0.998, 1.5, vol, 0.3, 0.002);
        note(at, "sine", f * 3.01, f * 3, 0.35, vol * 0.22, 0.3, 0.001);
      }
    });
  };
  const drips = (every: [number, number]) =>
    often(every, (t) => {
      const pan = side();
      const f = rnd(850, 1500);
      // The drop, and its echo off the walls.
      [1, 0.4, 0.16].forEach((k, i) => note(t + i * 0.21, "sine", f, f * 1.5, 0.09, 0.035 * k, i % 2 ? -pan : pan, 0.003));
    });
  const creak = (every: [number, number]) =>
    often(every, (t) => {
      const f = rnd(150, 230);
      note(t, "sawtooth", f, f * 1.35, 0.5, 0.008, side(), 0.12);
    });

  /** An owl, a long way off: hoo... hu-hoo. */
  const owl = (every: [number, number]) =>
    often(every, (t) => {
      const pan = side();
      const f = rnd(350, 420);
      for (const [d, l] of [[0, 0.42], [0.75, 0.13], [0.95, 0.55]]) {
        note(t + d, "sine", f * 1.04, f * 0.94, l, 0.03, pan, 0.06);
        note(t + d, "sine", f * 2.08, f * 1.88, l, 0.004, pan, 0.06);
      }
    });
  const crow = (every: [number, number]) =>
    often(every, (t) => {
      const pan = side();
      const n = Math.floor(rnd(2, 4));
      for (let i = 0; i < n; i++) {
        note(t + i * 0.36, "sawtooth", rnd(620, 700), 470, 0.21, 0.009, pan, 0.02);
        puff(t + i * 0.36, "bandpass", 1500, 0.17, 0.02, pan, 0.02, 2);
      }
    });
  /** The clock tower: one low stroke, and a long hum after it. */
  const toll = (every: [number, number], vol: number) =>
    often(every, (t) => {
      for (const [k, v, l] of [[1, 1, 4.5], [2.02, 0.6, 3], [2.4, 0.4, 2.2], [3.01, 0.25, 1.4], [5.1, 0.1, 0.5]]) note(t, "sine", 196 * k, 195.4 * k, l, vol * v, 0.25, 0.006);
    });
  /** Wind finding its way round a chimney: a hollow note that wanders. */
  const moan = (vol: number, f: number) => bed(brown(ctx), vol, "bandpass", f, { q: 14, sway: 1, period: 8, sweep: f * 0.35 });

  const kit: Kit = { ctx, place, often, note, puff, record: (name, seconds, fill) => recording(ctx, name, seconds, fill) };

  switch (scene) {
    case "beach":
      // Surf: a slow heave with a hiss on top of it.
      bed(brown(ctx), 0.2, "lowpass", 520, { sway: 1, period: 3.5, sweep: 260 });
      bed(white(ctx), 0.02, "bandpass", 2600, { q: 0.6, sway: 1, period: 3.5, sweep: 900 });
      birds([5, 12], 0.012);
      // Gulls.
      often([8, 19], (t) => {
        const pan = side();
        const n = Math.floor(rnd(2, 5));
        for (let i = 0; i < n; i++) note(t + i * 0.34, "sawtooth", rnd(1250, 1400), 860, 0.26, 0.006, pan, 0.04);
      });
      break;
    case "foyer":
      // Everybody arriving at once, a glass or two, and the band tuning up behind the doors.
      talk(0.17);
      often([7, 15], (t) => note(t, "sine", rnd(1900, 2600), 1800, 0.5, 0.008, side(), 0.002));
      tuneUp(0.007);
      break;
    case "street":
      wind(0.05, 380);
      talk(0.09);
      // A cab going by over the setts.
      often([10, 22], (t) => {
        const pan = side();
        for (let i = 0; i < 12; i++) note(t + i * 0.19 + (i % 2) * 0.05, "square", i % 2 ? 520 : 640, 380, 0.05, 0.012 * Math.sin((Math.PI * (i + 1)) / 13), pan, 0.002);
      });
      tuneUp(0.004);
      break;
    case "house":
      // The lights going down: whispering, sweet papers, somebody with a cough, and the band.
      talk(0.07);
      tuneUp(0.012);
      often([9, 21], (t) => [0, 0.22].forEach((d) => note(t + d, "triangle", rnd(190, 260), 120, 0.12, 0.012, side(), 0.01)));
      often([6, 14], (t) => { for (let i = 0; i < 5; i++) note(t + i * 0.07, "square", rnd(3000, 5200), 2600, 0.02, 0.002, 0.3, 0.001); });
      break;
    case "storm":
      // A wind machine, dried peas in a drum, and a man with a sheet of tin.
      wind(0.09, 520);
      bed(white(ctx), 0.012, "bandpass", 2600, { q: 0.6, sway: 0.7, period: 5, sweep: 500 });
      talk(0.03);
      often([8, 17], (t) => { for (let i = 0; i < 7; i++) note(t + i * 0.09, "sawtooth", rnd(48, 80), 40, 0.22, 0.012, side(), 0.01); });
      break;
    case "station":
      // Air conditioning, and something large turning over a long way off.
      bed(brown(ctx), 0.1, "lowpass", 300, { sway: 0.4, period: 9, sweep: 60 });
      bed(white(ctx), 0.006, "bandpass", 1500, { q: 0.5, sway: 0.5, period: 7, sweep: 200 });
      // Bing-bong. (Nobody can ever make out the rest.)
      often([14, 30], (t) => {
        [659, 523, 587, 392].forEach((f, i) => {
          note(t + i * 0.34, "sine", f, f, 0.9, 0.028, 0.15, 0.005);
          note(t + i * 0.34, "sine", f * 2, f * 2, 0.4, 0.006, 0.15, 0.005);
        });
      });
      // Something with a light on it.
      often([5, 13], (t) => {
        const pan = side();
        const f = rnd(1100, 1700);
        for (let i = 0; i < 2; i++) note(t + i * 0.16, "sine", f, f, 0.07, 0.008, pan, 0.01);
      });
      // A shuttle going by.
      often([20, 45], (t) => puff(t, "lowpass", 420, 3.2, 0.05, side(), 1.2, 1));
      break;
    case "gates":
      wind(0.14, 380);
      moan(0.24, 330);
      crickets(0.006);
      owl([11, 24]);
      music(kit, "outside");
      bumps(kit, [7, 14], ["thunder", "ghost", "cackle", "bats", "boards"], 0.8);
      break;
    case "graveyard":
      wind(0.12, 320);
      moan(0.32, 290);
      crickets(0.003);
      owl([12, 26]);
      crow([16, 34]);
      toll([30, 55], 0.02);
      music(kit, "outside");
      bumps(kit, [6, 13], ["chuckle", "ghost", "bats", "whispers", "chains"]);
      break;
    case "porch":
      wind(0.15, 460);
      moan(0.27, 360);
      toll([35, 60], 0.02);
      music(kit, "outside");
      bumps(kit, [5, 11], ["thunder", "boards", "thunder", "cackle", "door", "steps"]);
      break;
    case "manor":
      moan(0.28, 300);
      bed(brown(ctx), 0.052, "lowpass", 240, { sway: 0.5, period: 12 });
      music(kit, "tiptoe");
      bumps(kit, [5, 11], ["boards", "steps", "cackle", "door", "thunder", "chuckle", "boards", "ghost", "whispers"]);
      break;
    case "nursery":
      moan(0.35, 300);
      bed(brown(ctx), 0.05, "lowpass", 240, { sway: 0.5, period: 12 });
      musicBox(0.03);
      bumps(kit, [6, 12], ["boards", "whispers", "cackle", "steps", "ghost"], 0.9);
      break;
    case "crypt":
      moan(0.33, 220);
      bed(brown(ctx), 0.055, "lowpass", 200, { sway: 0.6, period: 14 });
      drips([2, 6]);
      music(kit, "deep");
      bumps(kit, [6, 13], ["chains", "chuckle", "whispers", "bats", "ghost", "door"]);
      break;
    case "river":
      // The fall at the far end, and the river going by.
      bed(brown(ctx), 0.17, "bandpass", 420, { q: 0.5, sway: 0.2, period: 7 });
      bed(white(ctx), 0.016, "bandpass", 1500, { q: 0.6, sway: 0.4, period: 5, sweep: 500 });
      moan(0.2, 260);
      drips([3, 8]);
      music(kit, "deep", 1.15);
      bumps(kit, [7, 14], ["ghost", "bats", "chains", "whispers"], 1.1);
      break;
    case "lab":
      // Mains hum, something on the boil, and drips.
      bed(brown(ctx), 0.26, "bandpass", 100, { q: 12, sway: 0.3, period: 5 });
      bed(brown(ctx), 0.15, "bandpass", 520, { q: 3, sway: 0.7, period: 3, sweep: 180 });
      drips([2, 6]);
      music(kit, "bubbling");
      bumps(kit, [6, 13], ["thunder", "cackle", "chains", "thunder", "chuckle"]);
      break;
    case "attic":
      wind(0.07, 420);
      moan(0.27, 340);
      music(kit, "dusty");
      bumps(kit, [4, 10], ["boards", "bats", "whispers", "boards", "ghost", "cackle", "steps"]);
      break;
    case "belfry":
      wind(0.11, 460);
      moan(0.24, 380);
      music(kit, "bells");
      bumps(kit, [5, 11], ["bats", "boards", "ghost", "bats", "thunder", "cackle"]);
      break;
    case "clock":
      bed(brown(ctx), 0.12, "bandpass", 240, { q: 2, sway: 0.4, period: 4 });
      music(kit, "works");
      bumps(kit, [6, 13], ["chains", "boards", "steps", "chuckle", "door"]);
      break;
    case "daybreak":
      wind(0.11, 420);
      music(kit, "dawn");
      // The first birds.
      often([1.2, 4], (t) => {
        const f = rnd(2100, 3200);
        const pan = side();
        [0, 0.12, 0.22].forEach((d, i) => note(t + d, "sine", f * (1 + i * 0.07), f * (1.16 - i * 0.05), 0.09, 0.014, pan, 0.01));
      });
      break;
    case "chapel":
      moan(0.41, 260);
      bed(brown(ctx), 0.07, "lowpass", 220, { sway: 0.5, period: 12 });
      bumps(kit, [7, 14], ["ghost", "boards", "whispers", "chuckle", "door"]);
      // The organist, trying something over to himself.
      often([9, 15], (t) => {
        [[0, 146.8], [0.9, 174.6], [1.8, 164.8], [2.7, 138.6], [3.6, 146.8]].forEach(([d, f]) => [1, 2, 3].forEach((h) => note(t + d, "sine", f * h, f * h, 1.1, 0.045 / h, 0.2, 0.06)));
      });
      break;
    case "ballroom":
      moan(0.35, 300);
      bed(brown(ctx), 0.06, "lowpass", 240, { sway: 0.5, period: 12 });
      waltz(0.034);
      bumps(kit, [7, 14], ["ghost", "whispers", "chuckle", "boards"], 0.8);
      break;
    case "morning":
      wind(0.3);
      birds([3, 8], 0.02);
      birds([6, 14], 0.01);
      break;
    case "noon":
      wind(0.45, 520);
      cicada();
      hawk();
      break;
    case "sunset":
      wind(0.28, 360);
      crickets(0.011);
      break;
    case "mine":
      bed(brown(ctx), 0.35, "lowpass", 150, { sway: 0.5, period: 14 });
      drips([2, 6]);
      creak([12, 28]);
      break;
    // The pub. The fire's the main thing, near or far; the rest happens one at a time.
    case "fireside":
      room(0.5);
      fire(0.3);
      talk(0.1);
      pubSound(kit, "putDown", [14, 32], 0.12);
      pubSound(kit, "pint", [35, 70], 0.09, -0.75);
      break;
    case "bar":
      room(0.5);
      fire(0.16);
      talk(0.16);
      pubSound(kit, "pint", [16, 34], 0.22, -0.25);
      pubSound(kit, "cheers", [15, 35], 0.07);
      pubSound(kit, "putDown", [9, 22], 0.16);
      pubSound(kit, "shot", [30, 65], 0.08, 0.75);
      break;
    case "games":
      room(0.5);
      fire(0.14);
      talk(0.09);
      pubSound(kit, "shot", [9, 21], 0.24);
      pubSound(kit, "putDown", [20, 45], 0.1);
      pubSound(kit, "pint", [40, 80], 0.08, -0.75);
      break;
    case "corner":
      room(0.5);
      fire(0.14);
      talk(0.12);
      pubSound(kit, "darts", [14, 30], 0.2, 0.25);
      pubSound(kit, "shot", [22, 48], 0.1, -0.75);
      pubSound(kit, "pint", [32, 65], 0.1, 0.75);
      pubSound(kit, "cheers", [25, 55], 0.05);
      break;
    case "cellar":
      hum(58, 0.035);
      hum(116.4, 0.012);
      talk(0.1, 300); // through the floorboards
      drips([2, 7]);
      creak([10, 24]);
      break;
    case "kitchen":
      hum(98, 0.012);
      // Something frying.
      bed(white(ctx), 0.022, "highpass", 3200, { sway: 0.6, period: 5 });
      often([0.06, 0.3], (t) => puff(t, "highpass", 4200, 0.012, rnd(0.008, 0.035), 0.25, 0.001));
      often([6, 15], (t) => {
        const f = rnd(1300, 1900);
        note(t, "triangle", f, f * 0.99, 0.3, 0.014, side(), 0.001);
      });
      talk(0.05, 500);
      break;
    case "garden":
      wind(0.18, 500);
      crickets(0.008);
      birds([9, 20], 0.01);
      talk(0.08);
      pubSound(kit, "cheers", [18, 40], 0.05);
      pubSound(kit, "putDown", [18, 40], 0.1);
      break;
    case "lastOrders":
      // Rain on the windows.
      bed(white(ctx), 0.009, "bandpass", 3200, { q: 0.4, sway: 0.3, period: 9 });
      room(0.5);
      fire(0.24);
      talk(0.04);
      pubSound(kit, "putDown", [25, 55], 0.1);
      creak([14, 30]);
      // The clock behind the bar.
      {
        let tock = false;
        often([1, 1], (t) => {
          tock = !tock;
          note(t, "triangle", tock ? 1150 : 900, tock ? 1000 : 800, 0.03, 0.013, -0.5, 0.001);
        });
      }
      break;
  }

  return {
    scene,
    out,
    schedule(until) {
      for (const e of events) {
        // (After a pause, carry on from now rather than playing everything missed.)
        if (e.next < ctx.currentTime) e.next = ctx.currentTime + rnd(0, e.every[0]);
        while (e.next < until) {
          e.go(e.next);
          e.next += rnd(e.every[0], e.every[1]);
        }
      }
    },
    stop(after) {
      const at = ctx.currentTime + after;
      running.forEach((s) => s.stop(at));
      running[0].onended = () => out.disconnect();
    },
  };
}

/** How loud each scene plays under the game's own sounds. */
const LEVEL = 0.55;
const FADE = 2.2;
/** Look this far ahead when lining up events, and check this often (seconds). */
const AHEAD = 1.2;
const TICK = 0.5;

let now: Playing | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

/** Change what's playing in the background, one fading into the other. Null for quiet. */
export function setScene(ctx: AudioContext, dest: AudioNode, scene: Scene | null) {
  if ((now?.scene ?? null) === scene) return;
  const t = ctx.currentTime;
  if (now) {
    const g = now.out.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, FADE / 5);
    now.stop(FADE);
    now = null;
  }
  if (timer) clearInterval(timer);
  timer = null;
  if (!scene) return;
  const p = startScene(ctx, dest, scene);
  p.out.gain.setValueAtTime(0, t);
  p.out.gain.setTargetAtTime(LEVEL, t, FADE / 3);
  now = p;
  const tick = () => ctx.state === "running" && p.schedule(ctx.currentTime + AHEAD);
  tick();
  timer = setInterval(tick, TICK * 1000);
}
