// CPU shot planning: copy the physics world, try lots of putts in the copy, and
// keep the one that leaves the ball closest to the cup (by the walkable route).
import type { World } from "@dimforge/rapier3d-compat";
import type { HoleDef, Piece } from "../holes/types";
import type { NavField } from "./navfield";
import type { KinematicTrack } from "../refs";

/** A moving obstacle, frozen at its clock reading when planning began. */
export interface KinSnap {
  handle: number;
  t0: number;
  track: KinematicTrack;
}
import {
  BALL_RADIUS,
  CUP_DEPTH,
  CUP_PULL_ACCEL,
  CUP_PULL_DRAG,
  CUP_PULL_RADIUS,
  CUP_RADIUS,
  MAX_SHOT_SPEED,
  OUT_OF_BOUNDS_Y,
  PHYSICS_STEP,
  POWER_CURVE,
  REST_SPEED,
  REST_TIME,
  ROLLING_RESISTANCE,
} from "../constants";

type RapierNS = { World: { restoreSnapshot(data: Uint8Array): World } };
type Body = ReturnType<World["getRigidBody"]>;

export interface Candidate {
  dx: number;
  dz: number;
  power: number;
}

export interface Result extends Candidate {
  cost: number;
  outcome: "holed" | "oob" | "rest" | "timeout";
  end: [number, number, number];
}

export type Level = "easy" | "medium" | "hard";

/** How badly each level mis-hits: [aim σ (radians), power σ (fraction)]. */
export const NOISE: Record<Level, [number, number]> = {
  easy: [0.05, 0.1],
  medium: [0.037, 0.075],
  hard: [0.022, 0.048],
};

