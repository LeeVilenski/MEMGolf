"use client";

// Set dressing for the Pub's cellar and kitchen (holes 13-15). Everything here
// is decoration only: the holes give it walls where it needs collision.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { Vec2, Vec3 } from "../holes/types";
import { toon, toonMap } from "../materials";
import { repeated } from "../textures";
import { BarrelMesh } from "../Contraptions";
import { Static, asStatic } from "../Static";
import { CatMesh } from "./CellarPieces";
import {
  cellarWallTexture,
  chalkTexture,
  cupboardTexture,
  cellarFlagsTexture,
  quarryTileTexture,
  steelTexture,
  ticketTexture,
  tileTexture,
} from "./cellarTextures";

export type CellarItem =
  | "pubroom"
  | "barrelrack"
  | "sidebarrel"
  | "winerack"
  | "gascylinders"
  | "beerlines"
  | "bulb"
  | "landlordlegs"
  | "chalkboard"
  | "spider"
  | "sleepycat"
  | "drain"
  | "steelslide"
  | "hob"
  | "pans"
  | "yorkshire"
  | "tickets"
  | "chefhat"
  | "radio"
  | "heatlamps"
  | "sinkunit"
  | "cupboards"
  | "ladle"
  | "fryingpan"
  | "panrack"
  | "choppingboard"
  | "potatoes"
  | "barcounter"
  | "splash";

/** One piece of cellar or kitchen dressing (decoration only). */
export interface CellarSpec {
  item: CellarItem;
  at: Vec3;
  rotation?: number;
  scale?: number;
  /** Width/depth or length, depending on the item. */
  size?: Vec2;
  height?: number;
  variant?: string;
  text?: string;
}

type P = { piece: CellarSpec };

const steelMat = () => new THREE.MeshStandardMaterial({ color: "#c3ccd2", metalness: 0.4, roughness: 0.3 });

export function CellarProp({ piece }: P) {
  const at = piece.at;
  const rot = piece.rotation ?? 0;
  const s = piece.scale ?? 1;
  const inner = (() => {
    switch (piece.item) {
      case "pubroom":
        return <Room piece={piece} />;
      case "barrelrack":
        return <BarrelRack piece={piece} />;
      case "sidebarrel":
        return <SideBarrel piece={piece} />;
      case "winerack":
        return <WineRack piece={piece} />;
      case "gascylinders":
        return <GasCylinders />;
      case "beerlines":
        return <BeerLines piece={piece} />;
      case "bulb":
        return <Bulb piece={piece} />;
      case "landlordlegs":
        return <LandlordLegs />;
      case "chalkboard":
        return <Chalkboard piece={piece} />;
      case "spider":
        return <Spider />;
      case "sleepycat":
        return <SleepyCat />;
      case "drain":
        return <Drain piece={piece} />;
      case "steelslide":
        return <SlideFrame piece={piece} />;
      case "hob":
        return <Hob piece={piece} />;
      case "pans":
        return <Pans piece={piece} />;
      case "yorkshire":
        return <Yorkshire />;
      case "tickets":
        return <Tickets piece={piece} />;
      case "chefhat":
        return <ChefHat />;
      case "radio":
        return <Radio />;
      case "heatlamps":
        return <HeatLamps piece={piece} />;
      case "sinkunit":
        return <SinkUnit piece={piece} />;
      case "cupboards":
        return <Cupboards piece={piece} />;
      case "ladle":
        return <Ladle />;
      case "fryingpan":
        return <FryingPan />;
      case "panrack":
        return <PanRack piece={piece} />;
      case "choppingboard":
        return <ChoppingBoard piece={piece} />;
      case "potatoes":
        return <Potatoes />;
      case "barcounter":
        return <BarCounter piece={piece} />;
      case "splash":
        return <Splash piece={piece} />;
    }
    return null;
  })();
  return (
    <group position={at} rotation={[0, rot, 0]} scale={s}>
      {inner}
    </group>
  );
}

// ---------------------------------------------------------------- rooms

/**
 * The room around a hole: a floor over the ground (flagstones in the cellar,
 * quarry tiles in the kitchen) and four walls. `size` = inside width x depth,
 * `height` = wall height, `variant` = "cellar" | "kitchen". `at.y` = floor level.
 */
function Room({ piece }: P) {
  const [w, d] = piece.size ?? [30, 40];
  const h = piece.height ?? 20;
  const kitchen = piece.variant === "kitchen";
  const floorMat = useMemo(() => {
    const t = repeated(kitchen ? quarryTileTexture() : cellarFlagsTexture(), w / (kitchen ? 2.4 : 4), d / (kitchen ? 2.4 : 4));
    return toonMap(t, kitchen ? "#b9aaa0" : "#6a655d");
  }, [w, d, kitchen]);
  const t = 0.6;
  const walls: { pos: [number, number, number]; len: number; ry: number }[] = [
    { pos: [0, 0, -d / 2 - t / 2], len: w + 2 * t, ry: 0 },
    { pos: [0, 0, d / 2 + t / 2], len: w + 2 * t, ry: Math.PI },
    { pos: [-w / 2 - t / 2, 0, 0], len: d, ry: Math.PI / 2 },
    { pos: [w / 2 + t / 2, 0, 0], len: d, ry: -Math.PI / 2 },
  ];
  const tileH = kitchen ? 7 : h;
  const ceiling = useMemo(() => toon(kitchen ? "#d8d0bd" : "#3b2c20"), [kitchen]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} material={floorMat} receiveShadow>
        <planeGeometry args={[w + 2 * t, d + 2 * t]} />
      </mesh>
      {walls.map((wl, i) => (
        <group key={i} position={wl.pos} rotation={[0, wl.ry, 0]}>
          <RoomWall len={wl.len} h={tileH} y={0} t={t} kind={kitchen ? "tiles" : "stone"} />
          {kitchen && <RoomWall len={wl.len} h={h - tileH} y={tileH} t={t} kind="paint" />}
          <mesh position={[0, 0.25, -t / 2 - 0.03]} material={toon(kitchen ? "#3b3b3e" : "#2e2820")}>
            <boxGeometry args={[wl.len, 0.5, 0.06]} />
          </mesh>
        </group>
      ))}
      {/* The ceiling: seen from below only, so the camera can always look down in from above. */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]} material={ceiling}>
        <planeGeometry args={[w + 2 * t, d + 2 * t]} />
      </mesh>
      {!kitchen && <Joists w={w} d={d} h={h} />}
    </group>
  );
}

