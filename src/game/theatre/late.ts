// Ball rules for backstage, act two and the finale (holes 10 to 18). theatre/rules.ts calls stepLate for each of
// their pieces once a physics step, and lateScript says where a ball goes once something's taken hold of it.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { BackstagePiece, TheatrePiece } from "../holes/theatreTypes";
import type { HoleDef, Piece, Vec3 } from "../holes/types";
import type { How } from "./acts";
import { butlerAt, cannonballAt, chariotAt, dealt, doorAt, downRun, flyerAt, outriderAt, spotAt, trapsAt, turning } from "./clock";
import { MESSY, sinceKnocked, theatreFx } from "./fx";

// (Every course says what happened in the same list of words, so none of these can be one of theirs.)
export const LATE_CARRIED = ["butled", "ushered", "wrongroom", "hung", "dangled", "torn", "sprung", "hitched", "jolted", "highkick", "swung", "upended", "thundered", "flown"] as const;
export type LateEvent = (typeof LATE_CARRIED)[number];
export const LATE_KNOCKS = ["bonked", "hooved", "footed", "rammed", "lamp", "asleep", "locked", "pinned", "spilt", "levered", "whipped", "dialled", "sandbagged", "rumbled", "curtained"] as const;
export type LateKnock = (typeof LATE_KNOCKS)[number];

const KINDS = new Set<Piece["kind"]>(["farce", "rails", "bridges", "traps", "chariots", "limelight", "trapeze", "tipplank", "thunder", "finale"] satisfies BackstagePiece["kind"][]);
export const isLate = (p: Piece): p is BackstagePiece => KINDS.has(p.kind);

/** Which bridge is the real one. */
export const realBridge = (of: number) => ((theatreFx.deal % of) + of) % of;
/** Which pair of doors the stage manager's locked, if he has. */
export const lockedPair = (time: number) => {
  const s = sinceKnocked("locked", time);
  return s >= 0 && s < MESSY ? dealt(Math.floor(theatreFx.knocks.locked!.t), 3) : -1;
};
/** How fast the treadmills are running. */
export const beltSpeed = (p: Extract<BackstagePiece, { kind: "chariots" }>, time: number) => {
  const s = sinceKnocked("whipped", time);
  return p.speed * (s >= 0 && s < MESSY ? 2 : 1);
};
/** How many balls have been over the points before this (theatreFx.flips), so which way they'll send the ball after the nth cannonball. */
export const pointsFor = (n: number, time: number) => turning(n + theatreFx.flips.filter((t) => t < time - 1e-4).length);
/** The chariots: half as wide as this, and as long as this with their horses. */
export const CHARIOT = { wide: 1.05, long: 4.6 };
/** How long a ball can be out of the limelight altogether, and still be a star. */
const DARK = 1.8;
/** How much further off line a ball's shown out, for each foot it was off the middle of the doorway: towards the next door, and towards the cup. */
const FARCE = { door: 0.32, cup: 0.15 };
/** The footlights' x. */
export const lampAt = (p: Extract<BackstagePiece, { kind: "finale" }>["lights"], i: number) => p.x1 + ((p.x2 - p.x1) * i) / (p.count - 1);
/** How far out into the light the nest reaches. */
const NEST = 0.85;

