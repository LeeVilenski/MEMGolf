// Pieces only Mulligan's Island has. What they do to a ball is in island/rules.ts,
// when they do it in island/clock.ts, and what they look like in island/Pieces.tsx.
import type { LieOfLand, Vec2, Vec3 } from "./types";

/** Waves running up a strip of sloping wet sand. The water really moves: it pushes a rolling ball in and along, then sucks it out. */
export interface WavePiece {
  kind: "wave";
  /** The wet sand: x1, z1, x2, z2. The sea's along the z2 side. */
  wet: [number, number, number, number];
  /** What keeps the water out (x1, z1, x2, z2), and where it curls in to once it's past. */
  lee: [number, number, number, number];
  cove: Vec2;
  /** What the buoy's wave washes over (x1, z1, x2, z2). */
  soak: [number, number, number, number];
  /** Where balls dragged off by it are left. */
  drag: Vec2;
  /** The slopes of the beach it runs up (put there by contours.ts). */
  land?: LieOfLand;
}

/** A beached buoy: hit it and a big wave comes in at once, for everyone else's ball. */
export interface BuoyPiece {
  kind: "buoy";
  at: Vec3;
  radius: number;
}

/** Three hermit crabs in the same shell. One's sitting on a pipe to the cup. */
export interface ShellsPiece {
  kind: "shells";
  at: Vec3;
  /** Distance between shells (they sit in a row along x), and how big they are. */
  gap: number;
  radius: number;
  /** Seconds a round takes: a look under the right one, the shuffle, then time to putt. */
  period: number;
  show: number;
  shuffle: number;
  /** How many moves there are in the shuffle. */
  moves: number;
  /** The fastest a ball can come up (from the front) without making a crab jump. */
  gentle: number;
  /** The way back to the tee, for a crab with your ball. */
  back: Vec2[];
}

/** Water. A fast ball skips over it like a stone; a slow one sinks. */
export interface LagoonPiece {
  kind: "lagoon";
  outline: Vec2[];
}

/** A surfboard stuck in the sand: a ball that's skimmed in off the water is flung off it into the cup. */
export interface SurfboardPiece {
  kind: "surfboard";
  at: Vec3;
  /** The way it faces (x, z; length 1). */
  facing: Vec2;
  width: number;
  /** How many skips a ball needs, and the fastest it'll stop. */
  skips: number;
  maxSpeed: number;
  /** Where one that's too fast ends up. */
  bay: Vec3;
}

export type IslandBankLook = "driftwood" | "castle" | "reef" | "nest" | "nets" | "ferns" | "carved" | "lava";
export type Landmark = "skull" | "palm" | "anchor" | "cannon" | "ribs" | "totem" | "keg";

/** Something to look at (anything solid about it is a hidden wall or post next to it). */
export interface IslandPropPiece {
  kind: "isleprop";
  item: "bank" | "boat" | "castle" | "palm" | "rocks" | "flatrock" | "pipe" | "starfish" | "jetty" | "treehouse" | "landmark" | "chest" | "ferns" | "mossylog" | "bamboo" | "fallenlog";
  at: Vec3;
  rotation?: number;
  scale?: number;
  /** A bank's: how far back along each wall it cuts, and what's on it. */
  size?: number;
  look?: IslandBankLook;
  /** Which landmark. */
  mark?: Landmark;
  /** Points it's laid out along (a jetty's legs). */
  points?: Vec2[];
}

/** An open fish crate on the end of a plank, and the pelican who dives into it. */
export interface PelicanPiece {
  kind: "pelican";
  /** The middle of the crate's floor, its size, and how high its sides are. */
  crate: Vec3;
  size: number;
  depth: number;
  /** Where she sits between dives. */
  perch: Vec3;
}

/** A loose board lying along the deck: land on one end and a ball on the other goes flying. */
export interface LooseBoardPiece {
  kind: "looseboard";
  /** Its two ends. */
  from: Vec3;
  to: Vec3;
  /** Where a ball that's flipped comes down. */
  land: Vec3;
}

