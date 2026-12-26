"use client";

// How the upper floors' own pieces look (holes 13 to 15): the missing landing,
// the ledge outside room 14 and the back stairs. What they do to a ball is in upper.ts.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { DrillPiece, HotelPropPiece, MissingPiece, OutsidePiece, PestPiece } from "../holes/hotelTypes";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, Notice, TEAL } from "./bits";
import { sinceHotel } from "./fx";
import { Aura, Sliding, nearing } from "./gates";
import { lamp } from "./lamp";
import { stripesTexture, tulipsTexture } from "./textures";
import { AWNING, BELL, WINCH, bellAt, cradleAt } from "./upper";

const STEEL = "#c9d3de";
const RED = "#d0453a";
const glow = lamp("#ffe2a0");

// ------------------------------------------------------------------ 13

export function Missing({ piece }: { piece: MissingPiece }) {
  const { wall, bellhop, far, chill } = piece;
  const him = useRef<THREE.Group>(null);
  const frost = useRef<THREE.Group>(null);
  const ice = useMemo(() => new THREE.MeshBasicMaterial({ color: "#c4f4ff", transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), []);
  const mid = (g: { x1: number; x2: number }) => (g.x1 + g.x2) / 2;
  const wide = wall.x2 - wall.x1;
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    if (him.current) {
      // He can't believe it. Then he's off to the lift with it, and back to his post.
      const since = sinceHotel("welcomed", t);
      const all = BELL.gasp + BELL.take + BELL.walk + BELL.ding;
      const got = since < all + 1.2;
      const { u } = bellAt(got ? since : 0);
      const [x0, z0, x1, z1] = [mid(bellhop), bellhop.z - 0.7, mid(far), far.z + 0.75];
      him.current.position.set(x0 + (x1 - x0) * u, got ? Math.abs(Math.sin(since * (since < BELL.gasp ? 11 : 7))) * (since < BELL.gasp ? 0.35 : 0.08) : Math.sin(t * 1.6) * 0.04 + 0.05, z0 + (z1 - z0) * u);
      him.current.rotation.y = ease(him.current.rotation.y, got && since > BELL.gasp + BELL.take && since < all ? Math.PI : got ? 0 : Math.sin(t * 0.7) * 0.5, dt, 9);
    }
    if (frost.current) {
      frost.current.rotation.y = t * 0.4;
      ice.opacity = 0.42 + Math.sin(t * 2) * 0.12;
    }
  });
  const paper = toonMap(repeated(tulipsTexture(), 1.4, 0.8));
  const lattice = [-0.8, -0.4, 0, 0.4, 0.8];
  return (
    <group>
      {/* The papered wall: three panels, and somebody's hung the middle one upside down. */}
      <Static>
        {[-1, 0, 1].map((k) => (
          <group key={k} position={[mid(wall) + k * (wide + 0.5), 0.8, wall.z - 0.1]} rotation={[0, 0, k ? 0 : Math.PI]}>
            <mesh material={paper} castShadow receiveShadow><boxGeometry args={[k ? wide + 0.4 : wide, 1.6, 0.14]} /></mesh>
          </group>
        ))}
        <Bit at={[mid(wall), 1.66, wall.z - 0.1]} size={[wide * 3 + 1.6, 0.14, 0.3]} c={CREAM} />
        {[-1.5, -0.5, 0.5, 1.5].map((k) => <Bit key={k} at={[mid(wall) + k * (wide + 0.42), 0.8, wall.z - 0.06]} size={[0.2, 1.6, 0.26]} c={CREAM} />)}
        {/* The arch over where he stands. */}
        {[bellhop.x1 - 0.35, bellhop.x2 + 0.35].map((x) => <Tube key={x} at={[x, 1.35, bellhop.z - 1.7]} r={0.1} h={2.7} c={MAHOGANY} n={12} />)}
        <Bit at={[mid(bellhop), 2.8, bellhop.z - 1.7]} size={[wide + 1.2, 0.54, 0.26]} c={MAHOGANY} />
        <Notice at={[mid(bellhop), 3.36, bellhop.z - 1.64]} w={1.5} h={0.6} k="thirteen" lines={[{ text: "13", size: 66, colour: "#ffd98a" }]} />
      </Static>
      <group ref={him} position={[mid(bellhop), 0, bellhop.z - 0.7]}>
        <group scale={1.35}><Static><Person coat="#8fa3ad" legs="#65737c" hat="pillbox" hatColour="#8fa3ad" skin="#d5e0e2" hair="#b9c4c8" reach={0.2} face={{ style: "parted", moustache: true }} /></Static></group>
      </group>
      {/* The far wall's a flap, from this side. */}
      <Sliding at={[mid(far), 0.42, far.z]} up={-0.95} open={() => nearing(far, 1) < 1.6 || (sinceHotel("welcomed", gameRefs.physTime) > BELL.gasp + BELL.take + BELL.walk - 0.4 && sinceHotel("welcomed", gameRefs.physTime) < 9)}><mesh material={paper} castShadow><boxGeometry args={[far.x2 - far.x1, 0.84, 0.12]} /></mesh></Sliding>
      {/* The cold spot. */}
      <group position={[chill.at[0], 0.012, chill.at[2]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={ice}><circleGeometry args={[chill.radius, 36]} /></mesh>
        <group ref={frost}>{[0, 1, 2].map((k) => <group key={k} rotation={[0, (k * Math.PI) / 3, 0]}><Bit at={[0, 0.008, 0]} size={[chill.radius * 1.6, 0.008, 0.035]} c="#ffffff" /></group>)}</group>
      </group>
      <Aura what="cold" />
      <Lattice at={mid(far)} z={far.z - 0.4} of={lattice} />
    </group>
  );
}
/** (Whoever papered over the far end left the lift's old brass frame round it.) */
const Lattice = ({ at, z, of }: { at: number; z: number; of: number[] }) => (
  <Static>
    {[-1.65, 1.65].map((s) => <Tube key={s} at={[at + s, 1.1, z + 0.5]} r={0.09} h={2.2} c={BRASS} n={10} />)}
    <Bit at={[at, 2.24, z + 0.5]} size={[3.5, 0.2, 0.2]} c={BRASS} />
    {of.map((k) => <Bit key={k} at={[at + k * 1.7, 1.95, z + 0.5]} size={[0.05, 0.5, 0.05]} rot={[0, 0, k]} c={BRASS} />)}
  </Static>
);

// ------------------------------------------------------------------ 14

export function UpperOutside({ piece }: { piece: OutsidePiece }) {
  const { window: w, balcony, cradle, y } = piece;
  const lift = useRef<THREE.Group>(null);
  const ropes = useRef<THREE.Group>(null);
  const him = useRef<THREE.Group>(null);
  const [cx, cz] = [(cradle[0] + cradle[2]) / 2, (cradle[1] + cradle[3]) / 2];
  const wz = (w.z1 + w.z2) / 2;
  const l = cradle[3] - cradle[1];
  useFrame(() => {
    // He's waiting in the gap: then it's across with it, and back again.
    const since = sinceHotel("polished", gameRefs.physTime);
    const all = WINCH.take + WINCH.rub + WINCH.over + WINCH.tip;
    const { up, along } = cradleAt(piece, since < all + 0.6 ? since : since < all + 0.6 + WINCH.over ? all + 0.6 + WINCH.over - since + WINCH.take + WINCH.rub - WINCH.tip : 0);
    const bob = Math.sin(gameRefs.physTime * 1.4) * 0.02;
    lift.current?.position.set(cx, y + up + bob, cz + along);
    if (ropes.current) {
      ropes.current.scale.y = 11 - up;
      ropes.current.position.set(cx, y + up, cz + along);
    }
    if (him.current) him.current.rotation.y = -1.2 + (since > WINCH.take && since < WINCH.take + WINCH.rub ? Math.sin(since * 22) * 0.25 : 0);
  });
  return (
    <group>
      <Static>
        {/* The window, wide open, and its curtains. */}
        {[w.z1 - 0.14, w.z2 + 0.14].map((z) => <Bit key={z} at={[w.x, y + 1.3, z]} size={[0.3, 2.6, 0.22]} c={CREAM} />)}
        <Bit at={[w.x, y + 2.75, wz]} size={[0.44, 0.6, w.z2 - w.z1 + 0.9]} c={CREAM} />
        <Bit at={[w.x - 0.24, y + 3.12, wz]} size={[0.14, 0.12, 4.4]} c={BRASS} />
        {[-1, 1].map((s) => <Bit key={s} at={[w.x - 0.24, y + 1.75, wz + s * 1.55]} size={[0.16, 2.6, 0.8]} c={toonMap(repeated(stripesTexture("#8fc9c4", "#74b5b0"), 3, 1))} />)}
        {/* The gargoyle on the corner. */}
        <group position={[cx + 1.35, y, wz + 1.35]} rotation={[0, -Math.PI * 0.75, 0]}>
          <Bit at={[0, 0.2, -0.3]} size={[1.5, 0.9, 1]} c="#a9a493" />
          <Blob at={[0, 0.95, -0.1]} r={0.52} scale={[1, 0.95, 1.1]} c="#b9b4a2" />
          <Blob at={[0, 0.82, 0.38]} r={0.27} scale={[1.2, 0.8, 1]} c="#c4bfad" />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Tube at={[s * 0.38, 1.5, -0.2]} r={0.02} r2={0.15} h={0.5} rot={[0, 0, -s * 0.4]} c="#a9a493" n={8} />
              <Blob at={[s * 0.2, 1.08, 0.36]} r={0.09} c="#ffe08a" />
              <Bit at={[s * 1, 0.95, -0.5]} size={[1, 0.8, 0.08]} rot={[0, s * 0.5, s * 0.4]} c="#a09b8a" />
            </group>
          ))}
        </group>
        {/* The awning, a couple of floors down. */}
        <Bit at={[cx - 0.9, y - AWNING + 0.1, cz - 1]} size={[4.6, 0.12, 5]} rot={[0, 0, -0.12]} c={toonMap(repeated(stripesTexture("#ffffff", CORAL), 5, 1))} />
        {[-2.3, 2.3].map((z) => <Tube key={z} at={[cx - 0.9, y - AWNING - 0.2, cz - 1 + z]} r={0.05} h={4.6} rot={[0, 0, Math.PI / 2 - 0.12]} c={BRASS} n={8} />)}
        {/* Pigeons. */}
        {[[1.05, 21.2, 0.4], [-0.95, 20.3, 1.8], [1, 11.2, 2.4], [-1, 9.4, 0.6]].map(([dx, z, a]) => (
          <group key={z} position={[cx + dx, y - 0.4, z + balcony.z - 6.5]} rotation={[0, a, 0]}>
            <Bit at={[0, 0.2, 0]} size={[0.8, 0.3, 0.8]} c="#e6d5b0" />
            <Blob at={[0, 0.56, 0]} r={0.2} scale={[0.85, 0.9, 1.4]} c="#8b97ad" />
            <Blob at={[0, 0.8, 0.2]} r={0.12} c="#6f7b94" />
            <Tube at={[0, 0.79, 0.34]} r={0.01} r2={0.035} h={0.1} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={6} />
          </group>
        ))}
      </Static>
      {/* The sash comes down after the first putt. */}
      <Sliding at={[w.x, y + 0.62, wz]} up={1.5} open={firstPutt}>
        <Bit at={[0, 0, 0]} size={[0.1, 1.2, w.z2 - w.z1]} c={lamp("#cdeef6")} />
        {[-0.58, 0, 0.58].map((k) => <Bit key={k} at={[0, k, 0]} size={[0.16, 0.1, w.z2 - w.z1]} c={CREAM} />)}
      </Sliding>
      <Sliding at={[(balcony.x1 + balcony.x2) / 2, y + 0.3, balcony.z]} up={-0.75} open={() => nearing(balcony, 1) < 2 || (sinceHotel("polished", gameRefs.physTime) > WINCH.take + WINCH.rub + 1 && sinceHotel("polished", gameRefs.physTime) < 8)}><Bit at={[0, 0, 0]} size={[balcony.x2 - balcony.x1, 0.6, 0.1]} c={BRASS} /></Sliding>
      <group ref={lift} position={[cx, y, cz]}>
        <Static>
          <Bit at={[0, -0.07, 0]} size={[1.9, 0.13, l]} c="#d9a860" />
          {[-0.95, 0.95].map((x) => (
            <group key={x}>
              <Bit at={[x, 0.75, 0]} size={[0.08, 0.08, l]} c={RED} />
              <Bit at={[x, 0.38, 0]} size={[0.06, 0.06, l]} c={RED} />
              {[-l / 2 + 0.05, 0, l / 2 - 0.05].map((z) => <Bit key={z} at={[x, 0.36, z]} size={[0.08, 0.86, 0.08]} c={RED} />)}
            </group>
          ))}
          {/* Him, his bucket and his squeegee: over to one side. */}
          <Tube at={[0.72, 0.2, 0.7]} r={0.2} r2={0.16} h={0.4} c={STEEL} n={16} />
        </Static>
        <group ref={him} position={[0.72, 0, -0.1]}><group scale={1.2}><Static><Person coat="#6fa8dc" legs="#3f5f86" hat="cap" hatColour="#6fa8dc" reach={0.6} far={false} /></Static></group></group>
      </group>
      <group ref={ropes} position={[cx, y, cz]}>
        {[-1.6, 1.6].map((z) => <mesh key={z} position={[0.95, 0.5, z]} material={toon("#6b5a48")}><cylinderGeometry args={[0.035, 0.035, 1, 6]} /></mesh>)}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ 15

