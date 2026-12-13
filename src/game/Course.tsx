"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  BallCollider,
  CuboidCollider,
  CylinderCollider,
  RigidBody,
  TrimeshCollider,
  useBeforePhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import type {
  DecorPiece,
  FloorPiece,
  CurrentPiece,
  HoleDef,
  MoverPiece,
  PostPiece,
  SpinnerPiece,
  StripPiece,
  TunnelPiece,
  WallPiece,
} from "./holes/types";
import { RoundedBox } from "@react-three/drei";
import { PALETTE, SANDSTONE, toon, toonMap } from "./materials";
import { bandTexture, boardsTexture, checkerTexture, repeated, signTexture, waterTexture } from "./textures";
import RideCart from "./RideCart";
import { CUP_DEPTH, CUP_RADIUS, DESERT_Y, PHYSICS_STEP } from "./constants";
import { gameRefs } from "./refs";
import { useGame } from "./store";

const FLOOR_THICKNESS = 0.5;
const FELT = { friction: 0.8, restitution: 0.05 };
const BUMPER = { friction: 0.1, restitution: 0.78 };

/** Box material: felt (or plank) on top, wood on the sides. */
function topSideMaterials(top: string, side: string) {
  const t = toon(top);
  const s = toon(side);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  return [s, s, t, s, s, s];
}

function useSandstone() {
  return useMemo(() => toonMap(bandTexture(SANDSTONE)), []);
}

function containsCup(piece: FloorPiece, cup: [number, number, number]) {
  const [cx, cy, cz] = piece.center;
  const [w, d] = piece.size;
  return (
    Math.abs(cup[1] - cy) < 0.01 &&
    Math.abs(cup[0] - cx) < w / 2 - CUP_RADIUS - 0.05 &&
    Math.abs(cup[2] - cz) < d / 2 - CUP_RADIUS - 0.05
  );
}

/** Rapier TriMeshFlags.FIX_INTERNAL_EDGES: no bumps where triangles meet. */
const FIX_INTERNAL_EDGES = 144;

function meshArrays(g: THREE.BufferGeometry) {
  const geo = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]);
  return {
    vertices: Float32Array.from(geo.attributes.position.array as ArrayLike<number>),
    indices: Uint32Array.from(geo.index!.array as ArrayLike<number>),
  };
}

/**
 * A green with a real hole cut into it. The surface is a triangle mesh with a
 * circular opening, and the cup has physical walls and a floor, so the ball
 * genuinely drops in — or rattles round and hops out if it's going too fast.
 */
function CupFloor({ piece, cup }: { piece: FloorPiece; cup: [number, number, number] }) {
  const [cx, cy, cz] = piece.center;
  const [w, d] = piece.size;
  const side = useSandstone();
  // Hole centre relative to the floor centre (shape space: y = -z).
  const hx = cup[0] - cx;
  const hz = cup[2] - cz;

  const { geom, top, wall } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, -d / 2);
    shape.lineTo(w / 2, -d / 2);
    shape.lineTo(w / 2, d / 2);
    shape.lineTo(-w / 2, d / 2);
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(hx, -hz, CUP_RADIUS, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    // Visual slab with the hole punched through.
    const geom = new THREE.ExtrudeGeometry(shape, { depth: FLOOR_THICKNESS, bevelEnabled: false, curveSegments: 48 });
    geom.rotateX(-Math.PI / 2);
    geom.translate(0, -FLOOR_THICKNESS, 0);

    // Collision: the top surface (with the opening) and the cup's wall.
    const flat = new THREE.ShapeGeometry(shape, 48);
    flat.rotateX(-Math.PI / 2);
    const top = meshArrays(flat);
    const cyl = new THREE.CylinderGeometry(CUP_RADIUS, CUP_RADIUS, CUP_DEPTH, 48, 1, true);
    cyl.translate(hx, -CUP_DEPTH / 2, hz);
    const wall = meshArrays(cyl);
    return { geom, top, wall };
  }, [w, d, hx, hz]);

  const mats = useMemo(() => {
    // Extrude UVs are in world units: 1 repeat per unit for felt, per 2 units for boards.
    const map =
      piece.surface === "boards"
        ? repeated(boardsTexture(), 0.5, 0.5)
        : repeated(checkerTexture(piece.color ?? PALETTE.felt, PALETTE.feltAlt), 1, 1);
    const top = new THREE.MeshToonMaterial({ map, gradientMap: (side as THREE.MeshToonMaterial).gradientMap });
    return [top, side];
  }, [piece.color, piece.surface, side]);

  const liner = useMemo(
    () => new THREE.MeshToonMaterial({ color: "#e8e6dc", side: THREE.DoubleSide, gradientMap: (side as THREE.MeshToonMaterial).gradientMap }),
    [side],
  );

  return (
    <RigidBody type="fixed" colliders={false} position={[cx, cy, cz]} {...FELT}>
      <TrimeshCollider args={[top.vertices, top.indices, FIX_INTERNAL_EDGES] as unknown as [Float32Array, Uint32Array]} />
      <TrimeshCollider args={[wall.vertices, wall.indices] as [Float32Array, Uint32Array]} restitution={0.25} friction={0.4} />
      <CylinderCollider args={[0.05, CUP_RADIUS]} position={[hx, -CUP_DEPTH - 0.05, hz]} restitution={0.05} />
      <mesh geometry={geom} material={mats} receiveShadow castShadow />
      {/* Cup liner + bottom */}
      <mesh position={[hx, -CUP_DEPTH / 2 - 0.002, hz]} material={liner} receiveShadow>
        <cylinderGeometry args={[CUP_RADIUS - 0.004, CUP_RADIUS - 0.004, CUP_DEPTH, 48, 1, true]} />
      </mesh>
      <mesh position={[hx, -CUP_DEPTH + 0.002, hz]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#3a3a3a")} receiveShadow>
        <circleGeometry args={[CUP_RADIUS, 48]} />
      </mesh>
    </RigidBody>
  );
}

