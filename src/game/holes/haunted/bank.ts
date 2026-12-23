// The corners of the house: something stood across each one that the hole turns
// round, with a brass rail along the front, to play the ball off.
import type { Piece, Vec2 } from "../types";
import type { CornerLook } from "../hauntedTypes";
import { FLOOR_Y } from "./plan";

/**
 * Cuts off the corner of a room at (x, z), `size` back along each wall. The room
 * lies towards `sx`, `sz` (1 or -1) from the corner.
 */
export function bank([x, z]: Vec2, sx: 1 | -1, sz: 1 | -1, size: number, look: CornerLook, y = FLOOR_Y): Piece[] {
  // (Drawn for a corner whose walls run off along -x and -z.)
  const turns = sx < 0 ? (sz < 0 ? 0 : 1) : sz > 0 ? 2 : -1;
  return [
    { kind: "wall", from: [x + sx * size, z], to: [x, z + sz * size], y, height: 1.15, thickness: 0.2, hidden: true, style: "shield" },
    { kind: "hauntprop", item: "corner", at: [x, y, z], rotation: (turns * Math.PI) / 2, size, look },
  ];
}
