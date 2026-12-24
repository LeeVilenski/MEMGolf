// Ball rules for the station's own pieces. stepBallRules calls stepSpaceRules
// once a physics step for a ball on a space hole. Something taking hold of the
// ball returns a SpaceEvent; spaceScript says where it takes it.
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { AirlockPiece, BubblePiece, CarouselPiece, TetherPiece } from "../holes/spaceTypes";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { BALL_LINEAR_DAMPING, GRAVITY } from "../constants";
import { send } from "../island/late";
import { CASE, FACE, TRODDEN, airlockAt, beltPoint, bubbleAt, bubbleTrip, caseAt, caseNear, chuteAt, contentsOf, facesOf, gateOpen, hatchAt, mirrorTurn, offLine, onTether, podOpen, radarCurve, radarTurn, tetherAngle, tillBlow, trodden, type Face } from "./clock";
import { spaceLive } from "./fx";

/** What can take the ball away (spaceScript says where to)... */
const CARRIED = ["aired", "packed", "flushed", "flattened", "drifted", "bubbled", "hooked", "jolted", "borrowed", "deafened"] as const;
export type SpaceEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about, or gets knocked by it. */
const KNOCKS = ["doored", "obstructed", "occupied", "missed", "closed", "called", "sent", "unswitched", "gated", "splashed", "clanged", "iced", "thawed", "glinted", "echoed", "ketchup", "watered", "roused", "wiped", "reeled", "retuned"] as const;
export type SpaceKnock = (typeof KNOCKS)[number];
/** (These send the ball off some other way: not a bad bounce to be put right.) */
export const SHOVED: ReadonlySet<string> = new Set(["doored", "obstructed", "occupied", "missed", "closed", "gated", "clanged", "glinted", "echoed", "splashed"]);
export const isSpaceCarried = (e: string | null): e is SpaceEvent => CARRIED.includes(e as SpaceEvent);
export const isSpaceKnock = (e: string | null): e is SpaceKnock => KNOCKS.includes(e as SpaceKnock);

/** With the gravity off, a ball floats this far up (over the walls)... */
const FLOAT = 0.62;
/** ...and gets there about this fast. */
const RISE = 2.4;
/** Hit the airlock's far door faster than this and it thinks you're stuck in it: out you go, this fast. */
const SENSOR = { from: 1.3, out: 5 };
/** A ball slower than this in the airlock has as good as stopped. */
const SETTLED = 0.7;

/** A bubble only holds on to a ball slower than this. */
const SINKS = 2.7;
/** A ball of ice thaws if it's this slow, or after this long. */
const RUNNERS = 0.35;
const THAW = { speed: 0.3, secs: 16, sneezed: 6 };
/** How close to the end of the jetty the astronaut can reach a ball: this far off it, and with this far to go round. */
const REACH = { off: 0.6, round: 1.15 };

const inside = ([x1, z1, x2, z2]: readonly [number, number, number, number], x: number, z: number) => x > x1 && x < x2 && z > z1 && z < z2;

/** What slows a ball down here, if it isn't just the floor: a steady drag, and a share of its pace (above 0, that gives back what the air takes). */
export function spaceDrag(st: RuleState, hole: HoleDef, pos: { x: number; y: number; z: number }): { resist: number; back: number } | null {
  // Adrift with the gravity off, or frozen solid: nothing slows it at all.
  if (st.space?.float || st.space?.ice) return { resist: 0, back: BALL_LINEAR_DAMPING };
  for (const p of hole.pieces) {
    if (p.kind === "crops") {
      if (inside(p.field, pos.x, pos.z) && offLine(trodden(p), pos.x, pos.z) > TRODDEN) return { resist: 9, back: -5 };
    } else if (p.kind === "spill" && spaceLive.jinxed && inside(p.over, pos.x, pos.z)) return p.wet ? { resist: 6, back: 0 } : { resist: 0.1, back: BALL_LINEAR_DAMPING * 0.9 };
  }
  return null;
}

