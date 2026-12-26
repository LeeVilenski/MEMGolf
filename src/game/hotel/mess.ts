// What a real ball sets off besides its own ride: noises, messages, and what
// happens to everybody else. (Once a hole each, and a Shield's proof against it.)
import type { HoleDef } from "../holes/types";
import { play } from "../online/role";
import { gameRefs } from "../refs";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { hotelFx, hotelLive } from "./fx";
import { hotelScript, type HotelKnock } from "./rules";

/** The porter takes away the ball that's nearest the cup. (Not one still on the tee, and not one with a Shield up.) */
function porter(hole: HoleDef, player: number) {
  const g = useGame.getState();
  const [cx, , cz] = hole.cup;
  const near = [...gameRefs.balls.entries()].flatMap(([i, o]) => {
    if (i === player || !o.body?.isEnabled() || o.haunt || g.balls[i]?.holed || g.effects[i]?.shield) return [];
    const p = o.body.translation();
    return Math.hypot(p.x - hole.tee[0], p.z - hole.tee[2]) > 1 ? [{ i, o, p, d: Math.hypot(p.x - cx, p.z - cz) }] : [];
  }).sort((a, b) => a.d - b.d)[0];
  if (!near) return null;
  const { i, o, p } = near;
  o.haunt = { script: hotelScript(hole, "portered", p, o.radius, { t: gameRefs.physTime, v: [0, 0] }), leg: 0, t: 0, from: { x: p.x, y: p.y, z: p.z } };
  o.moving = true;
  o.restTimer = o.rollTime = 0;
  hotelFx.trolley = { player: i, at: gameRefs.physTime };
  return g.players[i].name;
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
  } else if (e === "clonked") {
    toast("Too fast! Straight back out");
    play("metal", 0.8);
  } else if (e === "latched") {
    toast("The door's shut. It's washing");
    play("glass", 0.5);
  } else if (e === "floured") {
    toast("Too firm! Into the flour");
    play("soft", 0.9);
  } else if (e === "unstamped") {
    toast((g.balls[player]?.strokes ?? 0) > 1 ? "The post's gone. First putts only" : "Not enough stamps! Hit it harder");
    play("wood", 0.7);
  } else if (e === "refused") {
    toast(hole.number === 5 ? "Way out only" : "One go each at the toaster");
    play(hole.number === 5 ? "glass" : "metal", 0.6);
  } else if (e === "buttered") {
    toast("Straight through the butter!");
    play("splash", 0.4);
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
  }
}
