// Ball rules for the cheap rooms (holes 7 to 9): the guest in number 7, the
// twin beds and the minibar. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { BedsPiece, GuestRoomPiece, HotelPiece, MinibarPiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { backAlong, bounceBack } from "../space/bounce";
import { hotelLive } from "./fx";
import type { HotelEvent, HotelKnock } from "./rules";

/** The beds: how nearly straight up the blanket a ball has to come (1 is dead straight), how long each hop takes, how fast it leaves the rug (of what it came with), and how much further off line. */
export const HOPS = { square: 0.94, first: 0.75, second: 0.75, belly: 1.45, last: 0.3, keep: 0.42, wide: 0.28 };
/** The guest: seconds before he stirs, and to get up; how long he shuffles for, in how many steps. How fast the ball's tipped out, and how much further off line for each foot it was off the middle of the slipper. */
export const WALK = { stir: 0.7, rise: 0.8, go: 3.6, steps: 7, tip: 2.9, wide: 1 };
/** The miniatures: how big round one is, how hard and how nearly square the first has to be hit, how long each takes to knock the next, and how long the champagne thinks about it. How fast the ball lands, and how much further off line. */
export const TOPPLE = { round: 0.24, least: 8.5, square: 0.115, each: 0.085, fizz: 0.75, fly: 0.55, out: 4.3, wide: 1.5 };

/** Where the guest's got to with the slipper: this far (0 to 1) from the bed to where he tips it out. He goes a step at a time. */
export function shuffle(p: GuestRoomPiece, u: number): Vec2 {
  const k = Math.max(0, Math.min(1, u)) * WALK.steps;
  const n = Math.min(WALK.steps - 1, Math.floor(k));
  const s = Math.min(1, (k - n) * 1.7);
  const f = (n + s * s * (3 - 2 * s)) / WALK.steps;
  return [p.slipper[0] + (p.tip[0] - p.slipper[0]) * f, p.slipper[1] + (p.tip[1] - p.slipper[1]) * f];
}

type Pos = { x: number; y: number; z: number };

