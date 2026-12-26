// Ball rules for the cheap rooms (holes 7 to 9): the guest in number 7, the
// twin beds and the minibar. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { BedsPiece, GuestRoomPiece, HotelPiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { backAlong, bounceBack } from "../space/bounce";
import { bedFree, tillOpen } from "./clock";
import { hotelLive } from "./fx";
import type { HotelEvent, HotelKnock } from "./rules";

/** The beds: how nearly straight up the blanket a ball has to come (1 is dead straight), how long each hop takes, how fast it leaves the rug (of what it came with), and how much further off line. */
export const HOPS = { square: 0.94, first: 0.75, second: 0.7, off: 0.4, down: 0.4, keep: 0.42, wide: 0.28 };
/** How big round a miniature is, down where a ball meets it. */
export const BOTTLE = 0.4;

type Pos = { x: number; y: number; z: number };

export function stepCheapRooms(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number, me: { wait?: number }): HotelEvent | HotelKnock | null | undefined {
  const { radius: r, time } = ctx;
  const speed = Math.hypot(v.x, v.z);
  /** Is it up against something shut at z (coming from this side of it, or either)? */
  const against = ({ z, x1, x2 }: { z: number; x1: number; x2: number }, from?: 1 | -1) => {
    const side = pos.z > z ? 1 : -1;
    return (!from || side === from) && pos.x > x1 - r && pos.x < x2 + r && pos.y - r < 1 && v.z * side < 0 && Math.abs(pos.z - z) < 0.06 + r + Math.abs(v.z) * dt ? side : 0;
  };
  if (p.kind === "guestroom") {
    if (ctx.gravesShut || tillOpen(p, time) > 0) {
      const side = against(p.door);
      if (side) {
        bounceBack(b, r, 0, side);
        return speed > 0.8 && side < 0 ? "refused" : null;
      }
    }
    // (The far door's only on the latch, and only from the inside.)
    const back = against(p.latch, 1);
    if (back) {
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "refused" : null;
    }
    if (ctx.gravesShut || pos.z < p.ear || pos.z > p.ear + 0.5 || pos.x < p.latch.x1 - 1 || pos.x > p.door.x2 + 1 || v.z <= 0) return undefined;
    if (ctx.blind || speed > p.quiet) return "evicted";
    if (me.wait) return undefined;
    me.wait = 3;
    return "tiptoed";
  }
  if (p.kind === "beds") {
    const { x, z1, z2 } = p.ramp;
    if (pos.z < z1 - r || pos.z > z2 + r || pos.y - r > 1 || pos.x < x - 0.6 || pos.x > x + 1.2) return undefined;
    const square = (v.x * p.line[0] + v.z * p.line[1]) / (speed * Math.hypot(...p.line) || 1);
    if (ctx.gravesShut || square < HOPS.square) {
      if (v.x <= 0 || pos.x + r + v.x * dt < x) return undefined;
      bounceBack(b, r, -1, 0);
      return speed > 0.8 ? "refused" : null;
    }
    if (pos.x < x) return undefined;
    return !ctx.blind && speed >= p.pace[0] && speed <= p.pace[1] && bedFree(p, time + HOPS.first + HOPS.second) ? "trampolined" : "flopped";
  }
  if (p.kind === "minibar") {
    if (ctx.gravesShut || tillOpen(p, time) > 0) {
      const side = against(p.door);
      if (side) {
        bounceBack(b, r, 0, side);
        return speed > 0.8 && side > 0 ? "refused" : null;
      }
    }
    // (They've all gone over, or been put back, by a second putt.)
    if (!ctx.gravesShut)
      for (const [x, z] of p.bottles) {
        const [dx, dz] = [pos.x - x, pos.z - z];
        const d = Math.hypot(dx, dz) || 1;
        if (d > BOTTLE + r + speed * dt || v.x * dx + v.z * dz >= 0) continue;
        bounceBack(b, r, dx / d, dz / d, 0.3);
        return "billed";
      }
    // Somebody's told them to watch this one.
    if (hotelLive.jinxed && !me.wait)
      for (const [x, z, wide] of p.dear)
        if (Math.hypot(pos.x - x, pos.z - z) < wide + r + 0.06) {
          me.wait = 2;
          return "billed";
        }
  }
  return undefined;
}