const gauss = () => {
  // Box–Muller
  const u = Math.random() || 1e-9;
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** Rough strokes still needed from `d` units away by the walkable route. */
function strokesLeft(d: number) {
  if (d < 0.5) return 1;
  if (d < 2) return 1.25 + (d - 0.5) * 0.12;
  return 1.45 + d / 9;
}

const MAX_SIM_TIME = 8;

function onBridge(pieces: Piece[], x: number, z: number) {
  for (const p of pieces) {
    if (p.kind !== "strip" || p.style !== "plank") continue;
    const dx = p.to[0] - p.from[0];
    const dz = p.to[2] - p.from[2];
    const t = ((x - p.from[0]) * dx + (z - p.from[2]) * dz) / (dx * dx + dz * dz);
    if (t < 0 || t > 1) continue;
    if (Math.hypot(p.from[0] + dx * t - x, p.from[2] + dz * t - z) < p.width / 2) return true;
  }
  return false;
}

function scaleSpin(b: Body, k: number) {
  const w = b.angvel();
  b.setAngvel({ x: w.x * k, y: w.y, z: w.z * k }, true);
}

/** Run one putt in a fresh copy of the world. Mirrors the in-game ball rules. */
function simulate(
  rapier: RapierNS,
  snapshot: Uint8Array,
  handle: number,
  hole: HoleDef,
  c: Candidate,
  cupPull: number,
  kin: KinSnap[],
  lead: number,
): { outcome: Result["outcome"]; end: [number, number, number] } {
  const w = rapier.World.restoreSnapshot(snapshot);
  try {
    w.timestep = PHYSICS_STEP;
    // Move the obstacles to where they'll be when the putt is actually struck.
    const kb = kin.map((k) => ({ k, body: w.getRigidBody(k.handle) })).filter((x) => !!x.body);
    const placeKin = (t: number, teleport: boolean) => {
      for (const { k, body } of kb) {
        const pose = k.track.pose(k.t0 + lead + t);
        if (pose.p) {
          if (teleport) body.setTranslation(pose.p, false);
          else body.setNextKinematicTranslation(pose.p);
        }
        if (pose.q) {
          if (teleport) body.setRotation(pose.q, false);
          else body.setNextKinematicRotation(pose.q);
        }
      }
    };
    placeKin(0, true);
    let simT = 0;
    const b = w.getRigidBody(handle);
    if (!b) return { outcome: "timeout", end: [0, 0, 0] };
    const speed0 = Math.pow(c.power, POWER_CURVE) * MAX_SHOT_SPEED;
    b.setLinvel({ x: c.dx * speed0, y: 0, z: c.dz * speed0 }, true);
    b.setAngvel({ x: (c.dz * speed0) / BALL_RADIUS, y: 0, z: (-c.dx * speed0) / BALL_RADIUS }, true);
    let rollTime = 0;
    let rest = 0;
    const steps = Math.round(MAX_SIM_TIME / PHYSICS_STEP);
    for (let s = 0; s < steps; s++) {
      const pos = b.translation();
      const v = b.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      rollTime += PHYSICS_STEP;

      if (Math.hypot(pos.x - hole.cup[0], pos.z - hole.cup[2]) < CUP_RADIUS && pos.y < hole.cup[1] - BALL_RADIUS * 0.6)
        return { outcome: "holed", end: [pos.x, pos.y, pos.z] };
      if (pos.y < OUT_OF_BOUNDS_Y) return { outcome: "oob", end: [pos.x, pos.y, pos.z] };

      const h = Math.hypot(v.x, v.z);
      if (h > 1e-4 && Math.abs(v.y) < 1.5) {
        const k = Math.max(0, h - ROLLING_RESISTANCE * PHYSICS_STEP) / h;
        b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
        scaleSpin(b, k);
      }
      for (const p of hole.pieces) {
        if (p.kind === "current") {
          const [x1, z1] = p.from;
          const [x2, z2] = p.to;
          if (pos.x < Math.min(x1, x2) || pos.x > Math.max(x1, x2) || pos.z < Math.min(z1, z2) || pos.z > Math.max(z1, z2)) continue;
          if (pos.y > p.y + BALL_RADIUS + 0.03 || onBridge(hole.pieces, pos.x, pos.z)) continue;
          const vv = b.linvel();
          const k = Math.min(1, (p.drag ?? 1.4) * PHYSICS_STEP);
          const nx = vv.x + (p.dir[0] * p.speed - vv.x) * k;
          const nz = vv.z + (p.dir[1] * p.speed - vv.z) * k;
          b.setLinvel({ x: nx, y: vv.y, z: nz }, true);
          rollTime = 0.1;
          rest = 0;
        } else if (p.kind === "tunnel") {
          if (Math.hypot(pos.x - p.entrance[0], pos.z - p.entrance[2]) < 0.32 && Math.abs(pos.y - (p.entrance[1] + BALL_RADIUS)) < 0.3) {
            const sp = Math.max(1.2, h * (p.speedFactor ?? 0.8));
            const [dx, dz] = p.exitDir;
            b.setTranslation({ x: p.exit[0] + dx * 0.35, y: p.exit[1] + BALL_RADIUS + 0.02, z: p.exit[2] + dz * 0.35 }, true);
            b.setLinvel({ x: dx * sp, y: 0, z: dz * sp }, true);
          }
        }
      }
      // Cup suck
      const cdx = hole.cup[0] - pos.x;
      const cdz = hole.cup[2] - pos.z;
      const dist = Math.hypot(cdx, cdz);
      if (dist < CUP_PULL_RADIUS && pos.y < hole.cup[1] + BALL_RADIUS + 0.06 && pos.y > hole.cup[1] - CUP_DEPTH) {
        const wgt = (1 - dist / CUP_PULL_RADIUS) * cupPull;
        const vv = b.linvel();
        const k = Math.exp(-CUP_PULL_DRAG * wgt * PHYSICS_STEP);
        const pull = dist > 1e-4 ? (CUP_PULL_ACCEL * wgt * PHYSICS_STEP) / dist : 0;
        b.setLinvel({ x: vv.x * k + cdx * pull, y: vv.y, z: vv.z * k + cdz * pull }, true);
        scaleSpin(b, k);
      }
      if (speed < REST_SPEED && rollTime > 0.2) {
        rest += PHYSICS_STEP;
        if (rest > REST_TIME) return { outcome: "rest", end: [pos.x, pos.y, pos.z] };
      } else rest = 0;

      simT += PHYSICS_STEP;
      if (kb.length) placeKin(simT, false);
      w.step();
    }
    const p = b.translation();
    return { outcome: "timeout", end: [p.x, p.y, p.z] };
  } finally {
    w.free();
  }
}

/**
 * Plans a CPU putt a few candidates at a time (so the game keeps animating
 * while it "thinks").
 */
export class ShotPlanner {
  private queue: Candidate[] = [];
  private results: Result[] = [];
  private refined = false;
  private robustStarted = false;
  private robust: { result: Result; samples: number[] }[] = [];
  private robustQueue: { of: { samples: number[] }; shot: Candidate }[] = [];
  private startCost: number;
  private snapshot: Uint8Array;

  constructor(
    private rapier: RapierNS,
    world: World,
    private handle: number,
    private hole: HoleDef,
    private nav: NavField,
    private from: [number, number, number],
    private maxPower: number,
    private cupPull: number,
    private level: Level,
    private kin: KinSnap[] = [],
    private lead = 0,
  ) {
    this.snapshot = world.takeSnapshot();
    this.startCost = nav.distAt(from[0], from[2]);
    if (!isFinite(this.startCost)) this.startCost = 30;

    const add = (dx: number, dz: number, power: number) => {
      const l = Math.hypot(dx, dz) || 1;
      this.queue.push({ dx: dx / l, dz: dz / l, power: Math.min(this.maxPower, power) });
    };
    // Along the walkable route...
    const ahead = nav.lookAhead(from[0], from[2], 14);
    if (ahead) for (let p = 0.14; p <= 1.001; p += 0.06) add(ahead[0] - from[0], ahead[2] - from[2], p);
    // ...straight at the cup (shortcuts!)...
    for (let p = 0.15; p <= 1.001; p += 0.12) add(hole.cup[0] - from[0], hole.cup[2] - from[2], p);
    // ...and a coarse sweep of everything else (bank shots).
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      for (const p of [0.3, 0.5, 0.7, 0.9]) add(Math.sin(ang), Math.cos(ang), p);
    }
  }

  /** Expected strokes still to play after this putt (lower is better). */
  private cost(outcome: Result["outcome"], end: [number, number, number]) {
    if (outcome === "holed") return 0;
    // Penalty stroke + replay from where we were, plus a little extra dread of going off.
    const fromStart = 1.8 + strokesLeft(this.startCost);
    if (outcome === "oob") return fromStart;
    const d = this.nav.distAt(end[0], end[2]);
    if (!isFinite(d)) return fromStart;
    // Barely moved? That putt was wasted.
    const moved = Math.hypot(end[0] - this.from[0], end[2] - this.from[2]);
    return strokesLeft(d) + (moved < 0.4 ? 0.6 : 0);
  }

  /** Work for up to `budgetMs`. Returns true when finished. */
  step(budgetMs: number): boolean {
    const t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      // Stage 3: replay the best few with this CPU's own mis-hits, to judge the risk.
      if (this.robustQueue.length) {
        const job = this.robustQueue.shift()!;
        const r = simulate(this.rapier, this.snapshot, this.handle, this.hole, job.shot, this.cupPull, this.kin, this.lead);
        job.of.samples.push(this.cost(r.outcome, r.end));
        continue;
      }
      const c = this.queue.shift();
      if (!c) {
        if (!this.refined) {
          this.refine();
          continue;
        }
        if (!this.robustStarted) {
          this.startRobust();
          continue;
        }
        return true;
      }
      const r = simulate(this.rapier, this.snapshot, this.handle, this.hole, c, this.cupPull, this.kin, this.lead);
      this.results.push({ ...c, ...r, cost: this.cost(r.outcome, r.end) });
    }
    return false;
  }

  private refine() {
    this.refined = true;
    const top = this.results
      .slice()
      .sort((a, b) => a.cost - b.cost)
      .slice(0, 3);
    for (const r of top) {
      const ang = Math.atan2(r.dx, r.dz);
      for (const da of [-0.09, -0.045, 0, 0.045, 0.09]) {
        for (const dp of [-0.04, 0, 0.04]) {
          if (da === 0 && dp === 0) continue;
          const p = Math.max(0.05, Math.min(this.maxPower, r.power + dp));
          this.queue.push({ dx: Math.sin(ang + da), dz: Math.cos(ang + da), power: p });
        }
      }
    }
  }

  private jitter(c: Candidate, k = 1): Candidate {
    const [sa, sp] = NOISE[this.level];
    const ang = Math.atan2(c.dx, c.dz) + gauss() * sa * k;
    const power = Math.max(0.05, Math.min(this.maxPower, c.power * (1 + gauss() * sp * k)));
    return { dx: Math.sin(ang), dz: Math.cos(ang), power };
  }

  private startRobust() {
    this.robustStarted = true;
    // Best few distinct shots by their perfect-execution result.
    const sorted = this.results.slice().sort((a, b) => a.cost - b.cost);
    const picks: Result[] = [];
    const distinct = (r: Result) =>
      !picks.some((p) => Math.abs(Math.atan2(p.dx, p.dz) - Math.atan2(r.dx, r.dz)) < 0.03 && Math.abs(p.power - r.power) < 0.03);
    // The best few overall (often a daring shortcut)...
    for (const r of sorted) {
      if (picks.length >= 3) break;
      if (distinct(r)) picks.push(r);
    }
    // ...and the best few that simply leave the ball somewhere sensible.
    let safe = 0;
    for (const r of sorted) {
      if (safe >= 3) break;
      if (r.outcome !== "rest" || !distinct(r)) continue;
      picks.push(r);
      safe++;
    }
    for (const r of picks) {
      const entry = { result: r, samples: [r.cost] };
      this.robust.push(entry);
      for (let i = 0; i < 12; i++) this.robustQueue.push({ of: entry, shot: this.jitter(r) });
    }
  }

  debugSummary() {
    const best = this.robust
      .map((e) => ({
        a: +((Math.atan2(e.result.dx, e.result.dz) * 180) / Math.PI).toFixed(1),
        p: +e.result.power.toFixed(2),
        nominal: +e.result.cost.toFixed(2),
        out: e.result.outcome,
        exp: +(e.samples.reduce((x, y) => x + y, 0) / e.samples.length).toFixed(2),
      }))
      .sort((x, y) => x.exp - y.exp);
    return { start: +this.startCost.toFixed(1), options: best.slice(0, 3) };
  }

  get tried() {
    return this.results.length;
  }

  /**
   * Choose the shot for this difficulty: the best *expected* result once this
   * CPU's mis-hits are allowed for (so weaker CPUs play safe), then hit it
   * with their usual inaccuracy. Easy CPUs also sometimes pick a lesser option.
   */
  choose(level: Level): Result | null {
    const scored = this.robust.length
      ? this.robust.map((e) => ({ r: e.result, exp: e.samples.reduce((a, b) => a + b, 0) / e.samples.length }))
      : this.results.map((r) => ({ r, exp: r.cost }));
    if (!scored.length) return null;
    scored.sort((a, b) => a.exp - b.exp);
    const pool = scored.slice(0, level === "hard" ? 1 : 2);
    const pick = pool[Math.floor(Math.random() * pool.length)].r;
    return { ...pick, ...this.jitter(pick) };
  }
}
