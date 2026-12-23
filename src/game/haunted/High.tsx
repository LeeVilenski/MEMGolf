"use client";

// The top of the house: the belfry, the works of the clock, and the roof at
// daybreak with the grounds laid out below it. (See plan.ts.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { BellPiece, GearPiece } from "../holes/hauntedTypes";
import { FLOOR_Y as Y, GATE, GROUNDS, GROUNDS_FROM_ROOF, HIGH, TOWER, WORKS } from "../holes/haunted/plan";
import { GEARS, RIDGE } from "../holes/haunted/high";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static, StillLife } from "../Static";
import { useGame } from "../store";
import { Ferryman } from "./BelowPieces";
import { gearSpeed, sinceStrike, untilStrike } from "./clock";
import { Churchyard, Clouds, DRIVE, DeadTree, Gates, Gravel, LampPost, ROAD, Sky, Woods } from "./Estate";
import { dawn } from "./fx";
import { Flames, Halo, LightPool, shining } from "./Glow";
import { Phantom } from "./HiddenPieces";
import { gearGeometry } from "./HighPieces";
import { Beam, skin } from "./House";
import { Railings } from "./IronGate";
import { hauntLook } from "./look";
import { BRASS, DARK, Side } from "./RoomParts";
import { Skeleton } from "./Skeleton";
import { clockFaceTexture, graveyardTexture, moonWindowTexture, slateTexture, tiled } from "./textures";

const still = { noCam: true, noFade: true };
const tinted = (tex: THREE.Texture, u: number, v: number, c: string) => {
  const m = skin(tiled(tex, u, v)).clone() as THREE.MeshToonMaterial;
  m.color.set(c);
  return m;
};

type Box = { x1: number; z1: number; x2: number; z2: number };
/** The four walls of a tower, all the way down into the dark. */
function Shaft({ of: r, h, paper, n, e, s, w }: { of: Box; h: number; paper: THREE.Material; n?: React.ReactNode; e?: React.ReactNode; s?: React.ReactNode; w?: React.ReactNode }) {
  return (
    <>
      <Side a={[r.x1, r.z1]} b={[r.x2, r.z1]} h={h} paper={paper} dado={0}>{n}</Side>
      <Side a={[r.x2, r.z1]} b={[r.x2, r.z2]} h={h} paper={paper} dado={0}>{e}</Side>
      <Side a={[r.x2, r.z2]} b={[r.x1, r.z2]} h={h} paper={paper} dado={0}>{s}</Side>
      <Side a={[r.x1, r.z2]} b={[r.x1, r.z1]} h={h} paper={paper} dado={0}>{w}</Side>
    </>
  );
}

// ------------------------------------------------------------------ the belfry

const B = HIGH.belfry;

/** A great open arch with louvres across it, and the moon behind. */
function Louvre({ x, y, w = 4.4, h = 6.6 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.05]} material={shining(moonWindowTexture())}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Beam at={[s * (w / 2 + 0.2), 0, 0.12]} size={[0.5, h + 0.3, 0.4]} c="#7d7290" />
          <Beam at={[s * w * 0.27, h / 2 + 0.5, 0.14]} size={[w * 0.76, 0.42, 0.4]} rot={[0, 0, -s * 0.6]} c="#7d7290" />
        </group>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Beam key={i} at={[0, -h / 2 + 0.5 + i * 0.55, 0.2]} size={[w, 0.1, 0.5]} rot={[0.6, 0, 0]} c="#5c4150" />
      ))}
      <Beam at={[0, -h / 2 - 0.14, 0.24]} size={[w + 1, 0.3, 0.6]} c="#7d7290" />
    </group>
  );
}

const wing = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.12);
  for (const [x, y] of [[0.35, 0.24], [0.95, 0.1], [0.8, -0.16], [0.55, -0.08], [0.32, -0.24], [0, -0.14]]) s.lineTo(x, y);
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
})();

