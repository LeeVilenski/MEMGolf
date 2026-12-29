// Keeping everybody's game the same online (see role.ts for who runs it).
//
// The device running the game sends two things, both stamped with its physics
// clock: a *patch* whenever the store changes (strokes, whose turn, toasts...),
// and a *frame* many times a second (where the balls are, the aim, anything
// that moves by itself). Everybody else plays them back a moment behind, in
// order and at the right time, so a toast comes up as the ball drops and not
// before. Their physics clock follows the sender's, which is what puts nearly
// everything that moves on the course in the same place for everyone.
//
// A *snapshot* is the whole game in one go: at the start, for somebody coming
// back, and when the host has to step in. Each time the host steps in the
// `epoch` goes up, and anything still on its way from before is ignored.
import type { RapierRigidBody } from "@react-three/rapier";
import { useGame } from "../store";
import { ballInCart, gameRefs, type BallRuntime } from "../refs";
import { BALL_RADIUS, PHYSICS_STEP } from "../constants";
import { courseOf, holesById } from "../holes/courses";
import { play as playHere, type Sfx } from "../sfx";
import { clearImpact } from "../ballRules";
import { clearTrails, packTrails, unpackTrails } from "../powerFx";
import { hauntScript } from "../haunted/rules";
import { hauntFx } from "../haunted/fx";
import { islandScript } from "../island/rules";
import { theatreFx } from "../theatre/fx";
import { theatreScript } from "../theatre/rules";
import { hotelFx, hotelLive } from "../hotel/fx";
import { hotelScript } from "../hotel/rules";
import { spaceFx, spaceLive } from "../space/fx";
import { spaceScript } from "../space/rules";
import { burst, splash, stuffOf } from "../bursts";
import { islandFx, islandLive } from "../island/fx";
import { cornerFx } from "../pub/corner/state";
import type { Vec3 } from "../holes/types";
import { driver, early, echoes, mirrors, role, watching } from "./role";

type State = ReturnType<typeof useGame.getState>;

/** What's shared. Everything else in the store (the camera's modes, open menus...) is each device's own. */
const SHARED = [
  "holeIndex", "players", "balls", "scores", "order", "current", "phase", "cupPull", "inventory", "effects",
  "crates", "usedThisTurn", "prevShot", "turnId", "toast", "fx", "lastHoled", "slowMo",
] as const;
type Shared = Partial<Pick<State, (typeof SHARED)[number]>>;

/** A ball on the course: player, x, y, z. */
type Pos = [number, number, number, number];
type Sounds = typeof echoes;
/** The current ball being carried by something, for the camera and the drawing. */
type Ride = { by: "cannon"; t: number } | { by: "haunt"; leg: number } | { by: "chute"; i: number; d: number } | { by: "tube" } | { by: "pour" };

export interface Patch {
  k: "s";
  e: number;
  t: number;
  s: Shared;
  /** A new hole, or this one again: with a flyover or not. */
  reset?: { flyover: boolean };
  pos?: Pos[];
  n?: Sounds;
}
export interface Frame {
  k: "f";
  e: number;
  t: number;
  b: Pos[];
  /** The aim (x, z) and the power dial. */
  a: [number, number, number];
  r?: Ride;
  m?: Record<string, unknown>;
  n?: Sounds;
}
export interface Snap {
  e: number;
  t: number;
  /** What's being played, in order (hole ids). */
  holes: string[];
  s: Shared;
  pos: Pos[];
  m: Record<string, unknown>;
  /** Fire and glue on the ground. */
  trails: ReturnType<typeof packTrails>;
  /** The start of the game. */
  fresh?: boolean;
}

/** Seconds everybody else is behind whoever's playing, to smooth over the network. */
const BEHIND = 0.12;
/** Physics steps between frames: while something's rolling, and while somebody's lining up. */
const EVERY = { rolling: 4, still: 8 };
/** The clock's put straight at once if it's this far out (seconds); otherwise it's eased. */
const LOST = 1;
/** A ball that moves farther than this between frames was put there, not rolled. */
const JUMP = 2;
const MAX_QUEUE = 1500;

/** Goes up each time the host steps in. */
let epoch = 0;
/** Applying what somebody else sent (so not to be sent on), or in the middle of stepping in. */
let applying = false;
let send: (m: Patch | Frame) => void = () => {};

