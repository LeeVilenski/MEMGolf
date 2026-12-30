// Ball rules for the auditorium and the stage (holes 4 to 9). theatre/rules.ts calls stepAct for each of
// their pieces once a physics step, and actScript says where a ball goes once something's taken hold of it.
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import type { HauntScript } from "../haunted/rules";
import type { PromptPiece, TheatrePiece } from "../holes/theatreTypes";
import type { HoleDef, Piece, Vec3 } from "../holes/types";
import { baronAt, boatAt, boatHeading, feetAt, glassesAt, onMark, rowAt, slideAt, slideSpeed, swell, SLIDE, TROMBONE, slideOver } from "./clock";

export const ACT_CARRIED = ["sat", "shrunk", "tromboned", "spotted", "aboard", "swamped", "sawn"] as const;
export type ActEvent = (typeof ACT_CARRIED)[number];
export const ACT_KNOCKS = ["seated", "swatted", "parped", "feet", "encore", "pelted", "cymbals", "booted", "gale", "wand"] as const;
export type ActKnock = (typeof ACT_KNOCKS)[number];

/** When something took hold of the ball, and how fast it was going: what some of the rides turn on. */
export interface How {
  t: number;
  v: number;
}

/** Half the depth of a row of seats. */
const SEAT = 0.25;
export const GLASSES = { reach: 1.15, mouth: 0.12, quick: 11 };
/** The boat as it's drawn, from its middle: to the stern, to the bow, and to each side. `lie`: where along it a ball can sit (clear of the rower, and of the point of the bow). */
export const BOAT = { stern: 1.25, bow: 1.6, wide: 0.68, lie: [-0.6, 1.1] };
export const FEET = 0.95;
/** Inside the box, and through the air. */
export const SAWN = { inside: 0.8, fly: 0.55 };