/** They sleep under the roof till the bells go, and then they're everywhere, just for a moment. */
function BellBats({ strike }: { strike: BellPiece["strike"] }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#241c3e", side: THREE.DoubleSide }), []);
  const N = 22;
  useFrame(({ clock }) => {
    const t = sinceStrike(strike, gameRefs.physTime);
    refs.current.forEach((b, i) => {
      if (!b) return;
      const s = t - (i % 6) * 0.08;
      b.visible = s > 0 && s < 4.2;
      if (!b.visible) return;
      // Down out of the roof, round over the beam, and off through the louvres.
      const u = s / 4.2;
      const a = i * 2.4 + s * (2 + (i % 3) * 0.4);
      const r = 1.2 + Math.abs(u - 0.4) * 9 + (i % 4) * 0.5;
      b.position.set(9 + Math.cos(a) * r, B + 1.2 + Math.abs(u - 0.42) * 12 + (i % 5) * 0.4, 17 + Math.sin(a) * r * 1.3);
      b.rotation.y = -a;
      const f = Math.sin(clock.elapsedTime * 24 + i) * 0.8;
      b.children[0].rotation.z = f;
      b.children[1].rotation.z = -f;
    });
  });
  return (
    <group userData={still}>
      {Array.from({ length: N }, (_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} scale={0.72} visible={false}>
          <mesh geometry={wing} material={mat} />
          <mesh geometry={wing} material={mat} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
}

function Belfry({ strike }: { strike: BellPiece["strike"] }) {
  const stone = useMemo(() => tinted(graveyardTexture(), 1.6, 3.4, "#968cb4"), []);
  const up = B - Y;
  const h = up + 13;
  const [cx, cz] = [(TOWER.x1 + TOWER.x2) / 2, (TOWER.z1 + TOWER.z2) / 2];
  const lanterns: Vec3[] = [[17, B - 3, 5], [3, B - 6, 24], [31, B - 5, 18], [17, B - 8, 32], [22, B - 9, 12]];
  const arches = (xs: number[]) => (
    <Static>
      {xs.map((x) => (
        <Louvre key={x} x={x} y={up + 4.4} />
      ))}
      <Beam at={[0, up - 0.6, 0.2]} size={[34, 0.5, 0.5]} c="#7d7290" />
      <Beam at={[0, up - 6, 0.2]} size={[34, 0.4, 0.4]} c="#5f5674" />
      <Beam at={[0, h - 1.6, 0.3]} size={[34, 0.6, 0.6]} c="#5c4150" />
    </Static>
  );
  return (
    <>
      <Shaft of={TOWER} h={h} paper={stone} n={arches([-10, 0, 10])} e={arches([-10, 0, 10])} s={arches([-10, 0, 10])} w={arches([-10, 0, 10])} />
      <group userData={still}>
        <Static>
          {/* The bell frame: posts from far below, and heavy timbers across the roof. */}
          {(
            [
              [5.4, 18.2],
              [5.4, 8.9],
              [10.7, 8.9],
              [12.4, 17.4],
              [17, 23.5],
              [22, 27.6],
              [27, 17],
              [17, 7],
            ] as Vec2[]
          ).map(([x, z], i) => (
            <Beam key={i} at={[x, i < 3 ? (B + 6) / 2 : (B - 0.5) / 2, z]} size={[0.4, i < 3 ? B + 6 : B - 0.5, 0.4]} c="#54415f" />
          ))}
          {[8.9, 18.2].map((z) => (
            <Beam key={z} at={[8, B + 6.1, z]} size={[7, 0.44, 0.44]} c="#63506e" />
          ))}
          <Beam at={[8, B + 7.8, 13.5]} size={[0.44, 0.44, 14]} c="#63506e" />
          {[2, 8, 14, 20, 26, 32].map((z) => (
            <Beam key={z} at={[cx, B + 9.6, z]} size={[35, 0.5, 0.5]} c="#54415f" />
          ))}
          {/* Cross-timbers under the beams, going down out of sight. */}
          {[3, 6.5, 10].map((d) => (
            <group key={d}>
              <Beam at={[cx, B - d, 13]} size={[35, 0.4, 0.4]} rot={[0, 0.12 * (d % 2 ? 1 : -1), 0]} c="#4a3a58" />
              <Beam at={[14, B - d - 1.2, cz]} size={[0.4, 0.4, 37]} c="#4a3a58" />
              <Beam at={[24, B - d - 2, cz]} size={[0.4, 0.4, 37]} c="#4a3a58" />
            </group>
          ))}
          {/* Bell ropes, right down the tower. */}
          {[16.4, 13.4, 10.6].map((z, i) => (
            <mesh key={z} position={[4.6 - i * 0.3, B / 2 + 3, z]} material={toon("#c9a878")}>
              <cylinderGeometry args={[0.05, 0.05, B + 6, 6]} />
            </mesh>
          ))}
          {lanterns.map(([x, y, z]) => (
            <Beam key={`${x}${z}`} at={[x, y - 0.5, z]} size={[0.5, 0.1, 0.5]} c={BRASS} />
          ))}
        </Static>
      </group>
      <Flames at={lanterns.map(([x, y, z]): Vec3 => [x, y - 0.4, z])} size={0.4} />
      {lanterns.map((l) => (
        <Halo key={l[1]} at={l} size={6} strength={0.42} />
      ))}
      <BellBats strike={strike} />
      <LightPool at={[8, B + 0.004, 29]} size={5} colour="#c8d4ff" strength={0.36} />
      <LightPool at={[8, B + 0.004, 7]} size={5.4} colour="#ffd9a0" strength={0.4} />
      <LightPool at={[17, B + 0.004, 23]} size={[4, 9]} colour="#c8d4ff" strength={0.28} />
      <LightPool at={[27, B + 0.004, 17]} size={[4, 18]} colour="#c8d4ff" strength={0.28} />
      <pointLight position={[8, B + 4, 13]} color="#ffd9a0" intensity={30} distance={18} decay={1.5} />
    </>
  );
}

// ------------------------------------------------------------------ the works of the clock

const E = HIGH.clock;

/** The back of the dial, lit from outside. Its hands tell you when it'll next strike. */
function Dial({ strike, at, r }: { strike: GearPiece["strike"]; at: Vec3; r: number }) {
  const minute = useRef<THREE.Group>(null);
  const hour = useRef<THREE.Group>(null);
  useFrame(() => {
    // Twelve when it strikes; the last minutes go round as you watch.
    const u = untilStrike(strike, gameRefs.physTime) / strike.period;
    const on = sinceStrike(strike, gameRefs.physTime) < strike.on;
    if (minute.current) minute.current.rotation.z = on ? 0 : u * Math.PI * 2 * (strike.period / (strike.period - strike.on));
    if (hour.current) hour.current.rotation.z = Math.PI * (1 + (on ? 0 : u * 0.16));
  });
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.06]} scale={[-1, 1, 1]} material={useMemo(() => new THREE.MeshBasicMaterial({ map: clockFaceTexture(), side: THREE.DoubleSide }), [])}>
        <circleGeometry args={[r, 48]} />
      </mesh>
      <Static>
        <mesh position={[0, 0, 0.12]} material={toon(BRASS)}>
          <torusGeometry args={[r + 0.1, 0.34, 8, 48]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <Beam key={i} at={[0, 0, 0.14]} size={[0.09, r * 2, 0.08]} rot={[0, 0, (i * Math.PI) / 4]} c="#6f5060" />
        ))}
        <mesh position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.4, 0.4, 0.6, 16]} />
        </mesh>
      </Static>
      <group ref={minute} position={[0, 0, 0.26]}>
        <Beam at={[0, r * 0.4, 0]} size={[0.24, r * 0.94, 0.06]} c="#2b2036" />
        <mesh position={[0, r * 0.84, 0]} material={toon("#2b2036")}>
          <circleGeometry args={[0.36, 3, Math.PI / 6]} />
        </mesh>
      </group>
      <group ref={hour} position={[0, 0, 0.3]}>
        <Beam at={[0, r * 0.24, 0]} size={[0.36, r * 0.6, 0.06]} c="#2b2036" />
      </group>
      <Halo at={[0, 0, 1.2]} size={r * 3.6} colour="#ffe2a0" strength={0.34} />
    </group>
  );
}

