// The Grand Bogey: in by the back door, and up through the hotel a floor at a
// time. Each hole's locked till you've enough stars for its key (HoleDef.stars).
import { contoured } from "../contours";
import type { HoleDef } from "../types";
import { BELOW_STAIRS } from "./belowStairs";
import { CHEAP_ROOMS } from "./cheapRooms";
import { LEISURE } from "./leisure";
import { LOBBY } from "./lobby";
import { TOP } from "./top";
import { UPPER } from "./upper";

export const HOTEL: HoleDef[] = [...BELOW_STAIRS, ...LOBBY, ...CHEAP_ROOMS, ...LEISURE, ...UPPER, ...TOP].map(contoured);
