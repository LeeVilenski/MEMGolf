// One Small Putt: through arrivals on Eagle Station, round the ring, along the
// hull, down to the Moon and up into somebody else's spaceship. (The first three holes, so far.)
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { ARRIVALS_HOLES } from "./arrivals";

export const SPACE: HoleDef[] = [...ARRIVALS_HOLES].map(contoured);