/** One wall, its texture tiled at a fixed size whatever its length. Faces -z locally (into the room). */
function RoomWall({ len, h, y, t, kind }: { len: number; h: number; y: number; t: number; kind: "stone" | "tiles" | "paint" }) {
  const mat = useMemo(() => {
    if (kind === "stone") return toonMap(repeated(cellarWallTexture(), len / 4, h / 4), "#bdb5a6");
    if (kind === "tiles") return toonMap(repeated(tileTexture(), len / 1.6, h / 1.6));
    return toon("#e8dcc0");
  }, [kind, len, h]);
  if (h <= 0) return null;
  return (
    <mesh position={[0, y + h / 2, 0]} material={mat} receiveShadow>
      <boxGeometry args={[len, h, t]} />
    </mesh>
  );
}

const JOIST_AT = new THREE.Vector3();

/** Heavy oak joists under the ceiling (the bar's floor above). Hidden when the camera rises among them (the overview). */
function Joists({ w, d, h }: { w: number; d: number; h: number }) {
  const n = Math.max(3, Math.floor(d / 4));
  const group = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const g = group.current;
    if (g) g.visible = camera.position.y < g.getWorldPosition(JOIST_AT).y + h - 1.4;
  });
  return (
    <group ref={group}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[0, h - 0.4, -d / 2 + ((i + 0.5) * d) / n]} material={toon("#4a3220")}>
          <boxGeometry args={[w, 0.8, 0.7]} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- cellar

/**
 * A timber rack of barrels lying on their sides, two high. `size` = length
 * (local x) x depth (local z, the barrels' axis). Drawn over the hole's walls.
 * `variant` "gap:x" leaves a space at local x for a barrel you can roll through.
 */
