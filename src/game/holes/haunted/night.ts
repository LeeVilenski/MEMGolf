// Holes 7 to 9: the library behind the ballroom, then upstairs to the picture
// gallery and the nursery at the end of it. (See plan.ts for where they stand.)
import type { FloorPiece, HoleDef, Piece, StripPiece, Vec2, Vec3, WallPiece } from "../types";
import { floor, polyFloor, walls } from "../build";
import { bank } from "./bank";
import { FLOOR_Y as Y, NIGHT } from "./plan";

const as = (f: FloorPiece, surface: FloorPiece["surface"]): FloorPiece => ({ ...f, surface });
const up = { y: Y, style: "ebony" as const };
const solid = (from: Vec2, to: Vec2, height: number, thickness: number): WallPiece => ({ kind: "wall", from, to, y: Y, height, thickness, hidden: true, style: "ebony" });
const rect = (x1: number, z1: number, x2: number, z2: number): Vec2[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const box = (x1: number, z1: number, x2: number, z2: number, height: number) => {
  const c = rect(x1 + 0.1, z1 + 0.1, x2 - 0.1, z2 - 0.1);
  return c.map((p, i) => solid(p, c[(i + 1) % 4], height, 0.2));
};

/** A gap to leave in a wall, about `at`; the way through it runs along `axis`. (Something hidden still stops the ball.) */
const gapIn = (at: Vec3, axis: "x" | "z", width: number): StripPiece => {
  const [dx, dz] = axis === "x" ? [1, 0] : [0, 1];
  return { kind: "strip", from: [at[0] - dx, at[1], at[2] - dz], to: [at[0] + dx, at[1], at[2] + dz], width };
};

// ------------------------------------------------------------------ 7. The Secret Passage

const L = NIGHT.library;
/** A spot in the library: feet east of its west wall, feet south of its north wall. */
const lib = (x: number, z: number): Vec2 => [L.x1 + x, L.z1 + z];
const lib3 = (x: number, z: number, y = Y): Vec3 => [L.x1 + x, y, L.z1 + z];
const ROWS = [6.9, 13.8];
/** Bookcases too tall to hop over. */
const shelf = (x1: number, x2: number, z: number): Piece[] => [solid(lib(x1, z), lib(x2, z), 2.3, 0.7), { kind: "bookcase", from: lib(x1, z), to: lib(x2, z), y: Y, height: 2.3, depth: 0.7 }];
const strike = { period: 15, on: 5, phase: 0.45 };
/** The shelves along the west wall stand this far out, on a plinth this high. */
const CASE = 0.6;
/** The book that isn't one: on the line west from the second bank. */
export const BOOK_Z = 8.4;
/** The way out of the passage, in the north wall. */
export const WAY_OUT = 8;
/** A corner of the room cut off by a low bookcase, to bank off: the two ends of its front. */
const nook = (cornerX: number, cornerZ: number, size: number, north: boolean): Piece[] => {
  const a = lib(cornerX, cornerZ + (north ? size : -size));
  const b = lib(cornerX - size, cornerZ);
  return [
    { ...solid(a, b, 1.15, 0.2), style: "shield" },
    { kind: "hauntprop", item: "nook", at: lib3(cornerX, cornerZ), rotation: north ? Math.PI / 2 : 0, size },
  ];
};

const passage: HoleDef = {
  id: "haunted-7",
  course: "haunted",
  number: 7,
  name: "The Secret Passage",
  par: 4,
  tee: lib3(3, 18),
  cup: lib3(11.5, 3),
  teeAim: lib3(14, 17.6),
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  wallStyle: "ebony",
  flyover: [lib3(13.2, 17.2), lib3(13.4, 9.6), lib3(3, 9.4), lib3(2.6, 4)],
  parSign: { at: lib3(7.6, 20.85, Y + 0.58), rotation: -2.2, post: 1.5, side: -1 },
  // Between the two banks: it has to be used on the way across to the far wall.
  fixedPowerups: [{ at: lib3(13.8, 12.6), kind: "spring", keep: true }],
  powerups: [lib3(2.4, 5), lib3(5.6, 11.8)],
  shortcutHint: "One of the books in the middle of the room, along the far wall, has a keyhole in its spine. Go off both corner banks, picking up the Spring between them, and jump to hit it: the bookcase spins round, and there's a passage behind.",
  pieces: [
    as(floor(L.x1, L.z1, L.x2, L.z2, Y), "study"),
    // (Not across the bookcase that opens, or the way out.)
    ...walls(rect(L.x1, L.z1, L.x2, L.z2), { ...up, height: 0.6, closed: true, cut: [gapIn(lib3(0, BOOK_Z), "x", 3.1), gapIn(lib3(WAY_OUT, 0), "z", 1.3)] }),
    solid(lib(WAY_OUT - 0.9, 0), lib(WAY_OUT + 0.9, 0), 0.6, 0.34),
    ...shelf(0, 4.2, ROWS[1]),
    ...shelf(8.4, 11.6, ROWS[1]),
    ...shelf(4.4, 7.8, ROWS[0]),
    ...shelf(11.8, 16, ROWS[0]),
    { kind: "bookdoor", hinge: lib3(4.2, ROWS[1]), length: 4.2, open: 1.5, strike },
    { kind: "bookdoor", hinge: lib3(11.8, ROWS[0]), length: 4, flip: true, open: 1.5, strike },
    // Two corners to go round: a bank in each.
    ...nook(15.83, 20.83, 4.9, false),
    ...nook(15.83, 7.2, 3.1, true),
    // All along the west wall: books, one of them not.
    solid(lib(CASE / 2, 0), lib(CASE / 2, 21), 2.4, CASE),
    {
      kind: "goldbook",
      at: lib3(CASE, BOOK_Z),
      facing: 1,
      half: 0.14,
      high: [0.6, 1.6],
      minHit: 3.2,
      strike,
      view: { from: lib3(-6.5, -7, Y + 9), look: lib3(1.5, 2, Y) },
      path: [lib3(-0.9, BOOK_Z), lib3(-2.4, BOOK_Z - 1), lib3(-2.4, -0.4), lib3(-1, -1.9), lib3(WAY_OUT - 1, -1.9), lib3(WAY_OUT, -1), lib3(WAY_OUT, 0.5)],
    },
    { kind: "passage", points: [lib(-0.3, BOOK_Z), lib(-1.2, BOOK_Z), lib(-2.4, BOOK_Z - 1.1), lib(-2.4, -0.5), lib(-1, -1.9), lib(WAY_OUT - 1, -1.9), lib(WAY_OUT, -1), lib(WAY_OUT, -0.1)], y: Y, width: 1.5 },
    // A globe on a stand, in the middle of everything.
    { kind: "post", at: lib3(7.9, 10.6), radius: 0.62, height: 1.4, style: "pump", hidden: true },
    { kind: "hauntprop", item: "globe", at: lib3(7.9, 10.6) },
    { kind: "hauntmover", item: "ladder", from: lib3(1.45, 10.6), to: lib3(1.45, 12.6), period: 7 },
  ],
};

// ------------------------------------------------------------------ 8. The Portrait Gallery

const G = NIGHT.gallery;
const gal = (x: number, z: number): Vec2 => [G.x1 + x, G.z1 + z];
const gal3 = (x: number, z: number, y = Y): Vec3 => [G.x1 + x, y, G.z1 + z];
/** Clockwise from the south-west corner. (Rooms.tsx hangs its walls on the same line.) */
export const GALLERY: Vec2[] = [gal(0, 26.1), gal(0, 11.3), gal(20, 11.3), gal(20, 5.4), gal(9.8, 5.4), gal(9.8, 0), gal(24.6, 0), gal(24.6, 15.9), gal(4.6, 15.9), gal(4.6, 26.1)];
/** The one that opens. */
export const DOOR_AT = 8.8;
const portrait = (x: number, z: number, facing: 1 | -1, who: number, more: object = {}): Piece => ({ kind: "portrait", at: gal3(x, z + facing * 0.17), facing, width: 1.9, who, ...more });
const chute = gal3(2.3, 24.6);
/**
 * The bust's plinth stands cornerwise: the face the ball comes off. It's turned
 * so that a ball straight up from the tee goes off it into the bare wall; one
 * that's come off the wall on the right first goes to the door.
 */
const BUST_AT = [0.42, 14.62];
const BUST_YAW = 1.228;
const BUST = [1, -1].map((s): Vec2 => gal(BUST_AT[0] + Math.sin(BUST_YAW) * 0.26 - s * Math.cos(BUST_YAW) * 0.76, BUST_AT[1] + Math.cos(BUST_YAW) * 0.26 + s * Math.sin(BUST_YAW) * 0.76)) as [Vec2, Vec2];

const gallery: HoleDef = {
  id: "haunted-8",
  course: "haunted",
  number: 8,
  name: "The Portrait Gallery",
  par: 4,
  tee: chute,
  cup: gal3(13.3, 2.4),
  teeAim: gal3(2.3, 15),
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  storey: 1,
  wallStyle: "ebony",
  flyover: [gal3(2.1, 13.6), gal3(14, 14.2), gal3(23, 14.4), gal3(23, 6)],
  parSign: { at: gal3(4.6, 21.6, Y + 0.58), rotation: -0.4, post: 1.5, side: -1 },
  powerups: [gal3(12.4, 13.6), gal3(22.3, 8.6)],
  shortcutHint: "Every portrait watches the ball but one: he's a door, and the bust is his latch. Come off the right-hand wall on to the front of the bust, and off that into him before he shuts again.",
  pieces: [
    as(polyFloor(GALLERY, Y), "hall"),
    ...walls(GALLERY, { ...up, height: 0.6, closed: true, cut: [gapIn(gal3(DOOR_AT, 11.3), "z", 1.5), gapIn(gal3(12.5, 5.4), "z", 1.3)] }),
    solid(gal(11.6, 5.4), gal(13.4, 5.4), 0.6, 0.34),
    solid(gal(DOOR_AT - 1.2, 11.3), gal(DOOR_AT + 1.2, 11.3), 1.2, 0.34),
    ...bank(gal(24.6, 15.9), -1, -1, 3.4, "urn"),
    ...bank(gal(24.6, 0), -1, 1, 3.6, "urn"),
    portrait(2.3, 11.3, 1, 0),
    portrait(DOOR_AT, 11.3, 1, 1, {
      latch: BUST,
      path: [gal3(DOOR_AT, 10.4), gal3(DOOR_AT + 0.4, 9.2), gal3(12, 7), gal3(12.5, 5)],
    }),
    portrait(13.3, 11.3, 1, 2),
    portrait(17.9, 11.3, 1, 3),
    portrait(8.4, 15.9, -1, 4),
    portrait(13, 15.9, -1, 5),
    portrait(17.8, 15.9, -1, 6),
    { kind: "passage", points: [gal(DOOR_AT, 11), gal(DOOR_AT + 0.4, 9.2), gal(12, 7), gal(12.5, 5.6)], y: Y, width: 1.6 },
    { ...solid(BUST[0], BUST[1], 1.2, 0.2), style: "shield" },
    solid(BUST[1], [G.x1, BUST[1][1]], 1.2, 0.2),
    { kind: "hauntprop", item: "bust", at: gal3(BUST_AT[0], BUST_AT[1]), rotation: BUST_YAW },
  ],
};

// ------------------------------------------------------------------ 9. The Nursery

const N = NIGHT.nursery;
const nur = (x: number, z: number): Vec2 => [N.x1 + x, N.z1 + z];
const nur3 = (x: number, z: number, y = Y): Vec3 => [N.x1 + x, y, N.z1 + z];
/** A row of alphabet blocks. */
const blocks = (x1: number, x2: number, z: number): Piece[] => [solid(nur(x1, z), nur(x2, z), 0.9, 0.9), { kind: "blocks", from: nur(x1, z), to: nur(x2, z), y: Y, size: 0.9 }];

const nursery: HoleDef = {
  id: "haunted-9",
  course: "haunted",
  number: 9,
  name: "The Nursery",
  par: 4,
  tee: nur3(2.4, 18.4),
  cup: nur3(16, 3.4),
  teeAim: nur3(8, 15.6),
  noScenery: true,
  setting: "manor",
  throughRoom: true,
  storey: 1,
  wallStyle: "ebony",
  flyover: [nur3(16, 17.8), nur3(16.4, 10.6), nur3(3.4, 10), nur3(3, 4)],
  parSign: { at: nur3(5.8, 20.5, Y + 0.58), rotation: -2, post: 1.5, side: -1 },
  powerups: [nur3(16.6, 17.8), nur3(2.6, 6.6)],
  shortcutHint: "Roll into the jack-in-the-box just as he springs up. He throws the ball right over the room and down the dolls' house chimney.",
  pieces: [
    as(floor(N.x1, N.z1, N.x2, N.z2, Y), "playroom"),
    ...walls(rect(N.x1, N.z1, N.x2, N.z2), { ...up, height: 0.6, closed: true, chamfer: 0.8 }),
    ...blocks(0, 12.6, 14),
    ...blocks(6.4, 19, 6.8),
    ...bank(nur(19, 20.5), -1, -1, 3.6, "toys"),
    ...bank(nur(19, 7.25), -1, 1, 2.8, "toys"),
    ...bank(nur(0, 13.55), 1, -1, 2.8, "toys"),
    ...bank(nur(0, 0), 1, 1, 3.2, "toys"),
    {
      kind: "jack",
      at: nur3(7.9, 15.75),
      size: 1.5,
      period: 3.6,
      rise: 0.11,
      up: 1.3,
      chest: nur3(11.1, 15.7),
      out: nur3(11.1, 18.1),
      chimney: nur3(16.75, 1.5, Y + 3.9),
      door: nur3(16, 2.2),
    },
    { kind: "post", at: nur3(7.9, 15.75), radius: 0.85, height: 1.4, style: "pump", hidden: true },
    ...box(N.x1 + 9.7, N.z1 + 14.75, N.x1 + 12.5, N.z1 + 16.6, 1.2),
    { kind: "train", at: nur3(10.5, 10.4), rx: 5.8, rz: 1.9, cars: 4, period: 11 },
    { kind: "hauntmover", item: "horse", from: nur3(4.2, 4.1), to: nur3(6, 4.1), period: 3.4 },
    { kind: "hauntprop", item: "dollshouse", at: nur3(16, 1.35) },
    ...box(N.x1 + 14.3, N.z1 + 0.5, N.x1 + 17.7, N.z1 + 2.2, 1.6),
  ],
};

export const NIGHT_HOLES: HoleDef[] = [passage, gallery, nursery];
