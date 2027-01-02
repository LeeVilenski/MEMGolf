"use client";

import { funnelTexture } from "./groundTextures";
import { asStatic } from "./Static";
// Course pieces added for the Wild West rework: grounded floors (any outline),
// curved/banked paths, sand bunkers, jump pads, dust devils, swinging doors,
// western buildings, and extra decor.
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  CoefficientCombineRule,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
  TrimeshCollider,
  useBeforePhysicsStep,
  type RapierRigidBody,
  type RapierCollider,
} from "@react-three/rapier";
import type {
  HoleDef,
  BuildingPiece,
  DoorPiece,
  DustDevilPiece,
  FloorPiece,
  JumpPadPiece,
  PathPiece,
  SandPiece,
  StripPiece,
  Vec2,
} from "./holes/types";
import type { LieOfLand } from "./holes/types";
import { landRise } from "./holes/contours";
import { slateTexture, aisleTexture, atticTexture, labTexture, tombsTexture, driveTexture, graveyardTexture, hallTexture, mossTexture, porchTexture, clothTexture, flagsTexture, parquetTexture, playroomTexture } from "./haunted/textures";
import { beachTexture, deckTexture, basaltTexture, lavaTexture, cragTexture, cliffTexture, templeTexture, duneTexture, mudTexture, riverbedTexture, trailTexture, wetSandTexture } from "./island/textures";
import { HOTEL_TOPS, facadeTexture } from "./hotel/textures";
import { STATION, baggageTexture, gravdeckTexture, gripTexture, loungeTexture, platingTexture } from "./space/textures";
import { IronGate } from "./haunted/IronGate";
import { PALETTE, SANDSTONE, surfaceMaterial, toon, toonMap } from "./materials";
import {
  baizeTexture,
  bandTexture,
  barTopTexture,
  dripTrayTexture,
  towelTexture,
  boardsTexture,
  checkerTexture,
  dirtTexture,
  ledgeTexture,
  plankTexture,
  repeated,
  sandTexture,
  shingleTexture,
  sidingTexture,
  signTexture,
  wearTexture,
} from "./textures";
import { brassTexture, carpetTexture, fenderTopTexture, fretworkTexture, cushionTexture, flagstoneTexture, matTexture, oakTexture, pubFloorTexture, rugTexture, slickTexture } from "./pub/textures";
import { ThemeContext } from "./showcase";
import { mapleTexture } from "./pub/corner/textures";
import { cellarWallTexture, cupboardTexture, steelTexture } from "./pub/cellarTextures";
import { CUP_DEPTH, CUP_RADIUS, DESERT_Y, PHYSICS_STEP } from "./constants";
import { OBSTACLE_GROUPS, SURFACE_GROUPS } from "./groups";
import { camberDrop, inLipGap, devilAt, pathSamples, pointInPoly, sandDepth, stripRise, surfaceOf } from "./ballRules";
import { gameRefs } from "./refs";
import { role } from "./online/role";
import { washerTexture } from "./pub/gardenPieces";
import { lawnTexture } from "./pub/gardenTextures";
import { arenaTexture, catwalkTexture, cellarTexture, circleTexture, coirTexture, corridorTexture, counterTexture, forestTexture, glassTexture, linoTexture, marbleTexture, panelTexture, pavingTexture, pitTexture, plushTexture, quayTexture, shopfloorTexture, stageTexture, starsTexture, terraceTexture, treadTexture, wetBlueTexture, wetRedTexture } from "./theatre/textures";
import { useKinematicTrack } from "./kinematics";
import { useGame } from "./store";
import { skyLook } from "./timeOfDay";

/** Planks are drawn this far above their collider, so they never flicker against felt they lie on. */
export const PLANK_LIFT = 0.004;
/** Draws nothing (for the flat cap of a floor whose top is drawn separately). */
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
const FELT = { friction: 0.8, restitution: 0.05 };
const BUMPER = { friction: 0.1, restitution: 0.85 };
/** Rapier TriMeshFlags.FIX_INTERNAL_EDGES: no bumps where triangles meet. */
const FIX_INTERNAL_EDGES = 144;

function meshArrays(g: THREE.BufferGeometry) {
  const geo = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]);
  return {
    vertices: Float32Array.from(geo.attributes.position.array as ArrayLike<number>),
    indices: Uint32Array.from(geo.index!.array as ArrayLike<number>),
  };
}

const flush = new WeakMap<THREE.Material, THREE.Material>();
/** A material for sides that walls hang flush over: the wall always shows, not a flicker of both. */
function behindWalls(m: THREE.Material) {
  let f = flush.get(m);
  if (!f) {
    f = m.clone();
    f.polygonOffset = true;
    f.polygonOffsetFactor = 1;
    f.polygonOffsetUnits = 2;
    flush.set(m, f);
  }
  return f;
}

/** Side material for floors and ramps: sandstone in the desert, dark panelled oak in the pub. */
function useSandstone() {
  const theme = useContext(ThemeContext);
  return useMemo(() => (theme === "hotel" ? toon("#9a8f86") : theme === "theatre" ? toonMap(repeated(panelTexture(), 0.5, 0.5)) : theme === "space" ? toon("#8d99bd") : theme === "island" ? toonMap(repeated(duneTexture(), 0.4, 0.4)) : theme === "haunted" ? toonMap(repeated(graveyardTexture(), 0.5, 0.8)) : theme === "pub" ? toonMap(oakTexture()) : toonMap(bandTexture(SANDSTONE))), [theme]);
}

/** Floor outline in world (x, z). */
export function floorOutline(p: FloorPiece): Vec2[] {
  if (p.shape) return p.shape;
  const [cx, , cz] = p.center;
  const [w, d] = p.size;
  return [
    [cx - w / 2, cz - d / 2],
    [cx + w / 2, cz - d / 2],
    [cx + w / 2, cz + d / 2],
    [cx - w / 2, cz + d / 2],
  ];
}

/** Is it laid over another floor at the same height? */
const LAID = new Set(["driptray", "towel", "mat", "grip", "matting", "compost", "goo", "pasture"]);
const laidOver = (p: FloorPiece) => LAID.has(p.surface ?? "") || (p.surface === "dust" && p.roll === 8);

/** Is the cup at this floor's height (there, if it slopes)? */
const cupLevel = (f: FloorPiece, cup: [number, number, number]) => Math.abs(cup[1] - f.center[1] - landRise(f.land, cup[0], cup[2])) < 0.01;

/** The outline with points every so often along its sides, for a floor that bends. */
function bendable(o: Vec2[]): Vec2[] {
  return o.flatMap((a, i) => {
    const b = o[(i + 1) % o.length];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n] as Vec2);
  });
}

function containsCup(piece: FloorPiece, cup: [number, number, number]) {
  if (!cupLevel(piece, cup)) return false;
  if (piece.shape) return pointInPoly(piece.shape, cup[0], cup[2]);
  const [cx, , cz] = piece.center;
  const [w, d] = piece.size;
  return Math.abs(cup[0] - cx) < w / 2 - CUP_RADIUS - 0.05 && Math.abs(cup[2] - cz) < d / 2 - CUP_RADIUS - 0.05;
}

const BUNKER_SEG = 40;
const BUNKER_RINGS = 7;

/** Points round a bunker's rim (world x, z). */
export function bunkerRim(b: SandPiece): Vec2[] {
  const c = Math.cos(b.rotation ?? 0);
  const s = Math.sin(b.rotation ?? 0);
  return Array.from({ length: BUNKER_SEG }, (_, i) => {
    const a = (i / BUNKER_SEG) * Math.PI * 2;
    const lx = Math.cos(a) * b.radii[0];
    const lz = Math.sin(a) * b.radii[1];
    return [b.at[0] + lx * c + lz * s, b.at[2] - lx * s + lz * c] as Vec2;
  });
}

/** Is this bunker dug into this floor (whole rim on it, clear of the cup)? */
export function bunkerOnFloor(b: SandPiece, f: FloorPiece, cup: [number, number, number]) {
  if (sandDepth(b) <= 0 || Math.abs(b.at[1] - f.center[1]) > 0.01) return false;
  const o = floorOutline(f);
  const rim = bunkerRim(b);
  if (!rim.every(([x, z]) => pointInPoly(o, x, z))) return false;
  if (cupLevel(f, cup)) {
    const c = Math.cos(-(b.rotation ?? 0));
    const s2 = Math.sin(-(b.rotation ?? 0));
    const lx = (cup[0] - b.at[0]) * c - (cup[2] - b.at[2]) * s2;
    const lz = (cup[0] - b.at[0]) * s2 + (cup[2] - b.at[2]) * c;
    const grow = CUP_RADIUS + 0.1;
    if ((lx / (b.radii[0] + grow)) ** 2 + (lz / (b.radii[1] + grow)) ** 2 < 1) return false;
  }
  return true;
}

/**
 * How far a bowl's collider carries on, level, past its rim and over the floor
 * round it. Two meshes that only meet edge to edge don't hold up a ball lying
 * exactly on the seam: it drops through, is put back on top, and drops again,
 * for ever.
 */
const BUNKER_LAP = 0.06;

/** Lift a mesh's points on to sloping ground (points relative to world x, z of `ox`, `oz`, turned by `rot`). */
function lay(v: number[], land: LieOfLand | undefined, ox: number, oz: number, rot = 0) {
  if (!land) return;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < v.length; i += 3) v[i + 1] += landRise(land, ox + v[i] * c + v[i + 2] * s, oz - v[i] * s + v[i + 2] * c);
}

/**
 * How light the ground is at each point, so hills and hollows show: bright on the side facing
 * the light and along the tops, dark on the far side and down in the dips.
 */
function shade(land: LieOfLand, v: ArrayLike<number>, ox: number, oz: number) {
  const out: number[] = [];
  if (land.tilted) {
    // A tilt's too gentle for that to show: a shadow along the foot of it, and light at the top.
    // (Leaving out the level bit round the cup, which would be a blot in the middle.)
    const plain = { ...land, cup: [1e6, 1e6] as Vec2 };
    const top = land.contours.reduce((m, c) => Math.max(m, c.rise), 0.01);
    for (let i = 0; i < v.length; i += 3) {
      const u = Math.min(1, Math.max(0, landRise(plain, v[i] + ox, v[i + 2] + oz) / top));
      const k = Math.max(0.3, 1 + 0.45 * u - 0.65 * land.tilted * Math.sin(Math.PI * Math.min(1, u / 0.6)));
      out.push(k, k, k);
    }
    return out;
  }
  // (A big hill's no lighter on top than a small one, or the light up there would hide the shadow on its far side.)
  const high = 0.9 * Math.min(1, 0.3 / land.contours.reduce((m, c) => Math.max(m, c.rise), 0.3));
  const e = 0.08;
  for (let i = 0; i < v.length; i += 3) {
    const [x, z] = [v[i] + ox, v[i + 2] + oz];
    const gx = (landRise(land, x + e, z) - landRise(land, x - e, z)) / (2 * e);
    const gz = (landRise(land, x, z + e) - landRise(land, x, z - e)) / (2 * e);
    const k = Math.min(1.45, Math.max(0.45, 1 + (gx * 0.8 + gz * 0.6) * 2 + landRise(land, x, z) * high));
    out.push(k, k, k);
  }
  return out;
}

