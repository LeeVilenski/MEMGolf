"use client";

// The playing pieces of the library, the portrait gallery and the nursery, drawn.
// What they do to a ball is in rules.ts; their timekeeping is in clock.ts.
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { BlocksPiece, BookcasePiece, BookdoorPiece, GoldbookPiece, HauntPropPiece, JackPiece, PassagePiece, PortraitPiece, TrainPiece } from "../holes/hauntedTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { PHYSICS_STEP } from "../constants";
import { OBSTACLE_GROUPS } from "../groups";
import { useKinematicTrack } from "../kinematics";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Oil, eyesOf } from "./Oils";
import type { Sitter } from "./paintOil";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { bookdoorAngle, carAt, sinceJack, sinceStrike } from "./clock";
import { useChimes } from "./chimes";
import { hauntFx, sinceHaunt } from "./fx";
import { FRAME, JACK, SHELF } from "./rules";
import { Flame, Halo, LightPool, shining } from "./Glow";
import { blockTexture, booksTexture, graveyardTexture, tiled } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (t: number, a: number, b: number) => {
  const c = clamp((t - a) / (b - a));
  return c * c * (3 - 2 * c);
};
const BRASS = "#d9a441";
const BRASS_DARK = "#9a6a26";
const WOOD = "#5a3640";
const WOOD_LIT = "#7a4c50";
const BUMPER = { friction: 0.1, restitution: 0.85 };

