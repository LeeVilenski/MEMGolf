"use client";

// The tables shared with the cue sports game (see ./cuesports and
// holes/pub/realTable.ts): built by its own code in metres, z up, then turned
// to the course's axes, scaled up, and given the course's toon shading in
// place of its physically based materials (keeping their colours and textures).

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { RealTablePiece } from "../holes/pubTypes";
import { CUP_RADIUS } from "../constants";
import { courseToReal, realTableSpec } from "../holes/pub/realTable";
import { tableTrim } from "./cuesports/geometry";
import { buildTableView } from "./cuesports/table-view";
import { Lampshade } from "./GamesRoom";
import { toon } from "../materials";

/** How much brighter the table's wood is drawn than the cue sports game has it. */
const WOOD_LIFT = 1.9;

/** A toon material standing in for one of the table's own. */
function toToon(m: THREE.Material, gradientMap: THREE.Texture | null): THREE.Material {
  if (!(m instanceof THREE.MeshStandardMaterial)) return m;
  const t = new THREE.MeshToonMaterial({
    color: m.color.clone(),
    map: m.map,
    alphaMap: m.alphaMap,
    transparent: m.transparent,
    opacity: m.opacity,
    alphaTest: m.alphaTest,
    side: m.side,
    depthWrite: m.depthWrite,
    visible: m.visible,
    gradientMap,
  });
  // Toon shading has no reflections to light the polished mahogany: lift it to sit with the room's woods.
  if (m.name === "wood") t.color.multiplyScalar(WOOD_LIFT);
  // Polished brass and the like keep a little of their shine as a flat glow.
  if (m.metalness > 0.5) t.emissive = m.color.clone().multiplyScalar(0.18);
  return t;
}

export function RealTable({ piece }: { piece: RealTablePiece }) {
  const { at, scale: k, floorY } = piece;
  const view = useMemo(() => {
    const table = realTableSpec(piece.table, piece.closed);
    const cushionTop = table.cushion.noseHeight + tableTrim(table).cushionTopAboveNose;
    const cup = piece.cup ? courseToReal(piece, piece.cup) : null;
    const v = buildTableView(table, null, undefined, false, {
      floor: false,
      // Legs long enough to stand the scaled-up cloth at the course's height.
      height: (at[1] - floorY) / k + cushionTop,
      clothHoles: cup ? [{ x: cup.x, y: cup.y, r: CUP_RADIUS / k }] : [],
    });
    const gradientMap = toon("#ffffff").gradientMap;
    const swapped = new Map<THREE.Material, THREE.Material>();
    const swap = (m: THREE.Material) => {
      let s = swapped.get(m);
      if (!s) swapped.set(m, (s = toToon(m, gradientMap)));
      return s;
    };
    v.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
    // Table axes (x along, y across, z up) to the course's: x → -z, y → -x, z → +y.
    const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0));
    v.group.quaternion.setFromRotationMatrix(turn);
    v.group.scale.setScalar(k);
    v.group.position.set(at[0], at[1], at[2]);
    return { v, swapped };
  }, [at, k, floorY, piece]);

  useEffect(
    () => () => {
      view.v.dispose();
      for (const m of view.swapped.values()) m.dispose();
    },
    [view],
  );

  // A long snooker table has two lampshades over it, a pool table one.
  const sn = piece.table === "snooker";
  const length = realTableSpec(piece.table).playfield.length * k;
  return (
    <group>
      <primitive object={view.v.group} />
      {piece.lamp
        ? (sn ? [-0.25, 0.25] : [0]).map((f) => (
            <Lampshade key={f} at={[at[0], at[1] + piece.lamp!, at[2] + length * f]} cloth={at[1]} length={sn ? 1.2 : 1.6} />
          ))
        : null}
    </group>
  );
}
