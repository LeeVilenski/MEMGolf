"use client";

// The inside of the Crooked Pheasant, drawn round whichever Pub hole is being
// played: oak-panelled walls with leaded windows on the west side, the bar
// along the north wall, the inglenook on the east wall, the front door to the
// south, black oak beams and pendant lamps overhead. The floor itself is the
// Terrain (giant boards: off the course is out of bounds).
//
// The room is lit by the pub clock (pubLook): daylight shafts through the
// windows at lunchtime, lamps and the fire after dark. Each area of the pub
// adds its own dressing near the course through AREA_DRESSING (see ./areas).
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { HoleDef, PubArea } from "../holes/types";
import { holeBox } from "../Course";
import { toon, toonMap } from "../materials";
import { canvasTexture, repeated } from "../textures";
import { leadedGlassTexture, oakTexture, plasterTexture, wainscotTexture } from "./textures";
import { pubAreaOf, type PubLook } from "./time";
import { HorseBrass, Pint, Regular, Stool } from "./Props";
import { AREA_DRESSING } from "./areas";
import { Static, asStatic } from "../Static";
import { GROUND_Y } from "../constants";
import { LampPool } from "./Shade";

/** Room size: half-widths in x and z (from the hole's centre) and ceiling height. */
export const ROOM = { halfX: 54, halfZ: 74, height: 30, wainscot: 9 };

export interface RoomFrame {
  /** Centre of the room (the hole's centre) and its walls. */
  cx: number;
  cz: number;
  west: number;
  east: number;
  north: number;
  south: number;
}

export function roomFrame(hole: HoleDef): RoomFrame {
  const b = holeBox(hole);
  const cx = hole.room?.cx ?? (Number.isFinite(b.x1) ? (b.x1 + b.x2) / 2 : 0);
  const cz = hole.room?.cz ?? (Number.isFinite(b.z1) ? (b.z1 + b.z2) / 2 : 0);
  return { cx, cz, west: cx - ROOM.halfX, east: cx + ROOM.halfX, north: cz - ROOM.halfZ, south: cz + ROOM.halfZ };
}

/** One wall: panelled oak up to the dado rail, timber-framed plaster above. `len` along the wall, facing +z locally. */
function WallFaceView({ len, holes = [] }: { len: number; holes?: { x: number; y: number; w: number; h: number }[] }) {
  const { wains, plaster } = useMemo(() => {
    const w = repeated(wainscotTexture(), len / 18, 1);
    const p = repeated(plasterTexture(), len / 22, (ROOM.height - ROOM.wainscot) / 22);
    return { wains: toonMap(w), plaster: toonMap(p) };
  }, [len]);
  // Plaster with window openings cut out of it.
  const geom = useMemo(() => {
    const top = ROOM.height - ROOM.wainscot;
    const s = new THREE.Shape([new THREE.Vector2(-len / 2, 0), new THREE.Vector2(len / 2, 0), new THREE.Vector2(len / 2, top), new THREE.Vector2(-len / 2, top)]);
    for (const o of holes) {
      const y = o.y - ROOM.wainscot;
      s.holes.push(new THREE.Path([new THREE.Vector2(o.x - o.w / 2, y), new THREE.Vector2(o.x + o.w / 2, y), new THREE.Vector2(o.x + o.w / 2, y + o.h), new THREE.Vector2(o.x - o.w / 2, y + o.h)]));
    }
    const g = new THREE.ShapeGeometry(s);
    // World-unit UVs: one plaster repeat per 22 units.
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + len / 2) / 22, uv.getY(i) / 22);
    return g;
  }, [len, holes]);
  const rail = toon("#2b170b");
  return (
    <group>
      <mesh position={[0, ROOM.wainscot / 2, 0]} material={wains} receiveShadow>
        <planeGeometry args={[len, ROOM.wainscot]} />
      </mesh>
      <mesh position={[0, ROOM.wainscot, 0]} geometry={geom} material={plaster} receiveShadow />
      {/* Dado rail and skirting. */}
      <mesh position={[0, ROOM.wainscot, 0.25]} material={rail}>
        <boxGeometry args={[len, 0.6, 0.5]} />
      </mesh>
      <mesh position={[0, 0.5, 0.2]} material={rail}>
        <boxGeometry args={[len, 1, 0.4]} />
      </mesh>
    </group>
  );
}