function BarrelRack({ piece }: P) {
  const [len, dep] = piece.size ?? [8, 1.3];
  const h = piece.height ?? 1.05;
  const r = h / 2 - 0.04;
  const gaps = (piece.variant ?? "")
    .split(",")
    .filter((g) => g.startsWith("gap:"))
    .map((g) => Number(g.slice(4)));
  const n = Math.max(1, Math.floor(len / (r * 2 + 0.06)));
  const pitch = len / n;
  const xs = Array.from({ length: n }, (_, i) => -len / 2 + pitch * (i + 0.5)).filter((x) => gaps.every((g) => Math.abs(x - g) > pitch * 0.8));
  const wood = toon("#4b3019");
  return (
    <group>
      {xs.map((x, i) => (
        <group key={i}>
          <group position={[x, r + 0.06, -dep / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <BarrelMesh radius={r} height={dep} seed={i * 1.7} />
          </group>
          <group position={[x, r * 3 + 0.12, -dep / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <BarrelMesh radius={r * 0.95} height={dep * 0.95} seed={i * 2.3 + 1} />
          </group>
        </group>
      ))}
      {/* stillage timbers the barrels rest on */}
      {[-dep * 0.35, dep * 0.35].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.04, z]} material={wood} castShadow>
            <boxGeometry args={[len, 0.08, 0.14]} />
          </mesh>
          <mesh position={[0, r * 2 + 0.09, z]} material={wood} castShadow>
            <boxGeometry args={[len, 0.07, 0.12]} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: Math.floor(len / 2) + 1 }, (_, i) => -len / 2 + (i * len) / Math.floor(len / 2)).map((x) =>
        [-dep / 2, dep / 2].map((z) => (
          <mesh key={`${x}${z}`} position={[x, r * 2 + 0.2, z]} material={wood} castShadow>
            <boxGeometry args={[0.12, r * 4 + 0.4, 0.12]} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** An empty barrel on its side that you can roll through. `size` = [length, radius]; local z is its axis. */
function SideBarrel({ piece }: P) {
  const [len, rad] = piece.size ?? [1.4, 0.45];
  const staves = useMemo(() => {
    const m = toon("#7a4c26").clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  const dark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#140d08", side: THREE.BackSide }), []);
  return (
    <group position={[0, rad - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh material={staves} castShadow>
        <cylinderGeometry args={[rad * 1.06, rad * 1.06, len, 24, 1, true]} />
      </mesh>
      <mesh material={dark}>
        <cylinderGeometry args={[rad, rad, len * 0.98, 24, 1, true]} />
      </mesh>
      {[-0.42, -0.2, 0.2, 0.42].map((f) => (
        <mesh key={f} position={[0, f * len, 0]} material={toon("#2f2f35")}>
          <cylinderGeometry args={[rad * 1.1, rad * 1.1, 0.06, 24, 1, true]} />
        </mesh>
      ))}
    </group>
  );
}

/** Dusty wine bottles in a wall rack. `size` = [width, height]. */
function WineRack({ piece }: P) {
  const [w, h] = piece.size ?? [2.4, 1.6];
  const cols = Math.floor(w / 0.3);
  const rows = Math.floor(h / 0.3);
  const glass = ["#1f3b22", "#2b2216", "#3a1820"];
  return (
    <group>
      <mesh position={[0, h / 2, -0.05]} material={toon("#3d2715")}>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.1]} />
      </mesh>
      {Array.from({ length: rows }, (_, j) =>
        Array.from({ length: cols }, (_, i) => {
          const k = (i * 7 + j * 3) % 11;
          if (k === 4) return null; // a few gaps where bottles were drunk
          return (
            <group key={`${i}:${j}`} position={[-w / 2 + 0.15 + i * 0.3, 0.15 + j * 0.3, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh material={toon(glass[k % 3])}>
                <cylinderGeometry args={[0.09, 0.09, 0.4, 8]} />
              </mesh>
              <mesh position={[0, 0.27, 0]} material={toon("#d8d1c0")}>
                <cylinderGeometry args={[0.035, 0.05, 0.14, 6]} />
              </mesh>
            </group>
          );
        }),
      )}
    </group>
  );
}

function GasCylinders() {
  const cols = ["#3e5f3a", "#3c3f44", "#3e5f3a"];
  return (
    <group>
      {cols.map((c, i) => (
        <group key={i} position={[i * 0.55 - 0.55, 0, (i % 2) * 0.15]}>
          <mesh position={[0, 0.85, 0]} material={toon(c)} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 1.6, 16]} />
          </mesh>
          <mesh position={[0, 1.68, 0]} material={toon(c)} castShadow>
            <sphereGeometry args={[0.24, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 1.95, 0]} material={toon("#b8a46a")}>
            <cylinderGeometry args={[0.05, 0.07, 0.22, 8]} />
          </mesh>
          <mesh position={[0, 1.15, 0]} material={toon("#d8d2c0")}>
            <cylinderGeometry args={[0.245, 0.245, 0.2, 16]} />
          </mesh>
        </group>
      ))}
      {/* the chain holding them to the wall */}
      <mesh position={[0, 1.4, -0.22]} material={toon("#5a5a5e")}>
        <boxGeometry args={[1.8, 0.05, 0.05]} />
      </mesh>
    </group>
  );
}

/** Beer lines: a bundle of coloured pipes running along a wall and up through the ceiling. `size` = [length, height]. */
function BeerLines({ piece }: P) {
  const [len, h] = piece.size ?? [6, 2.6];
  const cols = ["#e2e2e2", "#c8352d", "#2d6bc8", "#e2e2e2", "#d7a32b"];
  return (
    <group>
      {cols.map((c, i) => (
        <group key={i}>
          <mesh position={[0, h - i * 0.07, i * 0.02]} rotation={[0, 0, Math.PI / 2]} material={toon(c)}>
            <cylinderGeometry args={[0.03, 0.03, len, 6]} />
          </mesh>
          <mesh position={[len / 2 - i * 0.08, h + 0.6 - i * 0.035, i * 0.02]} material={toon(c)}>
            <cylinderGeometry args={[0.03, 0.03, 1.2 + i * 0.07, 6]} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: Math.floor(len / 1.5) }, (_, i) => (
        <mesh key={i} position={[-len / 2 + 0.75 + i * 1.5, h - 0.14, 0.03]} material={toon("#5a5a5e")}>
          <boxGeometry args={[0.06, 0.42, 0.12]} />
        </mesh>
      ))}
    </group>
  );
}

/** A bare bulb on a flex, swinging gently, lighting the cellar. `height` = how far up the flex is fixed. */
function Bulb({ piece }: P) {
  const g = useRef<THREE.Group>(null);
  const top = piece.height ?? 4;
  const drop = 1.3;
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff1b8" }), []);
  const halo = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffd77a", transparent: true, opacity: 0.18, depthWrite: false }), []);
  const seed = (piece.at[0] * 3.1 + piece.at[2] * 1.7) % 6;
  useFrame(({ clock }) => {
    if (g.current) {
      const t = clock.elapsedTime + seed;
      g.current.rotation.z = Math.sin(t * 1.3) * 0.12;
      g.current.rotation.x = Math.sin(t * 0.9) * 0.06;
    }
  });
  return (
    <group position={[0, top, 0]}>
      <group ref={g}>
        <mesh position={[0, -drop / 2, 0]} material={toon("#222")}>
          <cylinderGeometry args={[0.012, 0.012, drop, 4]} />
        </mesh>
        <mesh position={[0, -drop - 0.02, 0]} material={toon("#3a3226")}>
          <cylinderGeometry args={[0.05, 0.06, 0.1, 8]} />
        </mesh>
        <mesh position={[0, -drop - 0.15, 0]} material={glow}>
          <sphereGeometry args={[0.11, 12, 10]} />
        </mesh>
        <mesh position={[0, -drop - 0.15, 0]} material={halo}>
          <sphereGeometry args={[0.45, 12, 10]} />
        </mesh>
        <pointLight position={[0, -drop - 0.3, 0]} color={piece.variant ?? "#ffd28a"} intensity={9} distance={11} decay={1.6} />
      </group>
    </group>
  );
}

/** The landlord on the cellar steps: just a giant pair of legs in cords and boots, shifting about. */
function LandlordLegs() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.children[0].rotation.x = Math.sin(t * 0.7) * 0.05;
      g.current.children[1].rotation.x = -Math.sin(t * 0.7) * 0.05;
    }
  });
  const cords = toon("#6b5a3a");
  const boot = toon("#2a1c12");
  return (
    <group ref={g}>
      {[-0.55, 0.55].map((x, i) => (
        <group key={x} position={[x, 0, i * 0.4]}>
          <mesh position={[0, 0.25, 0.2]} material={boot} castShadow>
            <boxGeometry args={[0.6, 0.5, 1.2]} />
          </mesh>
          <mesh position={[0, 0.55, 0]} material={boot} castShadow>
            <cylinderGeometry args={[0.34, 0.36, 0.5, 12]} />
          </mesh>
          <mesh position={[0, 3.6, 0]} material={cords} castShadow>
            <cylinderGeometry args={[0.42, 0.34, 5.8, 12]} />
          </mesh>
        </group>
      ))}
      {/* apron hem */}
      <mesh position={[0, 6.2, 0.35]} material={toon("#3c4a5a")} castShadow>
        <boxGeometry args={[2.1, 1.4, 0.12]} />
      </mesh>
    </group>
  );
}

function Chalkboard({ piece }: P) {
  const lines = (piece.text ?? "BARRELS|BITTER  12th|MILD  14th|CIDER  ON|STOUT  NEXT").split("|");
  const mat = useMemo(() => toonMap(chalkTexture(lines)), [lines.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <mesh position={[0, 0, 0]} material={mat}>
      <boxGeometry args={[1.6, 1.2, 0.05]} />
    </mesh>
  );
}

/** A spider the size of the golfer, bobbing on its thread. */
function Spider() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.position.y = Math.sin(t * 0.8) * 0.15;
      g.current.children.forEach((c, i) => {
        if (c.userData.leg) c.rotation.z = c.userData.base + Math.sin(t * 6 + i) * 0.08;
      });
    }
  });
  const black = toon("#1a1614");
  return (
    <group>
      <mesh position={[0, 1.2, 0]} material={toon("#dddddd")}>
        <cylinderGeometry args={[0.006, 0.006, 2.4, 3]} />
      </mesh>
      <group ref={g}>
        <mesh scale={[1, 0.85, 1.25]} material={black} castShadow>
          <sphereGeometry args={[0.2, 12, 10]} />
        </mesh>
        <mesh position={[0, -0.02, 0.24]} material={black}>
          <sphereGeometry args={[0.11, 10, 8]} />
        </mesh>
        {[-1, 1].map((sd) =>
          [0.32, 0.1, -0.1, -0.3].map((z, i) => (
            <group key={`${sd}${i}`} position={[sd * 0.12, 0, z * 0.6]} rotation={[0, 0, sd * 0.9]} userData={{ leg: true, base: sd * 0.9 }}>
              <mesh position={[0, 0.2, 0]} material={black}>
                <cylinderGeometry args={[0.018, 0.018, 0.42, 4]} />
              </mesh>
              <mesh position={[sd * 0.18, 0.32, 0]} rotation={[0, 0, -sd * 1.9]} material={black}>
                <cylinderGeometry args={[0.014, 0.01, 0.48, 4]} />
              </mesh>
            </group>
          )),
        )}
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.05, 0.03, 0.33]} material={toon("#d23")}>
            <sphereGeometry args={[0.02, 6, 6]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The pub cat sat on a barrel watching the mice, tail twitching. */
function SleepyCat() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.5;
  });
  return (
    <group>
      <BarrelMesh radius={0.42} height={1.05} seed={5} />
      <group ref={g} position={[0, 1.05 + 0.375, 0]}>
        <CatMesh w={1.0} />
      </group>
    </group>
  );
}

