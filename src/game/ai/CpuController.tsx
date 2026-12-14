"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useRapier } from "@react-three/rapier";
import { useGame } from "../store";
import { gameRefs } from "../refs";
import { buildNavField, type NavField } from "./navfield";
import { ShotPlanner, type Result } from "./planner";
import { BOMB_RANGE, POWER_UPS, type PowerUpId } from "../powerups";
import { canTarget } from "../powerFx";
import { BALL_RADIUS } from "../constants";
import type { CpuLevel } from "../players";

/** Seconds from starting to plan to striking the putt (planning + lining up). */
const LEAD = 3.2;
const AIM_TIME = 1.0;
/** Roughly how long the golfer's downswing takes before contact. */
const SWING_TIME = 0.12;

type Stage = "idle" | "settle" | "tactics" | "planning" | "aiming" | "shot";

const ATTACKS: PowerUpId[] = ["bomb", "lightning", "freeze", "fog", "swap"];

/** How keen each level is to use power-ups. */
const KEEN: Record<CpuLevel, number> = { easy: 0.35, medium: 0.7, hard: 0.95 };

function ballPos(p: number) {
  const b = gameRefs.balls.get(p)?.body;
  if (!b || !b.isEnabled()) return null;
  const t = b.translation();
  return [t.x, t.y, t.z] as [number, number, number];
}

/**
 * Plays CPU turns: a moment to look at the hole, maybe a pre-shot power-up,
 * plan the putt (in a copy of the physics world), line it up, swing — then
 * watch the roll and fire a power-up if a chance comes up.
 */
export default function CpuController() {
  const { world, rapier } = useRapier();
  const hole = useGame((s) => s.hole);
  const nav = useMemo<NavField>(() => buildNavField(hole), [hole]);
  const st = useRef({
    stage: "idle" as Stage,
    t: 0,
    turnId: -1,
    planner: null as ShotPlanner | null,
    shot: null as Result | null,
    launchAt: 0,
  });

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const g = useGame.getState();
    const me = g.current;
    const player = g.players[me];
    const s = st.current;

    if (!player?.cpu || g.phase === "menu" || g.phase === "holeDone") {
      s.stage = "idle";
      return;
    }
    const level = player.cpu;
    const keen = KEEN[level];

    // New turn → start over.
    if (s.turnId !== g.turnId) {
      s.turnId = g.turnId;
      s.stage = "settle";
      s.t = 0;
      s.planner = null;
      s.shot = null;
    }
    s.t += dt;

    // --- While our ball rolls: look for a chance to use a power-up. ---
    if (g.phase === "rolling") {
      if (!g.usedThisTurn) rollTactics(me, level, keen, nav);
      return;
    }
    if (g.phase !== "ready" && g.phase !== "aiming") return;

    switch (s.stage) {
      case "settle":
        // Let the camera arrive and the golfer pop in.
        if (s.t > 1.6 && g.phase === "ready") {
          s.stage = "tactics";
          s.t = 0;
        }
        break;
      case "tactics": {
        if (!g.usedThisTurn) preShotTactics(me, keen, nav);
        // A blast (bomb/lightning) moves to the "effect" phase; we resume once back to ready.
        s.stage = "planning";
        s.t = 0;
        break;
      }
      case "planning": {
        if (g.phase !== "ready") break;
        const from = ballPos(me);
        const rb = gameRefs.balls.get(me)?.body;
        if (!from || !rb) break;
        if (!s.planner) {
          const maxPower = g.effects[me]?.frozen ? 0.5 : 1;
          // Plan for a launch LEAD seconds from now, with spinners/carts where they'll be then.
          const kin = [...gameRefs.kinematics.entries()].map(([handle, track]) => ({ handle, track, t0: track.now() }));
          s.launchAt = gameRefs.physTime + LEAD;
          s.planner = new ShotPlanner(
            rapier,
            world,
            rb.handle,
            hole,
            nav,
            [from[0], from[1] - BALL_RADIUS, from[2]],
            maxPower,
            g.cupPull[me] ?? 1,
            level,
            kin,
            LEAD,
          );
        }
        const done = s.planner.step(7);
        // Start lining up so the putter meets the ball at the planned moment.
        if (done && gameRefs.physTime >= s.launchAt - AIM_TIME - SWING_TIME) {
          s.shot = s.planner.choose(level);
          // Debug trail (handy when tuning): window.__memgolf.cpuLog
          const w = window as unknown as { __memgolf?: { cpuLog?: unknown[] } };
          if (w.__memgolf) {
            w.__memgolf.cpuLog = w.__memgolf.cpuLog ?? [];
            w.__memgolf.cpuLog.push({
              p: me,
              from: from.map((v) => +v.toFixed(2)),
              tried: s.planner.tried,
              ...s.planner.debugSummary(),
              shot: s.shot && { a: +((Math.atan2(s.shot.dx, s.shot.dz) * 180) / Math.PI).toFixed(1), p: +s.shot.power.toFixed(2) },
            });
          }
          s.planner = null;
          if (!s.shot) break;
          s.stage = "aiming";
          s.t = 0;
          g.setPhase("aiming");
        }
        break;
      }
      case "aiming": {
        const shot = s.shot!;
        // Pull back over ~0.8s so you can see the aim and the dial.
        const k = Math.min(1, s.t / (AIM_TIME * 0.75));
        const pull = shot.power * (k * k * (3 - 2 * k));
        gameRefs.aim = { x: shot.dx, z: shot.dz, power: pull };
        g.setPower(pull);
        if (gameRefs.physTime >= s.launchAt - SWING_TIME || s.t > AIM_TIME + 1.5) {
          gameRefs.aim = { x: shot.dx, z: shot.dz, power: shot.power };
          const hit = gameRefs.swing ?? gameRefs.shoot;
          gameRefs.aim = null;
          g.setPower(0);
          hit?.(shot.dx, shot.dz, shot.power);
          s.stage = "shot";
        }
        break;
      }
    }
  });

  return null;
}