/** A wall (like WallFace) with a full-height doorway cut in it at `x` (along the wall). */
function DoorwayWallView({ len, door }: { len: number; door: { x: number; w: number; h: number } }) {
  const left = door.x - door.w / 2 + len / 2;
  const right = len / 2 - (door.x + door.w / 2);
  const plaster = useMemo(() => toonMap(repeated(plasterTexture(), door.w / 22, (ROOM.height - door.h) / 22)), [door]);
  return (
    <group>
      <group position={[-len / 2 + left / 2, 0, 0]}>
        <WallFace len={left} />
      </group>
      <group position={[len / 2 - right / 2, 0, 0]}>
        <WallFace len={right} />
      </group>
      <mesh position={[door.x, (ROOM.height + door.h) / 2, 0]} material={plaster} receiveShadow>
        <planeGeometry args={[door.w, ROOM.height - door.h]} />
      </mesh>
    </group>
  );
}

/** A deep leaded window in the west wall: glowing glass, oak frame and sill. */
function LeadedWindowView({ w, h, look }: { w: number; h: number; look: PubLook }) {
  const glass = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: repeated(leadedGlassTexture(), w / 4, h / 4), color: new THREE.Color(look.glass).multiplyScalar(0.35 + 0.75 * look.glassGlow), fog: false });
    return m;
  }, [w, h, look]);
  const oak = toon("#24130a");
  return (
    <group>
      <mesh position={[0, 0, -1.4]} material={glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* Reveal (the wall's thickness, just short of its face), mullion and transom. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * w) / 2, 0, -0.74]} material={toon("#d8c39a")}>
          <boxGeometry args={[0.3, h, 1.4]} />
        </mesh>
      ))}
      <mesh position={[0, h / 2, -0.76]} material={toon("#c9b38a")}>
        <boxGeometry args={[w, 0.3, 1.4]} />
      </mesh>
      <mesh position={[0, 0, -1.3]} material={oak}>
        <boxGeometry args={[0.6, h, 0.4]} />
      </mesh>
      <mesh position={[0, h * 0.18, -1.3]} material={oak}>
        <boxGeometry args={[w, 0.5, 0.4]} />
      </mesh>
      {/* Sill, with a pint and a plant pot on it. */}
      <mesh position={[0, -h / 2 - 0.3, 0.2]} material={toonMap(oakTexture())} castShadow receiveShadow>
        <boxGeometry args={[w + 2, 0.6, 3.2]} />
      </mesh>
      <Pint at={[w * 0.28, -h / 2, 0.4]} scale={1.4} full={0.35} />
      <mesh position={[-w * 0.3, -h / 2 + 1, 0.4]} material={toon("#b4532a")} castShadow>
        <cylinderGeometry args={[1, 0.75, 2, 10]} />
      </mesh>
      <mesh position={[-w * 0.3, -h / 2 + 2.6, 0.4]} material={toon("#4f7a35")} castShadow>
        <icosahedronGeometry args={[1.5, 0]} />
      </mesh>
    </group>
  );
}

