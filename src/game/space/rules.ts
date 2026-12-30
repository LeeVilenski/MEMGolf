// Ball rules for the station's own pieces. stepBallRules calls stepSpaceRules
// once a physics step for a ball on a space hole. Something taking hold of the
// ball returns a SpaceEvent; spaceScript says where it takes it.
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { AirlockPiece, BubblePiece, CarouselPiece, SpacePiece, TetherPiece } from "../holes/spaceTypes";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { BALL_LINEAR_DAMPING, GRAVITY } from "../constants";
import { send } from "../island/late";
import { backAlong, bounceBack, inside, offFace, turnOff } from "./bounce";
import { BOARD, CASE, FACE, TRODDEN, airlockAt, beltPoint, bubbleAt, bubbleTrip, caseAt, caseNear, chuteAt, contentsOf, facesOf, gateOpen, hatchAt, mirrorTurn, offLine, onTether, podOpen, radarCurve, radarTurn, tetherAngle, tillBlow, trodden, type Face } from "./clock";
import { FAR_CARRIED, FAR_KNOCKS, FAR_SHOVED, farScript, isFarCarried, onWarp, stepFarRules, within } from "./far";
import { spaceLive } from "./fx";

/** What can take the ball away (spaceScript says where to)... */
const CARRIED = ["aired", "packed", "flushed", "flattened", "drifted", "bubbled", "hooked", "jolted", "borrowed", "deafened", ...FAR_CARRIED] as const;
export type SpaceEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about, or gets knocked by it. */
const KNOCKS = ["doored", "obstructed", "occupied", "missed", "closed", "called", "sent", "unswitched", "gated", "splashed", "clanged", "iced", "thawed", "glinted", "echoed", "ketchup", "watered", "roused", "wiped", "reeled", "retuned", ...FAR_KNOCKS] as const;
export type SpaceKnock = (typeof KNOCKS)[number];
/** (These send the ball off some other way: not a bad bounce to be put right.) */
export const SHOVED: ReadonlySet<string> = new Set(["unswitched", "doored", "obstructed", "occupied", "missed", "closed", "gated", "clanged", "glinted", "echoed", "splashed", ...FAR_SHOVED]);
export const isSpaceCarried = (e: string | null): e is SpaceEvent => CARRIED.includes(e as SpaceEvent);
export const isSpaceKnock = (e: string | null): e is SpaceKnock => KNOCKS.includes(e as SpaceKnock);

/** With the gravity off, a ball floats this far up (over the walls)... */
const FLOAT = 0.62;
/** ...and gets there about this fast. */
const RISE = 2.4;
/** What the gravity switch gives back of a ball's pace (straight on, and along it), and how much it turns one towards the cup. */
const SWITCH = { off: 0.62, along: 0.96, dish: 0 };
/** How long it's still up for once it's across (long enough to clear the kerb). */
const ACROSS = 0.05;
/** How much of its pace a ball keeps when the gravity comes back on under it. */
const BUMP = 0.6;
/** Hit the airlock's far door faster than this and it thinks you're stuck in it: out you go, this fast. */
const SENSOR = { from: 1.3, out: 5 };
/** A ball slower than this in the airlock has as good as stopped. */
const SETTLED = 0.7;

/** How near the middle of the empty case a ball has to be to go in it, and not off the end of it (of its length). */
const SQUARE = 0.07;
/** A bubble only holds on to a ball slower than this. */
const SINKS = 0.85;
/** A ball of ice thaws if it's this slow, or after this long. */
const RUNNERS = 0.7;
const THAW = { speed: 0.3, secs: 16, sneezed: 6 };
/** How close to the end of the jetty the astronaut can reach a ball: this far off it, and with this far to go round. */
const REACH = { off: 0.25, round: 0.17 };

