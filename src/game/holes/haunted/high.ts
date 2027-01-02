// Holes 16 to 18: the belfry, inside the clock, and out on the roof at daybreak.
// (See plan.ts.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3 } from "../types";
import { arcPoints, channel, floor, polyFloor, walls } from "../build";
import { hill } from "../contours";
import { bank } from "./bank";
import { GEAR_EDGE, HIGH } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], more: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...more });
const at3 = (x: number, z: number, y: number): Vec3 => [x, y, z];
const disc = (x: number, z: number, r: number, y: number, n = 28) => polyFloor(arcPoints(x, z, r, 0, Math.PI * 2 * (1 - 1 / n), n - 1), y);
const INDOORS = { course: "haunted", noScenery: true, setting: "manor", throughRoom: true, wallStyle: "ebony" } as const;
/** Somewhere for a wall to leave a gap. */
const gap = (from: Vec3, to: Vec3, width: number): StripPiece => ({ kind: "strip", from, to, width });

// ------------------------------------------------------------------ 16. The Belfry

const B = HIGH.belfry;
const PLANK = { half: 0.8, z1: 7 + Math.sqrt(2.5 ** 2 - 0.8 ** 2), z2: 17.9 };
/**
 * The long way round, with the rounds at the tee and the cup, all in one piece:
 * laid one over another, a putt straight off the tee caught on the tip of the round.
 */
const DECK: Vec2[] = [
  ...arcPoints(8, 29, 2.3, -Math.acos(1.5 / 2.3), Math.PI + Math.acos(1.5 / 2.3), 20),
  [6.5, 17.9], [18.5, 17.9], [18.5, 26.1], [25.5, 26.1], [25.5, 8.5],
  ...arcPoints(8, 7, 2.5, Math.asin(1.5 / 2.5), Math.acos(PLANK.half / 2.5), 3),
  ...arcPoints(8, 7, 2.5, Math.PI - Math.acos(PLANK.half / 2.5), Math.PI * 2 - Math.asin(1.5 / 2.5), 18),
  [28.5, 5.5], [28.5, 29.1], [15.5, 29.1], [15.5, 20.9], [9.5, 20.9],
];
/** Open for the plank at both ends of it, and at the far side of the cup for anything that comes along it too hard. */
const OPEN = [gap(at3(8, 18.6, B), at3(8, 17.2, B), 1.8), gap(at3(8, 10, B), at3(8, 9, B), 1.8), gap(at3(8, 5, B), at3(8, 4, B), 1.7)];
const corner = (x: number, z: number, sx: number, sz: number): Piece[] =>
  walls([[x + sx * 1.5, z - sz * 2.2], [x + sx * 1.5, z + sz * 1.5], [x - sx * 2.2, z + sz * 1.5]], { y: B, height: 0.4, style: "ebony", chamfer: 1.7 });

/**
 * They swing in a wave: each is where the first was just as long after as a
 * ball that would drop at the cup takes to get there from the tee (`t` seconds).
 */
const swung = (t: number) => ({ period: 2.4, phase: 0.25 - t / 2.4 });

const belfry: HoleDef = {
  ...INDOORS,
  id: "haunted-16",
  number: 16,
  name: "The Belfry",
  catches: 1.6,
  par: 5,
  tee: at3(8, 29.4, B),
  cup: at3(8, 6.8, B),
  teeAim: at3(8, 20, B),
  storey: 5,
  lostBelow: B - 7,
  flyover: [at3(9, 19.6, B), at3(17, 20, B), at3(17, 27.4, B), at3(26.6, 27.4, B), at3(27, 8, B)],
  parSign: { at: at3(9.5, 25.9, B + 0.38), rotation: -0.25, post: 1.5 },
  powerups: [at3(17.6, 27, B), at3(27, 17, B)],
  shortcutHint: "Straight on, along the narrow beam, at the one pace that meets each bell on its way out: any other, and a bell sends it back. Too hard and it's off the far end.",
  pieces: [
    as(polyFloor(DECK, B), "attic", { thickness: 0.45 }),
    as(floor(8 - PLANK.half, PLANK.z1, 8 + PLANK.half, PLANK.z2, B), "boards", { thickness: 0.3 }),
    ...walls(DECK, { y: B, height: 0.4, style: "ebony", closed: true, cut: OPEN }),
    ...corner(17, 19.4, 1, -1),
    ...corner(17, 27.6, -1, 1),
    ...corner(27, 27.6, 1, 1),
    ...corner(27, 7, 1, -1),
    { kind: "bell", at: at3(8, 16.4, B), swing: 1.3, ...swung(1.18), note: 220 },
    { kind: "bell", at: at3(8, 13.4, B), swing: 1.3, ...swung(1.58), note: 262 },
    { kind: "bell", at: at3(8, 10.6, B), swing: 1.3, ...swung(2.05), note: 330 },
  ],
};

