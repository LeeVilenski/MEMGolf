// Ball rules for the last nine: the Moon, the visitors and everything after
// that. (rules.ts calls in here for any piece it doesn't know.)
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { AbductorPiece, CorePiece, InvadersPiece, RaftPiece, RocketPiece, SpacePiece, WellPiece } from "../holes/spaceTypes";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { BALL_LINEAR_DAMPING, GRAVITY } from "../constants";
import { find, send } from "../island/late";
import { backAlong, bounceBack, inside, offFace } from "./bounce";
import { BOARD, BURN, CLOAK, FACE, FLAG_ON, SAUCER_UP, beamOn, coverUp, crackTurn, facesOf, flagTurn, marching, raftAt, roamerAt, saucerAt, sinceZero, trodden, wellAt } from "./clock";
import { spaceLive } from "./fx";

/** What can take the ball away... */
export const FAR_CARRIED = ["flagged", "ignited", "shooed", "beamed", "rustled", "escorted", "scooped", "netted", "cracked", "rocked", "spaghettified", "podded"] as const;
export type FarEvent = (typeof FAR_CARRIED)[number];
export const isFarCarried = (e: string): e is FarEvent => FAR_CARRIED.includes(e as FarEvent);
/** ...what only knocks it about, or gets knocked by it... */
export const FAR_KNOCKS = ["leapt", "decloaked", "bonked", "oiled", "noted", "offkey", "pressed", "covered", "cancelled", "steamed", "held", "dusted", "slicked", "jarred", "taunted", "nudged", "wound"] as const;
/** ...and which of those send it off some other way. */
export const FAR_SHOVED = ["leapt", "decloaked", "bonked", "noted", "offkey", "pressed", "covered"] as const;

/** On the Moon a ball comes down at a sixth of the usual rate, and leaves a ramp going up this much for every foot along. */
const MOON = GRAVITY / 6;
const LIP = 0.42;
/** A ball slower than this has as good as stopped. */
const STOPPED = 0.25;

export const within = (o: Vec2[], x: number, z: number) => {
  let on = false;
  o.forEach(([ax, az], i) => {
    const [bx, bz] = o[(i + 1) % o.length];
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
  });
  return on;
};

/** Seconds from the ball stopping in the middle of the asteroid to the bang. */
export const FUSE = 1.5;
/** An alien, half as wide and half as deep as this. */
export const ALIEN = { x: 0.6, z: 0.4 };
/** How near the red saucer has to be to a ball in the air. */
const SCOOP = 0.28;
/** A ball faster than this isn't standing still enough to be beamed up. */
const GRAZING = 3;

