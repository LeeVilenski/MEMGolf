// Data format for a hole. Every hole in every course is described with these
// pieces, so new holes are data rather than code.
//
// Coordinates: x = east, y = up, z = south (towards the player at the tee).
// One unit is roughly one "minigolf foot"; the ball has radius BALL_RADIUS.

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type Theme = "wild-west" | "pub" | "space-station";

/** Flat playing surface. `center.y` is the height of the top surface. */
export interface FloorPiece {
  kind: "floor";
  center: Vec3;
  size: Vec2; // [width (x), depth (z)]
  color?: string;
  /**
   * Top surface look. Default chequered felt. "dirt" is bare, packed earth
   * (a graveyard's paths): it rolls a little slower than felt.
   */
  surface?: "felt" | "water" | "boards" | "dirt";
  /**
   * Optional outline (x, z points, either winding) for non-rectangular floors.
   * `center`/`size` should still give its bounding box.
   */
  shape?: Vec2[];
  /** Set when `shape` is just the rectangle with chamfered corners cut off (see squareCorners). */
  squared?: boolean;
}

/**
 * A strip of surface between two points (top surface goes from `from` to `to`).
 * Use for ramps, bridges and the narrow risky shortcut planks.
 */
export interface StripPiece {
  kind: "strip";
  from: Vec3;
  to: Vec3;
  width: number;
  style?: "felt" | "plank" | "rail";
  /** Sideways tilt in radians (positive = right-hand edge, looking from→to, is higher). */
  bank?: number;
  /** A kicker: the ball is allowed to take off from its far end. */
  launch?: boolean;
  /**
   * Length (along the strip) kept level at each end before a sloped strip
   * starts to climb, so its ends can tuck flush onto the floors it joins.
   */
  flat?: number;
}

/**
 * A curved strip: a smooth ribbon through `points` (top-surface centre line),
 * optionally banked. Used for curving planks and chutes.
 */
export interface PathPiece {
  kind: "path";
  points: Vec3[];
  /** Width (the widest it gets, if `widths` is given). */
  width: number;
  /** Optional width at each point (eases between them), for a path that flares out. */
  widths?: number[];
  /** Tilt across the ribbon in radians (positive = right-hand edge higher). */
  bank?: number;
  /** "rock": a natural sandstone fin rising out of the ravine floor, instead of a timber walk on legs. */
  style?: "felt" | "plank" | "rock";
  /** Low lips along both edges (height above the surface). 0 / omitted = none. */
  lip?: number;
  /** A polished chute: hardly any rolling resistance, so a gentle fall keeps the ball running. */
  slick?: boolean;
  /**
   * Length kept untilted at the [start, end] of a banked path (where it lies on
   * a floor), so it meets the floor flush. Default: the bank eases in over the
   * first and last fifth of the path.
   */
  unbanked?: [number, number];
}

/** Sand bunker: an ellipse on a floor that grabs the ball. */
export interface SandPiece {
  kind: "sand";
  at: Vec3;
  /** Half-widths (x, z) of the ellipse. */
  radii: Vec2;
  rotation?: number;
  /** What it looks like: a sand bunker (default) or the Pub's glass washer run-off. */
  look?: "sand" | "glasswasher";
  /**
   * How deep the bunker is dug into the floor (a smooth bowl). Default 0.14;
   * 0 = a flat patch of sand (e.g. where the grass has worn away).
   */
  depth?: number;
}

/** Springboard: rolling over it launches the ball up (and on) in its direction of travel. */
export interface JumpPadPiece {
  kind: "jumppad";
  at: Vec3;
  /** Upward launch speed. */
  lift: number;
  /** Minimum forward speed after the launch. */
  push?: number;
  /** If set, the pad also turns the ball to roll this way (x, z). */
  dir?: Vec2;
}

/** Dust devil: a spinning whirlwind wandering between two points that swirls balls around. */
export interface DustDevilPiece {
  kind: "dustdevil";
  from: Vec3;
  to: Vec3;
  period: number;
  phase?: number;
  radius: number;
  /** Swirl speed at the edge. */
  strength: number;
}

/** Hinged door (saloon batwings, bank vault): swings open and shut on a timer. */
export interface DoorPiece {
  kind: "door";
  /** Hinge position (x, y, z). */
  hinge: Vec3;
  /** Length of the door leaf, and the direction (x, z) it points when shut. */
  length: number;
  closedDir: Vec2;
  /** Angle it swings through (radians, sign = which way). */
  swing: number;
  period: number;
  phase?: number;
  height?: number;
  style?: "batwing" | "vault" | "ranch";
}

