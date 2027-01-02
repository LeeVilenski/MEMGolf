// Pub holes 10 to 12, "Darts, the fruit machine and the skittle alley": early
// evening, the pub filling up. A giant novelty dartboard has come off the
// wall, the fruit machine and the jukebox stand on the open floor, and the
// skittle team is warming up in the long room off the bar.
import type { HoleDef, Piece, StripPiece, Vec2, Vec3, WallPiece } from "../types";
import { arcPoints, floor, kicker, polyFloor, ramp, wall } from "../build";
import { BOARD, type DartWire, type PubPropPiece, type WireLipPiece } from "../pubCornerTypes";

const course = "pub" as const;
const deg = Math.PI / 180;

const prop = (item: PubPropPiece["item"], x: number, y: number, z: number, opts: Partial<Omit<PubPropPiece, "kind" | "item" | "at">> = {}): PubPropPiece => ({
  kind: "pubprop",
  item,
  at: [x, y, z],
  ...opts,
});

/** One wall piece (with the options the shared `wall` helper doesn't take: sloping base, hidden). */
function w1(from: Vec2, to: Vec2, o: Partial<Omit<WallPiece, "kind" | "from" | "to">>): WallPiece[] {
  return [{ kind: "wall", from, to, ...o }];
}

/** Hidden walls along a wire ring, broken at its gaps. */
function wireWalls(cx: number, cz: number, y: number, w: DartWire, height: number): Piece[] {
  const out: Piece[] = [];
  const n = Math.max(24, Math.round((w.radius * Math.PI * 2) / 0.28));
  const within = (spans: Vec2[], a: number) =>
    spans.some(([c, width]) => {
      const d = Math.atan2(Math.sin(a - c), Math.cos(a - c));
      return Math.abs(d) < width / 2;
    });
  const inGap = (a: number) => within(w.gaps, a);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    if (inGap(a0) || inGap(a1) || inGap((a0 + a1) / 2)) continue;
    out.push(
      ...wall([cx + Math.cos(a0) * w.radius, cz + Math.sin(a0) * w.radius], [cx + Math.cos(a1) * w.radius, cz + Math.sin(a1) * w.radius], {
        y,
        height,
        thickness: 0.07,
      }).map((p) => ({ ...p, hidden: true, hop: !within(w.bare ?? [], (a0 + a1) / 2) })),
    );
  }
  return out;
}

/** Lips up to a wire ring from outside it, one along each stretch between its gaps (and bare stretches). */
function wireLips(cx: number, cz: number, y: number, w: DartWire, wire: number, run: number, board: number): WireLipPiece[] {
  const gaps = [...w.gaps, ...(w.bare ?? [])].sort((a, b) => a[0] - b[0]);
  return gaps.map(([c, width], i) => {
    const next = gaps[(i + 1) % gaps.length];
    const a0 = c + width / 2;
    let a1 = next[0] - next[1] / 2;
    if (a1 <= a0) a1 += Math.PI * 2;
    return { kind: "wirelip", at: [cx, y, cz], board, inner: w.radius - 0.04, crest: w.radius + 0.06, outer: w.radius + run, height: wire + 0.025, wire, a0, a1, fade: Math.min(0.3 / w.radius, (a1 - a0) * 0.3) };
  });
}

const polar = (cx: number, cz: number, y: number, r: number, aDeg: number): Vec3 => [cx + Math.cos(aDeg * deg) * r, y, cz + Math.sin(aDeg * deg) * r];

