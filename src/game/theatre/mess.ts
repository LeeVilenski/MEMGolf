// What a real ball sets off in the theatre besides its own ride: noises, messages,
// and what happens to everybody else's ball.
import type { HoleDef, Vec3 } from "../holes/types";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { theatreFx } from "./fx";
import { inShadow, type ActKnock } from "./acts";
import { chariotAt } from "./clock";
import { LATE_KNOCKS, lampAt, type LateKnock } from "./late";
import { atDrawer, findPiece, theatreScript, type TheatreEvent, type TheatreKnock } from "./rules";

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
  } else if (LATE_KNOCKS.includes(e as LateKnock)) lateKnock(e as LateKnock, hole, player, at, toast);
  else cue(e as ActKnock, hole, player, toast);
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

/** Backstage, act two and the finale. */
function lateKnock(e: LateKnock, hole: HoleDef, player: number, at: Vec3, toast: (s: string) => void) {
  const g = useGame.getState();
  const them = others(player);
  const spread = (i: number, k: number, up: number, o: (typeof them)[number][1]) => shove(o, Math.cos(i * 2.4 + 0.7) * k, up, Math.sin(i * 2.4 + 0.7) * k);
  switch (e) {
    case "bonked":
      toast("Bonk! It has to be sitting still");
      play("wood", 1);
      break;
    case "hooved":
      toast("Kicked back by the horses!");
      play("knock", 0.8);
      break;
    case "footed":
      play("soft", 0.8);
      break;
    case "rammed":
      toast("Ran into a cannonball!");
      play("bang", 0.4);
      addShake(0.08);
      break;
    case "lamp": {
      // (A new round of them, if the last lot's been left.)
      const p = findPiece(hole, "finale")!;
      const i = Array.from({ length: p.lights.count }, (_, k) => k).reduce((a, k) => (Math.abs(lampAt(p.lights, k) - at[0]) < Math.abs(lampAt(p.lights, a) - at[0]) ? k : a), 0);
      if (i === 0) theatreFx.lamps = 0;
      theatreFx.lamps |= 1 << i;
      theatreFx.lampsAt = gameRefs.physTime;
      play("fizz", 0.5);
      play("chime", 0.5, 523 * 2 ** (i / 12));
      break;
    }
    case "asleep":
      toast("Zzz... She won't wake till all twelve are lit");
      play("parp", 0.4);
      break;
    case "locked":
      toast("Click! He's locked a pair of doors");
      play("wood", 0.8);
      play("tick", 1);
      break;
    case "pinned":
      toast("Pins everywhere! Ow! Ow! Ow!");
      play("glass", 0.6);
      them.forEach(([i, o]) => {
        spread(i, 2.2, 3.4, o);
        // (And one that's still blown up goes bang.)
        if (!g.effects[i]?.big) return;
        play("bang", 0.6);
        useGame.setState((s) => ({ effects: s.effects.map((f, k) => (k === i ? { ...f, big: false } : f)) }));
      });
      break;
    case "spilt":
      toast("Splosh! Sticky red paint across the way");
      play("splash", 0.9);
      break;
    case "levered": {
      toast("All four traps at once!");
      play("bang", 0.8);
      addShake(0.14);
      const p = findPiece(hole, "traps")!;
      for (const [, o] of them) {
        const t = o.body!.translation();
        if (!p.at.some(([x, , z]) => Math.abs(t.x - x) < p.half[0] + 0.2 && Math.abs(t.z - z) < p.half[1] + 0.2)) continue;
        carry(o, { legs: [{ dur: 0.35, to: [t.x, t.y + 2.4, t.z], sound: "wood", toast: "Bonk!" }, { dur: 1, to: [hole.tee[0], hole.tee[1] + o.radius, hole.tee[2]], arc: 1 }], end: "tee" });
      }
      break;
    }
    case "whipped": {
      toast("Crack! Double speed on the treadmills");
      play("bang", 0.4);
      play("whirr", 1);
      const q = findPiece(hole, "chariots")!;
      const z = chariotAt(q, gameRefs.physTime).z;
      for (const [, o] of them) {
        const t = o.body!.translation();
        if (t.x > q.belt.x1 && t.x < q.belt.x2 && t.z > Math.min(z, q.belt.z1) && t.z < q.belt.z2) shove(o, 0, 0.4, 7);
      }
      break;
    }
    case "dialled":
      play("bell", 1, 1100);
      if (g.players.length > 1) theatreFx.dazzled = g.turnId + 1;
      toast(g.players.length > 1 ? "Ring ring! The spot swings round to dazzle whoever's next" : "Ring ring! \u201cLighting here. Who?\u201d");
      break;
    case "sandbagged":
      toast("Look out below! Sandbag!");
      play("whoosh", 0.7);
      play("thud", 1);
      addShake(0.12);
      them.forEach(([i, o]) => spread(i, 3, 2.4, o));
      break;
    case "rumbled": {
      toast("RUMBLE! One down the gantry steps");
      play("bell", 0.9, 330);
      play("bang", 0.8);
      addShake(0.2);
      // It goes down the way everybody plays, and takes them along: west, down a flight, east, and so on.
      for (const [, o] of them) {
        const t = o.body!.translation();
        const far = t.y - hole.cup[1];
        shove(o, (far > 2.4 || (far > 0.6 && far < 1.4) ? -1 : 1) * 5.5, 0.8, 0);
      }
      break;
    }
    case "curtained":
      toast("Down comes the curtain!");
      play("whoosh", 1);
      play("soft", 1);
      them.forEach(([, o]) => {
        // Whoever's on stage is swept back the way they came.
        if (o.body!.translation().y > hole.cup[1] + 0.6) shove(o, 0, 0.6, -5);
      });
      break;
  }
}

/** Something's taken hold of a real ball: anything it leaves behind for whoever's next. */
export function theatreCarry(e: TheatreEvent) {
  // (The points flip as it goes over them.)
  if (e === "thundered") theatreFx.flips = [...theatreFx.flips.slice(-11), gameRefs.physTime];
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
