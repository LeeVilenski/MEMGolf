// The Haunted Mansion, as far as it's built: holes 1 to 15.
import type { HoleDef } from "../types";
import { squareCorners } from "../build";
import { BELOW_HOLES } from "./below";
import { GROUNDS_HOLES } from "./grounds";
import { HIDDEN_HOLES } from "./hidden";
import { NIGHT_HOLES } from "./night";
import { ROOM_HOLES } from "./rooms";

export const HAUNTED: HoleDef[] = [...GROUNDS_HOLES, ...ROOM_HOLES, ...NIGHT_HOLES, ...BELOW_HOLES, ...HIDDEN_HOLES].map((h) => ({ ...h, pieces: squareCorners(h.pieces) }));
