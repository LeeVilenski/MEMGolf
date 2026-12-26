"use client";

// How the lobby's own pieces look (holes 4 to 6). What they do to a ball is in
// lobby.ts, and when they do it in clock.ts.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { AirPostPiece, ButterPiece, HotelPropPiece, PestPiece, RevolvingPiece, SyrupPiece, ToasterPiece } from "../holes/hotelTypes";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { DINGS, SLICES, dingsAt, roundBelt, sinceSlice } from "./clock";
import { useCue } from "./cue";
import { hotelFx, hotelLive, sinceHotel, sinceHotelKnock } from "./fx";
import { lamp } from "./lamp";
import { doorAt } from "./lobby";
import { noticeTexture, unlit } from "./textures";
import { along, track, type Track } from "./track";

const CHROME = "#d5dee8";
const pane = (opacity: number, color = "#c8eef5") => new THREE.MeshToonMaterial({ color, transparent: true, opacity, gradientMap: toonGradient(), depthWrite: false, side: THREE.DoubleSide });
/** A pipe that follows a track. */
const pipe = (t: Track, r: number, n = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), t.pts.length * 3, r, n);

// ------------------------------------------------------------------ reception

/** The porter's trolley, with somebody's ball on it. */
export function Trolley({ cases = true }: { cases?: boolean }) {
  return (
    <>
      <Bit at={[0, 0.34, 0]} size={[1.25, 0.12, 0.85]} c={BRASS} />
      <Bit at={[0, 0.41, 0]} size={[1.12, 0.05, 0.74]} c="#b4342a" />
      {[-0.5, 0.5].flatMap((x) => [-0.32, 0.32].map((z) => <Tube key={`${x}${z}`} at={[x, 0.14, z]} r={0.14} h={0.09} rot={[Math.PI / 2, 0, 0]} c="#2a2d38" n={14} />))}
      {[-0.56, 0.56].flatMap((x) => [-0.36, 0.36].map((z) => <Tube key={`${x}${z}p`} at={[x, 1.05, z]} r={0.04} h={1.35} c={BRASS} n={8} />))}
      {[-0.36, 0.36].map((z) => (
        <mesh key={z} position={[0, 1.7, z]} material={toon(BRASS)} castShadow>
          <torusGeometry args={[0.56, 0.04, 8, 20, Math.PI]} />
        </mesh>
      ))}
      <Bit at={[0, 2.24, 0]} size={[0.08, 0.08, 0.8]} c={BRASS} />
      {cases && (
        <>
          <Bit at={[-0.1, 0.62, 0]} size={[0.86, 0.36, 0.6]} c="#2f7f86" />
          <Bit at={[0.05, 0.94, 0.02]} size={[0.7, 0.28, 0.5]} c={CORAL} />
          <Bit at={[-0.1, 1.17, 0]} size={[0.46, 0.2, 0.4]} c="#ffd25a" />
          {[-0.28, 0.2].map((x) => <Bit key={x} at={[x, 0.62, 0]} size={[0.07, 0.38, 0.62]} c={CREAM} />)}
        </>
      )}
    </>
  );
}

