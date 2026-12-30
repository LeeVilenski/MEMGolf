// CPU shot planning: copy the physics world, try lots of putts in the copy, and
// keep the one that leaves the ball closest to the cup (by the walkable route).
import { chaserAt, noseBall, stepChaser, type ChaserState } from "../pub/chaser";
import { hauntScript, isCarried } from "../haunted/rules";
import { letOut } from "../west/rules";
import { isTheatreCarried, theatreScript } from "../theatre/rules";
import { islandScript, isIslandCarried } from "../island/rules";
import { hotelScript, isHotelCarried } from "../hotel/rules";
import { isSpaceCarried, spaceScript } from "../space/rules";
import type { World } from "@dimforge/rapier3d-compat";
import type { HoleDef } from "../holes/types";
import type { NavField } from "./navfield";
import type { KinematicTrack } from "../refs";

/** A moving obstacle, frozen at its clock reading when planning began. */
export interface KinSnap {
  handle: number;
  t0: number;
  track: KinematicTrack;
}
import {
  BALL_RADIUS,
  GRAVITY_SCALE,
  MAX_SHOT_SPEED,
  PHYSICS_STEP,
  POWER_CURVE,
  REST_SPEED,
  REST_TIME,
} from "../constants";
import { chuteAtPocket, chuteExit, onFlap } from "../pub/rules";
import { IMPOSSIBLE_SPEED, WALL_TOUCH, ballCollisions, cartLocal, cartRelease, cartSize, currentFlowing, fellOff, inCart, inCup, keepEntry, newRuleState,
  clearImpact, onCourseSurface, overCart, restingSpeed, stepBallRules, type RuleCtx } from "../ballRules";
import { BALL_GROUPS, obstacleAhead, obstacleNormal } from "../groups";
import type { RideCartPiece } from "../holes/types";
import { tubeExit } from "../pub/yard";

type RapierNS = { World: { restoreSnapshot(data: Uint8Array): World }; Ball: new (r: number) => unknown };
type Body = ReturnType<World["getRigidBody"]>;

export interface Candidate {
  dx: number;
  dz: number;
  power: number;
}

export interface Result extends Candidate {
  cost: number;
  outcome: "holed" | "oob" | "rest" | "timeout";
  end: [number, number, number];
}

export type Level = "easy" | "medium" | "hard";

/** How badly each level mis-hits: [aim σ (radians), power σ (fraction)]. */
export const NOISE: Record<Level, [number, number]> = {
  easy: [0.05, 0.1],
  medium: [0.037, 0.075],
  hard: [0.035, 0.07],
};

/**
 * How often each level spots that it could hole out from a long way off (the
 * secret ways round, the daring lines). Trying hundreds of putts finds nearly
 * all of them, which no person does; the rest of the time it plays up to the cup.
 */
export const SPOTS: Record<Level, number> = { easy: 0.1, medium: 0.2, hard: 0.3 };
/** Any nearer the cup than this (by the walkable route) and everyone goes for it. */
const LONG_WAY_OFF = 4;