const WHEELS: { at: Vec2; r: number; dir: number; c: string; z: number }[] = [
  { at: [-12, 2], r: 3.4, dir: 1, c: "#a87a3a", z: 0.5 },
  { at: [-7.6, 5.4], r: 2, dir: -1.7, c: "#d9a441", z: 0.62 },
  { at: [-9.4, 9.2], r: 2.2, dir: 1.55, c: "#8a6428", z: 0.5 },
  { at: [12, 3.4], r: 4, dir: -0.85, c: "#a87a3a", z: 0.5 },
  { at: [7, 6.8], r: 1.9, dir: 1.8, c: "#d9a441", z: 0.64 },
  { at: [9.8, 10.2], r: 2.4, dir: -1.4, c: "#8a6428", z: 0.5 },
  { at: [0, 9.4], r: 2.8, dir: 1.2, c: "#a87a3a", z: 0.5 },
];

/** A wallful of wheels, all going round together (and all stopping together). */
function Wheels({ piece, flip = 1 }: { piece: GearPiece; flip?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const geometry = useMemo(() => WHEELS.map((w) => gearGeometry(w.r, 0.24, Math.round(w.r * 7), 0.28, w.r > 2 ? 5 : 0).rotateX(Math.PI / 2)), []);
  useFrame((_, dt) => {
    const s = Math.abs(gearSpeed(piece, gameRefs.physTime));
    refs.current.forEach((m, i) => {
      if (m) m.rotation.z += dt * s * WHEELS[i].dir * flip;
    });
  });
  return (
    <group>
      {WHEELS.map((w, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} geometry={geometry[i]} position={[w.at[0] * flip, E - Y + w.at[1], w.z]} material={toon(w.c)} castShadow />
      ))}
      <Static>
        {WHEELS.map((w, i) => (
          <mesh key={i} position={[w.at[0] * flip, E - Y + w.at[1], w.z + 0.16]} rotation={[Math.PI / 2, 0, 0]} material={toon("#5a4630")}>
            <cylinderGeometry args={[0.3, 0.3, 0.4, 12]} />
          </mesh>
        ))}
      </Static>
    </group>
  );
}

