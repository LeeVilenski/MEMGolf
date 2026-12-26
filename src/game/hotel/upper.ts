// Ball rules for the upper floors (holes 13 to 15): the missing floor, the
// ledge outside room 14 and the back stairs. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { DrillPiece, GateX, GateZ, HotelPiece, MissingPiece, OutsidePiece } from "../holes/hotelTypes";
import type { HoleDef, Vec3 } from "../holes/types";
import { bounceBack, inside } from "../space/bounce";
import type { HotelEvent, HotelKnock } from "./rules";

/** The bellhop: how long he takes to believe it, to pick the ball up, to walk it to the lift, and to send it up. How fast it comes out, and how much further off line for each foot it was off the middle of him. */
export const BELL = { gasp: 1.1, take: 0.5, walk: 2, ding: 0.9, out: 3.4, wide: 0.55 };
/** Him, that long after he's got it: how far along he is (0 to 1), and how high he's holding it. */
export const bellAt = (s: number) => ({ u: smooth((s - BELL.gasp - BELL.take) / BELL.walk), up: 1.15 * smooth((s - BELL.gasp) / BELL.take) });
/** The window cleaner: how long he takes to get hold of the ball, to polish it, to winch it across and to tip it out (and then the same as the bellhop). */
export const WINCH = { take: 0.45, rub: 1.5, over: 2.1, tip: 0.55, out: 3.4, wide: 0.5 };
/** How far down the awning is. */
export const AWNING = 6;
/** How far the cradle's gone up, and along, that long after the ball's on it. */
export const cradleAt = (p: OutsidePiece, s: number) => {
  const u = (s - WINCH.take - WINCH.rub) / WINCH.over;
  return { up: 1.7 * smooth(u * 3) - 1.1 * smooth(u * 3 - 2), along: (p.balcony.z + 2.4 - (p.cradle[1] + p.cradle[3]) / 2) * smooth(u * 1.6 - 0.3) };
};
const smooth = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

type Pos = { x: number; y: number; z: number };
type Going = { x: number; z: number };

/** Is a ball up against something shut across its way (coming from this side of it, or either)? Which side it's on, or 0. `y`: the floor it stands on. */
export function against(g: GateZ | GateX, pos: Pos, v: Going, r: number, dt: number, from?: 1 | -1, y = 0): 0 | 1 | -1 {
  const z = "z" in g;
  const [at, lo, hi] = z ? [g.z, g.x1, g.x2] : [g.x, g.z1, g.z2];
  const [p, q, w] = z ? [pos.z, pos.x, v.z] : [pos.x, pos.z, v.x];
  const side = p > at ? 1 : -1;
  return (!from || side === from) && q > lo - r && q < hi + r && pos.y - r < y + 1 && pos.y > y && w * side < 0 && Math.abs(p - at) < 0.06 + r + Math.abs(w) * dt ? side : 0;
}