function Floor({ piece, cup }: { piece: FloorPiece; cup: [number, number, number] }) {
  if (containsCup(piece, cup)) return <CupFloor piece={piece} cup={cup} />;
  return <PlainFloor piece={piece} />;
}

function PlainFloor({ piece }: { piece: FloorPiece }) {
  const [cx, cy, cz] = piece.center;
  const [w, d] = piece.size;
  const side = useSandstone();
  const surface = piece.surface ?? "felt";
  const mats = useMemo(() => {
    const gradientMap = (side as THREE.MeshToonMaterial).gradientMap;
    let top: THREE.Material;
    if (surface === "boards") {
      top = new THREE.MeshToonMaterial({ map: repeated(boardsTexture(), w / 2, d / 2), gradientMap });
    } else if (surface === "water") {
      top = new THREE.MeshToonMaterial({ color: "#2f86c4", gradientMap });
    } else {
      // One chequer square = 0.5 units, like a real carpet course.
      top = new THREE.MeshToonMaterial({
        map: repeated(checkerTexture(piece.color ?? PALETTE.felt, PALETTE.feltAlt), w / 1, d / 1),
        gradientMap,
      });
    }
    return [side, side, top, side, side, side];
  }, [w, d, piece.color, side, surface]);
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[cx, cy - FLOOR_THICKNESS / 2, cz]}
      {...FELT}
      friction={surface === "water" ? 0.3 : FELT.friction}
    >
      <CuboidCollider args={[w / 2, FLOOR_THICKNESS / 2, d / 2]} />
      <mesh material={mats} receiveShadow castShadow>
        <boxGeometry args={[w, FLOOR_THICKNESS, d]} />
      </mesh>
    </RigidBody>
  );
}