const NOTES = 6;
export function AirPost({ piece }: { piece: AirPostPiece }) {
  const [x1, z1, x2, z2] = piece.desk;
  const { foot, end, z, half } = piece.ramp;
  const [mouth] = piece.tube;
  const mid = x1 + 12;
  const H = 1.5;
  const arm = useRef<THREE.Group>(null);
  const bell = useRef<THREE.Group>(null);
  const notes = useRef<THREE.Group>(null);
  const cart = useRef<THREE.Group>(null);
  const lamps = useMemo(() => Array.from({ length: DINGS }, () => lamp()), []);
  const way = useMemo(() => track(piece.tube), [piece]);
  const glass = useMemo(() => pane(0.34), []);
  const shape = useMemo(() => pipe(way, 0.36), [way]);
  const cue = useCue("hotel-4", (n) => n > 0 && play("bell", 0.3, 1175));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const { n, since } = dingsAt(piece, t);
    cue(n);
    // The way up's lit, one lamp after another, for as long as there's a first putt to take.
    const ready = firstPutt() || sinceHotel("posted", t) < 1;
    lamps.forEach((m, i) => m.color.set(ready && (sinceHotel("posted", t) < 1 || Math.floor(t * 5) % (DINGS + 2) === i) ? "#5fe08a" : "#4a3a30"));
    // The guest: a hand up a second before the first ding, then bang, bang, bang, and a sulk.
    const wind = n ? n < DINGS : t % piece.period > piece.period - 0.8;
    if (arm.current) arm.current.rotation.x = ease(arm.current.rotation.x, since < 0.14 ? -0.95 : wind ? -2.5 : -0.2, dt, since < 0.14 ? 40 : 9);
    if (bell.current) bell.current.scale.y = since < 0.12 ? 0.86 : 1;
    notes.current?.children.forEach((c, i) => {
      const u = (t / 5 + i / NOTES) % 1;
      const p = along(way, u);
      c.position.set(p[0], p[1], p[2]);
      c.rotation.set(t * 3 + i, t * 2 + i * 2, 0);
    });
    if (cart.current) {
      const { player, at } = hotelFx.trolley;
      const b = t - at < 3.4 && player >= 0 ? gameRefs.balls.get(player)?.body : undefined;
      cart.current.visible = !!b;
      if (b) {
        const p = b.translation();
        const [ox, oz] = [p.x - cart.current.position.x, p.z - cart.current.position.z];
        if (Math.hypot(ox, oz) > 0.02 && Math.hypot(ox, oz) < 1) cart.current.rotation.y = Math.atan2(-oz, ox);
        cart.current.position.set(p.x, 0, p.z);
      }
    }
  });
  const depth = z2 - z1 - 0.34;
  const long = end - foot;
  const high = mouth[1] - 0.75;
  const tilt = Math.atan2(high, long - 0.5);
  return (
    <group>
      <Static>
        {/* The desk: mahogany, with a marble top. */}
        {[[x1 + 0.17, x2 - 0.17]].map(([a, b]) => (
          <group key={a}>
            <Bit at={[(a + b) / 2, H / 2, (z1 + z2) / 2]} size={[b - a, H, depth]} c={MAHOGANY} />
            {Array.from({ length: Math.max(1, Math.floor((b - a) / 1.9)) }, (_, i, n = Math.max(1, Math.floor((b - a) / 1.9))) => {
              const w = (b - a) / n;
              return [z2 - 0.16, z1 + 0.16].map((zz) => <Bit key={`${i}${zz}`} at={[a + (i + 0.5) * w, 0.86, zz]} size={[w - 0.4, 0.8, 0.06]} c="#a5543a" />);
            })}
          </group>
        ))}
        <Bit at={[(x1 + x2) / 2, H + 0.06, (z1 + z2) / 2]} size={[x2 - x1 - 0.1, 0.12, z2 - z1 - 0.1]} c="#fff7e8" />
        <Bit at={[(x1 + x2) / 2, H - 0.05, (z1 + z2) / 2]} size={[x2 - x1 - 0.2, 0.1, z2 - z1 - 0.2]} c={BRASS} />
        {/* The ramp: suitcases, with a board up them and a rail either side. */}
        <Bit at={[foot + (long - 0.5) / 2, high / 2, z]} size={[Math.hypot(long - 0.5, high), 0.08, half * 2]} rot={[0, 0, tilt]} c="#c98f55" />
        {[0.2, 0.4, 0.6, 0.8].map((u) => <Bit key={u} at={[foot + (long - 0.5) * u, high * u + 0.05, z]} size={[0.12, 0.03, half * 1.5]} rot={[0, 0, tilt]} c={CREAM} />)}
        {[-1, 1].map((s) => <Bit key={s} at={[foot + (long - 0.5) / 2, high / 2 + 0.12, z + s * (half + 0.06)]} size={[Math.hypot(long - 0.5, high), 0.24, 0.1]} rot={[0, 0, tilt]} c={BRASS} />)}
        <Case at={[foot + 1.15, 0, z]} w={0.75} h={0.42} d={half * 2 + 0.16} c="#2f7f86" />
        <Case at={[foot + 1.8, 0, z]} w={0.55} h={0.76} d={half * 2 + 0.16} c={CORAL} />
        {/* The mouth it flies into, on two posts, with its name over it. */}
        {[-1, 1].map((s) => <Tube key={s} at={[end, 1.45, z + s * (half + 0.12)]} r={0.07} h={2.9} c={BRASS} n={10} />)}
        <Tube at={[mouth[0] - 0.1, mouth[1], z]} r={0.62} r2={0.4} h={0.4} rot={[0, 0, Math.PI / 2]} c={BRASS} n={24} />
        <Tube at={[mouth[0] - 0.31, mouth[1], z]} r={0.5} h={0.02} rot={[0, 0, Math.PI / 2]} c="#3a2a24" n={24} />
        <Bit at={[end, 2.75, z]} size={[0.1, 0.66, 1.9]} c={BRASS} />
        <mesh position={[end - 0.06, 2.75, z]} rotation={[0, -Math.PI / 2, 0]} material={unlit(noticeTexture("airmail", 512, 160, [{ text: "AIR MAIL", size: 92 }]))}>
          <planeGeometry args={[1.8, 0.56]} />
        </mesh>
        {/* What the tube's held up by, and its brass collars. */}
        {piece.tube.filter(([, y, zz]) => y > 3 && zz < z2 - 0.3).map(([x, y, zz], i) => <Tube key={i} at={[x, y / 2, zz]} r={0.07} h={y} c={BRASS} n={10} />)}
        {[0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((u) => {
          const p = along(way, u);
          const q = along(way, u + 0.01);
          const flatRun = Math.abs(q[1] - p[1]) < 0.02;
          return (
            <mesh key={u} position={p} rotation={flatRun ? [0, Math.atan2(q[0] - p[0], q[2] - p[2]), 0] : [Math.PI / 2, 0, 0]} material={toon(BRASS)} castShadow>
              <torusGeometry args={[0.4, 0.07, 8, 20]} />
            </mesh>
          );
        })}
        {/* Its mouth, behind the desk. */}
        <group position={[way.pts[way.pts.length - 1][0] + 0.45, 0.42, way.pts[way.pts.length - 1][2]]} rotation={[0, 0, Math.PI / 2]}>
          <Tube at={[0, 0, 0]} r={0.42} r2={0.42} h={0.5} c={BRASS} n={20} />
          <Tube at={[0, 0.26, 0]} r={0.6} r2={0.42} h={0.22} c={BRASS} n={20} />
          <Tube at={[0, 0.375, 0]} r={0.42} h={0.02} c="#3a2a24" n={20} />
        </group>
        {/* The register, a lamp, and a vase. */}
        <Bit at={[mid - 3, H + 0.2, z2 - 1.6]} size={[1.3, 0.14, 0.9]} rot={[0, 0.2, 0]} c="#b4342a" />
        <Bit at={[mid - 3, H + 0.29, z2 - 1.6]} size={[1.18, 0.06, 0.8]} rot={[0, 0.2, 0]} c="#fffaf0" />
        <Tube at={[mid - 5.4, H + 0.55, z2 - 2]} r={0.08} h={0.9} c={BRASS} />
        <Tube at={[mid - 5.4, H + 1.15, z2 - 2]} r={0.3} r2={0.55} h={0.5} c="#8fd6b8" n={20} />
        <Tube at={[mid - 8.4, H + 0.42, z2 - 1.8]} r={0.3} r2={0.2} h={0.7} c="#2f7f86" n={18} />
        {[[0, 0, CORAL], [0.26, 0.1, "#ffd25a"], [-0.24, 0.12, "#ffffff"], [0.05, 0.3, "#f29ac0"], [-0.1, -0.22, CORAL]].map(([a, b, c], i) => <Blob key={i} at={[mid - 8.4 + (a as number), H + 1 + (b as number) * 0.5, z2 - 1.8 + (b as number)]} r={0.22} c={c as string} />)}
      </Static>
      {lamps.map((m, i) => (
        <mesh key={i} position={[foot + 0.2 + i * 0.7, 0.32 + ((0.2 + i * 0.7) / (long - 0.5)) * high, z + half + 0.06]} material={m}>
          <sphereGeometry args={[0.09, 14, 10]} />
        </mesh>
      ))}
      <mesh geometry={shape} material={glass} renderOrder={2} />
      <group ref={notes}>
        {Array.from({ length: NOTES }, (_, i) => <mesh key={i} material={toon(i % 3 ? "#fffaf0" : "#ffd3df")}><boxGeometry args={[0.3, 0.02, 0.2]} /></mesh>)}
      </group>
      {/* The guest, who's been here since breakfast. */}
      <group position={[piece.bell[0] - 0.26, 0.72, piece.bell[2] - 0.72]} scale={1.4}>
        <Person coat="#d9684a" legs="#5a4632" hat="bowler" hatColour="#5a3a24" belly={0.8} armRef={arm} face={{ style: "short", moustache: true }} far={false} />
      </group>
      <group ref={bell} position={[piece.bell[0], H + 0.12, piece.bell[2]]}>
        <Tube at={[0, 0.05, 0]} r={0.36} h={0.1} c="#2a2d38" n={22} />
        <Blob at={[0, 0.1, 0]} r={0.31} scale={[1, 0.85, 1]} c={BRASS} />
        <Tube at={[0, 0.41, 0]} r={0.05} h={0.12} c="#b4342a" />
      </group>
      <group ref={cart} visible={false}><Trolley cases={false} /></group>
    </group>
  );
}

