// The Royal Albatross: in off the street on opening night, through the house, on to the stage and out by the roof.
// (Nine holes so far. The plan for all eighteen is in docs/royal-albatross.)
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { FRONT_HOLES } from "./front";
import { HOUSE_HOLES } from "./house";
import { STAGE_HOLES } from "./stage";

export const THEATRE: HoleDef[] = [...FRONT_HOLES, ...HOUSE_HOLES, ...STAGE_HOLES].map(contoured);
