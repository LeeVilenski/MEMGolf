"use client";

// What's lying about on a hole besides the crates: things to find (finds.ts)
// and knick-knacks to knock into (knacks.ts). None of it is solid. Who's rolled
// into what is worked out from where the balls are, as they're drawn, so a ball
// can't be put off by any of it (and it works for somebody watching online).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { counted, noteFind, noteKnack, noteUncounted } from "./badges";
import { burst } from "./bursts";
import { FIND_NAME, isFound, keepFind, loadFinds } from "./finds";
import type { CourseId } from "./holes/courses";
import type { Vec3 } from "./holes/types";
import { KNACKS, knackAt, type KnackId } from "./knacks";
import { toon, toonGradient } from "./materials";
import { gameRefs } from "./refs";
import { play } from "./sfx";
import { spotsFor } from "./spots";
import { useGame } from "./store";
import { Static } from "./Static";
import { canvasTexture } from "./textures";
import { forgetStrikes } from "./strikes";

/** Did a ball pass this close to `at` since the last frame? (A fast one covers a good way between two.) */
function useNear(hit: (i: number, player: number, speed: number, dir: THREE.Vector3) => void, spots: Vec3[], reach: number) {
  const last = useRef(new Map<number, THREE.Vector3>());
  const now = useMemo(() => new THREE.Vector3(), []);
  const leg = useMemo(() => new THREE.Vector3(), []);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = useGame.getState();
    if (g.phase === "menu" || g.replaying) return;
    for (const [player, rt] of gameRefs.balls) {
      const b = rt.body;
      const was = last.current.get(player);
      if (!b?.isEnabled() || g.balls[player]?.holed) {
        last.current.delete(player);
        continue;
      }
      now.copy(b.translation());
      if (!was) {
        last.current.set(player, now.clone());
        continue;
      }
      leg.copy(now).sub(was);
      const far = leg.length();
      // (Moved like that, it's been put somewhere.)
      if (far > 0.002 && far < 4 && !rt.haunt && !rt.cannon)
        spots.forEach((s, i) => {
          at.fromArray(s);
          at.y += rt.radius;
          const u = Math.max(0, Math.min(1, at.clone().sub(was).dot(leg) / (far * far)));
          const dy = Math.abs(was.y + leg.y * u - at.y);
          if (dy < 0.3 && Math.hypot(was.x + leg.x * u - at.x, was.z + leg.z * u - at.z) < reach + rt.radius) {
            const v = b.linvel();
            hit(i, player, Math.hypot(v.x, v.z), leg.clone().normalize());
          }
        });
      was.copy(now);
    }
  });
}

// ---------------------------------------------------------------- to find

