"use client";

import { landRise } from "./holes/contours";
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { useFrame } from "@react-three/fiber";
import {
  BallCollider,
  CuboidCollider,
  TrimeshCollider,
  CylinderCollider,
  RigidBody,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import type {
  FloorPiece,
  Piece,
  SandPiece,
  DecorPiece,
  CurrentPiece,
  HoleDef,
  MoverPiece,
  PostPiece,
  SpinnerPiece,
  StripPiece,
  TunnelPiece,
  WallPiece,
  WallStyle,
} from "./holes/types";
type Vec2 = [number, number];
import { RoundedBox } from "@react-three/drei";
import { PALETTE, SANDSTONE, surfaceMaterial, toon, toonGradient, toonMap } from "./materials";
import { brickTexture, hedgeTexture } from "./pub/gardenTextures";
import { Clapper, Landlord, Sweeper } from "./pub/gardenPieces";
import { canvasTexture,
  adobeTexture,
  bandTexture,
  barkTexture,
  checkerTexture,
  desertTexture,
  ironTexture,
  logEndTexture,
  plankTexture,
  repeated,
  signTexture,
  sleeperTexture,
  stoneTexture,
  wallPlanksTexture,
  waterTexture,
} from "./textures";
import { Building, Door, DustDevil, ExtraDecor, Floor, JumpPad, Joins, PLANK_LIFT, Path, RampBase, Sand, bunkerOnFloor, floorOutline } from "./Pieces";
import { Lump } from "./people/Folk";
import { Sitting } from "./people/Person";
import { SCORPION_SIZE, pathSamples, pointInPoly, stripRise, stripSloped, terrainY } from "./ballRules";
import RideCart from "./RideCart";
import { BarClothMesh, Barman, BeerSurge, HandFan, PintRaiser, PubPostMesh } from "./pub/BarPieces";
import { BarrelMesh, Keg, WindFans } from "./Contraptions";
import { Cannon, Revolver } from "./Guns";
import { Cow, Horse, Prop } from "./Props";
import { CushionRail } from "./pub/GamesRoom";
import { CactusMesh } from "./west/Cactus";
import { bankTexture, copingTexture, riverTexture, roadTexture, teeMatTexture, washTexture } from "./groundTextures";

const PROP_ITEMS = new Set<string>([
  "cow", "horse", "miner", "outhouse", "well", "hay", "campfire", "train", "anvil", "wanted",
  "hitch", "chicken", "boardwalk", "minecartdecor", "pickaxe", "goldpan", "crates",
  "upturnedtable", "chair", "brokenchair", "bottles", "hat", "cards", "backbar",
]);

type Theme = "town" | "ranch" | "mine" | "trail" | "graveyard";
const THEME_BY_HOLE: Theme[] = [
  "trail", "town", "trail", "trail", "mine", "town", "trail", "town", "town",
  "mine", "ranch", "graveyard", "trail", "ranch", "town", "graveyard", "ranch", "town",
];
type Item = DecorPiece["item"];
/** What runs past each hole, so they don't all have the same river. */
const BACKDROP: (Item | null)[] = [
  "railway", "road", "water", "wash", null, "road", "wash", "railway", "road",
  null, "wash", null, "water", "road", "railway", null, "wash", "road",
];
/** What stands around a hole, by theme (big things first: they need the most room). */
const THEME_PROPS: Record<Theme, { buildings: number; signs: string[]; props: Item[] }> = {
  town: {
    buildings: 5,
    signs: ["SALOON", "HOTEL", "BANK", "GENERAL STORE", "SHERIFF", "BARBER", "ASSAY OFFICE", "JAIL", "POST OFFICE", "SMITHY"],
    props: ["watertower", "well", "boardwalk", "hitch", "horse", "wanted", "crates", "anvil", "outhouse", "chicken", "wagon"],
  },
  ranch: {
    buildings: 2,
    signs: ["LIVERY", "RANCH HOUSE", "FEED & SEED", "BARN"],
    props: ["windmill", "hay", "cow", "cow", "cow", "horse", "fence", "fence", "well", "chicken", "chicken", "hay"],
  },
  mine: {
    buildings: 2,
    signs: ["ASSAY OFFICE", "MINING CO.", "TOOLS"],
    props: ["train", "minecartdecor", "miner", "miner", "pickaxe", "crates", "campfire", "rocks", "goldpan"],
  },
  trail: {
    buildings: 1,
    signs: ["TRADING POST", "STAGE STOP", "GENERAL STORE"],
    props: ["train", "wagon", "campfire", "horse", "skull", "rocks", "goldpan", "rocks", "wanted", "crates"],
  },
  graveyard: {
    buildings: 2,
    signs: ["UNDERTAKER", "CHAPEL", "SALOON"],
    props: ["windmill", "outhouse", "skull", "fence", "fence", "campfire", "wagon", "chicken", "rocks"],
  },
};
const BIG_PROPS = new Set<string>(["watertower", "windmill", "wagon", "train", "boardwalk", "outhouse", "well"]);
import { ebonyTexture, graveyardTexture, hallTexture } from "./haunted/textures";
import { HauntedPieceView } from "./haunted/Pieces";
import { driftwoodTexture, duneTexture } from "./island/textures";
import { IslandPieceView } from "./island/Pieces";
import { TheatreMoverMesh, TheatrePieceView, TicketWheel } from "./theatre/Pieces";
import { giltTexture, panelTexture, plushTexture } from "./theatre/textures";
import type { IslandPiece } from "./holes/islandTypes";
import type { HotelPiece } from "./holes/hotelTypes";
import { HotelPieceView } from "./hotel/Pieces";
import { dadoTexture, kerbTexture, noticeTexture, skirtingTexture, tilesTexture } from "./hotel/textures";
import type { SpacePiece } from "./holes/spaceTypes";
import { SpacePieceView } from "./space/Pieces";
import { hullTexture, panelTexture as screenTexture } from "./space/textures";
import type { HauntedPiece } from "./holes/hauntedTypes";
import Terrain from "./Terrain";
import { Static, asStatic } from "./Static";
import { ShowcaseContext, ThemeContext } from "./showcase";
import { Spent } from "./Spent";
import { brassTexture, oakTexture, towelTexture, leatherTexture } from "./pub/textures";
import { Chalkboard, SleepingDog, WalkingCat } from "./pub/Props";
import { PubPieceView } from "./pub/Pieces";
import { carpetAt, rollRadius } from "./theatre/clock";
import type { Neighbour } from "./neighbours";
import { Pool, Waterfall } from "./Water";
import { KickHorse } from "./KickHorse";
import { Wandering, WestPieceView, WestPostMesh, WhiskeyMesh } from "./west/Pieces";
import { shuttle } from "./west/rules";
import { CRITTER_SIZE, GasFlare, MouseMesh } from "./pub/CellarPieces";
import { OBSTACLE_GROUPS, SURFACE_GROUPS } from "./groups";
import { BALL_RADIUS, CUP_DEPTH, CUP_RADIUS, DESERT_SIZE, DESERT_Y, PHYSICS_STEP } from "./constants";
import { gameRefs } from "./refs";
import { role } from "./online/role";
import { play } from "./sfx";
import { Sheen, waterMaterial } from "./Sheen";
import { useWobble } from "./strikes";
import { useKinematicTrack } from "./kinematics";
import { useGame } from "./store";
import { faceOf } from "./faces";

const FELT = { friction: 0.8, restitution: 0.05 };
const BUMPER = { friction: 0.1, restitution: 0.85 };

function useSandstone() {
  const theme = useContext(ThemeContext);
  return useMemo(() => (theme === "hotel" ? toon("#9a8f86") : theme === "theatre" ? toonMap(repeated(panelTexture(), 0.5, 0.5)) : theme === "space" ? toon("#8d99bd") : theme === "island" ? toonMap(repeated(duneTexture(), 0.4, 0.4)) : theme === "haunted" ? toonMap(repeated(graveyardTexture(), 0.5, 0.8)) : theme === "pub" ? toonMap(oakTexture()) : toonMap(bandTexture(SANDSTONE))), [theme]);
}

/**
 * A straight strip (felt ramp, kicker or plank) as a thin surface mesh plus
 * its sides. The collider is the top surface only, never a box: the corner of
 * a box where it meets the next floor catches a rolling ball and kicks it up.
 */
function Strip({ piece }: { piece: StripPiece }) {
  const theme = useContext(ThemeContext);
  const plank = piece.style === "plank" || piece.style === "rail" || piece.style === "brass" || piece.style === "board" || piece.style === "stick";
  const { top, topGeom, sideGeom, kickerSides, supports } = useMemo(() => {
    const [fx, fy, fz] = piece.from;
    const dx = piece.to[0] - fx;
    const dy = piece.to[1] - fy;
    const dz = piece.to[2] - fz;
    const l = Math.hypot(dx, dz) || 1;
    const rx = -dz / l;
    const rz = dx / l;
    const hw = piece.width / 2;
    const tb = Math.tan(piece.bank ?? 0) * hw;
    const sloped = stripSloped(piece);
    // Short segments: long thin triangles are what the physics engine trips over.
    const n = sloped ? Math.max(8, Math.ceil(l / 0.12)) : Math.max(2, Math.ceil(l / 0.3));
    // Planks (and runners) are drawn a hair above their collider, so they never flicker against felt they lie on.
    const lift = plank || piece.style === "runner" ? PLANK_LIFT : 0;
    const tv: number[] = [];
    const vv: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = fx + dx * t;
      const z = fz + dz * t;
      const y = fy + dy * stripRise(piece, t);
      const L = [x - rx * hw, y - tb, z - rz * hw];
      const R = [x + rx * hw, y + tb, z + rz * hw];
      tv.push(...L, ...R);
      vv.push(L[0], L[1] + lift, L[2], R[0], R[1] + lift, R[2]);
      if (plank) uv.push(-hw, t * l, hw, t * l);
      else uv.push(L[0], -L[2], R[0], -R[2]);
    }
    // Face up: (L0, L1, R0) must wind counter-clockwise seen from above.
    const ti: number[] = [];
    const L0 = new THREE.Vector3(tv[0], tv[1], tv[2]);
    const R0 = new THREE.Vector3(tv[3], tv[4], tv[5]);
    const L1 = new THREE.Vector3(tv[6], tv[7], tv[8]);
    const up = L1.sub(L0).cross(R0.sub(L0)).y > 0;
    for (let i = 0; i < n; i++) {
      const a = i * 2;
      if (up) ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const topGeom = new THREE.BufferGeometry();
    topGeom.setAttribute("position", new THREE.Float32BufferAttribute(vv, 3));
    topGeom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    topGeom.setIndex(ti);
    topGeom.computeVertexNormals();
    // Thick sides and ends.
    const sv: number[] = [];
    const si: number[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i * 6;
      sv.push(vv[k], vv[k + 1], vv[k + 2], vv[k], vv[k + 1] - 0.2, vv[k + 2]);
      sv.push(vv[k + 3], vv[k + 4], vv[k + 5], vv[k + 3], vv[k + 4] - 0.2, vv[k + 5]);
    }
    for (let i = 0; i < n; i++) {
      const a = i * 4;
      si.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      si.push(a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
    }
    const last = n * 4;
    si.push(0, 2, 1, 1, 2, 3, last, last + 1, last + 2, last + 1, last + 3, last + 2);
    const sideGeom = new THREE.BufferGeometry();
    sideGeom.setAttribute("position", new THREE.Float32BufferAttribute(sv, 3));
    sideGeom.setIndex(si);
    sideGeom.computeVertexNormals();
    // A kicker stands up off the floor with nothing walling its sides: make
    // them walls, from just under its top edge down to the floor, so a ball
    // that runs into the side bounces off like any other wall rather than
    // slipping under the ramp or climbing up its side onto it.
    let kickerSides: { vertices: Float32Array; indices: Uint32Array } | null = null;
    if (piece.launch || piece.sided) {
      const base = Math.min(fy, piece.to[1]) - 0.05;
      const kv: number[] = [];
      const ki: number[] = [];
      for (let i = 0; i <= n; i++) {
        const k = i * 6;
        kv.push(tv[k], tv[k + 1] - 0.004, tv[k + 2], tv[k], base, tv[k + 2]);
        kv.push(tv[k + 3], tv[k + 4] - 0.004, tv[k + 5], tv[k + 3], base, tv[k + 5]);
      }
      for (let i = 0; i < n; i++) {
        const a = i * 4;
        ki.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
        ki.push(a + 2, a + 6, a + 3, a + 3, a + 6, a + 7);
      }
      kickerSides = { vertices: Float32Array.from(kv), indices: Uint32Array.from(ki) };
    }
    // Wooden supports down to the desert floor, purely visual.
    const supports: THREE.Vector3[] = [];
    if (piece.style === "plank") {
      const m = Math.max(2, Math.floor(l / 2.2));
      for (let i = 1; i < m; i++) {
        const t = i / m;
        supports.push(new THREE.Vector3(fx + dx * t, fy + dy * stripRise(piece, t), fz + dz * t));
      }
    }
    return { top: { vertices: Float32Array.from(tv), indices: Uint32Array.from(ti) }, topGeom, sideGeom, kickerSides, supports };
  }, [piece, plank]);
  const topMat = plank
    ? piece.style === "rail"
      ? toon(PALETTE.rail)
      : piece.style === "brass"
        ? toon("#e2b33c")
        : piece.style === "board"
          ? theme === "theatre"
            ? surfaceMaterial("plank", plankTexture)
            : toon("#d9b07a")
          : piece.style === "stick"
            ? toon("#5a2e14")
            : surfaceMaterial("plank", plankTexture)
    : piece.cover
      ? piece.cover === "cushion"
        ? surfaceMaterial("pub:strip-leather", () => repeated(leatherTexture(), 1.6, 1.6))
        : piece.cover === "towel"
          ? surfaceMaterial("pub:strip-towel", () => repeated(towelTexture(), 1.1, 1.1))
          : surfaceMaterial("plank", plankTexture)
    : piece.style === "runner"
      ? theme === "theatre"
        ? surfaceMaterial("theatre:runner", () => repeated(plushTexture(), 0.4, 0.4))
        : surfaceMaterial("haunt:runner", () => repeated(hallTexture(), 0.4, 0.4))
      : surfaceMaterial(`felt:${PALETTE.felt}`, () => checkerTexture(PALETTE.felt, PALETTE.feltAlt));
  const sideMat = useMemo(() => {
    const m = toon(PALETTE.woodDark).clone();
    m.side = THREE.DoubleSide;
    // Its ends butt up flush against floors and other slopes: let those win, or the two flicker.
    m.polygonOffset = true;
    m.polygonOffsetFactor = 0.25;
    m.polygonOffsetUnits = 4;
    return m;
  }, []);
  if (piece.style === "hidden")
    return (
      <RigidBody type="fixed" colliders={false} {...FELT}>
        <TrimeshCollider args={[top.vertices, top.indices, 144] as unknown as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
      </RigidBody>
    );
  return (
    <>
      {!plank && !piece.hidden && <RampBase piece={piece} />}
      <RigidBody type="fixed" colliders={false} {...FELT}>
        <TrimeshCollider args={[top.vertices, top.indices, 144] as unknown as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
        {kickerSides && (
          <TrimeshCollider args={[kickerSides.vertices, kickerSides.indices] as [Float32Array, Uint32Array]} friction={0.1} restitution={0.5} collisionGroups={OBSTACLE_GROUPS} />
        )}
        {!piece.hidden && <mesh geometry={topGeom} material={topMat} receiveShadow castShadow />}
        {!piece.hidden && <mesh geometry={sideGeom} material={sideMat} castShadow />}
      </RigidBody>
      {supports.map((p, i) => {
        const h = p.y - 0.2 - DESERT_Y;
        return (
          <mesh key={i} position={[p.x, DESERT_Y + h / 2, p.z]} material={toon(PALETTE.woodDark)} castShadow>
            <boxGeometry args={[0.18, h, 0.18]} />
          </mesh>
        );
      })}
    </>
  );
}

/** A box whose UVs are in wall-texture units, so textures keep their size on any length. */
const wallBoxCache = new Map<string, THREE.BufferGeometry>();
function wallBox(w: number, h: number, l: number) {
  const key = `${w.toFixed(2)}:${h.toFixed(2)}:${l.toFixed(2)}`;
  let g = wallBoxCache.get(key);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, l);
  const uv = g.getAttribute("uv") as THREE.BufferAttribute;
  // Face order: +x, -x, +y, -y, +z, -z (4 vertices each). One repeat = 2 m × 0.5 m.
  const dims: [number, number][] = [
    [l, h],
    [l, h],
    [w, l],
    [w, l],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / 2, (uv.getY(i) * dims[f][1]) / 0.5);
    }
  }
  wallBoxCache.set(key, g);
  return g;
}

const WALL_TEX: Record<Exclude<WallStyle, "sandstone" | "logs">, () => THREE.Texture> = {
  oak: oakTexture,
  brass: brassTexture,
  planks: wallPlanksTexture,
  adobe: adobeTexture,
  stone: stoneTexture,
  sleepers: sleeperTexture,
  iron: ironTexture,
  spring: wallPlanksTexture,
  cushion: wallPlanksTexture,
  brick: brickTexture,
  hedge: hedgeTexture,
  graveyard: graveyardTexture,
  ebony: ebonyTexture,
  shield: ebonyTexture,
  driftwood: driftwoodTexture,
  gilt: giltTexture,
  hull: hullTexture,
  kerb: kerbTexture,
  tiles: tilesTexture,
  lobby: skirtingTexture,
  dado: dadoTexture,
};

/** How far apart two straight lines on the ground come (0 where they cross). */
function wallGap(a: WallPiece, b: WallPiece) {
  const side = (p: Vec2, q: Vec2, r: Vec2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (side(a.from, a.to, b.from) * side(a.from, a.to, b.to) < 0 && side(b.from, b.to, a.from) * side(b.from, b.to, a.to) < 0) return 0;
  const off = ([x, z]: Vec2, w: WallPiece) => {
    const [dx, dz] = [w.to[0] - w.from[0], w.to[1] - w.from[1]];
    const t = THREE.MathUtils.clamp(((x - w.from[0]) * dx + (z - w.from[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return Math.hypot(x - w.from[0] - dx * t, z - w.from[1] - dz * t);
  };
  return Math.min(off(a.from, b), off(a.to, b), off(b.from, a), off(b.to, a));
}

/**
 * Where two walls meet, their tops and faces would lie in exactly the same plane and flicker through
 * each other: so each is drawn a few millimetres off every other it touches. By piece, how many steps off.
 */
function wallShims(pieces: Piece[]) {
  const out = new Map<Piece, number>();
  const done: WallPiece[] = [];
  for (const p of pieces) {
    if (p.kind !== "wall" || p.hidden) continue;
    const taken = new Set(done.filter((q) => wallGap(p, q) < ((p.thickness ?? 0.34) + (q.thickness ?? 0.34)) / 2 + 0.1).map((q) => out.get(q)));
    let k = 0;
    while (taken.has(k)) k++;
    out.set(p, k);
    done.push(p);
  }
  return out;
}

function Wall({ piece, style: holeStyle, shim = 0 }: { piece: WallPiece; style?: WallStyle; shim?: number }) {
  const style = piece.style ?? holeStyle ?? "sandstone";
  const height = piece.height ?? 0.45;
  const thickness = piece.thickness ?? 0.34;
  const y1 = piece.y ?? 0;
  const y2 = piece.y2 ?? y1;
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const flat = Math.hypot(x2 - x1, z2 - z1);
  const len = Math.hypot(flat, y2 - y1) + thickness; // overlap the corners
  const quaternion = useMemo(() => {
    const yaw = Math.atan2(x2 - x1, z2 - z1);
    const pitch = Math.atan2(y2 - y1, flat);
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, "YXZ"));
  }, [x1, z1, x2, z2, y1, y2, flat]);
  const sand = useSandstone();
  const mat = useMemo(() => {
    if (style === "sandstone") return sand;
    if (style === "driftwood") return [toonMap(driftwoodTexture()), toonMap(logEndTexture(), "#fff2e2"), toonMap(logEndTexture(), "#fff2e2")];
    if (style === "logs") return [toonMap(barkTexture()), toonMap(logEndTexture()), toonMap(logEndTexture())];
    return toonMap(WALL_TEX[style]());
  }, [style, sand]);

  let visual: React.ReactNode;
  if (piece.hidden) {
    visual = null;
  } else if (style === "spring") {
    visual = <SpringRail thickness={thickness} height={height} len={len} />;
  } else if (style === "cushion") {
    visual = <CushionRail thickness={thickness} height={height} len={len} />;
  } else if (style === "sandstone") {
    // Rounded sandstone bumper; it sits a touch lower so the top bulges like a kerb.
    visual = (
      <RoundedBox
        args={[thickness, height + 0.12, len]}
        radius={Math.min(thickness, height) * 0.48}
        smoothness={3}
        position={[0, -0.06, 0]}
        material={mat as THREE.Material}
        castShadow
        receiveShadow
      />
    );
  } else if (style === "logs" || style === "driftwood") {
    // Two stacked logs, a little proud of the ends.
    const r = Math.min(thickness / 2, (height + 0.06) / 4);
    visual = (
      <Static>
{[0, 1].map((k) => (
      <mesh
        key={k}
        position={[0, -height / 2 + r + k * r * 1.85 - 0.04, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={mat as THREE.Material[]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[r, r * 1.04, len - thickness + r * 2.4, 12]} />
      </mesh>
    ))}
      </Static>
    );
  } else {
    const cap = style === "adobe" || style === "graveyard" || style === "stone" || style === "brick" || style === "gilt";
    const posts = style === "planks" ? Math.max(1, Math.round(len / 1.8)) : 0;
    visual = (
      <Static>
        <mesh geometry={wallBox(thickness, height + 0.08, len)} position={[0, -0.04, 0]} material={mat as THREE.Material} castShadow receiveShadow />
        {cap && (
          <mesh position={[0, height / 2 + 0.02, 0]} geometry={wallBox(thickness + 0.06, 0.06, len + 0.04)} material={style === "gilt" ? toon("#f0c257") : toonMap(copingTexture(style === "graveyard" ? "#9095a6" : style === "adobe" ? "#e8c9a0" : style === "brick" ? "#9a8f80" : "#978a7a"))} castShadow receiveShadow />
        )}
        {Array.from({ length: posts && posts + 1 }, (_, k) => (
          <mesh key={k} position={[0, 0.03, -len / 2 + (len * k) / posts]} material={toon(PALETTE.woodDark)} castShadow>
            <boxGeometry args={[thickness + 0.08, height + 0.14, 0.14]} />
          </mesh>
        ))}
      </Static>
    );
  }
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[(x1 + x2) / 2, (y1 + y2) / 2 + height / 2, (z1 + z2) / 2]}
      quaternion={quaternion}
      {...BUMPER}
      restitution={piece.bounce ?? BUMPER.restitution}
    >
      <CuboidCollider args={[thickness / 2, height / 2, len / 2]} collisionGroups={OBSTACLE_GROUPS} />
      <group position={[0, shim * 0.0035, 0]} scale={[1 + (shim * 0.006) / thickness, 1, 1 + (shim * 0.006 + 0.003) / len]}>
        {visual}
      </group>
    </RigidBody>
  );
}

/**
 * A springy rubber rail: a red rubber cushion on a timber footing, with steel
 * coil springs showing at the ends. It squashes and flashes when a ball hits it.
 */
function SpringRail({ thickness, height, len }: { thickness: number; height: number; len: number }) {
  const pad = useRef<THREE.Group>(null);
  const glow = useMemo(() => new THREE.MeshToonMaterial({ color: "#e0302a", emissive: "#ff5a3a", emissiveIntensity: 0 }), []);
  const last = useRef(-1);
  const flash = useRef(0);
  const me = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    // Flash when the current ball is right up against it.
    const g = me.current;
    const ball = gameRefs.ball;
    if (g && ball) {
      const p = ball.translation();
      const local = g.worldToLocal(new THREE.Vector3(p.x, p.y, p.z));
      const v = ball.linvel();
      const near = Math.abs(local.x) < thickness / 2 + BALL_RADIUS + 0.05 && Math.abs(local.z) < len / 2 && Math.abs(local.y) < height;
      if (near && Math.hypot(v.x, v.z) > 0.5 && gameRefs.physTime - last.current > 0.25) {
        last.current = gameRefs.physTime;
        flash.current = 1;
      }
    }
    flash.current = Math.max(0, flash.current - dt * 4);
    glow.emissiveIntensity = flash.current * 0.8;
    if (pad.current) pad.current.scale.set(1 - flash.current * 0.25, 1, 1);
  });
  return (
    <group ref={me}>
      <mesh position={[0, -height / 2 + 0.06, 0]} material={toon(PALETTE.woodDark)} castShadow receiveShadow>
        <boxGeometry args={[thickness + 0.06, 0.12, len]} />
      </mesh>
      <group ref={pad}>
        <RoundedBox args={[thickness, height - 0.06, len - thickness * 0.5]} radius={Math.min(thickness, height) * 0.45} smoothness={3} position={[0, 0.03, 0]} material={glow} castShadow />
        <mesh position={[0, 0.1, 0]} material={toon("#f2c230")}>
          <boxGeometry args={[thickness + 0.015, 0.05, len - thickness * 0.8]} />
        </mesh>
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * (len / 2 - thickness * 0.15)]}>
          <mesh material={toon("#9aa3ad")}>
            <cylinderGeometry args={[thickness * 0.32, thickness * 0.32, height, 10, 6, true]} />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[0, -height / 2 + 0.08 + k * ((height - 0.12) / 3), 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#c8d0d8")}>
              <torusGeometry args={[thickness * 0.34, 0.018, 5, 12]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Everybody (and everything) that goes to and fro in the theatre, and what's said when one runs into you. */
const HOUSE_TOASTS: Record<string, string> = {
  porter: "Mind your backs! Luggage coming through!",
  paperboy: "Extra! Extra! Mind your ball!",
  latecomer: "So sorry! Terribly late!",
  carpetroll: "Flattened by the stair carpet!",
  usher: "Tickets, please!",
  icecream: "Ices! Get your ices!",
  champagne: "Bubbly coming through!",
  bow: "Bowled over by a violin!",
  panto: "Moo! (Both ends of it)",
  bowsprit: "Mind the bowsprit!",
  cards: "Shuffled!",
  bishop: "Bless you! Sorry! Wrong room!",
  barrelman: "Nothing on but a barrel!",
  costumes: "Swished aside by the frocks!",
  press: "Hissss! Pressed!",
  painter: "Mind the wet paint!",
  sandbags: "Counterweights coming through!",
  net: "Caught in the gladiator's net!",
  mirrorball: "Dazzled by the mirror ball!",
  lightstairs: "Mind the stairs!",
  sandbag: "Swung at by a sandbag!",
  flown: "Look out! Scenery!",
  rainbox: "Rained off!",
  cradle: "Rattled!",
  weight: "One tonne! (It's painted on)",
  company: "Take a bow!",
  waves: "Splash! (Plywood)",
  curtain: "Swept up in the curtain!",
};
/** Those of them that don't turn round to go back: things on rails, wires and castors. */
const HOUSE_BACKS_UP = new Set(["carpetroll", "bow", "bowsprit", "cards", "costumes", "press", "sandbags", "mirrorball", "lightstairs", "sandbag", "flown", "rainbox", "cradle", "weight", "waves", "curtain"]);

/**
 * Something that shuttles back and forth: a minecart, a tumbleweed, a
 * scorpion or a rattlesnake. Critters and tumbleweeds bat the ball out of
 * their lane (so it can't get caught going back and forth with them forever).
 */
function Mover({ piece }: { piece: MoverPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const weed = useRef<THREE.Group>(null);
  const critter = useRef<THREE.Group>(null);
  const style = piece.style ?? "minecart";
  const isBarrel = style === "barrel";
  const isWeed = style === "tumbleweed" || isBarrel;
  const isCloth = style === "barcloth";
  // A regular's big pint, set down on the foot rail and lifted again (it doesn't turn round).
  const isBoot = style === "pintarm";
  const isGlass = style === "whiskey";
  // The theatre's: the ones on foot turn round at each end, the carpet rolls back.
  const isHouse = style in HOUSE_TOASTS;
  const backsUp = isBoot || HOUSE_BACKS_UP.has(style);
  const isCritter = isGlass || isBoot || style === "scorpion" || style === "snake" || style === "cow" || style === "stagecoach" || style === "hearse" || style === "dog" || style === "cat" || style === "mouse" || style === "landlord" || style === "sweeper" || style === "clapper" || isCloth || isHouse;
  const [w, h, d] =
    piece.size ??
    (style === "mouse" || isBarrel
      ? CRITTER_SIZE[style]
      : isWeed
      ? [0.9, 0.9, 0.9]
      : style === "scorpion"
        ? SCORPION_SIZE
        : style === "snake"
          ? [1.3, 0.14, 0.16]
          : style === "cow"
            ? [1.25, 0.9, 0.55]
            : style === "stagecoach" || style === "hearse"
              ? [3.0, 1.1, 1.1]
              : style === "dog"
                ? [3.0, 0.8, 1.1]
                : style === "cat"
                  ? [1.4, 0.6, 0.7]
                  : style === "landlord"
                    ? [0.5, 1.9, 0.5]
                    : style === "clapper"
                      ? [0.22, 0.5, 0.22]
                      : isBoot
                        ? [0.75, 1.3, 0.75]
                      : [1.1, 0.55, 0.8]);
  const from = useMemo(() => new THREE.Vector3(...piece.from), [piece.from]);
  const to = useMemo(() => new THREE.Vector3(...piece.to), [piece.to]);
  const yaw = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2;
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const last = useMemo(() => new THREE.Vector3().copy(from), [from]);
  const rollAxis = useMemo(() => {
    const dir = to.clone().sub(from).normalize();
    return new THREE.Vector3(dir.z, 0, -dir.x); // up × dir
  }, [from, to]);
  const lift = h / 2 + (isWeed ? 0.02 : isCritter ? 0.005 : 0.06);
  const time = useRef(0);
  const ease = (tt: number) => shuttle(piece, tt);
  // Critters turn round at each end of their patrol.
  const facing = (forward: boolean) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw + (forward ? 0 : Math.PI), 0));
  useKinematicTrack(body, time, (tt) => {
    const { k, forward } = ease(tt);
    const p = from.clone().lerp(to, k);
    p.y += landRise(piece.land, p.x, p.z);
    const q = isCritter && !backsUp ? facing(forward) : null;
    return { p: { x: p.x, y: p.y + lift, z: p.z }, ...(q ? { q: { x: q.x, y: q.y, z: q.z, w: q.w } } : {}) };
  });
  const qTmp = useMemo(() => new THREE.Quaternion(), []);
  const eTmp = useMemo(() => new THREE.Euler(), []);
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    // Tumbleweeds run on the game's physics clock, so the wind blowing them
    // (which the ball rules time off the same clock) always matches.
    if (isWeed || piece.sting) time.current = gameRefs.physTime;
    else time.current = role.on ? gameRefs.physTime : time.current + PHYSICS_STEP;
    const { k, forward } = ease(time.current);
    tmp.copy(from).lerp(to, k);
    tmp.y += landRise(piece.land, tmp.x, tmp.z);
    tmp.y += lift;
    body.current.setNextKinematicTranslation(tmp);
    if (isCritter && !backsUp) {
      eTmp.set(0, yaw + (forward ? 0 : Math.PI), 0);
      qTmp.setFromEuler(eTmp);
      body.current.setNextKinematicRotation(qTmp);
    }
    if (weed.current) {
      // Roll the tumbleweed by the distance travelled.
      const moved = tmp.clone().sub(last);
      const sign = Math.sign(moved.dot(to.clone().sub(from)));
      weed.current.rotateOnWorldAxis(rollAxis, (sign * moved.length()) / (w / 2));
    }
    last.copy(tmp);
  });
  useFrame(({ clock }) => {
    const c = critter.current;
    if (!c) return;
    // Wiggle.
    (style === "scorpion" ? (c.children[0]?.children ?? []) : c.children).forEach((ch, i) => {
      if (ch.userData.seg !== undefined) ch.position.z = Math.sin(clock.elapsedTime * 9 + ch.userData.seg * 0.9) * (style === "snake" ? 0.06 : 0.01);
      if (ch.userData.tail) ch.rotation.x = Math.sin(clock.elapsedTime * 5) * 0.22;
      void i;
    });
  });

  /** Knock a ball sideways out of our lane, away from the middle of our path. */
  const knock = (other: { rigidBody?: RapierRigidBody }) => {
    const b = other.rigidBody;
    if (!b || !b.isDynamic() || !body.current) return;
    // A sting is dealt with by the ball rules (so the CPU's practice putts feel it too). A glass is only in the way.
    if (piece.sting || isGlass) return;
    const c = body.current.translation();
    const p = b.translation();
    const lx = to.x - from.x;
    const lz = to.z - from.z;
    const l = Math.hypot(lx, lz) || 1;
    const nx = -lz / l;
    const nz = lx / l;
    let side = Math.sign((p.x - c.x) * nx + (p.z - c.z) * nz);
    if (side === 0) side = 1;
    const v = b.linvel();
    const out = (v.x * nx + v.z * nz) * side;
    // The barman's cloth sweeps a ball along with it, the way it's wiping.
    if (isCloth) {
      const k = ease(time.current);
      const dir = k.forward ? 1 : -1;
      const ux = (lx / l) * dir;
      const uz = (lz / l) * dir;
      const vv = b.linvel();
      b.setLinvel({ x: ux * 2.6 + nx * side * 0.6, y: Math.min(vv.y, 0.2), z: uz * 2.6 + nz * side * 0.6 }, true);
      if (b === gameRefs.ball) useGame.getState().showToast("Wiped along the bar!");
      return;
    }
    // The pint shoves a ball off the way it's being set down (off the rail).
    if (isBoot) {
      if (!ease(time.current).forward) return;
      b.setLinvel({ x: v.x + (lx / l) * 2.4, y: Math.min(v.y, 0.3), z: v.z * 0.5 + (lz / l) * 2.4 }, true);
      if (b === gameRefs.ball) useGame.getState().showToast("Knocked off by a pint!");
      return;
    }
    const want = style === "mouse" ? 1.8 : isBarrel ? 3.6 : style === "scorpion" ? 4.2 : style === "snake" ? 3.2 : style === "stagecoach" || style === "hearse" ? 4.5 : style === "cow" ? 2.8 : 2.4;
    if (out < want) {
      const add = want - out;
      b.setLinvel({ x: v.x + nx * side * add, y: Math.min(v.y, 0.3), z: v.z + nz * side * add }, true);
    }
    if ((isCritter || isBarrel) && b === gameRefs.ball) useGame
        .getState()
        .showToast(
          style === "scorpion"
            ? "Stung by a scorpion!"
            : isHouse
              ? HOUSE_TOASTS[style]
            : style === "cow"
              ? "Moo! Out of the way!"
              : style === "stagecoach"
                ? "Run down by the stagecoach!"
                : style === "hearse"
                  ? "Run down by the hearse!"
                  : style === "mouse"
                    ? "Squeak! A mouse ran into you"
                  : isBarrel
                    ? "Flattened by a rolling barrel!"
                  : style === "dog"
                    ? "Nudged by the pub dog!"
                    : style === "cat"
                      ? "The cat's in the way!"
                      : style === "landlord"
                        ? "Mind the mop!"
                      : style === "sweeper"
                        ? "Swept aside!"
                        : style === "clapper"
                          ? "DING! Clanged by the bell"
                          : "Rattlesnake!",
        );
  };

  const track = {
    len: from.distanceTo(to) + w + 0.6,
    mid: from.clone().add(to).multiplyScalar(0.5),
  };

  if (isWeed || isCritter) {
    return (
      <>
      {isCloth && <Barman body={body} piece={piece} />}
      {isBoot && <PintRaiser body={body} piece={piece} />}
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[piece.from[0], piece.from[1] + lift, piece.from[2]]}
        rotation={isCritter ? [0, yaw, 0] : undefined}
        {...BUMPER}
        onCollisionEnter={({ other }) => knock(other as { rigidBody?: RapierRigidBody })}
      >
        {isBarrel ? (
          <>
            <BallCollider args={[w / 2]} collisionGroups={OBSTACLE_GROUPS} />
            <group ref={weed}>
              <group quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), rollAxis.clone().normalize())}>
                <group position={[0, -w * 0.55, 0]}>
                  <BarrelMesh radius={w / 2 - 0.03} height={w * 1.1} seed={3} />
                </group>
              </group>
            </group>
          </>
        ) : isWeed ? (
          <>
            <BallCollider args={[w / 2]} collisionGroups={OBSTACLE_GROUPS} />
            <group ref={weed}>
              <mesh material={toon("#b88a4e")} castShadow>
                <icosahedronGeometry args={[w / 2, 1]} />
              </mesh>
              {Array.from({ length: 14 }, (_, i) => {
                const a = i * 2.39996;
                const y = 1 - (i / 13) * 2;
                const r = Math.sqrt(1 - y * y);
                return (
                  <mesh
                    key={i}
                    position={[Math.cos(a) * r * w * 0.45, y * w * 0.45, Math.sin(a) * r * w * 0.45]}
                    rotation={[a, i, a * 0.5]}
                    material={toon("#8d6533")}
                  >
                    <torusGeometry args={[w * 0.22, 0.025, 4, 10]} />
                  </mesh>
                );
              })}
            </group>
          </>
        ) : (
          <>
            {/* local x = direction of travel */}
            <CuboidCollider args={[w / 2, Math.max(h, 0.16) / 2, d / 2]} collisionGroups={OBSTACLE_GROUPS} />
            {/* A big scorpion is the same beast, scaled up (tail, claws and all). */}
            {/* (The way it goes is -x; most of these are drawn facing +x.) */}
            <group ref={critter} rotation={[0, FACES_EAST.has(style) ? Math.PI : 0, 0]} scale={style === "scorpion" ? w / SCORPION_SIZE[0] : 1}>
              {style === "scorpion" ? (
                <ScorpionMesh w={SCORPION_SIZE[0]} d={(d * SCORPION_SIZE[0]) / w} />
              ) : style === "cow" ? (
                <Cow at={[0, -h / 2, 0]} rotation={Math.PI / 2} scale={0.8} />
              ) : style === "stagecoach" ? (
                <StagecoachMesh w={w} h={h} />
              ) : style === "hearse" ? (
                <HearseMesh w={w} h={h} />
              ) : style === "mouse" ? (
                <MouseMesh w={w} />
              ) : style === "dog" ? (
                <SleepingDog at={[-0.1 * w, -h / 2, 0]} rotation={0} scale={w / 7.6} />
              ) : style === "cat" ? (
                <WalkingCat at={[0, -h / 2, 0]} rotation={Math.PI} scale={w / 2.9} />
              ) : isHouse ? (
                <TheatreMoverMesh piece={piece} />
              ) : isCloth ? (
                <BarClothMesh w={w} h={h} d={d} />
              ) : isBoot ? (
                <group />
              ) : isGlass ? (
                <WhiskeyMesh w={w} h={h} />
              ) : style === "landlord" ? (
                <Landlord h={h} />
              ) : style === "sweeper" ? (
                <Sweeper w={w} h={h} />
              ) : style === "clapper" ? (
                <Clapper h={h} pivot={[(piece.from[0] + piece.to[0]) / 2, Math.max(piece.from[1], piece.to[1]) + 1.7, (piece.from[2] + piece.to[2]) / 2]} />
              ) : (
                <SnakeMesh w={w} />
              )}
            </group>
          </>
        )}
      </RigidBody>
      </>
    );
  }

  return (
    <>
      {/* Rails */}
      <group position={[track.mid.x, track.mid.y + 0.012, track.mid.z]} rotation={[0, yaw - Math.PI / 2, 0]}>
        {[-d * 0.32, d * 0.32].map((o) => (
          <mesh key={o} position={[o, 0, 0]} material={toon(PALETTE.rail)}>
            <boxGeometry args={[0.05, 0.02, track.len]} />
          </mesh>
        ))}
        {Array.from({ length: Math.floor(track.len / 0.5) }, (_, i) => (
          <mesh key={i} position={[0, -0.004, -track.len / 2 + 0.25 + i * 0.5]} material={toon(PALETTE.woodDark)}>
            <boxGeometry args={[d * 0.9, 0.012, 0.12]} />
          </mesh>
        ))}
      </group>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[piece.from[0], piece.from[1] + h / 2 + 0.06, piece.from[2]]}
        rotation={[0, yaw, 0]}
        {...BUMPER}
      >
        <CuboidCollider args={[w / 2, h / 2, d / 2]} collisionGroups={OBSTACLE_GROUPS} />
        <mesh material={toon("#7d4a24")} castShadow>
          <boxGeometry args={[w, h, d]} />
        </mesh>
        <mesh position={[0, h / 2 + 0.01, 0]} material={toon("#3b3b40")}>
          <boxGeometry args={[w * 0.86, 0.04, d * 0.8]} />
        </mesh>
        {/* Gold nuggets peeking out */}
        {[-0.2, 0.05, 0.25].map((x, i) => (
          <mesh key={i} position={[x * w, h / 2 + 0.06, (i - 1) * 0.12]} material={toon("#f2c230")}>
            <icosahedronGeometry args={[0.1, 0]} />
          </mesh>
        ))}
        {[-w * 0.32, w * 0.32].map((x) =>
          [-d / 2, d / 2].map((z) => (
            <mesh key={`${x}${z}`} position={[x, -h / 2 + 0.02, z]} rotation={[Math.PI / 2, 0, 0]} material={toon("#2b2b30")}>
              <cylinderGeometry args={[0.12, 0.12, 0.06, 10]} />
            </mesh>
          )),
        )}
      </RigidBody>
    </>
  );
}

