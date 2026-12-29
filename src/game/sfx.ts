// Sound effects, haptics and camera shake, all made on the spot: every sound
// is synthesised with the Web Audio API (no audio files to load), haptics use
// navigator.vibrate where the phone supports it (Android; iOS ignores it).
//
// The background sound for each place is in ambience.ts; it plays through here.
//
// Only the real game calls these, never the CPU's practice simulations.

import { hush, setScene, type Scene } from "./ambience";
import type { CourseId } from "./holes/courses";
import type { Ground } from "./impact";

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
  | "rim"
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
  | "fanfare"
  // The end of a hole, played by whoever's in the band here: over par, par, a good score, and a hole-in-one.
  | "bogey"
  | "par"
  | "birdie"
  | "ace"
  // Buttons, and the power dial going up (note: 0 to 1, how far)
  | "tap"
  | "notch"
  // Wild West
  | "gunshot"
  | "ricochet"
  | "whinny"
  | "rattle"
  // The Pub (and the theatre's till)
  | "glug"
  | "coins"
  | "register"
  // Mulligan's Island
  | "monkey"
  | "snap"
  | "hiss"
  | "rumble"
  | "twang"
  // The Royal Albatross
  | "crash"
  | "thunder"
  // One Small Putt
  | "doors"
  | "klaxon"
  | "laser"
  | "beam"
  | "blip"
  | "moo"
  | "rocket"
  // The Grand Bogey: the bread van and the loading bay
  | "reverse"
  | "rollUp"
  | "rollDown"
  | "honk"
  // Knick-knacks, and what gets hit
  | "smash"
  | "groan"
  | "quack"
  | "squeak"
  | "coin";

const MUTE_KEY = "memgolf.muted";
const AMBIENCE_KEY = "memgolf.ambience";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
/** Every sound effect goes in here: straight out, and round the room as well. */
let input: GainNode | null = null;
let echo: ConvolverNode | null = null;
let echoLevel: GainNode | null = null;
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

/** Where we are, for the background sound, the echo, and who plays you in at the cup. */
export function setPlace(s: Scene, on: CourseId) {
  scene = s;
  course = on;
  playScene();
  setRoom();
}

let course: CourseId = "wild-west";

/** How the place answers a sound: how long for (seconds), how bright it is (Hz), and how much of it there is. */
type Room = [long: number, bright: number, much: number];
const SMALL: Room = [0.45, 3200, 0.16];
const STONE: Room = [1.9, 2600, 0.34];
const HALL: Room = [1.5, 3000, 0.24];
const STEEL: Room = [0.8, 4800, 0.2];
/** (Everywhere else is out of doors.) */
const ROOMS: Partial<Record<Scene, Room>> = {
  mine: STONE, saloon: SMALL,
  fireside: SMALL, bar: SMALL, games: SMALL, corner: SMALL, kitchen: SMALL, lastOrders: SMALL, cellar: [0.9, 1900, 0.26],
  manor: HALL, ballroom: HALL, nursery: SMALL, crypt: STONE, river: STONE, lab: HALL, attic: SMALL, chapel: STONE, belfry: HALL, clock: HALL,
  temple: STONE, grotto: STONE,
  foyer: HALL, house: HALL, panto: HALL, storm: HALL, magic: HALL, backstage: SMALL, acttwo: HALL, bigtop: HALL, thunder: HALL, finale: HALL,
  station: STEEL, cornfield: STEEL, freezer: STEEL, visitors: STEEL, bridge: STEEL,
};
const answers = new Map<Room, AudioBuffer>();
let roomNow: Room | undefined;