// ------------------------------------------------------------------ the revolving door

export function Revolving({ piece }: { piece: RevolvingPiece }) {
  const [cx, cz] = piece.at;
  const R = piece.radius;
  const H = 2.9;
  const leaves = useRef<THREE.Group>(null);
  const glass = useMemo(() => pane(0.26), []);
  const door = useMemo(() => pane(0.42, "#a8e4ee"), []);
  /** Half of each way in and out, as an angle. */
  const gap = Math.asin((piece.mouth.x2 - piece.mouth.x1) / 2 / R);
  const west = Math.PI * 1.5;
  const cue = useCue("hotel-5", () => play("soft", 0.3));
  useFrame(() => {
    // It stands with its leaves clear of the ways in and out, and only goes round when a ball pushes it.
    const t = gameRefs.physTime;
    const since = Math.min(sinceHotel("whirled", t), sinceHotel("spun", t));
    const a = since < 6 ? doorAt(since, Math.hypot(...hotelFx.v)) : 0;
    if (leaves.current) leaves.current.rotation.y = a + Math.PI / 4;
    cue(Math.floor(a / (Math.PI / 2) + 0.01) % 4);
  });
  const arcs = [[gap, west - gap], [west + gap, Math.PI * 2 - gap]];
  return (
    <group position={[cx, 0, cz]}>
      <Static>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#c9a26a")} receiveShadow>
          <circleGeometry args={[R, 40]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#b4342a")} receiveShadow>
          <ringGeometry args={[0.5, R - 0.45, 40]} />
        </mesh>
        {arcs.map(([a, b]) => (
          <group key={a}>
            {[0.16, H].map((y) => (
              <mesh key={y} position={[0, y, 0]} material={toon(y > 1 ? BRASS : MAHOGANY)} castShadow>
                <cylinderGeometry args={[R + 0.12, R + 0.12, y > 1 ? 0.3 : 0.32, 30, 1, true, a, b - a]} />
              </mesh>
            ))}
            {Array.from({ length: Math.round((b - a) / 0.75) + 1 }, (_, i, n = Math.round((b - a) / 0.75)) => a + ((b - a) * i) / n).map((q) => (
              <Bit key={q} at={[Math.sin(q) * (R + 0.04), H / 2, Math.cos(q) * (R + 0.04)]} size={[0.2, H, 0.2]} rot={[0, q, 0]} c={MAHOGANY} />
            ))}
          </group>
        ))}
        {/* The ring round the top, open so you can see in, and a finial on the post. */}
        <mesh position={[0, H + 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(BRASS)} castShadow>
          <torusGeometry args={[R + 0.06, 0.17, 10, 48]} />
        </mesh>
        {[0, 1].map((k) => <Bit key={k} at={[0, H + 0.1, 0]} size={k ? [0.14, 0.12, R * 2] : [R * 2, 0.12, 0.14]} c={BRASS} />)}
        <Tube at={[0, H / 2, 0]} r={0.2} h={H + 0.3} c={BRASS} n={18} />
        <Blob at={[0, H + 0.42, 0]} r={0.32} c={BRASS} />
        {/* The name over the way in. */}
        <Bit at={[0, H + 0.92, R + 0.05]} size={[5.6, 1.16, 0.16]} c={BRASS} />
        <mesh position={[0, H + 0.92, R + 0.14]} material={unlit(noticeTexture("door", 1024, 192, [{ text: "The Grand Bogey", size: 124, colour: "#fff0b8" }], "#17444c"))}>
          <planeGeometry args={[5.44, 1.02]} />
        </mesh>
      </Static>
      {arcs.map(([a, b]) => (
        <mesh key={a} position={[0, H / 2 + 0.1, 0]} material={glass} renderOrder={2}>
          <cylinderGeometry args={[R + 0.04, R + 0.04, H - 0.4, 30, 1, true, a, b - a]} />
        </mesh>
      ))}
      <group ref={leaves}>
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
            <Static>
              {[0.24, H - 0.32].map((y) => <Bit key={y} at={[0, y, R / 2]} size={[0.13, y < 1 ? 0.42 : 0.2, R - 0.3]} c={MAHOGANY} />)}
              <Bit at={[0, H / 2 - 0.05, R - 0.24]} size={[0.13, H - 0.4, 0.16]} c={MAHOGANY} />
              <Bit at={[0, 1.15, R * 0.6]} size={[0.24, 0.1, 1.3]} c={BRASS} />
            </Static>
            <mesh position={[0, H / 2, R / 2 + 0.05]} material={door} renderOrder={1}>
              <boxGeometry args={[0.04, H - 0.9, R - 0.5]} />
            </mesh>
          </group>
        ))}
        {/* The family who've been in it since Tuesday. */}
        <Static>
          <group position={[1.05, 0.02, 1.05]} rotation={[0, Math.PI * 0.75, 0]} scale={1.15}><Person coat="#6fa8dc" legs="#4a5260" hat="cap" hatColour="#c98f55" /></group>
          <group position={[-1.05, 0.02, -1.05]} rotation={[0, -Math.PI * 0.25, 0]} scale={1.1}><Person coat="#f29ac0" dress hat="bun" /></group>
          <group position={[-0.85, 0.02, 0.85]} rotation={[0, Math.PI * 0.25, 0]} scale={0.75}><Person coat="#ffd25a" legs="#2f7f86" /></group>
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the toaster

const PUFFS = 14;
export function Toaster({ piece }: { piece: ToasterPiece }) {
  const [x1, z1, x2, z2] = piece.body;
  const { x, z1: s1, z2: s2 } = piece.slot;
  const mid = (s1 + s2) / 2;
  const w = x2 - x1;
  const loop = useMemo(() => track(piece.loop, 0.5), [piece]);
  const slices = useRef<THREE.Group>(null);
  const shut = useRef<THREE.Group>(null);
  const smoke = useRef<THREE.Group>(null);
  const hot = useMemo(() => lamp("#ff7a2f"), []);
  const ready = useMemo(() => lamp(), []);
  const haze = useMemo(() => new THREE.MeshBasicMaterial({ color: "#6d6a70", transparent: true, opacity: 0, depthWrite: false }), []);
  const egg = useMemo(() => lamp(), []);
  const hand = useRef<THREE.Group>(null);
  const cue = useCue("hotel-6", (n) => firstPutt() && play(n ? "bell" : "tick", n ? 0.5 : 0.35, n ? 1319 : undefined));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const s = sinceSlice(piece, t);
    // (Pings when it's time to start a putt: it'll get here while there's no toast in the way.)
    const go = s >= piece.go[0] && s <= piece.go[1];
    cue(go ? 1 : 0);
    egg.color.set(!firstPutt() ? "#4a3a30" : go ? "#5fe08a" : "#ff6a4a");
    if (hand.current) hand.current.rotation.z = (((s - piece.go[0]) / piece.every) * -Math.PI * 2);
    const lap = roundBelt(piece);
    slices.current?.children.forEach((c, i) => {
      const u = (((t / lap + i / SLICES) % 1) + 1) % 1;
      const p = along(loop, u);
      const q = along(loop, Math.min(1, u + 0.01));
      c.position.set(p[0], p[1] + 0.03, p[2]);
      c.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]);
    });
    const glow = 0.8 + Math.sin(t * 5) * 0.12 + (hotelLive.jinxed ? 0.4 : 0);
    hot.color.setRGB(1 * glow, 0.42 * glow, 0.12 * glow);
    // (Green while there's room to get in.)
    ready.color.set(firstPutt() && s >= piece.gap[0] - 0.1 && s <= piece.gap[1] ? "#5fe08a" : "#7a3a30");
    if (shut.current) shut.current.scale.y = ease(shut.current.scale.y, firstPutt() || sinceHotel("toasted", t) < 4 || sinceHotel("scraped", t) < 1 ? 0.06 : 1, dt, 9);
    haze.opacity = ease(haze.opacity, hotelLive.jinxed ? 0.5 : 0, dt, 3);
    if (smoke.current) {
      smoke.current.visible = haze.opacity > 0.02;
      const ball = gameRefs.ball?.translation();
      smoke.current.children.forEach((c, i) => {
        const u = (t * 0.16 + i / PUFFS) % 1;
        // Half of it's pouring off the toaster, and the rest is hanging about where you're trying to see.
        if (i % 2 || !ball) c.position.set((x1 + x2) / 2 + Math.sin(i * 2.4) * 1.6 - u * 2.5, 2.4 + u * 3.4, mid + Math.cos(i * 1.7) * 0.9 + u * 1.4);
        else c.position.set(ball.x + Math.sin(i * 1.9 + t * 0.3) * 1.7, 0.75 + u * 1.2, ball.z + Math.cos(i * 1.9 + t * 0.3) * 1.7);
        c.scale.setScalar(0.5 + u * 0.7 + (i % 3) * 0.12);
      });
    }
  });
  const rail = (a: Vec3, b: Vec3) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const turn = Math.atan2(b[0] - a[0], b[2] - a[2]);
    const tilt = -Math.asin((b[1] - a[1]) / l);
    return (
      <group key={`${a}`} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2]} rotation={[0, turn, 0]}>
        <group rotation={[tilt, 0, 0]}>
          <Bit at={[0, 0, 0]} size={[0.62, 0.06, l]} c="#aab6c4" />
          {[-0.34, 0.34].map((s) => <Bit key={s} at={[s, 0.12, 0]} size={[0.06, 0.24, l]} c={CHROME} />)}
        </group>
      </group>
    );
  };
  return (
    <group>
      <Static>
        {/* The casing: chrome, on a coral base. */}
        <Bit at={[(x1 + x2) / 2 + 0.05, 1, z2 - 0.17]} size={[w - 0.1, 2, 0.34]} c={CHROME} />
        <Bit at={[(x1 + x2) / 2 - 0.55, 1, s1 - 0.22]} size={[w - 1.3, 2, 0.3]} c={CHROME} />
        <Bit at={[(x1 + x2) / 2 + 0.05, 0.27, (z1 + s1 - 0.36) / 2 + 0.08]} size={[w - 0.1, 0.54, s1 - 0.4 - z1]} c={CORAL} />
        <Bit at={[x2 - 0.12, 1, mid + 0.1]} size={[0.24, 2, z2 - s1 + 0.1]} c={CHROME} />
        <Bit at={[(x1 + x2) / 2 + 0.05, 2.02, mid + 0.12]} size={[w + 0.06, 0.12, z2 - s1 + 0.4]} c={CHROME} />
        <Bit at={[(x1 + x2) / 2 + 0.05, 0.12, z2 + 0.0]} size={[w, 0.24, 0.1]} c={CORAL} />
        <Bit at={[(x1 + x2) / 2 + 0.05, 1.72, z2 + 0.0]} size={[w, 0.12, 0.08]} c={CORAL} />
        {/* The slot. */}
        {[s1 - 0.1, s2 + 0.1].map((q) => <Bit key={q} at={[x + 0.02, 0.75, q]} size={[0.3, 1.5, 0.2]} c={BRASS} />)}
        <Bit at={[x + 0.02, 1.52, mid]} size={[0.34, 0.24, s2 - s1 + 0.4]} c={BRASS} />
        {/* The belts, and the rollers they go round. */}
        <Bit at={[(x + x2) / 2 - 0.1, 0.05, mid]} size={[w - 0.4, 0.1, s2 - s1]} c="#5a6472" />
        <Bit at={[(x + x2) / 2 - 0.45, 2.3, mid]} size={[w + 0.1, 0.1, s2 - s1]} c="#5a6472" />
        {[[x - 0.5, 2.3], [x2 - 0.5, 2.3]].map(([a, b]) => <Tube key={a} at={[a, b, mid]} r={0.16} h={s2 - s1 + 0.16} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={16} />)}
        {[s1 - 0.02, s2 + 0.02].map((q) => <Bit key={q} at={[(x + x2) / 2 - 0.45, 2.44, q]} size={[w + 0.1, 0.18, 0.06]} c={CHROME} />)}
        <mesh position={[x2 - 1.5, 2.95, z2 - 0.2]} material={unlit(noticeTexture("toaster", 512, 256, [{ text: "The Inferno", size: 78 }, { text: "Never in one go", size: 44, colour: "#ffd98a" }], "#8e2a2a"))}>
          <planeGeometry args={[2.3, 1.15]} />
        </mesh>
        <Bit at={[x2 - 1.5, 2.95, z2 - 0.27]} size={[2.44, 1.29, 0.1]} c={BRASS} />
        {/* The rack out of the back, down to the butter. */}
        {piece.rack.slice(1).map((b, i) => rail(piece.rack[i], b))}
        {[piece.rack[1], piece.rack[2]].map(([a, b, c]) => <Tube key={a} at={[a, b / 2 - 0.1, c]} r={0.07} h={b - 0.2} c={BRASS} />)}
      </Static>
      {/* The egg timer, on a stand next to the lane. */}
      <group position={piece.timer} rotation={[0, -0.48, 0]}>
        <Static>
          <Tube at={[0, 0.45, 0]} r={0.3} r2={0.42} h={0.9} c={CORAL} n={20} />
          <Blob at={[0, 1.45, 0]} r={0.62} scale={[0.9, 1.12, 0.8]} c="#fff6e4" />
          <Tube at={[0, 1.4, -0.45]} r={0.36} h={0.06} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={24} />
          <Tube at={[0, 1.4, -0.47]} r={0.3} h={0.06} rot={[Math.PI / 2, 0, 0]} c="#ffffff" n={24} />
        </Static>
        <group ref={hand} position={[0, 1.4, -0.52]}><Bit at={[0, 0.12, 0]} size={[0.06, 0.26, 0.03]} c="#b4342a" /></group>
        <mesh position={[0, 2.3, 0]} material={egg}><sphereGeometry args={[0.24, 18, 14]} /></mesh>
      </group>
      {/* What it's all about. */}
      {[0.9, 1.9, 2.9, 3.9].map((k) => (
        <mesh key={k} position={[x + k, 1.86, mid]} rotation={[Math.PI / 2, 0, 0]} material={hot}>
          <capsuleGeometry args={[0.07, s2 - s1 - 0.2, 4, 8]} />
        </mesh>
      ))}
      <mesh position={[x + 1.15, 0.85, mid]} rotation={[0, -Math.PI / 2, 0]} material={hot}>
        <planeGeometry args={[s2 - s1, 1.4]} />
      </mesh>
      <mesh position={[x - 0.12, 1.53, mid]} material={ready}>
        <sphereGeometry args={[0.12, 14, 10]} />
      </mesh>
      <group ref={shut} position={[x - 0.02, 1.42, mid]}><Bit at={[0, -0.68, 0]} size={[0.08, 1.36, s2 - s1]} c={CHROME} /></group>
      <group ref={slices}>
        {Array.from({ length: SLICES }, (_, i) => (
          <group key={i}>
            <Bit at={[0, 0, 0]} size={[0.78, 0.15, 0.82]} c={i % 2 ? "#e0a050" : "#c98236"} />
            <Bit at={[0, 0.02, 0]} size={[0.64, 0.15, 0.68]} c={i % 2 ? "#ffe3a8" : "#eebd6e"} />
          </group>
        ))}
      </group>
      <group ref={smoke} visible={false}>
        {Array.from({ length: PUFFS }, (_, i) => <mesh key={i} material={haze}><sphereGeometry args={[1, 12, 8]} /></mesh>)}
      </group>
    </group>
  );
}

