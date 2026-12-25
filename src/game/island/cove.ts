// Ball rules for holes 4 to 6: the pelican's crate, the buried treasure and
// the rolling deck. (rules.ts calls stepCove once a physics step.)
import type { HoleDef, Piece, Vec3 } from "../holes/types";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { PELICAN, ROLL, crossing, lean, snatching } from "./clock";
import { DIG, islandLive } from "./fx";
import type { IslandKnock } from "./rules";
import { alongLine, push } from "./lines";

export const COVE_CARRIED = ["fished", "tipped", "flipped", "buried", "stowed", "slid"] as const;
export type CoveEvent = (typeof COVE_CARRIED)[number];

export const FISHED = { up: 0.9, fly: 2, gasp: 0.7, drop: 0.55 };
/** Slower than this and a ball's as good as stopped, for the treasure. */
const CREEP = 0.45;

/** How far the coil of rope round the ship's cup reaches. */
export const COIL = 0.38;

const find = <K extends Piece["kind"]>(hole: HoleDef, kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<Piece, { kind: K }>;

export function stepCove(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): CoveEvent | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.isle ??= {});
  for (const p of hole.pieces) {
    if (p.kind === "pelican") {
      const h = p.size / 2;
      if (Math.abs(pos.x - p.crate[0]) > h || Math.abs(pos.z - p.crate[2]) > h || pos.y - r > p.crate[1] + p.depth - 0.05) continue;
      me.held = (me.held ?? 0) + dt;
      if (snatching(time)) return "fished";
      if (me.held > PELICAN.wait) return "tipped";
      // (The crate's rocking on the end of the plank: a ball in it never quite settles.)
      if (speed < 0.5) b.setLinvel({ x: Math.sin(time * 9) * 0.6, y: v.y, z: v.z }, true);
    } else if (p.kind === "looseboard") {
      if (!onGround || speed < 2 || time - (me.tapped ?? -9) < 1.5) continue;
      for (const e of [p.from, p.to]) if (Math.hypot(pos.x - e[0], pos.z - e[2]) < 0.6) {
        me.tapped = time;
        return "boarded_loose";
      }
    } else if (p.kind === "treasure") {
      const [x1, z1, x2, z2] = p.field;
      if (!onGround || pos.x < x1 || pos.x > x2 || pos.z < z1 || pos.z > z2) continue;
      // Somebody's fresh hole.
      for (const d of islandLive.digs) {
        if (time - d.t < 1 || Math.hypot(pos.x - d.x, pos.z - d.z) > DIG) continue;
        const k = speed < 0.9 ? 0 : Math.max(0, 1 - (7 / speed + 2.5) * dt);
        push(b, v.x * k, v.z * k, r);
        if (!k) st.inSand = true;
      }
      const [x, z] = crossing(p, islandLive.spot);
      // (A computer player hasn't read the map.)
      if (speed < CREEP && !ctx.blind && Math.hypot(pos.x - x, pos.z - z) < p.radius) return "buried";
    } else if (p.kind === "shipdeck") {
      const [x1, z1, x2, z2] = p.hold;
      if (pos.y < p.y - 0.2 && pos.x > x1 - 0.3 && pos.x < x2 + 0.3 && pos.z > z1 - 0.3 && pos.z < z2 + 0.3) return "stowed";
      if (pos.y - r > p.bell[1] + 1.4) continue;
      if (time - (me.tapped ?? -9) > 1.5 && Math.hypot(pos.x - p.bell[0], pos.z - p.bell[2]) < 0.32 + r + 0.05) {
        me.tapped = time;
        return "tolled";
      }
      if (!onGround) continue;
      // The coil of rope round the cup turns a ball in, if it isn't going too fast.
      const cx = hole.cup[0] - pos.x;
      const cz = hole.cup[2] - pos.z;
      const far = Math.hypot(cx, cz);
      if (far < 0.25) continue;
      if (far < COIL && speed < 6.5) {
        const g = Math.min(1, 6 * dt);
        const vx = v.x + ((cx / far) * 2.6 - v.x) * g;
        const vz = v.z + ((cz / far) * 2.6 - v.z) * g;
        push(b, vx, vz, r);
        continue;
      }
      // A ball that's nearly stopped stays where it is, whatever the deck does.
      const k = speed < ROLL.stick ? Math.exp(-6 * dt) : 1;
      const vx = v.x * k;
      const vz = v.z * k + (speed < ROLL.stick ? 0 : lean(time) * ROLL.pull * dt);
      push(b, vx, vz, r);
    }
  }
  return null;
}