/** What slows a ball down here, if it isn't just the floor: a steady drag, and a share of its pace (above 0, that gives back what the air takes). */
export function spaceDrag(st: RuleState, hole: HoleDef, pos: { x: number; y: number; z: number }): { resist: number; back: number } | null {
  // Adrift with the gravity off, or frozen solid: nothing slows it at all.
  if (st.space?.float || st.space?.ice || st.space?.leap) return { resist: 0, back: BALL_LINEAR_DAMPING };
  for (const p of hole.pieces) {
    if (p.kind === "crops") {
      if (inside(p.field, pos.x, pos.z) && offLine(trodden(p), pos.x, pos.z) > TRODDEN) return { resist: 9, back: -5 };
    } else if (p.kind === "well") {
      // (Nothing slows it down to start with. It can't go round all day, though.)
      if (onWarp(hole, pos.x, pos.z)) return { resist: 0, back: (st.space?.warp ?? 0) < 9 ? BALL_LINEAR_DAMPING : -0.6 };
    } else if (p.kind === "spill" && spaceLive.jinxed && inside(p.over, pos.x, pos.z)) return p.what === "oil" ? null : p.wet ? { resist: p.what ? 4 : 6, back: 0 } : { resist: 0.1, back: BALL_LINEAR_DAMPING * 0.9 };
  }
  return null;
}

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
    // (There's always gravity on the green: once it's over the shaft, that's that.)
    const shaft = hole.pieces.find((p) => p.kind === "gravity")?.shaft;
    const over = !!shaft && within(shaft, pos.x, pos.z);
    if (me.over && !over) me.float = Math.min(me.float, ACROSS);
    me.over = over;
    me.float = Math.max(0, me.float - dt);
    if (!me.float) me.heavy = true;
    // (Only holding it up. Nothing slows it down: see stepBallRules.)
    if (me.float) {
      b.setLinvel({ x: v.x, y: Math.max(-1, Math.min(RISE, (hole.cup[1] + r + FLOAT - pos.y) * 5)) - GRAVITY * dt, z: v.z }, true);
      st.air = 0.6;
    }
  }

  // Gravity's back, and it comes down with a bump that takes some of its pace.
  if (me.heavy && onGround) {
    me.heavy = false;
    send(b, v.x * BUMP, v.z * BUMP, r);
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
      if (hit && Math.abs(near.off) < CASE * SQUARE && contentsOf(near.i) === 0 && !ctx.blind) return "packed";
      bounceBack(b, r, -1, 0, 0.6);
      return hit ? "occupied" : "missed";
    } else if (p.kind === "gravity") {
      if (me.float || me.wait || pos.y - r > 0.6 || Math.abs(pos.z - p.at[2]) > p.width / 2) continue;
      if (v.x < 0.8 || pos.x + r + v.x * dt < p.at[0] - 0.03) continue;
      me.wait = 1;
      me.float = p.secs;
      // (Off it like a wall, but dished: one that's nearly right goes off nearer to the cup.)
      turnOff(b, r, [-1, 0], SWITCH.off, SWITCH.along, [hole.cup[0] - pos.x, hole.cup[2] - pos.z], SWITCH.dish);
      return "unswitched";
    } else if (p.kind === "button") {
      const [nx, nz] = p.facing;
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const into = -(v.x * nx + v.z * nz);
      if (me.wait || into < 0.4 || Math.abs(dx * nz - dz * nx) > 0.5 || dx * nx + dz * nz > 0.16 + r + into * dt || pos.y - r - p.at[1] > 0.6) continue;
      me.wait = 1;
      return p.does;
    } else if (p.kind === "gate") {
      if (gateOpen(p, time) || pos.y - r > 1 || me.leap) continue;
      const [dx, dz] = [p.to[0] - p.from[0], p.to[1] - p.from[1]];
      const l = Math.hypot(dx, dz);
      const off = ((pos.x - p.from[0]) * dz - (pos.z - p.from[1]) * dx) / l;
      const side = Math.sign(off) || 1;
      if (!offFace(b, r, pos, { at: [(p.from[0] + p.to[0]) / 2 + (side * dz * 0.1) / l, (p.from[1] + p.to[1]) / 2 - (side * dx * 0.1) / l], n: [(side * dz) / l, (-side * dx) / l] }, l / 2, dt, 0.5)) continue;
      return speed > 0.8 ? "gated" : null;
    } else if (p.kind === "bubble") {
      if (bubbleTrip(p, time) || ctx.gravesShut || me.wait || pos.y - r > 0.5 || Math.hypot(pos.x - p.dip[0], pos.z - p.dip[1]) > 0.28) continue;
      if (speed < SINKS) return "bubbled";
      me.wait = 1;
      send(b, v.x * 0.8, v.z * 0.8, r);
      return "splashed";
    } else if (p.kind === "crops") {
      const line = trodden(p);
      if (pos.y - r < 0.8) for (const [i, f] of facesOf(line).entries()) if (offFace(b, r, pos, f, BOARD.crops, dt, FACE.off, line[i + 2], false, -0.85)) return "clanged";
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
        if (offFace(b, r, pos, face, BOARD.mirror, dt, FACE.off, turn ? undefined : p.line[i + 2], true, 0)) return "glinted";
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
    } else {
      const e = stepFarRules(p as SpacePiece, b, st, ctx, onGround, dt);
      if (e) return e;
    }
  }
  return null;
}

/** How long a bag somebody's sent takes to land on you. */
export const BAG_FLIGHT = 0.5;

/** How close to the airlock's mark a ball has to stop. */
export const ON_MARK = 0.28;
/**
 * The air going out of the far door: how fast it sends a ball that's on the mark, how much less for every foot
 * further back, and how much of the way a ball's off to one side it still is by the time it's level with the cup.
 */
const GUST = { speed: 4.4, back: 1.6, wide: 2.2, most: 7, least: 1.6 };

/** The bubble's ride. */
export const BUBBLE = { sink: 0.5, ride: 2.8, drop: 0.4 };
/** How long the astronaut takes to get hold of a ball, and how high up he carries it. */
export const HOOK = 0.2;
export const CLIP = 0.75;
/** At the slow end of a jog: how far a ball flies when he lets go, and how fast it rolls on. Then how much more of each for every foot a second above that. */
const LET_GO = { fly: 3.9, further: 0.35, roll: 4.1, faster: 1.1 };

