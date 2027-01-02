// Ball rules for the hotel's own pieces. stepBallRules calls stepHotelRules
// once a physics step for a ball on a hotel hole. Something taking hold of the
// ball returns a HotelEvent; hotelScript says where it takes it.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { BALL_LINEAR_DAMPING } from "../constants";
import { turntable, type HauntScript } from "../haunted/rules";
import type { DryerPiece, DumbWaiterPiece, HotelPiece } from "../holes/hotelTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { bounceBack, inside } from "../space/bounce";
import { FLOORS, liftOpen, plateAt, plateLong, shutterUp, tillPing, wanted } from "./clock";
import { hotelLive } from "./fx";
import { cheapScript, stepCheapRooms } from "./cheapRooms";
import { leisureScript, stepLeisure } from "./leisure";
import { lobbyScript, stepLobby } from "./lobby";
import { barsAt, clear, PATIENCE, shove, SPRING } from "./parade";
import { stepTop, topScript } from "./top";
import { against, stepUpper, upperScript } from "./upper";

/** What can take the ball away (hotelScript says where to)... */
const CARRIED = ["tumbled", "dizzied", "hoisted", "returned", "posted", "whirled", "spun", "toasted", "scraped", "portered", "evicted", "sleepwalked", "strayed", "dominoed", "trampolined", "flopped", "ousted", "flumed", "becalmed", "capsized", "chopped", "pampered", "kneaded", "partnered", "ejected", "turnedaway", "welcomed", "plunged", "polished", "retrieved", "mustered", "tackled", "frisked", "safetied", "airlifted", "blownback", "expressed", "bundledout", "herded"] as const;
export type HotelEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about, or gets knocked by it. */
const KNOCKS = ["jostled", "peeped", "liftshut", "doorstopped", "shuttered", "clonked", "washershut", "floured", "unstamped", "purred", "soaped", "shouted", "refused", "buttered", "dinged", "hurried", "charred", "billed", "rapped", "alarmed", "invoiced", "tiptoed", "wobbled", "reserved", "basted", "congaed", "gonged", "tinged", "clanged", "towelled", "chilled", "papered", "kindled", "triggered", "cleared", "summoned", "flustered", "doused", "scanned", "waveddown", "checkedout"] as const;
export type HotelKnock = (typeof KNOCKS)[number];
/** (These send the ball off some other way: not a bad bounce to be put right.) */
export const BUNDLED: ReadonlySet<string> = new Set(["jostled", "peeped", "liftshut", "doorstopped", "shuttered", "clonked", "washershut", "floured", "unstamped", "refused", "billed", "wobbled", "towelled", "papered"]);
export const isHotelCarried = (e: string | null): e is HotelEvent => CARRIED.includes(e as HotelEvent);
export const isHotelKnock = (e: string | null): e is HotelKnock => KNOCKS.includes(e as HotelKnock);

/** The dryer: faster than this and a ball comes straight back off the drum. How much of its pace one keeps, coming out, and how much further off line it comes out than it went in. */
export const DRYER = { most: 10.5, keep: 0.62, least: 3, wide: 0.22 };
/** The dumb waiter: as good as stopped. How fast it's tipped out, and how far off line (radians) for each foot off the middle of the plate. */
export const LIFT = { still: 0.13, wait: 0.55, up: 1.3, tipping: 0.5, tip: 3.4, wide: 0.16, rim: 2.4 };

/** Syrup: how hard it pulls on a ball (ft/s²). */
const SYRUP = 9;

/** The minibar's shelf: not much. Suds: hardly anything to slow a ball down. */
export function hotelDrag(hole: HoleDef, pos: { x: number; z: number }): { resist: number; back: number } | null {
  for (const p of hole.pieces) if (p.kind === "syrup" && inside(p.over, pos.x, pos.z)) return { resist: SYRUP, back: 0 };
  for (const p of hole.pieces) if (p.kind === "minibar" && inside(p.shelf, pos.x, pos.z)) return { resist: 0.5, back: BALL_LINEAR_DAMPING * 0.4 };
  if (!hotelLive.jinxed) return null;
  for (const p of hole.pieces) if (p.kind === "suds" && inside(p.over, pos.x, pos.z)) return { resist: 0.12, back: BALL_LINEAR_DAMPING * 0.9 };
  return null;
}

