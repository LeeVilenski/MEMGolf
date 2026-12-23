"use client";

// The rooms behind the entrance hall, one after another with their doors open:
// the great hall, the dining room, the ballroom, the library. Whichever you're
// playing, the ones either side are really there through the doorways. A wall is
// only drawn from inside its room, so nothing ever comes between you and the
// ball. (The library and upstairs are in NightRooms.tsx.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { toon, toonMap } from "../materials";
import { Static, StillLife } from "../Static";
import { gameRefs } from "../refs";
import type { DancePiece } from "../holes/hauntedTypes";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { FLOOR_Y as Y, HOUSE_X as X, NIGHT, ROOMS, SMALL_DOOR } from "../holes/haunted/plan";
import { PILLARS } from "../holes/haunted/rooms";
import { Beam, Chandelier, skin } from "./House";
import { Flame, Halo, LightPool, shining } from "./Glow";
import { Gallery, Library, Nursery } from "./NightRooms";
import { BRASS, Banner, Bracket, DARK, Light, Portrait, Sconce, SeenFrom, Side, TallWindow, Threshold } from "./RoomParts";
import { sinceStrike } from "./clock";
import { clockFaceTexture, graveyardTexture, tiled, wallpaperTexture } from "./textures";

// ------------------------------------------------------------------ the great hall

function GreatHall({ live }: { live: boolean }) {
  const R = ROOMS.hall;
  const cx = (R.x1 + R.x2) / 2;
  const stone = skin(tiled(graveyardTexture(), 1, 1));
  const column = toonMap(tiled(graveyardTexture(), 1.6, 2), "#b9aecb");
  /** Along a side wall, from the middle, going north. */
  const len = R.z2 - R.z1;
  const u = (d: number) => d - len / 2;
  const decor = (s: 1 | -1) => (
    <>
      {[5.85, 14.15, 22.9].map((d) => (
        <Static key={d}>
          <TallWindow at={[s * u(d), 5.5, 0]} w={1.9} h={2.5} moon />
        </Static>
      ))}
      {[2.2, 26.3].map((d, i) => (
        <Banner key={d} at={[s * u(d), 6.3, 0.3]} c={(i === 0) === (s > 0) ? "#7a1c33" : "#2f3f7a"} trim={BRASS} />
      ))}
    </>
  );
  return (
    <>
      <Side a={[R.x1, R.z1]} b={[R.x2, R.z1]} h={R.h} paper={stone} door={0}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Banner at={[s * 4.6, 6.6, 0.3]} c={s > 0 ? "#7a1c33" : "#2f3f7a"} trim={BRASS} />
            <Sconce at={[s * 3.35, 3.4, 0.1]} s={1.3} />
          </group>
        ))}
      </Side>
      <Side a={[R.x2, R.z2]} b={[R.x1, R.z2]} h={R.h} paper={stone}>
        {/* The way you came in: it's shut behind you. */}
        <Static>
          <group position={[0, 0, 0.12]}>
            {[-1, 1].map((s) => (
              <group key={s}>
                <Beam at={[s * 1.06, 2.3, 0]} size={[2.06, 4.6, 0.16]} c="#5a3a40" />
                {[0.8, 2.3, 3.8].map((y) => (
                  <Beam key={y} at={[s * 1.06, y, 0.1]} size={[1.9, 0.16, 0.08]} c="#2e2a3c" />
                ))}
                <mesh position={[s * 0.28, 2.2, 0.16]} material={toon(BRASS)}>
                  <torusGeometry args={[0.15, 0.035, 6, 14]} />
                </mesh>
                <Beam at={[s * 2.3, 2.4, 0.04]} size={[0.4, 4.9, 0.3]} c={DARK} />
              </group>
            ))}
            <Beam at={[0, 4.85, 0.04]} size={[5, 0.42, 0.34]} c={DARK} />
          </group>
        </Static>
        {[-1, 1].map((s) => (
          <Sconce key={s} at={[s * 3.6, 3.4, 0.1]} s={1.3} />
        ))}
      </Side>
      <Side a={[R.x1, R.z2]} b={[R.x1, R.z1]} h={R.h} paper={stone}>{decor(1)}</Side>
      <Side a={[R.x2, R.z1]} b={[R.x2, R.z2]} h={R.h} paper={stone}>{decor(-1)}</Side>
      <group userData={{ noCam: true, fade: true }}>
        <Static>
          {PILLARS.map(([x, z]) => (
            <group key={`${x}:${z}`} position={[x, Y, z]}>
              <mesh position={[0, 0.3, 0]} material={column} castShadow receiveShadow>
                <cylinderGeometry args={[0.6, 0.64, 0.6, 8]} />
              </mesh>
              <mesh position={[0, 3.5, 0]} material={column} castShadow receiveShadow>
                <cylinderGeometry args={[0.4, 0.46, 5.9, 10]} />
              </mesh>
              <mesh position={[0, 6.7, 0]} material={column}>
                <cylinderGeometry args={[0.74, 0.42, 0.7, 8]} />
              </mesh>
            </group>
          ))}
        </Static>
      </group>
      {PILLARS.map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, Y + 3.5, z]} rotation={[0, x > X ? -Math.PI / 2 : Math.PI / 2, 0]} userData={{ noCam: true, noFade: true }}>
          <Sconce at={[0, 0, 0.42]} s={1.4} />
        </group>
      ))}
      {/* Beams across from pillar to pillar: that's what the axes hang from. */}
      <group userData={{ noCam: true, noFade: true }}>
        <Static>
          {[PILLARS[0][1], PILLARS[2][1]].map((z, i) => (
            <Beam key={z} at={[cx, Y + 5.86, z - i * 0.3]} size={[R.x2 - R.x1, 0.42, 0.5]} c="#4a3340" />
          ))}
        </Static>
      </group>
      <LightPool at={[cx, Y + 0.004, R.z2 - 10]} size={[12, 9]} strength={0.24} />
      <LightPool at={[cx, Y + 0.004, R.z2 - 18.4]} size={[12, 9]} strength={0.24} />
      {live && <pointLight position={[cx, Y + 4.6, R.z2 - 14.2]} color="#ffae62" intensity={34} distance={20} decay={1.5} />}
    </>
  );
}

