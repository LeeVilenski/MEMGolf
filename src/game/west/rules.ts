// The Wild West's own ball rules, shared by the real game and the CPU's practice putts.
import type { HoleDef, KickHorsePiece, MoverPiece, PostPiece } from "../holes/types";
import type { OneWayPiece, PhantomPiece } from "../holes/westTypes";
import type { CannonPiece, TunnelPiece } from "../holes/types";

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

/** In a cell with the door shut on it: where a ball that stops at (x, z) is let out. */
export function letOut(hole: HoleDef, x: number, y: number, z: number): [number, number, number] | null {
  for (const p of hole.pieces) {
    if (p.kind !== "lockup") continue;
    if (x > Math.min(p.from[0], p.to[0]) && x < Math.max(p.from[0], p.to[0]) && z > Math.min(p.from[1], p.to[1]) && z < Math.max(p.from[1], p.to[1]) && Math.abs(y - p.y) < 0.4) return p.out;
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
export const horseSays = (p: KickHorsePiece, speed: number) => (!p.temper ? "kick" : speed < p.temper[0] ? "swish" : speed > p.temper[1] ? "kickOver" : "kick");

/** Fired straight at the cup, or wide (it dawdled into the breech, or took a bullet on the way)? */
export const cannonSays = (p: CannonPiece, speed: number, nicked: boolean) => (p.wide && (nicked || speed < (p.clean ?? 0)) ? "cannonWide" : "cannon");

/** Seconds from time t till the giant gun's fuse burns down (long enough to load it). */
export function fuseLeft(p: CannonPiece, t: number, load: number) {
  if (!p.fuse) return load;
  let s = p.fuse - (((t % p.fuse) + p.fuse) % p.fuse);
  while (s < load) s += p.fuse;
  return s;
}

/** Where the way into a shaft is at time t (one that wanders). */
export function shaftAt(p: TunnelPiece, t: number): [number, number, number] {
  if (!p.drift) return p.entrance;
  const l = Math.hypot(p.entranceDir[0], p.entranceDir[1]) || 1;
  const k = Math.sin((t / p.drift.period) * Math.PI * 2) * p.drift.by;
  return [p.entrance[0] - (p.entranceDir[1] / l) * k, p.entrance[1], p.entrance[2] + (p.entranceDir[0] / l) * k];
}

/** How solid a phantom wall is at time t: 1 there, 0 gone (it fades between). */
export function phantomAt(p: PhantomPiece, t: number) {
  const s = (((t / p.period + (p.phase ?? 0)) % 1) + 1) % 1 * p.period;
  const fade = 0.35;
  if (s > p.gone) return 1;
  return Math.max(0, 1 - Math.min(s, p.gone - s) / fade);
}
