// Ball rules for the theatre's own pieces. stepBallRules calls stepTheatreRules
// once a physics step for a ball on a theatre hole. Something taking hold of
// the ball returns a TheatreEvent; theatreScript says where it takes it.
import type { HoleDef, Piece, Vec3 } from "../holes/types";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { CarpetPiece, TheatrePiece } from "../holes/theatreTypes";
import { ACT_CARRIED, ACT_KNOCKS, actScript, stepAct, type ActEvent, type How } from "./acts";
import { LATE_CARRIED, LATE_KNOCKS, isLate, lateScript, stepLate, type LateEvent } from "./late";
import { carpetAt, ringAt, rollRadius, type CarpetNow } from "./clock";

/** What can take the ball away (theatreScript says where to)... */
const CARRIED = ["drawn", "spilled", "winched", ...ACT_CARRIED, ...LATE_CARRIED] as const;
export type TheatreEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about, or that it only sets off. */
const KNOCKS = ["bundled", "stepped", "flashed", "rang", "cranked", "clipped", ...ACT_KNOCKS, ...LATE_KNOCKS] as const;
export type TheatreKnock = (typeof KNOCKS)[number];
export const isTheatreCarried = (e: string | null): e is TheatreEvent => CARRIED.includes(e as TheatreEvent);
export const isTheatreKnock = (e: string | null): e is TheatreKnock => KNOCKS.includes(e as TheatreKnock);

/** The ride up, and off. */
export const RIDE = { up: 2.1, over: 1.4, off: 0.6, roll: 3.6 };
export const SLAP = { hit: 0.12, along: 1.5 };
/** How much of its pace a ball brings back off a bare step. */
const RISER = 0.4;