/** Off a flat face, at a fraction of the pace. */
function bounceBack(b: RuleBody, r: number, nx: number, nz: number, keep = 0.45) {
  const v = b.linvel();
  const into = v.x * nx + v.z * nz;
  if (into >= 0) return;
  send(b, v.x - nx * into * (1 + keep), v.z - nz * into * (1 + keep), r);
}

/** Off a face that looks along `n`, giving back this much of the pace straight on and along it. */
function turnOff(b: RuleBody, r: number, n: Vec2, off: number, along: number, towards?: Vec2) {
  const v = b.linvel();
  const into = v.x * n[0] + v.z * n[1];
  let x = along * (v.x - into * n[0]) - off * into * n[0];
  let z = along * (v.z - into * n[1]) - off * into * n[1];
  if (towards) {
    // (Dished, just a little: a ball that's nearly right comes off nearer still.)
    const l = Math.hypot(x, z);
    const d = Math.hypot(...towards) || 1;
    const gap = Math.atan2((x * towards[1] - z * towards[0]) / (l * d), (x * towards[0] + z * towards[1]) / (l * d));
    if (Math.abs(gap) < 0.12) {
      const [c, s] = [Math.cos(gap * DISHED), Math.sin(gap * DISHED)];
      [x, z] = [x * c - z * s, x * s + z * c];
    }
  }
  send(b, x, z, r);
}
const DISHED = 0.25;
/** Has the ball come up against this face, `half` either side of its middle? If so it's off again. */
function offFace(b: RuleBody, r: number, pos: { x: number; y: number; z: number }, f: Face, half: number, dt: number, keep: number, next?: Vec2, both = false) {
  const v = b.linvel();
  const [dx, dz] = [pos.x - f.at[0], pos.z - f.at[1]];
  let n = f.n;
  let d = dx * n[0] + dz * n[1];
  // (The back of it's `BACK` behind the front, as far as the middle of a ball's concerned.)
  if (both && d < -BACK / 2) {
    n = [-n[0], -n[1]];
    d = -d - BACK;
  }
  const into = v.x * n[0] + v.z * n[1];
  if (into >= 0 || d < -0.25 || d + into * dt > 0 || Math.abs(dx * n[1] - dz * n[0]) > half + r) return false;
  turnOff(b, r, n, keep, FACE.along, next && n === f.n ? [next[0] - pos.x, next[1] - pos.z] : undefined);
  return true;
}
const BACK = 0.27;

