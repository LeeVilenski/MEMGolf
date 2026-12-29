"use client";

// The way to the ace, when it's gone. A lot of holes only give it to a first
// putt: once that's been taken, a "no entry" sign pops up over the way in, and
// a barrier across it if there's nothing else there to shut. The same sign on
// every course, so it only has to be learnt once. It's whoever's up that
// counts: it's gone again for the next player's first putt.
//
// A new piece that's only for a first putt (`gravesShut` in the rules) wants
// a line in spentAt().
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { dancerAt } from "./haunted/clock";
import type { HoleDef, Vec3 } from "./holes/types";
import { sinceHotelKnock } from "./hotel/fx";
import { toon } from "./materials";
import { gameRefs } from "./refs";
import { firstPutt } from "./space/first";
import { onTether } from "./space/clock";
import { useGame } from "./store";
import { canvasTexture } from "./textures";

interface Mark {
  /** The foot of it: the floor in the way in. */
  at: Vec3;
  /** How high up the sign is (1.5). */
  up?: number;
  /** The sign stands this far out in front (x, z), clear of a door or a wall. */
  out?: [number, number];
  /** A barrier this wide across it... */
  bar?: number;
  /** ...running north and south, rather than east and west. */
  turned?: boolean;
  /** It moves about. */
  where?: (t: number) => Vec3;
  /** Only once this is true: a way in nobody's found yet isn't given away. */
  known?: () => boolean;
}

const mid = (a: number, b: number) => (a + b) / 2;

/** Everywhere on a hole that's only for a first putt. */
export function spentAt(hole: HoleDef): Mark[] {
  const floor = hole.tee[1];
  const across = (g: { z: number; x1: number; x2: number }, y = floor): Mark => ({ at: [mid(g.x1, g.x2), y, g.z] });
  const along = (g: { x: number; z1: number; z2: number }, y = floor): Mark => ({ at: [g.x, y, mid(g.z1, g.z2)] });
  return hole.pieces.flatMap((p): Mark[] => {
    switch (p.kind) {
      // The Haunted Mansion
      case "grave":
        return p.named ? [{ at: p.at }] : [];
      case "dance":
        return [{ at: p.at, up: 3, where: (t) => { const c = dancerAt(p, p.bride, 0, t); return [c.x, p.at[1], c.z]; } }];
      case "jack":
        return [{ at: p.at, up: p.size + 0.9 }];
      case "ferry":
        return [{ at: [p.dock[0], floor, p.dock[2] - p.size[1] / 2] }];
      // Mulligan's Island
      case "seesaw":
        return [{ at: p.low, up: 1.7 }];
      case "boulder":
        return [{ at: [p.door + 0.4, p.plate[1], p.plate[2]] }];
      case "sluice":
        return [{ at: [mid(p.paddle.from[0], p.paddle.to[0]), floor, mid(p.paddle.from[1], p.paddle.to[1])], up: 2, out: [-0.7, 0] }];
      case "blowholes":
        return p.at.map((at) => ({ at }));
      // One Small Putt
      case "airlock":
        return [{ at: [mid(p.room[0], p.room[2]), floor, p.room[3]], out: [0, 0.9] }];
      case "carousel":
        return [{ at: [p.edge, floor, p.hatch[1]], out: [-0.6, 0] }];
      case "bubble":
        return [{ at: [p.dip[0], floor, p.dip[1]] }];
      case "tether": {
        const [x, z] = onTether(p, p.meet);
        return [{ at: [x, floor, z], up: 2 }];
      }
      // The Grand Bogey
      case "dryer":
        return [{ ...across(p.door), up: 2.2, out: [0, 0.6] }];
      case "dumbwaiter":
        return [{ at: [mid(p.over[0], p.over[2]), floor, p.over[1]] }];
      case "airpost":
        return [{ at: [p.ramp.foot, floor, p.ramp.z], bar: p.ramp.half * 2 + 0.3, turned: true }];
      case "revolving":
        return [{ ...across(p.mouth), bar: p.mouth.x2 - p.mouth.x1 }];
      case "toaster":
        return [{ ...along(p.slot), out: [-0.7, 0] }];
      case "guestroom":
        return [{ ...across(p.door), out: [0, -0.5] }];
      case "minibar":
        return [{ ...across(p.door), out: [0, 0.5] }];
      case "beds":
        return [{ ...along(p.ramp), bar: p.ramp.z2 - p.ramp.z1, turned: true, out: [-0.4, 0] }];
      case "flume":
        return [{ ...across(p.mouth, p.lip[1]), bar: p.mouth.x2 - p.mouth.x1 }];
      case "massage":
        return [{ ...across(p.hands[0]), bar: p.hands[0].x2 - p.hands[0].x1, out: [0, -0.5] }];
      case "dancefloor":
        return [{ ...across(p.way), bar: p.way.x2 - p.way.x1 }];
      case "missing":
        return [{ ...across(p.wall), known: () => Math.min(sinceHotelKnock("chilled", gameRefs.physTime), sinceHotelKnock("papered", gameRefs.physTime)) < 1e5 }];
      case "outside":
        return [along(p.window, p.y)];
      case "drill":
        return [along(p.top)];
      case "security":
        return [across(p.way)];
      case "helipad":
        return [across(p.way, p.eye[1])];
      case "laundry":
        return [{ ...across(p.mouth, p.lip[1]), out: [0, -0.6] }];
      default:
        return [];
    }
  });
}

