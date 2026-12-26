// What a real ball sets off besides its own ride: noises, messages, and what
// happens to everybody else. (Once a hole each, and a Shield's proof against it.)
import type { HoleDef } from "../holes/types";
import { play } from "../online/role";
import { gameRefs } from "../refs";
import { addShake } from "../sfx";
import { useGame } from "../store";
import { hotelFx, hotelLive } from "./fx";
import type { HotelKnock } from "./rules";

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
  } else if (e === "hatched") {
    toast("The hatch is shut");
    play("wood", 0.7);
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
  }
}