/** A bunker's bowl (in floor-local coordinates: origin at the floor centre top), with a level rim this wide (for the collider). */
function bunkerBowl(b: SandPiece, cx: number, cy: number, cz: number, lap = 0) {
  const depth = sandDepth(b);
  const c = Math.cos(b.rotation ?? 0);
  const s = Math.sin(b.rotation ?? 0);
  const v: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  // Centre vertex, then rings from the middle outwards; the last ring is the rim.
  v.push(b.at[0] - cx, b.at[1] - cy - depth, b.at[2] - cz);
  uv.push(0.5, 0.5);
  const rings = lap > 0 ? BUNKER_RINGS + 1 : BUNKER_RINGS;
  for (let r = 1; r <= rings; r++) {
    const t = Math.min(1, r / BUNKER_RINGS);
    const out = r > BUNKER_RINGS ? lap : 0;
    const u = 1 - t * t;
    const y = -depth * u * u;
    for (let i = 0; i < BUNKER_SEG; i++) {
      const a = (i / BUNKER_SEG) * Math.PI * 2;
      const lx = Math.cos(a) * (b.radii[0] * t + out);
      const lz = Math.sin(a) * (b.radii[1] * t + out);
      v.push(b.at[0] + lx * c + lz * s - cx, b.at[1] - cy + y, b.at[2] - lx * s + lz * c - cz);
      uv.push(0.5 + (Math.cos(a) * t) / 2, 0.5 + (Math.sin(a) * t) / 2);
    }
  }
  const ring = (r: number, i: number) => 1 + (r - 1) * BUNKER_SEG + (i % BUNKER_SEG);
  for (let i = 0; i < BUNKER_SEG; i++) idx.push(0, ring(1, i + 1), ring(1, i));
  for (let r = 1; r < rings; r++)
    for (let i = 0; i < BUNKER_SEG; i++) {
      const a = ring(r, i);
      const b2 = ring(r, i + 1);
      const c2 = ring(r + 1, i);
      const d = ring(r + 1, i + 1);
      idx.push(a, b2, d, a, d, c2);
    }
  lay(v, b.land, cx, cz);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // Face up whichever way the ellipse was wound.
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (n.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

/** Clip polygon `poly` to the axis-aligned box (Sutherland–Hodgman: the box is the convex clipper). */
function clipToBox(poly: THREE.Vector2[], x1: number, y1: number, x2: number, y2: number) {
  let out = poly;
  const edges: [(p: THREE.Vector2) => boolean, (a: THREE.Vector2, b: THREE.Vector2) => THREE.Vector2][] = [
    [(p) => p.x >= x1, (a, b) => new THREE.Vector2(x1, a.y + ((b.y - a.y) * (x1 - a.x)) / (b.x - a.x))],
    [(p) => p.x <= x2, (a, b) => new THREE.Vector2(x2, a.y + ((b.y - a.y) * (x2 - a.x)) / (b.x - a.x))],
    [(p) => p.y >= y1, (a, b) => new THREE.Vector2(a.x + ((b.x - a.x) * (y1 - a.y)) / (b.y - a.y), y1)],
    [(p) => p.y <= y2, (a, b) => new THREE.Vector2(a.x + ((b.x - a.x) * (y2 - a.y)) / (b.y - a.y), y2)],
  ];
  for (const [inside, cut] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i];
      const b = src[(i + 1) % src.length];
      const ia = inside(a);
      const ib = inside(b);
      if (ia) out.push(a);
      if (ia !== ib) out.push(cut(a, b));
    }
    if (out.length < 3) return [];
  }
  return out;
}

/**
 * The collider for a flat floor top with holes in it (cup, bunkers), built
 * from a grid of small, well-shaped triangles. One big triangulation of the
 * outline round the holes is all long slivers, and the physics engine
 * mishandles a ball rolling over those: it could stop dead and sink into the
 * floor. Each hole sits in its own little grid-aligned box, triangulated round
 * it. Shape space in (x, y); out in floor-local (x, 0, -y).
 *
 * `ringed`: the first hole is a cup in a bowl, where a ball comes to rest
 * against the rim from every side. Rings of near-square triangles round that
 * one, as even the few slivers that are left let it sink.
 *
 * `bends`: the top will be moved up and down to follow slopes, so the boxes
 * share every point along their edges with the cells next to them (or it cracks open there).
 */
function gridTop(outline: THREE.Vector2[], holes: THREE.Vector2[][], cell = 0.3, ringed?: { x: number; y: number; r: number }, bends = false) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of outline) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const nx = Math.max(1, Math.ceil((maxX - minX) / cell));
  const ny = Math.max(1, Math.ceil((maxY - minY) / cell));
  const gx = (i: number) => minX + ((maxX - minX) * i) / nx;
  const gy = (j: number) => minY + ((maxY - minY) * j) / ny;
  // Each hole's box, snapped out to grid lines with a cell of margin; overlapping boxes merge.
  type Box = { i1: number; j1: number; i2: number; j2: number; holes: THREE.Vector2[][] };
  const overlaps = (A: Box, B: Box) => A.i1 < B.i2 && B.i1 < A.i2 && A.j1 < B.j2 && B.j1 < A.j2;
  let first: Box | null = null;
  let boxes: Box[] = holes.map((h, k) => {
    let a = Infinity;
    let b = Infinity;
    let c = -Infinity;
    let d = -Infinity;
    for (const p of h) {
      a = Math.min(a, p.x);
      b = Math.min(b, p.y);
      c = Math.max(c, p.x);
      d = Math.max(d, p.y);
    }
    const ci = (x: number) => ((x - minX) / (maxX - minX)) * nx;
    const cj = (y: number) => ((y - minY) / (maxY - minY)) * ny;
    const box = (margin: number): Box => ({
      i1: Math.max(0, Math.floor(ci(a)) - margin),
      j1: Math.max(0, Math.floor(cj(b)) - margin),
      i2: Math.min(nx, Math.ceil(ci(c)) + margin),
      j2: Math.min(ny, Math.ceil(cj(d)) + margin),
      holes: [h],
    });
    // (Right by the cup it goes without: merged with this one, the cup would lose its rings.)
    if (k === 0) return (first = box(1));
    return ringed && first && overlaps(first, box(1)) ? box(0) : box(1);
  });
  for (let merged = true; merged; ) {
    merged = false;
    outer: for (let a = 0; a < boxes.length; a++)
      for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a];
        const B = boxes[b];
        if (overlaps(A, B)) {
          boxes[a] = { i1: Math.min(A.i1, B.i1), j1: Math.min(A.j1, B.j1), i2: Math.max(A.i2, B.i2), j2: Math.max(A.j2, B.j2), holes: [...A.holes, ...B.holes] };
          boxes = boxes.filter((_, k) => k !== b);
          merged = true;
          break outer;
        }
      }
  }
  const inBox = (i: number, j: number) => boxes.some((b) => i >= b.i1 && i < b.i2 && j >= b.j1 && j < b.j2);
  const vs: number[] = [];
  const is: number[] = [];
  const add = (poly: THREE.Vector2[], hs: THREE.Vector2[][] = []) => {
    if (poly.length < 3) return;
    const tris = THREE.ShapeUtils.triangulateShape(poly, hs);
    const pts = [...poly, ...hs.flat()];
    const base = vs.length / 3;
    for (const p of pts) vs.push(p.x, 0, -p.y);
    // Wind them to face up (+y) once mapped to (x, 0, -y).
    for (const [a, b, c] of tris) {
      const A = pts[a];
      const B = pts[b];
      const C = pts[c];
      const ccw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
      if (ccw) is.push(base + a, base + b, base + c);
      else is.push(base + a, base + c, base + b);
    }
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      if (inBox(i, j)) continue;
      add(clipToBox(outline, gx(i), gy(j), gx(i + 1), gy(j + 1)));
    }
  /** A box's outline with the grid's points put in along its sides. */
  const gridded = (poly: THREE.Vector2[], b: Box) => {
    if (!bends) return poly;
    const near = (p: number, q: number) => Math.abs(p - q) < 1e-6;
    return poly.flatMap((p, k) => {
      const q = poly[(k + 1) % poly.length];
      const mid: THREE.Vector2[] = [];
      if (near(p.x, q.x) && (near(p.x, gx(b.i1)) || near(p.x, gx(b.i2)))) {
        for (let j = b.j1; j <= b.j2; j++) if ((gy(j) - p.y) * (q.y - gy(j)) > 1e-9) mid.push(new THREE.Vector2(p.x, gy(j)));
      } else if (near(p.y, q.y) && (near(p.y, gy(b.j1)) || near(p.y, gy(b.j2)))) {
        for (let i = b.i1; i <= b.i2; i++) if ((gx(i) - p.x) * (q.x - gx(i)) > 1e-9) mid.push(new THREE.Vector2(gx(i), p.y));
      }
      return [p, ...mid.sort((m, n) => m.distanceToSquared(p) - n.distanceToSquared(p))];
    });
  };
  for (const b of boxes) {
    if (!ringed || b.holes.length > 1 || b.holes[0] !== holes[0]) {
      add(gridded(clipToBox(outline, gx(b.i1), gy(b.j1), gx(b.i2), gy(b.j2)), b), b.holes);
      continue;
    }
    const { x, y, r } = ringed;
    const [x1, y1, x2, y2] = [gx(b.i1) - x, gy(b.j1) - y, gx(b.i2) - x, gy(b.j2) - y];
    const corners = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([a, c]) => Math.atan2(c, a));
    const angles = Array.from({ length: 24 }, (_, i) => -Math.PI + ((i + 0.5) / 24) * Math.PI * 2);
    for (const c of corners) {
      const near = angles.reduce((best, a, i) => (Math.abs(a - c) < Math.abs(angles[best] - c) ? i : best), 0);
      angles[near] = c;
    }
    const at = (a: number, k: number) => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const edge = Math.min(c ? (c > 0 ? x2 : x1) / c : Infinity, s ? (s > 0 ? y2 : y1) / s : Infinity);
      const l = r * (edge / r) ** k;
      return new THREE.Vector2(x + c * l, y + s * l);
    };
    const RINGS = 5;
    if (bends) {
      // Out to the grid's own points round the box, with twice as many round the rings inside.
      const rim = gridded([[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([a, c]) => new THREE.Vector2(x + a, y + c)), b);
      const way = rim.map((p) => Math.atan2(p.y - y, p.x - x));
      const spokes = way.flatMap((a, i) => {
        const turn = way[(i + 1) % way.length] - a;
        return [a, a + (turn < 0 ? turn + Math.PI * 2 : turn) / 2];
      });
      const ring = (i: number, k: number) => at(spokes[i % spokes.length], k / RINGS);
      for (let i = 0; i < spokes.length; i++)
        for (let k = 0; k < RINGS - 1; k++) {
          add([ring(i, k), ring(i, k + 1), ring(i + 1, k + 1)]);
          add([ring(i, k), ring(i + 1, k + 1), ring(i + 1, k)]);
        }
      rim.forEach((p, i) => {
        const q = rim[(i + 1) % rim.length];
        const [u, m, v] = [ring(2 * i, RINGS - 1), ring(2 * i + 1, RINGS - 1), ring(2 * i + 2, RINGS - 1)];
        add([u, p, m]);
        add([m, p, q]);
        add([m, q, v]);
      });
      continue;
    }
    for (let k = 0; k < RINGS; k++)
      angles.forEach((a, i) => {
        const n = angles[(i + 1) % angles.length];
        const [p, q, u, v] = [at(a, k / RINGS), at(a, (k + 1) / RINGS), at(n, (k + 1) / RINGS), at(n, k / RINGS)];
        add([p, q, u]);
        add([p, u, v]);
      });
  }
  return { vertices: Float32Array.from(vs), indices: Uint32Array.from(is) };
}

/**
 * A floor: the playing surface on a solid sandstone plinth that runs right
 * down to the desert, so the course sits in the landscape instead of floating
 * over it. Any outline; a green gets a real hole cut for the cup.
 */
