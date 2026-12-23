// Mulligan's Island, as far as it's built: the front nine.
import type { HoleDef } from "../types";
import { BEACH_HOLES } from "./beach";
import { COVE_HOLES } from "./cove";
import { JUNGLE_HOLES } from "./jungle";

export const ISLAND: HoleDef[] = [...BEACH_HOLES, ...COVE_HOLES, ...JUNGLE_HOLES];
