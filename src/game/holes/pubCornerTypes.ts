// Pieces for the Pub course's games corner (holes 10 to 12: darts, the fruit
// machine and jukebox, and the skittle alley). They're kept here, out of the
// shared hole types, so each corner of the pub can grow on its own.
import type { Vec2, Vec3 } from "./types";

/** The dartboard's rings, as fractions of its radius (out to the numbers ring). */
export const BOARD = { double: [0.8, 0.86], treble: [0.47, 0.52], outerBull: 0.16, bull: 0.07 };

/** The numbers round the board, clockwise from the top (which is the side away from the tee). */
export const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/** What a dart scores `dx`, `dz` from the middle of a board of radius `R`, and which bed it's in (segment, and how far out from and to). */
export function dartScore(dx: number, dz: number, R: number): { score: number; name: string; seg: number; bed: Vec2 } {
  const r = Math.hypot(dx, dz) / R;
  const seg = ((Math.round((Math.atan2(dz, dx) + Math.PI / 2) / (Math.PI / 10)) % 20) + 20) % 20;
  const n = NUMBERS[seg];
  if (r < BOARD.bull) return { score: 50, name: "Bullseye", seg: -1, bed: [0, BOARD.bull] };
  if (r < BOARD.outerBull) return { score: 25, name: "25", seg: -1, bed: [BOARD.bull, BOARD.outerBull] };
  if (r < BOARD.treble[0]) return { score: n, name: `${n}`, seg, bed: [BOARD.outerBull, BOARD.treble[0]] };
  if (r < BOARD.treble[1]) return { score: n * 3, name: `Treble ${n}`, seg, bed: [BOARD.treble[0], BOARD.treble[1]] };
  if (r < BOARD.double[0]) return { score: n, name: `${n}`, seg, bed: [BOARD.treble[1], BOARD.double[0]] };
  if (r < BOARD.double[1]) return { score: n * 2, name: `Double ${n}`, seg, bed: [BOARD.double[0], BOARD.double[1]] };
  return { score: 0, name: "No score", seg, bed: [BOARD.double[1], 1] };
}

/** A wire ring on the dartboard: a low curved fence round `center`, broken by gaps. */
export interface DartWire {
  radius: number;
  /** Gaps as [centre angle, width] in radians (0 = +x, π/2 = +z, i.e. towards the tee). */
  gaps: Vec2[];
  /** Stretches with wire but no lip up to it, as [centre angle, width]. */
  bare?: Vec2[];
}

/**
 * A giant dartboard lying flat on the floor as a raised green. Purely the look
 * (the painted segments, the wires and the numbers ring): its surface is an
 * ordinary floor and its wires are hidden walls, both added by the hole
 * builder from the same numbers.
 */
export interface DartboardPiece {
  kind: "dartboard";
  /** Centre of the board's top surface. */
  at: Vec3;
  radius: number;
  wires: DartWire[];
  /** The bull is worn soft out to this radius: a ball landing in it loses most of its bounce and pace. */
  soft?: number;
  /** Height of the wires above the board. */
  wireHeight: number;
}

/**
 * A low curved lip against the outside of a wire on the dartboard: roll at it
 * firmly enough and the ball hops the wire. It climbs towards the centre, from
 * nothing at `outer` to `height` at `crest`, just short of the wire, then runs
 * level over the wire's top to `inner` (so the ball never catches the wire's
 * edge). It fades out at both ends, so it has no sides to run into.
 */
export interface WireLipPiece {
  kind: "wirelip";
  /** Centre of the ring, at the board's surface. */
  at: Vec3;
  /** The board's radius (its painted face carries on up the slope). */
  board: number;
  inner: number;
  crest: number;
  outer: number;
  height: number;
  /** Height of the wire it leads up to. */
  wire: number;
  /** From one end to the other, in radians (a1 > a0; 0 = +x, π/2 = +z). */
  a0: number;
  a1: number;
  /** How much of each end it takes to fade in (radians). */
  fade: number;
}

/** Height of a lip above the board at a radius and an angle (radians past its a0), or null if it isn't there. */
export function lipHeight(p: WireLipPiece, r: number, along: number): number | null {
  const span = p.a1 - p.a0;
  if (r < p.inner || r > p.outer || along < 0 || along > span) return null;
  const end = Math.min(1, along / p.fade, (span - along) / p.fade);
  return p.height * Math.min(1, (p.outer - r) / (p.outer - p.crest)) * end;
}

