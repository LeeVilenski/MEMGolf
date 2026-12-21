"use client";

// Drawing (and colliders) for the Pub's own pieces. Course.tsx hands every
// piece kind it doesn't know to <PubPieceView>, so a new Pub mechanic is
// drawn by adding a case here.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import type { CatFlapPiece, PopperPiece, PubPiece } from "../holes/pubTypes";
import { OBSTACLE_GROUPS } from "../groups";
import { gameRefs } from "../refs";
import { toon, toonMap } from "../materials";
import { brassTexture, oakTexture } from "./textures";
import { flapAngle } from "./rules";
import { BallReturn, Cue, Dog, Pocket, PoolBall, Table } from "./GamesRoom";
import { CORNER_KINDS, CornerPieceView } from "./corner/CornerPieces";
import { Cobweb, Flap, Slick } from "./CellarPieces";
import { useGame } from "../store";
import type { CobwebPiece } from "../holes/pubTypes";

/** A cobweb needs its index in the hole (that's how the burnt ones are remembered). */
function CobwebAt({ piece }: { piece: CobwebPiece }) {
  const hole = useGame((s) => s.hole);
  return <Cobweb piece={piece} index={hole.pieces.indexOf(piece)} />;
}
import { Chaser, Dim, Shutter, Tube } from "./gardenPieces";

/** The cat flap: a hinged flap in a frame, swinging on the physics clock (the same one the rules use). */
function CatFlap({ piece }: { piece: CatFlapPiece }) {
  const flap = useRef<THREE.Group>(null);
  const h = piece.height ?? 0.6;
  const yaw = Math.atan2(piece.along[0], piece.along[1]) - Math.PI / 2;
  useFrame(() => {
    if (flap.current) flap.current.rotation.x = flapAngle(piece, gameRefs.physTime);
  });
  const frame = toon("#2a1a10");
  const panel = useMemo(() => new THREE.MeshToonMaterial({ color: "#9c8a6a", transparent: true, opacity: 0.85 }), []);
  const w = piece.width;
  return (
    <group position={piece.at} rotation={[0, yaw, 0]}>
      {/* Frame round the opening. */}
      <mesh position={[0, h + 0.05, 0]} material={frame} castShadow>
        <boxGeometry args={[w + 0.2, 0.1, 0.42]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (w + 0.1)) / 2, h / 2, 0]} material={frame} castShadow>
          <boxGeometry args={[0.1, h + 0.1, 0.42]} />
        </mesh>
      ))}
      {/* The flap, hinged along its top. */}
      <group ref={flap} position={[0, h, 0]}>
        <mesh position={[0, -h / 2 + 0.02, 0]} material={panel} castShadow>
          <boxGeometry args={[w - 0.04, h - 0.04, 0.04]} />
        </mesh>
        <mesh position={[0, -h + 0.08, 0]} material={toon("#3a2a1a")}>
          <boxGeometry args={[w - 0.1, 0.05, 0.06]} />
        </mesh>
      </group>
    </group>
  );
}

