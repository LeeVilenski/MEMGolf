"use client";

// The way to the ace, when it's gone. A lot of holes only give it to a first
// putt: once that's been taken, somebody there says so, or shuts it, in
// whatever way they would. (The parts for that are in SpentProps.tsx.) It's
// whoever's up that counts: it's all gone again for the next player's first putt.
//
// A new piece that's only for a first putt (`gravesShut` in the rules) wants
// a line in spentAt(), with a joke of its own.
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { dancerAt } from "./haunted/clock";
import type { HoleDef, Vec3 } from "./holes/types";
import { sinceHotelKnock } from "./hotel/fx";
import { Monkey } from "./island/JunglePieces";
import { Blob } from "./island/parts";
import { Person } from "./people/Person";
import { gameRefs } from "./refs";
import { firstPutt } from "./space/first";
import { onTether, tetherAngle } from "./space/clock";
import { Batons, Board, BonyHand, Chained, Hung, Letters, Parcels, Pennant, Pillows, Plug, Rope, Says, Stake, Swaying, ToyBlocks, Washing, WetFloor } from "./SpentProps";
import { Static } from "./Static";
import { useGame } from "./store";

interface Shut {
  /** The foot of it: the floor in the way in. */
  at: Vec3;
  /** Which way it faces (0 south, turning by way of east): towards whoever's coming. */
  turn: number;
  /** What's there, facing +z. */
  view: ReactNode;
  /** How it turns up: up out of the floor, or down from above. */
  from?: "below" | "above";
  /** It goes about with something. */
  where?: (t: number) => Vec3;
  /** Only once this is true: a way in nobody's found yet isn't given away. */
  known?: () => boolean;
}