/**
 * The darts team keeps throwing. Darts already in the board are posts from the
 * start; after each putt comes to rest a shadow marks the next spot, and a
 * second later a dart thuds in there and stays for the rest of the hole.
 */
export interface DartThrowPiece {
  kind: "dartthrow";
  /** Darts stuck in the board before anyone tees off. */
  stuck: Vec3[];
  /** Where the next darts land, in order (a spot with a ball on it is skipped). */
  spots: Vec3[];
  /** Radius of a dart's shaft (what the ball hits). */
  radius: number;
  /** The board they're scored on: its middle and radius. */
  board: { at: Vec3; radius: number };
  /** The scoreboard: where it stands, and what each side has left to get. */
  chalk: { at: Vec3; rotation: number; scale: number; teams: [string, number][] };
  /** Ball sitting this close to a dart when it lands gets nudged away. */
  clearance?: number;
}

/**
 * A fruit machine. Roll the ball up its coin ramp into the slot and the reels
 * spin; the middle reel, read at the moment the ball drops in, decides what
 * comes out: cherries pay it out down a brass chute to the cup, lemons spit it out onto
 * the fairway, bars dump it in the bin (out of bounds). A bell pays out like
 * lemons, plus a power-up crate.
 */
export interface FruitMachinePiece {
  kind: "fruitmachine";
  /** Middle of the cabinet's base (front face looks along `facing`). */
  at: Vec3;
  facing: Vec2;
  /** Cabinet size: width, height, depth. */
  size: Vec3;
  /** The coin slot the ball rolls into (on top of the coin ramp). */
  slot: Vec3;
  /** Seconds each symbol shows on the middle reel. */
  step: number;
  /** Where lemons come out, and which way. */
  lemons: { at: Vec3; dir: Vec2; speed: number };
  /** The brass chute cherries are paid out down: along the bottom of it, from the side of the cabinet to its end over the cup. */
  chute: Vec3[];
  /** The bin (bars): where it stands, for the look. */
  bin: Vec3;
}

export type ReelSymbol = "cherries" | "lemons" | "bars" | "bell";

/** A jukebox. Its bass thumps out of floor speakers and pushes balls away. */
export interface JukeboxPiece {
  kind: "jukebox";
  at: Vec3;
  /** Cabinet footprint (width, depth) and height. */
  size: Vec3;
  rotation?: number;
  /** How far the thump reaches. */
  reach: number;
  /** Seconds between thumps. */
  beat: number;
  /** Speed (units/s) a ball right by the speakers is pushed outwards with. */
  strength: number;
}

/** Nine skittles on their spots. They're knocked over, and set up again between shots. */
export interface SkittlesPiece {
  kind: "skittles";
  spots: Vec3[];
  radius: number;
  height: number;
}

/**
 * The regular's skittle ball: every `period` seconds it comes thundering down
 * the alley from `from` to `to`, and knocks any ball in its way back towards
 * the tee. The rest of the time it's out of sight (being fetched back).
 */
export interface SkittleBowlPiece {
  kind: "skittlebowl";
  from: Vec3;
  to: Vec3;
  radius: number;
  period: number;
  /** Seconds it takes to roll from `from` to `to`. */
  roll: number;
  phase?: number;
  /** Speed a ball it hits is knocked back at. */
  knock: number;
}

/** Pub furniture and characters (no collision unless the hole adds walls for it). */
export interface PubPropPiece {
  kind: "pubprop";
  item:
    | "dartcabinet"
    | "chalkboard"
    | "oche"
    | "dartsplayer"
    | "tankards"
    | "quizmachine"
    | "poster"
    | "coatpile"
    | "coatstand"
    | "bin"
    | "skittlebench"
    | "stickerup"
    | "hatch"
    | "pintglass"
    | "stool"
    | "table"
    | "speaker"
    | "lamp"
    | "bowlreturn"
    | "dartlying"
    | "panelwall";
  at: Vec3;
  rotation?: number;
  scale?: number;
  /** Writing on a chalkboard / poster, or a shirt colour for a player. */
  text?: string;
  colour?: string;
}

export type CornerPiece = DartboardPiece | WireLipPiece | DartThrowPiece | FruitMachinePiece | JukeboxPiece | SkittlesPiece | SkittleBowlPiece | PubPropPiece;
