// Ball rules for holes 10 to 12: the floor of signs, the boulder and the
// sluice. (rules.ts calls stepTemple once a physics step.)
import type { HoleDef, Vec3 } from "../holes/types";
import type { BoulderPiece, TilesPiece } from "../holes/islandTypes";
import type { HauntScript } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { islandLive } from "./fx";
import type { IslandKnock } from "./rules";
import { cupOf, find, inBox, send, teeOf } from "./late";
import { alongLine } from "./lines";

export const TEMPLE_CARRIED = ["tiled", "blessed", "bouldered", "rafted", "flooded"] as const;
export type TempleEvent = (typeof TEMPLE_CARRIED)[number];

/** Seconds on the wrong tiles, all told, before one goes from under you: enough to clip a corner at a gallop. */
export const GIVE = 0.06;
export const FALL = { drop: 0.5, under: 1.1, spit: 0.9 };
/** The plate only goes down under a ball with some weight behind it: anything gentler can creep over. */
export const PLATE = { min: 6, half: 0.55 };
/** The boulder: how long before it's through the wall, and how fast it comes. */
export const ROLLING = { wait: 0.35, pace: 11 };
/** How long the river runs down the channel, and how long a ball takes riding it. */
export const FLOOD = { run: 5, ride: 3.2 };

/** Does a tile marked like this hold a ball, when the mural shows `sign`? */
const ON = [[0], [1], [2], [0, 1, 2], [0, 2], [1, 2], [0, 1]];
export const holds = (mark: number, sign: number) => ON[mark].includes(sign);
/** Which tile (x, z) is on, or -1. */
export function tileAt(p: TilesPiece, x: number, z: number) {
  const c = Math.floor((x - p.at[0]) / p.size);
  const r = Math.floor((z - p.at[1]) / p.size);
  return c < 0 || r < 0 || c >= p.n || r >= p.n ? -1 : r * p.n + c;
}
/** Where the boulder's middle is (x), `t` seconds after the plate went down. */
export const boulderAt = (p: BoulderPiece, t: number) => Math.max(p.door + p.radius + 0.3, p.from - Math.max(0, t - ROLLING.wait) * ROLLING.pace);

export function stepTemple(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): TempleEvent | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.isle ??= {});
  for (const p of hole.pieces) {
    if (p.kind === "tiles") {
      const [dx, dz, half] = p.door;
      if (me.last !== undefined && pos.z < dz && pos.z > dz - 0.8 && Math.abs(pos.x - dx) < half + 0.15) return "blessed";
      const i = tileAt(p, pos.x, pos.z);
      if (i < 0 || !onGround) continue;
      me.last = i;
      if (p.marks[i] === 3 || (holds(p.marks[i], islandLive.spot) && !islandLive.fallen.includes(i))) continue;
      me.held = (me.held ?? 0) + dt;
      // (Stopping on one's no good either.)
      if (me.held > GIVE) return "tiled";
    } else if (p.kind === "boulder") {
      const [, z1, , z2] = p.hall;
      const inHall = pos.z > z1 - 0.1 && pos.z < z2 && pos.x > p.door - 0.2 && Math.abs(pos.y - r - p.plate[1]) < 1;
      if (!inHall) continue;
      const since = time - (me.lit ?? 1e6);
      // The door: shut, but for a moment after a first putt's been over the plate.
      if ((ctx.gravesShut || !(since >= 0 && since < p.shut)) && Math.abs(pos.x - p.door) < 0.2 + r && v.x * (pos.x - p.door) < 0) {
        send(b, -v.x * 0.4, v.z, r);
        return "clunked";
      }
      if (me.lit === undefined) {
        if (Math.abs(pos.x - p.plate[0]) < PLATE.half && Math.abs(pos.z - p.plate[2]) < p.across / 2 && v.x < 0 && speed > PLATE.min) {
          me.lit = time;
          return "plated";
        }
        continue;
      }
      if (boulderAt(p, since) - p.radius - r < pos.x && since < 4.5) return "bouldered";
    } else if (p.kind === "sluice") {
      const { from, to } = p.paddle;
      if (me.lit === undefined && !ctx.gravesShut && st.pv) {
        const [ux, uz] = [to[0] - from[0], to[1] - from[1]];
        const l = Math.hypot(ux, uz);
        const u = ((pos.x - from[0]) * ux + (pos.z - from[1]) * uz) / (l * l);
        const off = Math.abs((pos.x - from[0]) * uz - (pos.z - from[1]) * ux) / l;
        if (u > -0.05 && u < 1.05 && off < 0.1 + r + 0.06 && Math.hypot(st.pv.x, st.pv.z) >= p.min) {
          me.lit = time;
          return "sluiced";
        }
      }
      const [x, , z] = p.channel[0];
      if (me.lit !== undefined && time - me.lit < FLOOD.run && Math.abs(pos.z - z) < p.width / 2 + 0.2 && pos.x < x + 0.1 && pos.x > x - 2) return "rafted";
    }
  }
  return null;
}

