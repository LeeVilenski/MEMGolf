// Ball rules for the island's own pieces. stepBallRules calls stepIslandRules
// once a physics step for a ball on an island hole. Something taking hold of
// the ball returns an IslandEvent; islandScript says where it takes it.
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { ShellsPiece, SurfboardPiece, WavePiece } from "../holes/islandTypes";
import { COAST } from "../holes/island/plan";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";
import { REACH, rising, runUp, shellsAt, waveAt } from "./clock";

/** What can take the ball away (islandScript says where to)... */
const CARRIED = ["surfed", "beached", "sunk", "shelled", "clawed", "peeked", "boarded", "overboard", "dragged"] as const;
export type IslandEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about: a skip off the water, and the buoy. */
export type IslandKnock = "skimmed" | "buoyed";
export const isIslandCarried = (e: string | null): e is IslandEvent => CARRIED.includes(e as IslandEvent);

/** Any slower than this and a ball sinks instead of skipping. */
export const SKIM_MIN = 11;
/** How much of its pace it keeps with each skip, and how much of that goes into the hop. */
const SKIM_KEEP = 0.88;
const SKIM_HOP = 0.15;
/** A ball slower than this on the wet sand has as good as stopped, and the waves leave it alone. */
const ADRIFT = 0.25;

export const SURF = { lift: 0.35, ride: 3, drop: 0.5 };
export const PIPE = { in: 0.35, under: 1.5, out: 0.7 };
export const CLAW = { grab: 0.7, run: 2.6, bow: 0.6 };
export const BOARD = { bend: 0.4, flight: 1.1 };

function inPoly(poly: Vec2[], x: number, z: number) {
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
  if (onCourse && onGround && speed < 3) st.skips = 0;

  // Water: skip over it, or go in.
  if (!onCourse && pos.y - r < 0.004 && v.y < 0.05) {
    const lagoon = hole.pieces.some((p) => p.kind === "lagoon" && inPoly(p.outline, pos.x, pos.z));
    if (lagoon || atSea(pos.x, pos.z)) {
      if (speed < SKIM_MIN) return lagoon || !hole.pieces.some((p) => p.kind === "wave") ? "sunk" : "beached";
      b.setTranslation({ x: pos.x, y: r + 0.005, z: pos.z }, true);
      b.setLinvel({ x: v.x * SKIM_KEEP, y: speed * SKIM_KEEP * SKIM_HOP, z: v.z * SKIM_KEEP }, true);
      st.air = 1.2;
      st.skips = (st.skips ?? 0) + 1;
      return "skimmed";
    }
  }

  for (const p of hole.pieces) {
    if (p.kind === "wave") {
      const [x1, z1, x2, z2] = p.wet;
      if (!onGround || speed < ADRIFT || pos.x < x1 || pos.x > x2 || pos.z < z1 || pos.z > z2) continue;
      const w = waveAt(time);
      if (!rising(w.since) || pos.z < z2 - runUp(w.since) * (w.big ? REACH.big : REACH.small)) continue;
      if (w.big) return "surfed";
      // A little one only nudges it back up the beach.
      const k = Math.min(1, 7 * dt);
      const vx = v.x * (1 - k * 0.5);
      const vz = v.z + (-2.2 - v.z) * k;
      b.setLinvel({ x: vx, y: v.y, z: vz }, true);
      b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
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
      if (into <= 0 || gap > into * dt + 0.03 || gap < -0.4 || Math.abs(dx * nz - dz * nx) > p.width / 2 || pos.y - r > p.at[1] + 1.6) continue;
      // Hit too hard, it goes further between skips: it gets here in fewer, and faster.
      if (speed > p.maxSpeed) return "overboard";
      if (skips >= p.skips) return "boarded";
    }
  }
  return null;
}

/** Along a line of points at a steady pace, corners rounded off. */
export function alongLine(pts: Vec3[]) {
  let line = pts;
  for (let pass = 0; pass < 3; pass++)
    line = [line[0], ...line.slice(1).flatMap((b, i): Vec3[] => [0.25, 0.75].map((k) => [0, 1, 2].map((c) => line[i][c] + (b[c] - line[i][c]) * k) as Vec3)), line[line.length - 1]];
  const d = [0];
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
  return (u: number): Vec3 => {
    const at = Math.max(0, Math.min(1, u)) * d[d.length - 1];
    let i = 1;
    while (i < line.length - 1 && d[i] < at) i++;
    const k = (at - d[i - 1]) / (d[i] - d[i - 1] || 1);
    return [0, 1, 2].map((c) => line[i - 1][c] + (line[i][c] - line[i - 1][c]) * k) as Vec3;
  };
}

/** A crab's way back to the tee with the ball, from where it was. */
export const crabWay = (p: ShellsPiece, from: Vec3, tee: Vec3) => alongLine([[from[0], 0, from[2]], ...p.back.map(([x, z]): Vec3 => [x, 0, z]), [tee[0], 0, tee[2] - 0.55]]);