// ------------------------------------------------------------------ the dining room

function Fireplace() {
  return (
    <>
      <Static>
        {[-1, 1].map((s) => (
          <Beam key={s} at={[s * 1.75, 1.35, 0.3]} size={[0.7, 2.7, 0.7]} c="#8f86a6" />
        ))}
        <Beam at={[0, 2.5, 0.3]} size={[3, 0.6, 0.7]} c="#8f86a6" />
        <Beam at={[0, 2.95, 0.4]} size={[4.6, 0.24, 0.95]} c="#6d6584" />
        <Beam at={[0, 1.15, 0.1]} size={[2.8, 2.2, 0.04]} c="#14101c" />
        {[-0.45, 0.1, 0.5].map((x, i) => (
          <mesh key={x} position={[x, 0.24 + (i % 2) * 0.14, 0.42]} rotation={[0.2, i, Math.PI / 2]} material={toon("#4a3030")}>
            <cylinderGeometry args={[0.12, 0.12, 1.3, 7]} />
          </mesh>
        ))}
        {[-1.6, -0.9, 1.1, 1.7].map((x, i) => (
          <mesh key={x} position={[x, 3.3, 0.45]} material={toon(i % 2 ? BRASS : "#b4bdd2")}>
            <cylinderGeometry args={[0.13 + (i % 3) * 0.03, 0.09, 0.45, 9]} />
          </mesh>
        ))}
      </Static>
      {[-0.55, -0.1, 0.4].map((x, i) => (
        <Flame key={x} at={[x, 0.35, 0.45]} size={0.5 + (i % 2) * 0.25} colour={i % 2 ? "#7dffab" : "#2fc873"} />
      ))}
      <Halo at={[0, 1.1, 0.9]} size={6} strength={0.32} colour="#3fdc83" />
    </>
  );
}