/** Maple syrup, from the jug that's gone over. */
export function Syrup({ piece }: { piece: SyrupPiece }) {
  const [x1, z1, x2, z2] = piece.over;
  const [cx, cz] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const shape = useMemo(() => {
    // A puddle right across the lane, with a wavy edge to it.
    const s = new THREE.Shape();
    const [w, l] = [(x2 - x1) / 2, (z2 - z1) / 2];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      s[i ? "lineTo" : "moveTo"](-w + 0.1 - Math.sin(u * 17) * 0.1, -l + u * l * 2);
    }
    for (let i = 40; i >= 0; i--) s.lineTo(w - 0.1 + Math.sin((i / 40) * 14 + 1) * 0.1, -l + (i / 40) * l * 2);
    return new THREE.ShapeGeometry(s);
  }, [x1, x2, z1, z2]);
  const goo = useMemo(() => new THREE.MeshToonMaterial({ color: "#a8560f", transparent: true, opacity: 0.86, gradientMap: toonGradient(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), []);
  const shine = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffd488", transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), []);
  return (
    <group>
      <mesh geometry={shape} material={goo} position={[cx, 0.014, cz]} rotation={[-Math.PI / 2, 0, 0]} />
      {[[-0.8, 1.7, 0.9], [0.5, 0.4, 1.3], [-0.4, -0.9, 0.7], [0.8, -2.1, 0.9]].map(([x, z, l]) => (
        <mesh key={z} material={shine} position={[cx + x, 0.02, cz + z]} rotation={[-Math.PI / 2, 0, 0.5]} scale={[0.09, l / 2, 1]}>
          <circleGeometry args={[1, 20]} />
        </mesh>
      ))}
    </group>
  );
}

export function Butter({ piece }: { piece: ButterPiece }) {
  const l = piece.to[0] - piece.from[0];
  const slab = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const s = sinceHotelKnock("buttered", gameRefs.physTime);
    if (slab.current) slab.current.scale.y = ease(slab.current.scale.y, s < 3 ? 0.06 : 1, dt, s < 3 ? 22 : 2);
  });
  return (
    <group position={[(piece.from[0] + piece.to[0]) / 2, 0, piece.from[1]]}>
      <group ref={slab}>
        <Bit at={[0, 0.36, 0]} size={[l, 0.72, 0.36]} c="#ffd94a" />
        <Bit at={[0, 0.73, 0]} size={[l - 0.1, 0.03, 0.28]} c="#ffec94" />
        {[-0.75, -0.25, 0.25, 0.75].map((k) => <Bit key={k} at={[k * l * 0.5, 0.36, 0]} size={[0.03, 0.735, 0.375]} c="#f0bf2e" />)}
      </group>
      {[-1, 1].map((s) => <Bit key={s} at={[s * (l / 2 - 0.05), 0.34, 0]} size={[0.14, 0.7, 0.44]} c={CHROME} />)}
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

export function LobbyPest({ item }: { item: PestPiece["item"] }) {
  if (item === "porterbell") {
    return (
      <>
        <Tube at={[0, 0.05, 0]} r={0.36} h={0.1} c="#2a2d38" n={22} />
        <Blob at={[0, 0.1, 0]} r={0.31} scale={[1, 0.85, 1]} c={BRASS} />
        <Tube at={[0, 0.41, 0]} r={0.05} h={0.12} c="#b4342a" />
        <mesh position={[0, 0.74, 0]} material={unlit(noticeTexture("porter", 320, 96, [{ text: "PORTER", size: 60 }], "#b4342a"))}>
          <planeGeometry args={[1.05, 0.32]} />
        </mesh>
        <Bit at={[0, 0.74, -0.04]} size={[1.1, 0.37, 0.05]} c={BRASS} />
      </>
    );
  }
  if (item === "pushplate") {
    return (
      <>
        <Bit at={[0, 0.42, 0]} size={[0.8, 0.86, 0.08]} c={BRASS} />
        <mesh position={[0, 0.42, 0.05]} material={unlit(noticeTexture("push", 256, 256, [{ text: "PUSH", size: 84 }, { text: "(harder)", size: 44 }], "#b4342a"))}>
          <planeGeometry args={[0.7, 0.74]} />
        </mesh>
      </>
    );
  }
  if (item === "dial") {
    return (
      <>
        <Tube at={[0, 0.42, 0]} r={0.44} h={0.1} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={26} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = ((i / 10) * 1.6 - 0.8) * Math.PI;
          return <Bit key={i} at={[Math.sin(a) * 0.36, 0.42 + Math.cos(a) * 0.36, 0.06]} size={[0.05, 0.05, 0.02]} c={i > 7 ? "#d0453a" : "#5a6472"} />;
        })}
        <Tube at={[0, 0.42, 0.09]} r={0.2} h={0.14} rot={[Math.PI / 2, 0, 0]} c="#b4342a" n={18} />
        <Bit at={[0.06, 0.5, 0.17]} size={[0.06, 0.26, 0.04]} rot={[0, 0, -0.6]} c={CREAM} />
      </>
    );
  }
  return null;
}