/** Soft beams of daylight slanting in from the windows (transparent, additive). */
function LightShafts({ frame, look, windows }: { frame: RoomFrame; look: PubLook; windows: number[] }) {
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(look.sun),
        transparent: true,
        opacity: 0.09 * look.shafts,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    [look],
  );
  if (look.shafts <= 0) return null;
  // Each shaft runs from its window down and in across the floor.
  return (
    <group>
      {windows.map((z, i) => {
        const from = new THREE.Vector3(frame.west + 0.5, 19, z);
        const to = new THREE.Vector3(frame.west + 34, 0, z + 8);
        const mid = from.clone().add(to).multiplyScalar(0.5);
        const len = from.distanceTo(to);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q} material={mat} renderOrder={5}>
            <cylinderGeometry args={[7, 5, len, 4, 1, true]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Fire in a grate: flickering flames, embers glow and a warm light. Reused by the inglenook holes. */
export function Fire({ at, strength = 1, scale = 1 }: { at: [number, number, number]; strength?: number; scale?: number }) {
  const light = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const f = 0.8 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17.3) * 0.07 + Math.sin(t * 5.1) * 0.05;
    if (light.current) light.current.intensity = 140 * strength * f * scale * scale;
    if (flames.current)
      flames.current.children.forEach((c, i) => {
        const base = c.userData.h ?? (c.userData.h = c.scale.y);
        c.scale.y = base * (0.8 + Math.sin(t * (7 + i * 2.3) + i) * 0.2);
        c.rotation.z = Math.sin(t * (3.1 + i) + i * 2) * 0.12;
        c.rotation.x = Math.sin(t * (2.7 + i * 0.7) + i) * 0.1;
      });
  });
  if (strength <= 0) return null;
  return (
    <group position={at} scale={scale}>
      <pointLight ref={light} position={[0, 2.5, 1.5]} color="#ff9a4a" distance={60} decay={1.4} />
      {/* Fire dogs, then a stack of split logs crossed over the grate. */}
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]} material={toon("#1c1a18")}>
          <boxGeometry args={[0.18, 1, 2.4]} />
        </mesh>
      ))}
      {[
        [-0.7, 0.45, 0, 0.25, 0.48],
        [0.7, 0.45, 0, -0.25, 0.45],
        [0, 1.1, 0.2, Math.PI / 2 - 0.15, 0.4],
        [0.2, 1.05, -0.5, Math.PI / 2 + 0.3, 0.35],
      ].map(([x, y, z, turn, r], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, turn, Math.PI / 2]}>
          <mesh material={toon("#3a2414")} castShadow>
            <cylinderGeometry args={[r, r, 3.4, 8]} />
          </mesh>
          {/* Glowing cut ends. */}
          {[-1, 1].map((e) => (
            <mesh key={e} position={[0, e * 1.71, 0]} rotation={[e > 0 ? 0 : Math.PI, 0, 0]} material={EMBER}>
              <circleGeometry args={[r * 0.85, 8]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* The bed of embers. */}
      <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} material={EMBER}>
        <circleGeometry args={[1.9, 18]} />
      </mesh>
      {/* Licking flames: soft teardrops, deep orange outside and yellow in the heart. */}
      <group ref={flames} position={[0, 0.9, 0]}>
        {[
          [-0.7, 0, 0.9, 1.1, FLAME_OUTER],
          [0.65, 0.15, 0.8, 0.95, FLAME_OUTER],
          [0, -0.25, 1.1, 1.4, FLAME_OUTER],
          [-0.3, 0.1, 0.6, 0.95, FLAME_INNER],
          [0.35, -0.1, 0.55, 0.8, FLAME_INNER],
          [0, 0, 0.45, 1.1, FLAME_CORE],
        ].map(([x, z, w, h, m], i) => (
          <mesh key={i} position={[x as number, 0, z as number]} scale={[w as number, h as number, w as number]} geometry={FLAME_GEOM} material={m as THREE.Material} />
        ))}
      </group>
    </group>
  );
}

/** A flame's teardrop, turned on a lathe: round at the foot, licking up to a point. */
const FLAME_GEOM = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.55, 0.2],
    [0.72, 0.55],
    [0.62, 0.95],
    [0.4, 1.4],
    [0.18, 1.85],
    [0, 2.25],
  ].map(([r, y]) => new THREE.Vector2(r, y)),
  12,
);
const flameMat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const FLAME_OUTER = flameMat("#ff5a14", 0.75);
const FLAME_INNER = flameMat("#ff9a28", 0.8);
const FLAME_CORE = flameMat("#ffe27a", 0.9);
const EMBER = new THREE.MeshBasicMaterial({ color: "#ff5a1a", fog: false });

/** Big stone inglenook in the east wall, with a beam mantel, brasses and a copper kettle. */
function Inglenook({ look }: { look: PubLook }) {
  const stone = toon("#7d7266");
  const dark = toon("#1a120c");
  return (
    <group>
      <Static>
      {/* Chimney breast, the dark opening, the bressummer beam over it. */}
      <mesh position={[-3, 13, 0]} material={stone} receiveShadow castShadow>
        <boxGeometry args={[6, 26, 34]} />
      </mesh>
      <mesh position={[-0.05, 6, 0]} material={dark}>
        <boxGeometry args={[0.2, 12, 22]} />
      </mesh>
      <mesh position={[0.8, 12.8, 0]} material={toonMap(oakTexture())} castShadow>
        <boxGeometry args={[2.2, 2, 30]} />
      </mesh>
      {[-9, -3, 3, 9].map((z) => (
        <HorseBrass key={z} at={[2, 10.6, z]} rotation={Math.PI / 2} scale={1.3} />
      ))}
      {/* Hearth stone. */}
      <mesh position={[3, 0.15, 0]} material={toon("#5d554c")} receiveShadow>
        <boxGeometry args={[8, 0.3, 24]} />
      </mesh>
      {/* Copper kettle on the mantel shelf. */}
      <mesh position={[1.2, 14.6, -8]} material={toon("#c0703a")} castShadow>
        <sphereGeometry args={[1.4, 12, 10]} />
      </mesh>
      </Static>
      <Fire at={[-1, 0.3, 0]} strength={look.fire} scale={1.6} />
    </group>
  );
}