function Strip({ piece }: { piece: StripPiece }) {
  const { position, quaternion, length } = useMemo(() => {
    const from = new THREE.Vector3(...piece.from);
    const to = new THREE.Vector3(...piece.to);
    const dir = to.clone().sub(from);
    const length = dir.length();
    dir.normalize();
    // Yaw then pitch (never roll), so the strip's top always faces up.
    const yaw = Math.atan2(dir.x, dir.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, "YXZ"));
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const thickness = 0.2;
    const position = from.clone().add(to).multiplyScalar(0.5).addScaledVector(up, -thickness / 2);
    return { position, quaternion: q, length };
  }, [piece.from, piece.to]);

  const top = piece.style === "plank" ? PALETTE.plank : piece.style === "rail" ? PALETTE.rail : PALETTE.felt;
  const mats = useMemo(() => topSideMaterials(top, PALETTE.woodDark), [top]);

  // Wooden supports down to the desert floor, purely visual.
  const supports = useMemo(() => {
    if (piece.style !== "plank") return [];
    const out: THREE.Vector3[] = [];
    const n = Math.max(2, Math.floor(length / 2.2));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      out.push(new THREE.Vector3(...piece.from).lerp(new THREE.Vector3(...piece.to), t));
    }
    return out;
  }, [piece.style, piece.from, piece.to, length]);

  return (
    <>
      <RigidBody type="fixed" colliders={false} position={position} quaternion={quaternion} {...FELT}>
        <CuboidCollider args={[piece.width / 2, 0.1, length / 2]} />
        <mesh material={mats} receiveShadow castShadow>
          <boxGeometry args={[piece.width, 0.2, length]} />
        </mesh>
        {piece.style === "plank" &&
          Array.from({ length: Math.floor(length / 0.6) }, (_, i) => (
            <mesh key={i} position={[0, 0.101, -length / 2 + 0.3 + i * 0.6]} material={toon(PALETTE.woodDark)}>
              <boxGeometry args={[piece.width, 0.002, 0.04]} />
            </mesh>
          ))}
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

function Wall({ piece, haunted = false }: { piece: WallPiece; haunted?: boolean }) {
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
  const sandstone = useSandstone();
  const mat = haunted ? toon("#777486") : sandstone;
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[(x1 + x2) / 2, (y1 + y2) / 2 + height / 2, (z1 + z2) / 2]}
      quaternion={quaternion}
      {...BUMPER}
    >
      <CuboidCollider args={[thickness / 2, height / 2, len / 2]} />
      {/* Rounded sandstone bumper; it sits a touch lower so the top bulges like a kerb. */}
      <RoundedBox
        args={[thickness, height + 0.12, len]}
        radius={Math.min(thickness, height) * 0.48}
        smoothness={3}
        position={[0, -0.06, 0]}
        material={mat}
        castShadow
        receiveShadow
      />
    </RigidBody>
  );
}

