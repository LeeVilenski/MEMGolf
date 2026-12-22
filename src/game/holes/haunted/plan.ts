// The Hollowmere estate, as if it were really there. Every hole outside the
// house is laid out in the same coordinates (north is -z), so what you see
// beyond one hole is the next one, where you'll walk to it: in at the gates,
// up the drive, through the graveyard, up the porch steps and in at the door.

/** The middle of the house, and of the front door. */
export const HOUSE_X = 15;
/** The outside of the front wall. */
export const FRONT_Z = -32.1;
/** The house runs this far either side of the door, and this far back. */
export const HOUSE_HALF = 15;
export const HOUSE_DEPTH = 20;
/** The ground floor's height (the porch's, too). */
export const FLOOR_Y = 1;
/** The gates stand here across the drive, `GATE_HALF` either side of it. */
export const GATE = { x: 12, z: 18.4, half: 3.1 };
/** The fence round the grounds. */
export const GROUNDS = { x1: -34, x2: 62, z1: -64, z2: GATE.z };

/**
 * Behind the entrance hall the house goes back a long way further than you'd
 * think from the drive: the great hall, the dining room and the ballroom, one
 * after another in a line, with their doors all open in a row (`x` is always
 * HOUSE_X). [x1, z1, x2, z2] inside the walls.
 */
export const ROOMS = {
  hall: { x1: 8, z1: -71.6, x2: 22, z2: -43.1, h: 7.6 },
  dining: { x1: 6, z1: -104.4, x2: 24, z2: -73, h: 7 },
  ballroom: { x: HOUSE_X, z: -122.4, r: 11, half: 2.2, north: 2.5, z1: -137.9, z2: -105.8, h: 8.4 },
};
/** The way through from one to the next. */
export const DOORWAY = { half: 2.5, h: 5 };
