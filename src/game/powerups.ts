// Power-ups: what they are, how likely each is, and where the crates go on a hole.
import type { HoleDef, Vec3 } from "./holes/types";
import { pointInPoly } from "./ballRules";
import { landRise } from "./holes/contours";

export type PowerUpId =
  | "bomb"
  | "lightning"
  | "freeze"
  | "fog"
  | "swap"
  | "shield"
  | "spring"
  | "ballgrow"
  | "magnet"
  | "ghost"
  | "rewind"
  | "fire"
  | "glue";

export interface PowerUpDef {
  id: PowerUpId;
  name: string;
  icon: string;
  /** Short description for the tray / pickup toast. */
  blurb: string;
  /** Hits an opponent (blocked by their Shield). */
  attack: boolean;
  /** Needs you to pick which opponent. */
  needsTarget: boolean;
  weight: number;
}

export const POWER_UPS: Record<PowerUpId, PowerUpDef> = {
  bomb: { id: "bomb", name: "Bomb", icon: "💣", blurb: "Arm it: when your shot stops, anyone close is blown back to the tee", attack: true, needsTarget: false, weight: 18 },
  lightning: {
    id: "lightning",
    name: "Lightning",
    icon: "⚡",
    blurb: "Charge your ball: it zaps every ball it gets near until your shot stops",
    attack: true,
    needsTarget: false,
    weight: 18,
  },
  freeze: { id: "freeze", name: "Freeze", icon: "🧊", blurb: "Freeze an opponent's ball in ice: their next power meter races up and down", attack: true, needsTarget: true, weight: 8 },
  fog: { id: "fog", name: "Fog", icon: "🌫️", blurb: "Opponent is lost in thick fog (no aim line) next turn", attack: true, needsTarget: true, weight: 8 },
  swap: { id: "swap", name: "Swap", icon: "🔄", blurb: "Swap places with a ball close by", attack: true, needsTarget: true, weight: 6 },
  shield: { id: "shield", name: "Shield", icon: "🛡️", blurb: "Block attacks until your next turn", attack: false, needsTarget: false, weight: 4 },
  spring: { id: "spring", name: "Spring", icon: "🦘", blurb: "Big hop! Use it while rolling (or arm it before)", attack: false, needsTarget: false, weight: 8 },
  ballgrow: { id: "ballgrow", name: "Ballgrow", icon: "🎈", blurb: "Giant ball for the rest of this shot", attack: false, needsTarget: false, weight: 8 },
  magnet: { id: "magnet", name: "Magnet", icon: "🧲", blurb: "The cup pulls your ball in hard", attack: false, needsTarget: false, weight: 10 },
  ghost: { id: "ghost", name: "Ghost", icon: "👻", blurb: "Roll straight through walls", attack: false, needsTarget: false, weight: 8 },
  fire: { id: "fire", name: "Fire", icon: "🔥", blurb: "Your ball leaves flames that burn until your next turn: anyone who rolls into them is blasted into the air", attack: true, needsTarget: false, weight: 9 },
  glue: { id: "glue", name: "Glue", icon: "🧴", blurb: "Your ball leaves glue that stays until your next turn: anyone who rolls into it is stopped dead", attack: true, needsTarget: false, weight: 9 },
  rewind: { id: "rewind", name: "Rewind", icon: "⏪", blurb: "Undo the shot, even mid-roll (a tee shot still counts)", attack: false, needsTarget: false, weight: 8 },
};

export const MAX_CARRIED = 2;
/** How many power-ups you can use in one turn (both, if you're carrying two). */
export const MAX_PER_TURN = MAX_CARRIED;
/** A charged (lightning) ball zaps anything that comes this close. */
export const LIGHTNING_RANGE = 3.2;
/** Balls this close to a bomb when it goes off are blown back to the tee. */
export const BOMB_RANGE = 1.6;
/** Swap only reaches a ball this close (as the crow flies). */
export const SWAP_RANGE = 5;

