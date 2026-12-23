// What a real ball sets off on holes 4 to 9 besides its own ride: noises,
// messages, and what happens to everybody else's ball.
import type { HoleDef, Vec3 } from "../holes/types";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { crossing } from "./clock";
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
    play("thud", 0.9);
    addShake(0.08);
  } else if (e === "bananaed") {
    play("thud", 0.7);
    const near = others.filter((o) => !g.balls[o.i]?.holed && o.p.y > -1).sort((a, b) => Math.hypot(a.p.x - at[0], a.p.z - at[2]) - Math.hypot(b.p.x - at[0], b.p.z - at[2]))[0];
    if (near) grab(hole, near.i, "pinched");
    else toast("Ook!");
  } else if (e === "rattled") {
    toast("Rattle! Careful...");
    play("wood", 0.8);
  } else if (e === "woken") {
    islandLive.python = g.turnId + 1;
    toast("Now you've woken him!");
    play("wood", 0.9);
    play("whoosh", 0.6);
  } else if (e === "snaked") {
    toast("Boing! Mind the snake");
    play("boing", 0.6);
  } else if (e === "bucketed") {
    islandLive.croc = g.turnId + 1;
    toast("Dinner time! Here he comes");
    play("wood", 0.8);
    play("splash", 0.5);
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
