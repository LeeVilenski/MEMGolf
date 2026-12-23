"use client";

// The far end of the house: the library behind the ballroom, and upstairs the
// crooked picture gallery and the nursery nobody unlocks. (See Rooms.tsx.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { gameRefs } from "../refs";
import type { Vec2, Vec3 } from "../holes/types";
import { FLOOR_Y as Y, NIGHT, SMALL_DOOR } from "../holes/haunted/plan";
import { BOOK_Z, DOOR_AT, GALLERY, WAY_OUT } from "../holes/haunted/night";
import { Beam, skin, wallGeometry } from "./House";
import { Halo, LightPool, shining } from "./Glow";
import { BRASS, Bracket, Light, Sconce, Side, TallWindow, box } from "./RoomParts";
import { booksTexture, moonWindowTexture, nurseryPaperTexture, tiled, wallpaperTexture } from "./textures";

const tinted = (tex: THREE.Texture, u: number, v: number, c: string) => {
  const m = skin(tiled(tex, u, v)).clone() as THREE.MeshToonMaterial;
  m.color.set(c);
  return m;
};
const WOOD = "#5a3640";
const WOOD_LIT = "#7a4c50";

// ------------------------------------------------------------------ the library

/** Books from the skirting to the cornice, between x1 and x2 along a wall, standing `d` out from it. */
function BookWall({ x1, x2, h, d = 0.16, y1 = 0.55 }: { x1: number; x2: number; h: number; d?: number; y1?: number }) {
  const w = x2 - x1;
  const g = useMemo(() => {
    const p = new THREE.PlaneGeometry(w, h - y1);
    const uv = p.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 4.2 + x1 * 0.37, (uv.getY(i) * (h - y1)) / 4.2);
    return p;
  }, [w, h, y1, x1]);
  const n = Math.max(1, Math.round(w / 2.7));
  return (
    <group position={[(x1 + x2) / 2, 0, 0]}>
      <mesh geometry={g} position={[0, (h + y1) / 2, d - 0.07]} material={toonMap(booksTexture())} receiveShadow />
      <Beam at={[0, y1 / 2, d / 2]} size={[w, y1, d + 0.06]} c={WOOD} />
      {Array.from({ length: n + 1 }, (_, i) => (
        <Beam key={i} at={[-w / 2 + 0.08 + ((w - 0.16) * i) / n, h / 2, d / 2 + 0.02]} size={[0.16, h, d + 0.06]} c={WOOD} />
      ))}
      <Beam at={[0, h, d / 2 + 0.05]} size={[w + 0.1, 0.22, d + 0.24]} c={WOOD_LIT} />
    </group>
  );
}

/** Books along the west wall that lean out for a look as the ball goes by. */
function Nosy({ length }: { length: number }) {
  const g = useRef<THREE.Group>(null);
  const spots = useMemo(() => Array.from({ length: 11 }, (_, i) => ({ x: ((i + 0.5) / 11 - 0.5) * (length - 2), y: [1.36, 2.41, 1.36, 3.46][i % 4], c: ["#b0483f", "#4f7fa8", "#c79a3e", "#6c9a5c"][i % 4] })).filter(({ x }) => Math.abs(x - length / 2 + BOOK_Z) > 1.8), [length]);
  useFrame((_, dt) => {
    if (!g.current?.parent) return;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    const L = NIGHT.library;
    // (Along the wall is -z: it runs north.)
    const u = b ? (L.z1 + L.z2) / 2 - b.z : 99;
    const near = b ? b.x < L.x1 + 9 : false;
    g.current.children.forEach((o, i) => {
      const want = near && Math.abs(u - spots[i].x) < 1.5 ? 0.34 : 0;
      o.position.z += (want - o.position.z) * (1 - Math.exp(-dt * 7));
      o.rotation.x = o.position.z * 0.5;
    });
  });
  return (
    <group ref={g}>
      {spots.map(({ x, y, c }, i) => (
        <group key={i} position={[x, y, 0]}>
          <Beam at={[0, 0, -0.06]} size={[0.2, 0.78, 0.4]} c={c} />
        </group>
      ))}
    </group>
  );
}