function setRoom() {
  if (!ctx || !echo || !echoLevel) return;
  const room = scene ? ROOMS[scene] : undefined;
  if (room === roomNow) return;
  roomNow = room;
  echoLevel.gain.setTargetAtTime(room ? room[2] : 0, ctx.currentTime, 0.1);
  if (!room) return;
  let b = answers.get(room);
  if (!b) {
    // Noise that dies away, and gets duller as it does.
    const [long, bright] = room;
    const rate = ctx.sampleRate;
    b = ctx.createBuffer(2, Math.floor(rate * long), rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let y = 0;
      for (let i = 0; i < d.length; i++) {
        const u = i / d.length;
        y += (Math.random() * 2 - 1 - y) * (1 - Math.exp((-2 * Math.PI * bright * Math.exp(-2.2 * u)) / rate));
        d[i] = y * Math.exp(-6 * u) * Math.min(1, i / (rate * 0.008));
      }
    }
    answers.set(room, b);
  }
  echo.buffer = b;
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
    input = ctx.createGain();
    echo = ctx.createConvolver();
    echoLevel = ctx.createGain();
    echoLevel.gain.value = 0;
    input.connect(master);
    input.connect(echo).connect(echoLevel).connect(master);
    setRoom();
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
  // Every button makes a little sound (but not the power dial: that has its own).
  window.addEventListener("click", (e) => {
    const b = e.target instanceof Element ? e.target.closest("button, a") : null;
    if (b && !b.classList.contains("dial")) play("tap");
  });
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
  o.connect(g).connect(input!);
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

function noise(t: number, dur: number, vol: number, filter: BiquadFilterType, f0: number, f1 = f0, q = 1, attack = 0.002) {
  const a = ctx!;
  const s = a.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const bq = a.createBiquadFilter();
  bq.type = filter;
  bq.Q.value = q;
  bq.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) bq.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  const g = a.createGain();
  env(g, t, vol, attack, dur);
  s.connect(bq).connect(g).connect(input!);
  s.start(t, Math.random() * 0.5);
  s.stop(t + attack + dur + 0.05);
}

/** A voice through its nose or its chest: a buzz, with the two notes that make a vowel picked out of it. Pitch is [seconds, Hz] steps. */
function voice(t: number, pitch: [number, number][], a: number, b: number, vol: number, dur: number) {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(pitch[0][1], t);
  for (const [at, f] of pitch.slice(1)) o.frequency.linearRampToValueAtTime(f, t + at);
  const g = c.createGain();
  env(g, t, vol, Math.min(0.05, dur * 0.2), dur);
  for (const f of [a, b]) {
    const bq = c.createBiquadFilter();
    bq.type = "bandpass";
    bq.frequency.value = f;
    bq.Q.value = 4;
    o.connect(bq).connect(g);
  }
  g.connect(input!);
  o.start(t);
  o.stop(t + dur + 0.1);
}

/** Who plays you in at the cup: one note each, on whatever they've got. */
const PLAYERS: Record<CourseId, (f: number, t: number, dur: number, v: number) => void> = {
  // Trumpets, and a guitar.
  "wild-west": (f, t, dur, v) => {
    tone("sawtooth", f, f, t, dur, 0.6 * v, 0.02);
    tone("triangle", f / 2, f / 2, t, dur * 0.7, 0.9 * v, 0.003);
  },
  // The old piano.
  pub: (f, t, dur, v) => {
    [1, 2.004, 3.01, 4.03].forEach((k, i) => tone("triangle", f * k, f * k, t, (dur + 0.4) / (1 + i * 0.6), (1.1 * v) / (1 + i * 1.6), 0.002));
  },
  // The organ.
  haunted: (f, t, dur, v) => [0.5, 1, 2, 3].forEach((k, i) => tone(i ? "sine" : "triangle", f * k, f * k, t, dur, (0.8 * v) / (1 + i * 0.5), 0.03)),
  // Steel drums.
  island: (f, t, dur, v) => {
    tone("sine", f * 1.012, f, t, dur + 0.35, 1.1 * v, 0.002);
    tone("sine", f * 2.003, f * 2.003, t, (dur + 0.35) * 0.7, 0.7 * v, 0.015);
    tone("sine", f * 2.99, f * 2.99, t, 0.25, 0.35 * v, 0.01);
  },
  // The whole of the brass.
  theatre: (f, t, dur, v) => {
    tone("sawtooth", f * 1.003, f * 1.003, t, dur, 0.55 * v, 0.02);
    tone("sawtooth", f * 0.997, f * 0.997, t, dur, 0.55 * v, 0.02);
    tone("triangle", f, f, t, dur, 0.5 * v, 0.02);
  },
  // The palm court trio: a violin, with the piano under it.
  hotel: (f, t, dur, v) => {
    tone("sawtooth", f * 0.996, f, t, dur, 0.4 * v, 0.05);
    tone("triangle", f * 2, f * 2, t, dur, 0.35 * v, 0.05);
    [1, 2.004, 3.01].forEach((k, i) => tone("triangle", (f / 2) * k, (f / 2) * k, t, (dur + 0.4) / (1 + i * 0.6), (0.9 * v) / (1 + i * 1.6), 0.002));
  },
  // Something with a lot of switches on it.
  space: (f, t, dur, v) => {
    tone("square", f, f, t, dur, 0.24 * v, 0.004);
    tone("sine", f * 2, f * 2, t, dur + 0.5, 0.8 * v, 0.004);
    tone("sine", f * 2.01, f * 2.01, t + 0.16, dur + 0.4, 0.22 * v, 0.004);
  },
};

