"use client";

// Hole 12's skittles (knock them flying; they're stood up again between
// shots, except any a ball is lying against) and the regular's skittle ball
// that comes thundering back down the alley.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CylinderCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { toon } from "../../materials";
import { LOOSE_GROUPS } from "../../groups";
import { gameRefs } from "../../refs";
import { useGame } from "../../store";
import { play } from "../../sfx";
import { watching } from "../../online/role";
import { benchable } from "../../benched";
import { useMirror } from "../../online/useMirror";
import { bowlAt } from "./rules";
import type { SkittleBowlPiece, SkittlesPiece } from "../../holes/pubCornerTypes";

/** A skittle's turned profile (radius at each height, 0..1 of its height). */
function skittleProfile(r: number, h: number) {
  const pts: [number, number][] = [
    [0, 0],
    [0.62, 0],
    [0.8, 0.06],
    [1.0, 0.26],
    [0.92, 0.42],
    [0.55, 0.62],
    [0.46, 0.7],
    [0.6, 0.82],
    [0.62, 0.9],
    [0.45, 0.98],
    [0, 1],
  ];
  return pts.map(([a, b]) => new THREE.Vector2(a * r, b * h));
}

function Skittle({ body, at, r, h }: { body: (b: RapierRigidBody | null) => void; at: [number, number, number]; r: number; h: number }) {
  const geo = useMemo(() => new THREE.LatheGeometry(skittleProfile(r, h), 18), [r, h]);
  const wood = useMemo(() => toon("#efe6d0"), []);
  const band = useMemo(() => toon("#b3262c"), []);
  return (
    <RigidBody
      ref={body}
      type="dynamic"
      colliders={false}
      position={at}
      friction={0.9}
      restitution={0.4}
      linearDamping={0.6}
      angularDamping={0.8}
      ccd
    >
      {/* light and top-heavy, with a grippy foot: a firm ball bowls it over rather than shoving it along */}
      <CylinderCollider args={[h * 0.2, r * 0.95]} position={[0, h * 0.2, 0]} density={0.03} collisionGroups={LOOSE_GROUPS} />
      <CylinderCollider args={[h * 0.3, r * 0.6]} position={[0, h * 0.7, 0]} density={0.09} collisionGroups={LOOSE_GROUPS} />
      <mesh geometry={geo} material={wood} castShadow receiveShadow />
      <mesh position={[0, h * 0.66, 0]} material={band}>
        <cylinderGeometry args={[r * 0.5, r * 0.5, h * 0.05, 18]} />
      </mesh>
    </RigidBody>
  );
}

