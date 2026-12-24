"use client";

// Bogey Manor itself. It's one building, stood where plan.ts says, seen from the
// gates (hole 1), over the churchyard wall (hole 2) and from its own front steps
// (hole 3). Once the ball goes indoors the outside melts away, like the front
// coming off a doll's house, and there's the hall.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Oil, eyesOf } from "./Oils";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { gameRefs } from "../refs";
import { useGame } from "../store";
import { flyoverFocus } from "../CameraRig";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { FLOOR_Y, FRONT_Z, HOUSE_DEPTH, HOUSE_X } from "../holes/haunted/plan";
import { clapboardTexture, clockFaceTexture, ebonyTexture, graveyardTexture, hallTexture, slateTexture, wallpaperTexture, windowTexture, tiled } from "./textures";
import { houseFront } from "./fx";
import { Halo, LightPool, Flame, Flames, shining } from "./Glow";
import type { HauntLook } from "./look";

const TRIM = "#3a2c48";
const TRIM_LIT = "#54426a";

const planeCache = new Map<string, THREE.BufferGeometry>();
/** A wall of any outline (x, y), with windows and doors cut out, its boards in world units. */
export function wallGeometry(outline: Vec2[], holes: Vec2[][] = []) {
  const key = JSON.stringify([outline, holes]);
  let g = planeCache.get(key);
  if (!g) {
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
    g = new THREE.ShapeGeometry(s);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
    planeCache.set(key, g);
  }
  return g;
}
const box = (x1: number, y1: number, x2: number, y2: number): Vec2[] => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];

const both = new Map<THREE.Texture, THREE.Material>();
/** (The walls are only skins: seen from either side.) */
export function skin(tex: THREE.Texture) {
  let m = both.get(tex);
  if (!m) {
    m = toonMap(tex).clone();
    m.side = THREE.DoubleSide;
    both.set(tex, m);
  }
  return m;
}
const boards = () => skin(clapboardTexture());
const slates = () => skin(slateTexture());

export function Beam({ at, size, rot = [0, 0, 0], c = TRIM }: { at: Vec3; size: Vec3; rot?: Vec3; c?: string }) {
  return (
    <mesh position={at} rotation={rot} material={toon(c)}>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** A tall sash window with its frame, sill and pointed hood. */
export function Win({ at, w = 1.7, h = 2.9, kind = "plain", yaw = 0, tilt = 0 }: { at: Vec3; w?: number; h?: number; kind?: "plain" | "figure" | "dark"; yaw?: number; tilt?: number }) {
  const glass = shining(windowTexture(kind));
  return (
    <group position={at} rotation={[0, yaw, tilt]}>
      <mesh position={[0, 0, 0.03]} material={glass}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[(s * (w + 0.2)) / 2, 0, 0.1]} size={[0.22, h + 0.2, 0.24]} />
          {/* Shutters, some of them hanging on by a hinge. */}
          <group position={[s * (w / 2 + 0.22), h / 2, 0.08]} rotation={[0, 0, s * (Math.sin(at[0] * 5 + s * 2) > 0.55 ? -0.16 : 0)]}>
            <Beam at={[s * 0.33, -h / 2, 0]} size={[0.6, h, 0.09]} c="#4a3b5e" />
            {[0.2, 0.36, 0.52, 0.68, 0.84].map((k) => (
              <Beam key={k} at={[s * 0.33, -h * k, 0.06]} size={[0.46, 0.09, 0.05]} c={TRIM} />
            ))}
          </group>
        </group>
      ))}
      <Beam at={[0, -h / 2 - 0.12, 0.17]} size={[w + 0.7, 0.2, 0.42]} c={TRIM_LIT} />
      <Beam at={[-w * 0.27, h / 2 + 0.36, 0.13]} size={[w * 0.72, 0.19, 0.34]} rot={[0, 0, 0.5]} c={TRIM_LIT} />
      <Beam at={[w * 0.27, h / 2 + 0.36, 0.13]} size={[w * 0.72, 0.19, 0.34]} rot={[0, 0, -0.5]} c={TRIM_LIT} />
    </group>
  );
}