function Works({ gear }: { gear: GearPiece }) {
  const stone = useMemo(() => tinted(graveyardTexture(), 1.8, 3.4, "#b08c84"), []);
  const up = E - Y;
  const h = up + 13;
  const band = (l: number) => (
    <Static>
      <Beam at={[0, up - 1, 0.2]} size={[l, 0.5, 0.5]} c="#6f5060" />
      <Beam at={[0, h - 1, 0.3]} size={[l, 0.7, 0.6]} c="#6f5060" />
      {[-0.46, -0.2, 0.2, 0.46].map((k) => (
        <Beam key={k} at={[l * k, h / 2, 0.16]} size={[0.6, h, 0.4]} c="#5c4150" />
      ))}
    </Static>
  );
  const lamps: Vec3[] = [[8.8, E + 2.4, 28.2], [27.2, E + 3, 18], [15, E + 3, 5.2], [20.2, E + 2.4, 21]];
  return (
    <>
      <Shaft
        of={WORKS}
        h={h}
        paper={stone}
        n={<>{band(35)}<Wheels piece={gear} /></>}
        e={<>{band(36)}<Wheels piece={gear} flip={-1} /></>}
        s={band(35)}
        w={<>{band(36)}<Dial strike={gear.strike} at={[5, up + 5.4, 0]} r={5.2} /></>}
      />
      <group userData={still}>
        <Static>
          {/* The weights, on their chains. */}
          {(
            [
              [2, 20, 0],
              [18.6, 13.6, 2],
              [21.4, 16.2, -1.5],
              [32, 6, 1],
            ] as Vec3[]
          ).map(([x, z, d]) => (
            <group key={x} position={[x, E + d, z]}>
              <mesh material={toon(BRASS)} castShadow>
                <cylinderGeometry args={[0.5, 0.5, 2, 16]} />
              </mesh>
              <mesh position={[0, 1.2, 0]} material={toon("#8a6428")}>
                <coneGeometry args={[0.5, 0.5, 16]} />
              </mesh>
              <mesh position={[0, 7, 0]} material={toon("#4a4660")}>
                <cylinderGeometry args={[0.05, 0.05, 12, 6]} />
              </mesh>
            </group>
          ))}
          {[4, 12, 20, 28, 35].map((z) => (
            <Beam key={z} at={[16.5, E + 11, z]} size={[35, 0.5, 0.5]} c="#54415f" />
          ))}
          {lamps.map(([x, y, z]) => (
            <group key={x}>
              <mesh position={[x, y + 4.4, z]} material={toon("#4a4660")}>
                <cylinderGeometry args={[0.03, 0.03, 8, 6]} />
              </mesh>
              <Beam at={[x, y - 0.1, z]} size={[0.44, 0.08, 0.44]} c={BRASS} />
              <Beam at={[x, y + 0.6, z]} size={[0.5, 0.12, 0.5]} c={BRASS} />
            </group>
          ))}
        </Static>
      </group>
      <Flames at={lamps} size={0.3} />
      {lamps.map((l) => (
        <Halo key={l[0]} at={[l[0], l[1] + 0.2, l[2]]} size={5} strength={0.5} />
      ))}
      <LightPool at={[5.6, E + 0.012, 31.6]} size={5} strength={0.3} />
      {GEARS.map((g) => (
        <LightPool key={g.at[0]} at={[g.at[0], g.at[1] + 0.016, g.at[2]]} size={8} colour="#ffd9a0" strength={0.24} />
      ))}
      <LightPool at={[8, E + 1.006, 7.4]} size={5.6} strength={0.36} />
      <pointLight position={[14, E + 4, 16]} color="#ffcf8a" intensity={40} distance={22} decay={1.5} />
    </>
  );
}

// ------------------------------------------------------------------ the roof

const R = HIGH.roof;

