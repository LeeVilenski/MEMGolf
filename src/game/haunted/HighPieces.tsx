"use client";

// What's up at the top of the house: the bells, the works of the clock, and the
// gargoyle and chimneys on the roof. What they do to a ball is in rules.ts.
import { useContext, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BellPiece, CatcherPiece, GargoylePiece, GearPiece, PendulumPiece, PufferPiece } from "../holes/hauntedTypes";
import type { Vec2 } from "../holes/types";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { useChimes } from "./chimes";
import { bellAt, gearSpeed, pendulumAt, puffing } from "./clock";
import { sinceHaunt } from "./fx";
import { shining } from "./Glow";
import { Beam } from "./House";
import { CRADLE, GARGLE, WHEEL, swingPath } from "./rules";
import { graveyardTexture, tiled } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (t: number, a: number, b: number) => {
  const c = clamp((t - a) / (b - a));
  return c * c * (3 - 2 * c);
};
const BRASS = "#d9a441";
const BRONZE = "#b07f30";
const DIM = "#8a6428";
const IRON = "#4a4660";
const scenery = { noCam: true, noFade: true };
const theBall = () => (gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null);

// ------------------------------------------------------------------ the bells

const bellShape = new THREE.LatheGeometry(([[0.6, 0], [0.66, 0.02], [0.58, 0.16], [0.46, 0.42], [0.4, 0.8], [0.34, 1.02], [0.18, 1.16], [0.02, 1.2]] as Vec2[]).map(([x, y]) => new THREE.Vector2(x, y)), 24);
const ROPE = 5.2;

export function Bell({ piece }: { piece: BellPiece }) {
  const showcase = useContext(ShowcaseContext);
  const swing = useRef<THREE.Group>(null);
  const clapper = useRef<THREE.Group>(null);
  const was = useRef(0);
  const first = piece.cycles === 3;
  useChimes(piece.strike, "🔔 All together now...", showcase || !first);
  useFrame(() => {
    if (!swing.current) return;
    const now = gameRefs.physTime;
    const c = showcase ? { x: 0, v: 0 } : bellAt(piece, now);
    const a = Math.asin(Math.max(-0.95, Math.min(0.95, c.x / ROPE)));
    swing.current.rotation.z = a;
    if (clapper.current) clapper.current.rotation.z = -c.v * 0.05;
    // A stroke at the end of every swing.
    const s = Math.sign(c.v);
    if (!showcase && s !== was.current && was.current) {
      const g = useGame.getState();
      if (!g.flyover && g.phase !== "menu") play("chime", 0.25);
    }
    was.current = s;
  });
  const [x, y, z] = piece.at;
  return (
    <group position={[x, y + 0.08 + ROPE, z]} userData={scenery}>
      {/* The bar it hangs from. */}
      <Static>
        <Beam at={[0, 0.2, 0]} size={[1.6, 0.34, 0.34]} c="#5c4150" />
        {[-0.7, 0.7].map((o) => (
          <Beam key={o} at={[o, 1.4, 0]} size={[0.2, 2.4, 0.2]} c="#5c4150" />
        ))}
      </Static>
      <group ref={swing}>
        <Static>
          <group position={[0, -ROPE, 0]}>
            <mesh geometry={bellShape} material={toon(BRASS)} castShadow />
            {[0.17, 0.62].map((h, i) => (
              <mesh key={h} position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRONZE)}>
                <torusGeometry args={[i ? 0.44 : 0.585, 0.035, 6, 24]} />
              </mesh>
            ))}
            <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={shining("#3a2618")}>
              <circleGeometry args={[0.58, 24]} />
            </mesh>
            <mesh position={[0, 1.3, 0]} rotation={[0, Math.PI / 2, 0]} material={toon(BRONZE)}>
              <torusGeometry args={[0.13, 0.05, 6, 14]} />
            </mesh>
            <mesh position={[0, 1.4 + (ROPE - 1.4) / 2, 0]} material={toon(IRON)}>
              <cylinderGeometry args={[0.05, 0.05, ROPE - 1.4, 6]} />
            </mesh>
          </group>
        </Static>
        <group ref={clapper} position={[0, -ROPE + 0.8, 0]}>
          <mesh position={[0, -0.76, 0]} material={toon(IRON)}>
            <sphereGeometry args={[0.12, 10, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the works

/** A flat wheel with teeth: `r` to the tips' roots, `h` thick, its top at y = 0. */
export function gearGeometry(r: number, h: number, teeth: number, tooth = 0.42, holes = 0) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [k, d] of [[0, 0], [0.18, 1], [0.45, 1], [0.63, 0]] as Vec2[]) {
      const p: Vec2 = [Math.cos(a + k * step) * (r + d * tooth), Math.sin(a + k * step) * (r + d * tooth)];
      if (i || k) s.lineTo(...p);
      else s.moveTo(...p);
    }
  }
  s.closePath();
  for (let i = 0; i < holes; i++) {
    const a0 = (i / holes) * Math.PI * 2 + 0.16;
    const a1 = ((i + 1) / holes) * Math.PI * 2 - 0.16;
    const p = new THREE.Path();
    p.absarc(0, 0, r * 0.78, a0, a1, false);
    p.absarc(0, 0, r * 0.3, a1, a0, true);
    p.closePath();
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(Math.PI / 2);
}

