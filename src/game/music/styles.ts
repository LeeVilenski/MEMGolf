// How the band plays in each place: who's in it, what they do, and how fast.
import { perform, type Style } from "./band";
import type { Kit } from "../haunted/score";
import { CASTAWAY, FOXTROT, JIG, ORBIT, SHOWDOWN, SHOWSTOPPER, TEMPLE, TRAIL, VILLAIN, VISITORS } from "./tunes";

export const STYLES = {
  // ---------------------------------------------------------------- Wild West
  /** Early, on the trail, in no hurry: the horse sets the time. */
  trail: {
    tune: TRAIL, beat: 0.52, swing: 0.14, rest: 2, echo: [0.3, 0.2, 1800],
    leads: ["harmonica", "whistle", null, ["fiddle", 0]],
    parts: [
      { by: "nylon", plays: "0:b 1:c*.6 2:5 3:c*.6", vol: 0.038, hold: 0.8, stays: true },
      { by: "banjo", plays: "0.5:2 1.5:3 2.5:1 3.5:2/0:0 0.5:1 1:2 1.5:3 2:2 2.5:1 3:2 3.5:3", vol: 0.01, hold: 0.4, pan: 0.5 },
      { by: "drums", plays: "0:clop 0.5:clip*.7 1:clop*.8 1.5:clip*.6 2:clop 2.5:clip*.7 3:clop*.8 3.5:clip*.6", vol: 0.038, pan: -0.5, stays: true },
    ],
  },
  /** High noon. Nobody's moving. */
  standoff: {
    tune: SHOWDOWN, beat: 0.6, rest: 3, echo: [0.38, 0.4, 2200],
    leads: ["whistle", ["twang", -1], null, "brass"],
    parts: [
      { by: "twang", plays: "0:b 1.5:b*.7 2:5*.9 3:b*.6 3.5:b*.6/0:b 1.5:b*.7 2:5*.9", vol: 0.038, hold: 1.4, pan: -0.25, stays: true },
      { by: "strings", plays: "0:c", vol: 0.013, hold: 4, stays: true },
      { by: "drums", plays: "0:shaker 0.5:shaker*.5 1:shaker*.7 1.5:shaker*.5 2:shaker 2.5:shaker*.5 3:shaker*.7 3.5:shaker*.5", vol: 0.14, pan: 0.5 },
      { by: "drums", plays: "0:tom 3.5:tom*.5/0:tom/0:tom 3.5:tom*.5/0:tom 2:tom*.6 3:tom*.7 3.5:tom*.8", vol: 0.18 },
    ],
  },
  /** The last hole, and the clock's nearly there. */
  showdown: {
    tune: SHOWDOWN, beat: 0.54, rest: 2, echo: [0.36, 0.42, 2200],
    leads: [["twang", -1], "brass", "whistle", "brass"],
    parts: [
      { by: "twang", plays: "0:b 0.5:b*.6 1:b*.6 1.5:5*.8 2:b 2.5:b*.6 3:b*.6 3.5:5*.8", vol: 0.023, hold: 0.7, pan: -0.25, stays: true },
      { by: "strings", plays: "0:c", vol: 0.014, hold: 4, stays: true },
      { by: "tower", plays: "0:0///", vol: 0.032, octave: 1, pan: 0.5, stays: true },
      { by: "drums", plays: "0:tom 1:snare*.35 1.5:snare*.35 2:tom*.7 3:snare*.5 3.5:snare*.3", vol: 0.15 },
    ],
  },
  /** Round the fire at sundown. */
  campfire: {
    tune: SHOWDOWN, beat: 0.72, rest: 2, shift: -2, echo: [0.4, 0.3, 1500],
    leads: ["harmonica", null, ["fiddle", -1], ["whistle", 0]],
    parts: [{ by: "nylon", plays: "0:b 0.5:0*.6 1:1*.6 1.5:2*.7 2:3*.8 2.5:2*.6 3:1*.6 3.5:2*.5", vol: 0.044, hold: 1.5, pan: 0.25, stays: true }],
  },
  /** Boot Hill, and the town nobody lives in. */
  boothill: {
    tune: SHOWDOWN, beat: 0.86, rest: 3, shift: -4, echo: [0.45, 0.5, 1300],
    leads: [["fiddle", -1], null, "harmonica"],
    parts: [
      { by: "twang", plays: "0:b 2:5*.6/0:b", vol: 0.058, hold: 3, stays: true },
      { by: "strings", plays: "0:c", vol: 0.016, hold: 4, stays: true },
      { by: "tower", plays: "0:0///", vol: 0.075, pan: 0.5, stays: true },
      { by: "drums", plays: "0:tom 0.75:tom*.5", vol: 0.22 },
    ],
  },
  /** Down the mine: the picks keep time. */
  diggings: {
    tune: SHOWDOWN, beat: 0.62, rest: 3, shift: -3, echo: [0.42, 0.52, 1400],
    leads: [["twang", -1], null, "harmonica"],
    parts: [
      { by: "nylon", plays: "0:b 2:b*.7 3:5*.7", vol: 0.041, hold: 1.2, stays: true },
      { by: "drums", plays: "1:pick 3:pick*.7/1:pick", vol: 0.055, pan: 0.75, stays: true },
      { by: "drums", plays: "0:clop*.8 2:clop*.6", vol: 0.08, pan: -0.5 },
    ],
  },
  /** The saloon piano. It's been shot at. */
  saloon: {
    tune: TRAIL, beat: 0.34, swing: 0.12, rest: 1, echo: [0.17, 0.2, 2400],
    leads: [["piano", 0], ["piano", -1], ["banjo", 0], ["piano", 0]],
    parts: [
      { by: "piano", plays: "0:b*1.2 1:c*.6 2:5*1.2 3:c*.6", vol: 0.044, hold: 0.45, stays: true },
      { by: "drums", plays: "1:clip 3:clip/1:clip 2.5:clip*.6 3:clip", vol: 0.055, pan: 0.5 },
    ],
  },

  // ---------------------------------------------------------------- The Grand Bogey
  /** Out in the yard, first thing: everybody whistling the same tune, and the crates keeping time. */
  tradesmen: {
    tune: FOXTROT, beat: 0.31, swing: 0.15, rest: 1, echo: [0.16, 0.16, 2600],
    leads: ["whistle", ["fiddle", 0], "vibes", ["piano", 0]],
    parts: [
      { by: "piano", plays: "0:b*.8 1:c*.8 2:5*.8 3:c*.8/0:b*.8 1:c*.8 2:5*.8 3:c*.8 3.5:c*.5", vol: 0.034, hold: 0.35, pan: 0.25, stays: true },
      { by: "bass", plays: "0:b 2:5*.9", vol: 0.052, hold: 0.8, stays: true },
      { by: "banjo", plays: "1:c 3:c", vol: 0.011, hold: 0.3, pan: -0.25 },
      { by: "drums", plays: "0:clop*.7 1:clip 2:clop*.6 3:clip/0:clop*.7 1:clip 2:clop*.6 2.5:clip*.5 3:clip 3.5:triangle*.5", vol: 0.055, pan: -0.5, stays: true },
    ],
  },
  /** Below stairs, where you only hear the trio through the ceiling: the boiler and the pans keep time. */
  belowStairs: {
    tune: FOXTROT, beat: 0.42, swing: 0.12, rest: 1, echo: [0.21, 0.2, 2000],
    leads: [["fiddle", 0], ["piano", 0], null, "vibes"],
    parts: [
      { by: "piano", plays: "0:b 1:c*.6 2:5 3:c*.6", vol: 0.03, hold: 0.4, pan: 0.25, stays: true },
      { by: "bass", plays: "0:b 2:5*.9", vol: 0.05, hold: 0.9, stays: true },
      { by: "drums", plays: "1:clip*.8 3:clip*.8 3.5:clip*.4/1:clip*.8 2.5:triangle*.5 3:clip*.8", vol: 0.05, pan: -0.5 },
    ],
  },

  /** In the lobby: there they are, behind the palms, all three of them. */
  palmCourt: {
    tune: FOXTROT, beat: 0.37, swing: 0.14, rest: 1, echo: [0.18, 0.2, 2600],
    leads: [["fiddle", 0], "piano", ["flute", 1], null],
    parts: [
      { by: "piano", plays: "0:b 1:c*.7 2:5 3:c*.7", vol: 0.034, hold: 0.45, pan: 0.3, stays: true },
      { by: "bass", plays: "0:b 2:5*.9", vol: 0.05, hold: 0.9, pan: -0.2, stays: true },
      { by: "drums", plays: "0:hat*.3 1:hat*.6 2:hat*.3 3:hat*.6", vol: 0.05, pan: -0.4 },
    ],
  },

  /** Upstairs, long after midnight: the same three, very nearly asleep. */
  smallHours: {
    tune: FOXTROT, beat: 0.62, swing: 0.2, rest: 3, echo: [0.31, 0.3, 1500],
    leads: ["vibes", null, "piano", null],
    parts: [
      { by: "piano", plays: "0:b 2:c*.5", vol: 0.022, hold: 1.2, pan: 0.3, stays: true },
      { by: "bass", plays: "0:b", vol: 0.04, hold: 1.8, pan: -0.2, stays: true },
    ],
  },

  /** The spa: the same tune, for whales. */
  whaleSong: {
    tune: FOXTROT, beat: 0.95, rest: 3, echo: [0.45, 0.45, 1500],
    leads: [["flute", 0], null, "vibes", null],
    parts: [
      { by: "strings", plays: "0:c", vol: 0.013, hold: 4, stays: true },
      { by: "vibes", plays: "0:b 2:5*.6/0:b", vol: 0.022, hold: 2.6, pan: 0.3, stays: true },
    ],
  },
  /** The ballroom: a wedding, a sales conference, and one band between them. */
  conga: {
    tune: FOXTROT, beat: 0.29, swing: 0.1, rest: 1, echo: [0.15, 0.2, 2600],
    leads: ["brass", ["fiddle", 0], "brass", "vibes"],
    parts: [
      { by: "piano", plays: "0:b 1:c*.7 2:5 3:c*.7 3.5:c*.6", vol: 0.034, hold: 0.35, pan: 0.3, stays: true },
      { by: "bass", plays: "0:b 1:b*.7 2:5*.9 3:5*.7", vol: 0.05, hold: 0.7, pan: -0.2, stays: true },
      { by: "drums", plays: "0:conga 1:conga*.6 2:conga 2.5:conga*.6 3:conga*.8", vol: 0.1, pan: -0.4, stays: true },
      { by: "drums", plays: "0:hat*.4 1:hat*.7 2:hat*.4 3:hat*.7", vol: 0.05, pan: 0.4 },
    ],
  },

  // ---------------------------------------------------------------- The Pub
  /** By the fire, late on: a slow air on the piano in the corner. */
  air: {
    tune: JIG, beat: 0.36, rest: 3, echo: [0.21, 0.22, 1600],
    leads: ["piano", null, ["flute", 0], "piano"],
    parts: [{ by: "nylon", plays: "0:b 1:0*.5 2:1*.6 3:2*.7 4:1*.5 5:2*.4", vol: 0.048, hold: 3, pan: 0.25, stays: true }],
  },
  /** The session at the end of the bar. */
  session: {
    tune: JIG, beat: 0.215, rest: 2, echo: [0.16, 0.18, 2200],
    leads: ["fiddle", "accordion", ["flute", 1], null],
    parts: [
      { by: "nylon", plays: "0:b 2:c*.4 3:c*.7 5:c*.4", vol: 0.03, hold: 1, pan: -0.25, stays: true },
      { by: "accordion", plays: "0:c", vol: 0.01, hold: 6, pan: 0.5 },
      { by: "drums", plays: "0:conga 2:conga*.35 3:conga*.7 5:conga*.45", vol: 0.08 },
    ],
  },
  /** The jukebox. Somebody's had a hit with it. */
  jukebox: {
    tune: JIG, beat: 0.21, rest: 2, echo: [0.13, 0.15, 1800], through: ["lowpass", 1900, 0.5],
    leads: [["calliope", 0], "twang", ["brass", 0], null],
    parts: [
      { by: "bass", plays: "0:b 2:b*.6 3:5 5:b*.7", vol: 0.073, hold: 0.9, stays: true },
      { by: "twang", plays: "3:c", vol: 0.031, hold: 0.7 },
      { by: "drums", plays: "0:kick 2:hat*.5 3:snare 5:hat*.5/0:kick 2:kick*.5 3:snare 5:hat*.6", vol: 0.18, stays: true },
    ],
  },
  /** All of that, from underneath. */
  downstairs: {
    tune: JIG, beat: 0.215, rest: 3, echo: [0.3, 0.4, 700], through: ["lowpass", 430, 0.7],
    leads: ["accordion", "fiddle", null],
    parts: [
      { by: "bass", plays: "0:b 3:5", vol: 0.064, hold: 1.4 },
      { by: "drums", plays: "0:kick 3:kick*.7 5:kick*.3", vol: 0.13, stays: true },
    ],
  },
  /** The radio on the shelf over the cooker. */
  wireless: {
    tune: JIG, beat: 0.2, rest: 1, echo: [0.05, 0.1, 2500], through: ["bandpass", 1250, 1.1],
    leads: ["accordion", "fiddle", "brass"],
    parts: [
      { by: "piano", plays: "0:b 3:c*.6", vol: 0.15, hold: 1.4, stays: true },
      { by: "drums", plays: "0:kick 3:snare 5:brush*.6", vol: 0.57, stays: true },
    ],
  },
  /** Out on the lawn, somebody's brought a ukulele. */
  garden: {
    tune: JIG, beat: 0.27, rest: 2, echo: [0.24, 0.15, 2000],
    leads: [["flute", 1], "accordion", null, ["whistle", 1]],
    parts: [{ by: "uke", plays: "0:c 2:c*.4 3:c*.8 4:c*.35 5:c*.5", vol: 0.016, hold: 0.7, pan: -0.25, stays: true }],
  },
  /** Chairs up. One more, then. */
  closing: {
    tune: JIG, beat: 0.44, rest: 3, shift: -2, echo: [0.27, 0.3, 1300],
    leads: ["piano", null, ["harmonica", 0]],
    parts: [{ by: "piano", plays: "0:b 2:0*.4 3:1*.5 5:2*.4", vol: 0.089, hold: 3, stays: true }],
  },

  // ---------------------------------------------------------------- Mulligan's Island
  /** The steel band on the beach. */
  beach: {
    tune: CASTAWAY, beat: 0.5, rest: 2, echo: [0.25, 0.2, 2400],
    leads: ["steel", null, "marimba", "steel"],
    parts: [
      { by: "uke", plays: "0:c*.6 1:c 1.5:c*.5 2.5:c*.8 3:c 3.5:c*.5", vol: 0.011, hold: 0.45, pan: 0.5, stays: true },
      { by: "bass", plays: "0:b 1.5:5*.8 3:b", vol: 0.071, hold: 0.9, stays: true },
      { by: "drums", plays: "0:shaker 0.5:shaker*.4 1:shaker*.8 1.5:shaker*.4 2:shaker 2.5:shaker*.4 3:shaker*.8 3.5:shaker*.4", vol: 0.13, pan: -0.5 },
      { by: "drums", plays: "0:conga*.8 1.5:slap*.6 2.5:conga*.6 3:conga*.8/0:conga*.8 1.5:slap*.6 2.5:conga*.6 3:conga*.8 3.5:slap*.7", vol: 0.098, pan: -0.25 },
    ],
  },
  /** Aboard the wreck: somebody found the squeezebox. */
  shanty: {
    tune: CASTAWAY, beat: 0.46, swing: 0.16, rest: 2, shift: -2, echo: [0.2, 0.2, 1900],
    leads: ["accordion", ["fiddle", 0], null, ["flute", 1]],
    parts: [
      { by: "accordion", plays: "1:c 3:c", vol: 0.045, hold: 0.5, pan: 0.5 },
      { by: "bass", plays: "0:b 2:5", vol: 0.079, hold: 1, stays: true },
      { by: "drums", plays: "0:tom 2:tom*.6 3.5:clop*.8", vol: 0.12, stays: true },
    ],
  },
  /** Into the trees, on tiptoe, with something following. */
  jungle: {
    tune: TEMPLE, beat: 0.46, rest: 2, echo: [0.23, 0.3, 1900],
    leads: ["marimba", ["flute", 1], null, "marimba"],
    parts: [
      { by: "marimba", plays: "0:b*1.4 0.5:0*.6 1.5:1*.7 2:b*1.2 2.5:2*.6 3.5:1*.6", vol: 0.078, pan: 0.25, octave: 0, stays: true },
      { by: "drums", plays: "0:conga 0.5:slap*.4 1:conga*.5 1.5:slap*.8 2:conga*.8 2.5:conga*.4 3:slap*.6 3.5:conga*.7", vol: 0.078, pan: -0.5, stays: true },
      { by: "drums", plays: "0.5:shaker 1.5:shaker 2.5:shaker 3.5:shaker", vol: 0.11, pan: 0.5 },
    ],
  },
  /** The temple: one flute, one very large gong, and a lot of dark. */
  temple: {
    tune: TEMPLE, beat: 0.68, rest: 3, shift: -2, echo: [0.42, 0.52, 1500],
    leads: [["flute", 1], null, ["celeste", 0]],
    parts: [
      { by: "strings", plays: "0:c", vol: 0.015, hold: 4, stays: true },
      { by: "drums", plays: "0:tom 1.5:tom*.4 2:tom*.7/0:tom 2.5:tom*.4 3:tom*.6 3.5:tom*.5", vol: 0.17, stays: true },
      { by: "drums", plays: "0:gong///", vol: 0.07, pan: 0.5, stays: true },
      { by: "marimba", plays: "1:1 3:2*.7", vol: 0.052, octave: 1, pan: -0.5 },
    ],
  },
  /** Along the cliffs, with the wind up. */
  cliffs: {
    tune: CASTAWAY, beat: 0.58, rest: 2, shift: 2, echo: [0.33, 0.35, 2000],
    leads: [["flute", 0], "steel", null, ["whistle", 0]],
    parts: [
      { by: "nylon", plays: "0:b 0.5:0*.6 1:1*.6 1.5:2*.7 2:5*.8 2.5:1*.6 3:2*.6 3.5:3*.6", vol: 0.05, hold: 1.2, pan: 0.25, stays: true },
      { by: "drums", plays: "0:shaker 1:shaker*.5 2:shaker*.8 3:shaker*.5", vol: 0.22, pan: -0.5 },
    ],
  },
  /** The cave where everything glows. */
  grotto: {
    tune: CASTAWAY, beat: 0.74, rest: 2, shift: -3, echo: [0.44, 0.52, 2400],
    leads: [["celeste", 1], null, ["vibes", 0], ["steel", 0]],
    parts: [
      { by: "pad", plays: "0:c", vol: 0.029, hold: 4, stays: true },
      { by: "celeste", plays: "0.5:3 1.5:4*.7 2.5:5*.8 3.5:4*.6", vol: 0.022, octave: 1, pan: 0.5, stays: true },
    ],
  },
  /** The mountain's awake. */
  volcano: {
    tune: TEMPLE, beat: 0.42, rest: 2, echo: [0.28, 0.35, 1700],
    leads: ["brass", ["marimba", 1], null, "brass"],
    parts: [
      { by: "strings", plays: "0:c", vol: 0.014, hold: 4, stays: true },
      { by: "drums", plays: "0:tom 0.5:tom*.4 1:tom*.5 1.5:tom*.9 2:tom*.4 2.5:tom*.4 3:tom*.9 3.5:tom*.5", vol: 0.094, stays: true },
      { by: "drums", plays: "0:conga 1.5:slap 2:conga*.5 3:slap 3.5:slap*.6", vol: 0.079, pan: -0.5 },
      { by: "marimba", plays: "0:b 0.5:b*.5 1.5:b*.8 3:b*.8", vol: 0.12, pan: 0.25 },
    ],
  },

  // ---------------------------------------------------------------- The Royal Albatross
  /** The barrel organ on the pavement outside. */
  pavement: {
    tune: SHOWSTOPPER, beat: 0.44, rest: 2, echo: [0.12, 0.12, 1800],
    leads: ["calliope", ["calliope", 1], null],
    parts: [{ by: "calliope", plays: "0:b 1:c*.35 2:5 3:c*.35", vol: 0.085, hold: 0.6, pan: 0.25, stays: true }],
  },
  /** The foyer trio, being ignored. */
  foyer: {
    tune: SHOWSTOPPER, beat: 0.5, swing: 0.17, rest: 2, echo: [0.24, 0.25, 1800],
    leads: ["piano", "vibes", null, "piano"],
    parts: [
      { by: "piano", plays: "0:b 1:c*.5 2:5 3:c*.5", vol: 0.053, hold: 0.7, pan: -0.25, stays: true },
      { by: "drums", plays: "0:brush*.6 1:brush 2:brush*.6 3:brush", vol: 0.11, pan: 0.5, stays: true },
    ],
  },
  /** The pit orchestra, with the house lights down. */
  pit: {
    tune: SHOWSTOPPER, beat: 0.42, rest: 2, echo: [0.29, 0.28, 2000],
    leads: ["fiddle", ["flute", 0], null, "brass"],
    parts: [
      { by: "strings", plays: "0:c", vol: 0.015, hold: 4, stays: true },
      { by: "pizz", plays: "0:b*1.2 1:c*.55 2:5*1.2 3:c*.55", vol: 0.022, hold: 0.5, pan: -0.25, stays: true },
      { by: "drums", plays: "0:timpani 3:snare*.3 3.5:snare*.3/", vol: 0.22, pan: 0.25 },
    ],
  },
  /** The panto villain, coming on from the left. */
  villain: {
    tune: VILLAIN, beat: 0.46, rest: 2, echo: [0.3, 0.3, 1800],
    leads: [["pizz", 0], ["brass", -1], ["celeste", 1], null],
    parts: [
      { by: "pizz", plays: "0:b*1.2 1:c*.55 2:5*1.2 3:c*.55", vol: 0.021, hold: 0.4, pan: -0.25, stays: true },
      { by: "strings", plays: "0:c", vol: 0.014, hold: 4, stays: true },
      { by: "drums", plays: "3:clop 3.5:clip/", vol: 0.08, pan: 0.5 },
    ],
  },
  /** Weather, as supplied by the props department. */
  tempest: {
    tune: VILLAIN, beat: 0.36, rest: 2, echo: [0.3, 0.32, 1800],
    leads: ["brass", ["fiddle", 0], null, "brass"],
    parts: [
      { by: "fiddle", plays: "0:0 0.5:1 1:2 1.5:1 2:0 2.5:1 3:2 3.5:1", vol: 0.04, hold: 0.45, pan: -0.5, stays: true },
      { by: "strings", plays: "0:c", vol: 0.016, hold: 4, stays: true },
      { by: "drums", plays: "0:timpani 2:timpani*.5 2.5:timpani*.6 3:timpani*.7 3.5:timpani*.8/0:timpani 2:timpani*.6", vol: 0.11, stays: true },
      { by: "drums", plays: "0:cymbal*.6///", vol: 0.16, pan: 0.5 },
    ],
  },
  /** Nothing up the sleeve. */
  conjuror: {
    tune: SHOWSTOPPER, beat: 0.5, rest: 2, shift: 2, echo: [0.33, 0.38, 2400],
    leads: [["celeste", 1], ["vibes", 0], null],
    parts: [
      { by: "pizz", plays: "0:b 1.5:c*.4 2:5 3.5:c*.4", vol: 0.033, hold: 0.4, stays: true },
      { by: "pad", plays: "0:c", vol: 0.011, hold: 4, stays: true },
      { by: "drums", plays: "3:triangle/", vol: 0.085, pan: 0.5 },
    ],
  },
  /** Nine doors, and everybody's late. */
  farce: {
    tune: SHOWSTOPPER, beat: 0.29, rest: 1, shift: 5, echo: [0.18, 0.2, 2200],
    leads: [["marimba", 0], ["flute", 0], ["marimba", 0], null],
    parts: [
      { by: "pizz", plays: "0:b*1.2 1:c*.55 2:5*1.2 3:c*.55", vol: 0.021, hold: 0.4, pan: -0.25, stays: true },
      { by: "drums", plays: "1:clip 3:clip/1:clip 3:clip 3.5:clop", vol: 0.041, pan: 0.5, stays: true },
    ],
  },
  /** The second act: togas, horses, and a great deal of brass. */
  chariots: {
    tune: VILLAIN, beat: 0.33, rest: 2, shift: 2, echo: [0.29, 0.28, 2200],
    leads: ["brass", ["fiddle", 0], "brass", null],
    parts: [
      { by: "brass", plays: "0:b 0.5:b*.6 1:b*.8 2:5 2.5:5*.6 3:5*.8", vol: 0.07, hold: 0.4, pan: -0.25, stays: true },
      { by: "strings", plays: "0:c", vol: 0.015, hold: 4, stays: true },
      { by: "drums", plays: "0:clop 0.5:clip*.6 1:clop*.8 2:clop 2.5:clip*.6 3:clop*.8", vol: 0.031, pan: 0.5, stays: true },
      { by: "drums", plays: "0:timpani 2:timpani*.6", vol: 0.12 },
    ],
  },
  /** On the plank, with no net. */
  bigtop: {
    tune: SHOWSTOPPER, beat: 0.27, rest: 2, shift: -2, echo: [0.24, 0.25, 2400],
    leads: ["calliope", "brass", ["calliope", 1], null],
    parts: [
      { by: "bass", plays: "0:b 2:5", vol: 0.095, hold: 0.8, stays: true },
      { by: "calliope", plays: "1:c 3:c", vol: 0.05, hold: 0.4, pan: 0.5, stays: true },
      { by: "drums", plays: "0:kick 1:snare*.5 2:kick*.8 3:snare*.5 3.5:snare*.3/0:kick 1:snare*.5 2:kick*.8 3:cymbal*.4", vol: 0.12 },
    ],
  },
  /** Everybody on. */
  finale: {
    tune: SHOWSTOPPER, beat: 0.38, rest: 1, echo: [0.29, 0.28, 2400],
    leads: ["brass", ["fiddle", 0], ["brass", 0], ["flute", 1]],
    parts: [
      { by: "strings", plays: "0:c", vol: 0.014, hold: 4, stays: true },
      { by: "bass", plays: "0:b 1:b*.6 2:5 3:b*.6", vol: 0.071, hold: 0.8, stays: true },
      { by: "celeste", plays: "0.5:3 1.5:4 2.5:5 3.5:4", vol: 0.013, octave: 1, pan: 0.5 },
      { by: "drums", plays: "0:timpani 1:snare*.5 2:timpani*.6 3:snare*.5 3.5:snare*.3/0:timpani 1:snare*.5 2:cymbal*.6 3:snare*.5", vol: 0.11 },
    ],
  },

  // ---------------------------------------------------------------- One Small Putt
  /** Eagle Station, passenger lounge. Your journey is important to us. */
  lounge: {
    tune: ORBIT, beat: 0.5, rest: 1, echo: [0.24, 0.25, 2200],
    leads: ["vibes", ["flute", 0], null, "vibes"],
    parts: [
      { by: "nylon", plays: "0:c*.7 1.5:c*.6 2.5:c*.7 3.5:c*.4/0.5:c*.7 1.5:c*.6 3:c*.7", vol: 0.027, hold: 0.5, pan: 0.5, stays: true },
      { by: "bass", plays: "0:b 1.5:b*.5 2:5 3.5:5*.5", vol: 0.056, hold: 1, stays: true },
      { by: "drums", plays: "0:hat 0.5:hat*.5 1:hat*.7 1.5:hat*.5 2:hat 2.5:hat*.5 3:hat*.7 3.5:hat*.5/0:hat 0.5:hat*.5 1:hat*.7 1.5:clip*.6 2:hat 2.5:clip*.6 3:hat*.7 3.5:hat*.5", vol: 0.12, pan: -0.5 },
    ],
  },
  /** Minus a hundred and eighty, and very quiet. */
  frozen: {
    tune: ORBIT, beat: 0.78, rest: 2, shift: 2, echo: [0.46, 0.55, 3200],
    leads: [["celeste", 1], null, ["vibes", 1]],
    parts: [
      { by: "pad", plays: "0:c", vol: 0.019, hold: 4, stays: true },
      { by: "drums", plays: "2:triangle///", vol: 0.14, pan: 0.5, stays: true },
    ],
  },
  /** Out on the hull, with the whole Earth going by. */
  spacewalk: {
    tune: ORBIT, beat: 0.82, rest: 2, echo: [0.5, 0.52, 1900],
    leads: [["strings", 0], null, ["theremin", 0], ["vibes", 0]],
    parts: [
      { by: "pad", plays: "0:c", vol: 0.024, hold: 4, stays: true },
      { by: "synth", plays: "0:0 0.5:1*.7 1:2*.8 1.5:3*.7 2:4*.8 2.5:3*.7 3:2*.7 3.5:1*.6", vol: 0.019, hold: 0.4, octave: 1, pan: 0.5, stays: true },
      { by: "bass", plays: "0:b", vol: 0.05, hold: 3.5 },
    ],
  },
  /** The Moon. There's nobody here. */
  moon: {
    tune: ORBIT, beat: 0.94, rest: 3, shift: -3, echo: [0.55, 0.55, 1700],
    leads: ["theremin", null, ["celeste", 1]],
    parts: [
      { by: "pad", plays: "0:c", vol: 0.025, hold: 4, stays: true },
      { by: "vibes", plays: "1:2 2.5:4*.6", vol: 0.049, pan: -0.5, stays: true },
    ],
  },
  /** They only want to talk. */
  visitors: {
    tune: VISITORS, beat: 0.62, rest: 2, echo: [0.36, 0.42, 1800],
    leads: ["theremin", ["celeste", 1], "theremin", null],
    parts: [
      { by: "pizz", plays: "0:b*1.2 1:c*.5 2:5*1.2 3:c*.5", vol: 0.029, hold: 0.4, pan: -0.25, stays: true },
      { by: "strings", plays: "0:c", vol: 0.015, hold: 4, stays: true },
      { by: "drums", plays: "0:timpani/", vol: 0.25 },
    ],
  },
  /** Here they come. In rows. */
  arcade: {
    tune: VISITORS, beat: 0.4, rest: 1, echo: [0.2, 0.25, 3000],
    leads: [["chip", 0], null, ["chip", 1], ["synth", 0]],
    parts: [
      { by: "chip", plays: "0:b 1:b*.8 2:5 3:b*.8", vol: 0.1, hold: 0.4, stays: true },
      { by: "chip", plays: "0:0 0.25:1 0.5:2 0.75:3 1:2 1.25:1 1.5:0 1.75:1 2:2 2.25:3 2.5:4 2.75:3 3:2 3.25:1 3.5:0 3.75:1", vol: 0.014, hold: 0.2, octave: 1, pan: 0.5 },
      { by: "drums", plays: "0:kick 1:snare*.6 2:kick 3:snare*.6 3.5:hat", vol: 0.14, stays: true },
    ],
  },
  /** Too near a black hole: everything's slow, low, and seems to have happened before. */
  void: {
    tune: VISITORS, beat: 0.86, rest: 2, shift: -5, echo: [0.86, 0.6, 1100],
    leads: ["theremin", null, ["vibes", 0]],
    parts: [
      { by: "pad", plays: "0:c", vol: 0.029, hold: 4, stays: true },
      { by: "bass", plays: "0:b 3:b*.5", vol: 0.089, hold: 2, stays: true },
      { by: "drums", plays: "0:tom 0.4:tom*.5", vol: 0.22, stays: true },
    ],
  },
  /** Something's been pressed. */
  redalert: {
    tune: VISITORS, beat: 0.44, rest: 2, echo: [0.33, 0.35, 2200],
    leads: ["brass", null, ["synth", 0], "brass"],
    parts: [
      { by: "synth", plays: "0:0 0.25:0*.5 0.5:1 0.75:0*.5 1:2 1.25:0*.5 1.5:1 1.75:0*.5 2:0 2.25:0*.5 2.5:1 2.75:0*.5 3:2 3.25:0*.5 3.5:3 3.75:2*.6", vol: 0.037, hold: 0.2, pan: 0.25, stays: true },
      { by: "bass", plays: "0:b 0.5:b*.6 1:b*.8 1.5:b*.6 2:b 2.5:b*.6 3:5 3.5:5*.7", vol: 0.063, hold: 0.4, stays: true },
      { by: "strings", plays: "0:c", vol: 0.016, hold: 4, stays: true },
      { by: "drums", plays: "0:kick 1:hat 1.5:hat*.5 2:kick 2.5:kick*.6 3:hat 3.5:hat*.5", vol: 0.13, stays: true },
    ],
  },
} satisfies Record<string, Style>;

export type StyleName = keyof typeof STYLES;

/** Strike up. */
export const band = (kit: Kit, style: StyleName, vol = 1) => perform(kit, STYLES[style], vol);
