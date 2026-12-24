// Holes 10 to 12: the Sun Temple, what's inside it, and the waterfall behind.
// (See plan.ts for how they fit together.)
import type { FloorPiece, HoleDef, Vec2, WallPiece } from "../types";
import { polyFloor, walls } from "../build";
import { bank, flat, lane, mitre, place, rails, spot } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"], extra: Partial<FloorPiece> = {}): FloorPiece => ({ ...f, surface, ...extra });
const box = (hole: number, x1: number, z1: number, x2: number, z2: number, y = 0) => polyFloor(place(hole, [[x1, z1], [x2, z1], [x2, z2], [x1, z2]]), y);
const face = (from: Vec2, to: Vec2, y = 0): WallPiece => ({ kind: "wall", from, to, y, height: 0.7, thickness: 0.36, hidden: true, style: "shield" });
/** Colour of the stone it's all built of. */
const STONE = "#d8b98a";

// ------------------------------------------------------------------ 10. Follow the Sun

const COURT: Vec2[] = [[2, 9], [21, 9], [21, 29.4], [2, 29.4]];
const TILES = { x: 4.5, z: 9.2, n: 7, size: 2 };
const TEE10: Vec2 = [8, 27.6];
const DOOR10: Vec2 = [11.5, 9];
/**
 * A line to the door for each sign (sun, moon, star): off the right-hand wall,
 * off the left, and off the leaning stone with the star on it.
 */
const LINES: Vec2[][] = [
  [TEE10, [20.6, 17], DOOR10],
  [TEE10, [2.4, 20.6], DOOR10],
  [TEE10, [3, 14.8], DOOR10],
];
/** The leaning stone's face, against the left-hand wall. */
const LEAN: [Vec2, Vec2] = [[2.42, 16.4], [3.34, 13.34]];
/** Which signs the tile with each number has on it. */
const BOTH = (a: number, b: number) => (a + b === 2 ? 4 : a + b === 3 ? 5 : 6);
/** The sign on each tile: whichever line runs over it (or nearest it), and a jumble where none does. */
const MARKS = Array.from({ length: TILES.n ** 2 }, (_, i) => {
  const [c, r] = [i % TILES.n, Math.floor(i / TILES.n)];
  if (r === 0 && c > 1 && c < 5) return 3;
  const x = TILES.x + (c + 0.5) * TILES.size;
  const z = TILES.z + (r + 0.5) * TILES.size;
  const far = LINES.map((l) =>
    Math.min(
      ...l.slice(1).map((b, k) => {
        const a = l[k];
        const d = [b[0] - a[0], b[1] - a[1]];
        const u = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)));
        return Math.hypot(x - a[0] - d[0] * u, z - a[1] - d[1] * u);
      }),
    ),
  );
  const best = Math.min(...far);
  // One that two of them need has both on it.
  const need = [0, 1, 2].filter((k) => far[k] < 1.15);
  if (need.length > 1) return BOTH(need[0], need[1]);
  return best < 1.35 ? far.indexOf(best) : (c * 2 + r * 5 + 1) % 3;
});

