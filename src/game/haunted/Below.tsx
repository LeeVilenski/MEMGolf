"use client";

// Under the house: the great crooked staircase down from the bedrooms, the crypt
// at the foot of it, and the river the crypt lets out on to. (See plan.ts.)
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { LidsPiece } from "../holes/hauntedTypes";
import { BELOW, FLOOR_Y as Y, LOW_DOOR, TOP } from "../holes/haunted/plan";
import { CRACK, RIVER } from "../holes/haunted/below";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { Static, StillLife } from "../Static";
import { useGame } from "../store";
import { Sheen } from "../Sheen";
import { waterTexture } from "../textures";
import { sinceStrike } from "./clock";
import { Chandelier, Beam, skin, wallGeometry } from "./House";
import { Flame, Halo, LightPool, shining } from "./Glow";
import { BRASS, Bracket, DARK, Light, Portrait, SeenFrom, Side, TallWindow, Threshold, box } from "./RoomParts";
import { Skull } from "./Skeleton";
import { ebonyTexture, graveyardTexture, mistTexture, tiled, wallpaperTexture } from "./textures";

const still = { noCam: true, noFade: true };
const tinted = (tex: THREE.Texture, u: number, v: number, c: string) => {
  const m = skin(tiled(tex, u, v)).clone() as THREE.MeshToonMaterial;
  m.color.set(c);
  return m;
};
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// ------------------------------------------------------------------ the grand staircase

const S = BELOW.stairs;
const RISE = (TOP - Y) / 27;
const MID = TOP - RISE * 16;
/** Up from the floor of the room (y = 0 in a Side's own space). */
const top = TOP - Y;
const mid = MID - Y;

/** Candles all the way down: where, which way round, and how far down the ball has to be to blow each out. */
const CANDLES: { at: Vec3; yaw: number; d: number }[] = [
  ...[26.4, 21.4, 16.4, 11.4].map((z) => ({ at: [S.x1 + 0.1, TOP + 2.1 - RISE * Math.max(0, Math.min(16, 28 - z)), z] as Vec3, yaw: Math.PI / 2, d: 28 - z })),
  ...[9.4, 14.6, 19.6, 25.6].map((x) => ({ at: [x, MID + 2.1 - RISE * Math.max(0, Math.min(11, x - 13)), S.z1 + 0.1] as Vec3, yaw: 0, d: 20 + x - 5 })),
];

function StairCandles({ live }: { live: boolean }) {
  const flames = useRef<(THREE.Group | null)[]>([]);
  const st = useRef({ far: 0, out: 0 });
  useFrame(() => {
    if (!live) return;
    const g = useGame.getState();
    const s = st.current;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    if (!b || g.phase === "menu") return;
    // How far down the stairs the ball is: down the first flight, then along the second.
    const d = b.y > MID + 0.6 && b.x < 12.6 ? 28 - b.z : 20 + b.x - 5;
    // (They're all alight again for the next player.)
    if (g.phase !== "rolling" || d < s.far - 6) s.far = d;
    s.far = Math.max(s.far, d);
    let out = 0;
    CANDLES.forEach((c, i) => {
      const f = flames.current[i];
      const dead = s.far > c.d + 0.8;
      if (dead) out++;
      if (f) f.visible = !dead;
    });
    if (out > s.out && g.phase === "rolling") play("soft", 0.7);
    s.out = out;
  });
  return (
    <>
      {CANDLES.map((c, i) => (
        <group key={i} position={c.at} rotation={[0, c.yaw, 0]} userData={still}>
          <Bracket at={[0, 0, 0]} s={1.5} />
          <group ref={(g) => void (flames.current[i] = g)}>
            <Light at={[0, 0, 0]} s={1.5} />
          </group>
        </group>
      ))}
    </>
  );
}

const FAMILY = [
  { coat: "#7a2f45", hair: "#d8d2c4" },
  { coat: "#33527a", hair: "#4a3328", beard: true },
  { coat: "#46643e", hair: "#8a5a30" },
  { coat: "#6b4a7a", hair: "#2b2233" },
];

