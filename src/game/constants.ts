// Tuning knobs for the putting feel. Keep them all here so they're easy to tweak.

export const BALL_RADIUS = 0.18;
export const GRAVITY = -22;
export const PHYSICS_STEP = 1 / 120;

/** Ball speed (units/s) at 100% power. */
export const MAX_SHOT_SPEED = 17;

/** Exponential slow-down (like air + felt drag). */
export const BALL_LINEAR_DAMPING = 0.35;
/** Constant rolling resistance in units/s². Makes the ball stop cleanly. */
export const ROLLING_RESISTANCE = 1.6;

/** Below this speed for REST_TIME seconds, the ball is considered stopped. */
export const REST_SPEED = 0.12;
export const REST_TIME = 0.25;

/** The ball drops in if it's this close to the cup centre... */
export const CUP_RADIUS = 0.3;
/** ...and moving slower than this (faster = lips out / skips over). */
export const CUP_CAPTURE_SPEED = 4;

/** Below this height the ball has fallen off the course. */
export const OUT_OF_BOUNDS_Y = -0.6;

/** Fraction of the shorter screen side you drag for 100% power. */
export const DRAG_FOR_FULL_POWER = 0.38;
/** Start aiming if the touch lands within this many pixels of the ball. */
export const GRAB_RADIUS_PX = 70;

export const DESERT_Y = -1.2;