export function stepSpaceRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): SpaceEvent | SpaceKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.space ??= {});
  me.wait = Math.max(0, (me.wait ?? 0) - dt);
  if (speed < 0.2) me.rolled = 0;
  else me.rolled = (me.rolled ?? 0) + dt;

  if (me.float) {
    me.float = Math.max(0, me.float - dt);
    // (Only holding it up. Nothing slows it down: see stepBallRules.)
    if (me.float) {
      b.setLinvel({ x: v.x, y: Math.max(-1, Math.min(RISE, (hole.cup[1] + r + FLOAT - pos.y) * 5)) - GRAVITY * dt, z: v.z }, true);
      st.air = 0.6;
    }
  }

  for (const p of hole.pieces) {
    if (p.kind === "airlock") {
      const [x1, z1, x2, z2] = p.room;
      if (pos.x < x1 || pos.x > x2 || pos.y - r > 1) continue;
      const state = airlockAt(p, time);
      // The far door only ever lets things out.
      const edge = (z: number, open: boolean) => {
        const side = Math.sign(pos.z - z) || 1;
        if (open || v.z * side >= 0 || Math.abs(pos.z - z) > 0.12 + r + Math.abs(v.z) * dt) return false;
        bounceBack(b, r, 0, side);
        return true;
      };
      // (While it's throwing one back out, the near door's open.)
      if (pos.z > z1 && Math.abs(v.z) > SENSOR.from && !me.wait && edge(z1, false)) {
        me.wait = 1.2;
        me.out = true;
        send(b, 0, SENSOR.out, r);
        return "obstructed";
      }
      if (me.out && (!me.wait || pos.z > z2 + 0.4)) me.out = false;
      if (edge(z2, !!me.out || (state.open === "near" && !ctx.gravesShut)) || edge(z1, false)) return speed > 0.8 ? "doored" : null;
      // (Nothing can stay in there: a ball knocked in some other way is blown back out.)
      if (onGround && !me.out && speed < SETTLED && pos.z > z1 && pos.z < z2 + 0.02) return ctx.gravesShut ? "flushed" : "aired";
    } else if (p.kind === "carousel") {
      const [hx, hz] = p.hatch;
      if (Math.abs(pos.z - hz) > p.width / 2 || pos.x < p.edge - 0.6 || pos.x > hx + 1 || pos.y - r > 1 || v.x <= 0) continue;
      if (ctx.gravesShut) {
        if (pos.x + r + v.x * dt < p.edge - 0.1) continue;
        bounceBack(b, r, -1, 0);
        return "closed";
      }
      if (pos.x + r < hx - 0.42) continue;
      // Something's going past: which case is it?
      const near = caseNear(p, p.loop[3] - pos.z, time);
      const hit = Math.abs(near.off) < CASE / 2 + r;
      // (A computer player doesn't know which one's empty.)
      if (hit && contentsOf(near.i) === 0 && !ctx.blind) return "packed";
      bounceBack(b, r, -1, 0, 0.6);
      return hit ? "occupied" : "missed";
    } else if (p.kind === "gravity") {
      if (me.float || me.wait || pos.y - r > 0.6 || Math.abs(pos.z - p.at[2]) > p.width / 2) continue;
      if (v.x < 0.8 || pos.x + r + v.x * dt < p.at[0] - 0.03) continue;
      me.wait = 1;
      me.float = p.secs;
      return "unswitched";
    } else if (p.kind === "button") {
      const [nx, nz] = p.facing;
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const into = -(v.x * nx + v.z * nz);
      if (me.wait || into < 0.4 || Math.abs(dx * nz - dz * nx) > 0.5 || dx * nx + dz * nz > 0.16 + r + into * dt || pos.y - r > 0.6) continue;
      me.wait = 1;
      return p.does;
    } else if (p.kind === "gate") {
      if (gateOpen(p, time) || pos.y - r > 1) continue;
      const [dx, dz] = [p.to[0] - p.from[0], p.to[1] - p.from[1]];
      const l = Math.hypot(dx, dz);
      const off = ((pos.x - p.from[0]) * dz - (pos.z - p.from[1]) * dx) / l;
      const side = Math.sign(off) || 1;
      if (!offFace(b, r, pos, { at: [(p.from[0] + p.to[0]) / 2 + (side * dz * 0.1) / l, (p.from[1] + p.to[1]) / 2 - (side * dx * 0.1) / l], n: [(side * dz) / l, (-side * dx) / l] }, l / 2, dt, 0.5)) continue;
      return speed > 0.8 ? "gated" : null;
    } else if (p.kind === "bubble") {
      if (bubbleTrip(p, time) || ctx.gravesShut || me.wait || pos.y - r > 0.5 || Math.hypot(pos.x - p.dip[0], pos.z - p.dip[1]) > 0.55) continue;
      if (speed < SINKS) return "bubbled";
      me.wait = 1;
      send(b, v.x * 0.8, v.z * 0.8, r);
      return "splashed";
    } else if (p.kind === "crops") {
      const line = trodden(p);
      if (pos.y - r < 0.8) for (const [i, f] of facesOf(line).entries()) if (offFace(b, r, pos, f, 0.95, dt, FACE.off, line[i + 2])) return "clanged";
    } else if (p.kind === "pod") {
      if (!me.ice && spaceLive.jinxed && (me.rolled ?? 0) < 0.1 && speed > 0.5) {
        // Somebody's been sneezing.
        me.rolled = 1;
        me.ice = THAW.sneezed;
        return "iced";
      }
      if (me.ice) {
        me.ice = Math.max(0, me.ice - dt);
        if (speed < THAW.speed || inside(p.lamp, pos.x, pos.z)) me.ice = 0;
        if (!me.ice) return "thawed";
      } else if (podOpen(p, time) && inside(p.room, pos.x, pos.z) && speed > 0.3 && pos.y - r < 0.4) {
        me.ice = THAW.secs;
        // (There are runners in there, which straighten it up a bit.)
        const vx = v.x * RUNNERS;
        const vz = Math.sign(v.z) * Math.sqrt(Math.max(0, speed * speed - vx * vx));
        const mid = (p.room[0] + p.room[2]) / 2;
        b.setTranslation({ x: mid + (pos.x - mid) * RUNNERS, y: pos.y, z: pos.z }, true);
        send(b, vx, vz, r);
        return "iced";
      }
    } else if (p.kind === "mirrors") {
      if (pos.y - r > 1) continue;
      for (const [i, f] of facesOf(p.line).entries()) {
        const turn = mirrorTurn(p, i, time);
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const face: Face = { at: f.at, n: [f.n[0] * c - f.n[1] * s, f.n[0] * s + f.n[1] * c] };
        if (offFace(b, r, pos, face, 0.95, dt, FACE.off, turn ? undefined : p.line[i + 2], true)) return "glinted";
      }
    } else if (p.kind === "tether") {
      if (ctx.gravesShut || me.wait || speed < 1.5) continue;
      const [ex, ez] = onTether(p, p.meet);
      if (Math.hypot(pos.x - ex, pos.z - ez) > REACH.off) continue;
      const gap = Math.atan2(Math.sin(tetherAngle(p, time) - p.meet), Math.cos(tetherAngle(p, time) - p.meet)) * p.r;
      // (On its way out there: not one that's come back off the buffer.)
      if (Math.abs(gap) < REACH.round && v.x * Math.sin(p.meet) - v.z * Math.cos(p.meet) > 0) {
        spaceLive.pace = speed;
        return "hooked";
      }
    } else if (p.kind === "radar") {
      if (pos.y - r > 1) continue;
      // In the dish's own terms: its focus at 0, 0 and its axis straight along z.
      const a = radarTurn(p, time);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [ox, oz] = [pos.x - p.at[0], pos.z - p.at[1]];
      const [x, z] = [ox * c + oz * s, -ox * s + oz * c];
      if (Math.abs(x) > p.half) continue;
      const slope = x / (2 * p.focal);
      const l = Math.hypot(slope, 1);
      const deep = (z - radarCurve(p, x)) / l;
      if (deep > 0 || deep < -0.6) continue;
      const n: Vec2 = [(-slope * c - s) / l, (-slope * s + c) / l];
      b.setTranslation({ x: pos.x - n[0] * deep, y: pos.y, z: pos.z - n[1] * deep }, true);
      if (v.x * n[0] + v.z * n[1] >= 0) continue;
      turnOff(b, r, n, 0.97, 0.99);
      return speed > 0.8 ? "echoed" : null;
    }
  }
  return null;
}