/** Two slopes and a ridge along z, over a rectangle; the gable ends are left to the walls. */
function RoofZ({ x1, x2, z1, z2, y, top }: { x1: number; x2: number; z1: number; z2: number; y: number; top: number }) {
  const g = useMemo(() => {
    const m = (x1 + x2) / 2;
    const o = 0.55;
    const drop = (o * (top - y)) / ((x2 - x1) / 2);
    const run = Math.hypot((x2 - x1) / 2 + o, top - y + drop) / 4;
    const l = (z2 - z1) / 4;
    const v = [x1 - o, y - drop, z2, x1 - o, y - drop, z1, m, top, z1, m, top, z2, x2 + o, y - drop, z1, x2 + o, y - drop, z2, m, top, z2, m, top, z1];
    const uv = [0, 0, l, 0, l, run, 0, run, 0, 0, l, 0, l, run, 0, run];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex([0, 3, 2, 0, 2, 1, 4, 7, 6, 4, 6, 5]);
    g.computeVertexNormals();
    return g;
  }, [x1, x2, z1, z2, y, top]);
  const half = (x2 - x1) / 2;
  const a = Math.atan2(top - y, half);
  const l = Math.hypot(half, top - y) + 0.75;
  const m = (x1 + x2) / 2;
  return (
    <>
      <mesh geometry={g} material={slates()} />
      {/* Bargeboards up the gable. */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[m + (s * half) / 2 + s * 0.2, (y + top) / 2 - 0.08, z2 + 0.03]} size={[l, 0.34, 0.16]} rot={[0, 0, -s * a]} c={TRIM_LIT} />
          {Array.from({ length: 6 }, (_, i) => {
            const k = (i + 0.7) / 6.4;
            return (
              <mesh key={i} position={[m + s * half * k, top - (top - y) * k - 0.42, z2 + 0.02]} rotation={[0, 0, Math.PI]} material={toon(TRIM_LIT)}>
                <coneGeometry args={[0.13, 0.36, 4]} />
              </mesh>
            );
          })}
        </group>
      ))}
      <mesh position={[m, top + 0.75, z2 - 0.1]} material={toon(TRIM)}>
        <coneGeometry args={[0.13, 1.7, 6]} />
      </mesh>
    </>
  );
}

const gable = (x1: number, x2: number, y0: number, y: number, top: number): Vec2[] => [[x1, y0], [x2, y0], [x2, y], [(x1 + x2) / 2, top], [x1, y]];

/** Everything you'd see from the garden. (x from the door, z back from the front wall.) */
function Outside() {
  const Y = FLOOR_Y;
  const D = -HOUSE_DEPTH;
  const stone = skin(tiled(graveyardTexture(), 1.3, 2));
  return (
    <Static>
      {/* Footings, either side of the porch. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 11.9, 0.45, 0.05]} material={stone}>
          <boxGeometry args={[6.6, 1.1, 0.4]} />
        </mesh>
      ))}
      {/* The main block: the front (with the coal hatch cut in it), sides and back. */}
      <mesh geometry={wallGeometry(box(-12, 0, 12, 14.5), [box(-8.02, Y - 0.05, -4.98, Y + 1.75)])} material={boards()} />
      {[-12, 12].map((x) => (
        <mesh key={x} geometry={wallGeometry([[0, 0], [-D, 0], [-D, 14.5], [-D / 2, 21.6], [0, 14.5]])} rotation={[0, x < 0 ? -Math.PI / 2 : Math.PI / 2, 0]} position={[x, 0, x < 0 ? D : 0]} material={boards()} />
      ))}
      <mesh geometry={wallGeometry(box(-12, 0, 12, 14.5))} position={[0, 0, D]} material={boards()} />
      {/* Its roof, sagging a bit in the middle. */}
      <MainRoof d={D} />
      <Beam at={[0, 14.35, 0.33]} size={[24.8, 0.4, 0.76]} c={TRIM_LIT} />
      <Beam at={[0, 7.35, 0.12]} size={[24.2, 0.34, 0.3]} c={TRIM} />
      {[-11.85, 11.85].map((x) => (
        <Beam key={x} at={[x, 7.2, 0.1]} size={[0.5, 14.4, 0.3]} c={TRIM} />
      ))}
      {Array.from({ length: 17 }, (_, i) => (
        <Beam key={i} at={[-11.4 + i * 1.425, 13.85, 0.32]} size={[0.2, 0.75, 0.5]} c={TRIM} />
      ))}
      {/* The hatch: a timber frame and its flap propped up. */}
      <Beam at={[-8.12, Y + 0.85, 0.12]} size={[0.24, 1.9, 0.3]} c="#4a3340" />
      <Beam at={[-4.88, Y + 0.85, 0.12]} size={[0.24, 1.9, 0.3]} c="#4a3340" />
      <Beam at={[-6.5, Y + 1.85, 0.12]} size={[3.5, 0.24, 0.32]} c="#4a3340" />
      <Beam at={[-6.5, Y + 2.2, 0.68]} size={[3, 0.09, 1.25]} rot={[-0.5, 0, 0]} c="#5c4150" />
      {/* The middle gable leans out over the front door, with two windows set at a slant. You can see what it looks like. */}
      <group position={[0, 0, 0.75]}>
        <mesh geometry={wallGeometry(gable(-5.4, 5.4, 7.4, 13.2, 20.6))} material={boards()} />
        {[-5.4, 5.4].map((x) => (
          <mesh key={x} position={[x, 10.3, -0.4]} rotation={[0, Math.PI / 2, 0]} geometry={wallGeometry(box(-0.4, -2.9, 0.4, 2.9))} material={boards()} />
        ))}
        <RoofZ x1={-5.4} x2={5.4} z1={-9} z2={0.55} y={13.2} top={20.6} />
        <Win at={[-2.7, 10.4, 0]} w={2} h={3.1} tilt={-0.13} />
        <Win at={[2.7, 10.4, 0]} w={2} h={3.1} tilt={0.13} />
        <mesh position={[0, 16.1, 0.04]} material={shining(windowTexture())}>
          <circleGeometry args={[0.95, 20]} />
        </mesh>
        <mesh position={[0, 16.1, 0.08]} material={toon(TRIM_LIT)}>
          <torusGeometry args={[1, 0.17, 6, 22]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <Beam key={i} at={[0, 16.1, 0.08]} size={[1.9, 0.08, 0.06]} rot={[0, 0, (i * Math.PI) / 4]} />
        ))}
      </group>
      {/* Upstairs and down. */}
      <Win at={[-8.9, 10.4, 0]} kind="dark" />
      <Win at={[8.4, 10.5, 0]} kind="figure" />
      <Win at={[5, 4.4, 0]} w={1.6} h={2.8} />
      <Win at={[-3.6, 4.7, 0]} w={1.1} h={2.4} />
      {/* The west wing: a gable of its own, standing forward. */}
      <group position={[-13.2, 0, 2.6]} rotation={[0, 0, 0.012]}>
        <mesh geometry={wallGeometry(gable(-3.4, 3.4, 0, 11.6, 18.4))} material={boards()} />
        {[-3.4, 3.4].map((x) => (
          <mesh key={x} position={[x, 0, -7]} rotation={[0, Math.PI / 2, 0]} geometry={wallGeometry(box(-7, 0, 7, 11.6))} material={boards()} />
        ))}
        <RoofZ x1={-3.4} x2={3.4} z1={-14} z2={0.5} y={11.6} top={18.4} />
        <Win at={[0, 9.2, 0]} w={2} h={3.2} />
        <Bay />
        <Win at={[0, 14.2, 0]} w={0.8} h={1.4} kind="dark" />
        <Beam at={[0, 6.7, 0.1]} size={[7, 0.32, 0.26]} />
        {[-3.3, 3.3].map((x) => (
          <Beam key={x} at={[x, 5.8, 0.06]} size={[0.42, 11.6, 0.24]} />
        ))}
      </group>
      {/* Chimneys, none of them straight. */}
      {(
        [
          [-7.6, 19.3, -7, 0.05],
          [6.8, 20, -12, -0.07],
          [9.4, 17.6, -6, 0.03],
        ] as const
      ).map(([x, y, z, lean], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, 0.1 * i, lean]}>
          <mesh material={stone}>
            <boxGeometry args={[1.5, 5.4, 1.2]} />
          </mesh>
          <Beam at={[0, 2.6, 0]} size={[1.9, 0.4, 1.6]} c="#6d7083" />
          {[-0.36, 0.36].map((px) => (
            <mesh key={px} position={[px, 3.1, 0]} material={toon("#7c4a3c")}>
              <cylinderGeometry args={[0.2, 0.26, 0.8, 8]} />
            </mesh>
          ))}
        </group>
      ))}
    </Static>
  );
}

