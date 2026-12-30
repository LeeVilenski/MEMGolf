"use client";

// The set pieces of the auditorium, the pit and the stage (holes 4 to 9). Everything that
// moves here goes by the same clocks as the ball rules do (theatre/clock.ts and acts.ts).
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BaronPiece, BoatPiece, GlassesPiece, HousePropPiece, PromptPiece, RowsPiece, SawboxPiece, SlidePiece, TheatrePiece } from "../holes/theatreTypes";
import type { MoverPiece, SpinnerPiece, Vec3 } from "../holes/types";
import { STAGE } from "../holes/theatre/plan";
import { landRise } from "../holes/contours";
import { Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { play } from "../online/role";
import { gameRefs } from "../refs";
import { inShadow } from "./acts";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { repeated } from "../textures";
import { baronAt, boatAt, feetAt, glassesAt, MARK, rowAt, slideAt, SLIDE, swell, TROMBONE } from "./clock";
import { Crowd, sitters } from "./Crowd";
import { sinceCarried, sinceKnocked } from "./fx";
import { LatePieceView } from "./ActTwo";
import { isLate } from "./late";
import { LatePrompt, LateSpinner, ON_FOOT, lateMover, lateProp } from "./LateProps";
import { Person, Stood } from "./People";
import { boardTexture, plushTexture, starsTexture } from "./textures";

const GOLD = "#e6b450";
const now = () => gameRefs.physTime;
const still = { noCam: true, noFade: true };
/** Says something once each time round, as the clock passes `at` (only for the hole being played, and only when somebody's there to hear). */
function useCue(period: number, at: number, go: () => void) {
  const showcase = useContext(ShowcaseContext);
  const last = useRef(0);
  useFrame(() => {
    const t = now() - at;
    const n = Math.floor(t / period);
    if (n !== last.current && !showcase && t - n * period < 0.3) go();
    last.current = n;
  });
}

// ------------------------------------------------------------------ 4: the stalls

function Row({ piece, i }: { piece: RowsPiece; i: number }) {
  const row = piece.rows[i];
  const seats = useRef<THREE.Group>(null);
  const folk = useRef<THREE.Group>(null);
  const hands = useRef<THREE.InstancedMesh>(null);
  const people = useMemo(() => sitters(row.x1, row.x2, row.y, row.z), [row]);
  const len = row.x2 - row.x1;
  const mid = (row.x1 + row.x2) / 2;
  const m = useMemo(() => new THREE.Matrix4(), []);
  const cloth = useMemo(() => toonMap(repeated(plushTexture(), len / 2, 0.5)), [len]);
  useFrame(() => {
    const t = now();
    const encore = sinceKnocked("encore", t);
    const k = Math.max(rowAt(piece, i, t).k, encore < 2.4 ? Math.sin((encore / 2.4) * Math.PI) ** 0.5 : 0);
    seats.current!.position.y = k * 0.46;
    folk.current!.position.y = k * 0.6;
    if (!hands.current) return;
    people.forEach((p, j) => {
      const clap = Math.abs(Math.sin(t * 13 + j)) * 0.13 * k;
      for (const s of [0, 1]) hands.current!.setMatrixAt(j * 2 + s, m.makeTranslation(p.at[0] + (s ? 1 : -1) * (0.05 + clap + (1 - k) * 0.1), p.at[1] + 0.78 + k * 0.62, p.at[2] - 0.34));
    });
    hands.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <Static>
        {/* The brass rail they stand up on, and the backs of the seats. */}
        <Tube at={[mid, row.y + 0.5, row.z - 0.3]} r={0.045} h={len} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} />
        {[row.x1 + 0.08, row.x2 - 0.08].map((x) => (
          <group key={x} position={[x, row.y, row.z]}>
            <Bit at={[0, 0.7, 0.05]} size={[0.14, 1.42, 0.86]} c="#5d1d22" />
            <Bit at={[0, 1.42, 0.05]} size={[0.18, 0.08, 0.92]} c={GOLD} />
            <Blob at={[0, 1.02, 0]} r={0.12} c={GOLD} scale={[1, 1, 1]} />
          </group>
        ))}
        {people.map((p) => (
          <group key={p.at[0]}>
            <Bit at={[p.at[0], row.y + 1, row.z + 0.27]} size={[0.92, 0.78, 0.12]} c="#a81f38" />
            <Bit at={[p.at[0], row.y + 1.41, row.z + 0.27]} size={[0.96, 0.07, 0.16]} c={GOLD} />
          </group>
        ))}
      </Static>
      <group ref={seats}>
        {/* The seats, with a skirt right down to the carpet: that's what stops a ball. */}
        <mesh position={[mid, row.y + 0.24, row.z]} material={cloth} castShadow receiveShadow><boxGeometry args={[len - 0.3, 0.46, 0.46]} /></mesh>
        <mesh position={[mid, row.y + 0.05, row.z]} material={toon(GOLD)}><boxGeometry args={[len - 0.28, 0.07, 0.49]} /></mesh>
      </group>
      <group ref={folk}><Crowd people={people} seed={i} /></group>
      <instancedMesh ref={hands} args={[undefined, undefined, people.length * 2]} material={toon("#fff6ea")} frustumCulled={false}><sphereGeometry args={[0.075, 8, 6]} /></instancedMesh>
    </>
  );
}

function Rows({ piece }: { piece: RowsPiece }) {
  useCue(piece.period, piece.rows[0].at - 1, () => play("applause", 0.5));
  return <>{piece.rows.map((r, i) => <Row key={r.z} piece={piece} i={i} />)}</>;
}

// ------------------------------------------------------------------ 5: the dress circle

function Glasses({ piece: p }: { piece: GlassesPiece }) {
  const g = useRef<THREE.Group>(null);
  const gleam = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const lamp = useRef<THREE.Group>(null);
  // What she's looking at, out along the carpet: it narrows from the big end, and turns gold when it's straight down the circle.
  const ray = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape([[-1.05, -0.5], [-7.6, -0.95], [-7.6, 0.95], [-1.05, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)))), []);
  const mats = useMemo(() => ["#fff6d8", "#ffcf3a"].map((color, i) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: i ? 0.62 : 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), []);
  useFrame(() => {
    const yaw = glassesAt(p, now());
    g.current!.rotation.y = -yaw;
    const straight = Math.abs(yaw) < p.true;
    if (gleam.current) gleam.current.visible = straight;
    beam.current!.material = mats[straight ? 1 : 0];
    lamp.current!.visible = straight;
  });
  const [hx, hz] = [p.aim[0] - p.at[0], p.aim[2] - p.at[2]];
  return (
    <group position={p.at}>
      {/* Over the brass corner: a gilt hand, pointing from where a putt comes off it. */}
      <group position={[hx, 1.5, hz + 0.35]} scale={2}>
        <Static>
          <Tube at={[0, -0.45, 0]} r={0.05} h={0.7} c={GOLD} n={8} />
          <Blob at={[0, 0.05, 0]} r={0.26} c="#fbe08c" scale={[1.15, 0.85, 0.5]} />
          <Tube at={[0.52, 0.12, 0]} r={0.075} h={0.6} rot={[0, 0, Math.PI / 2]} c="#fbe08c" n={8} />
          <Blob at={[0.82, 0.12, 0]} r={0.078} c="#fbe08c" />
          <Bit at={[-0.36, 0.03, 0]} size={[0.2, 0.46, 0.32]} c="#a81f38" />
          <Tube at={[0, 0.38, 0]} r={0.13} r2={0.09} h={0.1} c="#23213a" n={12} />
          <Blob at={[0, 0.5, 0]} r={0.12} c="#6a5a48" />
        </Static>
        {/* The lamp on top comes on whenever the glasses are straight. */}
        <group ref={lamp}>
          <mesh position={[0, 0.5, 0]} material={shining("#fff2a8")}><sphereGeometry args={[0.135, 14, 10]} /></mesh>
          <Halo at={[0, 0.5, 0]} size={1.7} colour="#ffd76a" strength={0.9} />
        </group>
      </group>
      {/* And a brass star let into the corner itself. */}
      <mesh position={[hx, 0.02, hz - 0.42]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#ffd257")}><circleGeometry args={[0.3, 5]} /></mesh>
      <Static>
        <Tube at={[0, 0.015, 0]} r={1.12} h={0.03} c="#b9812f" n={36} />
        <Tube at={[0, 0.02, 0]} r={1} h={0.03} c="#f2d48a" n={36} />
        {/* The Duchess, leaning over the back of the circle, and the long handle she's holding them by. */}
        <group position={[0.2, 0.2, 2.75]} rotation={[0, Math.PI, 0]} scale={1.5}><Person coat="#7a3a9c" dress hat="bun" hair="#d9d4e4" reach={0.75} /></group>
        {[-0.2, -0.1, 0, 0.1, 0.2].map((x) => <Blob key={x} at={[0.2 + x * 1.3, 1.86 - Math.abs(x) * -0.4, 2.45]} r={0.06} c="#fff6ea" />)}
        <Tube at={[0.1, 1.28, 1]} r={0.045} h={2.3} rot={[1.32, 0, 0]} c={GOLD} n={8} />
      </Static>
      <group ref={g}>
        <mesh ref={beam} geometry={ray} material={mats[0]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]} userData={still} />
        <Static>
          {/* Two barrels, and a ball can go down the near one or the far one: the big end's on the floor to the west. */}
          {[-0.27, 0.27].map((z) => (
            <group key={z} position={[0, 0, z]}>
              <mesh position={[-0.32, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#23213a")} castShadow><cylinderGeometry args={[0.2, 0.29, 1.3, 20, 1, true]} /></mesh>
              <mesh position={[0.62, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(GOLD)} castShadow><cylinderGeometry args={[0.15, 0.19, 0.6, 18, 1, true]} /></mesh>
              <mesh position={[-0.97, 0.3, 0]} rotation={[0, Math.PI / 2, 0]} material={toon(GOLD)}><torusGeometry args={[0.28, 0.035, 8, 24]} /></mesh>
              <mesh position={[0.92, 0.2, 0]} rotation={[0, Math.PI / 2, 0]} material={toon("#23213a")}><torusGeometry args={[0.15, 0.03, 8, 20]} /></mesh>
              <mesh position={[-0.6, 0.3, 0]} rotation={[0, -Math.PI / 2, 0]} material={shining("#17324c")}><circleGeometry args={[0.24, 20]} /></mesh>
            </group>
          ))}
          <Bit at={[0, 0.42, 0]} size={[0.5, 0.12, 0.5]} c={GOLD} />
          <Tube at={[0, 0.56, 0]} r={0.12} h={0.2} c="#23213a" n={14} />
        </Static>
        <mesh ref={gleam} position={[-0.99, 0.3, 0]} rotation={[0, -Math.PI / 2, 0]} material={gleamMat()} userData={still}><planeGeometry args={[1.12, 0.6]} /></mesh>
      </group>
    </group>
  );
}
let gm: THREE.MeshBasicMaterial | null = null;
const gleamMat = () => (gm ??= new THREE.MeshBasicMaterial({ color: "#fff0b0", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));

// ------------------------------------------------------------------ 6: the pit

function Slide({ piece: p }: { piece: SlidePiece }) {
  const horn = useRef<THREE.Group>(null);
  const tubes = useRef<THREE.Group>(null);
  const bend = useRef<THREE.Group>(null);
  const doors = useRef<(THREE.Group | null)[]>([]);
  useCue(p.period, p.period - 1.5, () => play("tick", 1));
  useCue(p.period, p.period - 1, () => play("tick", 1));
  useCue(p.period, p.period - 0.5, () => play("tick", 1));
  useCue(p.period, 0, () => play("trombone", 0.5));
  // He sits against the wall, and blows along the line the slide takes.
  const [dx, dz] = [p.to[0] - p.from[0], p.to[2] - p.from[2]];
  const l = Math.hypot(dx, dz);
  const { reach, mouth: lips, low, half } = TROMBONE;
  const mouth: Vec3 = [p.from[0] - (dx / l) * reach, p.from[1] + lips, p.from[2] - (dz / l) * reach];
  const yaw = Math.atan2(-dz, dx);
  const hop = useRef(0);
  useFrame((_, dt) => {
    const s = slideAt(p, now());
    // Held up clear of the floor, till the last bar. (And he lifts it over a ball that's lying in the way.)
    const lying = s.k > 0 && [...gameRefs.balls.values()].some((b) => {
      if (!b.body?.isEnabled() || b.moving) return false;
      const t = b.body.translation();
      const [bx, bz] = [t.x - p.from[0], t.z - p.from[2]];
      return Math.abs((bz * dx - bx * dz) / l) < 0.6 && Math.abs((bx * dx + bz * dz) / l - s.k * l) < 1.8;
    });
    hop.current += ((lying ? 0.3 : 0) - hop.current) * (1 - Math.exp(-dt * 25));
    const back = s.t > SLIDE.out + SLIDE.hold;
    const up = low + (back ? 0.85 * (s.k > 0 ? (1 - s.k) ** 0.5 : 1 - s.tell ** 2) : 0) + hop.current;
    const far = reach + s.k * l;
    const drop = lips - up;
    const long = Math.hypot(far, drop);
    const pitch = Math.atan2(drop, far);
    horn.current!.rotation.set(0, yaw, -pitch, "YXZ");
    tubes.current!.scale.x = long - 1.2;
    bend.current!.position.x = long;
    bend.current!.rotation.z = pitch;
    doors.current.forEach((d, i) => {
      if (!d) return;
      const at = Math.hypot(p.flaps[i >> 1][0] - p.from[0], p.flaps[i >> 1][1] - p.from[2]);
      d.rotation.y = (i % 2 ? -1 : 1) * 1.75 * THREE.MathUtils.smoothstep(s.k * l, at - 2.7, at - 1);
    });
  });
  return (
    <>
      <group ref={horn} position={mouth}>
        <Static>
          <Tube at={[0.3, 0, 0]} r={0.06} h={0.6} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} />
          <Tube at={[0.02, 0, 0]} r={0.1} r2={0.05} h={0.12} rot={[0, 0, Math.PI / 2]} c="#fbe08c" n={10} />
          {/* The bell, over his shoulder. */}
          <Tube at={[0.1, 0.36, -0.3]} r={0.05} h={2.6} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} />
          <mesh position={[1.75, 0.36, -0.3]} rotation={[0, 0, -Math.PI / 2]} material={toon("#f2c868")} castShadow><cylinderGeometry args={[0.07, 0.62, 0.8, 22, 1, true]} /></mesh>
          <mesh position={[2.15, 0.36, -0.3]} rotation={[0, Math.PI / 2, 0]} material={toon("#fbe08c")}><torusGeometry args={[0.62, 0.035, 8, 26]} /></mesh>
          <mesh position={[1.9, 0.36, -0.3]} rotation={[0, Math.PI / 2, 0]} material={shining("#8a5a1c")}><circleGeometry args={[0.36, 18]} /></mesh>
          <Tube at={[1.2, 0.18, -0.15]} r={0.03} h={0.5} rot={[-0.7, 0, 0]} c={GOLD} n={6} />
        </Static>
        <group ref={tubes}>
          {[-0.17, 0.17].map((z) => <mesh key={z} position={[0.5, 0, z]} rotation={[0, 0, Math.PI / 2]} material={toon("#fbe08c")} castShadow><cylinderGeometry args={[0.055, 0.055, 1, 8]} /></mesh>)}
        </group>
        <group ref={bend}>
          {/* The cup on the end: as wide as what it catches. */}
          <Static>
            <Bit at={[0, 0, 0]} size={[0.18, 0.24, half * 2]} c="#c9243c" />
            <Bit at={[-0.12, 0, 0]} size={[0.08, 0.28, half * 2 + 0.06]} c={GOLD} />
            {[-1, 1].map((z) => <Bit key={z} at={[0.14, 0, z * (half - 0.02)]} size={[0.24, 0.24, 0.07]} rot={[0, z * -0.35, 0]} c="#c9243c" />)}
          </Static>
        </group>
      </group>
      <Static>
        <group position={[mouth[0] - 0.25, p.from[1] + 0.3, mouth[2] - 0.05]} rotation={[0, yaw + Math.PI / 2, 0]}><Person coat="#1f1d33" tie reach={0.85} hair="#c98a4a" /></group>
        <Bit at={[mouth[0] - 0.3, p.from[1] + 0.13, mouth[2]]} size={[0.9, 0.3, 1]} c="#5d2f16" />
      </Static>
      {/* Where it's going to go, let into the boards: lie on this, or be crossing it, as he plays the last note. */}
      <group position={p.from} rotation={[0, yaw, 0]}>
        <Static>
          {[-half, half].map((z) => <Bit key={z} at={[(MARK.from + MARK.to) / 2, 0.012, z]} size={[MARK.to - MARK.from, 0.02, 0.06]} c="#ffd257" />)}
          {[0.25, 0.95, 1.65].map((x) => [-1, 1].map((z) => <Bit key={`${x}${z}`} at={[x, 0.012, z * 0.13]} size={[0.4, 0.02, 0.09]} rot={[0, z * 0.75, 0]} c="#ffd257" />))}
        </Static>
      </group>
      {p.flaps.map(([x, z], i) => (
        <group key={x} position={[x, p.from[1], z]}>
          <Static>
            {[-0.66, 0.66].map((o) => <Bit key={o} at={[0, 0.85, o]} size={[0.44, 1.7, 0.14]} c={GOLD} />)}
            <Bit at={[0, 1.74, 0]} size={[0.5, 0.14, 1.56]} c={GOLD} />
          </Static>
          {/* A pair of padded doors, that swing right open ahead of the slide and shut behind it. */}
          {[-1, 1].map((side, k) => (
            <group key={side} ref={(e) => void (doors.current[i * 2 + k] = e)} position={[0.14, 0, side * 0.59]}>
              <mesh position={[0, 0.8, side * -0.29]} material={toon("#c9243c")} castShadow><boxGeometry args={[0.1, 1.56, 0.57]} /></mesh>
              {[0.35, 0.8, 1.25].map((y) => <mesh key={y} position={[-0.06, y, side * -0.29]} material={toon(GOLD)}><sphereGeometry args={[0.05, 8, 6]} /></mesh>)}
            </group>
          ))}
        </group>
      ))}
    </>
  );
}

/** Counts the bars, and brings the trombone in with both arms. */
function Conductor({ turn = -Math.PI / 2 }: { turn?: number }) {
  const slide = useGame((s) => s.hole.pieces.find((q) => q.kind === "slide"))?.period ?? 8;
  const arms = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const s = slideAt({ period: slide }, now());
    const beat = Math.abs(Math.sin((now() / 1) * Math.PI));
    arms.current.forEach((a, i) => {
      if (!a) return;
      a.rotation.x = s.t < 0.5 ? -1.2 : s.tell > 0 ? -1.2 - 1.6 * s.tell : -1.1 - (i ? beat * 0.8 : 0.35 * beat);
    });
  });
  return (
    <group rotation={[0, turn, 0]}>
      <Static>
        <Tube at={[0, 0.16, 0]} r={0.6} h={0.32} c="#8e1a32" n={20} />
        <Tube at={[0, 0.34, 0]} r={0.62} h={0.05} c={GOLD} n={20} />
        <group position={[0, 0.34, 0]}><Person coat="#1f1d33" tie hair="#e9e4ea" face={{ style: "bald", moustache: true }} armless /></group>
        <Tube at={[0, 0.9, 0.62]} r={0.03} h={1.1} c={GOLD} n={6} />
        <Bit at={[0, 1.46, 0.6]} size={[0.8, 0.5, 0.04]} rot={[-0.5, 0, 0]} c="#fff6ea" />
      </Static>
      {[-1, 1].map((s, i) => (
        <group key={s} ref={(e) => void (arms.current[i] = e)} position={[s * 0.2, 1.46, 0]}>
          <Tube at={[0, -0.3, 0]} r={0.06} r2={0.05} h={0.6} c="#1f1d33" n={8} />
          <Blob at={[0, -0.62, 0]} r={0.07} c="#f0b48c" />
          {i === 1 && <Tube at={[0, -0.95, 0.03]} r={0.014} h={0.7} c="#fff6ea" n={6} />}
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 7: the enchanted forest

/** What his lantern lights up: everything in the glade but the shadows of the trees. */
function lit(p: BaronPiece, ground: (x: number, z: number) => number, dark: boolean) {
  const g = p.glade;
  const [bx, bz] = [p.at[0], p.at[2]];
  const v: number[] = [];
  const edge = (a: number) => {
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    const tx = cx > 0 ? (g.x2 - bx) / cx : cx < 0 ? (g.x1 - bx) / cx : 1e9;
    const tz = cz > 0 ? (g.z2 - bz) / cz : cz < 0 ? (g.z1 - bz) / cz : 1e9;
    return Math.min(tx, tz);
  };
  // How far out the shadow starts this way (0: there isn't one). They're the baron's own rules for what he can see.
  const treeAt = (a: number) => {
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    for (let d = 0.5; d < edge(a); d += 0.1) if (inShadow(p, bx + cx * d, bz + cz * d)) return d;
    return 0;
  };
  const n = 360;
  const put = (a: number, d: number) => {
    const [x, z] = [bx + Math.cos(a) * d, bz + Math.sin(a) * d];
    v.push(x, ground(x, z) + 0.03, z);
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const mid = (a + b) / 2;
    const end = edge(mid);
    const tree = treeAt(mid);
    if (dark && !tree) continue;
    const from = dark ? tree : 0.5;
    const to = !dark && tree ? Math.min(tree, end) : end;
    if (to <= from) continue;
    const steps = Math.ceil((to - from) / 0.8);
    for (let k = 0; k < steps; k++) {
      const [d1, d2] = [from + ((to - from) * k) / steps, from + ((to - from) * (k + 1)) / steps];
      put(a, d1); put(b, d1); put(a, d2);
      put(b, d1); put(b, d2); put(a, d2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return geo;
}

function Baron({ piece: p }: { piece: BaronPiece }) {
  const showcase = useContext(ShowcaseContext);
  const body = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const { light, shade, glow, dim } = useMemo(() => {
    const ground = (x: number, z: number) => STAGE + landRise(p.land, x, z);
    const mat = (color: string, opacity: number, add: boolean) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    return { light: lit(p, ground, false), shade: lit(p, ground, true), glow: mat("#ffb84a", 0, true), dim: mat("#0d1238", 0.34, false) };
  }, [p]);
  useCue(p.period, p.looks[0] - 0.6, () => play("gasp", 0.4));
  useFrame(() => {
    const s = baronAt(p, now());
    const shout = sinceKnocked("booted", now());
    const boot = sinceCarried("spotted", now());
    const k = Math.max(s.k, shout < 1.5 || boot < 1.6 ? 1 : 0);
    body.current!.rotation.y = -Math.PI / 2 + Math.PI * k;
    glow.opacity = (s.looking || boot < 1.6 ? 0.42 : 0.16 * k * k) * (showcase ? 0.6 : 1);
    if (beam.current) beam.current.visible = glow.opacity > 0.01;
  });
  return (
    <>
      <mesh geometry={shade} material={dim} userData={still} renderOrder={1} />
      <mesh ref={beam} geometry={light} material={glow} userData={still} renderOrder={2} />
      <group position={p.at} ref={body} scale={1.7}>
        <Static>
          <Tube at={[0, 0.02, 0]} r={0.36} h={0.05} c="#5d2f16" n={14} />
          <Person coat="#23213a" legs="#1b1826" hat="top" hair="#1b1826" skin="#cfe0b8" face={{ style: "short", mood: "grin" }} />
          {/* A cloak, a moustache you could hang coats on, and the lantern. */}
          <Tube at={[0, 0.68, -0.12]} r={0.2} r2={0.42} h={1.05} c="#5a1030" n={14} />
          {[-1, 1].map((s) => <Blob key={s} at={[s * 0.1, 1.365, 0.215]} r={0.075} c="#1b1826" scale={[1.5, 0.35, 0.5]} rot={[0, 0, s * 0.5]} />)}
          <Tube at={[0.3, 1.02, 0.28]} r={0.04} h={0.5} rot={[1.4, 0, 0]} c="#23213a" n={6} />
          <mesh position={[0.3, 0.86, 0.52]} material={shining("#ffd36b")}><cylinderGeometry args={[0.1, 0.12, 0.24, 8]} /></mesh>
          <Tube at={[0.3, 1.0, 0.52]} r={0.03} r2={0.13} h={0.08} c={GOLD} n={8} />
        </Static>
        <Halo at={[0.3, 0.86, 0.56]} size={1.1} strength={0.6} />
      </group>
    </>
  );
}

const TREE = "#2f8a55";
/** Plywood: painted on one side, with a strut behind. */
const PlyTree = ({ size }: { size: number }) => (
  <Static>
    <Bit at={[0, 0.06, 0]} size={[size * 2.4, 0.12, size * 1.4]} c="#7a4a26" />
    <Tube at={[0, 1.2, 0]} r={size * 0.62} r2={size * 0.98} h={2.4} c="#8a5a34" n={12} />
    <Blob at={[-size * 0.35, 1.2, size * 0.72]} r={0.12} c="#5d2f16" scale={[1, 1.5, 0.5]} />
    {([[0, 3, 1.25, TREE], [-0.75, 2.6, 0.85, "#46a566"], [0.8, 2.5, 0.8, "#257048"], [0.1, 3.9, 0.85, "#46a566"]] as const).map(([x, y, r, c]) => <Blob key={`${x}${y}`} at={[x, y, 0]} r={r} c={c} scale={[1, 1, 0.55]} />)}
    {([[0.5, 3.2, 0.62], [-0.4, 2.7, 0.55], [0.2, 4, 0.42]] as const).map(([x, y, z]) => <Blob key={x} at={[x, y, z]} r={0.12} c="#c9243c" />)}
  </Static>
);

// ------------------------------------------------------------------ 8: the storm

function Boat({ piece: p }: { piece: BoatPiece }) {
  const showcase = useContext(ShowcaseContext);
  const boat = useRef<THREE.Group>(null);
  const waves = useRef<(THREE.Group | null)[]>([]);
  const flash = useRef<THREE.Group>(null);
  const way = useRef(0);
  const s = p.sea;
  const w = s.x2 - s.x1;
  const rows = useMemo(() => Array.from({ length: 7 }, (_, i) => s.z1 + 1 + (i * (s.z2 - s.z1 - 1.7)) / 6), [s]);
  const period = useMemo(() => p.way.reduce((a, q) => a + q.secs, 0), [p]);
  // Thunder, as the boat puts in at the quay.
  useCue(period, period - 0.8, () => play("bang", 0.35));
  const wave = useMemo(() => {
    const sh = new THREE.Shape();
    const n = Math.round((w + 3) / 1.45);
    sh.moveTo(0, -0.7);
    for (let i = 0; i < n; i++) {
      const x = i * 1.45;
      sh.lineTo(x, 0);
      sh.quadraticCurveTo(x + 0.62, 0.05, x + 0.86, 0.42);
      sh.quadraticCurveTo(x + 1.36, 0.46, x + 1.28, 0.16);
      sh.quadraticCurveTo(x + 1.06, 0.3, x + 1.02, 0.12);
      sh.quadraticCurveTo(x + 1.2, 0, x + 1.45, 0);
    }
    sh.lineTo(n * 1.45, -0.7);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false, curveSegments: 5 });
  }, [w]);
  useFrame((_, dt) => {
    const t = now();
    const q = boatAt(p, t);
    const next = boatAt(p, t + 0.4);
    const y = s.y - 0.36 + swell(q.x, t);
    boat.current!.position.set(q.x, y, q.z);
    const [dx, dz] = [next.x - q.x, next.z - q.z];
    if (Math.hypot(dx, dz) > 0.3) {
      const want = Math.atan2(-dz, dx);
      const turn = Math.atan2(Math.sin(want - way.current), Math.cos(want - way.current));
      way.current += turn * (1 - Math.exp(-dt * 5));
    }
    boat.current!.rotation.set(0.05 * Math.sin(t * 2.4), way.current, 0.1 * Math.cos(q.x * 0.9 + t * 2.4), "YXZ");
    const gale = sinceKnocked("gale", t) < 3 ? 2.2 : 1;
    waves.current.forEach((g, i) => {
      if (!g) return;
      const dir = i > 2 ? 1 : -1;
      const off = (((t * 1.1 * dir + i * 0.5) % 1.45) + 1.45) % 1.45;
      g.position.set(s.x1 - 1.45 + off, s.y - 0.78 + 0.1 * gale * Math.sin(t * 2.4 + i * 1.3), rows[i]);
    });
    if (flash.current) {
      const f = (((t + 0.8) % period) + period) % period;
      flash.current.visible = !showcase && f < 0.35 && Math.sin(f * 60) > -0.2;
    }
  });
  const quay = p.way[p.quay].at;
  return (
    <>
      {/* The works underneath: the dark, and the corkscrews that turn the waves. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(s.x1 + s.x2) / 2, s.y - 0.86, (s.z1 + s.z2) / 2]} material={toon("#3f86ad")} receiveShadow><planeGeometry args={[w, s.z2 - s.z1]} /></mesh>
      {rows.map((z, i) => (
        <group key={z}>
          <group ref={(e) => void (waves.current[i] = e)}>
            <mesh geometry={wave} material={toon(i % 2 ? "#4fb0d2" : "#7fd0e4")} castShadow receiveShadow />
          </group>
        </group>
      ))}
      <group ref={boat}>
        <Static>
          {/* Open in the middle: that's where a ball goes. */}
          <Bit at={[0, 0, 0]} size={[2.3, 0.08, 1.15]} c="#8a5a34" />
          {[-1, 1].map((k) => <Bit key={k} at={[0, 0.17, k * 0.6]} size={[2.4, 0.34, 0.1]} rot={[k * 0.2, 0, 0]} c="#c9243c" />)}
          {[-1, 1].map((k) => <Bit key={k} at={[0, 0.35, k * 0.64]} size={[2.5, 0.06, 0.12]} c="#fff6ea" />)}
          {[-1, 1].map((k) => <Bit key={k} at={[1.42, 0.2, k * 0.3]} size={[0.72, 0.36, 0.1]} rot={[0, k * 0.98, 0]} c="#c9243c" />)}
          <Bit at={[-1.2, 0.18, 0]} size={[0.1, 0.38, 1.2]} c="#c9243c" />
          <group position={[-0.92, 0.02, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.95}><Person coat="#f2c34e" legs="#f2c34e" hat="cap" hatColour="#f2c34e" reach={0.6} hair="#e9e4ea" /></group>
          {[-1, 1].map((k) => <Tube key={k} at={[-0.5, 0.42, k * 1]} r={0.03} h={1.5} rot={[1.25 * k, 0, 0]} c="#fff0cf" n={6} />)}
        </Static>
        <Halo at={[1.6, 0.7, 0]} size={1.2} strength={0.4} />
      </group>
      <Static>
        {/* Where to get on, and where it puts you off. */}
        {[-1.75, 1.75].map((o) => (
          <group key={o} position={[quay[0] + o, s.y, s.z2 + 0.05]}>
            <Tube at={[0, 0.6, 0]} r={0.13} r2={0.16} h={1.3} c="#6a4a2c" n={10} />
            <mesh position={[0, 1.36, 0]} material={shining("#ffd36b")}><sphereGeometry args={[0.13, 10, 8]} /></mesh>
          </group>
        ))}
        <mesh position={[quay[0] + 2.7, s.y + 0.98, s.z2 + 0.24]} rotation={[0, 0, 0]} material={toonMap(boardTexture(["FERRY", "wait for the boat"], "#23456a", "#fff0cf", 420, 200))}><planeGeometry args={[1.5, 0.72]} /></mesh>
        <Bit at={[quay[0] + 2.7, s.y + 0.6, s.z2 + 0.18]} size={[0.1, 1.3, 0.08]} c="#6a4a2c" />
        <Bit at={[p.off[0], s.y - 0.18, s.z1 + 0.02]} size={[3.6, 0.3, 0.3]} c="#d9c9a8" />
        <Bit at={[p.off[0], s.y - 0.4, s.z1 + 0.24]} size={[3.6, 0.3, 0.3]} c="#c4b28e" />
      </Static>
      {/* Tin lightning, let down out of the flies. */}
      <group ref={flash} visible={false} position={[(s.x1 + s.x2) / 2 + 4, s.y + 6, s.z1 - 7]} userData={still}>
        {([[0, 2, 0.4], [-0.5, 0.3, -0.5], [0.1, -1.3, 0.45]] as const).map(([x, y, a]) => <Bit key={y} at={[x, y, 0]} size={[0.34, 2.1, 0.06]} rot={[0, 0, a]} c={shining("#fff6c4")} />)}
        <Halo at={[0, 0, 0]} size={14} colour="#dfe9ff" strength={0.7} />
      </group>
    </>
  );
}

// ------------------------------------------------------------------ 9: the magician

function Sawbox({ piece: p }: { piece: SawboxPiece }) {
  const feet = useRef<THREE.Group>(null);
  const shoes = useRef<(THREE.Group | null)[]>([]);
  const trail = useRef<THREE.Group>(null);
  const [mx, my, mz] = p.middle;
  const [hx, hy, hz] = p.head;
  const hole = useGame((s) => s.hole);
  const cup = hole.id === "theatre-9" ? hole.cup : null;
  const good = useMemo(() => (cup ? Math.atan2(cup[2] - mz, cup[0] - mx) : 0), [cup, mx, mz]);
  const starry = useMemo(() => toonMap(repeated(starsTexture(), 1, 0.7)), []);
  const spark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.8, depthWrite: false }), []);
  useFrame(() => {
    const t = now();
    const { a } = feetAt(p, t);
    feet.current!.position.set(mx + Math.cos(a) * p.orbit, my, mz + Math.sin(a) * p.orbit);
    feet.current!.rotation.y = -a;
    const wag = sinceCarried("sawn", t) < 2 ? 0.7 : 0.18;
    shoes.current.forEach((s, i) => s && (s.rotation.z = Math.sin(t * (i ? 3.1 : 2.6) + i) * wag));
    trail.current!.rotation.y = -a;
    const off = Math.abs(Math.atan2(Math.sin(a - good), Math.cos(a - good)));
    spark.color.set(off < 0.12 ? "#ffd23c" : "#9fb4ff");
    spark.opacity = off < 0.12 ? 0.95 : 0.4;
  });
  return (
    <>
      <Static>
        {/* The head half: open at this end, and she's looking out of the top of it. */}
        <group position={[hx, hy, hz - 0.72]}>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.98, 0.5, -0.05]} material={starry} castShadow><boxGeometry args={[0.14, 1, 1.84]} /></mesh>)}
          <mesh position={[0, 1.03, -0.05]} material={starry} castShadow><boxGeometry args={[2.1, 0.12, 1.84]} /></mesh>
          <mesh position={[0, 0.5, -0.9]} material={starry} castShadow><boxGeometry args={[2.1, 1, 0.12]} /></mesh>
          <mesh position={[0, 0.48, -0.55]} material={shining("#0c0a24")}><planeGeometry args={[1.84, 0.96]} /></mesh>
          <Bit at={[0, 1.03, 0.88]} size={[2.16, 0.16, 0.06]} c={GOLD} />
          {[-1, 1].map((s) => <Bit key={s} at={[s * 0.98, 0.5, 0.88]} size={[0.18, 1, 0.06]} c={GOLD} />)}
          <Tube at={[0, 1.12, 0.1]} r={0.3} h={0.08} c={GOLD} n={18} />
          <group position={[0, -0.95, 0.1]} scale={1.65}>
            <Blob at={[0, 1.42, 0]} r={0.17} c="#f0b48c" />
            <Blob at={[0, 1.49, -0.05]} r={0.18} c="#e2b36b" />
            <Blob at={[0, 1.7, -0.06]} r={0.09} c="#c9243c" scale={[0.5, 1.7, 0.5]} />
            {[-1, 1].map((s) => <Blob key={s} at={[s * 0.06, 1.44, 0.15]} r={0.022} c="#1b1826" />)}
            <Bit at={[0, 1.35, 0.16]} size={[0.09, 0.025, 0.02]} c="#c9243c" />
          </group>
        </group>
        {/* The great man, in the middle of it all. */}
        <Stood at={[mx, my, mz]} turn={0.25} scale={1.35} coat="#1f1d33" hat="top" tie reach={0.7} />
        <Tube at={[mx, my + 0.02, mz]} r={0.7} h={0.06} c={GOLD} n={24} />
        <mesh position={[mx, my + 0.02, mz]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#c9b8ff")}><ringGeometry args={[p.orbit - 0.06, p.orbit + 0.06, 64]} /></mesh>
      </Static>
      <group ref={feet}>
        <Static>
          <mesh position={[0, 0.62, 0]} material={starry} castShadow><boxGeometry args={[1.4, 0.96, 1.5]} /></mesh>
          <mesh position={[0.71, 0.5, 0]} rotation={[0, Math.PI / 2, 0]} material={shining("#0c0a24")}><planeGeometry args={[1.2, 0.66]} /></mesh>
          {[-0.36, 0.36].map((y) => <Bit key={y} at={[0.72, 0.52 + y, 0]} size={[0.06, 0.08, 1.36]} c={GOLD} />)}
          {[-0.66, 0.66].map((z) => <Bit key={z} at={[0.72, 0.52, z]} size={[0.06, 0.8, 0.08]} c={GOLD} />)}
          {[-0.5, 0.5].map((x) => [-0.55, 0.55].map((z) => <Blob key={`${x}${z}`} at={[x, 0.08, z]} r={0.08} c="#23213a" />))}
          {/* Her friend, who does the pushing. */}
          <group position={[-0.2, 0, -1.35]} rotation={[0, 0.15, 0]} scale={1.1}><Person coat="#d14b8a" dress hat="bun" hair="#8a4a22" reach={0.8} /></group>
        </Static>
        {[-0.3, 0.3].map((z, i) => (
          <group key={z} ref={(e) => void (shoes.current[i] = e)} position={[0.55, 1.12, z]}>
            <Tube at={[0.05, 0.02, 0]} r={0.09} h={0.4} rot={[0, 0, Math.PI / 2]} c="#f0b48c" n={8} />
            <Blob at={[0.3, 0.12, 0]} r={0.13} c="#c9243c" scale={[0.8, 1.7, 0.9]} />
          </group>
        ))}
      </group>
      <group ref={trail} position={[mx, p.floor + 0.035, mz]}>
        {Array.from({ length: 11 }, (_, i) => 5.8 + i * 0.68).map((d) => <mesh key={d} position={[d, 0, 0]} rotation={[-Math.PI / 2, 0, d * 3]} material={spark} userData={still} renderOrder={2}><circleGeometry args={[0.09, 5]} /></mesh>)}
      </group>
    </>
  );
}