export function Gear({ piece }: { piece: GearPiece }) {
  const showcase = useContext(ShowcaseContext);
  const g = useRef<THREE.Group>(null);
  const first = piece.at[0] < 12;
  useChimes(piece.strike, "🕠 The works stop dead...", showcase || !first);
  const { rim, plate } = useMemo(() => ({ rim: gearGeometry(piece.r, 0.36, Math.round(piece.r * 5.4)), plate: new THREE.CircleGeometry(piece.r - 0.45, 40).rotateX(-Math.PI / 2) }), [piece]);
  useFrame((_, dt) => {
    if (!g.current) return;
    // (It holds still under a ball that's been left lying on it.)
    const b = showcase ? null : theBall();
    const held = b && useGame.getState().phase !== "rolling" && Math.abs(b.y - piece.at[1]) < 0.3 && Math.hypot(b.x - piece.at[0], b.z - piece.at[2]) < piece.r;
    if (!held) g.current.rotation.y -= gearSpeed(piece, gameRefs.physTime) * Math.min(dt, 0.05);
  });
  const mark = piece.r * 0.62;
  return (
    <group position={piece.at} userData={scenery}>
      <group ref={g}>
        <Static>
          <mesh geometry={rim} position={[0, 0.008, 0]} material={toon(BRASS)} receiveShadow castShadow />
          <mesh geometry={plate} position={[0, 0.012, 0]} material={toon("#a87a3a")} receiveShadow />
          {/* Spokes, let in flush, so you can see it going round. */}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <group key={i} rotation={[0, (i * Math.PI) / 3, 0]}>
              <mesh position={[mark * 0.82, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(i % 3 ? "#c4923f" : "#e8c070")} receiveShadow>
                <planeGeometry args={[piece.r * 0.72, 0.5]} />
              </mesh>
              <mesh position={[piece.r - 0.24, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(DIM)}>
                <circleGeometry args={[0.1, 10]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#e8c070")} receiveShadow>
            <circleGeometry args={[0.62, 24]} />
          </mesh>
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(DIM)}>
            <ringGeometry args={[0.3, 0.4, 24]} />
          </mesh>
        </Static>
      </group>
      <Static>
        <mesh position={[0, -4.6, 0]} material={toon(IRON)}>
          <cylinderGeometry args={[0.34, 0.4, 8.6, 12]} />
        </mesh>
        <mesh position={[0, -0.62, 0]} material={toon(DIM)}>
          <cylinderGeometry args={[1.1, 0.7, 0.5, 16]} />
        </mesh>
      </Static>
    </group>
  );
}

const PIVOT = 9.5;
export function Pendulum({ piece }: { piece: PendulumPiece }) {
  const showcase = useContext(ShowcaseContext);
  const bob = useRef<THREE.Group>(null);
  const rod = useRef<THREE.Group>(null);
  const cup = useRef<THREE.Group>(null);
  const over = useRef(0);
  const [a, b] = [piece.a, piece.b];
  const top = useMemo(() => new THREE.Vector3((a[0] + b[0]) / 2, a[1] + PIVOT, (a[2] + b[2]) / 2), [a, b]);
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []);
  useFrame(() => {
    if (!bob.current || !rod.current) return;
    const now = gameRefs.physTime;
    const t = showcase ? 1e6 : sinceHaunt("cradled", now);
    let k = pendulumAt(piece, showcase ? 0 : now);
    // One go each: after that the scoop's tipped over, and carries nothing.
    const g = useGame.getState();
    const strokes = g.balls[g.current]?.strokes ?? 0;
    const shut = !showcase && t > 8 && (strokes > 1 || (strokes === 1 && g.phase !== "rolling" && g.phase !== "holeDone"));
    over.current += ((shut ? 1 : 0) - over.current) * 0.06;
    // With a ball in it, it keeps time with the ball; then falls back in with the clock.
    const T = CRADLE.land + CRADLE.swing;
    let u = Math.acos(1 - 2 * k) / Math.PI;
    if (t < T) u = clamp((t - CRADLE.land) / CRADLE.swing);
    else if (t < T + 1) {
      const v = ramp(t, T + 0.4, T + 1);
      k = 1 + (k - 1) * v;
      u = Math.acos(1 - 2 * k) / Math.PI;
    }
    const p = swingPath(a, b, u);
    bob.current.position.set(...p);
    if (cup.current) cup.current.rotation.x = ramp(t, T - 0.05, T + 0.2) * (1 - ramp(t, T + 0.5, T + 0.9)) * 0.9 + over.current * 2.6;
    dir.set(...p).sub(top);
    const l = dir.length();
    rod.current.quaternion.setFromUnitVectors(down, dir.divideScalar(l));
    rod.current.scale.y = l;
  });
  return (
    <group userData={scenery}>
      <Static>
        <group position={[top.x, top.y, top.z]}>
          <Beam at={[0, 0.15, 0]} size={[5, 0.5, 0.6]} c="#5c4150" />
          <mesh rotation={[0, 0, Math.PI / 2]} material={toon(BRONZE)}>
            <cylinderGeometry args={[0.24, 0.24, 0.8, 14]} />
          </mesh>
        </group>
      </Static>
      <group ref={rod} position={[top.x, top.y, top.z]}>
        <mesh position={[0, -0.5, 0]} material={toon(BRONZE)}>
          <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        </mesh>
      </group>
      <group ref={bob} position={a} rotation={[0, yaw, 0]}>
        {/* The bob, over it like a moon, and a scoop under that. */}
        <Static>
          <mesh position={[0, 1.35, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(BRASS)} castShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.16, 28]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.09, 1.35, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
              <mesh material={toon("#f3e2a8")}>
                <circleGeometry args={[0.5, 24]} />
              </mesh>
              {[-0.17, 0.17].map((x) => (
                <mesh key={x} position={[x, 0.08, 0.01]} material={shining("#4a3218")}>
                  <circleGeometry args={[0.055, 10]} />
                </mesh>
              ))}
              <mesh position={[0, -0.06, 0.01]} rotation={[0, 0, Math.PI + 0.5]} material={shining("#4a3218")}>
                <ringGeometry args={[0.2, 0.24, 18, 1, 0, Math.PI - 1]} />
              </mesh>
            </group>
          ))}
          {[-0.5, 0.5].map((x) => (
            <mesh key={x} position={[x, 0.45, 0]} material={toon(BRONZE)}>
              <cylinderGeometry args={[0.035, 0.035, 1, 6]} />
            </mesh>
          ))}
          <Beam at={[0, 0.94, 0]} size={[1.06, 0.07, 0.07]} c={BRONZE} />
        </Static>
        <group ref={cup}>
          <mesh rotation={[Math.PI, 0, 0]} position={[0, 0.34, 0]} material={toon("#c4923f")} castShadow>
            <sphereGeometry args={[0.56, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.36]} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#7a4a34")}>
            <circleGeometry args={[0.5, 20]} />
          </mesh>
          <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
            <torusGeometry args={[0.52, 0.045, 7, 22]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function Catcher({ piece }: { piece: CatcherPiece }) {
  const showcase = useContext(ShowcaseContext);
  const g = useRef<THREE.Group>(null);
  const hook = useRef<THREE.Group>(null);
  const geometry = useMemo(() => gearGeometry(10.4, 0.7, 44, 0.7, 6), []);
  const hub = useMemo(() => new THREE.RingGeometry(8.2, 10, 56).rotateX(-Math.PI / 2), []);
  const low = piece.below - 2.6;
  useFrame((_, dt) => {
    const t = showcase ? 1e6 : sinceHaunt("caught", gameRefs.physTime);
    const ride = t > WHEEL.fall && t < WHEEL.fall + WHEEL.ride;
    if (g.current) g.current.rotation.y -= dt * (ride ? 1.6 : 0.12);
    if (hook.current) {
      const k = ramp(t, WHEEL.fall + WHEEL.ride, WHEEL.fall + WHEEL.ride + WHEEL.lift) * (1 - ramp(t, WHEEL.fall + WHEEL.ride + WHEEL.lift + 0.2, WHEEL.fall + WHEEL.ride + WHEEL.lift + 1.2));
      hook.current.position.y = low + 0.02 + (piece.to[1] - low) * k;
      hook.current.visible = t < 6;
    }
  });
  return (
    <group userData={scenery}>
      <group ref={g} position={[16.5, low, 18]}>
        <Static>
          <mesh geometry={geometry} material={toon("#7a5a3c")} receiveShadow />
          <mesh geometry={hub} position={[0, 0.01, 0]} material={toon("#94703f")} receiveShadow />
          <mesh position={[0, 0.2, 0]} material={toon(DIM)}>
            <cylinderGeometry args={[1.3, 1.6, 0.8, 18]} />
          </mesh>
        </Static>
      </group>
      <group ref={hook} position={[piece.to[0], low, piece.to[2]]} visible={false}>
        <mesh position={[0, -0.04, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.34, 0.26, 0.07, 16]} />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the roof

export function Gargoyle({ piece }: { piece: GargoylePiece }) {
  const showcase = useContext(ShowcaseContext);
  const all = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const cheeks = useRef<(THREE.Mesh | null)[]>([]);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    for (const [x, y] of [[0.3, 0.75], [1.05, 1.05], [0.98, 0.5], [0.74, 0.42], [0.7, 0.05], [0.44, 0.08], [0.34, -0.22]]) s.lineTo(x, y);
    return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
  }, []);
  const stone = toonMap(tiled(graveyardTexture(), 0.6, 0.6));
  const pale = toon("#a39ab8");
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const now = gameRefs.physTime;
    const t = showcase ? 1e6 : Math.min(sinceHaunt("gargled", now), sinceHaunt("choked", now));
    const choked = sinceHaunt("choked", now) < 4;
    const b = showcase ? null : theBall();
    const full = ramp(t, 0.05, 0.4) * (1 - ramp(t, GARGLE.gulp - 0.08, GARGLE.gulp + 0.05));
    const spit = ramp(t, GARGLE.gulp - 0.08, GARGLE.gulp + 0.04) * (1 - ramp(t, GARGLE.gulp + 0.3, GARGLE.gulp + 0.7));
    // He opens up when he hears it coming down the gutter.
    const near = b && t > 5 && b.x > 28 ? 1 - clamp((b.z - piece.at[2] - 1.5) / 9) : 0;
    if (jaw.current) jaw.current.rotation.x = Math.max(near * 0.6, spit * 0.8, 0.08) + full * Math.sin(c * 30) * 0.06;
    cheeks.current.forEach((m) => m?.scale.setScalar(1 + full * 0.9));
    wings.current.forEach((w, i) => {
      if (w) w.rotation.y = (i ? 1 : -1) * (0.45 + Math.sin(c * 1.2) * 0.05 + spit * 0.7);
    });
    if (all.current) {
      // Facing up the gutter; round to the green to spit.
      const turn = ramp(t, 0.45, GARGLE.gulp - 0.1) * (1 - ramp(t, GARGLE.gulp + 1.4, GARGLE.gulp + 2.2));
      all.current.rotation.y = 0.55 - turn * (choked ? -1.6 : 2.25);
    }
  });
  const [x, y, z] = piece.at;
  return (
    <group position={[x, y, z]} userData={scenery}>
      <Static>
        <mesh position={[0, -1.4, -0.1]} material={stone} castShadow>
          <cylinderGeometry args={[0.62, 0.42, 2.6, 8]} />
        </mesh>
        <mesh position={[0, -0.1, -0.1]} material={pale}>
          <cylinderGeometry args={[0.8, 0.72, 0.24, 8]} />
        </mesh>
      </Static>
      <group ref={all}>
        <Static>
          <mesh position={[0, 0.4, -0.36]} scale={[1, 1.15, 0.95]} material={stone} castShadow>
            <sphereGeometry args={[0.46, 14, 10]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.36, 0.16, 0.1]} material={pale} castShadow>
                <sphereGeometry args={[0.2, 10, 8]} />
              </mesh>
              {[-0.09, 0, 0.09].map((o) => (
                <mesh key={o} position={[s * 0.36 + o, 0.05, 0.28]} rotation={[1.3, 0, 0]} material={toon("#5c5470")}>
                  <coneGeometry args={[0.045, 0.18, 6]} />
                </mesh>
              ))}
            </group>
          ))}
        </Static>
        <group position={[0, 0.88, 0.02]}>
          <Static>
            <mesh position={[0, 0.08, 0]} scale={[1, 0.85, 1.05]} material={stone} castShadow>
              <sphereGeometry args={[0.42, 16, 12]} />
            </mesh>
            <Beam at={[0, -0.04, 0.32]} size={[0.5, 0.16, 0.34]} c="#a39ab8" />
            <Beam at={[0, 0.27, 0.34]} size={[0.6, 0.1, 0.14]} c="#8a809e" />
            {[-1, 1].map((s) => (
              <group key={s}>
                <mesh position={[s * 0.27, 0.5, -0.05]} rotation={[-0.3, 0, -s * 0.5]} material={toon("#5c5470")} castShadow>
                  <coneGeometry args={[0.1, 0.5, 8]} />
                </mesh>
                <mesh position={[s * 0.48, 0.14, -0.06]} rotation={[0, 0, -s * 1.1]} material={pale}>
                  <coneGeometry args={[0.13, 0.42, 6]} />
                </mesh>
                <mesh position={[s * 0.16, 0.15, 0.39]} material={shining("#ffcf6a")}>
                  <sphereGeometry args={[0.075, 10, 8]} />
                </mesh>
                <mesh position={[s * 0.15, 0.145, 0.455]} material={shining("#241a30")}>
                  <sphereGeometry args={[0.03, 8, 6]} />
                </mesh>
                <mesh position={[s * 0.17, -0.13, 0.46]} rotation={[Math.PI, 0, 0]} material={toon("#f3ead6")}>
                  <coneGeometry args={[0.035, 0.13, 6]} />
                </mesh>
              </group>
            ))}
          </Static>
          {[-1, 1].map((s, i) => (
            <mesh key={s} ref={(m) => void (cheeks.current[i] = m)} position={[s * 0.25, -0.1, 0.24]} material={pale}>
              <sphereGeometry args={[0.14, 10, 8]} />
            </mesh>
          ))}
          <group ref={jaw} position={[0, -0.18, 0.1]}>
            <Beam at={[0, -0.04, 0.22]} size={[0.44, 0.12, 0.42]} c="#8a809e" />
          </group>
        </group>
        {[-1, 1].map((s, i) => (
          <group key={s} ref={(g) => void (wings.current[i] = g)} position={[s * 0.24, 0.62, -0.5]}>
            <mesh geometry={wing} scale={[s, 1, 1]} material={toon("#7a7092")} castShadow />
          </group>
        ))}
      </group>
    </group>
  );
}