/** The bar along the north wall: counter, pumps, back-bar shelves of bottles, optics and a mirror. */
function BackBarView({ len, look }: { len: number; look: PubLook }) {
  const oak = toonMap(oakTexture());
  const top = toon("#3a1c0c");
  const bottles = useMemo(() => {
    const cs = ["#2e6b3a", "#7a3a1a", "#c9a24a", "#3a4a7a", "#e8e0d0", "#8a1f2a"];
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 70 }, (_, i) => ({ x: -len / 2 + 4 + rnd() * (len - 8), shelf: i % 3, c: cs[Math.floor(rnd() * cs.length)], h: 2 + rnd() * 1.6 }));
  }, [len]);
  const mirror = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#6c5a48").multiplyScalar(0.7 + look.lamps * 0.5), fog: true }), [look]);
  return (
    <group>
      {/* Back-bar: mirror, shelves and bottles against the wall. */}
      <mesh position={[0, 15, 0.3]} material={mirror}>
        <planeGeometry args={[len - 6, 9]} />
      </mesh>
      {[0, 1, 2].map((s) => (
        <mesh key={s} position={[0, 11 + s * 4, 1.2]} material={oak} castShadow>
          <boxGeometry args={[len - 4, 0.4, 2.4]} />
        </mesh>
      ))}
      {bottles.map((b, i) => (
        <mesh key={i} position={[b.x, 11.2 + b.shelf * 4 + b.h / 2, 1.2]} material={toon(b.c)}>
          <cylinderGeometry args={[0.4, 0.45, b.h, 8]} />
        </mesh>
      ))}
      {/* The counter, a floor's length out from the wall. */}
      <mesh position={[0, 5.5, 13]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[len - 2, 11, 6]} />
      </mesh>
      <mesh position={[0, 11.25, 13.4]} material={top} castShadow receiveShadow>
        <boxGeometry args={[len, 0.5, 7.4]} />
      </mesh>
      {/* Brass foot rail. */}
      <mesh position={[0, 1.4, 16.8]} rotation={[0, 0, Math.PI / 2]} material={toon("#d6a83e")}>
        <cylinderGeometry args={[0.3, 0.3, len - 2, 8]} />
      </mesh>
      {/* Hand pumps. */}
      {[-6, -2, 2, 6].map((x, i) => (
        <group key={x} position={[x, 11.5, 12]}>
          <mesh position={[0, 1.6, 0]} material={toon("#e8dcc0")}>
            <cylinderGeometry args={[0.35, 0.45, 3.2, 10]} />
          </mesh>
          <mesh position={[0, 3.9, 0]} rotation={[0.25, 0, 0]} material={toon(["#2b170b", "#5a1a1a", "#1a2a4a", "#2b170b"][i])}>
            <cylinderGeometry args={[0.3, 0.35, 3, 8]} />
          </mesh>
          <mesh position={[0, 4.4, 0.7]} material={toon(["#d9a44a", "#e8e0d0", "#c84a2a", "#4a8a3a"][i])}>
            <boxGeometry args={[1.1, 1.4, 0.1]} />
          </mesh>
        </group>
      ))}
      {/* Bar stools. */}
      {[-18, -10, 10, 18].map((x) => (
        <Stool key={x} at={[x, 0, 20]} height={8} />
      ))}
    </group>
  );
}