/** In a solo game there's nobody to attack, so attack crates hold these instead. */
const SOLO_SWAP: Partial<Record<PowerUpId, PowerUpId>> = {
  bomb: "spring",
  lightning: "magnet",
  freeze: "ghost",
  fog: "ballgrow",
  swap: "rewind",
  fire: "spring",
  glue: "ghost",
};

/** What a crate gives in this game (fixed per crate, never random). */
export function crateKind(kind: PowerUpId, solo: boolean, keep = false): PowerUpId {
  return (solo && !keep && SOLO_SWAP[kind]) || kind;
}

/**
 * Where each course starts dealing from, so the same hole number differs from
 * course to course. (Picked so that no hole has two crates alike.)
 */
const DEAL_FROM: Record<HoleDef["course"], number> = { "wild-west": 0.33, pub: 0.81, haunted: 0.57, island: 0.96, theatre: 0.2, space: 0.07, hotel: 0.44 };

/**
 * A fixed power-up for crate `i` of a hole: the same every time you play it.
 * The picks step evenly through the weights (an R2 sequence) rather than being
 * drawn at random, so every course gets close to its fair share of each kind
 * and a hole's crates hold different things. `npm run audit:powerups` counts them.
 */
function fixedKind(hole: HoleDef, i: number): PowerUpId {
  const pool = Object.values(POWER_UPS);
  const total = pool.reduce((a, p) => a + p.weight, 0);
  let r = ((DEAL_FROM[hole.course] + hole.number * 0.7548776662 + i * 0.5698402910) % 1) * total;
  for (const p of pool) {
    r -= p.weight;
    if (r <= 0) return p.id;
  }
  return pool[0].id;
}

export interface Crate {
  at: Vec3;
  available: boolean;
  /** The power-up inside (shown on the crate). */
  kind: PowerUpId;
  /** Turn number when it reappears after being collected. */
  respawnTurn: number;
  /** Holds the same power-up in a solo game too (it's a puzzle piece, like Cobwebs' Lightning). */
  keep?: boolean;
  /** How far its ring leans about x, to lie flat on a ramp (radians). */
  tilt?: number;
}

/**
 * Where the crates go on a hole: on open felt, away from the tee, cup and
 * obstacles. Holes can set their own with `powerups`, otherwise it's automatic
 * (and the same every time you play the hole).
 */