/** How far round the roof a ball at (x, z) is, 0 to 1. */
const LENGTHS = RIDGE.slice(1).map((p, i) => Math.hypot(p[0] - RIDGE[i][0], p[1] - RIDGE[i][1]));
const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
function along(x: number, z: number) {
  let best = 1e9;
  let at = 0;
  let sum = 0;
  LENGTHS.forEach((l, i) => {
    const [a, b] = [RIDGE[i], RIDGE[i + 1]];
    const u = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l)));
    const d = Math.hypot(a[0] + (b[0] - a[0]) * u - x, a[1] + (b[1] - a[1]) * u - z);
    if (d < best) {
      best = d;
      at = sum + u * l;
    }
    sum += l;
  });
  return at / TOTAL;
}

/** The sun, coming up over the woods as you come round the roof: right up once the ball's in. */
function Sun() {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const s = useGame.getState();
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    const holed = !!s.balls[s.current]?.holed;
    const want = holed ? 1 : b ? 0.08 + along(b.x, b.z) * 0.72 : dawn.k;
    dawn.k += (want - dawn.k) * (1 - Math.exp(-dt * 0.9));
    if (g.current) g.current.position.y = R - 14 + dawn.k * 44;
  });
  return (
    <group ref={g} position={[230, R, 0]} userData={still}>
      <mesh rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[13, 40]} />
        <meshBasicMaterial color="#fff2c4" fog={false} />
      </mesh>
      <Halo at={[-2, 0, 0]} size={120} colour="#ffc06a" strength={0.6} />
      <Halo at={[-3, 0, 0]} size={48} colour="#fff0c0" strength={0.7} />
    </group>
  );
}

/** Loose slates along the edges. They let go once you've been past. */
function LooseSlates() {
  const m = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const out: { x: number; z: number; dx: number; dz: number; k: number }[] = [];
    let sum = 0;
    LENGTHS.forEach((l, i) => {
      const [a, b] = [RIDGE[i], RIDGE[i + 1]];
      const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      for (let d = 2.5; d < l - 2.5; d += 1.7) {
        const s = Math.round(d / 1.7) % 2 ? 1 : -1;
        out.push({ x: a[0] + ux * d - uz * 2.42 * s, z: a[1] + uz * d + ux * 2.42 * s, dx: -uz * s, dz: ux * s, k: (sum + d) / TOTAL });
      }
      sum += l;
    });
    return out;
  }, []);
  const gone = useRef<number[]>([]);
  const far = useRef(0);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    if (!m.current) return;
    const g = useGame.getState();
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    if (b && b.y > R - 0.3 && b.x < 30.6) {
      const k = along(b.x, b.z);
      if (g.phase === "rolling") far.current = Math.max(far.current, k);
      // (Somebody else's turn, further back: they've all been put back.)
      else if (k < far.current - 0.12) {
        far.current = k;
        gone.current = [];
      }
    }
    spots.forEach((s, i) => {
      const t = (gone.current[i] ??= 0);
      if (t > 0 || far.current > s.k + 0.03) gone.current[i] = t + dt;
      const slide = Math.min(t, 0.6) * 1.2;
      const fall = Math.max(0, t - 0.6);
      o.position.set(s.x + s.dx * (slide + fall * 2), R - 0.32 - slide * 0.5 - fall * fall * 9, s.z + s.dz * (slide + fall * 2));
      o.rotation.set(s.dz * (0.5 + fall * 4), (i % 5) * 0.12, -s.dx * (0.5 + fall * 4));
      o.scale.setScalar(t > 3 ? 0.0001 : 1);
      o.updateMatrix();
      m.current!.setMatrixAt(i, o.matrix);
    });
    m.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={m} args={[undefined, toon("#6a5f88"), spots.length]} frustumCulled={false} userData={still}>
      <boxGeometry args={[0.72, 0.07, 0.72]} />
    </instancedMesh>
  );
}