const FACES_EAST = new Set(["scorpion", "snake", "cow", "stagecoach", "hearse", "mouse"]);

let wheelGeometry: THREE.BufferGeometry | null = null;
/** A spoked cart wheel, 1 in radius, standing up and facing along z, with a stub of its axle reaching in behind. */
function cartWheel() {
  if (wheelGeometry) return wheelGeometry;
  const parts: THREE.BufferGeometry[] = [new THREE.TorusGeometry(0.9, 0.1, 6, 22), new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6).rotateX(Math.PI / 2)];
  for (let i = 0; i < 4; i++) parts.push(new THREE.BoxGeometry(0.1, 1.8, 0.1).rotateZ((i / 4) * Math.PI));
  return (wheelGeometry = mergeGeometries(parts)!);
}

/** Wheels, axles, the driver's seat (up on the front of the roof, clear of the horse) and the shafts: what both coaches stand on. */
function Running({ cx, base, wheel, wood, hub }: { cx: number; base: number; wheel: string; wood: string; hub: string }) {
  return (
    <group>
      {[-1, 1].map((s) =>
        [cx - 0.5, cx + 0.5].map((x, i) => {
          const r = i ? 0.32 : 0.4;
          return (
            <group key={`${s}${x}`} position={[x, base + r, s * 0.6]}>
              <mesh geometry={cartWheel()} scale={[r, r, 0.4]} material={toon(wheel)} castShadow />
              <Lump at={[0, 0, s * 0.06]} s={[0.055, 0.055, 0.04]} c={hub} />
            </group>
          );
        }),
      )}
      {/* His seat, a footboard and the lamps either side of it. */}
      <mesh position={[cx + 0.4, base + 1.5, 0]} material={toon(wood)} castShadow>
        <boxGeometry args={[0.3, 0.14, 0.7]} />
      </mesh>
      <mesh position={[cx + 0.78, base + 1.2, 0]} rotation={[0, 0, 0.45]} material={toon(wood)} castShadow>
        <boxGeometry args={[0.3, 0.04, 0.6]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[cx + 0.75, base + 1.2, s * 0.5]}>
          <mesh material={toon("#ffe39a")}>
            <boxGeometry args={[0.1, 0.13, 0.1]} />
          </mesh>
          <mesh position={[0, 0.1, 0]} rotation={[0, Math.PI / 4, 0]} material={toon(hub)} castShadow>
            <coneGeometry args={[0.1, 0.08, 4]} />
          </mesh>
          <mesh position={[0, -0.08, 0]} material={toon(hub)}>
            <boxGeometry args={[0.13, 0.03, 0.13]} />
          </mesh>
        </group>
      ))}
      {[-0.31, 0.31].map((z) => (
        <mesh key={z} position={[cx + 1.4, base + 0.75, z]} rotation={[0, 0, Math.PI / 2 - 0.1]} material={toon(wood)} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.3, 8]} />
        </mesh>
      ))}
    </group>
  );
}

