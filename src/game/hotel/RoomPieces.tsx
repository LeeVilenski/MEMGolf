"use client";

// How the cheap rooms' own pieces look (holes 7 to 9). What they do to a ball
// is in cheapRooms.ts, and when they do it in clock.ts.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BedsPiece, GuestRoomPiece, HotelPropPiece, MinibarPiece, PestPiece } from "../holes/hotelTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../sfx";
import { ease } from "../space/bits";
import { useGame } from "../store";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { repeated } from "../textures";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { HOPS, TOPPLE, WALK, fromRoom, shuffle, walkOf } from "./cheapRooms";
import { useCue } from "./cue";
import { hotelFx, hotelLive, sinceHotel } from "./fx";
import { bead } from "./LobbyPieces";
import { lamp } from "./lamp";
import { noticeTexture, stripesTexture, unlit } from "./textures";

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

/** A slipper, toe to +z, with room in it for a ball. */
function Slipper() {
  return (
    <>
      <Bit at={[0, 0.03, 0]} size={[0.5, 0.06, 0.86]} c="#5a3a6a" />
      <Bit at={[0, 0.07, -0.08]} size={[0.42, 0.03, 0.66]} c="#ffe9c4" />
      {[-0.245, 0.245].map((x) => <Bit key={x} at={[x, 0.12, 0.02]} size={[0.06, 0.18, 0.78]} c="#7a5ac8" />)}
      <Blob at={[0, 0.17, 0.33]} r={0.27} scale={[1, 0.95, 0.5]} c="#7a5ac8" />
      <Blob at={[0, 0.42, 0.36]} r={0.09} c="#ffd98a" />
    </>
  );
}