/** The note each course's tune comes home to (semitones from A). */
const HOME: Record<CourseId, number> = { "wild-west": 10, pub: 5, haunted: 5, island: 8, theatre: 3, hotel: 8, space: 5 };

const hz = (n: number) => 440 * 2 ** (n / 12);
/** What they play, in the key of the course's tune: a phrase for a good score, and a grander one (then a chord) for a hole-in-one. [beat, note, length] */
const PLAYED: Record<CourseId, { beat: number; birdie: [number, number, number][]; ace: [number, number, number][]; chord: number[] }> = {
  "wild-west": { beat: 0.13, birdie: [[0, 5, 1], [1, 10, 1], [2, 14, 1], [3, 17, 4]], ace: [[0, 5, 1], [1, 10, 1], [2, 10, 0.5], [2.5, 12, 0.5], [3, 14, 2]], chord: [-2, 5, 10, 14, 17] },
  pub: { beat: 0.12, birdie: [[0, 0, 1], [1, 5, 1], [2, 9, 1], [3, 12, 1], [4, 9, 1], [5, 17, 4]], ace: [[0, 5, 1], [1, 7, 1], [2, 9, 1], [3, 12, 1], [4, 14, 1], [5, 16, 1]], chord: [-7, 0, 5, 9, 17] },
  haunted: { beat: 0.15, birdie: [[0, 0, 0.5], [0.5, 1, 0.5], [1, 0, 1], [2, 5, 1], [3, 9, 4]], ace: [[0, 5, 1], [1, 8, 1], [2, 7, 1], [3, 12, 1]], chord: [-7, 0, 5, 9, 12] },
  island: { beat: 0.13, birdie: [[0, 3, 1.5], [1.5, 8, 1.5], [3, 12, 1], [4, 15, 4]], ace: [[0, 3, 1], [1, 8, 0.5], [1.5, 12, 1], [2.5, 10, 0.5], [3, 12, 1]], chord: [-4, 3, 8, 12, 20] },
  theatre: { beat: 0.13, birdie: [[0, -2, 1], [1, 3, 1], [2, 7, 1], [3, 10, 4]], ace: [[0, -2, 0.7], [1, -2, 0.7], [2, -2, 0.7], [3, 7, 1]], chord: [-9, -2, 3, 7, 15] },
  hotel: { beat: 0.12, birdie: [[0, 0, 1], [1, 4, 1], [2, 8, 1], [3, 10, 1], [4, 8, 1], [5, 12, 4]], ace: [[0, 8, 0.7], [1, 8, 0.7], [2, 10, 0.7], [3, 8, 0.7], [4, 12, 1], [5, 15, 1]], chord: [-4, 3, 8, 12, 20] },
  space: { beat: 0.1, birdie: [[0, 5, 1], [1, 9, 1], [2, 12, 1], [3, 16, 1], [4, 19, 4]], ace: [[0, 5, 1], [1, 9, 1], [2, 12, 1], [3, 16, 1], [4, 12, 1], [5, 16, 1]], chord: [-7, 0, 5, 9, 16] },
};

// ---------------------------------------------------------------- the sounds

/** Last time each sound played, so a burst of contacts doesn't machine-gun. */
const lastPlayed = new Map<Sfx, number>();
const MIN_GAP: Partial<Record<Sfx, number>> = { blip: 0.05, doors: 0.3, crash: 0.3, wood: 0.06, stone: 0.06, glass: 0.08, metal: 0.08, rim: 0.2, tap: 0.05, notch: 0.03, cushion: 0.06, soft: 0.08, knock: 0.05, thud: 0.15, boing: 0.12 };

