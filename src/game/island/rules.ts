// Ball rules for the island's own pieces. stepBallRules calls stepIslandRules
// once a physics step for a ball on an island hole. Something taking hold of
// the ball returns an IslandEvent; islandScript says where it takes it.
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { ShellsPiece, SurfboardPiece, WavePiece } from "../holes/islandTypes";
import { COAST } from "../holes/island/plan";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { COVE_CARRIED, coveScript, stepCove } from "./cove";
import { CLIFF_CARRIED, cliffScript, stepCliffs } from "./cliffs";
import { MOUNTAIN_CARRIED, mountainScript, stepMountain } from "./mountain";
import { TEMPLE_CARRIED, stepTemple, templeScript } from "./temple";
import { JUNGLE_CARRIED, jungleScript, stepJungle } from "./jungle";
import { alongLine } from "./lines";
import { SEA, shellsAt, waterAt, waveAt } from "./clock";

/** What can take the ball away (islandScript says where to)... */
const CARRIED = ["beached", "sunk", "shelled", "clawed", "startled", "peeked", "boarded", "overboard", "dragged", ...COVE_CARRIED, ...JUNGLE_CARRIED, ...TEMPLE_CARRIED, ...CLIFF_CARRIED, ...MOUNTAIN_CARRIED] as const;
export type IslandEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about: a skip off the water, the buoy, and a wave. */
const MESSES = ["boarded_loose", "tolled", "shaken", "bananaed", "rattled", "woken", "snaked", "bucketed", "plated", "sluiced", "clunked", "vaned", "frayed", "singed", "twanged", "toppled", "spared", "vented", "stirred"] as const;
export type IslandKnock = "skimmed" | "buoyed" | "waved" | (typeof MESSES)[number];
export const isIslandMess = (e: string | null): e is (typeof MESSES)[number] => MESSES.includes(e as (typeof MESSES)[number]);
export const isIslandCarried = (e: string | null): e is IslandEvent => CARRIED.includes(e as IslandEvent);

/** Any slower than `min` and a ball sinks instead of skipping. How much of its pace it keeps with each skip, and how much of that goes into the hop. */
export const SKIM = { min: 8.5, keep: 0.92, hop: 0.15 };
/** A ball slower than this on the dry sand has as good as stopped, and the waves leave it alone. */
const ADRIFT = 0.25;

export const PIPE = { roll: 0.45, swirl: 0.85, in: 0.3, under: 1.2, out: 0.7 };
export const CLAW = { grab: 0.7, run: 2.6, bow: 0.6 };
export const BOARD = { bend: 0.4, flight: 1.1 };

