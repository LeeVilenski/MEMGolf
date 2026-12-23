// The pub dog that chases balls: how he runs, and what he does when he gets
// one. Kept apart from the drawing so the CPU's practice putts can run a copy
// of him from wherever he happens to be.
import type { ChaserPiece } from "../holes/pubTypes";

type V = { x: number; y: number; z: number };
export interface Chased {
  p: V;
  v: V;
}
export interface ChaserState {
  pos: { x: number; z: number };
  vel: { x: number; z: number };
  yaw: number;
  /** Seconds before he can nose a ball again. */
  cooldown: number;
  /** Which way he noses the next ball (he alternates). */
  side: 1 | -1;
  /** Times he has had the ball this chase; twice is enough for him, and he loses interest for a while (seconds). */
  noses: number;
  bored: number;
}

export function chaserAt(p: ChaserPiece): ChaserState {
  return { pos: { x: p.home[0], z: p.home[2] }, vel: { x: 0, z: 0 }, yaw: Math.PI, cooldown: 0, side: 1, noses: 0, bored: 0 };
}

/** Where he wants to be: just ahead of the nearest moving ball in his yard. */
function target(piece: ChaserPiece, s: ChaserState, balls: Chased[]) {
  const [x1, z1, x2, z2] = piece.yard;
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (const { p, v } of balls) {
    if (Math.hypot(v.x, v.z) < 0.25) continue;
    if (p.x < x1 - 1 || p.x > x2 + 1 || p.z < z1 - 1 || p.z > z2 + 1 || p.y > piece.home[1] + 0.5) continue;
    const d = Math.hypot(p.x - s.pos.x, p.z - s.pos.z);
    if (d < bestD) {
      bestD = d;
      best = { x: p.x + v.x * 0.35, z: p.z + v.z * 0.35 };
    }
  }
  return best;
}

export function stepChaser(piece: ChaserPiece, s: ChaserState, balls: Chased[], dt: number) {
  const [x1, z1, x2, z2] = piece.yard;
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.bored = Math.max(0, s.bored - dt);
  const t = s.bored > 0 ? null : target(piece, s, balls);
  if (!t && s.bored <= 0) s.noses = 0;
  const goal = t ?? { x: piece.home[0], z: piece.home[2] };
  const dx = goal.x - s.pos.x;
  const dz = goal.z - s.pos.z;
  const d = Math.hypot(dx, dz);
  const speed = t ? (piece.speed ?? 2.2) : Math.min(0.9, d * 1.5);
  const k = d > 0.05 ? speed / d : 0;
  // Turn and speed up like an animal, not a robot.
  const e = 1 - Math.exp(-dt * (t ? 3.2 : 2));
  s.vel.x += (dx * k - s.vel.x) * e;
  s.vel.z += (dz * k - s.vel.z) * e;
  s.pos.x = Math.min(x2, Math.max(x1, s.pos.x + s.vel.x * dt));
  s.pos.z = Math.min(z2, Math.max(z1, s.pos.z + s.vel.z * dt));
  if (Math.hypot(s.vel.x, s.vel.z) > 0.15) {
    const dy = Math.atan2(s.vel.x, s.vel.z) - s.yaw;
    s.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * Math.min(1, dt * 8);
  }
}

/** Half his width and length, and the gap at which he's got the ball. */
const HALF = [0.42, 1.04];
export function dogHasBall(s: ChaserState, p: V, r: number) {
  const dx = p.x - s.pos.x;
  const dz = p.z - s.pos.z;
  const c = Math.cos(s.yaw);
  const n = Math.sin(s.yaw);
  return s.cooldown <= 0 && s.bored <= 0 && p.y < 1.1 && Math.abs(dx * c - dz * n) < HALF[0] + r + 0.02 && Math.abs(dx * n + dz * c) < HALF[1] + r + 0.02;
}

/** He noses the ball off its line (a nudge sideways, not a wallop): its new velocity. */
export function noseBall(s: ChaserState, p: V, v: V): V {
  s.cooldown = 0.6;
  if (++s.noses >= 2) {
    s.noses = 0;
    s.bored = 5;
  }
  const l = Math.hypot(p.x - s.pos.x, p.z - s.pos.z) || 1;
  const turn = s.side * 0.52;
  s.side = s.side === 1 ? -1 : 1;
  const c = Math.cos(turn);
  const n = Math.sin(turn);
  return {
    x: (v.x * c - v.z * n) * 0.75 + ((p.x - s.pos.x) / l) * 0.9,
    y: Math.max(0, v.y),
    z: (v.x * n + v.z * c) * 0.75 + ((p.z - s.pos.z) / l) * 0.9,
  };
}
