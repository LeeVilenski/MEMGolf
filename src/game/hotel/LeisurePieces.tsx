"use client";

// How the pool's, the spa's and the ballroom's own pieces look (holes 10 to 12).
// What they do to a ball is in leisure.ts, and when they do it in clock.ts.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { DancefloorPiece, FlumePiece, HotelPropPiece, MassagePiece, PestPiece, TowelledPiece } from "../holes/hotelTypes";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Person, PersonArm, SHOULDER, Sitting } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ease } from "../space/bits";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { useCue } from "./cue";
import { hotelLive, sinceHotel, sinceHotelKnock } from "./fx";
import { lamp } from "./lamp";
import { DANCE, RUB, SWIM, rideOf, swingAt } from "./leisure";
import { danceTexture, noticeTexture, stripesTexture, unlit } from "./textures";
import { track, type Track } from "./track";

const AQUA = "#49b8cf";
const SUN = "#ffd25a";
const stripes = (a: string, b: string, n: number) => toonMap(repeated(stripesTexture(a, b), n, 1));

// ------------------------------------------------------------------ the pool

/** A half pipe, open at the top, along a track: the ball runs along the bottom of it. */
export function gutter({ pts }: Track, r: number) {
  const N = 8;
  const at: number[] = [];
  const index: number[] = [];
  pts.forEach((p, i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [sx, sz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
    for (let k = 0; k <= N; k++) {
      const u = Math.PI * (k / N);
      at.push(p[0] + sx * Math.cos(u) * r, p[1] + r * (0.98 - Math.sin(u)), p[2] + sz * Math.cos(u) * r);
      if (i && k) {
        const [c, d] = [(i - 1) * (N + 1) + k, i * (N + 1) + k];
        index.push(c - 1, d - 1, c, c, d - 1, d);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function Flume({ piece }: { piece: FlumePiece }) {
  const { mouth, lip, tower } = piece;
  const way = useMemo(() => track(piece.chute, 0.3), [piece]);
  const [slide, rims] = useMemo(() => {
    const side = (s: number) => new THREE.CatmullRomCurve3(way.pts.filter((_, i) => i % 3 === 0 || i === way.pts.length - 1).map((p, i, all) => {
      const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return new THREE.Vector3(p[0] - ((b[2] - a[2]) / l) * 0.52 * s, p[1] + 0.51, p[2] + ((b[0] - a[0]) / l) * 0.52 * s);
    }));
    return [gutter(way, 0.52), [1, -1].map((s) => new THREE.TubeGeometry(side(s), 110, 0.055, 6))];
  }, [way]);
  const skin = useMemo(() => new THREE.MeshToonMaterial({ color: SUN, gradientMap: toonGradient(), side: THREE.DoubleSide }), []);
  const [mx, mz] = [(mouth.x1 + mouth.x2) / 2, mouth.z];
  return (
    <group>
      <mesh geometry={slide} material={skin} castShadow receiveShadow />
      {rims.map((g, i) => <mesh key={i} geometry={g} material={toon(CORAL)} castShadow />)}
      <Static>
        {/* The arch over the way in. */}
        {[mouth.x1 - 0.1, mouth.x2 + 0.1].map((x) => <Tube key={x} at={[x, lip[1] + 1, mz]} r={0.13} h={2} c={CORAL} n={14} />)}
        <Bit at={[mx, lip[1] + 2.2, mz]} size={[mouth.x2 - mouth.x1 + 0.7, 0.56, 0.26]} c={CORAL} />
        {/* The tower it goes round. */}
        <Tube at={[tower[0], 1.9, tower[2]]} r={0.34} h={4} c={CREAM} n={18} />
        {[0.9, 2.1, 3.3].map((y) => <Tube key={y} at={[tower[0], y, tower[2]]} r={0.37} h={0.3} c={CORAL} n={18} />)}
        <Tube at={[tower[0], 4.2, tower[2]]} r={0.05} r2={1.5} h={1} c={stripes(CREAM, CORAL, 8)} n={24} />
        <Blob at={[tower[0], 4.8, tower[2]]} r={0.2} c={BRASS} />
        {[4, 11, 18, 25].map((i) => {
          const [x, y, z] = piece.chute[2 + i];
          return (
            <group key={i}>
              <group position={[(x + tower[0]) / 2, y - 0.08, (z + tower[2]) / 2]} rotation={[0, Math.atan2(x - tower[0], z - tower[2]), 0]}><Bit at={[0, 0, 0]} size={[0.14, 0.14, 3]} c={CREAM} /></group>
              <Tube at={[x, y / 2 - 0.05, z]} r={0.08} h={y} c={CREAM} n={8} />
            </group>
          );
        })}
      </Static>
      <Swimmers piece={piece} />
    </group>
  );
}

const CAPS = [CORAL, SUN, "#c79ae8"];

/** Practising, with only their legs out; till a ball comes down the slide, and up they come with it. */
function Swimmers({ piece }: { piece: FlumePiece }) {
  const girls = useRef<THREE.Group>(null);
  const legs = useRef<THREE.Group>(null);
  const spray = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const ride = rideOf(piece);
  const harp = useCue("hotel-10", (n) => n > 0 && play("reverse", 0.35, 523 * 2 ** ([0, 4, 7, 12, 16, 19, 24][n - 1] / 12)));
  const [one] = piece.swimmers;
  useFrame(() => {
    const t = gameRefs.physTime;
    const s = sinceHotel("flumed", t) - ride;
    const k = s - SWIM.under;
    const passed = SWIM.rise + SWIM.pass * piece.swimmers.length;
    const over = passed + 2.6;
    const up = Math.max(0, Math.min(1, k / SWIM.rise)) * (1 - Math.max(0, Math.min(1, (k - over) / 0.8)));
    const rise = up * up * (3 - 2 * up);
    harp(k > 0 && k < SWIM.rise ? 1 + Math.floor((k / SWIM.rise) * 7) : 0);
    girls.current?.children.forEach((c, i) => {
      // (A dip as each takes the weight.)
      const d = k - SWIM.rise - i * SWIM.pass;
      c.position.y = -1.1 - (1 - rise) * 2.2 - (d > 0 && d < 0.4 ? Math.sin((d / 0.4) * Math.PI) * 0.12 : 0);
      c.visible = rise > 0.01;
      c.rotation.y = k > passed ? Math.min(1, (k - passed) / 0.9) * Math.PI * 2 : 0;
    });
    // Up over their heads; and out wide for the applause.
    const wide = Math.max(0, Math.min(1, (k - passed) / 0.3));
    arms.current.forEach((c, i) => c && (c.rotation.z = (i % 2 ? 1 : -1) * (Math.PI - 0.32 - wide * 0.6)));
    const down = Math.max(0, Math.min(1, s > -0.6 && k < over + 0.6 ? (s + 0.6) / 0.6 : 0));
    legs.current?.children.forEach((c, i) => {
      c.position.y = -down * 2 + Math.sin(t * 1.3 + i * 0.5) * 0.05;
      c.rotation.y = t * 0.7;
      c.children.forEach((l, j) => (l.rotation.x = (j ? 1 : -1) * (0.16 + 0.42 * (0.5 + 0.5 * Math.sin(t * 1.3)))));
    });
    if (spray.current) {
      const u = s > 0 && s < 0.8 ? s : k > 0 && k < 0.8 ? k : -1;
      spray.current.visible = u >= 0;
      spray.current.children.forEach((c, i) => {
        const a = i * 2.4;
        const w = 0.8 + (i % 3) * 0.7;
        c.position.set(Math.cos(a) * w * u, (2.6 + (i % 4) * 0.7) * u - 6 * u * u, Math.sin(a) * w * u);
      });
    }
  });
  return (
    <group>
      <group ref={legs}>
        {piece.swimmers.map(([x, , z], i) => (
          <group key={i} position={[x, 0, z]}>
            {[-0.13, 0.13].map((k) => (
              <group key={k} position={[k, -0.15, 0]}>
                <Static>
                  <Tube at={[0, 0.5, 0]} r={0.1} r2={0.14} h={1} rot={[Math.PI, 0, 0]} c="#f0b48c" n={12} />
                  <Tube at={[0, 1.2, 0]} r={0.02} r2={0.09} h={0.42} c="#f0b48c" n={12} />
                </Static>
              </group>
            ))}
          </group>
        ))}
      </group>
      <group ref={girls}>
        {piece.swimmers.map(([x, , z], i) => (
          <group key={i} position={[x, -3, z]} visible={false} scale={1.4}>
            <Static>
              <Person coat={TEAL} legs={TEAL} armless hair={CAPS[i]} face={{ style: "short", mood: "grin" }} far={false} />
              <Blob at={[0, 1.6, -0.02]} r={0.19} scale={[1, 0.72, 1.05]} c={CAPS[i]} />
              {[-0.5, 0, 0.5].map((a) => <Blob key={a} at={[Math.sin(a) * 0.17, 1.66, Math.cos(a) * 0.15]} r={0.05} c={CREAM} />)}
            </Static>
            {[-1, 1].map((k, j) => (
              <group key={k} ref={(o) => { arms.current[i * 2 + j] = o; }} position={[k * SHOULDER.x, SHOULDER.y, 0]}><PersonArm coat="#f0b48c" skin="#f0b48c" side={k} /></group>
            ))}
          </group>
        ))}
      </group>
      <group ref={spray} visible={false} position={[one[0], 0, one[2]]}>
        {Array.from({ length: 14 }, (_, i) => <mesh key={i} material={toon("#dff6ff")}><sphereGeometry args={[0.07 + (i % 3) * 0.03, 8, 6]} /></mesh>)}
      </group>
    </group>
  );
}

/** A sunlounger, its head to the north, with a towel on. */
export function Lounger({ towel = CORAL, empty }: { towel?: string; empty?: boolean }) {
  return (
    <>
      <Bit at={[0, 0.4, 0.3]} size={[0.94, 0.1, 1.5]} c={CREAM} />
      <group position={[0, 0.66, -0.72]} rotation={[0.72, 0, 0]}><Bit at={[0, 0, 0]} size={[0.94, 0.1, 0.85]} c={CREAM} />{!empty && <Bit at={[0, 0.07, 0]} size={[0.8, 0.05, 0.85]} c={stripes(CREAM, towel, 3)} />}</group>
      {!empty && <Bit at={[0, 0.47, 0.3]} size={[0.8, 0.05, 1.5]} c={stripes(CREAM, towel, 3)} />}
      {[-0.4, 0.4].flatMap((x) => [-0.4, 0.9].map((z) => <Tube key={`${x}${z}`} at={[x, 0.18, z]} r={0.05} h={0.36} c={BRASS} n={8} />))}
    </>
  );
}

export function Towelled({ piece }: { piece: TowelledPiece }) {
  const it = useRef<THREE.Group>(null);
  const [x1, x2] = [piece.from[0], piece.to[0]];
  useFrame((_, dt) => {
    if (!it.current) return;
    // (It shuffles in from the side.)
    it.current.position.x = ease(it.current.position.x, (x1 + x2) / 2 + (hotelLive.jinxed ? 0 : 3.4), dt, 7);
    it.current.visible = hotelLive.jinxed;
  });
  return (
    <group ref={it} visible={false} position={[x2 + 2, 0, piece.from[1]]} rotation={[0, Math.PI / 2, 0]} scale={[1, 1.1, (x2 - x1) / 2.3]}>
      <Static><group position={[0, 0, -0.05]}><Lounger towel="#7a5ac8" /></group></Static>
    </group>
  );
}

// ------------------------------------------------------------------ the spa

export function Massage({ piece }: { piece: MassagePiece }) {
  const hands = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const gong = useRef<THREE.Group>(null);
  const cue = useCue("hotel-11", () => play("thud", 0.18));
  const [gx, gz] = piece.gong;
  const [one, two] = piece.hands;
  const mids = piece.hands.map((h) => (h.x1 + h.x2) / 2);
  const lean = Math.atan2(mids[1] - mids[0], two.z - one.z);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const rung = sinceHotelKnock("gonged", t);
    const ting = sinceHotelKnock("tinged", t);
    const clang = sinceHotelKnock("clanged", t);
    const s = sinceHotel("pampered", t);
    if (gong.current) {
      const [w, k] = clang < Math.min(rung, ting) ? [0.8, clang] : rung < ting ? [0.42, rung] : [0.1, ting];
      gong.current.rotation.z = k < 6 ? Math.sin(k * 9) * w * Math.exp(-k * 0.8) : 0;
      gong.current.position.x = gx + (k < 3 ? Math.sin(k * 90) * 0.05 * w * Math.exp(-k * 1.6) : 0);
    }
    const busy = s < RUB.take + RUB.knead + RUB.crack;
    // Both up in welcome, once he's heard it; and again when he's done.
    const up = !busy && (rung < 5 || s < 6);
    if (!up && !busy) cue(Math.floor(t * 2) % 2);
    const z = (one.z + two.z) / 2;
    hands.forEach(({ current }, i) => {
      if (!current) return;
      const side = i ? 1 : -1;
      const at = busy && s > 0.15 ? z + side * (s < RUB.take ? 1.1 : s < RUB.take + RUB.knead ? 0.62 + Math.sin(s * 11 + i * Math.PI) * 0.22 : 0.42) : piece.hands[i].z;
      current.position.z = ease(current.position.z, at, dt, 16);
      current.position.x = mids[0] + ((mids[1] - mids[0]) * (current.position.z - one.z)) / (two.z - one.z);
      // Chop, chop, turn about.
      const k = Math.abs(Math.sin((t + i * 0.5) * Math.PI));
      const y = busy ? (s < RUB.take ? 0.8 : s < RUB.take + RUB.knead ? 0.42 + Math.abs(Math.sin(s * 11 + i * 1.6)) * 0.22 : 0.34) : up ? 1.9 : 0.3 + k * k * k * 0.42;
      current.position.y = ease(current.position.y, y, dt, 22);
    });
  });
  return (
    <group>
      <Static>
        {/* The gong's frame. */}
        {[-1.12, 1.12].map((s) => <Tube key={s} at={[gx - 0.28, 1.2, gz + s]} r={0.09} h={2.4} c="#8a2f22" n={12} />)}
        <Bit at={[gx - 0.28, 2.42, gz]} size={[0.22, 0.2, 2.8]} c="#8a2f22" />
        {[-1.4, 1.4].map((s) => <Blob key={s} at={[gx - 0.28, 2.42, gz + s]} r={0.15} c={BRASS} />)}
        {/* Him: as wide as the table, and very pleased with his work. */}
        <group position={[mids[1] + 2.5, 0, (one.z + two.z) / 2 - 0.3]} rotation={[0, -Math.PI / 2 + lean, 0]} scale={2.1}>
          <Person coat="#ffffff" legs="#ffffff" belly={0.7} armless face={{ style: "parted", moustache: true }} hair="#3a2a24" far={false} />
          <Bit at={[0, 0.72, 0]} size={[0.5, 0.09, 0.42]} c={TEAL} />
        </group>
      </Static>
      <group ref={gong} position={[gx, 2.36, gz]}>
        <Static>
          {[-0.4, 0.4].map((s) => <Bit key={s} at={[-0.12, -0.36, s]} size={[0.03, 0.72, 0.03]} c={CREAM} />)}
          <Tube at={[-0.06, -1.32, 0]} r={0.98} h={0.08} rot={[0, 0, Math.PI / 2]} c={BRASS} n={40} />
          <Tube at={[-0.03, -1.32, 0]} r={0.8} h={0.08} rot={[0, 0, Math.PI / 2]} c="#f0c868" n={36} />
          <Tube at={[0, -1.32, 0]} r={0.34} r2={0.42} h={0.1} rot={[0, 0, Math.PI / 2]} c={BRASS} n={28} />
        </Static>
      </group>
      {piece.hands.map((h, i) => (
        <group key={i} ref={hands[i]} position={[mids[i], 0.3, h.z]} rotation={[0, lean, 0]}>
          <Static>
            {/* A hand on edge, fingers across the table, and the arm it's on. */}
            <Blob at={[0.1, 0.18, 0]} r={0.5} scale={[1.1, 0.62, 0.42]} c="#f0b48c" />
            {[0, 1, 2, 3].map((k) => <Blob key={k} at={[-0.62, -0.06 + k * 0.16, 0]} r={0.13} scale={[2.7, 0.75, 1.1]} c="#f0b48c" />)}
            <Blob at={[0.05, 0.5, 0.18]} r={0.13} scale={[1.8, 0.9, 1]} rot={[0, 0.4, 0.5]} c="#f0b48c" />
            <group position={[1.15, 0.62, i ? -0.3 : 0.3]} rotation={[0, i ? 0.28 : -0.28, -1.13]}><Tube at={[0, 0, 0]} r={0.23} r2={0.17} h={1.5} c="#f0b48c" n={14} /><Tube at={[0, 0.62, 0]} r={0.31} h={0.62} c="#ffffff" n={14} /></group>
          </Static>
        </group>
      ))}
      <Steam at={[mids[0], one.z]} to={[mids[1], two.z]} />
    </group>
  );
}

/** Wisps of steam, along the table (thin enough to see a ball through). */
function Steam({ at, to }: { at: [number, number]; to: [number, number] }) {
  const puffs = useRef<THREE.Group>(null);
  const mist = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.17, depthWrite: false }), []);
  useFrame(() => {
    const t = gameRefs.physTime;
    puffs.current?.children.forEach((c, i) => {
      const u = (t * 0.13 + i / 9) % 1;
      const k = (i * 0.37) % 1;
      c.position.set(at[0] + (to[0] - at[0]) * k + Math.sin(i * 4 + t * 0.5) * 0.9, 0.5 + u * 3.4, at[1] + (to[1] - at[1]) * k + Math.cos(i * 7) * 1.1);
      c.scale.setScalar(Math.sin(u * Math.PI) * (0.75 + (i % 3) * 0.2));
    });
  });
  return <group ref={puffs}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} material={mist}><sphereGeometry args={[1, 12, 8]} /></mesh>)}</group>;
}

