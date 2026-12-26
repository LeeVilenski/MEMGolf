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
import { Person, Sitting } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { BULBS, COUNTS, countAt, floorAt, handUp, tillOpen, tillTurn } from "./clock";
import { useCue } from "./cue";
import { hotelLive } from "./fx";
import { lamp } from "./lamp";
import { rideOf } from "./leisure";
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
  const { mouth, lip, tower, cover } = piece;
  const cloth = useRef<THREE.Group>(null);
  const roller = useRef<THREE.Group>(null);
  const lamps = useMemo(() => Array.from({ length: COUNTS }, () => lamp()), []);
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
  const long = cover[3] - cover[1];
  const ride = rideOf(piece);
  const cue = useCue("hotel-10", (n) => n > 0 && play("blip", n === COUNTS ? 0.7 : 0.45, n === COUNTS ? 2349 : 1760));
  useFrame(() => {
    const t = gameRefs.physTime;
    const left = tillOpen(piece, t);
    const open = left === 0;
    const n = countAt(left);
    cue(n);
    lamps.forEach((m, i) => m.color.set(open ? "#5fe08a" : n > i ? "#ffb43a" : "#4a4a5a"));
    // It takes as long to wind out as the ride does; then it's straight back in again.
    const s = t % piece.period;
    const stay = ride + piece.open + 0.5;
    const out = s < ride ? s / ride : s < stay ? 1 : Math.max(0, 1 - (s - stay) / 1.6);
    if (cloth.current) {
      cloth.current.scale.z = Math.max(0.02, out);
      cloth.current.visible = out > 0.03;
    }
    if (roller.current) roller.current.rotation.x = out * 14;
  });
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
        {/* The cover's roller. */}
        {[cover[0] - 0.3, cover[2] + 0.3].map((x) => <Bit key={x} at={[x, 0.4, cover[3] + 0.3]} size={[0.2, 0.9, 0.6]} c={TEAL} />)}
      </Static>
      {lamps.map((m, i) => <mesh key={i} position={[mx + (i - 1) * 0.5, lip[1] + 2.2, mz - 0.18]} material={m}><sphereGeometry args={[0.15, 14, 10]} /></mesh>)}
      {lamps.map((m, i) => <mesh key={`b${i}`} position={[mx + (i - 1) * 0.5, lip[1] + 2.2, mz + 0.18]} material={m}><sphereGeometry args={[0.15, 14, 10]} /></mesh>)}
      <group ref={roller} position={[(cover[0] + cover[2]) / 2, 0.5, cover[3] + 0.3]}><Tube at={[0, 0, 0]} r={0.3} h={cover[2] - cover[0] + 0.5} rot={[0, 0, Math.PI / 2]} c={stripes(CREAM, AQUA, 6)} n={12} /></group>
      <group ref={cloth} position={[(cover[0] + cover[2]) / 2, 0.08, cover[3]]}>
        <mesh position={[0, 0, -long / 2]} material={toonMap(repeated(stripesTexture("#ffffff", AQUA), 5, 1))} receiveShadow castShadow><boxGeometry args={[cover[2] - cover[0], 0.1, long]} /></mesh>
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
  const lamps = useMemo(() => Array.from({ length: COUNTS }, () => lamp()), []);
  const cue = useCue("hotel-11", (n) => n > 0 && play(n === COUNTS ? "chime" : "thud", 0.45));
  const [one, two] = piece.hands;
  const mids = piece.hands.map((h) => (h.x1 + h.x2) / 2);
  const lean = Math.atan2(mids[1] - mids[0], two.z - one.z);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = tillOpen(piece, t);
    const n = countAt(left);
    cue(n);
    lamps.forEach((m, i) => m.color.set(left === 0 ? "#5fe08a" : n > i ? "#ffb43a" : "#5a6a6a"));
    hands.forEach(({ current }, i) => {
      if (!current) return;
      const up = handUp(piece, i, t) && firstPutt();
      // Chop, chop, chop, turn about (and a bigger one on each count).
      const k = Math.abs(Math.sin((t - (i ? piece.lag : 0)) * Math.PI));
      current.position.y = ease(current.position.y, up ? 1.9 : 0.3 + k * k * k * 0.32, dt, up ? 30 : 26);
    });
  });
  return (
    <group>
      <Static>
        {/* The posts at the head of the table, with the lamps on. */}
        {[-1.3, 1.3].map((s) => <Tube key={s} at={[mids[0] + s - 0.7, 1.15, one.z - 1.2]} r={0.1} h={2.3} c="#b9803f" n={12} />)}
        <Bit at={[mids[0] - 0.7, 2.36, one.z - 1.2]} size={[3, 0.42, 0.24]} c="#b9803f" />
        {/* Him: as wide as the table, and very pleased with his work. */}
        <group position={[mids[1] + 2.5, 0, (one.z + two.z) / 2 - 0.3]} rotation={[0, -Math.PI / 2 + lean, 0]} scale={2.1}>
          <Person coat="#ffffff" legs="#ffffff" belly={0.7} armless face={{ style: "parted", moustache: true }} hair="#3a2a24" far={false} />
          <Bit at={[0, 0.72, 0]} size={[0.5, 0.09, 0.42]} c={TEAL} />
        </group>
      </Static>
      {lamps.map((m, i) => <mesh key={i} position={[mids[0] - 0.7 + (i - 1) * 0.55, 2.36, one.z - 1.36]} material={m}><sphereGeometry args={[0.14, 14, 10]} /></mesh>)}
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
  const lamps = useMemo(() => Array.from({ length: BULBS }, () => lamp()), []);
  const gold = useMemo(() => lamp("#e2b355"), []);
  const cue = useCue("hotel-12", (n) => n === 9 ? play("crash", 0.5) : n === 8 ? play("rattle", 0.8) : n > 0 && play("tick", 0.7));
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    for (let k = 0; k < 10; k++) s.lineTo(Math.sin((k * Math.PI) / 5) * (k % 2 ? 0.34 : 0.82), Math.cos((k * Math.PI) / 5) * (k % 2 ? 0.34 : 0.82));
    return new THREE.ShapeGeometry(s);
  }, []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const left = tillTurn(piece, t);
    const turning = t % piece.period < piece.swing;
    const roll = left <= piece.roll;
    const n = Math.max(0, Math.min(BULBS, Math.floor(BULBS + 1 - left + (piece.roll - 1))));
    cue(turning ? 9 : roll ? 8 : n);
    lamps.forEach((m, i) => m.color.set(roll ? "#5fe08a" : !turning && n > i ? "#ffb43a" : "#4a3a50"));
    gold.color.set(roll ? (Math.sin(t * 30) > 0 ? "#ffffff" : "#ffe08a") : "#e2b355");
    if (disc.current) disc.current.rotation.y = -floorAt(piece, t);
    if (sticks.current) sticks.current.rotation.x = roll ? Math.sin(t * 60) * 0.22 : 0;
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
          {/* (Too busy with each other to notice.) */}
          <group position={[3.5, 0, 1.6]} rotation={[0, 1.2, 0]} scale={1.25}>{bride}</group>
          <group position={[4.35, 0, 1.9]} rotation={[0, -1.9, 0]} scale={1.3}><Person coat="#2a2d48" legs="#2a2d48" tie hair="#2a1a14" /></group>
          <group position={[-3.5, 0, -1.6]} rotation={[0, -1.94, 0]} scale={1.3}><Person coat="#8d99ad" legs="#5a6680" tie face={{ style: "parted", glasses: true }} /></group>
          <group position={[-4.35, 0, -1.9]} rotation={[0, 1.24, 0]} scale={1.3}><Person coat="#5a4a8a" legs="#3a3460" tie hair="#b4562a" /></group>
        </Static>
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
