// The estate of Bogey Manor, as if it were really there. Every hole outside the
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

/**
 * The library's through a small door under the ballroom clock. The gallery and
 * the nursery are upstairs: nothing down here can be seen from there, so they're
 * laid out on the same level, further north, with a door from one to the other.
 */
export const NIGHT = {
  library: { x1: 5, z1: -160.3, x2: 21, z2: -139.3, h: 7.6 },
  gallery: { x1: 4.7, z1: -212.6, x2: 29.3, z2: -186.5, h: 5.6 },
  nursery: { x1: 8, z1: -234.5, x2: 27, z2: -214, h: 6 },
};
/** The small doors: into the library, and into the nursery. */
export const SMALL_DOOR = { half: 1.5, h: 3.1, library: HOUSE_X, nursery: 18 };

/**
 * Down the grand staircase from the bedrooms to the cellars: from the foot of
 * it a door leads into the crypt (which must lie right under the churchyard),
 * and the crypt opens on to the river that runs under everything. The holes go
 * south down here, back the way you came. [`y` of every floor is FLOOR_Y; the
 * landing the stairs start from is `TOP`.]
 */
export const TOP = 17;
export const BELOW = {
  /** The stairwell is an L: tall over the stairs (as far east as `well`), with the cellar at its foot running on to `x2`. */
  stairs: { x1: 4.5, z1: 2.5, x2: 31.5, z2: 36.4, well: 24.4, foot: 16.7, h: 26, low: 9 },
  crypt: { x1: 25.9, z1: 17.4, x2: 49.9, z2: 43.4, nookX: 30.9, nookZ: 26.9, h: 7 },
  river: { x1: 4, z1: 44.4, x2: 31, z2: 71.4, h: 9 },
};
/** The doors down here: at the foot of the stairs, and out to the river. */
export const LOW_DOOR = { half: 1.9, h: 4, crypt: 28.4, river: 28.5 };

/**
 * Three rooms nobody was meant to find, each shut away on its own: the
 * laboratory behind the river, the attic full of mirrors, and the chapel.
 * Nothing can be seen from one to another, so each has the place to itself.
 */
export const HIDDEN = {
  lab: { x1: 7.3, z1: 5.3, x2: 29.7, z2: 31.3, h: 7.5 },
  attic: { x1: 6.8, z1: 3.8, x2: 27.2, z2: 28.8, h: 6.5 },
  chapel: { x1: 2.4, z1: 2.2, x2: 33.4, z2: 36.6, h: 12 },
};

/**
 * And up: the bell tower, the works of its clock on the floor below, and the
 * roof at sunrise, with the grounds spread out where they really are. Each has
 * a long way to fall, so their floors are up here. (`GROUNDS_FROM_ROOF`: how far
 * the grounds are shifted, to lie at the foot of this side of the house.)
 */
export const HIGH = { belfry: 14, clock: 9, roof: 22 };
export const TOWER = { x1: 0, z1: -1, x2: 35, z2: 36 };
export const WORKS = { x1: -1, z1: 1, x2: 34, z2: 37.4 };
export const GROUNDS_FROM_ROOF = { x: 4, z: 72 };

/** How far in from its edge a wheel of the clock carries a ball. */
export const GEAR_EDGE = 0.65;