/** The bay window on the end of the west wing. */
function Bay() {
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 3.6, 0.7]} material={boards()}>
        <boxGeometry args={[4, 5.6, 1.4]} />
      </mesh>
      <mesh position={[0, 6.85, 0.7]} rotation={[0, Math.PI / 4, 0]} material={slates()} scale={[1, 1, 1]}>
        <coneGeometry args={[2.9, 1.3, 4]} />
      </mesh>
      <Win at={[0, 3.9, 1.42]} w={2.2} h={3.2} kind="figure" />
      <Beam at={[0, 0.85, 0.75]} size={[4.2, 0.5, 1.6]} c="#6d7083" />
    </group>
  );
}

function MainRoof({ d }: { d: number }) {
  const g = useMemo(() => {
    // The ridge runs along x, and dips where the beams have gone.
    const n = 12;
    const v: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = -12.7 + u * 25.4;
      const sag = Math.sin(u * Math.PI) ** 2 * 0.75;
      v.push(x, 14.1, 0.8, x, 21.7 - sag, d / 2, x, 14.1, d - 0.8);
      uv.push(x / 4, 0, x / 4, 3.1, x / 4, 6.2);
      if (i < n) {
        const a = i * 3;
        idx.push(a, a + 3, a + 4, a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 1, a + 5, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [d]);
  return (
    <>
      <mesh geometry={g} material={slates()} />
      {/* Iron cresting along the ridge. */}
      {Array.from({ length: 34 }, (_, i) => {
        const u = (i + 0.5) / 34;
        const sag = Math.sin(u * Math.PI) ** 2 * 0.75;
        return (
          <mesh key={i} position={[-12.4 + u * 24.8, 22 - sag, d / 2]} material={toon("#2b2a3a")}>
            <coneGeometry args={[0.09, i % 4 ? 0.6 : 1.1, 4]} />
          </mesh>
        );
      })}
    </>
  );
}

/** The clock tower on the east corner. Its hands show what time you're playing at. */
function Tower({ look }: { look: HauntLook }) {
  const R = 3.1;
  const wall = useMemo(() => {
    const m = skin(tiled(clapboardTexture(), 5, 5.6));
    return m;
  }, []);
  const roof = useMemo(() => skin(tiled(slateTexture(), 5, 2.4)), []);
  const face = shining(clockFaceTexture());
  const hour = look.hour * (Math.PI / 6);
  const minute = (look.hour % 1) * Math.PI * 2;
  return (
    <group position={[13.4, 0, -0.6]} rotation={[0.012, 0, -0.03]}>
      <Static>
        <mesh position={[0, 11.4, 0]} material={wall}>
          <cylinderGeometry args={[R, R + 0.15, 22.8, 8, 1, true]} />
        </mesh>
        <mesh position={[0, 0.6, 0]} material={toon("#6d7083")}>
          <cylinderGeometry args={[R + 0.35, R + 0.45, 1.3, 8]} />
        </mesh>
        {[7.4, 14.6, 22.4].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={toon(y > 20 ? TRIM_LIT : TRIM)}>
            <cylinderGeometry args={[R + (y > 20 ? 0.75 : 0.3), R + 0.25, y > 20 ? 0.9 : 0.4, 8]} />
          </mesh>
        ))}
        <mesh position={[0.05, 27.4, 0]} rotation={[0, 0, -0.03]} material={roof}>
          <coneGeometry args={[R + 1, 9.6, 8, 1, true]} />
        </mesh>
        <mesh position={[0.2, 33.2, 0]} material={toon("#2b2a3a")}>
          <cylinderGeometry args={[0.05, 0.09, 2.6, 6]} />
        </mesh>
        {/* (The octagon's flats face the compass points once it's turned an eighth.) */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          return <Beam key={i} at={[Math.sin(a) * (R + 0.04), 11.4, Math.cos(a) * (R + 0.04)]} size={[0.28, 22.6, 0.28]} rot={[0, a, 0]} />;
        })}
        {[0, -Math.PI / 4, Math.PI / 4].map((a, i) => (
          <group key={a} rotation={[0, a, 0]}>
            <Win at={[0, 4.4, R * 0.93]} w={1.2} h={2.8} kind={i ? "dark" : "plain"} />
            <Win at={[0, 11, R * 0.93]} w={1.2} h={2.8} kind={i === 1 ? "plain" : "dark"} />
          </group>
        ))}
      </Static>
      <group position={[0, 18.4, R * 0.95]}>
        <mesh material={face} position={[0, 0, 0.1]}>
          <circleGeometry args={[1.5, 32]} />
        </mesh>
        <mesh material={toon(TRIM_LIT)} position={[0, 0, 0.08]}>
          <torusGeometry args={[1.55, 0.2, 8, 32]} />
        </mesh>
        {(
          [
            [hour, 0.75, 0.17],
            [minute, 1.12, 0.11],
          ] as const
        ).map(([a, l, w], i) => (
          <group key={i} rotation={[0, 0, -a]} position={[0, 0, 0.14 + i * 0.02]}>
            <mesh position={[0, l / 2 - 0.1, 0]} material={toon("#2a1420")}>
              <boxGeometry args={[w, l + 0.2, 0.03]} />
            </mesh>
          </group>
        ))}
        <Halo at={[0, 0, 0.8]} size={8} strength={0.4} />
      </group>
      <Vane />
    </group>
  );
}