/** What each does with the ball once it's got it. (Undefined: it isn't one of these.) `v`: how it went in. */
export function cheapScript(hole: HoleDef, e: HotelEvent, pos: Pos, r: number, { v }: { t: number; v: Vec2 }): HauntScript | undefined {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const speed = Math.hypot(...v);
  const floor = hole.tee[1] + r + 0.02;
  if (e === "evicted") {
    const p = hole.pieces.find((q) => q.kind === "guestroom") as GuestRoomPiece;
    const x = (p.door.x1 + p.door.x2) / 2;
    const view = { from: [x - 6, 6.4, p.door.z - 5] as Vec3, look: [x + 0.8, 0.8, p.ear - 1] as Vec3 };
    return {
      legs: [
        { dur: 0.55, view, to: [here[0], floor, here[2] + 0.5], toast: "CREAK!", sound: "creak" },
        { dur: 0.6, view, to: [here[0] + 0.3, 1.5, here[2] - 0.3], arc: 0.3, toast: "Do you know what TIME it is?", sound: "thud", shake: 0.05 },
        { dur: 0.75, view, to: [x, floor, p.door.z - 0.9], arc: 1.2, toast: "And stay out!", sound: "bang" },
      ],
      end: [-0.6, -1.4],
    };
  }
  if (e === "trampolined" || e === "flopped") {
    const p = hole.pieces.find((q) => q.kind === "beds") as BedsPiece;
    const view = { from: [p.gap[0] - 2.5, 8, p.gap[2] + 11] as Vec3, look: [p.gap[0] + 1, 0.8, p.gap[2]] as Vec3 };
    const up = { dur: HOPS.first, view, to: p.first, arc: 1.5, toast: "Boing!", sound: "boing" } as const;
    if (e === "flopped") {
      const slow = speed < p.pace[0];
      const quick = speed > p.pace[1];
      return {
        legs: [
          up,
          { dur: HOPS.second, view, to: slow || quick ? p.gap : [p.second[0], p.second[1] + 0.4, p.second[2]], arc: slow ? 0.9 : 1.8, sound: slow ? "soft" : "thud" },
          ...(slow || quick ? [] : [{ dur: 0.45, view, to: p.gap, arc: 0.6, sound: "soft" as const }]),
          { dur: 0.9, view, to: p.foot, toast: slow ? "Not enough bounce! Down the gap" : quick ? "Too much bounce! Down the gap" : "Oi! There's somebody in this one", sound: "whoosh" },
        ],
        end: [-0.6, 1.2],
      };
    }
    // (As far off line as it came up the blanket.)
    const off = (here[2] - (p.ramp.z1 + p.ramp.z2) / 2 - (here[0] - p.ramp.x) * (p.line[1] / p.line[0])) * HOPS.wide;
    const a = Math.atan2(hole.cup[0] - p.rug[0], hole.cup[2] - p.rug[2]) + off;
    const pace = speed * HOPS.keep;
    return {
      legs: [
        up,
        { dur: HOPS.second, view, to: p.second, arc: 1.7, toast: "And again!", sound: "boing" },
        { dur: HOPS.off, view, to: p.head, arc: 0.5, sound: "wood" },
        { dur: HOPS.down, view, to: [p.rug[0], floor, p.rug[2]], arc: 0.2, toast: "Nobody saw that", sound: "soft" },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
  if (e === "ousted") {
    const to = backAlong(hole, here[0], here[2], 7, r);
    return { legs: [{ dur: 0.7, to, arc: 0.8, sound: "wood" }], end: [0, 0] };
  }
}