// ------------------------------------------------------------------ 17. Clockwork

const E = HIGH.clock;
const TICK = 1.1;
type Wheel = { at: Vec3; r: number; dir: 1 | -1; out: number };
/** Each goes round anticlockwise, and slings what it's carrying off at `out` (radians, 0 = east, on through south). */
export const GEARS: Wheel[] = [
  { at: at3(9.6, 23.6, E), r: 4.8, dir: -1, out: (75 * Math.PI) / 180 },
  { at: at3(24.4, 26.2, E), r: 5.2, dir: -1, out: 0 },
  { at: at3(25.4, 9.2, E), r: 5, dir: -1, out: (-105 * Math.PI) / 180 },
];
const [FIRST, SECOND, THIRD] = GEARS;
/** Where a ball's let go of by a wheel, and which way it's going. */
const slung = (g: Wheel): { o: Vec2; d: Vec2 } => {
  const c = Math.cos(g.out);
  const s = Math.sin(g.out);
  return { o: [g.at[0] + c * (g.r - GEAR_EDGE), g.at[2] + s * (g.r - GEAR_EDGE)], d: [-s * g.dir, c * g.dir] };
};
/** Where a line crosses the rim of a wheel: going in, or coming out. */
const rim = (g: Wheel, [ox, oz]: Vec2, [dx, dz]: Vec2, side: -1 | 1): Vec2 => {
  const px = ox - g.at[0];
  const pz = oz - g.at[2];
  const b = px * dx + pz * dz;
  const t = -b + side * Math.sqrt(b * b - (px * px + pz * pz - g.r * g.r));
  return [ox + dx * t, oz + dz * t];
};
const aside = ([x, z]: Vec2, [dx, dz]: Vec2, k: number): Vec2 => [x - dz * k, z + dx * k];
const angleOn = (g: Wheel, [x, z]: Vec2) => Math.atan2(z - g.at[2], x - g.at[0]);
/** Round the rim from one point to another, the short way. */
const round = (g: Wheel, a: Vec2, b: Vec2, n = 8): Vec2[] => {
  const a0 = angleOn(g, a);
  const turn = Math.atan2(Math.sin(angleOn(g, b) - a0), Math.cos(angleOn(g, b) - a0));
  return arcPoints(g.at[0], g.at[2], g.r, a0, a0 + turn, n);
};
const rails = (pts: Vec2[]) => walls(pts, { y: E, height: 0.4, style: "ebony" });
/** How far the rails are to either side of the line a ball is slung along (it leaves close by the outside one). */
const OUTER = 0.5;
const INNER = 2.1;
/** A way from one wheel to the next, in line with how the first slings a ball. */
const link = (a: Wheel, b: Wheel) => {
  const { o, d } = slung(a);
  const [l, r] = [aside(o, d, -INNER), aside(o, d, OUTER)];
  const [l1, r1, l2, r2] = [rim(a, l, d, 1), rim(a, r, d, 1), rim(b, l, d, -1), rim(b, r, d, -1)];
  return { pieces: [as(polyFloor([...round(a, l1, r1), ...round(b, r2, l2)], E), "attic", { thickness: 0.4 }), ...rails([l1, l2]), ...rails([r1, r2])] as Piece[], off: [l1, r1] as Vec2[], on: [l2, r2] as Vec2[] };
};
const ONE = link(FIRST, SECOND);
const TWO = link(SECOND, THIRD);
/** On to the first wheel from the tee. */
const LANE = { x1: 5, x2: 8, z: 34 };
const ENTRY: Vec2[] = [rim(FIRST, [LANE.x1, LANE.z], [0, -1], -1), rim(FIRST, [LANE.x2, LANE.z], [0, -1], -1)];
/** And off the last one, down to the cup. */
const GREEN = (() => {
  const { o, d } = slung(THIRD);
  const n = rim(THIRD, aside(o, d, OUTER), d, 1);
  const s = rim(THIRD, aside(o, d, -2.3), d, 1);
  const a = Math.asin(1.5 / 3.2);
  return { n, s, edge: [n, [18.9, 5.9], ...arcPoints(8, 7.4, 3.2, -a, -Math.PI * 2 + a, 22), [18.4, 8.9], s] as Vec2[] };
})();
/** The spout: off the far side of the first wheel, toward the pendulum. */
const SCOOP: Vec3 = at3(10.8, 17.35, E - 0.12);
const SPOUT = (() => {
  const from: Vec2 = [6.5, 32.2];
  const l = Math.hypot(SCOOP[0] - from[0], SCOOP[2] - from[1]);
  const d: Vec2 = [(SCOOP[0] - from[0]) / l, (SCOOP[2] - from[1]) / l];
  const [a, b] = [rim(FIRST, aside(from, d, -0.45), d, 1), rim(FIRST, aside(from, d, 0.45), d, 1)];
  const tip: Vec2 = [SCOOP[0] - d[0] * 0.62, SCOOP[2] - d[1] * 0.62];
  return { gap: [a, b], edge: [a, b, aside(tip, d, 0.4), aside(tip, d, -0.4)] };
})();
/** A rail round a wheel, but for the ways on and off. */
const rimRails = (g: Wheel, gaps: Vec2[][]): Piece[] => {
  const T = Math.PI * 2;
  const cuts = gaps
    .map(([a, b]) => {
      const [p, q] = [angleOn(g, a), angleOn(g, b)];
      const turn = Math.atan2(Math.sin(q - p), Math.cos(q - p));
      const from = turn > 0 ? p : q;
      return [((from % T) + T) % T, Math.abs(turn)];
    })
    .sort((a, b) => a[0] - b[0]);
  return cuts.flatMap(([from, wide], i) => {
    const next = i + 1 < cuts.length ? cuts[i + 1][0] : cuts[0][0] + T;
    const start = from + wide;
    return rails(arcPoints(g.at[0], g.at[2], g.r, start, next, Math.max(2, Math.round((next - start) / 0.2))));
  });
};