/** The weathervane's a bat. It turns when there's no wind. */
function Vane() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.y = Math.sin(clock.elapsedTime * 0.23) * 2.4 + Math.sin(clock.elapsedTime * 1.7) * 0.12;
  });
  const s = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.4);
    for (const k of [1, -1]) {
      const p: Vec2[] = k > 0 ? [[0.2, 0.25], [1.3, 0.55], [1.05, 0], [0.7, 0.1], [0.45, -0.2], [0, -0.35]] : [[-0.45, -0.2], [-0.7, 0.1], [-1.05, 0], [-1.3, 0.55], [-0.2, 0.25], [0, 0.4]];
      for (const [x, y] of p) s.lineTo(x, y);
    }
    return new THREE.ShapeGeometry(s);
  }, []);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#1d1a30", side: THREE.DoubleSide }), []);
  return (
    <group ref={g} position={[0.2, 34.6, 0]}>
      <mesh geometry={s} material={m} />
    </group>
  );
}

/** The porch's posts, its broken fretwork, and its roof. */
function PorchRoof() {
  const Y = FLOOR_Y;
  const top = 6.3;
  const roof = useMemo(() => {
    const g = new THREE.PlaneGeometry(19, 5.9);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4.75, uv.getY(i) * 1.5);
    return g;
  }, []);
  return (
    <Static>
      <mesh geometry={roof} position={[0, top + 0.72, 2.6]} rotation={[-Math.PI / 2 + 0.25, 0, 0]} material={slates()} />
      <Beam at={[0, top - 0.1, 4.9]} size={[18.6, 0.5, 0.42]} c={TRIM_LIT} />
      {[-1, 1].map((s) => (
        <Beam key={s} at={[s * 9.1, top - 0.1, 2.5]} size={[0.42, 0.5, 5]} c={TRIM_LIT} />
      ))}
      {[-9, -5.9, -3, 3, 5.9, 9].map((x, i) => (
        <group key={x} position={[x, 0, 4.92]} rotation={[0, 0, i === 1 ? 0.03 : 0]}>
          <Beam at={[0, 0.5, 0]} size={[0.62, 1.3, 0.62]} c="#6d7083" />
          <mesh position={[0, (Y + top) / 2 + 0.15, 0]} material={toon(TRIM_LIT)}>
            <cylinderGeometry args={[0.15, 0.2, top - Y - 0.2, 8]} />
          </mesh>
          {[Y + 0.35, top - 0.75].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={toon("#6b5886")}>
              <cylinderGeometry args={[0.25, 0.25, 0.16, 8]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.5, top - 0.55, 0]} rotation={[0, 0, s > 0 ? Math.PI : -Math.PI / 2]} material={toon(TRIM)}>
              <torusGeometry args={[0.45, 0.07, 6, 10, Math.PI / 2]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Fretwork along the eaves: spindles, like teeth, and a few knocked out. */}
      {Array.from({ length: 46 }, (_, i) => {
        if ([7, 8, 19, 33, 40].includes(i)) return null;
        const h = 0.42 + ((i * 7) % 5) * 0.05;
        return (
          <mesh key={i} position={[-8.9 + i * 0.395, top - 0.35 - h / 2, 4.92]} rotation={[0, 0, Math.PI]} material={toon("#6b5886")}>
            <coneGeometry args={[0.11, h, 4]} />
          </mesh>
        );
      })}
    </Static>
  );
}

/** The hall, for when the front's off: its walls, the foot of the great stairs, and the family. */
function Hall() {
  const Y = FLOOR_Y;
  const paper = skin(tiled(wallpaperTexture(), 1.5, 1.5));
  const wood = toonMap(tiled(ebonyTexture(), 1, 1.6));
  const H = 6.6;
  // The hall's inside, from the door: x -4..4.5, z -9.4..-0.9. The passage's outside wall is at x -8.
  const wall = (x1: number, z1: number, x2: number, z2: number, h = H) => {
    const l = Math.hypot(x2 - x1, z2 - z1);
    return (
      <group position={[(x1 + x2) / 2, Y, (z1 + z2) / 2]} rotation={[0, Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2, 0]} userData={{ fade: true, noCam: true }}>
        <Static>
          <mesh position={[0, h / 2, 0]} geometry={wallGeometry(box(-l / 2, -h / 2, l / 2, h / 2))} material={paper} receiveShadow />
          <mesh position={[0, 0.75, 0]} material={wood} receiveShadow>
            <boxGeometry args={[l, 1.5, 0.16]} />
          </mesh>
          <Beam at={[0, 1.55, 0]} size={[l, 0.12, 0.26]} c="#6f5060" />
          <Beam at={[0, h - 0.1, 0]} size={[l, 0.3, 0.3]} c="#5c4150" />
        </Static>
      </group>
    );
  };
  return (
    <group>
      {/* The rest of the ground floor, cut away: bare boards and the feet of the walls. */}
      <group userData={{ noCam: true, noFade: true }}>
        <Static>
          <mesh position={[0, (Y - 0.07) / 2, -HOUSE_DEPTH / 2 - 0.12]} material={toonMap(tiled(ebonyTexture(), 8, 8), "#8d7f98")} receiveShadow>
            <boxGeometry args={[23.8, Y - 0.07, HOUSE_DEPTH - 0.3]} />
          </mesh>
          {[-11.82, 11.82].map((x) => (
            <Beam key={x} at={[x, Y + 0.1, -HOUSE_DEPTH / 2]} size={[0.3, 0.5, HOUSE_DEPTH]} c="#4a3658" />
          ))}
          <Beam at={[0, Y + 0.1, -HOUSE_DEPTH + 0.1]} size={[23.9, 0.48, 0.3]} c="#4a3658" />
        </Static>
      </group>
      {wall(-4, -9.65, 4.75, -9.65)}
      {wall(4.75, -9.65, 4.75, -0.6)}
      {wall(-8.25, -8.15, -4.2, -8.15, 3.4)}
      {wall(-8.25, -8.15, -8.25, -0.2, 3.4)}
      {/* A great-uncle, over the cup. His eyes are holes. */}
      <group position={[0.2, Y + 3.6, -9.5]} userData={{ fade: true, noCam: true }}>
        <Static>
          <group position={[0, 0, -0.05]}>
            <Oil sitter={{ coat: "#5a2436", skin: "#cdb890", hair: "#a7a2a8", extra: "beard", back: "#33402f" }} w={2.6} h={3.3} eyes={false} rim={0.24} />
          </group>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * UNCLE.x, UNCLE.y, 0]} scale={[1, 0.62, 1]} material={toon("#15101c")}>
              <circleGeometry args={[0.1, 16]} />
            </mesh>
          ))}
        </Static>
        <Eyes />
      </group>
      <group position={[3.9, Y, -8.95]} userData={{ fade: true, noCam: true }}>
        <LongCase />
      </group>
      {/* The great stairs go up out of sight to the east. */}
      <group position={[4.9, Y, -5.6]} userData={{ fade: true, noCam: true }}>
        <Static>
          {Array.from({ length: 9 }, (_, i) => (
            <group key={i} position={[0.35 + i * 0.75, 0.25 + i * 0.5, 0]}>
              <mesh material={wood}>
                <boxGeometry args={[0.78, 0.52 + i * 0.02, 3]} />
              </mesh>
              <mesh position={[0, 0.275, 0]} material={skin(tiled(hallTexture(), 0.4, 1))}>
                <boxGeometry args={[0.8, 0.02, 1.9]} />
              </mesh>
              {[-1.45, 1.45].map((z) => (
                <Beam key={z} at={[0, 0.9, z]} size={[0.09, 1.3, 0.09]} c="#6f5060" />
              ))}
            </group>
          ))}
        </Static>
      </group>
      <Chandelier at={[0.25, Y + 5.6, -5]} />
      {[-7.9, -4.35].map((x, i) => (
        <group key={x}>
          <Halo at={[x, Y + 2.35, i ? -2.5 : -5]} size={2} />
          <Flame at={[x, Y + 2.25, i ? -2.5 : -5]} />
        </group>
      ))}
      <LightPool at={[0.2, Y + 0.004, -5.6]} size={[9, 8]} strength={0.3} />
      <LightPool at={[-6.5, Y + 0.004, -4.6]} size={[4, 7]} strength={0.28} />
    </group>
  );
}

