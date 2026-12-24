// The Royal Albatross: in off the street on opening night, through the house, on to the stage and out by the roof.
// (Three holes so far. The plan for all eighteen is in docs/royal-albatross.)
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { FRONT_HOLES } from "./front";

export const THEATRE: HoleDef[] = [...FRONT_HOLES].map(contoured);