export function Floor({ piece, cup, bunkers = [] }: { piece: FloorPiece; cup: [number, number, number]; bunkers?: SandPiece[] }) {
  const [cx, cy, cz] = piece.center;
  const panelled = useSandstone();
  // Raised cellar steps are stone all the way down; steel kitchen counters stand on cupboards.
  const pubSide = useMemo(
    () =>
      piece.surface === "stone" && cy > 0.05
        ? toonMap(repeated(cellarWallTexture(), 0.5, 0.5), "#cfc8bb")
        : piece.surface === "steel"
          ? toonMap(repeated(cupboardTexture(), 1.25, 1.25))
          : (piece.surface === "suite" || piece.surface === "roofing" || piece.surface === "helipad") && cy > 5
            ? toonMap(repeated(facadeTexture(), 0.3, 0.3))
            : null,
    [piece.surface, cy],
  );
  const rock = useMemo(() => (piece.rock ? toonMap(repeated(cragTexture(), 0.2, 0.2), piece.rock) : null), [piece.rock]);
  const side = pubSide ?? rock ?? panelled;
  const hasCup = containsCup(piece, cup);
  const outline = useMemo(() => (piece.land ? bendable(floorOutline(piece)) : floorOutline(piece)), [piece]);
  const surface = piece.surface ?? "felt";
  // Shape space: x = world x - cx, y = -(world z - cz).
  const hx = cup[0] - cx;
  const hz = cup[2] - cz;
  const hy = cup[1] - cy;

  const { geom, top, topGeom, wall, bowls, bowlMeshes } = useMemo(() => {
    const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x - cx, -(z - cz))));
    if (hasCup) {
      const hole = new THREE.Path();
      hole.absarc(hx, -hz, CUP_RADIUS, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    for (const b of bunkers) shape.holes.push(new THREE.Path(bunkerRim(b).map(([x, z]) => new THREE.Vector2(x - cx, -(z - cz)))));
    for (const [px, pz, pr] of piece.holes ?? []) {
      const h = new THREE.Path();
      h.absarc(px - cx, -(pz - cz), pr, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
    const depth = piece.thickness ?? cy - DESERT_Y + 0.02;
    // (The grid puts its own points along the sides. The outline's extra ones, for a floor that bends, land a rounding
    // error away from them: triangles with no area all along the edge, which kicked balls rolling on or off it sideways.)
    const plain = piece.land ? floorOutline(piece).map(([x, z]) => new THREE.Vector2(x - cx, -(z - cz))) : shape.getPoints(48);
    const outlines = [plain, shape.holes.map((h) => h.getPoints(48))] as const;
    for (const c of piece.cuts ?? []) shape.holes.push(new THREE.Path(c.map(([x, z]) => new THREE.Vector2(x - cx, -(z - cz)))));
    const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 });
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, -depth, 0);
    let top: ReturnType<typeof meshArrays>;
    let wall: ReturnType<typeof meshArrays> | null = null;
    const bowls = bunkers.map((b) => bunkerBowl(b, cx, cy, cz));
    // Always a surface mesh, never a box: where two boxes meet, the corner of
    // the next one catches a rolling ball and kicks it up.
    // (Finer over hills, so a ball rolls over them smoothly: but not on the biggest floors, or it is a lot to draw.)
    const cell = piece.land && piece.size[0] * piece.size[1] < 160 ? 0.2 : 0.3;
    top = gridTop(outlines[0], outlines[1], cell, hasCup && (piece.camber?.bowl || piece.land || piece.trued) ? { x: hx, y: -hz, r: CUP_RADIUS } : undefined, !!piece.land);
    // A cambered or sloping top: move the grid (collider and drawn top alike) and the top
    // edge of the sides to follow the warp.
    let topGeom: THREE.BufferGeometry | null = null;
    const cam = piece.camber;
    const land = piece.land;
    if (cam || land) {
      const drop = (x: number, z: number) => (cam ? camberDrop(cam, x, z) : 0) - landRise(land, x, z);
      const v = top.vertices;
      for (let i = 0; i < v.length; i += 3) v[i + 1] -= drop(v[i] + cx, v[i + 2] + cz);
      const pa = geom.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < pa.count; i++) if (pa.getY(i) > -0.001) pa.setY(i, pa.getY(i) - drop(pa.getX(i) + cx, pa.getZ(i) + cz));
      pa.needsUpdate = true;
      geom.computeVertexNormals();
      topGeom = new THREE.BufferGeometry();
      topGeom.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      const uv: number[] = [];
      for (let i = 0; i < v.length; i += 3) uv.push(v[i], -v[i + 2]);
      topGeom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (land) topGeom.setAttribute("color", new THREE.Float32BufferAttribute(shade(land, v, cx, cz), 3));
      topGeom.setIndex(Array.from(top.indices));
      topGeom.computeVertexNormals();
    }
    if (hasCup) {
      const cyl = new THREE.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, CUP_DEPTH, 48, 1, true);
      cyl.translate(hx, hy - CUP_DEPTH / 2, hz);
      wall = meshArrays(cyl);
    }
    const bowlMeshes = bunkers.map((b) => meshArrays(bunkerBowl(b, cx, cy, cz, BUNKER_LAP)));
    return { geom, top, topGeom, wall, bowls, bowlMeshes };
  }, [outline, cx, cy, cz, hasCup, hx, hy, hz, piece.shape, piece.camber, piece.land, piece.holes, piece.cuts, piece.thickness, piece.trued, bunkers]);

  const mats = useMemo(() => {
    const gradientMap = (side as THREE.MeshToonMaterial).gradientMap;
    let topMat: THREE.Material;
    // Texture coordinates are relative to the floor's centre: shift them back to
    // world units so chequers and boards line up across neighbouring floors and ramps.
    const worldAligned = (t: THREE.Texture, r: number) => {
      t.offset.set(cx * r, -cz * r);
      return t;
    };
    if (surface === "boards") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(boardsTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "bar") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(barTopTexture(), 0.35, 0.35), 0.35), gradientMap });
    else if (surface === "driptray") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(dripTrayTexture(), 2, 2), 2), gradientMap });
    else if (surface === "towel") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(towelTexture(), 1.2, 1.2), 1.2), gradientMap });
    else if (surface === "dirt") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(dirtTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "carpet") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(carpetTexture(), 0.45, 0.45), 0.45), gradientMap });
    else if (surface === "rug") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(rugTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "cushion") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(cushionTexture(), 1.4, 1.4), 1.4), gradientMap });
    else if (surface === "mat") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(matTexture(), 0.8, 0.8), 0.8), gradientMap });
    else if (surface === "stone") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(flagstoneTexture(), 0.35, 0.35), 0.35), gradientMap });
    else if (surface === "oak") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(pubFloorTexture(piece.painted), 0.6, 0.6), 0.6), gradientMap });
    else if (surface === "maple") topMat = new THREE.MeshStandardMaterial({ map: worldAligned(repeated(mapleTexture(), 0.5, 0.5), 0.5), roughness: 0.25, metalness: 0.05 });
    else if (surface === "slick") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(slickTexture(), 0.7, 0.7), 0.7), gradientMap, emissive: "#3a2205" });
    else if (surface === "baize") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(baizeTexture(piece.color ?? "#1e7a48"), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "lawn") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(lawnTexture(), 0.3, 0.3), 0.3), gradientMap });
    else if (surface === "drive") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(driveTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "beach") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(beachTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "wetsand") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(wetSandTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "trail") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(trailTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "mud") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(mudTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "riverbed") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(riverbedTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "temple") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(templeTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "ledge") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(cliffTexture(), 0.5, 0.5), 0.5), color: piece.color, gradientMap });
    else if (surface === "basalt") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(basaltTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "crust") topMat = new THREE.MeshBasicMaterial({ map: worldAligned(repeated(lavaTexture(true), 0.5, 0.5), 0.5) });
    else if (surface === "deck") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(deckTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "paving") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(pavingTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "terrace") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(terraceTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "plush") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(plushTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "circle") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(circleTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "pitboards") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(pitTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "stage") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(stageTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "forest") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(forestTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "quay") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(quayTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "stars") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(starsTexture(), 0.3, 0.3), 0.3), gradientMap });
    else if (surface === "corridor") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(corridorTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "lino") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(linoTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "shopfloor") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(shopfloorTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "cellar") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(cellarTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "coir") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(coirTexture(), 0.8, 0.8), 0.8), gradientMap });
    else if (surface === "arena") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(arenaTexture(), 0.2, 0.2), 0.2), gradientMap });
    else if (surface === "blackglass") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(glassTexture(), 0.2, 0.2), 0.2), gradientMap });
    else if (surface === "catwalk") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(catwalkTexture(), 0.3, 0.3), 0.3), gradientMap });
    else if (surface === "wetblue") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(wetBlueTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "wetred") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(wetRedTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "treadmill") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(treadTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "marble") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(marbleTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "counter") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(counterTexture(), 0.3, 0.7), 0.3), gradientMap });
    else if (surface === "moss") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(mossTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "porch") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(porchTexture(), 0.25, 0.5), 0.5), gradientMap });
    else if (surface === "hall") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(hallTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "flags") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(flagsTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "slates") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(slateTexture(), 0.5, 0.5), 0.5), color: new THREE.Color("#e6cfe2").multiplyScalar(1.9), gradientMap });
    else if (surface === "lab") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(labTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "attic") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(atticTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "aisle") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(aisleTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "tombs") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(tombsTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "cloth") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(clothTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "study") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(hallTexture(true), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "playroom") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(playroomTexture(), 0.25, 0.25), 0.25), gradientMap });
    else if (surface === "parquet") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(parquetTexture(), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "lounge") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(loungeTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "baggage") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(baggageTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "gravdeck") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(gravdeckTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "airlock") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(platingTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface && surface in STATION) topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(STATION[surface as keyof typeof STATION](), 0.5, 0.5), 0.5), gradientMap });
    else if (surface && surface in HOTEL_TOPS) topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(HOTEL_TOPS[surface as keyof typeof HOTEL_TOPS](), 0.4, 0.4), 0.4), gradientMap });
    else if (surface === "grip") topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(gripTexture(), 0.5, 0.5), 0.5), gradientMap });
    else if (surface === "water") topMat = new THREE.MeshToonMaterial({ color: "#2f86c4", gradientMap });
    else if (surface === "steel")
      topMat = new THREE.MeshStandardMaterial({ map: worldAligned(repeated(steelTexture(), 0.6, 0.6), 0.6), metalness: 0.55, roughness: 0.35 });
    else topMat = new THREE.MeshToonMaterial({ map: worldAligned(repeated(checkerTexture(piece.color ?? PALETTE.felt, PALETTE.feltAlt), 1, 1), 1), gradientMap });
    // Laid over a floor at the same height (a drip tray let into the bar, a doormat): it shows, not the floor.
    if (laidOver(piece)) {
      topMat.polygonOffset = true;
      topMat.polygonOffsetFactor = -1;
      topMat.polygonOffsetUnits = -4;
    }
    // Furniture has wooden edges, not a sandstone plinth.
    const edge = piece.thickness ? new THREE.MeshToonMaterial({ color: surface === "cornice" ? "#cbbd9d" : surface === "bar" ? "#4a1a0c" : surface === "baize" ? "#0a0806" : surface === "slates" ? "#6d6288" : surface === "attic" ? "#5c4150" : PALETTE.woodDark, gradientMap }) : side;
    if (piece.land) topMat.vertexColors = true;
    return [topMat, behindWalls(edge)];
  }, [piece.land, piece.color, piece.painted, side, surface, cx, cz, piece.thickness]);

  const liner = useMemo(
    () => new THREE.MeshToonMaterial({ color: "#e8e6dc", side: THREE.DoubleSide, gradientMap: (side as THREE.MeshToonMaterial).gradientMap }),
    [side],
  );
  const friction = surface === "water" ? 0.3 : FELT.friction;
  const bunkerMat = useMemo(
    () => new THREE.MeshToonMaterial({ map: repeated(sandTexture(), 2, 2), gradientMap: (side as THREE.MeshToonMaterial).gradientMap, side: THREE.DoubleSide }),
    [side],
  );

  const washerMat = useMemo(
    () => new THREE.MeshToonMaterial({ map: washerTexture(), gradientMap: (side as THREE.MeshToonMaterial).gradientMap, side: THREE.DoubleSide }),
    [side],
  );

  return (
    <RigidBody type="fixed" colliders={false} position={[cx, cy, cz]} {...FELT} friction={friction}>
      {/* Bunker bowls are colliders of their own: merged into the flat top, the
          seam made a mesh the physics engine couldn't make sense of (balls got
          dragged into the floor, and the engine could crash). */}
      {bowlMeshes.map((m, i) => (
        <TrimeshCollider key={i} args={[m.vertices, m.indices, FIX_INTERNAL_EDGES] as unknown as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
      ))}
      <TrimeshCollider args={[top.vertices, top.indices, FIX_INTERNAL_EDGES] as unknown as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
      {wall && (
        <>
          <TrimeshCollider args={[wall.vertices, wall.indices] as [Float32Array, Uint32Array]} restitution={0.1} friction={0.4} collisionGroups={SURFACE_GROUPS} />
          <CylinderCollider args={[0.05, CUP_RADIUS]} position={[hx, hy - CUP_DEPTH - 0.05, hz]} restitution={0.02} collisionGroups={SURFACE_GROUPS} />
        </>
      )}
      {piece.invisible ? null : topGeom ? (
        <>
          <mesh geometry={geom} material={[HIDDEN, mats[1]]} castShadow />
          {/* (Over a hill, two tops don't bend at quite the same points: the one that's laid over the other's drawn a hair higher.) */}
          <mesh geometry={topGeom} position={[0, laidOver(piece) ? 0.012 : 0, 0]} material={mats[0]} receiveShadow />
        </>
      ) : (
        <mesh geometry={geom} material={mats} receiveShadow castShadow />
      )}
      {bowls.map((g, i) => (
        <mesh key={i} geometry={g} material={bunkers[i].look === "glasswasher" ? washerMat : bunkerMat} receiveShadow />
      ))}
      {hasCup && (
        <>
          <mesh position={[hx, hy - CUP_DEPTH / 2 - 0.002, hz]} material={liner} receiveShadow>
            <cylinderGeometry args={[CUP_RADIUS - 0.004, CUP_RADIUS - 0.004, CUP_DEPTH, 48, 1, true]} />
          </mesh>
          <mesh position={[hx, hy - CUP_DEPTH + 0.002, hz]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#3a3a3a")} receiveShadow>
            <circleGeometry args={[CUP_RADIUS, 48]} />
          </mesh>
        </>
      )}
    </RigidBody>
  );
}

/** Solid earth under a felt ramp, down to the desert (so ramps aren't floating slabs). */
export function RampBase({ piece }: { piece: StripPiece }) {
  const sand = useSandstone();
  const geom = useMemo(() => {
    const dx = piece.to[0] - piece.from[0];
    const dz = piece.to[2] - piece.from[2];
    const l = Math.hypot(dx, dz) || 1;
    const rx = (-dz / l) * (piece.width / 2 - 0.02);
    const rz = (dx / l) * (piece.width / 2 - 0.02);
    const t = Math.tan(piece.bank ?? 0) * (piece.width / 2);
    const top = (p: number[], s: number) => [p[0] + rx * s, p[1] - 0.19 + t * s, p[2] + rz * s];
    const corners = [top(piece.from, -1), top(piece.from, 1), top(piece.to, 1), top(piece.to, -1)];
    const v: number[] = [];
    for (const c of corners) v.push(c[0], c[1], c[2]);
    for (const c of corners) v.push(c[0], DESERT_Y, c[2]);
    const idx = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    // Simple planar UVs so the sandstone bands run horizontally.
    const uv: number[] = [];
    for (let i = 0; i < 8; i++) uv.push((v[i * 3] + v[i * 3 + 2]) * 0.5, v[i * 3 + 1]);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }, [piece]);
  const mat = useMemo(() => {
    const m = (sand as THREE.MeshToonMaterial).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, [sand]);
  return <mesh geometry={geom} material={mat} receiveShadow />;
}

/** A curved (optionally banked) plank or felt ribbon, with optional lips along the edges. */
export function Path({ piece }: { piece: PathPiece }) {
  const { top, lips, visual, skirt, legs, rails } = useMemo(() => {
    const { pts, right, slope, half } = pathSamples(piece);
    const lip = piece.lip ?? 0;
    const L: THREE.Vector3[] = [];
    const R: THREE.Vector3[] = [];
    pts.forEach((c, i) => {
      const hw = half[i];
      const tb = slope[i] * hw;
      L.push(new THREE.Vector3(c.x - right[i].x * hw, c.y - tb, c.z - right[i].y * hw));
      R.push(new THREE.Vector3(c.x + right[i].x * hw, c.y + tb, c.z + right[i].y * hw));
    });
    const n = pts.length;
    // Top surface.
    const tv: number[] = [];
    const ti: number[] = [];
    for (let i = 0; i < n; i++) tv.push(L[i].x, L[i].y, L[i].z, R[i].x, R[i].y, R[i].z);
    // Wind the triangles so they face up (one-sided once internal edges are fixed).
    const up = n > 1 && L[1].clone().sub(L[0]).cross(R[0].clone().sub(L[0])).y > 0;
    for (let i = 0; i + 1 < n; i++) {
      const a = i * 2;
      if (up) ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    // Lips: vertical strips on both edges.
    const lv: number[] = [];
    const li: number[] = [];
    if (lip > 0) {
      for (const edge of [L, R]) {
        const base = lv.length / 3;
        for (let i = 0; i < n; i++) lv.push(edge[i].x, edge[i].y - 0.02, edge[i].z, edge[i].x, edge[i].y + lip, edge[i].z);
        for (let i = 0; i + 1 < n; i++) {
          // (R is the right-hand edge.)
          if (inLipGap(piece, (i + 0.5) / (n - 1), edge === R)) continue;
          const a = base + i * 2;
          li.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
    }
    // Visual: the top (a hair above the collider, textured: boards across a
    // plank walk, world-aligned chequers on felt), plus a thick underside skirt.
    const lift = piece.style === "felt" ? 0 : PLANK_LIFT;
    const vis = new THREE.BufferGeometry();
    const vv: number[] = [];
    const uv: number[] = [];
    let run = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) run += pts[i].distanceTo(pts[i - 1]);
      vv.push(L[i].x, L[i].y + lift, L[i].z, R[i].x, R[i].y + lift, R[i].z);
      if (piece.style === "felt") uv.push(L[i].x, -L[i].z, R[i].x, -R[i].z);
      else if (piece.style === "brass" || piece.style === "banister") uv.push(0, run, 1, run);
      else uv.push(-half[i], run, half[i], run);
    }
    vis.setAttribute("position", new THREE.Float32BufferAttribute(vv, 3));
    vis.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    vis.setIndex(ti);
    vis.computeVertexNormals();
    const skirt = new THREE.BufferGeometry();
    const kv: number[] = [];
    const ki: number[] = [];
    const ku: number[] = [];
    const rock = piece.style === "rock";
    run = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) run += pts[i].distanceTo(pts[i - 1]);
      kv.push(L[i].x, L[i].y + lift, L[i].z, R[i].x, R[i].y + lift, R[i].z);
      if (rock) {
        // A natural fin: it flares out, unevenly, all the way down to the ravine floor.
        const flare = 0.45 + 0.18 * Math.sin(run * 2.3) + 0.1 * Math.sin(run * 5.1 + 1);
        const fl = flare + 0.08 * Math.sin(run * 3.7);
        const fr = flare + 0.08 * Math.cos(run * 4.3);
        kv.push(
          L[i].x - right[i].x * fl,
          DESERT_Y,
          L[i].z - right[i].y * fl,
          R[i].x + right[i].x * fr,
          DESERT_Y,
          R[i].z + right[i].y * fr,
        );
        ku.push(run, L[i].y, run, R[i].y, run, DESERT_Y, run, DESERT_Y);
      } else if (piece.style === "brass") {
        // A fender stands on the hearth: its pierced front runs right down to it.
        kv.push(L[i].x, DESERT_Y, L[i].z, R[i].x, DESERT_Y, R[i].z);
        ku.push(run, 1, run, 1, run, 0, run, 0);
      } else {
        kv.push(L[i].x, L[i].y - 0.16, L[i].z, R[i].x, R[i].y - 0.16, R[i].z);
      }
    }
    if (rock || piece.style === "brass") skirt.setAttribute("uv", new THREE.Float32BufferAttribute(ku, 2));
    for (let i = 0; i + 1 < n; i++) {
      const a = i * 4;
      const b = a + 4;
      ki.push(a, a + 2, b, b, a + 2, b + 2); // left side
      ki.push(a + 1, b + 1, a + 3, b + 1, b + 3, a + 3); // right side
    }
    // End caps.
    const e = (n - 1) * 4;
    ki.push(0, 1, 2, 1, 3, 2, e, e + 2, e + 1, e + 1, e + 2, e + 3);
    skirt.setAttribute("position", new THREE.Float32BufferAttribute(kv, 3));
    skirt.setIndex(ki);
    skirt.computeVertexNormals();
    const legs: THREE.Vector3[] = [];
    const step = Math.max(1, Math.round((piece.style === "banister" ? 0.62 : 1.8) / 0.12));
    if (!rock && piece.style !== "brass" && piece.style !== "steel") for (let i = step; i < n - step / 2; i += step) legs.push(pts[i]);
    // A brass fender's rolled edges: a polished tube along each side of the top.
    const rails =
      (piece.style === "brass" || piece.style === "banister") && n > 1
        ? [L, R].map((edge) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge.map((p) => p.clone().setY(p.y + 0.035))), Math.max(8, n * 2), 0.045, 6, false))
        : [];
    return {
      rails,
      top: { vertices: Float32Array.from(tv), indices: Uint32Array.from(ti) },
      lips: lip > 0 ? { vertices: Float32Array.from(lv), indices: Uint32Array.from(li), geom: (() => {
        const g = new THREE.BufferGeometry();
        // (Drawn a few millimetres out from the edge, or the boards show through it in a dotted line.)
        const out = lv.map((v, k) => {
          const e = Math.floor(k / 3);
          const i = Math.floor(e / 2) % n;
          const s = e < n * 2 ? -0.006 : 0.006;
          return k % 3 === 0 ? v + right[i].x * s : k % 3 === 2 ? v + right[i].y * s : v;
        });
        g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
        g.setIndex(li);
        g.computeVertexNormals();
        return g;
      })() } : null,
      visual: vis,
      skirt,
      legs,
    };
  }, [piece]);
  const steelMat = useMemo(() => new THREE.MeshStandardMaterial({ map: repeated(steelTexture(), 1, 0.5), metalness: 0.7, roughness: 0.25, side: THREE.DoubleSide }), []);
  const steel = piece.style === "steel";
  const mat = steel
    ? steelMat
    : piece.style === "felt"
      ? surfaceMaterial(`felt:${PALETTE.felt}`, () => checkerTexture(PALETTE.felt, PALETTE.feltAlt))
      : piece.style === "rock"
        ? surfaceMaterial("ledge", ledgeTexture)
        : piece.style === "brass" || piece.style === "banister"
          ? surfaceMaterial("pub:fender-top", fenderTopTexture)
          : surfaceMaterial("plank", plankTexture);
  const fretMat = useMemo(() => {
    const m = toonMap(fretworkTexture()).clone();
    m.side = THREE.DoubleSide;
    m.alphaTest = 0.5;
    m.transparent = false;
    return m;
  }, []);
  const lipMat = useMemo(() => {
    const m = toon(PALETTE.woodDark).clone();
    m.side = THREE.DoubleSide;
    // Its ends butt up flush against floors and other slopes: let those win, or the two flicker.
    m.polygonOffset = true;
    m.polygonOffsetFactor = 0.25;
    m.polygonOffsetUnits = 4;
    return m;
  }, []);
  const rockMat = useMemo(() => {
    const m = toonMap(repeated(bandTexture(SANDSTONE), 0.6, 0.9)).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  return (
    <>
      <RigidBody type="fixed" colliders={false} {...FELT}>
        <TrimeshCollider args={[top.vertices, top.indices, FIX_INTERNAL_EDGES] as unknown as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
        {lips && (
          <TrimeshCollider
            args={[lips.vertices, lips.indices] as [Float32Array, Uint32Array]}
            restitution={0.3}
            // Polished guides: a ball runs along them without scrubbing off pace.
            friction={0}
            frictionCombineRule={CoefficientCombineRule.Min}
            collisionGroups={OBSTACLE_GROUPS}
          />
        )}
        <group visible={!piece.invisible}>
          <mesh geometry={visual} material={mat} castShadow receiveShadow />
          <mesh geometry={skirt} material={piece.style === "rock" ? rockMat : piece.style === "brass" ? fretMat : steel ? steelMat : lipMat} castShadow receiveShadow />
          {rails.map((g, i) => (
            <mesh key={i} geometry={g} material={surfaceMaterial("pub:brass", brassTexture)} castShadow />
          ))}
          {lips && <mesh geometry={lips.geom} material={steel ? steelMat : lipMat} castShadow />}
        </group>
      </RigidBody>
      {legs.map((p, i) => {
        if (piece.style === "banister")
          return (
            <mesh key={i} position={[p.x, p.y - 0.62, p.z]} material={toon("#4a3658")} castShadow>
              <cylinderGeometry args={[0.07, 0.11, 0.95, 7]} />
            </mesh>
          );
        const h = p.y - 0.16 - DESERT_Y;
        return (
          <mesh key={i} position={[p.x, DESERT_Y + h / 2, p.z]} material={toon(PALETTE.woodDark)} castShadow>
            <boxGeometry args={[0.16, h, 0.16]} />
          </mesh>
        );
      })}
    </>
  );
}

/** Sand bunker: a raked sand ellipse with a darker lip. */
let spillMat: THREE.MeshBasicMaterial | null = null;
const spillMaterial = () =>
  (spillMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));

/** A ragged ring of sand round a bunker, from solid at its rim to nothing on the felt. */
function sandSpill(b: SandPiece) {
  const n = 72;
  const v: number[] = [];
  const c: number[] = [];
  const idx: number[] = [];
  const col = new THREE.Color("#dcbb7c");
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [cs, sn] = [Math.cos(a), Math.sin(a)];
    const ragged = 0.1 + 0.05 * Math.sin(a * 7 + b.at[0]) + 0.04 * Math.sin(a * 13 + b.at[2] * 2);
    [-0.05, ragged * 0.45, ragged].forEach((out, k) => {
      v.push(cs * (b.radii[0] + out), 0, sn * (b.radii[1] + out));
      c.push(col.r, col.g, col.b, [0.95, 0.6, 0][k]);
    });
    for (let k = 0; k < 2; k++) {
      const [p, q] = [i * 3 + k, ((i + 1) % n) * 3 + k];
      idx.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }
  lay(v, b.land, b.at[0], b.at[2], b.rotation);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 4));
  g.setIndex(idx);
  // Whichever way round that wound it, face it up.
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) g.setIndex(idx.flatMap((_, i) => (i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]])));
  return g;
}

