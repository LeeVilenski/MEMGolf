// The Wild West's own ball rules, shared by the real game and the CPU's practice putts.
import type { HoleDef, KickHorsePiece, MoverPiece, PostPiece } from "../holes/types";
import type { LockupPiece, OneWayPiece } from "../holes/westTypes";
import type { CannonPiece } from "../holes/types";

/** How far along its run (0..1) something shuttling to and fro is at time t, and which way it's going. */
export function shuttle(p: Pick<MoverPiece, "period" | "phase" | "dwell">, t: number) {
  const u = ((t / p.period + (p.phase ?? 0)) % 1 + 1) % 1;
  const forward = u < 0.5;
  let v = forward ? u * 2 : 2 - u * 2;
  if (p.dwell) {
    // Half the wait before setting off, half after arriving.
    const w = Math.min(0.45, p.dwell / p.period);
    v = Math.min(1, Math.max(0, (v - w) / (1 - 2 * w)));
  }
  return { k: 0.5 - 0.5 * Math.cos(v * Math.PI), forward };
}

/** Into the spines at least this hard and the ball's stuck on them. */
export const SPIKE_SPEED = 3.2;
/** The most power you can putt with off a cactus's spines. */
export const SPIKED_CAP = 0.5;

/** The cactus (one with spines worth the name) this ball is up against. */
export function spinesAt(hole: HoleDef, x: number, y: number, z: number, r: number): PostPiece | null {
  for (const p of hole.pieces)
    if (p.kind === "post" && p.spines && Math.hypot(x - p.at[0], z - p.at[2]) < p.radius + r + 0.08 && y < p.at[1] + p.height) return p;
  return null;
}

/** In a cell with the door shut on it: the cell a ball that stops at (x, z) is let out of. */
export function lockedIn(hole: HoleDef, x: number, y: number, z: number): LockupPiece | null {
  for (const p of hole.pieces) {
    if (p.kind !== "lockup") continue;
    if (p.round && Math.hypot(x - (p.from[0] + p.to[0]) / 2, z - (p.from[1] + p.to[1]) / 2) > p.round) continue;
    if (x > Math.min(p.from[0], p.to[0]) && x < Math.max(p.from[0], p.to[0]) && z > Math.min(p.from[1], p.to[1]) && z < Math.max(p.from[1], p.to[1]) && Math.abs(y - p.y) < 0.4) return p;
  }
  return null;
}

/** Rolling back onto a one-way flap? */
export function flapStops(p: OneWayPiece, pos: { x: number; y: number; z: number }, v: { x: number; z: number }) {
  const l = Math.hypot(p.dir[0], p.dir[1]) || 1;
  const [dx, dz] = [p.dir[0] / l, p.dir[1] / l];
  const [rx, rz] = [pos.x - p.at[0], pos.z - p.at[2]];
  const along = rx * dx + rz * dz;
  const side = Math.abs(-rx * dz + rz * dx);
  return v.x * dx + v.z * dz < -0.05 && along > -0.02 && along < 0.2 && side < p.width / 2 + 0.1 && Math.abs(pos.y - p.at[1]) < 0.4;
}

/** What a kicking horse makes of a ball arriving at its hooves at this speed. */
export const horseSays = (p: KickHorsePiece, speed: number) => (speed < (p.temper ?? 0) ? "swish" : "kick");

/** Seconds from time t till the giant gun's fuse burns down (long enough to load it). */
export function fuseLeft(p: CannonPiece, t: number, load: number) {
  if (!p.fuse) return load;
  let s = p.fuse - (((t % p.fuse) + p.fuse) % p.fuse);
  while (s < load) s += p.fuse;
  return s;
}