/** Where the ball goes once something has taken hold of it at `pos`. */
export function islandScript(hole: HoleDef, e: IslandEvent, pos: { x: number; y: number; z: number }, r: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  const wave = hole.pieces.find((p) => p.kind === "wave") as WavePiece | undefined;
  if (e === "surfed" && wave) {
    const crest = 0.34;
    // Along the shore from wherever it was picked up.
    const ahead = wave.surf.filter(([x], i) => x > here[0] + 1 || i > wave.surf.length - 3);
    const way = alongLine([[here[0], crest, here[2]], ...ahead.map(([x, z], i): Vec3 => [x, i === ahead.length - 1 ? r + 0.05 : crest, z])]);
    const bob = (u: number): Vec3 => {
      const [x, y, z] = way(u);
      return [x, y + Math.sin(u * 22) * 0.05 * (1 - u), z];
    };
    const mid = (wave.wet[0] + wave.wet[2]) / 2;
    const view: Leg["view"] = { from: [mid + 1, 7.5, wave.wet[3] + 9.5], look: [mid + 2.5, 0, wave.wet[1] - 0.5] };
    return {
      legs: [
        { dur: SURF.lift, to: bob(0), toast: "🏄 Surf's up!", sound: "splash" },
        { dur: SURF.ride, view, to: bob(1), path: bob, sound: "whoosh" },
        { dur: SURF.drop, view, to: cup, sound: "soft" },
      ],
      end: "cup",
    };
  }
  if ((e === "beached" || e === "dragged") && wave) {
    const [x1, , x2, z2] = wave.wet;
    const back: Vec3 =
      e === "dragged" ? [wave.drag[0] + ((here[0] * 7) % 1) * 1.6, r + 0.02, wave.drag[1] + ((here[0] * 3) % 1) * 0.8] : [Math.max(x1 + 1.2, Math.min(x2 - 1.5, here[0]) - 4), r + 0.02, z2 - 1.7];
    const out: Vec3 = [(here[0] + back[0]) / 2, 0.1, z2 + 0.5];
    const way = alongLine([[here[0], Math.max(-0.05, here[1] - 0.08), here[2]], out, back]);
    const bob = (u: number): Vec3 => {
      const [x, y, z] = way(u);
      return [x, y + Math.sin(u * 20) * 0.06 * (1 - u), z];
    };
    return {
      legs: [{ dur: e === "dragged" ? 2.6 : 1.9, to: back, path: bob, toast: e === "dragged" ? "🌊 Swept back down the beach!" : "🌊 The tide brings it back", sound: "splash" }],
      end: [0, -0.2],
    };
  }
  if (e === "shelled") {
    const down: Vec3 = [here[0], -0.6, here[2]];
    const view: Leg["view"] = { from: [cup[0] - 3.4, 2.7, cup[2] + 3.4], look: [cup[0] + 0.2, 0.3, cup[2] - 0.4] };
    const pipe = hole.pieces.find((p) => p.kind === "isleprop" && p.item === "pipe");
    const mouth: Vec3 = pipe?.kind === "isleprop" ? [pipe.at[0], 0.75, pipe.at[2]] : [cup[0], 0.6, cup[2] - 1];
    return {
      legs: [
        { dur: PIPE.in, to: down, toast: "🐚 That's the one!", sound: "wood" },
        { dur: PIPE.under, view, to: [mouth[0], -0.6, mouth[2]], sound: "whoosh" },
        { dur: 0.2, view, to: mouth },
        { dur: PIPE.out, view, to: cup, arc: 0.9, toast: "🦀 Click click click!", sound: "boing" },
      ],
      end: "cup",
    };
  }
  if (e === "clawed" || e === "peeked") {
    const p = hole.pieces.find((q) => q.kind === "shells") as ShellsPiece;
    const way = crabWay(p, here, tee);
    const held = (u: number): Vec3 => {
      const [x, , z] = way(u);
      return [x, 0.62 + Math.abs(Math.sin(u * 40)) * 0.05, z];
    };
    return {
      legs: [
        { dur: CLAW.grab, to: held(0), toast: e === "peeked" ? "🦀 No peeking! Wait till we've stopped" : "🦀 Not under that one!", sound: "wood" },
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
          { dur: 1.3, to: p.bay, arc: 2.4, toast: "🏄 Too hard: over the top!", sound: "whoosh" },
        ],
        end: "lost",
        lost: "🌊 Into the bay!",
      };
    return {
      legs: [
        { dur: BOARD.bend, to: lean, toast: "🏄 Cowabunga!", sound: "wood", shake: 0.08 },
        { dur: BOARD.flight, to: cup, arc: 1.7, sound: "boing" },
      ],
      end: "cup",
    };
  }
  return { legs: [{ dur: 0.9, to: [here[0], -0.9, here[2]], toast: "💦 Splosh!", sound: "splash" }], end: "lost", lost: "💦 Sunk!" };
}