let coachShape: THREE.BufferGeometry | null = null;
/** The coach's side view, bowed underneath like a boat, 0.96 across. */
function coachBody() {
  if (coachShape) return coachShape;
  const s = new THREE.Shape();
  s.moveTo(-0.7, 0.42);
  s.lineTo(-0.74, 0);
  s.quadraticCurveTo(-0.7, -0.32, -0.42, -0.38);
  s.quadraticCurveTo(0, -0.46, 0.42, -0.38);
  s.quadraticCurveTo(0.7, -0.32, 0.74, 0);
  s.lineTo(0.7, 0.42);
  s.closePath();
  return (coachShape = new THREE.ExtrudeGeometry(s, { depth: 0.88, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.44));
}

/** The coach itself, without its horse. */
const Stagecoach = asStatic(({ w, h }: { w: number; h: number }) => {
  const [red, gold, wood] = ["#8f3424", "#d4a640", PALETTE.woodDark];
  const cx = -w / 2 + 0.85;
  const base = -h / 2;
  const box = (at: [number, number, number], size: [number, number, number], c: string, key?: string | number) => (
    <mesh key={key} position={at} material={toon(c)} castShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      <mesh geometry={coachBody()} position={[cx, base + 0.95, 0]} material={toon(red)} castShadow />
      {box([cx, base + 1.42, 0], [1.6, 0.07, 1.08], wood)}
      {box([cx, base + 0.5, 0], [1.3, 0.07, 0.3], wood)}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* A door between two windows, all picked out in gold. */}
          {[-0.45, 0, 0.45].map((x) => (
            <group key={x} position={[cx + x, base + 1.13, s * 0.485]}>
              {box([0, 0, 0], [0.33, 0.33, 0.012], gold)}
              {box([0, 0, s * 0.006], [0.27, 0.27, 0.012], "#2c3e55")}
              {/* Leather blinds, half down. */}
              {box([0, x ? 0.085 : 0.105, s * 0.012], [0.27, x ? 0.1 : 0.06, 0.012], "#b58a52")}
            </group>
          ))}
          {box([cx, base + 0.77, s * 0.483], [0.33, 0.3, 0.012], gold)}
          {box([cx, base + 0.77, s * 0.489], [0.27, 0.24, 0.012], "#a8432e")}
          <Lump at={[cx + 0.12, base + 0.93, s * 0.5]} s={0.02} c={gold} />
          {[-0.45, 0.45].map((x) => box([cx + x, base + 0.93, s * 0.483], [0.46, 0.035, 0.012], gold, x))}
          {/* The rail round the roof. */}
          {box([cx, base + 1.58, s * 0.48], [1.44, 0.03, 0.03], gold)}
          {[-0.7, -0.23, 0.23, 0.7].map((x) => box([cx + x, base + 1.51, s * 0.48], [0.03, 0.14, 0.03], gold, x))}
        </group>
      ))}
      {/* Luggage: a trunk, a carpet bag and the strongbox. */}
      {box([cx - 0.46, base + 1.6, 0.05], [0.44, 0.28, 0.66], "#8c6a3a")}
      {[-0.17, 0.17].map((z) => box([cx - 0.46, base + 1.6, 0.05 + z], [0.46, 0.3, 0.05], "#4a2f1b", z))}
      <Lump at={[cx - 0.02, base + 1.55, -0.2]} s={[0.17, 0.13, 0.15]} c="#6d5a7e" />
      {box([cx - 0.02, base + 1.55, 0.2], [0.3, 0.2, 0.26], "#4a4f58")}
      {box([cx - 0.02, base + 1.55, 0.2], [0.05, 0.21, 0.27], gold)}
      <Running cx={cx} base={base} wheel="#c9923a" wood={wood} hub="#3a2414" />
      <group position={[cx + 0.4, base + 1.58, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.8}>
        <Sitting coat="#5a4a34" legs="#3b3f52" skin="#d99a70" hair="#8a8278" hat="stetson" hatColour="#6b4a2c" over="#b8412e" face={{ beard: true, moustache: true, style: "short" }} />
      </group>
    </group>
  );
});

