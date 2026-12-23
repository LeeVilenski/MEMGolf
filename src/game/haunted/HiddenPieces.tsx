"use client";

// What's in the rooms nobody was meant to find: the operating table and its
// lightning, the looking glasses, and the organ. What they do to a ball is in
// rules.ts.
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { AcidPiece, ArcPiece, KeysPiece, MachinePiece, MirrorPiece, MoonbeamPiece, PipesPiece } from "../holes/hauntedTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { toon } from "../materials";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { useChimes } from "./chimes";
import { WHIRR, arcing, mirrorYaw, pipeOf, sinceStrike, untilArc, untilStrike } from "./clock";
import { hauntFx, sinceHaunt } from "./fx";
import { Halo, LightPool, shining } from "./Glow";
import { Beam } from "./House";
import { BOLT, PIPE } from "./rules";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (t: number, a: number, b: number) => {
  const c = clamp((t - a) / (b - a));
  return c * c * (3 - 2 * c);
};
const BRASS = "#d9a441";
const COPPER = "#c4703f";
const STEEL = "#8f9bb0";
const IRON = "#3a3f52";
const scenery = { noCam: true, noFade: true };
const theBall = () => (gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null);

// ------------------------------------------------------------------ lightning

const spark = new THREE.BoxGeometry(1, 1, 1);
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _r = new THREE.Quaternion();
const _s = new THREE.Vector3();
const Z = new THREE.Vector3(0, 0, 1);

/** Lightning from a to b while `on()`: one jagged line, a new one twenty times a second. */
export function Bolt({ a, b, on, n = 10, jag = 0.32, thick = 0.05, colour = "#eafff2" }: { a: Vec3; b: Vec3; on: () => boolean; n?: number; jag?: number; thick?: number; colour?: string }) {
  const m = useRef<THREE.InstancedMesh>(null);
  const next = useRef(0);
  useFrame(({ clock }) => {
    if (!m.current) return;
    m.current.visible = on();
    if (!m.current.visible || clock.elapsedTime < next.current) return;
    next.current = clock.elapsedTime + 0.05;
    _p.set(...a);
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / n;
      const w = i === n - 1 ? 0 : jag;
      _q.set(a[0] + (b[0] - a[0]) * u + (Math.random() - 0.5) * w * 2, a[1] + (b[1] - a[1]) * u + (Math.random() - 0.5) * w * 2, a[2] + (b[2] - a[2]) * u + (Math.random() - 0.5) * w * 2);
      _d.subVectors(_q, _p);
      const l = _d.length();
      _r.setFromUnitVectors(Z, _d.divideScalar(l));
      _s.set(thick, thick, l + thick);
      m.current.setMatrixAt(i, _m.compose(_p.lerp(_q, 0.5), _r, _s));
      _p.copy(_q);
    }
    m.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={m} args={[spark, shining(colour), n]} frustumCulled={false} visible={false} userData={scenery} />;
}

/** A copper coil as tall as you are, with a ball on top. */
export function Coil({ at, h = 2.3 }: { at: Vec3; h?: number }) {
  return (
    <group position={at} userData={scenery}>
      <Static>
        <mesh position={[0, 0.12, 0]} material={toon(IRON)} castShadow>
          <cylinderGeometry args={[0.36, 0.42, 0.24, 10]} />
        </mesh>
        <mesh position={[0, h / 2, 0]} material={toon("#6b4636")}>
          <cylinderGeometry args={[0.16, 0.22, h - 0.3, 10]} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[0, 0.38 + (i * (h - 0.75)) / 8, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(COPPER)}>
            <torusGeometry args={[0.27 - i * 0.008, 0.055, 6, 14]} />
          </mesh>
        ))}
        <mesh position={[0, h - 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(STEEL)}>
          <torusGeometry args={[0.26, 0.09, 8, 16]} />
        </mesh>
        <mesh position={[0, h + 0.08, 0]} material={toon("#c9d4e6")} castShadow>
          <sphereGeometry args={[0.2, 14, 10]} />
        </mesh>
      </Static>
    </group>
  );
}

