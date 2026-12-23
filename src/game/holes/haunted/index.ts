// The Haunted Mansion, as far as it's built: the front nine, and the way
// down to the cellars.
import type { HoleDef } from "../types";
import { squareCorners } from "../build";
import { BELOW_HOLES } from "./below";
import { GROUNDS_HOLES } from "./grounds";
import { NIGHT_HOLES } from "./night";
import { ROOM_HOLES } from "./rooms";

export const HAUNTED: HoleDef[] = [...GROUNDS_HOLES, ...ROOM_HOLES, ...NIGHT_HOLES, ...BELOW_HOLES].map((h) => ({ ...h, pieces: squareCorners(h.pieces) }));