const gauss = () => {
  // Box–Muller
  const u = Math.random() || 1e-9;
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/** Rough strokes still needed from `d` units away by the walkable route. */
function strokesLeft(d: number) {
  if (d < 0.5) return 1;
  if (d < 2) return 1.25 + (d - 0.5) * 0.12;
  return 1.45 + d / 9;
}

/** Angles further than this off both the way round and the cup look like a putt the wrong way (radians). */
const WRONG_WAY = Math.PI / 3;
/** Practice mis-hits for each putt on the shortlist. */
const SAMPLES = 12;
/** How much worse (in strokes) a putt the weaker CPUs will settle for. */
const LESSER = 0.4;
/** The longest shortlist (three daring, three safe). */
const SHORTLIST = 6;
/** About how many practice putts a whole plan takes (what a CPU would like time for). */
export const PLAN_SIMS = 215;

const MAX_SIM_TIME = 8;
/** (A long putt on a rolling deck, down a river, or with a dog after it.) */
const MAX_AFLOAT_TIME = 12;
/** (It takes a while to bounce down two flights of stairs, or all the way up the great hall.) */
const MAX_STAIRS_TIME = 17;

/** The upward kick a Spring gives (as springJump does). */
const SPRING_LIFT = 9.2 * Math.sqrt(GRAVITY_SCALE);

/** Extra things a practice putt needs to know about the world. */
export interface SimExtras {
  /** Other balls' body handles (for ball-on-ball knocks). */
  others: number[];
  /** Ball radius (Ballgrow). */
  radius: number;
  /** Physics clock when planning began (dust devils). */
  time0: number;
  /** Crates still on the course that this CPU has room to pick up. */
  crates: [number, number, number][];
  /** Cobwebs already burnt away this turn (indices into the hole's pieces). */
  burnt?: number[];
  /** Not the first putt: the mansion's open graves are filled in. */
  gravesShut?: boolean;
  /** A real player's plans: they don't get to know which shell it is. */
  blind?: boolean;
  /** It's charged with Lightning, or on fire. */
  charged?: boolean;
  fire?: boolean;
  /** ...or carrying a Bomb. */
  bomb?: boolean;
  /** The ball is a Ghost (slips through the cat flap). */
  ghost?: boolean;
  /** Testing aid: if given, the ball's path is written here (every 20 ms). */
  trace?: [number, number, number][];
  /** Testing aid: start the putt from here (the ball's centre) instead of where the ball lies. */
  from?: [number, number, number];
  /** Testing aid: if given, everything the rules did to the ball is written here, in order. */
  events?: string[];
  /** Testing aid: put the other balls here first (their centres), and leave where they end up here. */
  placed?: [number, number, number][];
  /** Testing aid: if given, everything solid the ball went right through is written here. */
  crossed?: Crossing[];
  /** Testing aid: the fastest the ball went (once the rules had had their say). */
  topSpeed?: number;
  /** Testing aid: use a Spring as the ball passes this z, going north. */
  jumpZ?: number;
  /** Where the dog on the loose is now (Pub 16). */
  dog?: ChaserState;
  /** The same, coming back west past this x (having been east of it). */
  jumpX?: number;
}

/** The ball went into one side of something solid and came out of the other: it should have bounced off. */
export interface Crossing {
  /** Where it went in, and where it was once clear. */
  at: [number, number, number];
  out: [number, number, number];
  /** Its speed going in. */
  speed: number;
  /** Is it a moving obstacle? */
  moving: boolean;
}

/** Clear by this much on the far side counts as through (the thinnest walls are 0.08); less is a corner clipped. */
const THROUGH = 0.075;

type V3 = { x: number; y: number; z: number };
type Quat = V3 & { w: number };
/** v turned by q (or back again). */
const turned = (v: V3, q: Quat, back = false): V3 => {
  const [x, y, z] = back ? [-q.x, -q.y, -q.z] : [q.x, q.y, q.z];
  const [a, b, c] = [2 * (y * v.z - z * v.y), 2 * (z * v.x - x * v.z), 2 * (x * v.y - y * v.x)];
  return { x: v.x + q.w * a + y * c - z * b, y: v.y + q.w * b + z * a - x * c, z: v.z + q.w * c + x * b - y * a };
};
/** Something that's moved a ball's spot further than this in one step hasn't swept there: it's a scorpion turning round, say. */
const FLIPPED = 0.3;
/** Where a body is, and which way round. */
interface Pose {
  p: V3;
  q: Quat;
}
const poseOf = (b: NonNullable<Body>): Pose => ({ p: { ...b.translation() }, q: { ...b.rotation() } });
/** A point as something at that pose sees it, and the other way about. */
const seenFrom = ({ p, q }: Pose, v: V3) => turned({ x: v.x - p.x, y: v.y - p.y, z: v.z - p.z }, q, true);
const placed = ({ p, q }: Pose, v: V3): V3 => {
  const t = turned(v, q);
  return { x: t.x + p.x, y: t.y + p.y, z: t.z + p.z };
};

/**
 * Watches the ball's centre step by step for anything solid it goes through.
 * A fast ball sinks into a wall for a step before it's pushed back out: that's
 * a bounce. Coming clear on the far side of the face it went in by isn't.
 *
 * Anything that moves is watched from where it's standing: a ball knocked along
 * in front of the edge of a swinging axe hasn't been through it, though the axe
 * ends the step where the ball began it.
 */
function crossingWatch(w: World, b: NonNullable<Body>, out: Crossing[]) {
  const movers: { body: NonNullable<Body>; was: Pose }[] = [];
  w.bodies.forEach((m) => void (m.isKinematic() && movers.push({ body: m, was: poseOf(m) })));
  /** What it's in: where it went in and that face's normal (as the thing itself sees them, if it moves). */
  let inside: { at: V3; n: V3; from: V3; speed: number; mover?: NonNullable<Body> } | null = null;
  type Solid = { isSensor(): boolean; parent(): { handle: number; isDynamic(): boolean; isKinematic(): boolean } | null };
  // (Not loose things, like skittles: they're there to be knocked flying.)
  const solid = (c: Solid) => !c.isSensor() && !c.parent()?.isDynamic();
  /** Whatever solid thing's on the way from a to p. (Anything a ball touches, except another ball.) */
  const between = (a: V3, p: V3, only: (c: Solid) => boolean) => {
    const d = { x: p.x - a.x, y: p.y - a.y, z: p.z - a.z };
    const l = Math.hypot(d.x, d.y, d.z);
    if (l < 1e-6) return null;
    const dir = { x: d.x / l, y: d.y / l, z: d.z / l };
    const hit = w.castRayAndGetNormal({ origin: a, dir } as never, l, true, undefined, BALL_GROUPS & ~(1 << 2), undefined, b, ((c: Solid) => solid(c) && only(c)) as never);
    if (!hit || hit.timeOfImpact <= 0) return null;
    const t = hit.timeOfImpact;
    return { share: t / l, at: { x: a.x + dir.x * t, y: a.y + dir.y * t, z: a.z + dir.z * t }, n: { ...hit.normal } };
  };
  const look = (was: V3) => {
    const p = b.translation();
    const l = Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z);
    // (Squeezed out at an impossible speed: the rules are about to put it back.)
    if (l < 1e-6 || l > IMPOSSIBLE_SPEED * PHYSICS_STEP) return;
    // (In something that's just turned round? The way in is still where it was.)
    const round = inside?.mover && movers.find((m) => m.body === inside?.mover);
    if (inside && round) {
      const now = poseOf(round.body);
      const [a, z] = [placed(round.was, inside.at), placed(now, inside.at)];
      if (Math.hypot(a.x - z.x, a.y - z.y, a.z - z.z) > FLIPPED) inside = { ...inside, at: seenFrom(now, a), n: turned(turned(inside.n, round.was.q), now.q, true) };
    }
    if (!inside) {
      const speed = l / PHYSICS_STEP;
      let first = between(was, p, (c) => !c.parent()?.isKinematic());
      if (first) inside = { at: first.at, n: first.n, from: first.at, speed };
      for (const m of movers) {
        const now = poseOf(m.body);
        const swept = placed(now, seenFrom(m.was, was));
        const flipped = Math.hypot(swept.x - was.x, swept.y - was.y, swept.z - was.z) > FLIPPED;
        const hit = between(flipped ? was : swept, p, (c) => c.parent()?.handle === m.body.handle);
        if (!hit || (first && first.share <= hit.share)) continue;
        first = hit;
        inside = { at: seenFrom(now, hit.at), n: turned(hit.n, now.q, true), from: hit.at, speed, mover: m.body };
      }
    }
    if (!inside) return;
    // Still in it?
    if (w.projectPoint(p, true, undefined, BALL_GROUPS & ~(1 << 2), undefined, b, solid as never)?.isInside) return;
    const { at, n, from, speed, mover } = inside;
    inside = null;
    const q = mover ? seenFrom(poseOf(mover), p) : p;
    if ((q.x - at.x) * n.x + (q.y - at.y) * n.y + (q.z - at.z) * n.z < -THROUGH) out.push({ at: [from.x, from.y, from.z], out: [p.x, p.y, p.z], speed, moving: !!mover });
  };
  /** `counts`: false to only note where everything's got to. */
  return (was: V3, counts: boolean) => {
    if (counts) look(was);
    for (const m of movers) m.was = poseOf(m.body);
  };
}

