// Ball rules for the pool, the spa and the ballroom (holes 10 to 12): the water
// slide, the masseur and the turning floor. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { DancefloorPiece, FlumePiece, HotelPiece, MassagePiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { bounceBack } from "../space/bounce";
import { hotelLive } from "./fx";
import type { HotelEvent, HotelKnock } from "./rules";
import { along, track } from "./track";

/** The slide: how nearly along its line a ball has to come (1 is dead straight), how fast it goes down (ft/s), how long it's in the air, how fast the swimmers send it off (always enough to get to the cup), and how much further off line. (Not much: once they've done their bit, it ought to go in.) */
export const FLUME = { square: 0.985, rush: 13, toss: 0.35, out: 3.2, wide: 0.25 };
/** The swimmers: how long the ball's under for, how long they take to come up with it, and to pass it on. How high up they hold it. */
export const SWIM = { under: 0.95, rise: 0.75, pass: 0.5, hold: 1.55 };
/** The masseur: how long he takes to get hold of the ball, to knead it, to finish it off, and to roll it off the table. How fast it leaves, and how much further off line for each foot it was off the middle of the table. */
export const RUB = { take: 0.5, knead: 1.7, crack: 0.6, roll: 0.9, out: 4, wide: 0.75 };
/** The first dance: how long the drums roll for, how long it takes, and how many half turns of the floor there are in it. */
export const DANCE = { roll: 1.1, swing: 2.8, turns: 3 };
/** How the floor gets going, slowly, and stops, all at once (0 to 1). */
export const swingAt = (u: number) => Math.max(0, Math.min(1, u)) ** 1.7;
/** The floor: slower than this counts as stopped. How much of the way back on to its line a ball that wasn't quite on the star is put. */
export const FLOOR = { still: 0.3, true: 0.5 };

type Pos = { x: number; y: number; z: number };

/** How long the ride is, from the mouth of the slide to going in the water. */
export const rideOf = (p: FlumePiece) => 0.12 + track(p.chute, 0.3).length / FLUME.rush + FLUME.toss;

/** Is it going into the mouth of a chute, over the edge of a floor (true), nowhere near it (false), or straight back off it (it isn't open, or that's not the way in)? */
export function intoMouth(p: { mouth: { z: number; x1: number; x2: number }; lip: Vec3; line: Vec2 }, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number): boolean | null | "refused" {
  const r = ctx.radius;
  const speed = Math.hypot(v.x, v.z);
  if (pos.y < p.lip[1] || pos.x < p.mouth.x1 - r || pos.x > p.mouth.x2 + 0.8 || pos.z < p.mouth.z - 0.5 || pos.z > p.mouth.z + 1) return false;
  const square = (v.x * p.line[0] + v.z * p.line[1]) / (speed * Math.hypot(...p.line) || 1);
  if (ctx.gravesShut || square < FLUME.square) {
    if (v.z <= 0 || pos.z + r + v.z * dt < p.mouth.z) return false;
    bounceBack(b, r, 0, -1);
    return speed > 0.8 ? "refused" : null;
  }
  return pos.z >= p.mouth.z - 0.05;
}