function Stairwell({ live }: { live: boolean }) {
  const paper = useMemo(() => tinted(wallpaperTexture(), 1.1, 1.1, "#d9c2ff"), []);
  const stone = useMemo(() => tinted(graveyardTexture(), 1.5, 3, "#8c86b0"), []);
  const wood = toonMap(tiled(ebonyTexture(), 1, 1.6));
  const lz = (S.z1 + S.z2) / 2;
  const nx = (S.x1 + S.well) / 2;
  /** Along the west wall (x runs north), and along the north wall (x runs east). */
  const w = (z: number) => lz - z;
  const n = (x: number) => x - nx;
  const slope = Math.atan(RISE);
  return (
    <>
      {/* West: the first flight comes down it. */}
      <Side a={[S.x1, S.z2]} b={[S.x1, S.z1]} h={S.h} paper={paper} dado={0}>
        <Static>
          <mesh geometry={wallGeometry([[w(S.z2), -1.1], [w(S.z1), -1.1], [w(S.z1), mid + 0.4], [w(12), mid + 0.4], [w(28), top + 0.4], [w(S.z2), top + 0.4]])} position={[0, 0, 0.03]} material={stone} />
          <mesh geometry={wallGeometry([[w(28), top], [w(12), mid], [w(12), mid + 1.7], [w(28), top + 1.7]])} position={[0, 0, 0.07]} material={wood} />
          <mesh geometry={wallGeometry([[w(S.z2), top], [w(28), top], [w(28), top + 1.7], [w(S.z2), top + 1.7]])} position={[0, 0, 0.07]} material={wood} />
          <mesh geometry={wallGeometry([[w(12), mid], [w(S.z1), mid], [w(S.z1), mid + 1.7], [w(12), mid + 1.7]])} position={[0, 0, 0.07]} material={wood} />
          <Beam at={[w(20), (top + mid) / 2 + 1.75, 0.12]} size={[16 / Math.cos(slope), 0.14, 0.26]} rot={[0, 0, -slope]} />
          {[24, 19, 14.2].map((z, i) => (
            <group key={z} position={[w(z), top - RISE * (28 - z) + 5, 0.05]} rotation={[0, 0, [0.09, -0.14, 0.05][i]]}>
              <Portrait at={[0, 0, 0]} w={2} h={2.7} {...FAMILY[i]} />
            </group>
          ))}
        </Static>
      </Side>
      {/* North: the second. */}
      <Side a={[S.x1, S.z1]} b={[S.well, S.z1]} h={S.h} paper={paper} dado={0}>
        <Static>
          <mesh geometry={wallGeometry([[n(S.x1), -1.1], [n(S.well), -1.1], [n(S.well), 0.4], [n(24), 0.4], [n(13), mid + 0.4], [n(S.x1), mid + 0.4]])} position={[0, 0, 0.03]} material={stone} />
          <mesh geometry={wallGeometry([[n(S.x1), mid], [n(13), mid], [n(24), 0], [n(S.well), 0], [n(S.well), 1.7], [n(24), 1.7], [n(13), mid + 1.7], [n(S.x1), mid + 1.7]])} position={[0, 0, 0.07]} material={wood} />
          <Beam at={[n(18.5), mid / 2 + 1.75, 0.12]} size={[11 / Math.cos(slope), 0.14, 0.26]} rot={[0, 0, -slope]} />
          <group position={[n(12), mid + 4.9, 0.05]} rotation={[0, 0, -0.1]}>
            <Portrait at={[0, 0, 0]} w={2.4} h={3.2} {...FAMILY[3]} />
          </group>
          <group position={[n(17.2), mid + 2.6, 0.05]} rotation={[0, 0, 0.16]}>
            <Portrait at={[0, 0, 0]} w={1.8} h={2.4} {...FAMILY[1]} coat="#7a5a2f" />
          </group>
          <TallWindow at={[n(8.6), 16, 0]} w={3} h={7} moon />
        </Static>
      </Side>
      {/* East: open at the bottom, on to the cellar floor. */}
      <Side a={[S.well, S.z1]} b={[S.well, S.z2]} h={S.h} paper={paper} dado={0} cut={[box(S.z1 - lz + 0.01, -0.09, S.foot - lz, S.low)]}>
        <Static>
          <mesh geometry={wallGeometry([[S.foot - lz, -1.1], [S.z2 - lz, -1.1], [S.z2 - lz, top - 4], [S.foot - lz, top - 7]])} position={[0, 0, 0.03]} material={stone} />
          <Beam at={[(S.z1 + S.foot) / 2 - lz, S.low + 0.2, 0.1]} size={[S.foot - S.z1, 0.6, 0.5]} c={DARK} />
          <Beam at={[S.foot - lz + 0.2, S.low / 2, 0.1]} size={[0.6, S.low, 0.5]} c={DARK} />
          {[-1.2, 4.6, 10.4].map((x) => (
            <TallWindow key={x} at={[x + 3, 15.6, 0]} w={2.6} h={7.6} moon />
          ))}
        </Static>
      </Side>
      <Side a={[S.well, S.z2]} b={[S.x1, S.z2]} h={S.h} paper={paper} dado={0}>
        <Static>
          <mesh geometry={wallGeometry([[-(S.well - S.x1) / 2, -1.1], [(S.well - S.x1) / 2, -1.1], [(S.well - S.x1) / 2, top + 0.2], [-(S.well - S.x1) / 2, top - 4]])} position={[0, 0, 0.03]} material={stone} />
          <Beam at={[nx - 8, top + 2.2, 0.06]} size={[2.6, 4.6, 0.14]} c={DARK} />
          <Beam at={[nx - 8, top + 2.15, 0.12]} size={[2.1, 4.1, 0.1]} c="#241a30" />
        </Static>
      </Side>
      {/* The cellar at the bottom of it all. */}
      <Side a={[S.well, S.z1]} b={[S.x2, S.z1]} h={S.low} paper={stone} dado={0}>
        <Barrels at={[1.25, 0, 0.2]} />
      </Side>
      <Side a={[S.x2, S.z1]} b={[S.x2, S.foot]} h={S.low} paper={stone} dado={0} />
      <Side a={[S.x2, S.foot]} b={[S.well, S.foot]} h={S.low} paper={stone} dado={0} door={(S.x2 + S.well) / 2 - LOW_DOOR.crypt} gap={LOW_DOOR} />
      {/* Masonry under the stairs, seen from the well. */}
      <group userData={still}>
        <Static>
          <mesh geometry={wallGeometry([[-34.4, -0.1], [-12, -0.1], [-12, MID - 0.55], [-28, TOP - 0.55], [-34.4, TOP - 0.55]])} position={[11.16, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={stone} />
          <mesh geometry={wallGeometry([[11.2, -0.1], [24, -0.1], [24, Y - 0.05], [13, MID - 0.55], [11.2, MID - 0.55]])} position={[0, 0, 9.16]} material={stone} />
          <Beam at={[11.2, (TOP + MID) / 2 - 0.34, 20]} size={[0.24, 0.6, 16 / Math.cos(slope) + 0.2]} rot={[-slope, 0, 0]} c={DARK} />
          <Beam at={[18.5, (MID + Y) / 2 - 0.34, 9.2]} size={[11 / Math.cos(slope) + 0.2, 0.6, 0.24]} rot={[0, 0, -slope]} c={DARK} />
          <Beam at={[11.2, TOP - 0.3, 31.2]} size={[0.26, 0.6, 6.5]} c={DARK} />
          <Beam at={[11.2, MID - 0.3, 10.6]} size={[0.26, 0.6, 3]} c={DARK} />
          <Beam at={[12.1, MID - 0.3, 9.2]} size={[2, 0.6, 0.26]} c={DARK} />
          {/* Posts at the turns, each with a brass ball on it. */}
          {(
            [
              [11.2, TOP, 30.4],
              [11.25, MID, 12.15],
              [12.9, MID, 9.25],
            ] as Vec3[]
          ).map(([x, y, z]) => (
            <group key={z} position={[x, y, z]}>
              <Beam at={[0, 0.2, 0]} size={[0.3, 1.1, 0.3]} c={DARK} />
              <mesh position={[0, 0.9, 0]} material={toon(BRASS)}>
                <sphereGeometry args={[0.2, 12, 8]} />
              </mesh>
            </group>
          ))}
          {/* What the chandelier hangs by. */}
          <mesh position={[18, Y + 21, 21]} material={toon("#2b2a3a")}>
            <cylinderGeometry args={[0.035, 0.035, 10, 6]} />
          </mesh>
        </Static>
      </group>
      <group position={[18, Y + 13.4, 21]} scale={1.7}>
        <Chandelier at={[0, 0, 0]} lit={live} />
      </group>
      <StairCandles live={live} />
      <LightPool at={[8, TOP + 0.004, 31.4]} size={6} strength={0.3} />
      <LightPool at={[8, MID + 0.004, 7.6]} size={7} strength={0.3} />
      <LightPool at={[28, Y + 0.004, 12]} size={7} colour="#8dffc0" strength={0.2} />
      <Mist at={[17.8, 0.7, 22]} size={[13, 25]} colour="#7f86d8" n={3} />
    </>
  );
}

function Barrels({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <Static>
        {(
          [
            [0, 0.62, 0.35],
            [-1.35, 0.62, 0.35],
            [-0.68, 1.72, 0.35],
          ] as Vec3[]
        ).map((p, i) => (
          <group key={i} position={p} rotation={[Math.PI / 2, 0, 0]}>
            <mesh material={toon("#6b4636")} castShadow>
              <cylinderGeometry args={[0.6, 0.6, 1, 14]} />
            </mesh>
            {[-0.35, 0.35].map((y) => (
              <mesh key={y} position={[0, y, 0]} material={toon("#4a4a5e")}>
                <cylinderGeometry args={[0.63, 0.63, 0.1, 14]} />
              </mesh>
            ))}
          </group>
        ))}
      </Static>
    </group>
  );
}

/** Slow sheets of mist, one over another. */
function Mist({ at, size, colour, n = 2, strength = 0.32 }: { at: Vec3; size: Vec2; colour: string; n?: number; strength?: number }) {
  const g = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => Array.from({ length: n }, () => new THREE.MeshBasicMaterial({ map: mistTexture(), color: colour, transparent: true, opacity: strength, depthWrite: false, side: THREE.DoubleSide })),
    [n, colour, strength],
  );
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    g.current?.children.forEach((m, i) => {
      m.position.x = Math.sin(c * 0.12 + i * 2) * size[0] * 0.05;
      m.position.z = Math.cos(c * 0.1 + i * 3) * size[1] * 0.04;
      m.scale.setScalar(1 + Math.sin(c * 0.2 + i) * 0.04);
    });
  });
  return (
    <group ref={g} position={at} userData={still}>
      {mats.map((m, i) => (
        <mesh key={i} position={[0, i * 0.35, 0]} rotation={[-Math.PI / 2, 0, i * Math.PI]} material={m} renderOrder={2 + i}>
          <planeGeometry args={size} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the crypt

const C = BELOW.crypt;

/** Shelves for the dead, three high, let into a wall. Most of them are in. */
function Loculi({ x, seed, w = 2.3 }: { x: number; seed: number; w?: number }) {
  const r = rng(seed * 991 + 7);
  return (
    <group position={[x, 0, 0]}>
      {[1, 2.6, 4.2].map((y, i) => {
        const skulls = 1 + Math.floor(r() * 3);
        return (
          <group key={y} position={[0, y, 0]}>
            <mesh geometry={wallGeometry([[-w / 2, 0], [w / 2, 0], [w / 2, 0.75], [w * 0.36, 1.1], [0, 1.24], [-w * 0.36, 1.1], [-w / 2, 0.75]])} position={[0, 0, 0.02]} material={toon("#171523")} />
            <Beam at={[0, -0.08, 0.16]} size={[w + 0.3, 0.17, 0.4]} c="#6c7088" />
            {Array.from({ length: skulls }, (_, k) => (
              <group key={k} position={[(k - (skulls - 1) / 2) * 0.7 + (r() - 0.5) * 0.2, 0.26, 0.2]} rotation={[0, (r() - 0.5) * 0.9, 0]} scale={0.8}>
                <Skull />
              </group>
            ))}
            {i === 0 && skulls < 3 && (
              <mesh position={[w * 0.36, 0.16, 0.2]} rotation={[0, 0, Math.PI / 2]} material={toon("#efe7d2")}>
                <cylinderGeometry args={[0.05, 0.05, 0.6, 6]} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** A half-round pillar up a wall, and the start of the vault it held up. */
function Rib({ x, h }: { x: number; h: number }) {
  return (
    <group position={[x, 0, 0]}>
      <Beam at={[0, 0.3, 0.16]} size={[0.9, 0.6, 0.5]} c="#7b7f97" />
      <mesh position={[0, h / 2, 0.08]} material={toonMap(tiled(graveyardTexture(), 0.4, 3))} receiveShadow>
        <boxGeometry args={[0.6, h, 0.44]} />
      </mesh>
      <Beam at={[0, h - 1.4, 0.18]} size={[0.92, 0.36, 0.56]} c="#7b7f97" />
      <Beam at={[0, h - 0.5, 0.75]} size={[0.5, 0.5, 1.9]} rot={[-0.75, 0, 0]} c="#696d85" />
    </group>
  );
}

const wing = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.12);
  for (const [x, y] of [[0.35, 0.24], [0.95, 0.1], [0.8, -0.16], [0.55, -0.08], [0.32, -0.24], [0, -0.14]]) s.lineTo(x, y);
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
})();

/** Every time the clock strikes, a cloud of them comes up out of the crack. */
function CrackBats({ strike }: { strike: LidsPiece["strike"] }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#241c3e", side: THREE.DoubleSide }), []);
  const cx = (CRACK.x1 + CRACK.x) / 2 + 3;
  const cz = (CRACK.n + CRACK.s) / 2;
  useFrame(({ clock }) => {
    const t = sinceStrike(strike, gameRefs.physTime);
    refs.current.forEach((b, i) => {
      if (!b) return;
      const s = t - (i % 5) * 0.1;
      b.visible = s > 0 && s < 3.4;
      if (!b.visible) return;
      const a = i * 2.4 + s * (1.6 + (i % 3) * 0.4);
      const r = 0.6 + s * (1.6 + (i % 4) * 0.5);
      b.position.set(cx + Math.cos(a) * r * 1.4, -0.3 + s * (2.3 + (i % 4) * 0.6), cz + Math.sin(a) * r * 0.8);
      b.rotation.y = -a;
      const f = Math.sin(clock.elapsedTime * 22 + i) * 0.8;
      b.children[0].rotation.z = f;
      b.children[1].rotation.z = -f;
    });
  });
  return (
    <group userData={still}>
      {Array.from({ length: 14 }, (_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} scale={0.6} visible={false}>
          <mesh geometry={wing} material={mat} />
          <mesh geometry={wing} material={mat} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
}

function CandleStand({ at, h = 1.7 }: { at: Vec3; h?: number }) {
  return (
    <group position={at} userData={still}>
      <Static>
        <mesh position={[0, h / 2, 0]} material={toon("#3a3a4c")}>
          <cylinderGeometry args={[0.045, 0.06, h, 6]} />
        </mesh>
        <mesh position={[0, 0.05, 0]} material={toon("#3a3a4c")}>
          <cylinderGeometry args={[0.26, 0.34, 0.1, 8]} />
        </mesh>
        <Beam at={[0, h, 0]} size={[0.9, 0.06, 0.08]} c="#3a3a4c" />
        {[-0.38, 0, 0.38].map((x) => (
          <mesh key={x} position={[x, h + 0.16, 0]} material={toon("#efe7d2")}>
            <cylinderGeometry args={[0.055, 0.065, 0.28, 7]} />
          </mesh>
        ))}
      </Static>
      {[-0.38, 0, 0.38].map((x) => (
        <Flame key={x} at={[x, h + 0.3, 0]} size={0.15} />
      ))}
      <Halo at={[0, h + 0.4, 0]} size={3.4} strength={0.42} />
    </group>
  );
}

function Crypt({ live, strike }: { live: boolean; strike: LidsPiece["strike"] }) {
  const stone = useMemo(() => tinted(graveyardTexture(), 1.5, 3, "#8fa3b8"), []);
  const cz = (C.nookZ + C.z2) / 2;
  const cx = (C.x1 + C.x2) / 2;
  return (
    <>
      <Side a={[C.x1, C.z1]} b={[C.nookX, C.z1]} h={C.h} paper={stone} dado={0} door={LOW_DOOR.crypt - (C.x1 + C.nookX) / 2} gap={LOW_DOOR} />
      <Side a={[C.nookX, C.z1]} b={[C.nookX, C.nookZ]} h={C.h} paper={stone} dado={0}>
        <Static>
          <Loculi x={-2.6} seed={1} />
          <Rib x={0} h={C.h} />
          <Loculi x={2.6} seed={2} />
        </Static>
      </Side>
      <Side a={[C.nookX, C.nookZ]} b={[C.x2, C.nookZ]} h={C.h} paper={stone} dado={0}>
        <Static>
          {[-7.6, -2.5, 2.5, 7.6].map((x, i) => (
            <Loculi key={x} x={x} seed={i + 3} w={2.8} />
          ))}
          {[-5, 0, 5].map((x) => (
            <Rib key={x} x={x} h={C.h} />
          ))}
        </Static>
        {[-5, 0, 5].map((x) => (
          <group key={x}>
            <Bracket at={[x, 3, 0.3]} s={1.4} />
            <Light at={[x, 3, 0.3]} s={1.4} />
          </group>
        ))}
      </Side>
      <Side a={[C.x2, C.nookZ]} b={[C.x2, C.z2]} h={C.h} paper={stone} dado={0}>
        <Static>
          {[-5.4, 5.4].map((x, i) => (
            <Loculi key={x} x={x} seed={i + 9} w={2.6} />
          ))}
          <Rib x={-2.8} h={C.h} />
          <Rib x={2.8} h={C.h} />
          {/* His own arms, over his own coffin. */}
          <mesh geometry={wallGeometry([[-1.3, 0.4], [1.3, 0.4], [1.3, 3], [0.8, 4.2], [0, 4.8], [-0.8, 4.2], [-1.3, 3]])} position={[0, 0, 0.03]} material={toon("#5c1f38")} />
          <Beam at={[0, 2.7, 0.08]} size={[0.2, 2, 0.06]} c={BRASS} />
          <Beam at={[0, 3.1, 0.08]} size={[1.1, 0.2, 0.06]} c={BRASS} />
        </Static>
        {[-2.8, 2.8].map((x) => (
          <group key={x}>
            <Bracket at={[x, 3, 0.3]} s={1.4} />
            <Light at={[x, 3, 0.3]} s={1.4} colour="#ff7a8a" flame="#ffc0c0" />
          </group>
        ))}
      </Side>
      <Side a={[C.x2, C.z2]} b={[C.x1, C.z2]} h={C.h} paper={stone} dado={0} door={cx - LOW_DOOR.river} gap={LOW_DOOR}>
        <Static>
          {[-9.4, -4.4, 0.6].map((x, i) => (
            <Loculi key={x} x={x} seed={i + 13} w={2.8} />
          ))}
          {[-6.9, -1.9, 3.4].map((x) => (
            <Rib key={x} x={x} h={C.h} />
          ))}
        </Static>
        {[-6.9, -1.9].map((x) => (
          <group key={x}>
            <Bracket at={[x, 3, 0.3]} s={1.4} />
            <Light at={[x, 3, 0.3]} s={1.4} />
          </group>
        ))}
      </Side>
      <Side a={[C.x1, C.z2]} b={[C.x1, C.z1]} h={C.h} paper={stone} dado={0}>
        <Static>
          {[-10.4, 6.4, 10.6].map((x, i) => (
            <Loculi key={x} x={x} seed={i + 17} w={2.4} />
          ))}
          {[-7.8, 3.8, 8.5].map((x) => (
            <Rib key={x} x={x} h={C.h} />
          ))}
        </Static>
      </Side>
      <CandleStand at={[C.x1 + 0.6, Y, C.z1 + 0.6]} />
      <CandleStand at={[26.9, Y, 42.5]} h={1.5} />
      {/* Something down there is glowing. */}
      <Halo at={[37, -0.6, (CRACK.n + CRACK.s) / 2]} size={13} colour="#54ffa8" strength={0.34} />
      <LightPool at={[36, 0, (CRACK.n + CRACK.s) / 2]} size={[19, 8]} colour="#3dffa0" strength={0.6} />
      <Mist at={[36, 0.2, (CRACK.n + CRACK.s) / 2]} size={[19, 7]} colour="#7dffc8" n={2} strength={0.26} />
      {live && <CrackBats strike={strike} />}
      <LightPool at={[28.4, Y + 0.004, 21]} size={6} strength={0.32} />
      <LightPool at={[28.4, Y + 0.005, 41]} size={6} strength={0.36} />
      <LightPool at={[40, Y + 0.004, 29.2]} size={[15, 5]} strength={0.26} />
      <LightPool at={[47.4, Y + 0.005, 35]} size={[5, 9]} colour="#ff6a80" strength={0.24} />
      <LightPool at={[40, Y + 0.004, 41]} size={[14, 5]} strength={0.26} />
      {live && <pointLight position={[38, Y + 4.4, cz]} color="#a8ffd0" intensity={26} distance={20} decay={1.5} />}
    </>
  );
}

// ------------------------------------------------------------------ the river

const V = BELOW.river;
const WATER = Y - 0.5;

/** A wall of raw rock, from a to b (the way round a Side goes). It's only there from inside. */
function Rock({ a, b, h, seed, gap }: { a: Vec2; b: Vec2; h: number; seed: number; gap?: { at: number; half: number; h: number } }) {
  const g = useRef<THREE.Group>(null);
  const from = useContext(SeenFrom);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n: Vec2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const geometry = useMemo(() => {
    const r = rng(seed * 7919 + 3);
    const nx = Math.max(2, Math.round(l / 1.15));
    const ny = 7;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const y = -1.1 + ((h + 1.1) * j) / ny;
        // Bulging out at the foot and leaning in at the top.
        const lean = Math.max(0, j / ny - 0.45) ** 2 * 4.4;
        pts.push(new THREE.Vector3(-l / 2 + (l * i) / nx, y + (j && j < ny ? (r() - 0.5) * 0.6 : 0), (i && i < nx ? r() * 0.5 : 0.1) * (j < 2 ? 0.35 : 1) + lean));
      }
    const pos: number[] = [];
    const push = (...p: THREE.Vector3[]) => p.forEach((q) => pos.push(q.x, q.y, q.z));
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i;
        const [p, q, s, t] = [pts[k], pts[k + 1], pts[k + nx + 2], pts[k + nx + 1]];
        const mx = (p.x + q.x) / 2;
        if (gap && Math.abs(mx - gap.at) < gap.half && (p.y + t.y) / 2 < gap.h) continue;
        push(p, q, s, p, s, t);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    return geo;
  }, [l, h, seed, gap]);
  useFrame(({ camera }) => {
    if (g.current && !from) g.current.visible = (camera.position.x - m[0]) * n[0] + (camera.position.z - m[1]) * n[1] > 0.05;
  });
  const mat = useMemo(() => new THREE.MeshToonMaterial({ color: "#5a6a86", gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  if (from && (from[0] - m[0]) * n[0] + (from[1] - m[1]) * n[1] < 0) return null;
  return (
    <group ref={g} position={[m[0], Y, m[1]]} rotation={[0, Math.atan2(n[0], n[1]), 0]} userData={still}>
      <mesh geometry={geometry} material={mat} receiveShadow />
    </group>
  );
}

/** The river itself: black, with something green about it, sliding west under the bridge. */
function Water({ live }: { live: boolean }) {
  const tex = useMemo(() => {
    const t = waterTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const mat = useMemo(() => new THREE.MeshToonMaterial({ map: tex, color: "#24505a", emissive: "#06201f", gradientMap: toonGradient() }), [tex]);
  const fall = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!live) return;
    tex.offset.x = (clock.elapsedTime * 0.09) % 1;
    fall.current?.children.forEach((c, i) => {
      const u = (clock.elapsedTime * 0.85 + i / 9) % 1;
      c.position.y = 7.4 * (1 - u * u);
      c.scale.y = 0.6 + u;
    });
  });
  const z = (RIVER.n + RIVER.s) / 2;
  return (
    <>
      <mesh position={[(V.x1 + V.x2) / 2, WATER, (RIVER.n - 0.4 + V.z2) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow>
        <planeGeometry args={[V.x2 - V.x1, V.z2 - RIVER.n + 0.4]} />
      </mesh>
      {live && <Sheen w={V.x2 - V.x1} d={V.z2 - RIVER.n + 0.4} at={[(V.x1 + V.x2) / 2, WATER + 0.01, (RIVER.n - 0.4 + V.z2) / 2]} shine={0.16} scale={0.7} flow={[-0.5, 0]} />}
      {/* It comes in over a fall at the east end. */}
      <group position={[V.x2 - 0.6, WATER, z + 1.4]} userData={still}>
        <Static>
          <mesh position={[0, 3.8, 0]} rotation={[0, -Math.PI / 2, 0]} material={shining("#5fc9b6")}>
            <planeGeometry args={[4.6, 7.8]} />
          </mesh>
          {[-1.7, -0.6, 0.7, 1.8].map((x, i) => (
            <mesh key={x} position={[-0.03, 3.8, x]} rotation={[0, -Math.PI / 2, 0]} material={shining(i % 2 ? "#8be6d2" : "#48a99c")}>
              <planeGeometry args={[0.55, 7.8]} />
            </mesh>
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[-0.35 - (i % 3) * 0.3, 0.05, (i - 4) * 0.58]} material={toon("#dffaf2")}>
              <sphereGeometry args={[0.34 + (i % 4) * 0.09, 8, 6]} />
            </mesh>
          ))}
        </Static>
        <group ref={fall}>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[-0.07, 4, ((i * 5) % 9) * 0.5 - 2]} rotation={[0, -Math.PI / 2, 0]} material={shining("#d8fff4")}>
              <planeGeometry args={[0.14, 0.9]} />
            </mesh>
          ))}
        </group>
        <Halo at={[-1, 1.4, 0]} size={7} colour="#8dffe0" strength={0.36} />
      </group>
      {/* ...and goes away into the dark at the west. */}
      <mesh position={[V.x1 + 0.5, WATER, z]} rotation={[0, Math.PI / 2, 0]} material={toon("#0b0a16")} userData={still}>
        <circleGeometry args={[3.4, 24, 0, Math.PI]} />
      </mesh>
    </>
  );
}

/** They bob past on the current, and they all think it's very funny when somebody falls in. */
function Bobbing() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const jaws = useMemo(() => Array.from({ length: 7 }, () => ({ current: null as THREE.Group | null })), []);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    const wet = !!b && b.y < WATER + 0.3;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const l = V.x2 - V.x1 - 3;
      const u = (c * 0.028 * (1 + (i % 3) * 0.18) + i / 7) % 1;
      const lane = RIVER.n + 2 + ((i * 3) % 7) * 0.82;
      // Out of the ferry's way.
      const x = V.x2 - 1.6 - u * l;
      g.position.set(x, WATER + 0.06 + Math.sin(c * 1.7 + i * 2) * 0.06, lane + Math.sin(c * 0.4 + i) * 0.3);
      const face = b ? Math.atan2(b.x - x, b.z - lane) : 0;
      g.rotation.set(Math.sin(c * 1.3 + i) * 0.16, face, Math.sin(c + i * 1.7) * 0.2);
      g.scale.setScalar(0.72 * Math.min(1, u * 14, (1 - u) * 14));
      const jaw = jaws[i].current;
      if (jaw) jaw.rotation.x = wet ? Math.abs(Math.sin(c * 14 + i)) * 0.6 : 0.05;
    });
  });
  return (
    <group userData={still}>
      {jaws.map((jaw, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Skull jaw={jaw} />
        </group>
      ))}
    </group>
  );
}

function Stalactites() {
  const r = rng(77);
  return (
    <group userData={still}>
      <Static>
        {Array.from({ length: 22 }, (_, i) => {
          const s = 0.5 + r() * 0.8;
          const edge = i % 2 ? V.z1 + 1.2 + r() * 1.6 : V.z2 - 1.2 - r() * 1.6;
          return (
            <mesh key={i} position={[V.x1 + 1 + r() * (V.x2 - V.x1 - 2), Y + V.h - s * 1.6, edge]} rotation={[Math.PI, r() * 3, 0]} material={toon(i % 3 ? "#4c5a78" : "#62739a")}>
              <coneGeometry args={[s * 0.42, s * 3.4, 6]} />
            </mesh>
          );
        })}
      </Static>
    </group>
  );
}

const DOOR_IN = { at: LOW_DOOR.river - (V.x1 + V.x2) / 2, half: 2.2, h: 4.4 };
function River({ live }: { live: boolean }) {
  return (
    <>
      <Rock a={[V.x1, V.z1]} b={[V.x2, V.z1]} h={V.h} seed={1} gap={DOOR_IN} />
      <Rock a={[V.x2, V.z1]} b={[V.x2, V.z2]} h={V.h} seed={2} />
      <Rock a={[V.x2, V.z2]} b={[V.x1, V.z2]} h={V.h} seed={3} />
      <Rock a={[V.x1, V.z2]} b={[V.x1, V.z1]} h={V.h} seed={4} />
      <Water live={live} />
      {live && <Bobbing />}
      <Stalactites />
      {/* The rock the near bank's cut out of. */}
      <group userData={still}>
        <Static>
          <mesh position={[15.2, Y + 0.05, 49.3]} material={toon("#3e4a64")} receiveShadow>
            <boxGeometry args={[21.8, 1.1, 9.6]} />
          </mesh>
          {/* (Spread by the golden ratio, so they don't fall into rows.) */}
          {Array.from({ length: 16 }, (_, i) => {
            const r = rng(i * 7919 + 101);
            for (let k = 0; k < 5; k++) r();
            const s = 0.45 + r() * r() * 1.5;
            const [u, v] = [(i * 0.618 + r() * 0.08) % 1, (i * 0.2817 + r() * 0.2) % 1];
            return (
              <mesh key={i} position={[5.6 + u * 19, Y + 0.6 + s * 0.24, 45.6 + v * 7]} rotation={[r(), r() * 3, r()]} scale={[s * 1.3, s, s]} material={toon(i % 2 ? "#52628a" : "#475576")} castShadow>
                <icosahedronGeometry args={[0.9, 0]} />
              </mesh>
            );
          })}
          {/* The bridge's arch. */}
          <mesh position={[RIVER.bridge, Y - 0.5, (RIVER.n + RIVER.s) / 2]} rotation={[0, Math.PI / 2, 0]} material={toonMap(tiled(graveyardTexture(), 3, 1))}>
            <torusGeometry args={[3.9, 0.35, 6, 20, Math.PI]} />
          </mesh>
          {[-1, 1].map((s) =>
            [0, 1, 2, 3].map((i) => (
              <mesh key={`${s}${i}`} position={[RIVER.jetty + s * 0.72, Y - 0.35, RIVER.n + 0.35 + i * 0.45]} material={toon("#5a4238")} castShadow>
                <cylinderGeometry args={[0.085, 0.1, i % 3 ? 0.9 : 1.9, 7]} />
              </mesh>
            )),
          )}
        </Static>
      </group>
      <CandleStand at={[26.5, Y, V.z1 + 1.2]} />
      <CandleStand at={[24.6, Y, 70.5]} h={1.6} />
      <LightPool at={[28.5, Y + 0.004, 48]} size={6} strength={0.34} />
      <LightPool at={[7, Y + 0.004, 56]} size={6} strength={0.34} />
      <LightPool at={[21.5, Y + 0.004, 69]} size={[7, 5]} strength={0.34} />
      <LightPool at={[17, Y + 0.004, 56.5]} size={[12, 5]} colour="#8dffc0" strength={0.2} />
      <LightPool at={[16, WATER + 0.02, 62.6]} size={[24, 9]} colour="#3dffa0" strength={0.2} />
      <Mist at={[17, WATER + 0.25, 63]} size={[27, 9]} colour="#9affd8" n={2} strength={0.17} />
      {live && <pointLight position={[18, Y + 5, 62]} color="#8dffd0" intensity={34} distance={24} decay={1.5} />}
    </>
  );
}

const STRIKE: LidsPiece["strike"] = { period: 13, on: 5, phase: 0.3 };

/** The room this hole's in, and the ones you can see into from it. */
export default function Below({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  const strike = (hole.pieces.find((p) => p.kind === "lids") as LidsPiece | undefined)?.strike ?? STRIKE;
  // Where you'd be looking from, into a room that isn't yours.
  const here: Vec2 = n === 10 ? [28.4, 10] : n === 11 ? [29, 36] : [28.5, 52];
  const room = (k: number, what: React.ReactNode) =>
    k === n ? what : Math.abs(k - n) > 1 ? null : (
      <SeenFrom.Provider value={here}>
        <StillLife>{what}</StillLife>
      </SeenFrom.Provider>
    );
  return (
    <>
      {/* (Not up the stairs again: from the crypt there's only the door you came in by.) */}
      {n === 10 && <Stairwell live />}
      {room(11, <Crypt live={n === 11} strike={strike} />)}
      {room(12, <River live={n === 12} />)}
      <mesh position={[28, -0.05, 38]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#0c0a18")} userData={still}>
        <planeGeometry args={[160, 170]} />
      </mesh>
      <Threshold z1={S.foot - 0.3} z2={C.z1 + 0.1} half={LOW_DOOR.half} x={LOW_DOOR.crypt} />
      <Threshold z1={C.z2 - 0.2} z2={V.z1 + 0.2} half={LOW_DOOR.half} x={LOW_DOOR.river} />
    </>
  );
}