/** Minecart (or tumbleweed) rolling back and forth. */
function Mover({ piece, haunted = false }: { piece: MoverPiece; haunted?: boolean }) {
  const body = useRef<RapierRigidBody>(null);
  const weed = useRef<THREE.Group>(null);
  const isWeed = piece.style === "tumbleweed";
  const [w, h, d] = piece.size ?? (isWeed ? [0.9, 0.9, 0.9] : [1.1, 0.55, 0.8]);
  const from = useMemo(() => new THREE.Vector3(...piece.from), [piece.from]);
  const to = useMemo(() => new THREE.Vector3(...piece.to), [piece.to]);
  const yaw = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2;
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const last = useRef(new THREE.Vector3().copy(from));
  const rollAxis = useMemo(() => {
    const dir = to.clone().sub(from).normalize();
    return new THREE.Vector3(dir.z, 0, -dir.x); // up × dir
  }, [from, to]);
  const time = useRef(0);
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current += PHYSICS_STEP;
    const t = ((time.current / piece.period + (piece.phase ?? 0)) % 1 + 1) % 1;
    const s = 0.5 - 0.5 * Math.cos(t * Math.PI * 2); // ease back and forth
    tmp.copy(from).lerp(to, s);
    tmp.y += h / 2 + (isWeed ? 0.02 : 0.06);
    body.current.setNextKinematicTranslation(tmp);
    if (weed.current) {
      // Roll the tumbleweed by the distance travelled.
      const moved = tmp.clone().sub(last.current);
      const sign = Math.sign(moved.dot(to.clone().sub(from)));
      weed.current.rotateOnWorldAxis(rollAxis, (sign * moved.length()) / (w / 2));
      last.current.copy(tmp);
    }
  });
  const track = useMemo(() => {
    const len = from.distanceTo(to) + w + 0.6;
    const mid = from.clone().add(to).multiplyScalar(0.5);
    return { len, mid };
  }, [from, to, w]);

  if (isWeed) {
    return (
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[piece.from[0], piece.from[1] + h / 2 + 0.02, piece.from[2]]}
        {...BUMPER}
      >
        <BallCollider args={[w / 2]} />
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
      </RigidBody>
    );
  }

  return (
    <>
      {/* Rails */}
      <group position={[track.mid.x, track.mid.y + 0.012, track.mid.z]} rotation={[0, yaw - Math.PI / 2, 0]}>
        {[-d * 0.32, d * 0.32].map((o) => (
          <mesh key={o} position={[o, 0, 0]} material={toon(haunted ? "#777487" : PALETTE.rail)}>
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
        <CuboidCollider args={[w / 2, h / 2, d / 2]} />
        <mesh material={toon(haunted ? "#55424f" : "#7d4a24")} castShadow>
          <boxGeometry args={[w, h, d]} />
        </mesh>
        <mesh position={[0, h / 2 + 0.01, 0]} material={toon(haunted ? "#8c7480" : "#3b3b40")}>
          <boxGeometry args={[w * 0.86, 0.04, d * 0.8]} />
        </mesh>
        {/* Gold nuggets peeking out */}
        {(haunted ? [-0.2, 0.2] : [-0.2, 0.05, 0.25]).map((x, i) => (
          <mesh key={i} position={[x * w, h / 2 + 0.06, (i - 1) * 0.12]} material={toon(haunted ? "#c6b27b" : "#f2c230")}>
            {haunted ? <boxGeometry args={[0.12, 0.08, 0.08]} /> : <icosahedronGeometry args={[0.1, 0]} />}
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

function Tunnel({ piece }: { piece: TunnelPiece }) {
  return (
    <>
      <MineFrame at={piece.entrance} dir={piece.entranceDir} />
      <MineFrame at={piece.exit} dir={piece.exitDir} isExit />
    </>
  );
}

function CactusMesh({ radius, height }: { radius: number; height: number }) {
  const m = toon(PALETTE.cactus);
  return (
    <group>
      <mesh position={[0, height / 2, 0]} material={m} castShadow>
        <cylinderGeometry args={[radius, radius, height, 8]} />
      </mesh>
      <mesh position={[0, height, 0]} material={m} castShadow>
        <sphereGeometry args={[radius, 8, 6]} />
      </mesh>
      <mesh position={[radius * 1.6, height * 0.62, 0]} material={m} castShadow>
        <cylinderGeometry args={[radius * 0.55, radius * 0.55, height * 0.38, 8]} />
      </mesh>
      <mesh position={[radius * 1.05, height * 0.45, 0]} rotation={[0, 0, Math.PI / 2]} material={m}>
        <cylinderGeometry args={[radius * 0.5, radius * 0.5, radius * 1.2, 8]} />
      </mesh>
      <mesh position={[-radius * 1.5, height * 0.48, 0]} material={m} castShadow>
        <cylinderGeometry args={[radius * 0.5, radius * 0.5, height * 0.3, 8]} />
      </mesh>
      <mesh position={[-radius * 1.0, height * 0.35, 0]} rotation={[0, 0, Math.PI / 2]} material={m}>
        <cylinderGeometry args={[radius * 0.45, radius * 0.45, radius * 1.1, 8]} />
      </mesh>
    </group>
  );
}

function Post({ piece }: { piece: PostPiece }) {
  const [x, y, z] = piece.at;
  const { radius, height } = piece;
  const flash = useRef(0);
  const cap = useRef<THREE.Mesh>(null);
  const isBumper = piece.style === "bumper";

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
      restitution={isBumper ? 1 : BUMPER.restitution}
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
      <CylinderCollider args={[height / 2, radius]} position={[0, height / 2, 0]} />
      {piece.style === "cactus" ? (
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
      ) : piece.style === "rock" ? (
        <mesh position={[0, height * 0.4, 0]} scale={[1, height / (radius * 2), 1]} material={toon("#8d7966")} castShadow>
          <dodecahedronGeometry args={[radius * 1.05, 0]} />
        </mesh>
      ) : (
        <group>
          <mesh position={[0, height / 2, 0]} material={toon(PALETTE.barrel)} castShadow>
            <cylinderGeometry args={[radius, radius * 1.05, height, 12]} />
          </mesh>
          {[0.2, 0.8].map((f) => (
            <mesh key={f} position={[0, height * f, 0]} material={toon(PALETTE.rail)}>
              <cylinderGeometry args={[radius * 1.06, radius * 1.06, 0.05, 12]} />
            </mesh>
          ))}
        </group>
      )}
    </RigidBody>
  );
}

/** Scrolling foam on a stretch of flowing water (the push itself is in Ball). */
function Current({ piece }: { piece: CurrentPiece }) {
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const w = Math.abs(x2 - x1);
  const d = Math.abs(z2 - z1);
  const mat = useMemo(() => {
    const map = repeated(waterTexture(), w / 2, d / 2);
    return new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.85, depthWrite: false });
  }, [w, d, piece.dir]);
  useFrame((_, dt) => {
    const m = mat.map;
    if (m) {
      // Plane U runs along +x, V along -z.
      m.offset.x -= dt * piece.dir[0] * piece.speed * 0.25;
      m.offset.y += dt * piece.dir[1] * piece.speed * 0.25;
    }
  });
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

  const time = useRef(0);
  useBeforePhysicsStep(() => {
    if (!body.current) return;
    time.current += PHYSICS_STEP;
    e.set(0, time.current * piece.speed, 0);
    q.setFromEuler(e);
    body.current.setNextKinematicRotation(q);
  });

  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.at} {...BUMPER}>
      <CylinderCollider args={[0.4, 0.22]} position={[0, 0.4, 0]} />
      <mesh position={[0, 0.4, 0]} material={toon(PALETTE.woodDark)} castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.8, 10]} />
      </mesh>
      {Array.from({ length: piece.arms }, (_, i) => {
        const a = (i / piece.arms) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <CuboidCollider args={[0.09, armH / 2, armLen / 2]} position={[0, armH / 2 + 0.04, armLen / 2]} />
            <mesh position={[0, armH / 2 + 0.04, armLen / 2]} material={toon(PALETTE.wood)} castShadow>
              <boxGeometry args={[0.18, armH, armLen]} />
            </mesh>
          </group>
        );
      })}
      {/* Wagon-wheel rim, decorative, above the ball so it doesn't block. */}
      <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PALETTE.woodDark)}>
        <torusGeometry args={[armLen * 0.55, 0.05, 6, 24]} />
      </mesh>
    </RigidBody>
  );
}

