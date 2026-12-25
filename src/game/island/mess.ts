// What a real ball sets off on holes 4 to 18 besides its own ride: noises,
// messages, and what happens to everybody else's ball.
import type { HoleDef, Vec3 } from "../holes/types";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { crossing } from "./clock";
import { ORBIT } from "./mountain";
import { floodable, tileAt } from "./temple";
import { islandFx, islandLive } from "./fx";
import { islandScript, type IslandEvent, type IslandKnock } from "./rules";

/** Something takes hold of another player's ball. */
function grab(hole: HoleDef, other: number, e: IslandEvent) {
  const g = useGame.getState();
  const o = gameRefs.balls.get(other);
  if (!o?.body?.isEnabled() || o.haunt || g.balls[other]?.holed || g.effects[other]?.shield) return false;
  const t = o.body.translation();
  o.haunt = { script: islandScript(hole, e, t, o.radius), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
  o.moving = true;
  o.restTimer = o.rollTime = 0;
  return true;
}

export function islandKnock(e: IslandKnock, hole: HoleDef, player: number, at: Vec3) {
  const g = useGame.getState();
  const toast = (s: string) => g.showToast(s, "event");
  const now = gameRefs.physTime;
  islandFx.knocks[e] = { t: now, at };
  const others = [...gameRefs.balls.entries()].flatMap(([i, o]) => (i !== player && o.body?.isEnabled() ? [{ i, p: o.body.translation() }] : []));
  if (e === "boarded_loose") {
    play("wood", 0.7);
    for (const p of hole.pieces) {
      if (p.kind !== "looseboard") continue;
      const ends = [p.from, p.to];
      const on = ends.findIndex((q) => Math.hypot(at[0] - q[0], at[2] - q[2]) < 0.8);
      if (on < 0) continue;
      const far = ends[1 - on];
      for (const o of others) if (Math.hypot(o.p.x - far[0], o.p.z - far[2]) < 0.9) grab(hole, o.i, "flipped");
    }
  } else if (e === "tolled") {
    toast("DING DING! Hold on tight");
    play("bell", 1, 330);
    addShake(0.12);
    for (const o of others) grab(hole, o.i, "slid");
  } else if (e === "shaken") {
    toast("Look out below!");
    play("wood", 0.9);
    play("rumble", 0.4);
    addShake(0.08);
  } else if (e === "bananaed") {
    play("monkey");
    const near = others.filter((o) => !g.balls[o.i]?.holed && o.p.y > -1).sort((a, b) => Math.hypot(a.p.x - at[0], a.p.z - at[2]) - Math.hypot(b.p.x - at[0], b.p.z - at[2]))[0];
    if (near) grab(hole, near.i, "pinched");
    else toast("Ook!");
  } else if (e === "rattled") {
    toast("Rattle! Careful...");
    play("wood", 0.5);
    play("rattle", 0.7);
  } else if (e === "woken") {
    islandLive.python = g.turnId + 1;
    toast("Now you've woken him!");
    play("wood", 0.9);
    play("hiss");
  } else if (e === "snaked") {
    toast("Boing! Mind the snake");
    play("boing", 0.6);
  } else if (e === "bucketed") {
    islandLive.croc = g.turnId + 1;
    toast("Dinner time! Here he comes");
    play("wood", 0.8);
    play("splash", 0.5);
  } else if (e === "plated") {
    const first = (g.balls[player]?.strokes ?? 0) <= 1;
    if (first) islandLive.doorTurn = g.turnId;
    toast(first ? "The door! Run!" : "Click. Uh oh...");
    play("stone", 1);
    play("rumble", 0.7);
    addShake(0.1);
    const p = hole.pieces.find((q) => q.kind === "boulder");
    if (p?.kind === "boulder")
      for (const o of others) if (o.p.x > p.hall[0] && o.p.x < p.hall[2] - 1.4 && o.p.z > p.hall[1] && o.p.z < p.hall[3]) grab(hole, o.i, "bouldered");
  } else if (e === "sluiced") {
    toast("The gate's open! Here comes the river");
    play("wood", 1);
    play("splash", 0.9);
    play("rumble", 0.5);
    for (const o of others) if (floodable(hole, o.p.x, o.p.z)) grab(hole, o.i, "flooded");
  } else if (e === "clunked") {
    play("stone", 0.8);
  } else if (e === "vaned") {
    toast("Squeak! The wind gets up");
    play("whoosh", 1);
    const p = hole.pieces.find((q) => q.kind === "tradewind");
    if (p?.kind === "tradewind") for (const o of others) if (p.ledges.some(([x1, z1, x2, z2]) => o.p.x > x1 && o.p.x < x2 && o.p.z > z1 && o.p.z < z2)) grab(hole, o.i, "gusted");
  } else if (e === "frayed") {
    toast("One rope gone! One to go");
    play("whoosh", 0.7);
  } else if (e === "singed") {
    toast("That's the other! Timber!");
    play("hiss", 0.7);
    play("whoosh", 0.9);
  } else if (e === "twanged") {
    toast("Twang!");
    play("twang");
    const p = hole.pieces.find((q) => q.kind === "logbridge");
    if (p?.kind === "logbridge") {
      const { from, to, width } = p.rope;
      for (const o of others) if (Math.abs(o.p.x - from[0]) < width / 2 + 0.2 && o.p.z < from[2] + 0.3 && o.p.z > to[2] - 0.3) grab(hole, o.i, "bucked");
    }
  } else if (e === "toppled") {
    toast("Down they go! After them!");
    play("stone", 1);
    play("rumble", 0.6);
    addShake(0.12);
  } else if (e === "spared") {
    islandLive.block = g.turnId + 1;
    toast("CRASH! Mind the path");
    play("stone", 1);
    play("rumble", 0.8);
    addShake(0.1);
  } else if (e === "stirred") {
    islandLive.stir = islandLive.stirTurn === g.turnId ? islandLive.stir + 1 : 1;
    islandLive.stirTurn = g.turnId;
    toast(ORBIT - islandLive.stir / 2 < 0.5 ? "She's about to go! Don't stop!" : "It's stirring! Keep going round");
    play("rumble", 0.3 + islandLive.stir * 0.2);
    addShake(0.03 + islandLive.stir * 0.03);
  } else if (e === "vented") {
    play("bang", 0.7);
    play("hiss", 0.8);
    addShake(0.12);
    const lead = others.filter((o) => !g.balls[o.i]?.holed && o.p.y > -1 && Math.hypot(o.p.x - hole.tee[0], o.p.z - hole.tee[2]) > 3).sort((a, b) => Math.hypot(a.p.x - hole.cup[0], a.p.z - hole.cup[2]) - Math.hypot(b.p.x - hole.cup[0], b.p.z - hole.cup[2]))[0];
    if (lead) grab(hole, lead.i, "bombed");
    else toast("Fire in the hole!");
  }
}

/** A real ball's been carried off: what that does to anybody else's. */
export function islandCarry(e: IslandEvent, hole: HoleDef, player: number, at: Vec3) {
  const near = (test: (x: number, z: number) => boolean, with_: IslandEvent) => {
    for (const [i, o] of gameRefs.balls) {
      const q = i !== player && o.body?.isEnabled() ? o.body.translation() : undefined;
      if (q && test(q.x, q.z)) grab(hole, i, with_);
    }
  };
  for (const p of hole.pieces) {
    if (p.kind === "tiles" && e === "tiled") {
      const i = tileAt(p, at[0], at[2]);
      if (!islandLive.fallen.includes(i)) islandLive.fallen = [...islandLive.fallen, i];
      // (Somebody was standing on that.)
      near((x, z) => tileAt(p, x, z) === i, "tiled");
    } else if (p.kind === "blowholes" && e === "blown") near((x, z) => p.at.some((q) => Math.hypot(x - q[0], z - q[2]) < 2.2), "puffed");
    else if (p.kind === "jellies" && (e === "jellied" || e === "sunk") && useGame.getState().effects[player]?.charged) {
      const [x1, z1, x2, z2] = p.pool;
      const edge = (x: number, z: number) => Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(z1 - z, 0, z - z2));
      near((x, z) => edge(x, z) > 0 && edge(x, z) < 3, "shocked");
    } else if (p.kind === "crater" && e === "erupted") addShake(0.3);
  }
}

/** A putt's been struck from `at`: at the diggings it leaves a hole behind it. */
export function islandPutt(hole: HoleDef, at: Vec3) {
  const p = hole.pieces.find((q) => q.kind === "treasure");
  if (p?.kind !== "treasure") return;
  const [x1, z1, x2, z2] = p.field;
  const [x, , z] = at;
  if (x < x1 || x > x2 || z < z1 || z > z2 || Math.hypot(x - hole.tee[0], z - hole.tee[2]) < 1.5) return;
  const [cx, cz] = crossing(p, islandLive.spot);
  if (Math.hypot(x - cx, z - cz) < p.radius + 0.3) return;
  islandLive.digs = [...islandLive.digs.slice(-11), { x, z, t: gameRefs.physTime }];
}
