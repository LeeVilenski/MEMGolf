// The one-liner on each hole's title card, during the flyover: what you're up against. It never
// gives away the shortcut (finding that is the game).
import type { HoleDef } from "./types";

const INTROS: Partial<Record<HoleDef["course"], string[]>> = {
  "wild-west": [
    "Round the corner, or something riskier?",
    "One barrel, right where you don't want it.",
    "Three tiers up to the top of the rock.",
    "Zig-zag up the canyon. Don't wake the locals.",
    "Down the mine, where the carts still run.",
    "Two vault doors, two clocks. Watch the lamps.",
    "It's a long way round and a long way down.",
    "Mind the gusts, and whatever they blow across.",
    "Up Main Street to the mesa. Somebody's armed.",
    "All the way round the ravine.",
    "Cacti everywhere, and a scorpion on guard.",
    "Slow dirt, headstones and a hearse. Tread softly.",
    "Two fast streams, one small island.",
    "Take the toe, or time the gate.",
    "In through the batwings and mind the tables.",
    "Nobody lives here now. The stagecoach still calls.",
    "Six dust devils and nowhere to hide.",
    "Last one, partner. Make it count.",
  ],
  island: [
    "Every shipwreck gets a second shot. Round the boat.",
    "Three crabs, three shells, and they'd like a word.",
    "Round the lagoon. Ignore the fin.",
    "Down the jetty and back. Mind the gaps.",
    "Everybody's been digging. Nobody's read the map.",
    "She's stuck fast. She still rolls.",
    "Up to the treehouse. Leave the bananas alone.",
    "Tiptoe through the bamboo. He's a light sleeper.",
    "There's a bridge upstream. There's a crocodile down.",
  ],
  pub: [
    "In off the street, through the lobby to the bar.",
    "Past the armchairs and the roaring fire.",
    "The cup's up on the window seat.",
    "The bar's not level, and there's no wall to save you.",
    "Up the bar, past the till, left at the pumps.",
    "Off the end of the bar and over to the table.",
    "Up on the pool table. Mind the pockets.",
    "Full-size snooker, and he's still on his break.",
    "On the floor, past the dog. Mind the tail.",
    "Find the gaps in the wires, or hop them off the lips.",
    "Round the jukebox. The bass has quite a kick.",
    "Fast as glass, and the regulars are still bowling.",
    "Mind the trapdoor, then down the cellar steps.",
    "Weave through the barrels. Don't touch the webs.",
    "Round the kitchen worktops at the busiest time of the week.",
    "Over the patio and the lawn. The dog wants your ball.",
    "Doors locked, chairs up. Don't bump the landlord.",
    "Last orders. All the way home to the doormat.",
  ],
};

export const introOf = (hole: HoleDef): string => INTROS[hole.course]?.[hole.number - 1] ?? "";
