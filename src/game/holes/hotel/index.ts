// The Grand Bogey: in by the back door, and up through the hotel a floor at a
// time. Each hole's locked till you've enough stars for its key (HoleDef.stars).
import { contoured } from "../contours";
import type { HoleDef } from "../types";
import { BELOW_STAIRS } from "./belowStairs";

export const HOTEL: HoleDef[] = [...BELOW_STAIRS].map(contoured);
