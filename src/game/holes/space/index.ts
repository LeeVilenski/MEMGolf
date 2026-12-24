// One Small Putt: through arrivals on Eagle Station, round the ring, along the
// hull, down to the Moon and up into somebody else's spaceship. (The first nine holes, so far.)
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { ARRIVALS_HOLES } from "./arrivals";
import { HULL_HOLES } from "./hull";
import { RING_HOLES } from "./ring";

export const SPACE: HoleDef[] = [...ARRIVALS_HOLES, ...RING_HOLES, ...HULL_HOLES].map(contoured);
