import { interactionGroups } from "@react-three/rapier";

// Collision groups.
// 0 = surfaces you roll on (floors, ramps, planks, the desert, the cup),
// 1 = walls & obstacles, 2 = balls. A Ghost ball skips group 1.
// Anything left on the default groups (e.g. a ride-on cart) counts as an obstacle.
export const SURFACE_GROUPS = interactionGroups(0);
export const OBSTACLE_GROUPS = interactionGroups(1);
export const BALL_GROUPS = interactionGroups(2);
export const GHOST_BALL_GROUPS = interactionGroups(2, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
/** Ball shadows look straight down for floors and obstacles (never another ball). */
export const SHADOW_RAY_GROUPS = interactionGroups(2, [0, 1]);

/**
 * Loose things the ball knocks about (skittles): obstacles, but the physics
 * engine's own bounce off them stands (they're light and give way), rather
 * than the ball rules' firm wall bounce.
 */
export const LOOSE_GROUPS = interactionGroups(4);
const LOOSE_MEMBER = 1 << 4;

/** Membership bits (the top 16 bits of a collider's groups). */
const SURFACE_MEMBER = 1 << 0;
const BALL_MEMBER = 1 << 2;

/** Is this collider something a ball should bounce off (a wall, post, door, cart...), not a floor or another ball? */
export function isObstacleCollider(c: { collisionGroups(): number; isSensor(): boolean }) {
  if (c.isSensor()) return false;
  const member = c.collisionGroups() >>> 16;
  return member !== SURFACE_MEMBER && member !== BALL_MEMBER;
}

/** The bits of a Rapier world an obstacle probe needs. */
interface ProbeWorld {
  projectPoint(
    point: { x: number; y: number; z: number },
    solid: boolean,
    filterFlags?: number,
    filterGroups?: number,
    filterExcludeCollider?: never,
    filterExcludeRigidBody?: never,
    filterPredicate?: never,
  ): {
    point: { x: number; y: number; z: number };
    collider?: {
      collisionGroups(): number;
      parent(): { applyImpulseAtPoint(i: { x: number; y: number; z: number }, p: { x: number; y: number; z: number }, wake: boolean): void } | null;
    };
  } | null;
}

/**
 * Is a wall, post, door or cart touching a ball of radius r at p? Returns the
 * face's normal on the ground plane (towards the ball), {0, 0} if the ball's
 * centre is inside it, or null if nothing is touching.
 */
export function obstacleNormal(world: ProbeWorld, p: { x: number; y: number; z: number }, r: number, own?: unknown) {
  const hit = world.projectPoint(p, true, undefined, undefined, undefined, own as never, isObstacleCollider as never);
  if (!hit) return null;
  const dx = p.x - hit.point.x;
  const dy = p.y - hit.point.y;
  const dz = p.z - hit.point.z;
  if (Math.hypot(dx, dy, dz) > r + 0.05) return null;
  const h = Math.hypot(dx, dz);
  const loose = !!hit.collider && (hit.collider.collisionGroups() >>> 16) === LOOSE_MEMBER;
  const n = h > 1e-4 ? { x: dx / h, z: dz / h } : { x: 0, z: 0 };
  if (!loose) return n;
  // Something loose: let the rules bowl it over (a shove high up, the way the ball was going).
  const body = hit.collider!.parent();
  const pt = hit.point;
  const bowl = (ix: number, iz: number, lift: number) => body?.applyImpulseAtPoint({ x: ix, y: 0, z: iz }, { x: pt.x, y: pt.y + lift, z: pt.z }, true);
  return { ...n, loose, bowl };
}

/** The bits of a Rapier world a look ahead needs. */
interface RayWorld {
  castRayAndGetNormal(
    ray: never,
    maxToi: number,
    solid: boolean,
    filterFlags?: number,
    filterGroups?: number,
    filterExcludeCollider?: never,
    filterExcludeRigidBody?: never,
    filterPredicate?: never,
  ): { timeOfImpact: number; normal: { x: number; y: number; z: number } } | null;
}

const isFirmObstacle = (c: { collisionGroups(): number; isSensor(): boolean }) => isObstacleCollider(c) && c.collisionGroups() >>> 16 !== LOOSE_MEMBER;

/** The first wall, post, door or cart on the way from p along the unit vector dir, within reach (nothing loose). */
export function obstacleAhead(world: RayWorld, p: { x: number; y: number; z: number }, dir: { x: number; y: number; z: number }, reach: number, own?: unknown) {
  const hit = world.castRayAndGetNormal({ origin: p, dir } as never, reach, true, undefined, undefined, undefined, own as never, isFirmObstacle as never);
  return hit && { d: hit.timeOfImpact, n: hit.normal };
}