export function Skittles({ piece }: { piece: SkittlesPiece }) {
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  const hits = useRef(0);
  const down = useRef<boolean[]>([]);
  useEffect(() => {
    bodies.current.forEach((b, i) => b && benchable(b, [piece.spots[i][0], -60, piece.spots[i][2]]));
  }, [piece.spots]);
  // Testing aid: the skittles' bodies.
  useEffect(() => {
    (window as unknown as { __skittles?: unknown }).__skittles = bodies.current;
  }, []);
  useEffect(() => {
    // The sticker-up lad clears away the fallen once everything has stopped rolling (they stay down for
    // whoever's next), straightens the rest, and sets all nine up again for a fresh start.
    let wasRolling = useGame.getState().phase === "rolling";
    let reset = useGame.getState().resetId;
    return useGame.subscribe((s) => {
      const rolling = s.phase === "rolling";
      const restarted = s.resetId !== reset;
      reset = s.resetId;
      // (Online, whoever's turn it is does the tidying, and everybody else copies: see below.)
      if (watching(s)) {
        wasRolling = rolling;
        return;
      }
      if ((wasRolling && !rolling) || restarted) {
        const balls = [...gameRefs.balls.values()].map((b) => b.body?.translation()).filter((p): p is NonNullable<typeof p> => !!p);
        piece.spots.forEach((sp, i) => {
          const b = bodies.current[i];
          if (!b) return;
          const p = b.translation();
          const q = b.rotation();
          const standing = Math.hypot(p.x - sp[0], p.z - sp[2]) < 0.03 && Math.abs(q.x) + Math.abs(q.z) < 0.03;
          if (!restarted && Math.abs(q.x) + Math.abs(q.z) > 0.35) {
            b.setEnabled(false);
            down.current[i] = true;
            return;
          }
          if (down.current[i] && !restarted) return;
          down.current[i] = false;
          b.setEnabled(true);
          if (standing) return;
          // Never stand one up on top of a ball: that one's left lying where it is.
          if (!restarted && balls.some((bp) => Math.hypot(bp.x - sp[0], bp.z - sp[2]) < piece.radius + 0.2)) return;
          b.setTranslation({ x: sp[0], y: sp[1] + 0.002, z: sp[2] }, true);
          b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          b.setLinvel({ x: 0, y: 0, z: 0 }, true);
          b.setAngvel({ x: 0, y: 0, z: 0 }, true);
        });
        hits.current = down.current.filter(Boolean).length;
      }
      wasRolling = rolling;
    });
  }, [piece.spots, piece.radius]);
  useMirror<(number[] | null)[]>(
    `skittles ${piece.spots[0]}`,
    () =>
      piece.spots.map((_, i) => {
        const b = bodies.current[i];
        if (!b || down.current[i]) return null;
        const p = b.translation();
        const q = b.rotation();
        return [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map((v) => Math.round(v * 1000) / 1000);
      }),
    (all) =>
      all.forEach((at, i) => {
        const b = bodies.current[i];
        if (!b) return;
        if (!at) {
          if (down.current[i]) return;
          b.setEnabled(false);
          down.current[i] = true;
          return;
        }
        if (down.current[i]) b.setEnabled(true);
        down.current[i] = false;
        b.setTranslation({ x: at[0], y: at[1], z: at[2] }, true);
        b.setRotation({ x: at[3], y: at[4], z: at[5], w: at[6] }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }),
  );
  // A clatter when they start going over.
  useFrame(() => {
    let fallen = 0;
    for (const [i, b] of bodies.current.entries()) {
      if (!b) continue;
      if (down.current[i]) {
        fallen++;
        continue;
      }
      const q = b.rotation();
      if (Math.abs(q.x) + Math.abs(q.z) > 0.35) fallen++;
    }
    if (fallen > hits.current) {
      play("wood", 0.5 + 0.1 * (fallen - hits.current));
      if (fallen >= piece.spots.length && hits.current < piece.spots.length) useGame.getState().showToast("A floorer! All nine down");
      hits.current = fallen;
    }
  });
  return (
    <>
      {piece.spots.map((sp, i) => (
        <Skittle
          key={i}
          at={sp}
          r={piece.radius}
          h={piece.height}
          body={(b) => {
            bodies.current[i] = b;
          }}
        />
      ))}
      {/* painted spots on the alley */}
      {piece.spots.map((sp, i) => (
        <mesh key={`p${i}`} position={[sp[0], sp[1] + 0.004, sp[2]]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#7a1f1f")}>
          <ringGeometry args={[piece.radius * 0.95, piece.radius * 1.25, 18]} />
        </mesh>
      ))}
    </>
  );
}

/** The regular's skittle ball: dark lignum wood with a pale band, rolling down the alley. */
export function SkittleBowl({ piece }: { piece: SkittleBowlPiece }) {
  const g = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const dir = useMemo(() => {
    const d = new THREE.Vector3(piece.to[0] - piece.from[0], 0, piece.to[2] - piece.from[2]).normalize();
    return { d, axis: new THREE.Vector3(d.z, 0, -d.x) };
  }, [piece.from, piece.to]);
  const mats = useMemo(() => ({ wood: toon("#3d2414"), band: toon("#c9a46a") }), []);
  const was = useRef(false);
  useFrame(() => {
    const c = bowlAt(piece, gameRefs.physTime);
    if (!g.current) return;
    g.current.visible = !!c;
    if (!c) {
      was.current = false;
      return;
    }
    if (!was.current) play("whoosh", 0.5);
    was.current = true;
    g.current.position.set(c.x, c.y, c.z);
    if (spin.current) {
      const len = Math.hypot(piece.to[0] - piece.from[0], piece.to[2] - piece.from[2]);
      spin.current.quaternion.setFromAxisAngle(dir.axis, -(c.k * len) / piece.radius);
    }
  });
  return (
    <group ref={g} visible={false}>
      <mesh ref={spin} material={mats.wood} castShadow>
        <sphereGeometry args={[piece.radius, 24, 16]} />
        <mesh material={mats.band} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[piece.radius * 0.995, piece.radius * 0.06, 6, 32]} />
        </mesh>
      </mesh>
    </group>
  );
}