function Decor({ piece }: { piece: DecorPiece }) {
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
  if (piece.item === "water") {
    const [w, d] = piece.size ?? [6, 6];
    return (
      <group position={piece.at} rotation={[0, rot, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={toon("#f0d7a4")} receiveShadow>
          <planeGeometry args={[w + 1.6, d + 1.6]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} material={toon(PALETTE.water)}>
          <planeGeometry args={[w, d]} />
        </mesh>
      </group>
    );
  }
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
      <mesh position={piece.at} scale={[s, s * 0.22, s * 0.8]} rotation={[0, rot, 0]} material={toon("#d9a96a")}>
        <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    );
  }
  if (piece.item === "cactus") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <CactusMesh radius={0.3} height={1.8} />
      </group>
    );
  }
  if (piece.item === "tombstone") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh position={[0, 0.72, 0]} material={toon("#777783")} castShadow receiveShadow>
          <RoundedBox args={[0.9, 1.45, 0.22]} radius={0.16} smoothness={3} />
        </mesh>
        <mesh position={[0, 0.73, 0.116]} material={toon("#aaa6a0")}>
          <boxGeometry args={[0.045, 0.72, 0.012]} />
        </mesh>
        <mesh position={[0, 0.73, 0.124]} material={toon("#aaa6a0")}>
          <boxGeometry args={[0.34, 0.045, 0.012]} />
        </mesh>
        <mesh position={[0, 0.12, 0]} material={toon("#4d4b55")}>
          <boxGeometry args={[1.12, 0.18, 0.42]} />
        </mesh>
      </group>
    );
  }
  if (piece.item === "ghost") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh position={[0, 1.15, 0]} material={new THREE.MeshToonMaterial({ color: "#dce8f2", transparent: true, opacity: 0.72 })} castShadow>
          <sphereGeometry args={[0.62, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.72, 0]} material={new THREE.MeshToonMaterial({ color: "#dce8f2", transparent: true, opacity: 0.72 })}>
          <coneGeometry args={[0.62, 1.0, 12]} />
        </mesh>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 1.2, 0.54]} material={toon("#343347")}>
            <sphereGeometry args={[0.075, 8, 8]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (piece.item === "dead-tree") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh position={[0, 1.3, 0]} rotation={[0, 0, -0.08]} material={toon("#493c3d")} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 2.6, 7]} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.12, 1.65 + side * 0.2, 0]} rotation={[0, 0, side * -0.75]}>
            <mesh material={toon("#493c3d")} castShadow>
              <cylinderGeometry args={[0.075, 0.12, 1.35, 6]} />
            </mesh>
            <mesh position={[0, 0.68, 0]} rotation={[0, 0, side * 0.5]} material={toon("#493c3d")}>
              <cylinderGeometry args={[0.045, 0.07, 0.8, 6]} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (piece.item === "coffin") {
    return (
      <group position={piece.at} rotation={[0, rot, 0]} scale={s}>
        <mesh position={[0, 0.22, 0]} material={toon("#593a39")} castShadow receiveShadow>
          <RoundedBox args={[0.9, 0.38, 2.0]} radius={0.12} smoothness={2} />
        </mesh>
        <mesh position={[0, 0.43, 0]} material={toon("#81534a")} castShadow>
          <boxGeometry args={[0.82, 0.08, 1.82]} />
        </mesh>
        <mesh position={[0, 0.49, 0]} material={toon("#c1a45e")}>
          <boxGeometry args={[0.08, 0.035, 0.38]} />
        </mesh>
      </group>
    );
  }
  return <Signpost at={piece.at} rotation={rot} text={piece.text ?? ""} />;
}