export function Arc({ piece }: { piece: ArcPiece }) {
  const showcase = useContext(ShowcaseContext);
  const glow = useRef<THREE.Group>(null);
  const warn = useRef<THREE.Group>(null);
  const was = useRef(false);
  const { a, b, ca, cb, mid } = useMemo(() => {
    const [p, q] = [piece.a, piece.b];
    const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const u = [((q[0] - p[0]) / l) * 0.34, ((q[2] - p[2]) / l) * 0.34];
    const ca: Vec3 = [p[0] - u[0], p[1], p[2] - u[1]];
    const cb: Vec3 = [q[0] + u[0], q[1], q[2] + u[1]];
    return { a: p, b: q, ca, cb, mid: [(p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2] as Vec3 };
  }, [piece]);
  const live = () => !showcase && arcing(piece, gameRefs.physTime);
  useFrame(({ clock }) => {
    const now = gameRefs.physTime;
    const on = live();
    if (glow.current) {
      glow.current.visible = on;
      glow.current.scale.setScalar(0.9 + Math.random() * 0.25);
    }
    // They hum up for half a second first.
    const left = untilArc(piece, now);
    if (warn.current) warn.current.visible = !showcase && left < 0.6 && (on || clock.elapsedTime % 0.12 < 0.07);
    if (on && !was.current) {
      const p = theBall();
      const g = useGame.getState();
      if (p && !g.flyover && g.phase !== "menu" && Math.hypot(p.x - mid[0], p.z - mid[2]) < 6) play("zap", 0.18);
    }
    was.current = on;
  });
  return (
    <>
      <Coil at={ca} />
      <Coil at={cb} />
      <Bolt a={[ca[0], a[1] + 2.35, ca[2]]} b={[cb[0], b[1] + 2.35, cb[2]]} on={live} jag={0.36} />
      <Bolt a={[ca[0], a[1] + 1.2, ca[2]]} b={[cb[0], b[1] + 0.9, cb[2]]} on={live} jag={0.3} colour="#a8ffd0" />
      <Bolt a={[ca[0], a[1] + 0.3, ca[2]]} b={[cb[0], b[1] + 0.3, cb[2]]} on={live} jag={0.16} colour="#8df5ff" />
      <group ref={glow} position={[mid[0], mid[1] + 0.9, mid[2]]} visible={false}>
        <Halo at={[0, 0, 0]} size={5} colour="#8dffd0" strength={0.5} />
      </group>
      <group ref={warn} visible={false}>
        <Halo at={[ca[0], a[1] + 2.38, ca[2]]} size={1.6} colour="#c8fff0" strength={0.8} />
        <Halo at={[cb[0], b[1] + 2.38, cb[2]]} size={1.6} colour="#c8fff0" strength={0.8} />
      </group>
      <LightPool at={mid} size={3.4} colour="#8dffd0" strength={0.25} />
    </>
  );
}

// ------------------------------------------------------------------ the operating table

export function Machine({ piece }: { piece: MachinePiece }) {
  const showcase = useContext(ShowcaseContext);
  const rig = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Group>(null);
  const [w, d] = piece.size;
  const [x, y, z] = piece.at;
  const HIGH = 4.6;
  const since = () => (showcase ? 1e6 : sinceHaunt("galvanised", gameRefs.physTime));
  const firing = () => since() > 0.25 && since() < BOLT.charge + BOLT.strike;
  const big = () => since() > BOLT.charge - 0.12 && since() < BOLT.charge + BOLT.strike;
  useFrame(({ clock }) => {
    const t = since();
    const down = ramp(t, 0, 0.7) * (1 - ramp(t, 2.6, 3.8));
    if (rig.current) {
      rig.current.position.y = y + HIGH - down * 2.2;
      rig.current.rotation.y = clock.elapsedTime * (0.3 + down * 6);
    }
    if (flash.current) flash.current.visible = big();
  });
  return (
    <group userData={scenery}>
      <Static>
        {/* Legs going down into the vat, a rim all but the way in, and the straps. */}
        {[-1, 1].map((i) =>
          [-1, 1].map((j) => (
            <mesh key={`${i}${j}`} position={[x + i * (w / 2 - 0.2), y - 1.1, z + j * (d / 2 - 0.2)]} material={toon(IRON)}>
              <cylinderGeometry args={[0.09, 0.12, 2, 8]} />
            </mesh>
          )),
        )}
        {[-0.62, 0.62].map((o) => (
          <group key={o} position={[x + o, y + 0.006, z]}>
            <Beam at={[0, 0, 0]} size={[0.2, 0.012, d]} c="#7a4a34" />
            <Beam at={[0, 0.004, 0.5]} size={[0.28, 0.014, 0.2]} c={BRASS} />
            <Beam at={[0, -0.12, d / 2 + 0.03]} size={[0.2, 0.3, 0.04]} c="#7a4a34" />
            <Beam at={[0, -0.12, -d / 2 - 0.03]} size={[0.2, 0.3, 0.04]} c="#7a4a34" />
          </group>
        ))}
        {/* What the whole thing hangs from. */}
        <mesh position={[x, y + HIGH + 1.6, z]} material={toon(IRON)}>
          <cylinderGeometry args={[0.07, 0.07, 3.2, 8]} />
        </mesh>
      </Static>
      <group ref={rig} position={[x, y + HIGH, z]}>
        <Static>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(COPPER)} castShadow>
            <torusGeometry args={[1.05, 0.09, 8, 24]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
              <Beam at={[0.52, 0.16, 0]} size={[1.1, 0.08, 0.08]} rot={[0, 0, -0.3]} c={STEEL} />
              <mesh position={[1.05, -0.28, 0]} material={toon("#c9d4e6")}>
                <sphereGeometry args={[0.16, 12, 8]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.3, 0]} material={toon(IRON)}>
            <cylinderGeometry args={[0.28, 0.4, 0.5, 10]} />
          </mesh>
          <mesh position={[0, -0.1, 0]} rotation={[Math.PI, 0, 0]} material={toon(STEEL)}>
            <coneGeometry args={[0.16, 0.7, 10]} />
          </mesh>
        </Static>
      </group>
      {[0, 1, 2].map((i) => (
        <Bolt key={i} a={[x + Math.cos(i * 2.1) * 1.05, y + 2.2, z + Math.sin(i * 2.1) * 1.05]} b={[x, y + 1.9, z]} on={firing} n={6} jag={0.16} thick={0.035} colour="#a8ffd0" />
      ))}
      <Bolt a={[x, y + 9, z]} b={[x, y + 0.1, z]} on={big} n={14} jag={0.42} thick={0.13} />
      <group ref={flash} visible={false}>
        <Halo at={[x, y + 1, z]} size={11} colour="#d8fff0" strength={0.9} />
        <Halo at={[x, y + 0.2, z]} size={4} colour="#ffffff" strength={1} />
      </group>
      {/* A small clue: the table hums when there's nothing on it. */}
      <Halo at={[x, y + 0.1, z]} size={2.6} colour="#8dffd0" strength={0.22} />
    </group>
  );
}