/** The grandfather clock: a walnut case, a glazed door with the pendulum going behind it, and a brass-trimmed hood. */
function LongCase() {
  const pendulum = useRef<THREE.Group>(null);
  const minute = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (pendulum.current) pendulum.current.rotation.z = Math.sin(t * Math.PI) * 0.085;
    // Always nearly midnight: the hand creeps up to it, and thinks better of it.
    if (minute.current) minute.current.rotation.z = 0.34 - 0.05 * (Math.floor(t) % 6);
  });
  const [wood, dark, pale] = ["#6b3b2a", "#4a261f", "#8a5236"];
  const brass = toon("#d9a441");
  return (
    <>
      <Static>
        {/* The base, on bracket feet. */}
        {[-0.42, 0.42].map((x) => (
          <Beam key={x} at={[x, 0.07, 0.06]} size={[0.26, 0.14, 0.62]} c={dark} />
        ))}
        <Beam at={[0, 0.22, 0]} size={[1.16, 0.18, 0.76]} c={pale} />
        <Beam at={[0, 0.74, 0]} size={[1, 0.88, 0.64]} c={wood} />
        <Beam at={[0, 0.74, 0.325]} size={[0.72, 0.6, 0.03]} c={pale} />
        <Beam at={[0, 0.74, 0.345]} size={[0.58, 0.46, 0.03]} c={wood} />
        <Beam at={[0, 1.22, 0]} size={[1.1, 0.12, 0.72]} c={pale} />
        {/* The trunk: open in front, but for the glass. */}
        <Beam at={[0, 2.04, -0.18]} size={[0.76, 1.56, 0.1]} c="#21131c" />
        {[-0.34, 0.34].map((x) => (
          <Beam key={x} at={[x, 2.04, 0]} size={[0.13, 1.56, 0.48]} c={wood} />
        ))}
        {[1.34, 2.74].map((y) => (
          <Beam key={y} at={[0, y, 0.02]} size={[0.6, 0.16, 0.44]} c={wood} />
        ))}
        {[-0.26, 0.26].map((x) => (
          <Beam key={x} at={[x, 2.04, 0.245]} size={[0.035, 1.26, 0.03]} c="#d9a441" />
        ))}
        {[1.42, 2.66].map((y) => (
          <Beam key={y} at={[0, y, 0.245]} size={[0.555, 0.035, 0.03]} c="#d9a441" />
        ))}
        {/* The weights on their chains, one lower than the other. */}
        {[[-0.15, 1.98], [0.15, 2.16]].map(([x, y]) => (
          <group key={x} position={[x, y, -0.06]}>
            <mesh material={brass}>
              <cylinderGeometry args={[0.05, 0.05, 0.34, 10]} />
            </mesh>
            <Beam at={[0, 0.42, 0]} size={[0.012, 0.6, 0.012]} c="#a37a35" />
          </group>
        ))}
        {/* The hood. */}
        <Beam at={[0, 2.88, 0]} size={[1.12, 0.12, 0.74]} c={pale} />
        <Beam at={[0, 3.42, -0.03]} size={[0.98, 0.98, 0.58]} c={wood} />
        <Beam at={[0, 3.42, 0.265]} size={[0.8, 0.86, 0.02]} c={dark} />
        {[-0.5, 0.5].map((x) => (
          <group key={x} position={[x, 3.42, 0.24]}>
            <mesh material={toon(pale)} castShadow>
              <cylinderGeometry args={[0.05, 0.06, 0.88, 10]} />
            </mesh>
            {[-0.44, 0.44].map((y) => (
              <mesh key={y} position={[0, y, 0]} material={brass}>
                <cylinderGeometry args={[0.075, 0.075, 0.07, 10]} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 3.42, 0.285]} material={shining(clockFaceTexture())}>
          <circleGeometry args={[0.345, 32]} />
        </mesh>
        <mesh position={[0, 3.42, 0.29]} material={brass}>
          <torusGeometry args={[0.36, 0.03, 8, 32]} />
        </mesh>
        <mesh position={[-0.045, 3.51, 0.3]} rotation={[0, 0, 0.5]} material={toon("#1d1220")}>
          <boxGeometry args={[0.035, 0.2, 0.01]} />
        </mesh>
        <mesh position={[0, 3.42, 0.315]} material={brass}>
          <sphereGeometry args={[0.03, 10, 8]} />
        </mesh>
        <Beam at={[0, 3.98, 0]} size={[1.18, 0.12, 0.78]} c={pale} />
        {/* Two swan's necks, and three finials. */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.52, 4.02, 0.28]} rotation={[0, 0, s > 0 ? Math.PI / 2 : 0]} material={toon(wood)} castShadow>
              <torusGeometry args={[0.36, 0.055, 8, 14, Math.PI / 2]} />
            </mesh>
            <mesh position={[s * 0.14, 4.36, 0.28]} material={brass}>
              <sphereGeometry args={[0.075, 12, 10]} />
            </mesh>
          </group>
        ))}
        {[-0.5, 0, 0.5].map((x) => (
          <group key={x} position={[x, x ? 4.04 : 4.1, x ? -0.12 : 0.2]}>
            <mesh position={[0, 0.06, 0]} material={toon(pale)}>
              <cylinderGeometry args={[0.06, 0.09, 0.14, 8]} />
            </mesh>
            <mesh position={[0, 0.2, 0]} material={brass} castShadow>
              <sphereGeometry args={[0.09, 12, 10]} />
            </mesh>
            <mesh position={[0, 0.34, 0]} material={brass}>
              <coneGeometry args={[0.04, 0.16, 8]} />
            </mesh>
          </group>
        ))}
      </Static>
      <group ref={pendulum} position={[0, 2.72, 0.08]}>
        <mesh position={[0, -0.5, 0]} material={brass}>
          <boxGeometry args={[0.028, 1, 0.014]} />
        </mesh>
        <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
          <cylinderGeometry args={[0.15, 0.15, 0.035, 24]} />
        </mesh>
        <mesh position={[0, -1.02, 0.02]} material={shining("#ffe09a")}>
          <circleGeometry args={[0.085, 20]} />
        </mesh>
      </group>
      <group position={[0, 3.42, 0.306]}>
        <mesh ref={minute} geometry={minuteHand()} material={toon("#1d1220")} />
      </group>
    </>
  );
}
let hand: THREE.BufferGeometry | null = null;
const minuteHand = () => (hand ??= new THREE.BoxGeometry(0.026, 0.3, 0.01).translate(0, 0.13, 0));

