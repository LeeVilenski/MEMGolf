// Power-ups: what they are, how likely each is, and where the crates go on a hole.
import type { HoleDef, Vec3 } from "./holes/types";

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
  | "rewind";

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
  bomb: { id: "bomb", name: "Bomb", icon: "💣", blurb: "Blast balls right next to yours sky-high", attack: true, needsTarget: false, weight: 12 },
  lightning: {
    id: "lightning",
    name: "Lightning",
    icon: "⚡",
    blurb: "Zap every ball within range away from yours",
    attack: true,
    needsTarget: false,
    weight: 12,
  },
  freeze: { id: "freeze", name: "Freeze", icon: "🧊", blurb: "Opponent's next putt is half power", attack: true, needsTarget: true, weight: 8 },
  fog: { id: "fog", name: "Fog", icon: "🌫️", blurb: "Opponent can't see their aim next turn", attack: true, needsTarget: true, weight: 8 },
  swap: { id: "swap", name: "Swap", icon: "🔄", blurb: "Swap places with an opponent's ball", attack: true, needsTarget: true, weight: 6 },
  shield: { id: "shield", name: "Shield", icon: "🛡️", blurb: "Block attacks until your next turn", attack: false, needsTarget: false, weight: 10 },
  spring: { id: "spring", name: "Spring", icon: "🦘", blurb: "Hop! Use it while rolling (or arm it before)", attack: false, needsTarget: false, weight: 8 },
  ballgrow: { id: "ballgrow", name: "Ballgrow", icon: "🎈", blurb: "Giant ball for the rest of this shot", attack: false, needsTarget: false, weight: 8 },
  magnet: { id: "magnet", name: "Magnet", icon: "🧲", blurb: "The cup pulls your ball in hard", attack: false, needsTarget: false, weight: 10 },
  ghost: { id: "ghost", name: "Ghost", icon: "👻", blurb: "Roll straight through walls", attack: false, needsTarget: false, weight: 8 },
  rewind: { id: "rewind", name: "Rewind", icon: "⏪", blurb: "Undo the shot (even mid-roll)", attack: false, needsTarget: false, weight: 8 },
};

export const MAX_CARRIED = 2;
export const LIGHTNING_RANGE = 4.5;
export const BOMB_RANGE = 2.2;

/** Random power-up from a crate. Solo games never roll attacks (nobody to hit). */
export function rollPowerUp(solo: boolean): PowerUpId {
  const pool = Object.values(POWER_UPS).filter((p) => !(solo && p.attack));
  const total = pool.reduce((a, p) => a + p.weight, 0);
  let r = Math.random() * total;
  for (const p of pool) {
    r -= p.weight;
    if (r <= 0) return p.id;
  }
  return pool[0].id;
}

export interface Crate {
  at: Vec3;
  available: boolean;
  /** Turn number when it reappears after being collected. */
  respawnTurn: number;
}

/**
 * Where the crates go on a hole: on open felt, away from the tee, cup and
 * obstacles. Holes can set their own with `powerups`, otherwise it's automatic
 * (and the same every time you play the hole).
 */
export function cratesFor(hole: HoleDef): Crate[] {
  const explicit = (hole as HoleDef & { powerups?: Vec3[] }).powerups;
  if (explicit) return explicit.map((at) => ({ at, available: true, respawnTurn: 0 }));

  const floors = hole.pieces.filter((p) => p.kind === "floor" && (p.surface ?? "felt") !== "water");
  const blockers: { x: number; z: number; r: number }[] = [
    { x: hole.tee[0], z: hole.tee[2], r: 2.2 },
    { x: hole.cup[0], z: hole.cup[2], r: 1.4 },
  ];
  for (const p of hole.pieces) {
    if (p.kind === "post") blockers.push({ x: p.at[0], z: p.at[2], r: p.radius + 0.8 });
    if (p.kind === "spinner") blockers.push({ x: p.at[0], z: p.at[2], r: p.radius + 0.5 });
    if (p.kind === "mover") {
      for (let t = 0; t <= 1; t += 0.25)
        blockers.push({ x: p.from[0] + (p.to[0] - p.from[0]) * t, z: p.from[2] + (p.to[2] - p.from[2]) * t, r: 1.1 });
    }
    if (p.kind === "tunnel") {
      blockers.push({ x: p.entrance[0], z: p.entrance[2], r: 1.2 }, { x: p.exit[0], z: p.exit[2], r: 1.2 });
    }
  }
  let area = 0;
  for (const f of floors) if (f.kind === "floor") area += f.size[0] * f.size[1];
  const want = Math.max(2, Math.min(4, Math.round(area / 30)));

  let seed = hole.number * 7919 + 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: Crate[] = [];
  for (let tries = 0; tries < 400 && out.length < want; tries++) {
    // Pick a floor weighted by area.
    let r = rnd() * area;
    let f = floors[0];
    for (const fl of floors) {
      if (fl.kind !== "floor") continue;
      r -= fl.size[0] * fl.size[1];
      if (r <= 0) {
        f = fl;
        break;
      }
    }
    if (f.kind !== "floor") continue;
    const margin = 0.7;
    if (f.size[0] < margin * 2 + 0.2 || f.size[1] < margin * 2 + 0.2) continue;
    const x = f.center[0] - f.size[0] / 2 + margin + rnd() * (f.size[0] - margin * 2);
    const z = f.center[2] - f.size[1] / 2 + margin + rnd() * (f.size[1] - margin * 2);
    if (blockers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r)) continue;
    if (out.some((c) => Math.hypot(c.at[0] - x, c.at[2] - z) < 2.5)) continue;
    out.push({ at: [x, f.center[1], z], available: true, respawnTurn: 0 });
  }
  return out;
}
