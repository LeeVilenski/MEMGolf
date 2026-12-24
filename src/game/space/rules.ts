// Ball rules for the station's own pieces. stepBallRules calls stepSpaceRules
// once a physics step for a ball on a space hole. Something taking hold of the
// ball returns a SpaceEvent; spaceScript says where it takes it.
import type { HoleDef, Vec3 } from "../holes/types";
import type { AirlockPiece, CarouselPiece } from "../holes/spaceTypes";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { GRAVITY } from "../constants";
import { send } from "../island/late";
import { CASE, airlockAt, beltPoint, caseAt, caseNear, chuteAt, contentsOf, hatchAt, tillBlow } from "./clock";

/** What can take the ball away (spaceScript says where to)... */
const CARRIED = ["aired", "packed", "vented", "flattened", "drifted"] as const;
export type SpaceEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about, or gets knocked by it. */
const KNOCKS = ["doored", "obstructed", "occupied", "missed", "closed", "called", "sent", "unswitched"] as const;
export type SpaceKnock = (typeof KNOCKS)[number];
export const isSpaceCarried = (e: string | null): e is SpaceEvent => CARRIED.includes(e as SpaceEvent);
export const isSpaceKnock = (e: string | null): e is SpaceKnock => KNOCKS.includes(e as SpaceKnock);

/** With the gravity off, a ball floats this far up (over the walls)... */
const FLOAT = 0.62;
/** ...and gets there about this fast. */
const RISE = 2.4;
/** Hit the airlock's far door faster than this and it thinks you're stuck in it: out you go, this fast. */
const SENSOR = { from: 1.3, out: 5 };
/** A ball slower than this in the airlock has as good as stopped. */
const SETTLED = 0.7;

/** Seconds of floating a ball has left (0: the gravity's on). */
export const floating = (st: RuleState) => st.space?.float ?? 0;

/** Off a flat face, at a fraction of the pace. */
function bounceBack(b: RuleBody, r: number, nx: number, nz: number, keep = 0.45) {
  const v = b.linvel();
  const into = v.x * nx + v.z * nz;
  if (into >= 0) return;
  send(b, v.x - nx * into * (1 + keep), v.z - nz * into * (1 + keep), r);
}

export function stepSpaceRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): SpaceEvent | SpaceKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.space ??= {});
  me.wait = Math.max(0, (me.wait ?? 0) - dt);

  if (me.float) {
    me.float = Math.max(0, me.float - dt);
    // (Only holding it up. Nothing slows it down: see stepBallRules.)
    if (me.float) {
      b.setLinvel({ x: v.x, y: Math.max(-1, Math.min(RISE, (hole.cup[1] + r + FLOAT - pos.y) * 5)) - GRAVITY * dt, z: v.z }, true);
      st.air = 0.6;
    }
  }

  for (const p of hole.pieces) {
    if (p.kind === "airlock") {
      const [x1, z1, x2, z2] = p.room;
      if (pos.x < x1 || pos.x > x2 || pos.y - r > 1) continue;
      const state = airlockAt(p, time);
      // The far door only ever lets things out.
      const edge = (z: number, open: boolean) => {
        const side = Math.sign(pos.z - z) || 1;
        if (open || v.z * side >= 0 || Math.abs(pos.z - z) > 0.12 + r + Math.abs(v.z) * dt) return false;
        bounceBack(b, r, 0, side);
        return true;
      };
      // (While it's throwing one back out, the near door's open.)
      if (pos.z > z1 && Math.abs(v.z) > SENSOR.from && !me.wait && edge(z1, false)) {
        me.wait = 1.2;
        me.out = true;
        send(b, 0, SENSOR.out, r);
        return "obstructed";
      }
      if (me.out && (!me.wait || pos.z > z2 + 0.4)) me.out = false;
      if (edge(z2, !!me.out || (state.open === "near" && !ctx.gravesShut)) || edge(z1, false)) return speed > 0.8 ? "doored" : null;
      // (Nothing can stay in there: a ball knocked in some other way is blown back out.)
      if (onGround && !me.out && speed < SETTLED && pos.z > z1 && pos.z < z2 + 0.02) return ctx.gravesShut ? "vented" : "aired";
    } else if (p.kind === "carousel") {
      const [hx, hz] = p.hatch;
      if (Math.abs(pos.z - hz) > p.width / 2 || pos.x < p.edge - 0.6 || pos.x > hx + 1 || pos.y - r > 1 || v.x <= 0) continue;
      if (ctx.gravesShut) {
        if (pos.x + r + v.x * dt < p.edge - 0.1) continue;
        bounceBack(b, r, -1, 0);
        return "closed";
      }
      if (pos.x + r < hx - 0.42) continue;
      // Something's going past: which case is it?
      const near = caseNear(p, p.loop[3] - pos.z, time);
      const hit = Math.abs(near.off) < CASE / 2 + r;
      // (A computer player doesn't know which one's empty.)
      if (hit && contentsOf(near.i) === 0 && !ctx.blind) return "packed";
      bounceBack(b, r, -1, 0, 0.6);
      return hit ? "occupied" : "missed";
    } else if (p.kind === "gravity") {
      if (me.float || me.wait || pos.y - r > 0.6 || Math.abs(pos.z - p.at[2]) > p.width / 2) continue;
      if (v.x < 0.8 || pos.x + r + v.x * dt < p.at[0] - 0.03) continue;
      me.wait = 1;
      me.float = p.secs;
      return "unswitched";
    } else if (p.kind === "button") {
      const [nx, nz] = p.facing;
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const into = -(v.x * nx + v.z * nz);
      if (me.wait || into < 0.4 || Math.abs(dx * nz - dz * nx) > 0.5 || dx * nx + dz * nz > 0.16 + r + into * dt || pos.y - r > 0.6) continue;
      me.wait = 1;
      return hole.number === 1 ? "called" : "sent";
    }
  }
  return null;
}

