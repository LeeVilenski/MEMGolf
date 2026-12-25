// Ball rules for holes 13 to 15: the blowholes, the wind off the sea and the
// jellyfish. (rules.ts calls stepCliffs once a physics step.)
import type { HoleDef, Vec3 } from "../holes/types";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { blowing, gust, jellyAt } from "./clock";
import type { IslandKnock } from "./rules";
import { cupOf, find, inBox, thrownBack } from "./late";
import { alongLine, push } from "./lines";

export const CLIFF_CARRIED = ["blown", "puffed", "winded", "gusted", "jellied", "shocked"] as const;
export type CliffEvent = (typeof CLIFF_CARRIED)[number];

/** Each throw takes as long as the next hole takes to go off after this one. */
export const THROW = 1;
/** The wind: how hard it pushes a rolling ball, and how strong it has to be to carry one that's in the air. */
export const WIND = { push: 2, carry: 0.85, ride: 3.4 };
export const JELLY = { squash: 0.18, hop: 0.75, last: 0.95 };

export function stepCliffs(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): CliffEvent | "sunk" | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.isle ??= {});
  for (const p of hole.pieces) {
    if (p.kind === "blowholes") {
      const i = p.at.findIndex((q) => Math.hypot(pos.x - q[0], pos.z - q[2]) < p.radius);
      // (Only straight off the tee do they throw it on. After that it's just a soaking.)
      if (i >= 0 && onGround && speed < p.gentle && blowing(i, time)) return ctx.gravesShut ? "puffed" : "blown";
    } else if (p.kind === "tradewind") {
      const g = gust(time);
      const [x, y, z] = p.ring;
      if (!onGround && g > WIND.carry && Math.abs(pos.x - x) < 0.3 && Math.hypot(pos.y - y, pos.z - z) < p.ringRadius) return "winded";
      if (onGround && speed > 0.4 && g > 0.05 && p.ledges.some((l) => inBox(l, pos.x, pos.z))) push(b, v.x, v.z + WIND.push * g * dt, r);
      if (time - (me.tapped ?? -9) > 2 && Math.hypot(pos.x - p.vane[0], pos.z - p.vane[2]) < 0.2 + r + 0.06 && Math.abs(pos.y - p.vane[1]) < 1.5) {
        me.tapped = time;
        return "vaned";
      }
    } else if (p.kind === "jellies") {
      if (!inBox(p.pool, pos.x, pos.z) || pos.y - r > hole.tee[1] - 0.05) continue;
      if (ctx.charged)
        for (let i = 0; i < p.at.length; i++) {
          const q = jellyAt(p, i, time);
          // (Anywhere on the bell of it, which stands well up out of the water.)
          if (Math.hypot(pos.x - q[0], pos.y - r - q[1] + 0.12, pos.z - q[2]) < p.radius) return i === 0 && speed < p.max ? "jellied" : "sunk";
        }
      if (pos.y - r < 0.5) return "sunk";
    }
  }
  return null;
}

export function cliffScript(hole: HoleDef, e: string, here: Vec3, r: number): HauntScript | null {
  const cup = cupOf(hole, r);
  switch (e as CliffEvent) {
    case "blown": {
      const p = find(hole, "blowholes");
      const from = p.at.map((q, i) => [Math.hypot(q[0] - here[0], q[2] - here[2]), i]).sort((a, b) => a[0] - b[0])[0][1];
      const legs: Leg[] = p.at.slice(from + 1).map((q, k) => ({ dur: THROW, to: [q[0], q[1] + r, q[2]], arc: 3.4, toast: ["Thar she blows!", "And again!"][k], sound: k ? "splash" : "whoosh", shake: 0.08 }));
      return { legs: [...legs, { dur: THROW, to: cup, arc: 3.6, toast: "Down the hatch!", sound: "splash", shake: 0.08 }], end: "cup" };
    }
    case "puffed":
      return thrownBack(hole, here, r, "Blown off your feet!", "splash");
    case "winded": {
      const line = alongLine([here, ...find(hole, "tradewind").way.slice(2)]);
      const ride = (u: number): Vec3 => {
        const [x, y, z] = line(u);
        // Up on the gust, round and down.
        return u >= 1 ? cup : [x, y + 1.3 * Math.sin(Math.PI * Math.min(1, u)) + r, z];
      };
      const [cx, cy, cz] = cup;
      return {
        legs: [{ dur: WIND.ride, view: { from: [cx + 7, cy + 7.5, cz + 4], look: [cx - 5, cy + 2.6, cz - 12] }, to: cup, path: ride, toast: "Up, up and away!", sound: "whoosh" }],
        end: "cup",
      };
    }
    case "gusted": {
      const p = find(hole, "tradewind");
      const l = p.ledges.find((q) => inBox(q, here[0], here[2], 0.3));
      const z = Math.min(here[2] + 4, l ? l[3] - 0.45 : here[2]);
      return { legs: [{ dur: 1.1, to: [here[0], here[1], Math.max(z, here[2])], toast: "Hold on!", sound: "whoosh" }], end: [0, 0] };
    }
    case "jellied": {
      const p = find(hole, "jellies");
      const top = (i: number): Vec3 => [p.at[i][0], p.at[i][1] + 0.35 + r, p.at[i][2]];
      const legs: Leg[] = [{ dur: JELLY.squash, to: [here[0], p.at[0][1] + 0.1, here[2]], toast: "Boing!", sound: "zap" }];
      for (let i = 1; i < p.at.length; i++)
        legs.push({ dur: JELLY.hop, to: top(i), arc: 2, sound: "boing" }, { dur: JELLY.squash, to: [p.at[i][0], p.at[i][1] + 0.1, p.at[i][2]], sound: "zap" });
      return { legs: [...legs, { dur: JELLY.last, to: cup, arc: 2, toast: "Jelly good shot!", sound: "boing" }], end: "cup" };
    }
    case "shocked": {
      const p = find(hole, "jellies");
      const [x1, z1, x2, z2] = p.pool;
      // Straight back from the water.
      const d: [number, Vec3][] = [
        [Math.abs(here[0] - x1), [x1 - 3.2, here[1], here[2]]],
        [Math.abs(here[0] - x2), [x2 + 3.2, here[1], here[2]]],
        [Math.abs(here[2] - z1), [here[0], here[1], z1 - 3.2]],
        [Math.abs(here[2] - z2), [here[0], here[1], z2 + 3.2]],
      ];
      return { legs: [{ dur: 0.7, to: d.sort((a, b) => a[0] - b[0])[0][1], arc: 0.6, toast: "Bzzzt!", sound: "zap", shake: 0.06 }], end: [0, 0] };
    }
  }
  return null;
}