const UNCLE = eyesOf(2.6, 3.3, 0.24);
/** The portrait's eyes: they come and look at you when they think you're lining up a putt. */
function Eyes() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const p = gameRefs.ball?.translation();
    const x = p ? Math.max(-1, Math.min(1, (p.x - HOUSE_X) / 5)) : 0;
    g.current.position.set(x * 0.035, -0.02, 0);
    g.current.visible = clock.elapsedTime % 7 > 0.18;
  });
  return (
    <group ref={g}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * UNCLE.x, UNCLE.y + 0.02, 0.006]}>
          <mesh>
            <circleGeometry args={[0.05, 12]} />
            <meshBasicMaterial color="#f7f1cf" />
          </mesh>
          <mesh position={[0, 0, 0.005]}>
            <circleGeometry args={[0.022, 8]} />
            <meshBasicMaterial color="#1b1020" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Chandelier({ at, lit = true }: { at: Vec3; lit?: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.set(Math.sin(clock.elapsedTime * 0.9) * 0.05, clock.elapsedTime * 0.05, Math.cos(clock.elapsedTime * 0.7) * 0.05);
  });
  return (
    <group ref={g} position={at} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh position={[0, 1.4, 0]} material={toon("#2b2a3a")}>
          <cylinderGeometry args={[0.03, 0.03, 2.8, 6]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={toon("#4a4a66")}>
          <torusGeometry args={[1.1, 0.07, 6, 24]} />
        </mesh>
        {[0, 1].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} material={toon("#4a4a66")}>
            <boxGeometry args={[2.2, 0.06, 0.06]} />
          </mesh>
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 3) * 1.1, 0.2, Math.sin((i * Math.PI) / 3) * 1.1]} material={toon("#efe7d2")}>
            <cylinderGeometry args={[0.06, 0.07, 0.3, 8]} />
          </mesh>
        ))}
      </Static>
      <Flames at={Array.from({ length: 6 }, (_, i): Vec3 => [Math.cos((i * Math.PI) / 3) * 1.1, 0.34, Math.sin((i * Math.PI) / 3) * 1.1])} />
      <Halo at={[0, 0.3, 0]} size={5.5} strength={0.4} />
      {lit && <pointLight position={[0, -0.6, 0]} color="#ffb867" intensity={26} distance={15} decay={1.6} />}
    </group>
  );
}