// ---------------------------------------------------------------- 10
function doubleTop(): HoleDef {
  // A giant dartboard has come off the wall and lies flat on the carpet, a
  // raised green with the cup in the bull. Its wires are low fences; the gaps
  // in each ring are staggered, so it's gap to gap in three putts. Or hit it
  // firmly up the lip outside a wire and hop over (inwards only).
  const B = 0.5;
  const cx = 0;
  const cz = -3.8;
  const R = 7.4;
  const wireH = 0.12;
  // (No lip up to the bull's wire straight behind the dart: a shot off it that comes down short shouldn't hop in.)
  const wires: DartWire[] = [
    { radius: BOARD.double[0] * R, gaps: [[74 * deg, 0.13], [90 * deg, 0.115], [106 * deg, 0.13]] },
    { radius: BOARD.treble[0] * R, gaps: [[45 * deg, 0.22], [135 * deg, 0.22]] },
    { radius: BOARD.outerBull * R, gaps: [[200 * deg, 0.6], [340 * deg, 0.6]], bare: [[90 * deg, 0.5]] },
  ];
  // The shortcut: a dart stuck in at a shallow angle near the front makes a
  // ramp. Firm and straight flies you over the treble wire into the bull.
  const dart: StripPiece = { ...kicker([0, B, 2.9], [0, B + 0.55, 0.6], 0.6), hidden: true };
  const pitch = Math.atan2(0.55, 2.3);
  const board = polyFloor(arcPoints(cx, cz, R, 0, Math.PI * 2, 72), B);
  board.color = "#1c1a17";
  // The runway is a strip of carpet laid up on a step, level with the board.
  const runway = { ...floor(-1.8, 3.2, 1.8, 12.6, B), surface: "carpet" as const };
  const skirting = { style: "oak" as const, height: 0.4, thickness: 0.22 };
  return {
    id: "pub-10",
    course,
    number: 10,
    name: "Double Top",
    catches: 2.2,
    par: 3,
    tee: [0, B, 11.4],
    cup: [cx, B, cz],
    teeAim: [-2.8, B, 1.4],
    wallStyle: "oak",
    parSign: { at: [2.9, 0, 9.5], rotation: -0.3 },
    shortcutHint: "Up the dart stuck in at a shallow angle, dead straight and firm: over the treble wire into the bull",
    powerups: [polar(cx, cz, B, 6.6, 70)],
    pieces: [
      runway,
      board,
      { kind: "dartboard", at: [cx, B, cz], radius: R, wires, wireHeight: wireH, soft: 1.15 },
      ...wires.flatMap((w) => wireWalls(cx, cz, B, w, wireH)),
      ...wires.flatMap((w) => wireLips(cx, cz, B, w, wireH, 0.55, R)),
      dart,
      // Under the dart's raised end: no sneaking out through the wire beneath it.
      ...w1([-0.2, 0.62], [0.2, 0.62], { y: B, height: 0.3, thickness: 0.06, hidden: true }),
      // Runway skirting and the end behind the tee.
      ...wall([-1.8, 12.6], [1.8, 12.6], { ...skirting, y: B }),
      ...wall([-1.8, 12.6], [-1.8, 3.6], { ...skirting, y: B }),
      ...wall([1.8, 12.6], [1.8, 3.6], { ...skirting, y: B }),
      {
        kind: "dartthrow",
        radius: 0.09,
        board: { at: [cx, B, cz], radius: R },
        // The end of a leg that neither of them looks like finishing.
        chalk: { at: [-9.6, 0, -2.2], rotation: 0.45, scale: 2.1, teams: [["DOG & DUCK", 40], ["RED LION", 36]] },
        stuck: [polar(cx, cz, B, 2.6, 240), polar(cx, cz, B, 4.6, 30), polar(cx, cz, B, 4.8, 150)],
        spots: [
          polar(cx, cz, B, 4.4, 135),
          polar(cx, cz, B, 2.4, 165),
          polar(cx, cz, B, 4.6, 60),
          polar(cx, cz, B, 2.5, 252),
          polar(cx, cz, B, 6.5, 100),
          polar(cx, cz, B, 2.6, 330),
          polar(cx, cz, B, 4.4, 212),
        ],
      },
      // The dart that makes the ramp, tip buried at the front of the board.
      prop("dartlying", 0, B - 0.07, 2.95, { rotation: Math.PI, scale: pitch, text: "2.6", colour: "#1f5fa8" }),
      // Around the board: the oche, the darts team, the empty cabinet on the wall.
      prop("oche", 0, 0, 16.5, { scale: 1.2 }),
      prop("panelwall", 0, 0, -20, { scale: 3 }),
      prop("dartcabinet", 0, 16, -19.2, { scale: 0.85 }),
      prop("chalkboard", -19, 14, -19.3, { text: "DARTS LEAGUE|Dog & Duck  v  Red Lion|Thurs 7.30|Bring yer own arrows", scale: 0.8 }),
      prop("tankards", 19, 12, -18.6),
      prop("dartsplayer", -9, 0, 14, { rotation: Math.PI - 0.5, colour: "#c0392b", text: "throw" }),
      prop("dartsplayer", 10, 0, 13, { rotation: Math.PI + 0.6, colour: "#c0392b", text: "pint" }),
      prop("dartsplayer", -11, 0, 8, { rotation: Math.PI / 2 + 0.3, colour: "#1f5fa8" }),
      prop("dartsplayer", 11, 0, -7, { rotation: -Math.PI / 2 - 0.2, colour: "#1f5fa8", text: "pint" }),
      prop("table", -14, 0, -9, { rotation: 0.4 }),
      prop("stool", -6.2, 0, -14.5),
      prop("stool", 13, 0, 5),
      prop("pintglass", 9.5, 0, 2.5, { scale: 1.2, text: "0.5" }),
    ],
  };
}