export function stepLeisure(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number, me: { gong?: boolean }): HotelEvent | HotelKnock | null | undefined {
  const { radius: r } = ctx;
  const speed = Math.hypot(v.x, v.z);
  /** Is it up against something shut at z (coming from this side of it, or either)? */
  const against = ({ z, x1, x2 }: { z: number; x1: number; x2: number }, from?: 1 | -1, high = 1) => {
    const side = pos.z > z ? 1 : -1;
    return (!from || side === from) && pos.x > x1 - r && pos.x < x2 + r && pos.y - r < high && v.z * side < 0 && Math.abs(pos.z - z) < 0.06 + r + Math.abs(v.z) * dt ? side : 0;
  };
  if (p.kind === "flume") {
    if (pos.y < p.lip[1] || pos.x < p.mouth.x1 - r || pos.x > p.mouth.x2 + 0.8 || pos.z < p.mouth.z - 0.5 || pos.z > p.mouth.z + 1) return undefined;
    const square = (v.x * p.line[0] + v.z * p.line[1]) / (speed * Math.hypot(...p.line) || 1);
    if (ctx.gravesShut || square < FLUME.square) {
      if (v.z <= 0 || pos.z + r + v.z * dt < p.mouth.z) return undefined;
      bounceBack(b, r, 0, -1);
      return speed > 0.8 ? "refused" : null;
    }
    if (pos.z < p.mouth.z - 0.05) return undefined;
    // (A computer player hasn't met the swimmers.)
    if (ctx.blind || speed < p.pace[0]) return "becalmed";
    return speed > p.pace[1] ? "capsized" : "flumed";
  }
  if (p.kind === "towelled") {
    if (!hotelLive.jinxed) return undefined;
    const side = against({ z: p.from[1], x1: p.from[0], x2: p.to[0] }, undefined, 0.7);
    if (!side) return undefined;
    bounceBack(b, r, 0, side, 0.3);
    return speed > 0.8 ? "towelled" : null;
  }
  if (p.kind === "massage") {
    const two = p.hands[1];
    // On its way into the gong, before it bounces: only the first go counts.
    const [gx, gz] = p.gong;
    if (me.gong === undefined && v.x < -0.5 && Math.abs(pos.z - gz) < p.half && pos.x > gx && pos.x - gx < r + 0.08 - v.x * dt) {
      me.gong = speed >= p.ring[0] && speed <= p.ring[1];
      return me.gong ? "gonged" : speed < p.ring[0] ? "tinged" : "clanged";
    }
    if (hotelLive.jinxed && speed < 0.4) {
      const d = Math.hypot(pos.x - ctx.hole.cup[0], pos.z - ctx.hole.cup[2]);
      if (d < p.tense && d > 0.45 && pos.z > two.z + 1) return "kneaded";
    }
    for (const h of p.hands) {
      // (Nobody gets on the table from the other end; and it's one session each.)
      if (against(h, 1)) {
        bounceBack(b, r, 0, 1);
        return null;
      }
      if (!against(h, -1)) continue;
      if (ctx.gravesShut) {
        bounceBack(b, r, 0, -1);
        return speed > 0.8 ? "refused" : null;
      }
      return !ctx.blind && me.gong ? "pampered" : "chopped";
    }
    return undefined;
  }
  if (p.kind === "dancefloor") {
    if (ctx.gravesShut && against(p.way, 1)) {
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "refused" : null;
    }
    if (against(p.out, -1)) {
      bounceBack(b, r, 0, -1);
      return null;
    }
    const [dx, dz] = [pos.x - p.at[0], pos.z - p.at[1]];
    if (speed > FLOOR.still || pos.y - r > 0.5 || Math.hypot(dx, dz) > p.radius) return undefined;
    return !ctx.blind && !ctx.gravesShut && Math.hypot(pos.x - p.star[0], pos.z - p.star[1]) <= p.catch ? "partnered" : "ejected";
  }
  return undefined;
}