const clockwork: HoleDef = {
  ...INDOORS,
  id: "haunted-17",
  number: 17,
  name: "Clockwork",
  par: 5,
  tee: at3(6.5, 32.2, E),
  cup: at3(7.2, 7, E),
  teeAim: at3(8, 24, E),
  storey: 6,
  lostBelow: E - 3,
  flyover: [at3(9.6, 26, E), at3(16.2, 26.2, E), at3(24.4, 27, E), at3(29, 21, E), at3(27, 9, E), at3(18, 6.6, E)],
  parSign: { at: at3(8, 29.3, E + 0.38), rotation: -0.25, post: 1.5 },
  powerups: [at3(16.2, 26.2, E), at3(29, 18.4, E)],
  shortcutHint: "Straight over the first wheel, allowing for the way it's turning, and off the little spout at the far side just as the pendulum gets there: it carries the ball past the clock face and tips it out by the cup.",
  pieces: [
    as(polyFloor([[LANE.x1, LANE.z], ...round(FIRST, ENTRY[0], ENTRY[1]), [LANE.x2, LANE.z]], E), "attic", { thickness: 0.4 }),
    ...rails([ENTRY[0], [LANE.x1, LANE.z], [LANE.x2, LANE.z], ENTRY[1]]),
    ...ONE.pieces,
    ...TWO.pieces,
    as(polyFloor([...GREEN.edge, ...round(THIRD, GREEN.s, GREEN.n).slice(1, -1)], E), "attic", { thickness: 0.4, trued: true }),
    ...rails(GREEN.edge),
    as(polyFloor(SPOUT.edge, E), "boards", { thickness: 0.25 }),
    ...GEARS.map((g): Piece => as(disc(g.at[0], g.at[2], g.r, g.at[1], 64), "attic", { invisible: true, thickness: 0.4 })),
    ...GEARS.map((g): Piece => ({ kind: "gear", ...g, speed: TICK })),
    ...rimRails(FIRST, [ENTRY, ONE.off, SPOUT.gap]),
    ...rimRails(SECOND, [ONE.on, TWO.off]),
    ...rimRails(THIRD, [TWO.on, [GREEN.n, GREEN.s]]),
    { kind: "pendulum", a: SCOOP, b: at3(8.8, 11, E + 0.35), period: 4, dwell: 0.95, reach: 0.2, maxSpeed: 7 },
  ],
};