/** A steep slate roof between two gables, its ridge running east and west (or north and south). */
function Pitch({ at, l, w, h, turn = false }: { at: Vec3; l: number; w: number; h: number; turn?: boolean }) {
  const slates = useMemo(() => {
    const m = tinted(slateTexture(), l / 5, 2, "#dccbe0");
    m.color.multiplyScalar(1.7);
    return m;
  }, [l]);
  const wall = toonMap(tiled(graveyardTexture(), l / 5, 4));
  const a = Math.atan2(h, w / 2);
  const s = Math.hypot(h, w / 2) + 0.5;
  const gable = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-l / 2, 0, w / 2, -l / 2, h, 0, -l / 2, 0, -w / 2, l / 2, 0, -w / 2, l / 2, h, 0, l / 2, 0, w / 2], 3));
    g.computeVertexNormals();
    return g;
  }, [l, w, h]);
  return (
    <group position={at} rotation={[0, turn ? Math.PI / 2 : 0, 0]}>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[0, h / 2 - 0.1, (k * w) / 4]} rotation={[k * a, 0, 0]} material={slates} receiveShadow>
          <boxGeometry args={[l + 0.6, 0.2, s]} />
        </mesh>
      ))}
      <Beam at={[0, h + 0.08, 0]} size={[l + 0.8, 0.3, 0.3]} c="#5c5070" />
      <mesh geometry={gable} material={toon("#6d6288")} />
      <mesh position={[0, -at[1] / 2, 0]} material={wall}>
        <boxGeometry args={[l, at[1], w - 0.4]} />
      </mesh>
    </group>
  );
}

function Turret({ at, r, top, h }: { at: Vec2; r: number; top: number; h: number }) {
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh position={[0, top / 2, 0]} material={toonMap(tiled(graveyardTexture(), 3, 6))} castShadow>
        <cylinderGeometry args={[r, r, top, 14]} />
      </mesh>
      <mesh position={[0, top + h / 2, 0]} material={toonMap(tiled(slateTexture(), 4, 3))} castShadow>
        <coneGeometry args={[r + 0.6, h, 14]} />
      </mesh>
      <mesh position={[0, top + h + 0.4, 0]} material={toon(BRASS)}>
        <sphereGeometry args={[0.28, 10, 8]} />
      </mesh>
      {[0, 1.57, 3.14, 4.71].map((a) => (
        <mesh key={a} position={[Math.sin(a) * (r + 0.02), top - 2.2, Math.cos(a) * (r + 0.02)]} rotation={[0, a, 0]} material={shining("#ffcf6a")}>
          <planeGeometry args={[0.8, 1.5]} />
        </mesh>
      ))}
    </group>
  );
}