/** A stagecoach and its horse (local +x = the way it's heading). */
function StagecoachMesh({ w, h }: { w: number; h: number }) {
  return (
    <group>
      <Stagecoach w={w} h={h} />
      <Horse at={[w / 2 - 0.75, -h / 2, 0]} rotation={Math.PI / 2} scale={0.8} harness />
    </group>
  );
}

const Hearse = asStatic(({ w, h }: { w: number; h: number }) => {
  const [black, silver] = ["#262130", "#c9c3b4"];
  const cx = -w / 2 + 0.85;
  const base = -h / 2;
  const box = (at: [number, number, number], size: [number, number, number], c: string, key?: string | number) => (
    <mesh key={key} position={at} material={toon(c)} castShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      {box([cx, base + 0.58, 0], [1.5, 0.2, 0.95], black)}
      {box([cx, base + 0.7, 0], [1.54, 0.035, 0.99], silver)}
      {box([cx, base + 1.33, 0], [1.6, 0.07, 1.04], black)}
      {box([cx, base + 1.4, 0], [1.4, 0.09, 0.86], black)}
      {box([cx, base + 1.285, 0], [1.56, 0.03, 1.0], silver)}
      {/* Turned posts, with swags of black cloth between them. The sides are open, so you can see who's inside. */}
      {[-0.7, 0, 0.7].flatMap((x) =>
        [-0.45, 0.45].map((z) => (
          <group key={`${x}${z}`} position={[cx + x, base + 1.0, z]}>
            <mesh material={toon(silver)} castShadow>
              <cylinderGeometry args={[0.024, 0.024, 0.58, 10]} />
            </mesh>
            {[-0.22, 0, 0.22].map((y) => <Lump key={y} at={[0, y, 0]} s={[0.042, 0.03, 0.042]} c={silver} />)}
          </group>
        )),
      )}
      {[-1, 1].map((s) =>
        [-0.35, 0.35].map((x) => (
          <group key={`${s}${x}`} position={[cx + x, base + 1.25, s * 0.44]}>
            {[-0.2, 0, 0.2].map((o) => <Lump key={o} at={[o, 0, 0]} s={[0.125, o ? 0.075 : 0.11, 0.022]} c="#4b2140" />)}
            <Lump at={[0, -0.13, 0]} s={[0.018, 0.04, 0.018]} c={silver} />
          </group>
        )),
      )}
      {/* The coffin, wide at the shoulder, with flowers on. */}
      <mesh position={[cx - 0.02, base + 0.84, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.45]} material={toon("#7a4826")} castShadow>
        <cylinderGeometry args={[0.13, 0.17, 1.1, 6]} />
      </mesh>
      {[[-0.25, "#e87a9a"], [-0.12, "#fff3ea"], [0.02, "#e87a9a"], [0.15, "#fff3ea"]].map(([x, c], i) => <Lump key={i} at={[cx + (x as number), base + 1.0, i % 2 ? 0.05 : -0.04]} s={[0.07, 0.05, 0.07]} c={c as string} />)}
      {/* Black plumes on the roof. */}
      {[-0.66, 0.66].flatMap((x) =>
        [-0.42, 0.42].map((z) => (
          <group key={`${x}${z}`} position={[cx + x, base + 1.4, z]}>
            <Lump at={[0, 0.02, 0]} s={[0.045, 0.05, 0.045]} c={silver} />
            <Lump at={[0, 0.15, 0]} s={[0.045, 0.12, 0.045]} c={black} />
            {[0, 1, 2, 3].map((i) => <Lump key={i} at={[Math.cos(i * 1.57) * 0.05, 0.22, Math.sin(i * 1.57) * 0.05]} s={[0.04, 0.075, 0.04]} turn={[Math.sin(i * 1.57) * 0.6, 0, -Math.cos(i * 1.57) * 0.6]} c="#3b3448" />)}
          </group>
        )),
      )}
      <Running cx={cx} base={base} wheel="#2f2938" wood={black} hub={silver} />
      <group position={[cx + 0.4, base + 1.58, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.8}>
        <Sitting coat="#231f2c" legs="#231f2c" skin="#d9cdb8" hair="#2b2630" hat="top" hatColour="#1b1822" over="#f4efe6" face={{ style: "short" }} />
      </group>
    </group>
  );
});

/** The undertaker's hearse, coffin and all, drawn by a black horse. */
function HearseMesh({ w, h }: { w: number; h: number }) {
  return (
    <group>
      <Hearse w={w} h={h} />
      <Horse at={[w / 2 - 0.75, -h / 2, 0]} rotation={Math.PI / 2} scale={0.8} colour="#3b3438" harness />
    </group>
  );
}

const StillScorpion = asStatic(({ part, d }: { part: "head" | "tail" | "legs" | number; d: number }) => {
  const [shell, claw, edge] = ["#6b3517", "#8f4a1f", "#4a230f"];
  if (typeof part === "number")
    // One plate of its back, the next one tucked under it.
    return (
      <group>
        <Lump at={[0, 0, 0]} s={[0.062, 0.058 - part * 0.005, d * (0.3 - part * 0.035)]} c={shell} />
        <Lump at={[-0.03, 0.008, 0]} s={[0.034, 0.052 - part * 0.005, d * (0.285 - part * 0.035)]} c={edge} />
      </group>
    );
  if (part === "tail")
    return (
      <group>
        {[[0, 0.02, 0.046], [-0.055, 0.075, 0.043], [-0.08, 0.15, 0.04], [-0.065, 0.225, 0.037], [-0.015, 0.285, 0.034]].map(([x, y, r], i) => (
          <group key={i}>
            <Lump at={[x, y, 0]} s={r} c={i % 2 ? claw : shell} />
          </group>
        ))}
        <Lump at={[0.05, 0.315, 0]} s={[0.046, 0.04, 0.036]} c={claw} />
        <mesh position={[0.108, 0.3, 0]} rotation={[0, 0, -2.0]} material={toon("#1f0e05")} castShadow>
          <coneGeometry args={[0.019, 0.075, 10]} />
        </mesh>
      </group>
    );
  if (part === "legs")
    return (
      <group>
        {[-1, 1].flatMap((s) =>
          [0, 1, 2, 3].map((i) => (
            <group key={`${s}${i}`} position={[0.09 - i * 0.055, -0.01, s * d * 0.2]} rotation={[0, s * (1.3 - i) * 0.38, 0]}>
              <mesh position={[0, 0.035, s * 0.055]} rotation={[s * 1.0, 0, 0]} material={toon(claw)} castShadow>
                <cylinderGeometry args={[0.011, 0.014, 0.14, 7]} />
              </mesh>
              <Lump at={[0, 0.073, s * 0.113]} s={0.014} c={edge} />
              <mesh position={[0, -0.005, s * 0.145]} rotation={[s * -0.38, 0, 0]} material={toon(claw)} castShadow>
                <cylinderGeometry args={[0.012, 0.005, 0.17, 7]} />
              </mesh>
            </group>
          )),
        )}
      </group>
    );
  return (
    <group>
      <Lump at={[0, 0, 0]} s={[0.085, 0.056, d * 0.27]} c={shell} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Lump at={[0.052, 0.045, s * 0.032]} s={[0.02, 0.022, 0.022]} c="#ffffff" />
          <Lump at={[0.066, 0.047, s * 0.034]} s={[0.011, 0.015, 0.015]} c="#111111" />
          <Lump at={[0.05, 0.062, s * 0.036]} s={[0.024, 0.011, 0.026]} turn={[s * -0.35, 0, -0.3]} c={edge} />
          {/* An arm, a fat pincer, and its two curved fingers. */}
          <mesh position={[0.075, -0.005, s * 0.115]} rotation={[s * 0.95, 0, -0.75]} material={toon(claw)} castShadow>
            <capsuleGeometry args={[0.019, 0.1, 4, 10]} />
          </mesh>
          <Lump at={[0.115, 0, s * 0.155]} s={0.025} c={edge} />
          <group position={[0.17, 0.01, s * 0.15]} rotation={[0, s * 0.3, 0]}>
            <Lump at={[0, 0, 0]} s={[0.066, 0.04, 0.048]} c={claw} />
            <Lump at={[0.078, 0.002, s * 0.026]} s={[0.05, 0.02, 0.015]} turn={[0, s * 0.35, 0]} c={shell} />
            <Lump at={[0.076, 0.002, s * -0.022]} s={[0.045, 0.017, 0.013]} turn={[0, s * -0.4, 0]} c={shell} />
          </group>
        </group>
      ))}
    </group>
  );
});
function ScorpionMesh({ w, d }: { w: number; d: number }) {
  return (
    <group scale={w / 0.6}>
      <group userData={{ seg: 0 }} position={[0.09, -0.02, 0]}>
        <StillScorpion part="head" d={d} />
      </group>
      {[1, 2, 3, 4].map((i) => (
        <group key={i} userData={{ seg: i }} position={[0.09 - i * 0.065, -0.018 + (i === 4 ? 0.004 : 0.008), 0]}>
          <StillScorpion part={i - 1} d={d} />
        </group>
      ))}
      <StillScorpion part="legs" d={d} />
      {/* tail curling up over the back */}
      <group userData={{ tail: true }} position={[-0.235, 0, 0]}>
        <StillScorpion part="tail" d={d} />
      </group>
    </group>
  );
}

/** A flat wedge of a head, wide at the jaw, with a scowl. */
const SnakeHead = asStatic(() => (
  <group>
    <Lump at={[-0.02, 0.004, 0]} s={[0.075, 0.042, 0.068]} c="#9a7b3e" />
    <Lump at={[0.045, -0.002, 0]} s={[0.068, 0.034, 0.045]} c="#9a7b3e" />
    <Lump at={[0.015, -0.02, 0]} s={[0.095, 0.022, 0.052]} c="#e2cf96" />
    <Lump at={[-0.03, 0.038, 0]} s={[0.04, 0.013, 0.03]} c="#4a3418" />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Lump at={[0.022, 0.026, s * 0.042]} s={[0.022, 0.022, 0.018]} c="#e8c020" />
        <Lump at={[0.027, 0.026, s * 0.055]} s={[0.006, 0.017, 0.007]} c="#111111" />
        <Lump at={[0.018, 0.045, s * 0.042]} s={[0.032, 0.01, 0.024]} turn={[0, 0, -0.25]} c="#4a3418" />
        <Lump at={[0.105, 0.008, s * 0.016]} s={0.006} c="#3a2812" />
      </group>
    ))}
  </group>
));