/** Western building used as scenery or as a set piece (no collision: give it walls). */
export interface BuildingPiece {
  kind: "building";
  at: Vec3;
  size: Vec3; // width (x), height, depth (z) before rotation
  rotation?: number;
  sign?: string;
  /** Hollow set piece you play through: just facade, side walls and roof beams. */
  open?: boolean;
  colour?: string;
  /** An open building's front window, smashed out (centre x and bottom y, local to the building; width, height). */
  brokenWindow?: { x: number; y: number; w: number; h: number };
}

/** Bumper wall between two points on the ground (x, z). */
export interface WallPiece {
  kind: "wall";
  from: Vec2;
  to: Vec2;
  y?: number; // base height at `from`, default 0
  y2?: number; // base height at `to` (for walls running up a ramp), default = y
  height?: number; // default 0.45
  thickness?: number; // default 0.34
  /** Look of the wall (defaults to the hole's `wallStyle`). */
  style?: WallStyle;
  /** Collision only (something else, like an upturned table, is drawn there). */
  hidden?: boolean;
}

/** What a hole's bumper walls are made of. */
/** "spring" is a padded rubber rail that bounces the ball off harder than it came in. */
export type WallStyle = "sandstone" | "logs" | "planks" | "adobe" | "stone" | "sleepers" | "iron" | "spring";

/** Kinematic obstacle (minecart) sliding back and forth between two points. */
export interface MoverPiece {
  kind: "mover";
  from: Vec3;
  to: Vec3;
  period: number; // seconds for a full there-and-back
  phase?: number; // 0..1 offset
  size?: Vec3; // default minecart [1.1, 0.55, 0.8]
  style?: "minecart" | "tumbleweed" | "scorpion" | "snake" | "stagecoach" | "cow" | "hearse";
  /**
   * Scorpions only: a sting. A ball that touches it is flung away from the
   * cup at this speed (instead of just being batted out of its lane). A
   * stinging scorpion keeps time with the game's physics clock, so the CPU's
   * practice putts see it too.
   */
  sting?: number;
}

/**
 * A hollow minecart whose rim is level with the course. Putt the ball into it
 * and it carries the ball along the track, then tips it out onto the next
 * section at the far end.
 */
export interface RideCartPiece {
  kind: "ridecart";
  /** Pick-up end: cart top-centre (y = rim height = course height). */
  from: Vec3;
  /** Drop-off end. */
  to: Vec3;
  /** World direction (x, z) the cart tips the ball out at `to`. */
  dumpDir: Vec2;
  travel: number; // seconds one way
  wait?: number; // seconds parked at each end
}

/** Flowing water: carries the ball along `dir` while it's in the water. */
export interface CurrentPiece {
  kind: "current";
  from: Vec2; // rectangle corners (x, z)
  to: Vec2;
  /** Water surface height. */
  y: number;
  dir: Vec2;
  speed: number; // flow speed the ball is dragged towards
  /** How strongly the water grips the ball (per second). Default 1.4. */
  drag?: number;
}

/**
 * Mine shaft: a ball that rolls into the entrance pops out of the exit,
 * heading in `exitDir` at a fraction of its entry speed.
 */
export interface TunnelPiece {
  kind: "tunnel";
  entrance: Vec3;
  /** Direction the entrance faces (the way the ball rolls in), on the ground. */
  entranceDir: Vec2;
  exit: Vec3;
  exitDir: Vec2;
  speedFactor?: number; // default 0.8
  /** Roll into the exit by mistake and it takes you back out of the entrance. */
  twoWay?: boolean;
  /** The entrance is a shaft sunk straight down into the ground (flush with the ground, hidden behind whatever is in front of it), not a portal in a rock face. */
  shaft?: boolean;
}

/** Round obstacle (cactus, barrel, post). */
export interface PostPiece {
  kind: "post";
  at: Vec3;
  radius: number;
  height: number;
  style?: "cactus" | "barrel" | "post" | "bumper" | "rock" | "tombstone";
  /** Which way a tombstone faces (radians about y). */
  rotation?: number;
}

/** Rotating turnstile / wagon wheel that sweeps the floor. */
export interface SpinnerPiece {
  kind: "spinner";
  at: Vec3;
  radius: number;
  arms: number;
  speed: number; // radians per second, negative = clockwise
}