/** Heavy front door with a fanlight, in the south wall. */
function FrontDoorView({ look }: { look: PubLook }) {
  const oak = toonMap(oakTexture());
  const fan = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(look.glass).multiplyScalar(0.4 + 0.7 * look.glassGlow), fog: false }), [look]);
  return (
    <group>
      <mesh position={[0, 8.5, -0.15]} material={oak}>
        <boxGeometry args={[11, 17, 0.6]} />
      </mesh>
      {[-1, 1].flatMap((s) => [5, 12].map((y) => (
        <mesh key={`${s}${y}`} position={[s * 4.3, y, 0.2]} material={toon("#1a1a1a")}>
          <boxGeometry args={[2.4, 0.4, 0.3]} />
        </mesh>
      )))}
      <mesh position={[-3.8, 8.5, 0.4]} material={toon("#d6a83e")}>
        <sphereGeometry args={[0.5, 10, 8]} />
      </mesh>
      <mesh position={[0, 19.2, -0.18]} material={fan}>
        <circleGeometry args={[5.5, 16, 0, Math.PI]} />
      </mesh>
      <mesh position={[0, 10.5, -0.35]} material={toon("#24130a")}>
        <boxGeometry args={[13, 21, 0.3]} />
      </mesh>
    </group>
  );
}

/** Ceiling, beams and pendant lamps. Hidden when the camera rises above it (the overview). */
function Ceiling({ frame, look }: { frame: RoomFrame; look: PubLook }) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    if (group.current) group.current.visible = camera.position.y < ROOM.height - 1.5;
  });
  const beam = toonMap(oakTexture());
  const plaster = useMemo(() => toonMap(repeated(plasterTexture(), 2, 2), "#c9b088"), []);
  const bulb = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd08a").multiplyScalar(0.35 + look.lamps * 0.9), fog: false }), [look]);
  const lamps = PENDANTS.map(([x, z]): [number, number] => [frame.cx + x, frame.cz + z]);
  const beams = Array.from({ length: 11 }, (_, i) => frame.north + 7 + i * ((frame.south - frame.north - 14) / 10));
  return (
    <group ref={group}>
      <Static>
        <mesh position={[frame.cx, ROOM.height, frame.cz]} rotation={[Math.PI / 2, 0, 0]} material={plaster}>
          <planeGeometry args={[ROOM.halfX * 2, ROOM.halfZ * 2]} />
        </mesh>
        {/* Spine beam and joists. */}
        <mesh position={[frame.cx, ROOM.height - 1.4, frame.cz]} material={beam} castShadow>
          <boxGeometry args={[3, 2.8, ROOM.halfZ * 2]} />
        </mesh>
        {beams.map((z, i) => (
          <mesh key={i} position={[frame.cx, ROOM.height - 0.9, z]} material={beam}>
            <boxGeometry args={[ROOM.halfX * 2, 1.8, 2]} />
          </mesh>
        ))}
        {beams.filter((_, i) => i % 2).map((z, i) => (
          <HorseBrass key={i} at={[frame.cx + 1.6, ROOM.height - 3.4, z]} rotation={Math.PI / 2} scale={1.2} />
        ))}
        {lamps.map(([x, z], i) => (
          <group key={i} position={[x, ROOM.height, z]}>
            <mesh position={[0, -3, 0]} material={toon("#1a1a1a")}>
              <cylinderGeometry args={[0.06, 0.06, 6, 4]} />
            </mesh>
            <mesh position={[0, -6.4, 0]} material={toon("#2e4a2e")}>
              <coneGeometry args={[2, 1.6, 12, 1, true]} />
            </mesh>
            <mesh position={[0, -7, 0]} material={bulb}>
              <sphereGeometry args={[0.7, 10, 8]} />
            </mesh>
          </group>
        ))}
      </Static>
    </group>
  );
}

/** The light in each part of the pub: its lamps (offsets from the room's centre), their colour, and how bright they pool on the floor. */
interface AreaLight {
  lamps: { x: number; z: number; colour: string; power: number }[];
  pool: string;
  poolStrength: number;
}