/** A treasure map, and what it shows: landmarks joined up in pairs. The treasure's where the two lines cross. */
export interface TreasurePiece {
  kind: "treasure";
  map: Vec3;
  rotation: number;
  marks: { mark: Landmark; at: Vec2 }[];
  /** The possible spots: each is two pairs of landmarks (indices into marks). */
  lines: [[number, number], [number, number]][];
  /** How close to the crossing a ball has to stop. */
  radius: number;
  /** The diggings (x1, z1, x2, z2), for the map and for digging in. */
  field: [number, number, number, number];
  /** Where the cave comes out. */
  mouth: Vec3;
}

/** The deck of a ship rolling at anchor: it leans to one side and then the other (along z), and balls run downhill. */
export interface ShipDeckPiece {
  kind: "shipdeck";
  /** The deck (x1, z1, x2, z2) and how high it is. */
  deck: [number, number, number, number];
  y: number;
  /** The open hold (x1, z1, x2, z2), and the bell. */
  hold: [number, number, number, number];
  bell: Vec3;
  /** Stacks of cargo: x, z1, z2. */
  cargo: [number, number, number][];
}

/** Knock the leaning palm hard and a coconut falls on one end of the see-saw. Whatever's on the other end goes up. */
export interface SeesawPiece {
  kind: "seesaw";
  palm: Vec3;
  /** The see-saw's low end, and the end the coconut lands on. */
  low: Vec3;
  high: Vec3;
  /** Hit it at least this hard; the coconut lands this long after. */
  min: number;
  fall: number;
}

/** A banana tree. Knock it and a monkey fetches the nearest other ball back a bend. */
export interface BananaPiece {
  kind: "bananas";
  at: Vec3;
  radius: number;
  /** The way round, bend by bend, for a monkey with a ball. */
  bends: Vec3[];
}

/** A python, asleep. He yawns now and then. */
export interface PythonPiece {
  kind: "python";
  /** His mouth, how wide it is, and the length of him (x, z) to the end that's by the cup. */
  mouth: Vec3;
  width: number;
  /** Any faster than this and it's back out of his mouth before he can shut it. */
  gentle: number;
  body: Vec2[];
  /** Bamboo that rattles if it's touched. */
  bamboo: Vec2[];
  /** Across the path, once he's been woken (x, z1, z2). */
  across: [number, number, number];
}

/** A shallow river running east: quick in the middle, easier along the far bank, with a calm pool that turns towards the cup. */
export interface RiverPiece {
  kind: "river";
  /** x1, z1, x2, z2: z2's the near bank, z1's the far one. */
  water: [number, number, number, number];
  pool: { at: Vec2; radius: number };
  /** Where the crocodile's mouth is (x). */
  croc: number;
  /** Where he lies if he's been called for his dinner (x). */
  across: number;
  bucket: Vec3;
}

/** A floor of loose tiles. Only the ones with this round's sign on them hold a ball; the rest fall away. */
export interface TilesPiece {
  kind: "tiles";
  /** Its north-west corner, how many there are each way, and how big they are. */
  at: Vec2;
  n: number;
  size: number;
  /** What's on each, row by row: 0 sun, 1 moon, 2 star; 4 sun and star, 5 moon and star, 6 sun and moon; 3 is solid stone. */
  marks: number[];
  /** The door they lead to: x, z, and half its width. */
  door: [number, number, number];
  mural: Vec3;
  /** The face of the leaning stone (with a star on it) that the star's way comes off. */
  lean: [Vec2, Vec2];
  /** The stone face that spits a ball out. */
  face: Vec3;
}

/** A plate in part of the floor that lets go a boulder and opens a door for a moment (for a first putt; after that it stays shut). */
export interface BoulderPiece {
  kind: "boulder";
  plate: Vec3;
  /** How much of the way across the hall it is. */
  across: number;
  radius: number;
  /** The hall (x1, z1, x2, z2), the door across the west end of it (x), and where the boulder waits (x). */
  hall: [number, number, number, number];
  door: number;
  from: number;
  /** Seconds after the plate that the door's too low for a ball. */
  shut: number;
  /** Where the boulder leaves whatever it's hit. */
  corner: Vec3;
}

