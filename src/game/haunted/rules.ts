// Ball rules for the Haunted Mansion's own pieces. stepBallRules calls
// stepHauntedRules once a physics step for a ball on a haunted hole. Something
// taking hold of the ball returns a HauntEvent; hauntScript says where it takes it.
import type { GravePiece, KnockerPiece, SlabPiece } from "../holes/hauntedTypes";
import type { HoleDef, Vec3 } from "../holes/types";
import { WALL_RESTITUTION } from "../constants";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";

export type HauntEvent = "dug" | "handed" | "shoved" | "rung" | "spat" | "grumbled";

/** One stage of being carried off by something: to here, over this long, in an arc this high. */
export interface Leg {
  dur: number;
  to: Vec3;
  arc?: number;
  /** What's said and heard as it starts. */
  toast?: string;
  sound?: import("../sfx").Sfx;
  shake?: number;
  /** Where to watch it from, and what to look at (otherwise the camera just follows the ball). */
  view?: { from: Vec3; look: Vec3 };
}
export interface HauntScript {
  legs: Leg[];
  /** Then: into the cup, back on the tee, or rolling on at this speed (x, z). */
  end: "cup" | "tee" | [number, number];
}

/** How long each set piece takes over each part (seconds): the drawing keeps the same time. */
export const DIG = { lid: 0.5, lift: 0.9, flight: 1.2 };
export const HANDS = { grab: 0.5, under: 1.5, toss: 1 };
export const FACE = { wake: 0.8, lick: 0.28, swallow: 0.4, gulp: 1.1, cough: 0.65, chew: 0.4, spit: 1.1 };

/** Is (x, z) on a piece's oblong? */
function within(p: { at: Vec3; size: [number, number]; rotation?: number }, x: number, z: number, margin = 0) {
  const c = Math.cos(p.rotation ?? 0);
  const s = Math.sin(p.rotation ?? 0);
  const dx = x - p.at[0];
  const dz = z - p.at[2];
  return Math.abs(dx * c - dz * s) < p.size[0] / 2 - margin && Math.abs(dx * s + dz * c) < p.size[1] / 2 - margin;
}

/** The mouth of the face on the door. */
export const mouthOf = (p: KnockerPiece): Vec3 => [p.at[0], p.at[1] + 1.02, p.at[2] + 0.42];

/** Where the skeleton holds the ball up to hit it. */
export const batSpot = (p: SlabPiece): Vec3 => [p.at[0] + 0.1, p.at[1] + 0.95, p.at[2] + 0.45];

/** Which piece has the ball at p, and what it does with it. */
export function stepHauntedRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean): HauntEvent | null {
  const { hole, radius: r } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  let over = false;
  for (const p of hole.pieces) {
    if (p.kind === "slab") {
      if (onGround && speed < p.maxSpeed && within(p, pos.x, pos.z)) return "dug";
    } else if (p.kind === "grave") {
      if (ctx.gravesShut) continue;
      // (It stays ducked till the ball's well clear: bouncing back off the headstone doesn't count as arriving.)
      if (within(p, pos.x, pos.z, -0.8)) over = true;
      if (!within(p, pos.x, pos.z)) continue;
      // Come in too fast and the hands duck; but once it slows down in there they
      // have it, and even your own grave throws it out. (A ball never just stops on an open grave.)
      if (speed > p.maxSpeed) {
        st.ducked = true;
        continue;
      }
      if (!onGround) continue;
      return p.named && !st.ducked ? "handed" : "shoved";
    } else if (p.kind === "knocker") {
      if (pos.y - r > p.at[1] + 1.6) continue;
      // The doorbell, on the end wall of the porch. (By the time the rules see it, it may have bounced off already.)
      const [bx, , bz] = p.bell;
      if (Math.abs(pos.z - bz) < p.bellHalf && Math.abs(pos.x - bx) < r + 0.3) {
        const hit = v.x > 0 ? 0 : -v.x / WALL_RESTITUTION;
        if (hit > 0.3) return hit >= p.minRing ? "rung" : "grumbled";
      }
      if (Math.abs(pos.x - p.at[0]) < p.width / 2 && pos.z - p.at[2] < r + 0.3 && pos.z > p.at[2] - 0.1 && v.z > 0.3) return "spat";
    }
  }
  if (!over) st.ducked = false;
  return null;
}