function Signpost({ at, rotation = 0, text }: { at: [number, number, number]; rotation?: number; text: string }) {
  const board = useMemo(() => {
    const face = toonMap(signTexture(text));
    const wood = toon(PALETTE.woodDark);
    return [wood, wood, wood, wood, face, wood];
  }, [text]);
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 1.25, -0.06]} material={toon(PALETTE.woodDark)} castShadow>
        <boxGeometry args={[0.16, 2.5, 0.16]} />
      </mesh>
      <mesh position={[0, 2.25, 0.04]} material={board} castShadow>
        <boxGeometry args={[1.6, 0.8, 0.1]} />
      </mesh>
    </group>
  );
}

function Cup({ at }: { at: [number, number, number] }) {
  const flag = useRef<THREE.Group>(null);
  const pole = useRef<THREE.Group>(null);
  const lift = useRef(0);
  useFrame(({ clock }, dt) => {
    if (flag.current) flag.current.rotation.y = Math.sin(clock.elapsedTime * 2.4) * 0.25;
    // Like attending the pin: the flag lifts out as the ball comes near.
    const b = gameRefs.ball;
    let want = 0;
    if (b) {
      const p = b.translation();
      const near = Math.hypot(p.x - at[0], p.z - at[2]) < 2.2;
      const phase = useGame.getState().phase;
      if (near && (phase === "rolling" || phase === "sunk")) want = 1.6;
    }
    lift.current += (want - lift.current) * (1 - Math.exp(-dt * 8));
    if (pole.current) pole.current.position.y = lift.current;
  });
  return (
    <group position={at}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={toon("#ffffff")}>
        <ringGeometry args={[CUP_RADIUS, CUP_RADIUS + 0.035, 48]} />
      </mesh>
      <group ref={pole}>
        <mesh position={[0, 1.1 - CUP_DEPTH / 2, 0]} material={toon("#fff8ec")}>
          <cylinderGeometry args={[0.025, 0.025, 2.2 + CUP_DEPTH, 6]} />
        </mesh>
        <group ref={flag} position={[0, 1.95, 0]}>
          <mesh position={[0.32, 0, 0]} material={toon(PALETTE.flag)} castShadow>
            <boxGeometry args={[0.62, 0.4, 0.03]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function TeeMat({ at }: { at: [number, number, number] }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[at[0], at[1] + 0.003, at[2]]} material={toon(PALETTE.feltDark)}>
      <planeGeometry args={[1.2, 1.2]} />
    </mesh>
  );
}

// ---------- Layout helpers ----------

type Rect = { x1: number; z1: number; x2: number; z2: number };

function footprint(hole: HoleDef): Rect[] {
  const out: Rect[] = [];
  for (const p of hole.pieces) {
    if (p.kind === "floor") {
      out.push({
        x1: p.center[0] - p.size[0] / 2,
        x2: p.center[0] + p.size[0] / 2,
        z1: p.center[2] - p.size[1] / 2,
        z2: p.center[2] + p.size[1] / 2,
      });
    } else if (p.kind === "strip") {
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

/** Par sign beside the tee, on open ground, facing the player. */
function autoParSign(hole: HoleDef, rects: Rect[]) {
  if (hole.parSign) return hole.parSign;
  const [ax, az] = teeAimDir(hole);
  // Right-hand vector relative to the aim.
  const rx = -az;
  const rz = ax;
  const rotation = Math.atan2(-ax, -az);
  const tries: [number, number][] = [
    [-3, -1.5],
    [3, -1.5],
    [-3, 0.5],
    [3, 0.5],
    [-4.5, -2.5],
    [4.5, -2.5],
    [-3.5, 2.5],
    [3.5, 2.5],
    [0, -4],
  ];
  for (const [side, back] of tries) {
    const x = hole.tee[0] + rx * side + ax * back;
    const z = hole.tee[2] + rz * side + az * back;
    if (clear(rects, x, z, 0.8)) return { at: [x, DESERT_Y, z] as [number, number, number], rotation };
  }
  return null;
}

/** Desert dressing around the hole: mesas on the horizon, cacti, dunes, a river. */
function autoScenery(hole: HoleDef, rects: Rect[]): DecorPiece[] {
  if (hole.noScenery) return [];
  const box = holeBox(hole);
  const cx = (box.x1 + box.x2) / 2;
  const cz = (box.z1 + box.z2) / 2;
  const radius = Math.max(box.x2 - box.x1, box.z2 - box.z1) / 2;
  let seed = hole.number * 9973 + 17;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: DecorPiece[] = [];
  if (hole.setting === "mine") {
    // Open-pit mine: dark pit floor, banded rock walls all round, timbers and lanterns.
    const w = box.x2 - box.x1 + 10;
    const d = box.z2 - box.z1 + 10;
    out.push({ kind: "decor", item: "pitfloor", at: [cx, DESERT_Y, cz], size: [w + 30, d + 30] });
    const ring = (x: number, z: number, rot: number, len: number) =>
      out.push({ kind: "decor", item: "cliff", at: [x, DESERT_Y, z], size: [len, 3 + rnd() * 2], height: 4 + rnd() * 5, rotation: rot });
    for (let x = box.x1 - 5; x < box.x2 + 5; x += 3.5) {
      ring(x + 1.75, box.z1 - 6.5 - rnd(), 0, 3.8);
      ring(x + 1.75, box.z2 + 9 + rnd() * 2, 0, 3.8);
    }
    for (let z = box.z1 - 5; z < box.z2 + 5; z += 3.5) {
      ring(box.x1 - 6.5 - rnd(), z + 1.75, Math.PI / 2, 3.8);
      ring(box.x2 + 6.5 + rnd(), z + 1.75, Math.PI / 2, 3.8);
    }
    let placed = 0;
    for (let i = 0; i < 80 && placed < 8; i++) {
      const x = box.x1 - 2 + rnd() * (w - 6);
      const z = box.z1 - 2 + rnd() * (d - 6);
      if (!clear(rects, x, z, 0.9)) continue;
      out.push({ kind: "decor", item: placed % 2 ? "lantern" : "timber", at: [x, DESERT_Y, z], rotation: rnd() * 6, size: [2.4, 0], height: 2.2 });
      placed++;
    }
    return out;
  }
  // Mesas on the horizon.
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius + 18 + rnd() * 20;
    out.push({ kind: "decor", item: "mesa", at: [cx + Math.cos(a) * r, DESERT_Y, cz + Math.sin(a) * r], scale: 2.5 + rnd() * 2.5, rotation: rnd() * 6 });
  }
  // Dunes.
  for (let i = 0; i < 5; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius + 10 + rnd() * 25;
    out.push({ kind: "decor", item: "dune", at: [cx + Math.cos(a) * r, DESERT_Y, cz + Math.sin(a) * r], scale: 6 + rnd() * 8, rotation: rnd() * 6 });
  }
  // Cacti near the course (but never on it).
  let placed = 0;
  for (let i = 0; i < 60 && placed < 9; i++) {
    const a = rnd() * Math.PI * 2;
    const r = radius * 0.4 + 2 + rnd() * (radius + 8);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (!clear(rects, x, z, 1.6)) continue;
    out.push({ kind: "decor", item: "cactus", at: [x, DESERT_Y, z], scale: 0.9 + rnd() * 0.8, rotation: rnd() * 6 });
    placed++;
  }
  // A river off to one side.
  const side = rnd() > 0.5 ? 1 : -1;
  out.push({
    kind: "decor",
    item: "water",
    at: [cx + side * (radius + 9 + rnd() * 6), DESERT_Y + 0.01, cz],
    size: [7, 90],
    rotation: (rnd() - 0.5) * 0.5,
  });
  return out;
}

/** Raised cemetery banks meet the underside of the mini-golf slab. */
function HauntedEarthworks({ hole }: { hole: HoleDef }) {
  const box = useMemo(() => holeBox(hole), [hole]);
  const geometry = useMemo(() => {
    const insetY = -FLOOR_THICKNESS;
    const outerY = DESERT_Y + 0.015;
    const spread = 6.5;
    const edges = [
      [[box.x1, box.z1], [box.x2, box.z1], [box.x1 - spread, box.z1 - spread], [box.x2 + spread, box.z1 - spread]],
      [[box.x2, box.z1], [box.x2, box.z2], [box.x2 + spread, box.z1 - spread], [box.x2 + spread, box.z2 + spread]],
      [[box.x2, box.z2], [box.x1, box.z2], [box.x2 + spread, box.z2 + spread], [box.x1 - spread, box.z2 + spread]],
      [[box.x1, box.z2], [box.x1, box.z1], [box.x1 - spread, box.z2 + spread], [box.x1 - spread, box.z1 - spread]],
    ] as const;
    const positions: number[] = [];
    const indices: number[] = [];
    for (const [a, b, outerA, outerB] of edges) {
      const base = positions.length / 3;
      positions.push(a[0], insetY, a[1], b[0], insetY, b[1], outerA[0], outerY, outerA[1], outerB[0], outerY, outerB[1]);
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [box.x1, box.x2, box.z1, box.z2]);
  const earth = useMemo(() => new THREE.MeshToonMaterial({ color: '#343b35', side: THREE.DoubleSide }), []);
  const rockMaterial = useMemo(() => toon('#514b55'), []);
  const rocks = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number }[] = [];
    const edges: [number, number, number, number][] = [
      [box.x1 - 4.5, box.z1 - 5.2, box.x2 + 4.5, box.z1 - 5.2],
      [box.x2 + 5.2, box.z1 - 4.5, box.x2 + 5.2, box.z2 + 4.5],
      [box.x1 - 4.5, box.z2 + 5.2, box.x2 + 4.5, box.z2 + 5.2],
      [box.x1 - 5.2, box.z1 - 4.5, box.x1 - 5.2, box.z2 + 4.5],
    ];
    edges.forEach(([x1, z1, x2, z2], edge) => {
      for (let i = 0; i < 9; i++) {
        const t = (i + 0.35) / 9;
        out.push({ x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, s: 0.55 + ((i * 7 + edge * 3) % 5) * 0.12, r: (i * 1.7 + edge) % 6 });
      }
    });
    return out;
  }, [box.x1, box.x2, box.z1, box.z2]);
  return (
    <group>
      <mesh geometry={geometry} material={earth} receiveShadow castShadow />
      {rocks.map((rock, i) => (
        <mesh key={i} position={[rock.x, DESERT_Y + 0.18, rock.z]} rotation={[0, rock.r, 0]} scale={[rock.s * 1.4, rock.s * 0.75, rock.s]} material={rockMaterial} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}
export default function Course({ hole }: { hole: HoleDef }) {
  const haunted = hole.course === "haunted-mansion";
  const rects = useMemo(() => footprint(hole), [hole]);
  const scenery = useMemo(() => autoScenery(hole, rects), [hole, rects]);
  const parSign = useMemo(() => autoParSign(hole, rects), [hole, rects]);
  return (
    <group>
      {/* Desert floor: catches balls that fall off (they are reset as out of bounds). */}
      <RigidBody type="fixed" colliders={false} position={[0, DESERT_Y - 0.5, 0]} friction={1}>
        <CuboidCollider args={[200, 0.5, 200]} />
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(haunted ? "#29283d" : PALETTE.desert)} receiveShadow>
          <planeGeometry args={[400, 400]} />
        </mesh>
      </RigidBody>

      {haunted && <HauntedEarthworks hole={hole} />}

      {hole.pieces.map((p, i) => {
        switch (p.kind) {
          case "floor":
            return <Floor key={i} piece={p} cup={hole.cup} />;
          case "strip":
            return <Strip key={i} piece={p} />;
          case "wall":
            return <Wall key={i} piece={p} haunted={haunted} />;
          case "post":
            return <Post key={i} piece={p} />;
          case "spinner":
            return <Spinner key={i} piece={p} />;
          case "mover":
            return <Mover key={i} piece={p} haunted={haunted} />;
          case "tunnel":
            return <Tunnel key={i} piece={p} />;
          case "ridecart":
            return <RideCart key={i} piece={p} />;
          case "current":
            return <Current key={i} piece={p} />;
          case "decor":
            return <Decor key={i} piece={p} />;
        }
      })}

      {scenery.map((p, i) => (
        <Decor key={`s${i}`} piece={p} />
      ))}
      {parSign && <Signpost at={parSign.at} rotation={parSign.rotation} text={`Par ${hole.par}`} />}
      <TeeMat at={hole.tee} />
      <Cup at={hole.cup} />
    </group>
  );
}
