"use client";

// What's below stairs: the skull on the banister, the piano that follows you
// down, the coffins and their sliding lids, and the ferry. What they do to a
// ball is in rules.ts.
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { CoffinPiece, CrashPianoPiece, FerryPiece, LidsPiece, NewelPiece } from "../holes/hauntedTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { FLOOR_Y as Y } from "../holes/haunted/plan";
import { SURFACE_GROUPS } from "../groups";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { addShake, play } from "../sfx";
import { ShowcaseContext } from "../showcase";
import { Hand, Head, Lump, Torso } from "../people/Folk";
import { Static } from "../Static";
import { useGame } from "../store";
import { useChimes } from "./chimes";
import { ferryAt, lidOut } from "./clock";
import { hauntFx, sinceHaunt } from "./fx";
import { Flame, Halo, LightPool, shining } from "./Glow";
import { Beam } from "./House";
import { Piano } from "./RoomPieces";
import { FERRY, JAW } from "./rules";
import { Bone, Skull } from "./Skeleton";
import { ebonyTexture, graveyardTexture, tiled } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const BRASS = "#d9a441";
const BRASS_DARK = "#9a6a26";
const scenery = { noCam: true, noFade: true };
const theBall = () => (gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null);

// ------------------------------------------------------------------ the skull on the last post

export function Newel({ piece }: { piece: NewelPiece }) {
  const showcase = useContext(ShowcaseContext);
  const head = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const gape = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!head.current || !jaw.current) return;
    const t = showcase ? 1e6 : sinceHaunt("jawed", gameRefs.physTime);
    const b = showcase ? null : theBall();
    // He can hear it coming down the rail.
    const near = b && t > 6 && b.y > piece.at[1] + 0.6 && b.x < piece.at[0] && Math.abs(b.z - piece.at[2]) < 0.6 ? 1 - clamp((piece.at[0] - b.x - 1) / 6) : 0;
    const chew = t > JAW.snap && t < JAW.snap + JAW.gulp ? Math.abs(Math.sin((t - JAW.snap) * 11)) * 0.35 : 0;
    const spit = ramp(t, JAW.snap + JAW.gulp - 0.08, JAW.snap + JAW.gulp + 0.05) * (1 - ramp(t, JAW.snap + JAW.gulp + 0.4, JAW.snap + JAW.gulp + 0.9));
    const open = Math.max(near, spit, chew, t < 0.12 ? 1 : 0, 0.12 + Math.sin(clock.elapsedTime * 1.4) * 0.05);
    gape.current += (open - gape.current) * (1 - Math.exp(-dt * 22));
    jaw.current.rotation.x = gape.current * 0.75;
    jaw.current.position.y = -0.27 - gape.current * 0.1;
    // Round to face the cup to spit it out.
    head.current.rotation.y = -Math.PI / 2 + ramp(t, JAW.snap + 0.2, JAW.snap + JAW.gulp - 0.1) * (1 - ramp(t, 3.4, 4.2)) * 2.4;
    head.current.rotation.x = -gape.current * 0.16;
  });
  return (
    <group position={piece.at} userData={scenery}>
      <Static>
        <Beam at={[0, 0.09, 0]} size={[0.9, 0.18, 0.9]} c="#4a3658" />
        <mesh position={[0, 0.32, 0]} material={toonMap(tiled(ebonyTexture(), 1, 0.6))} castShadow>
          <cylinderGeometry args={[0.24, 0.34, 0.36, 10]} />
        </mesh>
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
          <torusGeometry args={[0.27, 0.06, 8, 20]} />
        </mesh>
      </Static>
      <group ref={head} position={[0, piece.mouth + 0.42, 0]} rotation={[0, -Math.PI / 2, 0]} scale={1.75}>
        <Skull jaw={jaw} />
        <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
          <torusGeometry args={[0.2, 0.045, 6, 18]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.sin((i * Math.PI * 2) / 5) * 0.2, 0.36, Math.cos((i * Math.PI * 2) / 5) * 0.2]} material={toon(BRASS)}>
            <coneGeometry args={[0.05, 0.17, 5]} />
          </mesh>
        ))}
      </group>
      <Halo at={[-0.7, piece.mouth + 0.4, 0]} size={2.4} colour="#9dffb0" strength={0.28} />
    </group>
  );
}