const find = <K extends "slab" | "grave" | "knocker">(hole: HoleDef, kind: K) => hole.pieces.filter((p) => p.kind === kind);

/** Where the ball goes once something has taken hold of it at `pos`. */
export function hauntScript(hole: HoleDef, e: HauntEvent, pos: { x: number; y: number; z: number }, r: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  if (e === "dug") {
    const s = find(hole, "slab")[0] as SlabPiece;
    const view: Leg["view"] = { from: [s.at[0] + 1.7, s.at[1] + 1.35, s.at[2] + 3.3], look: [s.at[0], s.at[1] + 0.75, s.at[2]] };
    return {
      legs: [
        { dur: DIG.lid, view, to: here, toast: "💀 Who's that on my roof?", sound: "stone" },
        { dur: DIG.lift, view, to: batSpot(s) },
        { dur: DIG.flight, to: cup, arc: 3.6, sound: "metal", shake: 0.12 },
      ],
      end: "cup",
    };
  }
  if (e === "handed" || e === "shoved") {
    const g = (find(hole, "grave") as GravePiece[]).find((p) => within(p, pos.x, pos.z, -r));
    if (!g) return { legs: [], end: "tee" };
    const down: Vec3 = [g.at[0], g.at[1] - 0.8, g.at[2]];
    // Thrown out of your own grave: the same way the others send you.
    const exit = e === "shoved" && g.named ? ((find(hole, "grave") as GravePiece[]).find((p) => !p.named) ?? g) : g;
    const up: Vec3 = [exit.out[0], exit.out[1] - 0.8, exit.out[2]];
    const grab: Leg = { dur: HANDS.grab, to: down, toast: e === "handed" ? "🪦 We've been expecting you..." : g.named ? "🪦 Gently! Show some respect!" : "🪦 Wrong grave!", sound: "thud" };
    const under: Leg = { dur: HANDS.under, to: up, sound: "soft" };
    if (e === "handed") return { legs: [grab, under, { dur: HANDS.toss, to: cup, arc: 2.6, sound: "whoosh" }], end: "cup" };
    return { legs: [grab, under, { dur: 0.4, to: [exit.out[0], exit.out[1] + r + 0.02, exit.out[2]], arc: 0.5, sound: "thud" }], end: exit.push ?? [0, 0] };
  }
  const k = find(hole, "knocker")[0] as KnockerPiece | undefined;
  if (!k) return { legs: [], end: "tee" };
  const mouth = mouthOf(k);
  // From out on the steps, looking up at him (and along the porch, if that's where the tongue's going).
  const view: Leg["view"] = { from: [mouth[0] + 1.5, mouth[1] + 0.75, mouth[2] + 4.3], look: [mouth[0] + 0.7, mouth[1] + 0.35, mouth[2]] };
  if (e === "spat") {
    return {
      legs: [
        { dur: FACE.chew, view, to: mouth, toast: "😠 Some of us are asleep!", sound: "metal" },
        { dur: FACE.spit, to: tee, arc: 3.4, sound: "boing" },
      ],
      end: "tee",
    };
  }
  const wake: Leg = { dur: FACE.wake, view, to: here, toast: e === "rung" ? "🔔 Ding dong!" : "🔔 Tink...", sound: "chime" };
  const lick: Leg = { dur: FACE.lick, view, to: here, sound: "whoosh" };
  const swallow: Leg = { dur: FACE.swallow, view, to: mouth };
  if (e === "grumbled") return { legs: [wake, lick, swallow, { dur: FACE.spit, to: tee, arc: 3.4, toast: "😠 Ring it properly!", sound: "boing" }], end: "tee" };
  const inside: Vec3 = [mouth[0], mouth[1], mouth[2] - 1];
  return {
    legs: [wake, lick, swallow, { dur: FACE.gulp, view, to: inside, toast: "😋 Gulp.", sound: "soft" }, { dur: FACE.cough, to: cup, arc: 0.9, toast: "🤧 Ptoo!", sound: "boing" }],
    end: "cup",
  };
}