/** Has whoever's up had their go at it? (Not while everybody's still celebrating one that went in, or watching it again.) */
function spent() {
  const s = useGame.getState();
  if (s.phase === "menu" || s.replaying || s.flyover) return false;
  return !firstPutt() && !(s.phase === "holeDone" && (s.balls[s.current]?.strokes ?? 0) <= 1);
}

const RED = "#d8322c";
const signTexture = () =>
  canvasTexture("spent:sign", 256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    const disc = (r: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.fill();
    };
    disc(124, "#3a1512");
    disc(116, "#ffffff");
    disc(102, RED);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(52, 106, 152, 44);
  });
let material: THREE.SpriteMaterial | null = null;
const sign = () => (material ??= new THREE.SpriteMaterial({ map: signTexture(), transparent: true, alphaTest: 0.05, toneMapped: false, fog: false }));

const SIZE = 0.85;
const box = new THREE.BoxGeometry(1, 1, 1);
const quiet = { noCam: true, noFade: true };

function Bar({ wide }: { wide: number }) {
  const n = Math.max(3, Math.round(wide / 0.3) | 1);
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} geometry={box} position={[((i + 0.5) / n - 0.5) * wide, 0.42, 0]} scale={[wide / n, 0.2, 0.08]} material={toon(i % 2 ? "#ffffff" : RED)} raycast={() => null} castShadow />
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={box} position={[(s * wide) / 2, 0.3, 0]} scale={[0.1, 0.6, 0.12]} material={toon("#3a3f4c")} raycast={() => null} castShadow />
      ))}
    </>
  );
}

function Marker({ mark }: { mark: Mark }) {
  const all = useRef<THREE.Group>(null);
  const disc = useRef<THREE.Sprite>(null);
  const bar = useRef<THREE.Group>(null);
  const k = useRef(0);
  useFrame((_, dt) => {
    const g = all.current;
    if (!g) return;
    const on = spent() && (mark.known?.() ?? true);
    k.current = THREE.MathUtils.clamp(k.current + (on ? dt : -dt) / 0.35, 0, 1);
    g.visible = k.current > 0;
    if (!g.visible) return;
    const t = gameRefs.physTime;
    if (mark.where) g.position.set(...mark.where(t));
    // Up with a bit of a bounce.
    const u = k.current - 1;
    const pop = Math.max(0.001, 1 + 2.7 * u ** 3 + 1.7 * u ** 2);
    if (disc.current) {
      disc.current.scale.set(SIZE * pop, SIZE * pop, 1);
      disc.current.position.y = (mark.up ?? 1.5) + Math.sin(t * 2.2) * 0.05;
    }
    if (bar.current) bar.current.scale.y = pop;
  });
  return (
    <group ref={all} position={mark.at} visible={false} userData={quiet}>
      <sprite ref={disc} position={[mark.out?.[0] ?? 0, 0, mark.out?.[1] ?? 0]} material={sign()} raycast={() => null} userData={quiet} />
      {mark.bar && <group ref={bar} rotation={[0, mark.turned ? Math.PI / 2 : 0, 0]}><Bar wide={mark.bar} /></group>}
    </group>
  );
}

export function Spent({ hole }: { hole: HoleDef }) {
  const marks = useMemo(() => spentAt(hole), [hole]);
  return <>{marks.map((m, i) => <Marker key={`${hole.id}${i}`} mark={m} />)}</>;
}