let queue: { from: number; m: Patch | Frame }[] = [];
let last: Frame | null = null;
let newest = 0;
/** Sender's physics clock, less this device's real one. */
let offset: number | null = null;
let ticks = 0;
const sent = new Map<string, string>();
const poses = new Map<number, { x: number; y: number; z: number; vx: number; vy: number; vz: number }>();
/** The shot somebody else is lining up. */
export const remote = { x: 0, z: -1, power: 0, shot: 0 };

const now = () => performance.now() / 1000;
const round = (v: number) => Math.round(v * 1e4) / 1e4;

// Set pieces that just note when they last went off.
const plain = <T extends object>(key: string, o: T) => mirrors.set(key, { get: () => o, set: (v: never) => void Object.assign(o, v) });
plain("haunt", hauntFx);
plain("island", islandFx);
plain("islandLive", islandLive);
plain("theatre", theatreFx);
plain("space", spaceFx);
plain("spaceLive", spaceLive);
plain("hotel", hotelFx);
plain("hotelLive", hotelLive);
plain("corner", cornerFx);
mirrors.set("refs", {
  get: () => [gameRefs.cannonFired, gameRefs.kegBlown, gameRefs.horseKicked, [...gameRefs.websBurnt], gameRefs.horseSwished, gameRefs.gunLoaded],
  set: (([cannon, keg, horse, webs, swished, loaded]: [number, number, number, number[], number, number]) => {
    gameRefs.cannonFired = cannon;
    gameRefs.kegBlown = keg;
    gameRefs.horseKicked = horse;
    gameRefs.horseSwished = swished;
    gameRefs.gunLoaded = loaded;
    gameRefs.websBurnt.clear();
    webs.forEach((w) => gameRefs.websBurnt.add(w));
  }) as (v: never) => void,
});

function positions(): Pos[] {
  const out: Pos[] = [];
  for (const [p, rt] of gameRefs.balls) {
    if (!rt.body?.isEnabled()) continue;
    const t = rt.body.translation();
    if (t.y > -40) out.push([p, round(t.x), round(t.y), round(t.z)]);
  }
  return out;
}

function shared(s: State, was?: State): Shared | null {
  const out: Record<string, unknown> = {};
  let any = false;
  for (const k of SHARED) {
    if (was && s[k] === was[k]) continue;
    // (Records are each player's own business.)
    out[k] = k === "lastHoled" && s.lastHoled ? { ...s.lastHoled, news: undefined } : s[k];
    any = true;
  }
  return any ? (out as Shared) : null;
}

function mirrored(onlyNew: boolean) {
  const out: Record<string, unknown> = {};
  let any = false;
  for (const [key, m] of mirrors) {
    const v = m.get();
    const text = JSON.stringify(v);
    if (onlyNew && sent.get(key) === text) continue;
    sent.set(key, text);
    out[key] = v;
    any = true;
  }
  return any ? out : undefined;
}

const sounds = () => (echoes.length ? echoes.splice(0) : undefined);

// ------------------------------------------------------------------ running the game

/** Start passing on what happens here, when it's this device's turn to run the game. Returns how to stop. */
export function startSync(to: typeof send) {
  send = to;
  return useGame.subscribe((s, was) => {
    if (!role.on || applying || s.phase === "menu" || was.phase === "menu" || watching(was)) return;
    const reset = s.resetId !== was.resetId;
    const diff = shared(s, was);
    if (!diff && !reset) return;
    if (driver(s) !== role.me) letGo();
    if (reset) sent.clear();
    send({
      k: "s",
      e: epoch,
      t: gameRefs.physTime,
      s: diff ?? {},
      reset: reset ? { flyover: s.flyover } : undefined,
      pos: s.phase !== was.phase && !reset ? positions() : undefined,
      n: sounds(),
    });
  });
}

/** Handing the game on (or taking it over): forget what was being followed. */
function letGo() {
  queue = [];
  last = null;
  offset = null;
  poses.clear();
  sent.clear();
  remote.power = remote.shot = 0;
}

function rideOf(rt: BallRuntime | undefined): Ride | undefined {
  if (!rt) return;
  if (rt.cannon) return { by: "cannon", t: round(rt.cannon.t) };
  if (rt.haunt) return { by: "haunt", leg: rt.haunt.leg };
  if (rt.chute) return { by: "chute", i: useGame.getState().hole.pieces.indexOf(rt.chute.piece), d: round(rt.chute.d) };
  if (rt.tube) return { by: "tube" };
  if (rt.pour) return { by: "pour" };
}

