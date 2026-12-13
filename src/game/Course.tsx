"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import {
  CuboidCollider,
  CylinderCollider,
  RigidBody,
  TrimeshCollider,
  type RapierRigidBody,
} from "@react-three/rapier";
import type {
  DecorPiece,
  FloorPiece,
  HoleDef,
  PostPiece,
  SpinnerPiece,
  StripPiece,
  WallPiece,
} from "./holes/types";
import { RoundedBox } from "@react-three/drei";
import { PALETTE, SANDSTONE, toon, toonMap } from "./materials";
import { bandTexture, checkerTexture, repeated, signTexture } from "./textures";
import { CUP_DEPTH, CUP_RADIUS, DESERT_Y } from "./constants";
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
    const felt = new THREE.MeshToonMaterial({
      map: repeated(checkerTexture(piece.color ?? PALETTE.felt, PALETTE.feltAlt), 1, 1),
      gradientMap: (side as THREE.MeshToonMaterial).gradientMap,
    });
    return [felt, side];
  }, [piece.color, side]);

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
  const mats = useMemo(() => {
    // One chequer square = 0.5 units, like a real carpet course.
    const top = new THREE.MeshToonMaterial({
      map: repeated(checkerTexture(piece.color ?? PALETTE.felt, PALETTE.feltAlt), w / 1, d / 1),
      gradientMap: (side as THREE.MeshToonMaterial).gradientMap,
    });
    return [side, side, top, side, side, side];
  }, [w, d, piece.color, side]);
  return (
    <RigidBody type="fixed" colliders={false} position={[cx, cy - FLOOR_THICKNESS / 2, cz]} {...FELT}>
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
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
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

function Wall({ piece }: { piece: WallPiece }) {
  const height = piece.height ?? 0.45;
  const thickness = piece.thickness ?? 0.34;
  const y = piece.y ?? 0;
  const [x1, z1] = piece.from;
  const [x2, z2] = piece.to;
  const len = Math.hypot(x2 - x1, z2 - z1) + thickness; // overlap the corners
  const angle = Math.atan2(x2 - x1, z2 - z1);
  const mat = useSandstone();
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[(x1 + x2) / 2, y + height / 2, (z1 + z2) / 2]}
      rotation={[0, angle, 0]}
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
  return (
    <RigidBody type="fixed" colliders={false} position={[x, y, z]} {...BUMPER}>
      <CylinderCollider args={[height / 2, radius]} position={[0, height / 2, 0]} />
      {piece.style === "cactus" ? (
        <CactusMesh radius={radius} height={height} />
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

function Spinner({ piece }: { piece: SpinnerPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const armLen = piece.radius;
  const armH = 0.32;

  useFrame(({ clock }) => {
    if (!body.current) return;
    e.set(0, clock.elapsedTime * piece.speed, 0);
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

export default function Course({ hole }: { hole: HoleDef }) {
  return (
    <group>
      {/* Desert floor: catches balls that fall off (they are reset as out of bounds). */}
      <RigidBody type="fixed" colliders={false} position={[0, DESERT_Y - 0.5, 0]} friction={1}>
        <CuboidCollider args={[200, 0.5, 200]} />
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(PALETTE.desert)} receiveShadow>
          <planeGeometry args={[400, 400]} />
        </mesh>
      </RigidBody>

      {hole.pieces.map((p, i) => {
        switch (p.kind) {
          case "floor":
            return <Floor key={i} piece={p} cup={hole.cup} />;
          case "strip":
            return <Strip key={i} piece={p} />;
          case "wall":
            return <Wall key={i} piece={p} />;
          case "post":
            return <Post key={i} piece={p} />;
          case "spinner":
            return <Spinner key={i} piece={p} />;
          case "decor":
            return <Decor key={i} piece={p} />;
        }
      })}

      {hole.parSign && <Signpost at={hole.parSign.at} rotation={hole.parSign.rotation} text={`Par ${hole.par}`} />}
      <TeeMat at={hole.tee} />
      <Cup at={hole.cup} />
    </group>
  );
}