/** An iron drain grate over a dark hole. `size` = [width, depth]. */
function Drain({ piece }: P) {
  const [w, d] = piece.size ?? [0.8, 1];
  const iron = toon("#26282b");
  const bars = Math.floor(w / 0.12);
  return (
    <group>
      <mesh position={[0, -0.25, 0]} material={toon("#060504")}>
        <boxGeometry args={[w, 0.5, d]} />
      </mesh>
      {Array.from({ length: bars }, (_, i) => (
        <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / bars), -0.03, 0]} material={iron}>
          <boxGeometry args={[0.03, 0.03, d]} />
        </mesh>
      ))}
      {[-d / 2, d / 2].map((z) => (
        <mesh key={z} position={[0, -0.02, z]} material={iron}>
          <boxGeometry args={[w + 0.06, 0.05, 0.05]} />
        </mesh>
      ))}
    </group>
  );
}

/** Steel ribs and a dray-rope under the barrel slide. `size` = [length], `height` = drop. Local z runs down the slide. */
function SlideFrame({ piece }: P) {
  const [len] = piece.size ?? [5];
  const drop = piece.height ?? 1.4;
  const mat = useMemo(steelMat, []);
  return (
    <group>
      {[0.2, 0.45, 0.7].map((f) => (
        <mesh key={f} position={[0, (drop * (1 - f)) / 2 - 0.1, f * len]} material={mat} castShadow>
          <boxGeometry args={[0.08, Math.max(0.1, drop * (1 - f)), 0.08]} />
        </mesh>
      ))}
      <mesh position={[0.8, drop * 0.55, len * 0.4]} rotation={[Math.atan2(drop, len), 0, 0]} material={toon("#b99a62")}>
        <cylinderGeometry args={[0.04, 0.04, len * 0.9, 6]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- kitchen

/** The enamelled hob: black top, control knobs on the front. `size` = [width, depth]. */
function Hob({ piece }: P) {
  const [w, d] = piece.size ?? [2.4, 1.2];
  return (
    <group>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#1d1d20")}>
        <planeGeometry args={[w, d]} />
      </mesh>
      {Array.from({ length: 4 }, (_, i) => (
        <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / 4), -0.15, d / 2 + 0.04]} rotation={[Math.PI / 2, 0, 0]} material={toon("#ddd")}>
          <cylinderGeometry args={[0.08, 0.08, 0.08, 12]} />
        </mesh>
      ))}
    </group>
  );
}