/** Every physics step on the device running the game: send a frame when it's due. */
export function drive() {
  if (!role.on) return;
  const g = useGame.getState();
  if (g.phase === "menu") return;
  let moving = g.phase === "rolling" || g.phase === "effect";
  if (!moving) for (const [p, rt] of gameRefs.balls) if (rt.moving || ballInCart(p)) moving = true;
  if (++ticks < (moving ? EVERY.rolling : EVERY.still)) return;
  ticks = 0;
  const { x, z } = gameRefs.aimDir;
  send({
    k: "f",
    e: epoch,
    t: gameRefs.physTime,
    b: positions(),
    a: [round(x), round(z), round(g.power)],
    r: rideOf(gameRefs.balls.get(g.current)),
    m: mirrored(true),
    n: sounds(),
  });
}

// ------------------------------------------------------------------ watching

/** Something from the device running the game. */
export function receive(from: number, m: Patch | Frame) {
  if (m.e !== epoch || from === role.me) return;
  const lead = m.t - now();
  offset = offset === null || lead > offset || offset - lead > LOST ? lead : offset + (lead - offset) * 0.1;
  newest = m.t;
  queue.push({ from, m });
  // (A page in the background isn't playing anything back. Old frames are no loss; patches are.)
  if (queue.length > MAX_QUEUE) queue = queue.filter((q, i) => q.m.k === "s" || i > MAX_QUEUE / 2);
}

/** A sound that came with something to see: show it here too, at the ball. */
function seen(s: Sfx, k: number) {
  const at = gameRefs.ball?.translation();
  if (!at || at.y < -10) return;
  if (s === "splash") return splash(at);
  const stuff = k > 0.13 && stuffOf(s, useGame.getState().hole);
  if (stuff) burst(stuff, at, 3 + k * 12, Math.min(1.3, k));
}

/** Every physics step on a device that's watching: move the clock on and catch up with what's been sent. */
export function follow() {
  if (offset === null) {
    gameRefs.physTime += PHYSICS_STEP;
  } else {
    // Nothing coming through: slow to a stop, rather than run on without them.
    const want = Math.min(now() + offset - BEHIND, newest + 0.3);
    const out = want - gameRefs.physTime;
    if (Math.abs(out) > LOST) gameRefs.physTime = want;
    else gameRefs.physTime += PHYSICS_STEP * Math.max(0.1, Math.min(2, 1 + out * 3));
  }
  const t = gameRefs.physTime;
  while (queue.length && queue[0].m.t <= t) {
    const { from, m } = queue.shift()!;
    if (from !== driver(useGame.getState())) continue;
    if (t - m.t < 0.5) m.n?.forEach(([s, k, note]) => (playHere(s, k, note), seen(s, k ?? 1)));
    if (m.k === "f") {
      last = m;
      setMirrors(m.m);
    } else if (applyPatch(m)) return;
  }
  pose(t);

  const g = useGame.getState();
  if (last) {
    const k = 1 - Math.exp(-PHYSICS_STEP * 18);
    remote.x += (last.a[0] - remote.x) * k;
    remote.z += (last.a[1] - remote.z) * k;
    remote.power += (last.a[2] - remote.power) * k;
    if (g.phase === "aiming" && last.a[2] > 0.02) remote.shot = last.a[2];
  }
  const l = Math.hypot(remote.x, remote.z) || 1;
  gameRefs.aimDir = { x: remote.x / l, z: remote.z / l };
  gameRefs.aim = g.phase === "aiming" ? { ...gameRefs.aimDir, power: remote.power } : null;
  const dial = g.phase === "aiming" ? remote.power : 0;
  if (Math.abs(dial - g.power) > 0.004 || (!dial && g.power)) g.setPower(dial);
}

function setMirrors(m?: Record<string, unknown>) {
  for (const key in m) {
    const it = mirrors.get(key);
    if (it) it.set(m[key] as never);
    else early.set(key, m[key]);
  }
}