export function Drill({ piece }: { piece: DrillPiece }) {
  const { top, flame, detector, exit } = piece;
  const fire = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const [eye, sign] = useMemo(() => [lamp("#ff4a3a"), lamp("#3f8a5a")], []);
  const flames = useMemo(() => ["#ffd23d", "#ff8a2a", "#ff6a2a", "#ffe89a"].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false })), []);
  const [tz, ez] = [(top.z1 + top.z2) / 2, (exit.z1 + exit.z2) / 2];
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    fire.current?.children.forEach((c, i) => {
      const k = 0.75 + Math.sin(t * 9 + i * 2.3) * 0.25;
      c.scale.set(1, k, 1);
    });
    const alarm = Math.min(...[...gameRefs.balls.values()].map((o) => (o.hotel?.alarm === undefined ? 99 : t - o.hotel.alarm)));
    const open = alarm < piece.unlocked;
    const flash = Math.sin(t * 22) > 0;
    eye.color.set(alarm < 3 ? (flash ? "#ff2a1a" : "#ffd0c8") : Math.sin(t * 2.4) > 0.94 ? "#ff4a3a" : "#7a2a26");
    sign.color.set(open ? (flash ? "#7dffb0" : "#3fd07a") : "#2f7a4c");
    if (door.current) door.current.rotation.y = ease(door.current.rotation.y, open || nearing(exit, 1) < 0.9 ? 1.5 : 0, dt, open ? 16 : 9);
  });
  return (
    <group>
      <Static>
        {/* The doorway to the back stairs. */}
        {[top.z1 + 0.08, top.z2 - 0.08].map((z) => <Bit key={z} at={[top.x, 1.4, z]} size={[0.3, 2.8, 0.24]} c={CREAM} />)}
        <Bit at={[top.x, 2.95, tz]} size={[0.4, 0.5, top.z2 - top.z1 + 0.3]} c={CREAM} />
        <Notice at={[top.x + 0.24, 2.95, tz]} w={2.7} h={0.42} k="stairs" turn={Math.PI / 2} lines={[{ text: "STAFF STAIRS", size: 46 }]} />
        {/* What's alight: a dish of crêpes on the floor, where he's dropped it, and him. */}
        <Tube at={[flame.at[0], 0.012, flame.at[2]]} r={flame.radius + 0.14} h={0.02} c="#8a5a34" n={30} />
        <Tube at={[flame.at[0], 0.022, flame.at[2]]} r={flame.radius} h={0.02} c="#ffb04a" n={30} />
        <group position={[flame.at[0] - 0.2, 0, top.z2 + 1.3]} rotation={[0, Math.PI, 0]} scale={1.45}><Person coat="#2a2d38" legs="#2a2d38" tie reach={0.9} face={{ style: "parted", moustache: true }} far={false} /></group>
        <group position={[flame.at[0] + 1.5, 0, top.z2 + 1.3]}>
          <Bit at={[0, 0.9, 0]} size={[1.5, 0.1, 0.9]} c={BRASS} />
          <Bit at={[0, 0.35, 0]} size={[1.4, 0.08, 0.8]} c={BRASS} />
          {[-0.65, 0.65].flatMap((x) => [-0.35, 0.35].map((z) => <Tube key={`${x}${z}`} at={[x, 0.5, z]} r={0.04} h={1} c={BRASS} n={8} />))}
          <Tube at={[-0.3, 1.25, 0]} r={0.1} r2={0.1} h={0.6} c="#4f8a5a" n={12} />
          <Tube at={[0.35, 1.02, 0]} r={0.34} r2={0.28} h={0.14} c="#e08a4a" n={22} />
        </group>
        {/* The detector, on a beam across the stairs. */}
        {[-1.95, 1.95].map((s) => <Bit key={s} at={[detector.at[0] + s, 1.15, detector.at[2]]} size={[0.16, 2.3, 0.2]} c={STEEL} />)}
        <Bit at={[detector.at[0], 2.32, detector.at[2]]} size={[4.1, 0.16, 0.3]} c={STEEL} />
        <Tube at={[detector.at[0], 2.16, detector.at[2]]} r={0.42} r2={0.5} h={0.2} c="#ffffff" n={26} />
        <Tube at={[detector.at[0], 0.012, detector.at[2]]} r={detector.radius} h={0.012} c="#ffffff" n={30} />
        <Tube at={[detector.at[0], 0.018, detector.at[2]]} r={detector.radius - 0.07} h={0.012} c={RED} n={30} />
        {/* The way out. */}
        {[exit.z1 - 0.1, exit.z2 + 0.1].map((z) => <Bit key={z} at={[exit.x, 1.2, z]} size={[0.34, 2.4, 0.24]} c={TEAL} />)}
        <Bit at={[exit.x, 2.5, ez]} size={[0.38, 0.34, exit.z2 - exit.z1 + 0.5]} c={TEAL} />
        <group position={[exit.x + 1.3, 0, exit.z1 - 2.6]} rotation={[0, 0.3, 0]} scale={1.35}><Person coat="#ff9a3d" legs="#2a2d48" hat="helmet" hatColour="#ffd25a" reach={0.4} far={false} /></group>
      </Static>
      <mesh position={[exit.x - 0.24, 2.86, ez]} material={sign}><boxGeometry args={[0.6, 0.42, 1.9]} /></mesh>
      <Notice at={[exit.x + 0.1, 2.86, ez]} w={1.7} h={0.36} k="exit" turn={Math.PI / 2} back="#1f7a4c" lines={[{ text: "FIRE EXIT", size: 40 }]} />
      <mesh position={[detector.at[0], 2.02, detector.at[2]]} material={eye}><sphereGeometry args={[0.15, 16, 12]} /></mesh>
      <group ref={fire} position={[flame.at[0], 0.02, flame.at[2]]}>
        {Array.from({ length: 11 }, (_, i, a = i * 2.4) => <mesh key={i} position={[Math.cos(a) * (0.08 + i * 0.03), 0.24 - i * 0.008, Math.sin(a) * (0.08 + i * 0.03)]} material={flames[i % 4]}><coneGeometry args={[0.12, 0.62 - i * 0.025, 8]} /></mesh>)}
      </group>
      <group ref={door} position={[exit.x, 0, exit.z1]}><Static><Bit at={[0, 0.7, (exit.z2 - exit.z1) / 2]} size={[0.12, 1.35, exit.z2 - exit.z1 - 0.05]} c="#3f9a62" /><Bit at={[-0.12, 0.62, (exit.z2 - exit.z1) / 2]} size={[0.1, 0.12, 1.6]} c={STEEL} /></Static></group>
      <Sliding at={[top.x, 0.42, tz]} up={-1} open={firstPutt}>
        <Bit at={[0, 0.2, 0]} size={[0.08, 0.16, top.z2 - top.z1 - 0.3]} c={toonMap(repeated(stripesTexture("#ffffff", RED), 8, 1))} />
        <Bit at={[0, -0.14, 0]} size={[0.08, 0.16, top.z2 - top.z1 - 0.3]} c={toonMap(repeated(stripesTexture("#ffffff", RED), 8, 1))} />
      </Sliding>
      <Aura what="lit" />
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

export function UpperPest({ item }: { item: PestPiece["item"] }) {
  if (item === "liftbell") return (
    <>
      <Bit at={[0, 0.5, -0.05]} size={[0.62, 1, 0.1]} c={BRASS} />
      {[0.72, 0.36].map((y, i) => <group key={y}><Tube at={[0, y, 0.03]} r={0.16} h={0.08} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={20} /><Tube at={[0, y + (i ? -0.01 : 0.01), 0.08]} r={0.01} r2={0.08} h={0.12} rot={i ? [Math.PI, 0, 0] : [0, 0, 0]} c={RED} n={3} /></group>)}
    </>
  );
  if (item === "pane") return (
    <>
      <Bit at={[0, 0.62, -0.05]} size={[0.96, 1.2, 0.1]} c={CREAM} />
      <Bit at={[0, 0.62, 0]} size={[0.8, 1.02, 0.06]} c={glow} />
      <Bit at={[0, 0.62, 0.04]} size={[0.8, 0.05, 0.03]} c={CREAM} />
      <Blob at={[-0.18, 0.3, 0.05]} r={0.13} scale={[1.4, 1, 0.4]} c="#8b97ad" />
      <Blob at={[-0.34, 0.44, 0.05]} r={0.08} scale={[1, 1, 0.4]} c="#6f7b94" />
    </>
  );
  if (item === "alarmglass") return (
    <>
      <Bit at={[0, 0.48, -0.04]} size={[0.82, 0.82, 0.16]} c={RED} />
      <Bit at={[0, 0.48, 0.05]} size={[0.46, 0.46, 0.04]} c="#ffffff" />
      <Tube at={[0, 0.48, 0.08]} r={0.12} h={0.05} rot={[Math.PI / 2, 0, 0]} c="#2a2d38" n={18} />
    </>
  );
  return null;
}

// ------------------------------------------------------------------ props

const suitcase = (k: number, y: number, z: number, c: string, s = 1) => (
  <group key={k} position={[(k % 2) * 0.08 - 0.04, y, z]} rotation={[0, (k % 3) * 0.14 - 0.1, 0]} scale={s}>
    <Bit at={[0, 0.2, 0]} size={[0.62, 0.38, 0.95]} c={c} />
    {[-0.28, 0.28].map((q) => <Bit key={q} at={[0, 0.2, q]} size={[0.65, 0.41, 0.08]} c="#7a4a2a" />)}
    <Bit at={[0, 0.43, 0]} size={[0.1, 0.08, 0.26]} c="#5a3a24" />
  </group>
);
const CASES = ["#c98f55", "#2f7f86", "#b4342a", "#ffd25a", "#7a5ac8", "#5f8f8c"];

export function UpperProp({ item, l = 2 }: { item: HotelPropPiece["item"]; l?: number }) {
  switch (item) {
    case "aspidistra":
      return (
        <>
          <Tube at={[0, 0.34, 0]} r={0.5} r2={0.36} h={0.68} c="#2f7f86" n={22} />
          <Tube at={[0, 0.66, 0]} r={0.54} h={0.1} c={BRASS} n={22} />
          {Array.from({ length: 11 }, (_, i, a = i * 2.4) => <Blob key={i} at={[Math.cos(a) * 0.34, 1.1 + (i % 3) * 0.18, Math.sin(a) * 0.34]} r={0.5} scale={[0.26, 1, 0.1]} rot={[Math.sin(a) * 0.5, -a, -0.45]} c={i % 2 ? "#4f9a55" : "#6fb863"} />)}
        </>
      );
    case "bucket":
      return (
        <>
          <Bit at={[0, 0.08, 0]} size={[1, 0.16, 1]} c={MAHOGANY} />
          {[[-0.22, -0.1], [0.24, 0.12]].map(([x, z]) => <group key={x} position={[x, 0.16, z]}><Tube at={[0, 0.32, 0]} r={0.29} r2={0.21} h={0.64} c={RED} n={18} /><Tube at={[0, 0.62, 0]} r={0.25} h={0.05} c="#ead29a" n={18} /><mesh position={[0, 0.68, 0]} material={toon(STEEL)}><torusGeometry args={[0.27, 0.02, 6, 18, Math.PI]} /></mesh></group>)}
        </>
      );
    case "clock":
      return (
        <>
          <Bit at={[0, 0.25, 0]} size={[0.95, 0.5, 0.66]} c="#6b3a24" />
          <Bit at={[0, 1.15, 0]} size={[0.68, 1.4, 0.5]} c={MAHOGANY} />
          <Bit at={[0, 1.15, 0.26]} size={[0.44, 1.1, 0.04]} c="#4a2a1a" />
          <Tube at={[0, 0.95, 0.3]} r={0.14} h={0.05} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={18} />
          <Bit at={[0, 1.3, 0.3]} size={[0.03, 0.6, 0.03]} c={BRASS} />
          <Bit at={[0, 2.2, 0]} size={[0.92, 0.84, 0.62]} c={MAHOGANY} />
          <Tube at={[0, 2.2, 0.32]} r={0.35} h={0.05} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={28} />
          {[[0.3, 0.2], [-1.9, 0.26]].map(([a, h]) => <group key={a} position={[0, 2.2, 0.36]} rotation={[0, 0, a]}><Bit at={[0, h / 2, 0]} size={[0.04, h, 0.02]} c="#2a2d38" /></group>)}
          <Tube at={[0, 2.78, 0]} r={0.02} r2={0.4} h={0.34} c={MAHOGANY} n={4} />
        </>
      );
    case "trunks":
      return Array.from({ length: Math.max(1, Math.round(l / 1)) }, (_, i, n = Math.max(1, Math.round(l / 1))) => [0, 1].slice(0, i % 2 ? 1 : 2).map((k) => suitcase(i * 2 + k, k * 0.42, ((i + 0.5) / n - 0.5) * l, CASES[(i * 2 + k) % 6], k ? 0.85 : 1)));
    case "press":
      return (
        <>
          {[-0.18, 0.1].map((z, i) => <Bit key={z} at={[0, 0.72, z]} size={[1.1, 1.2, 0.12]} rot={[i ? 0.14 : -0.08, 0, 0]} c={i ? "#9a5a38" : MAHOGANY} />)}
          <Bit at={[0, 0.8, -0.04]} size={[0.74, 1.2, 0.08]} c="#5a6680" />
          {[-0.45, 0.45].map((x) => <Bit key={x} at={[x, 0.14, 0]} size={[0.1, 0.12, 0.9]} c={BRASS} />)}
        </>
      );
    case "tea":
      return (
        <>
          <Tube at={[0, 0.34, 0]} r={0.09} r2={0.4} h={0.68} c={MAHOGANY} n={16} />
          <Tube at={[0, 0.7, 0]} r={0.74} h={0.08} c={MAHOGANY} n={28} />
          <Tube at={[0, 0.75, 0]} r={0.62} h={0.03} c="#ffffff" n={28} />
          <Blob at={[-0.12, 0.98, 0]} r={0.24} scale={[1, 0.9, 1]} c={CORAL} />
          <Tube at={[0.18, 1.02, 0]} r={0.03} r2={0.06} h={0.3} rot={[0, 0, -0.9]} c={CORAL} n={8} />
          {[[0.32, 0.3], [-0.2, 0.42]].map(([x, z]) => <group key={x} position={[x, 0.78, z]}><Tube at={[0, 0.01, 0]} r={0.16} h={0.02} c={CORAL} n={16} /><Tube at={[0, 0.09, 0]} r={0.1} r2={0.06} h={0.13} c="#ffffff" n={14} /></group>)}
        </>
      );
    case "hatbox":
      return [-1, 0, 1].map((k) => (
        <group key={k} position={[0, 0, k * (l / 3)]}>
          <Tube at={[0, 0.26, 0]} r={0.34} h={0.52} c={toonMap(repeated(stripesTexture("#ffffff", ["#ff8fb0", "#6fc3f0", "#ffd25a"][k + 1]), 8, 1))} n={24} />
          <Tube at={[0, 0.54, 0]} r={0.37} h={0.12} c={["#ff8fb0", "#6fc3f0", "#ffd25a"][k + 1]} n={24} />
          {k === 0 && <><Tube at={[0, 0.66, 0]} r={0.36} h={0.05} c={CREAM} n={22} /><Blob at={[0, 0.72, 0]} r={0.2} c={CREAM} /><Tube at={[0, 0.72, 0]} r={0.21} h={0.06} c={RED} n={18} /></>}
        </group>
      ));
    case "extinguisher":
      return (
        <>
          <Tube at={[0, 0.62, 0]} r={0.32} h={1.1} c={RED} n={24} />
          <Blob at={[0, 1.16, 0]} r={0.31} scale={[1, 0.5, 1]} c={RED} />
          <Tube at={[0, 1.36, 0]} r={0.08} h={0.2} c="#2a2d38" n={12} />
          <Bit at={[0.12, 1.5, 0]} size={[0.44, 0.07, 0.12]} c="#2a2d38" />
          <Tube at={[0.4, 0.95, 0]} r={0.05} r2={0.05} h={0.9} rot={[0, 0, 0.12]} c="#2a2d38" n={8} />
          <Bit at={[0, 0.66, 0.3]} size={[0.36, 0.5, 0.06]} c={CREAM} />
          <Tube at={[0, 0.05, 0]} r={0.44} h={0.1} c={BRASS} n={22} />
        </>
      );
    case "evacuees":
      // (In what they were in.)
      return ([[-0.36, 0.1, "#ffffff", true, 0.3], [0.38, -0.05, "#8fb8f0", false, -0.4], [0, 0.45, "#ffd3df", true, 0]] as const).map(([x, z, c, dress, a], i) => (
        <group key={i} position={[x, 0, z - 0.15]} rotation={[0, a, 0]} scale={1.25}>
          <Person coat={c} legs={c} dress={dress} hat={i === 2 ? "bun" : undefined} hair={["#6b4a3a", "#8a8a94", "#d9a35a"][i]} reach={i === 1 ? 0.8 : 0.1} />
          {i === 1 && <Blob at={[0, 1.08, 0.5]} r={0.24} scale={[1.1, 0.8, 0.9]} c="#e0a35a" />}
        </group>
      ));
    case "linen":
      return (
        <>
          <Bit at={[0, 0.5, 0]} size={[1.1, 0.8, 0.9]} c={toonMap(repeated(stripesTexture("#ffffff", "#8fc9c4"), 4, 1))} />
          {[-0.5, 0.5].flatMap((x) => [-0.4, 0.4].map((z) => <Tube key={`${x}${z}`} at={[x, 0.8, z]} r={0.04} h={1.6} c={STEEL} n={8} />))}
          {["#ffffff", "#bfe2f7", "#ffffff", "#ffd3df"].map((c, k) => <Bit key={k} at={[0, 0.98 + k * 0.16, 0]} size={[0.95, 0.14, 0.75]} c={c} />)}
        </>
      );
    default:
      return null;
  }
}