/** The picture on it: drawn once per course. */
function findTexture(course: CourseId) {
  return canvasTexture(`find-${course}`, 128, 128, (ctx) => {
    const disc = (fill: string, rim: string) => {
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(64, 64, 52, 0, 7);
      ctx.fill();
    };
    const card = (fill: string, rim: string) => {
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = fill;
      ctx.fillRect(9, 9, 110, 110);
    };
    const star = (x: number, y: number, r: number, points: number, fill: string, inner = 0.45) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * r * (i % 2 ? inner : 1), y + Math.sin(a) * r * (i % 2 ? inner : 1));
      }
      ctx.fill();
    };
    const say = (text: string, y: number, size: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.font = `900 ${size}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText(text, 64, y);
    };
    if (course === "wild-west") {
      disc("#ffd75e", "#b57d12");
      star(64, 66, 46, 5, "#b57d12");
      star(64, 66, 34, 5, "#fff0b0");
    } else if (course === "pub") {
      disc("#fff6df", "#7a2222");
      say("PHEASANT", 48, 17, "#7a2222");
      ctx.fillStyle = "#e7a52c";
      ctx.fillRect(46, 58, 32, 40);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(43, 53, 38, 12);
    } else if (course === "haunted") {
      card("#2a1746", "#d9b45a");
      ctx.fillStyle = "#f4e6a8";
      ctx.beginPath();
      ctx.arc(64, 62, 30, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#2a1746";
      ctx.beginPath();
      ctx.arc(76, 54, 27, 0, 7);
      ctx.fill();
      for (const [x, y] of [[26, 28], [100, 34], [30, 98], [98, 100]]) star(x, y, 9, 4, "#d9b45a", 0.3);
    } else if (course === "island") {
      disc("#ffcf4a", "#a8690f");
      ctx.strokeStyle = "#a8690f";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(38, 42);
      ctx.lineTo(90, 90);
      ctx.moveTo(90, 42);
      ctx.lineTo(38, 90);
      ctx.stroke();
    } else if (course === "theatre") {
      card("#f7ddb0", "#a31f34");
      say("ADMIT", 54, 28, "#a31f34");
      say("ONE", 90, 34, "#a31f34");
    } else if (course === "space") {
      disc("#1d2a66", "#ff8a3d");
      star(40, 44, 9, 4, "#ffffff", 0.3);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(70, 22);
      ctx.quadraticCurveTo(92, 56, 84, 92);
      ctx.lineTo(56, 92);
      ctx.quadraticCurveTo(48, 56, 70, 22);
      ctx.fill();
      ctx.fillStyle = "#4dc3ff";
      ctx.beginPath();
      ctx.arc(70, 58, 8, 0, 7);
      ctx.fill();
    } else {
      card("#ffe9d2", "#1f7f86");
      say("GRAND", 50, 24, "#1f7f86");
      say("BOGEY", 76, 24, "#e2674a");
      star(64, 98, 12, 5, "#e2674a");
    }
  });
}

const ROUND: Partial<Record<CourseId, boolean>> = { "wild-west": true, pub: true, island: true, space: true };

function Finds({ spots }: { spots: Vec3[] }) {
  const hole = useGame((s) => s.hole);
  const [gone, setGone] = useState<number[]>([]);
  // Found on some other day: still there, but only as a pale outline of itself.
  const had = useMemo(() => {
    const all = loadFinds();
    return spots.map((_, i) => isFound(all, hole, i));
  }, [hole, spots]);
  const turning = useRef<(THREE.Group | null)[]>([]);
  const mats = useMemo(() => {
    const face = new THREE.MeshToonMaterial({ map: findTexture(hole.course), gradientMap: toonGradient(), emissive: "#ffffff", emissiveMap: findTexture(hole.course), emissiveIntensity: 0.28 });
    const rim = toon(hole.course === "island" || hole.course === "wild-west" ? "#d79a22" : "#f4ead2");
    const faint = new THREE.MeshBasicMaterial({ map: face.map, transparent: true, opacity: 0.32, depthWrite: false });
    return { face, rim, faint };
  }, [hole.course]);
  useEffect(() => () => (mats.face.dispose(), mats.faint.dispose()), [mats]);
  useFrame(({ clock }) => {
    turning.current.forEach((o, i) => {
      if (!o) return;
      o.rotation.y = clock.elapsedTime * 1.7 + i * 2;
      o.position.y = 0.17 + Math.sin(clock.elapsedTime * 2.2 + i * 2) * 0.025;
    });
  });
  useNear(
    (i, player) => {
      const g = useGame.getState();
      if (gone.includes(i) || had[i]) return;
      const who = counted(g);
      if (who < 0) noteUncounted(g, player);
      if (who !== player) return;
      setGone((l) => (l.includes(i) ? l : [...l, i]));
      const n = keepFind(hole, i);
      const [x, y, z] = spots[i];
      play("coin");
      burst("gold", { x, y: y + 0.15, z }, 22, 0.7);
      g.showToast(`${FIND_NAME[hole.course].one}! ${n} of ${spots.length} found here`, "event");
      noteFind(hole.course);
    },
    spots,
    0.17,
  );
  return (
    <>
      {spots.map((at, i) =>
        gone.includes(i) ? null : (
          <group key={i} position={at}>
            <group ref={(o) => void (turning.current[i] = o)}>
              <mesh rotation={ROUND[hole.course] ? [Math.PI / 2, Math.PI / 2, 0] : [0, 0, 0]} material={had[i] ? mats.faint : ROUND[hole.course] ? [mats.rim, mats.face, mats.face] : mats.face} castShadow={!had[i]}>
                {ROUND[hole.course] ? <cylinderGeometry args={[0.12, 0.12, 0.022, 22]} /> : <boxGeometry args={[0.18, 0.23, 0.012]} />}
              </mesh>
            </group>
          </group>
        ),
      )}
    </>
  );
}

// ---------------------------------------------------------------- to knock into

const P = ({ at = [0, 0, 0], c, children, rot, s }: { at?: Vec3; c: string; children: ReactNode; rot?: Vec3; s?: Vec3 }) => (
  <mesh position={at} rotation={rot} scale={s} material={toon(c)} castShadow>
    {children}
  </mesh>
);
const Eyes = ({ y, z, gap = 0.028, r = 0.017 }: { y: number; z: number; gap?: number; r?: number }) => (
  <>
    {[-1, 1].map((k) => (
      <group key={k} position={[k * gap, y, z]}>
        <P c="#ffffff">
          <sphereGeometry args={[r, 10, 8]} />
        </P>
        <P c="#1c1a22" at={[0, 0, r * 0.7]}>
          <sphereGeometry args={[r * 0.55, 8, 6]} />
        </P>
      </group>
    ))}
  </>
);

/** Each about as tall as a couple of balls. */
const LOOKS: Record<KnackId, () => ReactNode> = {
  bottle: () => (
    <>
      <P c="#3f8a4c" at={[0, 0.085, 0]}><cylinderGeometry args={[0.052, 0.055, 0.17, 14]} /></P>
      <P c="#f3e2b4" at={[0, 0.085, 0]}><cylinderGeometry args={[0.0565, 0.057, 0.07, 14]} /></P>
      <P c="#3f8a4c" at={[0, 0.2, 0]}><cylinderGeometry args={[0.018, 0.05, 0.07, 14]} /></P>
      <P c="#3f8a4c" at={[0, 0.26, 0]}><cylinderGeometry args={[0.018, 0.018, 0.07, 10]} /></P>
      <P c="#b98a52" at={[0, 0.3, 0]}><cylinderGeometry args={[0.014, 0.014, 0.03, 8]} /></P>
    </>
  ),
  can: () => (
    <>
      <P c="#c3c9cf" at={[0, 0.075, 0]}><cylinderGeometry args={[0.055, 0.055, 0.15, 16]} /></P>
      <P c="#c23b2c" at={[0, 0.075, 0]}><cylinderGeometry args={[0.057, 0.057, 0.09, 16]} /></P>
      <P c="#f7e3b8" at={[0, 0.075, 0.045]}><sphereGeometry args={[0.02, 10, 6]} /></P>
      <P c="#9aa1a8" at={[0.03, 0.165, 0]} rot={[0, 0, 0.9]}><cylinderGeometry args={[0.05, 0.05, 0.006, 14]} /></P>
    </>
  ),
  tumbler: () => (
    <>
      <P c="#cfeef5" at={[0, 0.07, 0]}><cylinderGeometry args={[0.052, 0.042, 0.14, 14, 1, true]} /></P>
      <P c="#d98a2b" at={[0, 0.045, 0]}><cylinderGeometry args={[0.045, 0.04, 0.08, 14]} /></P>
      <P c="#ffffff" at={[0.012, 0.09, 0.01]} rot={[0.4, 0.3, 0.5]}><boxGeometry args={[0.035, 0.035, 0.035]} /></P>
    </>
  ),
  dogtoy: () => (
    <>
      <P c="#e8547a" at={[0, 0.035, 0]} rot={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.14, 10]} /></P>
      {[-1, 1].flatMap((k) => [-1, 1].map((j) => <P key={`${k}${j}`} c="#e8547a" at={[k * 0.075, 0.038, j * 0.024]}><sphereGeometry args={[0.036, 12, 8]} /></P>))}
    </>
  ),
  pumpkin: () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => <P key={i} c={i % 2 ? "#e87a1e" : "#f08c2c"} at={[Math.cos(i * 1.257) * 0.035, 0.075, Math.sin(i * 1.257) * 0.035]} s={[1, 1.15, 1]}><sphereGeometry args={[0.065, 12, 10]} /></P>)}
      <P c="#4d7a35" at={[0.008, 0.165, 0]} rot={[0, 0, -0.3]}><cylinderGeometry args={[0.01, 0.017, 0.05, 7]} /></P>
      {[-1, 1].map((k) => <P key={k} c="#ffe27a" at={[k * 0.035, 0.095, 0.092]} rot={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.018, 0.02, 3]} /></P>)}
      <P c="#ffe27a" at={[0, 0.055, 0.094]}><boxGeometry args={[0.07, 0.014, 0.02]} /></P>
    </>
  ),
  bat: () => (
    <>
      <P c="#4a3a63" at={[0, 0.07, 0]} s={[1, 1.15, 0.9]}><sphereGeometry args={[0.055, 12, 10]} /></P>
      {[-1, 1].map((k) => <P key={k} c="#4a3a63" at={[k * 0.028, 0.14, 0]}><coneGeometry args={[0.016, 0.045, 5]} /></P>)}
      {[-1, 1].map((k) => <P key={`w${k}`} c="#6d568f" at={[k * 0.095, 0.075, -0.01]} rot={[0, k * -0.35, k * 0.3]} s={[1, 0.6, 0.12]}><sphereGeometry args={[0.07, 7, 5]} /></P>)}
      <Eyes y={0.088} z={0.042} gap={0.02} r={0.013} />
    </>
  ),
  crab: () => (
    <>
      <P c="#e5482f" at={[0, 0.055, 0]} s={[1.3, 0.65, 1]}><sphereGeometry args={[0.062, 14, 10]} /></P>
      {[-1, 1].flatMap((k) => [0, 1, 2].map((i) => <P key={`${k}${i}`} c="#c93a24" at={[k * 0.088, 0.03, -0.035 + i * 0.035]} rot={[0, 0, k * 0.9]}><cylinderGeometry args={[0.007, 0.005, 0.07, 5]} /></P>))}
      {[-1, 1].map((k) => <P key={k} c="#f2634a" at={[k * 0.085, 0.085, 0.055]} s={[1, 0.8, 1.2]}><sphereGeometry args={[0.027, 10, 8]} /></P>)}
      <Eyes y={0.115} z={0.025} gap={0.024} r={0.016} />
    </>
  ),
  coconut: () => (
    <>
      <P c="#7a5232" at={[0, 0.07, 0]}><sphereGeometry args={[0.072, 14, 10]} /></P>
      {[0, 1, 2].map((i) => <P key={i} c="#3a2415" at={[Math.cos(i * 2.1) * 0.02, 0.1 + Math.sin(i * 2.1) * 0.014, 0.062]}><sphereGeometry args={[0.011, 8, 6]} /></P>)}
    </>
  ),
  flute: () => (
    <>
      <P c="#e8f5f7" at={[0, 0.005, 0]}><cylinderGeometry args={[0.036, 0.038, 0.01, 16]} /></P>
      <P c="#e8f5f7" at={[0, 0.06, 0]}><cylinderGeometry args={[0.007, 0.007, 0.11, 8]} /></P>
      <P c="#ffe08a" at={[0, 0.17, 0]}><cylinderGeometry args={[0.032, 0.014, 0.12, 14]} /></P>
      <P c="#fff8e0" at={[0, 0.232, 0]}><cylinderGeometry args={[0.032, 0.032, 0.012, 14]} /></P>
    </>
  ),
  tambourine: () => (
    <>
      <P c="#c23b2c" at={[0, 0.03, 0]}><cylinderGeometry args={[0.09, 0.09, 0.045, 22, 1, true]} /></P>
      <P c="#f6ead0" at={[0, 0.053, 0]}><cylinderGeometry args={[0.086, 0.086, 0.006, 22]} /></P>
      {[0, 1, 2, 3, 4, 5].map((i) => <P key={i} c="#ffd24a" at={[Math.cos(i * 1.047) * 0.093, 0.03, Math.sin(i * 1.047) * 0.093]}><cylinderGeometry args={[0.018, 0.018, 0.012, 10]} /></P>)}
    </>
  ),
  slimeling: () => (
    <>
      <P c="#6fe05a" at={[0, 0.05, 0]} s={[1, 0.9, 1]}><sphereGeometry args={[0.07, 14, 10]} /></P>
      <P c="#4fc23f" at={[0, 0.012, 0]} s={[1, 0.22, 1]}><sphereGeometry args={[0.09, 14, 8]} /></P>
      <P c="#4fc23f" at={[0, 0.13, 0]}><cylinderGeometry args={[0.004, 0.006, 0.05, 6]} /></P>
      <P c="#ff8ad6" at={[0, 0.16, 0]}><sphereGeometry args={[0.014, 8, 6]} /></P>
      <Eyes y={0.07} z={0.055} gap={0.026} />
    </>
  ),
  robot: () => (
    <>
      <P c="#e9edf5" at={[0, 0.055, 0]}><boxGeometry args={[0.1, 0.075, 0.085]} /></P>
      <P c="#ff8a3d" at={[0, 0.095, 0]}><boxGeometry args={[0.104, 0.012, 0.089]} /></P>
      <P c="#c3ccdf" at={[0, 0.13, 0]}><boxGeometry args={[0.075, 0.055, 0.065]} /></P>
      {[-1, 1].map((k) => <P key={k} c="#2b3350" at={[k * 0.055, 0.022, 0]} rot={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.018, 12]} /></P>)}
      <P c="#4dc3ff" at={[0, 0.132, 0.034]}><boxGeometry args={[0.055, 0.02, 0.006]} /></P>
      <P c="#c3ccdf" at={[0, 0.175, 0]}><cylinderGeometry args={[0.003, 0.003, 0.04, 5]} /></P>
      <P c="#ff4d4d" at={[0, 0.2, 0]}><sphereGeometry args={[0.01, 8, 6]} /></P>
    </>
  ),
  duck: () => (
    <>
      <P c="#ffd42e" at={[0, 0.05, 0]} s={[1, 0.78, 1.25]}><sphereGeometry args={[0.062, 14, 10]} /></P>
      <P c="#ffd42e" at={[0, 0.125, 0.035]}><sphereGeometry args={[0.044, 14, 10]} /></P>
      <P c="#ff8a1f" at={[0, 0.118, 0.085]} s={[1.3, 0.5, 1]}><sphereGeometry args={[0.018, 10, 8]} /></P>
      <P c="#ffd42e" at={[0, 0.075, -0.075]} rot={[-0.8, 0, 0]}><coneGeometry args={[0.028, 0.05, 8]} /></P>
      {[-1, 1].map((k) => <P key={k} c="#1c1a22" at={[k * 0.024, 0.138, 0.07]}><sphereGeometry args={[0.008, 8, 6]} /></P>)}
    </>
  ),
  deskbell: () => (
    <>
      <P c="#5a3320" at={[0, 0.01, 0]}><cylinderGeometry args={[0.082, 0.088, 0.02, 20]} /></P>
      <P c="#ffcf4a" at={[0, 0.022, 0]}><sphereGeometry args={[0.072, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></P>
      <P c="#fff2b8" at={[0, 0.102, 0]}><cylinderGeometry args={[0.014, 0.01, 0.024, 10]} /></P>
    </>
  ),
};

const GONE_FOR = 9;

function Knick({ id, at, hits }: { id: KnackId; at: Vec3; hits: React.RefObject<Hit[]> }) {
  const g = useRef<THREE.Group>(null);
  const { act } = KNACKS[id];
  const face = useMemo(() => at[0] * 1.7 + at[2] * 2.3, [at]);
  useFrame(({ clock }, dt) => {
    const o = g.current;
    if (!o) return;
    const h = hits.current.find((x) => x.at === at);
    const t = h ? (h.t += Math.min(dt, 0.1)) : GONE_FOR;
    const back = act === "hop" ? 0.7 : GONE_FOR;
    o.visible = true;
    o.position.set(0, 0, 0);
    o.rotation.set(0, face, 0);
    o.scale.setScalar(1);
    if (!h || t >= back) {
      // The live ones can't keep still.
      if (id === "slimeling") o.scale.y = 1 + Math.sin(clock.elapsedTime * 3 + face) * 0.08;
      if (id === "crab" || id === "bat" || id === "robot") o.rotation.y = face + Math.sin(clock.elapsedTime * 1.3 + face) * 0.3;
      if (h && t < back + 0.3) o.scale.setScalar((t - back) / 0.3);
      return;
    }
    const { dir, force } = h;
    if (act === "smash") o.visible = false;
    else if (act === "hop") {
      const u = t / 0.7;
      o.position.y = Math.sin(u * Math.PI) * (0.1 + force * 0.3);
      o.rotation.y = face + u * Math.PI * 2;
      o.scale.y = 1 + Math.sin(u * Math.PI * 3) * 0.2 * (1 - u);
    } else if (act === "roll") {
      // Knocked over, off in a hop or two, and gone.
      const u = Math.min(1, t / 1.3);
      const far = (0.3 + force * 1.1) * (1 - (1 - u) ** 2);
      o.position.set(dir.x * far, Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.35 * force * (1 - u) + 0.03 * Math.min(1, u * 6), dir.z * far);
      o.rotation.set(dir.z * u * 14, face, -dir.x * u * 14);
      o.scale.setScalar(Math.max(0, Math.min(1, (2.2 - t) / 0.5)));
    } else {
      // Off as fast as it can go: sideways (up, for a bat).
      const far = t * t * 1.1 + t * 0.5;
      const side = Math.sin(t * 22) * 0.02;
      o.position.set(-dir.z * far + side, id === "bat" ? far * 0.9 + Math.sin(t * 30) * 0.03 : Math.abs(Math.sin(t * 18)) * 0.02, dir.x * far + side);
      o.rotation.y = Math.atan2(-dir.z, dir.x) + (id === "crab" ? Math.PI / 2 : 0);
      o.rotation.z = id === "bat" ? Math.sin(t * 34) * 0.5 : 0;
      o.scale.setScalar(Math.max(0, Math.min(1, (1.6 - t) / 0.4)));
    }
    if (o.scale.x <= 0) o.visible = false;
  });
  const Look = LOOKS[id];
  return (
    <group position={at}>
      <group ref={g}>
        <Static oneShadow>
          <Look />
        </Static>
      </group>
    </group>
  );
}

interface Hit {
  at: Vec3;
  t: number;
  dir: THREE.Vector3;
  force: number;
}

function Knacks({ spots }: { spots: Vec3[] }) {
  const hole = useGame((s) => s.hole);
  const hits = useRef<Hit[]>([]);
  useNear(
    (i, player, speed, dir) => {
      const id = knackAt(hole, i);
      const k = KNACKS[id];
      const h = hits.current.find((x) => x.at === spots[i]);
      if (h && h.t < (k.act === "hop" ? 0.5 : GONE_FOR + 0.3)) return;
      const force = Math.min(1, 0.25 + speed / 9);
      if (h) Object.assign(h, { t: 0, dir, force });
      else hits.current.push({ at: spots[i], t: 0, dir, force });
      const [x, y, z] = spots[i];
      play(k.sound, 0.4 + force * 0.6, k.note);
      if (id === "pumpkin") play("soft", 0.8);
      burst(k.stuff, { x, y: y + 0.09, z }, k.act === "smash" ? 22 : 8, force, { x: dir.x * 0.6, y: 0.8, z: dir.z * 0.6 });
      const g = useGame.getState();
      const who = counted(g);
      if (who === player) noteKnack(id);
      else if (who < 0) noteUncounted(g, player);
    },
    spots,
    0.07,
  );
  return (
    <>
      {spots.map((at, i) => (
        <Knick key={i} id={knackAt(hole, i)} at={at} hits={hits} />
      ))}
    </>
  );
}

export default function Extras() {
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const { finds, knacks } = useMemo(() => spotsFor(hole), [hole]);
  useEffect(() => forgetStrikes, [resetId]);
  return (
    <group key={`${hole.id}-${resetId}`} userData={{ noCam: true, noFade: true }}>
      <Finds spots={finds} />
      <Knacks spots={knacks} />
    </group>
  );
}