/** Run one putt in a fresh copy of the world. Uses the same ball rules as the game. */
export function simulate(
  rapier: RapierNS,
  snapshot: Uint8Array,
  handle: number,
  hole: HoleDef,
  c: Candidate,
  cupPull: number,
  kin: KinSnap[],
  lead: number,
  extras: SimExtras,
): { outcome: Result["outcome"]; end: [number, number, number]; crate: boolean; walls: number } {
  const count = { walls: 0 };
  return { ...play(rapier, snapshot, handle, hole, c, cupPull, kin, lead, extras, count), walls: count.walls };
}

function play(
  rapier: RapierNS,
  snapshot: Uint8Array,
  handle: number,
  hole: HoleDef,
  c: Candidate,
  cupPull: number,
  kin: KinSnap[],
  lead: number,
  extras: SimExtras,
  count: { walls: number },
): { outcome: Result["outcome"]; end: [number, number, number]; crate: boolean } {
  const w = rapier.World.restoreSnapshot(snapshot);
  try {
    w.timestep = PHYSICS_STEP;
    // Move the obstacles to where they'll be when the putt is actually struck.
    const kb = kin.map((k) => ({ k, body: w.getRigidBody(k.handle) })).filter((x) => !!x.body);
    const placeKin = (t: number, teleport: boolean) => {
      for (const { k, body } of kb) {
        const pose = k.track.pose(k.t0 + lead + t);
        if (pose.solid !== undefined) for (let i = 0; i < body.numColliders(); i++) body.collider(i).setEnabled(pose.solid);
        if (pose.p) {
          if (teleport) body.setTranslation(pose.p, false);
          else body.setNextKinematicTranslation(pose.p);
        }
        if (pose.q) {
          if (teleport) body.setRotation(pose.q, false);
          else body.setNextKinematicRotation(pose.q);
        }
      }
    };
    placeKin(0, true);
    // Ride-on carts: find each one's body (the moving obstacle that sits on its track).
    const carts: { piece: RideCartPiece; body: Body; entry?: { x: number; z: number } }[] = [];
    for (const p of hole.pieces) {
      if (p.kind !== "ridecart") continue;
      const hit = kb.find(({ k }) => {
        const q = k.track.pose(k.t0 + lead).p;
        if (!q) return false;
        const ax = p.to[0] - p.from[0];
        const az = p.to[2] - p.from[2];
        const t = Math.max(0, Math.min(1, ((q.x - p.from[0]) * ax + (q.z - p.from[2]) * az) / (ax * ax + az * az || 1)));
        return Math.hypot(q.x - p.from[0] - ax * t, q.z - p.from[2] - az * t) < 0.1 && Math.abs(q.y - p.from[1] - (p.to[1] - p.from[1]) * t) < 0.3;
      });
      if (hit) carts.push({ piece: p, body: hit.body! });
    }
    // The dog on the loose: this putt runs its own copy of him.
    const chaser = hole.pieces.find((p) => p.kind === "chaser");
    const dog = chaser?.kind === "chaser" ? structuredClone(extras.dog ?? chaserAt(chaser)) : undefined;
    // (Waiting for the moment to putt, he trots back to his spot.)
    if (dog && chaser?.kind === "chaser") for (let t = 0; t < lead; t += 1 / 30) stepChaser(chaser, dog, [], 1 / 30);
    let simT = 0;
    const b = w.getRigidBody(handle);
    if (!b) return { outcome: "timeout", end: [0, 0, 0], crate: false };
    b.setGravityScale(1, true);
    // (Asked about a size it isn't yet: scripts trying out a Ballgrow.)
    if (Math.abs(((b.collider(0) as { radius?: () => number }).radius?.() ?? extras.radius) - extras.radius) > 1e-4) (b.collider(0) as unknown as { setRadius(r: number): void }).setRadius(extras.radius);
    if (extras.from) b.setTranslation({ x: extras.from[0], y: extras.from[1], z: extras.from[2] }, true);
    extras.placed?.forEach((q, i) => {
      const o = w.getRigidBody(extras.others[i]);
      if (!o) return;
      o.setEnabled(true);
      o.setGravityScale(1, true);
      o.setTranslation({ x: q[0], y: q[1], z: q[2] }, true);
      o.setLinvel({ x: 0, y: 0, z: 0 }, true);
      o.setAngvel({ x: 0, y: 0, z: 0 }, true);
    });
    const others = extras.others.map((h) => w.getRigidBody(h)).filter((o): o is Body => !!o && o.isEnabled());
    const all = [{ body: b, radius: extras.radius }, ...others.map((o) => ({ body: o, radius: BALL_RADIUS }))];
    const speed0 = Math.pow(c.power, POWER_CURVE) * MAX_SHOT_SPEED;
    b.setLinvel({ x: c.dx * speed0, y: 0, z: c.dz * speed0 }, true);
    b.setAngvel({ x: (c.dz * speed0) / BALL_RADIUS, y: 0, z: (-c.dx * speed0) / BALL_RADIUS }, true);
    const st = newRuleState();
    const watch = extras.crossed ? crossingWatch(w, b, extras.crossed) : null;
    const onWall = (speed: number) => {
      if (speed >= WALL_TOUCH) count.walls++;
    };
    const nearObstacle = (p: { x: number; y: number; z: number }, r: number) => obstacleNormal(w as never, p, r, b);
    const ahead: RuleCtx["obstacleAhead"] = extras.ghost ? undefined : (p, dir, reach) => obstacleAhead(w as never, p, dir, reach, b);
    let rollTime = 0;
    let rest = 0;
    let crate = false;
    const burnt = new Set(extras.burnt ?? []);
    const steps = Math.round((hole.pieces.some((p) => p.kind === "stairs" || p.kind === "slide" || p.kind === "ferry" || p.kind === "mirror" || p.kind === "gear" || p.kind === "gargoyle" || p.kind === "armour" || p.kind === "dance" || p.kind === "pod" || p.kind === "tune" || p.kind === "well" || p.kind === "thunder" || p.kind === "chariots" || p.kind === "dancefloor" || p.kind === "flume" || p.kind === "massage" || p.kind === "missing" || p.kind === "outside" || p.kind === "helipad" || p.kind === "laundry") ? MAX_STAIRS_TIME : hole.pieces.some((p) => p.kind === "shipdeck" || p.kind === "river" || p.kind === "crater" || p.kind === "chaser" || p.kind === "chandelier" || p.kind === "till" || p.kind === "gravity" || p.kind === "leap" || p.kind === "rocket" || p.kind === "cloak" || p.kind === "abductor" || p.kind === "invaders" || p.kind === "core" || p.kind === "alarm" || p.kind === "traps" || p.kind === "farce" || p.kind === "trapeze" || (p.kind === "flap" && p.toss)) ? MAX_AFLOAT_TIME : MAX_SIM_TIME) / PHYSICS_STEP);
    for (let s = 0; s < steps; s++) {
      const pos = b.translation();
      rollTime += PHYSICS_STEP;

      if (inCup(hole, pos))
        return { outcome: "holed", end: [pos.x, pos.y, pos.z], crate };
      if (fellOff(hole, pos.x, pos.y, pos.z, BALL_RADIUS)) return { outcome: "oob", end: [pos.x, pos.y, pos.z], crate };
      if (!crate)
        for (const cr of extras.crates)
          if (Math.hypot(pos.x - cr[0], pos.z - cr[2]) < 0.42 && Math.abs(pos.y - cr[1]) < 0.6) crate = true;

      if (extras.jumpX !== undefined && b.linvel().x < -2 && pos.x < extras.jumpX && pos.x > extras.jumpX - 1) {
        extras.jumpX = undefined;
        extras.jumpZ = 1e6;
      }
      if (extras.jumpZ !== undefined && pos.z < extras.jumpZ) {
        extras.jumpZ = undefined;
        const q = b.linvel();
        b.setLinvel({ x: q.x, y: Math.max(q.y, 0) + SPRING_LIFT, z: q.z }, true);
        st.air = 2;
      }
      const nearBall = others.some((o) => {
        const q = o.translation();
        return Math.hypot(q.x - pos.x, q.y - pos.y, q.z - pos.z) < (extras.radius + BALL_RADIUS) * 1.8 + 0.05;
      });
      const ev = stepBallRules(
        b,
        st,
        { hole, radius: extras.radius, cupPull, riding: false, time: extras.time0 + lead + simT, nearObstacle, obstacleAhead: ahead, nearBall, burnt, burn: (i) => void burnt.add(i), ghost: extras.ghost, charged: extras.charged, fire: extras.fire, bomb: extras.bomb, gravesShut: extras.gravesShut, blind: extras.blind, onWall },
        PHYSICS_STEP,
      );
      if (extras.crossed) {
        const q = b.linvel();
        extras.topSpeed = Math.max(extras.topSpeed ?? 0, Math.hypot(q.x, q.y, q.z));
      }
      if (ev) extras.events?.push(ev);
      if (ev === "washed" || ev === "desert" || ev === "pocket" || ev === "binned" || ev === "shut") return { outcome: "oob", end: [pos.x, pos.y, pos.z], crate };
      // The giant gun always drops it in the cup.
      // Down a table's ball return: out of the far end.
      if (ev === "chute") {
        const ch = chuteAtPocket(hole, pos.x, pos.z);
        if (ch) {
          const e = chuteExit(ch);
          b.setTranslation(e.pos, true);
          b.setLinvel(e.vel, true);
          b.setAngvel({ x: e.vel.z / extras.radius, y: 0, z: -e.vel.x / extras.radius }, true);
          rollTime = 0.1;
          rest = 0;
        }
      }
      // Fired wide, or kicked too far: it comes down over there instead.
      const thrown = ev === "cannonWide" ? hole.pieces.find((p) => p.kind === "cannon") : ev === "kickOver" ? hole.pieces.find((p) => p.kind === "kickhorse") : undefined;
      const down = thrown?.kind === "cannon" ? thrown.wide : thrown?.kind === "kickhorse" ? thrown.over : undefined;
      if (down) {
        b.setTranslation({ x: down[0], y: down[1] + extras.radius + 0.02, z: down[2] }, true);
        b.setLinvel({ x: 0, y: -1, z: -0.8 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        clearImpact(st);
        rollTime = 0.1;
        rest = 0;
      }
      if (ev === "cannon" || ev === "keg" || ev === "kick" || ev === "jackpot") return { outcome: "holed", end: [hole.cup[0], hole.cup[1], hole.cup[2]], crate };
      // Carried off by something in the mansion, on the island, in the theatre, up at the station or at the hotel.
      if (isCarried(ev) || isIslandCarried(ev) || isTheatreCarried(ev) || isSpaceCarried(ev) || isHotelCarried(ev)) {
        const s = isCarried(ev) ? hauntScript(hole, ev, pos, extras.radius) : isIslandCarried(ev) ? islandScript(hole, ev, pos, extras.radius) : isTheatreCarried(ev) ? theatreScript(hole, ev, pos, extras.radius, { t: extras.time0 + lead + simT, v: Math.hypot(b.linvel().x, b.linvel().z) }) : isHotelCarried(ev) ? hotelScript(hole, ev, pos, extras.radius, { t: extras.time0 + lead + simT, v: [b.linvel().x, b.linvel().z] }) : spaceScript(hole, ev, pos, extras.radius, extras.time0 + lead + simT);
        if (s.end === "cup") return { outcome: "holed", end: [...hole.cup], crate };
        if (s.end === "lost") return { outcome: "oob", end: [pos.x, pos.y, pos.z], crate };
        if (s.end === "tee") return { outcome: "rest", end: [hole.tee[0], hole.tee[1] + extras.radius, hole.tee[2]], crate };
        // (As the real thing does.)
        st.space = undefined;
        st.hotel = undefined;
        const [x, y, z] = s.legs[s.legs.length - 1].to;
        b.setTranslation({ x, y, z }, true);
        b.setLinvel({ x: s.end[0], y: 0, z: s.end[1] }, true);
        b.setAngvel({ x: s.end[1] / extras.radius, y: 0, z: -s.end[0] / extras.radius }, true);
        simT += s.legs.reduce((a, l) => a + l.dur, 0);
        clearImpact(st);
        rollTime = 0.1;
        rest = 0;
      }
      // The yard of ale: straight to whichever end of it the ball comes out of.
      const tube = ev === "tube" && hole.pieces.find((p) => p.kind === "tube");
      if (tube && tube.kind === "tube") {
        const v = b.linvel();
        const o = tubeExit(tube, Math.hypot(v.x, v.z), extras.radius);
        b.setTranslation(o.pos, true);
        b.setLinvel(o.vel, true);
        b.setAngvel({ x: o.vel.z / extras.radius, y: 0, z: -o.vel.x / extras.radius }, true);
        clearImpact(st);
        rollTime = 0.1;
        rest = 0;
      }
      // A ride in a cart: out at the far end with the speed and line it went in with.
      for (const c of carts) {
        const cp = c.body.translation();
        const loc = cartLocal(c.piece, cp, pos);
        if (overCart(loc, cartSize(c.piece))) {
          const v = b.linvel();
          if (keepEntry(c.entry, v)) c.entry = { x: v.x, z: v.z };
        }
        if (inCart(loc, cartSize(c.piece))) {
          rollTime = 0.1;
          rest = 0;
          if (Math.hypot(cp.x - c.piece.to[0], cp.z - c.piece.to[2]) < 0.02) {
            const r = cartRelease(c.piece, c.entry, extras.radius);
            b.setTranslation(r.pos, true);
            b.setLinvel(r.vel, true);
            b.setAngvel({ x: r.vel.z / extras.radius, y: 0, z: -r.vel.x / extras.radius }, true);
            c.entry = undefined;
          }
        }
      }
      if (all.length > 1) ballCollisions(all, PHYSICS_STEP);
      const inWater = hole.pieces.some(
        (p) =>
          p.kind === "current" &&
          currentFlowing(p, extras.time0 + lead + simT) &&
          pos.x > Math.min(p.from[0], p.to[0]) &&
          pos.x < Math.max(p.from[0], p.to[0]) &&
          pos.z > Math.min(p.from[1], p.to[1]) &&
          pos.z < Math.max(p.from[1], p.to[1]) &&
          pos.y < p.y + extras.radius + 0.03,
      );
      if (inWater || ev === "tunnel" || ev === "cueWait" || ev === "lemons" || ev === "bell") {
        rollTime = 0.1;
        rest = 0;
      }
      const v = b.linvel();
      const speed = Math.hypot(v.x, v.y, v.z);
      if (restingSpeed(st, speed, REST_SPEED) && rollTime > 0.2) {
        rest += PHYSICS_STEP;
        const out = rest > REST_TIME ? letOut(hole, pos.x, pos.y, pos.z) : null;
        if (out) return { outcome: "rest", end: [out[0], out[1] + extras.radius, out[2]], crate };
        if (rest > REST_TIME) return { outcome: onCourseSurface(hole, pos, extras.radius) || onFlap(hole, pos, extras.radius, extras.time0 + lead + simT) ? "rest" : "oob", end: [pos.x, pos.y, pos.z], crate };
      } else rest = 0;

      simT += PHYSICS_STEP;
      if (extras.trace && s % 2 === 0) extras.trace.push([pos.x, pos.y, pos.z]);
      if (kb.length) placeKin(simT, false);
      if (dog && chaser?.kind === "chaser") {
        stepChaser(chaser, dog, [{ p: b.translation(), v: b.linvel() }], PHYSICS_STEP);
        if (noseBall(chaser, dog, b, st, extras.radius)) extras.events?.push("dog");
      }
      const was = watch && b.translation();
      w.step();
      // (Not the first step: in a fresh copy, looking for the moved obstacles only works after one.)
      if (was) watch(was, s > 0);
      if (extras.placed) extras.placed = others.map((o) => { const q = o.translation(); return [q.x, q.y, q.z]; });
    }
    const p = b.translation();
    return { outcome: "timeout", end: [p.x, p.y, p.z], crate };
  } finally {
    w.free();
  }
}

/**
 * Plans a CPU putt a few candidates at a time (so the game keeps animating
 * while it "thinks").
 */
export class ShotPlanner {
  private queue: Candidate[] = [];
  private results: Result[] = [];
  private refined = false;
  private robustStarted = false;
  private robust: { result: Result; samples: number[] }[] = [];
  private robustQueue: { of: { samples: number[] }; shot: Candidate }[] = [];
  private startCost: number;
  /** Which way (radians) a person might look at putting from here: along the way round, and at the cup. */
  private lines: number[] = [];
  /** Practice putts played so far. */
  played = 0;
  private snapshot: Uint8Array;
  /** Does it see the ways to hole out from a long way off? (See SPOTS.) */
  spots = true;

  constructor(
    private rapier: RapierNS,
    world: World,
    private handle: number,
    private hole: HoleDef,
    private nav: NavField,
    private from: [number, number, number],
    private maxPower: number,
    private cupPull: number,
    private level: Level,
    private kin: KinSnap[] = [],
    private lead = 0,
    private extras: SimExtras = { others: [], radius: BALL_RADIUS, time0: 0, crates: [] },
    /** How many times worse than usual it judges the power (when it's frozen). */
    private shaky = 1,
  ) {
    this.snapshot = world.takeSnapshot();
    this.startCost = nav.distAt(from[0], from[2]);
    if (!isFinite(this.startCost)) this.startCost = 30;

    const add = (dx: number, dz: number, power: number) => {
      const l = Math.hypot(dx, dz) || 1;
      this.queue.push({ dx: dx / l, dz: dz / l, power: Math.min(this.maxPower, power) });
    };
    // (In order of promise: there may not be time for them all.)
    // Along the walkable route...
    const ahead = nav.lookAhead(from[0], from[2], 14);
    if (ahead) this.lines.push(Math.atan2(ahead[0] - from[0], ahead[2] - from[2]));
    this.lines.push(Math.atan2(hole.cup[0] - from[0], hole.cup[2] - from[2]));
    if (ahead) for (let p = 0.14; p <= 1.001; p += 0.06) add(ahead[0] - from[0], ahead[2] - from[2], p);
    // ...straight at the cup (shortcuts!)...
    for (let p = 0.15; p <= 1.001; p += 0.12) add(hole.cup[0] - from[0], hole.cup[2] - from[2], p);
    // ...either side of the way round...
    for (const da of [-0.13, 0.13, -0.28, 0.28, -0.5, 0.5])
      for (const p of [0.9, 0.7, 0.5, 0.35]) add(Math.sin(this.lines[0] + da), Math.cos(this.lines[0] + da), p);
    // ...and a coarse sweep of everything else (bank shots), all the way round at each power in turn.
    for (const p of [0.9, 0.7, 0.5, 0.3]) for (let a = 0; a < 24; a++) add(Math.sin((a / 24) * Math.PI * 2), Math.cos((a / 24) * Math.PI * 2), p);
  }

  /** Expected strokes still to play after this putt (lower is better), and a little for how it looks. */
  private cost(c: Candidate, r: { outcome: Result["outcome"]; end: [number, number, number]; crate: boolean; walls: number }) {
    return this.finish(r.outcome, r.end, r.crate) + this.oddness(c, r.walls);
  }

  /**
   * How odd a putt looks, in strokes. Judged only on where the ball ends up, a
   * full-blooded one off the wall behind that rattles round to the green is as
   * good as a straight one: nobody would play it, unless it's much the best.
   */
  private oddness(c: Candidate, walls: number) {
    // One bank is a nice shot; more than that is a fluke.
    const bounces = walls <= 1 ? walls * 0.03 : Math.min(0.6, 0.03 + (walls - 1) * 0.12);
    const ang = Math.atan2(c.dx, c.dz);
    const off = Math.min(...this.lines.map((l) => Math.abs(Math.atan2(Math.sin(ang - l), Math.cos(ang - l)))));
    const wrongWay = off > WRONG_WAY ? 0.15 + (0.45 * (off - WRONG_WAY)) / (Math.PI - WRONG_WAY) : 0;
    // And no harder than it needs to be.
    return bounces + wrongWay + c.power * 0.05;
  }

  private finish(outcome: Result["outcome"], end: [number, number, number], crate = false) {
    // (Holing a long one it never saw coming is a bonus it can't plan on: as good as stone dead.)
    if (outcome === "holed") return this.blindToCup ? 1 : 0;
    // Grabbing a power-up on the way is worth a little.
    const bonus = crate && outcome !== "oob" ? -0.25 : 0;
    return this.baseCost(outcome, end) + bonus;
  }

  private baseCost(outcome: Result["outcome"], end: [number, number, number]) {
    // Penalty stroke + replay from where we were, plus a little extra dread of going off.
    const fromStart = 1.8 + strokesLeft(this.startCost);
    if (outcome === "oob") return fromStart;
    const d = this.nav.distAt(end[0], end[2]);
    if (!isFinite(d)) return fromStart;
    // Barely moved? That putt was wasted.
    const moved = Math.hypot(end[0] - this.from[0], end[2] - this.from[2]);
    // Still rolling when we stopped watching? It could finish anywhere: a ball known to stop near there is better.
    return strokesLeft(d) + (moved < 0.4 ? 0.6 : 0) + (outcome === "timeout" ? 0.4 : 0);
  }

  private get blindToCup() {
    return !this.spots && this.startCost > LONG_WAY_OFF;
  }

  /** The putts it knows about, best first. */
  private ranked() {
    const seen = this.blindToCup ? this.results.filter((r) => r.outcome !== "holed") : this.results;
    return (seen.length ? seen : this.results).slice().sort((a, b) => a.cost - b.cost);
  }

  /**
   * Work for up to `budgetMs`. Returns true when finished. Given `simsLeft`
   * (about how many more practice putts there's time for before the ball has to
   * be struck), it cuts corners to be done by then: the planned putt is only
   * any good at the moment it was planned for, on a hole where things move.
   */
  step(budgetMs: number, simsLeft = Infinity): boolean {
    const t0 = performance.now();
    const before = this.played;
    while (performance.now() - t0 < budgetMs) {
      const left = simsLeft - (this.played - before);
      // Out of time (having looked at something, at least).
      if (left <= 0 && this.results.length >= 8) return true;
      // Time to stop looking for new ideas, and check the ones we've got?
      if (left < SAMPLES * SHORTLIST && !this.robustStarted && this.results.length >= 12) {
        this.queue = [];
        this.refined = true;
        this.startRobust();
      }
      // Stage 3: replay the best few with this CPU's own mis-hits, to judge the risk.
      if (this.robustQueue.length) {
        const job = this.robustQueue.shift()!;
        job.of.samples.push(this.cost(job.shot, this.practise(job.shot)));
        continue;
      }
      const c = this.queue.shift();
      if (!c) {
        if (!this.refined) {
          this.refine();
          continue;
        }
        if (!this.robustStarted) {
          this.startRobust();
          continue;
        }
        return true;
      }
      const r = this.practise(c);
      this.results.push({ ...c, outcome: r.outcome, end: r.end, cost: this.cost(c, r) });
    }
    return false;
  }

  private practise(c: Candidate) {
    this.played++;
    return simulate(this.rapier, this.snapshot, this.handle, this.hole, c, this.cupPull, this.kin, this.lead, this.extras);
  }

  private refine() {
    this.refined = true;
    const top = this.ranked().slice(0, 3);
    for (const r of top) {
      const ang = Math.atan2(r.dx, r.dz);
      for (const da of [-0.09, -0.045, 0, 0.045, 0.09]) {
        for (const dp of [-0.04, 0, 0.04]) {
          if (da === 0 && dp === 0) continue;
          const p = Math.max(0.05, Math.min(this.maxPower, r.power + dp));
          this.queue.push({ dx: Math.sin(ang + da), dz: Math.cos(ang + da), power: p });
        }
      }
    }
  }

  private jitter(c: Candidate, k = 1): Candidate {
    const [sa, sp] = NOISE[this.level];
    const ang = Math.atan2(c.dx, c.dz) + gauss() * sa * k;
    const power = Math.max(0.05, Math.min(this.maxPower, c.power * (1 + gauss() * sp * this.shaky * k)));
    return { dx: Math.sin(ang), dz: Math.cos(ang), power };
  }

  private startRobust() {
    this.robustStarted = true;
    // Best few distinct shots by their perfect-execution result.
    const sorted = this.ranked();
    const picks: Result[] = [];
    const distinct = (r: Result) =>
      !picks.some((p) => Math.abs(Math.atan2(p.dx, p.dz) - Math.atan2(r.dx, r.dz)) < 0.03 && Math.abs(p.power - r.power) < 0.03);
    // The best few overall (often a daring shortcut)...
    for (const r of sorted) {
      if (picks.length >= 3) break;
      if (distinct(r)) picks.push(r);
    }
    // ...and the best few that simply leave the ball somewhere sensible.
    let safe = 0;
    for (const r of sorted) {
      if (safe >= 3) break;
      if (r.outcome !== "rest" || !distinct(r)) continue;
      picks.push(r);
      safe++;
    }
    for (const r of picks) {
      const entry = { result: r, samples: [r.cost] };
      this.robust.push(entry);
    }
    // (Each in turn, so that if time runs out they've all been tried as often.)
    for (let i = 0; i < SAMPLES; i++) for (const of of this.robust) this.robustQueue.push({ of, shot: this.jitter(of.result) });
  }

  /**
   * On a hole with a ride-on cart, or a gate that swings open and shut: nothing
   * gets us much closer from here, so it's better to wait for the cart to come
   * round (or the gate to open) than to nudge the ball along.
   */
  get worthWaiting() {
    if (!this.hole.pieces.some((p) => p.kind === "ridecart" || p.kind === "door")) return false;
    const best = this.best();
    return !best || best.cost > strokesLeft(this.startCost) - 0.5;
  }

  /** The best putt found so far, struck perfectly (for the shot audit). */
  best(): Result | null {
    return this.ranked()[0] ?? null;
  }

  debugSummary() {
    const best = this.robust
      .map((e) => ({
        a: +((Math.atan2(e.result.dx, e.result.dz) * 180) / Math.PI).toFixed(1),
        p: +e.result.power.toFixed(2),
        nominal: +e.result.cost.toFixed(2),
        out: e.result.outcome,
        exp: +(e.samples.reduce((x, y) => x + y, 0) / e.samples.length).toFixed(2),
      }))
      .sort((x, y) => x.exp - y.exp);
    return { start: +this.startCost.toFixed(1), options: best.slice(0, 3) };
  }

  get tried() {
    return this.results.length;
  }

  /**
   * Choose the shot for this difficulty: the best *expected* result once this
   * CPU's mis-hits are allowed for (so weaker CPUs play safe), then hit it
   * with their usual inaccuracy. Easy CPUs also sometimes pick a lesser option.
   */
  choose(level: Level): Result | null {
    const scored = this.robust.length
      ? this.robust.map((e) => ({ r: e.result, exp: e.samples.reduce((a, b) => a + b, 0) / e.samples.length }))
      : this.results.map((r) => ({ r, exp: r.cost }));
    if (!scored.length) return null;
    scored.sort((a, b) => a.exp - b.exp);
    // (A lesser option, not a daft one.)
    const pool = scored.slice(0, level === "hard" ? 1 : 2).filter((o) => o.exp < scored[0].exp + LESSER);
    const pick = pool[Math.floor(Math.random() * pool.length)].r;
    return { ...pick, ...this.jitter(pick) };
  }
}
