// The Haunted Mansion, as far as it's built: the first three holes, and a rough
// try-out of the staircase.
import type { HoleDef } from "../types";
import { squareCorners } from "../build";
import { GROUNDS_HOLES } from "./grounds";
import { STAIRS_TEST } from "./stairs";

export const HAUNTED: HoleDef[] = [...GROUNDS_HOLES, STAIRS_TEST].map((h) => ({ ...h, pieces: squareCorners(h.pieces) }));
