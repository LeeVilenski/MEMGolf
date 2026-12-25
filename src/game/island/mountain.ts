// Ball rules for holes 16 to 18: the log and the rope bridge, the stones across
// the lava, and the crater. (rules.ts calls stepMountain once a physics step.)
import type { HoleDef, Vec3 } from "../holes/types";
import type { DominoesPiece } from "../holes/islandTypes";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { sway } from "./clock";
import { islandLive } from "./fx";
import type { IslandKnock } from "./rules";
import { cupOf, find, inBox, send, teeOf, thrownBack } from "./late";
import { alongLine, push } from "./lines";

export const MOUNTAIN_CARRIED = ["logged", "bucked", "melted", "erupted", "spewed", "engulfed", "bombed"] as const;
export type MountainEvent = (typeof MOUNTAIN_CARRIED)[number];

/** From the rope catching to the log being down; and how long the ball's in it. */
export const TIMBER = { fall: 0.95, ride: 2.4 };
/** One stone after another: how long between them, how long each takes to go down, and how long it lasts before the lava has it. */
export const TUMBLE = { each: 0.34, down: 0.3, last: 2.7 };
/** Any slower than this and the crust gives. */
const CRUST = 2.6;
/** How many times round the crater a ball has to go for the mountain to blow. It grumbles louder every half. */
export const ORBIT = 1.4;
export const ERUPT = { up: 0.4, fly: 3 };

/** How far along the row of stones (x, z) is: 0 to `count`. */
export function alongStones(p: DominoesPiece, x: number, z: number) {
  let best = Infinity;
  let at = 0;
  let run = 0;
  const lens = p.way.slice(1).map((q, i) => Math.hypot(q[0] - p.way[i][0], q[2] - p.way[i][2]));
  const total = lens.reduce((a, l) => a + l, 0);
  for (let i = 0; i < lens.length; i++) {
    const [a, q] = [p.way[i], p.way[i + 1]];
    const u = ((x - a[0]) * (q[0] - a[0]) + (z - a[2]) * (q[2] - a[2])) / lens[i] ** 2;
    const k = Math.max(i === 0 ? -9 : 0, Math.min(i === lens.length - 1 ? 9 : 1, u));
    const d = Math.hypot(x - a[0] - (q[0] - a[0]) * k, z - a[2] - (q[2] - a[2]) * k);
    if (d < best) [best, at] = [d, run + k * lens[i]];
    run += lens[i];
  }
  return (at / total) * p.count;
}

export function stepMountain(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): MountainEvent | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.isle ??= {});
  for (const p of hole.pieces) {
    if (p.kind === "logbridge") {
      if (me.lit === undefined) {
        const [a, c] = p.stakes.map((q) => Math.hypot(pos.x - q[0], pos.z - q[2]));
        if (ctx.fire && !me.frayed && a < 0.7) {
          me.frayed = true;
          return "frayed";
        }
        if (ctx.fire && me.frayed && c < 0.26) {
          me.lit = time;
          return "singed";
        }
      } else if (time - me.lit > TIMBER.fall && time - me.lit < 6) {
        // It's down: in at the hollow branch, or up against the side of it.
        const [x, , z] = p.mouth;
        if (pos.x > x - 0.1 && pos.x < x + 0.5 && v.x > 0 && Math.abs(pos.z - z) < 0.2) return "logged";
        if (pos.x > x + 0.3 - r && pos.x < x + 1.9 + r && pos.z > p.way[1][2] && pos.z < z + 0.7 + r && onGround && Math.abs(pos.y - r - p.mouth[1]) < 0.3) {
          const mid = x + 1.1;
          if (v.x * (pos.x - mid) < 0) {
            send(b, -v.x * 0.4, v.z, r);
            return "clunked";
          }
        }
      }
      const { from, to, width } = p.rope;
      if (onGround && speed > 0.3 && Math.abs(pos.x - from[0]) < width / 2 && pos.z < from[2] && pos.z > to[2]) {
        const mid = Math.sin(((from[2] - pos.z) / (from[2] - to[2])) * Math.PI);
        push(b, v.x + sway(time) * mid * dt, v.z, r);
      }
      if (time - (me.tapped ?? -9) > 1.5 && speed > 1.5 && hole.pieces.some((q) => q.kind === "post" && Math.hypot(pos.x - q.at[0], pos.z - q.at[2]) < q.radius + r + 0.05)) {
        me.tapped = time;
        return "twanged";
      }
    } else if (p.kind === "dominoes") {
      if (time - (me.tapped ?? -9) > 1.5 && Math.hypot(pos.x - p.spare[0], pos.z - p.spare[2]) < 0.4 + r + 0.06) {
        me.tapped = time;
        return "spared";
      }
      // Somebody's knocked the spare ones over the path.
      const [a, c, z] = p.across;
      if (islandLive.block === islandLive.turn && pos.x > a && pos.x < c && Math.abs(pos.z - z) < 0.3 + r && v.z * (pos.z - z) < 0) {
        send(b, v.x * 0.8, -v.z * 0.5, r);
        return "clunked";
      }
      if (onGround && inBox(p.crust, pos.x, pos.z, -0.1) && speed < CRUST) return "melted";
      if (!inBox(p.lava, pos.x, pos.z)) continue;
      const at = alongStones(p, pos.x, pos.z);
      const end = v.z > 0 && me.lit === undefined;
      if (me.lit === undefined) {
        // The first stone (or, from the other end, the last).
        if (end ? at < p.count + 0.1 && at > p.count - 1 : at > -0.12) {
          if (!end && speed >= p.min) {
            me.lit = time;
            send(b, v.x * 0.72, v.z * 0.72, r);
            return "toppled";
          }
          send(b, -v.x * 0.4, -v.z * 0.4, r);
          return "clunked";
        }
        continue;
      }
      // (Computer players won't trust themselves to the stones, unless they stumble on it.)
      if (ctx.blind) return "melted";
      const since = time - me.lit;
      const i = Math.max(0, Math.min(p.count - 1, Math.floor(at)));
      if (since > i * TUMBLE.each + TUMBLE.down + TUMBLE.last) return "melted";
      // Up against one that hasn't gone yet.
      // (The last few are rough on top, and slow it down.)
      if (at > p.count - 2) {
        const k = Math.exp(-0.8 * dt);
        push(b, v.x * k, v.z * k, r);
      }
      if (at + 0.05 > (since - TUMBLE.down) / TUMBLE.each + 1 && at < p.count - 0.05 && i > 0) return "melted";
    } else if (p.kind === "crater") {
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const d = Math.hypot(dx, dz);
      if (d < p.radius - 0.5) {
        // How far round it's been, whichever way it's going.
        me.turned = (me.turned ?? 0) + (((dx * v.z - dz * v.x) / (d * d || 1)) * dt) / (Math.PI * 2);
        const laps = Math.abs(me.turned);
        // (Computer players don't get to work this out in advance.)
        if (laps >= ORBIT && !ctx.blind) return "erupted";
        // (It doesn't mind giving back one that had a proper go.)
        if (d < p.throat) return laps >= 1 ? "spewed" : "engulfed";
        if (laps >= (me.stirs ?? 0) / 2 + 0.5) {
          me.stirs = (me.stirs ?? 0) + 1;
          return "stirred";
        }
      }
      const i = p.vents.findIndex((q) => Math.hypot(pos.x - q[0], pos.z - q[2]) < 0.6 && Math.abs(pos.y - r - q[1]) < 0.4);
      if (i >= 0 && speed > 0.5 && time - (me.tapped ?? -9) > 2) {
        me.tapped = time;
        return "vented";
      }
    }
  }
  return null;
}

