// The holes either side of the one being played, laid out in the desert round
// it so the course reads as one place rather than a row of separate sandboxes.
// They are scenery only: drawn in a paused physics world of their own, so
// nothing on them can touch a ball.
//
// The last hole sits behind the tee (its cup near our tee) and the next hole
// lies beyond the cup (its tee near our cup), the way you'd walk a real course.
import type { HoleDef, Vec2, Vec3 } from "./holes/types";
import { holeBox } from "./Course";
import { opensOn } from "./holes/hotel/plan";
import { pubAreaOf } from "./pub/time";

/** Gap of open desert between the hole being played and its neighbours. */
export const NEIGHBOUR_GAP = 7;

export interface Neighbour {
  hole: HoleDef;
  /** Where the neighbour's own origin sits in this hole's coordinates (y is always 0). */
  offset: Vec3;
  /** Its bounding box (ravines included), already moved into this hole's coordinates. */
  box: { x1: number; z1: number; x2: number; z2: number };
  /** Its ravines, moved into this hole's coordinates (the desert needs cutting away for them). */
  pits: Vec2[][];
}

/** The hole's footprint, ravines included (they can reach past the course). */
function fullBox(hole: HoleDef) {
  const b = { ...holeBox(hole) };
  for (const pit of hole.pits ?? [])
    for (const [x, z] of pit) {
      b.x1 = Math.min(b.x1, x);
      b.x2 = Math.max(b.x2, x);
      b.z1 = Math.min(b.z1, z);
      b.z2 = Math.max(b.z2, z);
    }
  return b;
}

// The Pub's cellar and kitchen are rooms of their own: no holes next door, and they aren't seen from the bar.
const showable = (h: HoleDef | undefined): h is HoleDef =>
  !!h && h.setting !== "mine" && h.setting !== "manor" && !(h.course === "pub" && (h.pubArea ?? pubAreaOf(h.number)) === "cellar");

export function neighbourLayout(course: HoleDef[], index: number): Neighbour[] {
  const here = course[index];
  // Indoors at the mansion the rooms open one into the next: you see the one ahead, and the one you came from.
  if (here?.throughRoom) {
    return [course[index + 1], course[index - 1]]
      // (You can see down into the crypt from the foot of the stairs, but not back up them.)
      .filter((h) => h?.throughRoom && (h.storey ?? 0) === (here.storey ?? 0) && !(here.number === 11 && h.number === 10))
      .map((hole) => ({ hole, offset: [0, 0, 0] as Vec3, box: fullBox(hole), pits: [] }));
  }
  // The theatre's one building, and every hole's already drawn where it really is: the front of the house, then the
  // auditorium, with whichever act's on. (Till the show's reached the stage, that's the forest.) Backstage, under the
  // stage and in the thunder tower there's only the room you're in; from up in the flies there's the act going on below.
  if (here?.course === "theatre") {
    const shown = (n: number) =>
      here.number === 16 ? n === 15
      : here.number >= 14 && here.number !== 17 ? n === 4 || n === 5 || (n === 6 && here.number !== 18)
      : here.number > 9 || n > 9 ? false
      : here.number < 4 ? n < 4
      : here.number > 6 ? n > 3 && n < 7
      : n > 3 && n < 8;
    return course.flatMap((hole, i) => (i === index || !shown(hole.number) ? [] : [{ hole, offset: [0, 0, 0] as Vec3, box: fullBox(hole), pits: hole.pits ?? [] }]));
  }
  // Underground there's nothing to see.
  if (!showable(here)) return [];
  const box = fullBox(here);
  if (!Number.isFinite(box.x1)) return [];
  const out: Neighbour[] = [];
  // The mansion's grounds are one place (and so are the island and the space station), and every hole in them is already drawn where it really is.
  if (here.course === "haunted" || here.course === "island" || here.course === "space") {
    // (The island's big: only what's near enough to make out, and the ship and the jetty, which you can see for miles.)
    // (Nor can you make much out from one end of the station to the other.)
    const near = (h: HoleDef) => {
      if ((h.course !== "island" && h.course !== "space") || (h.course === "island" && (h.number === 4 || h.number === 6))) return true;
      const b = fullBox(h);
      return Math.hypot(Math.max(0, b.x1 - box.x2, box.x1 - b.x2), Math.max(0, b.z1 - box.z2, box.z1 - b.z2)) < (h.course === "space" ? 36 : 30);
    };
    return course
      .filter((h, i) => i !== index && showable(h) && near(h))
      .map((hole) => ({ hole, offset: [0, 0, 0] as Vec3, box: fullBox(hole), pits: hole.pits ?? [] }));
  }
  // At the hotel you're in a room, and all you can see are the ones it opens into.
  if (here.course === "hotel")
    return course
      .filter((h) => h !== here && opensOn(here.number, h.number))
      .map((hole) => ({ hole, offset: [0, 0, 0] as Vec3, box: fullBox(hole), pits: hole.pits ?? [] }));
  const place = (hole: HoleDef, ox: number, oz: number) => {
    const b = fullBox(hole);
    out.push({
      hole,
      offset: [ox, 0, oz],
      box: { x1: b.x1 + ox, x2: b.x2 + ox, z1: b.z1 + oz, z2: b.z2 + oz },
      pits: (hole.pits ?? []).map((p) => p.map(([x, z]) => [x + ox, z + oz] as Vec2)),
    });
  };
  // Out in the beer garden you can't see the holes indoors (and vice versa).
  const sameSide = (h: HoleDef) => !!h.outdoors === !!here.outdoors;
  const prev = course[index - 1];
  if (showable(prev) && sameSide(prev)) {
    const b = fullBox(prev);
    // Behind us: its cup lined up with our tee, its far (north) edge a gap behind our south edge.
    place(prev, here.tee[0] - prev.cup[0], box.z2 + NEIGHBOUR_GAP - b.z1);
  }
  const next = course[index + 1];
  if (showable(next) && sameSide(next)) {
    const b = fullBox(next);
    // Ahead: its tee lined up with our cup, its near (south) edge a gap beyond our north edge.
    place(next, here.cup[0] - next.tee[0], box.z1 - NEIGHBOUR_GAP - b.z2);
  }
  return out;
}
