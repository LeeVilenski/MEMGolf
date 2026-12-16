// Physical side of the power-ups (moving balls about). Kept free of React so the
// store can call it directly.
import { gameRefs, runtime } from "./refs";
import { BALL_RADIUS, GRAVITY_SCALE } from "./constants";
import { clearImpact } from "./ballRules";
import { BOMB_RANGE, LIGHTNING_RANGE, type PowerUpId } from "./powerups";
import type { Vec3 } from "./holes/types";
import type { Effects } from "./store";
import { useGame } from "./store";

function body(p: number) {
  const b = gameRefs.balls.get(p)?.body;
  return b && b.isEnabled() ? b : null;
}

/** Can `me` use `kind` on `target` right now? */
export function canTarget(kind: PowerUpId, me: number, target: number) {
  if (target === me) return false;
  const s = useGame.getState();
  const b = s.balls[target];
  if (!b || b.holed || b.pickedUp) return false;
  // Freeze / fog affect their next turn, so they work even before they've teed off.
  if (kind === "freeze" || kind === "fog") return true;
  return !!body(target);
}

function wake(p: number, air = 0) {
  const rt = runtime(p);
  rt.moving = true;
  rt.restTimer = 0;
  rt.rollTime = 0;
  rt.air = Math.max(rt.air, air);
  rt.cannon = undefined;
  rt.pour = undefined;
  clearImpact(rt);
}

/** Balls already zapped by the current charge (each is zapped once). */
const zapped = new Set<number>();
export function resetCharge() {
  zapped.clear();
}

/** A charged ball zaps any unshielded ball that comes within range, flinging it away. */
export function zapInRange(me: number, effects: Effects[]): number[] {
  const mine = body(me);
  if (!mine) return [];
  const m = mine.translation();
  const hit: number[] = [];
  for (const [p] of gameRefs.balls) {
    if (p === me || zapped.has(p) || effects[p]?.shield) continue;
    const b = body(p);
    if (!b) continue;
    const t = b.translation();
    let dx = t.x - m.x;
    let dz = t.z - m.z;
    const d = Math.hypot(dx, dz);
    if (d > LIGHTNING_RANGE || Math.abs(t.y - m.y) > 2) continue;
    if (d < 1e-3) {
      dx = 1;
      dz = 0;
    } else {
      dx /= d;
      dz /= d;
    }
    const speed = 12 + (1 - d / LIGHTNING_RANGE) * 8;
    b.setLinvel({ x: dx * speed, y: 4.5 * Math.sqrt(GRAVITY_SCALE), z: dz * speed }, true);
    b.setAngvel({ x: (dz * speed) / BALL_RADIUS, y: 0, z: (-dx * speed) / BALL_RADIUS }, true);
    wake(p, 1.2);
    zapped.add(p);
    hit.push(p);
  }
  return hit;
}

/** Who a bomb at `c` catches: unshielded balls on the course within range. */
export function bombVictims(me: number, c: { x: number; y: number; z: number }, effects: Effects[]): number[] {
  const hit: number[] = [];
  for (const [p] of gameRefs.balls) {
    if (p === me || effects[p]?.shield) continue;
    const b = body(p);
    if (!b) continue;
    const t = b.translation();
    if (Math.hypot(t.x - c.x, t.z - c.z) <= BOMB_RANGE && Math.abs(t.y - c.y) < 1.5) hit.push(p);
  }
  return hit;
}

/** Blown up: back to the tee. */
export function sendToTee(p: number, tee: Vec3) {
  const b = body(p);
  if (!b) return;
  b.setTranslation({ x: tee[0], y: tee[1] + BALL_RADIUS + 0.02, z: tee[2] }, true);
  b.setLinvel({ x: 0, y: 0, z: 0 }, true);
  b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  const rt = runtime(p);
  rt.moving = false;
  rt.air = 0;
  rt.cannon = undefined;
  rt.pour = undefined;
}

export function applySwap(me: number, target: number) {
  const a = body(me);
  const b = body(target);
  if (!a || !b) return;
  const pa = a.translation();
  const pb = b.translation();
  const s = useGame.getState();
  runtime(me).cannon = runtime(me).pour = undefined;
  runtime(target).cannon = runtime(target).pour = undefined;
  a.setTranslation({ x: pb.x, y: pb.y + 0.02, z: pb.z }, true);
  b.setTranslation({ x: pa.x, y: pa.y + 0.02, z: pa.z }, true);
  for (const x of [a, b]) {
    x.setLinvel({ x: 0, y: 0, z: 0 }, true);
    x.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  s.setRest(me, [pb.x, pb.y - BALL_RADIUS, pb.z]);
  s.setRest(target, [pa.x, pa.y - BALL_RADIUS, pa.z]);
}

export function applyRewind(me: number, pos: Vec3) {
  const a = body(me);
  if (!a) return;
  runtime(me).cannon = runtime(me).pour = undefined;
  a.setTranslation({ x: pos[0], y: pos[1] + BALL_RADIUS + 0.02, z: pos[2] }, true);
  a.setLinvel({ x: 0, y: 0, z: 0 }, true);
  a.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

/** Spring: one hop mid-roll. */
export function springJump(me: number) {
  const b = body(me);
  if (!b) return;
  const v = b.linvel();
  b.setLinvel({ x: v.x, y: Math.max(v.y, 0) + 9.2 * Math.sqrt(GRAVITY_SCALE), z: v.z }, true);
  wake(me, 2);
}