export function stepFarRules(p: SpacePiece, b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): FarEvent | (typeof FAR_KNOCKS)[number] | "clanged" | "gated" | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.space ??= {});
  const low = pos.y - r;

  if (p.kind === "leap") {
    const [dx, dz] = [pos.x - p.at[0], pos.z - p.at[1]];
    const on = dx * p.dir[0] + dz * p.dir[1];
    const off = Math.abs(dx * p.dir[1] - dz * p.dir[0]);
    if (me.leap) {
      // (Whichever ramp it came off, only the first of them looks after it.)
      if (p !== hole.pieces.find((q) => q.kind === "leap")) return null;
      const [vx, vz] = me.leap;
      if ((onGround && v.y <= 0.05) || Math.hypot(v.x - vx, v.z - vz) > 0.5) {
        me.leap = undefined;
        return null;
      }
      const lander = hole.pieces.find((q) => q.kind === "lander");
      if (p.flag && lander?.kind === "lander" && flagTurn(lander, time) < FLAG_ON) {
        const [fx, fz] = [pos.x - p.flag.at[0], pos.z - p.flag.at[1]];
        const past = fx * p.dir[0] + fz * p.dir[1];
        if (past > -0.1 && past < 0.35 && Math.abs(fx * p.dir[1] - fz * p.dir[0]) < p.flag.half + r && low > p.flag.low - r && low < p.flag.high) return "flagged";
      }
      // (Nothing slows it down up there, either.)
      const k = Math.exp(BALL_LINEAR_DAMPING * dt);
      b.setLinvel({ x: vx * k, y: (v.y + (MOON - GRAVITY) * dt) * k, z: vz * k }, true);
      st.air = 0.3;
      return null;
    }
    const along = v.x * p.dir[0] + v.z * p.dir[1];
    if (!onGround || off > p.half || along < 1.5 || along < speed * 0.9 || on < -along * dt - 0.02 || on > 0.2) return null;
    me.leap = [v.x, v.z];
    b.setLinvel({ x: v.x, y: along * LIP, z: v.z }, true);
    st.air = 0.3;
    return "leapt";
  }
  if (p.kind === "deflector") {
    if (low > 0.9) return null;
    return offFace(b, r, pos, facesOf(p.line)[0], p.half, dt, FACE.off, p.line[2], false, p.look === "drum" ? 0 : 0.35) && speed > 0.6 ? "clanged" : null;
  }
  if (p.kind === "rocket") {
    if (Math.hypot(pos.x - p.pad[0], pos.z - p.pad[1]) > p.r + 0.9 || low > 0.5) return null;
    const near = Math.hypot(pos.x - p.pad[0], pos.z - p.pad[1]) < p.r;
    const s = sinceZero(p, time);
    if (near && ctx.fire && speed < 9 && (s < BURN || (speed < STOPPED && p.period - s < 1.2))) return "ignited";
    return onGround && speed < STOPPED ? "shooed" : null;
  }
  if (p.kind === "cloak") {
    // (A computer player hasn't seen the footprints.)
    if (ctx.blind || low > 1.3) return null;
    const line = trodden(p);
    const f = facesOf(line)[0];
    const [dx, dz] = [pos.x - f.at[0] + f.n[0] * CLOAK.back, pos.z - f.at[1] + f.n[1] * CLOAK.back];
    if (Math.hypot(dx, dz) > CLOAK.r + 0.4) return null;
    if (Math.abs(dx * f.n[1] - dz * f.n[0]) < CLOAK.half && dx * f.n[0] + dz * f.n[1] > 0)
      return offFace(b, r, pos, f, CLOAK.half, dt, FACE.off, line[2], false, 0) ? "decloaked" : null;
    const d = Math.hypot(dx, dz) || 1;
    if (d > CLOAK.r || v.x * dx + v.z * dz >= 0) return null;
    bounceBack(b, r, dx / d, dz / d, 0.7);
    return "decloaked";
  }
  if (p.kind === "roamer") {
    if (low > 1) return null;
    const [x, z] = roamerAt(p, time);
    const [dx, dz] = [pos.x - x, pos.z - z];
    const d = Math.hypot(dx, dz) || 1e-3;
    if (d > p.r + r) return null;
    const [nx, nz] = [dx / d, dz / d];
    b.setTranslation({ x: x + nx * (p.r + r + 0.002), y: pos.y, z: z + nz * (p.r + r + 0.002) }, true);
    // (It's going somewhere, too.)
    const [ax, az] = roamerAt(p, time - dt);
    const [mx, mz] = [(x - ax) / dt, (z - az) / dt];
    const into = (v.x - mx) * nx + (v.z - mz) * nz;
    if (into >= 0) return null;
    send(b, v.x - nx * into * 1.65, v.z - nz * into * 1.65, r);
    return -into > 0.5 ? "bonked" : null;
  }
  if (p.kind === "abductor") {
    const [ox, oz, rx, rz] = p.oil;
    if (!me.oily && onGround && ((pos.x - ox) / rx) ** 2 + ((pos.z - oz) / rz) ** 2 < 1) {
      me.oily = true;
      return "oiled";
    }
    return me.oily && beamOn(p, time) && speed < GRAZING && onGround && Math.hypot(pos.x - p.at[0], pos.z - p.at[1]) < p.r ? "beamed" : null;
  }
  if (p.kind === "spill") return p.what === "oil" && spaceLive.jinxed && speed > 1 && onGround && inside(p.over, pos.x, pos.z) ? "rustled" : null;
  if (p.kind === "tune") {
    const line = trodden(p);
    if (low < 1)
      for (const [i, f] of facesOf(line).entries()) {
        const right = (me.tune ?? 0) === i;
        if (!offFace(b, r, pos, f, BOARD.tune, dt, 0.97, right ? line[i + 2] : undefined, true, 0.05)) continue;
        me.tune = right ? i + 1 : -1;
        return right ? "noted" : "offkey";
      }
    const [a, c] = p.door;
    if (me.tune !== 3 && low < 1.5) {
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const n: Vec2 = [(c[1] - a[1]) / l, (a[0] - c[0]) / l];
      const mid: Vec2 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      const side = Math.sign((pos.x - mid[0]) * n[0] + (pos.z - mid[1]) * n[1]) || 1;
      const face = { at: [mid[0] + side * n[0] * 0.15, mid[1] + side * n[1] * 0.15] as Vec2, n: [n[0] * side, n[1] * side] as Vec2 };
      if (offFace(b, r, pos, face, l / 2, dt, 0.5)) return speed > 0.8 ? "gated" : null;
    }
    return onGround && speed < STOPPED && within(p.hall, pos.x, pos.z) ? "escorted" : null;
  }
  if (p.kind === "invaders") {
    if (!inside(p.hall, pos.x, pos.z)) return null;
    const red = saucerAt(p, time);
    if (red !== null && low > 0.45 && Math.hypot(pos.x - red, pos.z - p.saucer.z) < SCOOP) return "scooped";
    if (low < 0.9) {
      const by = marching(time);
      for (const z of p.rows) if (Math.abs(pos.z - z) < ALIEN.z + r) for (const x of p.cols) if (Math.abs(pos.x - x - by) < ALIEN.x + r) return "netted";
    }
    return onGround && speed < STOPPED ? "netted" : null;
  }
  if (p.kind === "core") return ctx.bomb && onGround && speed < 0.35 && Math.hypot(pos.x - p.at[0], pos.z - p.at[1]) < p.r ? "cracked" : null;
  if (p.kind === "raft") return !me.wait && onGround && raftAt(p, time) < 0.01 && speed < 4.5 && Math.hypot(pos.x - p.from[0], pos.z - p.from[1]) < 0.95 ? "rocked" : null;
  if (p.kind === "well") {
    if (Math.hypot(pos.x - p.disc[0], pos.z - p.disc[1]) > p.rim + 1 || !onWarp(hole, pos.x, pos.z)) return null;
    const { at, pull } = wellAt(p);
    const [dx, dz] = [at[0] - pos.x, at[1] - pos.z];
    const d = Math.hypot(dx, dz);
    if (d < p.r) return "spaghettified";
    me.warp = (me.warp ?? 0) + dt;
    const a = (pull / (d * d + 1) / d) * dt;
    const now = { x: v.x + dx * a, z: v.z + dz * a };
    // It's all happened before: a ball that's as good as on the way that shot went is drawn on to it.
    // (A computer player hasn't been watching.)
    const way = wellAt(p).ghost;
    if (way.length > 9 && !ctx.blind) {
      const near = onTrack(way, pos.x, pos.z, v.x, v.z);
      if (near) {
        const [nx, nz] = [-near.dir[1], near.dir[0]];
        const push = -(near.off * TRACK.pull + (now.x * nx + now.z * nz) * TRACK.hold) * dt;
        const pace = Math.exp((near.speed / Math.max(0.5, speed) - 1) * TRACK.pace * dt);
        now.x = now.x * pace + nx * push;
        now.z = now.z * pace + nz * push;
      }
    }
    b.setLinvel({ x: now.x, y: v.y, z: now.z }, true);
    return null;
  }
  if (p.kind === "alarm") {
    if (low > 1) return null;
    const f = facesOf(p.line)[0];
    const into = -(v.x * f.n[0] + v.z * f.n[1]);
    if (offFace(b, r, pos, f, BOARD.alarm, dt, FACE.off, p.line[2], false, 0)) {
      if (!coverUp(p, time) || into < p.push) return speed > 0.6 ? "covered" : null;
      me.alarm = time + p.hatch.secs;
      return "pressed";
    }
    const { z, x1, x2 } = p.hatch;
    if (pos.x > x1 && pos.x < x2 && pos.z > z - 0.3 && v.z < 0 && pos.z + v.z * dt < z + 0.17 + r) {
      if (me.alarm && me.alarm > time) return "podded";
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "gated" : null;
    }
    if (me.alarm && time > me.alarm) {
      me.alarm = undefined;
      return "cancelled";
    }
  }
  return null;
}

