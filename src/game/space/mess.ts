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
const MESSY: ReadonlySet<SpaceKnock> = new Set<SpaceKnock>(["called", "sent", "ketchup", "watered", "roused", "wiped", "reeled", "retuned", "steamed", "held", "dusted", "slicked", "jarred", "taunted", "nudged", "wound"]);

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
  /** Leave something there for everybody else's next turn, if they haven't had their go. */
  const surprise = () => {
    if (g.players.length < 2 || spaceLive.messed.includes(player)) return false;
    spaceLive.messed = [...spaceLive.messed, player];
    spaceLive.jinx = { by: player, from: g.turnId, to: g.turnId + g.players.filter((_, i) => i !== player && !g.balls[i]?.holed).length };
    return true;
  };
  // (Nobody to upset: the buttons aren't there.)
  if (MESSY.has(e) && g.players.length < 2) return;
  if (e === "doored") {
    play("doors");
  } else if (e === "obstructed") {
    toast("Stand clear of the doors!");
    play("bell", 0.6, 392);
    play("doors");
    addShake(0.05);
  } else if (e === "closed") {
    toast("Bag drop closed");
    play("doors");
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
      play("doors");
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
    play("beam", 0.7);
    play("whoosh", 0.8);
    if (turn()) for (const o of others) grab(hole, o.i, "drifted");
  } else if (e === "gated") {
    toast(hole.number === 4 ? "Hatch closed. Back at one" : hole.number === 11 ? "Barrier's down" : hole.number === 13 ? "The gate's shut. Mind the cow" : hole.number === 14 ? "It only opens for the tune" : "It's shut");
    if (hole.number === 13) play("moo", 0.7);
    play("doors");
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
    play("blip", 0.9, 262);
  } else if (e === "leapt") {
    toast("Boooing...");
    play("boing", 0.6);
  } else if (e === "decloaked") {
    toast("CLANG! There's nothing there");
    play("metal", 0.9);
    play("bell", 0.5, 196);
    addShake(0.06);
  } else if (e === "bonked") {
    if (hole.number === 13) toast("Moo!");
    play(hole.number === 12 ? "metal" : "thud", 0.6);
    if (hole.number === 13) play("moo");
  } else if (e === "oiled") {
    toast("Black and white all over");
    play("splash", 0.5);
  } else if (e === "noted" || e === "offkey") {
    spaceLive.notes = e === "noted" ? spaceLive.notes + 1 : 0;
    play("bell", 0.8, e === "offkey" ? 147 : [392, 494, 587][(spaceLive.notes - 1) % 3]);
    if (e === "offkey") toast("Wrong note. They wince");
    else if (spaceLive.notes === 3) toast("They're humming along!");
  } else if (e === "covered") {
    toast("The cover's down");
    play("glass", 0.5);
  } else if (e === "cancelled") {
    toast("Self-destruct cancelled. Sorry about that");
    play("bell", 0.5, 262);
  } else if (e === "pressed") {
    toast("SELF-DESTRUCT IN 5... 4...");
    play("klaxon");
    addShake(0.2);
    // (The blast doors come down on whoever's in the corridors.)
    const caught = others.filter((o) => o.p.x > hole.cup[0] - 16.5 && o.p.z < hole.cup[2] - 7.5);
    if (caught.length && turn()) for (const o of caught) grab(hole, o.i, "jolted");
  } else if (e === "steamed" || e === "dusted" || e === "slicked" || e === "taunted") {
    if (!surprise()) return play("soft", 0.6);
    toast(e === "slicked" ? "Oil everywhere! Mind the beam" : e === "taunted" ? "They've gone off you. SPLAT" : "What a lot of dust");
    play(e === "slicked" || e === "taunted" ? "splash" : "whoosh", 1);
  } else if (e === "held" || e === "jarred" || e === "nudged" || e === "wound") {
    play("bell", 0.7, 294);
    if (!turn()) return toast(e === "held" ? "Holding. Holding..." : e === "jarred" ? "They put their fingers in their ears" : e === "nudged" ? "It wobbles a bit" : "Nothing's happened yet");
    toast(e === "held" ? "Engine test! Stand well back" : e === "jarred" ? "EARTHLINGS! NOT SO LOUD!" : e === "nudged" ? "Mind out! Loose rock" : "Haven't we been here before?");
    addShake(0.14);
    play(e === "held" ? "rocket" : e === "jarred" ? "zap" : e === "nudged" ? "stone" : "whoosh", 1);
    for (const o of others) grab(hole, o.i, "jolted");
  } else if (e === "ketchup" || e === "watered" || e === "roused") {
    if (surprise()) {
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
