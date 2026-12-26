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
import { flapAngle, flapOpen } from "./rules";
import { BallReturn, Cue, Dog, Pocket, PoolBall } from "./GamesRoom";
import { RealTable } from "./RealTable";
import { CORNER_KINDS, CornerPieceView } from "./corner/CornerPieces";
import { Cobweb, Flap, KegPin, Slick } from "./CellarPieces";
import { useGame } from "../store";
import type { CobwebPiece, KegPinPiece } from "../holes/pubTypes";

/** A cobweb needs its index in the hole (that's how the burnt ones are remembered). */
function CobwebAt({ piece }: { piece: CobwebPiece }) {
  const hole = useGame((s) => s.hole);
  return <Cobweb piece={piece} index={hole.pieces.indexOf(piece)} />;
}
/** So does a barrel that can be bowled over. */
function KegPinAt({ piece }: { piece: KegPinPiece }) {
  const hole = useGame((s) => s.hole);
  return <KegPin piece={piece} index={hole.pieces.indexOf(piece)} />;
}
import { Chaser, Dim, Shutter, Tube } from "./gardenPieces";

/** The cat flap: a hinged flap in a frame, swinging on the physics clock (the same one the rules use). */
function CatFlap({ piece }: { piece: CatFlapPiece }) {
  const flap = useRef<THREE.Group>(null);
  const h = piece.height ?? 0.6;
  const yaw = Math.atan2(piece.along[0], piece.along[1]) - Math.PI / 2;
  useFrame(() => {
    const t = gameRefs.physTime;
    // It trembles in the draught for half a second before the gust that blows it open.
    const soon = !flapOpen(piece, t) && flapOpen(piece, t + 0.55) ? Math.sin(t * 55) * 0.07 : 0;
    if (flap.current) flap.current.rotation.x = flapAngle(piece, t) + soon;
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
      {/* The flap, hinged along its top (just under the frame, so its edge doesn't turn up into it). */}
      <group ref={flap} position={[0, h - 0.025, 0]}>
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

/**
 * The snug's other cat, sat on the floor by the skirting, watching you putt.
 * Roll the ball into her paws and she bats it up the way she's looking (the
 * piece's `out`), onto the window seat. Collision is the popper's: her chest.
 */
function CatPopper({ piece }: { piece: PopperPiece }) {
  const last = useRef(-10);
  const paw = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  // The way she bats it, turned into her own frame (+z is the way she faces).
  const c = Math.cos(-yaw);
  const sn = Math.sin(-yaw);
  const ox = piece.out[0] * c + piece.out[1] * sn;
  const oz = -piece.out[0] * sn + piece.out[1] * c;
  const swipe = Math.atan2(ox, oz);
  const head = useRef<THREE.Group>(null);
  const ready = useRef(0);
  useFrame(({ clock }, dt) => {
    const b = gameRefs.ball;
    if (b && b.isEnabled()) {
      const p = b.translation();
      if (Math.hypot(p.x - piece.at[0], p.z - piece.at[2]) < piece.radius + 0.25) last.current = gameRefs.physTime;
    }
    const k = gameRefs.physTime - last.current;
    // Paw: raised and ready, then a quick swipe across towards the seat and back.
    // Her head follows the ball; as it comes near, the paw goes up.
    const at = b && b.isEnabled() ? b.translation() : null;
    const far = at ? Math.hypot(at.x - piece.at[0], at.z - piece.at[2]) : 99;
    ready.current += ((far < 4.5 && far > piece.radius ? 1 : 0) - ready.current) * Math.min(1, dt * 7);
    if (head.current) {
      const want = at && far < 12 ? Math.atan2(at.x - piece.at[0], at.z - piece.at[2]) - yaw : swipe * 0.7;
      const turn = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(want), Math.cos(want))));
      head.current.rotation.y += (turn - head.current.rotation.y) * Math.min(1, dt * 6);
    }
    const s = k < 0.12 ? k / 0.12 : k < 0.6 ? 1 - (k - 0.12) / 0.48 : 0;
    if (paw.current) {
      paw.current.rotation.y = swipe * s;
      paw.current.rotation.x = -0.2 - ready.current * 0.75 + s * 0.6;
    }
    if (tail.current) tail.current.rotation.z = Math.sin(clock.elapsedTime * 2.6) * 0.4 + (k < 1 ? 0.6 : 0);
    if (body.current) body.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.02;
  });
  const r = piece.radius;
  const black = toon("#343038");
  const white = toon("#fffaf0");
  const pink = toon("#e88a9a");
  const eye = toon("#ffd83a");
  const S = 1.15;
  return (
    <group position={piece.at}>
      <RigidBody type="fixed" colliders={false} friction={0.1} restitution={0.9}>
        <CylinderCollider args={[0.3, r]} position={[0, 0.3, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      <group rotation={[0, yaw, 0]} scale={S}>
        <group ref={body}>
          {/* Sitting haunches and body, white bib and front legs. */}
          <mesh position={[0, 0.42, -0.45]} scale={[0.55, 0.45, 0.6]} material={black} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          <mesh position={[0, 0.85, -0.25]} rotation={[0.35, 0, 0]} scale={[0.4, 0.55, 0.38]} material={black} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          <mesh position={[0, 0.8, 0.05]} scale={[0.26, 0.38, 0.14]} material={white}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh position={[0.16, 0.3, 0.05]} material={black} castShadow>
            <cylinderGeometry args={[0.07, 0.08, 0.6, 8]} />
          </mesh>
          <mesh position={[0.16, 0.03, 0.1]} scale={[1, 0.6, 1.3]} material={white}>
            <sphereGeometry args={[0.09, 8, 6]} />
          </mesh>
        </group>
        {/* The batting paw, raised at the shoulder. */}
        <group ref={paw} position={[-0.17, 0.75, 0.0]}>
          <mesh position={[0, -0.05, 0.28]} rotation={[Math.PI / 2 - 0.3, 0, 0]} material={black} castShadow>
            <cylinderGeometry args={[0.065, 0.08, 0.6, 8]} />
          </mesh>
          <mesh position={[0, -0.15, 0.58]} scale={[1, 0.7, 1.2]} material={white}>
            <sphereGeometry args={[0.1, 8, 6]} />
          </mesh>
        </group>
        {/* Head, turned to look at the window seat: where she'll send it. */}
        <group position={[0, 1.38, -0.12]} ref={head} rotation={[0, swipe * 0.7, 0]}>
          <mesh scale={[0.32, 0.28, 0.3]} material={black} castShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
          <mesh position={[0, -0.08, 0.24]} scale={[0.14, 0.1, 0.1]} material={white}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          <mesh position={[0, -0.02, 0.33]} material={pink}>
            <sphereGeometry args={[0.035, 6, 5]} />
          </mesh>
          {[-1, 1].map((k) => (
            <group key={k}>
              <mesh position={[k * 0.15, 0.25, 0]} rotation={[0, 0, -k * 0.25]} material={black}>
                <coneGeometry args={[0.1, 0.22, 4]} />
              </mesh>
              <mesh position={[k * 0.12, 0.05, 0.25]} scale={[1, 1.2, 0.5]} material={eye}>
                <sphereGeometry args={[0.055, 8, 6]} />
              </mesh>
              <mesh position={[k * 0.12, 0.05, 0.28]} scale={[0.35, 1.1, 0.4]} material={toon("#101010")}>
                <sphereGeometry args={[0.05, 6, 5]} />
              </mesh>
            </group>
          ))}
        </group>
        {/* Tail curled round, flicking. */}
        <group ref={tail} position={[0.2, 0.12, -0.85]}>
          <mesh position={[0.25, 0, 0.1]} rotation={[0, 0, Math.PI / 2 - 0.2]} material={black} castShadow>
            <cylinderGeometry args={[0.05, 0.07, 0.6, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** A big polished horse brass bolted low on the panelling: the kicker-bumper. It wobbles when it fires. */
function Popper({ piece }: { piece: PopperPiece }) {
  if (piece.style === "cat") return <CatPopper piece={piece} />;
  return <BrassPopper piece={piece} />;
}

function BrassPopper({ piece }: { piece: PopperPiece }) {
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
    case "realtable":
      return <RealTable piece={piece} />;
    case "dog":
      return <Dog piece={piece} />;
    case "chute":
      return <BallReturn piece={piece} />;
    case "flap":
      return <Flap piece={piece} />;
    case "kegpin":
      return <KegPinAt piece={piece} />;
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
