// Physical side of the power-ups (moving balls about). Kept free of React so the
// store can call it directly.
import { gameRefs, runtime } from "./refs";
import { buzz } from "./sfx";
import { play, watching } from "./online/role";
import { BALL_RADIUS, GRAVITY_SCALE } from "./constants";
import { clearImpact } from "./ballRules";
import { BOMB_RANGE, LIGHTNING_RANGE, TRAIL_LIFE, type PowerUpId } from "./powerups";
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
  rt.chute = undefined;
  rt.haunt = undefined;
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
  rt.chute = undefined;
  rt.haunt = undefined;
}

export function applySwap(me: number, target: number) {
  const a = body(me);
  const b = body(target);
  if (!a || !b) return;
  const pa = a.translation();
  const pb = b.translation();
  const s = useGame.getState();
  runtime(me).cannon = runtime(me).pour = runtime(me).haunt = undefined;
  runtime(target).cannon = runtime(target).pour = runtime(target).haunt = undefined;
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
  runtime(me).cannon = runtime(me).pour = runtime(me).haunt = undefined;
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
  play("boing");
  buzz(20);
}

// ---------------------------------------------------------------- fire & glue trails

export type TrailKind = "fire" | "glue";

/** One blob of flame or glue lying on the ground. */
export interface TrailPatch {
  kind: TrailKind;
  /** Whose ball laid it (never affected by their own trail). */
  owner: number;
  x: number;
  /** Ground height under the patch. */
  y: number;
  z: number;
  /** Physics time it was laid. */
  born: number;
}

/** How far from a patch's centre it reaches (plus the ball's own radius). Glue is a thinner line. */
export const TRAIL_RADIUS: Record<TrailKind, number> = { fire: 0.13, glue: 0.075 };
/** A new patch every this many units the ball rolls (close enough that the line never breaks). */
const TRAIL_SPACING: Record<TrailKind, number> = { fire: 0.13, glue: 0.07 };
const MAX_PATCHES = 1600;
/** After a ball is blasted out of the fire, it can't be blasted again for this long. */
const FIRE_COOLDOWN = 0.8;
/** Glue drag (per second): a fast ball stops in a few hand-widths. */
const GLUE_DRAG = 14;

export const trails: TrailPatch[] = [];
/** Where each trail-laying ball last dropped a patch. */
const lastDrop = new Map<string, { x: number; y: number; z: number }>();
const fireCooldown = new Map<number, number>();
const stuckToast = new Set<number>();

export function clearTrails() {
  trails.length = 0;
  lastDrop.clear();
  fireCooldown.clear();
  stuckToast.clear();
}

/**
 * Every physics step: balls on fire / glue lay patches along the ground behind
 * them, old patches burn out, and any other ball touching a patch is blasted
 * into the air (fire) or brought to a quick halt (glue).
 */
export function stepTrails(dt: number) {
  const g = useGame.getState();
  const now = gameRefs.physTime;
  while (trails.length && now - trails[0].born > TRAIL_LIFE) trails.shift();

  // Lay new patches.
  for (const [p, rt] of gameRefs.balls) {
    const fx = g.effects[p];
    const kinds: TrailKind[] = [];
    if (fx?.fire) kinds.push("fire");
    if (fx?.glue) kinds.push("glue");
    for (const kind of ["fire", "glue"] as TrailKind[]) {
      const key = `${p}:${kind}`;
      const b = body(p);
      if (!kinds.includes(kind) || !b || g.balls[p]?.holed || rt.cannon || rt.pour || rt.chute || rt.haunt) {
        lastDrop.delete(key);
        continue;
      }
      const t = b.translation();
      const v = b.linvel();
      // Only on the ground (not while flying through the air).
      const grounded = Math.abs(v.y) < 1.2 && rt.air <= 0;
      const ground = { x: t.x, y: t.y - rt.radius, z: t.z };
      const last = lastDrop.get(key);
      if (!grounded || !rt.moving) {
        if (!grounded) lastDrop.delete(key);
        continue;
      }
      if (!last || Math.abs(last.y - ground.y) > 0.3) {
        trails.push({ kind, owner: p, ...ground, born: now });
        lastDrop.set(key, ground);
        continue;
      }
      const d = Math.hypot(ground.x - last.x, ground.z - last.z);
      const step = TRAIL_SPACING[kind];
      if (d < step) continue;
      // Fill the gap evenly, so a fast ball still leaves an unbroken trail.
      const n = Math.floor(d / step);
      for (let i = 1; i <= n; i++) {
        const k = (i * step) / d;
        trails.push({
          kind,
          owner: p,
          x: last.x + (ground.x - last.x) * k,
          y: last.y + (ground.y - last.y) * k,
          z: last.z + (ground.z - last.z) * k,
          born: now,
        });
      }
      const k = (n * step) / d;
      lastDrop.set(key, { x: last.x + (ground.x - last.x) * k, y: last.y + (ground.y - last.y) * k, z: last.z + (ground.z - last.z) * k });
    }
  }
  if (trails.length > MAX_PATCHES) trails.splice(0, trails.length - MAX_PATCHES);
  // (Somebody else's turn online: their device sees to who gets burnt or stuck.)
  if (!trails.length || watching(g)) return;

  // Anyone touching someone else's trail?
  for (const [p, rt] of gameRefs.balls) {
    const b = body(p);
    if (!b || g.balls[p]?.holed || g.effects[p]?.shield || rt.cannon || rt.pour || rt.chute || rt.haunt) continue;
    const cool = (fireCooldown.get(p) ?? 0) - dt;
    fireCooldown.set(p, cool);
    const t = b.translation();
    let onFire = false;
    let onGlue = false;
    for (const q of trails) {
      if (q.owner === p) continue;
      const reach = TRAIL_RADIUS[q.kind] + rt.radius;
      if (Math.abs(t.x - q.x) > reach || Math.abs(t.z - q.z) > reach) continue;
      const above = t.y - rt.radius - q.y;
      if (above < -0.15 || above > 0.12) continue;
      if (Math.hypot(t.x - q.x, t.z - q.z) > reach) continue;
      if (q.kind === "fire") onFire = true;
      else onGlue = true;
      if (onFire && onGlue) break;
    }
    if (!onGlue) stuckToast.delete(p);
    if (onGlue) {
      // Stuck: the ball loses its pace fast (but can still drop down off a ledge).
      const v = b.linvel();
      const k = Math.exp(-GLUE_DRAG * dt);
      b.setLinvel({ x: v.x * k, y: Math.min(v.y, 0), z: v.z * k }, true);
      const w = b.angvel();
      b.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true);
      if (Math.hypot(v.x, v.z) > 0.6 && !stuckToast.has(p)) {
        stuckToast.add(p);
        g.showToast(`${g.players[p]?.name ?? "Ball"} is stuck in the glue!`);
      }
    }
    if (onFire && cool <= 0) {
      // Blasted high into the air, still heading the way it was going.
      const v = b.linvel();
      const h = Math.hypot(v.x, v.z);
      const boost = h > 0.05 ? Math.max(h * 1.15, 3) / h : 0;
      b.setLinvel({ x: v.x * boost, y: 12 * Math.sqrt(GRAVITY_SCALE), z: v.z * boost }, true);
      wake(p, 2.5);
      fireCooldown.set(p, FIRE_COOLDOWN);
      g.showToast(`${g.players[p]?.name ?? "Ball"} got scorched!`);
    }
  }
}