/** Where each ball is at time t, between the last frame and the next. */
function pose(t: number) {
  poses.clear();
  if (!last) return;
  let next: Frame | null = null;
  for (const { m } of queue) {
    if (m.k === "f") {
      next = m;
      break;
    }
    if (m.reset) break;
  }
  for (const [p, x, y, z] of last.b) {
    const to = next?.b.find((b) => b[0] === p);
    const span = next ? next.t - last.t : 0;
    if (!to || span <= 0 || Math.hypot(to[1] - x, to[2] - y, to[3] - z) > JUMP) {
      poses.set(p, { x, y, z, vx: 0, vy: 0, vz: 0 });
      continue;
    }
    const k = Math.min(1, Math.max(0, (t - last.t) / span));
    const [dx, dy, dz] = [to[1] - x, to[2] - y, to[3] - z];
    poses.set(p, { x: x + dx * k, y: y + dy * k, z: z + dz * k, vx: dx / span, vy: dy / span, vz: dz / span });
  }
}

function stopRiding(rt: BallRuntime) {
  rt.cannon = rt.pour = rt.chute = rt.tube = rt.haunt = undefined;
}

/** Put a ball where the device running the game says it is. */
export function mirrorBall(player: number, b: RapierRigidBody, rt: BallRuntime) {
  if (!last) return;
  const p = poses.get(player);
  if (!p) {
    if (b.isEnabled()) b.setEnabled(false);
    rt.moving = false;
    return stopRiding(rt);
  }
  if (!b.isEnabled()) b.setEnabled(true);
  b.setTranslation(p, true);
  b.setLinvel({ x: p.vx, y: p.vy, z: p.vz }, true);
  b.setAngvel({ x: p.vz / rt.radius, y: 0, z: -p.vx / rt.radius }, true);
  rt.moving = Math.hypot(p.vx, p.vy, p.vz) > 0.2;

  // What's carrying it: enough for the camera and the drawing to go by.
  const g = useGame.getState();
  const r = player === g.current ? last.r : undefined;
  if (r?.by === "haunt" && rt.haunt) rt.haunt.leg = r.leg;
  else if (r?.by === "chute" && rt.chute) rt.chute.d = r.d;
  else if (r?.by === "cannon" && rt.cannon) rt.cannon.t = r.t;
  else {
    stopRiding(rt);
    const at = { x: p.x, y: p.y, z: p.z };
    if (r?.by === "cannon") rt.cannon = { t: r.t, from: at, breech: at };
    if (r?.by === "tube") rt.tube = { s: 0, speed: 0, back: false };
    if (r?.by === "pour") rt.pour = { t: 0, from: at, to: at, vel: { x: 0, y: 0, z: 0 } };
    if (r?.by === "chute") {
      const piece = g.hole.pieces[r.i];
      if (piece?.kind === "chute") rt.chute = { d: r.d, piece };
    }
    if (r?.by === "haunt") {
      const island = g.hole.course === "island";
      const theatre = g.hole.course === "theatre";
      const space = g.hole.course === "space";
      const hotel = g.hole.course === "hotel";
      const [x, y, z] = theatre ? theatreFx.from : space ? spaceFx.from : hotel ? hotelFx.from : island ? islandFx.from : hauntFx.from;
      const script = theatre
        ? theatreFx.event && theatreScript(g.hole, theatreFx.event, { x, y, z }, rt.radius, { t: theatreFx.at, v: theatreFx.v })
        : space
        ? spaceFx.event && spaceScript(g.hole, spaceFx.event, { x, y, z }, rt.radius, spaceFx.at)
        : hotel
        ? hotelFx.event && hotelScript(g.hole, hotelFx.event, { x, y, z }, rt.radius, { t: hotelFx.at, v: hotelFx.v })
        : island
        ? islandFx.event && islandScript(g.hole, islandFx.event, { x, y, z }, rt.radius)
        : hauntFx.event && hauntScript(g.hole, hauntFx.event, { x, y, z }, rt.radius);
      if (script) rt.haunt = { script, leg: r.leg, t: 0, from: at };
    }
  }
}

