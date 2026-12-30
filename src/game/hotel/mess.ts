// What a real ball sets off besides its own ride: noises, messages, and what
// happens to everybody else. (Once a hole each, and a Shield's proof against it.)
import type { HoleDef } from "../holes/types";
import { play } from "../online/role";
import { gameRefs } from "../refs";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { hotelFx, hotelLive } from "./fx";
import { hotelScript, type HotelEvent, type HotelKnock } from "./rules";

/** Machinery that isn't having it. */
const REFUSED: Record<number, string> = {
  6: "Unplugged! One go each at the toaster",
  7: "Do not disturb! First putts only",
  8: "Pillows up! No more bouncing",
  9: "The fridge is shut. First putts only",
  10: "Slide's reserved. One go each",
  11: "One session each",
  12: "Not on the list! One dance each",
  14: "The window's been shut",
  15: "Stairs closed. Follow the arrows",
  16: "Nobody goes that way twice, sir",
  17: "One landing each",
  18: "The chute's full",
};

/** The porter takes away the ball that's nearest the cup. (Not one still on the tee, and not one with a Shield up.) */
function porter(hole: HoleDef, player: number, how: HotelEvent = "portered") {
  const g = useGame.getState();
  const [cx, , cz] = hole.cup;
  const near = [...gameRefs.balls.entries()].flatMap(([i, o]) => {
    if (i === player || !o.body?.isEnabled() || o.haunt || g.balls[i]?.holed || g.effects[i]?.shield) return [];
    const p = o.body.translation();
    return Math.hypot(p.x - hole.tee[0], p.z - hole.tee[2]) > 1 ? [{ i, o, p, d: Math.hypot(p.x - cx, p.z - cz) }] : [];
  }).sort((a, b) => a.d - b.d)[0];
  if (!near) return null;
  const { i, o, p } = near;
  o.haunt = { script: hotelScript(hole, how, p, o.radius, { t: gameRefs.physTime, v: [0, 0] }), leg: 0, t: 0, from: { x: p.x, y: p.y, z: p.z } };
  o.moving = true;
  o.restTimer = o.rollTime = 0;
  if (how === "portered") hotelFx.trolley = { player: i, at: gameRefs.physTime };
  return g.players[i].name;
}

/** Every other ball that's lying about gets it: doors open on to it all along the corridor, or it's blown or swept back. */
function rouse(hole: HoleDef, player: number, how: HotelEvent = "ousted") {
  const g = useGame.getState();
  let hit = 0;
  for (const [i, o] of gameRefs.balls.entries()) {
    if (i === player || !o.body?.isEnabled() || o.haunt || g.balls[i]?.holed || g.effects[i]?.shield) continue;
    const p = o.body.translation();
    if (Math.hypot(p.x - hole.tee[0], p.z - hole.tee[2]) < 1) continue;
    o.haunt = { script: hotelScript(hole, how, p, o.radius, { t: gameRefs.physTime, v: [0, 0] }), leg: 0, t: 0, from: { x: p.x, y: p.y, z: p.z } };
    o.moving = true;
    o.restTimer = o.rollTime = 0;
    hit++;
  }
  return hit;
}