/** A sluice wheel: hit its paddle hard and the river comes down the channel. */
export interface SluicePiece {
  kind: "sluice";
  paddle: { from: Vec2; to: Vec2 };
  min: number;
  channel: Vec3[];
  width: number;
  /** What it floods (x1, z1, x2, z2), and where that leaves a ball. */
  floods: [number, number, number, number];
  leaves: Vec3;
}

/** Blowholes that go off one after another. Each throws a ball to the next, and the last to the cup. */
export interface BlowholesPiece {
  kind: "blowholes";
  at: Vec3[];
  radius: number;
  /** Any faster than this and a ball's over it before it's thrown up. */
  gentle: number;
}

/** The wind off the sea: it blows a rolling ball off the ledges, and carries one that's in the air along `way`. */
export interface TradeWindPiece {
  kind: "tradewind";
  way: Vec3[];
  /** The ring of wind a ball has to jump through. */
  ring: Vec3;
  ringRadius: number;
  /** Ledges it blows along (x1, z1, x2, z2). */
  ledges: [number, number, number, number][];
  vane: Vec3;
  sock: Vec3;
}

/** Jellyfish: one bounces a charged ball on to the next, and the last to the cup. The first drifts to and fro. */
export interface JelliesPiece {
  kind: "jellies";
  at: Vec3[];
  radius: number;
  drift: number;
  /** Seconds it takes to drift in to the ledge and out again. */
  period: number;
  /** The fastest a ball can land on the first and be caught: any harder and it goes straight through. */
  max: number;
  pool: [number, number, number, number];
}

/** A log tied up on end by two ropes. Burn both and it comes down across the gorge, and scoops up what's coming. */
export interface LogBridgePiece {
  kind: "logbridge";
  stakes: Vec3[];
  /** The open end of the hollow branch near its top, once it's down (you go in heading east), and the way through the log. */
  mouth: Vec3;
  way: Vec3[];
  /** The rope bridge: its two ends, how wide it is, and its posts. */
  rope: { from: Vec3; to: Vec3; width: number };
}

/** Standing stones in a row across the lava: tip the first and they go down one after another, and make a road. */
export interface DominoesPiece {
  kind: "dominoes";
  /** The line they make. */
  way: Vec3[];
  count: number;
  /** How hard the first has to be hit. */
  min: number;
  /** Lava (x1, z1, x2, z2). */
  lava: [number, number, number, number];
  /** Crust that only holds a ball that keeps moving. */
  crust: [number, number, number, number];
  /** Three spare stones by the path, and where they lie once they've been knocked over (x1, x2, z). */
  spare: Vec3;
  across: [number, number, number];
}

/** The crater: a ball goes round and round in it, and out of the top if it's still going when the mountain blows. */
export interface CraterPiece {
  kind: "crater";
  at: Vec3;
  radius: number;
  throat: number;
  /** Roll over one of these and it throws a bomb. */
  vents: Vec3[];
}

/** What's round a hole that's only there for that hole. */
export interface IslandSetPiece {
  kind: "isleset";
  set: "court" | "halls" | "falls" | "caves" | "cliffs" | "grotto" | "gorge" | "lake" | "crater";
  at: Vec3;
}

export type LatePiece = TilesPiece | BoulderPiece | SluicePiece | BlowholesPiece | TradeWindPiece | JelliesPiece | LogBridgePiece | DominoesPiece | CraterPiece | IslandSetPiece;
export type IslandPiece = WavePiece | BuoyPiece | ShellsPiece | LagoonPiece | SurfboardPiece | IslandPropPiece | PelicanPiece | LooseBoardPiece | TreasurePiece | ShipDeckPiece | SeesawPiece | BananaPiece | PythonPiece | RiverPiece | LatePiece;