export function templeScript(hole: HoleDef, e: string, here: Vec3, r: number): HauntScript | null {
  const cup = cupOf(hole, r);
  switch (e as TempleEvent) {
    case "tiled": {
      const [x, , z] = find(hole, "tiles").face;
      return {
        legs: [
          { dur: FALL.drop, to: [here[0], here[1] - 1.1, here[2]], toast: "Wrong sign!", sound: "stone" },
          { dur: FALL.under, to: [x, here[1] - 1.1, z + 0.6] },
          { dur: 0.1, to: [x, 0.8, z - 0.1] },
          { dur: FALL.spit, to: teeOf(hole, r), arc: 0.9, toast: "Ptooey!", sound: "boing" },
        ],
        end: "tee",
      };
    }
    case "blessed": {
      const way = alongLine([here, [cup[0], here[1], here[2] - 1.8], [cup[0], here[1], cup[2]]]);
      return { legs: [{ dur: 1.5, to: [cup[0], here[1], cup[2]], path: way, toast: "The sun smiles on you!", sound: "bell" }], end: "cup" };
    }
    case "bouldered": {
      const p = find(hole, "boulder");
      const to: Vec3 = [p.corner[0] - ((Math.abs(here[0]) * 3) % 0.8), p.corner[1] + r + 0.02, p.corner[2] + ((Math.abs(here[2]) * 3) % 0.5)];
      return {
        legs: [
          { dur: 0.35, to: [here[0] - 0.6, here[1], here[2]], toast: "Flattened!", sound: "thud", shake: 0.14 },
          { dur: 1.7, to, sound: "rumble" },
        ],
        end: [0, 0],
      };
    }
    case "rafted": {
      const p = find(hole, "sluice");
      const line = alongLine([here, ...p.channel.slice(1).map(([x, y, z]): Vec3 => [x, y + r + 0.12, z])]);
      const ride = (u: number): Vec3 => {
        const [x, y, z] = line(u);
        return [x, y + Math.sin(u * 26) * 0.05, z];
      };
      return {
        legs: [
          { dur: FLOOD.ride, to: ride(1), path: ride, toast: "Hold on to your hat!", sound: "splash" },
          { dur: 0.6, to: cup, arc: 0.3, sound: "splash" },
        ],
        end: "cup",
      };
    }
    case "flooded": {
      const [x, y, z] = find(hole, "sluice").leaves;
      const to: Vec3 = [x - ((Math.abs(here[0]) * 3) % 0.9), y + r + 0.02, z - ((Math.abs(here[2]) * 3) % 0.9)];
      return { legs: [{ dur: 2, to, toast: "Washed out!", sound: "splash" }], end: [0, 0] };
    }
  }
  return null;
}
export const floodable = (hole: HoleDef, x: number, z: number) => hole.pieces.some((p) => p.kind === "sluice" && inBox(p.floods, x, z));