export function stepUpper(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: Going, dt: number, me: NonNullable<RuleState["hotel"]>): HotelEvent | HotelKnock | null | undefined {
  const { radius: r, time } = ctx;
  const speed = Math.hypot(v.x, v.z);
  const over = ({ at, radius }: { at: Vec3; radius: number }) => Math.hypot(pos.x - at[0], pos.z - at[2]) < radius && pos.y - r < at[1] + 0.4;
  if (p.kind === "missing") {
    // (It's only cold when it's rolling away from the skirting: and only on a first putt. A computer player doesn't believe in it.)
    if (!me.cold && !ctx.gravesShut && !ctx.blind && v.z < 0 && over(p.chill)) {
      me.cold = true;
      return "chilled";
    }
    if (!me.cold) {
      const side = against(p.wall, pos, v, r, dt);
      if (side) {
        bounceBack(b, r, 0, side);
        return speed > 0.8 && side > 0 ? "papered" : null;
      }
    }
    if (against(p.far, pos, v, r, dt, -1)) {
      bounceBack(b, r, 0, -1);
      return null;
    }
    const between = pos.z < p.wall.z - 0.3 && pos.z > p.far.z + 0.3 && pos.x > p.far.x1 - 1 && pos.x < p.wall.x2 + 1;
    if (!between) return undefined;
    if (speed < 0.12) return "turnedaway";
    if (against(p.bellhop, pos, v, r, dt, 1)) return speed <= p.quiet && Math.abs(pos.x - (p.bellhop.x1 + p.bellhop.x2) / 2) < p.half ? "welcomed" : "turnedaway";
    return undefined;
  }
  if (p.kind === "outside") {
    if (ctx.gravesShut && against(p.window, pos, v, r, dt, -1, p.y)) {
      bounceBack(b, r, -1, 0);
      return speed > 0.8 ? "refused" : null;
    }
    if (against(p.balcony, pos, v, r, dt, -1, p.y)) {
      bounceBack(b, r, 0, -1);
      return null;
    }
    if (pos.x < p.window.x + 0.3 || pos.z < p.balcony.z + 0.4 || pos.y < p.y) return undefined;
    if (speed < 0.12) return "retrieved";
    // (All the way on: and a computer player hasn't seen him there.)
    if (!inside(p.cradle, pos.x, pos.z) || v.z >= 0 || pos.z > p.cradle[3] - 0.5) return undefined;
    return ctx.blind || speed > p.gentle || Math.abs(pos.x - (p.cradle[0] + p.cradle[2]) / 2) > p.half ? "plunged" : "polished";
  }
  if (p.kind === "drill") {
    if (ctx.gravesShut && against(p.top, pos, v, r, dt, 1)) {
      bounceBack(b, r, 1, 0);
      return speed > 0.8 ? "refused" : null;
    }
    if (against(p.exit, pos, v, r, dt, 1)) {
      bounceBack(b, r, 1, 0);
      return null;
    }
    if (!me.lit && !ctx.gravesShut && !ctx.blind && v.x < 0 && over(p.flame)) {
      me.lit = true;
      return "kindled";
    }
    if (pos.x > p.exit.x + 0.5) return undefined;
    if (me.lit && me.alarm === undefined && over(p.detector)) {
      me.alarm = time;
      return "triggered";
    }
    // It's locked, unless the alarm's going. Nobody's left lying about on the stairs, either.
    const open = me.alarm !== undefined && time - me.alarm < p.unlocked;
    return (speed < 0.12 && pos.x < p.exit.x + 0.5) || (!open && against(p.exit, pos, v, r, dt, -1)) ? "mustered" : undefined;
  }
  return undefined;
}