export function Sand({ piece, dug }: { piece: SandPiece; dug?: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        map: repeated(sandTexture(), piece.radii[0], piece.radii[1]),
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [piece.radii],
  );
  // A flat patch, in rings so that it can lie on a slope.
  const patch = useMemo(() => {
    if (dug) return null;
    const g = piece.land ? new THREE.RingGeometry(0, 1, 40, 6) : new THREE.CircleGeometry(1, 40);
    g.rotateX(-Math.PI / 2);
    g.scale(piece.radii[0], 1, piece.radii[1]);
    const pos = g.getAttribute("position");
    const v = Array.from(pos.array);
    lay(v, piece.land, piece.at[0], piece.at[2], piece.rotation);
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, [piece, dug]);
  useEffect(() => () => void patch?.dispose(), [patch]);
  const spill = useMemo(() => (piece.look === "glasswasher" ? null : sandSpill(piece)), [piece]);
  useEffect(() => () => void spill?.dispose(), [spill]);
  // (Popcorn: a prop draws it.)
  if (piece.look === "popcorn") return null;
  // Sand kicked out over the edge, thinning into the felt, so it isn't a sticker with a hard outline.
  const edge = spill && <mesh geometry={spill} material={spillMaterial()} renderOrder={1} />;
  if (dug)
    return (
      <group position={[piece.at[0], piece.at[1] + 0.005, piece.at[2]]} rotation={[0, piece.rotation ?? 0, 0]}>
        {edge}
      </group>
    );
  return (
    <group position={[piece.at[0], piece.at[1] + 0.004, piece.at[2]]} rotation={[0, piece.rotation ?? 0, 0]}>
      {edge}
      {patch && <mesh geometry={patch} position={[0, 0.002, 0]} material={mat} receiveShadow />}
    </group>
  );
}

/** Springboard (the launch itself is a ball rule). */
export function JumpPad({ piece }: { piece: JumpPadPiece }) {
  const top = useRef<THREE.Group>(null);
  const yaw = piece.dir ? Math.atan2(piece.dir[0], piece.dir[1]) : 0;
  useFrame(({ clock }) => {
    if (top.current) top.current.position.y = 0.05 + Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.02;
  });
  return (
    <group position={piece.at} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.012, 0]} material={toon("#3b3b42")}>
        <cylinderGeometry args={[0.38, 0.4, 0.024, 24]} />
      </mesh>
      <group ref={top}>
        <mesh material={toon("#e23b3b")}>
          <cylinderGeometry args={[0.34, 0.34, 0.03, 24]} />
        </mesh>
        {/* chevrons */}
        {[0, 1].map((i) => (
          <mesh key={i} position={[0, 0.018, -0.08 + i * 0.14]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f2c230")}>
            <ringGeometry args={[0.07, 0.12, 3, 1, Math.PI / 6, (Math.PI * 2) / 3]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A dust devil's profile, narrow at the foot and flaring as it climbs (radius and height 1). */
let funnel: THREE.BufferGeometry | null = null;
function funnelShape() {
  return (funnel ??= new THREE.LatheGeometry(
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return new THREE.Vector2(0.2 + 0.8 * t ** 1.7 + 0.04 * Math.sin(t * 13), t);
    }),
    28,
  ));
}

/** A whirling column of dust that wanders about. */
export function DustDevil({ piece }: { piece: DustDevilPiece }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#e8c795", map: funnelTexture(), transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }),
    [],
  );
  // A soft patch of dust kicked up underneath it, fading out to nothing: no
  // hard edge to show exactly how far its reach goes.
  const floorMat = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.5, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ color: "#b98b4e", alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: 0.45, depthWrite: false });
  }, []);
  const r = piece.radius;
  // (On hills it's fine enough to lie over them, and goes up and down with the ground as it crosses.)
  const land = piece.land;
  const dust = useMemo(() => new THREE.PlaneGeometry(r * 2.2, r * 2.2, land ? 18 : 1, land ? 18 : 1).rotateX(-Math.PI / 2), [r, land]);
  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const c = devilAt(piece, gameRefs.physTime);
    g.position.set(c.x, c.y, c.z);
    if (land) {
      const at = dust.attributes.position as THREE.BufferAttribute;
      const here = landRise(land, c.x, c.z);
      for (let i = 0; i < at.count; i++) at.setY(i, landRise(land, c.x + at.getX(i), c.z + at.getZ(i)) - here);
      at.needsUpdate = true;
    }
    rings.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.y = clock.elapsedTime * (4.4 + i * 0.9) + i * 2.1;
      m.position.x = Math.sin(clock.elapsedTime * 2 + i) * 0.03;
    });
  });
  return (
    <group ref={group}>
      <mesh geometry={dust} position={[0, land ? 0.025 : 0.01, 0]} material={floorMat} frustumCulled={!land} />
      {/* Three funnels, one inside another, each streaked with dust and turning at its own rate. */}
      {[0.72, 0.88, 1.04].map((k, i) => (
        <mesh key={i} ref={(m) => void (rings.current[i] = m)} geometry={funnelShape()} scale={[r * k, 2.3 - i * 0.18, r * k]} material={mat} />
      ))}
    </group>
  );
}