/**
 * A big six-shooter beside a gully. Every `period` seconds it fans the hammer
 * for `volley` seconds, spraying bullets across the gully along `dir`: a ball
 * caught in the line of fire is knocked up and off.
 */
export interface RevolverPiece {
  kind: "revolver";
  /** Muzzle, at ball height. */
  at: Vec3;
  /** Which way it fires (x, z). */
  dir: Vec2;
  /** How far the bullets reach across the gully. */
  reach: number;
  period: number;
  phase?: number;
  /** How long each volley lasts (seconds). */
  volley?: number;
}

/**
 * A giant gun at the end of a gully. A ball that rolls into its breech (`at`)
 * is loaded, then fired from the muzzle in a huge arc that always drops it in
 * the cup.
 */
export interface CannonPiece {
  kind: "cannon";
  /** Breech opening, on the surface the ball arrives on. */
  at: Vec3;
  /** Direction (x, z) the ball rolls in. */
  inDir: Vec2;
  /** End of the barrel. */
  muzzle: Vec3;
}

/**
 * A powder keg: touch it and it blows, lobbing the ball that set it off in a
 * high arc straight into the cup. It's gone for a few seconds afterwards.
 */
export interface KegPiece {
  kind: "keg";
  at: Vec3;
  radius: number;
}

/**
 * A gusty lane: big fans at each end take turns blowing along it, in step with
 * the tumbleweed that rolls along the same lane (same from/to/period/phase as
 * its mover). A rolling ball in the lane is pushed the way the wind blows.
 */
export interface WindPiece {
  kind: "wind";
  from: Vec3;
  to: Vec3;
  /** Width of the windy strip across the lane. */
  width: number;
  /** How far past each end of the lane the wind still reaches. */
  overhang?: number;
  period: number;
  phase?: number;
  /** Push on the ball (units/s²) at the height of a gust. */
  strength: number;
  /** Where the fans stand (one beyond each end), on the ground. A `pulse` lane has just the one, at `from`'s end. */
  fans: [Vec3] | [Vec3, Vec3];
  /**
   * A single fan that switches on and off instead of two taking turns: it
   * blows from→to for this fraction of each period, then stands idle.
   */
  pulse?: number;
}

/**
 * A bad-tempered horse. Roll the ball up behind it, into its hind hooves, and
 * it bucks and kicks the ball in a high arc that drops it straight in the cup.
 */
export interface KickHorsePiece {
  kind: "kickhorse";
  /** Where it stands (the middle of its four hooves), on the ground. */
  at: Vec3;
  /** The way its head points (x, z); the kick goes out the back. */
  facing: Vec2;
  /** Size (1 = a full-size prop horse). */
  scale?: number;
}

/** Purely decorative (no collision). */
export interface DecorPiece {
  kind: "decor";
  at: Vec3;
  item:
    | "mesa"
    | "cactus"
    | "sign"
    | "arch"
    | "water"
    | "dune"
    | "cliff"
    | "pitfloor"
    | "lantern"
    | "timber"
    | "minearch"
    | "rockwall"
    | "tombstone"
    | "cross"
    | "skull"
    | "wagon"
    | "watertower"
    | "windmill"
    | "fence"
    | "rocks"
    | "building"
    | "cow"
    | "horse"
    | "miner"
    | "outhouse"
    | "well"
    | "hay"
    | "campfire"
    | "train"
    | "anvil"
    | "wanted"
    | "hitch"
    | "chicken"
    | "boardwalk"
    | "minecartdecor"
    | "pickaxe"
    | "goldpan"
    | "crates"
    | "waterfall"
    /** A faint ghostly glow on a wall face (size = width, height). */
    | "wallglow"
    /** A wooden horse trough set flush into the ground (size = length, width), water just below the rim. */
    | "trough"
    | "pool"
    | "upturnedtable"
    | "chair"
    | "brokenchair"
    | "bottles"
    | "hat"
    | "cards"
    | "backbar";
  scale?: number;
  rotation?: number;
  text?: string;
  /** For water / cliffs / pit floor: width/depth. */
  size?: Vec2;
  /** For cliffs: height. */
  height?: number;
}

/**
 * A dog (or any critter) that chases the nearest moving ball inside its yard
 * and noses it off line, then wanders back to its spot when everything is still.
 */
