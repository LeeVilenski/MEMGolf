// Ball rules for the top of the hotel (holes 16 to 18): the bodyguards, the
// helicopter and the laundry chute. rules.ts calls these along with its own.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { HelipadPiece, HotelPiece, LaundryPiece, SecurityPiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { backAlong, bounceBack } from "../space/bounce";
import { intoMouth } from "./leisure";
import type { HotelEvent, HotelKnock } from "./rules";
import { along, track } from "./track";
import { against } from "./upper";

/** The chute: how fast a ball goes down it (ft/s), how fast it leaves (of what it came with), how much of being off line it keeps, and how much it's put right by (the padding turns a ball a shade wide). */
export const CHUTE = { rush: 15, keep: 1.17, wide: 0.17, true: 0.035 };

/** The helicopter: how long it takes to hook a ball, to go up with it, to carry it over and to put it down. How fast it's let go of, and how much further off line for each foot it was off the middle. */
export const HOIST = { hook: 0.6, up: 0.9, over: 1.9, down: 0.9, out: 3.4, wide: 0.55 };
/** How far over it's got (0 to 1), and how high, that long after it's got the ball. */
export const hoistAt = (s: number) => ({ u: smooth((s - HOIST.hook - HOIST.up) / HOIST.over), up: 3 * (smooth((s - HOIST.hook) / HOIST.up) - smooth((s - HOIST.hook - HOIST.up - HOIST.over) / HOIST.down)) });
const smooth = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

type Pos = { x: number; y: number; z: number };

export function stepTop(p: HotelPiece, b: RuleBody, ctx: RuleCtx, pos: Pos, v: { x: number; z: number }, dt: number, me: NonNullable<RuleState["hotel"]>): HotelEvent | HotelKnock | null | undefined {
  const { radius: r, time } = ctx;
  const speed = Math.hypot(v.x, v.z);
  if (p.kind === "security") {
    if (ctx.gravesShut && against(p.way, pos, v, r, dt, 1)) {
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "refused" : null;
    }
    const [dx, dz] = [pos.x - p.at[0], pos.z - p.at[1]];
    const d = Math.hypot(dx, dz);
    // (They stand aside for the carpet.)
    if (pos.y - r > 1 || d > p.rings[0] + 1.2 || (Math.abs(dx) < p.half && dz < 0)) return undefined;
    const out = (v.x * dx + v.z * dz) / (d || 1);
    const last = p.rings[2];
    // Whoever's got in stays in.
    if ((me.past === undefined || me.past === 3) && d < last + 0.3) {
      if (out <= 0 || d + r + out * dt < last) return undefined;
      bounceBack(b, r, -dx / d, -dz / d);
      return null;
    }
    me.past ??= 0;
    if (speed < 0.12) return "tackled";
    if (me.past < 3 && d - r < p.rings[me.past]) {
      if (ctx.blind || Math.abs(time - (me.since ?? time) - p.meets[me.past]) > p.slack || Math.abs(dx * Math.sin(p.towards) - dz * Math.cos(p.towards)) > p.narrow) return "tackled";
      me.past++;
      if (me.past === 3) return "cleared";
    }
    return undefined;
  }
  if (p.kind === "helipad") {
    const [ex, ey, ez] = p.eye;
    if (pos.y < ey - 0.5) return pos.z < p.way.z + 0.5 && Math.hypot(pos.x - ex, pos.z - ez) < p.radius + 6 && pos.x < ex + 7.8 ? "safetied" : undefined;
    if (ctx.gravesShut && against(p.way, pos, v, r, dt, 1, ey)) {
      bounceBack(b, r, 0, 1);
      return speed > 0.8 ? "refused" : null;
    }
    // (The pad, and the way on to it.)
    if (pos.z > p.way.z || !(Math.hypot(pos.x - ex, pos.z - ez) < p.radius || (pos.z > ez && pos.x > p.way.x1 - 0.6 && pos.x < p.way.x2 + 0.8))) return undefined;
    if (speed < 0.12) return "safetied";
    // As it comes level with the middle: is it under the hook, and can he get it?
    if ((ex - pos.x) * v.x + (ez - pos.z) * v.z > 0) return undefined;
    const off = Math.abs((pos.x - ex) * v.z - (pos.z - ez) * v.x) / speed;
    return !ctx.blind && off < p.calm && speed >= p.pace[0] && speed <= p.pace[1] ? "airlifted" : "safetied";
  }
  if (p.kind === "laundry") {
    if (against(p.desk, pos, v, r, dt, 1)) {
      bounceBack(b, r, 1, 0);
      return null;
    }
    if (pos.x < p.desk.x - 0.2 && pos.z > p.desk.z1 && pos.y < 1 && speed < 0.12) return "bundledout";
    const into = intoMouth(p, b, ctx, pos, v, dt);
    if (into !== true) return into === false ? undefined : into;
    return !ctx.blind && speed >= p.pace[0] && speed <= p.pace[1] ? "expressed" : "bundledout";
  }
  return undefined;
}

