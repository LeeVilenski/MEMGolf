"use client";

// How the cheap rooms' own pieces look (holes 7 to 9). What they do to a ball
// is in cheapRooms.ts, and when they do it in clock.ts.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BedsPiece, GuestRoomPiece, HotelPropPiece, MinibarPiece, PestPiece } from "../holes/hotelTypes";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { HOPS } from "./cheapRooms";
import { COUNTS, countAt, tillOpen, tillRoll } from "./clock";
import { useCue } from "./cue";
import { hotelFx, hotelLive, sinceHotel } from "./fx";
import { bead } from "./LobbyPieces";
import { lamp } from "./lamp";
import { noticeTexture, stripesTexture, unlit } from "./textures";

/** Three lamps in a row, counting up to something. */
function useLamps() {
  const lamps = useMemo(() => Array.from({ length: COUNTS }, () => lamp()), []);
  const light = (n: number, open: boolean) => lamps.forEach((m, i) => m.color.set(open ? "#5fe08a" : n > i ? "#ffb43a" : "#4a3a50"));
  return { lamps, light };
}
const Lamps = ({ lamps, at }: { lamps: THREE.Material[]; at: Vec3 }) => lamps.map((m, i) => (
  <mesh key={i} position={[at[0] + (i - 1) * 0.42, at[1], at[2]]} material={m}><sphereGeometry args={[0.11, 14, 10]} /></mesh>
));

/** Somebody in bed: head at the north end, on their back. `at`: the middle of them, on top of the mattress. */
function Sleeper({ at, coat, cap = "#fff3d6", size = 1.7 }: { at: Vec3; coat: string; cap?: string; size?: number }) {
  return (
    <group position={[at[0], at[1] + 0.42, at[2] + 0.62 * size]} rotation={[-Math.PI / 2, 0, 0]} scale={size}>
      <Person coat={coat} legs={coat} face={{ style: "short", mood: "asleep", moustache: true }} />
      <mesh position={[0, 1.68, 0]} material={toon(cap)} castShadow><coneGeometry args={[0.17, 0.42, 14]} /></mesh>
      <Blob at={[0, 1.9, 0]} r={0.07} c={CORAL} />
    </group>
  );
}