/** Where a ball at (x, z) would be, `d` feet back the way it came. (Never past the tee.) */
export function backAlong(hole: HoleDef, x: number, z: number, d: number, r: number): Vec3 {
  const way = [hole.tee, ...(hole.flyover ?? []), hole.cup];
  let at = 0;
  let near = 0;
  let best = Infinity;
  const legs = way.slice(1).map((b, i) => {
    const a = way[i];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const u = Math.max(0, Math.min(l, ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / l));
    const off = Math.hypot(x - a[0] - ((b[0] - a[0]) * u) / l, z - a[2] - ((b[2] - a[2]) * u) / l);
    if (off < best) [best, near] = [off, at + u];
    at += l;
    return { a, b, l };
  });
  let left = Math.max(0.8, near - d);
  for (const { a, b, l } of legs) {
    if (left > l) {
      left -= l;
      continue;
    }
    const k = left / l;
    // (A bit to one side, so they don't all end up on the same spot.)
    return [a[0] + (b[0] - a[0]) * k + ((Math.abs(x) * 7) % 0.8) - 0.4, a[1] + r + 0.02, a[2] + (b[2] - a[2]) * k + ((Math.abs(z) * 7) % 0.8) - 0.4];
  }
  return [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
}

/** How long a bag somebody's sent takes to land on you. */
export const BAG_FLIGHT = 0.5;

/** How close to the airlock's mark a ball has to stop. */
export const ON_MARK = 0.45;

/** The bubble's ride. */
export const BUBBLE = { sink: 0.5, ride: 2.8, drop: 0.4 };
/** How long the astronaut takes to get hold of a ball, and how high up he carries it. */
export const HOOK = 0.2;
export const CLIP = 0.75;

/** How long each part of a ride takes: the drawing keeps the same time. */
export const BLOW = 0.75;
export const PACK = 0.3;
export const TIP = 0.7;

/** Where the ball goes once something has taken hold of it at `pos`, at physics time `time`. */
export function spaceScript(hole: HoleDef, e: SpaceEvent, pos: { x: number; y: number; z: number }, r: number, time: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  if (e === "aired") {
    const p = hole.pieces.find((q) => q.kind === "airlock") as AirlockPiece;
    const [x1, z1, x2] = p.room;
    const mid = (x1 + x2) / 2;
    const wait = tillBlow(p, time);
    // Straight out from where it's standing, which is only at the cup from the mark. (Too near or too far back and it swirls.)
    const dx = here[0] - p.mark[0];
    const on = Math.hypot(dx, here[2] - p.mark[1]) < ON_MARK;
    const wide = (dx < 0 ? -1 : 1) * Math.max(0.6, Math.abs(dx));
    const settle = (u: number): Vec3 => [here[0], here[1], here[2] - Math.sin(u * 90) * 0.012 * u];
    const view = { from: [mid - 3.6, 3.4, z1 + 6.4] as Vec3, look: [mid, 0.2, z1 + 0.6] as Vec3 };
    return {
      legs: [
        { dur: Math.max(0.05, wait), view, to: here, path: settle, toast: "Please wait for the doors...", sound: "soft" },
        { dur: 0.35, view, to: [here[0], here[1], here[2] + 0.12], sound: "whoosh", shake: 0.05 },
        on
          ? { dur: BLOW, view, to: cup, arc: 0.25, toast: "Mind the gap!", sound: "whoosh" }
          : { dur: BLOW * 0.6, view, to: [p.mark[0] + wide, hole.cup[1] + r + 0.02, hole.cup[2] + 1.3], arc: 0.25, toast: "Blown wide!", sound: "whoosh" },
      ],
      end: on ? "cup" : [0, -5],
    };
  }
  if (e === "packed") {
    const p = hole.pieces.find((q) => q.kind === "carousel") as CarouselPiece;
    const { i } = caseNear(p, hatchAt(p), time);
    const l = (p.loop[2] - p.loop[0] + p.loop[3] - p.loop[1]) * 2;
    const from = caseAt(p, i, time + PACK);
    const go = (((chuteAt(p) - from) % l) + l) % l;
    const ride = (u: number): Vec3 => {
      const { at } = beltPoint(p, from + go * u);
      return [at[0], 0.62, at[1]];
    };
    const [cx, cz] = [(p.loop[0] + p.loop[2]) / 2, (p.loop[1] + p.loop[3]) / 2];
    const view = { from: [cx - 1, 7, cz + 9.5] as Vec3, look: [cx + 0.6, 0, cz] as Vec3 };
    return {
      legs: [
        { dur: PACK, to: ride(0), arc: 0.3, toast: "Checked in!", sound: "wood" },
        { dur: go / p.speed, view, to: ride(1), path: ride },
        { dur: TIP, view, to: cup, arc: 0.7, toast: "Baggage reclaim!", sound: "boing" },
      ],
      end: "cup",
    };
  }
  if (e === "bubbled") {
    const p = hole.pieces.find((q) => q.kind === "bubble") as BubblePiece;
    const from = bubbleAt(p, time);
    const over: Vec3 = [hole.cup[0], 1.75, hole.cup[2]];
    const [x1, z1, x2, z2] = p.galley;
    const view = { from: [(x1 + x2) / 2 + 1, 6, z2 + 8] as Vec3, look: [(x1 + x2) / 2 - 1.5, 0.6, (z1 + z2) / 2 - 1] as Vec3 };
    const waft = (u: number): Vec3 => {
      const k = u * u * (3 - 2 * u);
      return [from[0] + (over[0] - from[0]) * k + Math.sin(u * 7) * 0.5 * Math.sin(Math.PI * u), from[1] + (over[1] - from[1]) * k + Math.sin(Math.PI * u) * 0.7, from[2] + (over[2] - from[2]) * k];
    };
    return {
      legs: [
        { dur: BUBBLE.sink, view, to: from, toast: "Glug!", sound: "splash" },
        { dur: BUBBLE.ride, view, to: over, path: waft, sound: "soft" },
        { dur: BUBBLE.drop, view, to: cup, toast: "Pop!", sound: "splash" },
      ],
      end: "cup",
    };
  }
  if (e === "hooked") {
    const p = hole.pieces.find((q) => q.kind === "tether") as TetherPiece;
    const w = (Math.PI * 2) / p.lap;
    const pace = spaceLive.pace;
    const how = pace < p.jog[0] ? -1 : pace > p.jog[1] ? 1 : 0;
    const t0 = time + HOOK;
    const a0 = tetherAngle(p, t0);
    const turn = Math.PI * 2;
    let sweep = (((a0 - p.drop) % turn) + turn) % turn;
    if (sweep < 1.5) sweep += turn;
    // Too slow and he can't hang on to it; too fast and he can't let go.
    sweep += how * 0.7;
    const up = (a: number): Vec3 => {
      const [x, z] = onTether(p, a);
      return [x, CLIP, z];
    };
    const view = { from: [p.mast[0] + 0.5, 10, p.mast[1] + 13] as Vec3, look: [p.mast[0] + 1, 0, p.mast[1] + 1] as Vec3 };
    const land = how < 0 ? p.early : p.late;
    return {
      legs: [
        { dur: HOOK, view, to: up(a0), toast: "Got it!", sound: "metal" },
        { dur: sweep / w, view, to: up(a0 - sweep), path: (u) => up(a0 - sweep * u), sound: "whoosh" },
        how
          ? { dur: 0.9, view, to: [land[0], r + 0.02, land[1]], arc: 0.6, toast: how < 0 ? "Too slow! He dropped it" : "Too fast! He hung on", sound: "whoosh" }
          : { dur: 0.9, view, to: cup, arc: 0.5, toast: "Perfect jog!", sound: "whoosh" },
      ],
      end: how ? [0, 0] : "cup",
    };
  }
  if (e === "jolted") return { legs: [{ dur: 1.2, to: backAlong(hole, here[0], here[2], 6, r), arc: 0.9, sound: "boing", shake: 0.08 }], end: [0, 0] };
  if (e === "deafened") return { legs: [{ dur: 1.3, to: backAlong(hole, here[0], here[2], 7, r), arc: 0.4, sound: "whoosh", shake: 0.1 }], end: [0, 0] };
  if (e === "borrowed") return { legs: [{ dur: 0.5, to: [here[0], 2.6, here[2]], sound: "metal" }, { dur: 1.8, to: backAlong(hole, here[0], here[2], 9, r), arc: 1.4, sound: "whoosh" }], end: [0, 0] };
  if (e === "flushed") return { legs: [{ dur: 1.1, to: backAlong(hole, here[0], here[2], 6, r), arc: 0.6, toast: "Whoosh!", sound: "whoosh" }], end: [0, 0] };
  if (e === "flattened") return { legs: [{ dur: BAG_FLIGHT, to: [here[0], here[1], here[2]] }, { dur: 0.9, to: backAlong(hole, here[0], here[2], 5, r), arc: 1.1, sound: "thud", shake: 0.1 }], end: [0, 0] };
  // Up, along and down again.
  const to = backAlong(hole, here[0], here[2], 4, r);
  const drift = (u: number): Vec3 => {
    const k = u * u * (3 - 2 * u);
    return [here[0] + (to[0] - here[0]) * k, r + 0.02 + Math.min(1, Math.sin(Math.PI * u) * 1.6) * 0.8, here[2] + (to[2] - here[2]) * k];
  };
  return { legs: [{ dur: 3.4, to, path: drift, sound: "soft" }], end: [0, 0] };
}
