"use client";

// The ground the course is set into: level desert all round (a ball that rolls
// off the course onto it is out of bounds), with ravines cut into it wherever
// a hole wants a drop. Holes in an open-pit mine float over the pit instead.
import { useMemo } from "react";
import * as THREE from "three";
import { CuboidCollider, RigidBody, TrimeshCollider } from "@react-three/rapier";
import type { HoleDef, Vec2 } from "./holes/types";
import { DESERT_SIZE, DESERT_Y, GROUND_Y } from "./constants";
import { PALETTE, SANDSTONE, toon } from "./materials";
import { bandTexture, desertTexture, repeated, riverbedTexture } from "./textures";
import { hasGround } from "./ballRules";
import { SURFACE_GROUPS } from "./groups";
import { holeBox } from "./Course";
import { bunkerOnFloor, bunkerRim } from "./Pieces";
import type { FloorPiece } from "./holes/types";
import { CUP_RADIUS } from "./constants";
import type { Neighbour } from "./neighbours";
import { flagstoneTexture, oakTexture, pubFloorTexture } from "./pub/textures";
import { roughTexture } from "./pub/gardenTextures";

/**
 * Holes in the desert surface under the course where something goes below
 * ground level: the cup and bunker bowls on floors at ground height.
 */
function sunkenHoles(hole: HoleDef): Vec2[][] {
  const out: Vec2[][] = [];
  if (hole.cup[1] < 0.35) {
    out.push(
      Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return [hole.cup[0] + Math.cos(a) * (CUP_RADIUS + 0.04), hole.cup[2] + Math.sin(a) * (CUP_RADIUS + 0.04)] as Vec2;
      }),
    );
  }
  const floors = hole.pieces.filter((p): p is FloorPiece => p.kind === "floor");
  for (const p of hole.pieces) {
    if (p.kind !== "sand" || p.at[1] > 0.35) continue;
    if (!floors.some((f) => bunkerOnFloor(p, f, hole.cup))) continue;
    out.push(bunkerRim({ ...p, radii: [p.radii[0] + 0.03, p.radii[1] + 0.03] }));
  }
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
function vary(m: THREE.MeshToonMaterial) {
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
      }`,
    );
  };
  m.customProgramCacheKey = () => "desert-drift";
}

/** Inward-facing rock walls round a ravine, from the desert down to its floor. */
function pitWalls(pit: Vec2[]) {
  const v: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let run = 0;
  for (let i = 0; i < pit.length; i++) {
    const [x1, z1] = pit[i];
    const [x2, z2] = pit[(i + 1) % pit.length];
    const l = Math.hypot(x2 - x1, z2 - z1);
    const base = v.length / 3;
    v.push(x1, GROUND_Y + 0.001, z1, x2, GROUND_Y + 0.001, z2, x2, DESERT_Y, z2, x1, DESERT_Y, z1);
    uv.push(run, 1.3, run + l, 1.3, run + l, 0, run, 0);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    run += l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function Terrain({ hole, around = [] }: { hole: HoleDef; around?: Neighbour[] }) {
  const ground = hasGround(hole);
  const pub = hole.course === "pub";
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
    const shape = new THREE.Shape([
      new THREE.Vector2(cx - h, -(cz - h)),
      new THREE.Vector2(cx + h, -(cz - h)),
      new THREE.Vector2(cx + h, -(cz + h)),
      new THREE.Vector2(cx - h, -(cz + h)),
    ]);
    for (const pit of [...allPits, ...sunkenHoles(hole), ...extra.sunk])
      shape.holes.push(new THREE.Path(pit.map(([x, z]) => new THREE.Vector2(x, -z))));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    g.translate(0, GROUND_Y, 0);
    const pos = g.attributes.position.array as ArrayLike<number>;
    const index = g.index ? Array.from(g.index.array as ArrayLike<number>) : [...Array(pos.length / 3).keys()];
    return { geom: g, arrays: { vertices: Float32Array.from(pos), indices: Uint32Array.from(index) } };
  }, [hole, cx, cz, allPits, extra]);

  const mats = useMemo(() => {
    const gm = gradientOf();
    if (pub) {
      // The pub's own floor: giant oak boards (a ball that rolls off the course onto them is out of bounds),
      // with dark gaps and stone cellar walls where something drops below it.
      // (Out in the beer garden the ground is the rough grass beyond the lawn instead.)
      const sand = outdoors
        ? new THREE.MeshToonMaterial({ map: repeated(roughTexture(), 1 / 3, 1 / 3), gradientMap: gm })
        : new THREE.MeshToonMaterial({ map: repeated(pubFloorTexture(), 1 / 7, 1 / 7), gradientMap: gm });
      const bed = new THREE.MeshToonMaterial({ map: repeated(flagstoneTexture(), 1 / 3, 1 / 3), color: "#6d6258", gradientMap: gm });
      const rock = new THREE.MeshToonMaterial({ map: repeated(oakTexture(), 0.4, 1.2), gradientMap: gm, side: THREE.DoubleSide });
      return { sand, bed, rock };
    }
    const sand = new THREE.MeshToonMaterial({ map: repeated(desertTexture(), 1 / 16, 1 / 16), gradientMap: gm });
    vary(sand);
    const bed = new THREE.MeshToonMaterial({ map: repeated(riverbedTexture(), 1 / 3, 1 / 3), gradientMap: gm });
    const rock = new THREE.MeshToonMaterial({ map: repeated(bandTexture(SANDSTONE), 0.35, 0.9), gradientMap: gm, side: THREE.DoubleSide });
    return { sand, bed, rock };
  }, [pub, outdoors]);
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
        {allPits.length > 0 && (
          <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.bed} receiveShadow>
            <planeGeometry args={[SIZE, SIZE]} />
          </mesh>
        )}
      </RigidBody>
      {/* The desert, level with the course. */}
      <RigidBody type="fixed" colliders={false} friction={1} restitution={0.1}>
        <TrimeshCollider args={[arrays.vertices, arrays.indices] as [Float32Array, Uint32Array]} collisionGroups={SURFACE_GROUPS} />
        <mesh geometry={geom} material={mats.sand} receiveShadow />
      </RigidBody>
      {walls.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.rock} receiveShadow />
      ))}
    </>
  );
}