/** Pots bubbling away with steam. `variant` "pot" | "pan". */
function Pans({ piece }: P) {
  const steam = useRef<THREE.Group>(null);
  const pot = piece.variant !== "pan";
  const mat = useMemo(steelMat, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    steam.current?.children.forEach((c, i) => {
      const k = (t * 0.35 + i / 4) % 1;
      c.position.set(Math.sin(t + i) * 0.15, 0.9 + k * 1.6, Math.cos(t * 0.7 + i) * 0.15);
      c.scale.setScalar(0.25 + k * 0.6);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - k);
    });
  });
  return (
    <group>
      {pot ? (
        <>
          <mesh position={[0, 0.4, 0]} material={mat} castShadow>
            <cylinderGeometry args={[0.55, 0.5, 0.8, 20]} />
          </mesh>
          <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#e8d27a")}>
            <circleGeometry args={[0.5, 20]} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 0.6, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#222")}>
              <torusGeometry args={[0.08, 0.025, 6, 10, Math.PI]} />
            </mesh>
          ))}
          {/* potatoes bobbing */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[Math.cos(i * 2.1) * 0.25, 0.8, Math.sin(i * 2.1) * 0.25]} scale={[1, 0.7, 0.8]} material={toon("#e3c27a")}>
              <sphereGeometry args={[0.12, 8, 6]} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <mesh position={[0, 0.1, 0]} material={toon("#2a2a2d")} castShadow>
            <cylinderGeometry args={[0.6, 0.5, 0.2, 20]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.6) * 0.3, 0.2, Math.sin(i * 1.6) * 0.3]} scale={[1, 0.4, 0.7]} material={toon("#9a4b2a")}>
              <sphereGeometry args={[0.15, 8, 6]} />
            </mesh>
          ))}
        </>
      )}
      <group ref={steam}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.3, 8, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A giant Yorkshire pudding, cooling on a tray. */
function Yorkshire() {
  const profile = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const f = i / 10;
      pts.push(new THREE.Vector2(0.25 + f * 0.65 + Math.sin(f * 9) * 0.03, Math.sin(f * Math.PI) * 0.55 + f * 0.15));
    }
    return new THREE.LatheGeometry(pts, 20);
  }, []);
  return (
    <group>
      <mesh position={[0, 0.03, 0]} material={toon("#55575c")}>
        <boxGeometry args={[2.1, 0.06, 2.1]} />
      </mesh>
      <mesh geometry={profile} position={[0, 0.06, 0]} material={toon("#d99a3c")} castShadow />
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#b0702a")}>
        <circleGeometry args={[0.3, 16]} />
      </mesh>
    </group>
  );
}

/** Order tickets clipped on a rail above the pass. `size` = [length]. */
function Tickets({ piece }: P) {
  const [len] = piece.size ?? [2.4];
  const n = Math.max(2, Math.floor(len / 0.55));
  const mats = useMemo(() => Array.from({ length: n }, (_, i) => toonMap(ticketTexture(i))), [n]);
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => (c.rotation.x = Math.sin(clock.elapsedTime * 1.5 + i) * 0.08));
  });
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]} material={useMemo(steelMat, [])}>
        <cylinderGeometry args={[0.04, 0.04, len, 8]} />
      </mesh>
      <group ref={g}>
        {mats.map((m, i) => (
          <group key={i} position={[-len / 2 + (i + 0.5) * (len / n), 0, 0.02]}>
            <mesh position={[0, -0.32, 0]} material={m}>
              <planeGeometry args={[0.4, 0.6]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** The chef, bobbing about behind the pass (the origin's at his chin, 3.5 up off the floor in the hole). */
function ChefHat() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) {
      g.current.position.x = Math.sin(t * 0.4) * 2.2;
      g.current.position.y = Math.abs(Math.sin(t * 3)) * 0.12;
      g.current.rotation.z = Math.sin(t * 3) * 0.04;
    }
  });
  const white = toon("#f7f7f4");
  const skin = toon("#e9c9a8");
  return (
    <group ref={g}>
      <Static>
        <mesh position={[0, 0.1, 0]} material={skin} castShadow>
          <sphereGeometry args={[0.95, 18, 14]} />
        </mesh>
        <mesh position={[0, 1.0, 0]} material={white} castShadow>
          <cylinderGeometry args={[1.05, 0.98, 1.0, 20]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.256) * 0.5, 1.9, Math.sin(i * 1.256) * 0.5]} material={white} castShadow>
            <sphereGeometry args={[0.75, 12, 10]} />
          </mesh>
        ))}
        {/* A face on both sides would be odd: he looks over the pass (-x). */}
        {[-0.32, 0.32].map((z) => (
          <group key={z}>
            <mesh position={[-0.86, 0.22, z]} material={toon("#1b120a")}>
              <sphereGeometry args={[0.1, 8, 6]} />
            </mesh>
            <mesh position={[-0.92, -0.2, z * 0.8]} rotation={[z > 0 ? 1.2 : -1.2, 0, 0]} scale={[0.6, 1, 0.6]} material={toon("#4a2f1c")}>
              <capsuleGeometry args={[0.14, 0.34, 4, 8]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-1, 0.02, 0]} material={toon("#e0a184")}>
          <sphereGeometry args={[0.18, 10, 8]} />
        </mesh>
        {/* His whites, down to the floor, and a red neckerchief. */}
        <mesh position={[0, -0.85, 0]} material={toon("#c0392b")}>
          <cylinderGeometry args={[0.62, 0.86, 0.36, 16]} />
        </mesh>
        <mesh position={[0, -2.4, 0]} material={white} castShadow>
          <cylinderGeometry args={[0.95, 1.25, 2.9, 18]} />
        </mesh>
        <mesh position={[0, -1.02, 0]} scale={[1, 0.4, 1]} material={white}>
          <sphereGeometry args={[0.95, 18, 10]} />
        </mesh>
        {[-0.25, 0.25].flatMap((z) => [-1.7, -2.3, -2.9].map((y) => (
          <mesh key={`${z}${y}`} position={[-1.05 + (y + 2.3) * 0.1, y, z]} material={toon("#2c2a30")}>
            <sphereGeometry args={[0.08, 8, 6]} />
          </mesh>
        )))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-0.25, -1.75, s * 1.1]} rotation={[s * -0.35, 0, -0.35]} material={white} castShadow>
            <capsuleGeometry args={[0.32, 1.3, 4, 10]} />
          </mesh>
        ))}
      </Static>
    </group>
  );
}

