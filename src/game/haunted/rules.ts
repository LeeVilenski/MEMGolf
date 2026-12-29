// Ball rules for the Haunted Mansion's own pieces. stepBallRules calls
// stepHauntedRules once a physics step for a ball on a haunted hole. Something
// taking hold of the ball returns a HauntEvent; hauntScript says where it takes it.
import type { DancePiece, FerryPiece, GargoylePiece, GearPiece, GoldbookPiece, GravePiece, HoundPiece, JackPiece, KnockerPiece, MachinePiece, MirrorPiece, NewelPiece, PendulumPiece, PipesPiece, PortraitPiece, SlabPiece } from "../holes/hauntedTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { WALL_RESTITUTION } from "../constants";
import { arcing, bellAt, dancerAt, ferryAt, lidAt, lidOut, mirrorYaw, pendulumAt, pipeOf, puffing, sinceJack, striking } from "./clock";
import { GEAR_EDGE } from "../holes/haunted/plan";
import type { RuleBody, RuleCtx, RuleState } from "../ballRules";

/** What can take the ball away (hauntScript says where to)... */
const CARRIED = ["dug", "handed", "shoved", "rung", "spat", "grumbled", "dropped", "fetched", "served", "waltzed", "shelved", "unmasked", "snatched", "jacked", "chested", "jawed", "swallowed", "ferried", "swept", "galvanised", "dissolved", "glassed", "piped", "blasted", "cradled", "gargled", "choked"] as const;
export type HauntEvent = (typeof CARRIED)[number];
/** ...and what only knocks it about: the dancers, lightning and looking glasses. */
export type HauntKnock = "kicked" | "zapped" | "mirrored" | "belled" | "hushed" | "latched";
export const isCarried = (e: string | null): e is HauntEvent => CARRIED.includes(e as HauntEvent);

/** One stage of being carried off by something: to here, over this long, in an arc this high. */
export interface Leg {
  dur: number;
  to: Vec3;
  arc?: number;
  /** The way there, if it isn't straight: where the ball is at u (0 to 1). */
  path?: (u: number) => Vec3;
  /** What's said and heard as it starts. */
  toast?: string;
  sound?: import("../sfx").Sfx;
  shake?: number;
  /** What size the ball's drawn by the end of it (1: its own). */
  size?: number;
  /** Where to watch it from, and what to look at (otherwise the camera just follows the ball). */
  view?: { from: Vec3; look: Vec3; /** Go along with the ball: both are measured from it. */ along?: boolean };
}
export interface HauntScript {
  legs: Leg[];
  /** Then: into the cup, back on the tee, lost (a penalty), or rolling on at this speed (x, z). */
  end: "cup" | "tee" | "lost" | [number, number];
  /** What's said if it's lost. */
  lost?: string;
}

/** How long each set piece takes over each part (seconds): the drawing keeps the same time. */
/** (`lift`: he tosses the ball up, and it's struck as it comes down.) */
export const DIG = { lid: 0.5, lift: 1.25, flight: 1.3 };
export const HANDS = { grab: 0.5, under: 1.5, toss: 1 };
export const FACE = { wake: 0.8, lick: 0.28, swallow: 0.4, gulp: 1.1, cough: 0.65, chew: 0.4, spit: 1.1 };

export const DROP = 0.7;
/** (The hound's on the ball at `run`, has it in his teeth at `bite`, and lets go of it on the tee `drop` after his trot.) */
export const FETCH = { run: 0.45, bite: 0.68, snatch: 1, trot: 3, drop: 0.45, off: 0.25 };
export const SERVE = { catch: 0.35, lid: 1.1, plate: 0.5 };
export const WALTZ = { lift: 0.6, dance: 6.4, set: 0.9 };
export const SHELF = { spin: 1.2, run: 2.6, roll: 0.9 };
export const FRAME = { open: 0.95, slide: 1.5, roll: 0.8, grab: 0.55, chute: 1.3, drop: 0.45 };
export const JACK = { throw: 1.7, rattle: 1.1, roll: 0.6, bounce: 0.6, shut: 0.9, tip: 0.6 };
export const JAW = { snap: 0.45, gulp: 0.9, drop: 0.7 };
export const FERRY = { settle: 0.7, cross: 3.4, tip: 0.7 };
export const BOLT = { charge: 1.3, strike: 0.35, flight: 1.5 };
export const GLASS = { in: 0.5, lost: 1.1, out: 0.7 };
export const PIPE = { suck: 0.5, up: 1.1, blow: 1.2 };
/** The pendulum's swing, and its tip into the cup; the big wheel's ride; the gargoyle's mouthful. */
export const CRADLE = { land: 0.3, swing: 1.9, tip: 0.6 };
export const GARGLE = { gulp: 0.9, spit: 1.3 };
/** Any touch firmer than this and a portrait has you. */
const TOUCH = 1.4;
/** A couple catches a ball this close to them. */
const DANCE_REACH = 0.75;
/** The bride has to be met square on: only a ball this close to her is an invitation. */
const BRIDE_REACH = 0.32;

/** Is (x, z) on a piece's oblong? */
function within(p: { at: Vec3; size: [number, number]; rotation?: number }, x: number, z: number, margin = 0) {
  const c = Math.cos(p.rotation ?? 0);
  const s = Math.sin(p.rotation ?? 0);
  const dx = x - p.at[0];
  const dz = z - p.at[2];
  return Math.abs(dx * c - dz * s) < p.size[0] / 2 - margin && Math.abs(dx * s + dz * c) < p.size[1] / 2 - margin;
}