export function hotelKnock(e: HotelKnock, hole: HoleDef, player: number) {
  const g = useGame.getState();
  const toast = (s: string) => g.showToast(s, "event");
  hotelFx.knocks[e] = gameRefs.physTime;
  /** Leave something there for everybody else's next turn, if they haven't had their go. */
  const surprise = () => {
    if (hotelLive.messed.includes(player)) return false;
    hotelLive.messed = [...hotelLive.messed, player];
    hotelLive.jinx = { by: player, from: g.turnId, to: g.turnId + g.players.filter((_, i) => i !== player && !g.balls[i]?.holed).length };
    return true;
  };
  if (e === "shuttered") {
    toast(hotelLive.jinxed ? "There's a cat asleep there" : "Shutter's down. Listen for the beeps");
    play("metal", 0.9);
    addShake(0.05);
  } else if (e === "jostled") {
    const who = hole.pieces.find((p) => p.kind === "parade")?.who;
    toast(who === "conga" ? "Mind out! Conga coming through" : who === "taxi" ? "Honk! \"Where to, guv?\"" : who === "evacuees" ? "\"Do NOT stop for belongings\"" : who === "train" ? "Choo choo!" : "A faceful of wet sheet");
    play(who === "taxi" ? "honk" : who === "train" ? "bell" : "soft", 0.7);
  } else if (e === "peeped") {
    toast("\"Do you know what TIME it is?\"");
    play("wood", 0.7);
  } else if (e === "liftshut") {
    toast("Doors closing. Wait for the ding");
    play("metal", 0.8);
  } else if (e === "clonked") {
    toast("Too fast! Straight back out");
    play("metal", 0.8);
  } else if (e === "washershut") {
    toast("The door's shut. It's washing");
    play("glass", 0.5);
  } else if (e === "floured") {
    toast("Too firm! Into the flour");
    play("soft", 0.9);
  } else if (e === "unstamped") {
    toast((g.balls[player]?.strokes ?? 0) > 1 ? "The post's gone. First putts only" : "Not enough stamps! Hit it harder");
    play("wood", 0.7);
  } else if (e === "refused") {
    toast(hole.number === 5 ? "Way out only" : REFUSED[hole.number]);
    play(hole.number === 5 ? "glass" : hole.number === 7 ? "wood" : hole.number === 8 || hole.number > 10 ? "soft" : hole.number === 10 ? "wood" : "metal", 0.6);
  } else if (e === "buttered") {
    toast("Straight through the butter!");
    play("splash", 0.4);
  } else if (e === "tiptoed") {
    toast("Sssh...");
  } else if (e === "wobbled") {
    toast("It wobbled... and stayed up. Hit it harder");
    play("glass", 0.35);
  } else if (e === "doorstopped") {
    toast("The door's locked. One go round each");
    play("glass", 0.6);
  } else if ((e === "gonged" || e === "tinged" || e === "clanged") && (g.balls[player]?.strokes ?? 0) > 1) {
    // (Ringing it's no use once they've had their session.)
    toast("Clunk. He's finished for the day");
    play("metal", 0.4);
  } else if (e === "gonged") {
    toast("GONNNNG!");
    play("bell", 1, 98);
    play("crash", 0.35);
  } else if (e === "clanged") {
    toast("CLANNNNG! Too loud. He's got his fingers in his ears");
    play("bell", 1, 65);
    play("crash", 0.9);
    addShake(0.08);
  } else if (e === "tinged") {
    toast("Ting. He didn't hear that. Hit it harder");
    play("metal", 0.3);
  } else if (e === "towelled") {
    toast("That one's taken");
    play("wood", 0.6);
  } else if (e === "chilled") {
    toast("Brrr! It's gone right through...");
    play("chime", 0.6);
  } else if (e === "papered") {
    toast((g.balls[player]?.strokes ?? 0) > 1 ? "Just a wall. It only works first time" : "Papered over. There's nothing there, sir");
    play("soft", 0.7);
  } else if (e === "kindled") {
    toast("It's alight! Down the back stairs");
    play("whoosh", 0.8);
  } else if (e === "triggered") {
    toast("Fire! The exit's unlocked");
    play("klaxon", 0.5);
  } else if (e === "cleared") {
    toast("He's in! All three rings");
    play("gasp", 0.8);
  } else if (e === "billed") {
    play("glass", 0.8);
    if (hotelFx.billed === g.turnId) return;
    hotelFx.billed = g.turnId;
    g.penalty(player, 1, "That's going on your bill");
  } else if (g.players.length < 2) {
    // (Nobody to upset: they aren't there.)
    return;
  } else if (e === "purred") {
    if (!surprise()) return play("soft", 0.6);
    toast("Here, puss! She's off to lie down in the loading bay");
    play("glass", 0.5);
  } else if (e === "soaped") {
    if (!surprise()) return play("soft", 0.6);
    toast("Suds everywhere! Mind how you go");
    play("splash", 0.8);
  } else if (e === "shouted") {
    play("bell", 0.9, 784);
    if (!surprise()) return;
    toast("SERVICE! Now he's muddled the orders");
    addShake(0.08);
  } else if (e === "dinged") {
    play("bell", 0.9, 1047);
    if (hotelLive.messed.includes(player)) return;
    const who = porter(hole, player);
    if (!who) return toast("Front! Nothing to carry yet");
    hotelLive.messed = [...hotelLive.messed, player];
    toast(`Front! ${who}'s ball? Right away`);
  } else if (e === "hurried") {
    if (!surprise()) return play("soft", 0.6);
    toast("Wheee! It's greased: that door'll go round at a touch");
    play("whoosh", 0.8);
  } else if (e === "charred") {
    if (!surprise()) return play("tick", 0.8);
    toast("Turned up to eleven! Smoke everywhere");
    play("whoosh", 0.7);
  } else if (e === "rapped") {
    play("knock", 0.9);
    if (hotelLive.messed.includes(player)) return;
    const n = rouse(hole, player);
    if (!n) return toast("Sssh! Nobody out here to upset yet");
    hotelLive.messed = [...hotelLive.messed, player];
    toast("Now you've woken everybody! Mind the doors");
    addShake(0.08);
  } else if (e === "alarmed") {
    play("bell", 0.9, 1568);
    if (!surprise()) return;
    toast("BRRRING! Dad's bolt upright. No room in that bed");
    addShake(0.05);
  } else if (e === "invoiced") {
    if (!surprise()) return play("soft", 0.6);
    toast("They're watching the others now: touch it and you've bought it");
    play("chime", 0.7);
  } else if (e === "reserved") {
    if (!surprise()) return play("soft", 0.6);
    toast("Towel down! There's a lounger across the way for the others");
    play("soft", 0.9);
  } else if (e === "basted") {
    if (!surprise()) return play("glass", 0.5);
    toast("He's oiled his hands. Nobody else is stopping near that cup");
    play("glug", 0.9);
  } else if (e === "summoned") {
    play("bell", 0.9, 988);
    if (!surprise()) return;
    toast("Going... nowhere. Out go the lights for the others");
    play("thud", 0.6);
  } else if (e === "flustered") {
    play("glass", 0.6);
    if (!surprise()) return;
    toast("Pigeons! Up they go, round everybody else's ears");
    play("applause", 0.4);
  } else if (e === "doused") {
    play("glass", 0.8);
    if (!surprise()) return;
    toast("Sprinklers! It's a slide to the cup for the others");
    play("hiss", 0.8);
  } else if (e === "scanned") {
    play("klaxon", 0.4);
    if (hotelLive.messed.includes(player)) return;
    const who = porter(hole, player, "frisked");
    if (!who) return toast("Beep. Nobody worth searching yet");
    hotelLive.messed = [...hotelLive.messed, player];
    toast(`Red alert! ${who}'s ball's been taken aside`);
  } else if (e === "waveddown" || e === "checkedout") {
    const [how, noise, none, done] = e === "waveddown"
      ? (["blownback", "whoosh", "Nobody out there to blow over yet", "In he comes! Hold on to your hats"] as const)
      : (["herded", "honk", "No other guests to hurry along yet", "Coach party! They've swept everybody back up the stairs"] as const);
    play(e === "waveddown" ? "whoosh" : "bell", 0.9, 1175);
    if (hotelLive.messed.includes(player)) return;
    if (!rouse(hole, player, how)) return toast(none);
    hotelLive.messed = [...hotelLive.messed, player];
    toast(done);
    play(noise, 0.7);
    addShake(0.08);
  } else if (e === "congaed") {
    play("crash", 0.8);
    if (!surprise()) return;
    toast("Everybody conga! Try aiming with THAT going on");
    addShake(0.06);
  }
}