export function stepLate(p: BackstagePiece, b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): LateEvent | LateKnock | null {
  const { radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.house ??= {});
  const go = (x: number, y: number, z: number) => {
    b.setLinvel({ x, y, z }, true);
    b.setAngvel({ x: z / r, y: 0, z: -x / r }, true);
  };
  /** Only said once in a while. */
  const say = (k: LateKnock) => {
    if (time - (me.tapped ?? -9) < 0.8) return null;
    me.tapped = time;
    return k;
  };
  switch (p.kind) {
    case "farce": {
      if (v.z >= 0 || pos.y - r > p.y + 0.8) return null;
      const row = pos.z < p.lower[1] ? "c" : "a";
      const face = (row === "a" ? p.lower : p.upper)[0] + 0.17 + r;
      if (pos.z > face + 0.06 || pos.z < face - 0.3) return null;
      const i = p.ways.findIndex((w) => Math.abs(pos.x - w[row]) < p.half - 0.04);
      if (i < 0 || doorAt(p, row, i, time) < 0.6) return null;
      if (i === lockedPair(time)) return null;
      // (They all open, but only the butler's go anywhere.)
      if (i !== butlerAt(p, time).way) return "wrongroom";
      return row === "c" ? "ushered" : "butled";
    }
    case "rails": {
      const [x, y, z] = p.way[0];
      // (A ball its proper size goes straight down between them: there's nothing to do but let it.)
      if (r < p.gap / 2 || pos.z > z + 0.1 || pos.z < z - 0.8 || Math.abs(pos.x - x) > 0.45 || Math.abs(pos.y - r - y) > 0.25 || v.z >= 0) return null;
      return speed > p.pace[0] && speed < p.pace[1] ? "hung" : "dangled";
    }
    case "bridges": {
      const s = sinceKnocked("spilt", time);
      if (s >= 0 && s < MESSY && onGround) {
        const [x1, z1, x2, z2] = p.spill;
        if (pos.x > x1 && pos.x < x2 && pos.z > z1 && pos.z < z2) {
          const k = Math.exp(-2.6 * dt);
          b.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
        }
      }
      for (let i = 0; i < p.ways.length; i++) {
        const { from, to } = p.ways[i];
        const u = (pos.z - from[2]) / (to[2] - from[2]);
        if (u < 0.06 || u > 0.94 || Math.abs(pos.y - r - from[1]) > 0.12) continue;
        if (Math.abs(pos.x - from[0] - (to[0] - from[0]) * u) > p.width / 2 + 0.1) continue;
        // (A computer player can't tell them apart either, and doesn't chance it.)
        if (ctx.blind || i !== realBridge(p.ways.length)) return "torn";
      }
      return null;
    }
    case "traps": {
      const now = trapsAt(p, time);
      const [x, y, z] = p.at[now.next];
      if (Math.abs(pos.x - x) > p.half[0] || Math.abs(pos.z - z) > p.half[1] || pos.y - r > y + 0.2) return null;
      if (now.left < dt * 1.5) {
        if (speed < 0.5) return "sprung";
        go(v.x * 0.3, 9, v.z * 0.3 + 1);
        return "bonked";
      }
      // (Stopped on it, it's aboard: it waits to go up.)
      if (speed < 0.25 && onGround) b.setLinvel({ x: Math.sin(time * 40) * 0.3, y: v.y, z: 0 }, true);
      return null;
    }
    case "chariots": {
      const q = p.belt;
      if (pos.x < q.x1 || pos.x > q.x2 || pos.z < q.z1 || pos.z > q.z2 || pos.y - r > q.y + 1.2) return null;
      for (let i = 0; i < p.sides.length; i++) {
        const [x, z] = p.sides[i];
        const d = pos.z - outriderAt(z, i, time);
        if (Math.abs(pos.x - x) > CHARIOT.wide + r || d > r || d < -CHARIOT.long) continue;
        go((pos.x < x ? -1 : 1) * 0.6, 0.6, Math.max(3.5, speed * 0.5));
        return say("hooved");
      }
      const c = chariotAt(p, time);
      const off = Math.abs(pos.x - p.middle.x);
      const d = pos.z - c.z;
      if (off < CHARIOT.wide + r && d < 0.1 && d > -CHARIOT.long) {
        const closing = c.v - v.z;
        if (c.waiting && d > -0.7 && closing > 0.2 && closing < p.gentle) return off < p.true ? "hitched" : "jolted";
        go((pos.x < p.middle.x ? -1 : 1) * 0.5, 0.6, Math.max(3.5, speed * 0.5));
        return say("hooved");
      }
      if (onGround) {
        const k = 1 - Math.exp(-0.7 * dt);
        b.setLinvel({ x: v.x, y: v.y, z: v.z + (beltSpeed(p, time) - v.z) * k + (speed < 0.3 ? 0.02 : 0) }, true);
      }
      return null;
    }
    case "limelight": {
      const { line } = p;
      const spot = spotAt(p, time);
      const out = Math.hypot(pos.x - spot.x, pos.z - spot.z) > p.radius;
      if (out && !me.star) me.dark = (me.dark ?? 0) + dt;
      if (me.star || pos.x < line.x1 || pos.x > line.x2 || pos.y - r > p.way[0][1] + 1.6) return null;
      const d = pos.z - line.z;
      if (Math.abs(d) > 0.28 + r || v.z * d >= 0) return null;
      if (d > 0) {
        if (!out && (me.dark ?? 0) < DARK) {
          me.star = true;
          return null;
        }
        return "highkick";
      }
      go(v.x * 0.7, 0.4, -Math.max(1.2, Math.abs(v.z) * 0.5));
      return say("footed");
    }
    case "trapeze": {
      const her = flyerAt(p, "first", time);
      const [x, y, z] = her.at;
      if (her.k > 0.14 || pos.y < p.back[1] + 0.8 || Math.abs(v.y) > 3.4) return null;
      return Math.hypot(pos.x - x, pos.z - z) < 0.24 && Math.abs(pos.y - y) < 0.34 ? "swung" : null;
    }
    case "tipplank":
      if (speed > 0.3 || !onGround || Math.abs(pos.x - p.at[0]) > p.size[0] / 2 || Math.abs(pos.z - p.at[2]) > p.size[1] / 2) return null;
      return "upended";
    case "thunder": {
      const [x, y, z] = p.way[0];
      if (Math.abs(pos.x - x) > p.mouth || pos.z > z + 0.1 || pos.z < z - 0.8 || v.z >= 0 || Math.abs(pos.y - r - y) > 0.5) return null;
      const { since } = cannonballAt(p, time);
      if (speed < p.gentle && since > 0.45 && since < p.behind) return "thundered";
      go(v.x * 0.4, 0.8, 4);
      return say("rammed");
    }
    case "finale": {
      if (Math.abs(pos.z - p.line) > 1 || Math.abs(pos.y - r - p.nest[1]) > 0.6) return null;
      const all = (1 << p.lights.count) - 1;
      if (ctx.fire && Math.abs(pos.z - p.line) < p.reach)
        for (let i = 0; i < p.lights.count; i++)
          if (!((me.lit ?? 0) & (1 << i)) && Math.abs(pos.x - lampAt(p.lights, i)) < 0.4) {
            me.lit = (me.lit ?? 0) | (1 << i);
            return "lamp";
          }
      if (Math.hypot(pos.x - p.nest[0], pos.z - p.nest[2]) > NEST) return null;
      if (me.lit === all && speed < p.gentle) return "flown";
      return say("asleep");
    }
  }
}