// ------------------------------------------------------------------ props

const CASES = ["#2f7f86", CORAL, "#c98f55", "#ffd25a", "#8a3f2a"];
function Case({ at, w, h, d, c, turn = 0 }: { at: Vec3; w: number; h: number; d: number; c: string; turn?: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Bit at={[0, h / 2, 0]} size={[w, h, d]} c={c} />
      {[-0.28, 0.28].map((k) => <Bit key={k} at={[k * w, h / 2, 0]} size={[0.09, h + 0.02, d + 0.02]} c={CREAM} />)}
      <Bit at={[0, h + 0.04, 0]} size={[0.34, 0.08, 0.1]} c="#5a3a24" />
    </group>
  );
}

/** A plain round thing, for when there are a lot of them. */
export const bead = new THREE.SphereGeometry(1, 7, 5);

/** A palm in a pot: what every lobby has too many of. */
export function PottedPalm({ size = 1, pot = TEAL }: { size?: number; pot?: string }) {
  return (
    <group scale={size}>
      <Tube at={[0, 0.36, 0]} r={0.58} r2={0.42} h={0.72} c={pot} n={22} />
      <Tube at={[0, 0.72, 0]} r={0.63} h={0.12} c={BRASS} n={22} />
      <Tube at={[0, 0.77, 0]} r={0.52} h={0.06} c="#6b4a34" n={18} />
      {[0, 1, 2].map((k) => <Tube key={k} at={[Math.sin(k * 2.1) * 0.12, 1.35, Math.cos(k * 2.1) * 0.12]} r={0.05} r2={0.08} h={1.25} rot={[Math.cos(k * 2.1) * 0.12, 0, -Math.sin(k * 2.1) * 0.12]} c="#a9804e" n={8} />)}
      {Array.from({ length: 13 }, (_, i) => {
        const a = i * 2.4;
        const low = i % 3;
        return (
          <group key={i} position={[0, 1.95 - low * 0.12, 0]} rotation={[0, a, 0]}>
            <mesh geometry={bead} position={[0, 0.16 - low * 0.18, 0.62]} scale={[0.17, 0.045, 0.62]} rotation={[0.3 + low * 0.38, 0, 0]} material={toon(i % 2 ? "#4fae5c" : "#6cc26a")} castShadow />
          </group>
        );
      })}
    </group>
  );
}

