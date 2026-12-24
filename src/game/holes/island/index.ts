// Mulligan's Island: round the beach, through the jungle, along the cliffs and up the volcano.
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { BEACH_HOLES } from "./beach";
import { CLIFF_HOLES } from "./cliffs";
import { COVE_HOLES } from "./cove";
import { JUNGLE_HOLES } from "./jungle";
import { MOUNTAIN_HOLES } from "./mountain";
import { TEMPLE_HOLES } from "./temple";

export const ISLAND: HoleDef[] = [...BEACH_HOLES, ...COVE_HOLES, ...JUNGLE_HOLES, ...TEMPLE_HOLES, ...CLIFF_HOLES, ...MOUNTAIN_HOLES].map(contoured);