/** A bed, its head to the north, from one corner to the other. */
export function Bedstead({ x1, z1, x2, z2, top = 1.1, quilt, frame = MAHOGANY }: { x1: number; z1: number; x2: number; z2: number; top?: number; quilt: THREE.Material | string; frame?: string }) {
  const [x, z, w, l] = [(x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1];
  return (
    <group position={[x, 0, z]}>
      <Bit at={[0, 0.34, 0]} size={[w, 0.5, l]} c={frame} />
      <Bit at={[0, top - 0.28, 0]} size={[w - 0.16, 0.5, l - 0.2]} c="#ffffff" />
      <Bit at={[0, top - 0.22, l * 0.16]} size={[w - 0.04, 0.48, l * 0.66]} c={quilt} />
      <Bit at={[0, top + 0.03, -l * 0.15]} size={[w - 0.04, 0.08, l * 0.1]} c="#ffffff" />
      <Bit at={[0, top + 0.45, -l / 2 + 0.05]} size={[w + 0.1, 2.1, 0.2]} c={frame} />
      <Bit at={[0, top + 1.54, -l / 2 + 0.05]} size={[w + 0.3, 0.14, 0.32]} c={BRASS} />
      <Bit at={[0, top - 0.1, l / 2 - 0.03]} size={[w + 0.1, 1.1, 0.18]} c={frame} />
      {[-1, 1].flatMap((s) => [-1, 1].map((k) => <Blob key={`${s}${k}`} at={[(s * w) / 2, k < 0 ? top + 1.72 : top + 0.55, (k * l) / 2]} r={0.17} c={BRASS} />))}
    </group>
  );
}

// ------------------------------------------------------------------ number 7

export function GuestRoom({ piece }: { piece: GuestRoomPiece }) {
  const { door, latch, bed } = piece;
  const mid = (door.x1 + door.x2) / 2;
  const wide = door.x2 - door.x1;
  const leaf = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const guest = useRef<THREE.Group>(null);
  const { lamps, light } = useLamps();
  const glow = useMemo(() => lamp("#ffe0a0"), []);
  const cue = useCue("hotel-7", (n) => n > 0 && play(n === COUNTS ? "creak" : "knock", 0.5));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = tillOpen(piece, t);
    const open = left === 0;
    const n = countAt(left);
    cue(n);
    light(n, open);
    const out = sinceHotel("evicted", t);
    // (Once the shoes are back, that's it: it stays shut.)
    if (leaf.current) leaf.current.rotation.y = ease(leaf.current.rotation.y, (open && firstPutt()) || (out > 0.9 && out < 1.9) ? 1.5 : 0, dt, open ? 26 : 12);
    if (arm.current) arm.current.rotation.x = ease(arm.current.rotation.x, n && !open && left % 1 > 0.82 ? -2.2 : n ? -1.7 : -0.2, dt, 24);
    const b = gameRefs.ball;
    const p = b?.translation();
    const v = b?.linvel();
    if (flap.current) flap.current.rotation.y = ease(flap.current.rotation.y, p && v && v.z > 0.2 && Math.abs(p.z - latch.z + 0.4) < 1.5 && Math.abs(p.x - latch.x1 - 1) < 1.6 ? -1.4 : 0, dt, 18);
    // Breathing; or not, and sat up.
    if (guest.current) {
      const up = out < 2;
      guest.current.rotation.x = ease(guest.current.rotation.x, up ? 1.1 : 0, dt, 12);
      guest.current.scale.y = up ? 1 : 1 + Math.sin(t * 1.9) * 0.05;
    }
    // The lamp by the bed: how loud you're being.
    const loud = p && v && p.z > door.z && p.z < latch.z && p.x > latch.x1 - 1 && p.x < door.x2 + 1 ? Math.hypot(v.x, v.z) / piece.quiet : 0;
    glow.color.set(out < 2 || loud > 1 ? "#ff5a4a" : loud > 0.85 && Math.sin(t * 40) > 0 ? "#ff9a5a" : "#ffe0a0");
  });
  const [x1, z1, x2, z2] = bed;
  return (
    <group>
      <Static>
        {/* The door frame. */}
        {[door.x1 - 0.12, door.x2 + 0.12].map((x) => <Bit key={x} at={[x, 1.45, door.z]} size={[0.26, 2.9, 0.42]} c={CREAM} />)}
        <Bit at={[mid, 2.98, door.z]} size={[wide + 0.7, 0.3, 0.5]} c={CREAM} />
        <Bit at={[mid, 3.16, door.z]} size={[wide + 0.86, 0.1, 0.6]} c={BRASS} />
        {[latch.x1 - 0.1, latch.x2 + 0.1].map((x) => <Bit key={x} at={[x, 1.1, latch.z]} size={[0.22, 2.2, 0.36]} c={CREAM} />)}
        <Bit at={[(latch.x1 + latch.x2) / 2, 2.26, latch.z]} size={[latch.x2 - latch.x1 + 0.56, 0.2, 0.44]} c={BRASS} />
        <Bedstead x1={x1} z1={z1} x2={x2} z2={z2} quilt={toonMap(repeated(stripesTexture("#8c7fd0", "#a79be0"), 5, 1))} />
        <Bit at={[(x1 + x2) / 2, 1.22, z1 + 0.62]} size={[1.9, 0.26, 0.8]} c="#ffffff" />
        <Bit at={[x1 + 0.5, 0.45, z1 - 1]} size={[0.9, 0.9, 0.9]} c={MAHOGANY} />
        <Tube at={[x1 + 0.5, 1.15, z1 - 1]} r={0.07} h={0.5} c={BRASS} />
      </Static>
      <mesh position={[x1 + 0.5, 1.6, z1 - 1]} material={glow}><cylinderGeometry args={[0.22, 0.42, 0.44, 20]} /></mesh>
      <group ref={guest} position={[(x1 + x2) / 2, 1.05, (z1 + z2) / 2 + 0.4]}>
        <Sleeper at={[0, 0, 0.1]} coat="#e9e2ff" size={1.65} />
        <mesh position={[0, 0.12, 0.75]} scale={[1.1, 0.72, 1.15]} material={toon("#9a8fd8")} castShadow><sphereGeometry args={[1, 18, 12]} /></mesh>
      </group>
      <Lamps lamps={lamps} at={[mid, 2.98, door.z - 0.28]} />
      {/* Hinged on the east. */}
      <group ref={leaf} position={[door.x2, 0, door.z]}>
        <Bit at={[-wide / 2, 1.42, 0]} size={[wide, 2.8, 0.12]} c={TEAL} />
        {[0.75, 2.02].map((y) => <Bit key={y} at={[-wide / 2, y, -0.05]} size={[wide - 0.6, y > 1 ? 1.1 : 0.9, 0.08]} c="#2b958b" />)}
        <mesh position={[-wide / 2, 2.05, -0.1]} rotation={[0, Math.PI, 0]} material={unlit(noticeTexture("seven", 160, 160, [{ text: "7", size: 120, colour: "#ffd98a" }]))}><planeGeometry args={[0.66, 0.66]} /></mesh>
        <Blob at={[-wide + 0.24, 1.36, -0.14]} r={0.1} c={BRASS} />
        <mesh position={[-wide + 0.34, 0.98, -0.12]} rotation={[0, Math.PI, 0.1]} material={unlit(noticeTexture("dnd", 160, 260, [{ text: "DO", size: 46 }, { text: "NOT", size: 46 }, { text: "DISTURB", size: 34 }], "#b4342a"))}><planeGeometry args={[0.42, 0.66]} /></mesh>
      </group>
      <group ref={flap} position={[latch.x1, 0, latch.z]}>
        <Bit at={[(latch.x2 - latch.x1) / 2, 1.05, 0]} size={[latch.x2 - latch.x1 - 0.06, 2, 0.1]} c={TEAL} />
        <Blob at={[latch.x2 - latch.x1 - 0.26, 1.05, 0.1]} r={0.1} c={BRASS} />
      </group>
      {/* The boot boy, at the side of the door, with a pair in his other hand. */}
      <group position={[door.x1 - 0.95, 0, door.z + 0.5]} rotation={[0, Math.PI * 0.72, 0]} scale={1.3}>
        <Person coat="#b4342a" legs="#2a2d48" hat="pillbox" hatColour="#b4342a" armRef={arm} />
        <group position={[-0.3, 0.42, 0.12]} scale={0.62}><Shoes /></group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the twin beds

export function Beds({ piece }: { piece: BedsPiece }) {
  const { ramp, first, second, head } = piece;
  const one = { x1: ramp.x + 0.9, x2: first[0] + 2.1, z1: head[2] - 0.1, z2: head[2] + 8 };
  const two = { x1: second[0] - 1.9, x2: second[0] + 2.9, z1: head[2] - 0.1, z2: head[2] + 8 };
  const dad = useRef<THREE.Group>(null);
  const up = useRef<THREE.Group>(null);
  const beds = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const { lamps, light } = useLamps();
  const cue = useCue("hotel-8", (n) => n > 0 && play(n === COUNTS ? "creak" : "whirr", n === COUNTS ? 0.5 : 0.3));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = tillRoll(piece, t);
    const n = countAt(left);
    cue(n);
    light(n, left === 0 && firstPutt() && !hotelLive.jinxed);
    if (dad.current) {
      dad.current.visible = !hotelLive.jinxed;
      dad.current.position.x = ease(dad.current.position.x, left < 0.12 || left > piece.period - piece.free - 0.1 ? second[0] + 1.9 : second[0] + 0.2, dt, 14);
      dad.current.scale.y = 1 + Math.max(0, n && left ? Math.sin((left % 1) * Math.PI) * 0.18 : Math.sin(t * 2) * 0.05);
    }
    if (up.current) up.current.visible = hotelLive.jinxed;
    // The springs give when something lands on them.
    const s = Math.min(sinceHotel("trampolined", t), sinceHotel("flopped", t));
    beds.forEach(({ current }, i) => {
      const k = s - (i ? HOPS.first + HOPS.second : HOPS.first);
      if (current) current.scale.y = k > 0 && k < 1 ? 1 - Math.sin(k * 18) * 0.16 * (1 - k) : 1;
    });
  });
  return (
    <group>
      <group ref={beds[0]}>
        <Static>
          <Bedstead {...one} quilt={toonMap(repeated(stripesTexture("#ff9a7a", "#ffd0b0"), 6, 1))} frame="#d98f4e" />
          {[-0.95, 0.95].map((k) => <Bit key={k} at={[(one.x1 + one.x2) / 2 + k, 1.24, one.z1 + 1]} size={[1.6, 0.3, 0.95]} c="#ffffff" />)}
        </Static>
      </group>
      <group ref={beds[1]}>
        <Static>
          <Bedstead {...two} quilt={toonMap(repeated(stripesTexture("#5fb7c8", "#a4dfe6"), 6, 1))} frame="#d98f4e" />
          {[-1.1, 1.1].map((k) => <Bit key={k} at={[(two.x1 + two.x2) / 2 + k, 1.24, two.z1 + 1]} size={[1.7, 0.3, 0.95]} c="#ffffff" />)}
        </Static>
      </group>
      {/* The turned-down corner: a ramp, up the way the ball comes. */}
      <Static>
        <group position={[ramp.x + 0.75, 0.5, (ramp.z1 + ramp.z2) / 2]} rotation={[0, 0, 0.6]}>
          <Bit at={[0, 0, 0]} size={[1.75, 0.12, ramp.z2 - ramp.z1 - 0.1]} c="#ffffff" />
          {[-0.5, 0, 0.5].map((k) => <Bit key={k} at={[k, 0.065, 0]} size={[0.16, 0.02, ramp.z2 - ramp.z1 - 0.1]} c={CORAL} />)}
        </group>
        {[ramp.z1 - 0.1, ramp.z2 + 0.1].map((z) => (
          <group key={z} position={[ramp.x + 0.06, 0, z]}>
            <Tube at={[0, 0.6, 0]} r={0.11} h={1.2} c="#d98f4e" n={12} />
            <Blob at={[0, 1.26, 0]} r={0.17} c={BRASS} />
          </group>
        ))}
        {/* What the lamps are on: a reading light over dad's bed. */}
        <Bit at={[second[0] + 0.5, 3.06, two.z1 + 0.05]} size={[1.7, 0.4, 0.3]} c={BRASS} />
      </Static>
      <Lamps lamps={lamps} at={[second[0] + 0.5, 3.06, two.z1 + 0.26]} />
      <group ref={dad} position={[second[0] + 0.2, 1.1, second[2]]}>
        <Sleeper at={[0, 0, 0.6]} coat="#ffd25a" cap="#6fc3f0" size={1.75} />
        <mesh position={[0, 0.16, 1.55]} scale={[0.95, 0.74, 1.5]} material={toon("#6cc3d2")} castShadow><sphereGeometry args={[1, 18, 12]} /></mesh>
      </group>
      <group ref={up} visible={false} position={[second[0], 1.1, second[2] + 0.6]} scale={1.75}>
        <group position={[0, -0.35, 0]}><Person coat="#ffd25a" legs="#ffd25a" reach={0.6} face={{ style: "short", moustache: true }} /></group>
        <mesh position={[0, 0.02, 0.55]} scale={[0.6, 0.3, 0.9]} material={toon("#6cc3d2")}><sphereGeometry args={[1, 16, 10]} /></mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the minibar

const LABELS = [["#c9502e", "#ffd98a"], ["#3f8f5a", "#fff3d6"], ["#7a5ac8", "#ffc7dd"]];
function Bottle({ glass, label }: { glass: string; label: string }) {
  return (
    <>
      <Tube at={[0, 0.5, 0]} r={0.34} h={1} c={glass} n={20} />
      <Tube at={[0, 0.48, 0]} r={0.35} h={0.5} c={label} n={20} />
      <Tube at={[0, 1.14, 0]} r={0.12} r2={0.33} h={0.3} c={glass} n={20} />
      <Tube at={[0, 1.42, 0]} r={0.12} h={0.3} c={glass} n={14} />
      <Tube at={[0, 1.6, 0]} r={0.15} h={0.14} c={BRASS} n={14} />
    </>
  );
}

export function Minibar({ piece }: { piece: MinibarPiece }) {
  const { door } = piece;
  const wide = door.x2 - door.x1;
  const mid = (door.x1 + door.x2) / 2;
  const leaf = useRef<THREE.Group>(null);
  const bottles = useRef<THREE.Group>(null);
  const porter = useRef<THREE.Group>(null);
  const { lamps, light } = useLamps();
  const ice = useMemo(() => lamp("#c8f6ff"), []);
  const fell = useRef(-1);
  const cue = useCue("hotel-9", (n) => n > 0 && play(n === COUNTS ? "chime" : "soft", 0.5));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = tillOpen(piece, t);
    const open = left === 0;
    const n = countAt(left);
    cue(n);
    light(n, open);
    if (leaf.current) leaf.current.rotation.y = ease(leaf.current.rotation.y, open && firstPutt() ? -1.6 : 0, dt, open ? 24 : 12);
    // He shuffles up to it, a step at a time.
    if (porter.current) porter.current.position.x = ease(porter.current.position.x, door.x2 + 0.75 + (open || n === COUNTS ? 0 : (COUNTS - n) * 0.5), dt, 9);
    // Whichever's been knocked goes over. (They're all stood up again for the next one to tee off.)
    if (firstPutt()) fell.current = -1;
    else if (fell.current < 0 && hotelFx.billed >= 0 && gameRefs.ball) {
      const p = gameRefs.ball.translation();
      const near = piece.bottles.map(([x, z]) => Math.hypot(p.x - x, p.z - z));
      const least = Math.min(...near);
      fell.current = least < 1.6 ? near.indexOf(least) : 9;
    }
    bottles.current?.children.forEach((c, i) => {
      const flat = fell.current === i;
      c.rotation.z = ease(c.rotation.z, flat ? (i % 2 ? -1.57 : 1.57) : 0, dt, 9);
      c.position.y = ease(c.position.y, flat ? 0.34 : 0, dt, 9);
    });
  });
  const [, z1] = piece.shelf;
  const at = (z: number) => piece.bottles[0][0] + 0.92 + ((piece.bottles[2][0] - piece.bottles[0][0]) * (z - piece.bottles[0][1])) / (piece.bottles[2][1] - piece.bottles[0][1]);
  const lean = Math.atan2(at(z1) - at(door.z), z1 - door.z) + Math.PI;
  const run = door.z - z1;
  return (
    <group>
      <Static>
        {/* The front of the fridge. */}
        {[door.x1 - 0.2, door.x2 + 0.2].map((x) => <Bit key={x} at={[x, 1.35, door.z - 0.1]} size={[0.4, 2.7, 0.7]} c="#f4f8fb" />)}
        <Bit at={[mid, 2.86, door.z - 0.1]} size={[wide + 0.8, 0.5, 0.7]} c="#f4f8fb" />
        <mesh position={[mid, 3.5, door.z + 0.2]} material={unlit(noticeTexture("minibar", 640, 150, [{ text: "MINIBAR", size: 104, colour: "#ffd98a" }], "#17444c"))}><planeGeometry args={[2.9, 0.68]} /></mesh>
        <Bit at={[mid, 3.5, door.z + 0.13]} size={[3.02, 0.8, 0.1]} c={BRASS} />
      </Static>
      {/* Lit along both sides. */}
      {[-1.42, 1.42].map((s) => (
        <mesh key={s} position={[at((door.z + z1) / 2) + s, 0.5, (door.z + z1) / 2]} rotation={[0, lean, 0]} material={ice}><boxGeometry args={[0.08, 0.08, run]} /></mesh>
      ))}
      <Lamps lamps={lamps} at={[mid, 2.86, door.z + 0.28]} />
      <group ref={leaf} position={[door.x1, 0, door.z]}>
        <Bit at={[wide / 2, 1.3, 0]} size={[wide, 2.56, 0.2]} c="#8fd9d0" />
        <Bit at={[wide / 2, 1.3, -0.11]} size={[wide - 0.2, 2.3, 0.06]} c="#f4f8fb" />
        <Bit at={[wide - 0.3, 1.4, 0.18]} size={[0.12, 1, 0.14]} c={BRASS} />
        {[["#ff7a6b", 0.7, 1.9], ["#ffd25a", 1.2, 1.5], ["#7a5ac8", 0.8, 1.0]].map(([c, x, y]) => <Bit key={c} at={[x as number, y as number, 0.12]} size={[0.24, 0.24, 0.05]} rot={[0, 0, 0.3]} c={c as string} />)}
      </group>
      <group ref={bottles}>
        {piece.bottles.map(([x, z], i) => <group key={i} position={[x, 0, z]}><Static><Bottle glass={LABELS[i][0]} label={LABELS[i][1]} /></Static></group>)}
      </group>
      {/* The night porter, in his slippers. */}
      <group ref={porter} position={[door.x2 + 2, 0, door.z - 0.5]} rotation={[0, -0.7, 0]} scale={1.35}>
        <Person coat="#5a4a8a" legs="#2a2d48" hat="cap" hatColour="#5a4a8a" belly={1} reach={0.45} />
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

export function RoomPest({ item }: { item: PestPiece["item"] }) {
  if (item === "boots") return <group scale={1.15}><Shoes /></group>;
  if (item === "alarm") {
    return (
      <>
        <Tube at={[0, 0.44, 0]} r={0.36} h={0.22} rot={[Math.PI / 2, 0, 0]} c="#e2503e" n={26} />
        <Tube at={[0, 0.44, 0.09]} r={0.29} h={0.08} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={26} />
        <Bit at={[0, 0.52, 0.14]} size={[0.04, 0.2, 0.02]} c="#2a2d38" />
        <Bit at={[0.07, 0.44, 0.14]} size={[0.16, 0.04, 0.02]} c="#2a2d38" />
        {[-0.22, 0.22].map((x) => (
          <group key={x}>
            <Blob at={[x, 0.84, 0]} r={0.16} scale={[1, 0.8, 1]} c={BRASS} />
            <Tube at={[x, 0.06, 0]} r={0.05} h={0.16} c={BRASS} />
          </group>
        ))}
      </>
    );
  }
  if (item === "bill") {
    return (
      <>
        <Bit at={[0, 0.5, 0]} size={[0.8, 1, 0.06]} c={MAHOGANY} />
        <mesh position={[0, 0.5, 0.05]} material={unlit(noticeTexture("tab", 256, 320, [{ text: "ROOM 9", size: 44, colour: "#2a2d38" }, { text: "water  £9", size: 34, colour: "#5a4a5a" }, { text: "nuts  £14", size: 34, colour: "#5a4a5a" }, { text: "TOTAL", size: 40, colour: "#b4342a" }, { text: "Lots", size: 52, colour: "#b4342a" }], "#fffaf0"))}><planeGeometry args={[0.68, 0.86]} /></mesh>
        <Bit at={[0, 0.98, 0.06]} size={[0.3, 0.12, 0.08]} c={BRASS} />
      </>
    );
  }
  return null;
}

// ------------------------------------------------------------------ props

/** A pair of gentleman's shoes. */
export function Shoes({ c = "#6a3a24" }: { c?: string }) {
  return [-0.15, 0.15].map((x) => (
    <group key={x} position={[x, 0, 0]}>
      <Blob at={[0, 0.13, 0.14]} r={0.14} scale={[0.85, 0.85, 1.7]} c={c} />
      <Tube at={[0, 0.2, -0.1]} r={0.1} r2={0.13} h={0.26} c={c} n={14} />
      <Bit at={[0, 0.03, 0.05]} size={[0.24, 0.06, 0.56]} c="#2a1a14" />
    </group>
  ));
}

export function RoomProp({ item }: { item: HotelPropPiece["item"] }) {
  switch (item) {
    case "shoes":
      return (
        <>
          <Bit at={[0, 0.03, 0]} size={[1.15, 0.06, 0.95]} c="#f4cf8e" />
          <group position={[-0.24, 0.06, 0]} scale={1.25}><Shoes /></group>
          <group position={[0.34, 0.06, 0.02]} scale={0.95}><Shoes c="#b4342a" /></group>
        </>
      );
    case "tray":
      return (
        <>
          <Tube at={[0, 0.06, 0]} r={0.64} h={0.08} c="#d5dee8" n={28} />
          <Tube at={[-0.12, 0.13, 0.05]} r={0.42} h={0.05} c="#ffffff" n={26} />
          <Blob at={[-0.12, 0.17, 0.05]} r={0.36} scale={[1, 0.95, 1]} c="#d5dee8" />
          <Blob at={[-0.12, 0.54, 0.05]} r={0.07} c={BRASS} />
          <Tube at={[0.38, 0.28, -0.16]} r={0.13} r2={0.17} h={0.38} c="#ffd3c0" n={16} />
          <Tube at={[0.36, 0.19, 0.28]} r={0.12} r2={0.08} h={0.16} c="#ffffff" n={14} />
        </>
      );
    case "iceman":
      return (
        <group scale={1.35}>
          <Person coat="#8fd9d0" legs="#8fd9d0" reach={0.85} belly={0.6} face={{ style: "short", glasses: true }} far={false} />
          <Tube at={[0, 0.98, 0.52]} r={0.24} r2={0.19} h={0.36} c="#d5dee8" n={20} />
          <Tube at={[0, 1.15, 0.52]} r={0.2} h={0.03} c="#3a4250" n={18} />
        </group>
      );
    case "teddy":
      return (
        <>
          <Blob at={[0, 0.48, 0]} r={0.5} scale={[1, 1, 0.9]} c="#d19a5a" />
          <Blob at={[0, 0.44, 0.24]} r={0.33} scale={[1, 1.05, 0.75]} c="#f0cf98" />
          <Blob at={[0, 1.14, 0.03]} r={0.38} c="#d19a5a" />
          <Blob at={[0, 1.05, 0.33]} r={0.17} scale={[1.1, 0.85, 0.8]} c="#f0cf98" />
          <Blob at={[0, 1.11, 0.46]} r={0.06} c="#3a2a24" />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Blob at={[s * 0.3, 1.44, 0]} r={0.14} c="#d19a5a" />
              <Blob at={[s * 0.14, 1.22, 0.34]} r={0.05} c="#3a2a24" />
              <Blob at={[s * 0.5, 0.62, 0.14]} r={0.16} scale={[1, 1.7, 1]} rot={[0.4, 0, s * 0.6]} c="#d19a5a" />
              <Blob at={[s * 0.3, 0.16, 0.42]} r={0.18} scale={[1, 0.9, 1.5]} c="#d19a5a" />
              <Blob at={[s * 0.3, 0.17, 0.68]} r={0.1} scale={[1, 1, 0.3]} c="#f0cf98" />
              <Blob at={[s * 0.14, 0.82, 0.34]} r={0.12} scale={[1.2, 0.8, 0.5]} c="#e2503e" />
            </group>
          ))}
        </>
      );
    case "openCase":
      return (
        <>
          <Bit at={[0, 0.24, 0.12]} size={[1.35, 0.48, 0.95]} c="#2f7f86" />
          <Bit at={[0, 0.5, 0.12]} size={[1.2, 0.06, 0.8]} c={CREAM} />
          <Bit at={[0, 0.78, -0.42]} size={[1.35, 0.95, 0.16]} rot={[-0.25, 0, 0]} c="#2f7f86" />
          <Bit at={[0, 0.78, -0.32]} size={[1.2, 0.8, 0.05]} rot={[-0.25, 0, 0]} c={CREAM} />
          <Bit at={[-0.3, 0.6, 0.1]} size={[0.5, 0.16, 0.6]} rot={[0, 0.2, 0]} c="#ff9a7a" />
          <Bit at={[0.28, 0.62, 0.18]} size={[0.5, 0.2, 0.5]} rot={[0, -0.3, 0]} c="#ffd25a" />
          <Bit at={[0.5, 0.42, 0.6]} size={[0.26, 0.5, 0.05]} rot={[0.2, 0, 0.1]} c="#ffffff" />
        </>
      );
    case "slippers":
      return [-0.24, 0.24].map((x) => (
        <group key={x} position={[x, 0, x * 0.5]} rotation={[0, x, 0]}>
          <Bit at={[0, 0.06, 0]} size={[0.34, 0.1, 0.92]} c="#8a5a6a" />
          <Blob at={[0, 0.16, 0.2]} r={0.24} scale={[0.85, 0.9, 1.15]} c="#ff8fb0" />
          <Blob at={[0, 0.38, 0.32]} r={0.12} c="#ffffff" />
        </group>
      ));
    case "champagne":
      return (
        <>
          <Tube at={[0, 0.5, 0]} r={0.62} r2={0.46} h={0.9} c="#d5dee8" n={26} />
          <Tube at={[0, 0.94, 0]} r={0.68} h={0.08} c={BRASS} n={26} />
          {Array.from({ length: 9 }, (_, i) => <Bit key={i} at={[Math.sin(i * 2.4) * 0.38, 0.98, Math.cos(i * 2.4) * 0.38]} size={[0.22, 0.2, 0.22]} rot={[i, i * 2, 0]} c={i % 2 ? "#e8fbff" : "#bfeaf5"} />)}
          <group position={[0.08, 0.7, 0]} rotation={[0.1, 0, -0.35]}>
            <Tube at={[0, 0.3, 0]} r={0.17} h={0.7} c="#2f6a48" n={16} />
            <Tube at={[0, 0.78, 0]} r={0.07} r2={0.17} h={0.3} c="#2f6a48" n={16} />
            <Tube at={[0, 1.02, 0]} r={0.085} h={0.32} c={BRASS} n={14} />
          </group>
        </>
      );
    case "spike":
      return (
        <>
          <Tube at={[0, 0.06, 0]} r={0.46} h={0.12} c={MAHOGANY} n={22} />
          <Tube at={[0, 0.7, 0]} r={0.02} r2={0.05} h={1.3} c="#d5dee8" n={8} />
          {[0, 1, 2, 3, 4, 5].map((k) => <Bit key={k} at={[0.02 * k, 0.2 + k * 0.14, 0]} size={[0.5, 0.03, 0.74]} rot={[0.08 * (k % 2), k * 0.5, 0.06]} c={k % 3 === 1 ? "#ffd3df" : "#fffaf0"} />)}
        </>
      );
    default:
      return null;
  }
}

