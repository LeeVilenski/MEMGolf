// Ball rules for holes 7 to 9: the see-saw, the python and the river. (rules.ts
// calls stepJungle once a physics step.)
import type { HoleDef, Piece, Vec2, Vec3 } from "../holes/types";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { RIVER_FLOW, alongPython, flowAt, gaping } from "./clock";
import { islandLive } from "./fx";
import type { IslandKnock } from "./rules";
import { alongLine, push } from "./lines";

export const JUNGLE_CARRIED = ["launched", "pinched", "gulped", "flicked", "crocked"] as const;
export type JungleEvent = (typeof JUNGLE_CARRIED)[number];

export const GULP = { in: 0.45, down: 3.2, out: 0.6 };
/** How thick the palm is, at the roots. */
export const PALM = 0.8;
/** How close to the end of the see-saw a ball has to be, and how good the timing. */
const SAW = { reach: 1.1, wide: 0.75, slack: 0.28 };

const find = <K extends Piece["kind"]>(hole: HoleDef, kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<Piece, { kind: K }>;

export function stepJungle(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): JungleEvent | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.isle ??= {});
  const rested = () => time - (me.tapped ?? -9) > 0.35;
  for (const p of hole.pieces) {
    if (p.kind === "seesaw") {
      // (One coconut a hole, and only for your first putt: the monkeys have the next.)
      if (me.nut === undefined && !ctx.gravesShut && st.pv && Math.hypot(pos.x - p.palm[0], pos.z - p.palm[2]) < PALM + r + 0.06) {
        if (Math.hypot(st.pv.x, st.pv.z) >= p.min) {
          me.nut = time + p.fall;
          return "shaken";
        }
      }
      if (!onGround || Math.abs(pos.z - p.low[2]) > SAW.wide || pos.x < p.low[0] - 0.4 || pos.x > p.high[0] + 0.3 || pos.y > 0.5) continue;
      const left = me.nut === undefined ? 9 : me.nut - time;
      if (Math.abs(pos.x - p.low[0]) < SAW.reach && Math.abs(left) < SAW.slack) return "launched";
      // It's uphill, and rough: it slows a ball down.
      const k = Math.exp(-0.9 * dt);
      push(b, v.x * k, v.z * k, r);
    } else if (p.kind === "bananas") {
      if (time - (me.tapped ?? -9) < 2 || Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) > p.radius + r + 0.05) continue;
      me.tapped = time;
      return "bananaed";
    } else if (p.kind === "python") {
      const dx = Math.abs(pos.x - p.mouth[0]);
      if (dx < p.width / 2 && pos.z < p.mouth[2] && pos.z > p.mouth[2] - 1.2) return gaping(time) && !me.rattles && speed < p.gentle ? "gulped" : "flicked";
      if (islandLive.python === islandLive.turn) {
        const [x, z1, z2] = p.across;
        const gap = pos.x - x;
        if (pos.z > z1 && pos.z < z2 && Math.abs(gap) < 0.4 + r && v.x * gap < 0 && pos.y < 0.9) {
          b.setLinvel({ x: -v.x * 0.45, y: v.y, z: v.z * 0.8 }, true);
          b.setAngvel({ x: (v.z * 0.8) / r, y: 0, z: (v.x * 0.45) / r }, true);
          return "snaked";
        }
      }
      if (speed > 0.6 && rested() && p.bamboo.some(([x, z]) => Math.hypot(pos.x - x, pos.z - z) < 0.13 + r + 0.05)) {
        me.tapped = time;
        me.rattles = (me.rattles ?? 0) + 1;
        return me.rattles === 2 ? "woken" : "rattled";
      }
    } else if (p.kind === "river") {
      if (rested() && Math.hypot(pos.x - p.bucket[0], pos.z - p.bucket[2]) < 0.34 + r + 0.05) {
        me.tapped = time + 2;
        return "bucketed";
      }
      // (Up on the log it's dry.)
      if (pos.y - r > 0.04) continue;
      const w = flowAt(p, pos.x, pos.z, [hole.cup[0], hole.cup[2]]);
      if (!w) continue;
      if (pos.x > p.croc) return "crocked";
      if (islandLive.croc === islandLive.turn && Math.abs(pos.x - p.across) < 0.6 && pos.z < p.water[1] + 3.2) return "crocked";
      const k = Math.min(1, (w.pool > 0.4 ? RIVER_FLOW.hold : RIVER_FLOW.grip) * dt);
      const vx = v.x + (w.x - v.x) * k;
      const vz = v.z + (w.z - v.z) * k;
      push(b, vx, vz, r);
    }
  }
  return null;
}

export function jungleScript(hole: HoleDef, e: string, here: Vec3, r: number): HauntScript | null {
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  switch (e as JungleEvent) {
    case "launched":
      return {
        legs: [
          { dur: 0.12, to: [here[0], 0.35, here[2]], sound: "wood", shake: 0.12 },
          { dur: 1.35, to: cup, arc: 3.6, toast: "Coconut express!", sound: "twang" },
        ],
        end: "cup",
      };
    case "pinched": {
      const p = find(hole, "bananas");
      const near = p.bends.map((q, i) => [Math.hypot(q[0] - here[0], q[2] - here[2]) + Math.abs(q[1] - here[1]) * 2, i]).sort((a, b) => a[0] - b[0])[0][1];
      const back = p.bends[Math.max(0, near - 1)];
      const to: Vec3 = [back[0], back[1] + r + 0.02, back[2]];
      const way = alongLine([here, [here[0], 0.8, here[2]], [(here[0] + to[0]) / 2, 0.8, (here[2] + to[2]) / 2], to]);
      const run = (u: number): Vec3 => {
        const [x, y, z] = way(u);
        return [x, y + Math.abs(Math.sin(u * 22)) * 0.3 * Math.sin(u * Math.PI), z];
      };
      return { legs: [{ dur: 1.9, to, path: run, toast: "Pinched by a monkey!", sound: "monkey" }], end: [0, 0] };
    }
    case "gulped": {
      const p = find(hole, "python");
      const line = alongLine([[p.mouth[0], 0.34, p.mouth[2]], ...alongPython(p).slice(1).map(([x, z]): Vec3 => [x, 0.34, z])]);
      const tail = line(1);
      const mid = p.body[Math.floor(p.body.length / 2)] as Vec2;
      const view: Leg["view"] = { from: [mid[0] + 1, 7.4, mid[1] + 8.4], look: [mid[0], 0.2, mid[1]] };
      return {
        legs: [
          { dur: GULP.in, to: line(0.02), toast: "Gulp!", sound: "glug" },
          { dur: GULP.down, view, to: tail, path: (u) => line(0.02 + u * 0.98) },
          { dur: GULP.out, to: cup, arc: 0.5, toast: "Better out than in!", sound: "boing" },
        ],
        end: "cup",
      };
    }
    case "flicked":
      return {
        legs: [
          { dur: 0.35, to: [here[0], 0.3, here[2] + 0.15], toast: "Mouth's shut!", sound: "snap" },
          { dur: 1.1, to: tee, arc: 2.2, sound: "whoosh" },
        ],
        end: "tee",
      };
    case "crocked":
      return {
        legs: [
          { dur: 0.35, to: [here[0] + 0.7, 0.15, here[2]], sound: "splash" },
          { dur: 0.25, to: [here[0] + 1.1, 0.1, here[2]], toast: "SNAP!", sound: "snap", shake: 0.12 },
          { dur: 0.9, to: [here[0] + 1.6, -0.5, here[2]] },
        ],
        end: "lost",
        lost: "Croc lunch!",
      };
  }
  return null;
}
