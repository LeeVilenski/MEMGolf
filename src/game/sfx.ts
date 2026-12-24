// Sound effects, haptics and camera shake, all made on the spot: every sound
// is synthesised with the Web Audio API (no audio files to load), haptics use
// navigator.vibrate where the phone supports it (Android; iOS ignores it).
//
// The background sound for each place is in ambience.ts; it plays through here.
//
// Only the real game calls these, never the CPU's practice simulations.

import { setScene, type Scene } from "./ambience";

export type Sfx =
  | "putt"
  | "wood"
  | "stone"
  | "glass"
  | "metal"
  | "bat"
  | "cushion"
  | "soft"
  | "knock"
  | "cup"
  | "splash"
  | "thud"
  | "boing"
  | "bang"
  | "zap"
  | "pickup"
  | "whoosh"
  | "chime"
  | "tick"
  | "bong"
  | "bell"
  | "piano"
  | "creak"
  | "whirr"
  | "fizz"
  | "parp"
  | "organ"
  | "fanfarette"
  | "gasp"
  | "trombone"
  | "applause"
  | "fanfare";

const MUTE_KEY = "memgolf.muted";
const AMBIENCE_KEY = "memgolf.ambience";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let muted = typeof window !== "undefined" && window.localStorage?.getItem(MUTE_KEY) === "1";
const listeners = new Set<(m: boolean) => void>();

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    window.localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {}
  if (master) master.gain.value = m ? 0 : 0.7;
  playScene();
  listeners.forEach((f) => f(m));
}

