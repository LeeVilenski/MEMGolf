// Ball rules for the lobby's machinery (holes 4 to 6): the message tube, the
// revolving door and the toaster. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { AirPostPiece, HotelPiece, RevolvingPiece, ToasterPiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { backAlong, bounceBack } from "../space/bounce";
import { roundBelt, sinceSlice } from "./clock";
import { hotelLive } from "./fx";
import type { HotelEvent, HotelKnock } from "./rules";
import { along, track } from "./track";

/** The message tube: how fast a ball has to be going to fly off the ramp. How fast it goes round (ft/s), how fast it comes out, and how much further off line for each foot off the middle of the ramp. */
export const POST = { least: 11, rush: 17, out: 4.7, wide: 0.74 };
/**
 * The revolving door: it stands still till a ball pushes it. Slower than `from` and it only goes a quarter
 * of the way; faster than `to`, all the way round. How fast it's let go (for each ft/s it went in at), and how much further off line.
 * Greased, it goes round as if the ball were that much faster.
 */
export const SWEEP = { from: 6.9, to: 7.45, keep: 1.45, wide: 0.09, greased: 1.35 };
/** How far round a ball going this fast pushes it (radians), and how long that takes. */
export function push(speed: number) {
  const v = speed * (hotelLive.jinxed ? SWEEP.greased : 1);
  return v < SWEEP.from ? { turn: Math.PI / 2, dur: 1 } : v <= SWEEP.to ? { turn: Math.PI * 1.5, dur: 1.7 } : { turn: Math.PI * 2, dur: 1.5 };
}
/** Seconds from the way in to where it's against a leaf. */
export const IN = 0.18;
/** How far round the door's gone, this long after a ball went in at that speed. (One that hasn't the push for it is let back again.) */
export function doorAt(since: number, speed: number) {
  const { turn, dur } = push(speed);
  const s = since - IN;
  if (s <= 0) return 0;
  if (turn > 2) return turn * Math.min(1, s / dur);
  return s < dur ? turn * (s / dur) : turn * Math.max(0, 2 - s / dur);
}
/** The toaster: how fast in; and how fast out, for one that went in at the belt's own pace. */
export const TOAST = { from: 3.7, to: 6.3, belt: 5, out: 5.1, wide: 0.22 };

type Pos = { x: number; y: number; z: number };

export function stepLobby(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number, me: { wait?: number; strayed?: boolean }): HotelEvent | HotelKnock | null | undefined {
  const { radius: r, time } = ctx;
  const speed = Math.hypot(v.x, v.z);
  if (p.kind === "airpost") {
    const { foot, z, half } = p.ramp;
    // (Straight there or not at all: nothing that's been round behind the desk.)
    if (pos.z < p.desk[3] - 0.5) me.strayed = true;
    if (Math.abs(pos.z - z) > half || pos.y - r > 1 || v.x <= 0 || pos.x > foot + 0.6 || pos.x + v.x * dt < foot) return undefined;
    if (!ctx.gravesShut && !ctx.blind && !me.strayed && speed >= POST.least) return "posted";
    // Part of the way up, and back down.
    bounceBack(b, r, -1, 0, 0.5);
    return "unstamped";
  }
  if (p.kind === "revolving") {
    const { mouth, exit } = p;
    // Nobody gets in by the way out.
    if (pos.z > exit.z1 && pos.z < exit.z2 && pos.x < exit.x && pos.x + r + v.x * dt > exit.x && v.x > 0) {
      bounceBack(b, r, -1, 0);
      return speed > 0.8 ? "refused" : null;
    }
    // It's locked after a first putt. (Going round again would only bring it back here.)
    if (ctx.gravesShut && v.z < 0 && pos.z > mouth.z && pos.z - r + v.z * dt < mouth.z && pos.x > mouth.x1 - r && pos.x < mouth.x2 + r && pos.y - r < 1) {
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "doorstopped" : null;
    }
    if (pos.x < mouth.x1 || pos.x > mouth.x2 || pos.y - r > 1 || pos.z > mouth.z || pos.z < p.at[1] || me.wait) return undefined;
    const { turn } = push(speed);
    return !ctx.gravesShut && !ctx.blind && turn > 4 && turn < 6 ? "whirled" : "spun";
  }
  if (p.kind === "toaster") {
    const { x, z1, z2 } = p.slot;
    if (pos.z < z1 - r || pos.z > z2 + r || pos.y - r > 1 || pos.x < x - 0.6 || pos.x > x + 1.2) return undefined;
    if (ctx.gravesShut) {
      if (v.x <= 0 || pos.x + r + v.x * dt < x) return undefined;
      bounceBack(b, r, -1, 0);
      return speed > 0.8 ? "refused" : null;
    }
    if (pos.x < x) return undefined;
    const s = sinceSlice(p, time);
    return !ctx.blind && speed >= TOAST.from && speed <= TOAST.to && s >= p.gap[0] && s <= p.gap[1] ? "toasted" : "scraped";
  }
  if (p.kind === "butter") {
    const z = p.from[1];
    if (pos.x < p.from[0] - r || pos.x > p.to[0] + r || pos.y - r > 0.8 || Math.abs(pos.z - z) > 0.2 + r + Math.abs(v.z) * dt) return undefined;
    if (v.z > 0 && pos.z < z) {
      bounceBack(b, r, 0, -1, 0.2);
      return null;
    }
    if (v.z < 0 && pos.z > z && !me.wait) {
      me.wait = 1;
      return "buttered";
    }
  }
  return undefined;
}