const AREA_LIGHT: Record<PubArea, AreaLight> = {
  // The snug: firelight from the hearth side, daylight from the windows opposite.
  front: { lamps: [{ x: 18, z: 6, colour: "#ff9a4a", power: 1.6 }], pool: "#ffb060", poolStrength: 0.5 },
  // The bar: bright and brassy, lit along the counter.
  bar: {
    lamps: [
      { x: -14, z: -20, colour: "#ffd089", power: 1.5 },
      { x: 14, z: -20, colour: "#ffd089", power: 1.5 },
    ],
    pool: "#ffd48a",
    poolStrength: 0.6,
  },
  // The games room: dim, so the lit tables stand out.
  games: { lamps: [{ x: 0, z: -24, colour: "#ffb870", power: 0.7 }], pool: "#ffb45e", poolStrength: 0.55 },
  // Darts and the machines: warm on one side, the jukebox's glow on the other.
  corner: {
    lamps: [
      { x: -16, z: -14, colour: "#ff6f9c", power: 0.9 },
      { x: 16, z: 14, colour: "#ffc27a", power: 1.1 },
    ],
    pool: "#ff9c66",
    poolStrength: 0.5,
  },
  cellar: { lamps: [], pool: "#ffc27a", poolStrength: 0 },
  // After hours: a few low lamps.
  garden: {
    lamps: [
      { x: -16, z: -16, colour: "#ffc27a", power: 1 },
      { x: 16, z: 14, colour: "#ffb066", power: 1 },
    ],
    pool: "#ffb866",
    poolStrength: 0.6,
  },
};

/** Where the pendant lamps hang, from the room's centre. */
const PENDANTS: [number, number][] = [-24, 0, 24].flatMap((x) => [-36, -12, 12, 36].map((z): [number, number] => [x, z]));

/** Lamplight: a warm light or two that suit the room, and the pools the pendant lamps throw on the floor. */
function LampLights({ frame, look, area }: { frame: RoomFrame; look: PubLook; area: PubArea }) {
  const light = AREA_LIGHT[area];
  // (Even at lunchtime the lamps are lit in the dark corners.)
  const up = 0.35 + 0.65 * look.lamps;
  return (
    <>
      {light.lamps.map((l, i) => (
        <pointLight key={i} position={[frame.cx + l.x, ROOM.height - 8, frame.cz + l.z]} color={l.colour} intensity={260 * up * l.power} distance={70} decay={1.3} />
      ))}
      <Static key={`${frame.cx}|${frame.cz}|${area}|${look.pubTime}`}>
        {PENDANTS.map(([x, z]) => (
          <LampPool key={`${x}|${z}`} at={[frame.cx + x, GROUND_Y + 0.02, frame.cz + z]} radius={13} colour={light.pool} strength={+(light.poolStrength * up).toFixed(2)} />
        ))}
      </Static>
    </>
  );
}

/** Background regulars: a few about the bar at lunchtime, packed by evening. */
function Crowd({ frame, look }: { frame: RoomFrame; look: PubLook }) {
  const people = useMemo(() => {
    const n = Math.round(look.crowd * 12);
    const coats = ["#3c4a5c", "#5c3c3c", "#4a5a3a", "#6a5a4a", "#2e2e3a", "#7a6a3a"];
    // Along the bar, a few by the windows and the door: always well clear of the course.
    const slots: [number, number, number][] = [
      [frame.cx - 22, frame.north + 24, Math.PI],
      [frame.cx + 24, frame.north + 25, Math.PI + 0.3],
      [frame.cx - 6, frame.north + 26, Math.PI - 0.2],
      [frame.cx + 8, frame.north + 25, Math.PI],
      [frame.west + 10, frame.cz - 34, Math.PI / 2],
      [frame.east - 12, frame.cz + 40, -Math.PI / 2],
      [frame.cx - 32, frame.north + 22, Math.PI + 0.5],
      [frame.cx + 34, frame.north + 23, Math.PI - 0.5],
      [frame.west + 11, frame.cz + 32, Math.PI / 2 + 0.3],
      [frame.cx + 18, frame.south - 10, 0],
      [frame.cx - 18, frame.south - 11, 0.2],
      [frame.east - 10, frame.cz - 40, -Math.PI / 2],
    ];
    return slots.slice(0, n).map((s, i) => ({ s, coat: coats[i % coats.length], i }));
  }, [frame, look]);
  return (
    <>
      {people.map(({ s, coat, i }) => (
        <Regular key={i} at={[s[0], 0, s[1]]} rotation={s[2]} coat={coat} seed={i} />
      ))}
    </>
  );
}

/** Areas that aren't in the main room, so draw their own room in their dressing. */
const OWN_ROOM = new Set<PubArea>(["cellar"]);