export function stepHotelRules(b: RuleBody, st: RuleState, ctx: RuleCtx, dt: number): HotelEvent | HotelKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.hotel ??= {});
  me.wait = Math.max(0, (me.wait ?? 0) - dt);
  me.since ??= time;
  let turned = false;

  for (const [n, p] of hole.pieces.entries()) {
    if (p.kind === "parade" || p.kind === "peepers") {
      if (Math.abs(pos.y - r - (p.kind === "parade" ? (p.y ?? 0) : 0)) > 1.2) continue;
      const [now, was] = [barsAt(p, time), barsAt(p, time - dt)];
      const first = !(me.under ??= new Set()).has(`${n}`);
      if (first) me.under.add(`${n}`);
      for (const [i, bar] of now.entries()) {
        // (Whoever's standing right over it when it's hit lifts their feet.)
        const name = `${n}/${i}`;
        const room = clear(bar, pos.x, pos.z, r);
        if (first && room < 0) me.under.add(name);
        if (me.under.has(name)) {
          if (room > 0.1) me.under.delete(name);
          continue;
        }
        if (room > 0.3 || (me.bumps ?? 0) >= PATIENCE) continue;
        const hard = shove(b, bar, was[i], r, dt, p.kind === "parade" ? SPRING[p.who] : 0.5);
        if (hard < 0.5) continue;
        me.bumps = (me.bumps ?? 0) + 1;
        return p.kind === "parade" ? "jostled" : "peeped";
      }
      continue;
    } else if (p.kind === "liftdoors") {
      if (liftOpen(p, time) > 0.5) continue;
      const side = against(p.gate, pos, v, r, dt, undefined, p.y);
      if (!side) continue;
      const across = "x" in p.gate;
      bounceBack(b, r, across ? side : 0, across ? 0 : side);
      return speed > 0.8 ? "liftshut" : null;
    } else if (p.kind === "susan") {
      if (turntable(p, b, st, r, dt)) turned = true;
      continue;
    } else if (p.kind === "baydoor") {
      const z = p.from[1];
      // (The cat likes it there.)
      if ((shutterUp(p, time) && !hotelLive.jinxed) || pos.x < p.from[0] - r || pos.x > p.to[0] + r || pos.y - r > 1) continue;
      const side = Math.sign(pos.z - z) || 1;
      if (v.z * side >= 0 || Math.abs(pos.z - z) > 0.08 + r + Math.abs(v.z) * dt) continue;
      bounceBack(b, r, 0, side);
      return speed > 0.8 ? "shuttered" : null;
    } else if (p.kind === "dryer") {
      const { z, x1, x2 } = p.door;
      if (pos.x < x1 - r || pos.x > x2 + r || pos.y - r > 1 || pos.z > z + 0.3 || pos.z < z - 2.3) continue;
      // The door's only open for a first putt.
      if (ctx.gravesShut) {
        if (v.z >= 0 || pos.z - r + v.z * dt > z + 0.1) continue;
        bounceBack(b, r, 0, 1);
        return speed > 0.8 ? "washershut" : null;
      }
      if (pos.z > z - 0.25 || me.wait) continue;
      if (speed > DRYER.most) {
        me.wait = 1;
        bounceBack(b, r, 0, 1);
        return "clonked";
      }
      const left = tillPing(p, time);
      // (A computer player doesn't know when it pings.)
      return left >= p.last[0] && left <= p.last[1] && !ctx.blind ? "tumbled" : "dizzied";
    } else if (p.kind === "dumbwaiter") {
      const [x1, z1, x2, z2] = p.over;
      // (The rims are hot from here on. Nothing that's been bounced in off them gets served.)
      if (pos.z > z1 - LIFT.rim && pos.z < z2 && ((pos.x > x1 && pos.x < x1 + 0.3) || (pos.x < x2 && pos.x > x2 - 0.3))) me.spilt = true;
      if (pos.x < x1 || pos.x > x2 || pos.z < z1 || pos.z > z2 + 0.3 || pos.y - r > 1) continue;
      // The flour sacks at the end: no coming back off those.
      if (v.z > 0 && pos.z + r + v.z * dt > z2) {
        bounceBack(b, r, 0, -1, 0.01);
        return speed > 0.8 ? "floured" : null;
      }
      // It only goes up with something that's stopped on it (and only for a first putt).
      if (ctx.gravesShut || speed > LIFT.still) continue;
      return plateAt(p, pos.z) === wanted() && !me.spilt && !ctx.blind ? "hoisted" : "returned";
    } else if (p.kind === "pest") {
      const [nx, nz] = p.facing;
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const into = -(v.x * nx + v.z * nz);
      if (me.wait || into < 0.4 || Math.abs(dx * nz - dz * nx) > 0.5 || dx * nx + dz * nz > 0.16 + r + into * dt || dx * nx + dz * nz < -0.3 || Math.abs(pos.y - r - p.at[1]) > 0.6) continue;
      me.wait = 1;
      return p.does;
    } else {
      const e = (hole.number < 7 ? stepLobby : hole.number < 10 ? stepCheapRooms : hole.number < 13 ? stepLeisure : hole.number < 16 ? stepUpper : stepTop)(p as HotelPiece, b, ctx, pos, v, dt, me);
      if (e !== undefined) return e;
    }
  }
  if (!turned) st.gear = undefined;
  return null;
}

/** How long the dryer goes round for with a ball in it that's missed the ping. */
const ROUND = 1.5;
const TOSS = 0.3;