/** How long each part of a ride takes: the drawing keeps the same time. */
export const PACK = 0.3;
export const TIP = 0.55;
/** The baggage chute: how far along from the corner of the belt the top and the bottom of it are, how high the top is, and how fast a ball's going off the end. */
export const CHUTE = { top: 0.5, foot: 1.85, up: 0.66, speed: 3.4 };

/** Where the ball goes once something has taken hold of it at `pos`, at physics time `time`. */
export function spaceScript(hole: HoleDef, e: SpaceEvent, pos: { x: number; y: number; z: number }, r: number, time: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  if (isFarCarried(e)) return farScript(hole, e, here, r, time);
  if (e === "aired") {
    const p = hole.pieces.find((q) => q.kind === "airlock") as AirlockPiece;
    const [x1, z1, x2] = p.room;
    const mid = (x1 + x2) / 2;
    const wait = tillBlow(p, time);
    // Out through the door, and then it's just a ball rolling at the cup: too far to one side and it's blown wide of
    // it, too far back and there isn't the puff to get it there.
    const dx = here[0] - p.mark[0];
    const on = Math.hypot(dx, here[2] - p.mark[1]) < ON_MARK;
    const speed = Math.max(GUST.least, Math.min(GUST.most, GUST.speed - (here[2] - p.mark[1]) * GUST.back));
    const [ax, az] = [hole.cup[0] + dx * GUST.wide - here[0], hole.cup[2] - here[2]];
    const far = Math.hypot(ax, az);
    const go: Vec2 = [(ax / far) * speed, (az / far) * speed];
    const out = (here[2] - (z1 - 0.35)) / -go[1];
    const settle = (u: number): Vec3 => [here[0], here[1], here[2] - Math.sin(u * 90) * 0.012 * u];
    const view = { from: [mid - 3.6, 3.4, z1 + 6.4] as Vec3, look: [mid, 0.2, z1 + 0.6] as Vec3 };
    return {
      legs: [
        { dur: Math.max(0.05, wait), view, to: here, path: settle, toast: "Please wait for the doors...", sound: "soft" },
        { dur: 0.35, to: here, path: (u) => [here[0], here[1], here[2] + Math.sin(Math.PI * u) * 0.12], view, sound: "whoosh", shake: 0.05 },
        { dur: out, view, to: [here[0] + go[0] * out, hole.cup[1] + r + 0.01, here[2] + go[1] * out], toast: on ? "Mind the gap!" : "Not on the footprints!", sound: "doors" },
      ],
      end: go,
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
    const slide = (u: number): Vec3 => [p.loop[2] + CHUTE.top + (CHUTE.foot + 0.1 - CHUTE.top) * u, r + 0.02 + CHUTE.up * (1 - u), p.loop[3]];
    const [cx, cz] = [(p.loop[0] + p.loop[2]) / 2, (p.loop[1] + p.loop[3]) / 2];
    const view = { from: [cx - 1, 7, cz + 9.5] as Vec3, look: [cx + 0.6, 0, cz] as Vec3 };
    return {
      legs: [
        { dur: PACK, to: ride(0), arc: 0.3, toast: "Checked in!", sound: "wood" },
        { dur: go / p.speed, view, to: ride(1), path: ride },
        { dur: 0.25, view, to: slide(0), arc: 0.15, toast: "Baggage reclaim!", sound: "wood" },
        { dur: TIP, view, to: slide(1), path: (u) => slide(u * (0.45 + 0.55 * u)), sound: "soft" },
      ],
      // (And off the end of the chute, across the floor to the cup.)
      end: [CHUTE.speed, 0],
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
        { dur: BUBBLE.sink, view, to: from, toast: "Glug!", sound: "glug" },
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
    // (Only at a crawl does he lose hold of it, and only flat out can't he let go.)
    const how = pace < p.hold[0] ? -1 : pace > p.hold[1] ? 1 : 0;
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
    // He lets go of it as fast as it came: that's how far it flies, and how fast it rolls on from there.
    const from = up(p.drop);
    const l = Math.hypot(cup[0] - from[0], cup[2] - from[2]);
    const way: Vec2 = [(cup[0] - from[0]) / l, (cup[2] - from[2]) / l];
    const fly = LET_GO.fly + (pace - p.jog[0]) * LET_GO.further;
    const on = Math.max(1, LET_GO.roll + (pace - p.jog[0]) * LET_GO.faster);
    return {
      legs: [
        { dur: HOOK, view, to: up(a0), toast: "Got it!", sound: "metal" },
        { dur: sweep / w, view, to: up(a0 - sweep), path: (u) => up(a0 - sweep * u), sound: "whoosh" },
        how
          ? { dur: 0.9, view, to: [land[0], r + 0.02, land[1]], arc: 0.6, toast: how < 0 ? "Too slow! He dropped it" : "Too fast! He hung on", sound: "whoosh" }
          : { dur: fly / pace, view, to: [from[0] + way[0] * fly, hole.cup[1] + r + 0.02, from[2] + way[1] * fly], arc: 0.35, toast: pace < p.jog[0] ? "A bit slow..." : pace > p.jog[1] ? "A bit quick!" : "Perfect jog!", sound: "whoosh" },
      ],
      end: how ? [0, 0] : [way[0] * on, way[1] * on],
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