/** How hard the ball's hitting a flat face at `at`, looking along (nx, nz), within `half` of its middle (0: it isn't). It's caught as it arrives, before any bounce can blunt it. */
function struck(b: RuleBody, r: number, at: Vec3, nx: number, nz: number, half: number, dt: number) {
  const p = b.translation();
  const v = b.linvel();
  const dx = p.x - at[0];
  const dz = p.z - at[2];
  const into = -(v.x * nx + v.z * nz);
  const gap = dx * nx + dz * nz - r;
  if (into <= 0 || gap > into * dt + 0.03 || gap < -0.4 || Math.abs(dx * nz - dz * nx) > half || p.y - r > at[1] + 1.2) return 0;
  return into;
}

/** How long the door in the gallery's off the latch once the bust's been knocked (seconds). */
const LATCH = 1.6;

/** Any slower than this over the brass and a gear has it; and how fast it slings it off. */
const GEAR_GRAB = 4.4;
const GEAR_SLING = 5.6;
/** However hard it came on, it goes round no faster than this. */
const GEAR_TOP = 12;

/** Down through the bottom of the swing and up again. */
export const swingPath = (a: Vec3, b: Vec3, u: number): Vec3 => {
  const k = (1 - Math.cos(u * Math.PI)) / 2;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * k];
};

/** The mouth of the face on the door. */
export const mouthOf = (p: KnockerPiece): Vec3 => [p.at[0], p.at[1] + 1.02, p.at[2] + 0.42];

/** Mr Bones: where he stands in his grave, and which way he faces (a yaw), side on to the cup. */
export const batter = (p: SlabPiece, cup: Vec3) => ({ x: p.at[0], z: p.at[2] - 0.2, yaw: Math.atan2(-(cup[2] - p.at[2]), cup[0] - p.at[0]) });
/** Where the flat of his shovel meets the ball: straight out in front of him, at the bottom of the swing. */
export const batSpot = (p: SlabPiece, cup: Vec3): Vec3 => {
  const m = batter(p, cup);
  return [m.x + Math.sin(m.yaw) * 1.25 + Math.cos(m.yaw) * 0.1, p.at[1] + 0.5, m.z + Math.cos(m.yaw) * 1.25 - Math.sin(m.yaw) * 0.1];
};

/** Something flat and round, turning, with a ball on it (or not: then it's false). It's carried round near the edge, and slung off at `out`. */
export function turntable(p: Pick<GearPiece, "at" | "r" | "dir" | "speed" | "out">, b: RuleBody, st: Pick<RuleState, "gear" | "pace">, r: number, dt: number, { grab, sling, top } = { grab: GEAR_GRAB, sling: GEAR_SLING, top: GEAR_TOP }): boolean {
  const pos = b.translation();
  const v = b.linvel();
  const dx = pos.x - p.at[0];
  const dz = pos.z - p.at[2];
  const d = Math.hypot(dx, dz) || 1e-4;
  if (Math.abs(pos.y - r - p.at[1]) > 0.12 || d > p.r) return false;
  if (st.gear === "slung") return true;
  const w = p.dir * p.speed;
  const [ux, uz] = [dx / d, dz / d];
  const s = Math.abs(w) * d;
  // How fast it's going round the way the wheel is, and out from the middle.
  const along = (-v.x * uz + v.z * ux) * p.dir;
  const outward = v.x * ux + v.z * uz;
  // A firm putt goes over it, bending a little. Anything slower is along for the
  // ride, and so is one that comes on near the edge going the wheel's way: that keeps its pace.
  const whips = d > p.r * 0.5 && along > s && Math.abs(outward) < along * 0.6;
  if (st.gear !== "riding" && !whips && Math.hypot(v.x + dz * w, v.z - dx * w) > grab) {
    const k = 0.5 * dt;
    b.setLinvel({ x: v.x + (-dz * w - v.x) * k, y: v.y, z: v.z + (dx * w - v.z) * k }, true);
    return true;
  }
  if (st.gear !== "riding") st.pace = Math.min(top, Math.max(s, along));
  st.gear = "riding";
  // (It's the brass that's moving, so what pace it brought lasts.)
  const pace = (st.pace = Math.max(s, (st.pace ?? s) - 0.9 * dt));
  const edge = p.r - GEAR_EDGE;
  const past = (Math.atan2(dz, dx) - p.out) * p.dir;
  let vx: number;
  let vz: number;
  if (d > edge - 0.5 && Math.sin(past) >= 0 && Math.sin(past) < 0.3 && Math.cos(past) > 0) {
    // Off it goes, the way it was going round.
    st.gear = "slung";
    const go = Math.max(sling, pace);
    vx = -uz * p.dir * go;
    vz = ux * p.dir * go;
  } else {
    // Round with the brass, out toward the edge, and held to its circle there.
    const out = Math.max(-2.4, Math.min(2.4, (edge - d) * 1.6));
    const k = Math.min(1, 6 * dt);
    const hold = (along * along) / d;
    vx = v.x + (-uz * p.dir * pace + ux * out - v.x) * k - hold * ux * dt;
    vz = v.z + (ux * p.dir * pace + uz * out - v.z) * k - hold * uz * dt;
  }
  b.setLinvel({ x: vx, y: v.y, z: vz }, true);
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
  return true;
}