export function inPoly(poly: Vec2[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
/** Is (x, z) out over the sea? */
export const atSea = (x: number, z: number) => !inPoly(COAST, x, z);

export function stepIslandRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onCourse: boolean, onGround: boolean, dt: number): IslandEvent | IslandKnock | null {
  const { hole, radius: r, time } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  st.kicked = Math.max(0, (st.kicked ?? 0) - dt);
  if (hole.number > 3) {
    const step = [stepCove, stepJungle, stepTemple, stepCliffs, stepMountain][Math.floor((hole.number - 4) / 3)];
    const e = step(b, st, ctx, onGround, dt);
    if (e) return e;
  }
  if (onCourse && onGround && speed < 3) st.skips = 0;

  // Water: skip over it, or go in.
  if (!onCourse && pos.y - r < 0.004 && v.y < 0.05) {
    const lagoon = hole.pieces.some((p) => p.kind === "lagoon" && inPoly(p.outline, pos.x, pos.z));
    if (lagoon || atSea(pos.x, pos.z)) {
      if (speed < SKIM.min) return lagoon || !hole.pieces.some((p) => p.kind === "wave") ? "sunk" : "beached";
      b.setTranslation({ x: pos.x, y: r + 0.005, z: pos.z }, true);
      b.setLinvel({ x: v.x * SKIM.keep, y: speed * SKIM.keep * SKIM.hop, z: v.z * SKIM.keep }, true);
      st.air = 1.2;
      st.skips = (st.skips ?? 0) + 1;
      return "skimmed";
    }
  }

  for (const p of hole.pieces) {
    if (p.kind === "wave") {
      const [x1, z1, x2, z2] = p.wet;
      if (!onCourse || !onGround || pos.x < x1 || pos.x > x2 || pos.z > z2) continue;
      const sloping = pos.z > z1 + 0.4;
      if (!sloping && speed < ADRIFT) continue;
      let vx = v.x;
      let vz = v.z + (sloping ? SEA.slope * dt : 0);
      const w = waterAt(p, pos.x, pos.z, time);
      if (w) {
        const k = Math.min(1, (w.coming ? SEA.grip : SEA.suck) * dt);
        vx += (w.x - vx) * k;
        vz += (w.z - vz) * k;
      } else if (!sloping) continue;
      b.setLinvel({ x: vx, y: v.y, z: vz }, true);
      b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
      const { n } = waveAt(time);
      if (w?.coming && sloping && st.wave !== n) {
        st.wave = n;
        return "waved";
      }
    } else if (p.kind === "buoy") {
      // (It's a rubber bumper as well: this only rings it.)
      if (st.kicked || pos.y - r > p.at[1] + 1.2 || Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) > p.radius + r + 0.05) continue;
      st.kicked = 1.5;
      return "buoyed";
    } else if (p.kind === "shells") {
      if (pos.y - r > p.at[1] + 0.8 || Math.abs(pos.z - p.at[2]) > 2) continue;
      const s = shellsAt(p, time);
      const i = s.at.findIndex((c) => Math.hypot(pos.x - c.x, pos.z - c.z) < p.radius + r);
      if (i < 0) continue;
      if (s.phase !== "guess") return "peeked";
      // Rushed at, or come at from behind (off the back wall): it won't get up for that.
      if (Math.hypot(v.x, v.z) > p.gentle || v.z > 0) return "startled";
      // (A computer player doesn't know which it is either.)
      return i === 0 && !ctx.blind ? "shelled" : "clawed";
    } else if (p.kind === "surfboard") {
      const skips = st.skips ?? 0;
      if (!skips) continue;
      const [nx, nz] = p.facing;
      const dx = pos.x - p.at[0];
      const dz = pos.z - p.at[2];
      const into = -(v.x * nx + v.z * nz);
      const gap = dx * nx + dz * nz - r - 0.06;
      // (Square on, straight in off the water: one that clips it off the back wall just bounces.)
      if (into <= Math.hypot(v.x, v.z) * 0.9 || gap > into * dt + 0.03 || gap < -0.4 || Math.abs(dx * nz - dz * nx) > p.width / 2 || pos.y - r > p.at[1] + 1.6) continue;
      // Hit too hard, it goes further between skips: it gets here in fewer, and faster.
      if (speed > p.maxSpeed) return "overboard";
      if (skips >= p.skips) return "boarded";
    }
  }
  return null;
}

/** Which place a ball touched a shell in, once they've stopped (x, z). */
export const pipeUnder = (p: ShellsPiece, [x]: Vec3): Vec2 => [p.at[0] + Math.max(-1, Math.min(1, Math.round((x - p.at[0]) / p.gap))) * p.gap, p.at[2]];

/** A crab's way back to the tee with the ball, from where it was. */
export const crabWay = (p: ShellsPiece, from: Vec3, tee: Vec3) => alongLine([[from[0], 0, from[2]], ...p.back.map(([x, z]): Vec3 => [x, 0, z]), [tee[0], 0, tee[2] - 0.55]]);