/** Books going back to where they belong, over your head. */
function FlyingBooks() {
  const g = useRef<THREE.Group>(null);
  const L = NIGHT.library;
  const trips = useMemo(
    () => [
      { from: [L.x1 + 0.3, Y + 4.2, L.z1 + 5], to: [L.x2 - 0.7, Y + 4.8, L.z1 + 9.4], c: "#b0483f", t: 9, o: 0 },
      { from: [L.x2 - 0.7, Y + 5.2, L.z1 + 17], to: [L.x1 + 0.3, Y + 4.4, L.z1 + 13], c: "#4f7fa8", t: 11, o: 3 },
      { from: [L.x1 + 5, Y + 5, L.z1 + 0.3], to: [L.x1 + 0.3, Y + 3.8, L.z1 + 15.5], c: "#c79a3e", t: 13, o: 7 },
    ],
    [L],
  );
  useFrame(({ clock }) => {
    g.current?.children.forEach((o, i) => {
      const { from, to, t, o: off } = trips[i];
      const u = (((clock.elapsedTime + off) % t) / t) * 2;
      o.visible = u < 1;
      if (!o.visible) return;
      const k = u * u * (3 - 2 * u);
      o.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(u * Math.PI) * 0.8, from[2] + (to[2] - from[2]) * k);
      o.rotation.y = Math.atan2(to[0] - from[0], to[2] - from[2]);
      // The covers are the wings.
      const flap = Math.sin(clock.elapsedTime * 11 + i) * 0.65 + 0.25;
      o.children[0].rotation.z = flap;
      o.children[1].rotation.z = -flap;
    });
  });
  return (
    <group ref={g} userData={{ noCam: true, noFade: true }}>
      {trips.map(({ c }, i) => (
        <group key={i}>
          {[1, -1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.27, 0, 0]} material={toon(c)} castShadow>
                <boxGeometry args={[0.52, 0.05, 0.74]} />
              </mesh>
              <mesh position={[s * 0.24, 0.05, 0]} material={toon("#eee3c8")}>
                <boxGeometry args={[0.44, 0.07, 0.66]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/** A brass reading lamp with a green glass shade. */
function ReadingLamp({ at }: { at: Vec3 }) {
  return (
    <group position={at} userData={{ noCam: true, noFade: true }}>
      <Static>
        <mesh position={[0, 0.04, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.2, 0.24, 0.08, 14]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.03, 0.04, 0.6, 8]} />
        </mesh>
        <mesh position={[0, 0.68, 0]} rotation={[0, 0, Math.PI / 2]} material={shining("#4fd08a")}>
          <capsuleGeometry args={[0.16, 0.42, 5, 12]} />
        </mesh>
        <mesh position={[0, 0.58, 0]} material={shining("#fff0b8")}>
          <boxGeometry args={[0.5, 0.05, 0.2]} />
        </mesh>
      </Static>
      <Halo at={[0, 0.7, 0]} size={3.4} strength={0.5} colour="#7dffb4" />
    </group>
  );
}

export function Library({ live }: { live: boolean }) {
  const R = NIGHT.library;
  const cx = (R.x1 + R.x2) / 2;
  const cz = (R.z1 + R.z2) / 2;
  const paper = useMemo(() => tinted(wallpaperTexture(), 1.2, 1.2, "#8fbf9a"), []);
  const w = R.x2 - R.x1;
  const l = R.z2 - R.z1;
  const door = -(SMALL_DOOR.library - cx);
  const H = 5.4;
  // Along the west wall x runs north, and along the north wall it runs east: the bookcase that opens, and the way out.
  const door7 = l / 2 - BOOK_Z;
  const out = WAY_OUT - w / 2;
  return (
    <>
      <Side a={[R.x1, R.z1]} b={[R.x2, R.z1]} h={R.h} paper={paper} dado={0}>
        <Static>
          <BookWall x1={-w / 2} x2={-5.1} h={H} />
          <BookWall x1={-2.5} x2={out - 0.9} h={H} />
          <BookWall x1={out - 0.9} x2={out + 0.9} h={H} y1={1.5} />
          <BookWall x1={out + 0.9} x2={2.5} h={H} />
          {/* Where the ball comes out: a mousehole for a very large mouse. */}
          <mesh geometry={wallGeometry([[-0.6, 0], [0.6, 0], [0.6, 0.6], [0.42, 1], [0, 1.16], [-0.42, 1], [-0.6, 0.6]])} position={[out, 0.01, 0.205]} material={toon("#120c18")} />
          <BookWall x1={5.1} x2={w / 2} h={H} />
          {[-3.8, 3.8].map((x) => (
            <group key={x}>
              <TallWindow at={[x, 3.6, 0]} w={2} h={4.4} moon />
              <Beam at={[x, 0.42, 0.24]} size={[2.5, 0.84, 0.5]} c={WOOD} />
              <Beam at={[x, 0.9, 0.24]} size={[2.4, 0.14, 0.48]} c="#7a2a3c" />
            </group>
          ))}
        </Static>
      </Side>
      <Side a={[R.x2, R.z2]} b={[R.x1, R.z2]} h={R.h} paper={paper} door={door} gap={SMALL_DOOR} dado={0}>
        <Static>
          <BookWall x1={-w / 2} x2={door - 2.2} h={H} />
          <BookWall x1={door + 2.2} x2={w / 2} h={H} />
        </Static>
      </Side>
      <Side a={[R.x1, R.z2]} b={[R.x1, R.z1]} h={R.h} paper={paper} dado={0} cut={[box(door7 - 1.62, 0, door7 + 1.62, 5.02)]}>
        <Static>
          <BookWall x1={-l / 2} x2={door7 - 1.65} h={5} d={0.6} />
          <BookWall x1={door7 + 1.65} x2={l / 2} h={5} d={0.6} />
          {/* The rail the ladder runs on. */}
          <Beam at={[0, 4.45, 0.78]} size={[l - 0.4, 0.09, 0.09]} c={BRASS} />
        </Static>
        <group position={[0, 0, 0.44]}>
          <Nosy length={l} />
        </group>
      </Side>
      <Side a={[R.x2, R.z1]} b={[R.x2, R.z2]} h={R.h} paper={paper} dado={0}>
        <Static>
          <BookWall x1={-l / 2} x2={l / 2} h={H} />
        </Static>
      </Side>
      <Ceiling x1={R.x1} x2={R.x2} zs={[R.z1 + 4, R.z1 + 10.4, R.z1 + 17]} y={Y + R.h - 0.3} />
      {live && <FlyingBooks />}
      {(
        [
          [2, 13.8],
          [10.2, 13.8],
          [5.6, 6.9],
          [14.2, 6.9],
        ] as const
      ).map(([x, z]) => (
        <ReadingLamp key={`${x}${z}`} at={[R.x1 + x, Y + 2.32, R.z1 + z]} />
      ))}
      {[-3.8, 3.8].map((x) => (
        <LightPool key={x} at={[cx + x, Y + 0.004, R.z1 + 2.8]} size={[4, 5.6]} colour="#86a6ff" strength={0.42} />
      ))}
      <LightPool at={[cx, Y + 0.005, cz]} size={[13, 7]} colour="#ffc98a" strength={0.22} />
      <LightPool at={[R.x1 + 4, Y + 0.005, R.z2 - 4]} size={[8, 7]} colour="#ffc98a" strength={0.25} />
      <LightPool at={[R.x2 - 4, Y + 0.005, R.z2 - 5]} size={[7, 7]} colour="#9dffc4" strength={0.16} />
      {live && <pointLight position={[cx, Y + 5, cz + 1]} color="#ffc27a" intensity={30} distance={19} decay={1.5} />}
    </>
  );
}

/** Beams over a room. (Nothing between them: you're looking in from up there.) */
function Ceiling({ x1, x2, zs, y }: { x1: number; x2: number; zs: number[]; y: number }) {
  return (
    <group userData={{ noCam: true, fade: true }}>
      <Static>
        {zs.map((z) => (
          <Beam key={z} at={[(x1 + x2) / 2, y, z]} size={[x2 - x1, 0.36, 0.42]} c="#4a3340" />
        ))}
      </Static>
    </group>
  );
}

// ------------------------------------------------------------------ the portrait gallery

const G = NIGHT.gallery;

/** The laundry chute, over the tee: where the painted hands' post goes. */
function LaundryChute() {
  const g = useRef<THREE.Group>(null);
  const at = useMemo(() => new THREE.Vector3(), []);
  // (It hangs right over the tee: not there when the camera's coming through it.)
  useFrame(({ camera }) => {
    if (g.current) g.current.visible = g.current.getWorldPosition(at).distanceTo(camera.position) > 5;
  });
  return (
    <group ref={g}>
      <Static>
        <Beam at={[0, 3.6, 0.1]} size={[2, 1.8, 0.24]} c={BRASS} />
        <mesh position={[0, 3.35, 0.75]} rotation={[-1.05, 0, 0]} material={toon("#9a94b4")} castShadow>
          <cylinderGeometry args={[0.55, 0.62, 1.7, 14, 1, true]} />
        </mesh>
        <mesh position={[0, 2.95, 1.46]} rotation={[-1.05, 0, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.66, 0.66, 0.14, 14]} />
        </mesh>
        <mesh position={[0, 2.885, 1.54]} rotation={[-1.05, 0, 0]} material={toon("#120c18")}>
          <cylinderGeometry args={[0.54, 0.54, 0.02, 14]} />
        </mesh>
        {/* Somebody's sock. */}
        <Beam at={[0.3, 2.5, 1.6]} size={[0.16, 0.5, 0.05]} rot={[0.1, 0.4, 0.15]} c="#c25a5a" />
        <Beam at={[0.36, 2.27, 1.66]} size={[0.16, 0.12, 0.22]} rot={[0.1, 0.4, 0.15]} c="#c25a5a" />
      </Static>
    </group>
  );
}

/** A tall case clock at the turn of the corridor, stopped at midnight. */
function Grandfather() {
  return (
    <Static>
      <Beam at={[0, 0.35, 0.3]} size={[1.1, 0.7, 0.6]} c={WOOD_LIT} />
      <Beam at={[0, 1.8, 0.28]} size={[0.8, 2.3, 0.5]} c={WOOD} />
      <Beam at={[0, 1.8, 0.54]} size={[0.5, 1.8, 0.02]} c="#171020" />
      <Beam at={[0, 1.95, 0.56]} size={[0.04, 1.3, 0.01]} c={BRASS} />
      <mesh position={[0, 1.3, 0.57]} material={toon("#f3cc6e")}>
        <circleGeometry args={[0.17, 18]} />
      </mesh>
      <Beam at={[0, 3.45, 0.32]} size={[1.1, 1.1, 0.62]} c={WOOD_LIT} />
      <mesh position={[0, 3.45, 0.64]} material={shining("#f0e2b4")}>
        <circleGeometry args={[0.42, 24]} />
      </mesh>
      <Beam at={[0, 3.6, 0.655]} size={[0.05, 0.32, 0.01]} c="#2a1420" />
      <Beam at={[0.02, 3.57, 0.66]} size={[0.08, 0.24, 0.01]} c="#2a1420" />
      {[-1, 1].map((s) => (
        <Beam key={s} at={[s * 0.28, 4.12, 0.32]} size={[0.64, 0.12, 0.66]} rot={[0, 0, -s * 0.45]} c={WOOD} />
      ))}
    </Static>
  );
}

export function Gallery({ live }: { live: boolean }) {
  const paper = useMemo(() => tinted(wallpaperTexture(true), 1.1, 1.1, "#ffffff"), []);
  const g = (x: number, z: number): Vec2 => [G.x1 + x, G.z1 + z];
  const h = G.h;
  const lamps: Record<number, { x: number; y?: number }[]> = {
    0: [{ x: -5.6 }, { x: 0.6 }],
    1: [{ x: -4.45 }, { x: 1.05 }, { x: 5.6 }],
    3: [{ x: -3.6 }, { x: 3.6 }],
    7: [{ x: 7.6 }, { x: 2.7 }, { x: -2.2 }, { x: -7.3 }],
    8: [{ x: 3.4 }, { x: -3.4 }],
  };
  return (
    <>
      {GALLERY.map((a, i) => {
        const b = GALLERY[(i + 1) % GALLERY.length];
        // (Bookkeeping: 0 west, 1 the long north wall, 2 east side of the turn, 3 and 4 round the last room, 5 its north wall, 6 east, 7 the south wall, 8 by the tee, 9 behind it.)
        const mid = (a[0] + b[0]) / 2;
        return (
          <Side key={i} a={a} b={b} h={h} paper={paper} dado={1} door={i === 5 ? SMALL_DOOR.nursery - mid : undefined} gap={SMALL_DOOR} cut={i === 1 ? [box(DOOR_AT - 10 - 0.75, 0, DOOR_AT - 10 + 0.75, 3.3)] : []}>
            {(lamps[i] ?? []).map(({ x }) => (
              <Static key={x}>
                <Bracket at={[x, 2.9, 0.1]} />
              </Static>
            ))}
            {(lamps[i] ?? []).map(({ x }) => (
              <Light key={x} at={[x, 2.9, 0.1]} />
            ))}
            {i === 6 && (
              <>
                <Static>
                  <TallWindow at={[5.6, 3.1, 0]} w={2} h={3.4} moon />
                  <TallWindow at={[-3.4, 3.1, 0]} w={2} h={3.4} moon />
                </Static>
                <group position={[1.4, 0, 0]}>
                  <Grandfather />
                </group>
              </>
            )}
            {i === 5 &&
              [-6.3, 5.4].map((x) => (
                <group key={x}>
                  <Sconce at={[x, 2.9, 0.1]} />
                </group>
              ))}
            {i === 9 && <LaundryChute />}
          </Side>
        );
      })}
      {/* Pools of candlelight all the way along, and the moon at the corner. */}
      {(
        [
          [2.3, 20.5],
          [2.3, 14.2],
          [7.5, 13.6],
          [13, 13.6],
          [18, 13.6],
          [13.4, 2.7],
        ] as const
      ).map(([x, z]) => {
        const p = g(x, z);
        return <LightPool key={`${x}${z}`} at={[p[0], Y + 0.004, p[1]]} size={5} strength={0.3} />;
      })}
      {[13.4, 4.6].map((z) => (
        <LightPool key={z} at={[G.x1 + 22.4, Y + 0.005, G.z1 + z]} size={[4.4, 3.6]} colour="#86a6ff" strength={0.45} />
      ))}
      {live && <pointLight position={[G.x1 + 12, Y + 4, G.z1 + 13.6]} color="#ffb06a" intensity={15} distance={18} decay={1.5} />}
    </>
  );
}

// ------------------------------------------------------------------ the nursery

/** A window with bars on. They're on the inside. */
function BarredWindow({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.05]} material={shining(moonWindowTexture())}>
        <planeGeometry args={[2.6, 2.8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[s * 1.4, 0, 0.1]} size={[0.22, 3.1, 0.24]} c="#cfc3dc" />
          <Beam at={[0, s * 1.5, 0.1]} size={[3, 0.22, 0.26]} c="#cfc3dc" />
          {/* Curtains, a bit chewed. */}
          <mesh position={[s * 1.62, -0.1, 0.28]} material={toon("#7f6fb0")}>
            <boxGeometry args={[0.62, 3.6, 0.16]} />
          </mesh>
        </group>
      ))}
      <Beam at={[0, 1.8, 0.32]} size={[4.2, 0.36, 0.3]} c="#6a5a9a" />
      {[-0.96, -0.48, 0, 0.48, 0.96].map((x) => (
        <Beam key={x} at={[x, 0, 0.17]} size={[0.07, 2.8, 0.07]} c="#3a3350" />
      ))}
      <Beam at={[0, 0, 0.17]} size={[2.6, 0.07, 0.07]} c="#3a3350" />
    </group>
  );
}

