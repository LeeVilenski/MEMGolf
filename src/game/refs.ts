import type { RapierRigidBody } from "@react-three/rapier";
import type { RuleState } from "./ballRules";
import { BALL_RADIUS } from "./constants";

/** Per-ball runtime bookkeeping (changes every physics step, so kept out of React state). */
export interface BallRuntime extends RuleState {
  body: RapierRigidBody | null;
  /** Moving (after a putt, or knocked by another ball). */
  moving: boolean;
  restTimer: number;
  rollTime: number;
  /** Current collider radius (Ballgrow makes it bigger). */
  radius: number;
}

/** A moving obstacle that the CPU's practice simulations can replay. */
export interface KinematicTrack {
  /** The obstacle's own clock right now. */
  now: () => number;
  /** Where it will be at its own time `t` (translation and/or rotation). */
  pose: (t: number) => { p?: { x: number; y: number; z: number }; q?: { x: number; y: number; z: number; w: number } };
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
} = {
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
    r = { body: null, moving: false, restTimer: 0, rollTime: 0, stuckInWater: 0, air: 0, padCooldown: 0, radius: BALL_RADIUS };
    gameRefs.balls.set(player, r);
  }
  return r;
}
