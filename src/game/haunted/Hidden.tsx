"use client";

// The rooms nobody was meant to find: the laboratory behind the river, the attic
// and the chapel. (See plan.ts.)
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { FLOOR_Y as Y, HIDDEN } from "../holes/haunted/plan";
import { WARDROBE } from "../holes/haunted/hidden";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { once } from "../beasts/loft";
import { Hand, Lump } from "../people/Folk";
import { Static } from "../Static";
import { sinceHaunt } from "./fx";
import { Flames, Halo, LightPool, shining } from "./Glow";
import { Coil } from "./HiddenPieces";
import { Beam, Chandelier, skin, wallGeometry } from "./House";
import { BRASS, DARK, Portrait, Side, TallWindow } from "./RoomParts";
import { BOLT } from "./rules";
import { Skull } from "./Skeleton";
import { atticTexture, ebonyTexture, flagsTexture, graveyardTexture, labTexture, moonWindowTexture, stainedTexture, sumsTexture, tiled } from "./textures";

const still = { noCam: true, noFade: true };
const tinted = (tex: THREE.Texture, u: number, v: number, c: string) => {
  const m = skin(tiled(tex, u, v)).clone() as THREE.MeshToonMaterial;
  m.color.set(c);
  return m;
};
const ramp = (t: number, a: number, b: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};

type Box = { x1: number; z1: number; x2: number; z2: number; h: number };
/** Four walls, each with whatever's on it. */
function Walls({ of: r, paper, n, e, s, w, dado = 0 }: { of: Box; paper: THREE.Material; n?: React.ReactNode; e?: React.ReactNode; s?: React.ReactNode; w?: React.ReactNode; dado?: number }) {
  return (
    <>
      <Side a={[r.x1, r.z1]} b={[r.x2, r.z1]} h={r.h} paper={paper} dado={dado}>{n}</Side>
      <Side a={[r.x2, r.z1]} b={[r.x2, r.z2]} h={r.h} paper={paper} dado={dado}>{e}</Side>
      <Side a={[r.x2, r.z2]} b={[r.x1, r.z2]} h={r.h} paper={paper} dado={dado}>{s}</Side>
      <Side a={[r.x1, r.z2]} b={[r.x1, r.z1]} h={r.h} paper={paper} dado={dado}>{w}</Side>
    </>
  );
}