/** Round in the revolving door: this far from the post, at this angle (0 is south, and round by way of east). */
const RIDE = 2.3;

/** What each does with the ball once it's got it. (Undefined: it isn't one of these.) `v`: how it went in. */
export function lobbyScript(hole: HoleDef, e: HotelEvent, pos: Pos, r: number, { t, v }: { t: number; v: Vec2 }): HauntScript | undefined {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const speed = Math.hypot(...v);
  const floor = hole.tee[1] + r + 0.02;
  if (e === "posted") {
    const p = hole.pieces.find((q) => q.kind === "airpost") as AirPostPiece;
    const way = track(p.tube);
    const end = p.tube[p.tube.length - 1];
    const [mouth] = p.tube;
    const { foot, end: top, z } = p.ramp;
    const off = (here[2] + (v[1] / v[0]) * (top - foot) - z) * POST.wide;
    const a = Math.atan2(hole.cup[0] - end[0], hole.cup[2] - end[2]) + off;
    return {
      legs: [
        { dur: 0.16, to: [top - 0.7, mouth[1] - 0.75, here[2]], toast: "And... lift-off!", sound: "wood" },
        { dur: 0.16, to: mouth, arc: 0.12, toast: "Airmail!", sound: "whoosh" },
        { dur: way.length / POST.rush, view: { from: [-1.5, 3.4, 8.5], look: [0, -1.4, -1.5], along: true }, to: end, path: (u) => along(way, u), sound: "whirr" },
        { dur: 0.12, to: [end[0], floor, end[2]], toast: "You've got post!", sound: "chime" },
      ],
      end: [Math.sin(a) * POST.out, Math.cos(a) * POST.out],
    };
  }
  if (e === "whirled" || e === "spun") {
    const p = hole.pieces.find((q) => q.kind === "revolving") as RevolvingPiece;
    const [cx, cz] = p.at;
    const { turn, dur } = push(speed);
    const at = (a: number): Vec3 => [cx + Math.sin(a) * RIDE, floor, cz + Math.cos(a) * RIDE];
    const view = { from: [cx - 2.5, 7.6, cz + 9.5] as Vec3, look: [cx - 0.6, 0.6, cz] as Vec3 };
    const round = (from: number, to: number) => ({ dur, view, to: at(to), path: (u: number) => at(from + (to - from) * u) });
    const lean = { dur: IN, view, to: at(0), sound: "wood" as const };
    if (e === "spun") {
      const away = { dur: 0.25, view, to: [cx + 0.3, floor, p.mouth.z + 0.75] as Vec3, sound: "whoosh" as const };
      return {
        legs: turn < 2
          ? [lean, { ...round(0, turn), toast: "Heave...", sound: "whirr" }, { ...round(turn, 0), toast: "Not enough push!", sound: "whirr" }, { ...away, toast: "And back out again" }]
          : [lean, { ...round(0, turn), toast: "Round... and round...", sound: "whirr" }, { ...away, toast: "All the way round! Good morning" }],
        end: [0.7, 2.4],
      };
    }
    const out: Vec3 = [p.exit.x - 0.1, floor, cz];
    const off = (here[0] - (p.mouth.x1 + p.mouth.x2) / 2) * SWEEP.wide;
    const a = Math.atan2(p.plate[0] - out[0], p.plate[1] - out[2]) - off;
    const pace = speed * (hotelLive.jinxed ? SWEEP.greased : 1) * SWEEP.keep;
    return {
      legs: [
        { ...lean, toast: "After you..." },
        { ...round(0, turn), sound: "whirr" },
        { dur: 0.12, view, to: out, toast: "Mind the step!", sound: "whoosh" },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
  if (e === "toasted" || e === "scraped") {
    const p = hole.pieces.find((q) => q.kind === "toaster") as ToasterPiece;
    const [x1, z1, x2, z2] = p.body;
    const view = { from: [x1 - 5.5, 6.4, z2 + 5] as Vec3, look: [(x1 + x2) / 2 - 0.6, 0.9, (z1 + z2) / 2] as Vec3 };
    const belt = track(p.loop, 0.5);
    if (e === "scraped") {
      return {
        legs: [
          { dur: 0.3, view, to: along(belt, 0.12), sound: "wood" },
          { dur: 0.75, view, to: p.side, arc: 1.7, toast: speed < TOAST.from ? "Too slow for the belt! Off the side" : speed > TOAST.to ? "Too fast for the belt! Off the side" : "Bumped the toast! Wait for the egg timer", sound: "boing" },
        ],
        end: [-0.5, 0.2],
      };
    }
    const lap = roundBelt(p);
    const rack = track(p.rack, 0.5);
    const end = p.rack[p.rack.length - 1];
    // (Then as far as where the rack starts.)
    const [sx, , sz] = p.rack[0];
    let on = 0;
    for (let u = 0.02; u < 0.6; u += 0.01) if (Math.hypot(along(belt, u)[0] - sx, along(belt, u)[2] - sz) < Math.hypot(along(belt, on)[0] - sx, along(belt, on)[2] - sz)) on = u;
    const off = (here[2] - (p.slot.z1 + p.slot.z2) / 2) * TOAST.wide;
    const a = Math.atan2(hole.cup[0] - end[0], hole.cup[2] - end[2]) + off;
    const pace = TOAST.out * (0.55 + 0.45 * (speed / TOAST.belt));
    return {
      legs: [
        { dur: lap, view, to: p.loop[p.loop.length - 1], path: (u) => along(belt, u), toast: "Lightly done...", sound: "whirr" },
        { dur: lap * on, view, to: along(belt, on), path: (u) => along(belt, u * on), toast: "...and round again!", sound: "whirr" },
        { dur: rack.length / 5, view, to: [end[0], floor, end[2]], path: (u) => along(rack, u), toast: "Red hot!", sound: "chime" },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
  if (e === "portered") {
    const to = backAlong(hole, here[0], here[2], 11, r);
    return { legs: [{ dur: 0.45, to: [here[0], here[1] + 0.62, here[2]], arc: 0.3, sound: "wood" }, { dur: 2.2, to: [to[0], to[1] + 0.62, to[2]], sound: "metal" }, { dur: 0.35, to, sound: "thud" }], end: [0, 0] };
  }
}