export function LobbyProp({ item, l }: { item: HotelPropPiece["item"]; l: number }) {
  switch (item) {
    case "palm":
      return <PottedPalm />;
    case "trolley":
      return <Trolley />;
    case "suitcases":
      return (
        <>
          <Case at={[0, 0, 0]} w={1.35} h={0.5} d={0.9} c={CASES[0]} turn={0.1} />
          <Case at={[0.05, 0.5, 0]} w={1.1} h={0.4} d={0.75} c={CASES[1]} turn={-0.2} />
          <Case at={[-0.05, 0.9, 0.02]} w={0.75} h={0.32} d={0.55} c={CASES[3]} turn={0.35} />
        </>
      );
    case "doorman":
      return (
        <>
          <Tube at={[0, 0.05, 0]} r={0.5} h={0.1} c={BRASS} n={24} />
          <group position={[0, 0.1, 0]} scale={1.35}><Person coat="#1f7a72" over="#1f7a72" legs="#1f7a72" hat="top" hatColour="#17444c" tie far={false} /></group>
        </>
      );
    case "umbrellas":
      return (
        <>
          <Tube at={[0, 0.42, 0]} r={0.52} r2={0.44} h={0.84} c={BRASS} n={22} />
          {[0.2, 0.62].map((y) => <Tube key={y} at={[0, y, 0]} r={0.54} h={0.07} c="#c9973f" n={22} />)}
          <Tube at={[0, 0.845, 0]} r={0.46} h={0.02} c="#3a2a24" n={20} />
          {[["#b4342a", 0], ["#2f7f86", 1.4], ["#ffd25a", 2.7], ["#5a4a8a", 4], ["#2a2d38", 5.2]].map(([c, a]) => (
            <group key={c} position={[Math.sin(a as number) * 0.24, 0.8, Math.cos(a as number) * 0.24]} rotation={[Math.cos(a as number) * 0.16, a as number, -Math.sin(a as number) * 0.16]}>
              <Tube at={[0, 0.3, 0]} r={0.1} r2={0.05} h={0.7} c={c as string} n={10} />
              <Tube at={[0, 0.78, 0]} r={0.03} h={0.3} c="#8a5a34" n={8} />
              <mesh position={[0.08, 0.93, 0]} material={toon("#8a5a34")}><torusGeometry args={[0.08, 0.03, 8, 12, Math.PI]} /></mesh>
            </group>
          ))}
        </>
      );
    case "newspapers":
      return (
        <>
          {[-0.5, 0.5].map((x) => <Bit key={x} at={[x, 0.65, 0]} size={[0.1, 1.3, 0.7]} c={MAHOGANY} />)}
          {[0.25, 0.65, 1.05].map((y, j) => (
            <group key={y} position={[0, y, 0]}>
              <Bit at={[0, -0.06, 0]} size={[0.96, 0.06, 0.7]} c="#a5543a" />
              {[-0.14, 0.14].map((z) => (
                <group key={z} position={[0, 0.13, z]} rotation={[0.25, 0, 0]}>
                  <Bit at={[0, 0, 0]} size={[0.8, 0.34, 0.06]} c={j === 1 ? "#ffd3c0" : "#fffaf0"} />
                  <Bit at={[0, 0.08, 0.035]} size={[0.62, 0.07, 0.01]} c="#3a4250" />
                  <Bit at={[-0.14, -0.06, 0.035]} size={[0.32, 0.12, 0.01]} c="#a7b4c2" />
                </group>
              ))}
            </group>
          ))}
          <Bit at={[0, 1.32, 0]} size={[1.2, 0.08, 0.8]} c={BRASS} />
        </>
      );
    case "cereal":
      return (
        <>
          <Bit at={[0, 0.3, 0]} size={[1.05, 0.6, 0.9]} c={TEAL} />
          <Bit at={[0, 0.62, 0]} size={[1.14, 0.08, 1]} c={BRASS} />
          {[["#e0a050", -0.27], ["#c9683a", 0.27]].map(([c, x]) => (
            <group key={x} position={[x as number, 0.66, 0]}>
              <Tube at={[0, 0.5, 0]} r={0.23} h={0.85} c={c as string} n={18} />
              <Tube at={[0, 0.98, 0]} r={0.25} h={0.14} c={CREAM} n={18} />
              <Tube at={[0, 0.07, 0]} r={0.1} r2={0.16} h={0.14} c={BRASS} n={12} />
            </group>
          ))}
          {/* (It's been leaking.) */}
          {Array.from({ length: 16 }, (_, i) => <mesh key={i} geometry={bead} position={[Math.sin(i * 2.4) * (0.62 + (i % 3) * 0.1), 0.03, Math.cos(i * 2.4) * (0.6 + (i % 4) * 0.08)]} scale={[0.07, 0.035, 0.07]} material={toon(i % 2 ? "#e0a050" : "#c9683a")} />)}
        </>
      );
    case "plates":
      return (
        <>
          <group scale={1.3}><Person coat="#ffffff" legs="#6fa8dc" belly={1} reach={0.9} face={{ style: "short", glasses: true }} far={false} /></group>
          {[-0.34, 0.34].map((x, i) => [0, 1].map((k) => (
            <group key={`${x}${k}`} position={[x, 1.42 + k * 0.3, 0.72]}>
              <Tube at={[0, 0, 0]} r={0.36} r2={0.24} h={0.07} c="#ffffff" n={20} />
              <Blob at={[-0.1, 0.09, 0.05]} r={0.13} scale={[1.4, 0.7, 0.9]} c={k ? "#e0a050" : "#d0653a"} />
              <Blob at={[0.13, 0.08, -0.05]} r={0.12} scale={[1, 0.6, 1]} c={i ? "#ffd25a" : "#ff8a5a"} />
            </group>
          )))}
        </>
      );
    case "marmalade":
      return (
        <>
          <Tube at={[0, 0.05, 0]} r={0.68} h={0.1} c="#ffffff" n={26} />
          {[["#ff9a2f", -0.27, -0.12, 1], ["#d0342a", 0.28, -0.14, 0.85], ["#ffc23d", 0.02, 0.3, 0.75]].map(([c, x, z, s]) => (
            <group key={c} position={[x as number, 0.1, z as number]} scale={s as number}>
              <Tube at={[0, 0.34, 0]} r={0.3} h={0.68} c={c as string} n={18} />
              <Tube at={[0, 0.36, 0]} r={0.31} h={0.3} c={CREAM} n={18} />
              <Tube at={[0, 0.76, 0]} r={0.33} h={0.16} c="#f07a6b" n={18} />
              <Tube at={[0, 0.845, 0]} r={0.27} h={0.02} c="#ffffff" n={18} />
            </group>
          ))}
        </>
      );
    case "rope":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, (s * l) / 2 - s * 0.1]}>
              <Tube at={[0, 0.05, 0]} r={0.24} h={0.1} c={BRASS} n={18} />
              <Tube at={[0, 0.55, 0]} r={0.05} h={1} c={BRASS} n={10} />
              <Blob at={[0, 1.08, 0]} r={0.1} c={BRASS} />
            </group>
          ))}
          {[-0.36, -0.18, 0, 0.18, 0.36].map((k) => <Blob key={k} at={[0, 0.72 + k * k * 1.6, k * l]} r={0.13} scale={[0.7, 0.7, 1]} c="#b4342a" />)}
          {/* (A board under it, so it's plain nothing gets through.) */}
          <Bit at={[0, 0.3, 0]} size={[0.12, 0.5, l - 0.3]} c={TEAL} />
          <Bit at={[0, 0.57, 0]} size={[0.16, 0.05, l - 0.26]} c={BRASS} />
        </>
      );
    default:
      return null;
  }
}