/** Everyone you've met on the way round, come up to see you off. They fade as the sun gets to them. */
function Farewell() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Object3D | null)[]>([]);
  const skel = { arms: useRef<THREE.Group>(null), head: useRef<THREE.Group>(null), jaw: useRef<THREE.Group>(null) };
  const ferry = { arms: useRef<THREE.Group>(null), head: useRef<THREE.Group>(null) };
  const robe = useMemo(() => new THREE.LatheGeometry(([[0.42, 0], [0.36, 0.34], [0.24, 0.7], [0.26, 0.9], [0.19, 1.08], [0.02, 1.16]] as Vec2[]).map(([x, y]) => new THREE.Vector2(x, y)), 14), []);
  const pale = useMemo(() => new THREE.MeshToonMaterial({ color: "#eaf4ff", emissive: "#5a7a9a", transparent: true, opacity: 0.85 }), []);
  const crowd: Vec3[] = [[13, R, 2.4], [15.2, R, 1.8], [17.2, R, 2.5], [24.6, R, 2.3], [11, R, 1.9]];
  useFrame(({ clock }) => {
    const c = clock.elapsedTime;
    const s = useGame.getState();
    const holed = !!s.balls[s.current]?.holed;
    const b = gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null;
    const near = holed || (b && b.z < 13);
    pale.opacity = 0.88 - dawn.k * 0.3;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const hop = near ? Math.max(0, Math.sin(c * 5 + i * 1.3)) * (holed ? 0.5 : 0.16) : 0;
      g.position.y = R + hop + Math.sin(c + i) * 0.03 + (i < 5 ? 0.15 : 0);
    });
    arms.current.forEach((a, i) => {
      if (a) a.rotation.z = near ? 2.3 + Math.sin(c * 8 + i) * 0.45 : 0.4 + Math.sin(c + i) * 0.06;
    });
    if (skel.arms.current) skel.arms.current.rotation.x = near ? -1.3 + Math.sin(c * 7) * 0.4 : 0;
    if (skel.jaw.current) skel.jaw.current.rotation.x = near ? Math.abs(Math.sin(c * 7)) * 0.4 : 0;
    if (ferry.arms.current) ferry.arms.current.rotation.x = near ? -0.5 + Math.sin(c * 5) * 0.25 : 0;
  });
  const arm = (i: number, at: Vec3, colour: string, hand: string) => (
    <group ref={(g) => void (arms.current[i] = g)} position={at}>
      <Beam at={[0, -0.36, 0]} size={[0.2, 0.74, 0.22]} c={colour} />
      <Beam at={[0, -0.82, 0]} size={[0.2, 0.24, 0.2]} c={hand} />
    </group>
  );
  return (
    <group userData={still}>
      {crowd.map(([x, y, z], i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)} position={[x, y, z]} rotation={[0, (18 - x) * 0.05, 0]} scale={1.05}>
          <mesh geometry={robe} material={pale} renderOrder={2} />
          {[-0.09, 0.09].map((o) => (
            <mesh key={o} position={[o, 0.94, 0.2]} material={shining("#2c3558")}>
              <sphereGeometry args={[0.036, 7, 5]} />
            </mesh>
          ))}
          <group ref={(g) => void (arms.current[i] = g)} position={[0.22, 0.76, 0.05]}>
            <mesh position={[0, -0.2, 0]} material={pale}>
              <capsuleGeometry args={[0.07, 0.32, 3, 8]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* The monster, */}
      <group ref={(g) => void (refs.current[5] = g)} position={[19, R, 2.1]}>
        <Static>
          <Beam at={[0, 0.5, 0]} size={[0.7, 1, 0.4]} c="#2b2438" />
          <Beam at={[0, 1.55, 0]} size={[0.95, 1.2, 0.5]} c="#3f3a58" />
          <Beam at={[0, 1.6, 0.26]} size={[0.32, 0.9, 0.03]} c="#7a8f6a" />
          <Beam at={[0, 2.5, 0.04]} size={[0.56, 0.66, 0.52]} c="#8fbf7f" />
          <Beam at={[0, 2.86, 0.02]} size={[0.62, 0.16, 0.58]} c="#2b2438" />
          <Beam at={[0, 2.62, 0.31]} size={[0.48, 0.07, 0.08]} c="#7aa86c" />
          <Beam at={[0, 2.28, 0.31]} size={[0.28, 0.045, 0.03]} c="#3f5a3a" />
          {[-0.13, 0.13].map((x) => (
            <mesh key={x} position={[x, 2.53, 0.31]} material={shining("#fff7b0")}>
              <sphereGeometry args={[0.055, 8, 6]} />
            </mesh>
          ))}
          <Beam at={[-0.58, 1.66, 0]} size={[0.24, 1, 0.26]} c="#4a4468" />
        </Static>
        {arm(5, [0.56, 2.04, 0], "#4a4468", "#8fbf7f")}
      </group>
      {/* the phantom, */}
      <group ref={(g) => void (refs.current[6] = g)} position={[21, R, 1.9]}>
        <Phantom playing={() => true} />
      </group>
      {/* the ferryman, */}
      <group ref={(g) => void (refs.current[7] = g)} position={[23, R, 2]}>
        <Ferryman arms={ferry.arms} head={ferry.head} />
      </group>
      {/* and Mr Bones, who's walked all the way up. */}
      <group ref={(g) => void (refs.current[8] = g)} position={[9, R, 2.3]}>
        <Beam at={[0, 0.4, 0]} size={[0.24, 0.8, 0.14]} c="#efe7d2" />
        <group position={[0, 0.8, 0]}>
          <Skeleton {...skel} />
        </group>
      </group>
    </group>
  );
}