const followTheSun: HoleDef = {
  id: "island-10",
  course: "island",
  number: 10,
  name: "Follow the Sun",
  par: 5,
  tee: spot(10, ...TEE10),
  cup: spot(10, 11.5, 3.6),
  teeAim: spot(10, 11.5, 14),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(10, 18, 26.4), spot(10, 19.8, 12), spot(10, 29.4, 10.8), spot(10, 29.6, 4), spot(10, 14, 3.6)],
  parSign: { at: spot(10, 0.2, 25.6, -1.2), rotation: 0.5 },
  powerups: [spot(10, 19.8, 18.6), spot(10, 27, 11), spot(10, 21, 3.6)],
  pits: [place(10, [[4.45, 9.15], [18.55, 9.15], [18.55, 23.25], [4.45, 23.25]])],
  shortcutHint: "The mural by the tee shows which sign to trust: sun, moon or star. Those tiles, and only those, make a bank shot across the floor to the altar door. Off the right-hand wall for the sun, off the left for the moon, and off the leaning stone for the star.",
  pieces: [
    // Solid stone round the edge, the loose tiles in the middle, and the threshold.
    as(polyFloor(place(10, [[2, 9], [4.5, 9], [4.5, 23.2], [18.5, 23.2], [18.5, 9], [21, 9], [21, 29.4], [2, 29.4]])), "temple", { rock: STONE }),
    as(box(10, 4.5, 9, 18.5, 23.2), "temple", { invisible: true }),
    ...rails(10, COURT, [[10.3, 8, 12.7, 10], [20, 9.05, 22, 13.3]]),
    // (Both side walls give a ball all its pace back, so it comes off at the angle it went on.)
    face(flat(10, 2, 14), flat(10, 2, 29)),
    face(flat(10, 21, 13.6), flat(10, 21, 24.6)),
    { ...face(flat(10, ...LEAN[0]), flat(10, ...LEAN[1])), thickness: 0.2 },
    { ...face(flat(10, ...LEAN[1]), flat(10, 2.1, 12.9)), thickness: 0.2 },
    ...bank(flat(10, 21, 29.4), -1, -1, 4.15, "carved"),
    ...lane(10, [[21, 11], [30, 11], [30, 3.6], [9.2, 3.6]], 4.6, { surface: "temple", look: "carved", rock: STONE, gaps: [[20, 8.8, 21.3, 13.2], [10.3, 5, 12.7, 7]] }),
    as(box(10, 10.3, 5.9, 12.7, 9), "temple", { rock: STONE }),
    ...walls(place(10, [[10.3, 5.9], [10.3, 8.9]])),
    ...walls(place(10, [[12.7, 5.9], [12.7, 8.9]])),
    { kind: "tiles", at: flat(10, TILES.x, TILES.z), n: TILES.n, size: TILES.size, marks: MARKS, lean: [flat(10, ...LEAN[0]), flat(10, ...LEAN[1])], door: [...flat(10, ...DOOR10), 1.05], mural: spot(10, 1.4, 27.6), face: spot(10, 6, 29.7) },
    { kind: "isleset", set: "court", at: spot(10, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 11. The Stone Door

/** The halls stand this much above the bottom of the bowl. */
const RIM = 0.55;
const HALL: Vec2[] = [[28, 28.6], [28, 20], [8.6, 20]];
const SIDE: Vec2[] = [[18, 17.7], [18, 12], [25.4, 12], [25.4, 4], [4.4, 4], [4.4, 14.6]];
const BOWL: Vec2 = [4.7, 18.4];

const theStoneDoor: HoleDef = {
  id: "island-11",
  course: "island",
  number: 11,
  name: "The Stone Door",
  par: 5,
  tee: spot(11, 28, 27, RIM),
  cup: spot(11, ...BOWL),
  teeAim: spot(11, 28, 20, RIM),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(11, 27, 20.6, RIM), spot(11, 18.4, 18, RIM), spot(11, 18.4, 12, RIM), spot(11, 25, 11, RIM), spot(11, 24.6, 4.2, RIM), spot(11, 5, 4.4, RIM), spot(11, 4.4, 13, RIM)],
  parSign: { at: spot(11, 24.2, 25.6, -0.6), rotation: 0.3 },
  powerups: [spot(11, 18, 13.6, RIM), spot(11, 25.4, 7, RIM), spot(11, 12, 4, RIM)],
  shortcutHint: "The plate opens the door for a moment, and lets the boulder go. Once only. Round the corner, over the plate and under the door before it shuts. But only just: the room behind it is a stone bowl, and a ball that barely made it swings round the side and down into the cup.",
  pieces: [
    ...lane(11, HALL, 4.6, { surface: "temple", look: "carved", y: RIM, rock: STONE, gaps: [[15.9, 17.5, 20.1, 17.9], [8, 17.9, 9, 22.1], [30, 17.9, 31, 19]] }),
    ...lane(11, SIDE, 4.2, { surface: "temple", look: "carved", y: RIM, rock: STONE, gaps: [[15.9, 17.5, 20.1, 17.9], [2.35, 14.5, 6.45, 14.7]] }),
    as(box(11, 0.8, 14.6, 8.6, 22.3), "temple", { rock: STONE, camber: { crown: 0, left: 0, right: 0, bowl: { at: flat(11, ...BOWL), radius: 3.6, rise: RIM } } }),
    ...rails(11, [[0.8, 14.6], [8.6, 14.6], [8.6, 22.3], [0.8, 22.3]], [[2.4, 14, 6.4, 15.2], [8, 17.9, 9, 22.1], [0, 16.2, 1, 22.1]], RIM),
    { kind: "boulder", plate: spot(11, 23.2, 18.85, RIM), across: 1.9, radius: 0.75, hall: [...flat(11, 9, 17.7), ...flat(11, 30.3, 22.3)] as [number, number, number, number], door: flat(11, 8.7, 0)[0], from: flat(11, 33.4, 0)[0], shut: 2.3, corner: spot(11, 27.8, 21.6, RIM) },
    { kind: "isleset", set: "halls", at: spot(11, 0, 0) },
  ],
};

// ------------------------------------------------------------------ 12. Floodgate

/** Up the terraces: two steps, on the third and fifth stretches. */
const WET = 4.6;
const CHANNEL: Vec2[] = [[30.9, 24.1], [30.2, 23.85], [29, 23.45], [26.8, 23], [25.2, 22], [24.6, 20], [24.6, 17.2], [24.2, 15.4], [23, 13.6], [22, 12.9], [21.2, 12.5]];
/** Flat against the right-hand wall: straight at it, and the ball goes on past the channel. */
const PADDLE: [Vec2, Vec2] = [[35.2, 26.6], [35.2, 27.1]];
const RISE = [0, 0, 0.12, 0.9, 1.15, 1.2, 1.15, 0.75, 0.04, 0, 0];

const floodgate: HoleDef = {
  id: "island-12",
  course: "island",
  number: 12,
  name: "Floodgate",
  par: 5,
  tee: spot(12, 33.8, 30.8),
  cup: spot(12, 19.6, 12),
  teeAim: spot(12, 33.4, 22),
  noScenery: true,
  wallStyle: "stone",
  flyover: [spot(12, 32.6, 20.4), spot(12, 17, 20.4), spot(12, 15.6, 27.8), spot(12, 5, 28), spot(12, 4.8, 13), spot(12, 16, 12)],
  parSign: { at: spot(12, 28.4, 28.4, -1.2), rotation: 0.3 },
  powerups: [spot(12, 22, 20), spot(12, 10.4, 28.4), spot(12, 4.6, 18)],
  shortcutHint: "The paddle's round the corner from the channel, so come at it off the other wall: off the left, on to the paddle, and back across into the dry channel. The gate opens, the river comes down, and the ball rides it over the terraces to the cup. First putt only.",
  pieces: [
    ...lane(12, [[33, 32.4], [33, 20], [16, 20], [16, 28.4], [4.6, 28.4], [4.6, 12], [18, 12]], WET, {
      surface: "temple", look: "ferns", rock: "#a99a86",
      gaps: [[29.6, 22.9, 31, 24.9], [13, 20.6, 14, 24.4], [6, 18.4, 7.4, 23], [17, 9, 19, 15]],
    }),
    // The green, at the foot of the falls.
    as(polyFloor(place(12, [[18, 9.7], [20.4, 9], [22.4, 9.9], [23.2, 11.6], [23, 13.8], [21.4, 15], [18, 14.3]])), "ledge", { rock: "#a99a86" }),
    ...walls(place(12, [[18, 9.7], [20.4, 9], [22.4, 9.9], [23.2, 11.6], [23.12, 12.5]])),
    ...walls(place(12, [[22.5, 14.18], [21.4, 15], [18, 14.3]])),
    // The plunge pool: shallow enough to putt across, if the current lets you.
    as(box(12, 6.9, 14.3, 13.7, 26.1), "riverbed", { rock: "#a99a86" }),
    { kind: "current", from: flat(12, 6.9, 14.3), to: flat(12, 13.7, 26.1), y: 0, dir: [0, 1], speed: 2, drag: 0.7 },
    { kind: "path", points: CHANNEL.map(([x, z], i) => spot(12, x, z, RISE[i])), width: 1.5, lip: 0.18, style: "rock" },
    { kind: "sluice", paddle: { from: flat(12, ...PADDLE[0]), to: flat(12, ...PADDLE[1]) }, min: 10, channel: CHANNEL.map(([x, z], i) => spot(12, x, z, RISE[i])), width: 1.5, floods: [...flat(12, 13.7, 17.7), ...flat(12, 30.7, 22.3)] as [number, number, number, number], leaves: spot(12, 32.6, 21.4) },
    { ...face(flat(12, ...PADDLE[0]), flat(12, ...PADDLE[1])), thickness: 0.2 },
    { kind: "isleset", set: "falls", at: spot(12, 0, 0) },
  ],
};

export const TEMPLE_HOLES: HoleDef[] = [followTheSun, theStoneDoor, floodgate];