export function stepCheapRooms(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number, me: { wait?: number; tiptoe?: boolean; broke?: boolean }): HotelEvent | HotelKnock | null | undefined {
  const { radius: r } = ctx;
  const speed = Math.hypot(v.x, v.z);
  /** Is it up against something shut at z (coming from this side of it, or either)? */
  const against = ({ z, x1, x2 }: { z: number; x1: number; x2: number }, from?: 1 | -1) => {
    const side = pos.z > z ? 1 : -1;
    return (!from || side === from) && pos.x > x1 - r && pos.x < x2 + r && pos.y - r < 1 && v.z * side < 0 && Math.abs(pos.z - z) < 0.06 + r + Math.abs(v.z) * dt ? side : 0;
  };
  if (p.kind === "guestroom") {
    if (ctx.gravesShut) {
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
    if (ctx.gravesShut || pos.z < p.door.z || pos.z > p.latch.z || pos.x < p.latch.x1 - 1 || pos.x > p.door.x2 + 1) return undefined;
    // In at the door: is it quiet enough?
    if (!me.tiptoe && v.z > 0) {
      me.tiptoe = true;
      return ctx.blind || speed > p.quiet ? "evicted" : "tiptoed";
    }
    if (speed > 0.3 && p.boards.some(([x1, z1, x2, z2]) => pos.x > x1 && pos.x < x2 && pos.z > z1 && pos.z < z2)) return "evicted";
    const [sx, sz] = p.slipper;
    return Math.abs(pos.x - sx) < p.half && Math.abs(pos.z - sz) < 0.12 + speed * dt && v.z > 0 ? "sleepwalked" : undefined;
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
    return !ctx.blind && speed >= p.pace[0] && speed <= p.pace[1] && !hotelLive.jinxed ? "trampolined" : "flopped";
  }
  if (p.kind === "minibar") {
    if (ctx.gravesShut) {
      const side = against(p.door);
      if (side) {
        bounceBack(b, r, 0, side);
        return speed > 0.8 && side > 0 ? "refused" : null;
      }
    }
    // (They've all gone over, or been put back, by a second putt.)
    if (!ctx.gravesShut)
      for (const [i, [x, z]] of p.bottles.entries()) {
        const [dx, dz] = [pos.x - x, pos.z - z];
        const d = Math.hypot(dx, dz) || 1;
        if (d > TOPPLE.round + r + speed * dt || v.x * dx + v.z * dz >= 0) continue;
        // How far off the middle of it the ball was heading.
        const off = Math.abs(dx * v.z - dz * v.x) / speed;
        if (!i && !ctx.blind && !me.broke && speed >= TOPPLE.least && off < TOPPLE.square) return "dominoed";
        bounceBack(b, r, dx / d, dz / d, 0.3);
        if (speed < TOPPLE.least) return "wobbled";
        me.broke = true;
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
    const view = { from: [x - 6, 6.4, p.door.z - 5] as Vec3, look: [x + 0.8, 0.8, p.door.z + 4.6] as Vec3 };
    return {
      legs: [
        { dur: 0.55, view, to: [here[0], floor, here[2] + 0.5], toast: "CREAK!", sound: "creak" },
        { dur: 0.6, view, to: [here[0] + 0.3, 1.5, here[2] - 0.3], arc: 0.3, toast: "Do you know what TIME it is?", sound: "thud", shake: 0.05 },
        { dur: 0.75, view, to: [x, floor, p.door.z - 0.9], arc: 1.2, toast: "And stay out!", sound: "bang" },
      ],
      end: [-0.6, -1.4],
    };
  }
  if (e === "sleepwalked") {
    const p = hole.pieces.find((q) => q.kind === "guestroom") as GuestRoomPiece;
    const [sx, sz] = p.slipper;
    const [tx, tz] = p.tip;
    const view = { from: [sx - 7.5, 5.6, tz + 2.5] as Vec3, look: [(sx + tx) / 2 + 0.6, 1.1, (sz + tz) / 2 - 0.6] as Vec3 };
    const go = (u: number): Vec3 => {
      const [x, z] = shuffle(p, u);
      return [x, floor + 0.06, z];
    };
    // (As far off line as it went into the slipper.)
    const a = Math.atan2(hole.cup[0] - tx, hole.cup[2] - tz) + (here[0] - sx) * WALK.wide;
    return {
      legs: [
        { dur: WALK.stir, view, to: go(0), toast: "Into his slipper...", sound: "soft" },
        { dur: WALK.rise, view, to: go(0), toast: "Zzz... coming, mother...", sound: "creak" },
        { dur: WALK.go, view, to: go(1), path: go, toast: "He's sleepwalking!", sound: "soft" },
        { dur: 0.25, view, to: [tx, floor, tz], toast: "Zzz... there you are, dear", sound: "chime" },
      ],
      end: [Math.sin(a) * WALK.tip, Math.cos(a) * WALK.tip],
    };
  }
  if (e === "dominoed") {
    const p = hole.pieces.find((q) => q.kind === "minibar") as MinibarPiece;
    const [x, z] = p.bottles[0];
    const [lx, lz] = p.lip;
    const run = TOPPLE.each * p.bottles.length;
    const wide = { from: [x - 7.5, 9, z + 2.5] as Vec3, look: [(x + lx) / 2 + 0.6, 0.2, (z + lz) / 2 + 2] as Vec3 };
    const off = ((here[0] - x) * v[1] - (here[2] - z) * v[0]) / speed;
    const a = Math.atan2(hole.cup[0] - lx, hole.cup[2] - lz) + off * TOPPLE.wide;
    return {
      legs: [
        { dur: run, view: wide, to: here, toast: "Uh-oh...", sound: "glass" },
        { dur: TOPPLE.fizz, view: wide, to: here, toast: "Not the champagne!", sound: "whirr" },
        { dur: TOPPLE.fly, view: wide, to: [lx, floor, lz], arc: 1.3, toast: "POP!", sound: "bang", shake: 0.08 },
      ],
      end: [Math.sin(a) * TOPPLE.out, Math.cos(a) * TOPPLE.out],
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
          { dur: HOPS.second, view, to: slow || quick ? p.gap : p.belly, arc: slow ? 0.9 : 1.8, sound: slow ? "soft" : "thud" },
          ...(slow || quick ? [] : [{ dur: 0.45, view, to: p.gap, arc: 0.6, sound: "soft" as const }]),
          { dur: 0.9, view, to: p.foot, toast: slow ? "Not enough bounce! Down the gap" : quick ? "Too much bounce! Down the gap" : "Oi! Some of us are awake now", sound: "whoosh" },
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
        { dur: HOPS.second, view, to: p.belly, arc: 1.7, toast: "Mind your dad!", sound: "whoosh" },
        { dur: HOPS.belly, view: { ...view, from: [view.from[0], 9.5, view.from[2] + 2], look: [p.belly[0] + 1, 2.4, p.belly[2]] }, to: [p.rug[0], floor, p.rug[2]], arc: 5, toast: "OOF!", sound: "boing", shake: 0.06 },
        { dur: HOPS.last, to: [p.rug[0], floor, p.rug[2]], arc: 0.35, toast: "10! 10! 10!", sound: "chime" },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
  if (e === "ousted") {
    const to = backAlong(hole, here[0], here[2], 7, r);
    return { legs: [{ dur: 0.7, to, arc: 0.8, sound: "wood" }], end: [0, 0] };
  }
}