/** Which piece has the ball at p, and what it does with it. */
export function stepHauntedRules(b: RuleBody, st: RuleState, ctx: RuleCtx, onGround: boolean, dt: number): HauntEvent | HauntKnock | null {
  const { hole, radius: r } = ctx;
  const pos = b.translation();
  const v = b.linvel();
  const speed = Math.hypot(v.x, v.z);
  let over = false;
  let geared = false;
  st.kicked = Math.max(0, (st.kicked ?? 0) - dt);
  for (const p of hole.pieces) {
    if (p.kind === "gear") {
      if (onGround && turntable(p, b, st, r, dt)) geared = true;
    } else if (p.kind === "pendulum") {
      if (speed < p.maxSpeed && pendulumAt(p, ctx.time) < 0.02 && pos.y < p.a[1] + 0.9 && pos.y > p.a[1] - 0.5 && Math.hypot(pos.x - p.a[0], pos.z - p.a[2]) < p.reach) return "cradled";
    } else if (p.kind === "gargoyle") {
      if (Math.abs(pos.y - r - p.at[1]) < 0.4 && Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.reach) return puffing(p, ctx.time) ? "gargled" : "choked";
    } else if (p.kind === "puffer") {
      if (Math.abs(pos.x - p.at[0]) > p.half || pos.z < p.at[2] || pos.z > p.at[2] + p.reach || Math.abs(pos.y - r - p.at[1]) > 0.8 || speed < 0.05 || !puffing(p, ctx.time)) continue;
      const vz = v.z + p.push * dt;
      b.setLinvel({ x: v.x, y: v.y, z: vz }, true);
      b.setAngvel({ x: vz / r, y: 0, z: -v.x / r }, true);
    } else if (p.kind === "bell") {
      if (st.kicked || pos.y - r > p.at[1] + 1.2 || Math.abs(pos.z - p.at[2]) > 0.75) continue;
      const c = bellAt(p, ctx.time);
      const d = pos.x - p.at[0] - c.x;
      if (Math.hypot(d, pos.z - p.at[2]) > 0.62 + r) continue;
      // (Back along the beam more than off it: a mistimed putt can often be played again from there.)
      const vx = Math.sign(Math.abs(c.v) > 0.6 ? c.v : d || 1) * 0.9;
      b.setLinvel({ x: vx, y: 0, z: -v.z * 0.45 }, true);
      b.setAngvel({ x: (-v.z * 0.45) / r, y: 0, z: -vx / r }, true);
      st.kicked = 0.5;
      return "belled";
    } else if (p.kind === "slab") {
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
    } else if (p.kind === "trapdoor") {
      if (onGround && within(p, pos.x, pos.z, 0.1)) return "dropped";
    } else if (p.kind === "hound") {
      if (onGround && pos.y - r < p.at[1] + 0.2 && within(p, pos.x, pos.z)) return "fetched";
    } else if (p.kind === "dish") {
      if (v.y < -2 && pos.y - r < p.at[1] + 0.35 && pos.y > p.at[1] - 0.1 && Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.radius) return "served";
    } else if (p.kind === "goldbook") {
      // (The shelves run all along the wall; the plinth under them is just a wall.)
      const h = pos.y - p.at[1];
      if (h < p.high[0]) continue;
      const into = struck(b, r, [p.at[0], pos.y, p.at[2]], p.facing, 0, 30, dt);
      if (into <= 0) continue;
      if (h < p.high[1] && Math.abs(pos.z - p.at[2]) < p.half && into >= p.minHit) return "shelved";
      if (into < 1.5) continue;
      b.setLinvel({ x: p.facing * 1.3, y: 0, z: v.z * 0.15 }, true);
      b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      return "hushed";
    } else if (p.kind === "portrait") {
      if (p.latch) {
        const [[x1, z1], [x2, z2]] = p.latch;
        const l = Math.hypot(x2 - x1, z2 - z1);
        const u = ((pos.x - x1) * (x2 - x1) + (pos.z - z1) * (z2 - z1)) / l;
        const off = Math.abs((pos.x - x1) * (z2 - z1) - (pos.z - z1) * (x2 - x1)) / l;
        if (u > 0 && u < l && off < 0.14 + r && pos.y - r < p.at[1] + 1.2) {
          const fresh = !(ctx.time - (st.latch ?? -9) < 0.6 && ctx.time >= st.latch!);
          st.latch = ctx.time;
          if (fresh) return "latched";
        }
      }
      if (struck(b, r, p.at, 0, p.facing, p.width / 2, dt) > TOUCH) {
        const since = ctx.time - (st.latch ?? -9);
        return p.path && since >= 0 && since < LATCH && Math.abs(pos.x - p.at[0]) < p.width * 0.11 ? "unmasked" : "snatched";
      }
    } else if (p.kind === "jack") {
      if (ctx.gravesShut || pos.y - r > p.at[1] + 1.2) continue;
      if (Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < p.size * 0.57 + r + 0.08) return sinceJack(p, ctx.time) < p.rise ? "jacked" : "chested";
    } else if (p.kind === "machine") {
      if (onGround && speed < p.maxSpeed && Math.abs(pos.y - r - p.at[1]) < 0.12 && Math.abs(pos.x - p.at[0]) < p.size[0] / 2 && Math.abs(pos.z - p.at[2]) < p.size[1] / 2) return "galvanised";
    } else if (p.kind === "acid") {
      if (pos.y - r < p.y + 0.12 && pos.x > p.rect[0] - 0.2 && pos.x < p.rect[2] + 0.2 && pos.z > p.rect[1] - 0.2 && pos.z < p.rect[3] + 0.2) return "dissolved";
    } else if (p.kind === "arc") {
      if (st.kicked || pos.y - r > p.a[1] + 1.4 || !arcing(p, ctx.time)) continue;
      const dx = p.b[0] - p.a[0];
      const dz = p.b[2] - p.a[2];
      const l = Math.hypot(dx, dz);
      const u = ((pos.x - p.a[0]) * dx + (pos.z - p.a[2]) * dz) / (l * l);
      const off = ((pos.x - p.a[0]) * dz - (pos.z - p.a[2]) * dx) / l;
      if (u < 0 || u > 1 || Math.abs(off) > 0.3) continue;
      // Back the way it came, and quicker than it likes.
      const s = Math.sign(-(v.x * dz - v.z * dx) || off || 1);
      const kick = Math.min(9, Math.max(4.5, speed * 0.8));
      const vx = (s * dz * kick) / l + (dx / l) * (u - 0.5) * 1.5;
      const vz = (-s * dx * kick) / l + (dz / l) * (u - 0.5) * 1.5;
      b.setLinvel({ x: vx, y: 0, z: vz }, true);
      b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
      st.kicked = 0.5;
      return "zapped";
    } else if (p.kind === "mirror") {
      if (pos.y - r > p.at[1] + 2) continue;
      const yaw = mirrorYaw(p, ctx.time);
      const nx = Math.sin(yaw);
      const nz = Math.cos(yaw);
      if (p.empty) {
        if (struck(b, r, p.at, nx, nz, p.width / 2, dt) > 0.6) return "glassed";
        continue;
      }
      const d = (pos.x - p.at[0]) * nx + (pos.z - p.at[2]) * nz;
      const into = -(v.x * nx + v.z * nz) * Math.sign(d);
      if (into <= 0.05 || Math.abs(d) - r > into * dt + 0.01 || Math.abs((pos.x - p.at[0]) * nz - (pos.z - p.at[2]) * nx) > p.width / 2) continue;
      const keep = 0.97;
      let vx = (v.x + 2 * into * nx * Math.sign(d)) * keep;
      let vz = (v.z + 2 * into * nz * Math.sign(d)) * keep;
      if (p.focus && p.strike && striking(p.strike, ctx.time) && d > 0) {
        const fx = p.focus[0] - pos.x;
        const fz = p.focus[1] - pos.z;
        const f = Math.hypot(fx, fz);
        vx = (fx / f) * speed * keep;
        vz = (fz / f) * speed * keep;
      }
      b.setLinvel({ x: vx, y: Math.min(v.y, 0), z: vz }, true);
      b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
      return "mirrored";
    } else if (p.kind === "pipes") {
      for (let i = 0; i < p.xs.length; i++)
        if (struck(b, r, [p.xs[i], p.y, p.z], 0, 1, p.half, dt) > 0) return striking(p.strike, ctx.time) && pipeOf(p, ctx.time) === i ? "piped" : "blasted";
    } else if (p.kind === "newel") {
      const h = pos.y - p.at[1];
      if (Math.hypot(pos.x - p.at[0], pos.z - p.at[2]) < 0.72 && h > p.mouth - 0.3 && h < p.mouth + 0.6 && v.x > 0) return "jawed";
    } else if (p.kind === "lids") {
      // Over the crack, with no lid under it.
      if (Math.abs(pos.x - p.x) < p.width / 2 && pos.z > p.z1 && pos.z < p.z2 && onGround) {
        if (lidOut(p, lidAt(p, pos.z), ctx.time) < 0.45) return "swallowed";
        // On a lid: that's no place to stop. It goes when the lid does.
        st.perched = true;
      }
    } else if (p.kind === "ferry") {
      const deck = p.dock[1] + 0.3;
      if (!ctx.gravesShut && speed < p.maxSpeed && ferryAt(p, ctx.time).k === 0 && pos.y - r < deck + 0.15 && Math.abs(pos.x - p.dock[0]) < p.size[0] / 2 && Math.abs(pos.z - p.dock[2]) < p.size[1] / 2) return Math.abs(pos.x - p.dock[0]) > p.steady ? "swept" : "ferried";
      const [x1, z1, x2, z2] = p.water;
      if (pos.y - r < p.dock[1] && pos.x > x1 && pos.x < x2 && pos.z > z1 && pos.z < z2) return "swept";
    } else if (p.kind === "dance") {
      if (Math.hypot(pos.x - hole.tee[0], pos.z - hole.tee[2]) < 0.3) st.banked = false;
      else if (st.pv) {
        const was = Math.hypot(st.pv.x, st.pv.z);
        if (was > 0.3 && speed > 0.1 && (st.pv.x * v.x + st.pv.z * v.z) / (was * speed) < 0.97) st.banked = true;
      }
      if (st.kicked || pos.y - r > p.at[1] + 0.9) continue;
      const still = striking(p.strike, ctx.time);
      for (let g = 0; g < p.rings.length; g++) {
        for (let i = 0; i < p.rings[g].n; i++) {
          const c = dancerAt(p, g, i, ctx.time);
          if (Math.hypot(pos.x - c.x, pos.z - c.z) > (g === p.bride && i === 0 ? BRIDE_REACH : DANCE_REACH)) continue;
          if (g === p.bride && i === 0) {
            if (ctx.gravesShut) continue;
            // (Anywhere but by the door she's already dancing, and one that's come off a wall isn't a proper
            // invitation: those get kicked like they do by the rest.)
            if (!st.banked && pos.z - p.at[2] > p.door) {
              if (onGround && speed < p.maxSpeed) return "waltzed";
              continue;
            }
          }
          if (still) continue;
          // Booted off the floor: along the way they're going, and out towards the wall.
          const vx = c.dx * 5 + Math.cos(c.a) * 6.5;
          const vz = c.dz * 5 + Math.sin(c.a) * 6.5;
          b.setLinvel({ x: vx, y: 2.8, z: vz }, true);
          b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
          st.kicked = 0.7;
          return "kicked";
        }
      }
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
  if (!geared) st.gear = undefined;
  return null;
}

const find = <K extends "slab" | "grave" | "knocker">(hole: HoleDef, kind: K) => hole.pieces.filter((p) => p.kind === kind);

/** Along a line of points at a steady pace. */
function along(pts: Vec3[]) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
  return (u: number): Vec3 => {
    const at = Math.max(0, Math.min(1, u)) * d[d.length - 1];
    let i = 1;
    while (i < pts.length - 1 && d[i] < at) i++;
    const k = (at - d[i - 1]) / (d[i] - d[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  };
}

/** The hound's way from where he picked the ball up to the tee, his mouth's height off the floor. */
export function houndWay(d: HoundPiece, from: Vec3, tee: Vec3) {
  const jaw = d.at[1] + 1.14;
  // His corners rounded off.
  let line: Vec2[] = [[from[0], from[2]], ...d.path, [tee[0], tee[2]]];
  for (let pass = 0; pass < 3; pass++)
    line = [line[0], ...line.slice(1).flatMap((b, i): Vec2[] => [0.25, 0.75].map((k) => [line[i][0] + (b[0] - line[i][0]) * k, line[i][1] + (b[1] - line[i][1]) * k])), line[line.length - 1]];
  return along(line.map(([x, z]): Vec3 => [x, jaw, z]));
}

/** Is the hound holding the ball (`t`: seconds since he went for it)? He draws it himself then, in his teeth. */
export const inJaws = (t: number) => t >= FETCH.bite && t < FETCH.snatch + FETCH.trot + FETCH.drop;

/** The waltz: once round the outside, in round the piano, and out to the north door. */
function waltzPath(p: DancePiece, from: Vec3, hand: number) {
  const g = p.rings[p.bride];
  const a0 = Math.atan2(from[2] - p.at[2], from[0] - p.at[0]);
  const r0 = Math.hypot(from[0] - p.at[0], from[2] - p.at[2]);
  // Round to the north (-z), the way she was going, by way of at least a turn and a half.
  let turn = ((-Math.PI / 2 - a0) * g.dir) % (Math.PI * 2);
  while (turn < Math.PI * 2.6) turn += Math.PI * 2;
  return (u: number): Vec3 => {
    const s = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
    const a = a0 + g.dir * turn * u;
    const r = r0 + (3.4 - r0) * s((u - 0.3) / 0.35) + (g.r - 3.4) * s((u - 0.72) / 0.28);
    return [p.at[0] + Math.cos(a) * r, hand + Math.abs(Math.sin(u * 28)) * 0.09, p.at[2] + Math.sin(a) * r];
  };
}

/** Where the ball goes once something has taken hold of it at `pos`. */
export function hauntScript(hole: HoleDef, e: HauntEvent, pos: { x: number; y: number; z: number }, r: number): HauntScript {
  const here: Vec3 = [pos.x, pos.y, pos.z];
  const cup: Vec3 = [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
  const tee: Vec3 = [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
  if (e === "dug") {
    const s = find(hole, "slab")[0] as SlabPiece;
    const bat = batSpot(s, hole.cup);
    const m = batter(s, hole.cup);
    // Face on to him, so the whole swing's in the picture.
    const view: Leg["view"] = { from: [m.x + Math.sin(m.yaw) * 4.1 - Math.cos(m.yaw) * 0.7, s.at[1] + 1.5, m.z + Math.cos(m.yaw) * 4.1 + Math.sin(m.yaw) * 0.7], look: [m.x + Math.sin(m.yaw) * 0.5, s.at[1] + 0.85, m.z + Math.cos(m.yaw) * 0.5] };
    // Up out of the grave, and down on to the shovel.
    const toss = (u: number): Vec3 => {
      const k = Math.min(1, u / 0.75);
      return [here[0] + (bat[0] - here[0]) * k, here[1] + (bat[1] - here[1]) * u + 6 * u * (1 - u), here[2] + (bat[2] - here[2]) * k];
    };
    return {
      legs: [
        { dur: DIG.lid, view, to: here, toast: "Who's that on my roof?", sound: "stone" },
        { dur: DIG.lift, view, to: bat, path: toss },
        { dur: DIG.flight, to: cup, arc: 4.2, toast: "Fore!", sound: "bat", shake: 0.3 },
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
    const grab: Leg = { dur: HANDS.grab, to: down, toast: e === "handed" ? "We've been expecting you..." : g.named ? "Gently! Show some respect!" : "Wrong grave!", sound: "thud" };
    const under: Leg = { dur: HANDS.under, to: up, sound: "soft" };
    if (e === "handed") return { legs: [grab, under, { dur: HANDS.toss, to: cup, arc: 2.6, sound: "whoosh" }], end: "cup" };
    return { legs: [grab, under, { dur: 0.4, to: [exit.out[0], exit.out[1] + r + 0.02, exit.out[2]], arc: 0.5, sound: "thud" }], end: exit.push ?? [0, 0] };
  }
  if (e === "dropped") return { legs: [{ dur: DROP, to: [here[0], here[1] - 3, here[2]], toast: "Trapdoor!", sound: "wood" }], end: "lost" };
  if (e === "fetched") {
    const d = hole.pieces.find((p) => p.kind === "hound") as HoundPiece;
    const way = houndWay(d, here, tee);
    return {
      legs: [
        { dur: FETCH.bite, to: here, toast: "Good boy!" },
        { dur: FETCH.snatch - FETCH.bite, to: way(0), sound: "soft" },
        { dur: FETCH.trot, to: way(1), path: way, toast: "Oh. No, no..." },
        { dur: FETCH.drop, to: tee, sound: "soft" },
        { dur: FETCH.off, to: tee },
      ],
      end: "tee",
    };
  }
  if (e === "served") {
    const view: Leg["view"] = { from: [cup[0] + 2.6, hole.cup[1] + 1.9, cup[2] + 3.2], look: [cup[0] - 0.3, hole.cup[1] + 0.9, cup[2] - 0.6] };
    const dish: Vec3 = [cup[0], hole.cup[1] + r, cup[2]];
    return {
      legs: [
        { dur: SERVE.catch, view, to: dish, toast: "Dinner is served!", sound: "metal" },
        { dur: SERVE.lid, view, to: dish },
        { dur: SERVE.plate, view, to: cup, sound: "metal" },
      ],
      end: "cup",
    };
  }
  if (e === "waltzed") {
    const p = hole.pieces.find((q) => q.kind === "dance") as DancePiece;
    const hand = p.at[1] + 1.05;
    const path = waltzPath(p, here, hand);
    const down: Vec3 = [hole.cup[0], hole.cup[1] + r + 0.02, hole.cup[2] + 1.1];
    // From up by the door, where you can see the whole floor.
    const view: Leg["view"] = { from: [p.at[0] + 1, p.at[1] + 6.2, p.at[2] + 10.6], look: [p.at[0], p.at[1] + 0.6, p.at[2] - 1.5] };
    return {
      legs: [
        { dur: WALTZ.lift, view, to: path(0), toast: "May I have this dance?", sound: "chime" },
        { dur: WALTZ.dance, view, to: path(1), path },
        { dur: WALTZ.set, to: down },
        { dur: 0.7, to: cup, sound: "soft" },
      ],
      end: "cup",
    };
  }
  if (e === "shelved") {
    const p = hole.pieces.find((q) => q.kind === "goldbook") as GoldbookPiece;
    const way = along(p.path.map(([x, y, z]): Vec3 => [x, y + r + 0.02, z]));
    const f = p.facing;
    const start = way(0);
    const end = way(1);
    // Round with the bookcase, half a turn about its middle, and down off the shelf.
    const spin = (u: number): Vec3 => {
      const a = Math.PI * u * u * (3 - 2 * u);
      return [p.at[0] - f * 0.3 + f * Math.cos(a) * 0.5, here[1] + (start[1] - here[1]) * u * u, p.at[2] + (here[2] - p.at[2]) * (1 - u) + Math.sin(a) * 0.35];
    };
    const view: Leg["view"] = { from: [p.at[0] + f * 4.2, p.at[1] + 2.2, p.at[2] + 2.9], look: [p.at[0], p.at[1] + 1.3, p.at[2]] };
    const over: Leg["view"] = p.view;
    return {
      legs: [
        { dur: SHELF.spin, view, to: spin(1), path: spin, toast: "Click...", sound: "stone", shake: 0.1 },
        { dur: 0.25, view: over, to: start },
        { dur: SHELF.run, view: over, to: end, path: way, sound: "whoosh" },
        { dur: SHELF.roll, to: cup, sound: "soft" },
      ],
      end: "cup",
    };
  }
  if (e === "unmasked" || e === "snatched") {
    const p = (hole.pieces.filter((q) => q.kind === "portrait") as PortraitPiece[]).reduce((a, q) => (Math.hypot(q.at[0] - pos.x, q.at[2] - pos.z) < Math.hypot(a.at[0] - pos.x, a.at[2] - pos.z) ? q : a));
    const view: Leg["view"] = { from: [p.at[0] + 1.7, p.at[1] + 2, p.at[2] + p.facing * 4], look: [p.at[0], p.at[1] + 1.5, p.at[2]] };
    if (e === "snatched") {
      const chute: Leg["view"] = { from: [tee[0] - 0.6, tee[1] + 2.4, tee[2] - 5.4], look: [tee[0], tee[1] + 1.3, tee[2] + 1] };
      const inside: Vec3 = [p.at[0], p.at[1] + 1.5, p.at[2] - p.facing * 0.5];
      return {
        legs: [
          { dur: FRAME.grab, view, to: inside, toast: "Hands off the paintings!", sound: "whoosh" },
          { dur: FRAME.chute, view, to: [inside[0], inside[1] - 2.8, inside[2]], toast: "Down the laundry chute", sound: "thud" },
          { dur: 0.05, view: chute, to: [tee[0], tee[1] + 2.6, tee[2]] },
          { dur: FRAME.drop, view: chute, to: tee, sound: "soft" },
          { dur: 0.35, view: chute, to: tee },
        ],
        end: "tee",
      };
    }
    const way = along(p.path!.map(([x, y, z]): Vec3 => [x, y + r + 0.02, z]));
    const a = way(0);
    const z = way(1);
    // From behind the wall: it's only there from the corridor.
    const over: Leg["view"] = { from: [z[0] + 4.2, p.at[1] + 5, a[2] - 0.3], look: [(a[0] + z[0]) / 2 + 0.9, p.at[1], z[2] + 1.2] };
    return {
      legs: [
        { dur: FRAME.open, view, to: a, toast: "Nobody was watching...", sound: "wood" },
        { dur: FRAME.slide, view: over, to: z, path: way, sound: "whoosh" },
        { dur: FRAME.roll, to: cup, sound: "soft" },
      ],
      end: "cup",
    };
  }
  if (e === "jacked" || e === "chested") {
    const p = hole.pieces.find((q) => q.kind === "jack") as JackPiece;
    if (e === "chested") {
      const chest: Vec3 = [p.chest[0], p.chest[1] + 0.7, p.chest[2]];
      return {
        legs: [
          { dur: JACK.bounce, to: chest, arc: 1.5, toast: "Missed him! Into the toy box", sound: "boing" },
          { dur: JACK.shut, to: chest, sound: "wood" },
          { dur: JACK.tip, to: [p.out[0], p.out[1] + r + 0.02, p.out[2]], arc: 1.3, sound: "soft" },
        ],
        end: [0.8, 0.3],
      };
    }
    const view: Leg["view"] = { from: [p.door[0] - 2.6, p.at[1] + 2.7, p.door[2] + 5], look: [p.door[0] + 0.2, p.at[1] + 1.4, p.door[2] - 0.8] };
    return {
      legs: [
        { dur: JACK.throw, to: p.chimney, arc: 3.2, toast: "Pop goes the weasel!", sound: "boing", shake: 0.12 },
        { dur: JACK.rattle, view, to: [p.door[0], p.door[1] + r + 0.05, p.door[2] - 0.6], sound: "wood" },
        { dur: JACK.roll, view, to: cup, sound: "chime" },
      ],
      end: "cup",
    };
  }
  if (e === "cradled") {
    const p = hole.pieces.find((q) => q.kind === "pendulum") as PendulumPiece;
    const lift = 0.14 + r;
    const a: Vec3 = [p.a[0], p.a[1] + lift, p.a[2]];
    const b: Vec3 = [p.b[0], p.b[1] + lift, p.b[2]];
    const view: Leg["view"] = { from: [p.a[0] + 8.6, p.a[1] + 2.6, (p.a[2] + p.b[2]) / 2 + 1.5], look: [p.a[0] - 1.2, p.a[1] + 0.9, (p.a[2] + p.b[2]) / 2] };
    return {
      legs: [
        { dur: CRADLE.land, view, to: a, toast: "Tick...", sound: "tick" },
        { dur: CRADLE.swing, view, to: b, path: (u) => swingPath(a, b, u), sound: "whoosh" },
        { dur: CRADLE.tip, to: cup, arc: 0.5, toast: "...tock!", sound: "tick" },
      ],
      end: "cup",
    };
  }
  if (e === "gargled" || e === "choked") {
    const p = hole.pieces.find((q) => q.kind === "gargoyle") as GargoylePiece;
    const mouth: Vec3 = [p.at[0], p.at[1] + 0.55, p.at[2]];
    const view: Leg["view"] = { from: [p.at[0] + 2.4, p.at[1] + 2.1, p.at[2] - 4.6], look: [p.at[0], p.at[1] + 0.6, p.at[2]] };
    if (e === "choked")
      return {
        legs: [
          { dur: GARGLE.gulp, view, to: mouth, toast: "Right on the nose!", sound: "stone", shake: 0.1 },
          { dur: 1.2, view, to: [mouth[0] - 1.6, mouth[1] - 9, mouth[2] - 0.4], arc: 1, sound: "whoosh" },
        ],
        end: "lost",
      };
    return {
      legs: [
        { dur: GARGLE.gulp, view, to: mouth, toast: "Glug glug glug...", sound: "soft" },
        { dur: GARGLE.spit, to: cup, arc: 3, toast: "Ptooey!", sound: "boing" },
      ],
      end: "cup",
    };
  }
  if (e === "galvanised") {
    const p = hole.pieces.find((q) => q.kind === "machine") as MachinePiece;
    const on: Vec3 = [p.at[0], p.at[1] + r, p.at[2]];
    const view: Leg["view"] = { from: [p.at[0] + 5.6, p.at[1] + 2.4, p.at[2] + 3], look: [p.at[0], p.at[1] + 0.9, p.at[2] - 1.4] };
    return {
      legs: [
        { dur: BOLT.charge, view, to: on, toast: "More power, Igor!", sound: "whirr" },
        { dur: BOLT.strike, view, to: [on[0], on[1] + 0.5, on[2]], sound: "zap", shake: 0.3 },
        { dur: BOLT.flight, to: cup, arc: 4.2, toast: "It's aliiive!", sound: "bang" },
      ],
      end: "cup",
    };
  }
  if (e === "dissolved") return { legs: [{ dur: 1, to: [here[0], here[1] - 0.7, here[2]], toast: "Fzzzz...", sound: "fizz" }], end: "lost" };
  if (e === "glassed") {
    const p = (hole.pieces.filter((q) => q.kind === "mirror" && q.empty) as MirrorPiece[]).reduce((a, q) => (Math.hypot(q.at[0] - pos.x, q.at[2] - pos.z) < Math.hypot(a.at[0] - pos.x, a.at[2] - pos.z) ? q : a));
    const n: Vec2 = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const inside: Vec3 = [here[0] - n[0] * 1.6, here[1], here[2] - n[1] * 1.6];
    const back: Vec3 = [tee[0], tee[1], tee[2] + 2];
    const view: Leg["view"] = { from: [tee[0] + 0.4, tee[1] + 2.2, tee[2] - 4.6], look: [tee[0], tee[1] + 0.5, tee[2] + 1] };
    return {
      legs: [
        { dur: GLASS.in, to: inside, toast: "Nobody in that one...", sound: "chime" },
        { dur: GLASS.lost, view, to: back, sound: "whoosh" },
        { dur: GLASS.out, view, to: tee, sound: "glass" },
      ],
      end: "tee",
    };
  }
  if (e === "piped" || e === "blasted") {
    const p = hole.pieces.find((q) => q.kind === "pipes") as PipesPiece;
    const x = p.xs.reduce((a, q) => (Math.abs(q - pos.x) < Math.abs(a - pos.x) ? q : a));
    const inside: Vec3 = [x, p.y + 0.5, p.z - 0.7];
    if (e === "blasted")
      return {
        legs: [
          { dur: 0.25, to: inside, sound: "soft" },
          { dur: 1.5, to: tee, arc: 2.6, toast: "Paaarp!", sound: "parp", shake: 0.15 },
        ],
        end: "tee",
      };
    const top: Vec3 = [x, p.y + 8.4, p.z - 0.7];
    const view: Leg["view"] = { from: [x + 2.4, p.y + 3.4, p.z + 8.6], look: [x, p.y + 4, p.z] };
    return {
      legs: [
        { dur: PIPE.suck, view, to: inside, toast: "It breathes in...", sound: "whoosh" },
        { dur: PIPE.up, view, to: top, sound: "organ" },
        { dur: PIPE.blow, to: cup, arc: 1.6, toast: "Bravo!", sound: "fanfarette" },
      ],
      end: "cup",
    };
  }
  if (e === "jawed") {
    const p = hole.pieces.find((q) => q.kind === "newel") as NewelPiece;
    const mouth: Vec3 = [p.at[0] + 0.05, p.at[1] + p.mouth, p.at[2]];
    const foot: Vec3 = [cup[0] + 0.2, hole.cup[1] + r + 0.02, cup[2] - 1.7];
    const view: Leg["view"] = { from: [p.at[0] + 0.4, p.at[1] + 1.7, p.at[2] + 3.9], look: [p.at[0], p.at[1] + p.mouth + 0.2, p.at[2]] };
    return {
      legs: [
        { dur: JAW.snap, view, to: mouth, toast: "Snap!", sound: "wood", shake: 0.1 },
        { dur: JAW.gulp, view, to: mouth, sound: "soft" },
        { dur: JAW.drop, to: foot, arc: 0.9, toast: "Down the hatch", sound: "boing" },
        { dur: 0.45, to: cup, sound: "soft" },
      ],
      end: "cup",
    };
  }
  if (e === "swallowed") return { legs: [{ dur: 0.75, to: [here[0], here[1] - 5, here[2] + 0.6], toast: "Nothing there!", sound: "whoosh" }], end: "lost" };
  if (e === "ferried") {
    const p = hole.pieces.find((q) => q.kind === "ferry") as FerryPiece;
    const off = here[0] - p.dock[0];
    const deck = p.dock[1] + 0.3 + r;
    const a: Vec3 = [p.dock[0] + off * 0.6, deck, p.dock[2] + 0.35];
    const b: Vec3 = [p.land[0] + off * 0.6, deck, p.land[2] + 0.35];
    const way = (u: number): Vec3 => {
      const k = u * u * (3 - 2 * u);
      return [a[0] + (b[0] - a[0]) * k, deck + Math.sin(u * 17) * 0.03 * Math.sin(u * Math.PI), a[2] + (b[2] - a[2]) * k];
    };
    const view: Leg["view"] = { from: [(a[0] + b[0]) / 2 + 3, p.dock[1] + 3.7, a[2] - 5.2], look: [(a[0] + b[0]) / 2 - 0.8, p.dock[1] + 0.8, b[2]] };
    const legs: Leg[] = [
      { dur: FERRY.settle, to: a, toast: "All aboard...", sound: "wood" },
      { dur: FERRY.cross, view, to: b, path: way, sound: "splash" },
    ];
    if (Math.abs(off) < p.middle) return { legs: [...legs, { dur: FERRY.tip, to: cup, arc: 1.1, toast: "That's the fare paid", sound: "chime" }], end: "cup" };
    // Off to one side it rolls out over that side of the bow.
    const s = Math.sign(off);
    const out: Vec3 = [p.land[0] + s * 1.5, hole.cup[1] + r + 0.02, p.land[2] + 2.3];
    return { legs: [...legs, { dur: FERRY.tip, to: out, arc: 0.7, toast: "She tips to one side...", sound: "wood" }], end: [s * 4.2, 0.6] };
  }
  if (e === "swept") {
    const p = hole.pieces.find((q) => q.kind === "ferry") as FerryPiece;
    const wet = p.dock[1] + r * 0.3;
    const start: Vec3 = [here[0], wet, here[2]];
    const mid = (p.water[1] + p.water[3]) / 2;
    const out: Vec3 = [p.ashore[0], p.ashore[1] + r + 0.02, p.ashore[2]];
    const last: Vec3 = [p.ashore[0] + 0.6, wet, p.water[1] + 0.9];
    const run = along([start, [here[0] + (last[0] - here[0]) * 0.25, wet, mid], [here[0] + (last[0] - here[0]) * 0.75, wet, mid - 0.6], last]);
    const way = (u: number): Vec3 => {
      const q = run(u);
      return [q[0], q[1] + Math.sin(u * 26) * 0.05, q[2] + Math.sin(u * 15) * 0.18];
    };
    return {
      legs: [
        { dur: 0.25, to: start, sound: "splash" },
        { dur: 0.6 + Math.abs(here[0] - last[0]) * 0.13, to: last, path: way, toast: "Swept downstream!", sound: "whoosh" },
        { dur: 0.6, to: out, arc: 0.8, sound: "splash" },
      ],
      end: [0.4, -0.8],
    };
  }
  const k = find(hole, "knocker")[0] as KnockerPiece | undefined;
  if (!k) return { legs: [], end: "tee" };
  const mouth = mouthOf(k);
  // From out on the steps, looking up at him (and along the porch, if that's where the tongue's going).
  const view: Leg["view"] = { from: [mouth[0] + 1.5, mouth[1] + 0.75, mouth[2] + 4.3], look: [mouth[0] + 0.7, mouth[1] + 0.35, mouth[2]] };
  if (e === "spat") {
    return {
      legs: [
        { dur: FACE.chew, view, to: mouth, toast: "Some of us are asleep!", sound: "metal" },
        { dur: FACE.spit, to: tee, arc: 3.4, sound: "boing" },
      ],
      end: "tee",
    };
  }
  const wake: Leg = { dur: FACE.wake, view, to: here, toast: e === "rung" ? "Ding dong!" : "Tink...", sound: "chime" };
  const lick: Leg = { dur: FACE.lick, view, to: here, sound: "whoosh" };
  const swallow: Leg = { dur: FACE.swallow, view, to: mouth };
  if (e === "grumbled") return { legs: [wake, lick, swallow, { dur: FACE.spit, to: tee, arc: 3.4, toast: "Ring it properly!", sound: "boing" }], end: "tee" };
  const inside: Vec3 = [mouth[0], mouth[1], mouth[2] - 1];
  return {
    legs: [wake, lick, swallow, { dur: FACE.gulp, view, to: inside, toast: "Gulp.", sound: "soft" }, { dur: FACE.cough, to: cup, arc: 0.9, toast: "Ptoo!", sound: "boing" }],
    end: "cup",
  };
}