/** What each does with the ball once it's got it. (Undefined: it isn't one of these.) `v`: how it went in. */
export function leisureScript(hole: HoleDef, e: HotelEvent, pos: Pos, r: number, { v }: { v: Vec2 }): HauntScript | undefined {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const lift = ([x, y, z]: Vec3, up = 0.02): Vec3 => [x, y + r + up, z];
  if (e === "flumed" || e === "becalmed" || e === "capsized") {
    const p = hole.pieces.find((q) => q.kind === "flume") as FlumePiece;
    const way = track(p.chute, 0.3);
    const down = (from: number, to: number) => (u: number) => lift(along(way, from + (to - from) * u));
    const [tx, , tz] = p.tower;
    const view = { from: [tx - 7.5, 8.6, tz + 13] as Vec3, look: [tx - 2, 1.2, tz + 1.4] as Vec3 };
    const onto = { dur: 0.12, view, to: down(0, 0)(0) };
    const leg = (to: number, more: object = {}) => ({ dur: (way.length * to) / FLUME.rush, view, to: down(0, to)(1), path: down(0, to), toast: "Wheeeee!", sound: "whoosh" as const, ...more });
    if (e === "becalmed") {
      return {
        legs: [
          onto,
          { ...leg(0.46), dur: (way.length * 0.46) / (FLUME.rush * 0.6) },
          { dur: 0.7, view, to: down(0, 0.47)(1), toast: "Stuck. This is awkward", sound: "creak" },
          { dur: 1.3, view, to: lift(p.back), arc: 2, toast: "Back up the steps, please", sound: "soft" },
        ],
        end: [0, 0],
      };
    }
    if (e === "capsized") {
      const [x, , z] = down(0, 0.62)(1);
      return { legs: [onto, leg(0.62), { dur: 0.7, view, to: [x + 4, -0.3, z + 3.4], arc: 1.6, toast: "Too fast! Over the side", sound: "gasp" }, { dur: 0.35, view, to: [x + 4, -0.9, z + 3.4], sound: "splash" }], end: "lost", lost: "In the pool!" };
    }
    // (As far off line as it was going in.)
    const l = Math.hypot(...p.line);
    const off = (((here[0] - p.lip[0]) * p.line[1] - (here[2] - p.lip[2]) * p.line[0]) / l) * FLUME.wide;
    const a = Math.atan2(hole.cup[0] - p.out[0], hole.cup[2] - p.out[2]) + off;
    const [one, ...rest] = p.swimmers;
    const up = ([x, y, z]: Vec3): Vec3 => [x, y + SWIM.hold + r, z];
    const pool = { from: [one[0] - 3.4, 4.6, one[2] + 8] as Vec3, look: [one[0] - 2, 0.9, one[2]] as Vec3 };
    return {
      legs: [
        onto,
        leg(1),
        { dur: FLUME.toss, view: pool, to: [one[0], -0.35, one[2]], arc: 0.5 },
        { dur: SWIM.under, view: pool, to: [one[0], -0.9, one[2]], toast: "Sploosh. Oh dear", sound: "splash" },
        { dur: SWIM.rise, view: pool, to: up(one), toast: "Synchronised swimmers!", sound: "chime" },
        ...rest.map((s) => ({ dur: SWIM.pass, view: pool, to: up(s), arc: 0.9, toast: "Hup!", sound: "whoosh" as const })),
        { dur: SWIM.pass + 0.1, view: pool, to: lift(p.out), arc: 0.8, toast: "Ta-daaa!", sound: "chime" },
      ],
      end: [Math.sin(a) * FLUME.out, Math.cos(a) * FLUME.out],
    };
  }
  if (e === "chopped" || e === "kneaded" || e === "pampered") {
    const p = hole.pieces.find((q) => q.kind === "massage") as MassagePiece;
    if (e === "chopped") {
      const z = p.hands[1].z;
      const view = { from: [p.hands[0].x1 - 3.5, 8, z + 6.5] as Vec3, look: [p.hands[0].x1 + 0.6, 0.6, z - 6] as Vec3 };
      return {
        legs: [
          { dur: 0.3, view, to: [here[0], here[1] - 0.04, here[2]], toast: "Chop!", sound: "thud", shake: 0.05 },
          { dur: 0.9, view, to: lift(p.corner), arc: 1.8, toast: "Ooh. That's better", sound: "whoosh" },
        ],
        end: [0, 0],
      };
    }
    if (e === "pampered") {
      const [a, b] = p.hands;
      const z = (a.z + b.z) / 2;
      const x = (a.x1 + a.x2 + b.x1 + b.x2) / 4;
      const view = { from: [x - 0.9, 4.4, z + 7.4] as Vec3, look: [x + 0.7, 0.9, z] as Vec3 };
      const mid: Vec3 = [x, here[1], z];
      // (The table's on a slant, so its middle depends how far along it is.)
      const down = (here[2] - a.z) / (b.z - a.z);
      const wide = (here[0] - (a.x1 + a.x2 + (b.x1 + b.x2 - a.x1 - a.x2) * down) / 2) * RUB.wide;
      const way = Math.atan2(hole.cup[0] - p.off[0], hole.cup[2] - p.off[2]) + wide;
      return {
        legs: [
          { dur: RUB.take, view, to: mid, toast: "Ahh. You rang?", sound: "soft" },
          { dur: RUB.knead, view, to: mid, path: (u) => [x + Math.sin(u * 25) * 0.16, here[1], z + Math.sin(u * 17) * 0.22], size: 1.7, toast: "Oh, you ARE tense...", sound: "soft" },
          { dur: RUB.crack, view, to: mid, size: 1, toast: "CRACK! There it is", sound: "wood", shake: 0.05 },
          { dur: RUB.roll, view, to: lift(p.off), toast: "Aaaand relax", sound: "chime" },
        ],
        end: [Math.sin(way) * RUB.out, Math.cos(way) * RUB.out],
      };
    }
    const to = lift(p.rolled);
    const mid: Vec3 = [(here[0] + to[0]) / 2, here[1], (here[2] + to[2]) / 2];
    return {
      legs: [
        { dur: 0.5, to: here, toast: "Ooh, you ARE tense. Let me just...", sound: "soft" },
        { dur: 0.6, to: [mid[0], mid[1], mid[2] + 0.3], sound: "soft" },
        { dur: 0.3, to: [mid[0] - 0.5, mid[1], mid[2]] },
        { dur: 0.7, to, toast: "There. All the way out", sound: "soft" },
      ],
      end: [0, 0],
    };
  }
  if (e === "partnered" || e === "ejected") {
    const p = hole.pieces.find((q) => q.kind === "dancefloor") as DancefloorPiece;
    const [cx, cz] = p.at;
    const view = { from: [cx - 1, 11.5, cz + 11.5] as Vec3, look: [cx - 0.6, 0, cz - 2.4] as Vec3 };
    if (e === "ejected") {
      const near = Math.hypot(here[0] - p.star[0], here[2] - p.star[1]) <= p.catch * 2;
      return {
        legs: [
          { dur: 0.6, to: here, toast: near ? "So close! Right on the star next time" : "Is that somebody's? It's not on the list", sound: "gasp" },
          { dur: 1.1, to: lift(p.door), arc: 1.4, toast: "Mind the step", sound: "whoosh" },
        ],
        end: [0, 0],
      };
    }
    const [dx, dz] = [here[0] - cx, here[2] - cz];
    const round = (u: number): Vec3 => {
      const a = swingAt(u) * Math.PI * DANCE.turns;
      return [cx + dx * Math.cos(a) - dz * Math.sin(a), here[1], cz + dx * Math.sin(a) + dz * Math.cos(a)];
    };
    // Off it goes, very nearly the way it would have from the star: so the further off that it was, the wider it is now.
    const from = Math.atan2(hole.cup[0] - (2 * cx - p.star[0]), hole.cup[2] - (2 * cz - p.star[1]));
    const a = from + (Math.atan2(hole.cup[0] - round(1)[0], hole.cup[2] - round(1)[2]) - from) * FLOOR.true;
    return {
      legs: [
        { dur: DANCE.roll, view, to: here, toast: "Ladies and gentlemen...", sound: "rattle" },
        { dur: DANCE.swing, view, to: round(1), path: round, toast: "...the first dance!", sound: "crash" },
        { dur: 0.08, to: round(1), shake: 0.05, sound: "wood" },
      ],
      end: [Math.sin(a) * p.pace, Math.cos(a) * p.pace],
    };
  }
}