// ------------------------------------------------------------------ the ballroom

/** The Blue Danube, as much of it as there's time for. (0: a rest.) */
const WALTZ = [294, 294, 370, 440, 440, 0, 880, 880, 0, 740, 740, 0];

const bride = (
  <>
    <Person coat="#ffffff" dress hat="bun" hair="#6b4a3a" />
    <mesh position={[0, 1.2, -0.13]} material={toon("#ffffff")}><coneGeometry args={[0.3, 1, 12, 1, true]} /></mesh>
  </>
);

export function Dancefloor({ piece }: { piece: DancefloorPiece }) {
  const { at, radius: R, star, bulbs } = piece;
  const disc = useRef<THREE.Group>(null);
  const sticks = useRef<THREE.Group>(null);
  const pairs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const beam = useRef<THREE.Group>(null);
  const paper = useRef<THREE.Group>(null);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff3c0", transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), []);
  const lamps = useMemo(() => Array.from({ length: 5 }, () => lamp()), []);
  const gold = useMemo(() => lamp("#e2b355"), []);
  const waltz = useCue("hotel-12", (n) => n > 0 && WALTZ[n - 1] > 0 && play("reverse", 0.8, WALTZ[n - 1]));
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    for (let k = 0; k < 10; k++) s.lineTo(Math.sin((k * Math.PI) / 5) * (k % 2 ? 0.34 : 0.82), Math.cos((k * Math.PI) / 5) * (k % 2 ? 0.34 : 0.82));
    return new THREE.ShapeGeometry(s);
  }, []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const s = sinceHotel("partnered", t);
    const u = (s - DANCE.roll) / DANCE.swing;
    const on = s < DANCE.roll + DANCE.swing + 2.5;
    const dancing = u > 0 && on;
    waltz(u > 0 && u < 1 ? 1 + Math.floor(u * WALTZ.length) : 0);
    // (Round it goes; and, once everybody's sat down, quietly back.)
    const back = Math.max(0, Math.min(1, (s - DANCE.roll - DANCE.swing - 5) / 5));
    if (disc.current) disc.current.rotation.y = -swingAt(u) * Math.PI * DANCE.turns * (1 - back * back * (3 - 2 * back));
    lamps.forEach((m, i) => m.color.set(on ? (Math.floor(t * 8) + i) % 2 ? "#ffd25a" : "#ff6a8a" : Math.floor(t * 1.5) % 5 === i ? "#ffb43a" : "#4a3a50"));
    gold.color.set(on ? (Math.sin(t * 30) > 0 ? "#ffffff" : "#ffe08a") : "#e2b355");
    if (sticks.current) sticks.current.rotation.x = s < DANCE.roll ? Math.sin(t * 60) * 0.22 : dancing ? Math.sin(t * 13) * 0.25 : 0;
    pairs.forEach(({ current }, i) => current && (current.rotation.y = dancing ? (i ? -1 : 1) * (s - DANCE.roll) * 5 : 0));
    if (beam.current) beam.current.visible = s < DANCE.roll + DANCE.swing;
    if (paper.current) {
      paper.current.visible = dancing;
      paper.current.children.forEach((c, i) => {
        const k = Math.max(0, s - DANCE.roll - (i % 8) * 0.18);
        const [a, w] = [i * 2.4, Math.sqrt((i + 0.5) / 44) * R];
        c.position.set(at[0] + Math.cos(a + k * 0.4) * w, Math.max(0.06, 7 - k * (1.7 + (i % 3) * 0.5)), at[1] + Math.sin(a + k * 0.4) * w);
        c.rotation.set(k * 5 + i, k * 3, i);
      });
    }
  });
  const [sx, sz] = [star[0] - at[0], star[1] - at[1]];
  return (
    <group>
      <group ref={disc} position={[at[0], 0, at[1]]}>
        {/* The wedding's half, and the conference's. */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toonMap(danceTexture())} receiveShadow><circleGeometry args={[R - 0.12, 56]} /></mesh>
        {[1, -1].map((s) => <mesh key={s} geometry={shape} position={[sx * s, 0.026, sz * s]} rotation={[-Math.PI / 2, 0, 0]} material={gold} />)}
        <Static>
          {[1, -1].map((s) => (
            <group key={s}>
              <Bit at={[0, 0.62, s * 0.07]} size={[R * 2 - 0.4, 1.24, 0.1]} c={s > 0 ? stripes("#ffe3ec", "#ffc4d6", 12) : stripes("#7fa6d8", "#93b6e2", 12)} />
            </group>
          ))}
          <Bit at={[0, 1.28, 0]} size={[R * 2 - 0.3, 0.1, 0.34]} c={BRASS} />
        </Static>
        {/* (Too busy with each other to notice.) */}
        <group ref={pairs[0]} position={[3.92, 0, 1.75]}>
          <Static>
            <group position={[-0.42, 0, -0.15]} rotation={[0, 1.2, 0]} scale={1.25}>{bride}</group>
            <group position={[0.43, 0, 0.15]} rotation={[0, -1.9, 0]} scale={1.3}><Person coat="#2a2d48" legs="#2a2d48" tie hair="#2a1a14" /></group>
          </Static>
        </group>
        <group ref={pairs[1]} position={[-3.92, 0, -1.75]}>
          <Static>
            <group position={[0.42, 0, 0.15]} rotation={[0, -1.94, 0]} scale={1.3}><Person coat="#8d99ad" legs="#5a6680" tie face={{ style: "parted", glasses: true }} /></group>
            <group position={[-0.43, 0, -0.15]} rotation={[0, 1.24, 0]} scale={1.3}><Person coat="#5a4a8a" legs="#3a3460" tie hair="#b4562a" /></group>
          </Static>
        </group>
        <group ref={beam} visible={false} position={[sx, 3.5, sz]}><mesh material={light}><cylinderGeometry args={[0.15, 1.1, 7, 28, 1, true]} /></mesh></group>
      </group>
      <group ref={paper} visible={false}>
        {Array.from({ length: 44 }, (_, i) => <mesh key={i} material={toon(["#ff6a8a", "#ffd25a", "#7fd0ff", "#ffffff"][i % 4])}><boxGeometry args={[0.2, 0.02, 0.12]} /></mesh>)}
      </group>
      {/* The band, on their stand: what the bulbs are on. */}
      <group position={bulbs}>
        <Static>
          <Bit at={[0, 0.35, 0]} size={[6.2, 0.7, 3.4]} c={MAHOGANY} />
          <Bit at={[0, 0.72, 0]} size={[6.4, 0.08, 3.6]} c={BRASS} />
          <group position={[-2.1, 0.76, -0.5]} rotation={[0, 0.5, 0]} scale={1.25}><Person coat="#b4342a" legs="#2a2d38" tie reach={0.5} /><Tube at={[0, 1.05, 0.55]} r={0.05} r2={0.24} h={0.9} rot={[-1.2, 0, 0]} c={BRASS} n={14} /></group>
          <group position={[2.1, 0.76, -0.4]} rotation={[0, -0.4, 0]} scale={1.25}><Person coat="#b4342a" legs="#2a2d38" tie hair="#d9a35a" /><Blob at={[0.3, 0.5, 0.2]} r={0.32} scale={[1, 1.3, 0.5]} c="#c9763a" /><Bit at={[0.3, 1.2, 0.2]} size={[0.09, 1.2, 0.08]} c="#5a2a1a" /></group>
          {/* The drums. */}
          <Tube at={[0, 1.4, 0.3]} r={0.62} h={0.5} rot={[Math.PI / 2, 0, 0]} c="#b4342a" n={26} />
          <Tube at={[0, 1.4, 0.58]} r={0.57} h={0.06} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={26} />
          <Tube at={[-0.75, 1.7, 0]} r={0.32} h={0.24} c="#b4342a" n={20} />
          <Tube at={[-0.75, 1.84, 0]} r={0.3} h={0.04} c={CREAM} n={20} />
          <Tube at={[0.95, 2.2, -0.1]} r={0.42} h={0.04} rot={[0.2, 0, -0.2]} c={BRASS} n={22} />
          <Tube at={[0.95, 1.5, -0.1]} r={0.03} h={1.4} c="#d5dee8" n={6} />
          <Bit at={[0, 0.36, 1.78]} size={[4.6, 0.5, 0.16]} c={TEAL} />
        </Static>
        <group position={[0, 0.76, -0.7]} scale={1.3}><Static><Person coat="#b4342a" legs="#2a2d38" tie armless face={{ style: "quiff" }} /></Static></group>
        <group ref={sticks} position={[0, 2.25, -0.6]}>
          {[-0.3, 0.3].map((x) => <group key={x}><Tube at={[x * 1.1, -0.2, 0.3]} r={0.08} h={0.75} rot={[1.15, 0, x]} c="#b4342a" n={10} /><Tube at={[x * 1.5, -0.24, 0.75]} r={0.025} h={0.6} rot={[1.35, 0, x]} c={CREAM} n={6} /></group>)}
        </group>
        {lamps.map((m, i) => <mesh key={i} position={[(i - 2) * 0.85, 0.36, 1.9]} material={m}><sphereGeometry args={[0.2, 14, 10]} /></mesh>)}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

export function LeisurePest({ item }: { item: PestPiece["item"] }) {
  if (item === "towels") {
    return (
      <>
        {[CORAL, SUN, AQUA].map((c, i) => <Bit key={c} at={[0, 0.12 + i * 0.2, 0]} size={[0.74 - i * 0.05, 0.18, 0.4]} c={c} />)}
        <Bit at={[0, 0.98, -0.06]} size={[0.9, 0.36, 0.05]} c={TEAL} />
        <mesh position={[0, 0.98, -0.02]} material={unlit(noticeTexture("towels", 256, 96, [{ text: "TOWELS", size: 54 }]))}><planeGeometry args={[0.84, 0.32]} /></mesh>
      </>
    );
  }
  if (item === "oil") {
    return (
      <>
        <Tube at={[0, 0.36, 0]} r={0.25} r2={0.29} h={0.72} c="#e0a23a" n={20} />
        <Tube at={[0, 0.8, 0]} r={0.09} r2={0.24} h={0.18} c="#e0a23a" n={18} />
        <Tube at={[0, 0.98, 0]} r={0.1} h={0.2} c="#7a4a2a" n={12} />
        <Tube at={[0, 0.36, 0]} r={0.3} h={0.34} c={CREAM} n={20} />
        <Blob at={[0, 0.38, 0.29]} r={0.1} scale={[1, 1.3, 0.3]} c="#5fae5a" />
      </>
    );
  }
  if (item === "cymbal") {
    return (
      <>
        <Tube at={[0, 0.4, 0]} r={0.04} h={0.8} c="#d5dee8" n={8} />
        <Tube at={[0, 0.82, 0]} r={0.5} h={0.05} rot={[0.35, 0, 0]} c={BRASS} n={28} />
        <Blob at={[0, 0.86, 0.02]} r={0.14} scale={[1, 0.6, 1]} c={BRASS} />
      </>
    );
  }
  return null;
}

// ------------------------------------------------------------------ props

export function LeisureProp({ item, l = 3 }: { item: HotelPropPiece["item"]; l?: number }) {
  switch (item) {
    case "lounger":
      return <group scale={1.15}><Lounger towel={AQUA} /></group>;
    case "cocktails":
      return (
        <>
          <Tube at={[0, 0.5, 0]} r={0.08} h={1} c={CREAM} n={10} />
          <Tube at={[0, 0.06, 0]} r={0.42} h={0.12} c={CREAM} n={22} />
          <Tube at={[0, 1, 0]} r={0.55} h={0.08} c={AQUA} n={26} />
          {[["#ff7a5a", 0.2, 0.1], ["#ffd25a", -0.22, -0.08]].map(([c, x, z]) => (
            <group key={c} position={[x as number, 1.04, z as number]}>
              <Tube at={[0, 0.05, 0]} r={0.09} h={0.03} c="#e8fbff" n={12} />
              <Tube at={[0, 0.24, 0]} r={0.14} r2={0.06} h={0.28} c={c as string} n={14} />
              <Tube at={[0.05, 0.5, 0]} r={0.02} r2={0.2} h={0.12} rot={[0, 0, -0.3]} c={stripes(CREAM, CORAL, 4)} n={10} />
            </group>
          ))}
        </>
      );
    case "lifeguard":
      return (
        <>
          {[-0.45, 0.45].flatMap((x) => [-0.4, 0.4].map((z) => <Tube key={`${x}${z}`} at={[x, 0.95, z]} r={0.08} h={1.9} c={CREAM} n={10} />))}
          {[0.5, 1, 1.5].map((y) => <Bit key={y} at={[0, y, 0.44]} size={[0.9, 0.1, 0.1]} c={CREAM} />)}
          <Bit at={[0, 1.95, 0]} size={[1.2, 0.14, 1]} c={CORAL} />
          <Bit at={[0, 2.5, -0.44]} size={[1.2, 1, 0.12]} c={CORAL} />
          <group position={[0, 2.05, 0]} scale={1.2}><Sitting coat={SUN} legs="#e2503e" face={{ style: "quiff" }} /></group>
          <Tube at={[0.12, 2.94, 0.3]} r={0.05} h={0.16} rot={[1.4, 0, 0]} c="#d5dee8" n={8} />
          <Tube at={[0, 4, -0.5]} r={0.05} r2={1.15} h={0.55} c={stripes(CREAM, CORAL, 8)} n={22} />
          <Tube at={[0, 3.2, -0.5]} r={0.04} h={2} c={BRASS} n={8} />
        </>
      );
    case "sunbather":
      return (
        <group scale={1.1} rotation={[0, Math.PI / 2, 0]}>
          <Lounger towel={SUN} />
          <Blob at={[0, 0.78, 0.05]} r={0.44} scale={[0.85, 0.75, 1]} c="#f2a08a" />
          <Blob at={[0, 0.98, -0.72]} r={0.24} c="#f2a08a" />
          <Bit at={[0, 1.06, -0.54]} size={[0.5, 0.05, 0.4]} rot={[0.5, 0, 0]} c="#fffaf0" />
          {[-0.17, 0.17].map((x) => <Tube key={x} at={[x, 0.58, 0.72]} r={0.12} r2={0.1} h={0.8} rot={[Math.PI / 2, 0, 0]} c="#f2a08a" n={12} />)}
          <Bit at={[0, 0.68, 0.4]} size={[0.56, 0.24, 0.3]} c="#e2503e" />
        </group>
      );
    case "stack":
      // (A pile of loungers along z, as long as the gap it's filling.)
      return [0, 1, 2].map((k) => (
        <group key={k} position={[0, k * 0.3, (k % 2) * 0.1]}>
          <Bit at={[0, 0.2, 0]} size={[0.8, 0.09, l]} c={k === 2 ? stripes(CREAM, CORAL, 4) : CREAM} />
          {[-0.34, 0.34].flatMap((x) => [-l / 2 + 0.3, l / 2 - 0.3].map((z) => <Tube key={`${x}${z}`} at={[x, 0.09, z]} r={0.05} h={0.24} c={BRASS} n={8} />))}
        </group>
      ));
    case "hotstones":
      return [[0.72, 0.18, 0, 0.16], [0.56, 0.45, 0.06, 0.15], [0.4, 0.68, -0.04, 0.13], [0.24, 0.87, 0.03, 0.1]].map(([r, y, x, h], i) => <Blob key={i} at={[x, y, 0]} r={r} scale={[1, h / r + 0.02, 0.9]} c={["#5f6b78", "#75818e", "#5a6572", "#8a96a2"][i]} />);
    case "cucumber":
      return (
        <group rotation={[0, 0.5, 0]}>
          <Bit at={[0, 0.3, 0.1]} size={[0.95, 0.6, 1.7]} c="#b9803f" />
          <Bit at={[0, 0.66, 0.1]} size={[0.98, 0.14, 1.72]} c="#ffffff" />
          <Blob at={[0, 0.8, 0.35]} r={0.4} scale={[1, 0.6, 1.8]} c="#bfeee2" />
          <Blob at={[0, 0.92, -0.52]} r={0.24} c="#e8b08a" />
          <Blob at={[0, 0.96, -0.68]} r={0.27} scale={[1, 0.8, 0.8]} c="#ffffff" />
          {[-0.09, 0.09].map((x) => <Tube key={x} at={[x, 1.13, -0.46]} r={0.085} h={0.04} rot={[0.4, 0, 0]} c="#7cc96a" n={14} />)}
        </group>
      );
    case "towelpile":
      return Array.from({ length: 3 }, (_, i) => (
        <group key={i} position={[0, 0, (i - 1) * (l / 3)]}>
          {[0, 1, 2, 3].slice(0, 4 - (i % 2)).map((k) => <Tube key={k} at={[0, 0.16 + k * 0.28, 0]} r={0.16} h={0.8} rot={[0, 0, Math.PI / 2]} c={["#ffffff", "#bfeee2", "#ffffff", "#ffd3c0"][k]} n={14} />)}
        </group>
      ));
    case "toptable":
      return (
        <>
          <Tube at={[0, 0.5, 0]} r={0.84} r2={0.92} h={1} c="#ffffff" n={28} />
          <Tube at={[0, 1.02, 0]} r={0.86} h={0.05} c="#ffd3df" n={28} />
          <Tube at={[0, 1.3, 0]} r={0.12} r2={0.2} h={0.5} c="#e8fbff" n={14} />
          {[0, 1, 2, 3, 4].map((k) => <Blob key={k} at={[Math.cos(k * 1.26) * 0.18, 1.62 + (k % 2) * 0.1, Math.sin(k * 1.26) * 0.18]} r={0.14} c={["#ff8fb0", "#ffffff", "#ffc4d6"][k % 3]} />)}
          {[0.6, 2.5, 4.4].map((a) => <Tube key={a} at={[Math.cos(a) * 0.55, 1.2, Math.sin(a) * 0.55]} r={0.07} r2={0.04} h={0.32} c={SUN} n={12} />)}
        </>
      );
    case "conga":
      return ([[-0.75, "#ff8fb0", true], [0, "#5a4a8a", false], [0.75, "#58b3ad", true]] as const).map(([z, c, dress], i) => (
        <group key={z} position={[0, i % 2 ? 0.12 : 0, z]} rotation={[0.08, i % 2 ? 0.25 : -0.25, i % 2 ? 0.1 : -0.1]} scale={1.2}>
          <Person coat={c} legs="#3a3460" dress={dress} hat={i === 1 ? "bowler" : undefined} hatColour={SUN} reach={0.85} hair={["#d9a35a", "#2a1a14", "#6b4a3a"][i]} />
        </group>
      ));
    case "flipchart":
      return (
        <>
          {[-0.45, 0.45].map((x) => <Tube key={x} at={[x, 0.9, 0.05]} r={0.05} h={1.9} rot={[-0.1, 0, x * -0.2]} c="#d5dee8" n={8} />)}
          <Tube at={[0, 0.9, -0.4]} r={0.05} h={1.9} rot={[0.25, 0, 0]} c="#d5dee8" n={8} />
          <Bit at={[0, 1.55, 0]} size={[1.4, 1.5, 0.08]} c="#fffaf0" />
          <mesh position={[0, 1.55, 0.05]} material={unlit(noticeTexture("sales", 280, 300, [{ text: "Q4", size: 70, colour: "#2a2d38" }, { text: "PUTT", size: 60, colour: "#2f6fd0" }, { text: "MORE", size: 60, colour: "#b4342a" }], "#fffaf0", "#fffaf0"))}><planeGeometry args={[1.3, 1.4]} /></mesh>
        </>
      );
    case "cake":
      return (
        <>
          <Tube at={[0, 0.12, 0]} r={0.8} h={0.24} c={BRASS} n={30} />
          {[0.7, 0.54, 0.38, 0.22].map((r, i) => (
            <group key={r} position={[0, 0.44 + i * 0.42, 0]}>
              <Tube at={[0, 0, 0]} r={r} h={0.4} c={i % 2 ? "#ffd3df" : "#ffffff"} n={28} />
              {Array.from({ length: 9 - i * 2 }, (_, k, a = (k / (9 - i * 2)) * Math.PI * 2) => <Blob key={k} at={[Math.cos(a) * r, -0.17, Math.sin(a) * r]} r={0.08} c="#ff8fb0" />)}
            </group>
          ))}
          {[-0.07, 0.07].map((x) => <Tube key={x} at={[x, 2.02, 0]} r={0.05} h={0.26} c={x < 0 ? "#ffffff" : "#2a2d38"} n={8} />)}
        </>
      );
    default:
      return null;
  }
}

const SPOTS = [[0.13, 0.13], [0.4, 0.12], [0.12, 0.42], [0.32, 0.32]] as const;
/** What's piled up on the banks down here. */
export function LeisureBankTop({ look, on }: { look: HotelPropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.8 + 0.3, 0]}>
      {look === "rings" && (i % 2 ? (
        <Blob at={[0, 0.5, 0]} r={0.5} c={stripes("#ffffff", i === 1 ? "#e2503e" : AQUA, 3)} />
      ) : (
        [0, 1].map((k) => <mesh key={k} position={[0, 0.2 + k * 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon([CORAL, SUN, "#ff8fb0", AQUA][k + i])} castShadow><torusGeometry args={[0.46, 0.2, 10, 24]} /></mesh>)
      ))}
      {look === "towels" && [0, 1, 2, 3].slice(0, 4 - (i % 3)).map((k) => <Bit key={k} at={[0, 0.13 + k * 0.24, 0]} size={[0.95 - k * 0.04, 0.22, 0.7]} rot={[0, k * 0.12, 0]} c={[AQUA, "#ffffff", CORAL, SUN][(k + i) % 4]} />)}
      {look === "pebbles" && (i % 2 ? (
        <>
          <Tube at={[0, 0.4, 0]} r={0.24} h={0.8} c="#fff3d6" n={18} />
          <Blob at={[0, 0.92, 0]} r={0.11} scale={[0.8, 1.6, 0.8]} c={flame} />
        </>
      ) : [0.5, 0.38, 0.26].map((r, k) => <Blob key={r} at={[0, 0.18 + k * 0.27, 0]} r={r} scale={[1, 0.36, 0.9]} c={["#75818e", "#5f6b78", "#8a96a2"][k]} />))}
      {look === "presents" && (() => {
        const s = [1.05, 0.75, 0.8, 0.5][i];
        return (
          <>
            <Bit at={[0, s * 0.4, 0]} size={[s, s * 0.8, s]} c={["#ffc4d6", "#ffffff", "#bfd8f4", "#e7d3ff"][i]} />
            <Bit at={[0, s * 0.4, 0]} size={[s * 0.16, s * 0.83, s * 1.02]} c={BRASS} />
            <Bit at={[0, s * 0.4, 0]} size={[s * 1.02, s * 0.83, s * 0.16]} c={BRASS} />
            {[-1, 1].map((k) => <Blob key={k} at={[k * 0.14, s * 0.88, 0]} r={0.15} scale={[1.2, 0.7, 0.6]} rot={[0, 0, k * 0.4]} c={BRASS} />)}
          </>
        );
      })()}
      {look === "chairs" && [0, 1, 2].slice(0, 3 - (i % 2)).map((k) => (
        <group key={k} position={[0, k * 0.3, 0]}>
          <Bit at={[0, 0.5, 0]} size={[0.62, 0.1, 0.6]} c="#b4342a" />
          <Bit at={[0, 0.95, -0.28]} size={[0.6, 0.7, 0.07]} c={BRASS} />
          {k === 0 && [-0.26, 0.26].flatMap((a) => [-0.25, 0.25].map((c) => <Tube key={`${a}${c}`} at={[a, 0.24, c]} r={0.035} h={0.48} c={BRASS} n={6} />))}
        </group>
      ))}
    </group>
  ));
}
const flame = lamp("#ffc23d");
