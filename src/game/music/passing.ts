// Things you hear go by, now and then, on each course: a coyote and a far-off
// train out West, parrots and monkeys in the jungle, an audience, a garbled
// announcement on the station. (The mansion's are in haunted/score.ts and the
// pub's indoors ones in pub/sounds.ts.)
import { sing, type Kit } from "../haunted/score";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const side = () => rnd(-0.9, 0.9);

export type Passing =
  | "coyote" | "hooves" | "train" | "anvil" | "rattler" | "spurs" | "gate"
  | "dog" | "pigeon" | "bottles" | "bicycle"
  | "parrot" | "monkeys" | "frogs" | "conch" | "timbers" | "rumble"
  | "cough" | "laughter" | "clapping" | "carpenter" | "callBell" | "slam"
  | "tannoy" | "airlock" | "blips" | "moo" | "saucer" | "breathing" | "clank";

/** Every so often, one of `list`, dealt like cards so that nothing turns up twice running. */
export function passing(kit: Kit, every: [number, number], list: Passing[], vol = 1) {
  const { ctx, note, place, puff, record, often } = kit;
  /** Play a recording from over there, with an echo off whatever's behind you. */
  const far = (t: number, b: AudioBuffer, v: number, pan: number, rate = 1, cut = 2400, echo = 0.3) => {
    [1, echo, echo * echo].forEach((k, i) => {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.playbackRate.value = rate;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = cut * (1 - i * 0.25);
      const g = ctx.createGain();
      g.gain.value = v * k * vol;
      s.connect(lp).connect(g).connect(place(i % 2 ? -pan : pan));
      s.start(t + i * 0.31);
    });
  };
  const voice = (name: string, seconds: number, at: Parameters<typeof sing>[2]) => record(`voice-${name}`, seconds, (d, rate) => sing(d, rate, at));

  const play: Record<Passing, (t: number) => void> = {
    // "Yip, yip, ow-oooooooo."
    coyote: (t) =>
      far(t, voice("coyote", 3.4, (u) => {
        if (u < 0.6) {
          const w = (u % 0.3) / 0.3;
          return { f: 520 + w * 260, v: w < 0.5 ? Math.sin(w * TAU) * 0.6 : 0, a: 700, b: 1500, breath: 0.15 };
        }
        const w = (u - 0.6) / 2.8;
        return { f: 470 + 330 * Math.min(1, w * 5) - 260 * w * w + Math.sin(u * 32) * 7, v: Math.sin(Math.PI * w) ** 0.6, a: 620, b: 1100, breath: 0.12 };
      }), 0.07, side(), rnd(0.85, 1.1), 1800, 0.45),
    // Somebody riding by: up on one side, away on the other.
    hooves: (t) => {
      const from = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 27; i++) {
        const k = i / 27;
        const at = t + Math.floor(i / 3) * 0.42 + [0, 0.11, 0.2][i % 3];
        const v = Math.sin(Math.PI * k) ** 1.3 * (i % 3 === 2 ? 1 : 0.6);
        note(at, "triangle", rnd(420, 500), 330, 0.05, 0.022 * v * vol + 0.0001, from * (1 - 2 * k), 0.002);
        puff(at, "lowpass", 480, 0.05, 0.04 * v * vol + 0.0001, from * (1 - 2 * k));
      }
    },
    // A steam whistle, three miles off.
    train: (t) => {
      const pan = side();
      for (const [d, l] of [[0, 1.1], [1.35, 0.35], [1.85, 1.9]]) for (const f of [311, 370, 466, 554]) {
        note(t + d, "triangle", f * 0.985, f, l, 0.0075 * vol, pan, 0.12);
        note(t + d + 0.5, "sine", f * 0.985, f * 0.98, l, 0.002 * vol, -pan, 0.2);
      }
      for (let i = 0; i < 14; i++) puff(t + 4 + i * 0.24, "bandpass", 420, 0.13, 0.018 * (1 - i / 15) * vol, pan, 0.02, 0.8);
    },
    anvil: (t) => {
      const pan = side();
      const n = Math.floor(rnd(3, 6));
      for (let i = 0; i < n; i++) for (const [d, k] of [[0, 1], [0.21, 0.35]]) {
        note(t + i * 0.72 + d, "sine", 1870, 1866, 0.7, 0.011 * k * vol, pan, 0.001);
        note(t + i * 0.72 + d, "sine", 3140, 3130, 0.35, 0.006 * k * vol, pan, 0.001);
        note(t + i * 0.72 + d, "triangle", 5210, 5200, 0.1, 0.004 * k * vol, pan, 0.001);
      }
    },
    rattler: (t) => {
      const pan = side();
      const l = rnd(0.9, 1.7);
      for (let u = 0; u < l; u += 0.032) puff(t + u, "highpass", 5200, 0.02, 0.02 * Math.sin((Math.PI * u) / l) * vol + 0.0001, pan);
    },
    // Somebody crossing the boardwalk who's in no hurry at all.
    spurs: (t) => {
      const from = side();
      for (let i = 0; i < 5; i++) {
        const at = t + i * 0.68;
        const pan = from * (1 - i / 2.5);
        puff(at, "lowpass", 300, 0.09, 0.075 * vol, pan, 0.003);
        [0.05, 0.1, 0.17].forEach((d) => note(at + d, "sine", rnd(3900, 5200), 3900, 0.12, 0.0045 * vol, pan, 0.001));
      }
    },
    // A batwing door, or a windmill, or a gate nobody's shut.
    gate: (t) => {
      const pan = side();
      [0, 0.75, 1.4].forEach((d, i) => {
        const f = rnd(420, 520);
        note(t + d, "sawtooth", f, f * (i % 2 ? 0.72 : 1.35), 0.42, (0.0055 - i * 0.0013) * vol, pan, 0.1);
      });
    },
    dog: (t) => {
      const b = voice("dog", 0.24, (u) => ({ f: 330 - u * 620, v: Math.sin(Math.PI * Math.min(1, u / 0.2)) ** 0.6, a: 780, b: 1500, breath: 0.25 }));
      const pan = side();
      const rate = rnd(0.8, 1.15);
      [0, 0.32, ...(Math.random() < 0.5 ? [1.1] : [])].forEach((d) => far(t + d, b, 0.055, pan, rate, 1700, 0.2));
    },
    // "My toe HURTS, Betty."
    pigeon: (t) => {
      const pan = side();
      for (let r = 0; r < 2; r++) for (const [d, l, f] of [[0, 0.2, 455], [0.3, 0.42, 520], [0.78, 0.3, 480], [1.2, 0.16, 450], [1.42, 0.2, 440]]) note(t + r * 1.9 + d, "sine", f, f * 0.95, l, 0.011 * vol, pan, 0.05);
    },
    // A crate of milk being put down by somebody in a hurry.
    bottles: (t) => {
      const pan = side();
      for (let i = 0; i < 8; i++) {
        const at = t + i * 0.055 + rnd(0, 0.03);
        const f = rnd(1900, 3300);
        note(at, "sine", f, f * 0.995, 0.22, 0.009 * (1 - i / 10) * vol, pan, 0.001);
        note(at, "sine", f * 2.7, f * 2.68, 0.07, 0.003 * (1 - i / 10) * vol, pan, 0.001);
      }
      puff(t + 0.02, "lowpass", 420, 0.09, 0.05 * vol, pan, 0.003);
    },
    // Tring-tring, going by.
    bicycle: (t) => {
      const from = Math.random() < 0.5 ? 0.9 : -0.9;
      for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
        const at = t + r * 0.55 + i * 0.045;
        note(at, "sine", 2350, 2340, 0.16, 0.007 * vol, from * (1 - r), 0.001);
        note(at, "sine", 3720, 3700, 0.09, 0.003 * vol, from * (1 - r), 0.001);
      }
    },
    parrot: (t) => {
      const b = voice("parrot", 0.42, (u) => {
        const w = u / 0.42;
        return { f: 780 + Math.sin(w * Math.PI) * 520 + Math.sin(u * 400) * 90, v: Math.sin(Math.PI * w) ** 0.5, a: 1350, b: 2700, breath: 0.3 };
      });
      const pan = side();
      const n = Math.floor(rnd(1, 4));
      for (let i = 0; i < n; i++) far(t + i * 0.5, b, 0.045, pan, rnd(0.9, 1.15), 4200, 0.3);
    },
    // "Ooh. Ooh. OOH! AAH! AAH!"
    monkeys: (t) =>
      far(t, voice("monkeys", 2.3, (u) => {
        const k = Math.floor(u / 0.25);
        const w = (u % 0.25) / 0.25;
        const up = Math.min(1, k / 6);
        return { f: (300 + up * 420) * (0.85 + Math.sin(Math.PI * w) * 0.3), v: k > 8 ? 0 : Math.sin(Math.PI * Math.min(1, w * 1.4)) * (0.35 + up * 0.65), a: 420 + up * 560, b: 900 + up * 900, breath: 0.2 };
      }), 0.06, side(), rnd(0.9, 1.2), 2600, 0.35),
    frogs: (t) => {
      const pan = side();
      const f = rnd(210, 330);
      const n = Math.floor(rnd(2, 5));
      for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) note(t + i * 0.55 + j * 0.026, "triangle", f * 2.4, f * 2.1, 0.022, 0.012 * Math.sin((Math.PI * (j + 1)) / 8) * vol, pan, 0.004);
    },
    conch: (t) => {
      const pan = side();
      for (const [k, v] of [[1, 1], [2, 0.6], [3, 0.35], [4, 0.12]]) {
        note(t, "triangle", 218 * k, 233 * k, 1.7, 0.014 * v * vol, pan, 0.3);
        note(t + 0.7, "sine", 224 * k, 231 * k, 1.6, 0.004 * v * vol, -pan, 0.3);
      }
    },
    timbers: (t) => {
      const pan = side();
      const f = rnd(115, 160);
      note(t, "sawtooth", f, f * 1.5, 0.9, 0.012 * vol, pan, 0.3);
      note(t + 1, "sawtooth", f * 1.35, f * 0.9, 0.7, 0.009 * vol, pan, 0.2);
      puff(t + 1.7, "lowpass", 420, 0.08, 0.05 * vol, pan, 0.003);
    },
    rumble: (t) => {
      puff(t, "lowpass", 190, 3, 0.2 * vol, side(), 0.9);
      puff(t + 0.8, "bandpass", 330, 2, 0.045 * vol, side(), 0.6, 0.8);
    },
    cough: (t) => {
      const pan = side();
      [0, 0.24].forEach((d) => {
        puff(t + d, "bandpass", 780, 0.11, 0.045 * vol, pan, 0.006, 1.2);
        note(t + d, "sawtooth", 210, 130, 0.09, 0.007 * vol, pan, 0.006);
      });
    },
    // A whole house of it: lots of people, each a little out with the rest.
    laughter: (t) =>
      far(t, record("laughter", 3, (d, rate) => {
        const one = new Float32Array(d.length);
        for (let who = 0; who < 9; who++) {
          const f0 = who % 2 ? rnd(210, 320) : rnd(120, 175);
          const gap = rnd(0.15, 0.21);
          const wait = rnd(0, 0.45);
          sing(one, rate, (u) => {
            const k = Math.floor((u - wait) / gap);
            const w = ((u - wait) % gap) / gap;
            return { f: f0 * (1.15 - k * 0.018) * (1.08 - w * 0.2), v: u < wait || k > 11 ? 0 : Math.sin(Math.PI * Math.min(1, w * 1.5)) * Math.max(0, 1 - k * 0.08), a: 640, b: who % 2 ? 1350 : 1120, breath: 0.25 };
          });
          for (let i = 0; i < d.length; i++) d[i] += one[i] / 5;
        }
      }), 0.055, side() * 0.4, rnd(0.94, 1.06), 1900, 0.35),
    clapping: (t) => {
      for (let i = 0; i < 60; i++) {
        const u = i / 60;
        puff(t + u * 3 + rnd(0, 0.06), "bandpass", rnd(1000, 1900), 0.025, 0.02 * Math.sin(Math.PI * Math.min(1, u + 0.12)) * vol + 0.0001, side(), 0.002, 1.5);
      }
    },
    // Still nailing the set together.
    carpenter: (t) => {
      const pan = side();
      const n = Math.floor(rnd(3, 6));
      for (let i = 0; i < n; i++) {
        note(t + i * 0.34, "triangle", 640 + i * 25, 470, 0.06, 0.018 * vol, pan, 0.001);
        puff(t + i * 0.34, "bandpass", 1700, 0.03, 0.04 * vol, pan, 0.001, 1.5);
      }
    },
    // "Beginners, please."
    callBell: (t) => {
      const pan = side();
      for (let i = 0; i < 16; i++) note(t + i * 0.055 + (i > 7 ? 0.35 : 0), "sine", 2150, 2145, 0.12, 0.0065 * vol, pan, 0.001);
    },
    slam: (t) => {
      const pan = side();
      puff(t, "lowpass", 520, 0.14, 0.12 * vol, pan);
      note(t, "sine", 165, 110, 0.16, 0.03 * vol, pan, 0.002);
      puff(t + 0.05, "bandpass", 2300, 0.03, 0.025 * vol, pan, 0.001, 2);
    },
    // Bing-bong. "Mumble mumble mumble, gate mumble."
    tannoy: (t) => {
      [659, 523].forEach((f, i) => {
        note(t + i * 0.42, "sine", f, f, 0.9, 0.02 * vol, 0.25, 0.005);
        note(t + i * 0.42, "sine", f * 2, f * 2, 0.4, 0.005 * vol, 0.25, 0.005);
      });
      far(t + 1.25, record("tannoy", 2.6, (d, rate) => {
        let a = 500, b = 1500, f = 190, open = 0;
        let next = 0;
        sing(d, rate, (u) => {
          if (u > next) {
            next = u + rnd(0.09, 0.19);
            open = Math.random() < 0.8 ? rnd(0.5, 1) : 0.05;
            [a, b, f] = [rnd(320, 800), rnd(1000, 2300), rnd(165, 235)];
          }
          return { f, v: open * Math.min(1, (2.6 - u) * 5), a, b, breath: 0.12 };
        });
        // Out of a very small speaker.
        for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 4) * 0.7;
      }), 0.016, 0.25, rnd(0.94, 1.08), 1900, 0.4);
    },
    airlock: (t) => {
      const pan = side();
      puff(t, "highpass", 2600, 0.9, 0.018 * vol, pan, 0.03);
      note(t + 0.75, "sine", 150, 105, 0.18, 0.04 * vol, pan, 0.003);
      puff(t + 0.75, "bandpass", 900, 0.06, 0.03 * vol, pan, 0.002, 2);
    },
    blips: (t) => {
      const pan = side();
      const f = rnd(900, 1500);
      [0, 2, 1, 3].slice(0, Math.floor(rnd(2, 5))).forEach((k, i) => note(t + i * 0.13, "sine", f * (1 + k * 0.25), f * (1 + k * 0.25), 0.07, 0.007 * vol, pan, 0.008));
    },
    moo: (t) =>
      far(t, voice("moo", 1.9, (u) => {
        const w = u / 1.9;
        return { f: 118 + Math.sin(Math.PI * Math.min(1, w * 1.2)) * 48, v: Math.sin(Math.PI * w) ** 0.5, a: 280 + Math.min(1, w * 3) * 260, b: 750 + Math.min(1, w * 3) * 250, breath: 0.08 };
      }), 0.075, side(), rnd(0.9, 1.1), 1500, 0.2),
    saucer: (t) => {
      const from = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < 34; i++) {
        const k = i / 34;
        const f = 420 + Math.sin(Math.PI * k) * 380;
        note(t + i * 0.085, "sine", f, f * (i % 2 ? 1.3 : 0.78), 0.11, 0.011 * Math.sin(Math.PI * k) * vol + 0.0001, from * (1 - 2 * k), 0.02);
      }
    },
    // Your own, in the helmet.
    breathing: (t) => {
      puff(t, "bandpass", 1150, 0.9, 0.03 * vol, 0, 0.7, 0.9);
      puff(t + 2, "bandpass", 640, 1.1, 0.036 * vol, 0, 0.35, 0.9);
      note(t + 1.75, "sine", 1900, 1900, 0.05, 0.004 * vol, 0, 0.004);
    },
    clank: (t) => {
      const pan = side();
      const f = rnd(210, 330);
      [[1, 0.02, 1.4], [2.7, 0.012, 0.8], [5.1, 0.006, 0.4]].forEach(([k, v, l]) => note(t, "sine", f * k, f * k * 0.995, l, v * vol, pan, 0.002));
      puff(t, "bandpass", 1300, 0.05, 0.035 * vol, pan, 0.002, 1.5);
    },
  };

  let pack: Passing[] = [];
  let last: Passing | null = null;
  often(every, (t) => {
    if (!pack.length) {
      pack = [...list].sort(() => Math.random() - 0.5);
      if (pack.length > 1 && pack[pack.length - 1] === last) pack.reverse();
    }
    last = pack.pop()!;
    play[last](t);
  });
}
