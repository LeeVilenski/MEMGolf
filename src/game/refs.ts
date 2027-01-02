import type { RapierRigidBody } from "@react-three/rapier";
import type { RuleState } from "./ballRules";
import type { Piece } from "./holes/types";
import { BALL_RADIUS } from "./constants";

/** Per-ball runtime bookkeeping (changes every physics step, so kept out of React state). */
export interface BallRuntime extends RuleState {
  body: RapierRigidBody | null;
  /** Moving (after a putt, or knocked by another ball). */
  moving: boolean;
  restTimer: number;
  /** Where it stopped on sloping ground: it stays there till something moves it. */
  held?: { x: number; y: number; z: number; sloping: boolean };
  rollTime: number;
  /** Current collider radius (Ballgrow makes it bigger). */
  radius: number;
  /** Physics time it was last sent back after leaving the course (to catch a bad return spot). */
  sentBackAt: number;
  /** Hole and stroke count just after that (no shot since = it rolled off the spot it was put back on). */
  sentBackStrokes?: string;
  /** Loaded into (t < 0) or flying out of (t >= 0) a giant gun. */
  cannon?: {
    t: number;
    from: { x: number; y: number; z: number };
    breech: { x: number; y: number; z: number };
    /** Flight time and height of the arc (default: the giant gun's). */
    flight?: number;
    arc?: number;
    /** Blown up by a powder keg rather than fired from the gun. */
    keg?: boolean;
    /** Kicked by a horse. */
    kick?: boolean;
    /** Comes down here instead of in the cup, and carries on from there. */
    land?: { x: number; y: number; z: number };
    /** Rolls down something instead of flying: where it is, `t` seconds after it sets off. */
    path?: (t: number) => { x: number; y: number; z: number };
    /** Something else doing the lobbing (a fruit machine paying out): its toast and sound. */
    toast?: string;
    sound?: import("./sfx").Sfx;
  };
  /** Carried off by something in the mansion: `leg` of the script, `t` seconds into it, having set off from `from`. */
  haunt?: { script: import("./haunted/rules").HauntScript; leg: number; t: number; from: { x: number; y: number; z: number } };
  /**
   * Riding the yard of ale: `s` units along it, having gone in at `speed`, on the way back out if `back`.
   * `v`: its speed along the glass now; `into`: what that was going into the bulb. `ease`: what's left to smooth over of the step into the pipe or the bulb. `off`, `slip`: how far
   * it is off the middle of the pipe, and how fast it's moving across it.
   */
  tube?: { s: number; speed: number; back: boolean; v?: number; into?: number; ease?: import("three").Vector3; off?: import("three").Vector3; slip?: import("three").Vector3 };
  /** Being tipped out of a minecart: a short visible hop from `from` to `to`, then away at `vel`. */
  /** Rolling down a table's ball return: how far along it, and which one. */
  chute?: { d: number; piece: Extract<Piece, { kind: "chute" }> };
  pour?: { t: number; from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } };
}

/** A moving obstacle that the CPU's practice simulations can replay. */
export interface KinematicTrack {
  /** The obstacle's own clock right now. */
  now: () => number;
  /** Where it will be at its own time `t` (translation and/or rotation). */
  pose: (t: number) => { p?: { x: number; y: number; z: number }; q?: { x: number; y: number; z: number; w: number }; /** False while a ball goes through it. */ solid?: boolean };
}

/**
 * Mutable handles shared between the balls, the aim controls and the camera.
 * Kept outside React state because they change every frame.
 */