/** Play a sound. `k`: how hard (0 to 1): putt power, impact speed... `note`: for a bell, how big it is (Hz). */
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
      noise(t, 0.04, 0.25 + 0.45 * k, "bandpass", 2600 * vary, 1800, 2.5);
      tone("triangle", 1250 * vary, 900, t, 0.06, 0.12 + 0.2 * k);
      tone("sine", 230 * vary, 140, t, 0.07, 0.08 + 0.3 * k, 0.001);
      // (A big one's heard going.)
      if (k > 0.65) noise(t + 0.03, 0.22, 0.12 * k, "bandpass", 700, 2400, 1.5, 0.06);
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
      // Rattle round the rim, then the plonk at the bottom: harder, the faster it came in.
      noise(t, 0.05, 0.12 + 0.18 * k, "bandpass", 1800 * vary, 1400, 3);
      noise(t + 0.07, 0.05, 0.1 + 0.14 * k, "bandpass", 1500 * vary, 1200, 3);
      tone("sine", 420 * vary, 260, t + 0.16, 0.18, 0.3 + 0.15 * k);
      noise(t + 0.16, 0.08, 0.14 + 0.1 * k, "lowpass", 700, 300, 1);
      // Then it settles: a few little knocks on the tin, closer and closer together.
      for (let i = 0, at = 0.3; i < 4; at += 0.1 * 0.7 ** i, i++) {
        const v = (0.07 + 0.09 * k) * 0.6 ** i;
        tone("triangle", (610 + i * 25) * vary, 540, t + at, 0.05, v, 0.001);
        noise(t + at, 0.02, v, "bandpass", 1900, 1500, 3, 0.001);
      }
      break;
    case "rim":
      // Round the edge of the cup and out again: so near.
      for (let i = 0; i < 4; i++) noise(t + i * 0.035, 0.03, (0.24 + 0.3 * k) * 0.8 ** i, "bandpass", (1500 + i * 160) * vary, 1300 + i * 160, 4, 0.001);
      tone("triangle", 880 * vary, 850 * vary, t, 0.16, 0.09 + 0.12 * k, 0.001);
      break;
    case "tap":
      tone("sine", 620, 480, t, 0.035, 0.09, 0.002);
      noise(t, 0.015, 0.06, "bandpass", 2400, 2000, 2, 0.001);
      break;
    case "notch":
      // Up the dial, a click at a time; and a ping at the very top.
      tone("triangle", 330 + 440 * note, 330 + 440 * note, t, 0.03, 0.03 + 0.04 * note, 0.001);
      if (note >= 1) tone("sine", 1540, 1540, t, 0.12, 0.05, 0.002);
      break;
    case "splash":
      noise(t, 0.45, 0.5, "lowpass", 3000, 400, 0.8, 0.01);
      noise(t + 0.05, 0.3, 0.2, "bandpass", 1200, 2400, 4, 0.02);
      // The plop, and the drops coming down again.
      tone("sine", 260 * vary, 620 * vary, t + 0.07, 0.11, 0.18, 0.01);
      for (let i = 0; i < 5; i++) tone("sine", 700 + Math.random() * 700, 1500, t + 0.25 + i * 0.07 + Math.random() * 0.05, 0.035, 0.05, 0.004);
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
      noise(t, 0.03, 0.5 * k, "highpass", 1800, 1800, 0.7, 0.001);
      noise(t, 0.7, 0.9, "lowpass", 1800, 90, 0.8, 0.003);
      tone("sine", 130, 35, t, 0.5, 0.6);
      tone("triangle", 190, 60, t, 0.22, 0.25);
      noise(t + 0.25, 1.3, 0.16, "lowpass", 420, 110, 0.8, 0.15);
      break;
    case "zap":
      for (let i = 0; i < 4; i++) noise(t + i * 0.045, 0.04, 0.35, "highpass", 2000 + i * 700, 2000 + i * 700, 1, 0.001);
      tone("sawtooth", 900, 120, t, 0.25, 0.12);
      break;
    case "smash":
      noise(t, 0.16, 0.5 * k, "highpass", 3200, 5200, 0.8);
      for (let i = 0; i < 6; i++) tone("sine", 2200 + Math.random() * 3600, 1900 + Math.random() * 3000, t + 0.02 + Math.random() * 0.16, 0.12 + Math.random() * 0.12, 0.09 * k);
      break;
    case "groan":
      voice(t, [[0, 88], [0.25, 112], [0.8, 62]], 380, 820, 0.5 * k, 0.85);
      break;
    case "quack":
      voice(t, [[0, 330], [0.12, 230]], 950, 1900, 0.4 * k, 0.14);
      voice(t + 0.2, [[0, 300], [0.1, 215]], 950, 1900, 0.28 * k, 0.12);
      break;
    case "squeak":
      tone("triangle", 1100, 2100, t, 0.07, 0.16 * k);
      tone("triangle", 1900, 1250, t + 0.1, 0.09, 0.13 * k);
      break;
    case "coin":
      tone("triangle", 988, 988, t, 0.07, 0.2 * k);
      tone("triangle", 1319, 1319, t + 0.08, 0.34, 0.22 * k);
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
    case "par": {
      // Up to the home note, and that's that.
      const h = HOME[course];
      hush(ctx, 0.8);
      for (const [d, n, l] of [[0.34, h - 5, 0.13], [0.48, h, 0.45]]) PLAYERS[course](hz(n), t + d, l, 0.1);
      break;
    }
    case "bogey": {
      // Never mind: the same band, sagging a bit.
      const h = HOME[course] - 12;
      hush(ctx, 1);
      for (const [d, n, l] of [[0.34, h + 4, 0.16], [0.54, h + 3, 0.16], [0.74, h, 0.4]]) PLAYERS[course](hz(n), t + d, l, 0.085);
      break;
    }
    case "birdie": {
      const p = PLAYED[course];
      hush(ctx, 1.2);
      for (const [b, n, l] of p.birdie) PLAYERS[course](hz(n), t + 0.1 + b * p.beat, l * p.beat * 1.1, 0.14);
      break;
    }
    case "ace": {
      const p = PLAYED[course];
      hush(ctx, 3);
      const last = p.ace[p.ace.length - 1];
      const end = t + 0.12 + (last[0] + last[2]) * p.beat;
      for (const [b, n, l] of p.ace) PLAYERS[course](hz(n), t + 0.12 + b * p.beat, l * p.beat * 1.1, 0.15);
      p.chord.forEach((n) => PLAYERS[course](hz(n), end, 1.5, 0.085));
      // Glitter, and the party poppers going off.
      p.chord.slice(1).forEach((n, i) => tone("triangle", hz(n + 24), hz(n + 24), end + 0.08 + i * 0.08, 0.35, 0.07));
      [0, 0.09, 0.2].forEach((d) => noise(t + d, 0.12, 0.35, "highpass", 1800));
      if (course === "theatre") for (let i = 0; i < 40; i++) noise(end + 0.2 + i * 0.06 + Math.random() * 0.05, 0.03, 0.09 * Math.sin(Math.PI * Math.min(1, i / 40 + 0.1)), "bandpass", 1100 + Math.random() * 900, 900, 1.6, 0.001);
      if (course === "wild-west") [0.25, 0.5].forEach((d) => noise(end + d, 0.25, 0.4, "lowpass", 3200, 200, 0.8, 0.001));
      if (course === "pub") [0.1, 0.22].forEach((d) => [2350, 3920].forEach((f) => tone("sine", f, f, end + d, 0.5, 0.07, 0.001)));
      break;
    }
    case "gunshot":
      // A crack, a boom, and the canyon handing it back.
      noise(t, 0.03, 0.8 * k, "highpass", 2200, 2200, 0.7, 0.001);
      noise(t, 0.28, 0.9 * k, "lowpass", 3600, 160, 0.8, 0.001);
      tone("sine", 190, 45, t, 0.2, 0.5 * k, 0.001);
      [0.24, 0.47, 0.8].forEach((d, i) => noise(t + d, 0.35, (0.2 * k) / (i + 1), "lowpass", 1100 - i * 250, 180, 0.8, 0.02));
      break;
    case "ricochet":
      // "Pee-yowww."
      noise(t, 0.025, 0.6 * k, "highpass", 2600, 2600, 0.7, 0.001);
      tone("triangle", 2700 * vary, 900, t + 0.02, 0.6, 0.13 * k, 0.004);
      tone("sine", 2760 * vary, 860, t + 0.02, 0.55, 0.1 * k, 0.004);
      break;
    case "whinny":
      // Not a happy horse. Then both back feet.
      voice(t, [[0, 700], ...Array.from({ length: 14 }, (_, i): [number, number] => [0.1 + i * 0.05, (1080 - i * 42) * (i % 2 ? 0.86 : 1.08)])], 1150, 2300, 0.5 * k, 0.85);
      noise(t + 0.08, 0.7, 0.07 * k, "bandpass", 2200, 1200, 2, 0.05);
      noise(t, 0.12, 0.5 * k, "lowpass", 700, 160, 1, 0.002);
      tone("sine", 170, 70, t, 0.16, 0.5 * k, 0.002);
      break;
    case "rattle":
      // A tail, being shaken at you.
      for (let i = 0; i < 22; i++) noise(t + i * 0.028, 0.02, 0.28 * k * Math.sin((Math.PI * (i + 2)) / 25), "highpass", 4800, 4800, 1, 0.001);
      break;
    case "glug":
      // Down the hatch: each glug a bit higher than the last.
      for (let i = 0; i < 6; i++) tone("sine", (210 + i * 38) * vary, (400 + i * 62) * vary, t + i * 0.13, 0.09, 0.26 * k, 0.012);
      noise(t, 0.75, 0.09 * k, "lowpass", 900, 500, 1, 0.05);
      break;
    case "coins":
      // Out of the slot and into the tray.
      for (let i = 0; i < 12; i++) {
        const f = 2900 + Math.random() * 1700;
        const at = t + i * 0.065 + Math.random() * 0.03;
        tone("sine", f, f * 0.998, at, 0.16, 0.08 * k, 0.001);
        tone("sine", f * 1.51, f * 1.5, at, 0.09, 0.045 * k, 0.001);
        noise(at, 0.012, 0.1 * k, "highpass", 4200, 4200, 0.7, 0.001);
      }
      break;
    case "register":
      // Ka... ching!
      noise(t, 0.05, 0.4 * k, "bandpass", 1400, 900, 2, 0.001);
      noise(t + 0.09, 0.06, 0.45 * k, "bandpass", 2100, 1500, 2, 0.001);
      [2093, 4190, 5560].forEach((f, i) => tone("sine", f, f, t + 0.13, 0.9 / (i + 1), (0.24 * k) / (i + 1), 0.001));
      noise(t + 0.16, 0.24, 0.22 * k, "bandpass", 500, 1100, 1.5, 0.05);
      break;
    case "monkey":
      [0, 0.13, 0.25, 0.37, 0.52].forEach((d, i) => voice(t + d, [[0, 520 + i * 110], [0.05, 860 + i * 120], [0.12, 560 + i * 90]], 760 + i * 90, 1750, 0.42 * k, 0.12));
      break;
    case "snap":
      // Jaws.
      noise(t, 0.03, 0.7 * k, "bandpass", 1900, 1100, 1.5, 0.001);
      tone("triangle", 520 * vary, 260, t, 0.06, 0.4 * k, 0.001);
      tone("sine", 140, 70, t, 0.12, 0.45 * k, 0.001);
      break;
    case "hiss":
      noise(t, 0.95, 0.32 * k, "highpass", 3400, 5600, 0.9, 0.09);
      noise(t, 0.7, 0.1 * k, "bandpass", 1700, 2600, 2, 0.12);
      break;
    case "rumble":
      // Something very heavy, on the move.
      noise(t, 1.5, 0.75 * k, "lowpass", 260, 130, 1, 0.18);
      for (let i = 0; i < 8; i++) {
        noise(t + i * 0.16 + Math.random() * 0.06, 0.08, 0.35 * k * (1 - i / 11), "bandpass", 420 + Math.random() * 420, 300, 1.6, 0.003);
        tone("sine", 130 + Math.random() * 40, 85, t + i * 0.16, 0.12, 0.2 * k * (1 - i / 11), 0.004);
      }
      break;
    case "twang":
      // A ruler on the edge of a desk; or a rope with a ball on it.
      for (let i = 0; i < 9; i++) tone("sawtooth", 150 + i * 13, 120 + i * 13, t + 0.62 * (1 - 0.8 ** i), 0.07, 0.16 * k * 0.84 ** i, 0.002);
      tone("triangle", 155, 235, t, 0.6, 0.34 * k, 0.002);
      break;
    case "crash":
      // A pair of cymbals, and a drum to go with them.
      noise(t, 1.7, 0.45 * k, "highpass", 3600, 5200, 0.7, 0.002);
      noise(t, 0.8, 0.25 * k, "bandpass", 2400, 3000, 0.8, 0.002);
      [3170, 4310, 5890].forEach((f) => tone("square", f, f * 0.998, t, 0.7, 0.012 * k, 0.001));
      tone("sine", 150, 65, t, 0.3, 0.5 * k, 0.002);
      break;
    case "thunder":
      // Cannonballs down a wooden trough, which is how it's done.
      noise(t, 0.12, 0.35 * k, "bandpass", 1300, 500, 0.8, 0.002);
      noise(t, 2.1, 0.8 * k, "lowpass", 330, 110, 1, 0.08);
      for (let i = 0; i < 10; i++) tone("sine", 118 + Math.random() * 60, 75, t + i * 0.15 + Math.random() * 0.05, 0.2, 0.28 * k * (1 - i / 13), 0.006);
      break;
    case "doors":
      // "Pssht." Clunk.
      noise(t, 0.3, 0.26 * k, "highpass", 2400, 5200, 0.8, 0.015);
      tone("sine", 320, 560, t, 0.24, 0.1 * k, 0.03);
      tone("sine", 165, 80, t + 0.27, 0.12, 0.4 * k, 0.002);
      noise(t + 0.27, 0.05, 0.25 * k, "bandpass", 1100, 700, 1.6, 0.001);
      break;
    case "klaxon":
      // "Awoooga."
      [0, 0.62].forEach((d) => {
        tone("sawtooth", 300, 540, t + d, 0.4, 0.17 * k, 0.03);
        tone("square", 302, 545, t + d, 0.4, 0.09 * k, 0.03);
      });
      break;
    case "laser":
      tone("sawtooth", 2400 * vary, 170, t, 0.24, 0.16 * k, 0.001);
      tone("square", 1600 * vary, 110, t, 0.2, 0.09 * k, 0.001);
      noise(t, 0.05, 0.18 * k, "highpass", 3000, 3000, 0.8, 0.001);
      break;
    case "beam":
      // Going up.
      for (let i = 0; i < 14; i++) tone("sine", 300 + i * 48, (300 + i * 48) * (i % 2 ? 1.35 : 0.8), t + i * 0.085, 0.1, 0.13 * k, 0.02);
      tone("triangle", 150, 620, t, 1.2, 0.12 * k, 0.15);
      break;
    case "blip":
      tone("sine", note * 4, note * 4, t, 0.09, 0.24 * k, 0.003);
      tone("sine", note * 6, note * 6, t + 0.1, 0.14, 0.18 * k, 0.003);
      break;
    case "moo":
      voice(t, [[0, 118], [0.25, 172], [0.7, 158], [1.05, 112]], 430, 880, 1 * k, 1.05);
      break;
    case "reverse":
      // A van going backwards. (Rounded off, so it doesn't grate.)
      tone("triangle", note, note, t, 0.34, 0.26 * k, 0.008);
      tone("square", note, note, t, 0.3, 0.05 * k, 0.008);
      tone("sine", note * 2, note * 2, t, 0.26, 0.08 * k, 0.008);
      break;
    case "rollUp":
      // Slats rattling up over a drum, faster and higher.
      for (let i = 0; i < 9; i++) {
        noise(t + i * 0.03, 0.03, (0.18 + i * 0.012) * k, "bandpass", 1100 + i * 190, 900 + i * 150, 2, 0.001);
        tone("triangle", 260 + i * 34, 240 + i * 30, t + i * 0.03, 0.04, 0.1 * k, 0.001);
      }
      tone("triangle", 1240, 1230, t + 0.28, 0.25, 0.09 * k, 0.001);
      break;
    case "rollDown":
      for (let i = 0; i < 5; i++) noise(t + i * 0.022, 0.025, 0.2 * k, "bandpass", 2300 - i * 260, 1200, 2, 0.001);
      // Bang.
      tone("sine", 150, 62, t + 0.11, 0.2, 0.5 * k, 0.002);
      noise(t + 0.11, 0.16, 0.34 * k, "lowpass", 1500, 350, 0.8, 0.001);
      [523, 811, 1290].forEach((f, i) => tone("triangle", f, f * 0.99, t + 0.11, 0.42 - i * 0.1, (0.1 - i * 0.025) * k, 0.001));
      break;
    case "honk":
      // "Parp-parp!" An old one, with a rubber bulb.
      [0, 0.2].forEach((d, i) => {
        tone("sawtooth", 330, 300, t + d, i ? 0.28 : 0.11, 0.13 * k, 0.012);
        tone("square", 415, 380, t + d, i ? 0.28 : 0.11, 0.06 * k, 0.012);
      });
      break;
    case "rocket":
      noise(t, 2.2, 0.85 * k, "lowpass", 380, 900, 0.8, 0.3);
      noise(t, 1.9, 0.25 * k, "bandpass", 1400, 2600, 0.7, 0.5);
      tone("sawtooth", 48, 88, t, 1.8, 0.16 * k, 0.3);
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

