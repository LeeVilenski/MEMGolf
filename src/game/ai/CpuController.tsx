"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useRapier } from "@react-three/rapier";
import { useGame } from "../store";
import { gameRefs } from "../refs";
import { buildNavField, type NavField } from "./navfield";
import { NOISE, PLAN_SIMS, SPOTS, ShotPlanner, simulate, type Result, type SimExtras } from "./planner";
import { useEffect } from "react";
import { BOMB_RANGE, LIGHTNING_RANGE, MAX_CARRIED, type PowerUpId } from "../powerups";
import { canTarget } from "../powerFx";
import { BALL_RADIUS, FREEZE_RUSH } from "../constants";
import { SPIKED_CAP } from "../west/rules";
import type { CpuLevel } from "../players";

/** Seconds from starting to plan to striking the putt (planning + lining up): as long as this device needs, within reason. */
const LEAD: [number, number] = [3.2, 7.5];
const AIM_TIME = 1.0;
/** Milliseconds of each frame to spend thinking. */
const THINK = 8;
/** Practice putts this device gets through per second of game time (measured as it goes). */
let pace = 45;
/** Roughly how long the golfer's downswing takes before contact. */
const SWING_TIME = 0.12;
/** How many times to look again, waiting for a cart to come round, before playing the best there is. */
const MAX_WAITS = 4;

type Stage = "idle" | "settle" | "tactics" | "boosted" | "planning" | "aiming" | "shot";