/** A diamondback rattler: tapered, patterned body that slithers, head up, rattle shaking. */
function SnakeMesh({ w }: { w: number }) {
  const n = 22;
  const segs = useRef<(THREE.Mesh | null)[]>([]);
  const marks = useRef<(THREE.Mesh | null)[]>([]);
  const rattle = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const belly = toon("#c9b27a");
  const scales = toon("#9a7b3e");
  const diamond = toon("#4a3418");
  const pale = toon("#e2cf96");
  const rattleMat = toon("#e8dcb4");
  const len = w * 1.15;
  // Body thickness along its length: thin neck, fat middle, thin tail.
  const radius = (k: number) => 0.03 + 0.045 * Math.sin(Math.min(1, k * 1.15 + 0.08) * Math.PI) ** 0.7;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const x = len / 2 - 0.12 - k * (len - 0.12);
      // S-curves travelling down the body, small at the neck.
      const amp = 0.035 + 0.09 * Math.min(1, k * 2.2);
      const z = Math.sin(t * 6 - k * 9) * amp;
      const y = i < 3 ? 0.07 * (1 - i / 3) : 0;
      const m = segs.current[i];
      if (m) m.position.set(x, y, z);
      const mk = marks.current[i];
      if (mk) mk.position.set(x, y + radius(k) * 0.72, z);
    }
    if (rattle.current) {
      const k = 1;
      rattle.current.position.set(-len / 2 - 0.02, 0.05, Math.sin(t * 6 - k * 9) * 0.12);
      rattle.current.rotation.y = Math.sin(t * 60) * 0.35;
    }
    if (head.current) head.current.position.z = Math.sin(t * 6) * 0.035;
    if (tongue.current) {
      const flick = (t * 1.3) % 1 < 0.25;
      tongue.current.visible = flick;
      tongue.current.rotation.y = Math.sin(t * 40) * 0.25;
    }
  });
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const k = i / (n - 1);
        const r = radius(k);
        return (
          <group key={i}>
            <mesh ref={(el) => void (segs.current[i] = el)} scale={[1.6, 0.85, 1]} material={i % 3 === 0 ? belly : scales} castShadow>
              <sphereGeometry args={[r, 12, 8]} />
            </mesh>
            {i % 2 === 1 && (
              <mesh ref={(el) => void (marks.current[i] = el)} rotation={[0, Math.PI / 4, 0]} scale={[1, 0.25, 1]} material={i % 4 === 1 ? diamond : pale}>
                <boxGeometry args={[r * 1.15, r, r * 1.15]} />
              </mesh>
            )}
          </group>
        );
      })}
      {/* triangular head with eyes and a forked tongue, raised off the ground */}
      <group ref={head} position={[len / 2 - 0.02, 0.1, 0]}>
        <SnakeHead />
        <group ref={tongue} position={[0.1, -0.01, 0]}>
          <mesh position={[0.04, 0, 0]} material={toon("#c0283a")}>
            <boxGeometry args={[0.08, 0.006, 0.008]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.09, 0, s * 0.01]} rotation={[0, s * 0.6, 0]} material={toon("#c0283a")}>
              <boxGeometry args={[0.03, 0.006, 0.006]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* rattle: stacked buttons, held up and buzzing */}
      <group ref={rattle}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[-i * 0.028, i * 0.012, 0]} rotation={[0, 0, Math.PI / 2 - 0.4]} material={rattleMat}>
            <cylinderGeometry args={[0.022 - i * 0.003, 0.026 - i * 0.003, 0.03, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Timber mine-shaft entrance (and exit) — the logic lives in Ball. */
function MineFrame({ at, dir, isExit }: { at: [number, number, number]; dir: [number, number]; isExit?: boolean }) {
  // The frame faces the incoming ball: open side towards -dir for an entrance, +dir for an exit.
  const yaw = Math.atan2(dir[0], dir[1]);
  const beam = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {/* dark mouth */}
      <mesh position={[0, 0.34, isExit ? -0.32 : 0.32]} material={toon("#120c07")}>
        <boxGeometry args={[0.9, 0.68, 0.06]} />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} material={beam} castShadow>
          <boxGeometry args={[0.13, 0.84, 0.13]} />
        </mesh>
      ))}
      <mesh position={[0, 0.86, 0]} material={beam} castShadow>
        <boxGeometry args={[1.25, 0.15, 0.17]} />
      </mesh>
      {/* rock mound around it, on a rock pillar down to the desert */}
      <mesh position={[0, 0.1, isExit ? -0.55 : 0.55]} scale={[1.5, 1.0, 0.8]} material={toon(SANDSTONE[1])} castShadow>
        <sphereGeometry args={[0.8, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, (0.1 + DESERT_Y) / 2, isExit ? -0.55 : 0.55]} material={toon(SANDSTONE[3])} castShadow>
        <cylinderGeometry args={[0.75, 0.9, 0.1 - DESERT_Y, 8]} />
      </mesh>
    </group>
  );
}

let glowTex: THREE.Texture | null = null;
/** A soft blob with no edge to it (so a glow never shows exactly where it stops). */
function softGlowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 32, 0, 64, 32, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

/** A faint, slowly breathing ghostly glow on a wall face: something's not quite solid here. */
function WallGlow({ piece }: { piece: DecorPiece }) {
  const [w, h] = piece.size ?? [2, 0.6];
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#bff6ff",
        map: softGlowTexture(),
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useFrame(({ clock }) => {
    mat.opacity = 0.3 + 0.15 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.3));
  });
  return (
    <mesh position={piece.at} rotation={[0, piece.rotation ?? 0, 0]} material={mat} renderOrder={2}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
}

/** A mine shaft sunk straight down into the ground: a timber collar round a black hole, low enough to hide behind a wall. */
function ShaftHead({ at, dir }: { at: [number, number, number]; dir: [number, number] }) {
  const yaw = Math.atan2(dir[0], dir[1]);
  const wood = toon(PALETTE.wood);
  const s = 0.5; // inside width of the shaft
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {/* the black drop */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={toon("#0b0704")}>
        <planeGeometry args={[s, s]} />
      </mesh>
      {/* collar: four flat timbers round the mouth, flush with the ground */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <mesh position={[k * (s / 2 + 0.06), 0.012, 0]} material={wood} receiveShadow>
            <boxGeometry args={[0.12, 0.024, s + 0.24]} />
          </mesh>
          <mesh position={[0, 0.013, k * (s / 2 + 0.06)]} material={wood} receiveShadow>
            <boxGeometry args={[s, 0.026, 0.12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Tunnel({ piece }: { piece: TunnelPiece }) {
  return (
    <>
      {piece.shaft ? (
        <Wandering piece={piece}>
          <ShaftHead at={piece.entrance} dir={piece.entranceDir} />
          {/* Its cold breath shows on this side of the wall in front of it. */}
          {piece.drift && <WallGlow piece={{ kind: "decor", item: "wallglow", at: [piece.entrance[0] + 0.45, 0.24, piece.entrance[2] + 0.79], size: [1.9, 0.55] }} />}
        </Wandering>
      ) : (
        <MineFrame at={piece.entrance} dir={piece.entranceDir} />
      )}
      <MineFrame at={piece.exit} dir={piece.exitDir} isExit />
    </>
  );
}

/** How far a post rocks when it's hit hard (radians): the bendy ones, and the ones that aren't stuck down. */
const GIVE: Partial<Record<NonNullable<PostPiece["style"]>, number>> = { cactus: 0.2, pricklypear: 0.2, barrelcactus: 0.12, hay: 0.08, table: 0.07, barrel: 0.09, tombstone: 0.11, pint: 0.12, peanuts: 0.1, pump: 0.05 };

function Post({ piece, index }: { piece: PostPiece; index?: number }) {
  const [x, y, z] = piece.at;
  const { radius, height } = piece;
  const flash = useRef(0);
  const cap = useRef<THREE.Mesh>(null);
  const rock = useRef<THREE.Group>(null);
  useWobble(rock, index, GIVE[piece.style ?? "cactus"] ?? 0, piece.style === "tombstone" ? (force) => play("groan", 0.4 + force * 0.6) : undefined);
  const isBumper = piece.style === "bumper" || piece.style === "tyre";
  const west = piece.style === "tyre" || piece.style === "table" || piece.style === "hay" || piece.style === "pricklypear" || piece.style === "barrelcactus";
  const pub = piece.style === "beermat" || piece.style === "pint" || piece.style === "peanuts" || piece.style === "pump" || piece.style === "till";

  useFrame((_, dt) => {
    if (!isBumper || !cap.current) return;
    flash.current = Math.max(0, flash.current - dt * 4);
    const s = 1 + flash.current * 0.25;
    cap.current.scale.set(s, 1, s);
  });

  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[x, y, z]}
      {...BUMPER}
      restitution={isBumper ? 1 : piece.style === "pint" || piece.style === "table" ? 0.55 : piece.style === "hay" ? 0.35 : BUMPER.restitution}
      onCollisionEnter={
        isBumper
          ? ({ other }) => {
              // Saloon bumper: kick the ball away hard.
              const b = other.rigidBody;
              if (!b || b !== gameRefs.ball) return;
              const p = b.translation();
              let nx = p.x - x;
              let nz = p.z - z;
              const l = Math.hypot(nx, nz) || 1;
              nx /= l;
              nz /= l;
              const v = b.linvel();
              const out = Math.max(0, v.x * nx + v.z * nz);
              const kick = 3.2;
              b.setLinvel({ x: v.x + nx * (kick - out * 0.2), y: v.y, z: v.z + nz * (kick - out * 0.2) }, true);
              flash.current = 1;
            }
          : undefined
      }
    >
      <CylinderCollider args={[height / 2, radius]} position={[0, height / 2, 0]} collisionGroups={OBSTACLE_GROUPS} />
      <group ref={rock}>
      {piece.hidden ? null : pub ? (
        <PubPostMesh piece={piece} />
      ) : west ? (
        <WestPostMesh piece={piece} />
      ) : piece.style === "cactus" ? (
        <CactusMesh radius={radius} height={height} />
      ) : isBumper ? (
        <group>
          <mesh position={[0, height * 0.35, 0]} material={toon("#7a1d1d")} castShadow>
            <cylinderGeometry args={[radius * 0.92, radius, height * 0.7, 16]} />
          </mesh>
          <mesh ref={cap} position={[0, height * 0.72, 0]} material={toon("#e23b3b")} castShadow>
            <cylinderGeometry args={[radius * 1.05, radius * 1.05, height * 0.2, 16]} />
          </mesh>
          <mesh position={[0, height * 0.84, 0]} material={toon("#f2c230")}>
            <cylinderGeometry args={[radius * 0.55, radius * 0.7, height * 0.08, 16]} />
          </mesh>
          <mesh position={[0, height * 0.45, 0]} material={toon("#f2c230")}>
            <torusGeometry args={[radius * 0.97, 0.03, 6, 20]} />
          </mesh>
        </group>
      ) : piece.style === "tombstone" ? (
        <TombstoneMesh radius={radius} height={height} rotation={piece.rotation ?? 0} />
      ) : piece.style === "rock" ? (
        <mesh position={[0, height * 0.4, 0]} scale={[1, height / (radius * 2), 1]} material={toon("#8d7966")} castShadow>
          <dodecahedronGeometry args={[radius * 1.05, 0]} />
        </mesh>
      ) : (
        <BarrelMesh radius={radius} height={height} seed={x * 7.1 + z * 3.3} />
      )}
      </group>
    </RigidBody>
  );
}

/**
 * A weathered headstone on a round stone footing (the footing fills the
 * post's whole circle, so the ball bounces off what it can see).
 */
function TombstoneMesh({ radius, height, rotation }: { radius: number; height: number; rotation: number }) {
  const stone = toon("#9a958c");
  const dark = toon("#6f6a62");
  const sw = radius * 1.5;
  const sh = Math.max(0.2, height - 0.14 - sw / 2);
  return (
    <group rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.07, 0]} material={dark} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.96, radius, 0.14, 12]} />
      </mesh>
      <mesh position={[0, 0.14 + sh / 2, 0]} material={stone} castShadow>
        <boxGeometry args={[sw, sh, 0.17]} />
      </mesh>
      <mesh position={[0, 0.14 + sh, 0]} rotation={[Math.PI / 2, 0, 0]} material={stone} castShadow>
        <cylinderGeometry args={[sw / 2, sw / 2, 0.17, 14, 1, false, Math.PI / 2, Math.PI]} />
      </mesh>
      {/* an engraved cross */}
      {[
        [0.06, sh * 0.5],
        [sw * 0.45, 0.05],
      ].map(([w, h], i) => (
        <mesh key={i} position={[0, 0.14 + sh * 0.72, 0.09]} material={dark}>
          <boxGeometry args={[w, h, 0.01]} />
        </mesh>
      ))}
    </group>
  );
}

/** Scrolling foam on a stretch of flowing water (the push itself is in Ball). */
function Current({ piece }: { piece: CurrentPiece }) {
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const w = Math.abs(x2 - x1);
  const d = Math.abs(z2 - z1);
  const [fx, fz] = [piece.dir[0] * piece.speed * 0.5, piece.dir[1] * piece.speed * 0.5];
  // ("puddle": thin, dull water over a stone floor, rather than a clear stream.)
  const mat = useMemo(() => waterMaterial(piece.look === "puddle" ? { base: "#4a5a58", body: 0.34, shine: 0.16, flow: [fx, fz] } : { base: "#3a9bd8", body: 0.85, shine: 0.3, scale: 1.3, flow: [fx, fz] }), [piece.look, fx, fz]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh position={[(x1 + x2) / 2, piece.y + 0.006, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

function Spinner({ piece }: { piece: SpinnerPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const armLen = piece.radius;
  const armH = 0.32;
  const tickets = piece.look !== undefined;

  const time = useRef(0);
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current = role.on ? gameRefs.physTime : time.current + PHYSICS_STEP;
    e.set(0, time.current * piece.speed, 0);
    q.setFromEuler(e);
    body.current.setNextKinematicRotation(q);
  });
  useKinematicTrack(body, time, (t) => {
    const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, t * piece.speed, 0));
    return { q: { x: r.x, y: r.y, z: r.z, w: r.w } };
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.at} {...BUMPER}>
      <CylinderCollider args={[0.4, 0.22]} position={[0, 0.4, 0]} collisionGroups={OBSTACLE_GROUPS} />
      {tickets ? (
        <TicketWheel piece={piece} />
      ) : (
        <mesh position={[0, 0.4, 0]} material={toon(PALETTE.woodDark)} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 0.8, 10]} />
        </mesh>
      )}
      {Array.from({ length: piece.arms }, (_, i) => {
        const a = (i / piece.arms) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <CuboidCollider
              args={[0.09, armH / 2, armLen / 2]}
              position={[0, armH / 2 + 0.04, armLen / 2]}
              collisionGroups={OBSTACLE_GROUPS}
            />
            {!tickets && <mesh position={[0, armH / 2 + 0.04, armLen / 2]} material={toon(PALETTE.wood)} castShadow>
              <boxGeometry args={[0.18, armH, armLen]} />
            </mesh>}
          </group>
        );
      })}
      {/* Wagon-wheel rim, decorative, above the ball so it doesn't block. */}
      {!tickets && <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PALETTE.woodDark)}>
        <torusGeometry args={[armLen * 0.55, 0.05, 6, 24]} />
      </mesh>}
    </RigidBody>
  );
}

/**
 * Water pouring off the end of a stream and down into a gorge: a falling
 * sheet (width = size[0], drop = height) with foam at the foot. Faces +z
 * before rotation (the water falls away from the course towards +z).
 */