/** Before the putt: shields, and the "next turn" attacks. */
function preShotTactics(me: number, keen: number, nav: NavField) {
  const g = useGame.getState();
  const inv = g.inventory[me] ?? [];
  if (!inv.length) return;
  const others = g.players.map((_, p) => p).filter((p) => p !== me && !g.balls[p].holed && !g.balls[p].pickedUp);
  const myPos = ballPos(me);
  const myDist = myPos ? nav.distAt(myPos[0], myPos[2]) : Infinity;

  // Swap with someone much closer to the cup.
  const swapSlot = inv.indexOf("swap");
  if (swapSlot >= 0 && Math.random() < keen) {
    let best = -1;
    let bestD = myDist - 4;
    for (const p of others) {
      const q = ballPos(p);
      if (!q || !canTarget("swap", me, p) || g.effects[p].shield) continue;
      const d = nav.distAt(q[0], q[2]);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best >= 0) {
      g.usePowerUp(swapSlot, best);
      return;
    }
  }

  // Freeze / fog whoever's doing best.
  for (const kind of ["freeze", "fog"] as PowerUpId[]) {
    const slot = inv.indexOf(kind);
    if (slot < 0 || Math.random() > keen * 0.8) continue;
    const ranked = others
      .filter((p) => canTarget(kind, me, p) && !g.effects[p].shield)
      .sort((a, b) => roundDiff(a) - roundDiff(b));
    if (ranked.length) {
      g.usePowerUp(slot, ranked[0]);
      return;
    }
  }

  // Shield up if somebody's carrying an attack.
  const shieldSlot = inv.indexOf("shield");
  if (shieldSlot >= 0 && !g.effects[me].shield) {
    const threatened = others.some((p) => g.inventory[p].some((k) => ATTACKS.includes(k)));
    if (threatened && Math.random() < keen) {
      g.usePowerUp(shieldSlot);
      return;
    }
  }
}

function roundDiff(p: number) {
  const g = useGame.getState();
  let d = 0;
  g.scores[p].forEach((sc, i) => {
    if (sc !== null) d += sc - g.course[i].par;
  });
  return d;
}

/** While the ball rolls: bombs and lightning when passing someone, rewind if falling off, magnet near the cup. */
function rollTactics(me: number, level: CpuLevel, keen: number, nav: NavField) {
  const g = useGame.getState();
  const inv = g.inventory[me] ?? [];
  if (!inv.length) return;
  const b = gameRefs.balls.get(me)?.body;
  if (!b || !b.isEnabled()) return;
  const p = b.translation();
  const v = b.linvel();
  const use = (kind: PowerUpId, target?: number) => {
    const slot = inv.indexOf(kind);
    if (slot >= 0) g.usePowerUp(slot, target);
  };
  // A per-frame chance so weaker CPUs sometimes miss the moment.
  const now = () => Math.random() < keen * 0.5;

  // Falling off the course? Rewind!
  if (inv.includes("rewind") && v.y < -1.5 && p.y < g.balls[me].lastRest[1] - 0.2 && level !== "easy") {
    use("rewind");
    return;
  }

  for (const kind of ["bomb", "lightning"] as PowerUpId[]) {
    if (!inv.includes(kind)) continue;
    const range = kind === "bomb" ? BOMB_RANGE * 0.75 : 3.6;
    const victims = g.players
      .map((_, q) => q)
      .filter((q) => {
        if (q === me || g.effects[q]?.shield || g.balls[q].holed) return false;
        const qp = ballPos(q);
        return qp && Math.hypot(qp[0] - p.x, qp[2] - p.z) < range;
      });
    if (victims.length && now()) {
      use(kind);
      return;
    }
  }

  if (inv.includes("magnet")) {
    const d = Math.hypot(p.x - g.hole.cup[0], p.z - g.hole.cup[2]);
    if (d < 2 && Math.hypot(v.x, v.z) > 1 && now()) use("magnet");
  }
  void nav;
  void POWER_UPS;
}