function Box({ at, size, c, rot = [0, 0, 0], cast }: { at: Vec3; size: Vec3; c: string; rot?: Vec3; cast?: boolean }) {
  return (
    <mesh position={at} rotation={rot} material={toon(c)} castShadow={cast} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

// ------------------------------------------------------------------ the library

const books = () => toonMap(booksTexture());
/** A sheet of books, its shelves to scale however big it is. */
function booksPlane(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 4.2, (uv.getY(i) * h) / 4.2);
  return g;
}

/** A case of books, both sides, its length along x and its foot at the origin. */
export function Shelves({ length, height, depth, back = true, plinth = 0.2 }: { length: number; height: number; depth: number; back?: boolean; plinth?: number }) {
  const face = useMemo(() => booksPlane(length - 0.16, height - plinth - 0.1), [length, height, plinth]);
  return (
    <>
      <mesh position={[0, height / 2, 0]} material={toon("#24161f")} castShadow receiveShadow>
        <boxGeometry args={[length - 0.06, height - 0.1, depth - 0.16]} />
      </mesh>
      {(back ? [1, -1] : [1]).map((s) => (
        <mesh key={s} geometry={face} position={[0, (height + plinth - 0.1) / 2, s * (depth / 2 - 0.06)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={books()} receiveShadow />
      ))}
      <Box at={[0, plinth / 2, 0]} size={[length, plinth, depth]} c={WOOD} />
      <Box at={[0, height - 0.05, 0]} size={[length + 0.08, 0.14, depth + 0.1]} c={WOOD_LIT} />
      {[-1, 1].map((s) => (
        <Box key={s} at={[s * (length / 2 - 0.05), height / 2, 0]} size={[0.12, height, depth]} c={WOOD} />
      ))}
    </>
  );
}

export function Bookcase({ piece }: { piece: BookcasePiece }) {
  const dx = piece.to[0] - piece.from[0];
  const dz = piece.to[1] - piece.from[1];
  return (
    <group position={[(piece.from[0] + piece.to[0]) / 2, piece.y, (piece.from[1] + piece.to[1]) / 2]} rotation={[0, Math.atan2(-dz, dx), 0]} userData={{ fade: true, noCam: true }}>
      <Static>
        <Shelves length={Math.hypot(dx, dz)} height={piece.height} depth={piece.depth} />
      </Static>
    </group>
  );
}

export function Bookdoor({ piece }: { piece: BookdoorPiece }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(gameRefs.physTime);
  const L = piece.length;
  const pose = (t: number) => {
    const a = bookdoorAngle(piece, t) / 2;
    return { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) };
  };
  useBeforePhysicsStep(() => {
    time.current = gameRefs.physTime;
    body.current?.setNextKinematicRotation(pose(gameRefs.physTime + PHYSICS_STEP));
  });
  useKinematicTrack(body, time, (t) => ({ q: pose(t) }));
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={piece.hinge} {...BUMPER}>
      <CuboidCollider args={[L / 2 - 0.05, 0.6, 0.3]} position={[L / 2, 0.6, 0]} collisionGroups={OBSTACLE_GROUPS} />
      <group position={[L / 2, 0.02, 0]} userData={{ fade: true, noCam: true }}>
        <Static>
          <Shelves length={L - 0.12} height={2.2} depth={0.6} />
          {/* It's worn a track in the carpet. A brass wheel at the far end. */}
          <mesh position={[L / 2 - 0.25, 0.1, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
            <cylinderGeometry args={[0.1, 0.1, 0.06, 12]} />
          </mesh>
        </Static>
      </group>
    </RigidBody>
  );
}

const CASE_W = 3.2;
const CASE_H = 5;
/** The west wall's shelves start this high (the same as BookWall's in NightRooms.tsx). */
const PLINTH = 0.55;
/** The bookcase that isn't one: it spins right round. */
export function Goldbook({ piece }: { piece: GoldbookPiece }) {
  const showcase = useContext(ShowcaseContext);
  const all = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const book = useRef<THREE.Group>(null);
  const f = piece.facing;
  useChimes(piece.strike, "🕦 It strikes! The bookcases swing open", showcase);
  useFrame(({ camera }) => {
    if (!spin.current || !book.current || !all.current) return;
    // (Part of the wall, so it's only there from inside, like the rest of it.)
    all.current.visible = showcase || (camera.position.x - piece.at[0]) * f > -0.3;
    const now = gameRefs.physTime;
    const t = showcase ? 1e6 : sinceHaunt("shelved", now);
    spin.current.rotation.y = ramp(t, 0.08, SHELF.spin) * Math.PI * 2 * (t < SHELF.spin + 0.1 ? 0.5 : 0);
    // It slides out, just a little, while the clock strikes.
    const s = sinceStrike(piece.strike, now);
    const out = showcase ? 0 : ramp(s, 0.2, 1.4) * (1 - ramp(s, piece.strike.on - 0.5, piece.strike.on));
    book.current.position.z = t < 2 ? -0.1 : 0.02 + out * 0.1;
  });
  return (
    <group ref={all} position={piece.at}>
      <group position={[-f * 0.3, 0, 0]} userData={{ noCam: true, noFade: true }}>
        <group ref={spin}>
          <group rotation={[0, (f * Math.PI) / 2, 0]}>
            <Static>
              <Shelves length={CASE_W} height={CASE_H} depth={0.6} plinth={PLINTH} />
            </Static>
            {/* No title. Just the one small keyhole. */}
            <group ref={book}>
              <group position={[0, PLINTH + 0.115 + 0.4, 0.2]}>
                <Static>
                  <Box at={[0, 0, 0]} size={[0.27, 0.8, 0.16]} c="#5b2436" />
                  {[-0.3, 0.32].map((y) => (
                    <Box key={y} at={[0, y, 0.081]} size={[0.27, 0.03, 0.006]} c="#8a5f34" />
                  ))}
                  <mesh position={[0, 0.06, 0.084]} material={toon("#d9a441")}>
                    <circleGeometry args={[0.052, 14]} />
                  </mesh>
                  <mesh position={[0, 0.07, 0.087]} material={toon("#140b12")}>
                    <circleGeometry args={[0.018, 10]} />
                  </mesh>
                  <Box at={[0, 0.045, 0.087]} size={[0.014, 0.04, 0.002]} c="#140b12" />
                </Static>
              </group>
            </group>
          </group>
        </group>
      </group>
      {/* Something heavy's been round here before: it's worn the carpet. */}
      <group position={[-f * 0.3, 0.012, 0]} userData={{ noCam: true, noFade: true }}>
        <Static>
          {[1.52, 1.34].map((r, i) => (
            <mesh key={r} rotation={[-Math.PI / 2, 0, f > 0 ? -1.22 : Math.PI - 1.22]} material={toon(i ? "#1d5136" : "#17442d")}>
              <ringGeometry args={[r, r + (i ? 0.03 : 0.06), 30, 1, 0, 2.44]} />
            </mesh>
          ))}
        </Static>
      </group>
    </group>
  );
}

/** A corner of the library made into a seat for nobody: a low bookcase across it, and what's been left on top. (The corner's at the origin; the walls run off along -x and -z.) */
function Nook({ size }: { size: number }) {
  const H = 1.15;
  const long = size * Math.SQRT2;
  const top = useMemo(() => {
    const s = new THREE.Shape([[0.04, 0.04], [-size - 0.1, 0.04], [0.04, size + 0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [size]);
  const m = size * 0.27;
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Static>
        <group position={[-size / 2 + 0.07, 0, -size / 2 + 0.07]} rotation={[0, (-Math.PI * 3) / 4, 0]}>
          <Shelves length={long - 0.1} height={H} depth={0.34} back={false} />
          {/* A brass rail along the front, to bank off. */}
          <mesh position={[0, 0.13, 0.19]} rotation={[0, 0, Math.PI / 2]} material={toon(BRASS)} castShadow>
            <cylinderGeometry args={[0.045, 0.045, long - 0.3, 8]} />
          </mesh>
        </group>
        <mesh geometry={top} position={[0, H, 0]} material={toon(WOOD_LIT)} castShadow receiveShadow />
        {/* A tottering pile, and a skull keeping somebody's place. */}
        {["#7a2a34", "#2f4f6b", "#8a6a34", "#3d5c43"].map((c, i) => (
          <Box key={c} at={[-m, H + 0.18 + i * 0.16, -m]} size={[0.86 - i * 0.08, 0.15, 0.62]} rot={[0, 0.5 + i * 0.4, 0]} c={c} cast />
        ))}
        <group position={[-m, H + 0.98, -m]} rotation={[0, (-Math.PI * 3) / 4, 0]}>
          <mesh scale={[0.9, 0.95, 1.05]} material={toon("#e8e0c8")} castShadow>
            <sphereGeometry args={[0.24, 12, 10]} />
          </mesh>
          <Box at={[0, -0.18, 0.11]} size={[0.22, 0.14, 0.2]} c="#d9cfb2" />
          {[-0.085, 0.085].map((x) => (
            <mesh key={x} position={[x, -0.01, 0.215]} material={toon("#1a1118")}>
              <sphereGeometry args={[0.06, 8, 6]} />
            </mesh>
          ))}
        </group>
      </Static>
    </group>
  );
}

/** `points`, `off` to the left all the way along, with the corners mitred. */
function beside(points: Vec2[], off: number): Vec2[] {
  const dir = (i: number): Vec2 => {
    const [a, b] = [points[i], points[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  return points.map((p, i) => {
    const d = dir(Math.min(i, points.length - 2));
    const e = dir(Math.max(0, i - 1));
    const n: Vec2 = [d[1] + e[1], -d[0] - e[0]];
    const k = off / ((n[0] * d[1] - n[1] * d[0]) || 1);
    return [p[0] + n[0] * k, p[1] + n[1] * k];
  });
}
/** A sheet between two lines, its texture running along it. */
function ribbon(a: Vec3[], b: Vec3[], v: number) {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let s = 0;
  a.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] + b[i][0] - a[i - 1][0] - b[i - 1][0], p[2] + b[i][2] - a[i - 1][2] - b[i - 1][2]) / 2;
    pos.push(...p, ...b[i]);
    uv.push(s / 3, 0, s / 3, v);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** A low way behind the wall: bare stone, cobwebs and somebody's candles. */
export function Passage({ piece }: { piece: PassagePiece }) {
  const { points, width, y } = piece;
  const made = useMemo(() => {
    const line = (off: number, h: number) => beside(points, off).map(([x, z]): Vec3 => [x, y + h, z]);
    const w = width / 2;
    const T = 0.24;
    const H = 0.7;
    const walls = [-1, 1].flatMap((s) => [
      ribbon(line(s * w, H), line(s * w, -0.03), 0.3),
      ribbon(line(s * (w + T), H), line(s * (w + T), -0.6), 0.5),
      ribbon(line(s * w, H), line(s * (w + T), H), 0.1),
    ]);
    const side = beside(points, w - 0.24);
    const candles = points.slice(1).flatMap((b, i): Vec2[] => (Math.hypot(b[0] - points[i][0], b[1] - points[i][1]) > 1.6 ? [[(side[i][0] + side[i + 1][0]) / 2, (side[i][1] + side[i + 1][1]) / 2]] : []));
    return { floor: ribbon(line(w, -0.03), line(-w, -0.03), 0.6), walls, candles };
  }, [points, width, y]);
  const [stone, flags] = useMemo(
    () =>
      ["#c3b8dc", "#a79dc2"].map((c) => {
        const m = toonMap(graveyardTexture(), c).clone();
        m.side = THREE.DoubleSide;
        return m;
      }),
    [],
  );
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh geometry={made.floor} material={flags} receiveShadow />
        {made.walls.map((g, i) => (
          <mesh key={i} geometry={g} material={stone} receiveShadow />
        ))}
        {made.candles.map(([x, z], i) => (
          <group key={i} position={[x, y, z]}>
            <mesh position={[0, 0.12, 0]} material={toon("#efe7d2")}>
              <cylinderGeometry args={[0.07, 0.09, 0.24, 8]} />
            </mesh>
            <mesh position={[0, 0.01, 0]} material={toon("#d9cfb6")}>
              <cylinderGeometry args={[0.15, 0.17, 0.03, 10]} />
            </mesh>
          </group>
        ))}
      </Static>
      {made.candles.map(([x, z], i) => (
        <group key={i}>
          <Flame at={[x, y + 0.25, z]} size={0.15} />
          <Halo at={[x, y + 0.4, z]} size={2.2} strength={0.4} />
          <LightPool at={[x, y + 0.004, z]} size={[3, 3]} strength={0.4} />
        </group>
      ))}
    </group>
  );
}

/** The ladder on its rail, going up and down the west shelves by itself. (Its shelves are at x = -0.9.) */
export function Ladder() {
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Static>
        {[-0.34, 0.34].map((z) => (
          <group key={z}>
            <Box at={[-0.12, 2.15, z]} size={[0.09, 4.5, 0.1]} rot={[0, 0, 0.19]} c="#a06a48" cast />
            <mesh position={[0.32, 0.12, z]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)} castShadow>
              <cylinderGeometry args={[0.13, 0.13, 0.09, 12]} />
            </mesh>
          </group>
        ))}
        {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((y) => (
          <Box key={y} at={[0.29 - (y - 0.1) * 0.19, y, 0]} size={[0.12, 0.07, 0.62]} c="#86543c" cast />
        ))}
      </Static>
    </group>
  );
}

function Globe() {
  const ball = useRef<THREE.Mesh>(null);
  const land = useMemo(() => {
    const g = new THREE.SphereGeometry(0.505, 20, 14);
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    const [sea, earth] = [new THREE.Color("#3f6f8c"), new THREE.Color("#b08a4c")];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) * 5, p.getY(i) * 5, p.getZ(i) * 5];
      (Math.sin(x * 1.3 + y) + Math.sin(z * 1.7 - y * 0.8) + Math.sin(x - z) * 0.7 > 0.55 ? earth : sea).toArray(c, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, []);
  const mat = useMemo(() => {
    const m = toon("#ffffff").clone() as THREE.MeshToonMaterial;
    m.vertexColors = true;
    return m;
  }, []);
  useFrame(({ clock }) => {
    if (ball.current) ball.current.rotation.y = clock.elapsedTime * 0.35;
  });
  return (
    <>
      <Static>
        <mesh position={[0, 0.06, 0]} material={toon(WOOD)} castShadow receiveShadow>
          <cylinderGeometry args={[0.5, 0.58, 0.12, 14]} />
        </mesh>
        <mesh position={[0, 0.45, 0]} material={toon(WOOD_LIT)} castShadow>
          <cylinderGeometry args={[0.07, 0.14, 0.7, 8]} />
        </mesh>
        <mesh position={[0, 1.32, 0]} rotation={[0, 0, 0.4]} material={toon(BRASS)}>
          <torusGeometry args={[0.6, 0.035, 6, 28]} />
        </mesh>
        <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(WOOD)}>
          <torusGeometry args={[0.62, 0.05, 6, 28]} />
        </mesh>
      </Static>
      <group position={[0, 1.32, 0]} rotation={[0, 0, 0.4]}>
        <mesh ref={ball} geometry={land} material={mat} castShadow />
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the portraits

const FAMILY: Sitter[] = [
  { coat: "#6d2438", skin: "#cfb48c", hair: "#d8d4dc", extra: "beard", back: "#2f3a35", hold: "cane" },
  { coat: "#2f5a72", skin: "#dcc0a4", hair: "#5a3a30", extra: "bun", back: "#3a2c44", hold: "lily" },
  { coat: "#4a4a30", skin: "#c4b08a", hair: "#2c2430", extra: "hat", back: "#3f2c30", hold: "skull" },
  { coat: "#34345a", skin: "#d6bfa2", hair: "#9a5a34", extra: "ruff", back: "#2a3a4a", hold: "candle" },
  { coat: "#5c3060", skin: "#d8c2b0", hair: "#e6dfe6", extra: "bun", back: "#2c3a30", hold: "cat" },
  { coat: "#27424a", skin: "#c9b48a", hair: "#8f8c94", extra: "bald", back: "#44302c", hold: "book" },
  { coat: "#7a4a2a", skin: "#cbaa88", hair: "#3a2a28", extra: "beard", back: "#2f2f48", hold: "skull" },
];
const FRAME_H = 3.5;

export function Portrait({ piece }: { piece: PortraitPiece }) {
  const showcase = useContext(ShowcaseContext);
  const all = useRef<THREE.Group>(null);
  const swing = useRef<THREE.Group>(null);
  const pupils = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const W = piece.width;
  const who = FAMILY[piece.who % FAMILY.length];
  const door = !!piece.path;
  const look = eyesOf(W, FRAME_H);
  useFrame(({ camera, clock }, dt) => {
    if (!all.current || !swing.current || !pupils.current || !eyes.current || !arms.current) return;
    all.current.visible = showcase || (camera.position.z - piece.at[2]) * piece.facing > 0;
    if (showcase) return;
    const now = gameRefs.physTime;
    const mine = Math.abs(hauntFx.from[0] - piece.at[0]) < W / 2 + 0.2 && Math.abs(hauntFx.from[2] - piece.at[2]) < 0.8;
    // Everybody's eyes are on the ball. (Except for one, who's looking at the ceiling.)
    const c = clock.elapsedTime + piece.who * 1.7;
    const p = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    let ex = Math.sin(c * 0.3) * 0.3;
    let ey = 0;
    if (door) {
      ex = 0.75;
      ey = 0.8;
    } else if (p) {
      const x = (p.x - piece.at[0]) * piece.facing;
      const z = Math.max(0.6, (p.z - piece.at[2]) * piece.facing);
      ex = Math.max(-1, Math.min(1, (x / z) * 0.8));
      ey = -Math.min(0.9, 1.6 / z);
    }
    const k = 1 - Math.exp(-dt * 10);
    pupils.current.position.x += (ex * 0.034 - pupils.current.position.x) * k;
    pupils.current.position.y += (ey * 0.017 - pupils.current.position.y) * k;
    eyes.current.scale.y = c % 5.3 < 0.13 ? 0.1 : 1;
    // Painted hands.
    const t = mine ? sinceHaunt("snatched", now) : 1e6;
    const out = ramp(t, 0, FRAME.grab * 0.45) * (1 - ramp(t, FRAME.grab * 0.6, FRAME.grab + 0.35));
    arms.current.visible = out > 0.01;
    arms.current.scale.z = Math.max(0.01, out);
    swing.current.position.x = t < 1 ? Math.sin(t * 50) * 0.03 * (1 - t) : 0;
    // The door.
    const u = mine ? sinceHaunt("unmasked", now) : 1e6;
    swing.current.rotation.y = -1.9 * ramp(u, 0, FRAME.open) * (1 - ramp(u, 2.6, 3.6));
  });
  return (
    <group ref={all} position={piece.at} rotation={[0, piece.facing > 0 ? 0 : Math.PI, 0]}>
      <group position={[-W / 2, 0, 0]} userData={{ noCam: true, noFade: true }}>
        <group ref={swing}>
          <group position={[W / 2, FRAME_H / 2 + 0.06, 0]}>
            <Static>
              <Oil sitter={who} w={W} h={FRAME_H} eyes={false} />
              {/* A brass plate. */}
              <Box at={[0, -FRAME_H / 2 + 0.1, 0.13]} size={[0.7, 0.13, 0.02]} c="#ecc566" />
            </Static>
            <group ref={eyes} position={[0, look.y, 0.038]}>
              {[-1, 1].map((q) => (
                <mesh key={q} position={[q * look.x, 0, 0]} scale={[1, 0.55, 1]} material={toon(q < 0 ? "#d8caa2" : "#a8997a")}>
                  <circleGeometry args={[0.047 * look.u, 18]} />
                </mesh>
              ))}
              <group ref={pupils}>
                {[-1, 1].map((q) => (
                  <group key={q} position={[q * look.x, 0, 0]}>
                    <mesh position={[0, 0, 0.002]} material={toon("#5a3f28")}>
                      <circleGeometry args={[0.0245 * look.u, 14]} />
                    </mesh>
                    <mesh position={[0, 0, 0.004]} material={shining("#0d070c")}>
                      <circleGeometry args={[0.013 * look.u, 10]} />
                    </mesh>
                    <mesh position={[-0.009 * look.u, 0.01 * look.u, 0.006]} material={shining("#fff6de")}>
                      <circleGeometry args={[0.0058 * look.u, 8]} />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
            <group ref={arms} visible={false} position={[0, -0.6, 0]}>
              {[-1, 1].map((s) => (
                <group key={s} position={[s * 0.5, 0, 0]} rotation={[0.55, -s * 0.18, 0]}>
                  <mesh position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]} material={toon(who.coat)} castShadow>
                    <cylinderGeometry args={[0.15, 0.21, 1.5, 8]} />
                  </mesh>
                  <mesh position={[0, 0, 1.6]} scale={[1, 0.6, 1.3]} material={toon(who.skin)} castShadow>
                    <sphereGeometry args={[0.2, 10, 8]} />
                  </mesh>
                  {[-0.12, 0, 0.12].map((x) => (
                    <mesh key={x} position={[x, -0.05, 1.86]} rotation={[1.9, 0, 0]} material={toon(who.skin)}>
                      <capsuleGeometry args={[0.045, 0.2, 3, 6]} />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}


/** Great-aunt somebody in marble, on a plinth set cornerwise. */
/** Somebody's great-uncle, in marble. Knock him and his head turns to the door he works. */
function Bust() {
  const marble = "#d5d2e2";
  const head = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime - hauntFx.latch;
    if (head.current) head.current.rotation.y = 0.1 + (t < 0 ? 0 : 0.75 * ramp(t, 0, 0.18) * (1 - ramp(t, 1.7, 2.6)));
  });
  return (
    <>
    <Static>
      <mesh position={[0, 0.6, 0]} material={toonMap(tiled(graveyardTexture(), 0.3, 0.3), "#cfc8e2")} castShadow receiveShadow>
        <boxGeometry args={[1.45, 1.2, 0.72]} />
      </mesh>
      <Box at={[0, 1.24, 0]} size={[1.56, 0.12, 0.84]} c="#b7b1cc" />
      <Box at={[0, 0.08, 0]} size={[1.54, 0.16, 0.8]} c="#b7b1cc" />
      <mesh position={[0, 1.55, 0]} scale={[1, 0.8, 0.62]} material={toon(marble)} castShadow>
        <sphereGeometry args={[0.46, 14, 10]} />
      </mesh>
      <mesh position={[0, 1.95, 0]} material={toon(marble)}>
        <cylinderGeometry args={[0.12, 0.17, 0.4, 10]} />
      </mesh>
    </Static>
    <group ref={head}>
      <Static>
      <mesh position={[0, 2.28, 0.02]} scale={[0.86, 1.1, 0.95]} material={toon(marble)} castShadow>
        <sphereGeometry args={[0.28, 14, 12]} />
      </mesh>
      <mesh position={[0, 2.44, -0.08]} material={toon("#bdb8d0")}>
        <sphereGeometry args={[0.27, 12, 10]} />
      </mesh>
      <mesh position={[0, 2.26, 0.3]} rotation={[0.25, 0, 0]} material={toon(marble)}>
        <coneGeometry args={[0.05, 0.16, 6]} />
      </mesh>
      {[-0.09, 0.09].map((x) => (
        <mesh key={x} position={[x, 2.33, 0.245]} material={toon("#a5a0bd")}>
          <sphereGeometry args={[0.045, 8, 6]} />
        </mesh>
      ))}
      </Static>
    </group>
    </>
  );
}

// ------------------------------------------------------------------ the nursery

/** A cube with one of the four letters on every side. */
function blockGeometry(size: number, i: number) {
  const g = new THREE.BoxGeometry(size, size, size);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + (i % 2)) / 2, (uv.getY(k) + 1 - Math.floor((i % 4) / 2)) / 2);
  return g;
}

export function Blocks({ piece }: { piece: BlocksPiece }) {
  const l = Math.hypot(piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]);
  const n = Math.round(l / piece.size);
  const step = l / n;
  const s = piece.size * 0.96;
  const geoms = useMemo(() => [0, 1, 2, 3].map((i) => blockGeometry(s, i)), [s]);
  const mat = toonMap(blockTexture());
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Static>
        {Array.from({ length: n }, (_, i) => {
          const k = (i + 0.5) / n;
          const wob = Math.sin(i * 12.9 + piece.from[1]) * 0.07;
          const at: Vec3 = [piece.from[0] + (piece.to[0] - piece.from[0]) * k, piece.y + s / 2, piece.from[1] + (piece.to[1] - piece.from[1]) * k + wob * 0.4];
          return (
            <group key={i}>
              <mesh geometry={geoms[i % 4]} position={at} rotation={[0, wob, 0]} material={mat} castShadow receiveShadow />
              {/* A few stacked on top. */}
              {i % 5 === 2 && <mesh geometry={geoms[(i + 3) % 4]} position={[at[0] + step * 0.12, at[1] + s, at[2]]} rotation={[0, wob * 5, 0]} material={mat} castShadow receiveShadow />}
            </group>
          );
        })}
      </Static>
    </group>
  );
}

const COIL = 9;
export function JackBox({ piece }: { piece: JackPiece }) {
  const showcase = useContext(ShowcaseContext);
  const lid = useRef<THREE.Group>(null);
  const jack = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const coils = useRef<(THREE.Mesh | null)[]>([]);
  const crank = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Group>(null);
  const tee = useGame((s) => s.hole.tee);
  const S = piece.size;
  // Square on to the tee.
  const yaw = Math.atan2(tee[0] - piece.at[0], tee[2] - piece.at[2]);
  useFrame(({ clock }) => {
    if (!lid.current || !jack.current || !head.current || !crank.current || !chest.current) return;
    const now = gameRefs.physTime;
    const c = clock.elapsedTime;
    const thrown = showcase ? 1e6 : sinceHaunt("jacked", now);
    const shut = !showcase && (useGame.getState().balls[useGame.getState().current]?.strokes ?? 0) > 0 && useGame.getState().phase !== "rolling" && thrown > 5;
    const t = showcase ? 0.7 : sinceJack(piece, now);
    let h = shut ? 0 : t < 0.12 ? t / 0.12 : t < piece.up ? 1 + Math.sin((t - 0.12) * 17) * 0.24 * Math.exp(-(t - 0.12) * 3) : 1 - ramp(t, piece.up, piece.up + 0.35);
    if (thrown < 1.8) h = 1 + Math.sin(thrown * 20) * 0.35 * Math.exp(-thrown * 2.5);
    const left = piece.period - t;
    // It winds itself up first: the crank turns quicker, and the lid starts to jump.
    const wind = shut ? 0 : 1 - clamp(left / 1.4);
    crank.current.rotation.z = -(shut ? 0 : t * 2 + wind * wind * 7);
    lid.current.rotation.x = -Math.min(1, h * 3) * 2.1 - (left < 0.7 && !shut ? Math.abs(Math.sin(c * 30)) * 0.14 : 0);
    jack.current.visible = h > 0.02;
    const tall = 0.15 + h * 1.9;
    coils.current.forEach((o, i) => o && o.position.set(Math.sin(c * 2 + i * 0.3) * 0.02 * i * h, (tall * i) / COIL, 0));
    head.current.position.set(Math.sin(c * 2 + 3) * 0.12 * h, tall + 0.1, 0);
    head.current.rotation.set(thrown < 1 ? -0.5 + thrown : 0.1, Math.sin(c * 1.6) * 0.3, Math.sin(c * 2.3) * 0.16);
    const got = showcase ? 1e6 : sinceHaunt("chested", now);
    chest.current.rotation.x = -(got < JACK.bounce ? 1.3 : got < JACK.bounce + 0.25 ? 1.3 * (1 - (got - JACK.bounce) / 0.25) : got < JACK.bounce + JACK.shut + 0.7 && got > JACK.bounce + JACK.shut - 0.1 ? 1.2 : 0.42);
  });
  const face = toon("#f1e4d2");
  return (
    <>
      <group position={piece.at} rotation={[0, yaw, 0]} userData={{ noCam: true, noFade: true }}>
        <Static>
          {(
            [
              [0, S / 2, 0, "#b8425a"],
              [0, -S / 2, Math.PI, "#b8425a"],
              [S / 2, 0, Math.PI / 2, "#4c6fae"],
              [-S / 2, 0, -Math.PI / 2, "#4c6fae"],
            ] as const
          ).map(([x, z, r, c], i) => (
            <group key={i} position={[x, S / 2, z]} rotation={[0, r, 0]}>
              <Box at={[0, 0, -0.04]} size={[S, S, 0.08]} c={c} cast />
              <mesh position={[0, 0, 0.012]} rotation={[0, 0, Math.PI / 4]} material={toon("#e6bf57")}>
                <planeGeometry args={[S * 0.56, S * 0.56]} />
              </mesh>
              <mesh position={[0, 0, 0.018]} material={toon(c)}>
                <circleGeometry args={[S * 0.17, 5]} />
              </mesh>
              {[-1, 1].map((s) => (
                <Box key={s} at={[(s * (S - 0.1)) / 2, 0, 0.01]} size={[0.12, S, 0.06]} c="#e6bf57" />
              ))}
              <Box at={[0, S / 2 - 0.05, 0.01]} size={[S, 0.12, 0.06]} c="#e6bf57" />
            </group>
          ))}
          <Box at={[0, 0.06, 0]} size={[S - 0.1, 0.1, S - 0.1]} c="#2a1a30" />
        </Static>
        <group ref={lid} position={[0, S, -S / 2]}>
          <Box at={[0, 0.05, S / 2]} size={[S + 0.08, 0.1, S + 0.08]} c="#e6bf57" cast />
        </group>
        <group ref={crank} position={[S / 2 + 0.12, S * 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Box at={[0, 0.16, 0]} size={[0.07, 0.4, 0.07]} c={BRASS} />
          <mesh position={[0, 0.34, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={toon("#b8425a")}>
            <cylinderGeometry args={[0.07, 0.07, 0.24, 8]} />
          </mesh>
        </group>
        <group ref={jack} position={[0, S * 0.55, 0]}>
          {Array.from({ length: COIL }, (_, i) => (
            <mesh key={i} ref={(o) => void (coils.current[i] = o)} rotation={[Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#e6bf57" : "#8a5fae")}>
              <torusGeometry args={[0.32 - i * 0.012, 0.055, 6, 18]} />
            </mesh>
          ))}
          <group ref={head}>
            <Static>
              {/* Ruff, face, grin, and a hat with bells on. */}
              <mesh position={[0, 0, 0]} scale={[1, 0.3, 1]} material={toon("#f4efe2")} castShadow>
                <sphereGeometry args={[0.5, 12, 8]} />
              </mesh>
              <mesh position={[0, 0.45, 0]} scale={[0.95, 1.05, 0.95]} material={face} castShadow>
                <sphereGeometry args={[0.43, 16, 12]} />
              </mesh>
              <mesh position={[0, 0.43, 0.42]} material={toon("#c8354a")}>
                <sphereGeometry args={[0.1, 10, 8]} />
              </mesh>
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh position={[s * 0.15, 0.57, 0.35]} scale={[1, 1.4, 0.5]} material={toon("#1d1426")}>
                    <sphereGeometry args={[0.065, 8, 6]} />
                  </mesh>
                  <mesh position={[s * 0.27, 0.38, 0.31]} scale={[1, 1, 0.3]} material={toon("#e58a92")}>
                    <sphereGeometry args={[0.09, 8, 6]} />
                  </mesh>
                  <mesh position={[s * 0.3, 0.98, 0]} rotation={[0, 0, -s * 0.75]} material={toon(s > 0 ? "#4c6fae" : "#b8425a")} castShadow>
                    <coneGeometry args={[0.24, 0.8, 10]} />
                  </mesh>
                  <mesh position={[s * 0.6, 1.24, 0]} material={toon("#f0c95a")}>
                    <sphereGeometry args={[0.095, 8, 6]} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 0.34, 0.33]} rotation={[0.15, 0, Math.PI]} material={toon("#7a1c33")}>
                <torusGeometry args={[0.2, 0.035, 6, 14, Math.PI]} />
              </mesh>
            </Static>
          </group>
        </group>
      </group>
      {/* The toy chest. */}
      <group position={piece.chest}>
        <Static>
          <Box at={[0, 0.42, 0]} size={[2.7, 0.84, 1.75]} c="#8a5a48" cast />
          <Box at={[0, 0.85, 0]} size={[2.4, 0.04, 1.45]} c="#2a1a24" />
          {[-1.1, 1.1].map((x) => (
            <Box key={x} at={[x, 0.42, 0]} size={[0.16, 0.88, 1.8]} c={BRASS} />
          ))}
          <mesh position={[-0.6, 0.95, 0.2]} material={toon("#c25a5a")} castShadow>
            <sphereGeometry args={[0.32, 12, 10]} />
          </mesh>
          <mesh position={[0.55, 0.95, 0.25]} rotation={[0.5, 0, 0.9]} material={toon("#6da35c")} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.9, 10]} />
          </mesh>
          {/* A bear's head: one button eye. */}
          <group position={[0.05, 1.05, 0.35]}>
            <mesh material={toon("#a8794e")} castShadow>
              <sphereGeometry args={[0.27, 12, 10]} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.2, 0.2, 0]} material={toon("#8a5f3c")}>
                <sphereGeometry args={[0.1, 8, 6]} />
              </mesh>
            ))}
            <mesh position={[0, -0.05, 0.22]} material={toon("#d3ab7c")}>
              <sphereGeometry args={[0.11, 8, 6]} />
            </mesh>
            <mesh position={[-0.1, 0.07, 0.24]} material={toon("#1b1020")}>
              <sphereGeometry args={[0.035, 6, 5]} />
            </mesh>
          </group>
        </Static>
        <group ref={chest} position={[0, 0.88, -0.86]}>
          <Static>
            <Box at={[0, 0.06, 0.86]} size={[2.74, 0.14, 1.8]} c="#a06c54" cast />
            {[-1.1, 1.1].map((x) => (
              <Box key={x} at={[x, 0.07, 0.86]} size={[0.16, 0.17, 1.84]} c={BRASS} />
            ))}
          </Static>
        </group>
      </group>
    </>
  );
}

function TrainCar({ piece, i }: { piece: TrainPiece; i: number }) {
  const body = useRef<RapierRigidBody>(null);
  const time = useRef(gameRefs.physTime);
  const at = (t: number) => {
    const c = carAt(piece, i, t);
    return { p: { x: c.x, y: piece.at[1], z: c.z }, q: { x: 0, y: Math.sin(c.yaw / 2), z: 0, w: Math.cos(c.yaw / 2) } };
  };
  useBeforePhysicsStep(() => {
    time.current = gameRefs.physTime;
    const n = at(gameRefs.physTime + PHYSICS_STEP);
    body.current?.setNextKinematicTranslation(n.p);
    body.current?.setNextKinematicRotation(n.q);
  });
  useKinematicTrack(body, time, at);
  const start = useMemo(() => carAt(piece, i, gameRefs.physTime), [piece, i]);
  const paint = ["#b8425a", "#4c6fae", "#6da35c", "#cda04a"][i % 4];
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[start.x, piece.at[1], start.z]} rotation={[0, start.yaw, 0]} {...BUMPER}>
      <CuboidCollider args={[0.36, 0.45, 0.62]} position={[0, 0.45, 0]} collisionGroups={OBSTACLE_GROUPS} />
      <group userData={{ noCam: true, noFade: true }}>
        <Static>
          <Box at={[0, 0.24, 0]} size={[0.62, 0.14, 1.25]} c="#3a2c44" cast />
          {[-0.4, 0.4].flatMap((z) => [-0.33, 0.33].map((x) => (
            <mesh key={`${x}${z}`} position={[x, 0.17, z]} rotation={[0, 0, Math.PI / 2]} material={toon(BRASS)}>
              <cylinderGeometry args={[0.17, 0.17, 0.07, 12]} />
            </mesh>
          )))}
          {i === 0 ? (
            <>
              <mesh position={[0, 0.56, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={toon(paint)} castShadow>
                <cylinderGeometry args={[0.25, 0.25, 0.8, 14]} />
              </mesh>
              <mesh position={[0, 0.56, 0.59]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
                <cylinderGeometry args={[0.27, 0.27, 0.06, 14]} />
              </mesh>
              <Box at={[0, 0.66, -0.38]} size={[0.6, 0.75, 0.46]} c="#4c6fae" cast />
              <Box at={[0, 1.07, -0.38]} size={[0.74, 0.08, 0.6]} c="#e6bf57" cast />
              <mesh position={[0, 0.93, 0.36]} material={toon("#3a2c44")} castShadow>
                <cylinderGeometry args={[0.13, 0.08, 0.36, 10]} />
              </mesh>
              {/* A face, like all the best engines. It isn't friendly. */}
              {[-0.09, 0.09].map((x) => (
                <mesh key={x} position={[x, 0.62, 0.625]} material={shining("#ffe48a")}>
                  <circleGeometry args={[0.045, 10]} />
                </mesh>
              ))}
              <Box at={[0, 0.46, 0.625]} size={[0.24, 0.03, 0.01]} c="#1b1020" />
            </>
          ) : (
            <>
              <Box at={[0, 0.5, 0]} size={[0.66, 0.42, 1.1]} c={paint} cast />
              <Box at={[0, 0.715, 0]} size={[0.54, 0.02, 0.98]} c="#2a1a24" />
              {/* The passengers. */}
              {(i === 1 ? ["#e8e0d0"] : i === 2 ? ["#a8794e", "#d79aa8"] : ["#c9d2f2"]).map((c, k, all) => (
                <group key={k} position={[0, 0.82, all.length > 1 ? k * 0.5 - 0.25 : 0]}>
                  <mesh material={toon(c)} castShadow>
                    <sphereGeometry args={[0.18, 10, 8]} />
                  </mesh>
                  {[-0.07, 0.07].map((x) => (
                    <mesh key={x} position={[x, 0.04, 0.16]} material={toon("#1b1020")}>
                      <sphereGeometry args={[0.03, 6, 5]} />
                    </mesh>
                  ))}
                </group>
              ))}
            </>
          )}
        </Static>
        {i === 0 && <Halo at={[0, 0.62, 0.85]} size={1.4} strength={0.45} />}
      </group>
    </RigidBody>
  );
}

export function Train({ piece }: { piece: TrainPiece }) {
  const track = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(Math.cos((i / 40) * Math.PI * 2) * piece.rx, 0, Math.sin((i / 40) * Math.PI * 2) * piece.rz)), true);
    // Two flat rails, painted on the carpet as good as.
    const rail = (off: number) => {
      const v: number[] = [];
      const idx: number[] = [];
      const n = 96;
      for (let i = 0; i <= n; i++) {
        const p = curve.getPoint(i / n);
        const t = curve.getTangent(i / n);
        for (const o of [off - 0.025, off + 0.025]) v.push(p.x - t.z * o, 0, p.z + t.x * o);
        if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const sleepers = Array.from({ length: 46 }, (_, i) => {
      const p = curve.getPointAt(i / 46);
      const t = curve.getTangentAt(i / 46);
      return { at: [p.x, 0.006, p.z] as Vec3, yaw: Math.atan2(t.x, t.z) };
    });
    return { rails: [rail(-0.24), rail(0.24)], sleepers };
  }, [piece]);
  return (
    <>
      <group position={piece.at}>
        <Static>
          {track.sleepers.map(({ at, yaw }, i) => (
            <mesh key={i} position={at} rotation={[0, yaw, 0]} material={toon("#7a5848")}>
              <boxGeometry args={[0.72, 0.008, 0.12]} />
            </mesh>
          ))}
          {track.rails.map((g, i) => (
            <mesh key={i} geometry={g} position={[0, 0.015, 0]} material={shining("#8f93ad")} />
          ))}
        </Static>
      </group>
      {Array.from({ length: piece.cars }, (_, i) => (
        <TrainCar key={i} piece={piece} i={i} />
      ))}
    </>
  );
}

/** The rocking horse, rocking. He faces +x. */
export function Horse() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 2.6) * 0.13;
  });
  const grey = toon("#cfc9d8");
  return (
    <group ref={g} userData={{ noCam: true, noFade: true }}>
      <Static>
        {[-0.34, 0.34].map((z) => (
          <mesh key={z} position={[0, 2.42, z]} rotation={[0, 0, Math.PI * 1.2]} material={toon("#b8425a")} castShadow>
            <torusGeometry args={[2.36, 0.055, 6, 22, Math.PI * 0.6]} />
          </mesh>
        ))}
        <mesh position={[0, 1.3, 0]} rotation={[0, 0, Math.PI / 2]} material={grey} castShadow>
          <capsuleGeometry args={[0.32, 0.8, 5, 12]} />
        </mesh>
        {[[-0.5, -0.26, -0.35], [-0.5, 0.26, -0.35], [0.5, -0.26, 0.35], [0.5, 0.26, 0.35]].map(([x, z, lean], i) => (
          <mesh key={i} position={[x + lean * 0.5, 0.72, z]} rotation={[0, 0, lean]} material={grey} castShadow>
            <cylinderGeometry args={[0.11, 0.07, 1.15, 8]} />
          </mesh>
        ))}
        <mesh position={[0.72, 1.75, 0]} rotation={[0, 0, -0.6]} material={grey} castShadow>
          <cylinderGeometry args={[0.17, 0.27, 0.95, 10]} />
        </mesh>
        <mesh position={[1.12, 2.1, 0]} rotation={[0, 0, 1.15]} material={grey} castShadow>
          <capsuleGeometry args={[0.16, 0.42, 4, 10]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0.88, 2.38, s * 0.1]} material={grey}>
              <coneGeometry args={[0.06, 0.22, 6]} />
            </mesh>
            <mesh position={[1.08, 2.18, s * 0.155]} material={toon("#1b1020")}>
              <sphereGeometry args={[0.045, 8, 6]} />
            </mesh>
          </group>
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0.78 - i * 0.12, 2.28 - i * 0.2, 0]} material={toon("#4a3b66")}>
            <sphereGeometry args={[0.14, 8, 6]} />
          </mesh>
        ))}
        <mesh position={[-0.86, 1.32, 0]} rotation={[0, 0, 0.5]} material={toon("#4a3b66")}>
          <coneGeometry args={[0.15, 0.95, 8]} />
        </mesh>
        <mesh position={[-0.02, 1.62, 0]} scale={[1.1, 0.35, 1]} material={toon("#b8425a")} castShadow>
          <sphereGeometry args={[0.34, 12, 8]} />
        </mesh>
      </Static>
    </group>
  );
}