/** A single line of railway on its ballast, sleepers near enough to see drawn one by one. */
function Railway({ piece }: { piece: DecorPiece }) {
  const [w, d] = piece.size ?? [3, 60];
  const sleepers = useRef<THREE.InstancedMesh>(null);
  const n = 110;
  useEffect(() => {
    const m = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      m.position.set(0, 0.1, (i - n / 2) * 0.95);
      m.updateMatrix();
      sleepers.current?.setMatrixAt(i, m.matrix);
    }
    if (sleepers.current) sleepers.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={toon("#a98d6e")} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      <instancedMesh ref={sleepers} args={[undefined, undefined, n]} material={toon("#5d3f25")} frustumCulled={false}>
        <boxGeometry args={[2.3, 0.14, 0.34]} />
      </instancedMesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.23, 0]} material={toon("#8d8a88")}>
          <boxGeometry args={[0.1, 0.13, d]} />
        </mesh>
      ))}
    </group>
  );
}

/** A strip of ground laid along z, its texture running across it once and repeating every `long` down its length. */
function Along({ w, d, y, map, long, flow = 0, solid = false }: { w: number; d: number; y: number; map: THREE.Texture; long: number; flow?: number; solid?: boolean }) {
  const mat = useMemo(() => {
    const t = repeated(map, 1, d / long);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    return new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient(), transparent: !solid, depthWrite: solid });
  }, [map, d, long, solid]);
  useEffect(() => () => void (mat.map?.dispose(), mat.dispose()), [mat]);
  useFrame((_, dt) => {
    if (flow && mat.map) mat.map.offset.y = (mat.map.offset.y + (dt * flow) / long) % 1;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} receiveShadow>
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

/** A river: damp banks with reeds and stones on them, and the water running between. */
function River({ piece }: { piece: DecorPiece }) {
  const [w, d] = piece.size ?? [6, 6];
  const reach = Math.min(d, 90);
  const n = Math.round(reach / 2.2);
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Along w={w + 2.6} d={d} y={0.012} map={bankTexture()} long={(w + 2.6) * 2} />
      <Along w={w} d={d} y={0.03} map={riverTexture()} long={w * 2} flow={0.9} solid />
      <Sheen w={w} d={d} y={0.036} shine={0.3} flow={[Math.sin(piece.rotation ?? 0) * 0.9, Math.cos(piece.rotation ?? 0) * 0.9]} />
      <Static>
        {Array.from({ length: n }, (_, i) => {
          const side = i % 2 ? 1 : -1;
          const z = ((i + 0.5) / n - 0.5) * reach + Math.sin(i * 7.7) * 1.2;
          const x = side * (w / 2 + 0.15 + Math.abs(Math.sin(i * 3.3)) * 0.5);
          if (i % 3 === 0) {
            const r = 0.18 + Math.abs(Math.sin(i * 1.9)) * 0.22;
            return (
              <mesh key={i} position={[x, r * 0.3, z]} rotation={[i, i * 2, 0]} scale={[1.2, 0.8, 1]} material={toon(i % 2 ? "#9c8468" : "#b39a7a")} castShadow>
                <dodecahedronGeometry args={[r, 1]} />
              </mesh>
            );
          }
          return (
            <group key={i} position={[x, 0, z]}>
              {[0, 1, 2, 3, 4].map((k) => {
                const h = 0.6 + Math.abs(Math.sin(i * 2.7 + k * 1.7)) * 0.7;
                return (
                  <group key={k} position={[Math.sin(k * 2.4) * 0.16, 0, Math.cos(k * 2.4) * 0.2]} rotation={[Math.sin(k + i) * 0.14, 0, Math.cos(k * 2 + i) * 0.14]}>
                    <mesh position={[0, h / 2, 0]} material={toon(k % 2 ? "#6f9440" : "#88aa4c")} castShadow>
                      <coneGeometry args={[0.035, h, 4]} />
                    </mesh>
                    {k % 2 === 0 && (
                      <mesh position={[0, h * 0.86, 0]} material={toon("#6e4322")}>
                        <cylinderGeometry args={[0.035, 0.035, 0.2, 6]} />
                      </mesh>
                    )}
                  </group>
                );
              })}
            </group>
          );
        })}
      </Static>
    </group>
  );
}

/** A low swell of sand, running out to nothing all round so it grows out of the desert rather than sitting on it. */
const duneShape = new Map<string, THREE.BufferGeometry>();
function duneGeometry(s: number) {
  const key = s.toFixed(1);
  let g = duneShape.get(key);
  if (g) return g;
  g = new THREE.RingGeometry(0.001, 1, 40, 9);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    const c = Math.cos((r * Math.PI) / 2);
    // Steeper on the lee side, as the wind leaves them.
    p.setXYZ(i, (x + 0.16 * c) * s, (c * c * 0.19 - 0.004) * s, z * s * 0.8);
    uv.setXY(i, (p.getX(i) + s) / 16, p.getZ(i) / 16);
  }
  g.computeVertexNormals();
  duneShape.set(key, g);
  return g;
}

/** Overhead beams, out of the way of a camera that's up among them or looking down through them. */
function SeenFromBelow({ under, children }: { under: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => void (g.current && (g.current.visible = camera.position.y < under)));
  return <group ref={g}>{children}</group>;
}

function LiveDecor({ piece }: { piece: DecorPiece }) {
  const s = piece.scale ?? 1;
  const rot = piece.rotation ?? 0;
  const sand = useSandstone();
  if (piece.item === "mesa") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh position={[0, 1, 0]} material={sand} castShadow>
          <cylinderGeometry args={[1.5, 2.2, 2, 9]} />
        </mesh>
        <mesh position={[0, 2.2, 0.2]} rotation={[0, 0.5, 0]} material={sand} castShadow>
          <cylinderGeometry args={[1.1, 1.4, 0.5, 8]} />
        </mesh>
      </group>
    );
  }
  if (piece.item === "arch") {
    // Natural rock arch that the course runs underneath.
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh material={sand} castShadow>
          <torusGeometry args={[5, 0.6, 10, 28, Math.PI]} />
        </mesh>
        {[5, -5].map((x) => (
          <mesh key={x} position={[x, 0.2, 0]} material={sand} castShadow>
            <cylinderGeometry args={[0.75, 1.0, 0.6, 9]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (piece.item === "water") return <River piece={piece} />;
  if (piece.item === "road" || piece.item === "wash") {
    const [w, d] = piece.size ?? [4, 60];
    const road = piece.item === "road";
    return (
      <group position={piece.at} rotation={[0, rot, 0]}>
        <Along w={w + 1.6} d={d} y={0.012} map={road ? roadTexture() : washTexture()} long={(w + 1.6) * 2} />
        {!road &&
          Array.from({ length: 34 }, (_, i) => {
            const z = ((i * 37.7) % 90) - 45;
            const x = Math.sin(i * 5.1) * w * 0.46;
            const r = 0.16 + ((i * 7) % 5) * 0.09;
            return (
              <mesh key={`r${i}`} position={[x, r * 0.3, z]} rotation={[i, i * 2.1, 0]} scale={[1, 0.6, 1]} material={toon(i % 2 ? "#b89a78" : "#cdb08a")} castShadow>
                <dodecahedronGeometry args={[r, 0]} />
              </mesh>
            );
          })}
      </group>
    );
  }
  if (piece.item === "railway") return <Railway piece={piece} />;
  if (piece.item === "waterfall") return <Waterfall piece={piece} />;
  if (piece.item === "wallglow") return <WallGlow piece={piece} />;
  if (piece.item === "trough") {
    const [l, w] = piece.size ?? [4, 1];
    const wood = toon(PALETTE.wood);
    const dark = toon(PALETTE.woodDark);
    const depth = 0.5;
    return (
      <group position={piece.at} rotation={[0, rot, 0]}>
        {/* water a little below the rim (the ball sinks straight through it) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} material={toon(PALETTE.water)}>
          <planeGeometry args={[l, w]} />
        </mesh>
        {/* plank sides, lining the drop, and a flat rim flush with the ground */}
        {[-1, 1].map((k) => (
          <group key={k}>
            <mesh position={[0, -depth / 2, k * (w / 2)]} material={dark}>
              <boxGeometry args={[l, depth, 0.04]} />
            </mesh>
            <mesh position={[k * (l / 2), -depth / 2, 0]} material={dark}>
              <boxGeometry args={[0.04, depth, w]} />
            </mesh>
            <mesh position={[0, 0.012, k * (w / 2 + 0.05)]} material={wood} receiveShadow>
              <boxGeometry args={[l + 0.2, 0.024, 0.1]} />
            </mesh>
            <mesh position={[k * (l / 2 + 0.05), 0.012, 0]} material={wood} receiveShadow>
              <boxGeometry args={[0.1, 0.024, w + 0.2]} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (piece.item === "pool") return <Pool piece={piece} />;
  if (piece.item === "cliff") {
    const [w, d] = piece.size ?? [4, 3];
    const h = piece.height ?? 6;
    return (
      <mesh position={[piece.at[0], piece.at[1] + h / 2, piece.at[2]]} rotation={[0, rot, 0]} material={sand} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
    );
  }
  if (piece.item === "pitfloor") {
    const [w, d] = piece.size ?? [10, 10];
    return (
      <mesh position={[piece.at[0], piece.at[1] + 0.02, piece.at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#6b4a30")} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
    );
  }
  if (piece.item === "lantern") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]}>
        <mesh position={[0, 1.2, 0]} material={toon(PALETTE.woodDark)} castShadow>
          <boxGeometry args={[0.12, 2.4, 0.12]} />
        </mesh>
        <mesh position={[0.25, 2.35, 0]} material={toon(PALETTE.woodDark)}>
          <boxGeometry args={[0.5, 0.08, 0.08]} />
        </mesh>
        <mesh position={[0.45, 2.1, 0]}>
          <boxGeometry args={[0.18, 0.26, 0.18]} />
          <meshBasicMaterial color="#ffd36b" />
        </mesh>
        <pointLight position={[0.45, 2.05, 0]} color="#ffb84a" intensity={4} distance={5} decay={2} />
      </group>
    );
  }
  if (piece.item === "rockwall") {
    // Dark, rough rock: a mine tunnel's wall.
    const [w, d] = piece.size ?? [4, 3];
    const h = piece.height ?? 6;
    return (
      <mesh position={[piece.at[0], piece.at[1] + h / 2, piece.at[2]]} rotation={[0, rot, 0.04 * Math.sin(piece.at[0] * 3 + piece.at[2])]} material={toon("#4a3426")} receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
    );
  }
  if (piece.item === "minearch") {
    // A mine's support set over the course: posts, cap beam, and (sometimes) a lamp hung from it.
    const span = (piece.size ?? [6, 0])[0];
    const h = piece.height ?? 4.4;
    const beam = toon("#4b2c14");
    const lamp = piece.text === "lamp";
    return (
      <SeenFromBelow under={piece.at[1] + h - 0.2}>
      <group position={piece.at} rotation={[0, rot, 0]} userData={{ noCam: true, fade: true }}>
        {[-span / 2, span / 2].map((x) => (
          <mesh key={x} position={[x, h / 2, 0]} material={beam} castShadow>
            <boxGeometry args={[0.3, h, 0.3]} />
          </mesh>
        ))}
        <mesh position={[0, h, 0]} material={beam}>
          <boxGeometry args={[span + 0.5, 0.3, 0.34]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (span / 2 - 0.45), h - 0.45, 0]} rotation={[0, 0, sx * 0.8]} material={beam}>
            <boxGeometry args={[0.18, 1.2, 0.18]} />
          </mesh>
        ))}
        {lamp && (
          <group position={[0, h - 0.15, 0]}>
            <mesh position={[0, -0.35, 0]} material={toon("#222")}>
              <boxGeometry args={[0.03, 0.7, 0.03]} />
            </mesh>
            <mesh position={[0, -0.8, 0]}>
              <boxGeometry args={[0.2, 0.28, 0.2]} />
              <meshBasicMaterial color="#ffd36b" />
            </mesh>
            <pointLight position={[0, -0.95, 0]} color="#ffb05a" intensity={14} distance={9} decay={1.6} />
          </group>
        )}
      </group>
      </SeenFromBelow>
    );
  }
  if (piece.item === "timber") {
    // Mine support frame: two posts and a header beam.
    const span = (piece.size ?? [4, 0])[0];
    const h = piece.height ?? 2.4;
    const beam = toon(PALETTE.woodDark);
    return (
      <group position={piece.at} rotation={[0, rot, 0]}>
        {[-span / 2, span / 2].map((x) => (
          <mesh key={x} position={[x, h / 2, 0]} material={beam} castShadow>
            <boxGeometry args={[0.2, h, 0.2]} />
          </mesh>
        ))}
        <mesh position={[0, h, 0]} material={beam} castShadow>
          <boxGeometry args={[span + 0.4, 0.22, 0.24]} />
        </mesh>
      </group>
    );
  }
  if (piece.item === "dune") {
    return (
      <mesh geometry={duneGeometry(s)} position={piece.at} rotation={[0, rot, 0]} material={toonMap(desertTexture())} receiveShadow />
    );
  }
  if (piece.item === "cactus") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <CactusMesh radius={0.3} height={1.8} />
      </group>
    );
  }
  if (piece.item === "building") {
    const [w, h] = piece.size ?? [3, 2.6];
    return <Building piece={{ kind: "building", at: piece.at, size: [w, h, 3], rotation: rot, sign: piece.text }} />;
  }
  if (piece.item === "sign") return <Signpost at={piece.at} rotation={rot} text={piece.text ?? ""} />;
  if (PROP_ITEMS.has(piece.item)) return <Prop item={piece.item} at={piece.at} rotation={rot} scale={s} />;
  return <ExtraDecor item={piece.item} at={piece.at} rotation={rot} scale={s} />;
}

/** Decor with no moving parts, which can be baked (see Static.tsx). */
const STILL_DECOR = new Set<string>([
  "mesa", "cactus", "sign", "arch", "dune", "cliff", "timber", "rockwall", "tombstone", "cross", "skull", "wagon", "watertower", "fence", "rocks", "building",
  "outhouse", "well", "hay", "anvil", "hitch", "boardwalk", "minecartdecor", "pickaxe", "goldpan", "crates",
]);
const StillDecor = asStatic(LiveDecor);
function Decor({ piece }: { piece: DecorPiece }) {
  return STILL_DECOR.has(piece.item) ? <StillDecor piece={piece} /> : <LiveDecor piece={piece} />;
}

function Signpost({ at, rotation = 0, text, post, side }: { at: [number, number, number]; rotation?: number; text: string; post?: number; side?: number }) {
  const theme = useContext(ThemeContext);
  if (theme === "pub") return <Chalkboard at={at} rotation={rotation} text={text} />;
  return <WoodenSign at={at} rotation={rotation} text={text} post={post} side={side} />;
}

function WoodenSign({ at, rotation = 0, text, post = 2.5, side = 0 }: { at: [number, number, number]; rotation?: number; text: string; post?: number; side?: number }) {
  const theme = useGame((s) => s.hole.course);
  const { board, wood } = useMemo(() => {
    const face = toonMap(theme === "space" ? screenTexture(`sign:${text}`, 512, 256, [{ text, size: 130 }]) : theme === "hotel" ? noticeTexture(`sign:${text}`, 512, 256, [{ text, size: 120 }]) : signTexture(text, theme));
    const wood = toon(theme === "space" ? "#eef2fb" : theme === "hotel" ? "#e2b355" : PALETTE.woodDark);
    return { board: [wood, wood, wood, wood, face, wood], wood };
  }, [text, theme]);
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, post / 2, -0.06]} material={wood} castShadow>
        <boxGeometry args={[0.16, post, 0.16]} />
      </mesh>
      <mesh position={[side * 0.68, post - 0.25, 0.04]} material={board} castShadow>
        <boxGeometry args={[1.6, 0.8, 0.1]} />
      </mesh>
    </group>
  );
}