// ------------------------------------------------------------------ bells, cymbals, cranks and wands

function Prompt({ piece: p }: { piece: PromptPiece }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const s = sinceKnocked(p.does, now());
    const k = s < 1.6 ? 1 - s / 1.6 : 0;
    if (!g.current) return;
    if (p.does === "gale") g.current.rotation.x = -s * (s < 3 ? 9 * (1 - s / 3) : 0);
    else if (p.does === "cymbals") g.current.position.y = -0.18 * Math.abs(Math.sin(s * 24)) * k;
    else g.current.rotation.z = Math.sin(s * 22) * 0.35 * k;
  });
  const bell = (
    <>
      <Static>
        <Tube at={[0, 0.06, 0]} r={p.radius} h={0.12} c="#8e1a32" n={18} />
        <Tube at={[0, 0.55, 0]} r={0.08} r2={0.12} h={0.95} c={GOLD} n={10} />
      </Static>
      <group ref={g} position={[0, 1.02, 0]}>
        <Blob at={[0, 0.1, 0]} r={0.27} c="#fbe08c" scale={[1, 0.8, 1]} />
        <Tube at={[0, 0.02, 0]} r={0.31} h={0.06} c={GOLD} n={18} />
        <Blob at={[0, 0.34, 0]} r={0.06} c="#c9243c" />
      </group>
    </>
  );
  return (
    <group position={p.at}>
      {p.does === "encore" || p.does === "pelted" ? (
        bell
      ) : p.does === "cymbals" ? (
        <>
          <Static>
            <Tube at={[0, 0.5, 0]} r={0.05} h={1} c="#23213a" n={8} />
            {[0, 2.1, 4.2].map((a) => <Tube key={a} at={[Math.cos(a) * 0.18, 0.16, Math.sin(a) * 0.18]} r={0.03} h={0.45} rot={[Math.sin(a) * 0.8, 0, -Math.cos(a) * -0.8]} c="#23213a" n={6} />)}
            <Tube at={[0, 0.94, 0]} r={0.62} r2={0.5} h={0.04} c={GOLD} n={26} />
          </Static>
          <group ref={g}><Tube at={[0, 1.18, 0]} r={0.5} r2={0.62} h={0.04} c="#fbe08c" n={26} /><Blob at={[0, 1.22, 0]} r={0.14} c={GOLD} scale={[1, 0.6, 1]} /></group>
        </>
      ) : p.does === "booted" ? (
        <Static>
          <Tube at={[0, 0.35, 0]} r={0.46} h={0.7} c="#8e1a32" n={18} />
          <mesh position={[0, 0.7, 0]} material={toon(GOLD)} castShadow><sphereGeometry args={[0.52, 18, 8, 0, Math.PI, 0, Math.PI]} /></mesh>
          <group position={[0, -0.5, -0.08]} rotation={[0, Math.PI, 0]}><Blob at={[0, 1.42, 0]} r={0.2} c="#f0b48c" /><Blob at={[0, 1.5, -0.06]} r={0.2} c="#6a4a2c" /></group>
          <Bit at={[0, 0.76, -0.4]} size={[0.5, 0.04, 0.3]} c="#fff6ea" />
          <mesh position={[0, 0.36, 0.47]} material={toonMap(boardTexture(["PROMPT"], "#7d1229", "#ffe39a", 256, 100))}><planeGeometry args={[0.7, 0.28]} /></mesh>
        </Static>
      ) : p.does === "gale" ? (
        <>
          <Static>{[-1, 1].map((s) => <Bit key={s} at={[s * 0.5, 0.45, 0]} size={[0.1, 0.9, 0.6]} c="#6a4a2c" />)}</Static>
          <group ref={g} position={[0, 0.72, 0]}>
            <Static>
              <Tube at={[0, 0, 0]} r={0.42} h={0.8} rot={[0, 0, Math.PI / 2]} c="#efe4d2" n={16} />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Bit key={i} at={[0, Math.cos((i * Math.PI) / 4) * 0.43, Math.sin((i * Math.PI) / 4) * 0.43]} size={[0.86, 0.07, 0.07]} c="#a8743c" />)}
              <Tube at={[0.68, 0, 0]} r={0.035} h={0.3} rot={[0, 0, Math.PI / 2]} c="#23213a" n={6} />
              <Bit at={[0.8, 0.16, 0]} size={[0.05, 0.36, 0.06]} c="#23213a" />
              <Tube at={[0.92, 0.32, 0]} r={0.05} h={0.24} rot={[0, 0, Math.PI / 2]} c="#c9243c" n={8} />
            </Static>
          </group>
        </>
      ) : (
        <>
          <Static><Tube at={[0, 0.2, 0]} r={0.2} r2={0.34} h={0.4} c="#5a3a9c" n={16} /><Tube at={[0, 0.42, 0]} r={0.22} h={0.06} c={GOLD} n={16} /></Static>
          <group ref={g} position={[0, 0.4, 0]}>
            <Tube at={[0, 0.75, 0]} r={0.05} h={1.5} c="#1b1826" n={10} />
            {[0.08, 1.45].map((y) => <Tube key={y} at={[0, y, 0]} r={0.056} h={0.26} c="#fff6ea" n={10} />)}
            <Halo at={[0, 1.6, 0]} size={1.3} colour="#c9b8ff" strength={0.6} />
          </group>
        </>
      )}
    </group>
  );
}