// ---------------------------------------------------------------- 11
function oneArmedBandit(): HoleDef {
  // An open floor with the jukebox in the middle: go round its right side to
  // the cup in the far corner. Or gamble on the fruit machine.
  const x1 = -9;
  const x2 = 9;
  const z1 = -10.2;
  const z2 = 12.2;
  const outline: Vec2[] = [
    [x1, z1],
    [x2, z1],
    [x2, z2],
    [x1, z2],
  ];
  const skirting = { style: "oak" as const, height: 0.45, thickness: 0.3 };
  const fm: Vec3 = [-6, 0, -8.4];
  const coinRamp: StripPiece = { ...ramp([-6, 0, -3.0], [-6, 1.0, -6.5], 0.62), style: "rail", flat: 0.2 };
  const juke: Vec3 = [0, 0, 0.6];
  const speakers = [30, 90, 150, 210, 270, 330].map((a) => polar(juke[0], juke[2], 0, 3.4, a));
  return {
    id: "pub-11",
    course,
    number: 11,
    name: "One-Armed Bandit",
    par: 3,
    tee: [-5.6, 0, 10.6],
    cup: [6.8, 0, -8.2],
    teeAim: [4.8, 0, 7.6],
    wallStyle: "oak",
    inSight: [[6.8, 0, -8.2], [-6, 1, -6.5]],
    shortcutHint: "Up the coin ramp into the fruit machine's slot when cherries are coming up: paid out down the brass chute to the cup",
    powerups: [[7, 0, 3.5]],
    pieces: [
      { ...floor(x1, z1, x2, z2), surface: "carpet" },
      ...wall(outline[0], outline[1], skirting),
      ...wall(outline[1], outline[2], skirting),
      ...wall(outline[2], outline[3], skirting),
      ...wall(outline[3], outline[0], skirting),
      coinRamp,
      ...w1([-6.33, -3.0], [-6.33, -6.5], { y: 0, y2: 1.0, height: 0.18, thickness: 0.06, style: "iron" }),
      ...w1([-5.67, -3.0], [-5.67, -6.5], { y: 0, y2: 1.0, height: 0.18, thickness: 0.06, style: "iron" }),
      {
        kind: "fruitmachine",
        at: fm,
        facing: [0, 1],
        size: [4.8, 12, 3.6],
        slot: [-6, 1.0, -6.5],
        step: 0.3,
        lemons: { at: [-3.1, 0, -7.4], dir: [0.6, 0.8], speed: 2.4 },
        // Along the back wall on brackets, levelling off as it comes round to the cup (over the heads of anything on the floor).
        chute: [
          [-3.75, 1.95, -9.2],
          [-2.6, 1.72, -9.5],
          [1.5, 1.05, -9.68],
          [4.8, 0.58, -9.68],
          [6.2, 0.44, -9.5],
          [6.72, 0.38, -9.1],
          [6.8, 0.35, -8.62],
        ],
        bin: [-10.6, 0, -4.6],
      },
      { kind: "jukebox", at: juke, size: [5.6, 4, 9], reach: 4.4, beat: 1.7, strength: 3.2 },
      ...speakers.map((s) => prop("speaker", s[0], 0, s[2])),
      // The coat stand (its base is solid), with the coats piled up on it.
      ...w1([7.2, 7.4], [8.0, 7.4], { hidden: true, height: 0.4, thickness: 0.4 }),
      ...w1([7.2, 8.2], [8.0, 8.2], { hidden: true, height: 0.4, thickness: 0.4 }),
      prop("coatstand", 7.6, 0, 7.8, { scale: 0.7 }),
      // Round the room.
      prop("panelwall", 0, 0, -13, { scale: 3 }),
      prop("quizmachine", 13, 0, -6, { rotation: -Math.PI / 2 }),
      prop("poster", 5, 15, -12.55, { text: "QUIZ NIGHT|Thursdays 8pm|£1 a head|Prize: meat raffle" }),
      prop("coatpile", 13, 0, 6, { scale: 0.5 }),
      prop("table", -15, 0, 4, { rotation: 0.3 }),
      prop("stool", -12, 0, -3),
      prop("dartsplayer", -14, 0, 15, { rotation: 2.3, colour: "#6b4a8a", text: "pint" }),
      prop("dartsplayer", 14, 0, 16, { rotation: -2.5, colour: "#3a6b4a", text: "cheer" }),
    ],
  };
}