/** Each course flies its own colours: the flag, its stripe down the pole, and the number. */
const FLAGS: Record<HoleDef["course"], [string, string, string]> = {
  "wild-west": ["#c9402a", "#8f2418", "#fff3d6"],
  pub: ["#1f7d5a", "#d9a441", "#fff3d6"],
  haunted: ["#7a3fd0", "#4c1f91", "#eaffb0"],
  island: ["#f28a1c", "#a8480c", "#fff6da"],
  theatre: ["#b01c38", "#d9a441", "#fff3d6"],
  space: ["#2f3f9e", "#ff8a3d", "#ffffff"],
  hotel: ["#1f6f78", "#d9a441", "#fff3d6"],
};

function flagTexture(course: HoleDef["course"], number: number) {
  return canvasTexture(`flag:${course}:${number}`, 256, 176, (ctx) => {
    const [cloth, stripe, ink] = FLAGS[course];
    ctx.fillStyle = cloth;
    ctx.fillRect(0, 0, 256, 176);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 22, 176);
    ctx.font = `${course === "island" ? 118 : 142}px ${faceOf(course)}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 16;
    ctx.strokeStyle = course === "space" ? "#141b4d" : stripe === "#d9a441" ? "#0f3a28" : stripe;
    ctx.strokeText(String(number), 134, 96, 196);
    ctx.fillStyle = ink;
    ctx.fillText(String(number), 134, 96, 196);
  });
}

/** The cloth, hung from its left edge, with a ripple in it. */
let cloth: THREE.BufferGeometry | null = null;
function flagCloth() {
  if (cloth) return cloth;
  cloth = new THREE.PlaneGeometry(0.95, 0.65, 14, 1).translate(0.5, 0, 0);
  const p = cloth.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 8) * 0.045 * p.getX(i));
  cloth.computeVertexNormals();
  return cloth;
}

/** Dark at the inside, nothing by the outside. */
let worn: THREE.MeshBasicMaterial | null = null;
function wornRim() {
  if (worn) return worn;
  const map = canvasTexture("wornrim", 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 64 * ((CUP_RADIUS + 0.03) / (CUP_RADIUS + 0.16)), 64, 64, 63);
    g.addColorStop(0, "rgba(30,18,8,0.42)");
    g.addColorStop(1, "rgba(30,18,8,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  return (worn = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }));
}

let ringed: THREE.MeshToonMaterial | null = null;
/** The white rim. It shows over whatever the green's been covered with: a towel, spilt beer, a dartboard. */
const cupRing = () => (ringed ??= new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));

/** The flagstick: white, banded low down in the flag's colour, with a brass ferrule and knob. */
const PoleMesh = asStatic(function PoleMesh({ stripe }: { stripe: string }) {
  return (
    <>
      <mesh position={[0, 1.1 - CUP_DEPTH / 2, 0]} material={toon("#fff8ec")} castShadow>
        <cylinderGeometry args={[0.024, 0.024, 2.2 + CUP_DEPTH, 10]} />
      </mesh>
      {[0.42, 0.78].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={toon(stripe)}>
          <cylinderGeometry args={[0.0255, 0.0255, 0.16, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 2.22, 0]} material={toon("#e0b040")} castShadow>
        <sphereGeometry args={[0.048, 12, 8]} />
      </mesh>
      <mesh position={[0, 1.59, 0]} material={toon("#e0b040")}>
        <cylinderGeometry args={[0.031, 0.031, 0.05, 10]} />
      </mesh>
    </>
  );
});

function Cup({ at, course, number }: { at: [number, number, number]; course: HoleDef["course"]; number: number }) {
  const showcase = useContext(ShowcaseContext);
  const flag = useRef<THREE.Group>(null);
  const pole = useRef<THREE.Group>(null);
  const lift = useRef(0);
  const carpet = useGame((s) => (course === "theatre" ? s.hole.pieces.find((p) => p.kind === "carpet") : undefined));
  const colours = useMemo(() => {
    const m = new THREE.MeshToonMaterial({ map: flagTexture(course, number), gradientMap: toonGradient(), side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: flagTexture(course, number), emissiveIntensity: 0.22 });
    return m;
  }, [course, number]);
  useFrame(({ clock, camera }, dt) => {
    // It flies side on to you, wherever you're looking from, so you can always read it.
    if (flag.current) flag.current.rotation.y = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]) + Math.sin(clock.elapsedTime * 2.4) * 0.22;
    // Like attending the pin: the flag lifts out as the ball comes near.
    const b = showcase ? null : gameRefs.ball;
    let want = 0;
    if (b) {
      const p = b.translation();
      const near = Math.hypot(p.x - at[0], p.z - at[2]) < 2.2;
      const phase = useGame.getState().phase;
      if (near && phase === "rolling") want = 1.6;
    }
    lift.current += (want - lift.current) * (1 - Math.exp(-dt * 8));
    // ...and out of the way of the red carpet, whenever the roll's going over it.
    let over = 0;
    if (carpet) {
      const c = carpetAt(carpet, gameRefs.physTime);
      const R = rollRadius(c);
      over = (2 * R + CUP_DEPTH + 0.06) * (1 - THREE.MathUtils.smoothstep(Math.abs(c.at - at[2]), R + 0.05, R + 0.7));
    }
    if (pole.current) pole.current.position.y = Math.max(lift.current, over);
  });
  return (
    <group position={at}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={cupRing()}>
        <ringGeometry args={[CUP_RADIUS, CUP_RADIUS + 0.035, 48]} />
      </mesh>
      {/* The turf worn a little darker round the rim. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} material={wornRim()}>
        <ringGeometry args={[CUP_RADIUS + 0.03, CUP_RADIUS + 0.16, 48, 1]} />
      </mesh>
      <group ref={pole}>
        <PoleMesh stripe={FLAGS[course][0]} />
        <group ref={flag} position={[0, 1.95, 0]}>
          <mesh geometry={flagCloth()} material={colours} castShadow />
        </group>
      </group>
    </group>
  );
}

/**
 * What you tee off from in the Pub: the doormat on the first, chalk on the pool table (see pub/Extras),
 * a beer mat's worth of board in the cellar, and otherwise a bar towel laid out by the last people to play.
 */
function PubTee({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  const [x, y, z] = hole.tee;
  if (n === 1 || n === 7) return null;
  // The snooker table's no place for a wet towel either: a chalked ring.
  if (n === 8)
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y + 0.012, z]}>
        <ringGeometry args={[0.2, 0.235, 28]} />
        <meshBasicMaterial color="#eef4ea" transparent opacity={0.6} depthWrite={false} />
      </mesh>
    );
  const mat = n === 13 || n === 14 ? toonMap(oakTexture()) : toonMap(towelTexture(true));
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y + 0.012, z]} material={mat} receiveShadow>
      <planeGeometry args={[1.15, 0.8]} />
    </mesh>
  );
}

/** The turf mat you tee off from, in the course's colours. */
function TeeMat({ hole }: { hole: HoleDef }) {
  const [x, y, z] = hole.tee;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y + 0.008, z]} material={toonMap(teeMatTexture(hole.course))} receiveShadow>
      <planeGeometry args={[1.25, 1.25]} />
    </mesh>
  );
}

// ---------- Layout helpers ----------

type Rect = { x1: number; z1: number; x2: number; z2: number };

function footprint(hole: HoleDef): Rect[] {
  const out: Rect[] = [];
  for (const p of hole.pieces) {
    if (p.kind === "floor") {
      const o = floorOutline(p);
      out.push({
        x1: Math.min(...o.map((q) => q[0])),
        x2: Math.max(...o.map((q) => q[0])),
        z1: Math.min(...o.map((q) => q[1])),
        z2: Math.max(...o.map((q) => q[1])),
      });
    } else if (p.kind === "building") {
      const r = Math.max(p.size[0], p.size[2]) / 2 + 0.5;
      out.push({ x1: p.at[0] - r, x2: p.at[0] + r, z1: p.at[2] - r, z2: p.at[2] + r });
    } else if (p.kind === "path") {
      for (const q of pathSamples(p).pts.filter((_, i) => i % 6 === 0)) {
        out.push({ x1: q.x - p.width, x2: q.x + p.width, z1: q.z - p.width, z2: q.z + p.width });
      }
    } else if (p.kind === "strip" || p.kind === "stairs") {
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const x = p.from[0] + ((p.to[0] - p.from[0]) * i) / n;
        const z = p.from[2] + ((p.to[2] - p.from[2]) * i) / n;
        out.push({ x1: x - p.width, x2: x + p.width, z1: z - p.width, z2: z + p.width });
      }
    }
  }
  return out;
}

function clear(rects: Rect[], x: number, z: number, margin: number) {
  return !rects.some((r) => x > r.x1 - margin && x < r.x2 + margin && z > r.z1 - margin && z < r.z2 + margin);
}

export function holeBox(hole: HoleDef) {
  const rects = footprint(hole);
  const b = { x1: Infinity, z1: Infinity, x2: -Infinity, z2: -Infinity };
  for (const r of rects) {
    b.x1 = Math.min(b.x1, r.x1);
    b.z1 = Math.min(b.z1, r.z1);
    b.x2 = Math.max(b.x2, r.x2);
    b.z2 = Math.max(b.z2, r.z2);
  }
  return b;
}

function teeAimDir(hole: HoleDef): [number, number] {
  const aim = hole.teeAim ?? hole.cup;
  const dx = aim[0] - hole.tee[0];
  const dz = aim[2] - hole.tee[2];
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/** Ground already spoken for: [x, z, how far out it reaches]. */
type Taken = [number, number, number][];

/** How far a piece of decor reaches from where it stands. */
function reachOf(d: DecorPiece) {
  const s = d.scale ?? 1;
  const [w, l] = d.size ?? [3, 3];
  if (d.item === "building") return Math.hypot(w, 3) / 2 + 0.7;
  if (d.item === "mesa") return s * 2.2;
  if (d.item === "cactus") return s * 0.75;
  if (d.item === "train") return 5;
  if (d.item === "arch") return s * 6;
  if (d.item === "cliff" || d.item === "rockwall" || d.item === "pool" || d.item === "trough") return Math.hypot(w, l) / 2;
  if (d.item === "minearch" || d.item === "timber") return w / 2 + 0.3;
  return BIG_PROPS.has(d.item) ? 2.4 * s : 1.2 * s;
}

/** Things that lie flat, or run the length of the desert, and so don't take up a spot. */
const FLAT = new Set<string>(["dune", "water", "road", "wash", "railway", "pitfloor", "wallglow", "straw"]);

/** Where the hole's own scenery stands. */
function ownGround(hole: HoleDef): Taken {
  const out: Taken = [];
  for (const p of hole.pieces) if (p.kind === "decor" && !FLAT.has(p.item)) out.push([p.at[0], p.at[2], reachOf(p)]);
  return out;
}

const free = (taken: Taken, x: number, z: number, room: number) => !taken.some(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) < tr + room);

/**
 * Par sign up ahead of the tee, off to one side of the fairway and facing the
 * player, so it's in view as you line up rather than standing between the
 * camera and the golfer.
 */
function autoParSign(hole: HoleDef, rects: Rect[]) {
  if (hole.parSign) return hole.parSign;
  const [ax, az] = teeAimDir(hole);
  // Right-hand vector relative to the aim.
  const rx = -az;
  const rz = ax;
  const rotation = Math.atan2(-ax, -az);
  // [sideways, ahead]: right first, then left, stepping further out for wide holes.
  const tries: [number, number][] = [
    [2.8, 8],
    [-2.8, 8],
    [3.2, 10],
    [-3.2, 10],
    [3.6, 6.5],
    [-3.6, 6.5],
    [4.2, 9],
    [-4.2, 9],
    [5, 7],
    [-5, 7],
    [6, 10],
    [-6, 10],
    [7.5, 9],
    [-7.5, 9],
    [10.5, 9],
    [-10.5, 9],
  ];
  const taken = ownGround(hole);
  for (const [side, ahead] of tries) {
    const x = hole.tee[0] + rx * side + ax * ahead;
    const z = hole.tee[2] + rz * side + az * ahead;
    if (clear(rects, x, z, 0.8) && free(taken, x, z, 0.8)) return { at: [x, DESERT_Y, z] as [number, number, number], rotation };
  }
  return null;
}

/**
 * Is (x, z) in the lane behind the tee, where the camera sits for the first
 * shot? Nothing tall is put there, so it never stands between you and the ball.
 */
function behindTee(hole: HoleDef, x: number, z: number, room: number) {
  const [ax, az] = teeAimDir(hole);
  const dx = x - hole.tee[0];
  const dz = z - hole.tee[2];
  const along = dx * ax + dz * az;
  const side = Math.abs(-dx * az + dz * ax);
  return along < room && along > -(10 + room) && side < 3.2 + room;
}

/** Desert dressing around the hole: mesas on the horizon, cacti, dunes, a river. */
function autoScenery(hole: HoleDef, own: Rect[], avoid: Rect[] = [], sign: { at: [number, number, number] } | null = null): DecorPiece[] {
  // The pub dresses itself (PubRoom and each area's scenery), not with desert props.
  if (hole.noScenery || hole.course === "pub" || hole.course === "haunted" || hole.course === "island" || hole.course === "theatre" || hole.course === "space" || hole.course === "hotel") return [];
  // Keep the desert dressing off the neighbouring holes too.
  const rects = [...own, ...avoid];
  const open = (x: number, z: number, margin: number) => clear(avoid, x, z, margin);
  const box = holeBox(hole);
  const cx = (box.x1 + box.x2) / 2;
  const cz = (box.z1 + box.z2) / 2;
  const radius = Math.max(box.x2 - box.x1, box.z2 - box.z1) / 2;
  let seed = hole.number * 9973 + 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: DecorPiece[] = [];
  // Nothing is stood where something else already is: not the hole's own scenery, nor the par sign.
  const taken = ownGround(hole);
  if (sign) taken.push([sign.at[0], sign.at[2], 1]);
  if (hole.setting === "mine") {
    // Underground: a dark rock floor, rough rock walls close in all round, and
    // timber support sets marching over the course with lamps hung from them.
    const w = box.x2 - box.x1 + 10;
    const d = box.z2 - box.z1 + 10;
    out.push({ kind: "decor", item: "pitfloor", at: [cx, DESERT_Y, cz], size: [w + 30, d + 30] });
    const ring = (x: number, z: number, rot: number, len: number) =>
      out.push({ kind: "decor", item: "rockwall", at: [x, DESERT_Y, z], size: [len, 2.5 + rnd() * 2], height: 7 + rnd() * 3, rotation: rot });
    for (let x = box.x1 - 4; x < box.x2 + 4; x += 2.6) {
      ring(x + 1.3, box.z1 - 4.5 - rnd() * 0.8, 0, 3);
      ring(x + 1.3, box.z2 + 6 + rnd() * 0.8, 0, 3);
    }
    for (let z = box.z1 - 4; z < box.z2 + 4; z += 2.6) {
      ring(box.x1 - 4.5 - rnd() * 0.8, z + 1.3, Math.PI / 2, 3);
      ring(box.x2 + 4.5 + rnd() * 0.8, z + 1.3, Math.PI / 2, 3);
    }
    const span = box.x2 - box.x1 + 3.4;
    let n = 0;
    for (let z = box.z1 - 1; z <= box.z2 + 1.5; z += 3.2) {
      out.push({ kind: "decor", item: "minearch", at: [cx, DESERT_Y, z], size: [span, 0], height: 4.8, text: n % 2 ? undefined : "lamp" });
      n++;
    }
    let placed = 0;
    for (let i = 0; i < 80 && placed < 4; i++) {
      const x = box.x1 - 2 + rnd() * (w - 6);
      const z = box.z1 - 2 + rnd() * (d - 6);
      if (!clear(rects, x, z, 0.9) || !free(taken, x, z, 1.5)) continue;
      taken.push([x, z, 1.5]);
      out.push({ kind: "decor", item: placed % 2 ? "lantern" : "timber", at: [x, DESERT_Y, z], rotation: rnd() * 6, size: [2.4, 0], height: 2.2 });
      placed++;
    }
    return out;
  }
  // Mesas on the horizon.
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius + 18 + rnd() * 20;
    const at: [number, number, number] = [cx + Math.cos(a) * r, DESERT_Y, cz + Math.sin(a) * r];
    const scale = 2.5 + rnd() * 2.5;
    const rotation = rnd() * 6;
    if (!open(at[0], at[2], scale * 2.2) || !free(taken, at[0], at[2], scale * 2.2)) continue;
    taken.push([at[0], at[2], scale * 2.2]);
    out.push({ kind: "decor", item: "mesa", at, scale, rotation });
  }
  // Dunes.
  for (let i = 0; i < 5; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius + 10 + rnd() * 25;
    const at: [number, number, number] = [cx + Math.cos(a) * r, DESERT_Y, cz + Math.sin(a) * r];
    const scale = 6 + rnd() * 8;
    const rotation = rnd() * 6;
    if (open(at[0], at[2], scale * 0.6)) out.push({ kind: "decor", item: "dune", at, scale, rotation });
  }
  // Buildings and odds and ends just off the course, so the hole sits in a place.
  const theme = THEME_PROPS[hole.scenery ?? THEME_BY_HOLE[(hole.number - 1) % THEME_BY_HOLE.length]];
  let built = 0;
  for (let i = 0; i < 120 && built < theme.buildings; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius + 4 + rnd() * 6;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const w = 3 + rnd() * 2;
    if (!clear(rects, x, z, w * 0.8 + 1.2) || behindTee(hole, x, z, w * 0.6) || !free(taken, x, z, Math.hypot(w, 3) / 2 + 0.7)) continue;
    taken.push([x, z, Math.hypot(w, 3) / 2 + 0.7]);
    // Face the course.
    out.push({
      kind: "decor",
      item: "building",
      at: [x, DESERT_Y, z],
      rotation: Math.atan2(cx - x, cz - z),
      size: [w, 2.4 + rnd() * 1.4],
      text: theme.signs[(hole.number * 3 + built) % theme.signs.length],
    });
    built++;
  }
  // Cacti near the course (but never on it).
  let placed = 0;
  const cacti: Taken = [];
  for (let i = 0; i < 60 && placed < 9; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius * 0.4 + 2 + rnd() * (radius + 8);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (!clear(rects, x, z, 1.6) || behindTee(hole, x, z, 0.4) || !free(taken, x, z, 1.3)) continue;
    cacti.push([x, z, 0.9 + rnd() * 0.8]);
    taken.push([x, z, 1.3]);
    placed++;
  }
  for (const [x, z, scale] of cacti) out.push({ kind: "decor", item: "cactus", at: [x, DESERT_Y, z], scale, rotation: rnd() * 6 });
  const props = theme.props;
  let propped = 0;
  for (let i = 0; i < 200 && propped < props.length; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius * 0.5 + 2.5 + rnd() * (radius + 9);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const item = props[propped];
    const big = BIG_PROPS.has(item);
    const room = item === "train" ? 5 : big ? 3 : 1.6;
    if (!clear(rects, x, z, room) || behindTee(hole, x, z, room)) continue;
    if (!free(taken, x, z, room)) continue;
    taken.push([x, z, room]);
    // Animals and folk face somewhere sensible; trains and boardwalks line up with the course.
    const rotation = item === "train" || item === "boardwalk" ? Math.atan2(cx - x, cz - z) + Math.PI / 2 : rnd() * 6;
    out.push({ kind: "decor", item, at: [x, DESERT_Y, z], rotation, scale: item === "rocks" ? 0.8 + rnd() : 1 });
    propped++;
  }
  // Something off to one side, running right out to the horizon (the fog swallows
  // its ends, so it never just stops in the middle of the desert): a river, a
  // stage road, a railway line or a dry wash. Or nothing at all.
  const passing = BACKDROP[(hole.number - 1) % BACKDROP.length];
  const side = rnd() > 0.5 ? 1 : -1;
  const riverX = cx + side * (radius + 9 + rnd() * 6);
  const riverRot = (rnd() - 0.5) * 0.5;
  const RIVER_W = passing === "railway" ? 3 : passing === "road" ? 4 : 7;
  // Nothing stands in it: clear away anything placed across its line.
  const across = (x: number, z: number) => Math.abs((x - riverX) * Math.cos(riverRot) - (z - cz) * Math.sin(riverRot));
  const reach = (d: DecorPiece) =>
    d.item === "mesa" ? (d.scale ?? 1) * 3 : d.item === "dune" ? (d.scale ?? 1) : d.item === "building" ? 4 : d.item === "train" ? 5 : 2;
  // ...nor down in a ravine.
  const inPit = (d: DecorPiece) => {
    const k = reach(d) * 0.5;
    return (hole.pits ?? []).some((pit) =>
      [
        [0, 0],
        [k, 0],
        [-k, 0],
        [0, k],
        [0, -k],
      ].some(([ox, oz]) => pointInPoly(pit, d.at[0] + ox, d.at[2] + oz)),
    );
  };
  // No river at all if its line would run under a neighbouring hole.
  const crosses = avoid.some((b) =>
    [b.z1, b.z2, (b.z1 + b.z2) / 2].some((z) => {
      const x = riverX + Math.tan(riverRot) * (z - cz);
      return x > b.x1 - 5 && x < b.x2 + 5;
    }),
  );
  if (crosses || !passing) return out.filter((d) => !inPit(d));
  const kept = out.filter((d) => across(d.at[0], d.at[2]) > RIVER_W / 2 + 0.8 + reach(d) && !inPit(d));
  kept.push({
    kind: "decor",
    item: passing,
    at: [riverX, DESERT_Y + 0.01, cz],
    size: [RIVER_W, DESERT_SIZE],
    rotation: riverRot,
  });
  return kept;
}

/** Scenery placed "on the desert" (at the old desert depth) stands on whatever ground is there. */
function grounded<T extends { at: [number, number, number] }>(hole: HoleDef, p: T): T {
  if (p.at[1] > DESERT_Y + 0.05) return p;
  return { ...p, at: [p.at[0], terrainY(hole, p.at[0], p.at[2]) + (p.at[1] - DESERT_Y), p.at[2]] };
}

/**
 * One hole. `around` is the neighbouring holes drawn as scenery, which the
 * desert and its dressing make room for. With `showcase` the hole is itself
 * one of those neighbours: no ground or dressing of its own, nothing live.
 */
export default function Course({ hole, around = [], showcase = false }: { hole: HoleDef; around?: Neighbour[]; showcase?: boolean }) {
  const rects = useMemo(() => footprint(hole), [hole]);
  const parSign = useMemo(() => autoParSign(hole, rects), [hole, rects]);
  const scenery = useMemo(
    () => (showcase ? [] : autoScenery(hole, rects, around.map((n) => n.box), parSign)),
    [hole, rects, around, showcase, parSign],
  );
  // Bunkers dug into the floor they sit on.
  const { bunkersOn, dug } = useMemo(() => {
    const bunkersOn = new Map<Piece, SandPiece[]>();
    const dug = new Set<Piece>();
    const floors = hole.pieces.filter((p): p is FloorPiece => p.kind === "floor");
    for (const p of hole.pieces) {
      if (p.kind !== "sand") continue;
      const f = floors.find((f) => bunkerOnFloor(p, f, hole.cup));
      if (!f) continue;
      bunkersOn.set(f, [...(bunkersOn.get(f) ?? []), p]);
      dug.add(p);
    }
    return { bunkersOn, dug };
  }, [hole]);
  const shims = useMemo(() => wallShims(hole.pieces), [hole]);
  return (
    <ShowcaseContext.Provider value={showcase}>
    <ThemeContext.Provider value={hole.course}>
    <group>
      {!showcase && <Terrain hole={hole} around={around} />}

      {hole.pieces.map((p, i) => {
        switch (p.kind) {
          case "floor":
            return <Floor key={i} piece={p} cup={hole.cup} bunkers={bunkersOn.get(p)} />;
          case "strip":
            return <Strip key={i} piece={p} />;
          case "wall":
            return <Wall key={i} piece={p} style={hole.wallStyle} shim={shims.get(p)} />;
          case "post":
            return <Post key={i} piece={p} index={showcase ? undefined : i} />;
          case "spinner":
            return <Spinner key={i} piece={p} />;
          case "mover":
            return <Mover key={i} piece={p} />;
          case "tunnel":
            return <Tunnel key={i} piece={p} />;
          case "ridecart":
            return <RideCart key={i} piece={p} />;
          case "current":
            return p.look === "beer" ? <BeerSurge key={i} piece={p} /> : <Current key={i} piece={p} />;
          case "decor":
            return <Decor key={i} piece={grounded(hole, p)} />;
          case "path":
            return <Path key={i} piece={p} />;
          case "sand":
            return <Sand key={i} piece={p} dug={dug.has(p)} />;
          case "jumppad":
            return <JumpPad key={i} piece={p} />;
          case "dustdevil":
            return <DustDevil key={i} piece={p} />;
          case "door":
            return <Door key={i} piece={p} />;
          case "building":
            return <Building key={i} piece={grounded(hole, p)} />;
          case "revolver":
            return <Revolver key={i} piece={p} />;
          case "cannon":
            return <Cannon key={i} piece={p} />;
          case "keg":
            return <Keg key={i} piece={p} />;
          case "kickhorse":
            return <KickHorse key={i} piece={p} />;
          case "phantom":
          case "oneway":
          case "lockup":
          case "west":
            return <WestPieceView key={i} piece={p} />;
          case "wind":
            return p.look === "flame" ? <GasFlare key={i} piece={p} /> : p.look === "handfan" ? <HandFan key={i} piece={p} /> : <WindFans key={i} piece={p} />;
          case "carpet":
          case "till":
          case "chandelier":
          case "tripod":
          case "houseprop":
          case "rows":
          case "glasses":
          case "slide":
          case "baron":
          case "boat":
          case "sawbox":
          case "prompt":
          case "farce":
          case "rails":
          case "bridges":
          case "traps":
          case "chariots":
          case "limelight":
          case "trapeze":
          case "tipplank":
          case "thunder":
          case "finale":
            return <TheatrePieceView key={i} piece={p} />;
          case "wave":
          case "buoy":
          case "shells":
          case "lagoon":
          case "surfboard":
          case "isleprop":
          case "pelican":
          case "looseboard":
          case "treasure":
          case "shipdeck":
          case "seesaw":
          case "bananas":
          case "python":
          case "river":
          case "tiles":
          case "boulder":
          case "sluice":
          case "blowholes":
          case "tradewind":
          case "jellies":
          case "logbridge":
          case "dominoes":
          case "crater":
          case "isleset":
            return <IslandPieceView key={i} piece={p as IslandPiece} />;
          case "airlock":
          case "carousel":
          case "gravity":
          case "button":
          case "spaceprop":
          case "gate":
          case "bubble":
          case "crops":
          case "pod":
          case "mirrors":
          case "tether":
          case "radar":
          case "spill":
          case "leap":
          case "lander":
          case "deflector":
          case "rocket":
          case "cloak":
          case "roamer":
          case "abductor":
          case "tune":
          case "invaders":
          case "core":
          case "raft":
          case "well":
          case "alarm":
            return <SpacePieceView key={i} piece={p as SpacePiece} cup={hole.cup} />;
          case "baydoor":
          case "dryer":
          case "suds":
          case "dumbwaiter":
          case "airpost":
          case "revolving":
          case "toaster":
          case "butter":
          case "syrup":
          case "guestroom":
          case "beds":
          case "minibar":
          case "flume":
          case "towelled":
          case "massage":
          case "dancefloor":
          case "missing":
          case "outside":
          case "drill":
          case "security":
          case "helipad":
          case "laundry":
          case "pest":
          case "parade":
          case "peepers":
          case "liftdoors":
          case "susan":
          case "hotelprop":
            return <HotelPieceView key={i} piece={p as HotelPiece} />;
          case "slab":
          case "grave":
          case "knocker":
          case "stairs":
          case "hauntprop":
          case "armour":
          case "axe":
          case "trapdoor":
          case "hauntmover":
          case "hound":
          case "dish":
          case "dance":
          case "newel":
          case "crashpiano":
          case "lids":
          case "coffin":
          case "ferry":
          case "bell":
          case "gear":
          case "pendulum":
          case "gargoyle":
          case "puffer":
          case "machine":
          case "acid":
          case "arc":
          case "mirror":
          case "moonbeam":
          case "pipes":
          case "keys":
          case "bookcase":
          case "bookdoor":
          case "goldbook":
          case "passage":
          case "portrait":
          case "blocks":
          case "jack":
          case "train":
            return <HauntedPieceView key={i} piece={p as HauntedPiece} />;
          default:
            // The Pub's own pieces (cat flaps, poppers...).
            return <PubPieceView key={i} piece={p} />;
        }
      })}

      <Joins hole={hole} />

      {scenery.map((p, i) => (
        <Decor key={`s${i}`} piece={grounded(hole, p)} />
      ))}
      {parSign && <Signpost at={grounded(hole, parSign).at} rotation={parSign.rotation} text={`Par ${hole.par}`} post={parSign.post} side={parSign.side} />}
      {hole.course === "pub" ? <PubTee hole={hole} /> : <TeeMat hole={hole} />}
      <Cup at={hole.cup} course={hole.course} number={hole.number} />
      {!showcase && <Spent hole={hole} />}
    </group>
    </ThemeContext.Provider>
    </ShowcaseContext.Provider>
  );
}