function DiningRoom({ live }: { live: boolean }) {
  const R = ROOMS.dining;
  const paper = useMemo(() => {
    const m = skin(tiled(wallpaperTexture(), 1.3, 1.3)).clone() as THREE.MeshToonMaterial;
    m.color.set("#a8d0b4");
    return m;
  }, []);
  const mid = (R.z2 - R.z1) / 2;
  return (
    <>
      <Side a={[R.x1, R.z1]} b={[R.x2, R.z1]} h={R.h} paper={paper} door={0}>
        <Static>
          <Portrait at={[-5.8, 4.1, 0]} w={2.2} h={2.9} coat="#5a2436" hair="#8f8c94" beard />
          <Portrait at={[5.8, 4.1, 0]} w={2.2} h={2.9} coat="#2f3f5a" hair="#5a3a30" />
        </Static>
        {[-1, 1].map((s) => (
          <Sconce key={s} at={[s * 3.5, 3.5, 0.1]} />
        ))}
      </Side>
      <Side a={[R.x2, R.z2]} b={[R.x1, R.z2]} h={R.h} paper={paper} door={0}>
        {[-1, 1].map((s) => (
          <Sconce key={s} at={[s * 5, 3.5, 0.1]} />
        ))}
      </Side>
      {/* West: moonlight, and the sideboard. */}
      <Side a={[R.x1, R.z2]} b={[R.x1, R.z1]} h={R.h} paper={paper}>
        <Static>
          {[6, 14, 22].map((d) => (
            <TallWindow key={d} at={[d - mid, 4.1, 0]} w={1.9} h={3.7} moon />
          ))}
          <Portrait at={[10 - mid, 4.2, 0]} coat="#46305a" hair="#e8e0ea" />
          <Portrait at={[18 - mid, 4.2, 0]} coat="#3a4a30" hair="#2c2430" beard face="#b9b8a0" />
        </Static>
      </Side>
      {/* East: the fire. It's been burning green since the cook left. */}
      <Side a={[R.x2, R.z1]} b={[R.x2, R.z2]} h={R.h} paper={paper}>
        <group position={[mid - 15, 0, 0]}>
          <Fireplace />
        </group>
        <Static>
          <Portrait at={[mid - 15, 5, 0]} w={2.6} h={2.6} coat="#7a1c33" hair="#1d1a24" />
          <Portrait at={[mid - 7.5, 4.1, 0]} coat="#2f3f5a" hair="#c9a15a" />
          <Portrait at={[mid - 22.5, 4.1, 0]} coat="#5a3a24" hair="#8f8c94" beard />
        </Static>
      </Side>
      <Chandelier at={[X, Y + 6.3, R.z2 - 13]} lit={live} />
      <LightPool at={[R.x2 - 2, Y + 0.004, R.z2 - 15]} size={[6, 8]} colour="#5dff9f" strength={0.22} />
      <LightPool at={[X, Y + 0.004, R.z2 - 24]} size={[14, 8]} strength={0.24} />
      {[6, 14, 22].map((d) => (
        <LightPool key={d} at={[R.x1 + 2.2, Y + 0.004, R.z2 - d]} size={[5, 3]} colour="#7f9dff" strength={0.28} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the ballroom

/** The big clock over the far end. Its minute hand gets to twelve when it's about to strike. */
function BigClock({ at, strike }: { at: Vec3; strike: DancePiece["strike"] }) {
  const minute = useRef<THREE.Group>(null);
  const pendulum = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = gameRefs.physTime;
    const since = sinceStrike(strike, t);
    const left = strike.period - since;
    const on = since < strike.on;
    if (minute.current) minute.current.rotation.z = on ? 0 : (left / (strike.period - strike.on)) * Math.PI * 2;
    if (pendulum.current) pendulum.current.rotation.z = on ? 0 : Math.sin(clock.elapsedTime * 3) * 0.3;
    // It shudders as it winds up, and jumps at every stroke.
    const k = on ? Math.exp(-(since % 1.1) * 5) * (since < 3.3 ? 1 : 0) : left < 2 ? 0.35 : 0;
    if (face.current) {
      face.current.scale.setScalar(1 + (on ? k * 0.08 : 0));
      face.current.rotation.z = Math.sin(clock.elapsedTime * 45) * 0.03 * k;
    }
  });
  return (
    <group position={at}>
      <Static>
        <Beam at={[0, -1.55, -0.05]} size={[1.2, 1.5, 0.3]} c="#3d2834" />
        <Beam at={[0, -1.5, 0.1]} size={[0.86, 1.3, 0.02]} c="#171020" />
        {[-1, 1].map((s) => (
          <Beam key={s} at={[s * 0.9, 1.35, 0]} size={[1.5, 0.2, 0.3]} rot={[0, 0, -s * 0.45]} c="#5c3a48" />
        ))}
      </Static>
      <group ref={pendulum} position={[0, -0.9, 0.16]}>
        <Beam at={[0, -0.5, 0]} size={[0.05, 1, 0.02]} c={BRASS} />
        <mesh position={[0, -1.05, 0.02]} material={toon("#f3cc6e")}>
          <circleGeometry args={[0.24, 20]} />
        </mesh>
      </group>
      <group ref={face}>
        <Static>
          <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={toon("#4a2a38")}>
            <cylinderGeometry args={[1.42, 1.42, 0.3, 28]} />
          </mesh>
          <mesh position={[0, 0, 0.21]} material={shining(clockFaceTexture())}>
            <circleGeometry args={[1.2, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.2]} material={toon(BRASS)}>
            <torusGeometry args={[1.28, 0.1, 8, 32]} />
          </mesh>
          {/* Eleven. */}
          <group rotation={[0, 0, Math.PI / 6]} position={[0, 0, 0.24]}>
            <Beam at={[0, 0.3, 0]} size={[0.13, 0.75, 0.02]} c="#2a1420" />
          </group>
        </Static>
        <group ref={minute} position={[0, 0, 0.27]}>
          <Beam at={[0, 0.42, 0]} size={[0.08, 1.1, 0.02]} c="#2a1420" />
        </group>
        <Halo at={[0, 0, 0.6]} size={5} strength={0.4} colour="#ffe2a0" />
      </group>
    </group>
  );
}

function Ballroom({ live, strike }: { live: boolean; strike: DancePiece["strike"] }) {
  const R = ROOMS.ballroom;
  const paper = useMemo(() => {
    const m = skin(tiled(wallpaperTexture(), 1.1, 1.1)).clone() as THREE.MeshToonMaterial;
    m.color.set("#a9b0ea");
    return m;
  }, []);
  // Round the drum, in flat panels, from one side of the south passage to the other.
  const panels = useMemo(() => {
    const aS = Math.asin(R.half / R.r);
    const aN = Math.asin(R.north / R.r);
    const at = (a: number): Vec2 => [R.x + Math.sin(a) * R.r, R.z + Math.cos(a) * R.r];
    const out: { a: Vec2; b: Vec2; i: number }[] = [];
    const n = 7;
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const p = at(s * (aS + ((Math.PI - aN - aS) * i) / n));
        const q = at(s * (aS + ((Math.PI - aN - aS) * (i + 1)) / n));
        out.push(s > 0 ? { a: q, b: p, i } : { a: p, b: q, i });
      }
    return out;
  }, [R]);
  const zN = R.z - Math.sqrt(R.r ** 2 - R.north ** 2);
  const zS = R.z + Math.sqrt(R.r ** 2 - R.half ** 2);
  return (
    <>
      {panels.map(({ a, b, i }, k) => {
        const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return (
          <Side key={k} a={a} b={b} h={R.h} paper={paper} dado={1.2}>
            <Static>
              {i % 2 === 1 ? (
                <TallWindow at={[0, 4.2, 0]} w={2.3} h={5} moon />
              ) : (
                <>
                  {/* A looking glass. It doesn't show the dancers. */}
                  <Beam at={[0, 4, 0.05]} size={[1.9, 3.8, 0.1]} c="#c9a24f" />
                  <Beam at={[0, 4, 0.09]} size={[1.6, 3.5, 0.06]} c="#5d6aa8" />
                  <Beam at={[0.25, 4.3, 0.13]} size={[0.2, 3, 0.01]} rot={[0, 0, -0.35]} c="#8d9bd6" />
                  <Bracket at={[0, 2.35, 0.1]} s={1.3} />
                </>
              )}
              {[-1, 1].map((s) => (
                <Beam key={s} at={[(s * w) / 2, R.h / 2, 0.08]} size={[0.5, R.h, 0.34]} c="#8d86b8" />
              ))}
            </Static>
            {i % 2 === 0 && <Light at={[0, 2.35, 0.1]} s={1.3} colour="#8fb4ff" flame="#cfe4ff" />}
          </Side>
        );
      })}
      {/* The alcove at the far end, the clock over it. */}
      <Side a={[R.x - R.north, R.z1]} b={[R.x + R.north, R.z1]} h={R.h} paper={paper} dado={1.2} door={0} gap={SMALL_DOOR}>
        <BigClock at={[0, 6.1, 0.25]} strike={strike} />
      </Side>
      <Side a={[R.x - R.north, zN]} b={[R.x - R.north, R.z1]} h={R.h} paper={paper} dado={1.2} />
      <Side a={[R.x + R.north, R.z1]} b={[R.x + R.north, zN]} h={R.h} paper={paper} dado={1.2} />
      {/* The passage in from the dining room: a carved balustrade, so you see the whole floor from the tee. */}
      <group userData={{ noCam: true, noFade: true }}>
        <Static>
          {[-1, 1].map((k) => (
            <group key={k} position={[R.x + k * (R.half + 0.2), Y, (R.z2 + zS) / 2]}>
              <Beam at={[0, 1.18, 0]} size={[0.3, 0.14, R.z2 - zS]} c="#8d86b8" />
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} position={[0, 0.85, ((i + 0.5) / 9 - 0.5) * (R.z2 - zS)]} material={toon("#6d669c")} castShadow>
                  <cylinderGeometry args={[0.07, 0.11, 0.55, 7]} />
                </mesh>
              ))}
              {[-1, 1].map((e) => (
                <Beam key={e} at={[0, 0.8, (e * (R.z2 - zS)) / 2]} size={[0.42, 1.6, 0.42]} c="#8d86b8" />
              ))}
            </group>
          ))}
        </Static>
      </group>
      <Chandelier at={[R.x, Y + 7.2, R.z]} lit={live} />
      {panels.filter((p) => p.i % 2 === 1).map(({ a, b }, k) => {
        const mx = (a[0] + b[0]) / 2;
        const mz = (a[1] + b[1]) / 2;
        return <LightPool key={k} at={[mx + (R.x - mx) * 0.3, Y + 0.004, mz + (R.z - mz) * 0.3]} size={5.4} colour="#86a6ff" strength={0.42} />;
      })}
      <LightPool at={[R.x, Y + 0.006, R.z]} size={9} colour="#ffcf9a" strength={0.22} />
      <LightPool at={[R.x, Y + 0.006, R.z1 + 2.2]} size={4.6} colour="#ffe2a0" strength={0.32} />
    </>
  );
}