/** Fades everything drawn under it, on materials of its own (so nothing else that shares them goes too). */
class Fader {
  private own: THREE.Material[] = [];
  private done = new WeakSet<THREE.Object3D>();
  private map = new Map<THREE.Material, THREE.Material>();
  k = 1;
  take(root: THREE.Object3D) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((!m.isMesh && !(o as THREE.Sprite).isSprite) || this.done.has(o)) return;
      this.done.add(o);
      const swap = (x: THREE.Material) => {
        let c = this.map.get(x);
        if (!c) {
          c = x.clone();
          c.onBeforeCompile = x.onBeforeCompile;
          c.userData = { ...x.userData, solid: x.transparent ? x.opacity : 1, glass: x.transparent };
          this.map.set(x, c);
          this.own.push(c);
        }
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
    });
  }
  set(k: number) {
    this.k = k;
    for (const m of this.own) {
      const see = k < 0.999 || m.userData.glass;
      if (m.transparent !== see) {
        m.transparent = see;
        m.needsUpdate = true;
      }
      m.opacity = m.userData.solid * k;
      m.depthWrite = !m.userData.glass && k > 0.6;
    }
  }
}

export default function House({ hole, look }: { hole: HoleDef; look: HauntLook }) {
  const at: Vec3 = [HOUSE_X, 0, FRONT_Z];
  const porchHole = hole.number === 3;
  const outside = useRef<THREE.Group>(null);
  const porch = useRef<THREE.Group>(null);
  const hall = useRef<THREE.Group>(null);
  const fades = useMemo(() => ({ outside: new Fader(), porch: new Fader(), frames: 0 }), []);
  useFrame(({ camera }, dt) => {
    if (!outside.current || !porch.current) return;
    if (fades.frames < 12) {
      fades.frames++;
      fades.outside.take(outside.current);
      fades.porch.take(porch.current);
    }
    let wantOut = 1;
    let wantPorch = 1;
    if (porchHole) {
      const g = useGame.getState();
      const p = g.flyover ? flyoverFocus() : gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
      // Indoors: the front comes off. So does the porch roof, if you're looking down through it.
      const inside = g.overview || g.phase === "menu" || (!!p && p.z < FRONT_Z - 0.15) || camera.position.z < FRONT_Z + 0.4;
      if (inside) wantOut = 0;
      if (inside || (p && p.z < FRONT_Z + 6.5 && camera.position.y > 5.2)) wantPorch = 0;
    }
    const k = 1 - Math.exp(-dt * 6);
    for (const [f, want, grp] of [
      [fades.outside, wantOut, outside.current],
      [fades.porch, wantPorch, porch.current],
    ] as const) {
      let v = f.k + (want - f.k) * k;
      if (Math.abs(v - want) < 0.01) v = want;
      if (v !== f.k) f.set(v);
      grp.visible = v > 0;
    }
    houseFront.k = fades.outside.k;
    if (hall.current) hall.current.visible = porchHole;
  });
  return (
    <group position={at}>
      <group ref={outside} userData={{ noCam: true, noFade: true }}>
        <Outside />
        <Tower look={look} />
        <Halo at={[-13.2, 4, 5]} size={9} strength={0.28} />
        <Halo at={[0, 10.6, 2]} size={13} strength={0.22} />
      </group>
      <group ref={porch} userData={{ noCam: true, noFade: true }}>
        <PorchRoof />
      </group>
      <group ref={hall}>{porchHole && <Hall />}</group>
    </group>
  );
}
