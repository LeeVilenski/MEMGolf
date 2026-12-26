// The tunes: one for each course, some with a darker (or sunnier) version to go
// with the darker (or sunnier) holes. The Haunted Mansion's is in haunted/score.ts.

export interface Bar {
  beats: number;
  /** The bottom note, and the chord from the bottom up (semitones from the A above middle C). */
  bass: number;
  chord: number[];
  tune: [beat: number, pitch: number, length: number][];
}

const STEP: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
const sharp = (s?: string) => (s === "#" ? 1 : s === "b" ? -1 : 0);
const SHAPES: Record<string, number[]> = { "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], "6": [0, 4, 7, 9] };
/** The same note, in the octave that starts at `low`. */
const from = (low: number, n: number) => low + ((((n - low) % 12) + 12) % 12);

/**
 * A line for each bar: "Em | B4/1 E5/1.5 -/.5". The chord, then the notes, each
 * with how many beats it lasts (- is a rest).
 */
export function tune(beats: number, lines: string): Bar[] {
  return lines.trim().split("\n").map((line) => {
    const [chord, notes] = line.split("|").map((s) => s.trim());
    const [, letter, sh, shape] = chord.match(/^([A-G])([#b]?)(.*)$/)!;
    const root = STEP[letter] + sharp(sh);
    let at = 0;
    const out: Bar["tune"] = [];
    for (const w of notes.split(/\s+/)) {
      const [name, l] = w.split("/");
      const m = name.match(/^([A-G])([#b]?)(\d)$/);
      if (m) out.push([at, STEP[m[1]] + sharp(m[2]) + (+m[3] - 4) * 12, +l]);
      at += +l;
    }
    if (Math.abs(at - beats) > 0.01) throw new Error(`"${line}" is ${at} beats, not ${beats}`);
    return { beats, bass: from(-28, root), chord: SHAPES[shape].map((n) => from(-14, root + n)).sort((a, b) => a - b), tune: out };
  });
}

/** Wild West: two men at either end of a street. */
export const SHOWDOWN = tune(4, `
  Em | B4/1 E5/1.5 F#5/.5 G5/1
  D  | A5/1.5 G5/.5 F#5/1 D5/1
  C  | E5/1 G5/1.5 F#5/.5 E5/1
  B  | D#5/3 B4/1
  Em | B4/1 E5/1.5 F#5/.5 G5/1
  G  | B5/1.5 A5/.5 G5/1 D5/1
  Am | C6/1 B5/.5 A5/.5 G5/1 F#5/1
  Em | E5/4
  C  | G5/2 E5/1 G5/1
  G  | B5/2 D5/2
  Am | A5/1.5 B5/.5 C6/1 A5/1
  Em | B5/3 -/1
  C  | G5/2 E5/1 C5/1
  D  | F#5/1.5 A5/.5 D5/2
  B7 | F#5/1 D#5/1 B4/1 F#5/1
  Em | E5/4
`);
/** The same two, on the trail, before they fell out. */
export const TRAIL = tune(4, `
  G  | D5/1 G5/1.5 A5/.5 B5/1
  D  | C6/1.5 B5/.5 A5/1 F#5/1
  C  | G5/1 C6/1.5 B5/.5 G5/1
  D  | A5/3 D5/1
  G  | D5/1 G5/1.5 A5/.5 B5/1
  Em | E6/1.5 D6/.5 B5/1 G5/1
  D7 | C6/1 B5/.5 A5/.5 B5/1 A5/1
  G  | G5/3 -/1
`);

/** The Pub: a jig, or a slow air if you've the evening for it. */
export const JIG = tune(6, `
  D  | F#4/2 A4/1 D5/2 E5/1
  G  | D5/1 B4/1 G4/1 B4/2 A4/1
  D  | F#4/1 E4/1 D4/1 F#4/1 A4/1 B4/1
  A  | A4/1 G4/1 F#4/1 E4/3
  D  | F#4/2 A4/1 D5/2 E5/1
  G  | D5/1 E5/1 D5/1 B4/2 G4/1
  A7 | A4/1 B4/1 C#5/1 E5/1 C#5/1 A4/1
  D  | D5/3 D5/2 -/1
  Bm | F#5/2 D5/1 B4/2 D5/1
  G  | G5/2 F#5/1 E5/1 D5/1 B4/1
  D  | A4/2 D5/1 F#5/2 E5/1
  A  | E5/3 C#5/3
  Bm | F#5/2 D5/1 B4/2 D5/1
  G  | G5/1 F#5/1 E5/1 D5/1 B4/1 G4/1
  A7 | A4/1 B4/1 C#5/1 E5/2 C#5/1
  D  | D5/5 -/1
`);

/** Mulligan's Island: what the steel band plays on the beach. */
export const CASTAWAY = tune(4, `
  F  | C5/1 A4/.5 C5/1 D5/.5 C5/1
  Bb | D5/1 Bb4/.5 D5/1 F5/.5 D5/1
  C7 | E5/1 D5/.5 C5/1 Bb4/.5 G4/1
  F  | A4/1 C5/.5 A4/1.5 -/1
  F  | C5/1 A4/.5 C5/1 D5/.5 C5/1
  Bb | D5/1 F5/.5 G5/1 F5/.5 D5/1
  C7 | C5/.5 D5/.5 E5/.5 G5/1 E5/.5 C5/1
  F  | F5/2.5 -/1.5
  Bb | F5/1.5 D5/.5 F5/1 G5/1
  F  | A5/1.5 F5/.5 C5/2
  C7 | G5/1.5 E5/.5 C5/1 D5/.5 E5/.5
  F  | F5/3 -/1
  Bb | F5/1.5 D5/.5 F5/1 G5/1
  Dm | A5/1 F5/.5 D5/1.5 F5/1
  C7 | G5/.5 F5/.5 E5/.5 D5/1 Bb4/.5 G4/1
  F  | F4/3 -/1
`);
/** And what's carved on the wall of the temple. */
export const TEMPLE = tune(4, `
  Dm | A4/1 F4/.5 A4/1 Bb4/.5 A4/1
  Gm | Bb4/1 G4/.5 Bb4/1 D5/.5 Bb4/1
  A  | C#5/1 Bb4/.5 A4/1 G4/.5 E4/1
  Dm | F4/1 A4/.5 D4/2.5
  Dm | A4/1 F4/.5 A4/1 Bb4/.5 A4/1
  Gm | Bb4/1 D5/.5 Eb5/1 D5/.5 Bb4/1
  A  | A4/.5 Bb4/.5 C#5/.5 E5/1 C#5/.5 A4/1
  Dm | D5/3 -/1
`);

/** The Royal Albatross: the number everybody goes home humming. */
export const SHOWSTOPPER = tune(4, `
  C  | G4/1 E5/1.5 D5/.5 C5/1
  Am | E5/1 A5/2 G5/1
  Dm | F5/1 E5/.5 D5/1.5 A4/1
  G  | B4/1 D5/2 G4/1
  C  | G4/1 E5/1.5 D5/.5 C5/1
  A7 | A5/1.5 G5/.5 E5/1 C#5/1
  G7 | D5/.5 E5/.5 F5/1 A5/1 B4/1
  C  | C5/3 -/1
  F  | A5/1.5 G5/.5 F5/1 A5/1
  C  | G5/1.5 F5/.5 E5/2
  D7 | F#5/1 E5/.5 D5/.5 A4/1 F#5/1
  G7 | G5/3 G4/1
  F  | A5/1.5 G5/.5 F5/1 A5/1
  E7 | G#5/1 B5/1 E5/2
  G7 | D5/.5 E5/.5 F5/1 D5/1 B4/1
  C  | C5/3 -/1
`);
/** The same, for when the villain's on. */
export const VILLAIN = tune(4, `
  Cm | G4/1 Eb5/1.5 D5/.5 C5/1
  Ab | Eb5/1 Ab5/2 G5/1
  Fm | F5/1 Eb5/.5 D5/1.5 Ab4/1
  G  | B4/1 D5/2 G4/1
  Cm | G4/1 Eb5/1.5 D5/.5 C5/1
  Ab | Ab5/1.5 G5/.5 Eb5/1 C5/1
  G7 | D5/.5 Eb5/.5 F5/1 Ab5/1 B4/1
  Cm | C5/3 -/1
`);

/** One Small Putt: a long way up, looking down. */
export const ORBIT = tune(4, `
  Dmaj7 | F#4/1 A4/1 E5/2
  E     | B4/1 E5/1 G#5/2
  Bm7   | F#5/1.5 E5/.5 D5/1 B4/1
  A     | C#5/3 A4/1
  Dmaj7 | F#4/1 A4/1 E5/1 F#5/1
  G     | B5/2 A5/1 G5/1
  Em7   | E5/1 G5/.5 F#5/.5 E5/1 B4/1
  D     | D5/3 -/1
`);
/** Something's following us. */
export const VISITORS = tune(4, `
  Bm | F#4/1 B4/1 D5/2
  Em | G4/1 B4/1 E5/2
  G  | D5/1.5 C#5/.5 B4/1 G4/1
  F# | A#4/3 F#4/1
  Bm | F#4/1 B4/1 D5/1 F#5/1
  Em | G5/2 F#5/1 E5/1
  F# | C#5/1 E5/.5 D5/.5 C#5/1 A#4/1
  Bm | B4/3 -/1
`);

/** The Grand Bogey: the palm court trio, who've been playing the same foxtrot since the place opened. */
export const FOXTROT = tune(4, `
  F   | C5/.5 A4/.5 C5/1 D5/1 C5/1
  D7  | F#4/.5 A4/.5 C5/2 A4/1
  Gm7 | Bb4/.5 A4/.5 Bb4/1 D5/1 F5/1
  C7  | E5/3 -/1
  F   | F5/.5 E5/.5 F5/1 A5/1 F5/1
  Bb  | D5/1.5 F5/.5 D5/2
  C7  | E5/.5 D5/.5 C5/1 Bb4/1 G4/1
  F   | A4/3 -/1
  Am7 | E5/1 G5/.5 E5/.5 C5/2
  Dm  | F5/1 A5/.5 F5/.5 D5/2
  G7  | B4/.5 D5/.5 F5/1 E5/1 D5/1
  C7  | C5/3 C5/.5 C#5/.5
  Bb  | D5/1 F5/1 Bb5/2
  F   | A5/1.5 F5/.5 C5/2
  C7  | E5/.5 G5/.5 Bb5/1 A5/1 G5/1
  F   | F5/3 -/1
`);
