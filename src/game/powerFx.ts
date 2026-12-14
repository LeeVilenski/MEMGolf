// Physical side of the power-ups (moving balls about). Kept free of React so the
// store can call it directly.
import { gameRefs, runtime } from "./refs";
import { BALL_RADIUS } from "./constants";
import { LIGHTNING_RANGE, type PowerUpId } from "./powerups";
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

function wake(p: number) {
  const rt = runtime(p);
  rt.moving = true;
  rt.restTimer = 0;
  rt.rollTime = 0;
}

/** Fling every unshielded opponent ball within range directly away from mine. */
export function applyLightning(me: number, effects: Effects[]): number[] {
  const mine = body(me);
  if (!mine) return [];
  const m = mine.translation();
  const hit: number[] = [];
  for (const [p] of gameRefs.balls) {
    if (p === me || effects[p]?.shield) continue;
    const b = body(p);
    if (!b) continue;
    const t = b.translation();
    let dx = t.x - m.x;
    let dz = t.z - m.z;
    const d = Math.hypot(dx, dz);
    if (d > LIGHTNING_RANGE) continue;
    if (d < 1e-3) {
      dx = 1;
      dz = 0;
    } else {
      dx /= d;
      dz /= d;
    }
    // Closer = stronger zap.
    const speed = 7 + (1 - d / LIGHTNING_RANGE) * 6;
    b.setLinvel({ x: dx * speed, y: 2.5, z: dz * speed }, true);
    b.setAngvel({ x: (dz * speed) / BALL_RADIUS, y: 0, z: (-dx * speed) / BALL_RADIUS }, true);
    wake(p);
    hit.push(p);
  }
  return hit;
}

/** The bomb goes off on `target`: launch it, and shove anything close by. */
export function applyBomb(target: number, effects: Effects[]) {
  const tb = body(target);
  if (!tb) return;
  const c = tb.translation();
  const a = Math.random() * Math.PI * 2;
  const speed = 5 + Math.random() * 3;
  tb.setLinvel({ x: Math.cos(a) * speed, y: 7.5, z: Math.sin(a) * speed }, true);
  wake(target);
  for (const [p] of gameRefs.balls) {
    if (p === target || effects[p]?.shield) continue;
    const b = body(p);
    if (!b) continue;
    const t = b.translation();
    const dx = t.x - c.x;
    const dz = t.z - c.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.6 || d < 1e-3) continue;
    const k = (1 - d / 1.6) * 6;
    b.setLinvel({ x: (dx / d) * k, y: 2.5, z: (dz / d) * k }, true);
    wake(p);
  }
}

export function applySwap(me: number, target: number) {
  const a = body(me);
  const b = body(target);
  if (!a || !b) return;
  const pa = a.translation();
  const pb = b.translation();
  const s = useGame.getState();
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
  a.setTranslation({ x: pos[0], y: pos[1] + BALL_RADIUS + 0.02, z: pos[2] }, true);
  a.setLinvel({ x: 0, y: 0, z: 0 }, true);
  a.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

/** Spring: one hop mid-roll. */
export function springJump(me: number) {
  const b = body(me);
  if (!b) return;
  const v = b.linvel();
  b.setLinvel({ x: v.x, y: Math.max(v.y, 0) + 6.5, z: v.z }, true);
}
