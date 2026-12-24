// The Pub: 18 holes inside the Crooked Pheasant, a creaky old village local.
// Six areas of three holes, from a quiet lunchtime to last orders. Each area
// keeps its holes in its own file, so they can be built side by side.
import { contoured } from "../contours";
import type { HoleDef } from "../types";
import { squareCorners } from "../build";
import { FRONT } from "./front";
import { BAR } from "./bar";
import { GAMES } from "./games";
import { CORNER } from "./corner";
import { CELLAR } from "./cellar";
import { GARDEN } from "./garden";

/** Every hole built so far, in order (the menu shows however many there are). */
export const PUB: HoleDef[] = [...FRONT, ...BAR, ...GAMES, ...CORNER, ...CELLAR, ...GARDEN]
  .sort((a, b) => a.number - b.number)
  .map((h) => contoured({ ...h, pieces: squareCorners(h.pieces) }));