/** Hinged door that swings open and shut. */
/**
 * One leaf of a saloon batwing door: a painted frame (stiles and rails, with
 * the classic scalloped top rail) round a panel of louvres, finished the same
 * on both faces so it looks right whichever way it's seen or swung.
 */
function BatwingLeaf({ h, length }: { h: number; length: number }) {
  const frame = toon(PALETTE.wood);
  const louvre = toon(PALETTE.woodDark);
  const panel = toon("#5a3418");
  const trim = toon("#e0b860");
  const n = Math.max(3, Math.round((h * 0.62) / 0.055));
  const rail = 0.05;
  const inner = length - rail * 2;
  return (
    <group position={[0, h / 2 + 0.05, length / 2]}>
      {/* dark panel behind the louvres */}
      <mesh material={panel}>
        <boxGeometry args={[0.025, h * 0.82, inner]} />
      </mesh>
      {/* stiles (the upright edges) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, s * (length / 2 - rail / 2)]} material={frame} castShadow>
          <boxGeometry args={[0.07, h, rail]} />
        </mesh>
      ))}
      {/* bottom rail, middle rail and the scalloped top rail */}
      <mesh position={[0, -h / 2 + 0.04, 0]} material={frame} castShadow>
        <boxGeometry args={[0.07, 0.08, inner]} />
      </mesh>
      <mesh position={[0, -h * 0.12, 0]} material={frame}>
        <boxGeometry args={[0.07, 0.05, inner]} />
      </mesh>
      <mesh position={[0, h / 2 - 0.03, 0]} material={frame} castShadow>
        <boxGeometry args={[0.07, 0.06, inner]} />
      </mesh>
      <mesh position={[0, h / 2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.32, 1, inner / 0.5]} material={frame}>
        <cylinderGeometry args={[0.25, 0.25, 0.07, 16, 1, false, 0, Math.PI]} />
      </mesh>
      {/* louvres on both faces, above and below the middle rail */}
      {[-1, 1].map((face) =>
        Array.from({ length: n }, (_, i) => {
          const y = -h / 2 + 0.1 + ((i + 0.5) * (h * 0.78)) / n;
          if (Math.abs(y + h * 0.12) < 0.035) return null;
          return (
            <mesh key={`${face}${i}`} position={[face * 0.024, y, 0]} rotation={[0, 0, face * 0.5]} material={louvre}>
              <boxGeometry args={[0.012, 0.04, inner * 0.96]} />
            </mesh>
          );
        }),
      )}
      {/* brass kick plate */}
      {[-1, 1].map((face) => (
        <mesh key={`k${face}`} position={[face * 0.037, -h / 2 + 0.04, 0]} material={trim}>
          <boxGeometry args={[0.004, 0.05, inner * 0.9]} />
        </mesh>
      ))}
    </group>
  );
}

/** A five-bar ranch gate with a diagonal brace. */
function RanchGate({ h, length }: { h: number; length: number }) {
  const wood = toon("#b98a52");
  const dark = toon(PALETTE.woodDark);
  const diag = Math.hypot(length - 0.1, h * 0.75);
  return (
    <group position={[0, h / 2 + 0.03, length / 2]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0, s * (length / 2 - 0.03)]} material={dark} castShadow>
          <boxGeometry args={[0.07, h + 0.06, 0.06]} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, -h / 2 + 0.06 + (k * (h - 0.1)) / 3, 0]} material={wood} castShadow>
          <boxGeometry args={[0.05, 0.05, length - 0.06]} />
        </mesh>
      ))}
      <mesh rotation={[Math.atan2(h * 0.75, length - 0.1), 0, 0]} material={wood}>
        <boxGeometry args={[0.055, 0.05, diag]} />
      </mesh>
    </group>
  );
}

