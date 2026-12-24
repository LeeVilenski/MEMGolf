// What a real ball sets off in the theatre besides its own ride: noises, messages,
// and what happens to everybody else's ball.
import type { HoleDef, Vec3 } from "../holes/types";
import type { CarpetPiece } from "../holes/theatreTypes";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { carpetAt, rollRadius } from "./clock";
import { theatreFx } from "./fx";
import { atDrawer, findPiece, theatreScript, type TheatreKnock } from "./rules";

const others = (player: number) => {
  const g = useGame.getState();
  return [...gameRefs.balls.entries()].filter(([i, o]) => i !== player && o.body?.isEnabled() && !o.haunt && !g.balls[i]?.holed && !g.effects[i]?.shield);
};

export function theatreKnock(e: TheatreKnock, hole: HoleDef, player: number, at: Vec3) {
  const g = useGame.getState();
  const toast = (s: string) => g.showToast(s, "event");
  theatreFx.knocks[e] = { t: gameRefs.physTime, at };
  if (e === "bundled") {
    toast("Bundled off the carpet!");
    play("soft", 1);
    play("thud", 0.6);
  } else if (e === "stepped") {
    play("stone", 0.7);
  } else if (e === "flashed") {
    play("bang", 0.4);
    play("glass", 0.5);
    addShake(0.05);
    if (g.players.length > 1) theatreFx.dazzled = g.turnId + 1;
    toast(g.players.length > 1 ? "FLASH! That'll dazzle whoever's next" : "FLASH! Smile!");
  } else if (e === "rang") {
    toast("Ding! No sale");
    play("bell", 0.7, 880);
  } else if (e === "cranked") {
    toast("Look out below!");
    play("whirr", 0.9);
    play("glass", 0.8);
    addShake(0.12);
    const p = findPiece(hole, "chandelier");
    if (!p) return;
    for (const [, o] of others(player)) {
      const t = o.body!.translation();
      const [dx, dz] = [t.x - p.at[0], t.z - p.at[2]];
      const d = Math.hypot(dx, dz);
      if (d > p.radius + 0.7 || Math.abs(t.y - p.at[1]) > 1) continue;
      const k = 7 / Math.max(d, 0.2);
      o.body!.setLinvel({ x: (d < 0.05 ? 1 : dx) * k, y: 1.5, z: dz * k }, true);
      o.moving = true;
      o.restTimer = o.rollTime = 0;
    }
  }
}

/** The drawer's going now: any ball in front of it goes over the counter. (The one that rang it, if it's still rolling, is seen to by the ball rules.) */
export function openDrawer(hole: HoleDef) {
  const p = findPiece(hole, "till");
  if (!p) return;
  play("bang", 0.4);
  play("bell", 1);
  for (const [, o] of others(-1)) {
    if (o.moving && o.house?.rung !== undefined) continue;
    const t = o.body!.translation();
    if (!atDrawer(p, t, o.radius)) continue;
    o.haunt = { script: theatreScript(hole, "spilled", t, o.radius), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
    o.moving = true;
    o.restTimer = o.rollTime = 0;
  }
}

/** A ball lying still where the carpet runs is rolled over like any other. (Once a physics step.) */
export function bundleAsleep(p: CarpetPiece) {
  const c = carpetAt(p, gameRefs.physTime);
  if (c.phase !== "unroll" && c.phase !== "roll") return;
  for (const [, o] of others(-1)) {
    if (o.moving) continue;
    const t = o.body!.translation();
    if (Math.abs(t.x - p.x) > p.width / 2 || Math.abs(t.z - c.at) > rollRadius(c) + o.radius || t.y > p.high + 0.5) continue;
    o.body!.setLinvel({ x: (t.x >= p.x ? 1 : -1) * 3.4, y: 1.4, z: -1 }, true);
    o.moving = true;
    o.restTimer = o.rollTime = 0;
    play("soft", 0.8);
  }
}