/** What dissolves golf balls: thick, green and never quite still. */
export function Acid({ piece }: { piece: AcidPiece }) {
  const [x1, z1, x2, z2] = piece.rect;
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const N = 26;
  const spots = useMemo(() => Array.from({ length: N }, (_, i) => [x1 + 0.4 + ((i * 0.618) % 1) * (x2 - x1 - 0.8), z1 + 0.4 + ((i * 0.367 + 0.1) % 1) * (z2 - z1 - 0.8), 0.1 + ((i * 7) % 5) * 0.035] as Vec3), [x1, z1, x2, z2]);
  useFrame(({ clock }) => {
    if (!bubbles.current) return;
    const t = gameRefs.physTime - hauntFx.at;
    const wild = hauntFx.event === "dissolved" && t < 1.4;
    spots.forEach(([x, z, r], i) => {
      const u = (clock.elapsedTime * (0.35 + (i % 4) * 0.12) + i * 0.37) % 1;
      const near = wild && i < 9;
      const k = u < 0.85 ? (u / 0.85) ** 0.7 : 0;
      const s = r * k * (near ? 1.8 : 1) + 0.0001;
      const bx = near ? hauntFx.from[0] + Math.sin(i * 2.4) * 0.45 : x;
      const bz = near ? hauntFx.from[2] + Math.cos(i * 2.4) * 0.45 : z;
      bubbles.current!.setMatrixAt(i, _m.makeScale(s, s * 0.8, s).setPosition(bx, piece.y + 0.01, bz));
    });
    bubbles.current.instanceMatrix.needsUpdate = true;
  });
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  return (
    <group userData={scenery}>
      <mesh position={[cx, piece.y, cz]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#3fae58")}>
        <planeGeometry args={[x2 - x1, z2 - z1]} />
      </mesh>
      {/* Slicks of it, brighter. */}
      <Static>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[x1 + 1 + ((i * 0.618) % 1) * (x2 - x1 - 2), piece.y + 0.004 + i * 0.0006, z1 + 0.7 + ((i * 0.41) % 1) * (z2 - z1 - 1.4)]} rotation={[-Math.PI / 2, 0, i]} scale={[1, 0.5, 1]} material={shining(i % 2 ? "#62cf6e" : "#349a52")}>
            <circleGeometry args={[0.5 + (i % 3) * 0.32, 18]} />
          </mesh>
        ))}
      </Static>
      <instancedMesh ref={bubbles} args={[undefined, shining("#a6f58c"), N]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 7]} />
      </instancedMesh>
      <Halo at={[x1 + 4, piece.y + 0.6, cz]} size={8} colour="#6dff7a" strength={0.24} />
      <Halo at={[x2 - 4, piece.y + 0.6, cz]} size={8} colour="#6dff7a" strength={0.24} />
    </group>
  );
}