// ---------------------------------------------------------------- rolling

/** How a ball sounds rolling on something: [the rumble of it (Hz), how sharply that's picked out, how loud; the hiss over the top (Hz), and how loud that is]. */
const ROLLS: Record<Ground, [body: number, q: number, much: number, hiss: number, over: number]> = {
  soft: [300, 0.7, 0.27, 1100, 0.02],
  wood: [310, 2.2, 0.52, 1500, 0.05],
  stone: [520, 1.2, 0.26, 2600, 0.07],
  metal: [760, 5, 0.38, 3400, 0.057],
  glass: [1150, 6, 0.24, 4600, 0.05],
  grit: [420, 0.6, 0.12, 3000, 0.1],
  wet: [340, 0.8, 0.14, 1900, 0.08],
};
/** As loud as it gets from this speed up (units a second), and too slow to hear below this. */
const ROLL_LOUD = 11;
const ROLL_FAINT = 0.25;

let rolling: { src: AudioBufferSourceNode; body: BiquadFilterNode; hiss: BiquadFilterNode; low: GainNode; high: GainNode } | null = null;

/** The sound of a ball rolling: call it every frame, with what it's on and how fast (null, or too slow: quiet). */
export function roll(on: Ground | null, speed: number) {
  if (!ctx || !input) return;
  const t = ctx.currentTime;
  if (!on || speed < ROLL_FAINT || muted || ctx.state !== "running") {
    if (!rolling) return;
    rolling.low.gain.setTargetAtTime(0, t, 0.04);
    rolling.high.gain.setTargetAtTime(0, t, 0.04);
    rolling.src.stop(t + 0.3);
    rolling = null;
    return;
  }
  const fresh = !rolling;
  if (!rolling) {
    const part = (type: BiquadFilterType) => {
      const f = ctx!.createBiquadFilter();
      const g = ctx!.createGain();
      f.type = type;
      g.gain.value = 0;
      f.connect(g).connect(input!);
      return [f, g] as const;
    };
    const [body, low] = part("bandpass");
    const [hiss, high] = part("highpass");
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    src.connect(body);
    src.connect(hiss);
    src.start(t, Math.random() * 0.5);
    rolling = { src, body, hiss, low, high };
  }
  const [f, q, much, over, air] = ROLLS[on];
  const k = Math.min(1, speed / ROLL_LOUD);
  // Faster is louder, and higher.
  const v = k ** 0.75;
  const up = 0.75 + 0.6 * k;
  const ease = fresh ? 0.001 : 0.05;
  rolling.body.Q.setTargetAtTime(q, t, ease);
  rolling.body.frequency.setTargetAtTime(f * up, t, ease);
  rolling.hiss.frequency.setTargetAtTime(over * up, t, ease);
  rolling.low.gain.setTargetAtTime(much * v, t, 0.04);
  rolling.high.gain.setTargetAtTime(air * v, t, 0.04);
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