const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const ease = (u: number) => u * u * (3 - 2 * u);
/** Along a run of points at one pace all the way. */
export function along(points: Vec3[], u: number): Vec3 {
  const ls = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1], q[2] - points[i][2]));
  let d = u * ls.reduce((a, l) => a + l, 0);
  for (let i = 0; i < ls.length; i++) {
    if (d <= ls[i] || i === ls.length - 1) return mix(points[i], points[i + 1], Math.min(1, d / ls[i]));
    d -= ls[i];
  }
  return points[0];
}
/** A smooth curve through some points. */
export function curve(points: Vec3[], u: number): Vec3 {
  const n = points.length - 1;
  const s = Math.min(n - 1e-6, Math.max(0, u) * n);
  const i = Math.floor(s);
  const t = s - i;
  const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(n, i + 2)]];
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as Vec3;
}

/** How long everything takes, for the drawing to keep time with. */
export const TAKES = { doors: 0.5, rails: 2.6, pop: 0.35, up: 0.55, down: 0.75, toss: 1.15, throw: 0.55, lap: 9 };

export function lateScript(hole: HoleDef, e: LateEvent, here: Vec3, r: number, how: How): HauntScript {
  const [x, y, z] = here;
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r, hole.tee[2]];
  const find = <K extends BackstagePiece["kind"]>(kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<TheatrePiece, { kind: K }>;
  switch (e) {
    case "butled":
    case "ushered":
    case "wrongroom": {
      const p = find("farce");
      const row = e === "ushered" || z < p.lower[1] ? "c" : "a";
      const i = p.ways.reduce((a, w, k) => (Math.abs(w[row] - x) < Math.abs(p.ways[a][row] - x) ? k : a), 0);
      const w = p.ways[i];
      const y0 = p.y + r + 0.01;
      if (e === "wrongroom") {
        // In at one, and straight back out into the same corridor from the next one along.
        const back = p.ways[(i + 1) % p.ways.length];
        const south = (row === "c" ? p.upper : p.lower)[0];
        const out: Vec3 = [back[row], y0, south + 0.3 + r];
        return {
          legs: [
            { dur: 0.25, to: [w[row], y0, south - 0.6], sound: "creak", toast: "Oh! I do beg your pardon!" },
            { dur: 0.9, to: [back[row], y0, south - 0.6], size: 0.6 },
            { dur: 0.25, to: out, sound: "wood", size: 1 },
          ],
          end: [0, 2.4],
        };
      }
      const upper = e === "ushered";
      const [south, north] = upper ? p.upper : p.lower;
      const out: Vec3 = [upper ? w.c : w.b, y0, north - 0.25 - r];
      const aim: Vec3 = upper ? hole.cup : [w.c, 0, p.upper[0]];
      // (The further off the middle of the doorway it went in, the further off line he shows it out.)
      const wide = (x - w[row]) * (upper ? FARCE.cup : FARCE.door);
      const dz = aim[2] - out[2];
      const dx = aim[0] - out[0] + wide * Math.abs(dz);
      const l = Math.hypot(dx, dz);
      // (Shown out of the top one, it's always got enough on it to reach the cup.)
      const v = Math.max(upper ? Math.sqrt(1.6 * (l + 0.8)) + 0.3 * (l + 0.8) : 1.5, how.v * (upper ? 0.8 : 0.95));
      return {
        legs: [
          { dur: TAKES.doors * 0.4, to: [upper ? w.c : w.a, y0, south - 0.5], sound: "creak", toast: upper ? "Dinner is served!" : "This way, sir!" },
          { dur: TAKES.doors * 0.6, to: out, sound: "wood" },
        ],
        end: [(dx / l) * v, (dz / l) * v],
      };
    }
    case "hung":
    case "dangled": {
      const p = find("rails");
      const ride = p.way.map(([a, b, c]) => [a, b + r * 0.9, c] as Vec3);
      const view = { from: [6, 4.4, 5] as Vec3, look: [0.4, 0, -1] as Vec3, along: true };
      const on: HauntScript["legs"][number] = { dur: 0.1, to: ride[0] };
      if (e === "dangled")
        return {
          legs: [on, { dur: 0.8, to: ride[1], sound: "creak", view }, { dur: 0.7, to: [ride[1][0] - 1, p.way[0][1] - 2.6, ride[1][2] - 1.6], arc: 0.3, toast: how.v > p.pace[1] ? "Too fast for the bend!" : "Lost its balance!", sound: "gasp", view }],
          end: "lost",
          lost: "Down to the laundry!",
        };
      const end = ride[ride.length - 1];
      return {
        legs: [
          on,
          { dur: TAKES.rails, to: end, path: (u) => along(ride, u), toast: "One size up!", sound: "whirr", view },
          { dur: TAKES.pop, to: [end[0], end[1] + 0.5, end[2] - 0.7], arc: 0.4, toast: "POP!", sound: "bang", shake: 0.08, size: 1 / 3, view },
          { dur: 0.35, to: [cup[0], hole.cup[1] + r / 3, end[2] - 1.4], size: 1 / 3, view },
          { dur: 0.6, to: [cup[0], hole.cup[1] + 0.03, cup[2]], size: 1 / 3, view },
        ],
        end: "cup",
      };
    }
    case "torn":
      return { legs: [{ dur: 0.75, to: [x + 0.2, y - 2.4, z - 0.6], sound: "wood", toast: "RIIIP! That one was paint", shake: 0.05 }], end: "lost", lost: "Straight through the canvas!" };
    case "sprung": {
      const p = find("traps");
      const at = p.at[trapsAt(p, how.t).next];
      const top: Vec3 = [at[0], hole.cup[1] + 2.6, at[2] - 5];
      const view = { from: [(at[0] + cup[0]) / 2, hole.cup[1] + 6.5, hole.cup[2] + 15] as Vec3, look: [(at[0] + cup[0]) / 2, hole.cup[1] + 0.5, hole.cup[2] + 3] as Vec3 };
      return {
        legs: [
          { dur: TAKES.up, to: top, path: (u) => [x + (at[0] - x) * u, y + (top[1] - y) * (1 - (1 - u) ** 2), z + (top[2] - z) * u], toast: "Enter, a demon!", sound: "bang", shake: 0.14, view },
          { dur: TAKES.down, to: cup, arc: 1.2, sound: "whoosh", view },
        ],
        end: "cup",
      };
    }
    case "hitched": {
      const p = find("chariots");
      const ride = Math.max(0.2, chariotAt(p, how.t).toFront);
      const aboard = (t: number): Vec3 => [p.middle.x, p.belt.y + 0.42 + r, chariotAt(p, how.t + t).z - 0.45];
      const view = { from: [5.5, 4, 7] as Vec3, look: [0.6, 0.2, -2] as Vec3, along: true };
      return {
        legs: [
          { dur: 0.25, to: aboard(0.25), arc: 0.15, toast: "Hitched a lift!", sound: "wood", view },
          { dur: Math.max(0.1, ride - 0.25), to: aboard(ride), path: (u) => aboard(0.25 + u * (ride - 0.25)), sound: "whirr", view },
          { dur: TAKES.toss, to: cup, arc: 2.4, toast: "Hail, Caesar!", sound: "fanfarette", view: { from: [cup[0] + 1, cup[1] + 6, cup[2] + 11], look: [cup[0] - 3, cup[1], cup[2] + 1] } },
        ],
        end: "cup",
      };
    }
    case "jolted": {
      const p = find("chariots");
      const side = x < p.middle.x ? -1 : 1;
      return { legs: [{ dur: 0.9, to: [x + side * 7, y + 0.5, z + 1.5], arc: 2.6, toast: "Flung off into the crowd!", sound: "gasp", shake: 0.06 }], end: "lost", lost: "Somebody caught it!" };
    }
    case "highkick":
      return { legs: [{ dur: 0.2, to: [x, y + 0.2, z + 0.1], toast: "They only part for a star!", sound: "gasp" }, { dur: 1.2, to: tee, arc: 4, sound: "boing", shake: 0.06 }], end: "tee" };
    case "swung": {
      const p = find("trapeze");
      const { period } = p.first;
      // Out at the far end of this swing, wherever in the catch it was.
      const out = Math.round(how.t / period) * period + period / 2 - how.t;
      const hers = (t: number): Vec3 => {
        const [a, b, c] = flyerAt(p, "first", how.t + t).at;
        return [a, b - 0.2, c];
      };
      const view = { from: [9, 2.4, 4] as Vec3, look: [0, -0.4, -1.4] as Vec3, along: true };
      const grab: HauntScript["legs"][number] = { dur: 0.18, to: hers(0.18), path: (u) => mix(here, hers(u * 0.18), u), toast: "Caught it!", sound: "gasp", view };
      const leg = (from: number, to: number): HauntScript["legs"][number] => ({ dur: to - from, to: hers(to), path: (u) => hers(from + u * (to - from)), sound: "whoosh", view });
      if (flyerAt(p, "second", how.t + out).k > 0.1) {
        const back: Vec3 = [p.back[0], p.back[1] + r + 0.01, p.back[2]];
        return { legs: [grab, leg(0.18, out), { ...leg(out, out + period / 2), toast: "Nobody there! Back we go" }, { dur: 0.5, to: back, arc: 0.3, sound: "wood", view }], end: [0, 0.2] };
      }
      const his = (t: number): Vec3 => {
        const [a, b, c] = flyerAt(p, "second", how.t + t).at;
        return [a, b - 0.2, c];
      };
      const land = out + p.second.period / 2;
      return {
        legs: [
          grab,
          leg(0.18, out),
          { dur: 0.3, to: his(out + 0.3), path: (u) => mix(hers(out), his(out + 0.3 * u), ease(u)), toast: "Alley-oop!", sound: "fanfarette", view },
          { dur: land - out - 0.3, to: his(land), path: (u) => his(out + 0.3 + u * (land - out - 0.3)), sound: "whoosh", view },
          { dur: 0.45, to: cup, arc: 0.4, sound: "applause", view: { from: [cup[0] + 5, cup[1] + 4, cup[2] + 6], look: [cup[0], cup[1], cup[2]] } },
        ],
        end: "cup",
      };
    }
    case "upended":
      return { legs: [{ dur: 0.4, to: [x, y - 0.1, z], sound: "creak", toast: "It isn't nailed down!" }, { dur: 0.8, to: [x + 0.3, y - 5, z + 1.4], sound: "whoosh" }], end: "lost", lost: "Off the loose plank!" };
    case "thundered": {
      const p = find("thunder");
      const where = pointsFor(cannonballAt(p, how.t).n + 1, how.t);
      const lengths = p.way.length - 1;
      const stop = where === 0 ? 1 : (where + 1) / lengths;
      const at = (u: number): Vec3 => {
        const [a, b, c] = downRun(p, where, u * stop * 0.9999);
        return [a, b + r + 0.04, c];
      };
      const view = { from: [4, 7, 9] as Vec3, look: [-1.5, -0.6, -1.5] as Vec3, along: true };
      const roll: HauntScript["legs"][number] = { dur: p.ride * stop, to: at(1), path: at, toast: "Cue thunder!", sound: "thunder", shake: 0.06, view };
      const on: HauntScript["legs"][number] = { dur: 0.15, to: at(0) };
      if (where === 0) return { legs: [on, roll], end: [0, -2.7] };
      if (where === 1) return { legs: [on, roll, { dur: 0.5, to: [p.net[0], p.net[1] - 0.8, p.net[2]], toast: "Wrong turning! Into the net", sound: "soft", view }, { dur: 1.3, to: tee, arc: 2.5, sound: "whirr" }], end: "tee" };
      return { legs: [on, roll, { dur: 0.35, to: [p.bucket[0], p.bucket[1] - 0.7, p.bucket[2]], sound: "splash", view }], end: "lost", lost: "Into the fire bucket!" };
    }
    default: {
      const p = find("finale");
      const fly = (u: number) => curve([[x, y + 0.6, z], ...p.lap.slice(1)], u);
      const land = p.lap[p.lap.length - 1];
      const view = { from: [-1, 3.6, -7.5] as Vec3, look: [0, -0.5, 2] as Vec3, along: true };
      return {
        legs: [
          { dur: 1.3, to: [x, y + 0.6, z], toast: "She's waking up!", sound: "fizz", shake: 0.1, view: { from: [x - 5, y + 3.2, z + 5], look: [x + 0.4, y + 0.8, z] } },
          { dur: TAKES.lap, to: land, path: (u) => fly(u < 0.9 ? ease(u / 0.9) * 0.93 : 0.93 + (u - 0.9) * 0.7), toast: "The Royal Albatross flies!", sound: "fanfare", shake: 0.2, view },
          { dur: 0.6, to: cup, sound: "applause", view: { from: [cup[0] - 5, cup[1] + 4, cup[2] + 6], look: [cup[0], cup[1] + 0.5, cup[2]] } },
        ],
        end: "cup",
      };
    }
  }
}
