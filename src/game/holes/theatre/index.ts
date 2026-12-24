// The Royal Albatross: in off the street on opening night, through the house, on to the stage and out by the roof.
// (The plan it was built from is in docs/royal-albatross.)
import type { HoleDef } from "../types";
import { contoured } from "../contours";
import { ACT_TWO_HOLES } from "./acttwo";
import { BACKSTAGE_HOLES } from "./backstage";
import { FINALE_HOLES } from "./finale";
import { FRONT_HOLES } from "./front";
import { HOUSE_HOLES } from "./house";
import { STAGE_HOLES } from "./stage";

export const THEATRE: HoleDef[] = [...FRONT_HOLES, ...HOUSE_HOLES, ...STAGE_HOLES, ...BACKSTAGE_HOLES, ...ACT_TWO_HOLES, ...FINALE_HOLES].map(contoured);
