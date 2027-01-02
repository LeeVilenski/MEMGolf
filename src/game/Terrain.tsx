"use client";

// The ground the course is set into: level desert all round (a ball that rolls
// off the course onto it is out of bounds), with ravines cut into it wherever
// a hole wants a drop. Holes in an open-pit mine float over the pit instead.
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { CuboidCollider, RigidBody, TrimeshCollider } from "@react-three/rapier";
import type { HoleDef, Vec2 } from "./holes/types";
import { DESERT_SIZE, DESERT_Y, GROUND_Y } from "./constants";
import { PALETTE, SANDSTONE, toon } from "./materials";
import { bandTexture, canyonTexture, desertTexture, repeated } from "./textures";
import { hasGround, inPit } from "./ballRules";
import { SURFACE_GROUPS } from "./groups";
import { holeBox } from "./Course";
import { bunkerOnFloor, bunkerRim } from "./Pieces";
import type { FloorPiece } from "./holes/types";
import { CUP_RADIUS } from "./constants";
import type { Neighbour } from "./neighbours";
import { flagstoneTexture, oakTexture, pubFloorTexture } from "./pub/textures";
import { ebonyTexture, wildGrassTexture } from "./haunted/textures";
import { Heel } from "./island/Heel";
import { duneTexture } from "./island/textures";
import { cobblesTexture } from "./theatre/textures";
import { COAST, LAGOON } from "./holes/island/plan";
import { roomsOf, underSky } from "./holes/hotel/plan";
import { hotelLook } from "./hotel/look";
import { seaTexture, boardsTexture, breakfastTexture, kitchenTexture, landingTexture, laundryTexture, lawnTexture, lobbyTexture, nurseryTexture, penthouseTexture, sandyTexture, roadsideTexture, singleTexture, spaTexture, terraceTexture, yardTexture } from "./hotel/textures";
import { decksOf } from "./holes/space/plan";
import { galleyTexture, hallTexture as stationTexture, outsideTexture } from "./space/textures";
import { bridgeTexture, brinkTexture, moondustTexture, rockTexture, saucerFloorTexture } from "./space/farTextures";
import { roughTexture } from "./pub/gardenTextures";

/**
 * Holes in the desert surface under the course where something goes below
 * ground level: the cup and bunker bowls on floors at ground height.
 * (Not over a pit, where there's nothing left to cut: a hole in a hole spoils the surface all round it.)
 */
function sunkenHoles(hole: HoleDef): Vec2[][] {
  const out: Vec2[][] = [];
  if (hole.cup[1] < 0.35 && !inPit(hole, hole.cup[0], hole.cup[2])) {
    out.push(
      Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return [hole.cup[0] + Math.cos(a) * (CUP_RADIUS + 0.04), hole.cup[2] + Math.sin(a) * (CUP_RADIUS + 0.04)] as Vec2;
      }),
    );
  }
  const floors = hole.pieces.filter((p): p is FloorPiece => p.kind === "floor");
  for (const p of hole.pieces) {
    if (p.kind !== "sand" || p.at[1] > 0.35 || inPit(hole, p.at[0], p.at[2])) continue;
    if (!floors.some((f) => bunkerOnFloor(p, f, hole.cup))) continue;
    out.push(bunkerRim({ ...p, radii: [p.radii[0] + 0.03, p.radii[1] + 0.03] }));
  }
  for (const f of floors) for (const c of f.cuts ?? []) out.push(c);
  return out;
}

const SIZE = DESERT_SIZE;

function gradientOf() {
  return (toon("#ffffff") as THREE.MeshToonMaterial).gradientMap;
}

/**
 * Slow drifts of lighter and redder sand, tens of units across, so the tiles of the
 * texture don't show as a grid from high up.
 */