const STRIKE: DancePiece["strike"] = { period: 15, on: 5, phase: 0.2 };

/** The room this hole's in, and the ones you can see into from it. */
export default function Rooms({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  const strike = (hole.pieces.find((p) => p.kind === "dance") as DancePiece | undefined)?.strike ?? STRIKE;
  // Where you'd be looking from, into a room that isn't yours: the middle of your own.
  const here: Vec2 = n < 8 ? [X, [-57, -89, -122, -150][n - 4]] : n === 8 ? [18, -204] : [18, -224];
  const upstairs = n > 7;
  const room = (k: number, what: React.ReactNode) =>
    k === n ? what : Math.abs(k - n) > 1 || k > 7 !== upstairs ? null : (
      <SeenFrom.Provider value={here}>
        <StillLife>{what}</StillLife>
      </SeenFrom.Provider>
    );
  return (
    <>
      {room(4, <GreatHall live={n === 4} />)}
      {room(5, <DiningRoom live={n === 5} />)}
      {room(6, <Ballroom live={n === 6} strike={strike} />)}
      {room(7, <Library live={n === 7} />)}
      {room(8, <Gallery live={n === 8} />)}
      {room(9, <Nursery live={n === 9} />)}
      {/* The cellars' dark, under it all. */}
      <mesh position={[X, Y - 0.09, upstairs ? -215 : -100]} rotation={[-Math.PI / 2, 0, 0]} material={shining(n === 6 ? "#0d1130" : "#15101f")} userData={{ noCam: true, noFade: true }}>
        <planeGeometry args={[150, upstairs ? 110 : 200]} />
      </mesh>
      {upstairs ? (
        <Threshold z1={NIGHT.nursery.z2} z2={NIGHT.gallery.z1} half={SMALL_DOOR.half} x={SMALL_DOOR.nursery} />
      ) : (
        <>
          <Threshold z1={ROOMS.dining.z2} z2={ROOMS.hall.z1} />
          <Threshold z1={ROOMS.ballroom.z2} z2={ROOMS.dining.z1} half={2.2} />
          <Threshold z1={NIGHT.library.z2} z2={ROOMS.ballroom.z1} half={SMALL_DOOR.half} />
        </>
      )}
    </>
  );
}