export function Door({ piece }: { piece: DoorPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(0);
  const h = piece.height ?? (piece.style === "vault" ? 0.5 : 0.42);
  const yaw0 = Math.atan2(piece.closedDir[0], piece.closedDir[1]);
  const angleAt = (t: number) => {
    const u = ((t / piece.period + (piece.phase ?? 0)) % 1 + 1) % 1;
    // Mostly open or mostly shut, swinging quickly between.
    const s = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
    const k = Math.min(1, Math.max(0, (s - 0.2) / 0.6));
    return piece.swing * (k * k * (3 - 2 * k));
  };
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const iron = piece.style === "iron";
  // An iron gate folds back flat against the kerb. Nearly there, it stops being
  // solid, so it can't pin a ball or leave one shut in behind it.
  const solidAt = (t: number) => Math.abs(angleAt(t) / piece.swing) < 0.7;
  const leaf = useRef<RapierCollider>(null);
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current = role.on ? gameRefs.physTime : time.current + PHYSICS_STEP;
    if (iron && leaf.current && leaf.current.isEnabled() !== solidAt(time.current)) leaf.current.setEnabled(solidAt(time.current));
    e.set(0, yaw0 + angleAt(time.current), 0);
    q.setFromEuler(e);
    body.current.setNextKinematicRotation(q);
  });
  useKinematicTrack(body, time, (t) => {
    const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw0 + angleAt(t), 0));
    return { q: { x: r.x, y: r.y, z: r.z, w: r.w }, solid: iron ? solidAt(t) : undefined };
  });
  const vault = piece.style === "vault";
  // Vault doors have a signal lamp on top of the hinge post: green while the
  // way is open, blinking red as it swings, steady red while it's shut.
  const lamp = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const m = lamp.current;
    if (!m) return;
    const k = Math.abs(angleAt(time.current) / piece.swing);
    if (k > 0.85) m.color.set("#47ff6a");
    else if (k > 0.05) m.color.set(Math.sin(clock.elapsedTime * 22) > 0 ? "#ff3b2e" : "#4a1410");
    else m.color.set("#ff3b2e");
  });
  return (
    <>
    {vault && (
      <group position={[piece.hinge[0], piece.hinge[1] + h + 0.14, piece.hinge[2]]}>
        <mesh material={toon("#3a3d44")}>
          <cylinderGeometry args={[0.06, 0.07, 0.05, 10]} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.06, 12, 8]} />
          <meshBasicMaterial ref={lamp} color="#ff3b2e" />
        </mesh>
      </group>
    )}
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.hinge} rotation={[0, yaw0, 0]} {...BUMPER}>
      <CuboidCollider ref={leaf} args={[0.06, h / 2, piece.length / 2]} position={[0, h / 2, piece.length / 2]} collisionGroups={OBSTACLE_GROUPS} />
      {vault ? (
        <group position={[0, h / 2, piece.length / 2]}>
          <mesh material={toon("#8a8f99")} castShadow>
            <boxGeometry args={[0.16, h - 0.012, piece.length]} />
          </mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#c9a640")}>
            <torusGeometry args={[Math.min(h, piece.length) * 0.3, 0.025, 6, 16]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0.1, 0, 0]} rotation={[(i * Math.PI) / 3, 0, 0]} material={toon("#c9a640")}>
              <boxGeometry args={[0.02, Math.min(h, piece.length) * 0.6, 0.025]} />
            </mesh>
          ))}
        </group>
      ) : piece.style === "iron" ? (
        <group userData={{ noFade: true, noCam: true }}>
          <IronGate h={h} length={piece.length} />
        </group>
      ) : piece.style === "ranch" ? (
        <RanchGate h={h} length={piece.length} />
      ) : (
        <BatwingLeaf h={h} length={piece.length} />
      )}
      {/* hinge post */}
      <mesh position={[0, h / 2 + 0.05, 0]} material={toon(PALETTE.woodDark)}>
        <cylinderGeometry args={[0.04, 0.04, h + 0.1, 6]} />
      </mesh>
    </RigidBody>
    </>
  );
}

/** A box with UVs in metres / `unit`, so tiled textures keep their scale. */
const uvBoxCache = new Map<string, THREE.BufferGeometry>();
function uvBox(w: number, h: number, d: number, unit: number) {
  const key = [w, h, d, unit].map((v) => v.toFixed(2)).join(":");
  let g = uvBoxCache.get(key);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  // Face order: +x, -x, +y, -y, +z, -z.
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / unit, (uv.getY(i) * dims[f][1]) / unit);
    }
  uvBoxCache.set(key, g);
  return g;
}

/** A window with the lamps lit behind it (unaffected by the light outside, so it glows). */
const LIT_WINDOW = new THREE.MeshBasicMaterial({ color: "#ffc768" });

const BUILDING_COLOURS = ["#b5651d", "#9c6b3a", "#c98b4c", "#8f5f3a", "#a0522d", "#7b8a7a"];

/**
 * False-front western building. Solid ones are scenery; `open` ones are set
 * pieces you play through (facade with a doorway, side walls, roof beams, no
 * roof in the way of the camera). Collision comes from the hole's walls.
 */
/**
 * A stretch of an open building's facade with a window smashed out of it:
 * the wall round the hole, a splintered frame, jagged glass left in the
 * corners and one shutter hanging off its hinge.
 */
function SmashedPanel({ x0, x1, h, z, win, wall }: { x0: number; x1: number; h: number; z: number; win: { x: number; y: number; w: number; h: number }; wall: THREE.Material }) {
  const wx0 = win.x - win.w / 2;
  const wx1 = win.x + win.w / 2;
  const top = win.y + win.h;
  const box = (key: string, a: number, b: number, y0: number, y1: number) =>
    b - a > 0.01 && y1 - y0 > 0.01 ? (
      <mesh key={key} position={[(a + b) / 2, (y0 + y1) / 2, z]} material={wall} castShadow>
        <boxGeometry args={[b - a, y1 - y0, 0.16]} />
      </mesh>
    ) : null;
  const trim = toon("#f4e4c1");
  const glass = new THREE.MeshBasicMaterial({ color: "#bfe3f0", transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const shard = (key: string, x: number, y: number, s: number, rot: number) => (
    <mesh key={key} position={[x, y, z]} rotation={[0, 0, rot]} material={glass}>
      <circleGeometry args={[s, 3]} />
    </mesh>
  );
  return (
    <group>
      {box("l", x0, wx0, 0, h)}
      {box("r", wx1, x1, 0, h)}
      {box("b", wx0, wx1, 0, win.y)}
      {box("t", wx0, wx1, top, h)}
      {/* the frame, with its top rail snapped */}
      {[wx0, wx1].map((x, i) => (
        <mesh key={`f${i}`} position={[x, win.y + win.h / 2, z]} material={trim}>
          <boxGeometry args={[0.06, win.h, 0.2]} />
        </mesh>
      ))}
      <mesh position={[win.x, win.y, z]} material={trim}>
        <boxGeometry args={[win.w, 0.06, 0.22]} />
      </mesh>
      <mesh position={[wx0 + win.w * 0.22, top - 0.05, z + 0.04]} rotation={[0, 0, -0.35]} material={trim}>
        <boxGeometry args={[win.w * 0.45, 0.05, 0.2]} />
      </mesh>
      {/* jagged glass left in the corners */}
      {shard("g1", wx0 + 0.09, top - 0.1, 0.12, 0.4)}
      {shard("g2", wx1 - 0.08, top - 0.14, 0.15, 2.1)}
      {shard("g3", wx0 + 0.07, win.y + 0.09, 0.1, 1.2)}
      {shard("g4", wx1 - 0.1, win.y + 0.07, 0.09, 3.6)}
      {/* a shutter hanging off one hinge */}
      <mesh position={[wx1 + 0.1, win.y + win.h * 0.35, z + 0.14]} rotation={[0, 0.5, 0.45]} material={toon("#5c3a1e")}>
        <boxGeometry args={[win.w * 0.45, win.h * 0.9, 0.03]} />
      </mesh>
    </group>
  );
}

/** The front of a building you play through: out of the way once the ball's in there and you're looking in from outside (or from above). */
function Facade({ d, h, x, z, children }: { d: number; h: number; x: number; z: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!g.current) return;
    const b = gameRefs.ball?.isValid() ? gameRefs.ball.translation() : null;
    const front = z + d / 2;
    const inside = !!b && Math.abs(b.x - x) < 20 && b.z < front && b.z > z - d / 2;
    g.current.visible = !(inside && camera.position.z > front - 0.4) && camera.position.y < h + 2.5;
  });
  return <group ref={g}>{children}</group>;
}