/** `green`: the island's, which goes from beach to jungle floor as you go inland. */
function vary(m: THREE.MeshToonMaterial, green = false) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vGround;").replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      {
        vec2 p = vGround;
        float drift = sin(p.x * 0.11 + sin(p.y * 0.07) * 1.9) * sin(p.y * 0.13 + sin(p.x * 0.05) * 2.3);
        drift += 0.5 * sin(p.x * 0.29 + p.y * 0.17 + 1.3) * sin(p.y * 0.31 - p.x * 0.12);
        diffuseColor.rgb *= mix(vec3(0.93, 0.88, 0.84), vec3(1.07, 1.06, 1.03), smoothstep(-1.1, 1.1, drift));
        ${green ? "float inland = smoothstep(-6.0, -20.0, p.y + drift * 3.0);\n        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.42, 0.10) * (0.5 + 0.6 * diffuseColor.r), inland);" : ""}
      }`,
    );
  };
  m.customProgramCacheKey = () => (green ? "island-drift" : "desert-drift");
}

/** Inward-facing rock walls round a ravine, from the desert down to its floor. */
function pitWalls(pit: Vec2[]) {
  const v: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  let run = 0;
  for (let i = 0; i < pit.length; i++) {
    const [x1, z1] = pit[i];
    const [x2, z2] = pit[(i + 1) % pit.length];
    const l = Math.hypot(x2 - x1, z2 - z1);
    const base = v.length / 3;
    v.push(x1, GROUND_Y + 0.001, z1, x2, GROUND_Y + 0.001, z2, x2, DESERT_Y, z2, x1, DESERT_Y, z1);
    uv.push(run, 1.3, run + l, 1.3, run + l, 0, run, 0);
    for (const k of [1.08, 1.08, 0.5, 0.5]) col.push(k, k * 0.98, k * 0.96);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    run += l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Which way is into the pit, square to its edge from a to b. */
function inward(pit: Vec2[], a: Vec2, b: Vec2): Vec2 {
  let area = 0;
  pit.forEach(([x, z], i) => {
    const [x2, z2] = pit[(i + 1) % pit.length];
    area += x * z2 - x2 * z;
  });
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const s = Math.sign(area) || 1;
  return [(-s * (b[1] - a[1])) / l, (s * (b[0] - a[0])) / l];
}

/** How far the gloom at the foot of a pit's walls reaches in over its floor. */
const GLOOM = 1.1;

/** Soft shade on a pit's floor along the foot of its walls, so it looks sunk in: strips fading out to nothing. */
function pitGloom(pits: Vec2[][]) {
  const v: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (const pit of pits)
    pit.forEach((a, i) => {
      const b = pit[(i + 1) % pit.length];
      const [nx, nz] = inward(pit, a, b);
      const base = v.length / 3;
      const y = DESERT_Y + 0.012;
      v.push(a[0], y, a[1], b[0], y, b[1], b[0] + nx * GLOOM, y, b[1] + nz * GLOOM, a[0] + nx * GLOOM, y, a[1] + nz * GLOOM);
      col.push(0.1, 0.04, 0.02, 0.6, 0.1, 0.04, 0.02, 0.6, 0.1, 0.04, 0.02, 0, 0.1, 0.04, 0.02, 0);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** Fallen rocks along the foot of the walls (only to look at: a ball down there is out of bounds already). */
function pitRocks(pits: Vec2[][]) {
  const out: THREE.Matrix4[] = [];
  const m = new THREE.Object3D();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const pit of pits)
    pit.forEach((a, i) => {
      const b = pit[(i + 1) % pit.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, nz] = inward(pit, a, b);
      for (let s = 0.4 + rnd() * 1.2; s < len - 0.4; s += 0.7 + rnd() * 2.2) {
        const r = 0.09 + rnd() * rnd() * 0.3;
        const t = s / len;
        const off = r * 0.5 + rnd() * 0.25;
        m.position.set(a[0] + (b[0] - a[0]) * t + nx * off, DESERT_Y + r * 0.3, a[1] + (b[1] - a[1]) * t + nz * off);
        m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
        m.scale.set(r, r * (0.6 + rnd() * 0.4), r * (0.8 + rnd() * 0.5));
        m.updateMatrix();
        out.push(m.matrix.clone());
      }
    });
  return out;
}

/** What makes a desert pit look like a canyon: the gloom under its walls and the rocks fallen from them. */
function CanyonFoot({ pits }: { pits: Vec2[][] }) {
  const gloom = useMemo(() => pitGloom(pits), [pits]);
  const rocks = useMemo(() => {
    const at = pitRocks(pits);
    const mesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), toon("#a8683c"), at.length);
    at.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  }, [pits]);
  const shade = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), []);
  useEffect(() => () => void (gloom.dispose(), rocks.geometry.dispose(), rocks.dispose()), [gloom, rocks]);
  return (
    <>
      <mesh geometry={gloom} material={shade} />
      <primitive object={rocks} />
    </>
  );
}

/** Is this point within the outline? */
function inside(o: Vec2[], [x, z]: Vec2) {
  let on = false;
  o.forEach(([ax, az], i) => {
    const [bx, bz] = o[(i + 1) % o.length];
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
  });
  return on;
}

export default function Terrain({ hole, around = [] }: { hole: HoleDef; around?: Neighbour[] }) {
  const ground = hasGround(hole);
  const pub = hole.course === "pub";
  const haunted = hole.course === "haunted";
  const island = hole.course === "island";
  const theatre = hole.course === "theatre";
  const space = hole.course === "space";
  const hotel = hole.course === "hotel";
  const indoors = hole.setting === "manor" && !hole.outdoors;
  const outdoors = pub && !!hole.outdoors;
  // Neighbouring holes drawn as scenery: cut their ravines, cups and bunkers out of the desert too.
  const extra = useMemo(() => {
    const pits: Vec2[][] = [];
    const sunk: Vec2[][] = [];
    for (const n of around) {
      const [ox, , oz] = n.offset;
      pits.push(...n.pits);
      for (const h of sunkenHoles(n.hole)) sunk.push(h.map(([x, z]) => [x + ox, z + oz] as Vec2));
    }
    return { pits, sunk };
  }, [around]);
  const allPits = useMemo(() => [...(hole.pits ?? []), ...extra.pits], [hole.pits, extra]);
  const box = useMemo(() => holeBox(hole), [hole]);
  const cx = Number.isFinite(box.x1) ? (box.x1 + box.x2) / 2 : 0;
  const cz = Number.isFinite(box.z1) ? (box.z1 + box.z2) / 2 : 0;

  const { geom, arrays } = useMemo(() => {
    const h = SIZE / 2;
    // (The island stops at the shore, and the sea's drawn by Island.tsx. The space station just stops.)
    const outline = (o: Vec2[]) => o.map(([x, z]) => new THREE.Vector2(x, -z));
    // (In three separate bits.)
    const shapes = space ? decksOf(hole.number).map((d) => new THREE.Shape(outline(d))) : [new THREE.Shape(island ? outline(COAST) : [
      new THREE.Vector2(cx - h, -(cz - h)),
      new THREE.Vector2(cx + h, -(cz - h)),
      new THREE.Vector2(cx + h, -(cz + h)),
      new THREE.Vector2(cx - h, -(cz + h)),
    ])];
    for (const pit of [...allPits, ...sunkenHoles(hole), ...extra.sunk, ...(island ? [LAGOON] : [])]) {
      const on = space ? decksOf(hole.number).findIndex((d) => inside(d, pit[0])) : 0;
      shapes[Math.max(0, on)].holes.push(new THREE.Path(outline(pit)));
    }
    if (hotel) {
      // (Each room has its own floor, let into the lawns.)
      const ROOMS = roomsOf(hole.number);
      const [w, n] = ROOMS[0][0];
      const [e, s] = ROOMS[ROOMS.length - 1][2];
      const cups = shapes[0].holes;
      shapes[0].holes = [new THREE.Path(outline([[w, n], [e, n], [e, s], [w, s]]))];
      shapes.push(...ROOMS.map((d) => new THREE.Shape(outline(d))));
      const all = [...allPits, ...sunkenHoles(hole), ...extra.sunk];
      all.forEach((pit, i) => shapes[ROOMS.findIndex((d) => inside(d, pit[0])) + 1].holes.push(cups[i] as THREE.Path));
    }
    const g = new THREE.ShapeGeometry(shapes);
    g.rotateX(-Math.PI / 2);
    g.translate(0, GROUND_Y, 0);
    const pos = g.attributes.position.array as ArrayLike<number>;
    const index = g.index ? Array.from(g.index.array as ArrayLike<number>) : [...Array(pos.length / 3).keys()];
    return { geom: g, arrays: { vertices: Float32Array.from(pos), indices: Uint32Array.from(index) } };
  }, [hole, cx, cz, allPits, extra, island, space, hotel]);

  const mats = useMemo(() => {
    const gm = gradientOf();
    if (pub) {
      // The pub's own floor: giant oak boards (a ball that rolls off the course onto them is out of bounds),
      // with dark gaps and stone cellar walls where something drops below it.
      // (Out in the beer garden the ground is the rough grass beyond the lawn instead.)
      const sand = outdoors
        ? new THREE.MeshToonMaterial({ map: repeated(roughTexture(), 1 / 3, 1 / 3), gradientMap: gm })
        : new THREE.MeshToonMaterial({ map: repeated(pubFloorTexture(), 1 / 7, 1 / 7), gradientMap: gm });
      const bed = new THREE.MeshToonMaterial({ map: repeated(flagstoneTexture(), SIZE / 3, SIZE / 3), color: "#6d6258", gradientMap: gm });
      const rock = new THREE.MeshToonMaterial({ map: repeated(oakTexture(), 0.4, 1.2), gradientMap: gm, side: THREE.DoubleSide });
      return { sand, bed, rock };
    }
    if (theatre) {
      // (Inside, there's nothing past the walls but the dark.)
      if (hole.number > 1) {
        const dark = new THREE.MeshBasicMaterial({ color: "#1d0a12" });
        return { sand: dark, bed: dark, rock: dark };
      }
      const road = new THREE.MeshToonMaterial({ map: repeated(cobblesTexture(), 1 / 4, 1 / 4), gradientMap: gm });
      return { sand: road, bed: road, rock: road };
    }
    if (hotel) {
      const lay = (t: THREE.Texture, k: number, tint = "#ffffff") => new THREE.MeshToonMaterial({ map: repeated(t, k, k), color: tint, gradientMap: gm });
      const hall = lay(lobbyTexture(), 1 / 5);
      // (Past the walls of a room there's nothing to see.)
      const own: THREE.Material[] = [hole.number === 14 || hole.number === 17 ? lay(seaTexture(), 1 / 7) : underSky(hole.number) ? lay(lawnTexture(), 1 / 12) : new THREE.MeshBasicMaterial({ color: hotelLook(hole).fog, fog: false, toneMapped: false }), ...(hole.number < 4 ? [lay(yardTexture(), 1 / 6), lay(laundryTexture(), 1 / 4), lay(kitchenTexture(), 1 / 4)] : hole.number > 17 ? [lay(lobbyTexture(), 1 / 5)] : hole.number === 17 || hole.number === 14 ? [lay(sandyTexture(), 1 / 6)] : hole.number === 16 ? [lay(penthouseTexture(), 1 / 4)] : hole.number > 12 ? [lay(landingTexture(), 1 / 4), lay(singleTexture(), 1 / 4)] : hole.number > 9 ? [lay(terraceTexture(), 1 / 5), lay(spaTexture(), 1 / 4), lay(boardsTexture(), 1 / 5)] : hole.number > 6 ? [lay(landingTexture(), 1 / 4), lay(nurseryTexture(), 1 / 4), lay(singleTexture(), 1 / 4)] : [lay(breakfastTexture(), 1 / 6), hall, hall, lay(roadsideTexture(), 1 / 6)])];
      return { sand: own, bed: own[1], rock: own[1] };
    }
    if (island) {
      const dune = new THREE.MeshToonMaterial({ map: repeated(duneTexture(), 1 / 5, 1 / 5), gradientMap: gm });
      vary(dune, true);
      return { sand: dune, bed: dune, rock: dune };
    }
    if (space) {
      const lay = (t: THREE.Texture, k = 1 / 10) => new THREE.MeshToonMaterial({ map: repeated(t, k, k), gradientMap: gm });
      const hall = lay(stationTexture());
      // (The last nine are on the Moon, on somebody else's ship, on a rock, on the brink and on the bridge.)
      const n = hole.number;
      if (n > 9) {
        const own = n < 13 ? lay(moondustTexture(), 1 / 14) : n < 16 ? lay(saucerFloorTexture(), 1 / 9) : n === 16 ? lay(rockTexture(), 1 / 9) : n === 17 ? lay(brinkTexture(), 1 / 3) : lay(bridgeTexture(), 1 / 5);
        return { sand: [own], bed: own, rock: new THREE.MeshToonMaterial({ color: n < 13 ? "#6f6886" : n === 16 ? "#5d4438" : "#8d99bd", gradientMap: gm, side: THREE.DoubleSide }) };
      }
      return { sand: [hall, lay(galleyTexture()), lay(outsideTexture(), 1 / 8)], bed: hall, rock: new THREE.MeshToonMaterial({ color: "#8d99bd", gradientMap: gm, side: THREE.DoubleSide }) };
    }
    if (haunted) {
      const grass = new THREE.MeshToonMaterial({ map: repeated(wildGrassTexture(), 1 / 4, 1 / 4), gradientMap: gm });
      vary(grass);
      const earth = new THREE.MeshToonMaterial({ color: "#3a2e34", gradientMap: gm, side: THREE.DoubleSide });
      return { sand: indoors ? new THREE.MeshToonMaterial({ map: repeated(ebonyTexture(), 1 / 4, 1), color: "#8a7a90", gradientMap: gm }) : grass, bed: earth, rock: earth };
    }
    const sand = new THREE.MeshToonMaterial({ map: repeated(desertTexture(), 1 / 16, 1 / 16), gradientMap: gm });
    vary(sand);
    const bed = new THREE.MeshToonMaterial({ map: repeated(canyonTexture(), SIZE / 8, SIZE / 8), gradientMap: gm });
    const rock = new THREE.MeshToonMaterial({ map: repeated(bandTexture(SANDSTONE), 0.35, 0.9), gradientMap: gm, side: THREE.DoubleSide });
    // The walls' own shading (darker toward the floor) is in their vertices.
    rock.vertexColors = true;
    // Where a pit runs up against the course, the course's own side shows, not a flicker of both.
    rock.polygonOffset = true;
    rock.polygonOffsetFactor = 2;
    rock.polygonOffsetUnits = 8;
    return { sand, bed, rock };
  }, [pub, outdoors, haunted, indoors, island, theatre, hole.number, space, hotel]);
  const walls = useMemo(() => allPits.map(pitWalls), [allPits]);

  if (!ground) {
    // Open-pit mine (or anything else that floats): the old deep desert floor.
    return (
      <RigidBody type="fixed" colliders={false} position={[0, DESERT_Y - 0.5, 0]} friction={1}>
        <CuboidCollider args={[200, 0.5, 200]} collisionGroups={SURFACE_GROUPS} />
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(PALETTE.desert)} receiveShadow>
          <planeGeometry args={[400, 400]} />
        </mesh>
      </RigidBody>
    );
  }

  return (
    <>
      {/* Ravine floors: anything that drops in is out of bounds. */}
      <RigidBody type="fixed" colliders={false} position={[cx, DESERT_Y - 0.5, cz]} friction={1}>
        <CuboidCollider args={[SIZE / 2, 0.5, SIZE / 2]} collisionGroups={SURFACE_GROUPS} />
        {/* (Down the station's lift shaft there's only the Moon.) */}
        {allPits.length > 0 && (!space || hole.number > 9) && (
          <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.bed} receiveShadow>
            <planeGeometry args={[SIZE, SIZE]} />
          </mesh>
        )}
      </RigidBody>
      {/* The desert, level with the course. */}
      <RigidBody type="fixed" colliders={false} friction={1} restitution={0.1}>
        <TrimeshCollider args={[arrays.vertices, arrays.indices] as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
        <Heel on={!!island && hole.pieces.some((p) => p.kind === "shipdeck")}>
          <mesh geometry={geom} material={mats.sand} receiveShadow />
        </Heel>
      </RigidBody>
      {walls.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.rock} receiveShadow />
      ))}
      {!pub && !space && allPits.length > 0 && <CanyonFoot pits={allPits} />}
    </>
  );
}