const PANES: Vec2[] = [[-1.05, 2.15], [0, 2.15], [1.05, 2.15], [-1.05, 0.95], [1.05, 0.95]];
/** The dolls' house: Hollowmere itself, 3 feet across. Somebody's in. */
function DollsHouse() {
  const showcase = useContext(ShowcaseContext);
  const lamps = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = showcase ? 1e6 : sinceHaunt("jacked", gameRefs.physTime) - JACK.throw;
    lamps.current.forEach((m, i) => {
      if (!m) return;
      // The ball rattles down past each window in turn.
      const passing = t > 0 && t < JACK.rattle && Math.floor((t / JACK.rattle) * PANES.length) === i;
      m.visible = passing || i === (Math.floor(clock.elapsedTime / 4) * 3) % PANES.length;
    });
  });
  const wall = "#7a6a9a";
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Static>
        <Box at={[0, 1.5, 0]} size={[3.3, 3, 1.6]} c={wall} cast />
        {[0.5, 0.9, 1.3, 1.7, 2.1, 2.5].map((y) => (
          <Box key={y} at={[0, y, 0.81]} size={[3.3, 0.03, 0.02]} c="#66588a" />
        ))}
        <Box at={[0, 1.62, 0.84]} size={[3.4, 0.1, 0.1]} c="#4a3b66" />
        {/* The roof: two slopes, a gable in front, a chimney to one side. */}
        {[-1, 1].map((s) => (
          <Box key={s} at={[0, 3.42, s * 0.47]} size={[3.7, 0.12, 1.36]} rot={[s * 0.78, 0, 0]} c="#3f3a5c" cast />
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.64, 3, 0]} rotation={[0, (s * Math.PI) / 2, 0]} scale={[1, 1.12, 1]} material={toon(wall)}>
            <circleGeometry args={[0.8, 3, Math.PI / 2]} />
          </mesh>
        ))}
        <Box at={[0.75, 3.75, 0.15]} size={[0.5, 1.2, 0.5]} c="#8a5a50" cast />
        <Box at={[0.75, 4.33, 0.15]} size={[0.62, 0.12, 0.62]} c="#6d4540" />
        <Box at={[0.75, 4.4, 0.15]} size={[0.36, 0.02, 0.36]} c="#15101c" />
        {/* The front door's open. */}
        <Box at={[0, 0.42, 0.81]} size={[0.66, 0.84, 0.04]} c="#15101c" />
        <Box at={[-0.62, 0.42, 1]} size={[0.6, 0.84, 0.05]} rot={[0, -0.7, 0]} c="#b8425a" />
        <Box at={[0, 0.9, 0.84]} size={[0.9, 0.1, 0.12]} c="#e6dcc8" />
        {PANES.map(([x, y], i) => (
          <group key={i}>
            <Box at={[x, y, 0.82]} size={[0.62, 0.8, 0.04]} c="#e6dcc8" />
            <Box at={[x, y, 0.835]} size={[0.5, 0.68, 0.04]} c="#232044" />
          </group>
        ))}
      </Static>
      {PANES.map(([x, y], i) => (
        <mesh key={i} ref={(m) => void (lamps.current[i] = m)} position={[x, y, 0.862]} material={shining("#ffd98a")}>
          <planeGeometry args={[0.5, 0.68]} />
        </mesh>
      ))}
      <Static>
        {PANES.map(([x, y], i) => (
          <group key={i}>
            <Box at={[x, y, 0.868]} size={[0.035, 0.68, 0.01]} c="#e6dcc8" />
            <Box at={[x, y, 0.868]} size={[0.5, 0.035, 0.01]} c="#e6dcc8" />
          </group>
        ))}
      </Static>
      <Halo at={[0, 1.6, 1.3]} size={5} strength={0.28} />
    </group>
  );
}

export function NightProp({ item, size = 4 }: { item: HauntPropPiece["item"]; size?: number }) {
  if (item === "globe") return <Globe />;
  if (item === "bust") return <Bust />;
  if (item === "dollshouse") return <DollsHouse />;
  if (item === "nook") return <Nook size={size} />;
  return null;
}