/** What each does with the ball once it's got it. (Undefined: it isn't one of these.) `v`: how it went in. */
export function topScript(hole: HoleDef, e: HotelEvent, pos: Pos, r: number, { v }: { v: Vec2 }): HauntScript | undefined {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const lift = ([x, y, z]: Vec3, up = 0.02): Vec3 => [x, y + r + up, z];
  const speed = Math.hypot(...v);
  if (e === "tackled") {
    const p = hole.pieces.find((q) => q.kind === "security") as SecurityPiece;
    const view = { from: [here[0] - 4, 8.5, here[2] + 9.5] as Vec3, look: [here[0], 0.6, here[2]] as Vec3 };
    return {
      legs: [
        { dur: 0.7, view, to: [here[0], here[1] - 0.05, here[2]], toast: "GET DOWN!", sound: "thud", shake: 0.12 },
        { dur: 1.2, to: lift(p.back), arc: 1.6, toast: "This way, sir. Hands where I can see them", sound: "whoosh" },
      ],
      end: [0, 0],
    };
  }
  if (e === "frisked") {
    const to = backAlong(hole, here[0], here[2], 10, r);
    return { legs: [{ dur: 0.6, to: [here[0], here[1] + 0.5, here[2]], sound: "soft" }, { dur: 1.3, to: [to[0], to[1] + 0.5, to[2]], sound: "whoosh" }, { dur: 0.3, to, sound: "thud" }], end: [0, 0] };
  }
  if (e === "airlifted") {
    const p = hole.pieces.find((q) => q.kind === "helipad") as HelipadPiece;
    const [ex, ey, ez] = p.eye;
    const low = { from: [ex - 5.5, ey + 3.6, ez + 8] as Vec3, look: [ex, ey + 1.4, ez] as Vec3 };
    const high = { from: [ex - 7, ey + 8.5, ez + 9] as Vec3, look: [ex + 1.6, ey + 1.8, ez - 7] as Vec3 };
    const slung = (t: number): Vec3 => { const { u, up } = hoistAt(t); return [ex + (p.out[0] - ex) * u + Math.sin(t * 3) * 0.12 * Math.min(1, up), ey + r + 0.02 + up, ez + (p.out[2] - ez) * u]; };
    const [a, b, c] = [HOIST.hook, HOIST.hook + HOIST.up, HOIST.hook + HOIST.up + HOIST.over];
    const way = Math.atan2(hole.cup[0] - p.out[0], hole.cup[2] - p.out[2]) + (ex - here[0]) * HOIST.wide;
    return {
      legs: [
        { dur: a, view: low, to: slung(a), toast: "Got it! Hold tight", sound: "snap" },
        { dur: HOIST.up, view: low, to: slung(b), path: (u) => slung(a + u * HOIST.up), toast: "Going up!", sound: "whoosh" },
        { dur: HOIST.over, view: high, to: slung(c), path: (u) => slung(b + u * HOIST.over), toast: "Airlifted!", sound: "whoosh" },
        { dur: HOIST.down, view: high, to: lift(p.out), path: (u) => slung(c + u * HOIST.down), toast: "Easy does it...", sound: "soft" },
      ],
      end: [Math.sin(way) * HOIST.out, Math.cos(way) * HOIST.out],
    };
  }
  if (e === "safetied") {
    const p = hole.pieces.find((q) => q.kind === "helipad") as HelipadPiece;
    const [ex, ey, ez] = p.eye;
    const [dx, dz] = [here[0] - ex || 0.1, here[2] - ez];
    const l = Math.hypot(dx, dz) || 1;
    const far: Vec3 = [ex + (dx / l) * (p.radius + 1.6), ey - 1, Math.min(ez + (dz / l) * (p.radius + 1.6), p.way.z - 2)];
    const why = Math.hypot(dx, dz) > 1.6 ? "Not enough to get across" : speed > p.pace[1] && Math.hypot(dx, dz) < p.calm * 1.4 ? "Too fast for the hook!" : speed < p.pace[0] ? "Too gentle. Whoosh!" : "Whoosh! It's only calm right in the middle";
    const view = { from: [ex - 8.5, ey + 8.5, ez + 13] as Vec3, look: [ex, ey, ez + 1] as Vec3 };
    return {
      legs: [
        { dur: 0.75, view, to: far, arc: 1.2, toast: here[1] < ey ? "Into the safety net" : why, sound: "whoosh" },
        { dur: 0.5, view, to: [far[0], far[1] + 0.1, far[2]], arc: 0.4, sound: "boing" },
        { dur: 1.2, to: lift(p.back), arc: 2.4, toast: "\"Yours, I think\"", sound: "soft" },
      ],
      end: [0, 0],
    };
  }
  if (e === "blownback") return { legs: [{ dur: 1, to: backAlong(hole, here[0], here[2], 9, r), arc: 1.4, toast: "Hold on to your hats!", sound: "whoosh" }], end: [0, 0] };
  if (e === "herded") return { legs: [{ dur: 1.1, to: backAlong(hole, here[0], here[2], 14, r), arc: 0.9, toast: "Mind your backs! Taxi!", sound: "honk" }], end: [0, 0] };
  if (e === "expressed" || e === "bundledout") {
    const p = hole.pieces.find((q) => q.kind === "laundry") as LaundryPiece;
    const way = track(p.chute, 1.1);
    const down = (from: number, to: number) => (u: number) => lift(along(way, from + (to - from) * u));
    const [mx, mz] = [p.lip[0], p.lip[2]];
    if (here[1] < 1.2) return { legs: [{ dur: 0.5, to: here, toast: "Left luggage. Back upstairs with it", sound: "bell" }, { dur: 1.4, to: lift(p.back), arc: 3, sound: "whoosh" }], end: [0, 0] };
    if (e === "bundledout") {
      const view = { from: [mx + 4, 11, mz + 14] as Vec3, look: [mx - 2.5, 2, mz + 5] as Vec3 };
      const why = speed > p.pace[1] ? "Too fast! It's burst out through the side" : "The lift won. Out at the ninth floor, with the sheets";
      return {
        legs: [
          { dur: 0.12, view, to: down(0, 0)(0) },
          { dur: 0.9, view, to: down(0, 0.3)(1), path: down(0, 0.3), toast: "Down the laundry chute!", sound: "whoosh" },
          { dur: 0.6, view, to: [p.lip[0] + 1.4, p.lip[1] - 0.7, p.lip[2] + 3.6], arc: 0.8, toast: why, sound: "soft" },
          { dur: 1.1, to: lift(p.back), arc: 2.4, sound: "whoosh" },
        ],
        end: [0, 0],
      };
    }
    // (As far off line as it was going in.)
    const l = Math.hypot(...p.line);
    const off = (((here[0] - p.lip[0]) * p.line[1] - (here[2] - p.lip[2]) * p.line[0]) / l) * CHUTE.wide - CHUTE.true;
    const a = Math.atan2(hole.cup[0] - p.out[0], hole.cup[2] - p.out[2]) + off;
    const pace = speed * CHUTE.keep;
    const leg = (from: number, to: number, view: { from: Vec3; look: Vec3 }, toast: string) => ({ dur: (way.length * (to - from)) / CHUTE.rush, view, to: down(from, to)(1), path: down(from, to), toast, sound: "whoosh" as const });
    return {
      legs: [
        { dur: 0.12, to: down(0, 0)(0) },
        leg(0, 0.5, { from: [mx + 5, 11, mz + 15], look: [mx - 3, 1.6, mz + 7] }, "Going down! It's a race..."),
        leg(0.5, 1, { from: [mx + 6, 9, mz + 38], look: [mx - 1, 0.4, mz + 26] }, "Ninth... fifth... third... Beaten it!"),
        { dur: 0.1, to: lift(p.out), sound: "bell", shake: 0.05 },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
}