/** Taking over the game: every ball exactly where it was left, and still. */
function place(pos: Pos[]) {
  for (const [p, rt] of gameRefs.balls) {
    stopRiding(rt);
    rt.moving = false;
    rt.restTimer = rt.rollTime = rt.air = 0;
    clearImpact(rt);
    const b = rt.body;
    if (!b) continue;
    const at = pos.find((q) => q[0] === p);
    b.setEnabled(!!at);
    if (!at) continue;
    b.setTranslation({ x: at[1], y: at[2], z: at[3] }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
}

// Things with an id show once for each: ones from elsewhere get ids of their own here.
let ids = 1e6;
function named(s: Shared): Shared {
  const out = { ...s };
  if (out.toast) out.toast = { ...out.toast, id: ++ids };
  if (out.fx) out.fx = { ...out.fx, id: ++ids };
  if (out.lastHoled) out.lastHoled = { ...out.lastHoled, id: ++ids };
  return out;
}

/** What's this device's own, put back for a new hole. */
const afresh = (g: State) => ({
  resetId: g.resetId + 1,
  power: 0,
  overview: false,
  showScorecard: false,
  replaying: false,
  replayId: 0,
  putBack: null as State["putBack"],
});

/** Returns whether the game's now this device's to run. */
function applyPatch(m: Patch) {
  const g = useGame.getState();
  const next: Partial<State> = named(m.s);
  if (next.holeIndex !== undefined) next.hole = g.course[next.holeIndex];
  if (m.reset) {
    Object.assign(next, afresh(g), { flyover: m.reset.flyover });
    clearTrails();
    last = null;
    poses.clear();
  }
  // They've started without us: no more flying about or watching replays.
  if (next.phase === "aiming" || next.phase === "rolling") Object.assign(next, { flyover: false, replaying: false });
  const mine = driver({ ...g, ...next }) === role.me;
  if (mine) {
    if (!m.reset && m.pos) place(m.pos);
    letGo();
    gameRefs.aim = gameRefs.aimLock = null;
    next.power = 0;
  }
  applying = true;
  useGame.setState(next);
  applying = false;
  return mine;
}

// ------------------------------------------------------------------ the whole game at once

export function snapshot(opts: { fresh?: boolean; moved?: boolean } = {}): Snap {
  const s = useGame.getState();
  return {
    e: epoch,
    t: gameRefs.physTime,
    holes: s.course.map((h) => h.id),
    s: shared(s)!,
    pos: opts.fresh || opts.moved ? [] : positions(),
    m: mirrored(false) ?? {},
    trails: packTrails(),
    fresh: opts.fresh,
  };
}

export function applySnapshot(m: Snap) {
  const g = useGame.getState();
  const course = holesById(m.holes);
  const next: Partial<State> = { ...named(m.s), courseId: courseOf(course), course, practice: false, twist: null, daily: null, round: null };
  next.hole = course[next.holeIndex ?? 0];
  Object.assign(next, afresh(g), { flyover: !!m.fresh && new URLSearchParams(window.location.search).get("flyover") !== "0" });
  // (Nothing old is announced again.)
  if (!m.fresh) Object.assign(next, { toast: null, fx: null, lastHoled: null });
  const n = next.players?.length ?? 0;
  next.putBack = Array.from({ length: n }, (_, p): Vec3 | null => {
    const at = m.pos.find((q) => q[0] === p);
    const b = next.balls?.[p];
    return at && b && !b.holed && !b.pickedUp && !b.lifted ? [at[1], at[2] - BALL_RADIUS - 0.02, at[3]] : null;
  });
  letGo();
  epoch = m.e;
  unpackTrails(m.trails);
  gameRefs.physTime = m.t;
  gameRefs.aim = gameRefs.aimLock = null;
  // Back in the middle of lining up a shot: start it again.
  if (driver({ ...g, ...next }) === role.me && (next.phase === "aiming" || next.phase === "swinging")) next.phase = "ready";
  applying = true;
  useGame.setState(next);
  applying = false;
  early.clear();
  setMirrors(m.m);
}

/** Is this device further on with its own turn than the snapshot (it lost touch, and played on)? */
export function aheadOf(m: Snap) {
  const theirs = m.s as State;
  return m.e === epoch && driver(theirs) === role.me && useGame.getState().turnId >= theirs.turnId && useGame.getState().phase !== "menu";
}

/** The host steps in, whoever's turn it is: do something to the game, and return how it is now for everybody. */
export function stepIn(change: () => void): Snap {
  const was = useGame.getState().resetId;
  epoch++;
  letGo();
  for (const rt of gameRefs.balls.values()) stopRiding(rt);
  applying = true;
  change();
  applying = false;
  return snapshot({ moved: useGame.getState().resetId !== was });
}

/** The host starts a game. */
export function beginSync(): Snap {
  epoch++;
  letGo();
  echoes.length = 0;
  return snapshot({ fresh: true });
}


/** What's arrived but hasn't been played back yet (for somebody being given a snapshot, which won't have it in). */
export const pending = () => queue.slice();