export const findPiece = <K extends Piece["kind"]>(hole: HoleDef, kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<Piece, { kind: K }> | undefined;

function shove(b: RuleBody, x: number, y: number, z: number, r: number) {
  b.setLinvel({ x, y, z }, true);
  b.setAngvel({ x: z / r, y: 0, z: -x / r }, true);
}

/** The steps' risers (z), from the bottom up. */
export const risers = (p: { foot: number; top: number }) => [0, 1, 2, 3, 4, 5].map((i) => p.foot + ((p.top - p.foot) * i) / 6);

/** Up at the doors, the carpet's lifted over a ball that's all but stopped, and over any ball on its way back. */
export const carpetSpares = (p: CarpetPiece, c: CarpetNow, z: number, speed: number) => z < p.top && (c.phase === "roll" || speed < 1.5);

/** Is a ball here in front of the drawer? How: straight down the counter, or off to one side of it. */
export function atDrawer(p: Extract<Piece, { kind: "till" }>, pos: { x: number; y: number; z: number }, r: number): "true" | "wide" | null {
  const off = Math.abs(pos.z - p.at[2]);
  if (pos.x < p.at[0] - 0.2 || pos.x > p.at[0] + p.reach + r || off > p.half + r || pos.y - r > p.at[1] + 0.6) return null;
  return off < p.true ? "true" : "wide";
}

/** The auditorium's and the stage's (theatre/acts.ts; from the stage door on, it's theatre/late.ts). */
const ACTS = new Set<Piece["kind"]>(["rows", "glasses", "slide", "baron", "boat", "sawbox", "prompt"]);

export function stepTheatreRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): TheatreEvent | TheatreKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.house ??= {});
  /** Something it can only set off once in a while. */
  const again = time - (me.tapped ?? -9) > 1.2;
  for (const p of hole.pieces) {
    if (p.kind === "carpet") {
      if (Math.abs(pos.x - p.x) > p.stepsWidth / 2 || pos.z > p.from + 1 || pos.z < p.to - 1) continue;
      const c = carpetAt(p, time);
      const under = Math.abs(pos.x - p.x) < p.width / 2 + r * 0.5;
      const floorY = pos.z > p.foot ? p.low : pos.z < p.top ? p.high : p.low + ((p.foot - pos.z) / (p.foot - p.top)) * (p.high - p.low);
      if (pos.y - r > floorY + 0.7) continue;
      // The roll itself: get in its way (or catch it up) and you're bundled off to one side.
      if (under && c.phase !== "carry" && !carpetSpares(p, c, pos.z, speed)) {
        const R = rollRadius(c) + r;
        const gap = pos.z - c.at;
        const closing = (gap > 0 ? c.going - v.z : v.z - c.going) > 0;
        // (Hit from where it lay under the waiting roll, a ball just rolls out.)
        const under = (c.phase === "lie" || c.phase === "wait") && Math.abs(gap) < R * 0.7;
        if (Math.abs(gap) < R + 0.02 && closing && !under) {
          if (c.phase === "lie" || c.phase === "wait") {
            // Lying still, it's only a soft lump in the way.
            shove(b, v.x * 0.8, Math.min(v.y, 0.2), v.z * -0.35, r);
            if (again && speed > 1) {
              me.tapped = time;
              return "stepped";
            }
            return null;
          }
          const side = pos.x >= p.x ? 1 : -1;
          shove(b, side * 3.4, 1.4, gap > 0 ? 2.6 : c.going * 0.4, r);
          if (again) {
            me.tapped = time;
            return "bundled";
          }
          return null;
        }
      }
      // A bare step: back down you go.
      const covered = under && pos.z < c.tail && pos.z > c.front;
      if (!covered && v.z < -0.05 && onGround) {
        const next = pos.z - r + v.z * dt;
        if (risers(p).some((z) => pos.z - r >= z - 0.01 && next < z)) {
          shove(b, v.x * 0.9, Math.min(1, speed * 0.1), Math.max(0.5, -v.z * RISER), r);
          if (again && speed > 1.5) {
            me.tapped = time;
            return "stepped";
          }
          return null;
        }
      }
    } else if (p.kind === "tripod") {
      if (again && Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.radius + r + 0.05 && pos.y - r < p.at[1] + 1) {
        me.tapped = time;
        return "flashed";
      }
    } else if (p.kind === "till") {
      if (me.rung === undefined || time - me.rung > p.delay + 0.5) {
        const { x1, x2, z } = p.key;
        if (pos.x > x1 && pos.x < x2 && v.z < -p.firm && pos.z - r - z < -v.z * dt * 1.5 && pos.z > z && pos.y - r < p.at[1] + 0.45) {
          me.rung = time;
          return "rang";
        }
        continue;
      }
      const wait = p.delay - (time - me.rung);
      const where = atDrawer(p, pos, r);
      if (!where || !onGround) continue;
      if (wait <= 0 && wait > -0.12) return where === "true" ? "drawn" : "spilled";
      // The till's shaking the whole counter by now: a ball in front of it never quite settles.
      if (wait > 0 && speed < 0.3) b.setLinvel({ x: Math.sin(time * 40) * 0.3, y: v.y, z: v.z }, true);
    } else if (p.kind === "chandelier") {
      if (again && speed > 0.8 && Math.hypot(pos.x - p.handle[0], pos.z - p.handle[2]) < 0.3 + r + 0.06 && Math.abs(pos.y - p.handle[1]) < 1) {
        me.tapped = time;
        return "cranked";
      }
      const [dx, dz] = [pos.x - p.at[0], pos.z - p.at[2]];
      const d = Math.hypot(dx, dz);
      if (!onGround || Math.abs(pos.y - r - p.at[1]) > 0.2 || d > p.radius + r) continue;
      const out = (k: number) => shove(b, (d < 0.02 ? 1 : dx / d) * k, v.y, (d < 0.02 ? 0 : dz / d) * k, r);
      const lift = ringAt(p, time);
      if (!lift.down) {
        // Nobody waits underneath: the platform coming down squeezes a ball out, and the boss in the floor rolls a slow one off.
        if (lift.coming && lift.h < 0.35) {
          if (speed < 2.6) out(2.6);
          if (again) {
            me.tapped = time;
            return "clipped";
          }
        } else if (speed < 0.6) out(1.3);
        continue;
      }
      if (d > p.radius || speed > p.gentle) continue;
      if (lift.left < 0.05) return "winched";
      // (Lying on the platform, it's aboard: it waits to go up.)
      if (speed < 0.3) b.setLinvel({ x: Math.sin(time * 40) * 0.3, y: v.y, z: 0 }, true);
    } else if (ACTS.has(p.kind)) {
      const e = stepAct(p as TheatrePiece, b, st, ctx, onGround, dt);
      if (e) return e;
    } else if (isLate(p)) {
      const e = stepLate(p, b, st, ctx, onGround, dt);
      if (e) return e;
    }
  }
  return null;
}