function Grounds() {
  return (
    <group position={[GROUNDS_FROM_ROOF.x, 0, GROUNDS_FROM_ROOF.z]} userData={still}>
      <StillLife>
        <Woods />
        <Static>
          <Gravel outline={DRIVE} />
          <Gravel outline={ROAD} />
        </Static>
        <Static>
          <Railings a={[GROUNDS.x1, GATE.z]} b={[GATE.x - GATE.half - 1, GATE.z]} h={2.5} gap={1.4} />
          <Railings a={[GATE.x + GATE.half + 1, GATE.z]} b={[GROUNDS.x2, GATE.z]} h={2.5} gap={1.4} />
        </Static>
        <Static>
          {([[2.6, 13.4, 9.5, 3], [25.5, 10.6, 8.5, 8], [36.5, 3.6, 9, 21], [-12, 5, 11, 9], [50, 2, 11, 27], [-20, -8, 12, 40], [44, -36, 13, 52], [58, -56, 12, 14], [-22, -40, 13, 31], [46, -84, 12, 18]] as const).map(([x, z, h, s]) => (
            <DeadTree key={s} at={[x, 0, z]} h={h} seed={s} twist={s} />
          ))}
          <LampPost at={[7.9, 0, 11.2]} lean={0.05} />
          <LampPost at={[24.3, 0, 8.4]} lean={-0.04} />
          <LampPost at={[19.4, 0, -4.8]} lean={0.06} />
          <LampPost at={[33.9, 0, -10.4]} lean={-0.05} />
        </Static>
        <Gates />
        <Churchyard />
      </StillLife>
      <mesh position={[0, -0.3, -40]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#5c6358")}>
        <planeGeometry args={[700, 700]} />
      </mesh>
    </group>
  );
}

function Roof({ hole }: { hole: HoleDef }) {
  const look = hauntLook(hole);
  const flags = toonMap(tiled(graveyardTexture(), 6, 1));
  return (
    <>
      <group position={[0, R + 3, 0]}>
        <Sky look={look} />
      </group>
      <Clouds look={look} />
      <Sun />
      <Grounds />
      <group userData={still}>
        <Static>
          {/* The house, from on top: a jumble of roofs with the walk going round over them. */}
          <Pitch at={[18, R - 7, 28.2]} l={30} w={9} h={4.6} />
          <Pitch at={[17, R - 6.4, 19.7]} l={24} w={8} h={4.6} />
          <Pitch at={[18, R - 7, 10.9]} l={28} w={9} h={4.8} />
          <Pitch at={[36.4, R - 9, 20]} l={34} w={8} h={5} turn />
          <Pitch at={[1, R - 9, 20]} l={34} w={9} h={5} turn />
          <Turret at={[-1.6, 36]} r={3} top={R + 1} h={8} />
          <Turret at={[-2.4, 3]} r={3.4} top={R + 4} h={10} />
          <Turret at={[39, -1]} r={3.2} top={R - 4} h={8} />
          <Turret at={[38.4, 41]} r={3} top={R - 5} h={7.6} />
          {/* What holds the walk up. */}
          {(
            [
              [28, 32.4],
              [18, 32.4],
              [9, 32.4],
              [9, 24],
              [27, 24],
              [27, 15.4],
              [9, 15.4],
              [9, 6.4],
              [23, 6.4],
            ] as Vec2[]
          ).map(([x, z]) => (
            <group key={`${x}${z}`} position={[x, 0, z]}>
              <Beam at={[0, (R - 0.5) / 2, 0]} size={[1.6, R - 0.5, 1.6]} c="#6d6288" />
              <Beam at={[0, R - 0.9, 0]} size={[2.6, 0.6, 2.6]} c="#8a7f9a" />
            </group>
          ))}
          {/* A ledge for the crowd. */}
          <mesh position={[17, R - 0.35, 2.1]} material={flags} receiveShadow castShadow>
            <boxGeometry args={[19, 0.7, 3.2]} />
          </mesh>
          <mesh position={[17, (R - 0.7) / 2, 2.1]} material={toon("#6d6288")}>
            <boxGeometry args={[18, R - 0.7, 2.6]} />
          </mesh>
          {/* Brackets under the gutter. */}
          {[28, 24, 20, 16, 12].map((z) => (
            <group key={z} position={[31.7, R - 0.08 - (28 - z) * 0.0226, z]}>
              <Beam at={[0.5, -0.34, 0]} size={[1.7, 0.12, 0.14]} rot={[0, 0, 0.4]} c={DARK} />
              <Beam at={[1.4, -4, 0]} size={[0.3, 8, 0.3]} c={DARK} />
            </group>
          ))}
          <Beam at={[33.1, R - 8.1, 20]} size={[0.5, 0.5, 18]} c={DARK} />
        </Static>
      </group>
      <LooseSlates />
      <Farewell />
      {/* Sunlight, along the slates. */}
      <LightPool at={[22, R + 0.004, 6.4]} size={6} colour="#ffd9a0" strength={0.4} />
      <LightPool at={[27, R + 0.004, 20]} size={[4, 9]} colour="#ffb070" strength={0.24} />
      <LightPool at={[25.4, R + 0.004, 32.8]} size={5} colour="#ffd0b0" strength={0.24} />
    </>
  );
}

/** The room (or roof) this hole's on. */
export default function High({ hole }: { hole: HoleDef }) {
  const n = hole.number;
  const bell = hole.pieces.find((p) => p.kind === "bell") as BellPiece | undefined;
  const gear = hole.pieces.find((p) => p.kind === "gear") as GearPiece | undefined;
  return (
    <>
      {n === 16 && bell && <Belfry strike={bell.strike} />}
      {n === 17 && gear && <Works gear={gear} />}
      {n === 18 ? (
        <Roof hole={hole} />
      ) : (
        <mesh position={[18, -0.05, 18]} rotation={[-Math.PI / 2, 0, 0]} material={shining("#0c0a18")} userData={still}>
          <planeGeometry args={[160, 160]} />
        </mesh>
      )}
    </>
  );
}
