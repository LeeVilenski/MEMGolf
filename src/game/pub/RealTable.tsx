"use client";

// The tables shared with the cue sports game (see ./cuesports and
// holes/pub/realTable.ts): built by its own code in metres, z up, then turned
// to the course's axes, scaled up, and given the course's toon shading in
// place of its physically based materials (keeping their colours and textures).

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gameRefs } from "../refs";
import type { RealTablePiece } from "../holes/pubTypes";
import { CUP_RADIUS } from "../constants";
import { WINDOW, courseToReal, realTableSpec } from "../holes/pub/realTable";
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
    // The woodwork and the pocket wells, which turn see-through while a ball rides the ball return.
    const fading: THREE.Material[] = [];
    const swap = (m: THREE.Material) => {
      let s = swapped.get(m);
      if (!s) {
        swapped.set(m, (s = toToon(m, gradientMap)));
        if (piece.seeThrough && (m.name === "wood" || m.name === "well")) {
          s.transparent = true;
          fading.push(s);
        }
      }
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
    return { v, swapped, fading };
  }, [at, k, floorY, piece]);

  useEffect(
    () => () => {
      view.v.dispose();
      for (const m of view.swapped.values()) m.dispose();
    },
    [view],
  );

  // See-through while a ball is inside the table (riding the ball return).
  const spec = realTableSpec(piece.table);
  const trim = tableTrim(spec);
  const outL = (spec.playfield.length / 2 + trim.cushionWidth + trim.railWidth) * k;
  const outW = (spec.playfield.width / 2 + trim.cushionWidth + trim.railWidth) * k;
  const fade = useRef(1);
  useFrame((_, dt) => {
    if (!piece.seeThrough) return;
    let inside = false;
    for (const [, rt] of gameRefs.balls) {
      const b = rt.body;
      if (!b || !b.isEnabled()) continue;
      const p = b.translation();
      if (Math.abs(p.x - at[0]) < outW && Math.abs(p.z - at[2]) < outL && p.y < at[1] - 0.1 && p.y > at[1] - 2) inside = true;
    }
    const f = fade.current + ((inside ? 0.18 : 1) - fade.current) * Math.min(1, dt * 6);
    fade.current = f;
    for (const m of view.fading) {
      m.opacity = f;
      m.depthWrite = f > 0.95;
    }
  });

  // A long snooker table has two lampshades over it, a pool table one.
  const sn = piece.table === "snooker";
  const length = spec.playfield.length * k;
  return (
    <group>
      <primitive object={view.v.group} />
      {piece.window && <ReturnWindow at={piece.window.at} facing={piece.window.facing} />}
      {piece.lamp
        ? (sn ? [-0.25, 0.25] : [0]).map((f) => (
            <Lampshade key={f} at={[at[0], at[1] + piece.lamp!, at[2] + length * f]} cloth={at[1]} length={sn ? 1.2 : 1.6} />
          ))
        : null}
    </group>
  );
}

const CHROME = "#c9ccd2";

/**
 * The ball-return window on the end of a coin-op pool table (balls you pot
 * roll out here), with its chrome trims, and the coin slide beside it. `at`
 * is the window's centre on the apron's face, which looks along `facing` z.
 */
function ReturnWindow({ at, facing }: { at: [number, number, number]; facing: -1 | 1 }) {
  const { half, bar, width } = WINDOW;
  return (
    <group position={at}>
      <mesh position={[0, 0, facing * 0.01]} material={toon("#0b0908")}>
        <boxGeometry args={[width, half * 2 - 0.01, 0.04]} />
      </mesh>
      <mesh position={[0, half + bar / 2, facing * 0.03]} material={toon(CHROME)}>
        <boxGeometry args={[width + 0.2, bar, 0.06]} />
      </mesh>
      {/* the lip the ball rolls out over */}
      <mesh position={[0, -half + bar / 2, facing * 0.06]} material={toon(CHROME)}>
        <boxGeometry args={[width + 0.2, bar, 0.14]} />
      </mesh>
      <group position={[1.6, half + 0.2, 0]}>
        <mesh position={[0, 0, facing * 0.03]} material={toon(CHROME)}>
          <boxGeometry args={[0.9, 0.55, 0.06]} />
        </mesh>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, 0.06, facing * 0.07]} material={toon("#222")}>
            <boxGeometry args={[0.06, 0.24, 0.04]} />
          </mesh>
        ))}
        <mesh position={[0, -0.14, facing * 0.12]} material={toon("#8f8f95")}>
          <boxGeometry args={[0.66, 0.11, 0.2]} />
        </mesh>
      </group>
    </group>
  );
}