export function Building({ piece }: { piece: BuildingPiece }) {
  const [w, h, d] = piece.size;
  const colour = piece.colour ?? BUILDING_COLOURS[Math.abs(Math.round(piece.at[0] * 7 + piece.at[2] * 3)) % BUILDING_COLOURS.length];
  const wall = toonMap(sidingTexture(colour));
  const siding = wall;
  const roof = toonMap(shingleTexture());
  const boards = toonMap(boardsTexture());
  const doorMat = toon("#4a2c16");
  // At sunset the lamps are lit inside.
  const lit = useGame((s) => skyLook(s.hole.number).windowsLit);
  const glass = lit ? LIT_WINDOW : toon("#2c3e55");
  const shutter = toon(colour === "#7b8a7a" ? "#4c5a4b" : "#5c3a1e");
  const trim = toon("#f4e4c1");
  const dark = toon("#2b1a0e");
  const signMat = useMemo(() => {
    if (!piece.sign) return null;
    const face = toonMap(signTexture(piece.sign));
    const wood = toon(PALETTE.woodDark);
    return [wood, wood, wood, wood, face, wood];
  }, [piece.sign]);
  const base = piece.at[1];
  const facadeH = h + 0.9;
  if (piece.open) {
    const doorW = Math.min(w * 0.5, 2.4);
    const side = (w - doorW) / 2;
    return (
      <group position={[piece.at[0], base, piece.at[2]]} rotation={[0, piece.rotation ?? 0, 0]}>
        <Facade d={d} h={facadeH} x={piece.at[0]} z={piece.at[2]}>
        {/* facade with doorway, at the +z end */}
        {[-1, 1].map((s) => {
          const cx = s * (doorW / 2 + side / 2);
          const win = piece.brokenWindow;
          if (!win || Math.abs(win.x - cx) > side / 2) {
            return (
              <mesh key={s} position={[cx, facadeH / 2, d / 2]} material={wall} castShadow>
                <boxGeometry args={[side, facadeH, 0.16]} />
              </mesh>
            );
          }
          return <SmashedPanel key={s} x0={cx - side / 2} x1={cx + side / 2} h={facadeH} z={d / 2} win={win} wall={wall} />;
        })}
        <mesh position={[0, (facadeH + 1.4) / 2, d / 2]} material={wall} castShadow>
          <boxGeometry args={[doorW, facadeH - 1.4, 0.16]} />
        </mesh>
        <mesh position={[0, facadeH + 0.05, d / 2]} material={trim}>
          <boxGeometry args={[w + 0.2, 0.1, 0.22]} />
        </mesh>
        {signMat && (
          <mesh position={[0, facadeH - 0.45, d / 2 + 0.1]} material={signMat}>
            <boxGeometry args={[Math.min(w * 0.8, 3.2), 0.6, 0.06]} />
          </mesh>
        )}
        </Facade>
        {/* back wall with doorway */}
        {[-1, 1].map((s) => (
          <mesh key={`b${s}`} position={[s * (doorW / 2 + side / 2), h / 2, -d / 2]} material={wall} castShadow>
            <boxGeometry args={[side, h, 0.16]} />
          </mesh>
        ))}
        <mesh position={[0, (h + 1.4) / 2, -d / 2]} material={wall}>
          <boxGeometry args={[doorW, h - 1.4, 0.16]} />
        </mesh>
        {/* side walls, cut away low so you can see in */}
        {[-1, 1].map((s) => (
          <mesh key={`s${s}`} position={[s * (w / 2), h * 0.75, 0]} material={wall} castShadow>
            <boxGeometry args={[0.16, h * 0.5, d]} />
          </mesh>
        ))}
        {/* a few roof beams, kept sparse so they don't hide the play */}
        {[-0.3, 0.3].map((f) => (
          <mesh key={`r${f}`} position={[0, h + 0.1, f * d]} material={wall}>
            <boxGeometry args={[w, 0.1, 0.1]} />
          </mesh>
        ))}
        {/* hanging lamps */}
        <pointLight position={[0, h - 0.4, 0]} color="#ffcf7a" intensity={3} distance={Math.max(w, d) * 1.2} />
      </group>
    );
  }
  const front = d / 2 + 0.06;
  const winY = Math.min(1.25, h * 0.45);
  return (
    <group position={[piece.at[0], base, piece.at[2]]} rotation={[0, piece.rotation ?? 0, 0]}>
      <mesh geometry={uvBox(w, h, d, 1)} position={[0, h / 2, 0]} material={siding} castShadow receiveShadow />
      {/* shingled pitched roof behind the false front */}
      {[-1, 1].map((s) => (
        <mesh
          key={`roof${s}`}
          geometry={uvBox(w * 0.56, 0.08, d - 0.1, 0.8)}
          position={[(s * w) / 4, h + w * 0.14, -0.05]}
          rotation={[0, 0, -s * 0.52]}
          material={roof}
          castShadow
        />
      ))}
      {/* stepped false front with a cornice */}
      <mesh geometry={uvBox(w + 0.1, facadeH, 0.12, 1)} position={[0, facadeH / 2, front]} material={siding} castShadow />
      <mesh geometry={uvBox(w * 0.5, 0.45, 0.12, 1)} position={[0, facadeH + 0.22, front]} material={siding} castShadow />
      <mesh position={[0, facadeH + 0.47, front]} material={trim}>
        <boxGeometry args={[w * 0.5 + 0.2, 0.08, 0.22]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`cor${s}`} position={[s * (w * 0.375 + 0.05), facadeH + 0.04, front]} material={trim}>
          <boxGeometry args={[w * 0.25 + 0.2, 0.08, 0.22]} />
        </mesh>
      ))}
      {/* corner boards */}
      {[-1, 1].map((s) => (
        <mesh key={`cb${s}`} position={[s * (w / 2 + 0.02), facadeH / 2, front + 0.02]} material={trim}>
          <boxGeometry args={[0.1, facadeH, 0.14]} />
        </mesh>
      ))}
      {/* door with frame */}
      <mesh position={[0, 0.72, front + 0.07]} material={trim}>
        <boxGeometry args={[0.8, 1.44, 0.03]} />
      </mesh>
      <mesh position={[0, 0.66, front + 0.09]} material={doorMat}>
        <boxGeometry args={[0.62, 1.3, 0.03]} />
      </mesh>
      <mesh position={[0.2, 0.66, front + 0.12]} material={toon("#d4a640")}>
        <sphereGeometry args={[0.035, 8, 6]} />
      </mesh>
      {/* windows: frame, glass, cross bars, shutters */}
      {[-1, 1].map((s) => (
        <group key={`w${s}`} position={[s * w * 0.3, winY, front + 0.07]}>
          <mesh material={trim}>
            <boxGeometry args={[0.66, 0.66, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} material={glass}>
            <boxGeometry args={[0.52, 0.52, 0.02]} />
          </mesh>
          <mesh position={[0, 0, 0.035]} material={trim}>
            <boxGeometry args={[0.05, 0.52, 0.02]} />
          </mesh>
          <mesh position={[0, 0, 0.035]} material={trim}>
            <boxGeometry args={[0.52, 0.05, 0.02]} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.47, 0, 0.01]} rotation={[0, k * 0.25, 0]} material={shutter}>
              <boxGeometry args={[0.24, 0.66, 0.03]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* boardwalk porch with a slanted roof and posts */}
      <mesh geometry={uvBox(w + 0.4, 0.16, 1.1, 0.8)} position={[0, 0.08, front + 0.55]} material={boards} receiveShadow castShadow />
      <mesh geometry={uvBox(w + 0.3, 0.06, 1.05, 0.8)} position={[0, 1.72, front + 0.5]} rotation={[0.22, 0, 0]} material={roof} castShadow />
      {[-1, 0, 1].map((s) => (
        <mesh key={`p${s}`} position={[s * (w / 2 + 0.05), 0.95, front + 1.0]} material={toon(PALETTE.woodDark)} castShadow>
          <boxGeometry args={[0.1, 1.6, 0.1]} />
        </mesh>
      ))}
      {/* hitching rail */}
      <mesh position={[0, 0.55, front + 1.0]} material={toon(PALETTE.woodDark)}>
        <boxGeometry args={[w * 0.9, 0.06, 0.06]} />
      </mesh>
      {signMat && (
        <mesh position={[0, facadeH - 0.4, front + 0.08]} material={signMat}>
          <boxGeometry args={[Math.min(w * 0.85, 3), 0.55, 0.05]} />
        </mesh>
      )}
    </group>
  );
}

let canvas: THREE.Material | null = null;
/** A covered wagon's canvas hood: open at both ends, so it's seen from inside too. */
function wagonCanvas() {
  if (!canvas) {
    canvas = toon("#f4ecd8").clone();
    canvas.side = THREE.DoubleSide;
  }
  return canvas;
}

/** The extra decor items (no collision). */
export function ExtraDecor({ item, at, rotation = 0, scale = 1 }: { item: string; at: [number, number, number]; rotation?: number; scale?: number }) {
  const wood = toon(PALETTE.woodDark);
  const stone = toon("#a39a8f");
  switch (item) {
    case "tombstone":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.3, 0]} material={stone} castShadow>
            <boxGeometry args={[0.4, 0.6, 0.1]} />
          </mesh>
          <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={stone} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.1, 12, 1, false, Math.PI / 2, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.02, 0.35]} material={toon("#8a6a45")}>
            <boxGeometry args={[0.45, 0.06, 0.7]} />
          </mesh>
        </group>
      );
    case "cross":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.45, 0]} material={wood} castShadow>
            <boxGeometry args={[0.08, 0.9, 0.06]} />
          </mesh>
          <mesh position={[0, 0.65, 0]} material={wood} castShadow>
            <boxGeometry args={[0.45, 0.08, 0.06]} />
          </mesh>
        </group>
      );
    case "skull":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.12, 0]} scale={[1, 0.8, 1.2]} material={toon("#f3ead7")} castShadow>
            <sphereGeometry args={[0.15, 10, 8]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.28, 0.2, -0.02]} rotation={[0, 0, s * 0.9]} material={toon("#f3ead7")} castShadow>
              <coneGeometry args={[0.04, 0.35, 6]} />
            </mesh>
          ))}
        </group>
      );
    case "wagon":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.65, 0]} material={toon(PALETTE.wood)} castShadow>
            <boxGeometry args={[1.0, 0.35, 2.0]} />
          </mesh>
          <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]} material={wagonCanvas()} castShadow>
            <cylinderGeometry args={[0.55, 0.55, 1.9, 12, 1, true, Math.PI / 2, Math.PI]} />
          </mesh>
          {[-0.65, 0.65].map((z) =>
            [-0.55, 0.55].map((x) => (
              <mesh key={`${x}${z}`} position={[x, 0.38, z]} rotation={[0, 0, Math.PI / 2]} material={wood}>
                <torusGeometry args={[0.34, 0.05, 6, 14]} />
              </mesh>
            )),
          )}
        </group>
      );
    case "watertower":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          {[-1, 1].map((x) =>
            [-1, 1].map((z) => (
              <mesh key={`${x}${z}`} position={[x * 0.8, 2, z * 0.8]} material={wood} castShadow>
                <boxGeometry args={[0.15, 4, 0.15]} />
              </mesh>
            )),
          )}
          <mesh position={[0, 4.9, 0]} material={toon("#8c5a2b")} castShadow>
            <cylinderGeometry args={[1.3, 1.3, 1.8, 14]} />
          </mesh>
          <mesh position={[0, 6.1, 0]} material={toon("#5e3b1e")} castShadow>
            <coneGeometry args={[1.45, 0.7, 14]} />
          </mesh>
        </group>
      );
    case "windmill":
      return <Windmill at={at} rotation={rotation} scale={scale} />;
    case "fence":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          {[-1.5, 0, 1.5].map((x) => (
            <mesh key={x} position={[x, 0.45, 0]} material={wood} castShadow>
              <boxGeometry args={[0.1, 0.9, 0.1]} />
            </mesh>
          ))}
          {[0.35, 0.7].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={toon(PALETTE.wood)}>
              <boxGeometry args={[3.2, 0.08, 0.05]} />
            </mesh>
          ))}
        </group>
      );
    case "rocks":
    default:
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          {[
            [0, 0.3, 0, 0.55],
            [0.6, 0.2, 0.3, 0.38],
            [-0.5, 0.18, -0.25, 0.32],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} material={toon(SANDSTONE[(i + 1) % SANDSTONE.length])} castShadow>
              <dodecahedronGeometry args={[r, 0]} />
            </mesh>
          ))}
        </group>
      );
  }
}

function Windmill({ at, rotation, scale }: { at: [number, number, number]; rotation: number; scale: number }) {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (blades.current) blades.current.rotation.z += dt * 1.2;
  });
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <WindpumpTower />
      <group ref={blades} position={[0, 6.1, 0.42]}>
        <WindpumpWheel />
      </group>
    </group>
  );
}

/** A timber or bar from a to b. */
function Strut({ a, b, r, c }: { a: [number, number, number]; b: [number, number, number]; r: number; c: string }) {
  const { mid, q, len } = useMemo(() => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return {
      mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as [number, number, number],
      len: d.length(),
      q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
    };
  }, [a, b]);
  return (
    <mesh position={mid} quaternion={q} material={toon(c)} castShadow>
      <boxGeometry args={[r, len, r]} />
    </mesh>
  );
}