// ------------------------------------------------------------------ looking glasses

const TALL = 2.7;
const archShape = (w: number, h: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w * 0.36);
  s.quadraticCurveTo(w * 0.42, h, 0, h);
  s.quadraticCurveTo(-w * 0.42, h, -w / 2, h - w * 0.36);
  s.closePath();
  return s;
};
let sheen: THREE.MeshBasicMaterial | null = null;
/** Moonlit glass: dark blue with pale streaks across it. */
function glass() {
  if (sheen) return sheen;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#a9b9ea");
  g.addColorStop(0.55, "#6a78b8");
  g.addColorStop(1, "#444d88");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = "rgba(235,242,255,0.3)";
  for (const [a, w] of [[10, 22], [44, 8], [92, 14]]) {
    x.beginPath();
    x.moveTo(a, 128);
    x.lineTo(a + w, 128);
    x.lineTo(a + w + 46, 0);
    x.lineTo(a + 46, 0);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (sheen = new THREE.MeshBasicMaterial({ map: t }));
}

/** You, in the glass. Near enough: it's a moment behind, and now and then it waves. */
function Reflection({ width, seed }: { width: number; seed: number }) {
  const body = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const x = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!body.current || !arm.current) return;
    const c = clock.elapsedTime + seed * 3;
    const v = gameRefs.ball?.isEnabled() ? gameRefs.ball.linvel() : null;
    const lean = v ? Math.max(-1, Math.min(1, v.x * 0.15)) : 0;
    x.current += (lean - x.current) * (1 - Math.exp(-dt * 1.6));
    body.current.position.x = x.current * width * 0.14;
    body.current.rotation.z = -x.current * 0.09 + Math.sin(c * 1.1) * 0.015;
    const u = c % 9;
    const wave = ramp(u, 0, 0.4) * (1 - ramp(u, 2, 2.5));
    arm.current.rotation.z = -0.3 - wave * (2.1 + Math.sin(c * 10) * 0.28);
  });
  const flat = (c: string) => shining(c);
  return (
    <group ref={body} position={[0, 0.22, 0]}>
      {[-0.11, 0.11].map((o) => (
        <mesh key={o} position={[o, 0.38, 0]} material={flat("#39406f")}>
          <planeGeometry args={[0.15, 0.78]} />
        </mesh>
      ))}
      <mesh position={[0, 1.04, 0]} material={flat("#a8485e")}>
        <planeGeometry args={[0.44, 0.62]} />
      </mesh>
      <mesh position={[0, 1.53, 0.001]} material={flat("#d3bfc9")}>
        <circleGeometry args={[0.17, 18]} />
      </mesh>
      <mesh position={[0, 1.6, 0.002]} material={flat("#6b4055")}>
        <circleGeometry args={[0.175, 18, 0, Math.PI]} />
      </mesh>
      {[-0.06, 0.06].map((o) => (
        <mesh key={o} position={[o, 1.52, 0.003]} material={flat("#2c2a55")}>
          <circleGeometry args={[0.02, 8]} />
        </mesh>
      ))}
      <mesh position={[-0.27, 0.98, 0.001]} rotation={[0, 0, -0.12]} material={flat("#d3bfc9")}>
        <planeGeometry args={[0.1, 0.62]} />
      </mesh>
      <group ref={arm} position={[0.24, 1.28, 0.001]}>
        <mesh position={[0.02, -0.28, 0]} material={flat("#d3bfc9")}>
          <planeGeometry args={[0.1, 0.6]} />
        </mesh>
      </group>
    </group>
  );
}

