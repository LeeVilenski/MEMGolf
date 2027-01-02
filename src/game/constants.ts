// Tuning knobs for the putting feel. Keep them all here so they're easy to tweak.

export const BALL_RADIUS = 0.072;
export const GRAVITY = -22;
/** Gravity relative to what the launch speeds (pads, springs, zaps) were first tuned for. */
export const GRAVITY_SCALE = GRAVITY / -32;
export const PHYSICS_STEP = 1 / 120;
/** How fast the game runs in slow motion (a ball heading into the cup at speed). */
export const SLOW_MO = 0.4;

/** Ball speed (units/s) at 100% power. */
export const MAX_SHOT_SPEED = 26;
/**
 * Pull → speed curve: speed = MAX_SHOT_SPEED * power^POWER_CURVE.
 * >1 gives fine control over short putts while full pull still hits hard.
 * Roll-out on flat felt: 10% ≈ 0.3 units, 25% ≈ 3, 50% ≈ 13, 100% = wall to wall.
 */
export const POWER_CURVE = 1.5;

/** Exponential slow-down (like air + felt drag). */
export const BALL_LINEAR_DAMPING = 0.4;
/** Constant rolling resistance in units/s². Makes the ball stop cleanly. */
export const ROLLING_RESISTANCE = 0.8;

/** Below this speed for REST_TIME seconds, the ball is considered stopped. */
export const REST_SPEED = 0.12;
export const REST_TIME = 0.25;

/** The cup is a real hole in the green: too fast and the ball hops the far lip. */
export const CUP_RADIUS = 0.145;
export const CUP_DEPTH = 0.3;

/**
 * Cup "suck": near the hole the ball is slowed and nudged towards the centre,
 * so slightly-too-firm putts can still drop. Scaled by the player's cup-pull
 * multiplier (1 = normal; power-ups like a Magnet can raise it).
 */
export interface CupSuck {
  /** How far out from the middle of the cup it reaches. */
  radius: number;
  /** Braking, per second, at the centre. (More of it and pace stops mattering: anything on line drops.) */
  drag: number;
  /** Pull towards the centre, units/s², at the centre. */
  accel: number;
  /** Extra pull on a slow ball hanging over the lip, so it drops instead of stalling. */
  lip: number;
}
/** Every putt but the first: enough to tidy up a slow ball on the lip, while a firm one runs on by. */
export const CUP_SUCK: CupSuck = { radius: 0.25, drag: 6, accel: 2.5, lip: 10 };
/**
 * The first putt (and any with a Magnet on, before its multiplier): it reaches further and stops a ball far
 * harder. The shortcuts were built round it: a lot of aces come in quick, and wouldn't drop without it.
 */
export const ACE_SUCK: CupSuck = { radius: CUP_RADIUS * 2.7, drag: 15, accel: 5, lip: 14 };
/** What the cup does for the first putt on a hole that wants more care taken over it (HoleDef.catches): 1 all of ACE_SUCK, 0 no more than any other putt gets, and over 1 more again. */
export const cupCatch = (k = 1): CupSuck => {
  const part = (f: keyof CupSuck) => CUP_SUCK[f] + (ACE_SUCK[f] - CUP_SUCK[f]) * k;
  return { radius: part("radius"), drag: part("drag"), accel: part("accel"), lip: part("lip") };
};
/** Cup-pull multiplier while a Magnet is on. */
export const MAGNET_PULL = 4;
/**
 * The Magnet also reaches out across the green: within this distance of the
 * cup the ball is drawn towards it and its line bent round to face it.
 */
export const MAGNET_RADIUS = 3.2;
export const MAGNET_ACCEL = 7; // units/s² towards the cup (strongest close in)
export const MAGNET_STEER = 5; // per second: how fast sideways drift is bent away

/** Sand bunkers: extra rolling resistance (units/s²) and drag (per second). */
export const SAND_RESISTANCE = 7;
export const SAND_DRAG = 2.5;
/** A ball slower than this in sand stops dead (no creeping round the bowl). */
export const SAND_GRAB_SPEED = 0.9;

/** How much of its into-the-wall speed a ball keeps when it bounces off a wall, post or door. */
export const WALL_RESTITUTION = 0.62;
/** How much of its along-the-wall speed it keeps (a glancing ball runs on almost untouched). */
export const WALL_GLANCE_KEEP = 0.96;
/** Hitting a wall harder than this (units/s, straight on) pops the ball up a little. */
export const WALL_POP_SPEED = 9;

/** Failsafe: a ball still moving after this long (not in water or a cart) is stopped where it is. */
export const MAX_ROLL_TIME = 18;

/** Below this height the ball has fallen off the course. */
export const OUT_OF_BOUNDS_Y = -0.6;

/** Fraction of the shorter screen side you drag for 100% power. */
export const DRAG_FOR_FULL_POWER = 0.38;
/** Start aiming if the touch lands within this many pixels of the ball. */
export const GRAB_RADIUS_PX = 70;

/** Floor of ravines, canyons and pits (and the open-pit mine). */
export const DESERT_Y = -1.2;
/** How far the desert stretches (a square this wide, centred on the hole). */
export const DESERT_SIZE = 420;
/** The desert around the course: just below the felt, so the course is set into the ground. */
export const GROUND_Y = -0.07;

/** Frozen: the power meter for their next putt climbs and falls this many times faster. */
export const FREEZE_RUSH = 3;
