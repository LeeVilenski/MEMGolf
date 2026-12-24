// Every course you can pick on the menu.
import type { HoleDef } from "./types";
import { WILD_WEST } from "./wildWest";
import { PUB } from "./pub";
import { HAUNTED } from "./haunted";
import { ISLAND } from "./island";
import { SPACE } from "./space";

export type CourseId = "wild-west" | "pub" | "haunted" | "island" | "space";

export const COURSES: Record<CourseId, { name: string; holes: HoleDef[] }> = {
  "wild-west": { name: "Wild West", holes: WILD_WEST },
  pub: { name: "The Pub", holes: PUB },
  haunted: { name: "Haunted Mansion", holes: HAUNTED },
  island: { name: "Mulligan's Island", holes: ISLAND },
  space: { name: "One Small Putt", holes: SPACE },
};

export const COURSE_ORDER: CourseId[] = ["wild-west", "pub", "haunted", "island", "space"];

export const isCourseId = (s: string | null | undefined): s is CourseId => !!s && Object.prototype.hasOwnProperty.call(COURSES, s);

/** Every hole on every course. */
export const ALL_HOLES: HoleDef[] = COURSE_ORDER.flatMap((id) => COURSES[id].holes);