export function Mirror({ piece }: { piece: MirrorPiece }) {
  const showcase = useContext(ShowcaseContext);
  const g = useRef<THREE.Group>(null);
  const w = piece.width;
  const { frame, face } = useMemo(() => {
    const s = archShape(w, TALL);
    const inner = archShape(w - 0.26, TALL - 0.3);
    s.holes.push(new THREE.Path(inner.getPoints(10).map((p) => new THREE.Vector2(p.x, p.y + 0.14))));
    const frame = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.05);
    const face = new THREE.ShapeGeometry(inner, 10).translate(0, 0.14, 0);
    // One picture over the whole of the glass.
    const p = face.getAttribute("position");
    const uv = face.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (w - 0.26) + 0.5, p.getY(i) / TALL);
    return { frame, face };
  }, [w]);
  useFrame(() => {
    if (g.current) g.current.rotation.y = showcase ? piece.yaw : mirrorYaw(piece, gameRefs.physTime);
  });
  const sides = piece.empty ? [0] : [0, Math.PI];
  // (One against a wall is drawn a little further back than where a ball goes into it.)
  const back = piece.empty ? -0.04 : 0;
  return (
    <group position={piece.at} userData={scenery}>
      {piece.turns && (
        <mesh position={[0, 0.03, 0]} material={toon("#8a6428")} receiveShadow>
          <cylinderGeometry args={[0.32, 0.36, 0.05, 18]} />
        </mesh>
      )}
      <group ref={g} rotation={[0, piece.yaw, 0]}>
        <Static>
          <mesh geometry={frame} position={[0, 0, back]} material={toon(BRASS)} castShadow />
          <mesh position={[0, TALL + 0.06, back]} material={toon("#b07f30")}>
            <sphereGeometry args={[0.13, 10, 8]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * w * 0.36, TALL - 0.24, back]} material={toon("#b07f30")}>
              <sphereGeometry args={[0.09, 8, 6]} />
            </mesh>
          ))}
        </Static>
        {sides.map((r) => (
          <group key={r} rotation={[0, r, 0]}>
            <mesh geometry={face} position={[0, 0, 0.012 + back]} material={glass()} />
            {!piece.empty && (
              <group position={[0, 0.1, 0.02]}>
                <Reflection width={w} seed={piece.at[0] + r} />
              </group>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

const MIRROR_TOAST = "🕓 The mirrors come into line...";
export function Moonbeam({ piece }: { piece: MoonbeamPiece }) {
  const showcase = useContext(ShowcaseContext);
  useChimes(piece.strike, MIRROR_TOAST, showcase);
  const g = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#dfe9ff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const legs = useMemo(() => {
    const p: Vec3[] = piece.points.map(([x, y, z]) => [x, y + 0.1, z]);
    // It comes in through the skylight, on to the tee.
    const all: Vec3[] = [[p[0][0] - 3, p[0][1] + 7, p[0][2] + 1], ...p];
    return all.slice(1).map((b, i) => {
      const a = all[i];
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const l = d.length();
      return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as Vec3, l, q: new THREE.Quaternion().setFromUnitVectors(Z, d.divideScalar(l)) };
    });
  }, [piece]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = showcase ? 1e6 : sinceStrike(piece.strike, gameRefs.physTime);
    const k = t < piece.show + 0.5 ? 1 - ramp(t, piece.show, piece.show + 0.5) : 0;
    g.current.visible = k > 0;
    mat.opacity = k * (0.42 + Math.sin(clock.elapsedTime * 9) * 0.05);
    // It goes from glass to glass, one after another.
    g.current.children.forEach((c, i) => {
      c.visible = t > i * 0.09;
    });
  });
  return (
    <group ref={g} visible={false} userData={scenery}>
      {legs.map((s, i) => (
        <group key={i} position={s.at} quaternion={s.q}>
          <mesh material={mat} renderOrder={3}>
            <boxGeometry args={[0.07, 0.07, s.l]} />
          </mesh>
          <mesh material={mat} renderOrder={3}>
            <boxGeometry args={[0.24, 0.16, s.l]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the organ

const BLACKS = [0, 1, 3, 4, 5, 7, 8, 10, 11, 12];
export function Keys({ piece }: { piece: KeysPiece }) {
  const showcase = useContext(ShowcaseContext);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const last = useRef(-1);
  const [x1, z1, x2, z2] = piece.rect;
  const w = (x2 - x1) / piece.n;
  useFrame((_, dt) => {
    const b = showcase ? null : theBall();
    const on = b && b.y < piece.y + 0.25 && b.z > z1 && b.z < z2 ? Math.floor((b.x - x1) / w) : -1;
    // The keys play themselves while the right pipe's playing.
    const t = showcase ? 1e6 : sinceHaunt("piped", gameRefs.physTime);
    const self = t < 2.4 ? [2, 4, 6, 9][Math.floor(t * 5) % 4] : -1;
    refs.current.forEach((m, i) => {
      if (m) m.position.y += ((i === on || i === self ? -0.05 : 0) - m.position.y) * (1 - Math.exp(-dt * 26));
    });
    if (on >= 0 && on < piece.n && on !== last.current && useGame.getState().phase === "rolling") play("organ", on / (piece.n - 1));
    last.current = on;
  });
  return (
    <group position={[x1, piece.y - 0.148, z1]} userData={scenery}>
      {Array.from({ length: piece.n }, (_, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} position={[(i + 0.5) * w, 0, (z2 - z1) / 2]} material={toon(i % 2 ? "#e9dfc9" : "#f3ead6")} receiveShadow>
          <boxGeometry args={[w - 0.05, 0.3, z2 - z1]} />
        </mesh>
      ))}
      <Static>
        <mesh position={[(x2 - x1) / 2, -0.1, (z2 - z1) / 2]} material={toon("#2a1f35")}>
          <boxGeometry args={[x2 - x1, 0.1, z2 - z1]} />
        </mesh>
        {BLACKS.map((i) => (
          <Beam key={i} at={[(i + 1) * w, 0.149, 2.3]} size={[0.92, 0.014, 4.3]} c="#33263f" />
        ))}
      </Static>
    </group>
  );
}

const lip = (() => {
  const s = archShape(1.36, 1.5);
  s.holes.push(new THREE.Path(archShape(1.08, 1.32).getPoints(8)));
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 8 });
})();
const throat = new THREE.ShapeGeometry(archShape(1.08, 1.32), 8);

export function Phantom({ playing }: { playing: () => boolean }) {
  const hands = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const all = useRef<THREE.Group>(null);
  const cape = useMemo(() => new THREE.LatheGeometry(([[0.62, 0], [0.5, 0.5], [0.36, 1.1], [0.3, 1.42], [0.12, 1.56], [0.02, 1.58]] as Vec2[]).map(([x, y]) => new THREE.Vector2(x, y)), 14), []);
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const k = playing() ? 2.4 : 1;
    if (all.current) all.current.position.y = 0.3 + Math.sin(c * 1.3) * 0.06;
    hands.current.forEach((h, i) => {
      if (!h) return;
      h.position.y = 1.02 + Math.max(0, Math.sin(c * 5 * k + i * 1.9)) * 0.2 * k * 0.7;
      h.position.x = (i ? 0.3 : -0.3) + Math.sin(c * 1.7 + i * 2) * 0.24;
    });
    if (head.current) {
      head.current.rotation.x = 0.12 + Math.sin(c * 5 * k * 0.5) * 0.08 * k;
      // A look over his shoulder at you, now and then.
      const u = c % 8;
      head.current.rotation.y = ramp(u, 5, 5.4) * (1 - ramp(u, 6.8, 7.3)) * 2.4;
    }
  });
  return (
    <group ref={all}>
      <mesh geometry={cape} material={toon("#5a2246")} castShadow />
      <mesh position={[0, 1.42, 0.06]} rotation={[-0.3, 0, 0]} material={toon("#8b2f55")}>
        <coneGeometry args={[0.44, 0.5, 14, 1, true]} />
      </mesh>
      <group ref={head} position={[0, 1.82, 0]}>
        <mesh material={toon("#b9d6cf")} castShadow>
          <sphereGeometry args={[0.25, 16, 12]} />
        </mesh>
        <mesh position={[0, 0.07, -0.05]} material={toon("#241a30")}>
          <sphereGeometry args={[0.26, 16, 10, 0, Math.PI * 2, 0, 1.5]} />
        </mesh>
        {/* Half a mask. */}
        <mesh position={[0.04, 0.01, 0.035]} material={toon("#f6f1e2")}>
          <sphereGeometry args={[0.252, 14, 12, Math.PI / 2, 1.35, 0.9, 1.25]} />
        </mesh>
        {[-0.09, 0.09].map((x) => (
          <mesh key={x} position={[x, 0.02, 0.255]} material={shining("#20172e")}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
        ))}
      </group>
      {[0, 1].map((i) => (
        <group key={i} ref={(g) => void (hands.current[i] = g)} position={[i ? 0.3 : -0.3, 1.02, 0.55]}>
          <mesh material={toon("#f6f1e2")}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
          <mesh position={[0, 0.02, -0.2]} rotation={[Math.PI / 2, 0, 0]} material={toon("#5a2246")}>
            <cylinderGeometry args={[0.11, 0.09, 0.32, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const PIPE_TOAST = "🎶 One of the pipes breathes in...";
export function Pipes({ piece }: { piece: PipesPiece }) {
  const showcase = useContext(ShowcaseContext);
  useChimes(piece.strike, PIPE_TOAST, showcase);
  const all = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Group>(null);
  const wind = useRef<THREE.InstancedMesh>(null);
  const puff = useRef<THREE.InstancedMesh>(null);
  const breath = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffe9b0", transparent: true, opacity: 0.8, depthWrite: false }), []);
  const mid = (piece.xs[0] + piece.xs[piece.xs.length - 1]) / 2;
  const zc = piece.z - 0.92;
  const N = 16;
  const P = 10;
  useFrame(({ clock, camera }) => {
    const now = gameRefs.physTime;
    const c = clock.elapsedTime;
    const since = sinceStrike(piece.strike, now);
    const on = !showcase && since < piece.strike.on;
    const warming = !showcase && !on && untilStrike(piece.strike, now) < WHIRR;
    const i = pipeOf(piece, now);
    const x = piece.xs[i];
    if (glow.current) {
      glow.current.visible = on || (warming && c % 0.3 < 0.18);
      glow.current.position.x = x;
    }
    // Everything loose goes in at the one that's breathing in...
    if (wind.current) {
      wind.current.visible = on;
      if (on)
        for (let k = 0; k < N; k++) {
          const u = (c * 0.9 + k / N) % 1;
          const a = (k * 2.4) % Math.PI;
          const r = (1 - u) ** 1.3 * 3.4;
          _m.makeScale(0.03, 0.03, 0.12 + (1 - u) * 0.34).setPosition(x + Math.cos(a) * r, piece.y + 0.35 + Math.sin(k * 5) * 0.2 + (1 - u) * 0.3, piece.z + 0.05 + Math.sin(a) * r);
          wind.current.setMatrixAt(k, _m);
        }
      wind.current.instanceMatrix.needsUpdate = true;
    }
    // ...and the rest snort out a bit of dust every so often.
    if (puff.current) {
      const n = Math.floor(c / 1.7) % piece.xs.length;
      const u = (c / 1.7) % 1;
      const hot = hauntFx.event === "blasted" && now - hauntFx.at < 0.9 && now >= hauntFx.at + 0.2;
      const px = hot ? hauntFx.from[0] : piece.xs[n];
      const v = hot ? (now - hauntFx.at - 0.2) / 0.7 : u * 1.6;
      const show = !showcase && v < 1 && (hot || !(on && n === i));
      for (let k = 0; k < P; k++) {
        const s = show ? (hot ? 0.5 : 0.2) * Math.sin(v * Math.PI) * (0.5 + ((k * 7) % 5) * 0.14) + 0.0001 : 0.0001;
        puff.current.setMatrixAt(k, _m.makeScale(s, s, s).setPosition(px + Math.sin(k * 2.4) * (0.2 + v * 0.5), piece.y + 0.4 + Math.cos(k * 1.7) * 0.25 + v * 0.3, piece.z + v * (hot ? 4 : 1.4) * (0.4 + (k % 4) * 0.2)));
      }
      puff.current.instanceMatrix.needsUpdate = true;
    }
    // Out of the way when you're putting round behind it.
    const b = theBall();
    const g = useGame.getState();
    const behind = b ? b.z < piece.z - 1.4 && b.y < piece.y + 1 : !showcase && !!g.balls[g.current]?.holed;
    if (all.current) all.current.visible = !(behind && camera.position.z > piece.z - 2.2 && now - hauntFx.at > PIPE.suck + PIPE.up + PIPE.blow);
  });
  const between = useMemo(() => {
    const out: { x: number; h: number; r: number }[] = [];
    for (let i = 0; i < piece.xs.length - 1; i++)
      for (let k = 1; k <= 4; k++) out.push({ x: piece.xs[i] + ((piece.xs[i + 1] - piece.xs[i]) * k) / 5, h: 4.6 + Math.abs(k - 2.5) * 0.7 + (i % 3) * 0.4, r: 0.24 });
    return out;
  }, [piece]);
  return (
    <>
      <group ref={all} userData={scenery}>
        <Static>
          {/* The case. */}
          <Beam at={[mid, piece.y + 0.9, zc - 0.55]} size={[17.6, 1.9, 1]} c="#4a3040" />
          <Beam at={[mid, piece.y + 1.95, zc - 0.35]} size={[17.8, 0.2, 1.5]} c="#6f4a50" />
          <Beam at={[mid, piece.y + 5.1, zc - 0.55]} size={[17.8, 0.26, 0.5]} c="#6f4a50" />
          {[-8.7, 8.7].map((o) => (
            <group key={o} position={[mid + o, piece.y, zc - 0.4]}>
              <Beam at={[0, 3.6, 0]} size={[0.6, 7.2, 1.2]} c="#5c3c4a" />
              <Beam at={[0, 7.3, 0]} size={[0.9, 0.3, 1.5]} c={BRASS} />
              <mesh position={[0, 7.9, 0]} material={toon(BRASS)}>
                <coneGeometry args={[0.32, 1, 8]} />
              </mesh>
            </group>
          ))}
          {piece.xs.map((x, i) => {
            const h = 9.4 - Math.abs(i - 2) * 1.1;
            return (
              <group key={x} position={[x, piece.y, zc]}>
                <mesh position={[0, h / 2, 0]} material={toon("#d7c9a4")} castShadow>
                  <cylinderGeometry args={[0.72, 0.72, h, 20]} />
                </mesh>
                <mesh position={[0, h, 0]} material={toon("#2a1f35")}>
                  <cylinderGeometry args={[0.6, 0.6, 0.04, 20]} />
                </mesh>
                {[2.6, h - 0.1].map((y) => (
                  <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
                    <torusGeometry args={[0.73, 0.08, 7, 22]} />
                  </mesh>
                ))}
                {/* The slot it sings through, up high. */}
                <Beam at={[0, 3.3, 0.66]} size={[0.72, 0.5, 0.18]} c="#2a1f35" />
                <Beam at={[0, 3.02, 0.72]} size={[0.8, 0.09, 0.2]} c="#a5946a" />
                {/* The mouth the ball goes in at. */}
                <mesh geometry={lip} position={[0, -0.02, 0.72]} material={toon(BRASS)} castShadow />
                <mesh geometry={throat} position={[0, 0, 0.745]} material={shining("#160f20")} />
              </group>
            );
          })}
          {between.map((p) => (
            <group key={p.x} position={[p.x, piece.y + 2, zc]}>
              <mesh position={[0, p.h / 2, 0]} material={toon("#b9a981")}>
                <cylinderGeometry args={[p.r, p.r, p.h, 12]} />
              </mesh>
              <Beam at={[0, 0.7, 0.2]} size={[0.24, 0.3, 0.1]} c="#2a1f35" />
            </group>
          ))}
        </Static>
        {/* The organist, at a console of his own. */}
        <group position={[28.9, piece.y, piece.z - 1.15]} userData={scenery}>
          <Static>
            <Beam at={[0, 0.62, -0.62]} size={[2.1, 1.2, 0.7]} c="#4a3040" />
            <Beam at={[0, 1.24, -0.42]} size={[1.9, 0.06, 0.44]} c="#f3ead6" />
            <Beam at={[0, 1.6, -0.86]} size={[2.1, 0.9, 0.2]} c="#5c3c4a" />
            <Beam at={[0, 1.6, -0.74]} size={[0.8, 0.5, 0.04]} rot={[-0.15, 0, 0]} c="#f6f1e2" />
          </Static>
          <group rotation={[0, Math.PI, 0]} position={[0, 0, 0.18]}>
            <Phantom playing={() => !showcase && sinceStrike(piece.strike, gameRefs.physTime) < piece.strike.on} />
          </group>
        </group>
      </group>
      <group ref={glow} position={[0, 0, 0]} visible={false}>
        <mesh geometry={throat} position={[0, piece.y, zc + 0.76]} material={shining("#ffcf6a")} />
        <Halo at={[0, piece.y + 0.7, piece.z + 0.2]} size={3.4} colour="#ffc86a" strength={0.7} />
        <LightPool at={[0, piece.y + 0.005, piece.z + 1]} size={[3, 3.4]} colour="#ffc86a" strength={0.6} />
      </group>
      <instancedMesh ref={wind} args={[spark, breath, N]} frustumCulled={false} visible={false} userData={scenery} />
      <instancedMesh ref={puff} args={[undefined, toon("#d9cfe0"), P]} frustumCulled={false} userData={scenery}>
        <sphereGeometry args={[1, 8, 6]} />
      </instancedMesh>
    </>
  );
}
