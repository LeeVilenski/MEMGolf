"use client";

// What's stood across the corners of the house, to play the ball off: a low
// three-cornered block with a brass rail along its front, topped with whatever
// belongs in that room. (Where they go, and what's solid, is in holes/haunted/bank.ts.)
import { useMemo } from "react";
import * as THREE from "three";
import type { CornerLook } from "../holes/hauntedTypes";
import type { Vec3 } from "../holes/types";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { Flame, Halo, shining } from "./Glow";
import { Bone, Skull } from "./Skeleton";
import { blockTexture, ebonyTexture, graveyardTexture, labTexture, playroomTexture, slateTexture, tiled } from "./textures";

const BRASS = "#d9a441";
const BRASS_DARK = "#9a6a26";

function Bit({ at, size, c, rot = [0, 0, 0] }: { at: Vec3; size: Vec3; c: string | THREE.Material; rot?: Vec3 }) {
  return (
    <mesh position={at} rotation={rot} material={typeof c === "string" ? toon(c) : c} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}
function Tube({ at, r, r2 = r, h, c, rot = [0, 0, 0], n = 10 }: { at: Vec3; r: number; r2?: number; h: number; c: string; rot?: Vec3; n?: number }) {
  return (
    <mesh position={at} rotation={rot} material={toon(c)} castShadow receiveShadow>
      <cylinderGeometry args={[r, r2, h, n]} />
    </mesh>
  );
}
function Ball({ at, r, c, scale = [1, 1, 1] }: { at: Vec3; r: number; c: string; scale?: Vec3 }) {
  return (
    <mesh position={at} scale={scale} material={toon(c)} castShadow>
      <sphereGeometry args={[r, 12, 9]} />
    </mesh>
  );
}

/** Its front and its top, and how high it stands. */
const BODY: Record<CornerLook, { side: () => THREE.Material; top: string; h: number }> = {
  bed: { side: () => toonMap(tiled(graveyardTexture(), 0.5, 0.5)), top: "#3b2c33", h: 0.62 },
  urn: { side: () => toonMap(tiled(ebonyTexture(), 0.6, 1)), top: "#5a3448", h: 0.72 },
  toys: { side: () => toonMap(tiled(playroomTexture(), 0.3, 0.3)), top: "#e9d9b4", h: 0.66 },
  bones: { side: () => toonMap(tiled(graveyardTexture(), 0.5, 0.5)), top: "#6f7f86", h: 0.72 },
  rock: { side: () => toonMap(tiled(graveyardTexture(), 0.5, 0.5)), top: "#5d8194", h: 0.7 },
  lab: { side: () => toonMap(tiled(labTexture(), 0.4, 0.4)), top: "#5b4636", h: 0.78 },
  trunk: { side: () => toon("#4c3a63"), top: "#5d4a76", h: 0.66 },
  candles: { side: () => toonMap(tiled(graveyardTexture(), 0.5, 0.5)), top: "#8a6f74", h: 0.68 },
  roof: { side: () => toonMap(tiled(slateTexture(), 0.4, 0.4)), top: "#7d6f8e", h: 0.6 },
};

/** What's on it: `d` is from the middle to the walls behind; it faces +z. */
function Dressing({ look, s }: { look: CornerLook; s: number }) {
  if (look === "urn")
    return (
      <>
        <Tube at={[0, 0.06, 0]} r={0.26} r2={0.32} h={0.12} c={BRASS_DARK} />
        <mesh position={[0, 0.12, 0]} material={toon(BRASS)} castShadow>
          <latheGeometry args={[[[0.1, 0], [0.12, 0.08], [0.34, 0.34], [0.36, 0.5], [0.26, 0.66], [0.33, 0.74]].map(([x, y]) => new THREE.Vector2(x, y)), 14]} />
        </mesh>
        {/* A fern nobody has watered since the funeral. */}
        {Array.from({ length: 11 }, (_, i) => {
          const a = i * 2.4;
          const l = 0.62 + (i % 3) * 0.14;
          return (
            <mesh key={i} position={[Math.sin(a) * l * 0.42, 1.06 + (i % 4) * 0.07, Math.cos(a) * l * 0.42]} rotation={[0.95, a, 0, "YXZ"]} scale={[1, 1, 0.3]} material={toon(i % 2 ? "#3f6b4a" : "#5a7f4c")} castShadow>
              <coneGeometry args={[0.11, l, 5]} />
            </mesh>
          );
        })}
      </>
    );
  if (look === "bed")
    return (
      <>
        {[[-0.34, 0.1, 0.3], [0.3, 0.02, 0.23], [0.04, 0.34, 0.17]].map(([x, z, r], i) => (
          <group key={i} position={[x * s * 0.5, r * 0.7, z * s * 0.4 - 0.1]}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} rotation={[0, (k * Math.PI) / 3, 0]} scale={[1, 0.82, 0.62]} material={toon("#d9702a")} castShadow>
                <sphereGeometry args={[r, 10, 8]} />
              </mesh>
            ))}
            <Tube at={[0, r * 0.95, 0]} r={0.03} r2={0.05} h={0.16} c="#4f6237" rot={[0, 0, 0.3]} n={5} />
          </group>
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <Ball key={i} at={[(((i * 0.37) % 1) - 0.5) * s * 0.7, 0.06, -0.2 - ((i * 0.61) % 1) * s * 0.12]} r={0.16 + (i % 3) * 0.05} c={i % 2 ? "#3c5a3e" : "#4c6f45"} scale={[1, 0.7, 1]} />
        ))}
      </>
    );
  if (look === "toys") {
    const block = toonMap(blockTexture());
    return (
      <>
        {[[-0.5, 0.21, 0, 0.3], [-0.02, 0.21, 0.05, -0.25], [-0.27, 0.62, 0.02, 0.7]].map(([x, y, z, a], i) => (
          <Bit key={i} at={[x, y, z]} size={[0.4, 0.4, 0.4]} rot={[0, a, 0]} c={block} />
        ))}
        {/* A bear, who has seen it all. */}
        <group position={[0.55, 0, 0]} rotation={[0, -0.25, 0]}>
          <Ball at={[0, 0.27, 0]} r={0.27} c="#a8763f" scale={[1, 1.05, 0.9]} />
          <Ball at={[0, 0.66, 0.03]} r={0.21} c="#b98549" />
          <Ball at={[0, 0.62, 0.21]} r={0.09} c="#dcb67e" />
          <Ball at={[0, 0.65, 0.295]} r={0.03} c="#2a1a1c" />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Ball at={[k * 0.16, 0.84, 0]} r={0.075} c="#a8763f" />
              <Ball at={[k * 0.08, 0.72, 0.2]} r={0.028} c="#1c1218" />
              <Ball at={[k * 0.27, 0.34, 0.1]} r={0.1} c="#b98549" scale={[0.8, 1.5, 0.8]} />
              <Ball at={[k * 0.17, 0.09, 0.24]} r={0.11} c="#b98549" scale={[0.9, 0.9, 1.5]} />
            </group>
          ))}
        </group>
      </>
    );
  }
  if (look === "bones")
    return (
      <>
        {[[-0.42, 0.23, 0, 0.2], [0.18, 0.23, 0.05, -0.15], [-0.12, 0.64, 0, 0.05]].map(([x, y, z, a], i) => (
          <group key={i} position={[x, y, z]} rotation={[0, a, 0]} scale={0.86}>
            <Skull />
          </group>
        ))}
        <Bone a={[0.45, 0.06, 0.1]} b={[0.95, 0.06, -0.12]} />
        <Bone a={[0.5, 0.13, -0.14]} b={[0.9, 0.13, 0.16]} />
        {[[-0.85, 0.24], [-0.72, 0.15], [0.68, 0.3]].map(([x, h], i) => (
          <Tube key={i} at={[x, h / 2, -0.12]} r={0.07} r2={0.085} h={h} c="#efe7d2" n={8} />
        ))}
      </>
    );
  if (look === "rock")
    return (
      <>
        {[[-0.7, 0.5, 0.42, 0.1], [0.05, 1.15, 0.5, 0.6], [0.65, 0.75, 0.38, 1.1], [-0.3, 0.8, 0.34, 1.7]].map(([x, h, r, a], i) => (
          <mesh key={i} position={[x, h / 2 - 0.08, i % 2 ? -0.15 : 0.1]} rotation={[0, a, 0]} material={toon(i % 2 ? "#3f667d" : "#4e7b93")} castShadow receiveShadow>
            <coneGeometry args={[r, h, 6]} />
          </mesh>
        ))}
      </>
    );
  if (look === "lab")
    return (
      <>
        <Tube at={[-0.55, 0.17, 0]} r={0.05} r2={0.26} h={0.34} c="#7fe6c0" />
        <Tube at={[-0.55, 0.4, 0]} r={0.05} h={0.2} c="#cfeee6" />
        <mesh position={[0, 0.24, 0.05]} material={shining("#b6ff7a")}>
          <sphereGeometry args={[0.21, 12, 10]} />
        </mesh>
        <Tube at={[0, 0.52, 0.05]} r={0.06} h={0.24} c="#cfeee6" />
        <Tube at={[0, 0.03, 0.05]} r={0.16} h={0.06} c={BRASS} />
        {[0.38, 0.52, 0.66, 0.8].map((x, i) => (
          <Tube key={x} at={[x, 0.2, 0]} r={0.045} h={0.36} c={["#e06a8c", "#6ab0e0", "#e0c46a", "#9a7ae0"][i]} n={7} />
        ))}
        <Bit at={[0.59, 0.14, 0]} size={[0.6, 0.05, 0.16]} c="#7a5638" />
        <Bit at={[0.59, 0.02, 0]} size={[0.6, 0.05, 0.2]} c="#7a5638" />
      </>
    );
  if (look === "trunk")
    return (
      <>
        <Bit at={[-0.2, 0.24, 0]} size={[1.1, 0.48, 0.62]} c="#7a4a3a" />
        <mesh position={[-0.2, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#8a5744")} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 1.1, 12, 1, false, 0, Math.PI]} />
        </mesh>
        {[-0.55, 0.15].map((x) => (
          <Bit key={x} at={[x, 0.26, 0.005]} size={[0.08, 0.5, 0.65]} c={BRASS_DARK} />
        ))}
        <Bit at={[-0.2, 0.42, 0.33]} size={[0.14, 0.18, 0.04]} c={BRASS} />
        <Tube at={[0.75, 0.16, 0]} r={0.27} h={0.32} c="#b48ac0" n={16} />
        <Tube at={[0.75, 0.35, 0]} r={0.29} h={0.08} c="#d8b0d8" n={16} />
      </>
    );
  if (look === "candles")
    return (
      <>
        {[[-0.6, 0.5], [-0.32, 0.3], [0, 0.72], [0.3, 0.42], [0.58, 0.24]].map(([x, h], i) => (
          <Tube key={i} at={[x, h / 2, i % 2 ? 0.1 : -0.05]} r={0.085} r2={0.1} h={h} c="#efe7d2" n={9} />
        ))}
        <Tube at={[0, 0.02, 0]} r={0.75} h={0.05} c={BRASS_DARK} n={18} />
      </>
    );
  // The roof: a cluster of chimney pots.
  return (
    <>
      <Bit at={[0, 0.2, 0]} size={[1.2, 0.4, 0.7]} c={toonMap(tiled(graveyardTexture(), 0.5, 0.3))} />
      {[-0.35, 0.02, 0.38].map((x, i) => (
        <group key={x} position={[x, 0.4, 0]}>
          <Tube at={[0, 0.26 + i * 0.05, 0]} r={0.13} r2={0.17} h={0.52 + i * 0.1} c="#c4704f" />
          <Tube at={[0, 0.53 + i * 0.1, 0]} r={0.17} h={0.07} c="#d98a63" />
          <Tube at={[0, 0.57 + i * 0.1, 0]} r={0.1} h={0.02} c="#2a1c26" />
        </group>
      ))}
    </>
  );
}

/** (The corner's at the origin; its walls run off along -x and -z.) */
export function Corner({ size, look }: { size: number; look: CornerLook }) {
  const b = BODY[look];
  const [prism, slab] = useMemo(() => {
    const tri = (o: number) => new THREE.Shape([[0.1, -0.1], [-size - 0.1 - o, -0.1], [0.1, size + 0.1 + o]].map(([x, z]) => new THREE.Vector2(x, z)));
    return ([[0, b.h], [0.07, 0.07]] as const).map(([o, depth]) => {
      const g = new THREE.ExtrudeGeometry(tri(o), { depth, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return g;
    });
  }, [size, b.h]);
  const long = size * Math.SQRT2;
  const m = size * 0.27;
  const s = Math.min(1.25, size / 2.7);
  const scenery = { noCam: true, noFade: true };
  return (
    <group userData={scenery}>
      <Static>
        <mesh geometry={prism} material={b.side()} castShadow receiveShadow />
        <mesh geometry={slab} position={[0, b.h, 0]} material={toon(b.top)} castShadow receiveShadow />
        {/* The rail: this is what you're aiming at. */}
        <group position={[-size / 2, 0, -size / 2]} rotation={[0, (-Math.PI * 3) / 4, 0]}>
          <mesh position={[0, 0.15, 0.11]} rotation={[0, 0, Math.PI / 2]} material={toon(BRASS)} castShadow>
            <cylinderGeometry args={[0.05, 0.05, long - 0.35, 8]} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * (long / 2 - 0.2), 0.15, 0.11]} material={toon(BRASS)}>
              <sphereGeometry args={[0.085, 10, 8]} />
            </mesh>
          ))}
        </group>
        <group position={[-m, b.h + 0.07, -m]} rotation={[0, (-Math.PI * 3) / 4, 0]} scale={s}>
          <Dressing look={look} s={size} />
        </group>
      </Static>
      {(look === "candles" || look === "bones") && (
        <group position={[-m, b.h + 0.07, -m]} rotation={[0, (-Math.PI * 3) / 4, 0]} scale={s}>
          {(look === "candles" ? [[-0.6, 0.6, -0.05], [0, 0.82, -0.05], [0.3, 0.52, 0.1]] : [[-0.85, 0.33, -0.12], [0.68, 0.39, -0.12]]).map((p, i) => (
            <Flame key={i} at={p as Vec3} size={0.14} />
          ))}
          <Halo at={[0, 0.7, 0.1]} size={2.6} strength={0.35} />
        </group>
      )}
    </group>
  );
}
