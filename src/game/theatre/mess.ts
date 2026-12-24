// What a real ball sets off in the theatre besides its own ride: noises, messages,
// and what happens to everybody else's ball.
import type { HoleDef, Vec3 } from "../holes/types";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { theatreFx } from "./fx";
import { inShadow, type ActKnock } from "./acts";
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
  } else if (e === "clipped") {
    toast("Mind your ball! Wait till it's down");
    play("wood", 0.7);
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
      shove(o, (d < 0.05 ? 1 : dx) * k, 1.5, dz * k);
    }
  } else if (e === "seated") {
    play("soft", 0.8);
  } else if (e === "swatted") {
    toast("Swatted by the opera glasses!");
    play("knock", 0.8);
  } else if (e === "parped") {
    toast("Blown aside!");
    play("parp", 0.7);
  } else if (e === "feet") {
    toast("Kicked by the feet half!");
    play("wood", 0.8);
  } else cue(e, hole, player, toast);
}

/** Set something in motion, and wake it up. */
function shove(o: ReturnType<typeof others>[number][1], x: number, y: number, z: number) {
  o.body!.setLinvel({ x, y, z }, true);
  o.moving = true;
  o.restTimer = o.rollTime = 0;
}
function carry(o: ReturnType<typeof others>[number][1], script: NonNullable<typeof o.haunt>["script"]) {
  const t = o.body!.translation();
  o.haunt = { script, leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
  o.moving = true;
  o.restTimer = o.rollTime = 0;
}

/** The bells, cymbals, cranks and wands: each sets the house on everybody else's ball. */
function cue(e: ActKnock, hole: HoleDef, player: number, toast: (s: string) => void) {
  const them = others(player);
  if (e === "encore") {
    toast("ENCORE! Everybody up!");
    play("bell", 0.9, 1320);
    play("gasp", 1);
    // The seats going up knock away any ball that's lying against them.
    const p = findPiece(hole, "rows")!;
    for (const [, o] of them) {
      const t = o.body!.translation();
      const row = p.rows.find((q) => Math.abs(t.z - q.z) < 1.3 && t.x > q.x1 && t.x < q.x2);
      if (row) shove(o, 0, 0.6, Math.sign(t.z - row.z || 1) * 4.5);
    }
  } else if (e === "pelted") {
    toast("Ding! Tomatoes, from the box opposite!");
    play("bell", 0.9, 990);
    them.forEach(([i, o]) => {
      play("splash", 0.6);
      const a = i * 2.4 + gameRefs.physTime;
      shove(o, Math.cos(a) * 4, 0.8, Math.sin(a) * 4);
    });
  } else if (e === "cymbals") {
    toast("CRASH! Everybody jump!");
    play("glass", 1);
    play("bang", 0.7);
    addShake(0.12);
    them.forEach(([i, o]) => shove(o, Math.cos(i * 2.4) * 1.6, 5.5, Math.sin(i * 2.4) * 1.6));
  } else if (e === "booted") {
    toast("\u201cHE'S BEHIND YOU!\u201d");
    play("gasp", 1);
    const p = findPiece(hole, "baron")!;
    const g = p.glade;
    for (const [, o] of them) {
      const t = o.body!.translation();
      // (In the shade, you're safe from this too.)
      if (t.x > g.x1 && t.x < g.x2 && t.z > g.z1 && t.z < g.z2 && !inShadow(p, t.x, t.z, o.radius)) carry(o, theatreScript(hole, "spotted", t, o.radius, { t: gameRefs.physTime, v: 0 }));
    }
  } else if (e === "gale") {
    toast("It's blowing a gale!");
    play("whoosh", 1);
    them.forEach(([, o]) => {
      // Back the way they came: down the clifftop, or along the quay.
      const z = o.body!.translation().z;
      shove(o, z < hole.cup[2] + 4 ? 5.5 : z > hole.tee[2] - 3 ? -5.5 : 0, 0.5, z >= hole.cup[2] + 4 && z <= hole.tee[2] - 3 ? 5 : 0);
    });
  } else if (e === "wand") {
    play("chime", 1);
    const p = hole.pieces.find((q) => q.kind === "prompt");
    // Whoever's nearest the cup vanishes, and turns up at the wrong end of the stage.
    const far = (o: (typeof them)[number][1]) => Math.hypot(o.body!.translation().x - hole.cup[0], o.body!.translation().z - hole.cup[2]);
    const [best] = them.filter(([, o]) => o.body!.translation().z < hole.tee[2] - 5).sort((a, b) => far(a[1]) - far(b[1]));
    if (!best || p?.kind !== "prompt" || !p.to) return toast("Abracadabra! (Nothing happened)");
    toast("Now you see it...");
    const t = best[1].body!.translation();
    const [x, y, z] = p.to;
    carry(best[1], { legs: [{ dur: 0.4, to: [t.x, t.y + 0.6, t.z], size: 0.05 }, { dur: 0.5, to: [x, y + 0.6, z], size: 0.05 }, { dur: 0.4, to: [x, y + best[1].radius, z], size: 1, sound: "pickup", toast: "...now it's over there!" }], end: [0.4, 0] });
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
    o.haunt = { script: theatreScript(hole, "spilled", t, o.radius, { t: gameRefs.physTime, v: 0 }), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
    o.moving = true;
    o.restTimer = o.rollTime = 0;
  }
}