/** The whole room round a Pub hole. */
/** Rain running down the outside of a window (the last two holes: nobody's in a hurry to leave). */
function RainOnGlass({ w, h }: { w: number; h: number }) {
  const maps = useMemo(
    () =>
      [0, 1].map((n) => {
        const m = canvasTexture(`pub:rain${n}`, 128, 128, (ctx) => {
          ctx.clearRect(0, 0, 128, 128);
          ctx.lineCap = "round";
          for (let i = 0; i < 16; i++) {
            const x = (i * 37 + n * 19) % 128;
            const y = (i * 53 + n * 31) % 100;
            const l = 10 + ((i * 7) % 18);
            ctx.strokeStyle = "rgba(200,220,240,0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + l);
            ctx.stroke();
            ctx.fillStyle = "rgba(235,245,255,0.9)";
            ctx.beginPath();
            ctx.arc(x, y + l, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }).clone();
        m.wrapS = m.wrapT = THREE.RepeatWrapping;
        m.repeat.set(w / 6, h / 6);
        m.needsUpdate = true;
        return m;
      }),
    [w, h],
  );
  useFrame(({ clock }) => {
    maps.forEach((m, i) => (m.offset.y = (clock.elapsedTime * (0.16 + i * 0.13)) % 1));
  });
  return (
    <>
      {maps.map((m, i) => (
        <mesh key={i} position={[0, 0, -1.36 + i * 0.03]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={m} transparent opacity={0.8} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </>
  );
}

export default function PubRoom({ hole, look }: { hole: HoleDef; look: PubLook }) {
  const frame = useMemo(() => roomFrame(hole), [hole]);
  const area = hole.pubArea ?? pubAreaOf(hole.number);
  const Dressing = AREA_DRESSING[area];
  // The cellar and the kitchen are rooms of their own (below and behind the bar): their dressing draws them.
  if (OWN_ROOM.has(area)) return Dressing ? <Dressing hole={hole} look={look} frame={frame} /> : null;
  const lenX = ROOM.halfX * 2;
  const lenZ = ROOM.halfZ * 2;
  const windows = [frame.cz - 40, frame.cz - 8, frame.cz + 24];
  const winH = 12;
  const winW = 16;
  return (
    <group>
      {/* North wall: the bar. */}
      <group position={[frame.cx, 0, frame.north]}>
        <WallFace len={lenX} />
        <BackBar len={lenX * 0.7} look={look} />
      </group>
      {/* South wall: the front door. */}
      <group position={[frame.cx, 0, frame.south]} rotation={[0, Math.PI, 0]}>
        {hole.room?.doorway ? (
          // Wall-local x runs the other way (the wall is turned to face the room).
          <DoorwayWall len={lenX} door={{ ...hole.room.doorway, x: frame.cx - hole.room.doorway.x }} />
        ) : (
          <>
            <WallFace len={lenX} />
            <group position={[8, 0, 0.3]}>
              <FrontDoor look={look} />
            </group>
          </>
        )}
      </group>
      {/* West wall: the leaded windows. */}
      <group position={[frame.west, 0, frame.cz]} rotation={[0, Math.PI / 2, 0]}>
        <WallFace len={lenZ} holes={windows.map((z) => ({ x: frame.cz - z, y: 13, w: winW, h: winH }))} />
        {windows.map((z) => (
          <group key={z} position={[frame.cz - z, 13 + winH / 2, 0]}>
            <LeadedWindow w={winW} h={winH} look={look} />
            {hole.number >= 17 && <RainOnGlass w={winW} h={winH} />}
          </group>
        ))}
      </group>
      {/* East wall: the inglenook. */}
      <group position={[frame.east, 0, frame.cz]} rotation={[0, -Math.PI / 2, 0]}>
        <WallFace len={lenZ} />
        <group rotation={[0, -Math.PI / 2, 0]} position={[10, 0, 3]}>
          <Inglenook look={look} />
        </group>
      </group>
      <LightShafts frame={frame} look={look} windows={windows} />
      <Ceiling frame={frame} look={look} />
      <LampLights frame={frame} look={look} area={area} />
      <Crowd frame={frame} look={look} />
      {Dressing && <Dressing hole={hole} look={look} frame={frame} />}
    </group>
  );
}

// Furniture that never moves (see Static.tsx).
const WallFace = asStatic(WallFaceView);
const DoorwayWall = asStatic(DoorwayWallView);
export const LeadedWindow = asStatic(LeadedWindowView);
const BackBar = asStatic(BackBarView);
const FrontDoor = asStatic(FrontDoorView);
