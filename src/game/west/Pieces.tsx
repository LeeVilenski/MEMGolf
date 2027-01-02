"use client";

// The Wild West's own moving bits: a one-way flap, and what its newer posts look like.
import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { PostPiece, WestPiece } from "../holes/types";
import type { OneWayPiece } from "../holes/westTypes";
import { PALETTE, toon } from "../materials";
import { gameRefs } from "../refs";
import { WestDecor } from "./Decor";

/** A leather flap across a trail: a ball pushes through it one way, and is held by it the other. */
function Flap({ piece }: { piece: OneWayPiece }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const b = gameRefs.ball?.isValid() ? gameRefs.ball.translation() : null;
    const near = b ? Math.hypot(b.x - piece.at[0], b.z - piece.at[2]) < 0.35 && Math.abs(b.y - piece.at[1]) < 0.4 : false;
    if (g.current) g.current.rotation.x += ((near ? -1.1 : 0) - g.current.rotation.x) * Math.min(1, dt * (near ? 22 : 6));
  });
  return (
    <group position={piece.at} rotation={[0, Math.atan2(piece.dir[0], piece.dir[1]), 0]}>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (piece.width / 2 + 0.05), 0.14, 0]} material={toon(PALETTE.woodDark)} castShadow>
          <boxGeometry args={[0.06, 0.46, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 0.35, 0]} material={toon(PALETTE.woodDark)} castShadow>
        <boxGeometry args={[piece.width + 0.16, 0.05, 0.05]} />
      </mesh>
      <group ref={g} position={[0, 0.33, 0]}>
        {[-1, 0, 1].map((k) => (
          <mesh key={k} position={[(k * piece.width) / 3.1, -0.14, 0]} material={toon(k ? "#a8663a" : "#8f5430")}>
            <boxGeometry args={[piece.width / 3.3, 0.26, 0.02]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function WestPieceView({ piece }: { piece: WestPiece }) {
  switch (piece.kind) {
    case "oneway":
      return <Flap piece={piece} />;
    case "west":
      return <WestDecor piece={piece} />;
    default:
      return null; // (A lock-up is only a rule: the walls and doors round it are pieces of their own.)
  }
}

/** The look of the West's newer posts, standing on the origin. */
export function WestPostMesh({ piece }: { piece: PostPiece }) {
  const { radius: r, height: h, style } = piece;
  const seed = piece.at[0] * 3.1 + piece.at[2] * 1.7;
  if (style === "table")
    return (
      <group rotation={[0, seed, 0]}>
        <mesh position={[0, h - 0.04, 0]} material={toon("#8a5526")} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, 0.07, 20]} />
        </mesh>
        <mesh position={[0, h - 0.002, 0]} material={toon("#3f7a4f")}>
          <cylinderGeometry args={[r * 0.84, r * 0.84, 0.012, 20]} />
        </mesh>
        <mesh position={[0, h / 2, 0]} material={toon(PALETTE.woodDark)} castShadow>
          <cylinderGeometry args={[r * 0.16, r * 0.45, h - 0.08, 8]} />
        </mesh>
        {/* a hand of cards, and two glasses */}
        {[-1, 0, 1].map((k) => (
          <mesh key={k} position={[r * 0.35 + k * 0.05, h + 0.008 + k * 0.001, r * 0.2]} rotation={[-Math.PI / 2, 0, k * 0.3]} material={toon("#fbf4e2")}>
            <planeGeometry args={[0.08, 0.12]} />
          </mesh>
        ))}
        {[[-0.4, 0.3], [0.1, -0.5]].map(([x, z], i) => (
          <mesh key={i} position={[x * r, h + 0.05, z * r]} material={toon("#d08a2c")} castShadow>
            <cylinderGeometry args={[0.035, 0.028, 0.09, 8]} />
          </mesh>
        ))}
      </group>
    );
  if (style === "tyre")
    return (
      <group>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[(i % 2) * 0.012, (h / 3) * (i + 0.5), 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#2d2a2a" : "#3a3636")} castShadow>
            <torusGeometry args={[r * 0.72, h / 5.5, 8, 18]} />
          </mesh>
        ))}
      </group>
    );
  if (style === "hay")
    return (
      <group>
        <mesh position={[0, h / 2, 0]} material={toon("#d9b04a")} castShadow>
          <cylinderGeometry args={[r, r, h, 14]} />
        </mesh>
        {[0.28, 0.72].map((k) => (
          <mesh key={k} position={[0, h * k, 0]} material={toon("#a37a2a")}>
            <cylinderGeometry args={[r * 1.015, r * 1.015, 0.025, 14]} />
          </mesh>
        ))}
      </group>
    );
  if (style === "barrelcactus")
    return (
      <group rotation={[0, seed, 0]}>
        <mesh position={[0, h * 0.45, 0]} scale={[1, (h * 0.55) / r, 1]} material={toon("#4f8b45")} castShadow>
          <sphereGeometry args={[r, 10, 8]} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, h * 0.45, 0]} rotation={[0, (i / 10) * Math.PI, 0]} scale={[1, (h * 0.55) / r, 1]} material={toon("#d8d48a")}>
            <torusGeometry args={[r * 1.0, 0.012, 4, 20]} />
          </mesh>
        ))}
        <mesh position={[0, h, 0]} material={toon("#ff7fb0")}>
          <octahedronGeometry args={[0.09, 0]} />
        </mesh>
      </group>
    );
  if (style === "pricklypear")
    // Flat round pads growing off one another, each with a red fruit on top.
    return (
      <group rotation={[0, seed, 0]}>
        {[
          [0, 0.3, 0, 1],
          [-0.55, 0.72, 0.1, 0.72],
          [0.5, 0.78, -0.12, 0.78],
          [0.05, 1.12, 0.06, 0.6],
        ].map(([x, y, z, k], i) => (
          <group key={i} position={[x * r, y * h * 0.85, z]} rotation={[0, i * 0.7, -x * 0.6]}>
            <mesh scale={[k, k * 1.25, 0.32]} material={toon(i % 2 ? "#6aa84f" : "#5a9a48")} castShadow>
              <sphereGeometry args={[r * 0.85, 10, 8]} />
            </mesh>
            {i > 0 && (
              <mesh position={[0, r * k * 1.12, 0]} material={toon("#c8323f")}>
                <sphereGeometry args={[0.045, 6, 5]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    );
  return null;
}

/** Somebody's drink on the move. */
export function WhiskeyMesh({ w, h }: { w: number; h: number }) {
  return (
    <group position={[0, -h / 2, 0]}>
      <mesh position={[0, h * 0.42, 0]}>
        <cylinderGeometry args={[w * 0.42, w * 0.36, h * 0.6, 12]} />
        <meshBasicMaterial color="#d9822b" />
      </mesh>
      <mesh position={[0, h * 0.5, 0]}>
        <cylinderGeometry args={[w * 0.55, w * 0.45, h, 12, 1, true]} />
        <meshBasicMaterial color="#eaf6ff" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}