/** A row of toys on a shelf, all looking the same way. */
function ToyShelf({ at, n = 7 }: { at: Vec3; n?: number }) {
  const w = n * 0.72;
  const skins = ["#e8d9c4", "#a8794e", "#d79aa8", "#cfc9d8", "#e8d9c4", "#8fb0c9", "#a8794e"];
  const coats = ["#7a2a4a", "#6a4a30", "#4c6fae", "#6d2438", "#3d5c43", "#cda04a", "#54395f"];
  return (
    <group position={at}>
      <Beam at={[0, 0, 0.32]} size={[w + 0.4, 0.12, 0.64]} c="#cfc3dc" />
      {[-1, 1].map((s) => (
        <Beam key={s} at={[(s * w) / 2.4, -0.2, 0.2]} size={[0.12, 0.4, 0.36]} c="#a99bc0" />
      ))}
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 0.72;
        const s = 0.85 + ((i * 37) % 10) / 28;
        const bear = i % 3 === 1;
        return (
          <group key={i} position={[x, 0.06, 0.34]} scale={s}>
            <mesh position={[0, 0.25, 0]} material={toon(bear ? skins[i % 7] : coats[i % 7])}>
              <coneGeometry args={[0.27, 0.56, 9]} />
            </mesh>
            <mesh position={[0, 0.66, 0.02]} material={toon(skins[i % 7])}>
              <sphereGeometry args={[0.2, 10, 8]} />
            </mesh>
            {bear ? (
              [-1, 1].map((k) => (
                <mesh key={k} position={[k * 0.15, 0.83, 0]} material={toon("#8a5f3c")}>
                  <sphereGeometry args={[0.075, 7, 6]} />
                </mesh>
              ))
            ) : (
              <mesh position={[0, 0.72, -0.05]} material={toon(["#5a3a30", "#e0c070", "#2c2430"][i % 3])}>
                <sphereGeometry args={[0.215, 10, 8]} />
              </mesh>
            )}
            {[-0.07, 0.07].map((k) => (
              <mesh key={k} position={[k, 0.67, 0.2]} material={toon("#1b1020")}>
                <sphereGeometry args={[0.028, 6, 5]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

/** A mobile over the middle of the room, turning: moons, stars, and a few bats. */
function Mobile({ at }: { at: Vec3 }) {
  const g = useRef<THREE.Group>(null);
  const star = useMemo(() => {
    const s = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
      const l = k % 2 ? 0.15 : 0.33;
      s[k ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l);
    }
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  }, []);
  const bat = useMemo(() => {
    const p: Vec2[] = [[0, 0.1], [0.08, 0.2], [0.12, 0.08], [0.3, 0.2], [0.55, 0.12], [0.44, -0.02], [0.4, -0.12], [0.28, -0.06], [0.18, -0.16], [0, -0.22]];
    const s = new THREE.Shape([...p, ...p.slice(1, -1).reverse().map(([x, y]): Vec2 => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  }, []);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.rotation.y = clock.elapsedTime * 0.35;
    g.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.05;
  });
  return (
    <group position={at} userData={{ noCam: true, noFade: true }}>
      <group ref={g}>
        <Static>
          {[0, 1, 2].map((i) => (
            <Beam key={i} at={[0, 0, 0]} size={[3, 0.05, 0.05]} rot={[0, (i * Math.PI) / 3, 0]} c="#cfc3dc" />
          ))}
          <Beam at={[0, 0.6, 0]} size={[0.03, 1.2, 0.03]} c="#8f86a6" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            const y = -0.55 - (i % 2) * 0.35;
            return (
              <group key={i} position={[Math.cos(a) * 1.45, 0, -Math.sin(a) * 1.45]} rotation={[0, a + Math.PI / 2, 0]}>
                <Beam at={[0, y / 2, 0]} size={[0.015, -y, 0.015]} c="#8f86a6" />
                {i % 3 === 0 ? (
                  <mesh position={[0, y - 0.3, 0]} rotation={[0, 0, 0.9]} material={shining("#ffe9a8")}>
                    <torusGeometry args={[0.24, 0.085, 7, 14, Math.PI * 1.15]} />
                  </mesh>
                ) : (
                  <mesh geometry={i % 3 === 1 ? star : bat} position={[0, y - 0.25, 0]} material={i % 3 === 1 ? shining("#ffd36b") : toon("#4a3b66")} castShadow />
                )}
              </group>
            );
          })}
        </Static>
      </group>
    </group>
  );
}

/** A night light in the shape of a toadstool. */
function NightLight({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <Static>
        <Beam at={[0, -0.05, 0.3]} size={[0.8, 0.1, 0.6]} c="#cfc3dc" />
        <mesh position={[0, 0.17, 0.3]} material={shining("#fff0cf")}>
          <cylinderGeometry args={[0.12, 0.16, 0.34, 10]} />
        </mesh>
        <mesh position={[0, 0.32, 0.3]} scale={[1, 0.75, 1]} material={shining("#ff8f7a")}>
          <sphereGeometry args={[0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </Static>
      <Halo at={[0, 0.35, 0.5]} size={4} strength={0.55} colour="#ffab7a" />
    </group>
  );
}

export function Nursery({ live }: { live: boolean }) {
  const R = NIGHT.nursery;
  const cx = (R.x1 + R.x2) / 2;
  const paper = useMemo(() => tinted(nurseryPaperTexture(), 1, 1, "#ffffff"), []);
  const l = R.z2 - R.z1;
  const door = -(SMALL_DOOR.nursery - cx);
  return (
    <>
      <Side a={[R.x1, R.z1]} b={[R.x2, R.z1]} h={R.h} paper={paper} dado={1.2}>
        <Static>
          <BarredWindow at={[-1.2, 3.3, 0]} />
          <ToyShelf at={[-6.2, 3, 0]} n={5} />
        </Static>
        <NightLight at={[2.6, 2.3, 0]} />
      </Side>
      <Side a={[R.x2, R.z2]} b={[R.x1, R.z2]} h={R.h} paper={paper} dado={1.2} door={door} gap={SMALL_DOOR}>
        <Static>
          <ToyShelf at={[door + 4.6, 3, 0]} n={6} />
        </Static>
      </Side>
      <Side a={[R.x1, R.z2]} b={[R.x1, R.z1]} h={R.h} paper={paper} dado={1.2}>
        <Static>
          <BarredWindow at={[-3.2, 3.3, 0]} />
          <BarredWindow at={[5.4, 3.3, 0]} />
          {/* How tall somebody was, and then how tall they were, and then how tall they were. */}
          <Beam at={[1.1, 3, 0.04]} size={[0.5, 3.4, 0.04]} c="#e6dcc8" />
          {[1.7, 2.2, 2.6, 2.9, 4.4].map((y, i) => (
            <Beam key={y} at={[1.1, y, 0.07]} size={[0.44, 0.05, 0.02]} c={i === 4 ? "#b8425a" : "#5a4a6e"} />
          ))}
        </Static>
        <NightLight at={[-8.4, 2.3, 0]} />
      </Side>
      <Side a={[R.x2, R.z1]} b={[R.x2, R.z2]} h={R.h} paper={paper} dado={1.2}>
        <Static>
          <ToyShelf at={[l / 2 - 14.6, 3, 0]} n={7} />
          <ToyShelf at={[l / 2 - 14.6, 4.4, 0]} n={7} />
          <BarredWindow at={[l / 2 - 4, 3.3, 0]} />
        </Static>
        <NightLight at={[l / 2 - 8.6, 2.3, 0]} />
      </Side>
      <Ceiling x1={R.x1} x2={R.x2} zs={[R.z1 + 6.8, R.z1 + 14]} y={Y + R.h - 0.2} />
      <Mobile at={[cx + 1, Y + 4.6, R.z1 + 10.4]} />
      {/* Moonlight, with the bars in it. */}
      {(
        [
          [2.6, 13.4],
          [2.6, 4.9],
          [16.6, 16.4],
        ] as const
      ).map(([x, z]) => (
        <LightPool key={`${x}${z}`} at={[R.x1 + x, Y + 0.004, R.z1 + z]} size={[4.6, 3.6]} colour="#9db4ff" strength={0.42} />
      ))}
      <LightPool at={[R.x1 + 8.3, Y + 0.004, R.z1 + 2.6]} size={[3.6, 4.6]} colour="#9db4ff" strength={0.42} />
      <LightPool at={[R.x1 + 15, Y + 0.005, R.z1 + 3.4]} size={[7, 5]} colour="#ffab7a" strength={0.3} />
      <LightPool at={[R.x1 + 10.5, Y + 0.005, R.z1 + 10.4]} size={[13, 6]} colour="#ffab7a" strength={0.18} />
      {live && <pointLight position={[cx, Y + 4.6, R.z1 + 11]} color="#ffbe96" intensity={24} distance={18} decay={1.5} />}
    </>
  );
}