/** A wind pump's tower: four braced legs, a platform under the head, the tail vane, and the pump rod down the middle into a stock tank. */
const WindpumpTower = asStatic(function WindpumpTower() {
  const H = 5.7;
  const foot = 0.85;
  const top = 0.16;
  const half = (y: number) => foot + ((top - foot) * y) / H;
  const corners: [number, number][] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  const at = (k: number, y: number): [number, number, number] => [corners[k % 4][0] * half(y), y, corners[k % 4][1] * half(y)];
  const levels = [0.25, 1.75, 3.1, 4.25, 5.1];
  return (
    <>
      {corners.map((_, k) => (
        <Strut key={k} a={at(k, -0.05)} b={at(k, H)} r={0.11} c={PALETTE.woodDark} />
      ))}
      {levels.slice(1).flatMap((y, i) =>
        corners.flatMap((_, k) => [
          <Strut key={`h${i}${k}`} a={at(k, y)} b={at(k + 1, y)} r={0.07} c={PALETTE.wood} />,
          <Strut key={`x${i}${k}`} a={at(k + (i % 2), levels[i])} b={at(k + 1 - (i % 2), y)} r={0.045} c={PALETTE.wood} />,
        ]),
      )}
      <mesh position={[0, 5.12, 0]} material={toon(PALETTE.plank)} castShadow>
        <boxGeometry args={[0.95, 0.07, 0.95]} />
      </mesh>
      <mesh position={[0, 2.8, 0]} material={toon("#8b9097")}>
        <cylinderGeometry args={[0.025, 0.025, 5.6, 6]} />
      </mesh>
      {/* The gearbox, its shaft, and the vane that turns it to the wind. */}
      <mesh position={[0, 6.1, 0]} material={toon("#70757d")} castShadow>
        <boxGeometry args={[0.28, 0.34, 0.5]} />
      </mesh>
      <mesh position={[0, 5.85, 0]} material={toon("#70757d")}>
        <cylinderGeometry args={[0.09, 0.12, 0.4, 8]} />
      </mesh>
      <mesh position={[0, 6.1, 0.3]} rotation={[Math.PI / 2, 0, 0]} material={toon("#4a4d53")}>
        <cylinderGeometry args={[0.05, 0.05, 0.3, 8]} />
      </mesh>
      <Strut a={[0, 6.1, -0.2]} b={[0, 6.1, -1.3]} r={0.05} c="#70757d" />
      {[[0.62, -1.75, "#c0392b"], [0.62, -1.4, "#f0e6d2"], [0.46, -1.13, "#c0392b"]].map(([h, z, c], i) => (
        <mesh key={i} position={[0, 6.1, z as number]} material={toon(c as string)} castShadow>
          <boxGeometry args={[0.04, h as number, i === 2 ? 0.2 : 0.35]} />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 0]} material={toon("#8b9097")} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.5, 20, 1, true]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(PALETTE.water)}>
        <circleGeometry args={[0.61, 20]} />
      </mesh>
    </>
  );
});

/** Its wheel: eighteen pitched tin vanes held in two rims. */
const WindpumpWheel = asStatic(function WindpumpWheel() {
  return (
    <>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={toon("#c0392b")}>
        <cylinderGeometry args={[0.15, 0.15, 0.12, 14]} />
      </mesh>
      {[0.52, 1.12].map((r) => (
        <mesh key={r} material={toon("#8b9097")}>
          <torusGeometry args={[r, 0.02, 5, 36]} />
        </mesh>
      ))}
      {Array.from({ length: 18 }, (_, i) => (
        <group key={i} rotation={[0, 0, (i / 18) * Math.PI * 2]}>
          <mesh position={[0, 0.92, 0]} rotation={[0, 0.5, 0]} material={toon(i % 6 === 0 ? "#c0392b" : i % 2 ? "#e4ded0" : "#cfc8b8")} castShadow>
            <boxGeometry args={[0.24, 0.78, 0.02]} />
          </mesh>
          {i % 3 === 0 && (
            <mesh position={[0, 0.34, 0]} material={toon("#8b9097")}>
              <boxGeometry args={[0.03, 0.5, 0.03]} />
            </mesh>
          )}
        </group>
      ))}
    </>
  );
});

// ---------------------------------------------------------------- joins

/** Where a plank or walk comes off a floor: the floor-edge point, which way it heads out, and how much lies on the felt. */
interface Landing {
  edge: THREE.Vector3;
  out: THREE.Vector2;
  width: number;
  onFloor: number;
}
/** Where two level floors of different surfaces (felt, boards, water) meet. */
interface Seam {
  a: Vec2;
  b: Vec2;
  y: number;
  kind: "threshold" | "bank";
  /** Unit normal (x, z) pointing into the felt side, for a bank. */
  felt: Vec2;
}

/** Centre line of a plank or walk, finely sampled from one end to the other. */
function walkLine(p: Extract<HoleDef["pieces"][number], { kind: "strip" | "path" }>): THREE.Vector3[] {
  if (p.kind === "strip") {
    const l = Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);
    const n = Math.max(2, Math.ceil(l / 0.03));
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return new THREE.Vector3(
        p.from[0] + (p.to[0] - p.from[0]) * t,
        p.from[1] + (p.to[1] - p.from[1]) * stripRise(p, t),
        p.from[2] + (p.to[2] - p.from[2]) * t,
      );
    });
  }
  const { pts } = pathSamples(p);
  const out: THREE.Vector3[] = [];
  for (let i = 0; i + 1 < pts.length; i++)
    for (let k = 0; k < 4; k++) out.push(pts[i].clone().lerp(pts[i + 1], k / 4));
  out.push(pts[pts.length - 1].clone());
  return out;
}

function findJoins(hole: HoleDef) {
  const floors = hole.pieces.filter((p): p is FloorPiece => p.kind === "floor");
  const floorAt = (x: number, z: number, y: number) =>
    floors.some((f) => {
      const h = surfaceOf(f, x, z);
      return h !== null && Math.abs(h - y) < 0.03;
    });
  const landings: Landing[] = [];
  for (const p of hole.pieces) {
    const walk = (p.kind === "strip" && p.style === "plank") || (p.kind === "path" && p.style !== "felt");
    if (!walk) continue;
    const line = walkLine(p);
    for (const ends of [line, [...line].reverse()]) {
      const e = ends[0];
      if (!floorAt(e.x, e.z, e.y)) continue;
      let k = 0;
      while (k + 1 < ends.length && floorAt(ends[k + 1].x, ends[k + 1].z, ends[k + 1].y)) k++;
      if (k + 1 >= ends.length) continue; // lies on the floor the whole way
      const edge = ends[k];
      const next = ends[Math.min(ends.length - 1, k + 3)];
      const out = new THREE.Vector2(next.x - edge.x, next.z - edge.z).normalize();
      landings.push({ edge, out, width: p.width, onFloor: edge.distanceTo(e) });
    }
  }
  // Level floors of different surfaces sharing an edge (rectangles only).
  const seams: Seam[] = [];
  const rect = (f: FloorPiece) => ({
    x1: f.center[0] - f.size[0] / 2,
    x2: f.center[0] + f.size[0] / 2,
    z1: f.center[2] - f.size[1] / 2,
    z2: f.center[2] + f.size[1] / 2,
  });
  const look = (f: FloorPiece) => f.surface ?? "felt";
  for (let i = 0; i < floors.length; i++)
    for (let j = 0; j < floors.length; j++) {
      const A = floors[i];
      const B = floors[j];
      if (i === j || (A.shape && !A.squared) || (B.shape && !B.squared) || Math.abs(A.center[1] - B.center[1]) > 1e-3) continue;
      const kinds = [look(A), look(B)].sort().join("/");
      const kind = kinds === "boards/felt" ? "threshold" : kinds === "felt/water" ? "bank" : null;
      // Each pair once (from the felt side).
      if (!kind || look(A) !== "felt") continue;
      const a = rect(A);
      const b = rect(B);
      const y = A.center[1];
      const ox1 = Math.max(a.x1, b.x1);
      const ox2 = Math.min(a.x2, b.x2);
      const oz1 = Math.max(a.z1, b.z1);
      const oz2 = Math.min(a.z2, b.z2);
      if (Math.abs(a.z1 - b.z2) < 1e-3 && ox2 - ox1 > 0.05) seams.push({ a: [ox1, a.z1], b: [ox2, a.z1], y, kind, felt: [0, 1] });
      if (Math.abs(a.z2 - b.z1) < 1e-3 && ox2 - ox1 > 0.05) seams.push({ a: [ox1, a.z2], b: [ox2, a.z2], y, kind, felt: [0, -1] });
      if (Math.abs(a.x1 - b.x2) < 1e-3 && oz2 - oz1 > 0.05) seams.push({ a: [a.x1, oz1], b: [a.x1, oz2], y, kind, felt: [1, 0] });
      if (Math.abs(a.x2 - b.x1) < 1e-3 && oz2 - oz1 > 0.05) seams.push({ a: [a.x2, oz1], b: [a.x2, oz2], y, kind, felt: [-1, 0] });
    }
  return { landings, seams, floorAt };
}

/**
 * A patch of grass worn through to dirt where a plank comes onto the felt,
 * strongest at the floor edge and fading out past the end of the plank.
 * Clipped to the floor, so it never hangs out over a drop.
 */
function wearPatch(l: Landing, floorAt: (x: number, z: number, y: number) => boolean) {
  const len = l.onFloor + 0.5;
  const half = l.width / 2 + 0.3;
  const nu = 8;
  const nv = 10;
  const rx = -l.out.y;
  const rz = l.out.x;
  const v: number[] = [];
  const uv: number[] = [];
  const ok: boolean[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const t = j / nv;
      // Start a touch inside the edge, then run back across the felt.
      const d = 0.02 + t * len;
      const x = l.edge.x - l.out.x * d + rx * (u - 0.5) * 2 * half;
      const z = l.edge.z - l.out.y * d + rz * (u - 0.5) * 2 * half;
      v.push(x, l.edge.y + 0.0015, z);
      uv.push(u, 1 - t);
      ok.push(floorAt(x, z, l.edge.y));
    }
  const idx: number[] = [];
  const at = (i: number, j: number) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
      if (!q.every((k) => ok[k])) continue;
      idx.push(q[0], q[2], q[1], q[1], q[2], q[3]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * The little bits of carpentry that make one surface meet another believably:
 * a timber bearer under each plank where it leaves a floor, worn grass where
 * it lands, door sills where felt meets floorboards and sandy banks along
 * streams. All purely visual.
 */
export function Joins({ hole }: { hole: HoleDef }) {
  const { landings, seams, patches } = useMemo(() => {
    const { landings, seams, floorAt } = findJoins(hole);
    return { landings, seams, patches: landings.map((l) => wearPatch(l, floorAt)) };
  }, [hole]);
  const wear = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        map: wearTexture(),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        gradientMap: (toon("#ffffff") as THREE.MeshToonMaterial).gradientMap,
      }),
    [],
  );
  const bank = useMemo(
    () =>
      new THREE.MeshToonMaterial({
        map: repeated(sandTexture(), 1, 0.25),
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        gradientMap: (toon("#ffffff") as THREE.MeshToonMaterial).gradientMap,
      }),
    [],
  );
  return (
    <>
      {patches.map((g, i) => (
        <mesh key={`w${i}`} geometry={g} material={wear} receiveShadow />
      ))}
      {landings.map((l, i) => {
        // The bearer: a beam across under the plank, against the floor's face.
        const yaw = Math.atan2(l.out.x, l.out.y);
        return (
          <group key={`b${i}`} position={[l.edge.x + l.out.x * 0.07, l.edge.y - 0.24, l.edge.z + l.out.y * 0.07]} rotation={[0, yaw, 0]}>
            <mesh material={toon(PALETTE.woodDark)} castShadow receiveShadow>
              <boxGeometry args={[l.width + 0.3, 0.13, 0.13]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * (l.width / 2 + 0.06), 0, 0.068]} rotation={[Math.PI / 2, 0, 0]} material={toon("#3b3b42")}>
                <cylinderGeometry args={[0.025, 0.025, 0.012, 8]} />
              </mesh>
            ))}
          </group>
        );
      })}
      {seams.map((s, i) => {
        const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
        const cx = (s.a[0] + s.b[0]) / 2;
        const cz = (s.a[1] + s.b[1]) / 2;
        const yaw = Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]);
        if (s.kind === "threshold")
          // A door sill: a worn board along the join, just proud of both floors.
          return (
            <mesh key={`s${i}`} position={[cx, s.y + 0.002 - 0.01, cz]} rotation={[0, yaw, 0]} material={toon("#7a4a24")} receiveShadow>
              <boxGeometry args={[0.2, 0.02, len]} />
            </mesh>
          );
        // A sandy bank along the felt side of a stream.
        const w = 0.18;
        return (
          <mesh
            key={`s${i}`}
            position={[cx + (s.felt[0] * w) / 2, s.y + 0.0015, cz + (s.felt[1] * w) / 2]}
            rotation={[-Math.PI / 2, 0, yaw - Math.PI / 2]}
            material={bank}
            receiveShadow
          >
            <planeGeometry args={[len, w]} />
          </mesh>
        );
      })}
    </>
  );
}