const ATTACKS: PowerUpId[] = ["bomb", "lightning", "freeze", "fog", "swap", "fire", "glue"];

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
  // Testing aid: window.__memgolf.sim(dx, dz, power, trace?) plays a practice
  // putt for the current ball in a copy of the world, as the CPUs do (from
  // anywhere, if given `from`; past other balls placed at `others`; noting
  // anything solid it went through if `crossed`), and .plan(from, ms) finds a good one from there.
  // scripts/shot-audit.mjs plays the whole course with them.
  useEffect(() => {
    const w = window as unknown as { __memgolf?: Record<string, unknown> };
    w.__memgolf = w.__memgolf ?? {};
    w.__memgolf.sim = (dx: number, dz: number, power: number, opts: { trace?: boolean; lead?: number; from?: [number, number, number]; crossed?: boolean; others?: [number, number, number][]; jumpZ?: number; jumpX?: number; charged?: boolean; fire?: boolean; big?: boolean; bomb?: boolean; time?: number } = {}) => {
      const g = useGame.getState();
      const rb = gameRefs.balls.get(g.current)?.body;
      if (!rb) return null;
      const kin = [...gameRefs.kinematics.entries()].map(([handle, track]) => ({ handle, track, t0: track.now() }));
      const trace: [number, number, number][] | undefined = opts.trace ? [] : undefined;
      const events: string[] = [];
      const l = Math.hypot(dx, dz) || 1;
      const spare = [...gameRefs.balls.entries()].flatMap(([p, q]) => (p !== g.current && q.body ? [q.body.handle] : []));
      const extras: SimExtras = {
        others: opts.others ? spare.slice(0, opts.others.length) : [],
        placed: opts.others,
        crossed: opts.crossed ? [] : undefined,
        radius: opts.big ? BALL_RADIUS * 3 : BALL_RADIUS,
        time0: opts.time ?? gameRefs.physTime,
        burnt: [...gameRefs.websBurnt],
        ghost: !!g.effects[g.current]?.ghost,
        charged: opts.charged ?? !!g.effects[g.current]?.charged,
        bomb: opts.bomb ?? !!g.effects[g.current]?.bomb,
        fire: opts.fire ?? !!g.effects[g.current]?.fire,
        gravesShut: (g.balls[g.current]?.strokes ?? 0) > 0,
        crates: [],
        trace,
        events,
        from: opts.from,
        jumpZ: opts.jumpZ,
        jumpX: opts.jumpX,
        dog: gameRefs.chaser,
      };
      const r = simulate(rapier as never, world.takeSnapshot(), rb.handle, hole, { dx: dx / l, dz: dz / l, power }, 1, kin, opts.lead ?? 0, extras);
      return { ...r, trace, events, crossed: extras.crossed, topSpeed: extras.topSpeed, others: extras.placed };
    };
    // One putt from `from` exactly as a CPU at this level would play it, mis-hit
    // and all (scripts/cpu-audit.mjs plays rounds with it).
    w.__memgolf.levels = { noise: NOISE, spots: SPOTS };
    w.__memgolf.cpuPutt = (from: [number, number, number], level: CpuLevel, strokes: number) => {
      const rb = gameRefs.balls.get(useGame.getState().current)?.body;
      if (!rb) return null;
      const kin = [...gameRefs.kinematics.entries()].map(([handle, track]) => ({ handle, track, t0: track.now() }));
      const extras: SimExtras = { others: [], radius: BALL_RADIUS, time0: gameRefs.physTime, crates: [], from, blind: true, gravesShut: strokes > 0, dog: gameRefs.chaser && structuredClone(gameRefs.chaser) };
      const spots = Math.random() < SPOTS[level];
      for (let wait = 0; ; wait++) {
        const lead = LEAD[0] * (wait + 1);
        const p = new ShotPlanner(rapier as never, world, rb.handle, hole, nav, [from[0], from[1] - BALL_RADIUS, from[2]], 1, 1, level, kin, lead, extras);
        p.spots = spots;
        while (!p.step(50));
        if (wait < MAX_WAITS && p.worthWaiting) continue;
        const shot = p.choose(level);
        // (The real thing, so the shells aren't a mystery any more.)
        return shot && simulate(rapier as never, world.takeSnapshot(), rb.handle, hole, shot, 1, kin, lead, { ...extras, blind: false });
      }
    };
    // How far it is to the cup by the walkable route.
    w.__memgolf.dist = (x: number, z: number) => nav.distAt(x, z);
    w.__memgolf.plan = (from: [number, number, number], ms: number) => {
      const g = useGame.getState();
      const rb = gameRefs.balls.get(g.current)?.body;
      if (!rb) return null;
      const kin = [...gameRefs.kinematics.entries()].map(([handle, track]) => ({ handle, track, t0: track.now() }));
      const extras = { others: [], radius: BALL_RADIUS, time0: gameRefs.physTime, crates: [], burnt: [...gameRefs.websBurnt], from, blind: true, gravesShut: Math.hypot(from[0] - hole.tee[0], from[2] - hole.tee[2]) > 0.5 };
      // (Waiting for a cart to come round if there's nothing worth playing yet, as the CPUs do.)
      for (let wait = 0; ; wait++) {
        const p = new ShotPlanner(rapier as never, world, rb.handle, hole, nav, [from[0], from[1] - BALL_RADIUS, from[2]], 1, 1, "hard", kin, wait * 2, extras);
        const end = performance.now() + ms;
        // (A whole plan's worth of practice putts, however slow the machine.)
        while ((performance.now() < end || p.played < PLAN_SIMS) && p.best()?.outcome !== "holed" && !p.step(1));
        if (wait >= MAX_WAITS || !p.worthWaiting) return p.best();
      }
    };
  }, [world, rapier, hole, nav]);
  const st = useRef({
    stage: "idle" as Stage,
    t: 0,
    turnId: -1,
    planner: null as ShotPlanner | null,
    shot: null as Result | null,
    launchAt: 0,
    /** When this plan was begun. */
    planAt: 0,
    /** Route distance to the cup when the putt was struck (for Rewind). */
    startDist: Infinity,
    /** Times we've held off this putt for a cart. */
    waits: 0,
    /** Do we see the ways to hole out from a long way off, this putt? */
    spots: true,
    /** Our putt has started rolling this turn. */
    rolled: false,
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
      s.rolled = false;
    }
    s.t += dt;

    // --- While our ball rolls: look for a chance to use a power-up. ---
    if (g.phase === "rolling") {
      s.rolled = true;
      if (g.usedThisTurn === 0) rollTactics(me, level, keen, nav, s.startDist);
      return;
    }
    if (g.phase !== "ready" && g.phase !== "aiming") return;
    // Wait for the flyover (then let the camera arrive, below).
    if (g.flyover) {
      s.t = 0;
      return;
    }
    // Rewound mid-roll: it's our shot again, so start over.
    if (s.stage === "shot" && s.rolled && g.phase === "ready") {
      s.stage = "settle";
      s.t = 0;
      s.rolled = false;
    }

    switch (s.stage) {
      case "settle":
        // Let the camera arrive and the golfer pop in.
        if (s.t > 1.6 && g.phase === "ready") {
          s.stage = "tactics";
          s.t = 0;
        }
        break;
      case "tactics": {
        if (g.usedThisTurn === 0) preShotTactics(me, level, keen, nav);
        // A blast (bomb/lightning) moves to the "effect" phase; we resume once back to ready.
        // Give a boost (ghost, ballgrow) a moment to change the ball before practising.
        s.stage = "boosted";
        s.t = 0;
        break;
      }
      case "boosted":
        if (s.t > 0.35 && g.phase === "ready") {
          s.stage = "planning";
          s.t = 0;
          s.waits = 0;
          s.spots = Math.random() < SPOTS[level];
        }
        break;
      case "planning": {
        if (g.phase !== "ready") break;
        const from = ballPos(me);
        const rb = gameRefs.balls.get(me)?.body;
        if (!from || !rb) break;
        if (!s.planner) {
          const maxPower = g.effects[me]?.spiked ? SPIKED_CAP : 1;
          // Plan for a launch so many seconds from now, with spinners/carts where they'll be then.
          const kin = [...gameRefs.kinematics.entries()].map(([handle, track]) => ({ handle, track, t0: track.now() }));
          const lead = Math.min(LEAD[1], Math.max(LEAD[0], PLAN_SIMS / pace + AIM_TIME + SWING_TIME));
          s.planAt = gameRefs.physTime;
          s.launchAt = gameRefs.physTime + lead;
          const others: number[] = [];
          for (const [p, rt] of gameRefs.balls) if (p !== me && rt.body && rt.body.isEnabled()) others.push(rt.body.handle);
          const crates =
            (g.inventory[me]?.length ?? 0) < MAX_CARRIED ? g.crates.filter((c) => c.available).map((c) => c.at) : [];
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
            lead,
            { others, radius: gameRefs.balls.get(me)?.radius ?? BALL_RADIUS, time0: gameRefs.physTime, crates, burnt: [...gameRefs.websBurnt], ghost: !!useGame.getState().effects[me]?.ghost, blind: true, gravesShut: (useGame.getState().balls[me]?.strokes ?? 0) > 0, dog: gameRefs.chaser && structuredClone(gameRefs.chaser) },
            // Frozen: a racing meter is that much harder to stop in the right place.
            g.effects[me]?.frozen ? FREEZE_RUSH : 1,
          );
        }
        s.planner.spots = s.spots;
        // Be done in time to line it up: struck late, it meets everything that moves in the wrong place.
        const done = s.planner.step(THINK, (s.launchAt - AIM_TIME - SWING_TIME - gameRefs.physTime) * pace);
        const spent = gameRefs.physTime - s.planAt;
        if (!done && spent > 0.5 && s.planner.played > 3) pace = s.planner.played / spent;
        if (done && s.waits < MAX_WAITS && s.planner.worthWaiting) {
          s.waits++;
          s.planner = null;
          break;
        }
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
              /** Seconds after it should have begun lining up. */
              late: +(gameRefs.physTime - (s.launchAt - AIM_TIME - SWING_TIME)).toFixed(2),
              thought: +(gameRefs.physTime - s.planAt).toFixed(1),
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
          const at = ballPos(me);
          s.startDist = at ? nav.distAt(at[0], at[2]) : Infinity;
          hit?.(shot.dx, shot.dz, shot.power);
          s.stage = "shot";
        }
        break;
      }
    }
  });

  return null;
}