// ------------------------------------------------------------------ 18. Daybreak

const R = HIGH.roof;
export const RIDGE: Vec2[] = [[30, 32.4], [9, 32.4], [9, 24], [27, 24], [27, 15.4], [9, 15.4], [9, 6.4], [25.4, 6.4]];
const SLATES = channel(RIDGE, 4);
/** How long each chimney puffs for. */
const PUFF = 1.5;
const PUFFERS = [
  { x: 20, z: 28.4, edge: 34.4, period: 4.6, phase: 0 },
  { x: 16, z: 20, edge: 26, period: 4.2, phase: 0.45 },
  { x: 20, z: 11, edge: 17.4, period: 3.9, phase: 0.8 },
];
/** He sits where the second chimney blows, and breathes in when it does. */
const SMOKER = PUFFERS[1];

const daybreak: HoleDef = {
  ...INDOORS,
  id: "haunted-18",
  number: 18,
  name: "Daybreak",
  // Rafters pushing the slates up, one side and then the other.
  contours: {
    y: R,
    shapes: [
      hill([18.9, 5.4], [2, 1.6], 0.3),
      hill([15.2, 7.4], [1.9, 1.6], 0.27),
    ],
  },
  par: 5,
  tee: at3(25.6, 33.3, R),
  cup: at3(22, 6.4, R),
  teeAim: at3(18, 32.6, R),
  storey: 9,
  lostBelow: R - 2.4,
  outdoors: true,
  wallStyle: "graveyard",
  flyover: [at3(10, 32, R), at3(9.4, 24.4, R), at3(26, 24, R), at3(26.6, 15.6, R), at3(9.6, 15.2, R), at3(9.4, 7, R)],
  parSign: { at: at3(22.4, 35.2, R - 0.8), rotation: 0.2 },
  powerups: [at3(9, 28, R), at3(27, 20, R), at3(9, 11, R)],
  shortcutHint: "Watch the gargoyle: he opens his mouth to breathe in whatever the second chimney blows at him. Two banks round to the second row, slow down in front of him as it puffs, and he spits the ball over the roof to the cup. If his mouth's shut, it's a long way down.",
  pieces: [
    as(polyFloor(SLATES, R), "slates", { thickness: 0.5 }),
    ...walls(SLATES, {
      y: R,
      height: 0.5,
      style: "graveyard",
      closed: true,
      cut: PUFFERS.map((p) => gap(at3(p.x, p.edge - 1, R), at3(p.x, p.edge + 1, R), 3.2)),
    }),
    ...bank([7, 34.4], 1, -1, 3, "roof", R),
    ...bank([7, 22], 1, 1, 3, "roof", R),
    ...bank([29, 26], -1, -1, 3, "roof", R),
    ...bank([29, 13.4], -1, 1, 3, "roof", R),
    ...bank([7, 17.4], 1, -1, 3, "roof", R),
    ...bank([7, 4.4], 1, 1, 3, "roof", R),
    { kind: "gargoyle", at: at3(SMOKER.x, SMOKER.edge + 0.75, R - 0.15), reach: 0.45, period: SMOKER.period, on: PUFF + 0.9, phase: SMOKER.phase },
    ...PUFFERS.map((p): Piece => ({ kind: "puffer", at: at3(p.x, p.z, R), reach: p.edge + 0.6 - p.z, half: 1.15, period: p.period, on: PUFF, phase: p.phase, push: 9 })),
  ],
};

export const HIGH_HOLES: HoleDef[] = [belfry, clockwork, daybreak];