const cloud = new THREE.SphereGeometry(1, 9, 7);
const _m = new THREE.Matrix4();
export function Puffer({ piece }: { piece: PufferPiece }) {
  const showcase = useContext(ShowcaseContext);
  const puffs = useRef<THREE.InstancedMesh>(null);
  const face = useRef<THREE.Group>(null);
  const was = useRef(false);
  const N = 14;
  const [x, y, z] = piece.at;
  useFrame(({ clock }) => {
    const now = gameRefs.physTime;
    const u = ((((now / piece.period + (piece.phase ?? 0)) % 1) + 1) % 1) * piece.period;
    const on = !showcase && puffing(piece, now);
    if (puffs.current) {
      for (let k = 0; k < N; k++) {
        const s = u - (k / N) * (piece.on - 0.2);
        const v = s / 1.1;
        const live = !showcase && v > 0 && v < 1;
        const r = live ? (0.16 + v * 0.5) * Math.min(1, (1 - v) * 3) : 0.0001;
        puffs.current.setMatrixAt(k, _m.makeScale(r, r, r).setPosition(x + Math.sin(k * 2.4) * v * 0.8, y + 0.75 + Math.cos(k * 1.9) * 0.18 + v * 0.35, z + 0.75 + v * (piece.reach + 0.4)));
      }
      puffs.current.instanceMatrix.needsUpdate = true;
    }
    // It draws itself up first.
    if (face.current) {
      const left = piece.period - u;
      const k = on ? 1.12 : left < 0.7 ? 1 - 0.14 * (1 - left / 0.7) : 1;
      face.current.scale.set(1 / Math.sqrt(k), k + Math.sin(clock.elapsedTime * 30) * (on ? 0.015 : 0), 1 / Math.sqrt(k));
    }
    if (on && !was.current) {
      const b = theBall();
      const g = useGame.getState();
      if (b && !g.flyover && g.phase !== "menu" && Math.hypot(b.x - x, b.z - z) < 7) play("whoosh", 0.4);
    }
    was.current = on;
  });
  const brick = toonMap(tiled(graveyardTexture(), 1, 1.4));
  return (
    <group userData={scenery}>
      <group ref={face} position={[x, y - 1.4, z]}>
        <Static>
          <mesh position={[0, 1.7, 0]} material={brick} castShadow>
            <boxGeometry args={[1.7, 4.6, 1.3]} />
          </mesh>
          <Beam at={[0, 4.05, 0]} size={[2, 0.3, 1.6]} c="#7a6a8c" />
          {[-0.45, 0.45].map((o) => (
            <mesh key={o} position={[o, 4.55, 0]} material={toon("#b0604a")} castShadow>
              <cylinderGeometry args={[0.24, 0.3, 0.8, 10]} />
            </mesh>
          ))}
          {/* A sooty round mouth, and two eyes over it that don't like you. */}
          <mesh position={[0, 2.1, 0.66]} material={shining("#1b1426")}>
            <circleGeometry args={[0.4, 20]} />
          </mesh>
          <mesh position={[0, 2.1, 0.67]} material={toon("#7a6a8c")}>
            <torusGeometry args={[0.42, 0.09, 7, 20]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.36, 2.95, 0.67]}>
              <mesh material={shining("#ffcf6a")}>
                <circleGeometry args={[0.15, 14]} />
              </mesh>
              <mesh position={[-s * 0.03, -0.03, 0.01]} material={shining("#241a30")}>
                <circleGeometry args={[0.06, 10]} />
              </mesh>
              <Beam at={[0, 0.17, 0.03]} size={[0.44, 0.12, 0.1]} rot={[0, 0, s * 0.35]} c="#5c5070" />
            </group>
          ))}
        </Static>
      </group>
      <instancedMesh ref={puffs} args={[cloud, toon("#cfc3da"), N]} frustumCulled={false} />
    </group>
  );
}