// ---------------------------------------------------------------- 12
function skittleAlley(): HoleDef {
  // A long polished alley, fast as glass. Nine skittles at the end with the
  // cup just behind them, a padded pit behind that. The safe way is up a
  // gutter, which brings you out on the side step past the skittles.
  const g = -0.14;
  const pitY = -0.7;
  const cup: Vec3 = [0.55, 0, -7.7];
  const s = 0.8 / Math.SQRT2;
  const spots: Vec3[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) spots.push([(i - j) * s, 0, -5 + (i + j) * s]);
  const cushion = { style: "oak" as const, height: 0.45, thickness: 0.3 };

  return {
    id: "pub-12",
    course,
    number: 12,
    name: "Skittle Alley",
    catches: 1.5,
    par: 3,
    tee: [0, 0, 10.6],
    cup,
    wallStyle: "oak",
    parSign: { at: [-5.4, 0, 10], rotation: 0.4 },
    shortcutHint: "Straight down the middle, hard enough to scatter the skittles and drop in behind them (between the regular's balls)",
    powerups: [],
    pits: [
      [
        [-4.15, 11.15],
        [-2.8, 11.15],
        [-2.8, -5],
        [-4.15, -5],
      ],
      [
        [2.8, 11.15],
        [4.15, 11.15],
        [4.15, -5],
        [2.8, -5],
      ],
      [
        [-4.2, -8.6],
        [4.2, -8.6],
        [4.2, -11.8],
        [-4.2, -11.8],
      ],
    ],
    pieces: [
      // The alley and the deck at its end, one long run of polished maple.
      { ...floor(-2.8, -5, 2.8, 12.4), surface: "maple" },
      { ...floor(-6, -8.6, 6, -5), surface: "maple" },
      // The gutters, sunk either side, climbing out onto the side steps at the end.
      { ...floor(-4, -3.4, -2.8, 11.1, g), surface: "oak" },
      { ...floor(2.8, -3.4, 4, 11.1, g), surface: "oak" },
      { ...ramp([-3.4, g, -3.4], [-3.4, 0, -5.0], 1.2), flat: 0.1, style: "plank" },
      { ...ramp([3.4, g, -3.4], [3.4, 0, -5.0], 1.2), flat: 0.1, style: "plank" },
      // (The padded pit behind the cup is out of bounds: the sticker-up throws your ball back, and it costs you.)
      // Cushions round the outside.
      ...wall([-4, 12.4], [4, 12.4], cushion),
      ...wall([-4, 12.4], [-4, -5], cushion),
      ...wall([4, 12.4], [4, -5], cushion),
      ...wall([-4, -5], [-6, -5], cushion),
      ...wall([4, -5], [6, -5], cushion),
      ...wall([-6, -5], [-6, -8.6], cushion),
      ...wall([6, -5], [6, -8.6], cushion),
      ...wall([-6, -8.6], [-4, -8.6], cushion),
      ...wall([4, -8.6], [6, -8.6], cushion),
      // The pit's sides.
      ...wall([-4, -8.6], [-4, -11.6], { y: pitY, height: 1.8, thickness: 0.3, style: "oak" }),
      ...wall([-4, -11.6], [4, -11.6], { y: pitY, height: 1.8, thickness: 0.3, style: "oak" }),
      ...wall([4, -11.6], [4, -8.6], { y: pitY, height: 1.8, thickness: 0.3, style: "oak" }),
      { kind: "skittles", spots, radius: 0.11, height: 0.75 },
      { kind: "skittlebowl", from: [0, 0, -3.0], to: [0, 0, 8.8], radius: 0.42, period: 7, roll: 2.1, knock: 5, phase: 0.3 },
      prop("bowlreturn", 0, 0, -3.0),
      prop("bowlreturn", 0, 0, 8.9),
      // The long, low room: lamps over the alley, the team on the bench, the sticker-up lad.
      prop("lamp", 0, 13, -6, { scale: 0.7 }),
      prop("stickerup", 1.5, 0, -15),
      prop("skittlebench", -15, 0, -2, { rotation: Math.PI / 2 }),
      prop("panelwall", 0, 0, -18, { scale: 3 }),
      prop("chalkboard", 13, 14, -17.6, { text: "SKITTLES|Dog & Duck  41|Red Lion   38|Next leg: Weds", scale: 0.8 }),
      prop("hatch", 16, 11, 2, { rotation: -Math.PI / 2 }),
      prop("stool", 10, 0, 12),
      prop("pintglass", 8, 0, 1, { scale: 1.2, text: "0.9" }),
    ],
  };
}

export const CORNER: HoleDef[] = [doubleTop(), oneArmedBandit(), skittleAlley()];
