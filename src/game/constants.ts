// Tuning knobs for the putting feel. Keep them all here so they're easy to tweak.

export const BALL_RADIUS = 0.09;
export const GRAVITY = -22;
export const PHYSICS_STEP = 1 / 120;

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
export const CUP_RADIUS = 0.175;
export const CUP_DEPTH = 0.3;

/**
 * Cup "suck": near the hole the ball is slowed and nudged towards the centre,
 * so slightly-too-firm putts can still drop. Scaled by the player's cup-pull
 * multiplier (1 = normal; power-ups like a Magnet can raise it).
 */
export const CUP_PULL_RADIUS = CUP_RADIUS * 2.2;
export const CUP_PULL_DRAG = 14; // per second, at the centre
export const CUP_PULL_ACCEL = 2.5; // units/s², at the centre

/** Below this height the ball has fallen off the course. */
export const OUT_OF_BOUNDS_Y = -0.6;

/** Fraction of the shorter screen side you drag for 100% power. */
export const DRAG_FOR_FULL_POWER = 0.38;
/** Start aiming if the touch lands within this many pixels of the ball. */
export const GRAB_RADIUS_PX = 70;

export const DESERT_Y = -1.2;
