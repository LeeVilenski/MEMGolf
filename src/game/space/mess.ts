// What a real ball sets off besides its own ride: noises, messages, and what
// happens to everybody else's ball. (Once a hole each, and a Shield's proof against it.)
import type { HoleDef } from "../holes/types";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { CONTENTS, caseNear, contentsOf, hatchAt } from "./clock";
import { spaceFx, spaceLive } from "./fx";
import { spaceScript, type SpaceEvent, type SpaceKnock } from "./rules";

/** Something takes hold of another player's ball. */
function grab(hole: HoleDef, other: number, e: SpaceEvent) {
  const g = useGame.getState();
  const o = gameRefs.balls.get(other);
  if (!o?.body?.isEnabled() || o.haunt || g.balls[other]?.holed || g.effects[other]?.shield) return false;
  const t = o.body.translation();
  o.haunt = { script: spaceScript(hole, e, t, o.radius, gameRefs.physTime), leg: 0, t: 0, from: { x: t.x, y: t.y, z: t.z } };
  o.moving = true;
  o.restTimer = o.rollTime = 0;
  return true;
}

/** The buttons. */
const MESSY: ReadonlySet<SpaceKnock> = new Set<SpaceKnock>(["called", "sent", "ketchup", "watered", "roused", "wiped", "reeled", "retuned"]);

export function spaceKnock(e: SpaceKnock, hole: HoleDef, player: number) {
  const g = useGame.getState();
  const toast = (s: string) => g.showToast(s, "event");
  const now = gameRefs.physTime;
  spaceFx.knocks[e] = now;
  // Everybody else still out there, but not anybody waiting on the tee.
  const others = [...gameRefs.balls.entries()].flatMap(([i, o]) => {
    if (i === player || !o.body?.isEnabled() || g.balls[i]?.holed) return [];
    const p = o.body.translation();
    return Math.hypot(p.x - hole.tee[0], p.z - hole.tee[2]) > 1 ? [{ i, p }] : [];
  });
  /** Is it this player's one go at upsetting the others? */
  const turn = () => {
    if (spaceLive.messed.includes(player) || !others.length) return false;
    spaceLive.messed = [...spaceLive.messed, player];
    return true;
  };
  // (Nobody to upset: the buttons aren't there.)
  if (MESSY.has(e) && g.players.length < 2) return;
  if (e === "doored") {
    play("metal", 0.7);
  } else if (e === "obstructed") {
    toast("Stand clear of the doors!");
    play("bell", 0.6, 392);
    play("whoosh", 0.8);
    addShake(0.05);
  } else if (e === "closed") {
    toast("Bag drop closed");
    play("metal", 0.6);
  } else if (e === "missed") {
    toast("Missed it! Mind the gap");
    play("wood", 0.5);
  } else if (e === "occupied") {
    const belt = hole.pieces.find((p) => p.kind === "carousel");
    if (belt?.kind === "carousel") toast(`Full! It's ${CONTENTS[contentsOf(caseNear(belt, hatchAt(belt), now).i)]}`);
    play("thud", 0.6);
    addShake(0.04);
  } else if (e === "called") {
    play("bell", 0.6, 523);
    const lock = hole.pieces.find((p) => p.kind === "airlock");
    if (lock?.kind !== "airlock") return;
    const [x1, z1, x2, z2] = lock.room;
    const near = others.filter((o) => Math.abs(o.p.x - (x1 + x2) / 2) < 4.5 && (Math.abs(o.p.z - z1) < 5 || Math.abs(o.p.z - z2) < 5));
    if (near.length && turn()) {
      toast("Both doors at once! Whoosh");
      play("whoosh", 1);
      addShake(0.1);
      for (const o of near) grab(hole, o.i, "flushed");
    } else toast("Your call is important to us");
  } else if (e === "sent") {
    play("bell", 0.7, 294);
    const front = others.sort((a, b) => Math.hypot(a.p.x - hole.cup[0], a.p.z - hole.cup[2]) - Math.hypot(b.p.x - hole.cup[0], b.p.z - hole.cup[2]))[0];
    if (front && turn()) {
      toast("Bag sent!");
      spaceFx.hit = [front.p.x, 0, front.p.z];
      grab(hole, front.i, "flattened");
    } else toast("No bags left");
  } else if (e === "unswitched") {
    toast("Gravity off!");
    play("zap", 0.5);
    play("whoosh", 0.8);
    if (turn()) for (const o of others) grab(hole, o.i, "drifted");
  } else if (e === "gated") {
    toast("Hatch closed. Back at one");
    play("metal", 0.6);
  } else if (e === "splashed") {
    toast("Straight through it!");
    play("splash", 0.7);
  } else if (e === "clanged") {
    play("metal", 0.7);
  } else if (e === "iced") {
    toast("Frozen solid!");
    play("glass", 0.6);
    play("whoosh", 0.4);
  } else if (e === "thawed") {
    play("splash", 0.25);
  } else if (e === "glinted") {
    play("glass", 0.5);
  } else if (e === "echoed") {
    play("bell", 0.7, 523);
  } else if (e === "ketchup" || e === "watered" || e === "roused") {
    // There for everybody else's next turn.
    if (g.players.length > 1 && !spaceLive.messed.includes(player)) {
      spaceLive.messed = [...spaceLive.messed, player];
      spaceLive.jinx = { by: player, from: g.turnId, to: g.turnId + g.players.filter((_, i) => i !== player && !g.balls[i]?.holed).length };
      toast(e === "ketchup" ? "Splurt! Mind the ketchup" : e === "watered" ? "Sprinklers on!" : "Aaa-CHOO! Everyone's frozen");
      play(e === "watered" ? "whoosh" : e === "ketchup" ? "splash" : "whoosh", 1);
      if (e === "roused") play("glass", 0.8);
    } else play("soft", 0.6);
  } else if (e === "wiped" || e === "reeled" || e === "retuned") {
    play("bell", 0.7, 294);
    if (!turn()) return toast(e === "wiped" ? "Sparkling already" : e === "reeled" ? "He's waving at you" : "Nothing but adverts");
    if (e === "reeled") {
      // Whoever's nearest the cup.
      const front = others.sort((a, b) => Math.hypot(a.p.x - hole.cup[0], a.p.z - hole.cup[2]) - Math.hypot(b.p.x - hole.cup[0], b.p.z - hole.cup[2]))[0];
      spaceFx.hit = [front.p.x, 0, front.p.z];
      toast("He's got somebody's ball!");
      grab(hole, front.i, "borrowed");
      return;
    }
    toast(e === "wiped" ? "Cleaning cycle! Hold tight" : "THIS IS RADIO SWINDON");
    addShake(0.12);
    play(e === "wiped" ? "boing" : "zap", 1);
    for (const o of others) grab(hole, o.i, e === "wiped" ? "jolted" : "deafened");
  }
}