/** Where a ball at (x, z) would be, `d` feet back the way it came. (Never past the tee.) */
export function backAlong(hole: HoleDef, x: number, z: number, d: number, r: number): Vec3 {
  const way = [hole.tee, ...(hole.flyover ?? []), hole.cup];
  let at = 0;
  let near = 0;
  let best = Infinity;
  const legs = way.slice(1).map((b, i) => {
    const a = way[i];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const u = Math.max(0, Math.min(l, ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / l));
    const off = Math.hypot(x - a[0] - ((b[0] - a[0]) * u) / l, z - a[2] - ((b[2] - a[2]) * u) / l);
    if (off < best) [best, near] = [off, at + u];
    at += l;
    return { a, b, l };
  });
  let left = Math.max(0.8, near - d);
  for (const { a, b, l } of legs) {
    if (left > l) {
      left -= l;
      continue;
    }
    const k = left / l;
    // (A bit to one side, so they don't all end up on the same spot.)
    return [a[0] + (b[0] - a[0]) * k + ((Math.abs(x) * 7) % 0.8) - 0.4, a[1] + r + 0.02, a[2] + (b[2] - a[2]) * k + ((Math.abs(z) * 7) % 0.8) - 0.4];
  }
  return [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
}

/** How long a bag somebody's sent takes to land on you. */
export const BAG_FLIGHT = 0.5;

/** How close to the airlock's mark a ball has to stop. */
export const ON_MARK = 0.45;

/** How long each part of a ride takes: the drawing keeps the same time. */
export const BLOW = 0.75;
export const PACK = 0.3;
export const TIP = 0.7;

/** Where the ball goes once something has taken hold of it at `pos`, at physics time `time`. */
export function spaceScript(hole: HoleDef, e: SpaceEvent, pos: { x: number; y: number; z: number }, r: number, time: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  if (e === "aired") {
    const p = hole.pieces.find((q) => q.kind === "airlock") as AirlockPiece;
    const [x1, z1, x2] = p.room;
    const mid = (x1 + x2) / 2;
    const wait = tillBlow(p, time);
    // Straight out from where it's standing, which is only at the cup from the mark. (Too near or too far back and it swirls.)
    const dx = here[0] - p.mark[0];
    const on = Math.hypot(dx, here[2] - p.mark[1]) < ON_MARK;
    const wide = (dx < 0 ? -1 : 1) * Math.max(0.6, Math.abs(dx));
    const settle = (u: number): Vec3 => [here[0], here[1], here[2] - Math.sin(u * 90) * 0.012 * u];
    const view = { from: [mid - 3.6, 3.4, z1 + 6.4] as Vec3, look: [mid, 0.2, z1 + 0.6] as Vec3 };
    return {
      legs: [
        { dur: Math.max(0.05, wait), view, to: here, path: settle, toast: "Please wait for the doors...", sound: "soft" },
        { dur: 0.35, view, to: [here[0], here[1], here[2] + 0.12], sound: "whoosh", shake: 0.05 },
        on
          ? { dur: BLOW, view, to: cup, arc: 0.25, toast: "Mind the gap!", sound: "whoosh" }
          : { dur: BLOW * 0.6, view, to: [p.mark[0] + wide, hole.cup[1] + r + 0.02, hole.cup[2] + 1.3], arc: 0.25, toast: "Blown wide!", sound: "whoosh" },
      ],
      end: on ? "cup" : [0, -5],
    };
  }
  if (e === "packed") {
    const p = hole.pieces.find((q) => q.kind === "carousel") as CarouselPiece;
    const { i } = caseNear(p, hatchAt(p), time);
    const l = (p.loop[2] - p.loop[0] + p.loop[3] - p.loop[1]) * 2;
    const from = caseAt(p, i, time + PACK);
    const go = (((chuteAt(p) - from) % l) + l) % l;
    const ride = (u: number): Vec3 => {
      const { at } = beltPoint(p, from + go * u);
      return [at[0], 0.62, at[1]];
    };
    const [cx, cz] = [(p.loop[0] + p.loop[2]) / 2, (p.loop[1] + p.loop[3]) / 2];
    const view = { from: [cx - 1, 7, cz + 9.5] as Vec3, look: [cx + 0.6, 0, cz] as Vec3 };
    return {
      legs: [
        { dur: PACK, to: ride(0), arc: 0.3, toast: "Checked in!", sound: "wood" },
        { dur: go / p.speed, view, to: ride(1), path: ride },
        { dur: TIP, view, to: cup, arc: 0.7, toast: "Baggage reclaim!", sound: "boing" },
      ],
      end: "cup",
    };
  }
  if (e === "vented") return { legs: [{ dur: 1.1, to: backAlong(hole, here[0], here[2], 6, r), arc: 0.6, toast: "Whoosh!", sound: "whoosh" }], end: [0, 0] };
  if (e === "flattened") return { legs: [{ dur: BAG_FLIGHT, to: [here[0], here[1], here[2]] }, { dur: 0.9, to: backAlong(hole, here[0], here[2], 5, r), arc: 1.1, sound: "thud", shake: 0.1 }], end: [0, 0] };
  // Up, along and down again.
  const to = backAlong(hole, here[0], here[2], 4, r);
  const drift = (u: number): Vec3 => {
    const k = u * u * (3 - 2 * u);
    return [here[0] + (to[0] - here[0]) * k, r + 0.02 + Math.min(1, Math.sin(Math.PI * u) * 1.6) * 0.8, here[2] + (to[2] - here[2]) * k];
  };
  return { legs: [{ dur: 3.4, to, path: drift, sound: "soft" }], end: [0, 0] };
}
