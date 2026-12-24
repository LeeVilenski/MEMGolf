// The real ball's ride along the yard of ale: you watch it rattle the length
// of the pub inside the glass, then it either leaves the bulb or, short of
// pace, rolls all the way back out of the funnel.
import type { RapierRigidBody } from "@react-three/rapier";
import type { HoleDef } from "../holes/types";
import type { TubePiece } from "../holes/pubTypes";
import type { BallRuntime } from "../refs";
import { tubeExit, tubeLength, tubePoint, tubeRideSpeed } from "./yard";

/** How far along the glass (0..1) a ball without the pace for it climbs. */
const TOO_SLOW_GETS = 0.14;

/** Start a ride (the ball has just dropped into the funnel). */
export function enterTube(b: RapierRigidBody, rt: BallRuntime) {
  const v = b.linvel();
  rt.tube = { s: 0, speed: Math.hypot(v.x, v.z), back: false };
}

/**
 * One physics step of the ride. Returns "out" when the ball leaves the bulb
 * (it's a normal rolling ball again), "back" when it has rolled back out of
 * the funnel (likewise), or null while it's still in the glass.
 */
export function rideTube(b: RapierRigidBody, rt: BallRuntime, hole: HoleDef, radius: number, dt: number): "out" | "back" | null {
  const t = rt.tube!;
  const p = hole.pieces.find((q): q is TubePiece => q.kind === "tube");
  if (!p) {
    rt.tube = undefined;
    return "out";
  }
  const len = tubeLength(p);
  const outcome = tubeExit(p, t.speed, radius);
  const ride = tubeRideSpeed(t.speed);
  const prev = tubePoint(p, t.s);
  /** Out of one end or the other: a normal rolling ball again. */
  const leave = () => {
    rt.tube = undefined;
    b.setTranslation(outcome.pos, true);
    b.setLinvel(outcome.vel, true);
    b.setAngvel({ x: outcome.vel.z / radius, y: 0, z: -outcome.vel.x / radius }, true);
    return outcome.back ? "back" : "out";
  };
  if (!t.back) {
    // One that hasn't the pace slows on the first climb, and stops before the top of it.
    const top = len * TOO_SLOW_GETS;
    const k = outcome.back ? Math.max(0.25, 1 - t.s / top) : 1;
    t.s += ride * k * dt;
    if (outcome.back && t.s >= top) t.back = true;
    else if (t.s >= len) return leave();
  } else {
    // Rolling back down the glass, picking up speed.
    t.s -= Math.max(2.5, ride * 0.7) * dt;
    if (t.s <= 0) return leave();
  }
  const q = tubePoint(p, t.s);
  b.setTranslation({ x: q.x, y: q.y + radius, z: q.z }, true);
  b.setLinvel({ x: (q.x - prev.x) / dt, y: (q.y - prev.y) / dt, z: (q.z - prev.z) / dt }, true);
  return null;
}