export function GuestRoom({ piece }: { piece: GuestRoomPiece }) {
  const { door, latch, bed, boards, line, ramp, rails, slippers } = piece;
  const mid = (door.x1 + door.x2) / 2;
  const wide = door.x2 - door.x1;
  const leaf = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const guest = useRef<THREE.Group>(null);
  const walker = useRef<THREE.Group>(null);
  const feet = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const glow = useMemo(() => lamp("#ffe0a0"), []);
  const cue = useCue("hotel-7", () => play("soft", 0.16));
  const step = useCue("hotel-7", () => play("soft", 0.5));
  const walks = useMemo(() => ({ right: walkOf(piece, -1), left: walkOf(piece, 1) }), [piece]);
  const along = Math.atan2(line.way[0], line.way[1]);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    // (Snoring.)
    cue(Math.floor(t / 3.2) % 2);
    const out = sinceHotel("evicted", t);
    // (Which slipper's it in?)
    const strayed = sinceHotel("strayed", t);
    const walk = Math.min(sinceHotel("sleepwalked", t), strayed);
    const side = strayed < 1e5 ? 1 : -1;
    const w = side > 0 ? walks.left : walks.right;
    // It's ajar for a first putt, with the boot boy holding it, and he shuts it after you.
    const open = firstPutt() || out < 1.9;
    if (leaf.current) leaf.current.rotation.y = ease(leaf.current.rotation.y, open ? 1.5 : 0, dt, open ? 26 : 8);
    if (arm.current) arm.current.rotation.x = ease(arm.current.rotation.x, open ? -2.45 : -0.2, dt, 10);
    // Up he gets, along to where he tips it out, and back to bed.
    const go = (walk - WALK.stir - WALK.rise) / w.go;
    const home = (walk - WALK.stir - WALK.rise - w.go - 1.6) / (w.go * 0.8);
    const about = walk > WALK.stir && home < 1;
    const back = home > 0;
    const u = back ? 1 - home : go;
    const now = shuffle(w, u);
    // (Off to one side of the ball: its slipper's `side` of the middle of him.)
    const beside = ({ at, facing }: typeof now, by: number): Vec2 => [at[0] + Math.cos(facing) * by, at[1] - Math.sin(facing) * by];
    const [x, z] = beside(now, -side * slippers.off);
    if (walker.current) {
      walker.current.visible = about;
      const k = Math.max(0, Math.min(1, u)) * w.steps;
      const moving = u > 0 && u < 1;
      walker.current.position.set(x, moving ? Math.abs(Math.sin(k * Math.PI)) * 0.07 : 0, z);
      walker.current.rotation.set(0, back ? now.facing + Math.PI : now.facing, moving ? Math.sin(k * Math.PI) * 0.09 : 0);
      if (about && moving) step(Math.floor(k));
    }
    // (One foot and then the other: his right, and his left.)
    feet.forEach(({ current }, i) => {
      if (!current) return;
      const mine = i ? 1 : -1;
      const foot = !about ? shuffle(w, 0) : mine !== side && u > 0 && u < 1 ? shuffle(w, u + (0.5 / w.steps) * (back ? -1 : 1)) : now;
      const [px, pz] = beside(foot, mine === side ? 0 : -side * slippers.off * 2);
      current.position.set(px, 0, pz);
      current.rotation.y = back && about ? foot.facing + Math.PI : foot.facing;
    });
    const p = gameRefs.ball?.translation();
    const v = gameRefs.ball?.linvel();
    if (flap.current) flap.current.rotation.y = ease(flap.current.rotation.y, about && Math.abs(z - latch.z) < 2 ? -1.5 : p && v && v.z > 0.2 && Math.abs(p.z - latch.z + 0.4) < 1.5 && Math.abs(p.x - latch.x1 - 1) < 1.6 ? -1.4 : 0, dt, 18);
    // Breathing; or not, and sat up.
    if (guest.current) {
      guest.current.visible = !about;
      const up = out < 2;
      guest.current.rotation.x = ease(guest.current.rotation.x, up ? 1.1 : 0, dt, 12);
      guest.current.scale.y = up ? 1 : 1 + Math.sin(t * 1.9) * 0.05;
    }
    glow.color.set(out < 2 ? "#ff5a4a" : "#ffe0a0");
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
      <Static>
        {/* The boards that creak: sprung at one end, with their nails out. */}
        {boards.map(({ s1, s2, o1, o2, back }) => {
          const [x, z] = fromRoom(piece, (s1 + s2) / 2, (o1 + o2) / 2);
          const [w, d] = [o2 - o1, s2 - s1];
          return (
            <group key={s1} position={[x, 0, z]} rotation={[0, along, 0]}>
              <Bit at={[0, 0.012, 0]} size={[w + 0.04, 0.03, d + 0.1]} c="#5a2f1c" />
              <Bit at={[0, 0.035, 0]} size={[w - 0.04, 0.04, d - 0.06]} rot={back ? [-0.05, 0, 0] : [0, 0, 0.03]} c="#e0843a" />
              {[-1, 1].flatMap((h) => [-1, 1].map((k) => <Tube key={`${h}${k}`} at={[h * (w / 2 - 0.09), 0.075, k * (d / 2 - 0.16)]} r={0.035} h={0.05} c="#d5dee8" n={8} />))}
            </group>
          );
        })}
        {[-1, 1].map((side) => {
          const [x, z] = fromRoom(piece, (rails.s1 + rails.s2) / 2, side * rails.o);
          const l = rails.s2 - rails.s1;
          return (
            <group key={side} position={[x, 0, z]} rotation={[0, along, 0]}>
              {[0.75, rails.high - 0.04].map((y) => <Bit key={y} at={[0, y, 0]} size={[0.07, 0.07, l]} c={BRASS} />)}
              {[-0.5, -0.17, 0.17, 0.5].map((k) => <Bit key={k} at={[0, rails.high / 2, k * (l - 0.08)]} size={[0.08, rails.high, 0.08]} c={BRASS} />)}
              <Bit at={[0, 0.98, side * 0.22 * l]} size={[0.13, 0.86, 0.9]} c={side > 0 ? "#fff3d6" : CORAL} />
            </group>
          );
        })}
        {/* The trouser press: a brass edge to its lid, and his trousers still in it. */}
        <group position={[fromRoom(piece, ramp.lip, 0)[0], 0, fromRoom(piece, ramp.lip, 0)[1]]} rotation={[0, along, 0]}>
          <Bit at={[0, ramp.rise - 0.045, 0.02]} size={[1.56, 0.05, 0.05]} c={BRASS} />
          <Bit at={[0, ramp.rise / 2 - 0.04, 0.02]} size={[1.56, ramp.rise - 0.08, 0.04]} c="#41507e" />
        </group>
      </Static>
      {feet.map((ref, i) => <group key={i} ref={ref}><Slipper /></group>)}
      <group ref={walker} visible={false} scale={1.65}>
        <Person coat="#e9e2ff" legs="#e9e2ff" reach={1} face={{ style: "short", mood: "asleep", moustache: true }} far={false} />
        <mesh position={[0, 1.68, 0]} material={toon("#fff3d6")} castShadow><coneGeometry args={[0.17, 0.42, 14]} /></mesh>
        <Blob at={[0, 1.9, 0]} r={0.07} c={CORAL} />
      </group>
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
      {/* The boot boy, holding the door, with a finger to his lips and a pair in his other hand. */}
      <group position={[door.x1 - 0.95, 0, door.z + 0.5]} rotation={[0, Math.PI * 0.72, 0]} scale={1.3}>
        <Person coat="#b4342a" legs="#2a2d48" hat="pillbox" hatColour="#b4342a" armRef={arm} />
        <group position={[-0.3, 0.42, 0.12]} scale={0.62}><Shoes /></group>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the twin beds

export function Beds({ piece }: { piece: BedsPiece }) {
  const { ramp, first, belly, head, judges } = piece;
  const one = { x1: ramp.x + 0.9, x2: first[0] + 2.1, z1: head - 0.1, z2: head + 8 };
  const two = { x1: belly[0] - 1.9, x2: belly[0] + 2.9, z1: head - 0.1, z2: head + 8 };
  const dad = useRef<THREE.Group>(null);
  const up = useRef<THREE.Group>(null);
  const beds = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const jumper = useRef<THREE.Group>(null);
  const cards = useRef<THREE.Group>(null);
  const cue = useCue("hotel-8", (n) => n && play("whirr", 0.2));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    // (Snoring, and not on either side of the bed. Flat on his back in the middle.)
    cue(t % 3.4 < 1.7 ? 1 : 0);
    const won = sinceHotel("trampolined", t);
    if (dad.current) {
      dad.current.visible = !hotelLive.jinxed;
      const k = won - HOPS.first - HOPS.second;
      dad.current.scale.y = k > 0 && k < 1.4 ? 1 - Math.cos(k * 16) * 0.42 * (1 - k / 1.4) : 1 + Math.sin((t / 3.4) * Math.PI * 2) * 0.09;
    }
    // One of them won't go to sleep, and does the counting.
    if (jumper.current) jumper.current.position.y = 1.12 + Math.abs(Math.sin(t * 3.4)) * 0.9;
    const show = won > HOPS.first + HOPS.second + HOPS.belly - 0.35 && won < 9;
    cards.current?.children.forEach((c, i) => (c.position.y = ease(c.position.y, show ? 2.35 - i * 0.2 : 0.55, dt, 7 + i * 3)));
    if (up.current) up.current.visible = hotelLive.jinxed;
    // The springs give when something lands on them.
    const s = Math.min(won, sinceHotel("flopped", t));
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
      </Static>
      <group ref={jumper} position={[one.x1 + 0.75, 1.12, first[2] + 2.6]} rotation={[0, 0.9, 0]} scale={1.05}>
        <Person coat="#8ecb5a" legs="#8ecb5a" face={{ style: "curly", mood: "grin" }} />
      </group>
      {/* The judges, who ought to be asleep too. */}
      <group position={judges} rotation={[0, -Math.PI / 2, 0]}>
        {[["#ff9a7a", 1.25], ["#6fc3f0", 1.05], ["#c79ae8", 0.9]].map(([c, k], i) => (
          <group key={i} position={[(i - 1) * 1.25, 0, 0]} scale={k as number}><Person coat={c as string} legs={c as string} reach={0.35} face={{ style: i === 1 ? "curly" : "short", mood: "grin" }} /></group>
        ))}
        <group ref={cards}>
          {[0, 1, 2].map((i) => (
            <group key={i} position={[(i - 1) * 1.25, 0.55, 0.42]}>
              <Bit at={[0, -0.5, 0]} size={[0.06, 0.7, 0.05]} c="#d98f4e" />
              <Bit at={[0, 0, 0]} size={[0.86, 0.7, 0.05]} c="#fffaf0" />
              <mesh position={[0, 0, 0.04]} material={unlit(noticeTexture("ten", 192, 160, [{ text: "10", size: 116, colour: "#b4342a" }], "#fffaf0"))}><planeGeometry args={[0.8, 0.64]} /></mesh>
            </group>
          ))}
        </group>
      </group>
      <group ref={dad} position={[belly[0], 1.1, belly[2] - 1.2]}>
        <Sleeper at={[0, 0, 0.6]} coat="#ffd25a" cap="#6fc3f0" size={1.75} />
        <mesh position={[0, 0.16, 1.55]} scale={[0.95, 0.74, 1.5]} material={toon("#6cc3d2")} castShadow><sphereGeometry args={[1, 18, 12]} /></mesh>
      </group>
      <group ref={up} visible={false} position={[belly[0], 1.1, belly[2] - 0.6]} scale={1.75}>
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

/** The champagne, and what comes out of it. */
const FROTH = 16;

export function Minibar({ piece }: { piece: MinibarPiece }) {
  const { door } = piece;
  const wide = door.x2 - door.x1;
  const mid = (door.x1 + door.x2) / 2;
  const leaf = useRef<THREE.Group>(null);
  const bottles = useRef<THREE.Group>(null);
  const froth = useRef<THREE.Group>(null);
  const ice = useMemo(() => lamp("#c8f6ff"), []);
  const fell = useRef(-1);
  const down = useRef(false);
  // (Each one a note higher than the last.)
  const clink = useCue("hotel-9", (n) => n > 0 && play("blip", 0.5, 330 * 2 ** (n / 16)));
  /** The way each one goes over: on to the next (and the champagne on to where the ball is). */
  const ways = useMemo(() => piece.bottles.map(([x, z], i, all) => {
    const [a, b] = all[i + 1] ?? all[0];
    return Math.atan2(a - x, b - z);
  }), [piece]);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    if (leaf.current) leaf.current.rotation.y = ease(leaf.current.rotation.y, firstPutt() || sinceHotel("dominoed", t) < 5 ? -1.6 : 0, dt, 12);
    const run = sinceHotel("dominoed", t);
    // Whichever's been knocked goes over. (They're all stood up again for the next one to tee off.)
    if (firstPutt()) fell.current = -1;
    else if (fell.current < 0 && hotelFx.billed >= 0 && gameRefs.ball) {
      const p = gameRefs.ball.translation();
      const near = piece.bottles.map(([x, z]) => Math.hypot(p.x - x, p.z - z));
      const least = Math.min(...near);
      fell.current = least < 1.6 ? near.indexOf(least) : 9;
    }
    const last = piece.bottles.length - 1;
    // (After a run they stay down till there's another first putt.)
    if (run < 0.5) down.current = true;
    else if (firstPutt() && run > 5 && useGame.getState().phase === "ready") down.current = false;
    const all = down.current;
    if (all && run < 5) clink(Math.min(last, Math.floor(run / TOPPLE.each)));
    bottles.current?.children.forEach((c, i) => {
      const k = all ? (run - i * TOPPLE.each) / 0.17 : 0;
      const over = all ? Math.max(0, Math.min(1, k)) ** 2 * (i === last ? 1.5 : 1.28) : fell.current === i ? 1.5 : 0;
      c.rotation.x = all ? over : ease(c.rotation.x, over, dt, 9);
      // (It shakes before it goes.)
      const fizz = run - last * TOPPLE.each - 0.2;
      c.rotation.z = i === last && all && fizz > 0 && fizz < TOPPLE.fizz ? Math.sin(t * 70) * 0.07 : 0;
    });
    if (froth.current) {
      const k = run - piece.bottles.length * TOPPLE.each - TOPPLE.fizz;
      froth.current.visible = k > 0 && k < 1.1;
      froth.current.children.forEach((c, i) => {
        const pace = 2.5 + (i % 5) * 1.6;
        const a = ((i * 2.4) % 1.1) - 0.55;
        c.position.set(Math.sin(a) * pace * k, 0.35 + (2.2 + (i % 4)) * k - 4.6 * k * k, Math.cos(a) * pace * k);
        c.scale.setScalar(Math.max(0.01, (0.16 + (i % 3) * 0.07) * (1.1 - k)));
      });
    }
  });
  const [, z1] = piece.shelf;
  // (The first of them's in the middle, and so's the lip.)
  const at = (z: number) => piece.bottles[0][0] + ((piece.lip[0] - piece.bottles[0][0]) * (z - piece.bottles[0][1])) / (piece.lip[1] - piece.bottles[0][1]);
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
      <group ref={leaf} position={[door.x1, 0, door.z]}>
        <Bit at={[wide / 2, 1.3, 0]} size={[wide, 2.56, 0.2]} c="#8fd9d0" />
        <Bit at={[wide / 2, 1.3, -0.11]} size={[wide - 0.2, 2.3, 0.06]} c="#f4f8fb" />
        <Bit at={[wide - 0.3, 1.4, 0.18]} size={[0.12, 1, 0.14]} c={BRASS} />
        {[["#ff7a6b", 0.7, 1.9], ["#ffd25a", 1.2, 1.5], ["#7a5ac8", 0.8, 1.0]].map(([c, x, y]) => <Bit key={c} at={[x as number, y as number, 0.12]} size={[0.24, 0.24, 0.05]} rot={[0, 0, 0.3]} c={c as string} />)}
      </group>
      <group ref={bottles}>
        {piece.bottles.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, ways[i], 0, "YXZ"]}>
            {i === piece.bottles.length - 1 ? (
              <group scale={0.92}><Static><Bottle glass="#2f6a48" label="#ffd98a" /></Static></group>
            ) : (
              <group scale={i ? 0.6 : 0.68}><Static><Bottle glass={LABELS[i % 3][0]} label={LABELS[i % 3][1]} /></Static></group>
            )}
          </group>
        ))}
      </group>
      <group ref={froth} visible={false} position={[piece.bottles[piece.bottles.length - 1][0], 0, piece.bottles[piece.bottles.length - 1][1]]} rotation={[0, ways[ways.length - 1], 0]}>
        {Array.from({ length: FROTH }, (_, i) => <mesh key={i} material={toon(i % 3 ? "#fffaf0" : "#ffe9b0")}><sphereGeometry args={[1, 10, 8]} /></mesh>)}
      </group>
      {/* The night porter, in his slippers, who's only looking. */}
      <group position={[door.x2 + 1.2, 0, door.z - 0.5]} rotation={[0, -0.7, 0]} scale={1.35}>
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