const mid = (a: number, b: number) => (a + b) / 2;
const [SOUTH, NORTH, EAST, WEST] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/** Everywhere on a hole that's only for a first putt, and how it's shut after. */
export function spentAt(hole: HoleDef): Shut[] {
  const floor = hole.tee[1];
  const say = (text: string, small?: string) => ({ course: hole.course, text, small });
  const across = (g: { z: number; x1: number; x2: number }, turn: number, y = floor) => ({ at: [mid(g.x1, g.x2), y, g.z] as Vec3, turn });
  const along = (g: { x: number; z1: number; z2: number }, turn: number, y = floor) => ({ at: [g.x, y, mid(g.z1, g.z2)] as Vec3, turn });
  const toTee = ([x, , z]: Vec3) => Math.atan2(hole.tee[0] - x, hole.tee[2] - z);
  return hole.pieces.flatMap((p): Shut[] => {
    switch (p.kind) {
      // ---- The Haunted Mansion
      case "grave":
        return p.named ? [{ at: p.at, turn: toTee(p.at), view: <group position={[0.25, 0, -0.5]}><BonyHand /><group position={[0, 0.1, 0.06]}><Stake look="grim" words={say("OCCUPIED")} w={1.35} h={0.55} up={1.1} lean={0.12} c="#4a3a48" /></group></group> }] : [];
      case "dance":
        return [{ at: p.at, turn: 0, view: <Says words={say("My dance card\nis full")} at={[0, 2.5, 0]} />, where: (t) => { const c = dancerAt(p, p.bride, 0, t); return [c.x, p.at[1], c.z]; } }];
      case "jack":
        return [{ at: [p.at[0], p.at[1] + p.size + 0.1, p.at[2]], turn: toTee(p.at), from: "above", view: <><ToyBlocks word="NAP" size={0.48} /><Says words={say("Zzzzz")} at={[0.1, 0.6, 0]} /></> }];
      case "ferry":
        return [{ at: [p.dock[0], p.dock[1], p.dock[2] - p.size[1] / 2], turn: NORTH, view: <group position={[-0.95, 0, 0]}><Stake look="grim" words={say("LAST BOAT\nHAS SAILED")} w={1.6} h={0.85} up={1.9} lean={-0.06} c="#4a3a48" /></group> }];
      // ---- Mulligan's Island
      case "seesaw":
        return [{ at: [p.low[0], p.low[1], p.low[2] - 1.35], turn: toTee(p.low), view: (
          <>
            <Static><Monkey /><Blob at={[0, 0.42, 0.5]} r={0.25} c="#5f3d22" /><Blob at={[0, 0.5, 0.71]} r={0.04} c="#24160f" /></Static>
            <Says words={say("My coconut!")} at={[0, 1.35, 0]} />
          </>
        ) }];
      case "boulder":
        return [{ at: [p.door + 0.3, p.plate[1], mid(p.hall[1], p.hall[3])], turn: EAST, from: "above", view: <Board look="stone" words={say("ONE VISIT\nEACH")} w={1.7} h={0.95} at={[0, 1.05, 0]} rot={[0, 0, -0.04]} thick={0.16} /> }];
      case "sluice":
        return [{ at: [p.paddle.from[0] + 0.6, floor, p.paddle.from[1] + 2.6], turn: WEST + 0.6, view: <Stake look="wood" words={say("RIVER'S\nRUN OUT")} w={1.6} h={0.9} up={1.6} lean={-0.07} /> }];
      case "blowholes":
        return p.at.map((at, i) => ({ at, turn: toTee(p.at[0]), view: <group position={[0.75, 0, -0.35]}>{i ? <Pennant /> : <Stake look="wood" words={say("SOAKINGS\nONLY")} w={1.45} h={0.8} up={1.25} />}</group> }));
      // ---- One Small Putt
      case "airlock":
        return [{ at: [mid(p.room[0], p.room[2]), floor, p.room[3] + 0.75], turn: SOUTH, view: <Swaying by={0.03} adrift><Board look="holo" words={say("DEPARTED", "You've had your flight")} w={2.2} h={0.95} at={[0, 1.15, 0]} /></Swaying> }];
      case "carousel":
        return [{ at: [p.edge - 0.35, floor, p.hatch[1]], turn: WEST, from: "above", view: <Hung look="tag" words={say("ONE BAG\nEACH")} w={1.15} h={0.75} up={0.4} line={0.12} /> }];
      case "bubble":
        return [{ at: [p.dip[0], floor, p.dip[1]], turn: toTee([p.dip[0], 0, p.dip[1]]), view: <group position={[-1.1, 1.35, 0]}><Swaying by={0.16} adrift><Board look="slate" words={say("LUNCH IS\nOVER")} w={1.5} h={0.95} /></Swaying></group> }];
      case "tether":
        return [{ at: [p.mast[0], floor, p.mast[1]], turn: 0, view: <Says words={say("Sorry!\nHands full")} at={[0, 3.1, 0]} />, where: (t) => { const [x, z] = onTether(p, tetherAngle(p, t)); return [x, floor, z]; } }];
      // ---- The Grand Bogey
      case "dryer":
        return [{ ...across(p.door, SOUTH), view: <Board look="paper" words={say("ON SPIN", "Do not open the door")} w={1.7} h={0.95} at={[0, 2.2, 0.75]} rot={[0, 0, 0.08]} thick={0.02} /> }];
      case "dumbwaiter":
        return [{ at: [mid(p.over[0], p.over[2]), floor, p.over[1] - 0.15], turn: NORTH, from: "above", view: <Hung look="slate" words={say("FISH'S OFF")} w={1.9} h={0.7} up={1.75} line={1} /> }];
      case "airpost":
        return [{ at: [p.ramp.foot, floor, p.ramp.z], turn: WEST, view: (
          <>
            <Parcels />
            <Board look="paper" words={say("LAST POST\nHAS GONE")} w={0.95} h={0.52} at={[0, 0.32, 0.34]} thick={0.02} />
            <group position={[0, p.tube[0][1], p.ramp.foot - p.tube[0][0] + 0.5]}><Letters /></group>
          </>
        ) }];
      case "revolving":
        return [{ ...across(p.mouth, SOUTH), view: <Rope wide={p.mouth.x2 - p.mouth.x1} words={say("LOCKED", "One go round each")} /> }];
      case "toaster":
        return [{ ...along(p.slot, WEST), view: <><Board look="paper" words={say("UNPLUGGED")} w={1.05} h={0.5} at={[0, 0.85, 0.12]} rot={[0, 0, -0.07]} thick={0.02} /><group position={[-0.5, 0, 0.75]} rotation={[0, 0.4, 0]} scale={1.3}><Plug /></group></> }];
      case "guestroom":
        return [{ ...across(p.door, NORTH), view: <Says words={say("GO AWAY!")} at={[0.2, 1.3, 0.6]} loud /> }];
      case "beds":
        return [{ ...along(p.ramp, WEST), view: <><Pillows wide={p.ramp.z2 - p.ramp.z1} /><Says words={say("Dad says\nno more!")} at={[0.2, 3.95, -1.65]} /></> }];
      case "minibar":
        return [{ ...across(p.door, SOUTH), view: <group position={[0, 1.25, 0.32]}><Chained wide={p.door.x2 - p.door.x1 - 0.2} high={1.9} /><Board look="paper" words={say("LOCKED", "See your bill")} w={0.95} h={0.6} at={[0, -0.6, 0.12]} rot={[0, 0, 0.06]} thick={0.02} /></group> }];
      case "flume":
        return [{ ...across(p.mouth, NORTH, p.lip[1]), from: "above", view: <Board look="towel" words={say("RESERVED")} w={p.mouth.x2 - p.mouth.x1} h={0.95} at={[0, 0.55, 0.05]} thick={0.04} /> }];
      case "massage": {
        // (He's behind the table: his head's about 3.5 up.)
        const [one, two] = p.hands;
        return [{ ...across(one, NORTH), view: <><group position={[0.3, 0, 0.55]}><Rope wide={(one.x2 - one.x1) * 0.8} words={say("FULLY\nBOOKED")} /></group><Says words={say("Same time\nnext week?")} at={[mid(one.x1, one.x2) - mid(two.x1, two.x2) - 2.5, 3.65, one.z - mid(one.z, two.z) + 0.3]} /></> }];
      }
      case "dancefloor": {
        const wide = p.way.x2 - p.way.x1;
        return [{ ...across(p.way, SOUTH), view: (
          <>
            <Rope wide={wide} words={say("PRIVATE\nPARTY")} />
            <group position={[wide * 0.28, 0, -0.55]} scale={1.4}><Person coat="#1b1826" tie belly={0.9} face={{ style: "bald" }} /></group>
            <Says words={say("Not on the\nlist, mate")} at={[wide * 0.28, 2.4, -0.55]} />
          </>
        ) }];
      }
      case "missing":
        return [{ ...across(p.wall, SOUTH), view: <Board look="brass" words={say("JUST A WALL", "Honestly")} w={1.5} h={0.62} at={[0, 0.72, 0.14]} thick={0.04} />, known: () => Math.min(sinceHotelKnock("chilled", gameRefs.physTime), sinceHotelKnock("papered", gameRefs.physTime)) < 1e5 }];
      case "outside":
        return [{ ...along(p.window, WEST, p.y), from: "above", view: <Board look="blind" words={say("NO MORE\nVIEW")} w={p.window.z2 - p.window.z1} h={1.2} at={[0, 0.66, 0.16]} thick={0.03} /> }];
      case "drill":
        return [{ ...along(p.top, EAST), view: <group position={[0, 0.45, -0.75]} scale={1.2}><WetFloor words={say("CAUTION\nWET\nSTAIRS")} /></group> }];
      case "security":
        return [{ ...across(p.way, SOUTH), view: (
          <>
            <group position={[0, 0, -0.75]} scale={1.15}><Person coat="#2b3046" legs="#2b3046" tie belly={0.3} hair="#3a2a24" face={{ style: "short", glasses: true }} /></group>
            <Says words={say("Once is\nenough, pal")} at={[0, 1.95, -0.6]} />
          </>
        ) }];
      case "helipad":
        return [{ ...across(p.way, SOUTH, p.eye[1]), view: (
          <>
            <group position={[0, 0, -0.75]} scale={1.15}><Person coat="#ff9a3d" legs="#2a2d48" hat="helmet" hatColour="#ffd25a" reach={0.8} /><group position={[0, -0.75, 0.2]}><Batons /></group></group>
            <Says words={say("No more\nlandings!")} at={[0, 2.05, -0.6]} />
          </>
        ) }];
      case "laundry":
        return [{ ...across(p.mouth, NORTH, p.lip[1]), from: "above", view: <><Washing wide={p.mouth.x2 - p.mouth.x1} /><Board look="tag" words={say("FULL UP")} w={1.1} h={0.5} at={[0, 0.72, 0.62]} rot={[0, 0, -0.08]} thick={0.02} /></> }];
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

const quiet = { noCam: true, noFade: true };

function Marker({ shut }: { shut: Shut }) {
  const all = useRef<THREE.Group>(null);
  const view = useRef<THREE.Group>(null);
  const k = useRef(0);
  useFrame((_, dt) => {
    const [g, v] = [all.current, view.current];
    if (!g || !v) return;
    const on = spent() && (shut.known?.() ?? true);
    k.current = THREE.MathUtils.clamp(k.current + (on ? dt : -dt) / 0.45, 0, 1);
    g.visible = k.current > 0;
    if (!g.visible) return;
    if (shut.where) g.position.set(...shut.where(gameRefs.physTime));
    // There with a bit of a bounce.
    const u = k.current - 1;
    const pop = Math.max(0.001, 1 + 2.7 * u ** 3 + 1.7 * u ** 2);
    if (shut.from === "above") {
      v.position.y = 2.6 * Math.max(0, 1 - pop);
      v.scale.setScalar(Math.min(1, k.current * 2.5));
    } else v.scale.set(Math.min(1, pop), pop, Math.min(1, pop));
  });
  return (
    <group ref={all} name="spent" position={shut.at} rotation={[0, shut.turn, 0]} visible={false} userData={quiet}>
      <group ref={view}>{shut.view}</group>
    </group>
  );
}

export function Spent({ hole }: { hole: HoleDef }) {
  const all = useMemo(() => spentAt(hole), [hole]);
  return <>{all.map((m, i) => <Marker key={`${hole.id}${i}`} shut={m} />)}</>;
}