const SPOTS = [[0.13, 0.13], [0.4, 0.12], [0.12, 0.42], [0.32, 0.32]] as const;
/** What's piled up on the lobby's banks. */
export function LobbyBankTop({ look, on }: { look: HotelPropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  if (look === "luggage") return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)}>
      <Case at={[0, 0, 0]} w={1.15 - i * 0.12} h={0.5} d={0.75} c={CASES[i]} turn={i * 0.7 + 0.5} />
      {i < 2 && <Case at={[0, 0.5, 0]} w={0.85} h={0.36} d={0.6} c={CASES[i + 2]} turn={i * 0.7 + 0.8} />}
    </group>
  ));
  if (look === "ferns") return SPOTS.slice(0, 3).map(([x, z], i) => <group key={i} position={on(x, z)}><PottedPalm size={i ? 0.62 : 0.95} pot={i % 2 ? CORAL : "#2f7f86"} /></group>);
  if (look === "papers") return SPOTS.slice(0, 3).map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.5 + 0.7, 0]}>
      {Array.from({ length: 5 - i }, (_, k) => <Bit key={k} at={[0, 0.08 + k * 0.15, 0]} size={[0.95, 0.13, 0.66]} rot={[0, (k % 2) * 0.12, 0]} c={k % 3 === 2 ? "#ffd3c0" : "#fffaf0"} />)}
      <Bit at={[0, 0.4 - i * 0.07, 0]} size={[0.07, 0.82 - i * 0.15, 0.7]} c="#b4342a" />
    </group>
  ));
  if (look === "pastries") return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} scale={i ? 0.8 : 1.05}>
      <Tube at={[0, 0.2, 0]} r={0.12} r2={0.3} h={0.4} c={CREAM} n={16} />
      <Tube at={[0, 0.42, 0]} r={0.62} h={0.06} c={CREAM} n={24} />
      {i % 2
        ? [0, 1, 2, 3, 4].map((k) => <Blob key={k} at={[Math.cos(k * 1.26) * 0.36, 0.58, Math.sin(k * 1.26) * 0.36]} r={0.2} scale={[1, 0.7, 1]} c={["#c9683a", "#f29ac0", "#ffd25a", "#c9683a", "#fff0d0"][k]} />)
        : [0, 1, 2, 3].map((k) => <Blob key={k} at={[Math.cos(k * 1.57) * 0.28, 0.6 + (k === 3 ? 0.2 : 0), Math.sin(k * 1.57) * 0.28]} r={0.27} scale={[1.35, 0.7, 0.75]} rot={[0, k * 1.3, 0]} c={k % 2 ? "#e0a050" : "#d68f3c"} />)}
    </group>
  ));
  return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} scale={i ? 0.8 : 1}>
      <Tube at={[0, 0.2, 0]} r={0.62} r2={0.34} h={0.4} c={i % 2 ? "#6fc3f0" : CREAM} n={22} />
      {[0, 1, 2, 3, 4].map((k) => <Blob key={k} at={[Math.cos(k * 1.26) * 0.32, 0.48, Math.sin(k * 1.26) * 0.32]} r={0.22} c={["#ff9a2f", "#d0342a", "#8ecb5a", "#ffd25a", "#d0342a"][(k + i) % 5]} />)}
      <Blob at={[0, 0.7, 0]} r={0.23} c={["#8ecb5a", "#ff9a2f", "#d0342a", "#ffd25a"][i]} />
    </group>
  ));
}