/** How wide of the way the shot went still counts, and how firmly it's drawn in. */
const TRACK = { wide: 0.22, turn: 0.97, pull: 3, hold: 1.2, pace: 0.35 };
/** Where a ball going like this is on the ghost's way, if it's near enough to it: how far to one side, which way it goes there, and how fast. */
function onTrack(way: Vec2[], x: number, z: number, vx: number, vz: number) {
  const s = Math.hypot(vx, vz) || 1;
  let best: { off: number; dir: Vec2; speed: number } | null = null;
  let gap = TRACK.wide;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
    const dir: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const u = (x - a[0]) * dir[0] + (z - a[1]) * dir[1];
    if (u < -0.05 || u > l + 0.05 || (vx * dir[0] + vz * dir[1]) / s < TRACK.turn) continue;
    const off = (z - a[1]) * dir[0] - (x - a[0]) * dir[1];
    if (Math.abs(off) < gap) [best, gap] = [{ off, dir, speed: l / 0.1 }, Math.abs(off)];
  }
  return best;
}

/** Is it on the bent bit of space? */
export function onWarp(hole: HoleDef, x: number, z: number) {
  const f = hole.pieces.find((q) => q.kind === "floor" && q.surface === "warp");
  return f?.kind === "floor" && !!f.shape && within(f.shape, x, z);
}