export function mountainScript(hole: HoleDef, e: string, here: Vec3, r: number): HauntScript | null {
  const cup = cupOf(hole, r);
  switch (e as MountainEvent) {
    case "logged": {
      const way = find(hole, "logbridge").way;
      const line = alongLine([here, ...way.map(([x, y, z]): Vec3 => [x, y + r + 0.05, z])]);
      const last = line(1);
      return {
        legs: [
          { dur: TIMBER.ride, view: { from: [cup[0] + 8, cup[1] + 9, cup[2] + 15], look: [cup[0] - 2, cup[1], cup[2] + 9] }, to: last, path: line, toast: "Timber!", sound: "wood" },
          { dur: 0.45, to: cup, arc: 0.3, sound: "wood" },
        ],
        end: "cup",
      };
    }
    case "bucked":
      return thrownBack(hole, here, r, "Whoa, steady!", "boing", 1.8);
    case "melted":
      return { legs: [{ dur: 1, to: [here[0], here[1] - 1.4, here[2]], toast: "Ssssss!", sound: "splash" }], end: "lost", lost: "Into the lava!" };
    case "engulfed": {
      const [x, y, z] = find(hole, "crater").at;
      return { legs: [{ dur: 1, to: [x, y - 3.2, z], toast: "Going down...", sound: "whoosh" }], end: "lost", lost: "Into the volcano!" };
    }
    case "spewed":
      return { legs: [{ dur: 1.7, to: teeOf(hole, r), arc: 5, toast: "Coughed up! More laps than that", sound: "bang", shake: 0.2 }], end: "tee" };
    case "erupted": {
      const [x, y, z] = find(hole, "crater").at;
      const fly = (u: number): Vec3 => [x + (cup[0] - x) * u, y + 1 + (cup[1] - y - 1) * u + 26 * u * (1 - u), z + (cup[2] - z) * u];
      return {
        legs: [
          { dur: ERUPT.up, to: [x, y + 1, z], toast: "THERE SHE GOES!", sound: "bang", shake: 0.35 },
          { dur: ERUPT.fly, view: { from: [cup[0] + 9, cup[1] + 6, cup[2] + 9], look: [x + (cup[0] - x) * 0.55, y - 0.5, z + (cup[2] - z) * 0.55] }, to: cup, path: fly, sound: "whoosh" },
        ],
        end: "cup",
      };
    }
    case "bombed":
      return thrownBack(hole, here, r, "Incoming!", "bang", 3.4);
  }
  return null;
}