/** What each does with the ball once it's got it. (Undefined: it isn't one of these.) */
export function upperScript(hole: HoleDef, e: HotelEvent, pos: Pos, r: number): HauntScript | undefined {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const lift = ([x, y, z]: Vec3, up = 0.02): Vec3 => [x, y + r + up, z];
  /** Off to the cup from `out`, about as far off line as it was when it was caught (`off`, feet). */
  const onward = (out: Vec3, off: number, { out: pace, wide }: { out: number; wide: number }): [number, number] => {
    const a = Math.atan2(hole.cup[0] - out[0], hole.cup[2] - out[2]) - off * wide;
    return [Math.sin(a) * pace, Math.cos(a) * pace];
  };
  if (e === "welcomed") {
    const p = hole.pieces.find((q) => q.kind === "missing") as MissingPiece;
    const [x0, x1] = [(p.bellhop.x1 + p.bellhop.x2) / 2, (p.far.x1 + p.far.x2) / 2];
    const z1 = p.far.z + 1.1;
    const from = { from: [here[0] + 4.6, 4.4, here[2] + 5.6] as Vec3, look: [here[0] + 0.2, 1, here[2] - 1] as Vec3 };
    const on = { from: [x1 + 5.4, 5.6, z1 + 6.4] as Vec3, look: [x1 - 0.2, 0.8, z1 + 0.4] as Vec3 };
    const held = (t: number): Vec3 => { const { u, up } = bellAt(t); return [here[0] + (x1 - x0) * u, here[1] + up, here[2] - 0.45 * (up / 1.15) + (z1 - here[2]) * u]; };
    const [a, b] = [BELL.gasp + BELL.take, BELL.gasp + BELL.take + BELL.walk];
    return {
      legs: [
        { dur: BELL.gasp, view: from, to: here, toast: "A guest! At LAST!", sound: "gasp" },
        { dur: BELL.take, view: from, to: held(a), toast: "\"Allow me, sir. We've kept your room\"", sound: "bell" },
        { dur: BELL.walk, view: on, to: held(b), path: (u) => held(a + u * BELL.walk), sound: "soft" },
        { dur: BELL.ding, view: on, to: lift(p.out), arc: 0.5, toast: "Ding! Fourteenth floor", sound: "bell" },
      ],
      end: onward(p.out, here[0] - x0, BELL),
    };
  }
  if (e === "polished") {
    const p = hole.pieces.find((q) => q.kind === "outside") as OutsidePiece;
    const [cx, cz] = [(p.cradle[0] + p.cradle[2]) / 2, (p.cradle[1] + p.cradle[3]) / 2];
    const near = { from: [cx + 5.4, p.y + 3.4, cz + 4.6] as Vec3, look: [cx, p.y + 0.5, cz] as Vec3 };
    const far = { from: [cx + 9.5, p.y + 6, cz + 3] as Vec3, look: [cx, p.y + 0.8, cz - 5] as Vec3 };
    const on: Vec3 = [cx, p.y + r + 0.02, cz];
    const at = WINCH.take + WINCH.rub;
    const ride = (u: number): Vec3 => { const { up, along } = cradleAt(p, at + u * WINCH.over); return [cx, on[1] + up, cz + along]; };
    return {
      legs: [
        { dur: WINCH.take, view: near, to: on, toast: "Morning!", sound: "soft" },
        { dur: WINCH.rub, view: near, to: on, path: (u) => [cx + Math.sin(u * 30) * 0.05, on[1], cz + Math.cos(u * 30) * 0.05], size: 1.5, toast: "Hold still. You've a smudge", sound: "creak" },
        { dur: WINCH.over, view: far, to: ride(1), path: ride, size: 1, toast: "Going across!", sound: "creak" },
        { dur: WINCH.tip, view: far, to: lift(p.out), arc: 0.7, toast: "There. You can see your face in it", sound: "chime" },
      ],
      end: onward(p.out, here[0] - cx, WINCH),
    };
  }
  if (e === "turnedaway") {
    const p = hole.pieces.find((q) => q.kind === "missing") as MissingPiece;
    const view = { from: [here[0] + 7.5, 8, here[2] + 8] as Vec3, look: [here[0] + 0.4, 0.6, here[2] + 1] as Vec3 };
    return {
      legs: [
        { dur: 0.6, view, to: here, toast: here[2] > p.bellhop.z + 0.6 ? "\"This floor's closed, sir. Since 1931\"" : Math.abs(here[0] - (p.bellhop.x1 + p.bellhop.x2) / 2) < p.half ? "Too fast! Straight through him" : "He never even saw it", sound: "gasp" },
        { dur: 1.2, to: lift(p.back), arc: 1.8, toast: "Shown politely back to the landing", sound: "whoosh" },
      ],
      end: [0, 0],
    };
  }
  if (e === "plunged" || e === "retrieved") {
    const p = hole.pieces.find((q) => q.kind === "outside") as OutsidePiece;
    if (e === "retrieved") return { legs: [{ dur: 0.5, to: here, toast: "The window cleaner's got it", sound: "bell" }, { dur: 1.2, to: lift(p.back), arc: 2, toast: "\"Yours, is it?\"", sound: "whoosh" }], end: [0, 0] };
    const view = { from: [here[0] + 9, p.y + 3.5, here[2] + 6] as Vec3, look: [here[0], p.y - 3, here[2] - 2] as Vec3 };
    if (here[2] < p.cradle[3] + 0.1 && here[2] > p.cradle[1] - 0.1) {
      // (It got as far as the cradle: so it's the awning underneath, and up it comes again.)
      const x = (p.cradle[0] + p.cradle[2]) / 2;
      const down = { from: [x + 10, p.y + 3, here[2] + 9] as Vec3, look: [x, p.y - 4, here[2] - 1] as Vec3 };
      return {
        legs: [
          { dur: 0.35, view: down, to: [here[0], here[1] - 0.3, here[2] - 0.9], toast: Math.abs(here[0] - x) > p.half ? "Out under the rail!" : "Too fast! Clean off the far end", sound: "gasp" },
          { dur: 0.75, view: down, to: [x, p.y - AWNING + r, (p.cradle[1] + p.cradle[3]) / 2 - 1], sound: "whoosh" },
          { dur: 1.7, to: lift(p.back), arc: 6, toast: "Boing! Saved by the awning", sound: "boing" },
        ],
        end: [0, 0],
      };
    }
    return { legs: [{ dur: 0.35, view, to: [here[0], here[1] - 0.3, here[2] - 1.4], toast: "Whoops", sound: "gasp" }, { dur: 1.1, view, to: [here[0] + 0.6, p.y - 11, here[2] - 3.4], sound: "whoosh" }], end: "lost", lost: "All the way down!" };
  }
  if (e === "mustered") {
    const p = hole.pieces.find((q) => q.kind === "drill") as DrillPiece;
    const view = { from: [p.exit.x + 6, 7, p.exit.z2 + 5] as Vec3, look: [p.exit.x - 2, 0.5, p.exit.z1 - 1] as Vec3 };
    return {
      legs: [
        { dur: 0.7, view, to: here, toast: here[2] > p.exit.z1 - 2 ? "Locked! It only opens for a fire" : "Everybody back upstairs, please", sound: "splash" },
        { dur: 1.2, to: lift(p.back), arc: 2.2, toast: "False alarm. As you were", sound: "whoosh" },
      ],
      end: [0, 0],
    };
  }
}