// ------------------------------------------------------------------ the piano

const ROLL = 0.35;
const TUMBLE = 1.35;
const SKID = 0.35;
/** Look out behind you. (It goes clean over the ball.) */
export function CrashPiano({ piece }: { piece: CrashPianoPiece }) {
  const showcase = useContext(ShowcaseContext);
  const g = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Group>(null);
  const st = useRef({ at: -1, bumps: 0, told: false });
  const [a, o, z] = [piece.from, piece.over, piece.to];
  useFrame(() => {
    if (!g.current) return;
    const now = gameRefs.physTime;
    const s = st.current;
    const b = showcase ? null : theBall();
    if (s.at < 0 && b && useGame.getState().phase === "rolling" && b.z < piece.after[0] && b.y > piece.after[1] && b.x < piece.over[0] + 4) {
      s.at = now;
      play("creak", 1);
    }
    const t = s.at < 0 ? -1 : now - s.at;
    const p = g.current.position;
    const r = g.current.rotation;
    // (Till then it's behind the door at the top, listening.)
    g.current.visible = t >= 0;
    if (t < 0) return;
    const steps = 5;
    if (t < ROLL) {
      const k = (t / ROLL) ** 2;
      p.set(a[0] + (o[0] - a[0]) * k, a[1], a[2] + (o[2] - a[2]) * k);
      r.set(0, Math.PI, 0);
    } else if (t < ROLL + TUMBLE) {
      const k = (t - ROLL) / TUMBLE;
      const hop = k * steps;
      const n = Math.floor(hop);
      if (n > s.bumps) {
        s.bumps = n;
        play("thud", 0.9);
        play(n % 2 ? "piano" : "wood", 0.6);
        addShake(0.1);
      }
      const foot = z[2] + 8;
      p.set(o[0], o[1] + (z[1] - o[1]) * k + Math.sin((hop - n) * Math.PI) * 0.8 + 0.9 * Math.sin(k * Math.PI), o[2] + (foot - o[2]) * k);
      r.set(-k * Math.PI * 2, Math.PI + Math.sin(k * 7) * 0.4, Math.sin(k * 9) * 0.3);
    } else {
      const k = ramp(t, ROLL + TUMBLE, ROLL + TUMBLE + SKID);
      const foot = z[2] + 8;
      p.set(o[0] + (z[0] - o[0]) * k, z[1] + 0.18 * k, foot + (z[2] - foot) * k);
      r.set(0.16 * k, Math.PI + k * 0.9, -0.34 * k);
      if (k >= 1 && !s.told) {
        s.told = true;
        play("piano");
        addShake(0.3);
      }
    }
    if (dust.current) {
      const d = t - ROLL - TUMBLE - SKID;
      dust.current.visible = d > 0 && d < 1.4;
      dust.current.children.forEach((c, i) => {
        const e = 1 - Math.exp(-d * 3);
        const ang = i * 1.1;
        c.position.set(Math.cos(ang) * e * 2.2, 0.3 + e * (0.5 + (i % 3) * 0.5), Math.sin(ang) * e * 2.2);
        c.scale.setScalar(Math.max(0.01, (0.2 + e * 0.35) * (1 - clamp(d / 1.4))));
      });
    }
  });
  return (
    <>
      <group ref={g} userData={scenery}>
        <Piano stage={false} />
      </group>
      <group ref={dust} position={piece.to} visible={false} userData={scenery}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} material={toon("#b9b0c9")}>
            <sphereGeometry args={[0.6, 8, 6]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// ------------------------------------------------------------------ coffins

const slabs = new Map<string, THREE.ExtrudeGeometry>();
/** The old six-sided shape, lying flat, its shoulders towards -z. */
function coffinSlab(w: number, l: number, h: number, waist = 0.62) {
  const key = `${w}:${l}:${h}:${waist}`;
  let g = slabs.get(key);
  if (!g) {
    const s = new THREE.Shape();
    const p: Vec2[] = [[waist * w * 0.5, l / 2], [w / 2, l * 0.2], [waist * w * 0.46, -l / 2], [-waist * w * 0.46, -l / 2], [-w / 2, l * 0.2], [-waist * w * 0.5, l / 2]];
    p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    slabs.set(key, g);
  }
  return g;
}
const WOOD = "#5b3a4c";
const WOOD_LIT = "#7d5262";

function Cross({ s = 1, y }: { s?: number; y: number }) {
  return (
    <>
      <Beam at={[0, y, -0.02 * s]} size={[0.12 * s, 0.03, 1.1 * s]} c={BRASS} />
      <Beam at={[0, y, -0.25 * s]} size={[0.55 * s, 0.03, 0.12 * s]} c={BRASS} />
    </>
  );
}

/** He's only having a lie-down. */
function Vampire({ arms }: { arms: React.RefObject<THREE.Group | null> }) {
  const cape = useMemo(() => new THREE.LatheGeometry([[0.5, 0], [0.46, 0.4], [0.36, 0.85], [0.2, 1.08], [0.42, 1.5]].map(([x, y]) => new THREE.Vector2(x, y)), 28, Math.PI * 0.14, Math.PI * 1.72), []);
  const black = toon("#231c33");
  return (
    <>
      <mesh geometry={cape} material={useMemo(() => new THREE.MeshToonMaterial({ color: "#8c2338", side: THREE.DoubleSide, gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap }), [])} />
      <Static>
        <mesh position={[0, 0.36, 0]} scale={[1, 1, 0.75]} material={black} castShadow>
          <cylinderGeometry args={[0.25, 0.27, 0.72, 18]} />
        </mesh>
        <group position={[0, 0.42, 0]}>
          <Torso w={0.29} h={0.66} shirt="#231c33" over="#efe7d2" />
        </group>
        {/* A medallion on a ribbon. */}
        <Lump at={[0, 0.8, 0.235]} s={[0.05, 0.05, 0.02]} c={BRASS} />
        <group position={[0, 1.34, 0.02]} scale={0.275}>
          <Head skin="#d3dccb" hair="#231c33" style="parted" mood="grin" />
          {[-1, 1].map((k) => (
            <group key={k}>
              {/* Pointed ears and fangs. */}
              <Lump at={[k * 1.02, 0.24, -0.08]} s={[0.1, 0.34, 0.17]} turn={[-0.2, 0, k * -0.45]} c="#d3dccb" />
              <mesh position={[k * 0.2, -0.56, 0.93]} rotation={[Math.PI, 0, 0]} material={toon("#ffffff")}>
                <coneGeometry args={[0.07, 0.27, 8]} />
              </mesh>
            </group>
          ))}
          <Lump at={[0, 0.63, 0.74]} s={[0.17, 0.27, 0.12]} turn={[-0.45, 0, 0]} c="#231c33" />
        </group>
      </Static>
      <group ref={arms} position={[0, 0.9, 0]}>
        <Static>
          {[-1, 1].map((k) => (
            <group key={k}>
              <mesh position={[k * 0.27, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={black} castShadow>
                <capsuleGeometry args={[0.082, 0.46, 4, 12]} />
              </mesh>
              <mesh position={[k * 0.27, 0, 0.51]} rotation={[Math.PI / 2, 0, 0]} material={toon("#efe7d2")}>
                <cylinderGeometry args={[0.078, 0.078, 0.05, 12]} />
              </mesh>
              <group position={[k * 0.27, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]} scale={0.085}>
                <Hand skin="#d3dccb" side={-k} />
              </group>
            </group>
          ))}
        </Static>
      </group>
    </>
  );
}

const TALL = 0.85;
export function Coffin({ piece }: { piece: CoffinPiece }) {
  const showcase = useContext(ShowcaseContext);
  const lid = useRef<THREE.Group>(null);
  const him = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const st = useRef({ up: 0, awake: false, knock: Math.abs(piece.at[0] * 1.7) % 5 });
  const vampire = piece.who === "vampire";
  useFrame(({ clock }, dt) => {
    if (!lid.current) return;
    const s = st.current;
    const c = clock.elapsedTime;
    const b = showcase ? null : theBall();
    const near = !!b && Math.hypot(b.x - piece.at[0], b.z - piece.at[2]) < (vampire ? 4.6 : 2);
    if (!vampire) {
      // Somebody inside would like a word.
      const k = (c + s.knock) % 6.5;
      const rattle = (near ? 1 : k < 0.5 ? 0.6 : 0) * Math.abs(Math.sin(c * 26)) * 0.035;
      lid.current.position.y = TALL + rattle;
      lid.current.rotation.z = rattle * 0.8;
      return;
    }
    if (near !== s.awake) {
      s.awake = near;
      if (near && useGame.getState().phase !== "menu") play("creak", 0.9);
    }
    s.up += ((near ? 1 : 0) - s.up) * (1 - Math.exp(-dt * (near ? 5 : 2)));
    const u = s.up;
    lid.current.rotation.z = u * 1.75;
    lid.current.position.set(0.52, TALL, 0);
    lid.current.children[0].position.x = -0.52;
    if (him.current) {
      him.current.visible = u > 0.02;
      // He turns to keep an eye on it.
      him.current.rotation.set(-(1 - u) * 1.5, b ? THREE.MathUtils.euclideanModulo(Math.atan2(b.x - piece.at[0], b.z - piece.at[2]) - piece.rotation + Math.PI, Math.PI * 2) * u - Math.PI * u : 0, 0, "YXZ");
      him.current.position.y = 0.22 + u * 0.28 + Math.sin(c * 2) * 0.02 * u;
    }
    if (arms.current) arms.current.rotation.x = -u * 0.25 + Math.sin(c * 3) * 0.08 * u;
  });
  return (
    <group position={piece.at} rotation={[0, piece.rotation, 0]}>
      <Static>
        <mesh position={[0, 0, 0]} material={toonMap(tiled(graveyardTexture(), 0.6, 1.2))} receiveShadow castShadow>
          <boxGeometry args={[1, 0.24, 2.7]} />
        </mesh>
        <mesh geometry={coffinSlab(1.02, 2.6, TALL - 0.12)} position={[0, 0.12, 0]} material={toonMap(tiled(ebonyTexture(), 1, 1.4), "#c79aa8")} castShadow receiveShadow />
        {vampire && <mesh geometry={coffinSlab(0.86, 2.4, 0.02)} position={[0, TALL - 0.005, 0]} material={toon("#7a2038")} />}
        {[-1, 1].map((k) =>
          [-0.6, 0.55].map((z) => (
            <mesh key={`${k}${z}`} position={[k * 0.47, 0.5, z]} rotation={[0, Math.PI / 2, 0]} material={toon(BRASS)}>
              <torusGeometry args={[0.12, 0.028, 6, 12]} />
            </mesh>
          )),
        )}
      </Static>
      <group ref={lid} position={[0, TALL, 0]}>
        <group>
          <Static>
            <mesh geometry={coffinSlab(1.12, 2.7, 0.1)} material={toon(WOOD_LIT)} castShadow receiveShadow />
            <mesh geometry={coffinSlab(0.86, 2.3, 0.07)} position={[0, 0.09, 0]} material={toon(WOOD)} />
            <Cross y={0.17} s={1.2} />
          </Static>
        </group>
      </group>
      {vampire && (
        <group ref={him} position={[0, 0.3, 0.2]} rotation={[0, 0, 0]} visible={false}>
          <Vampire arms={arms} />
        </group>
      )}
    </group>
  );
}

// ------------------------------------------------------------------ the sliding lids

const TOASTS = "The lids are sliding!";
export function Lids({ piece }: { piece: LidsPiece }) {
  const showcase = useContext(ShowcaseContext);
  useChimes(piece.strike, TOASTS, showcase);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const was = useRef<number[]>([]);
  const L = (piece.z2 - piece.z1) / piece.n;
  const aside = piece.width + 0.75;
  useFrame(({ clock }) => {
    const now = gameRefs.physTime;
    lids.current.forEach((g, i) => {
      if (!g) return;
      const k = showcase ? 0 : lidOut(piece, i, now);
      g.position.x = aside * (1 - k);
      // Sitting up on its coffin; flush with the floor once it's across.
      g.position.y = (1 - k) * 0.05;
      const e = eyes.current[i];
      if (e) e.visible = k > 0.4 && (clock.elapsedTime + i) % 2.7 > 0.12;
      if (!showcase && k > 0.05 && !(was.current[i] > 0.05) && !useGame.getState().flyover) play("stone", 1);
      was.current[i] = k;
    });
  });
  const mid = (piece.z1 + piece.z2) / 2;
  return (
    <>
      {/* Always something to roll on: the rules drop a ball that hasn't a lid under it. */}
      <RigidBody type="fixed" colliders={false} position={[piece.x, Y - 0.1, mid]} friction={0.8} restitution={0.05}>
        <CuboidCollider args={[piece.width / 2, 0.1, (piece.z2 - piece.z1) / 2 + 0.2]} collisionGroups={SURFACE_GROUPS} />
      </RigidBody>
      {Array.from({ length: piece.n }, (_, i) => {
        const z = piece.z1 + (i + 0.5) * L;
        return (
          <group key={i} position={[piece.x, Y, z]}>
            <Static>
              {/* A pillar coming up out of the dark, with a coffin on it. */}
              <mesh position={[aside, -1.55, 0]} material={toonMap(tiled(graveyardTexture(), 1, 1.2))} receiveShadow>
                <boxGeometry args={[1.3, 1.7, 1.5]} />
              </mesh>
              <mesh geometry={coffinSlab(1.62, L - 0.18, 0.6, 0.78)} position={[aside, -0.72, 0]} material={toonMap(tiled(ebonyTexture(), 1, 1.4), "#c79aa8")} castShadow receiveShadow />
              <mesh geometry={coffinSlab(1.4, L - 0.4, 0.02, 0.78)} position={[aside, -0.13, 0]} material={toon("#1a1226")} />
              {/* The slot it runs in. */}
              {[-1, 1].map((s) => (
                <Beam key={s} at={[aside / 2 - 0.1, -0.2, (s * (L - 0.5)) / 2]} size={[aside + 1.5, 0.12, 0.12]} c={BRASS_DARK} />
              ))}
            </Static>
            <group ref={(g) => void (eyes.current[i] = g)} position={[aside, -0.04, 0]} visible={false}>
              {[-0.13, 0.13].map((x) => (
                <mesh key={x} position={[x, 0, 0.1]} material={shining("#9dffb0")}>
                  <sphereGeometry args={[0.055, 8, 6]} />
                </mesh>
              ))}
            </group>
            <group ref={(g) => void (lids.current[i] = g)} position={[aside, 0.05, 0]}>
              <Static>
                <mesh geometry={coffinSlab(1.74, L - 0.06, 0.12, 0.9)} position={[0, -0.12, 0]} material={toon(WOOD_LIT)} castShadow receiveShadow />
                <mesh geometry={coffinSlab(1.46, L - 0.3, 0.012, 0.9)} position={[0, -0.006, 0]} material={toon(WOOD)} receiveShadow />
                <group position={[0, -0.008, 0]}>
                  <Cross y={0} s={1.25} />
                </group>
              </Static>
            </group>
          </group>
        );
      })}
    </>
  );
}

// ------------------------------------------------------------------ the ferry

function hullGeometry(w: number, l: number) {
  // A punt: flat-bottomed, square at both ends, its ends swept up a little.
  const pos: number[] = [];
  const idx: number[] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const e = Math.abs(u) ** 3;
    const half = (w / 2) * (1 - 0.14 * e);
    const lift = e * 0.2;
    const z = (u * l) / 2;
    // Out over the side, across the bottom and back: outside then inside.
    for (const [x, y] of [[half, 0.46 + lift * 0.35], [half * 0.86, lift - 0.12], [-half * 0.86, lift - 0.12], [-half, 0.46 + lift * 0.35], [-half + 0.07, 0.46 + lift * 0.35], [-half * 0.86 + 0.05, 0.27 + lift * 0.4], [half * 0.86 - 0.05, 0.27 + lift * 0.4], [half - 0.07, 0.46 + lift * 0.35]]) pos.push(x, y, z);
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 8; j++) {
      const a = i * 8 + j;
      const b = i * 8 + ((j + 1) % 8);
      idx.push(a, a + 8, b, b, a + 8, b + 8);
    }
  for (const e of [0, n * 8]) {
    const f = e ? [0, 1, 2, 3] : [3, 2, 1, 0];
    idx.push(e + f[0], e + f[1], e + f[2], e + f[0], e + f[2], e + f[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Hood, robe and hardly anything inside. */
export function Ferryman({ arms, head }: { arms: React.RefObject<THREE.Group | null>; head: React.RefObject<THREE.Group | null> }) {
  const g = useMemo(() => {
    const lathe = (p: Vec2[], n = 14) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
    return {
      robe: lathe([[0.44, 0], [0.4, 0.3], [0.3, 0.9], [0.3, 1.25], [0.2, 1.46], [0.02, 1.5]]),
      hood: new THREE.LatheGeometry([[0.3, -0.24], [0.34, 0.02], [0.3, 0.24], [0.16, 0.42], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 16, Math.PI * 0.3, Math.PI * 1.4),
    };
  }, []);
  const cloth = useMemo(() => {
    const m = toon("#3f4a6a").clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  return (
    <>
      <mesh geometry={g.robe} material={cloth} castShadow />
      <group ref={head} position={[0, 1.7, 0.04]}>
        <mesh geometry={g.hood} material={cloth} castShadow />
        <group scale={0.72} position={[0, -0.02, 0.03]}>
          <Skull />
        </group>
      </group>
      <group ref={arms} position={[0, 1.24, 0]}>
        <Bone a={[-0.28, 0, 0]} b={[-0.44, -0.1, 0.3]} r={0.05} />
        <Bone a={[0.28, 0, 0]} b={[-0.34, -0.36, 0.38]} r={0.05} />
        <mesh position={[-0.4, -0.2, 0.34]} rotation={[0.1, 0, 0.05]} material={toon("#7a5236")} castShadow>
          <cylinderGeometry args={[0.035, 0.04, 3.9, 7]} />
        </mesh>
      </group>
    </>
  );
}

export function Ferry({ piece }: { piece: FerryPiece }) {
  const showcase = useContext(ShowcaseContext);
  const boat = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const wash = useRef<THREE.Mesh>(null);
  const st = useRef({ k: 0, bell: false });
  const hull = useMemo(() => hullGeometry(piece.size[0] + 0.1, piece.size[1]), [piece]);
  const S = FERRY.settle + FERRY.cross;
  useFrame(({ clock }, dt) => {
    if (!boat.current || !arms.current || !head.current) return;
    const c = clock.elapsedTime;
    const now = gameRefs.physTime;
    const g = useGame.getState();
    const t = showcase ? 1e6 : sinceHaunt("ferried", now);
    const tide = ferryAt(piece, now);
    let want = tide.k;
    // He takes each player over once: after that he stays on the other side.
    const strokes = g.balls[g.current]?.strokes ?? 0;
    if (!showcase && (strokes > 1 || (strokes === 1 && g.phase !== "rolling"))) want = 1;
    let tip = 0;
    if (t < S + 2.6) {
      want = ramp(t, FERRY.settle, S);
      const off = hauntFx.from[0] - piece.dock[0];
      tip = ramp(t, S - 0.15, S + 0.2) * (1 - ramp(t, S + 0.9, S + 1.7));
      boat.current.rotation.set(tip * 0.24, 0, Math.abs(off) < piece.middle ? 0 : -Math.sign(off) * tip * 0.28);
    } else boat.current.rotation.set(Math.sin(c * 0.9) * 0.02, 0, Math.sin(c * 1.2) * 0.03);
    const s = st.current;
    // (Never in a jump: he may have been somewhere else when the ball was taken.)
    s.k = t < S ? want : s.k + THREE.MathUtils.clamp(want - s.k, -dt * 0.5, dt * 0.5);
    const p = boat.current.position;
    p.set(piece.dock[0] + (piece.land[0] - piece.dock[0]) * s.k, piece.dock[1] + Math.sin(c * 1.6) * 0.025, piece.dock[2] + (piece.land[2] - piece.dock[2]) * s.k);
    const moving = s.k > 0.02 && s.k < 0.98;
    arms.current.rotation.x = moving ? Math.sin(c * 2.4) * 0.3 : Math.sin(c) * 0.04;
    head.current.rotation.x = t < 1 ? 0.35 : 0.1 + Math.sin(c * 0.8) * 0.06;
    if (wash.current) wash.current.scale.setScalar(1 + (moving ? 0.12 : 0.03) * Math.sin(c * 3));
    // A bell as he comes in to the jetty.
    const inNow = tide.k === 0;
    if (!showcase && inNow && !s.bell && strokes === 0 && g.phase === "aiming" && !g.flyover) play("chime", 0.5);
    s.bell = inNow;
  });
  return (
    <group ref={boat} position={piece.dock} userData={scenery}>
      <mesh ref={wash} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#7fd6b4")}>
        <ringGeometry args={[1.02, 1.1, 24]} />
      </mesh>
      <Static>
        <mesh geometry={hull} material={toon("#6a4a58")} castShadow receiveShadow />
        {/* The middle of the boat: a worn strip of brass, straight as a die. */}
        <Beam at={[0, 0.292, 0]} size={[0.12, 0.012, piece.size[1] * 0.7]} c={BRASS} />
        {[-0.8, 0, 0.8].map((z) => (
          <Beam key={z} at={[0, 0.278, z]} size={[piece.size[0] * 0.8, 0.02, 0.06]} c="#4c3444" />
        ))}
        <mesh position={[0.52, 1, 1.24]} material={toon(BRASS_DARK)} castShadow>
          <cylinderGeometry args={[0.03, 0.04, 1.4, 6]} />
        </mesh>
        <Beam at={[0.52, 1.72, 1.24]} size={[0.26, 0.05, 0.26]} c={BRASS} />
        <mesh position={[0.52, 1.9, 1.24]} material={shining("#b9ffd0")}>
          <boxGeometry args={[0.19, 0.3, 0.19]} />
        </mesh>
        <mesh position={[0.52, 2.12, 1.24]} material={toon(BRASS)}>
          <coneGeometry args={[0.2, 0.2, 4]} />
        </mesh>
      </Static>
      <Flame at={[0.52, 1.83, 1.24]} size={0.1} colour="#eafff0" />
      <Halo at={[0.52, 1.9, 1.24]} size={3.6} colour="#8dffc0" strength={0.5} />
      <LightPool at={[0, 0.02, 0.4]} size={4.5} colour="#8dffc0" strength={0.3} />
      {/* He stands aside at the far end: mind his feet. */}
      <group position={[-0.42, 0.3, 1.02]} rotation={[0, Math.PI, 0]} scale={0.95}>
        <Ferryman arms={arms} head={head} />
      </group>
    </group>
  );
}
