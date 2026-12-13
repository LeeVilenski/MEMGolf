import type { RapierRigidBody } from "@react-three/rapier";

/**
 * Mutable handles shared between the ball, the aim controls and the camera.
 * Kept outside React state because they change every frame.
 */
export const gameRefs: {
  ball: RapierRigidBody | null;
  /** Fire the ball: direction is a unit vector on the ground plane (x, z). */
  shoot: ((dirX: number, dirZ: number, power: number) => void) | null;
  /** Ask the golfer to swing; the golfer calls `shoot` when the putter meets the ball. */
  swing: ((dirX: number, dirZ: number, power: number) => void) | null;
  /** Current aim for the arrow: direction (x, z) and power 0..1. */
  aim: { x: number; z: number; power: number } | null;
  /** Ball position in page pixels (used by tests / tutorials). */
  ballScreen: (() => { x: number; y: number } | null) | null;
  /** Ride-on minecarts report whether they're holding the ball (it isn't "at rest" then). */
  cartHolding: Map<number, boolean>;
} = {
  cartHolding: new Map(),
  ballScreen: null,
  ball: null,
  shoot: null,
  swing: null,
  aim: null,
};

export function ballInAnyCart() {
  for (const v of gameRefs.cartHolding.values()) if (v) return true;
  return false;
}