/** A transistor radio on the shelf, music notes drifting up from it. */
function Radio() {
  const notes = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    notes.current?.children.forEach((c, i) => {
      const k = (t * 0.3 + i / 3) % 1;
      c.position.set(0.3 + Math.sin(t * 2 + i) * 0.2 + k * 0.4, 0.7 + k * 1.4, 0);
      c.visible = k < 0.9;
    });
  });
  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={toon("#9b2f2a")} castShadow>
        <boxGeometry args={[0.9, 0.6, 0.35]} />
      </mesh>
      <mesh position={[-0.15, 0.3, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={toon("#d8d0b8")}>
        <cylinderGeometry args={[0.2, 0.2, 0.02, 16]} />
      </mesh>
      <mesh position={[0.28, 0.4, 0.18]} material={toon("#e6c04a")}>
        <boxGeometry args={[0.22, 0.12, 0.02]} />
      </mesh>
      <mesh position={[0.3, 0.85, 0]} rotation={[0, 0, -0.3]} material={toon("#aaa")}>
        <cylinderGeometry args={[0.01, 0.01, 0.6, 4]} />
      </mesh>
      <group ref={notes}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <mesh material={toon("#222")}>
              <sphereGeometry args={[0.05, 6, 6]} />
            </mesh>
            <mesh position={[0.045, 0.1, 0]} material={toon("#222")}>
              <boxGeometry args={[0.015, 0.2, 0.015]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Heat lamps over the pass, glowing orange. `size` = [length], `height` above the counter. */
function HeatLamps({ piece }: P) {
  const [len] = piece.size ?? [3];
  const h = piece.height ?? 1.6;
  const n = Math.max(2, Math.round(len / 1.1));
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff8a3a" }), []);
  const mat = useMemo(steelMat, []);
  return (
    <group>
      <mesh position={[0, h + 0.1, 0]} material={mat} castShadow>
        <boxGeometry args={[len, 0.16, 0.5]} />
      </mesh>
      {[-len / 2, len / 2].map((x) => (
        <mesh key={x} position={[x, h / 2, -0.2]} material={mat}>
          <cylinderGeometry args={[0.04, 0.04, h, 6]} />
        </mesh>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[-len / 2 + (i + 0.5) * (len / n), h, 0]}>
          <mesh material={mat}>
            <coneGeometry args={[0.28, 0.26, 16, 1, true]} />
          </mesh>
          <mesh position={[0, -0.08, 0]} material={glow}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, h - 0.4, 0]} color="#ff9a4a" intensity={5} distance={4.5} decay={1.6} />
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[len, 1.4]} />
        <meshBasicMaterial color="#ff7a2a" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The big sink: a deep steel basin of greasy water and pans. `size` = [width, depth], `height` = rim height. */
function SinkUnit({ piece }: P) {
  const [w, d] = piece.size ?? [3, 2.4];
  const h = piece.height ?? 0.9;
  const mat = useMemo(steelMat, []);
  const cup = useMemo(() => toonMap(repeated(cupboardTexture(), w / 0.8, h / 0.8)), [w, h]);
  const t = 0.12;
  return (
    <group>
      {/* cupboard sides of the unit, below the basin */}
      {[
        [0, -d / 2 + t / 2, w, t],
        [0, d / 2 - t / 2, w, t],
        [-w / 2 + t / 2, 0, t, d],
        [w / 2 - t / 2, 0, t, d],
      ].map(([x, z, sw, sd], i) => (
        <group key={i}>
          <mesh position={[x, h / 2 - 0.6, z]} material={cup}>
            <boxGeometry args={[sw, h - 0.4 + 0.4, sd]} />
          </mesh>
          <mesh position={[x, h - 0.02, z]} material={mat}>
            <boxGeometry args={[sw + 0.02, 0.06, sd + 0.02]} />
          </mesh>
        </group>
      ))}
      {/* the water, well down in the basin */}
      <mesh position={[0, h - 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 2 * t, d - 2 * t]} />
        <meshStandardMaterial color="#8fa39a" transparent opacity={0.85} roughness={0.1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[(i - 1) * 0.6, h - 0.52, (i % 2) * 0.4 - 0.2]} scale={[1, 0.3, 1]} material={toon("#fafafa")}>
          <sphereGeometry args={[0.25, 8, 6]} />
        </mesh>
      ))}
      <mesh position={[0.6, h - 0.5, 0.3]} rotation={[0.4, 0, 0.3]} material={toon("#2a2a2d")}>
        <cylinderGeometry args={[0.45, 0.4, 0.15, 16]} />
      </mesh>
      {/* tap */}
      <group position={[0, h, -d / 2 + 0.05]}>
        <mesh position={[0, 0.5, 0]} material={mat}>
          <cylinderGeometry args={[0.05, 0.05, 1.0, 8]} />
        </mesh>
        <mesh position={[0, 1.0, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={mat}>
          <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
        </mesh>
      </group>
    </group>
  );
}

/** Wall cupboards and a shelf of plates above a counter. `size` = [length]. */
function Cupboards({ piece }: P) {
  const [len] = piece.size ?? [4];
  const cup = useMemo(() => toonMap(repeated(cupboardTexture(), len / 0.8, 1)), [len]);
  return (
    <group>
      <mesh position={[0, 0.4, 0]} material={cup} castShadow>
        <boxGeometry args={[len, 0.8, 0.5]} />
      </mesh>
      <mesh position={[0, -0.25, 0.05]} material={toon("#7a5230")}>
        <boxGeometry args={[len, 0.05, 0.45]} />
      </mesh>
      {Array.from({ length: Math.floor(len / 0.35) }, (_, i) => (
        <mesh key={i} position={[-len / 2 + 0.2 + i * 0.35, -0.05, 0.1]} rotation={[0.2, 0, 0]} material={toon(i % 3 ? "#f3f1ea" : "#3d6fa8")}>
          <cylinderGeometry args={[0.15, 0.15, 0.03, 14]} />
        </mesh>
      ))}
    </group>
  );
}

/** A soup ladle left on the edge of the counter (the kicker is drawn by this). Local +z = the way it points. */
function Ladle() {
  const mat = useMemo(steelMat, []);
  return (
    <group>
      <mesh position={[0, 0.07, -0.55]} rotation={[Math.PI / 2 - 0.2, 0, 0]} material={mat} castShadow>
        <boxGeometry args={[0.12, 1.3, 0.03]} />
      </mesh>
      <mesh position={[0, 0.08, 0.25]} rotation={[-0.12, 0, 0]} material={mat} castShadow>
        <sphereGeometry args={[0.36, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      {/* the curve of the bowl's back makes the ramp */}
      <mesh position={[0, 0.06, 0.1]} rotation={[-0.25, 0, 0]} material={mat}>
        <boxGeometry args={[0.5, 0.02, 0.6]} />
      </mesh>
    </group>
  );
}

/** A frying pan with its handle sticking out over the edge of the island (the second kicker). Local +z = the handle. */
function FryingPan() {
  return (
    <group>
      <mesh position={[0, 0.06, -0.75]} material={toon("#2a2a2d")} castShadow>
        <cylinderGeometry args={[0.7, 0.62, 0.12, 24]} />
      </mesh>
      <mesh position={[0, 0.13, -0.75]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#3a3a3e")}>
        <circleGeometry args={[0.6, 24]} />
      </mesh>
      <mesh position={[-0.2, 0.135, -0.8]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f7f3e6")}>
        <circleGeometry args={[0.22, 16]} />
      </mesh>
      <mesh position={[-0.2, 0.14, -0.8]} material={toon("#f2b51b")}>
        <sphereGeometry args={[0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 0.06, 0.15]} rotation={[Math.PI / 2 - 0.15, 0, 0]} material={toon("#1b1b1d")} castShadow>
        <boxGeometry args={[0.2, 0.75, 0.06]} />
      </mesh>
    </group>
  );
}

/**
 * The chef's pans, hung shoulder to shoulder from a steel rail on two long
 * chains: they fill the hidden wall the hole hangs here, so a ball that comes
 * back off it has visibly hit something. `size` = [length, how far the pans
 * reach from bottom to rail], `height` = their bottoms above `at`. Local x = along the rail.
 */
function PanRackView({ piece }: P) {
  const [len, drop] = piece.size ?? [3.8, 1.3];
  const bottom = piece.height ?? 0.74;
  const rail = bottom + drop - 0.04;
  const mat = useMemo(steelMat, []);
  const front = 4;
  const gap = len / front;
  const r = gap / 2;
  // A front row side by side, and a back row over the gaps between them.
  const pans = [
    ...Array.from({ length: front }, (_, i) => ({ x: (i - (front - 1) / 2) * gap, side: 1 })),
    ...Array.from({ length: front - 1 }, (_, i) => ({ x: (i - (front - 2) / 2) * gap, side: -1 })),
  ];
  const chain = 16;
  return (
    <group>
      <mesh position={[0, rail, 0]} rotation={[0, 0, Math.PI / 2]} material={mat} castShadow>
        <cylinderGeometry args={[0.04, 0.04, len, 8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * len * 0.42, rail + chain / 2, 0]} material={toon("#3a3a3e")}>
          <cylinderGeometry args={[0.015, 0.015, chain, 4]} />
        </mesh>
      ))}
      {pans.map(({ x, side }, i) => (
        <group key={i} position={[x, bottom + r, side * 0.035]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
          {/* Its base faces out: copper and black iron, turn about. */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(i % 2 ? "#b8683a" : "#2a2a2d")} castShadow>
            <cylinderGeometry args={[r * 0.92, r, 0.07, 28]} />
          </mesh>
          <mesh position={[0, 0, 0.037]} material={toon(i % 2 ? "#d08a55" : "#3a3a3e")}>
            <ringGeometry args={[r * 0.62, r * 0.7, 28]} />
          </mesh>
          <mesh position={[0, (rail - bottom - r * 0.1) / 2, 0]} material={toon("#1b1b1d")} castShadow>
            <boxGeometry args={[0.1, rail - bottom - r * 1.9, 0.04]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
const PanRack = asStatic(PanRackView);

/** Odds and ends on the island's chopping board: a knife, carrots and a pile of peelings. */
function ChoppingBoard({ piece }: P) {
  const mat = useMemo(steelMat, []);
  const [bw, bd] = piece.size ?? [2, 3];
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c79a62", roughness: 0.25, metalness: 0.05 }), []);
  return (
    <group>
      {/* the board itself, polished with oil (a hair above the island top: the island is the collider) */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={wood} receiveShadow>
        <planeGeometry args={[bw, bd]} />
      </mesh>
      {Array.from({ length: Math.floor(bw / 0.35) }, (_, i) => (
        <mesh key={i} position={[-bw / 2 + 0.35 * (i + 0.5), 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#a87c48")}>
          <planeGeometry args={[0.02, bd]} />
        </mesh>
      ))}
      <group position={[-0.45, 0, -2.0]}>
      <mesh position={[0, 0.03, 0]} rotation={[0, 0.3, 0]} material={mat} castShadow>
        <boxGeometry args={[0.18, 0.03, 1.1]} />
      </mesh>
      <mesh position={[0, 0.04, 0.75]} rotation={[0, 0.3, 0]} material={toon("#3a2416")}>
        <boxGeometry args={[0.16, 0.08, 0.45]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0.6 + i * 0.22, 0.08, -0.4 + i * 0.1]} rotation={[Math.PI / 2, 0, 0.4 + i * 0.5]}>
          <mesh material={toon("#e9781e")} castShadow>
            <coneGeometry args={[0.08, 0.6, 8]} />
          </mesh>
        </group>
      ))}
      </group>
    </group>
  );
}

/** A bowl of peeled potatoes. */
function Potatoes() {
  return (
    <group>
      <mesh position={[0, 0.25, 0]} material={toon("#e8e2d2")} castShadow>
        <sphereGeometry args={[0.6, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f2f0ea")}>
        <ringGeometry args={[0.52, 0.6, 18]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[Math.cos(i) * 0.3, 0.28 + (i % 2) * 0.08, Math.sin(i) * 0.3]} scale={[1, 0.75, 0.85]} material={toon("#ecd58e")}>
          <sphereGeometry args={[0.15, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The back of the bar seen from behind it (hole 13's tee): the counter's
 * underside, shelves of glasses and the beer pump handles above. `size` = [length], `height` = counter height.
 */
function BarCounter({ piece }: P) {
  const [len] = piece.size ?? [12];
  const h = piece.height ?? 3;
  const wood = toon("#5a2a17");
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9eef5", transparent: true, opacity: 0.45, roughness: 0.05 }), []);
  const handles = ["#c8352d", "#2d6bc8", "#e0b23a", "#2f7a3a"];
  return (
    <group>
      <mesh position={[0, h / 2, 0.4]} material={wood} castShadow>
        <boxGeometry args={[len, h, 0.8]} />
      </mesh>
      <mesh position={[0, h + 0.08, 0.1]} material={toon("#6e341c")} castShadow>
        <boxGeometry args={[len + 0.3, 0.16, 1.6]} />
      </mesh>
      {/* shelf of upturned glasses on our side */}
      <mesh position={[0, h * 0.45, -0.05]} material={toon("#4a2312")}>
        <boxGeometry args={[len, 0.06, 0.5]} />
      </mesh>
      {Array.from({ length: Math.floor(len / 0.55) }, (_, i) => (
        <mesh key={i} position={[-len / 2 + 0.3 + i * 0.55, h * 0.45 + 0.22, -0.05]} material={glass}>
          <cylinderGeometry args={[0.16, 0.13, 0.4, 12, 1, true]} />
        </mesh>
      ))}
      {/* the pumps, seen from the back */}
      {handles.map((c, i) => (
        <group key={i} position={[-1.8 + i * 1.2, h + 0.16, 0.3]} rotation={[-0.25, 0, 0]}>
          <mesh position={[0, 0.2, 0]} material={toon("#d7c48a")}>
            <cylinderGeometry args={[0.07, 0.09, 0.4, 10]} />
          </mesh>
          <mesh position={[0, 0.95, 0]} material={toon("#2b1a10")}>
            <cylinderGeometry args={[0.08, 0.1, 1.1, 10]} />
          </mesh>
          <mesh position={[0, 1.4, -0.08]} material={toon(c)}>
            <boxGeometry args={[0.32, 0.3, 0.04]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A tiled splashback wall behind a counter, with a steel upstand. `size` = [length], `height`. Local z = into the kitchen. */
function Splash({ piece }: P) {
  const [len] = piece.size ?? [6, 0];
  const h = piece.height ?? 3;
  const tiles = useMemo(() => toonMap(repeated(tileTexture("#e9f0ee"), len / 1.2, h / 1.2)), [len, h]);
  const mat = useMemo(steelMat, []);
  return (
    <group>
      <mesh position={[0, h / 2, -0.2]} material={tiles} receiveShadow>
        <boxGeometry args={[len, h, 0.4]} />
      </mesh>
      <mesh position={[0, 0.12, 0.02]} material={mat}>
        <boxGeometry args={[len, 0.24, 0.06]} />
      </mesh>
    </group>
  );
}