/** How long each part of a ride takes: the drawing keeps the same time. */
export const BEAM = { up: 1.6, across: 1.7, down: 1.3 };
export const EXHAUST = 0.8;
/** How near the middle of the pad a ball wants to be (it's marked). */
export const BULLSEYE = 0.35;
/** Out of the exhaust: how far a ball flies and how high, how fast it rolls on (and how much more for every foot nearer the pipe), and how far round it's sent (radians) for every foot from the middle. */
const BLAST = { fly: 8.5, arc: 1.5, speed: 5, nearer: 0.7, askew: 0.046 };
export const POD = { in: 0.45, lap: 5.2, land: 0.9 };
export const SPLIT = 0.9;
/** Out of the crack: how fast a ball's rolling when it comes down, how far on to the course that is, and how much of the way it was off the middle counts. */
const SHARD = { speed: 3.2, on: 0.9, askew: 0.5 };
/** The crack's as good as pointing at the cup if it's this near (radians). */
export const LINED_UP = 0.022;

/** How far along this way, from `from` on, a ball blown out of the middle comes down on the course: just inside the first lane that's there. Null if there isn't one. */
function landing(hole: HoleDef, along: (d: number) => Vec2, from: number): number | null {
  const clear = ([x, z]: Vec2) =>
    hole.pieces.some((p) => p.kind === "floor" && p.shape && within(p.shape, x, z)) &&
    hole.pieces.every((p) => {
      if (p.kind !== "wall") return true;
      const [dx, dz] = [p.to[0] - p.from[0], p.to[1] - p.from[1]];
      const u = Math.max(0, Math.min(1, ((x - p.from[0]) * dx + (z - p.from[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - p.from[0] - dx * u, z - p.from[1] - dz * u) > (p.thickness ?? 0.3) / 2 + 0.2;
    });
  let first: number | null = null;
  for (let d = from; d < 20; d += 0.05) {
    const ok = clear(along(d));
    if (first === null) {
      // (Past the wall round the crater.)
      if (ok) first = d;
    } else if (!ok) {
      if (d - first > 0.6) return Math.min(first + SHARD.on, (first + d) / 2);
      first = null;
    }
  }
  return null;
}

/** Where the ball goes once something out here has taken hold of it. */
export function farScript(hole: HoleDef, e: FarEvent, here: Vec3, r: number, time: number): HauntScript {
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const on = ([x, z]: Vec2): Vec3 => [x, r + 0.02, z];
  const one = (leg: Leg, end: HauntScript["end"] = [0, 0]): HauntScript => ({ legs: [leg], end });
  if (e === "flagged") return { legs: [{ dur: 0.18, to: here, toast: "One giant leap!", sound: "soft" }, { dur: 0.45, to: [cup[0], here[1], cup[2]], path: (u) => [here[0] + (cup[0] - here[0]) * u, here[1] + (cup[1] - here[1]) * u * u, here[2] + (cup[2] - here[2]) * u] }], end: "cup" };
  if (e === "ignited") {
    const p = find(hole, "rocket") as RocketPiece;
    const s = sinceZero(p, time);
    const wait = s < BURN ? 0.05 : p.period - s;
    // Down the pipe, over the boulders and on to the floor, and it rolls from there. From the middle of the pad it comes
    // out straight at the cup; from anywhere else it comes out at an angle.
    const vent: Vec3 = [p.vent[0], 0.6, p.vent[1]];
    const a = Math.atan2(cup[2] - vent[2], cup[0] - vent[0]) + (here[2] - p.pad[1]) * BLAST.askew;
    const land = on([vent[0] + Math.cos(a) * BLAST.fly, vent[2] + Math.sin(a) * BLAST.fly]);
    // (The nearer the pipe, the harder it's blown.)
    const speed = BLAST.speed + (here[0] - p.pad[0]) * BLAST.nearer;
    const view = { from: [p.pad[0] + 9, 6.5, p.pad[1] + 13] as Vec3, look: [p.pad[0] + 6, 0.8, p.pad[1]] as Vec3 };
    return {
      legs: [
        { dur: wait, view, to: here, toast: "Main engines go!", sound: "whoosh" },
        { dur: 0.7, view, to: [here[0], here[1] + 0.25, here[2]], path: (u) => [here[0] + Math.sin(u * 60) * 0.05, here[1] + 0.25 * u, here[2] + Math.cos(u * 47) * 0.05], sound: "bang", shake: 0.35 },
        { dur: 0.15, view, to: vent, sound: "whoosh" },
        { dur: EXHAUST, view, to: land, arc: BLAST.arc, toast: "We have lift-off!", sound: "whoosh", shake: 0.2 },
      ],
      end: [Math.cos(a) * speed, Math.sin(a) * speed],
    };
  }
  if (e === "shooed") return one({ dur: 1.3, to: on((find(hole, "rocket") as RocketPiece).out), arc: 3, toast: "Clear the pad, please", sound: "thud" });
  if (e === "beamed") {
    const p = find(hole, "abductor") as AbductorPiece;
    const top: Vec3 = [p.at[0], 4.6, p.at[1]];
    const mid = [(p.at[0] + cup[0]) / 2, 0, (p.at[1] + cup[2]) / 2];
    const view = { from: [mid[0] + 9, 9, mid[2] + 15] as Vec3, look: [mid[0], 1.2, mid[2]] as Vec3 };
    return {
      legs: [
        { dur: BEAM.up, view, to: top, path: (u) => [here[0] + (top[0] - here[0]) * u + Math.sin(u * 12) * 0.2 * (1 - u), here[1] + (top[1] - here[1]) * u * u, here[2] + (top[2] - here[2]) * u + Math.cos(u * 12) * 0.2 * (1 - u)], toast: "Moo?", sound: "whoosh" },
        { dur: BEAM.across, view, to: [cup[0], 4.6, cup[2]], sound: "soft" },
        { dur: BEAM.down, view, to: cup, path: (u) => [cup[0], 4.6 + (cup[1] - 4.6) * u, cup[2]], toast: "Wrong cow!", sound: "whoosh" },
      ],
      end: "cup",
    };
  }
  if (e === "rustled") return { legs: [{ dur: 0.9, to: [here[0], 4, here[2]], toast: "Moo! They think you're a cow", sound: "whoosh" }, { dur: 1.4, to: backAlong(hole, here[0], here[2], 9, r), arc: 0.5, sound: "soft" }], end: [0, 0] };
  if (e === "escorted") {
    const t = find(hole, "tune");
    return one({ dur: 1.8, to: on(t.out), arc: 2.4, toast: "They show you out. Politely", sound: "soft" });
  }
  if (e === "scooped") {
    const p = find(hole, "invaders") as InvadersPiece;
    const x = saucerAt(p, time) ?? here[0];
    const z = p.saucer.z;
    const land: Vec3 = [cup[0], SAUCER_UP + 0.1, cup[2]];
    const curve = (u: number): Vec3 => {
      // Along to the end of the hall, and round over the last lane.
      const [ax, bx] = [p.hall[2] - 1, cup[0]];
      const l1 = Math.max(0.1, ax - x);
      const l2 = 3.4;
      const l3 = Math.max(0.1, cup[2] - z - 2.2);
      let d = u * (l1 + l2 + l3);
      if (d < l1) return [x + d, land[1], z];
      if ((d -= l1) < l2) {
        const a = ((d / l2) * Math.PI) / 2;
        return [ax + Math.sin(a) * (bx - ax), land[1], z + (1 - Math.cos(a)) * 2.2];
      }
      return [bx, land[1], z + 2.2 + (d - l2)];
    };
    const view = { from: [p.hall[2] - 3, 11, p.hall[3] + 5] as Vec3, look: [p.hall[2] - 1, 0.5, z + 4] as Vec3 };
    return {
      legs: [
        { dur: 0.25, to: curve(0), toast: "Bonus!", sound: "boing" },
        { dur: 3, view, to: curve(1), path: curve, sound: "whoosh" },
        { dur: 0.5, view, to: cup, toast: "300 points", sound: "bell" },
      ],
      end: "cup",
    };
  }
  if (e === "netted") return one({ dur: 1.7, to: on((find(hole, "invaders") as InvadersPiece).out), arc: 1.6, toast: "Got it! They'd like you to try again", sound: "zap" });
  if (e === "cracked") {
    const p = find(hole, "core") as CorePiece;
    const turn = crackTurn(p, time + FUSE);
    const good = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < LINED_UP;
    const a = Math.atan2(cup[2] - p.at[1], cup[0] - p.at[0]) + turn;
    const way: Vec2 = [Math.cos(a), Math.sin(a)];
    // (Not quite in the middle, and it doesn't come out quite down the middle.)
    const off = ((here[2] - p.at[1]) * way[0] - (here[0] - p.at[0]) * way[1]) * SHARD.askew;
    const along = (d: number): Vec2 => [p.at[0] + way[0] * d - way[1] * off, p.at[1] + way[1] * d + way[0] * off];
    const down = landing(hole, along, p.r + 3);
    const view = { from: [p.at[0] - 3, 14, p.at[1] + 17] as Vec3, look: [p.at[0] + 3, 0, p.at[1] + 2] as Vec3 };
    const tick: Leg = { dur: FUSE, view, to: here, path: (u) => [here[0], here[1] + Math.abs(Math.sin(u * 14)) * 0.03 * u, here[2]], toast: "Tick, tick, tick...", sound: "soft" };
    const [x, z] = along(down ?? 13);
    const bang: Leg = { dur: SPLIT, view, to: down === null ? [x, -0.2, z] : on([x, z]), arc: 1.6, toast: good ? "Cracked it!" : "Wrong way!", sound: "bang", shake: 0.5 };
    return { legs: [tick, bang], end: down === null ? "lost" : [way[0] * SHARD.speed, way[1] * SHARD.speed], lost: "Blown off the course!" };
  }
  if (e === "rocked") {
    const p = find(hole, "raft") as RaftPiece;
    const s = ((time % p.period) + p.period) % p.period;
    const deck = (u: number): Vec3 => [p.from[0] + (p.to[0] - p.from[0]) * u, r + 0.34, p.from[1] + (p.to[1] - p.from[1]) * u];
    const cross = p.period / 2 - p.wait;
    return {
      legs: [
        { dur: 0.3, to: deck(0), arc: 0.3, toast: "All aboard", sound: "stone" },
        { dur: Math.max(0.05, p.wait - s - 0.3), to: deck(0) },
        { dur: cross, to: deck(1), path: (u) => deck(u * u * (3 - 2 * u)), sound: "whoosh" },
        { dur: 0.4, to: on([p.to[0] + 0.9, p.to[1] + 1.2]), arc: 0.3 },
      ],
      end: [0, 0],
    };
  }
  if (e === "spaghettified") {
    const { at } = wellAt(find(hole, "well") as WellPiece);
    const a0 = Math.atan2(here[2] - at[1], here[0] - at[0]);
    const d0 = Math.hypot(here[2] - at[1], here[0] - at[0]);
    return { legs: [{ dur: 1.1, to: [at[0], -1.6, at[1]], path: (u) => [at[0] + Math.cos(a0 + u * u * 14) * d0 * (1 - u), here[1] - u * u * 1.7, at[1] + Math.sin(a0 + u * u * 14) * d0 * (1 - u)], sound: "whoosh" }], end: "lost", lost: "Past the event horizon!" };
  }
  // The pod: out of the hatch, once round everything, and in by the shuttle bay.
  const x = here[0];
  const z = here[2];
  const out: Vec3 = [x, 0.5, z - 1.6];
  const [mx, mz] = [hole.cup[0] - 13, hole.cup[2] - 9];
  const from = Math.atan2(out[2] - mz, out[0] - mx);
  const to = Math.atan2(cup[2] - mz, cup[0] - mx) + Math.PI * 2;
  const lap = (u: number): Vec3 => {
    const k = u * u * (3 - 2 * u);
    const a = from + (to - from) * k;
    const swell = Math.sin(Math.PI * u);
    const d = Math.hypot(out[0] - mx, out[2] - mz) * (1 - k) + Math.hypot(cup[0] - mx, cup[2] - mz) * k + swell * 11;
    return [mx + Math.cos(a) * d, 0.5 + swell * 4.5 + k * 1.6, mz + Math.sin(a) * d];
  };
  const wide = { from: [mx + 2, 36, mz + 50] as Vec3, look: [mx + 1, 1, mz + 1] as Vec3 };
  return {
    legs: [
      { dur: POD.in, view: wide, to: out, toast: "Escape pod away!", sound: "bang", shake: 0.3 },
      { dur: POD.lap, view: wide, to: lap(1), path: lap, sound: "whoosh" },
      { dur: POD.land, view: wide, to: cup, toast: "The pod has landed!", sound: "thud", shake: 0.1 },
    ],
    end: "cup",
  };
}