/** Where the ball goes once something has taken hold of it at `pos`. */
export function islandScript(hole: HoleDef, e: IslandEvent, pos: { x: number; y: number; z: number }, r: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  const later = coveScript(hole, e, here, r) ?? jungleScript(hole, e, here, r) ?? templeScript(hole, e, here, r) ?? cliffScript(hole, e, here, r) ?? mountainScript(hole, e, here, r);
  if (later) return later;
  const wave = hole.pieces.find((p) => p.kind === "wave") as WavePiece | undefined;
  if (e === "beached") return { legs: [{ dur: 1.1, to: [here[0] + 0.3, -0.35, here[2] + 2.6], sound: "splash" }], end: "lost", lost: "Out to sea!" };
  if (e === "dragged" && wave) {
    // Off the dry sand, down to the water's edge and back along to the tee end.
    const [, , , z2] = wave.wet;
    const back: Vec3 = [wave.drag[0] + ((here[0] * 7) % 1) * 1.6, r + 0.02, wave.drag[1] + ((here[0] * 3) % 1) * 0.6];
    const way = alongLine([here, [here[0] - 0.4, 0.2, z2 - 1.4], [back[0] + 0.8, 0.2, z2 - 1.4], back]);
    const bob = (u: number): Vec3 => {
      const [x, y, z] = way(u);
      return [x, y + Math.sin(u * 20) * 0.06 * (1 - u), z];
    };
    return { legs: [{ dur: 2.8, to: back, path: bob, toast: "Swept back down the beach!", sound: "splash" }], end: [0, -0.2] };
  }
  if (e === "shelled") {
    // The crab hops back off its pipe, and the ball rolls up to it, round the rim and down.
    const shells = hole.pieces.find((p) => p.kind === "shells") as ShellsPiece;
    const at = pipeUnder(shells, here);
    const from = Math.atan2(here[2] - at[1], here[0] - at[0]);
    const RIM = 0.24;
    const rim = (u: number): Vec3 => {
      const a = from + u * Math.PI * 3.4;
      const k = RIM * (1 - u * 0.85);
      return [at[0] + Math.cos(a) * k, r + 0.09 - u * 0.12, at[1] + Math.sin(a) * k];
    };
    const near: Leg["view"] = { from: [at[0] - 0.6, 2.3, at[1] + 3], look: [at[0], 0.1, at[1]] };
    const view: Leg["view"] = { from: [cup[0] - 3.4, 2.7, cup[2] + 3.4], look: [cup[0] + 0.2, 0.3, cup[2] - 0.4] };
    const pipe = hole.pieces.find((p) => p.kind === "isleprop" && p.item === "pipe");
    const mouth: Vec3 = pipe?.kind === "isleprop" ? [pipe.at[0], 0.75, pipe.at[2]] : [cup[0], 0.6, cup[2] - 1];
    return {
      legs: [
        { dur: PIPE.roll, view: near, to: rim(0), toast: "That's the one!", sound: "wood" },
        { dur: PIPE.swirl, view: near, to: rim(1), path: rim, sound: "soft" },
        { dur: PIPE.in, view: near, to: [at[0], -0.6, at[1]], sound: "whoosh" },
        { dur: PIPE.under, view, to: [mouth[0], -0.6, mouth[2]] },
        { dur: 0.2, view, to: mouth },
        { dur: PIPE.out, view, to: cup, arc: 0.9, sound: "boing" },
      ],
      end: "cup",
    };
  }
  if (e === "clawed" || e === "startled" || e === "peeked") {
    const p = hole.pieces.find((q) => q.kind === "shells") as ShellsPiece;
    const way = crabWay(p, here, tee);
    const held = (u: number): Vec3 => {
      const [x, , z] = way(u);
      return [x, 0.4 + Math.abs(Math.sin(u * 40)) * 0.04, z];
    };
    return {
      legs: [
        { dur: CLAW.grab, to: held(0), toast: e === "peeked" ? "Not while we're on the move! Putt as soon as we stop" : e === "startled" ? "You made me jump! Gently, from the front" : "Not under that one!", sound: "wood" },
        { dur: CLAW.run, to: held(1), path: held, sound: "soft" },
        { dur: CLAW.bow, to: tee, sound: "soft" },
      ],
      end: "tee",
    };
  }
  if (e === "boarded" || e === "overboard") {
    const p = hole.pieces.find((q) => q.kind === "surfboard") as SurfboardPiece;
    const [nx, nz] = p.facing;
    const lean: Vec3 = [here[0] - nx * 0.3, 0.5, here[2] - nz * 0.3];
    if (e === "overboard")
      return {
        legs: [
          { dur: 0.15, to: lean, sound: "wood", shake: 0.1 },
          { dur: 1.3, to: p.bay, arc: 2.4, toast: "Too hard: over the top!", sound: "whoosh" },
        ],
        end: "lost",
        lost: "Into the bay!",
      };
    return {
      legs: [
        { dur: BOARD.bend, to: lean, toast: "Cowabunga!", sound: "wood", shake: 0.08 },
        { dur: BOARD.flight, to: cup, arc: 1.7, sound: "twang" },
      ],
      end: "cup",
    };
  }
  return { legs: [{ dur: 0.9, to: [here[0], -0.9, here[2]], toast: "Splosh!", sound: "splash" }], end: "lost", lost: "Sunk!" };
}