/** What each set piece does with the ball once it's got it. `v`: how it went in. */
export function hotelScript(hole: HoleDef, e: HotelEvent, pos: { x: number; y: number; z: number }, r: number, { t, v }: { t: number; v: Vec2 }): HauntScript {
  const lobby = lobbyScript(hole, e, pos, r, { t, v }) ?? cheapScript(hole, e, pos, r, { t, v }) ?? leisureScript(hole, e, pos, r, { v }) ?? upperScript(hole, e, pos, r) ?? topScript(hole, e, pos, r, { v });
  if (lobby) return lobby;
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const speed = Math.hypot(...v);
  if (e === "tumbled" || e === "dizzied") {
    const p = hole.pieces.find((q) => q.kind === "dryer") as DryerPiece;
    const [x1, z1, x2, z2] = p.body;
    const mid = (x1 + x2) / 2;
    const deep = (z1 + z2) / 2;
    // Round and round with the towels, as seen through the door.
    const R = 1.75;
    const round = (turns: number) => (u: number): Vec3 => {
      const a = u * turns * Math.PI * 2 - Math.PI / 2;
      const k = Math.min(1, u * 6);
      return [here[0] + (mid + Math.cos(a) * R - here[0]) * k, here[1] + (2.2 + Math.sin(a) * R - here[1]) * k, here[2] + (deep + 2.6 - here[2]) * k];
    };
    const view = { from: [mid - 4.5, 4.6, p.door.z + 8] as Vec3, look: [mid, 1.7, deep] as Vec3 };
    if (e === "dizzied") {
      // (It's only just pinged, or it won't for a while.)
      const late = tillPing(p, t) > p.period - 1.5;
      const go = round(2.25);
      return {
        legs: [
          { dur: ROUND, view, to: go(1), path: go, toast: late ? "Too late! It's just pinged" : "Too early! Get in for the last second", sound: "whoosh" },
          { dur: TOSS, view, to: [(p.door.x1 + p.door.x2) / 2, hole.tee[1] + r + 0.02, p.door.z + 0.55], arc: 0.2, sound: "thud", toast: "Dizzy. Out by the front" },
        ],
        end: [-0.9, 2.2],
      };
    }
    const left = Math.max(0.1, tillPing(p, t));
    const go = round(0.5 + left);
    const out: Vec3 = [p.out[0], hole.cup[1] + r + 0.02, p.out[1]];
    // Out of the back about as fast as it went in, and as straight.
    const through = here[0] - (v[1] ? (v[0] / v[1]) * (here[2] - p.door.z) : 0);
    const off = (through - (p.door.x1 + p.door.x2) / 2) * DRYER.wide;
    const a = Math.atan2(hole.cup[0] - out[0], hole.cup[2] - out[2]) + off;
    const pace = Math.max(DRYER.least, speed * DRYER.keep);
    const back = { from: [out[0] - 5, 4.2, out[2] + 1.5] as Vec3, look: [out[0] - 2.6, 0, out[2] - 1.2] as Vec3 };
    return {
      legs: [
        { dur: left, view, to: go(1), path: go, toast: "In it goes!", sound: "whoosh" },
        { dur: TOSS, view: back, to: out, arc: 0.25, toast: "Ping!", sound: "chime", shake: 0.05 },
      ],
      end: [Math.sin(a) * pace, Math.cos(a) * pace],
    };
  }
  const p = hole.pieces.find((q) => q.kind === "dumbwaiter") as DumbWaiterPiece;
  const [x1, z1, x2] = p.over;
  const n = plateAt(p, here[2]);
  const mid = z1 + (n + 0.5) * plateLong(p);
  const high = p.top[1] + r + 0.55;
  const view = { from: [x1 - 4.2, 5.4, z1 - 2.6] as Vec3, look: [x2, 1.1, mid] as Vec3 };
  if (e === "returned") {
    const back = LIFT.up * 0.7;
    return {
      legs: [
        { dur: LIFT.wait, view, to: here, toast: `It's stopped on the ${FLOORS[n]}`, sound: "bell" },
        { dur: back, view, to: [here[0], high, here[2]], sound: "whirr" },
        { dur: back, view, to: here, toast: n === wanted() ? "It's slopped over the side! Send it back" : `Nobody ordered ${FLOORS[n]}! Send it back`, sound: "chime" },
        { dur: 0.35, to: [(x1 + x2) / 2, hole.tee[1] + r + 0.02, z1 - 0.4], arc: 0.3, sound: "wood" },
      ],
      end: [-0.5, -1.6],
    };
  }
  const tip: Vec3 = [p.top[0], p.top[1] + r + 0.02, p.top[2]];
  // The nearer the middle of the plate, the straighter it's tipped out.
  const off = (here[2] - mid) * LIFT.wide + (here[0] - (x1 + x2) / 2) * LIFT.wide * 0.6;
  const a = Math.atan2(hole.cup[0] - tip[0], hole.cup[2] - tip[2]) + off;
  return {
    legs: [
      { dur: LIFT.wait, view, to: here, toast: `It's stopped on the ${FLOORS[n]}!`, sound: "bell" },
      { dur: LIFT.up, view, to: [here[0], high, here[2]], toast: "Going up!", sound: "whirr" },
      { dur: LIFT.tipping, to: tip, arc: 0.4, toast: "Table four, that's yours!", sound: "chime" },
    ],
    end: [Math.sin(a) * LIFT.tip, Math.cos(a) * LIFT.tip],
  };
}
