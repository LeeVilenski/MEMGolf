// The pub dog that chases balls: how he runs, and what he does when he gets
// one. Kept apart from the drawing so the CPU's practice putts can run a copy
// of him from wherever he happens to be.
import { clearImpact, type RuleBody, type RuleState } from "../ballRules";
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
  /** Which way he noses the next ball (he alternates). */
  side: 1 | -1;
  /** He's had his go: seconds before he's interested again (it doesn't run down while a ball's still rolling). */
  bored: number;
  /** After a ball. */
  keen: boolean;
}

export function chaserAt(p: ChaserPiece): ChaserState {
  return { pos: { x: p.home[0], z: p.home[2] }, vel: { x: 0, z: 0 }, yaw: Math.PI, side: 1, bored: 0, keen: false };
}

/** How long he stays content after the ball he nosed has stopped (seconds). */
const CONTENT = 0.6;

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
  const near = target(piece, s, balls);
  if (!near) s.bored = Math.max(0, s.bored - dt);
  const t = s.bored > 0 ? null : near;
  s.keen = !!t;
  // (Once he's had his go he stands and watches it, then trots home.)
  const goal = t ?? (s.bored > 0 ? s.pos : { x: piece.home[0], z: piece.home[2] });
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

/** Half his width and length. */
const HALF = [0.42, 1.04];
function hasBall(s: ChaserState, p: V, r: number) {
  const dx = p.x - s.pos.x;
  const dz = p.z - s.pos.z;
  const c = Math.cos(s.yaw);
  const n = Math.sin(s.yaw);
  return s.keen && p.y < 1.1 && Math.abs(dx * c - dz * n) < HALF[0] + r + 0.02 && Math.abs(dx * n + dz * c) < HALF[1] + r + 0.02;
}

/** The most pace a ball leaves him with: enough for three units or so of lawn. */
const NOSE_SPEED = 2.4;
/** How far it might roll from there (units), to see where it would end up. */
const NOSE_ROLL = 3;

/**
 * If he's got the ball, he noses it off its line and takes most of its pace (a
 * nudge, not a wallop). One go a putt, always away from him, and never out of
 * his yard or into anything he's to `avoid`, so he can't put it in the pond or the roses. True if he did.
 *
 * (He isn't solid: a fast ball would bounce off his flank before he got a nose
 * to it, and he'd shove a slow one along in front of him.)
 */
export function noseBall(piece: ChaserPiece, s: ChaserState, b: RuleBody, st: RuleState, r: number): boolean {
  const p = b.translation();
  if (!hasBall(s, p, r)) return false;
  s.bored = CONTENT;
  s.keen = false;
  const v = b.linvel();
  const [x1, z1, x2, z2] = piece.yard;
  const before = Math.hypot(v.x, v.z);
  const speed = Math.min(NOSE_SPEED, Math.max(0.9, before * 0.5));
  const roll = NOSE_ROLL * (speed / NOSE_SPEED) ** 2;
  const away = Math.atan2(p.x - s.pos.x, p.z - s.pos.z);
  const line = before > 0.1 ? Math.atan2(v.x, v.z) : away;
  const turn = s.side * 0.52;
  s.side = s.side === 1 ? -1 : 1;
  const fits = (a: number) => {
    const x = p.x + Math.sin(a) * roll;
    const z = p.z + Math.cos(a) * roll;
    if (x < x1 || x > x2 || z < z1 || z > z2) return false;
    // (A few looks along the way it would roll, and a little beyond.)
    return !piece.avoid?.some(([ax1, az1, ax2, az2]) =>
      [0.25, 0.5, 0.75, 1, 1.15].some((k) => {
        const [qx, qz] = [p.x + (x - p.x) * k, p.z + (z - p.z) * k];
        return qx > ax1 - r && qx < ax2 + r && qz > az1 - r && qz < az2 + r;
      }),
    );
  };
  const awayFromHim = (a: number) => Math.cos(a - away) > 0.2 && fits(a);
  // To one side of its line, or the other; or back off him; or towards the middle of the yard.
  const way = [line + turn, line - turn, away + turn, away - turn, away].find(awayFromHim) ?? Array.from({ length: 16 }, (_, i) => away + (i * Math.PI) / 8).find(fits) ?? Math.atan2((x1 + x2) / 2 - p.x, (z1 + z2) / 2 - p.z);
  const vx = Math.sin(way) * speed;
  const vz = Math.cos(way) * speed;
  b.setLinvel({ x: vx, y: Math.min(0, v.y), z: vz }, true);
  // (Rolling the new way, or its old spin would speed it up again.)
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
  clearImpact(st);
  return true;
}