/** A big polished horse brass bolted low on the panelling: the kicker-bumper. It wobbles when it fires. */
function Popper({ piece }: { piece: PopperPiece }) {
  const g = useRef<THREE.Group>(null);
  const last = useRef(-10);
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  const brass = toonMap(brassTexture());
  useFrame(() => {
    const b = gameRefs.ball;
    if (b && b.isEnabled()) {
      const p = b.translation();
      if (Math.hypot(p.x - piece.at[0], p.z - piece.at[2]) < piece.radius + 0.2) last.current = gameRefs.physTime;
    }
    const k = gameRefs.physTime - last.current;
    if (g.current) g.current.scale.setScalar(1 + (k < 0.4 ? Math.sin(k * 40) * 0.12 * (1 - k / 0.4) : 0));
  });
  const r = piece.radius;
  // Which way it throws the ball, for the launch lip and the arrows on the floor.
  const yawOut = Math.atan2(piece.out[0], piece.out[1]);
  const oak = toonMap(oakTexture());
  const lip = [0.12, 0.3, 0.5, 0.72];
  return (
    <group position={piece.at}>
      <RigidBody type="fixed" colliders={false} friction={0.1} restitution={0.9}>
        <CylinderCollider args={[0.3, r]} position={[0, 0.3, 0]} collisionGroups={OBSTACLE_GROUPS} />
        {/* The oak spring box it's mounted in, built back into the panelling. */}
        <CuboidCollider args={[r * 1.3, 0.55, 0.55]} position={[-Math.sin(yaw) * (r * 0.4 + 0.55), 0.55, -Math.cos(yaw) * (r * 0.4 + 0.55)]} rotation={[0, yaw, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      <group rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.55, -(r * 0.4 + 0.55)]} material={oak} castShadow receiveShadow>
          <boxGeometry args={[r * 2.6, 1.1, 1.1]} />
        </mesh>
        {/* brass corner straps and a little hanging horse brass on top */}
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * r * 1.3, 0.55, -r * 0.4]} material={brass}>
            <boxGeometry args={[0.06, 1.12, 0.06]} />
          </mesh>
        ))}
        <mesh position={[0, 1.12, -(r * 0.4 + 0.55)]} material={brass}>
          <boxGeometry args={[r * 2.7, 0.05, 1.15]} />
        </mesh>
        <mesh position={[0, 0.92, -r * 0.38]} material={brass}>
          <torusGeometry args={[0.13, 0.03, 6, 16]} />
        </mesh>
        <group ref={g} position={[0, 0.34, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={brass} castShadow>
            <cylinderGeometry args={[r, r, 0.6, 20]} />
          </mesh>
          <mesh position={[0, 0, r * 0.02]} rotation={[0, 0, 0]} material={brass}>
            <torusGeometry args={[r * 0.78, r * 0.12, 8, 24]} />
          </mesh>
          <mesh position={[0, 0, r * 0.3]} rotation={[Math.PI / 2, 0, 0]} material={toon("#fff0b0")}>
            <cylinderGeometry args={[r * 0.35, r * 0.35, 0.08, 14]} />
          </mesh>
        </group>
      </group>
      <group rotation={[0, yawOut, 0]}>
        {/* A brass launch lip curling up off the side of the box, the way it throws you... */}
        {lip.map((a, i) => (
          <mesh key={i} position={[0, 0.05 + i * 0.07 + i * i * 0.025, r + 0.12 + i * 0.17]} rotation={[-a, 0, 0]} material={brass} castShadow>
            <boxGeometry args={[r * 1.5, 0.035, 0.2]} />
          </mesh>
        ))}
        {/* ...and brass arrows let into the floor, pointing at the window seat. */}
        {[1.4, 2.1, 2.8].map((d) => (
          <group key={d} position={[0, 0.008, d]}>
            {[-1, 1].map((k) => (
              <mesh key={k} position={[k * 0.17, 0, -0.12]} rotation={[-Math.PI / 2, 0, k * 0.8]} material={toon("#ffd75e")}>
                <planeGeometry args={[0.11, 0.56]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

export function PubPieceView({ piece }: { piece: PubPiece }) {
  if (CORNER_KINDS.has(piece.kind)) return <CornerPieceView piece={piece as Parameters<typeof CornerPieceView>[0]["piece"]} />;
  switch (piece.kind) {
    case "catflap":
      return <CatFlap piece={piece} />;
    case "popper":
      return <Popper piece={piece} />;
    case "pocket":
      return <Pocket piece={piece} />;
    case "poolball":
      return <PoolBall piece={piece} />;
    case "cue":
      return <Cue piece={piece} />;
    case "table":
      return <Table piece={piece} />;
    case "dog":
      return <Dog piece={piece} />;
    case "chute":
      return <BallReturn piece={piece} />;
    case "flap":
      return <Flap piece={piece} />;
    case "slick":
      return <Slick piece={piece} />;
    case "cobweb":
      return <CobwebAt piece={piece} />;
    case "chaser":
      return <Chaser piece={piece} />;
    case "shutter":
      return <Shutter piece={piece} />;
    case "tube":
      return <Tube piece={piece} />;
    case "dim":
      return <Dim piece={piece} />;
  }
  return null;
}
