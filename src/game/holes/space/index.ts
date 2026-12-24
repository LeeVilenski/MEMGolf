// One Small Putt: through arrivals on Eagle Station, round the ring, along the
// hull, down to the Moon, up into somebody else's spaceship and home the hard way.
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { ARRIVALS_HOLES } from "./arrivals";
import { HULL_HOLES } from "./hull";
import { MOON_HOLES } from "./moon";
import { RING_HOLES } from "./ring";
import { TROUBLE_HOLES } from "./trouble";
import { VISITOR_HOLES } from "./visitors";

export const SPACE: HoleDef[] = [...ARRIVALS_HOLES, ...RING_HOLES, ...HULL_HOLES, ...MOON_HOLES, ...VISITOR_HOLES, ...TROUBLE_HOLES].map(contoured);