// ------------------------------------------------------------------ things that stand about

/** What each prop looks like. Null: it's one of the front of house's (Pieces.tsx). */
export function actProp(p: HousePropPiece): React.ReactNode | null {
  const r = p.size ?? 1;
  switch (p.item) {
    case "tallhat":
      return (
        <Static>
          <Tube at={[0, 0.08, 0]} r={r} h={0.16} c="#8e1a32" n={20} />
          <group position={[0, 0.1, 0]} rotation={[0, Math.PI, 0]} scale={1.25}>
            <Person coat="#3a2a5c" tie hair="#8a4a22" />
            <Tube at={[0, 1.6, 0]} r={0.3} h={0.04} c="#1b1826" n={18} />
            <Tube at={[0, 2.3, 0]} r={0.24} r2={0.19} h={1.4} c="#1b1826" n={18} />
            <Tube at={[0, 1.72, 0]} r={0.2} h={0.12} c="#c9243c" n={18} />
          </group>
        </Static>
      );
    case "footstool":
      return (
        <Static>
          <Tube at={[0, 0.42, 0]} r={r} r2={r * 0.92} h={0.32} c="#1f6d74" n={22} />
          <Blob at={[0, 0.56, 0]} r={r * 0.95} c="#2f8f96" scale={[1, 0.24, 1]} />
          <Tube at={[0, 0.28, 0]} r={r * 1.02} h={0.06} c={GOLD} n={22} />
          <Tube at={[0, 0.13, 0]} r={r * 0.9} r2={r * 0.6} h={0.26} c={GOLD} n={12} />
          <Blob at={[0, 0.69, 0]} r={0.08} c={GOLD} />
        </Static>
      );
    case "cherub":
      return (
        <Static>
          <Tube at={[0, 0.3, 0]} r={r * 0.85} r2={r} h={0.6} c="#efe4d2" n={18} />
          <Tube at={[0, 0.62, 0]} r={r * 0.95} h={0.08} c={GOLD} n={18} />
          <Blob at={[0, 1.02, 0]} r={0.34} c={GOLD} scale={[1, 1.15, 0.9]} />
          <Blob at={[0, 1.55, 0]} r={0.26} c="#f2c868" />
          {[-1, 1].map((s) => <Blob key={s} at={[s * 0.4, 1.25, -0.16]} r={0.3} c="#fbe08c" scale={[1.2, 0.7, 0.25]} rot={[0, 0, s * 0.6]} />)}
          {[-1, 1].map((s) => <Tube key={s} at={[s * 0.3, 1.2, 0.2]} r={0.07} h={0.46} rot={[0.9, 0, s * 0.4]} c={GOLD} n={8} />)}
          <Tube at={[0.1, 1.42, 0.5]} r={0.03} r2={0.16} h={0.7} rot={[-1.5, 0, 0]} c="#fbe08c" n={10} />
        </Static>
      );
    case "drum":
      return (
        <Static>
          <Tube at={[0, 0.5, 0]} r={r} r2={r * 0.55} h={1} c="#c26a3a" n={26} />
          <Tube at={[0, 1.02, 0]} r={r * 0.94} h={0.05} c="#fff0d8" n={26} />
          <Tube at={[0, 0.96, 0]} r={r * 1.04} h={0.09} c={GOLD} n={26} />
          {[0, 1, 2, 3, 4, 5].map((i) => <Tube key={i} at={[Math.cos(i * 1.047) * r * 0.99, 0.72, Math.sin(i * 1.047) * r * 0.99]} r={0.04} h={0.5} c={GOLD} n={6} />)}
          {[0, 1].map((i) => <group key={i} position={[0.1 + i * 0.25, 1.09, i * 0.2 - 0.1]} rotation={[0, 0.5 + i * 0.4, 0]}><Tube at={[0, 0, 0]} r={0.025} h={0.9} rot={[0, 0, Math.PI / 2]} c="#8a5a34" n={6} /><Blob at={[-0.45, 0.02, 0]} r={0.09} c="#fff6ea" /></group>)}
        </Static>
      );
    case "conductor":
      return <Conductor />;
    case "log":
      return (
        <Static>
          <Tube at={[0, 0.34, 0]} r={0.34} h={r} rot={[0, 0, Math.PI / 2]} c="#8a5a34" n={14} />
          {[-1, 1].map((s) => <Tube key={s} at={[(s * r) / 2, 0.34, 0]} r={0.27} h={0.03} rot={[0, 0, Math.PI / 2]} c="#f0d2a0" n={14} />)}
          <Blob at={[0.2, 0.64, 0.05]} r={0.24} c="#46a566" scale={[1.6, 0.4, 0.8]} />
          <Tube at={[-0.45, 0.76, 0]} r={0.05} r2={0.07} h={0.3} rot={[0, 0, 0.4]} c="#8a5a34" n={7} />
        </Static>
      );
    case "plytree":
      return <PlyTree size={r} />;
    case "toadstool":
      return (
        <Static>
          <Tube at={[0, 0.36, 0]} r={r * 0.55} r2={r * 0.75} h={0.72} c="#fff0d8" n={16} />
          <mesh position={[0, 0.62, 0]} scale={[1, 0.8, 1]} material={toon("#d8323f")} castShadow><sphereGeometry args={[r * 1.12, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <Tube at={[0, 0.62, 0]} r={r * 1.1} h={0.03} c="#ffd8c4" n={22} />
          {[0, 1.3, 2.6, 3.9, 5.2].map((a, i) => <Blob key={a} at={[Math.cos(a) * r * (i % 2 ? 0.62 : 0.85), 0.62 + r * (i % 2 ? 0.68 : 0.48), Math.sin(a) * r * (i % 2 ? 0.62 : 0.85)]} r={0.1} c="#fff6ea" scale={[1, 0.6, 1]} />)}
        </Static>
      );
    case "lighthouse":
      return (
        <>
          <Static>
            <Tube at={[0, 0.14, 0]} r={r} h={0.28} c="#8d93a8" n={26} />
            {[0, 1, 2, 3, 4].map((i) => <Tube key={i} at={[0, 0.7 + i * 0.85, 0]} r={r * (0.8 - i * 0.08)} r2={r * (0.88 - i * 0.08)} h={0.86} c={i % 2 ? "#d8323f" : "#fff6ea"} n={24} />)}
            <Tube at={[0, 4.62, 0]} r={r * 0.7} h={0.12} c="#23213a" n={22} />
            <mesh position={[0, 5, 0]} material={shining("#ffe9a8")}><cylinderGeometry args={[0.32, 0.32, 0.64, 14]} /></mesh>
            <Tube at={[0, 5.5, 0]} r={0.04} r2={0.5} h={0.4} c="#d8323f" n={16} />
            <Bit at={[0, 0.72, r * 0.84]} size={[0.44, 0.84, 0.1]} c="#23456a" />
          </Static>
          <Beam y={5} />
        </>
      );
    case "pots":
      return (
        <Static>
          {([[-0.2, 0.26, -0.12, 0], [0.26, 0.26, 0.2, 0.5], [0, 0.74, 0.05, 0.25]] as const).map(([x, y, z, a]) => (
            <group key={x} position={[x, y, z]} rotation={[0, a, 0]}>
              <Bit at={[0, 0, 0]} size={[0.62, 0.44, 0.5]} c="#c9a86a" />
              {[-0.2, 0, 0.2].map((o) => <Bit key={o} at={[o, 0, 0]} size={[0.05, 0.48, 0.55]} c="#7a4a26" />)}
              <Tube at={[0, 0.05, 0.26]} r={0.13} h={0.04} rot={[Math.PI / 2, 0, 0]} c="#2b1a14" n={12} />
            </group>
          ))}
          <Blob at={[0.1, 1.06, 0.1]} r={0.16} c="#d8323f" scale={[1.6, 0.6, 0.8]} />
          {[-1, 1].map((s) => <Blob key={s} at={[0.34, 1.12, 0.1 + s * 0.15]} r={0.09} c="#d8323f" scale={[1.4, 0.6, 0.8]} />)}
        </Static>
      );
    case "tophat":
      return (
        <Static>
          <Tube at={[0, 0.05, 0]} r={r * 1.25} h={0.09} c="#1b1826" n={26} />
          <Tube at={[0, 0.62, 0]} r={r * 1.02} r2={r * 0.92} h={1.1} c="#23213a" n={26} />
          <Tube at={[0, 0.25, 0]} r={r * 0.96} h={0.24} c="#c9243c" n={26} />
          {/* (On its crown it'd be a bucket. This way up, he's bitten through the top.) */}
          <Blob at={[0, 1.24, 0]} r={0.26} c="#fff6ea" />
          {[-1, 1].map((s) => <Blob key={s} at={[s * 0.12, 1.66, -0.03]} r={0.1} c="#fff6ea" scale={[0.8, 2.6, 0.5]} rot={[0, 0, s * -0.14]} />)}
          {[-1, 1].map((s) => <Blob key={s} at={[s * 0.1, 1.29, 0.22]} r={0.03} c="#1b1826" />)}
          <Blob at={[0, 1.21, 0.26]} r={0.035} c="#ff9db0" />
        </Static>
      );
    case "boxdoor":
      // The door of the royal box. There's a crack under it, much too small for a ball.
      return (
        <Static>
          <Bit at={[0, 1.02, 0]} size={[0.16, 1.88, r - 0.1]} c="#5a1030" />
          {[-1, 1].map((s) => <Bit key={s} at={[0, 1, (s * r) / 2]} size={[0.3, 2, 0.14]} c={GOLD} />)}
          <Bit at={[0, 2, 0]} size={[0.34, 0.14, r + 0.3]} c={GOLD} />
          {[-1, 1].map((s) => [0.6, 1.42].map((y) => <Bit key={`${s}${y}`} at={[s * 0.09, y, 0]} size={[0.03, 0.62, r - 0.6]} c="#7d1c45" />))}
          <Blob at={[-0.14, 1, r / 2 - 0.3]} r={0.07} c={GOLD} />
          <mesh position={[-0.12, 2.36, 0]} rotation={[0, -Math.PI / 2, 0]} material={toonMap(boardTexture(["ROYAL BOX"], "#5a1030", "#ffe39a", 380, 100))}><planeGeometry args={[1.7, 0.45]} /></mesh>
          <Blob at={[0, 2.72, 0]} r={0.16} c="#fbe08c" />
        </Static>
      );
    case "couch":
      // Across the corner on little gilt legs: a ball bounces off it, and only a tiny one gets underneath.
      return (
        <Static>
          <group position={[-r / 2 + 0.12, 0, -r / 2 + 0.12]} rotation={[0, Math.PI / 4, 0]}>
            <Bit at={[0, 0.32, 0]} size={[r * 1.36, 0.44, 0.7]} c="#a81f5c" />
            <Bit at={[0, 0.76, 0.32]} size={[r * 1.36, 0.6, 0.2]} c="#8a1548" />
            <Bit at={[0, 1.08, 0.32]} size={[r * 1.4, 0.08, 0.26]} c={GOLD} />
            {[-1, 1].map((s) => <Tube key={s} at={[s * r * 0.68, 0.56, 0]} r={0.14} h={0.74} rot={[Math.PI / 2, 0, 0]} c="#c22a70" n={12} />)}
            {[-1, 1].map((s) => [-0.26, 0.26].map((z) => <Tube key={`${s}${z}`} at={[s * r * 0.62, 0.05, z]} r={0.05} h={0.12} c={GOLD} n={8} />))}
          </group>
        </Static>
      );
    case "desks":
      // Music stands along the top of the desks, north to south.
      return (
        <Static>
          {Array.from({ length: Math.floor(r / 2.2) }, (_, i) => 1.2 + i * 2.2).filter((z) => ![10.57, 2.22, 8.02].some((flap) => Math.abs(flap - z) < 0.9)).map((z) => (
            <group key={z} position={[0, 0.1, z]} scale={1.7}>
              <mesh position={[0.02, 1.57, 0]} material={shining("#ffe9a8")}><boxGeometry args={[0.08, 0.07, 0.4]} /></mesh>
              <Bit at={[0.04, 1.62, 0]} size={[0.2, 0.05, 0.5]} c={GOLD} />
              <Tube at={[0, 0.8, 0]} r={0.03} h={0.8} c="#23213a" n={6} />
              <Bit at={[-0.04, 1.32, 0]} size={[0.04, 0.5, 0.72]} rot={[0, 0, 0.35]} c="#23213a" />
              <Bit at={[-0.08, 1.34, 0]} size={[0.03, 0.42, 0.64]} rot={[0, 0, 0.35]} c="#fff6ea" />
              {[0, 1, 2].map((k) => <Bit key={k} at={[-0.075 - k * 0.04, 1.24 + k * 0.11, 0]} size={[0.045, 0.014, 0.52]} rot={[0, 0, 0.35]} c="#4a4458" />)}
            </group>
          ))}
        </Static>
      );
    default:
      return lateProp(p);
  }
}

function Beam({ y }: { y: number }) {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff0b0", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), []);
  useFrame(() => void (g.current!.rotation.y = now() * 0.9));
  return (
    <group ref={g} position={[0, y, 0]}>
      {[0, Math.PI].map((a) => <mesh key={a} rotation={[0, a, Math.PI / 2]} position={[Math.cos(a) * 3.6, 0, 0]} material={m} userData={still}><cylinderGeometry args={a ? [0.9, 0.15, 6.6, 14, 1, true] : [0.15, 0.9, 6.6, 14, 1, true]} /></mesh>)}
      <Halo at={[0, 0, 0]} size={3} strength={0.5} />
    </group>
  );
}

/** Three brass rings, linked, going round. */
export function LinkingRings({ piece }: { piece: SpinnerPiece }) {
  if (piece.look !== "rings") return <LateSpinner piece={piece} />;
  const R = piece.radius;
  return (
    <Static>
      <Tube at={[0, 0.4, 0]} r={0.2} r2={0.28} h={0.8} c="#5a3a9c" n={16} />
      <Blob at={[0, 0.92, 0]} r={0.2} c={GOLD} />
      {Array.from({ length: piece.arms }, (_, i) => {
        const a = (i / piece.arms) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            {[0.42, 0.86].map((d, k) => (
              <mesh key={d} position={[0, 0.4, R * d * 0.86]} rotation={[0, k ? Math.PI / 2 : 0.5, 0]} material={toon(k ? "#fbe08c" : GOLD)} castShadow><torusGeometry args={[0.36, 0.045, 8, 26]} /></mesh>
            ))}
            <Bit at={[0, 0.1, R / 2]} size={[0.16, 0.1, R]} c="#c9b8ff" />
          </group>
        );
      })}
    </Static>
  );
}

const CLOTHED = { usher: 1, icecream: 1, champagne: 1 } as Record<string, number>;
/** Everything on these holes that goes to and fro. (Forward is -x, the floor's at y 0.) */
export function actMover(p: MoverPiece): React.ReactNode | null {
  const [w] = p.size ?? [1, 1, 1];
  const facing = [0, -Math.PI / 2, 0] as Vec3;
  switch (p.style) {
    case "usher":
      return (
        <>
          <Static>
            <group rotation={facing} scale={1.05}>
              <Person coat="#c9243c" legs="#23213a" hat="pillbox" reach={0.7} />
              <Tube at={[0.2, 0.92, 0.55]} r={0.07} r2={0.04} h={0.34} rot={[Math.PI / 2, 0, 0]} c="#23213a" n={8} />
              <mesh position={[0.2, 0.92, 0.73]} material={shining("#fff3c4")}><circleGeometry args={[0.065, 12]} /></mesh>
            </group>
          </Static>
          <LightPool at={[-1.5, 0.01, 0]} size={[1.8, 1.1]} colour="#fff0b0" strength={0.6} />
        </>
      );
    case "icecream":
      return (
        <Static>
          <group rotation={facing} scale={1.05}>
            <Person coat="#fff0f4" dress hat="bun" hair="#e2b36b" reach={0.8} />
            <Bit at={[0, 0.95, 0.5]} size={[1.15, 0.12, 0.5]} c="#ff9db0" />
            <Bit at={[0, 1.02, 0.5]} size={[1.2, 0.05, 0.55]} c="#fff6ea" />
            {[-0.42, -0.14, 0.14, 0.42].map((x, i) => (
              <group key={x} position={[x, 1.1, 0.5]}>
                <Tube at={[0, 0.02, 0]} r={0.09} r2={0.06} h={0.14} c="#e6b46a" n={10} />
                <Blob at={[0, 0.14, 0]} r={0.1} c={["#ff9db0", "#fff0cf", "#8a4a2c", "#a7d38a"][i]} />
              </group>
            ))}
            {[-1, 1].map((s) => <Tube key={s} at={[s * 0.32, 1.12, 0.22]} r={0.02} h={0.6} rot={[1.1, 0, 0]} c="#c9243c" n={6} />)}
          </group>
        </Static>
      );
    case "champagne":
      return (
        <Static>
          <group rotation={facing} position={[w / 2 - 0.3, 0, 0]}><Person coat="#1f1d33" tie hair="#1b1826" reach={0.85} /></group>
          <group position={[-0.25, 0, 0]}>
            {[0.35, 0.8].map((y) => <Bit key={y} at={[0, y, 0]} size={[1.05, 0.05, 0.7]} c="#efe4d2" />)}
            {[-1, 1].map((x) => [-1, 1].map((z) => <Tube key={`${x}${z}`} at={[x * 0.48, 0.45, z * 0.3]} r={0.03} h={0.76} c={GOLD} n={6} />))}
            {[-1, 1].map((x) => [-1, 1].map((z) => <Tube key={`w${x}${z}`} at={[x * 0.48, 0.09, z * 0.3]} r={0.09} h={0.05} rot={[Math.PI / 2, 0, 0]} c="#23213a" n={12} />))}
            <Tube at={[-0.25, 1, 0]} r={0.2} r2={0.15} h={0.32} c="#cfd4e4" n={14} />
            <Tube at={[-0.25, 1.24, 0]} r={0.05} r2={0.09} h={0.44} rot={[0, 0, 0.2]} c="#2f6a44" n={10} />
            <Blob at={[-0.3, 1.48, 0]} r={0.06} c={GOLD} />
            {[0.05, 0.25, 0.42].map((x, i) => <group key={x} position={[x, 0.84, (i - 1) * 0.16]}><Tube at={[0, 0.08, 0]} r={0.012} h={0.16} c="#efe4d2" n={6} /><Tube at={[0, 0.24, 0]} r={0.05} r2={0.03} h={0.18} c="#ffe39a" n={8} /></group>)}
          </group>
        </Static>
      );
    case "bow":
      return (
        <Static>
          <Tube at={[0, 0.3, 0]} r={0.05} h={w} rot={[0, 0, Math.PI / 2 + 0.01]} c="#7a3a1c" n={8} />
          <Bit at={[0, 0.1, 0]} size={[w - 0.3, 0.03, 0.16]} c="#fff6ea" />
          <Bit at={[-w / 2 + 0.1, 0.2, 0]} size={[0.14, 0.28, 0.16]} c="#23213a" />
          <Bit at={[w / 2 - 0.12, 0.2, 0]} size={[0.24, 0.3, 0.18]} c="#23213a" />
          <Blob at={[w / 2 - 0.02, 0.24, 0]} r={0.09} c={GOLD} />
        </Static>
      );
    case "panto":
      // Two people in a cow. They've not rehearsed.
      return (
        <Static>
          <Blob at={[0, 0.95, 0]} r={0.55} c="#fff6ea" scale={[1.55, 0.75, 0.75]} />
          {([[-0.4, 1.1, 0.32], [0.3, 1.2, 0.3], [0.1, 0.95, -0.4], [0.55, 0.95, 0.33], [-0.15, 1.33, 0]] as const).map(([x, y, z]) => <Blob key={x} at={[x, y, z]} r={0.2} c="#4a2c20" scale={[1.1, 0.8, 0.55]} />)}
          {([[-0.55, 0.13], [-0.5, -0.15], [0.52, 0.16], [0.6, -0.13]] as const).map(([x, z], i) => (
            <group key={i}>
              <Tube at={[x, 0.38, z]} r={0.1} r2={0.08} h={0.62} c={i < 2 ? "#fff6ea" : "#e4d6c4"} n={8} />
              <Blob at={[x - 0.05, 0.07, z]} r={0.1} c="#1b1826" scale={[1.5, 0.7, 0.9]} />
            </group>
          ))}
          <Blob at={[-0.98, 1.34, 0]} r={0.3} c="#fff6ea" scale={[1.05, 0.9, 0.85]} />
          <Blob at={[-1.22, 1.22, 0]} r={0.18} c="#ffb4b4" scale={[0.9, 0.8, 1.2]} />
          {[-1, 1].map((s) => <Blob key={s} at={[-1.12, 1.46, s * 0.14]} r={0.07} c="#ffffff" />)}
          {[-1, 1].map((s) => <Blob key={s} at={[-1.17, 1.46, s * 0.13]} r={0.035} c="#1b1826" />)}
          {[-1, 1].map((s) => <Blob key={s} at={[-0.86, 1.6, s * 0.3]} r={0.12} c="#4a2c20" scale={[0.5, 0.6, 1.5]} />)}
          {[-1, 1].map((s) => <Tube key={s} at={[-0.94, 1.68, s * 0.12]} r={0.01} r2={0.045} h={0.2} c="#f0d2a0" n={6} />)}
          <Tube at={[0.88, 0.92, 0]} r={0.025} h={0.6} rot={[0, 0, 0.25]} c="#4a2c20" n={6} />
        </Static>
      );
    case "bowsprit":
      // The front of the galleon, pushed out over the pier and hauled back.
      return (
        <Static>
          <Tube at={[0, 0.32, 0]} r={0.2} r2={0.14} h={w} rot={[0, 0, Math.PI / 2]} c="#a8743c" n={12} />
          {[-0.36, 0.1, 0.36].map((x) => <Tube key={x} at={[x * w, 0.32, 0]} r={0.23} h={0.12} rot={[0, 0, Math.PI / 2]} c={GOLD} n={12} />)}
          {/* The figurehead's an albatross. */}
          <group position={[-w / 2 + 0.25, 0.62, 0]}>
            <Blob at={[0, 0.1, 0]} r={0.26} c="#fff6ea" scale={[1.2, 1, 0.9]} />
            <Blob at={[-0.26, 0.4, 0]} r={0.17} c="#fff6ea" />
            <Tube at={[-0.5, 0.38, 0]} r={0.02} r2={0.07} h={0.32} rot={[0, 0, Math.PI / 2]} c="#f2a83c" n={8} />
            {[-1, 1].map((s) => <Blob key={s} at={[0.1, 0.22, s * 0.36]} r={0.3} c="#cfe0ea" scale={[0.8, 0.2, 1.4]} rot={[s * 0.4, 0, 0]} />)}
          </group>
        </Static>
      );
    case "cards":
      return (
        <Static>
          <Bit at={[0, 0.06, 0]} size={[w, 0.1, 0.5]} c="#5a3a9c" />
          {[0, 1, 2].map((r) => Array.from({ length: 3 - r }, (_, i) => {
            const x = (i - (2 - r) / 2) * 0.62;
            const y = 0.1 + r * 0.52;
            return (
              <group key={`${r}${i}`} position={[x, y, 0]}>
                {[-1, 1].map((s) => <Bit key={s} at={[s * 0.13, 0.26, 0]} size={[0.03, 0.54, 0.4]} rot={[0, 0, s * 0.45]} c={(r + i) % 2 ? "#fff6ea" : "#ffe9ea"} />)}
                {[-1, 1].map((s) => <Bit key={s} at={[s * 0.145, 0.26, 0]} size={[0.03, 0.18, 0.14]} rot={[0, 0, s * 0.45]} c={(r + i) % 2 ? "#d8323f" : "#23213a"} />)}
                {r < 2 && i < 2 - r && <Bit at={[0.31, 0.51, 0]} size={[0.6, 0.02, 0.4]} c="#fff6ea" />}
              </group>
            );
          }))}
        </Static>
      );
    default:
      return lateMover(p);
  }
}
/** The ones on foot bob along. */
export const onFoot = (style?: string) => !!style && (style in CLOTHED || style === "panto" || ON_FOOT.has(style));

const FRONT_PROMPTS = new Set(["encore", "pelted", "cymbals", "booted", "gale", "wand"]);
export function ActPieceView({ piece }: { piece: TheatrePiece }) {
  switch (piece.kind) {
    case "rows":
      return <Rows piece={piece} />;
    case "glasses":
      return <Glasses piece={piece} />;
    case "slide":
      return <Slide piece={piece} />;
    case "baron":
      return <Baron piece={piece} />;
    case "boat":
      return <Boat piece={piece} />;
    case "sawbox":
      return <Sawbox piece={piece} />;
    case "prompt":
      return FRONT_PROMPTS.has(piece.does) ? <Prompt piece={piece} /> : <LatePrompt piece={piece} />;
    default:
      return isLate(piece) ? <LatePieceView piece={piece} /> : null;
  }
}
