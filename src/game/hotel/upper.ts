// Ball rules for the upper floors (holes 13 to 15): the missing floor, the
// ledge outside room 14 and the back stairs. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { DrillPiece, GateX, GateZ, HotelPiece, MissingPiece, OutsidePiece } from "../holes/hotelTypes";
import type { HoleDef, Vec3 } from "../holes/types";
import { bounceBack, inside } from "../space/bounce";
import { tillOpen } from "./clock";
import type { HotelEvent, HotelKnock } from "./rules";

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
    if (speed < 0.12 || (against(p.bellhop, pos, v, r, dt, 1) && tillOpen(p, time) > 0)) return "turnedaway";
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
    if (me.wait || !inside(p.cradle, pos.x, pos.z) || v.z >= 0) return undefined;
    if (ctx.blind || tillOpen(p, time) > 0) return "plunged";
    me.wait = 4;
    return "levelled";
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
  if (e === "turnedaway") {
    const p = hole.pieces.find((q) => q.kind === "missing") as MissingPiece;
    const view = { from: [here[0] + 7.5, 8, here[2] + 8] as Vec3, look: [here[0] + 0.4, 0.6, here[2] + 1] as Vec3 };
    return {
      legs: [
        { dur: 0.6, view, to: here, toast: "\"This floor's closed, sir. Since 1931\"", sound: "gasp" },
        { dur: 1.2, to: lift(p.back), arc: 1.8, toast: "Shown politely back to the landing", sound: "whoosh" },
      ],
      end: [0, 0],
    };
  }
  if (e === "plunged" || e === "retrieved") {
    const p = hole.pieces.find((q) => q.kind === "outside") as OutsidePiece;
    if (e === "retrieved") return { legs: [{ dur: 0.5, to: here, toast: "The window cleaner's got it", sound: "bell" }, { dur: 1.2, to: lift(p.back), arc: 2, toast: "\"Yours, is it?\"", sound: "whoosh" }], end: [0, 0] };
    const view = { from: [here[0] + 9, p.y + 3.5, here[2] + 6] as Vec3, look: [here[0], p.y - 3, here[2] - 2] as Vec3 };
    return { legs: [{ dur: 0.35, view, to: [here[0], here[1] - 0.3, here[2] - 1.4], toast: "Mind the gap! Wait for the third whistle", sound: "gasp" }, { dur: 1.1, view, to: [here[0] + 0.6, p.y - 11, here[2] - 3.4], sound: "whoosh" }], end: "lost", lost: "All the way down!" };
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