export const gameRefs: {
  /** The current player's ball. */
  ball: RapierRigidBody | null;
  /** Every player's ball, by player index. */
  balls: Map<number, BallRuntime>;
  /** Fire the current ball: direction is a unit vector on the ground plane (x, z). */
  shoot: ((dirX: number, dirZ: number, power: number) => void) | null;
  /** Ask the golfer to swing; the golfer calls `shoot` when the putter meets the ball. */
  swing: ((dirX: number, dirZ: number, power: number) => void) | null;
  /** Current aim for the arrow: direction (x, z) and power 0..1. */
  aim: { x: number; z: number; power: number } | null;
  /** Direction the player set by dragging from the ball (cleared when they turn the camera). */
  aimLock: { x: number; z: number } | null;
  /** Where the next shot goes (the lock, or wherever the camera faces). */
  aimDir: { x: number; z: number };
  /** Ball position in page pixels (used by tests / tutorials). */
  ballScreen: (() => { x: number; y: number } | null) | null;
  /** Ride-on minecarts report which ball they're holding (-1 = none). */
  cartHolding: Map<number, number>;
  /** A power-up effect is still playing out (e.g. bomb falling). */
  fxBusy: boolean;
  /** Moving obstacles by physics body handle. */
  kinematics: Map<number, KinematicTrack>;
  /** Physics time in seconds (fixed steps). */
  physTime: number;
  /** Physics time the giant gun last went off (for its flash and recoil). */
  cannonFired: number;
  /** When it goes off next (physics time), once a ball's in the breech. */
  /** The dog on the loose (Pub 16), for the CPU's practice putts to copy. */
  chaser?: import("./pub/chaser").ChaserState;
  gunLoaded: number;
  /** When the kicking horse last flicked its tail at a ball too gentle to kick. */
  horseSwished: number;
  /** Physics time the powder keg last blew (it's gone for KEG_GONE seconds). */
  kegBlown: number;
  /** Physics time a kicking horse last let fly (for its buck). */
  horseKicked: number;
  /** Cobwebs (indices into the hole's pieces) burnt away by a charged ball; they grow back next turn. And barrels bowled over, which stay down till the next hole. */
  websBurnt: Set<number>;
} = {
  websBurnt: new Set(),
  horseKicked: -100,
  horseSwished: -100,
  gunLoaded: -100,
  cannonFired: -100,
  kegBlown: -100,
  kinematics: new Map(),
  physTime: 0,
  fxBusy: false,
  ball: null,
  balls: new Map(),
  cartHolding: new Map(),
  ballScreen: null,
  shoot: null,
  swing: null,
  aim: null,
  aimLock: null,
  aimDir: { x: 0, z: -1 },
};

export function ballInCart(player: number) {
  for (const v of gameRefs.cartHolding.values()) if (v === player) return true;
  return false;
}

export function runtime(player: number): BallRuntime {
  let r = gameRefs.balls.get(player);
  if (!r) {
    r = { body: null, moving: false, restTimer: 0, rollTime: 0, stuckInWater: 0, air: 0, padCooldown: 0, pv: null, pp: null, climb: 0, inSand: false, shotCooldown: 0, radius: BALL_RADIUS, sentBackAt: -Infinity };
    gameRefs.balls.set(player, r);
  }
  return r;
}

/** One recorded moment of a shot: every ball on the course (player, x, y, z). */
export interface ReplayFrame {
  t: number;
  balls: [number, number, number, number][];
}

/**
 * The last shot, recorded for the replay, and the playback head. Kept out of
 * React state (it's written every frame).
 */
export const replayState: {
  /** Which hole it was played on. */
  hole?: string;
  /** Frames of the shot being recorded right now. */
  recording: ReplayFrame[];
  /** Frames of the last finished shot. */
  frames: ReplayFrame[];
  shooter: number;
  /** Playback time (seconds) and speed. */
  t: number;
  speed: number;
} = { recording: [], frames: [], shooter: -1, t: 0, speed: 1 };

/** Where each ball is at time t in the replay. */
export function replayPose(t: number): Map<number, { x: number; y: number; z: number }> {
  const out = new Map<number, { x: number; y: number; z: number }>();
  const f = replayState.frames;
  if (!f.length) return out;
  let i = 0;
  while (i + 1 < f.length && f[i + 1].t <= t) i++;
  const a = f[i];
  const b = f[Math.min(i + 1, f.length - 1)];
  const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  for (const [p, x, y, z] of a.balls) {
    const q = b.balls.find((e) => e[0] === p);
    // A jump of more than a couple of units between frames is a teleport (shaft, reset): don't smear it.
    if (q && Math.hypot(q[1] - x, q[2] - y, q[3] - z) < 2) out.set(p, { x: x + (q[1] - x) * k, y: y + (q[2] - y) * k, z: z + (q[3] - z) * k });
    else out.set(p, { x, y, z });
  }
  return out;
}

/** Seconds a blown-up powder keg stays gone before a fresh one is rolled in. */
export const KEG_GONE = 5;