export function cratesFor(hole: HoleDef): Crate[] {
  const fixed: Crate[] = (hole.fixedPowerups ?? []).map((f) => ({ at: f.at, kind: f.kind, available: true, respawnTurn: 0, keep: f.keep, tilt: f.tilt }));
  if (hole.powerups)
    return [...fixed, ...hole.powerups.map((at, i) => ({ at, kind: fixedKind(hole, i), available: true, respawnTurn: 0 }))];

  // Only plain felt floors you can actually roll onto from the tee (at tee or
  // cup height, so never on a ledge you can't reach).
  const floors = hole.pieces.filter(
    (p): p is Extract<typeof p, { kind: "floor" }> => p.kind === "floor" && (p.surface ?? "felt") !== "water",
  );
  const blockers: { x: number; z: number; r: number }[] = [
    { x: hole.tee[0], z: hole.tee[2], r: 2.2 },
    { x: hole.cup[0], z: hole.cup[2], r: 1.4 },
  ];
  // Corners fenced off behind a bank, that no ball gets into: the corner, which way the hole lies from it, and how far.
  const corners: { x: number; z: number; sx: number; sz: number; size: number }[] = [];
  const segs: [number, number, number, number, number][] = [];
  for (const p of hole.pieces) {
    if (p.kind === "post") blockers.push({ x: p.at[0], z: p.at[2], r: p.radius + 0.8 });
    if (p.kind === "spinner") blockers.push({ x: p.at[0], z: p.at[2], r: p.radius + 0.5 });
    if (p.kind === "sand") blockers.push({ x: p.at[0], z: p.at[2], r: Math.max(p.radii[0], p.radii[1]) + 0.5 });
    if (p.kind === "jumppad") blockers.push({ x: p.at[0], z: p.at[2], r: 1.2 });
    if (p.kind === "dustdevil" || p.kind === "mover") {
      for (let t = 0; t <= 1; t += 0.25)
        blockers.push({ x: p.from[0] + (p.to[0] - p.from[0]) * t, z: p.from[2] + (p.to[2] - p.from[2]) * t, r: 1.1 });
    }
    if (p.kind === "tunnel") {
      blockers.push({ x: p.entrance[0], z: p.entrance[2], r: 1.2 }, { x: p.exit[0], z: p.exit[2], r: 1.2 });
    }
    if (p.kind === "door") blockers.push({ x: p.hinge[0], z: p.hinge[2], r: p.length + 0.5 });
    // Nor through anything stood on the course for show, or a ball on a snooker table.
    if (p.kind === "poolball") blockers.push({ x: p.at[0], z: p.at[2], r: 0.75 });
    if (p.kind === "decor" && !p.size) blockers.push({ x: p.at[0], z: p.at[2], r: 0.9 * (p.scale ?? 1) });
    if (p.kind === "isleprop" && p.item === "bank" && p.size) {
      const a = p.rotation ?? 0;
      corners.push({ x: p.at[0], z: p.at[2], sx: Math.sign(-Math.cos(a) - Math.sin(a)), sz: Math.sign(Math.sin(a) - Math.cos(a)), size: p.size });
    } else if (p.kind === "isleprop") blockers.push({ x: p.at[0], z: p.at[2], r: 0.9 * (p.scale ?? 1) });
    if (p.kind === "shells") for (const k of [-1, 0, 1]) blockers.push({ x: p.at[0] + k * p.gap, z: p.at[2], r: 1.2 });
    if (p.kind === "wall") segs.push([p.from[0], p.from[1], p.to[0], p.to[1], Math.max(0.7, (p.thickness ?? 0) / 2 + 0.55)]);
    if (p.kind === "strip" || p.kind === "path") {
      const pts = p.kind === "strip" ? [p.from, p.to] : p.points;
      for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i][0], pts[i][2], pts[i + 1][0], pts[i + 1][2], p.width / 2 + 0.6]);
    }
  }
  const segDist = (x: number, z: number, [ax, az, bx, bz]: number[]) => {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  let area = 0;
  for (const f of floors) area += f.size[0] * f.size[1];
  const want = Math.max(2, Math.min(5, Math.round(area / 28))) - fixed.length;

  let seed = hole.number * 7919 + 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: Crate[] = [...fixed];
  for (let tries = 0; tries < 600 && out.length < want + fixed.length; tries++) {
    // Pick a floor weighted by area.
    let r = rnd() * area;
    let f = floors[0];
    for (const fl of floors) {
      r -= fl.size[0] * fl.size[1];
      if (r <= 0) {
        f = fl;
        break;
      }
    }
    if (!f) break;
    const margin = 0.7;
    if (f.size[0] < margin * 2 + 0.2 || f.size[1] < margin * 2 + 0.2) continue;
    const x = f.center[0] - f.size[0] / 2 + margin + rnd() * (f.size[0] - margin * 2);
    const z = f.center[2] - f.size[1] / 2 + margin + rnd() * (f.size[1] - margin * 2);
    if (f.shape && !pointInPoly(f.shape, x, z)) continue;
    // Must be on top of this floor: no higher floor overhead, no other floor overlapping.
    if (floors.some((o) => o !== f && o.center[1] > f.center[1] && (o.shape ? pointInPoly(o.shape, x, z) : Math.abs(x - o.center[0]) < o.size[0] / 2 && Math.abs(z - o.center[2]) < o.size[1] / 2))) continue;
    if (blockers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r)) continue;
    if (corners.some((k) => (x - k.x) * k.sx > 0 && (z - k.z) * k.sz > 0 && (x - k.x) * k.sx + (z - k.z) * k.sz < k.size)) continue;
    if (segs.some((sg) => segDist(x, z, sg) < sg[4])) continue;
    if (out.some((c) => Math.hypot(c.at[0] - x, c.at[2] - z) < 2.5)) continue;
    out.push({ at: [x, f.center[1] + landRise(f.land, x, z), z], kind: fixedKind(hole, out.length), available: true, respawnTurn: 0 });
  }
  return out;
}