const find = <K extends Piece["kind"]>(hole: HoleDef, kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<Piece, { kind: K }>;

/** Is this in the shadow of a tree, where the baron can't see? The further behind, the wider it is. (The drawing uses it too, so what looks dark is dark. `spare` is the benefit of the doubt at the edges.) */
export function inShadow(p: Extract<TheatrePiece, { kind: "baron" }>, x: number, z: number, spare = 0) {
  const [dx, dz] = [x - p.at[0], z - p.at[2]];
  const l = Math.hypot(dx, dz) || 1;
  return p.trees.some(([tx, tz]) => {
    const [ex, ez] = [tx - p.at[0], tz - p.at[2]];
    const along = (ex * dx + ez * dz) / l;
    return along > 0 && along < l + spare && Math.abs(ex * dz - ez * dx) / l < p.wide + spare;
  });
}

export function stepAct(p: TheatrePiece, b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): ActEvent | ActKnock | PromptPiece["does"] | null {
  const { radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  const me = (st.house ??= {});
  const again = time - (me.tapped ?? -9) > 0.8;
  const go = (x: number, y: number, z: number) => {
    b.setLinvel({ x, y, z }, true);
    b.setAngvel({ x: z / r, y: 0, z: -x / r }, true);
  };
  /** Only said once in a while. */
  const say = (k: ActKnock) => {
    if (!again) return null;
    me.tapped = time;
    return k;
  };
  switch (p.kind) {
    case "rows":
      for (let i = 0; i < p.rows.length; i++) {
        const row = p.rows[i];
        const d = pos.z - row.z;
        if (Math.abs(d) > 1 || pos.x < row.x1 - r || pos.x > row.x2 + r || pos.y - r > row.y + 0.7) continue;
        const { open } = rowAt(p, i, time);
        if (open) {
          // (Nearly stopped under them, it's there to be sat on.)
          if (Math.abs(d) < SEAT + r && speed < 0.35 && onGround) go(v.x, v.y, d >= 0 && v.z <= 0 ? -0.4 : 0.4);
          continue;
        }
        if (Math.abs(d) < SEAT) return "sat";
        if (v.z * d < 0 && Math.abs(d + v.z * dt) < SEAT + r) {
          go(v.x * 0.85, Math.min(v.y, 0.2), -v.z * 0.45);
          return speed > 1 ? say("seated") : null;
        }
      }
      return null;
    case "glasses": {
      const [dx, dz] = [pos.x - p.at[0], pos.z - p.at[2]];
      const d = Math.hypot(dx, dz);
      const near = GLASSES.reach + r;
      if (d > near || pos.y - r > p.at[1] + 0.9 || dx * v.x + dz * v.z >= 0) return null;
      const yaw = glassesAt(p, time);
      if (Math.abs(yaw) < p.true && dx < -0.6 && Math.abs(dz) < GLASSES.mouth && v.x > Math.abs(v.z) * 2 && speed < GLASSES.quick) return "shrunk";
      const k = Math.max(3, speed * 0.7) / d;
      go(dx * k, 0.4, dz * k);
      return say("swatted");
    }
    case "slide": {
      if (pos.y - r > p.from[1] + 0.8) return null;
      const s = slideAt(p, time);
      const [ux, uz] = [p.to[0] - p.from[0], p.to[2] - p.from[2]];
      const l = Math.hypot(ux, uz);
      const [ex, ez] = [ux / l, uz / l];
      const [dx, dz] = [pos.x - p.from[0], pos.z - p.from[2]];
      const along = dx * ex + dz * ez;
      const off = dx * -ez + dz * ex;
      const ahead = along - s.k * l;
      // The cup on the end of it scoops up whatever's on the target as it goes across.
      if (onMark(along, off, r)) {
        if (s.push && ahead > -0.2 && ahead < 0.1 + r + 0.16) return "tromboned";
        // Stopped there, it's not done yet: it waits for the next note.
        if (onGround && speed < 0.3) b.setLinvel({ x: Math.sin(time * 40) * 0.3, y: v.y, z: 0 }, true);
      }
      if (s.t > SLIDE.out + SLIDE.hold) return null; // (Drawing it in again, he lifts it clear.)
      // Behind that there are only the tubes, and they're over a ball's head till near the end.
      if (Math.abs(off) > 0.23 + r || ahead > 0.1 + r || along < 0 || slideOver(along, s.k * l) > r * 2 + 0.06) return null;
      if (Math.sign(v.x * -ez + v.z * ex) === Math.sign(off)) return null;
      const side = (off >= 0 ? 1 : -1) * 4;
      go(-ez * side, 0.4, ex * side);
      return say("parped");
    }
    case "baron": {
      const g = p.glade;
      if (pos.x < g.x1 || pos.x > g.x2 || pos.z < g.z1 || pos.z > g.z2 || speed < 0.15 || !baronAt(p, time).looking || ctx.ghost) return null;
      return inShadow(p, pos.x, pos.z, r) ? null : "spotted";
    }
    case "boat": {
      const s = p.sea;
      if (pos.x < s.x1 || pos.x > s.x2 || pos.z < s.z1 || pos.z > s.z2) return null;
      const boat = boatAt(p, time);
      const along = pos.x - boat.x;
      // Alongside the quay it takes anything that drops off the edge, however slow (it'd never reach the boat) or fast (it's stopped by the far side).
      const moored = s.z2 - boat.z < 1.6;
      if (moored && pos.y - r < s.y + 0.3 && along > -BOAT.stern - r && along < BOAT.bow + r && pos.z > boat.z - BOAT.wide - r) return "aboard";
      return pos.y < s.y - 0.45 ? "swamped" : null;
    }
    case "sawbox": {
      const y = p.head[1];
      if (pos.y - r < y - 0.1 || pos.y - r > y + 0.8) return null;
      if (Math.abs(pos.x - p.head[0]) < p.half && pos.z < p.head[2] && pos.z > p.head[2] - 1.5 && v.z < 0) return "sawn";
      const { a } = feetAt(p, time);
      const [dx, dz] = [pos.x - p.middle[0] - Math.cos(a) * p.orbit, pos.z - p.middle[2] - Math.sin(a) * p.orbit];
      const d = Math.hypot(dx, dz);
      if (d > FEET + r || dx * v.x + dz * v.z >= 0) return null;
      const k = Math.max(2, speed * 0.6) / Math.max(d, 0.05);
      go(dx * k, 0.2, dz * k);
      return say("feet");
    }
    case "prompt":
      if (speed < 0.8 || Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) > p.radius + r + 0.05 || Math.abs(pos.y - r - p.at[1]) > 0.8) return null;
      return time - (me.cued ?? -9) > 3 ? ((me.cued = time), p.does) : null;
    default:
      return null;
  }
}

const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export function actScript(hole: HoleDef, e: ActEvent, here: Vec3, r: number, how: How): HauntScript {
  const [x, y, z] = here;
  switch (e) {
    case "sat": {
      const p = find(hole, "rows");
      const row = p.rows.reduce((a, q) => (Math.abs(q.z - z) < Math.abs(a.z - z) ? q : a));
      const to: Vec3 = [row.aisle, row.y + r + 0.02, row.z];
      const n = Math.max(2, Math.round(Math.abs(row.aisle - x) / 1.1));
      return {
        legs: [
          { dur: 0.7, to: [x, y + 0.5, z], arc: 0.5, toast: "Somebody sat on it!", sound: "creak", shake: 0.03 },
          { dur: 0.16 * n + 0.4, to, path: (u) => [x + (to[0] - x) * u, y + (to[1] - y) * u + 0.5 * (1 - u ** 6) + 0.35 * Math.abs(Math.sin(u * n * Math.PI)) * (1 - u ** 4), z], toast: "Pass it along!", sound: "gasp" },
        ],
        end: [0, 0.3],
      };
    }
    case "shrunk": {
      const p = find(hole, "glasses");
      const [gx, gy, gz] = p.at;
      const tiny = 0.3;
      const low = gy + r * tiny + 0.01;
      const out: Vec3 = [gx + 1.5, low, gz];
      const far: Vec3 = [p.grown[0], low, p.grown[2]];
      const [cx, cz] = [hole.cup[0] - p.grown[0], hole.cup[2] - p.grown[2]];
      const l = Math.hypot(cx, cz);
      const roll = Math.min(p.roll, how.v * 0.7);
      return {
        legs: [
          { dur: 0.35, to: [gx, gy + 0.55, gz], toast: "How perfectly darling!", sound: "chime", size: 0.6, view: { from: [-3.4, 2.4, -3.2], look: [1, 0, 0.2], along: true } },
          { dur: 0.35, to: out, arc: 0.2, size: tiny, view: { from: [-2.2, 1.3, -2], look: [1, 0, 0], along: true } },
          { dur: 2.1, to: far, sound: "creak", size: tiny, view: { from: [-1.7, 1, -1.5], look: [1.2, 0, 0], along: true } },
          { dur: 0.35, to: [p.grown[0] + (cx / l) * 0.3, gy + r + 0.01, p.grown[2] + (cz / l) * 0.3], sound: "pickup", size: 1 },
        ],
        end: [(cx / l) * roll, (cz / l) * roll],
      };
    }
    case "tromboned": {
      const p = find(hole, "slide");
      const [ux, uz] = [p.to[0] - p.from[0], p.to[2] - p.from[2]];
      const l = Math.hypot(ux, uz);
      const [ex, ez] = [ux / l, uz / l];
      const t0 = slideAt(p, how.t).t;
      const dur = Math.max(0.05, SLIDE.out - t0);
      // On the front of the slide all the way, settling into the middle of the cup.
      const off = (x - p.from[0]) * -ez + (z - p.from[2]) * ex;
      const path = (u: number): Vec3 => {
        const along = slideAt(p, how.t - 0.0001 + u * dur).k * l + 0.1 + r;
        const o = off * Math.max(0, 1 - (u * dur) / 0.25);
        return [p.from[0] + ex * along - ez * o, p.from[1] + r + 0.01, p.from[2] + ez * along + ex * o];
      };
      const v = slideSpeed(l);
      return { legs: [{ dur, to: path(1), path, toast: "Fortissimo!", sound: "trombone", shake: 0.05, view: { from: [-4.5, 3.6, 4], look: [2, 0, 0], along: true } }], end: [ex * v, ez * v] };
    }
    case "spotted": {
      const to: Vec3 = [hole.tee[0], hole.tee[1] + r, hole.tee[2]];
      return { legs: [{ dur: 0.35, to: [x, y, z], toast: "He's seen you!", sound: "gasp" }, { dur: 1.2, to, arc: 4, toast: "Booted back to the start!", sound: "thud", shake: 0.08 }], end: "tee" };
    }
    case "aboard": {
      const p = find(hole, "boat");
      const s0 = boatAt(p, how.t);
      // It stays where it landed, along the boat (which points along the quay).
      const lie = Math.min(BOAT.lie[1], Math.max(BOAT.lie[0], x - s0.x));
      // Round to the steps: the rest of this leg, and the ones between.
      let wait = s0.left;
      for (let i = s0.leg + 1; i % p.way.length !== p.steps; i++) wait += p.way[i % p.way.length].secs;
      wait += 0.35;
      const inBoat = (t: number): Vec3 => {
        const q = boatAt(p, how.t + t);
        const [hx, hz] = boatHeading(p, how.t + t);
        return [q.x + hx * lie, p.sea.y - 0.28 + swell(q.x, how.t + t) + r, q.z + hz * lie];
      };
      // Put off from where it lay: only from near the middle is it straight in front of the cup.
      const off: Vec3 = [p.off[0] + boatHeading(p, how.t + wait)[0] * lie, p.off[1] + r + 0.01, p.off[2]];
      const view = { from: [-4.2, 3.6, 5.4] as Vec3, look: [0.6, 0, -0.6] as Vec3, along: true };
      return {
        legs: [
          { dur: 0.3, to: inBoat(0.3), path: (u) => mix(here, inBoat(u * 0.3), u), toast: "All aboard!", sound: "wood", view },
          { dur: wait - 0.3, to: inBoat(wait), path: (u) => inBoat(0.3 + u * (wait - 0.3)), sound: "creak", view },
          { dur: 0.5, to: off, arc: 0.6, toast: "Land ho!", sound: "chime", view },
        ],
        end: [0, -p.roll],
      };
    }
    case "swamped":
      return { legs: [{ dur: 0.7, to: [x, y - 0.7, z], sound: "splash" }], end: "lost", lost: "Man overboard!" };
    default: {
      const p = find(hole, "sawbox");
      const { a } = feetAt(p, how.t + SAWN.inside);
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const at = (d: number, up: number): Vec3 => [p.middle[0] + cx * d, up, p.middle[2] + cz * d];
      const mouth = at(p.orbit + 1, p.middle[1] + 0.5);
      const land = at(p.lands, p.floor + r + 0.01);
      const onStage = hole.pieces.some((q) => q.kind === "floor" && !q.shape && Math.abs(land[0] - q.center[0]) < q.size[0] / 2 - 0.2 && Math.abs(land[2] - q.center[2]) < q.size[1] / 2 - 0.2);
      const v = Math.min(6, Math.max(1.6, how.v * 0.7));
      const view = { from: [p.middle[0] - 1, p.middle[1] + 8, p.middle[2] + 12] as Vec3, look: [p.middle[0] - 1, p.middle[1], p.middle[2] - 2.5] as Vec3 };
      return {
        legs: [
          { dur: SAWN.inside, to: mouth, path: (u) => (u < 0.4 ? mix(here, [p.head[0], p.head[1] + 0.5, p.head[2] - 1.1], u / 0.4) : mouth), toast: "Abracadabra!", sound: "whirr", size: 0.01, view },
          { dur: SAWN.fly, to: onStage ? land : [land[0], land[1] - 1, land[2]], arc: 0.7, sound: "pickup", size: 1, view },
        ],
        end: onStage ? [cx * v, cz * v] : "lost",
        lost: "Posted into the wings!",
      };
    }
  }
}