/** Where the chandelier's platform is while there's a ball aboard: how high, then how far over the landing, `t` seconds into the ride. */
export function rideAt(p: Extract<Piece, { kind: "chandelier" }>, t: number): Vec3 {
  const ease = (u: number) => u * u * (3 - 2 * u);
  const top = p.off[1] + 0.75;
  const up = ease(Math.min(1, Math.max(0, t / RIDE.up)));
  const over = ease(Math.min(1, Math.max(0, (t - RIDE.up) / RIDE.over)));
  return [p.at[0], p.at[1] + (top - p.at[1]) * up, p.at[2] + (p.off[2] + 2.2 - p.at[2]) * over];
}

/** Where the ball goes once something has taken hold of it at `pos`. */
export function theatreScript(hole: HoleDef, e: TheatreEvent, pos: { x: number; y: number; z: number }, r: number, how: How): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  if (ACT_CARRIED.includes(e as ActEvent)) return actScript(hole, e as ActEvent, here, r, how);
  if (LATE_CARRIED.includes(e as LateEvent)) return lateScript(hole, e as LateEvent, here, r, how);
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  if (e === "winched") {
    const p = findPiece(hole, "chandelier")!;
    // It rides where it lay on the platform.
    const [dx, dz] = [here[0] - p.at[0], here[2] - p.at[2]];
    const aboard = (t: number): Vec3 => {
      const [x, y, z] = rideAt(p, t);
      return [x + dx, y + r, z + dz];
    };
    const off: Vec3 = [p.off[0], p.off[1] + r + 0.01, p.off[2]];
    const view = { from: [-5, 2.6, 6] as Vec3, look: [0, 0.5, -0.5] as Vec3, along: true };
    return {
      legs: [
        { dur: RIDE.up, to: aboard(RIDE.up), path: (u) => aboard(u * RIDE.up), toast: "Going up!", sound: "creak", view },
        { dur: RIDE.over, to: aboard(RIDE.up + RIDE.over), path: (u) => aboard(RIDE.up + u * RIDE.over), sound: "chime", view },
        { dur: RIDE.off, to: off, arc: 0.35, sound: "glass", view },
      ],
      end: [0, -RIDE.roll],
    };
  }
  const p = findPiece(hole, "till")!;
  // (Along the counter beside it, over the clerks' heads: from behind, the till would be in the way.)
  const view = { from: [-2, 3, 5.2] as Vec3, look: [2, 0, 0] as Vec3, along: true };
  if (e === "drawn")
    return {
      legs: [
        { dur: SLAP.hit, to: [Math.max(here[0], p.at[0] + p.reach + r), hole.cup[1] + r, p.at[2]], toast: "KA-CHING!", sound: "register", shake: 0.12, view },
        { dur: SLAP.along, to: cup, path: (u) => [Math.max(here[0], p.at[0] + p.reach + r) + (cup[0] - Math.max(here[0], p.at[0] + p.reach + r)) * (1 - Math.pow(1 - u, 1.5)), hole.cup[1] + r, p.at[2]], sound: "wood", view },
      ],
      end: "cup",
    };
  // Off centre: over the edge of the counter, on that side.
  const side = here[2] >= p.at[2] ? 1 : -1;
  return {
    legs: [{ dur: 0.8, to: [here[0] + 5, p.at[1] - 1.05, p.at[2] + side * 2], arc: 1, toast: "KA-CHING! Over the counter", sound: "register", shake: 0.1 }],
    end: "lost",
    lost: "Short changed!",
  };
}