const SPOTS = [[0.13, 0.13], [0.4, 0.12], [0.12, 0.42], [0.32, 0.32]] as const;
/** What's piled up on the banks upstairs. */
export function RoomBankTop({ look, on }: { look: HotelPropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  if (look === "toys") return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.8 + 0.3, 0]}>
      {i === 1 ? (
        <>
          <Blob at={[0, 0.5, 0]} r={0.5} c="#e2503e" />
          <mesh position={[0, 0.5, 0]} rotation={[0.5, 0, 0.3]} material={toon("#fff3d6")}><torusGeometry args={[0.47, 0.07, 8, 28]} /></mesh>
        </>
      ) : [0, 1, 2].slice(0, 3 - (i % 3)).map((k) => <Bit key={k} at={[k === 1 ? 0.3 : -0.2 + k * 0.12, k === 2 ? 0.78 : 0.27, k === 1 ? 0.28 : 0]} size={[0.52, 0.52, 0.52]} rot={[0, k * 0.5, 0]} c={["#ffd25a", "#6fc3f0", "#ff9a7a", "#8ecb5a"][(k + i) % 4]} />)}
    </group>
  ));
  // (Snacks: a big triangular bar, tins of nuts and a tube of crisps.)
  return SPOTS.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.9 + 0.4, 0]}>
      {i % 2 ? (
        <>
          <Tube at={[0, 0.3, 0]} r={0.38} h={0.6} c={i === 1 ? "#4f7fd0" : "#e2503e"} n={22} />
          <Tube at={[0, 0.62, 0]} r={0.4} h={0.06} c={BRASS} n={22} />
          <Tube at={[0, 0.3, 0]} r={0.39} h={0.24} c="#ffe08a" n={22} />
          {[0, 1, 2].map((k) => <mesh key={k} geometry={bead} position={[k * 0.18 - 0.2, 0.05, 0.52]} scale={[0.12, 0.08, 0.08]} material={toon("#d9a35a")} />)}
        </>
      ) : (
        <>
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#ffd25a")} castShadow><cylinderGeometry args={[0.44, 0.44, 1.5, 3]} /></mesh>
          {[-0.45, 0.45].map((k) => <mesh key={k} position={[0, 0.24, k]} rotation={[Math.PI / 2, 0, 0]} material={toon("#e2503e")}><cylinderGeometry args={[0.45, 0.45, 0.2, 3]} /></mesh>)}
        </>
      )}
    </group>
  ));
}
