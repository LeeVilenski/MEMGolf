// The Haunted Mansion, as far as it's built: all eighteen.
import type { HoleDef } from "../types";
import { squareCorners } from "../build";
import { contoured } from "../contours";
import { BELOW_HOLES } from "./below";
import { GROUNDS_HOLES } from "./grounds";
import { HIDDEN_HOLES } from "./hidden";
import { HIGH_HOLES } from "./high";
import { NIGHT_HOLES } from "./night";
import { ROOM_HOLES } from "./rooms";

export const HAUNTED: HoleDef[] = [...GROUNDS_HOLES, ...ROOM_HOLES, ...NIGHT_HOLES, ...BELOW_HOLES, ...HIDDEN_HOLES, ...HIGH_HOLES].map((h) => contoured({ ...h, pieces: squareCorners(h.pieces) }));