export function coveScript(hole: HoleDef, e: string, here: Vec3, r: number): HauntScript | null {
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  switch (e as CoveEvent) {
    case "fished": {
      const over: Vec3 = [cup[0], cup[1] + 3.4, cup[2]];
      const top: Vec3 = [here[0] - 1.6, 4.6, here[2] + 3];
      const way = alongLine([top, [here[0] + 3, 6, here[2] + 5], [cup[0] + 6, 6.4, cup[2] + 14], [cup[0] + 3, 5.6, cup[2] + 3], over]);
      const view: Leg["view"] = { from: [cup[0] - 4.6, cup[1] + 2.6, cup[2] + 5.6], look: [cup[0], cup[1] + 1.4, cup[2]] };
      return {
        legs: [
          { dur: FISHED.up, to: top, toast: "Gulp!", sound: "whoosh" },
          { dur: FISHED.fly, to: over, path: way },
          { dur: FISHED.gasp, to: over, view, toast: "That's no fish!", sound: "soft" },
          { dur: FISHED.drop, to: cup, view, path: (u) => [cup[0], over[1] + (cup[1] - over[1]) * u * u, cup[2]] },
        ],
        end: "cup",
      };
    }
    case "tipped": {
      const p = find(hole, "pelican");
      return {
        legs: [
          { dur: 0.45, to: [p.crate[0], p.crate[1] + 0.35, p.crate[2] + 0.5], toast: "Over she goes!", sound: "wood" },
          { dur: 0.6, to: [p.crate[0] + 0.2, -0.4, p.crate[2] + 2.2], arc: 0.3, sound: "splash" },
        ],
        end: "lost",
        lost: "Fish food!",
      };
    }
    case "flipped": {
      const boards = hole.pieces.filter((p) => p.kind === "looseboard");
      const near = boards.sort((a, b) => Math.hypot(a.from[0] - here[0], a.from[2] - here[2]) - Math.hypot(b.from[0] - here[0], b.from[2] - here[2]))[0];
      const land: Vec3 = near?.kind === "looseboard" ? [near.land[0], near.land[1] + r + 0.02, near.land[2]] : tee;
      return { legs: [{ dur: 1, to: land, arc: 2.4, toast: "Flipped!", sound: "boing" }], end: [0, 0] };
    }
    case "buried": {
      const p = find(hole, "treasure");
      const [x, z] = crossing(p, islandLive.spot);
      const view: Leg["view"] = { from: [cup[0] - 3.6, 3, cup[2] - 3.6], look: [p.mouth[0], 0.4, p.mouth[2] - 0.6] };
      const mouth: Vec3 = [p.mouth[0], 0.4, p.mouth[2] - 0.5];
      return {
        legs: [
          { dur: 0.7, to: [x, r - 0.02, z], toast: "The sand's giving way...", sound: "soft", shake: 0.08 },
          { dur: 0.6, to: [x, -0.8, z], sound: "whoosh" },
          { dur: 1.1, view, to: [mouth[0], -0.8, mouth[2]] },
          { dur: 0.25, view, to: mouth, toast: "Buried treasure!", sound: "wood", shake: 0.08 },
          { dur: 0.8, view, to: cup, arc: 0.7, sound: "boing" },
        ],
        end: "cup",
      };
    }
    case "stowed": {
      const p = find(hole, "shipdeck");
      const z = p.deck[3] + 0.5;
      return {
        legs: [
          { dur: 0.35, to: [here[0], p.y - 2, here[2]], toast: "Down the hold!", sound: "thud" },
          { dur: 0.9, to: [here[0] - 5, p.y - 2, z - 0.8], sound: "wood" },
          { dur: 0.35, to: [here[0] - 6, p.y - 1.8, z + 1.2], sound: "bang", shake: 0.08 },
          { dur: 1.1, to: tee, arc: 3 },
        ],
        end: "tee",
      };
    }
    case "slid": {
      const p = find(hole, "shipdeck");
      const mx = (p.hold[0] + p.hold[2]) / 2 - here[0];
      const mz = (p.hold[1] + p.hold[3]) / 2 - here[2];
      const l = Math.hypot(mx, mz) || 1;
      const k = Math.min(3, l) / l;
      return { legs: [{ dur: 0.2, to: here, toast: "She lurches!", sound: "whoosh" }], end: [mx * k * 1.45, mz * k * 1.45] };
    }
  }
  return null;
}