export function onMuteChange(f: (m: boolean) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

let scene: Scene | null = null;
let ambienceOn = typeof window === "undefined" || window.localStorage?.getItem(AMBIENCE_KEY) !== "0";

export function isAmbienceOn() {
  return ambienceOn;
}

export function setAmbienceOn(on: boolean) {
  ambienceOn = on;
  try {
    window.localStorage.setItem(AMBIENCE_KEY, on ? "1" : "0");
  } catch {}
  playScene();
}

/** Where we are, for the background sound. */
export function setPlace(s: Scene) {
  scene = s;
  playScene();
}

function playScene() {
  if (ctx && master) setScene(ctx, master, ambienceOn && !muted ? scene : null);
}

/** Browsers only start audio from a tap, so make (or wake) the context on the first one. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < d.length; i++) {
      seed = (seed * 16807) % 2147483647;
      d[i] = (seed / 2147483647) * 2 - 1;
    }
  }
  if (ctx.state !== "running" && !document.hidden) void ctx.resume();
  playScene();
}

if (typeof window !== "undefined") {
  const unlock = () => unlockAudio();
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  // Quiet while the page is out of sight (another tab, or the phone's locked).
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
}

// ---------------------------------------------------------------- building blocks

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone(type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, attack = 0.003) {
  const a = ctx!;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  env(g, t, vol, attack, dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

function noise(t: number, dur: number, vol: number, filter: BiquadFilterType, f0: number, f1 = f0, q = 1, attack = 0.002) {
  const a = ctx!;
  const s = a.createBufferSource();
  s.buffer = noiseBuf;
  s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const bq = a.createBiquadFilter();
  bq.type = filter;
  bq.Q.value = q;
  bq.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) bq.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  const g = a.createGain();
  env(g, t, vol, attack, dur);
  s.connect(bq).connect(g).connect(master!);
  s.start(t, Math.random() * 0.5);
  s.stop(t + attack + dur + 0.05);
}

// ---------------------------------------------------------------- the sounds

/** Last time each sound played, so a burst of contacts doesn't machine-gun. */
const lastPlayed = new Map<Sfx, number>();
const MIN_GAP: Partial<Record<Sfx, number>> = { wood: 0.06, stone: 0.06, glass: 0.08, metal: 0.08, cushion: 0.06, soft: 0.08, knock: 0.05, thud: 0.15, boing: 0.12 };

/** Play a sound. `k` (0..1) scales how hard it was: putt power, impact speed... */
/** `k`: how hard (0 to 1). `note`: for a bell, how big it is (Hz). */
export function play(s: Sfx, k = 1, note = 220) {
  if (muted || !ctx || !master || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const gap = MIN_GAP[s];
  if (gap && t - (lastPlayed.get(s) ?? -1) < gap) return;
  lastPlayed.set(s, t);
  k = Math.max(0, Math.min(1, k));
  const vary = 0.94 + Math.random() * 0.12;
  switch (s) {
    case "putt":
      // Putter face on the ball: a woody click with a little ring.
      noise(t, 0.04, 0.25 + 0.45 * k, "bandpass", 2600, 1800, 2.5);
      tone("triangle", 1250, 900, t, 0.06, 0.12 + 0.2 * k);
      break;
    // Bounces, by what was hit (see impact.ts). Each is pitched a little
    // differently every time, so a ball rattling about doesn't sound like a loop.
    case "wood":
      // A knock on a hollow plank.
      noise(t, 0.05, 0.12 + 0.35 * k, "bandpass", 1000 * vary, 600 * vary, 2);
      tone("sine", 330 * vary, 210 * vary, t, 0.09, 0.12 + 0.25 * k);
      tone("triangle", 780 * vary, 640 * vary, t, 0.035, 0.05 + 0.1 * k, 0.001);
      break;
    case "stone":
      // Short, hard and dry.
      noise(t, 0.045, 0.15 + 0.4 * k, "bandpass", 2100 * vary, 1300 * vary, 1.4, 0.001);
      tone("sine", 190 * vary, 130 * vary, t, 0.06, 0.1 + 0.2 * k);
      break;
    case "glass":
      // A bright chink, and the glass ringing on after it (not in tune with itself, like a real one).
      noise(t, 0.015, 0.12 + 0.2 * k, "highpass", 5000, 5000, 0.7, 0.001);
      tone("sine", 2350 * vary, 2340 * vary, t, 0.45, 0.07 + 0.16 * k, 0.001);
      tone("sine", 3920 * vary, 3900 * vary, t, 0.28, 0.04 + 0.1 * k, 0.001);
      tone("sine", 6150 * vary, 6120 * vary, t, 0.14, 0.02 + 0.06 * k, 0.001);
      break;
    case "bat":
      // A shovel, flat on: the crack, the clang, and the weight of it.
      noise(t, 0.05, 0.55 * k, "bandpass", 3000, 1500, 1.2, 0.001);
      tone("triangle", 1240, 1225, t, 0.5, 0.2 * k, 0.001);
      tone("sine", 1970, 1945, t, 0.34, 0.12 * k, 0.001);
      tone("sine", 210, 90, t, 0.14, 0.45 * k, 0.001);
      break;
    case "metal":
      // A lower, longer ping off brass or steel.
      noise(t, 0.02, 0.12 + 0.25 * k, "bandpass", 3200, 2600, 1.5, 0.001);
      tone("triangle", 920 * vary, 910 * vary, t, 0.32, 0.06 + 0.14 * k, 0.001);
      tone("sine", 2480 * vary, 2460 * vary, t, 0.22, 0.03 + 0.09 * k, 0.001);
      break;
    case "cushion":
      // Rubber under cloth: a dull thump with no click to it.
      noise(t, 0.07, 0.1 + 0.3 * k, "lowpass", 620, 260, 0.8, 0.004);
      tone("sine", 165 * vary, 95 * vary, t, 0.11, 0.18 + 0.35 * k, 0.004);
      break;
    case "soft":
      // Carpet, felt, fur or a hedge: barely more than a pat.
      noise(t, 0.08, 0.08 + 0.22 * k, "lowpass", 420, 160, 0.8, 0.006);
      tone("sine", 120 * vary, 75 * vary, t, 0.08, 0.06 + 0.16 * k, 0.005);
      break;
    case "knock":
      // Ball on ball: a sharp, high clack.
      tone("triangle", 2300, 1900, t, 0.035, 0.18 + 0.35 * k, 0.001);
      noise(t, 0.025, 0.2 + 0.3 * k, "highpass", 3500, 3500, 0.7, 0.001);
      break;
    case "cup":
      // Rattle round the rim, then the plonk at the bottom.
      noise(t, 0.05, 0.25, "bandpass", 1800, 1400, 3);
      noise(t + 0.07, 0.05, 0.2, "bandpass", 1500, 1200, 3);
      tone("sine", 420, 260, t + 0.16, 0.18, 0.4);
      noise(t + 0.16, 0.08, 0.2, "lowpass", 700, 300, 1);
      break;
    case "splash":
      noise(t, 0.45, 0.5, "lowpass", 3000, 400, 0.8, 0.01);
      noise(t + 0.05, 0.3, 0.2, "bandpass", 1200, 2400, 4, 0.02);
      break;
    case "thud":
      // Landing in the sand off the course.
      noise(t, 0.18, 0.4, "lowpass", 500, 120, 1, 0.004);
      tone("sine", 120, 60, t, 0.15, 0.3);
      break;
    case "boing":
      tone("square", 180, 640, t, 0.22, 0.08, 0.005);
      tone("sine", 200, 700, t, 0.24, 0.22, 0.005);
      break;
    case "bang":
      noise(t, 0.6, 0.9, "lowpass", 1800, 90, 0.8, 0.003);
      tone("sine", 110, 35, t, 0.5, 0.6);
      break;
    case "zap":
      for (let i = 0; i < 4; i++) noise(t + i * 0.045, 0.04, 0.35, "highpass", 2000 + i * 700, 2000 + i * 700, 1, 0.001);
      tone("sawtooth", 900, 120, t, 0.25, 0.12);
      break;
    case "pickup":
      tone("triangle", 660, 660, t, 0.08, 0.2);
      tone("triangle", 990, 990, t + 0.08, 0.12, 0.2);
      break;
    case "whoosh":
      noise(t, 0.35, 0.3, "bandpass", 400, 2200, 2, 0.08);
      break;
    case "chime":
      // A hole-in-one / good score jingle.
      [784, 988, 1175, 1568].forEach((f, i) => tone("triangle", f, f, t + i * 0.09, 0.25, 0.16));
      break;
    case "gasp":
      // Everyone watching: "ohhh..."
      [196, 233, 262, 311].forEach((f, i) => tone("triangle", f * 1.18, f * 0.8, t + i * 0.015, 0.75, 0.05 * k, 0.12));
      noise(t, 0.55, 0.09 * k, "bandpass", 900, 420, 2, 0.12);
      break;
    case "tick":
      // A clock winding itself up to strike.
      noise(t, 0.02, 0.14 * k, "bandpass", 1900, 1500, 3, 0.001);
      break;
    case "bong":
      // The big clock: a cracked old bell, three times.
      [0, 1.1, 2.2].forEach((d) => {
        tone("triangle", 196, 195, t + d, 1.5, 0.2, 0.004);
        tone("sine", 392 * 1.19, 392 * 1.185, t + d, 1, 0.09, 0.003);
        tone("sine", 392 * 2.02, 392 * 2, t + d, 0.6, 0.05, 0.002);
      });
      break;
    case "bell":
      // A church bell: a hum an octave down that hangs on, a minor third in the
      // middle that makes it mournful, and a clatter of metal at the start.
      // [times the note, how loud, how long]
      [
        [0.5, 0.3, 4.2],
        [0.503, 0.16, 3.8],
        [1, 0.34, 3],
        [1.004, 0.14, 2.6],
        [1.19, 0.26, 2.2],
        [1.5, 0.1, 1.5],
        [2, 0.3, 1.5],
        [2.52, 0.09, 0.8],
        [3.01, 0.08, 0.6],
        [4.17, 0.05, 0.35],
      ].forEach(([m, v, d]) => tone("sine", note * m, note * m, t, d, v * k * 0.7, m < 1 ? 0.03 : 0.004));
      noise(t, 0.05, 0.22 * k, "bandpass", note * 9, note * 6, 3, 0.001);
      break;
    case "piano":
      // A grand piano arriving at the bottom of a flight of stairs.
      noise(t, 0.3, 0.6, "lowpass", 700, 120);
      [65, 69, 98, 104, 147, 156, 220, 311, 466].forEach((f, i) => tone("triangle", f * vary, f * vary * 0.995, t + i * 0.012, 1.8, 0.09, 0.003));
      [880, 1245, 1661].forEach((f, i) => tone("sine", f, f * 0.99, t + 0.25 + i * 0.13, 0.7, 0.05));
      break;
    case "whirr":
      // The machine warming up.
      tone("sawtooth", 60, 480, t, 1.2, 0.07, 0.2);
      tone("triangle", 120, 960, t, 1.2, 0.08, 0.2);
      noise(t, 1.2, 0.1, "bandpass", 400, 3000, 2, 0.4);
      break;
    case "fizz":
      noise(t, 1, 0.3, "highpass", 2600, 5200, 1, 0.03);
      [0.1, 0.3, 0.45, 0.62].forEach((d) => tone("sine", 300 + d * 500, 700 + d * 500, t + d, 0.08, 0.1));
      break;
    case "applause":
      // A ripple of clapping, running away down the house.
      for (let i = 0; i < 46; i++) {
        const u = i / 46;
        noise(t + u * 3.2 + Math.random() * 0.06, 0.03, 0.09 * k * Math.sin(Math.PI * Math.min(1, u + 0.15)), "bandpass", 1100 + Math.random() * 900, 900, 1.6, 0.001);
      }
      break;
    case "trombone":
      // One long note, sliding all the way down to the bottom.
      [1, 2, 3, 4].forEach((h) => tone(h > 2 ? "sine" : "sawtooth", 233 * h, 116 * h, t, 0.75, 0.13 / h, 0.03));
      break;
    case "parp":
      // The rudest pipe on the organ.
      tone("sawtooth", 92, 70, t + 0.2, 0.75, 0.2, 0.03);
      tone("square", 94, 69, t + 0.2, 0.75, 0.08, 0.03);
      noise(t + 0.2, 0.6, 0.12, "bandpass", 300, 180, 1.5, 0.03);
      break;
    case "organ": {
      // One key, low on the left to high on the right (k).
      const f = 98 * 2 ** (([0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19, 20, 24][Math.round(k * 13)] ?? 12) / 12);
      [1, 2, 3, 4].forEach((h, i) => tone(i ? "sine" : "triangle", f * h, f * h, t, 0.55, 0.09 / (i + 1), 0.03));
      break;
    }
    case "fanfarette":
      [392, 494, 587, 784].forEach((f, i) => [1, 2, 3].forEach((h) => tone(h > 1 ? "sine" : "triangle", f * h, f * h, t + i * 0.13, i === 3 ? 0.9 : 0.16, 0.08 / h, 0.02)));
      break;
    case "creak":
      // An old hinge.
      tone("sawtooth", 180 * vary, 320 * vary, t, 0.35, 0.05, 0.05);
      tone("sawtooth", 262 * vary, 210 * vary, t + 0.38, 0.4, 0.045, 0.05);
      break;
    case "fanfare": {
      // A hole-in-one: da-da-da-DAAA on brass, a held chord, and the party poppers going off.
      [523, 523, 523].forEach((f, i) => tone("sawtooth", f, f, t + 0.15 + i * 0.12, 0.12, 0.07, 0.01));
      [523, 659, 784, 1047].forEach((f) => tone("sawtooth", f, f, t + 0.53, 1.1, 0.05, 0.02));
      [1568, 2093, 2637, 3136].forEach((f, i) => tone("triangle", f, f, t + 0.6 + i * 0.08, 0.35, 0.09));
      [0, 0.09, 0.2].forEach((d) => noise(t + d, 0.12, 0.35, "highpass", 1800));
      break;
    }
  }
}

// ---------------------------------------------------------------- haptics

/** A short buzz (ms, or a pattern) where the phone can. */
export function buzz(pattern: number | number[]) {
  if (muted || typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {}
}

// ---------------------------------------------------------------- camera shake

/** Current shake strength (world units), decaying; read by the camera rig. */
export const shake = { amount: 0 };

export function addShake(amount: number) {
  shake.amount = Math.min(0.5, Math.max(shake.amount, amount));
}
