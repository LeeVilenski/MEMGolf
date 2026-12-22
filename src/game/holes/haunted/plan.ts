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