/** A floor that's only for looking at, where the course isn't. */
function Ground({ x1, z1, x2, z2, mat, y = Y - 0.12, u }: { x1: number; z1: number; x2: number; z2: number; mat: THREE.Material; y?: number; /** How far one repeat of its texture goes, lined up with its neighbours. (Or it's stretched to fit.) */ u?: number }) {
  const g = useMemo(() => {
    const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1);
    const uv = g.attributes.uv;
    if (u) for (let i = 0; i < uv.count; i++) uv.setXY(i, (x1 + uv.getX(i) * (x2 - x1)) / u, (-z2 + uv.getY(i) * (z2 - z1)) / u);
    return g;
  }, [x1, z1, x2, z2, u]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} position={[(x1 + x2) / 2, y, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={mat} receiveShadow userData={still} />;
}

// ------------------------------------------------------------------ the laboratory

const L = HIDDEN.lab;
const GLOW = ["#7dff8a", "#ff8ad0", "#8ad8ff", "#ffd36b"];

/** A shelf of things in jars. Some of them look back. */
function Jars({ at, w, seed }: { at: Vec3; w: number; seed: number }) {
  const n = Math.floor(w / 0.72);
  return (
    <group position={at}>
      <Beam at={[0, 0, 0.24]} size={[w, 0.1, 0.5]} c="#5c4150" />
      {Array.from({ length: n }, (_, i) => {
        const k = (i * 5 + seed * 3) % 7;
        const x = (i - (n - 1) / 2) * 0.72;
        const h = 0.42 + (k % 3) * 0.12;
        const c = GLOW[(i + seed) % 4];
        if (k === 6) return null;
        return (
          <group key={i} position={[x, 0.05, 0.25]}>
            <mesh position={[0, h / 2, 0]} material={shining(c)}>
              <cylinderGeometry args={[0.17, 0.17, h, 10]} />
            </mesh>
            <mesh position={[0, h + 0.04, 0]} material={toon("#3a3f52")}>
              <cylinderGeometry args={[0.19, 0.19, 0.09, 10]} />
            </mesh>
            {k < 3 ? (
              // An eye.
              <group position={[0, h * 0.5, 0.13]}>
                <mesh material={toon("#fbf7ea")}>
                  <sphereGeometry args={[0.1, 10, 8]} />
                </mesh>
                <mesh position={[0, 0, 0.09]} material={shining("#20172e")}>
                  <sphereGeometry args={[0.04, 8, 6]} />
                </mesh>
              </group>
            ) : (
              <Beam at={[0, h * 0.45, 0.17]} size={[0.2, 0.16, 0.02]} c="#f3ead6" />
            )}
          </group>
        );
      })}
    </group>
  );
}

/** A box with its edges taken off. */
const slab = (w: number, h: number, d: number, r: number) => once(`slab:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r));

/** The one he's been making: he lies there till the lightning comes, and then he sits up. */
function Monster() {
  const showcase = useContext(ShowcaseContext);
  const torso = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const t = showcase ? 1e6 : sinceHaunt("galvanised", gameRefs.physTime);
    const zap = BOLT.charge + BOLT.strike;
    const up = ramp(t, zap - 0.1, zap + 0.5) * (1 - ramp(t, 7, 9));
    const twitch = t > 0.3 && t < zap ? Math.sin(c * 50) * 0.03 : 0;
    if (torso.current) torso.current.rotation.x = -1.42 * (1 - up) + twitch + Math.sin(c * 0.9) * 0.015;
    // (A finger or two, now and then, while he's waiting.)
    if (arms.current) arms.current.rotation.x = -1.35 * up - (c % 6.5 < 0.35 ? Math.abs(Math.sin(c * 18)) * 0.12 : 0);
    if (eyes.current) eyes.current.visible = up > 0.2;
    if (head.current) head.current.rotation.y = up * Math.sin(c * 1.4) * 0.35;
  });
  const skinC = toon("#8fbf7f");
  const coat = toon("#3f3a58");
  return (
    <group position={[16.4, Y, 13.4]} rotation={[0, 0, 0]} userData={still}>
      <Static>
        <Beam at={[0, 1, -0.2]} size={[1.5, 0.18, 3.6]} c="#8f9bb0" />
        {[-0.6, 0.6].map((x) => [-1.7, 1.3].map((z) => <Beam key={`${x}${z}`} at={[x, 0.42, z]} size={[0.12, 1.1, 0.12]} c="#3a3f52" />))}
        {/* A sheet over his legs, and two big boots. */}
        <mesh geometry={slab(1.05, 0.4, 1.7, 0.17)} position={[0, 1.24, 0.65]} material={toon("#cfd6dc")} castShadow />
        <Beam at={[0, 1.1, 0.7]} size={[1.56, 0.12, 1.5]} c="#e4e9ec" />
        {[-0.25, 0.25].map((x) => (
          <group key={x} position={[x, 1.42, 1.62]} rotation={[0.12, 0, x * 0.5]}>
            <mesh geometry={slab(0.32, 0.62, 0.26, 0.09)} material={toon("#2b2438")} castShadow />
            <mesh geometry={slab(0.35, 0.65, 0.09, 0.04)} position={[0, 0, 0.14]} material={toon("#4a3f5c")} castShadow />
          </group>
        ))}
      </Static>
      <group ref={torso} position={[0, 1.18, -0.2]} rotation={[-1.42, 0, 0]}>
        <Static>
          <mesh geometry={slab(0.95, 1.25, 0.52, 0.16)} position={[0, 0.62, 0]} material={coat} castShadow />
          <mesh geometry={slab(1.12, 0.34, 0.5, 0.15)} position={[0, 1.08, 0]} material={coat} castShadow />
          <mesh geometry={slab(0.36, 0.95, 0.12, 0.05)} position={[0, 0.72, 0.225]} material={toon("#7a8f6a")} />
          {[-1, 1].map((k) => <Beam key={k} at={[k * 0.2, 0.98, 0.265]} size={[0.13, 0.5, 0.05]} rot={[0, 0, k * -0.22]} c="#554d78" />)}
          {[0.35, 0.6].map((y) => <Lump key={y} at={[0, y, 0.29]} s={0.03} c="#2b2438" />)}
          <mesh position={[0, 1.27, 0.02]} material={skinC}>
            <cylinderGeometry args={[0.2, 0.24, 0.22, 16]} />
          </mesh>
        </Static>
        <group ref={head} position={[0, 1.6, 0.05]}>
          <Static>
            <mesh geometry={slab(0.56, 0.68, 0.52, 0.13)} material={skinC} castShadow />
            {/* A jaw, a flat top to his hair, and a fringe cut with a knife and fork. */}
            <mesh geometry={slab(0.5, 0.24, 0.5, 0.1)} position={[0, -0.24, 0.04]} material={skinC} castShadow />
            <mesh geometry={slab(0.63, 0.24, 0.59, 0.09)} position={[0, 0.32, -0.02]} material={toon("#2b2438")} castShadow />
            {[-0.21, -0.07, 0.07, 0.21].map((x, k) => <Lump key={x} at={[x, 0.21, 0.255]} s={[0.075, k % 2 ? 0.1 : 0.07, 0.035]} c="#2b2438" />)}
            <mesh geometry={slab(0.5, 0.1, 0.13, 0.045)} position={[0, 0.115, 0.255]} material={toon("#7aa86c")} castShadow />
            <Lump at={[0, -0.05, 0.29]} s={[0.06, 0.085, 0.075]} c="#7aa86c" />
            <Beam at={[0, -0.19, 0.285]} size={[0.24, 0.03, 0.03]} c="#3f5a3a" />
            {/* Stitches. */}
            <Beam at={[0.2, -0.02, 0.268]} size={[0.02, 0.2, 0.02]} rot={[0, 0, 0.4]} c="#5a3a4a" />
            {[-0.06, 0, 0.06].map((y) => <Beam key={y} at={[0.2 - y * 0.4, -0.02 + y, 0.27]} size={[0.07, 0.016, 0.02]} rot={[0, 0, 0.4]} c="#5a3a4a" />)}
            {[-0.13, 0.13].map((x) => (
              <Beam key={x} at={[x, 0.02, 0.265]} size={[0.12, 0.03, 0.02]} c="#3f5a3a" />
            ))}
            {[-1, 1].map((s) => (
              <group key={s}>
                <Lump at={[s * 0.29, 0.02, -0.02]} s={[0.05, 0.1, 0.07]} c="#8fbf7f" />
                <mesh position={[s * 0.32, -0.21, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#b9c4d6")} castShadow>
                  <cylinderGeometry args={[0.045, 0.045, 0.16, 12]} />
                </mesh>
                <mesh position={[s * 0.41, -0.21, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#8f9bb0")} castShadow>
                  <cylinderGeometry args={[0.078, 0.078, 0.05, 6]} />
                </mesh>
              </group>
            ))}
          </Static>
          <group ref={eyes} visible={false}>
            {[-0.13, 0.13].map((x) => (
              <mesh key={x} position={[x, 0.03, 0.28]} material={shining("#fff7b0")}>
                <sphereGeometry args={[0.065, 10, 8]} />
              </mesh>
            ))}
          </group>
        </group>
        <group ref={arms} position={[0, 1.08, 0]}>
          <Static>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.6, 0, 0]}>
                <mesh position={[0, -0.4, 0]} material={toon("#4a4468")} castShadow>
                  <capsuleGeometry args={[0.145, 0.7, 5, 14]} />
                </mesh>
                <mesh position={[0, -0.88, 0]} material={skinC} castShadow>
                  <cylinderGeometry args={[0.085, 0.085, 0.16, 12]} />
                </mesh>
                <group position={[0, -1.04, 0]} rotation={[Math.PI, 0, 0]} scale={0.16}>
                  <Hand skin="#8fbf7f" side={s} />
                </group>
              </group>
            ))}
          </Static>
        </group>
      </group>
    </group>
  );
}

/** A tall glass tank of something green, with somebody floating in it. */
function Tank({ at }: { at: Vec3 }) {
  const inside = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#7dffa0", transparent: true, opacity: 0.32, depthWrite: false }), []);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    if (!inside.current) return;
    inside.current.position.y = 1.7 + Math.sin(c * 0.8) * 0.16;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    // It keeps an eye on the ball.
    if (b) inside.current.rotation.y = Math.atan2(b.x - at[0], b.z - at[2]) + Math.sin(c * 0.5) * 0.1;
  });
  return (
    <group position={at} userData={still}>
      <Static>
        {[0.2, 3.35].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={toon("#4a5068")} castShadow>
            <cylinderGeometry args={[0.95, 1, 0.42, 18]} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.57 + 0.8) * 0.88, 1.8, Math.sin(i * 1.57 + 0.8) * 0.88]} material={toon(BRASS)}>
            <cylinderGeometry args={[0.05, 0.05, 2.8, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 5.4, 0]} material={toon("#4a5068")}>
          <cylinderGeometry args={[0.16, 0.16, 4, 8]} />
        </mesh>
      </Static>
      <group ref={inside} position={[0, 1.7, 0]}>
        <group scale={1.15}>
          <Skull />
        </group>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[(i - 2) * 0.11, -0.5, -0.02]} rotation={[0, 0, (i - 2) * 0.14]} material={toon("#d8f0d8")}>
            <coneGeometry args={[0.06, 0.55, 6]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 1.8, 0]} material={mat} renderOrder={2}>
        <cylinderGeometry args={[0.84, 0.84, 2.8, 18, 1, true]} />
      </mesh>
      <Halo at={[0, 1.8, 0]} size={5} colour="#7dff9a" strength={0.42} />
    </group>
  );
}

/** Dials that never agree, and one very big switch. */
function Panel({ at }: { at: Vec3 }) {
  const needles = useRef<(THREE.Mesh | null)[]>([]);
  const lever = useRef<THREE.Group>(null);
  const showcase = useContext(ShowcaseContext);
  useFrame(({ clock }) => {
    const t = showcase ? 1e6 : sinceHaunt("galvanised", gameRefs.physTime);
    const hot = t < 3 ? 1 : 0;
    needles.current.forEach((n, i) => {
      if (n) n.rotation.z = hot ? -1.5 + Math.sin(clock.elapsedTime * 40 + i) * 0.2 : Math.sin(clock.elapsedTime * (0.9 + i * 0.3) + i * 2) * 0.8;
    });
    if (lever.current) lever.current.rotation.x = 0.5 + ramp(t, 0, 0.25) * (1 - ramp(t, 3, 3.6)) * 1.9;
  });
  return (
    <group position={at}>
      <Static>
        <Beam at={[0, 1.7, 0.16]} size={[4.6, 2.6, 0.3]} c="#4a5068" />
        <Beam at={[0, 3.05, 0.2]} size={[4.8, 0.16, 0.44]} c={BRASS} />
        {[-1.5, -0.5, 0.5].map((x) => (
          <group key={x} position={[x, 2.25, 0.33]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
              <cylinderGeometry args={[0.44, 0.44, 0.06, 20]} />
            </mesh>
            <mesh position={[0, 0, 0.035]} material={toon("#f3ead6")}>
              <circleGeometry args={[0.37, 20]} />
            </mesh>
          </group>
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[-1.9 + (i % 6) * 0.5, 1.05 + Math.floor(i / 6) * 0.38, 0.33]} material={shining(GLOW[(i * 3) % 4])}>
            <sphereGeometry args={[0.09, 8, 6]} />
          </mesh>
        ))}
        <Beam at={[1.6, 1.7, 0.36]} size={[0.6, 1.5, 0.1]} c="#2b2438" />
      </Static>
      {[-1.5, -0.5, 0.5].map((x, i) => (
        <mesh key={x} ref={(m) => void (needles.current[i] = m)} position={[x, 2.2, 0.38]} material={toon("#c8455e")}>
          <boxGeometry args={[0.045, 0.5, 0.02]} />
        </mesh>
      ))}
      <group ref={lever} position={[1.6, 1.7, 0.42]}>
        <Beam at={[0, 0.42, 0]} size={[0.1, 0.84, 0.08]} c={BRASS} />
        <mesh position={[0, 0.88, 0]} material={toon("#c8455e")}>
          <sphereGeometry args={[0.15, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}

function Laboratory() {
  const brick = useMemo(() => tinted(graveyardTexture(), 1.4, 2.6, "#86a8a0"), []);
  const tile = useMemo(() => toonMap(tiled(labTexture(), 1, 1)), []);
  const board = useMemo(() => shining(sumsTexture()), []);
  const lab = { ...L, x1: 6.6, x2: 32 };
  return (
    <>
      <Walls
        of={lab}
        paper={brick}
        n={
          <>
            <Panel at={[4.6, 0.3, 0]} />
            <Static>
              <Jars at={[-6.4, 2.2, 0]} w={7.4} seed={1} />
              <Jars at={[-6.4, 3.5, 0]} w={7.4} seed={4} />
            </Static>
            <Halo at={[-6.4, 3, 0.8]} size={6} colour="#8affc0" strength={0.26} />
          </>
        }
        e={
          <Static>
            <Jars at={[-5.6, 2.4, 0]} w={6.6} seed={2} />
            <Jars at={[-5.6, 3.8, 0]} w={5} seed={5} />
            <TallWindow at={[8, 3.6, 0]} w={1.6} h={3} moon />
          </Static>
        }
        s={
          <Static>
            <TallWindow at={[-7, 3.8, 0]} w={1.8} h={3.2} moon />
            <Jars at={[4, 2.4, 0]} w={7.4} seed={3} />
          </Static>
        }
        w={
          <Static>
            {/* The sum he was doing, chalk and all. */}
            <mesh position={[-2.6, 2.7, 0.1]} material={board}>
              <planeGeometry args={[5, 3.1]} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s}>
                <Beam at={[-2.6 + s * 2.55, 2.7, 0.12]} size={[0.16, 3.3, 0.14]} c={DARK} />
                <Beam at={[-2.6, 2.7 + s * 1.6, 0.12]} size={[5.2, 0.16, 0.18]} c={DARK} />
              </group>
            ))}
            <Jars at={[7.4, 2.6, 0]} w={6} seed={6} />
          </Static>
        }
      />
      <Ground x1={12.2} z1={10.2} x2={24.8} z2={16.8} mat={tile} u={4} />
      <Ground x1={6.6} z1={10.2} x2={12.2} z2={16.8} mat={tile} u={4} />
      <Ground x1={29.2} z1={L.z1} x2={32} z2={21.2} mat={tile} u={4} />
      {/* (Past the end of the vat, by the tee.) */}
      <Ground x1={29.2} z1={26.5} x2={32} z2={L.z2} mat={tile} u={4} />
      <Ground x1={6.6} z1={L.z1} x2={8.8} z2={10.2} mat={tile} u={4} />
      <Ground x1={6.6} z1={16.8} x2={7.8} z2={L.z2} mat={tile} u={4} />
      <Monster />
      <Tank at={[22.2, Y - 0.1, 13.4]} />
      <Coil at={[13, Y - 0.1, 15.6]} h={3} />
      <Coil at={[19.8, Y - 0.1, 11.4]} h={3} />
      {/* A bench of bubbling glass. */}
      <group position={[9.4, Y - 0.1, 13.4]} userData={still}>
        <Static>
          <Beam at={[0, 1.05, 0]} size={[3.4, 0.14, 1.6]} c="#6b4636" />
          {[-1.5, 1.5].map((x) => [-0.6, 0.6].map((z) => <Beam key={`${x}${z}`} at={[x, 0.5, z]} size={[0.14, 1, 0.14]} c="#5a3a30" />))}
          {(
            [
              [-1.2, 0.34, 0],
              [-0.3, 0.24, 1],
              [0.5, 0.4, 2],
              [1.3, 0.26, 3],
            ] as Vec3[]
          ).map(([x, r, k]) => (
            <group key={x} position={[x, 1.12, (k % 2) * 0.3 - 0.15]}>
              <mesh position={[0, r, 0]} material={shining(GLOW[k])}>
                <sphereGeometry args={[r, 14, 10]} />
              </mesh>
              <mesh position={[0, r * 2.2, 0]} material={toon("#cfe6e0")}>
                <cylinderGeometry args={[r * 0.24, r * 0.3, r * 1.2, 10]} />
              </mesh>
            </group>
          ))}
        </Static>
        <Halo at={[0.2, 1.7, 0]} size={4} colour="#c8ffb0" strength={0.32} />
      </group>
      {/* Pipes across the ceiling to the thing over the table. */}
      <group userData={still}>
        <Static>
          <Beam at={[16, Y + 7.6, 17.6]} size={[0.5, 0.5, 26]} c="#4a5068" />
          <Beam at={[18.5, Y + 7.5, 24]} size={[23.6, 0.36, 0.36]} c="#4a5068" />
          <Beam at={[18.5, Y + 7.5, 11.6]} size={[23.6, 0.36, 0.36]} c="#4a5068" />
        </Static>
      </group>
      <LightPool at={[27, Y + 0.004, 28.6]} size={5.5} colour="#ffe0a0" strength={0.26} />
      <LightPool at={[14.6, Y + 0.004, 8]} size={6} colour="#ffe0a0" strength={0.34} />
      <LightPool at={[10, Y + 0.004, 23]} size={6} colour="#7dffb0" strength={0.2} />
      <LightPool at={[22, Y + 0.004, 19]} size={[10, 5]} colour="#7dffb0" strength={0.2} />
      <pointLight position={[20, Y + 2.4, 23.8]} color="#8dffa8" intensity={26} distance={16} decay={1.5} />
    </>
  );
}

// ------------------------------------------------------------------ the attic

const A = HIDDEN.attic;

/** Something under a dust sheet. It isn't moving. */
function Sheeted({ at, s, yaw = 0 }: { at: Vec3; s: Vec3; yaw?: number }) {
  const g = useMemo(() => {
    const p = [[0.02, 1], [0.3, 0.98], [0.46, 0.86], [0.5, 0.5], [0.56, 0.16], [0.62, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const l = new THREE.LatheGeometry(p.reverse(), 14);
    const v = l.getAttribute("position");
    // Folds, deeper toward the hem.
    for (let i = 0; i < v.count; i++) {
      const k = 1 + Math.sin(Math.atan2(v.getZ(i), v.getX(i)) * 7) * 0.07 * (1 - v.getY(i));
      v.setXYZ(i, v.getX(i) * k, v.getY(i), v.getZ(i) * k);
    }
    l.computeVertexNormals();
    return l;
  }, []);
  return <mesh geometry={g} position={at} scale={s} rotation={[0, yaw, 0]} material={toon("#c9c4dc")} castShadow />;
}

function Trunk({ at, yaw = 0, c = "#6b4636" }: { at: Vec3; yaw?: number; c?: string }) {
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <Beam at={[0, 0.36, 0]} size={[1.5, 0.72, 0.85]} c={c} />
      <mesh position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(c)} castShadow>
        <cylinderGeometry args={[0.43, 0.43, 1.5, 14, 1, false, 0, Math.PI]} />
      </mesh>
      {[-0.55, 0.55].map((x) => (
        <Beam key={x} at={[x, 0.42, 0]} size={[0.12, 0.86, 0.9]} c={BRASS} />
      ))}
      <Beam at={[0, 0.7, 0.45]} size={[0.2, 0.26, 0.06]} c={BRASS} />
    </group>
  );
}

/** A web across a corner. */
function Web({ at, yaw, s = 1.6 }: { at: Vec3; yaw: number; s?: number }) {
  const g = useMemo(() => {
    const pos: number[] = [];
    const line = (a: Vec2, b: Vec2) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Vec2 = [(-(b[1] - a[1]) / l) * 0.012, ((b[0] - a[0]) / l) * 0.012];
      pos.push(a[0] + n[0], a[1] + n[1], 0, b[0] + n[0], b[1] + n[1], 0, b[0] - n[0], b[1] - n[1], 0, a[0] + n[0], a[1] + n[1], 0, b[0] - n[0], b[1] - n[1], 0, a[0] - n[0], a[1] - n[1], 0);
    };
    const at = (i: number, r: number): Vec2 => [Math.cos(-i * 0.393) * r, Math.sin(-i * 0.393) * r];
    for (let i = 0; i < 5; i++) {
      line([0, 0], at(i, 1));
      if (i < 4) for (const r of [0.3, 0.5, 0.7, 0.88]) line(at(i, r), at(i + 1, r));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return geo;
  }, []);
  return <mesh geometry={g} position={at} rotation={[0, yaw, 0]} scale={s} material={shining("#aeb2d8")} />;
}

function Dust() {
  const m = useRef<THREE.InstancedMesh>(null);
  const N = 40;
  const o = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    if (!m.current) return;
    const c = clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      const x = A.x1 + 1 + ((i * 0.618 + c * 0.004) % 1) * 18;
      const z = A.z1 + 1 + ((i * 0.367) % 1) * 22;
      m.current.setMatrixAt(i, o.makeScale(0.022, 0.022, 0.022).setPosition(x + Math.sin(c * 0.3 + i) * 0.5, Y + 0.5 + ((i * 0.77 + c * 0.012) % 1) * 4, z + Math.cos(c * 0.25 + i * 2) * 0.5));
    }
    m.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={m} args={[undefined, shining("#dfe4ff"), N]} frustumCulled={false} userData={still}>
      <octahedronGeometry args={[1, 0]} />
    </instancedMesh>
  );
}

function Attic() {
  const boards = useMemo(() => tinted(atticTexture(), 3, 3, "#a79cc8"), []);
  const moon = shining(moonWindowTexture());
  const cx = (A.x1 + A.x2) / 2;
  const half = (A.x2 - A.x1) / 2;
  const eaves = A.h;
  const ridge = eaves + 5;
  const pitch = Math.atan2(ridge - eaves, half);
  const span = half / Math.cos(pitch);
  const round = (x: number, y: number, r: number) => (
    <group position={[x, y, 0.06]}>
      <mesh material={moon}>
        <circleGeometry args={[r, 28]} />
      </mesh>
      <mesh position={[0, 0, 0.05]} material={toon("#5c4150")}>
        <torusGeometry args={[r, 0.16, 8, 28]} />
      </mesh>
      <Beam at={[0, 0, 0.04]} size={[0.1, r * 2, 0.1]} c={DARK} />
      <Beam at={[0, 0, 0.04]} size={[r * 2, 0.1, 0.1]} c={DARK} />
    </group>
  );
  const gable = wallGeometry([[-half, eaves - 0.1], [half, eaves - 0.1], [0, ridge]]);
  const portrait = (x: number, i: number) => <Portrait at={[x, 3, 0.02]} w={1.5} h={2} coat={["#7a2f45", "#33527a", "#46643e"][i]} hair={["#d8d2c4", "#4a3328", "#2b2233"][i]} />;
  return (
    <>
      <Walls
        of={A}
        paper={boards}
        n={
          <Static>
            <mesh geometry={gable} material={boards} />
            {round(0, 6, 1.9)}
            {[-5.4, 6.6].map((x, i) => (
              <group key={x} rotation={[0, 0, i ? 0.05 : -0.07]}>
                {portrait(x, i)}
              </group>
            ))}
            <Web at={[-half + 0.1, eaves - 0.4, 0.4]} yaw={0.5} s={2.4} />
          </Static>
        }
        s={
          <Static>
            <mesh geometry={gable} material={boards} />
            {round(0, 6, 1.6)}
          </Static>
        }
        e={
          <Static>
            {[-8, -2, 4].map((x) => (
              <TallWindow key={x} at={[x, 3.5, 0]} w={1.7} h={2.6} moon />
            ))}
            {portrait(8, 2)}
            <Web at={[-12.2, eaves - 0.5, 0.4]} yaw={0.5} s={2} />
          </Static>
        }
        w={
          <Static>
            {[-8.4, -1, 7].map((x) => (
              <TallWindow key={x} at={[x, 3.5, 0]} w={1.7} h={2.6} moon />
            ))}
            <Web at={[-12.2, eaves - 0.5, 0.4]} yaw={0.5} s={2} />
          </Static>
        }
      />
      {/* The roof's bones; you see the slates between them only from inside. */}
      <group userData={still}>
        <Static>
          {Array.from({ length: 7 }, (_, i) => {
            const z = A.z1 + 1 + i * 3.85;
            return (
              <group key={i} position={[cx, Y, z]}>
                {[-1, 1].map((s) => (
                  <Beam key={s} at={[(s * half) / 2, (eaves + ridge) / 2, 0]} size={[span, 0.3, 0.26]} rot={[0, 0, -s * pitch]} c="#54415f" />
                ))}
                {i % 2 === 0 && <Beam at={[0, eaves + 1.9, 0]} size={[half * 1.25, 0.26, 0.24]} c="#63506e" />}
              </group>
            );
          })}
          <Beam at={[cx, Y + ridge, (A.z1 + A.z2) / 2]} size={[0.34, 0.4, A.z2 - A.z1]} c="#63506e" />
        </Static>
        <Static>
          {/* Things nobody's wanted for a hundred years, shut away where no ball can get at them. */}
          <Trunk at={[8.6, Y, 5.4]} yaw={0.3} />
          <Trunk at={[11.4, Y, 5.2]} yaw={-0.2} c="#4f5a7a" />
          <Trunk at={[11.8, Y, 9.4]} yaw={1.5} c="#6b4a5a" />
          <Trunk at={[8.4, Y, 15.6]} yaw={0.1} c="#5a5a78" />
          <Sheeted at={[WARDROBE.x, Y, WARDROBE.z]} s={[1.24, 2, 1.24]} />
          <Sheeted at={[8.6, Y, 8.4]} s={[1.5, 2.2, 1.4]} />
          <Sheeted at={[11, Y, 12.6]} s={[1.9, 1.3, 1.6]} yaw={0.6} />
          <Sheeted at={[8.4, Y, 12.4]} s={[1.3, 2.6, 1.3]} />
        </Static>
      </group>
      <Dust />
      {/* Moonlight through the windows, lying across the boards. */}
      <LightPool at={[10, Y + 0.004, 26]} size={6} colour="#b8c8ff" strength={0.4} />
      <LightPool at={[9.4, Y + 0.004, 14]} size={[5, 7]} colour="#b8c8ff" strength={0.32} />
      <LightPool at={[24.4, Y + 0.004, 18]} size={[5, 10]} colour="#b8c8ff" strength={0.3} />
      <LightPool at={[16.8, Y + 0.005, 6.8]} size={6} colour="#ffd9a0" strength={0.36} />
      <LightPool at={[16.4, Y + 0.004, 24]} size={[6, 8]} colour="#b8c8ff" strength={0.28} />
    </>
  );
}

// ------------------------------------------------------------------ the chapel

const H = HIDDEN.chapel;

function Stained({ at, w, h, kind }: { at: Vec3; w: number; h: number; kind: 0 | 1 | 2 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.05]} material={shining(stainedTexture(kind))}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[s * (w / 2 + 0.1), 0, 0.09]} size={[0.24, h + 0.2, 0.26]} c="#8a7f9a" />
          <Beam at={[s * w * 0.27, h / 2 + 0.3, 0.1]} size={[w * 0.78, 0.24, 0.26]} rot={[0, 0, -s * 0.66]} c="#8a7f9a" />
        </group>
      ))}
      <Beam at={[0, -h / 2 - 0.1, 0.16]} size={[w + 0.6, 0.22, 0.4]} c="#8a7f9a" />
    </group>
  );
}

const PEWS = [24.9, 27.2, 29.5, 31.8];

/** The congregation. They've been here a while, and they sway to the music. */
function Congregation() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const robe = useMemo(() => new THREE.LatheGeometry([[0.02, 1.02], [0.17, 0.96], [0.24, 0.8], [0.22, 0.62], [0.34, 0.3], [0.38, 0]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 12), []);
  const mat = useMemo(() => new THREE.MeshToonMaterial({ color: "#d4e4f4", emissive: "#4a6a8a", transparent: true, opacity: 0.78 }), []);
  const seats: Vec2[] = [[6.2, 0], [12.4, 0], [9, 1], [13.6, 2], [7.4, 3], [23.2, 0], [29, 1], [25, 2], [30.4, 3]].map(([x, i]) => [x, PEWS[i]]);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = Math.sin(c * 1.5 + (i % 3) * 0.3) * 0.1;
      g.position.y = Y + 0.6 + Math.sin(c * 1.1 + i) * 0.05;
      // Heads turn as it goes by.
      const [x, z] = seats[i];
      const near = b && Math.hypot(b.x - x, b.z - z) < 13;
      g.rotation.y += ((near ? Math.atan2(b.x - x, b.z - z) : Math.PI) - g.rotation.y) * 0.05;
    });
  });
  return (
    <group userData={still}>
      {seats.map(([x, z], i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} position={[x, Y + 0.6, z]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={robe} material={mat} renderOrder={2} />
          {[-0.08, 0.08].map((o) => (
            <mesh key={o} position={[o, 0.86, 0.185]} material={shining("#2c3558")}>
              <sphereGeometry args={[0.032, 7, 5]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Chapel() {
  const stone = useMemo(() => tinted(graveyardTexture(), 1.6, 2.6, "#a898b4"), []);
  const flags = useMemo(() => tinted(flagsTexture(), 8, 9, "#a89cb8"), []);
  const wood = toonMap(tiled(ebonyTexture(), 2, 0.6));
  const nave = (H.x1 + H.x2) / 2;
  const pillar = (x: number, h = H.h) => (
    <group key={x} position={[x, 0, 0.2]}>
      <Beam at={[0, 0.4, 0]} size={[1, 0.8, 0.7]} c="#7d7290" />
      <mesh position={[0, h / 2, 0]} material={toon("#978ba8")}>
        <cylinderGeometry args={[0.32, 0.32, h, 10]} />
      </mesh>
      <Beam at={[0, h - 2.4, 0]} size={[1, 0.36, 0.8]} c="#7d7290" />
      <Beam at={[0, h - 0.9, 1]} size={[0.4, 0.4, 3]} rot={[-0.7, 0, 0]} c="#8a7f9a" />
    </group>
  );
  const candles: Vec3[] = [];
  for (const x of [15, 21]) for (const z of [24, 28.4, 33.2]) candles.push([x, Y + 1.72, z]);
  return (
    <>
      <Walls
        of={H}
        paper={stone}
        n={
          <>
            <Static>
              {[-13, -5.2, 5.2, 13].map((x) => pillar(x))}
              <Stained at={[-9.2, 5, 0]} w={2.6} h={5.4} kind={0} />
              <Stained at={[9.2, 5, 0]} w={2.6} h={5.4} kind={1} />
              <group position={[0, 7.4, 0.06]}>
                <mesh material={shining(stainedTexture(3))}>
                  <circleGeometry args={[2.9, 36]} />
                </mesh>
                <mesh position={[0, 0, 0.06]} material={toon("#8a7f9a")}>
                  <torusGeometry args={[2.95, 0.24, 8, 36]} />
                </mesh>
              </group>
            </Static>
            <Halo at={[0, 7.4, 1]} size={11} colour="#ff9ac0" strength={0.26} />
          </>
        }
        s={
          <Static>
            {[-12, -4, 4, 12].map((x) => pillar(x))}
            <Beam at={[0, 2.4, 0.1]} size={[4.4, 4.8, 0.2]} c={DARK} />
            {[-1, 1].map((s) => (
              <Beam key={s} at={[s * 1.02, 2.3, 0.2]} size={[1.94, 4.4, 0.12]} c="#6b4636" />
            ))}
            <Stained at={[-8, 5.4, 0]} w={2.4} h={5} kind={2} />
            <Stained at={[8, 5.4, 0]} w={2.4} h={5} kind={2} />
          </Static>
        }
        e={
          <Static>
            {[-13.5, -6.5, 0.5, 7.5, 14].map((x) => pillar(x))}
            {([0, 1, 2, 0] as const).map((k, i) => (
              <Stained key={i} at={[-10 + i * 7, 5.4, 0]} w={2.6} h={5.6} kind={k} />
            ))}
          </Static>
        }
        w={
          <Static>
            {[-14, -7.5, -0.5, 6.5, 13.5].map((x) => pillar(x))}
            {([1, 2, 0, 1] as const).map((k, i) => (
              <Stained key={i} at={[-10.8 + i * 7, 5.4, 0]} w={2.6} h={5.6} kind={k} />
            ))}
          </Static>
        }
      />
      <Ground x1={H.x1} z1={H.z1} x2={H.x2} z2={H.z2} mat={flags} />
      <group userData={still}>
        <Static>
          {PEWS.map((z) =>
            [9.4, 26.8].map((x) => (
              <group key={`${x}${z}`} position={[x, Y - 0.1, z]}>
                <mesh position={[0, 0.62, 0.1]} material={wood} castShadow receiveShadow>
                  <boxGeometry args={[10, 0.14, 0.8]} />
                </mesh>
                <mesh position={[0, 0.95, 0.5]} rotation={[0.1, 0, 0]} material={wood} castShadow>
                  <boxGeometry args={[10, 1, 0.12]} />
                </mesh>
                {[-5, 5].map((o) => (
                  <Beam key={o} at={[o, 0.72, 0.2]} size={[0.18, 1.5, 1]} c="#5a3a4a" />
                ))}
              </group>
            )),
          )}
          {candles.map(([x, y, z]) => (
            <group key={`${x}${z}`} position={[x, y, z]}>
              <mesh position={[0, -0.95, 0]} material={toon("#b07f30")}>
                <cylinderGeometry args={[0.05, 0.07, 1.7, 7]} />
              </mesh>
              <mesh position={[0, -1.76, 0]} material={toon("#b07f30")}>
                <cylinderGeometry args={[0.24, 0.3, 0.12, 10]} />
              </mesh>
              <mesh position={[0, -0.02, 0]} material={toon("#efe7d2")}>
                <cylinderGeometry args={[0.09, 0.1, 0.36, 8]} />
              </mesh>
            </group>
          ))}
        </Static>
      </group>
      <Flames at={candles.map(([x, y, z]): Vec3 => [x, y + 0.16, z])} size={0.24} />
      {candles.map((c) => (
        <Halo key={`${c[0]}${c[2]}`} at={[c[0], c[1] + 0.3, c[2]]} size={2.6} strength={0.42} />
      ))}
      <Congregation />
      <group position={[nave, Y + 8.4, 25]} scale={1.8}>
        <Chandelier at={[0, 0, 0]} />
      </group>
      {/* The windows' colours, lying on the floor. */}
      <LightPool at={[18, Y + 0.004, 32]} size={6} strength={0.34} />
      <LightPool at={[7, Y + 0.004, 10]} size={[5, 8]} colour="#7aa0ff" strength={0.34} />
      <LightPool at={[17, Y + 0.004, 4.6]} size={[9, 5]} colour="#ff7ab0" strength={0.36} />
      <LightPool at={[29.4, Y + 0.004, 6]} size={[5, 7]} colour="#b07aff" strength={0.3} />
      <LightPool at={[23.6, Y + 0.005, 10.6]} size={5.5} colour="#ffd9a0" strength={0.4} />
      <pointLight position={[18, Y + 5, 18]} color="#ffcf9a" intensity={34} distance={20} decay={1.5} />
    </>
  );
}

/** The room this hole's in. (There's no seeing from one of these to another.) */
export default function Hidden({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  return (
    <>
      {n === 13 && <Laboratory />}
      {n === 14 && <Attic />}
      {n === 15 && <Chapel />}
      <mesh position={[18, -0.05, 18]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#0c0a18")} userData={still}>
        <planeGeometry args={[160, 160]} />
      </mesh>
    </>
  );
}
