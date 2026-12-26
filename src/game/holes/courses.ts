// Every course you can pick on the menu.
import type { HoleDef } from "./types";
import { WILD_WEST } from "./wildWest";
import { PUB } from "./pub";
import { HAUNTED } from "./haunted";
import { ISLAND } from "./island";
import { THEATRE } from "./theatre";
import { SPACE } from "./space";
import { HOTEL } from "./hotel";

export type CourseId = "wild-west" | "pub" | "haunted" | "island" | "theatre" | "space" | "hotel";

export const COURSES: Record<CourseId, { name: string; holes: HoleDef[] }> = {
  "wild-west": { name: "Wild West", holes: WILD_WEST },
  pub: { name: "The Pub", holes: PUB },
  haunted: { name: "Haunted Mansion", holes: HAUNTED },
  island: { name: "Mulligan's Island", holes: ISLAND },
  theatre: { name: "The Royal Albatross", holes: THEATRE },
  space: { name: "One Small Putt", holes: SPACE },
  hotel: { name: "The Grand Bogey", holes: HOTEL },
};

export const COURSE_ORDER: CourseId[] = ["wild-west", "pub", "haunted", "island", "theatre", "space", "hotel"];
/** The ones you can play from the start. (The hotel's holes each want a key: badges for "every course" leave it out.) */
export const OPEN_COURSES = COURSE_ORDER.filter((id) => !COURSES[id].holes.some((h) => h.stars));

export const isCourseId = (s: string | null | undefined): s is CourseId => !!s && Object.prototype.hasOwnProperty.call(COURSES, s);

/** Every hole on every course. */
export const ALL_HOLES: HoleDef[] = COURSE_ORDER.flatMap((id) => COURSES[id].holes);

const BY_ID = new Map(ALL_HOLES.map((h) => [h.id, h]));

/** The holes with these ids, in this order. Anything that isn't a hole, or is there already, is left out. */
export const holesById = (ids: readonly string[]): HoleDef[] => [...new Set(ids)].flatMap((id) => BY_ID.get(id) ?? []);

/** The course these holes are the whole of, in its own order; null if they're a mixture. */
export const courseOf = (holes: readonly HoleDef[]): CourseId | null =>
  COURSE_ORDER.find((id) => COURSES[id].holes.length === holes.length && COURSES[id].holes.every((h, i) => h === holes[i])) ?? null;

/** What to call a round over these holes. */
export const roundName = (holes: readonly HoleDef[]) => {
  const id = courseOf(holes);
  return id ? COURSES[id].name : "Mixed round";
};