export interface ChaserPiece {
  kind: "chaser";
  /** Where it waits (on the ground). */
  home: Vec3;
  /** The yard it may roam: x1, z1, x2, z2. */
  yard: [number, number, number, number];
  /** Top running speed (units/s). Default 2.2. */
  speed?: number;
  style?: "dog";
}

/**
 * A roller shutter (or any panel) that slides down to close a gap and back up
 * to open it, on the game's physics clock. A lamp glows just before it drops.
 */
export interface ShutterPiece {
  kind: "shutter";
  /** The line it closes (x, z), at base height `y`. */
  from: Vec2;
  to: Vec2;
  y: number;
  /** Height of the gap left under it when it's up. */
  open: number;
  period: number;
  /** Fraction of each period it spends shut (including the slide down and up). Default 0.4. */
  shut?: number;
  phase?: number;
  /** Where the warning lamp hangs. */
  lamp?: Vec3;
}

/**
 * A long see-through tube (the yard of ale): a ball that rolls into the funnel
 * at `points[0]` rattles along it, and must have the pace to climb out of the
 * bulb at the far end. Too slow and it rolls all the way back out of the
 * funnel; with pace to spare it shoots out of the bulb along `exitDir`.
 */
export interface TubePiece {
  kind: "tube";
  /** Centre line, from the funnel mouth to the bulb. */
  points: Vec3[];
  /** Radius of the funnel mouth (where the ball is caught). */
  mouth: number;
  /** Direction (x, z) the ball rolls in through the mouth. */
  inDir: Vec2;
  /** Direction (x, z) the ball leaves the bulb. */
  exitDir: Vec2;
  /** Speed the ball needs at the funnel to make it out of the bulb at all. */
  minSpeed: number;
  /** Exit speed out of the bulb per unit of speed beyond `minSpeed`. Default 2. */
  keep?: number;
}

/** A timed dimming of the lights (the last-orders bell): like a short fog for everyone. */
export interface DimPiece {
  kind: "dim";
  period: number;
  /** Seconds the lights stay down each time. */
  length: number;
  phase?: number;
  /** Where the bell hangs (rung just before the lights go). */
  bell?: Vec3;
}

export type Piece =
  | ChaserPiece
  | ShutterPiece
  | TubePiece
  | DimPiece
  | FloorPiece
  | StripPiece
  | WallPiece
  | PostPiece
  | SpinnerPiece
  | MoverPiece
  | RideCartPiece
  | CurrentPiece
  | TunnelPiece
  | PathPiece
  | SandPiece
  | JumpPadPiece
  | DustDevilPiece
  | DoorPiece
  | BuildingPiece
  | RevolverPiece
  | CannonPiece
  | KegPiece
  | WindPiece
  | KickHorsePiece
  | DecorPiece;

export interface HoleDef {
  id: string;
  course: Theme;
  number: number;
  name: string;
  par: number;
  tee: Vec3;
  cup: Vec3;
  pieces: Piece[];
  /** Point the camera looks towards for the first shot (defaults to the cup). */
  teeAim?: Vec3;
  /** Where the wooden "Par N" sign stands. Placed automatically up ahead of the tee, beside the fairway, if omitted. */
  parSign?: { at: Vec3; rotation?: number };
  /** Skip the automatically generated desert scenery around the hole. */
  noScenery?: boolean;
  /** Surroundings: open desert (default) or an open-pit mine. */
  setting?: "desert" | "mine";
  /** Short description of the risky hole-in-one shortcut (for the README / designers; never shown in game). */
  shortcutHint?: string;
  /** Hand-placed power-up crates (otherwise placed automatically on open felt). */
  powerups?: Vec3[];
  /** Crates that always hold this power-up (e.g. a Spring on Showdown's ledge). */
  fixedPowerups?: { at: Vec3; kind: "spring" | "bomb" | "lightning" | "magnet" | "ghost" | "freeze" | "fog" | "swap" | "shield" | "ballgrow" | "rewind" }[];
  /**
   * Ravines and canyons cut into the desert (x, z outlines). Everywhere else
   * the desert is level with the course, and a ball that rolls off the course
   * onto it is out of bounds.
   */
  pits?: Vec2[][];
  /** What the bumper walls are made of (default sandstone). */
  wallStyle?: WallStyle;
  /** What surrounds the hole (defaults by hole number). */
  scenery?: "town" | "ranch" | "mine" | "trail" | "graveyard";
}