/** Opponents still on the course, and within `range` of (x, z) if given. */
function victimsNear(me: number, x: number, z: number, range: number) {
  const g = useGame.getState();
  return g.players
    .map((_, q) => q)
    .filter((q) => {
      if (q === me || g.effects[q]?.shield || g.balls[q].holed || g.balls[q].pickedUp) return false;
      const qp = ballPos(q);
      return !!qp && Math.hypot(qp[0] - x, qp[2] - z) < range;
    });
}

/** Distance from point p to segment a→b on the ground. */
function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/**
 * Before the putt: blast anyone close by, swap/freeze/fog the leaders, shield
 * up when threatened, or boost this shot (Magnet near the cup, Ghost when
 * walls are in the way, Ballgrow to bowl someone over).
 */
function preShotTactics(me: number, level: CpuLevel, keen: number, nav: NavField) {
  const g = useGame.getState();
  const inv = g.inventory[me] ?? [];
  if (!inv.length) return;
  const others = g.players.map((_, p) => p).filter((p) => p !== me && !g.balls[p].holed && !g.balls[p].pickedUp);
  const myPos = ballPos(me);
  if (!myPos) return;
  const myDist = nav.distAt(myPos[0], myPos[2]);
  const cup = g.hole.cup;
  const straight = Math.hypot(cup[0] - myPos[0], cup[2] - myPos[2]);
  const use = (kind: PowerUpId, target?: number) => g.usePowerUp(inv.indexOf(kind), target);

  // Lightning charges the whole shot: worth it if anyone is near our line to the cup.
  if (inv.includes("lightning") && Math.random() < keen) {
    const near = others.some((p) => {
      const q = ballPos(p);
      return !!q && !g.effects[p].shield && segDist(q[0], q[2], myPos[0], myPos[2], cup[0], cup[2]) < LIGHTNING_RANGE * 0.8;
    });
    if (near) {
      use("lightning");
      return;
    }
  }
  // A bomb goes off where we stop: arm it when someone is waiting near the cup.
  if (inv.includes("bomb") && Math.random() < keen && straight < 9 && victimsNear(me, cup[0], cup[2], BOMB_RANGE + 0.8).length) {
    use("bomb");
    return;
  }

  // Fire / glue trail: worth it when someone sits right on our line (we'll clip them,
  // or roll over their spot), fire to send them flying, glue to pin them down.
  for (const kind of ["fire", "glue"] as PowerUpId[]) {
    if (!inv.includes(kind) || Math.random() > keen) continue;
    const onLine = others.some((p) => {
      const q = ballPos(p);
      return !!q && !g.effects[p].shield && Math.hypot(q[0] - myPos[0], q[2] - myPos[2]) > 0.5 && segDist(q[0], q[2], myPos[0], myPos[2], cup[0], cup[2]) < 0.7;
    });
    if (onLine) {
      use(kind);
      return;
    }
  }

  // Swap with someone in reach who has less far to go.
  if (inv.includes("swap") && Math.random() < keen) {
    let best = -1;
    let bestD = myDist - 2;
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
      use("swap", best);
      return;
    }
  }

  // Freeze / fog whoever's doing best.
  for (const kind of ["freeze", "fog"] as PowerUpId[]) {
    if (!inv.includes(kind) || Math.random() > keen * 0.85) continue;
    const ranked = others
      .filter((p) => canTarget(kind, me, p) && !g.effects[p].shield)
      .sort((a, b) => roundDiff(a) - roundDiff(b));
    if (ranked.length) {
      use(kind, ranked[0]);
      return;
    }
  }

  // Shield up if somebody's carrying an attack.
  if (inv.includes("shield") && !g.effects[me].shield) {
    const threatened = others.some((p) => g.inventory[p].some((k) => ATTACKS.includes(k)));
    if (threatened && Math.random() < keen) {
      use("shield");
      return;
    }
  }

  // Boost this shot.
  if (inv.includes("magnet") && straight < 7 && Math.abs(myPos[1] - BALL_RADIUS - cup[1]) < 0.3 && Math.random() < keen) {
    use("magnet");
    return;
  }
  if (inv.includes("ghost") && level !== "easy" && isFinite(myDist) && myDist > straight * 1.6 && straight < 12 && Math.random() < keen) {
    use("ghost");
    return;
  }
  if (inv.includes("ballgrow") && straight > 3 && Math.random() < keen) {
    const inTheWay = others.some((p) => {
      const q = ballPos(p);
      return q && Math.hypot(q[0] - myPos[0], q[2] - myPos[2]) > 0.8 && segDist(q[0], q[2], myPos[0], myPos[2], cup[0], cup[2]) < 0.6;
    });
    if (inTheWay) {
      use("ballgrow");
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

/**
 * While the ball rolls: bombs and lightning when passing someone, rewind if
 * it's falling off or ending up worse off, a spring to hop an obstacle, and a
 * magnet near the cup.
 */
function rollTactics(me: number, level: CpuLevel, keen: number, nav: NavField, startDist: number) {
  const g = useGame.getState();
  const inv = g.inventory[me] ?? [];
  if (!inv.length) return;
  const b = gameRefs.balls.get(me)?.body;
  if (!b || !b.isEnabled()) return;
  const p = b.translation();
  const v = b.linvel();
  const h = Math.hypot(v.x, v.z);
  const use = (kind: PowerUpId, target?: number) => {
    const slot = inv.indexOf(kind);
    if (slot >= 0) g.usePowerUp(slot, target);
  };
  // A per-frame chance so weaker CPUs sometimes miss the moment.
  const now = () => Math.random() < keen * 0.5;

  if (inv.includes("rewind") && level !== "easy") {
    // Falling off the course? Rewind!
    if (v.y < -1.5 && p.y < g.balls[me].lastRest[1] - 0.2) {
      use("rewind");
      return;
    }
    // Pulling up somewhere worse than where we started? Have another go.
    if (h < 0.5 && Math.abs(v.y) < 0.3 && isFinite(startDist) && nav.distAt(p.x, p.z) > startDist + 1.5 && now()) {
      use("rewind");
      return;
    }
  }

  if (inv.includes("lightning") && victimsNear(me, p.x, p.z, LIGHTNING_RANGE * 1.6).length && now()) {
    use("lightning");
    return;
  }
  // About to roll right past (or into) someone: light the trail.
  for (const kind of ["fire", "glue"] as PowerUpId[]) {
    if (inv.includes(kind) && h > 1 && victimsNear(me, p.x, p.z, 0.9).length && now()) {
      use(kind);
      return;
    }
  }
  // Slowing down next to someone: arm the bomb so it goes off when we stop.
  if (inv.includes("bomb") && h < 2.2 && victimsNear(me, p.x, p.z, BOMB_RANGE * 1.1).length && now()) {
    use("bomb");
    return;
  }

  // Spring: hop over a cactus / barrel / rock / bunker coming up fast.
  if (inv.includes("spring") && h > 2.5 && Math.abs(v.y) < 0.5) {
    const ux = v.x / h;
    const uz = v.z / h;
    const ahead = Math.min(1.1, h * 0.18);
    const blocked = g.hole.pieces.some((q) => {
      if (q.kind === "post") {
        const dx = q.at[0] - p.x;
        const dz = q.at[2] - p.z;
        const along = dx * ux + dz * uz;
        return along > 0.2 && along < ahead + q.radius && Math.abs(dx * uz - dz * ux) < q.radius + 0.12;
      }
      if (q.kind === "sand") {
        const along = (q.at[0] - p.x) * ux + (q.at[2] - p.z) * uz;
        const off = Math.abs((q.at[0] - p.x) * uz - (q.at[2] - p.z) * ux);
        const r = Math.max(q.radii[0], q.radii[1]);
        return along > r * 0.6 && along < r + ahead && off < r * 0.7;
      }
      return false;
    });
    if (blocked && now()) {
      use("spring");
      return;
    }
  }

  if (inv.includes("magnet")) {
    const d = Math.hypot(p.x - g.hole.cup[0], p.z - g.hole.cup[2]);
    if (d < 2 && h > 1 && now()) use("magnet");
  }
}
