"use client";

// Dressing for holes 4 to 6, the bar at the lunchtime rush: the mahogany
// counter under the bar top, the back bar with its mirror and optics behind
// the barman, stools, a regular's elbow on the end of the bar, crisp packets,
// and the regulars playing cards at the high table on Round of Drinks. The
// staff themselves (barman, barmaid) are drawn with the pieces they drive.
import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { DressingProps } from "./index";
import { toon, toonMap } from "../../materials";
import { Arm, Body, Limb, PERSON, glass, PintGlass, PUB_FLOOR_Y, SKIN, useArm, type Look } from "../BarPieces";
import { Chalkboard, HideInOverview, SleepingDog, Stool } from "../Props";
import { BAR_Y, BENCH_Y, TABLE_Y } from "../../holes/pub/bar";

type V3 = [number, number, number];


/** Mahogany front panel of the counter, under a bar-top floor (from its underside down to the pub floor). */
function Counter({ x1, z1, x2, z2, top, inset = 0.35 }: { x1: number; z1: number; x2: number; z2: number; top: number; inset?: number }) {
  const w = x2 - x1 - inset * 2;
  const d = z2 - z1 - inset * 2;
  const h = top - PUB_FLOOR_Y;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const panel = toon("#5a2412");
  const frame = toon("#3e160a");
  const panels = Math.max(1, Math.round(w / 2.4));
  const panelsZ = Math.max(1, Math.round(d / 2.4));
  return (
    <group>
      <mesh position={[cx, PUB_FLOOR_Y + h / 2, cz]} material={frame} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* Raised panels on the long faces. */}
      {Array.from({ length: panels }, (_, i) => {
        const px = x1 + inset + (w / panels) * (i + 0.5);
        return [1, -1].map((s) => (
          <mesh key={`${i}${s}`} position={[px, PUB_FLOOR_Y + h * 0.55, cz + s * (d / 2 + 0.04)]} material={panel}>
            <boxGeometry args={[(w / panels) * 0.78, h * 0.62, 0.08]} />
          </mesh>
        ));
      })}
      {Array.from({ length: panelsZ }, (_, i) => {
        const pz = z1 + inset + (d / panelsZ) * (i + 0.5);
        return [1, -1].map((s) => (
          <mesh key={`z${i}${s}`} position={[cx + s * (w / 2 + 0.04), PUB_FLOOR_Y + h * 0.55, pz]} material={panel}>
            <boxGeometry args={[0.08, h * 0.62, (d / panelsZ) * 0.78]} />
          </mesh>
        ));
      })}
      {/* Kick board. */}
      <mesh position={[cx, PUB_FLOOR_Y + 0.35, cz]} material={toon("#24100a")}>
        <boxGeometry args={[w + 0.1, 0.7, d + 0.1]} />
      </mesh>
    </group>
  );
}

const BOTTLES = ["#2f6b3a", "#7a3b1a", "#c8c2a8", "#3b2a6b", "#b0721c", "#1e4a5f", "#8a1e1e"];

/** The back bar: shelves of bottles in front of a big old mirror, optics on a rail, tankards on hooks. */
function BackBar({ x1, x2, z, faceZ }: { x1: number; x2: number; z: number; faceZ: number }) {
  const w = x2 - x1;
  const cx = (x1 + x2) / 2;
  const dark = toon("#3e160a");
  const mirror = useMemo(() => new THREE.MeshPhongMaterial({ color: "#a9b8bd", shininess: 150, specular: new THREE.Color("#ffffff"), emissive: new THREE.Color("#2a3438") }), []);
  const s = Math.sign(faceZ) || 1;
  const bottles = useMemo(() => {
    const out: { x: number; y: number; c: string; h: number }[] = [];
    let k = 0;
    for (const y of [PUB_FLOOR_Y + 8.2, PUB_FLOOR_Y + 11.4]) for (let x = x1 + 0.8; x < x2 - 0.6; x += 0.95 + ((k * 37) % 5) * 0.08) out.push({ x, y, c: BOTTLES[k++ % BOTTLES.length], h: 1.6 + ((k * 13) % 4) * 0.25 });
    return out;
  }, [x1, x2]);
  return (
    <group>
      {/* Lower cupboard and its top. */}
      <mesh position={[cx, PUB_FLOOR_Y + 2.8, z]} material={dark} castShadow receiveShadow>
        <boxGeometry args={[w, 5.6, 2.4]} />
      </mesh>
      <mesh position={[cx, PUB_FLOOR_Y + 5.7, z + s * 0.1]} material={toon("#5a2412")}>
        <boxGeometry args={[w + 0.2, 0.2, 2.7]} />
      </mesh>
      {/* Mirror and its frame. */}
      <mesh position={[cx, PUB_FLOOR_Y + 11.5, z - s * 1.0]} material={toon("#2a0d05")}>
        <boxGeometry args={[w, 11.5, 0.3]} />
      </mesh>
      <mesh position={[cx, PUB_FLOOR_Y + 11.5, z - s * 0.84]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={mirror}>
        <planeGeometry args={[w - 1.2, 10.4]} />
      </mesh>
      {/* Shelves of bottles. */}
      {[PUB_FLOOR_Y + 8.1, PUB_FLOOR_Y + 11.3].map((y) => (
        <mesh key={y} position={[cx, y - 0.1, z - s * 0.3]} material={toon("#5a2412")}>
          <boxGeometry args={[w - 0.6, 0.18, 1.0]} />
        </mesh>
      ))}
      {bottles.map((b, i) => (
        <group key={i} position={[b.x, b.y, z - s * 0.3]}>
          <mesh position={[0, b.h / 2, 0]} material={toon(b.c)}>
            <cylinderGeometry args={[0.28, 0.3, b.h, 10]} />
          </mesh>
          <mesh position={[0, b.h + 0.35, 0]} material={toon(b.c)}>
            <cylinderGeometry args={[0.09, 0.2, 0.7, 8]} />
          </mesh>
          <mesh position={[0, b.h * 0.45, s * 0.29]} material={toon(i % 3 ? "#f4ead2" : "#e2b33c")}>
            <planeGeometry args={[0.36, 0.5]} />
          </mesh>
        </group>
      ))}
      {/* Optics: upside-down bottles on a brass rail. */}
      <mesh position={[cx, PUB_FLOOR_Y + 15.2, z - s * 0.4]} rotation={[0, 0, Math.PI / 2]} material={toon("#e2b33c")}>
        <cylinderGeometry args={[0.08, 0.08, w - 1, 8]} />
      </mesh>
      {Array.from({ length: Math.floor((w - 2) / 1.3) }, (_, i) => (
        <group key={i} position={[x1 + 1.4 + i * 1.3, PUB_FLOOR_Y + 15.2, z - s * 0.4]} rotation={[Math.PI, 0, 0]}>
          <mesh position={[0, 0.9, 0]} material={toon(BOTTLES[(i * 3) % BOTTLES.length])}>
            <cylinderGeometry args={[0.32, 0.34, 1.8, 10]} />
          </mesh>
          <mesh position={[0, -0.25, 0]} material={glass()}>
            <cylinderGeometry args={[0.16, 0.12, 0.5, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A regular's giant elbow and forearm, resting on the end of the bar (no collision: it's off the course). */
function Elbow({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={PERSON}>
      <mesh position={[0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#4a6fa5")} castShadow>
        <capsuleGeometry args={[0.6, 3.2, 6, 12]} />
      </mesh>
      <mesh position={[2.3, 0.55, 0]} material={toon(SKIN[0])} castShadow>
        <sphereGeometry args={[0.62, 12, 10]} />
      </mesh>
      {/* His pint, in hand. */}
      <group position={[2.3, 0.02, 0.8]} scale={1.1}>
        <PintGlass r={0.27} h={0.95} />
      </group>
    </group>
  );
}

/** A crisp packet, lying crumpled on the bar (decoration). */
function Crisps({ at, rotation = 0, colour = "#2f6fd1" }: { at: V3; rotation?: number; colour?: string }) {
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.06, 0]} rotation={[0.1, 0, 0.08]} material={toon(colour)} castShadow>
        <boxGeometry args={[0.9, 0.12, 0.6]} />
      </mesh>
      <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#f2c230")}>
        <circleGeometry args={[0.16, 10]} />
      </mesh>
    </group>
  );
}

/** A leg (or trestle) under a table or bench top. */
function Legs({ x1, z1, x2, z2, top, r = 0.35, colour = "#3e160a" }: { x1: number; z1: number; x2: number; z2: number; top: number; r?: number; colour?: string }) {
  const m = toon(colour);
  const h = top - PUB_FLOOR_Y;
  return (
    <group>
      {[
        [x1 + 0.5, z1 + 0.5],
        [x2 - 0.5, z1 + 0.5],
        [x1 + 0.5, z2 - 0.5],
        [x2 - 0.5, z2 - 0.5],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, PUB_FLOOR_Y + h / 2, z]} material={m} castShadow>
          <cylinderGeometry args={[r, r * 0.8, h, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/** A regular standing at the high table, playing cards (hands move about the table edge). */
function CardPlayer({ at, rotation, look }: { at: V3; rotation: number; look: Look }) {
  const arm = useArm();
  const arm2 = useArm();
  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const fx = Math.sin(rotation);
    const fz = Math.cos(rotation);
    const rx = fz;
    const rz = -fx;
    for (const [a, s, tmp] of [
      [arm, 1, tmpA],
      [arm2, -1, tmpB],
    ] as const) {
      const shoulder = tmp.set(at[0] + rx * s * 1.45 * PERSON, 8.6 * PERSON, at[2] + rz * s * 1.45 * PERSON);
      const wob = Math.sin(t * (1.1 + s * 0.2) + s) * 0.25;
      const hand = new THREE.Vector3(at[0] + fx * 3.4 + rx * s * 1.1, TABLE_Y + 0.3 + Math.abs(wob) * 0.4, at[2] + fz * 3.4 + rz * s * 1.1 + wob);
      a.set(shoulder.clone(), hand);
    }
  });
  return (
    <>
      <group position={[at[0], 0, at[2]]} rotation={[0, rotation, 0]}>
        <Body look={look} />
      </group>
      <Arm arm={arm} sleeve={look.shirt} skin={look.skin} />
      <Arm arm={arm2} sleeve={look.shirt} skin={look.skin} />
    </>
  );
}

/** Coats on a row of hooks. */
function CoatHooks({ x1, x2, z, rotation = 0 }: { x1: number; x2: number; z: number; rotation?: number }) {
  const colours = ["#2f4f3a", "#6a4a2a", "#2a2f4f", "#7a2a2a"];
  return (
    <group rotation={[0, rotation, 0]}>
      <mesh position={[(x1 + x2) / 2, PUB_FLOOR_Y + 15, z]} material={toon("#3e160a")}>
        <boxGeometry args={[x2 - x1, 0.6, 0.3]} />
      </mesh>
      {Array.from({ length: Math.floor((x2 - x1) / 2.4) }, (_, i) => (
        <mesh key={i} position={[x1 + 1.2 + i * 2.4, PUB_FLOOR_Y + 11.5, z + 0.5]} material={toon(colours[i % colours.length])} castShadow>
          <capsuleGeometry args={[0.85, 4.4, 4, 10]} />
        </mesh>
      ))}
    </group>
  );
}


/** Back bar, built at person scale: x1..x2 and z in world units. */
function ScaledBackBar({ x1, x2, z, faceZ, rotation = 0, at = [0, 0, 0] }: { x1: number; x2: number; z: number; faceZ: number; rotation?: number; at?: V3 }) {
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={PERSON}>
      <BackBar x1={x1 / PERSON} x2={x2 / PERSON} z={z / PERSON} faceZ={faceZ} />
    </group>
  );
}

/** Counters under the bar tops, legs under the bench and table. */
function Furniture({ hole }: { hole: DressingProps["hole"] }) {
  return (
    <>
      {hole.pieces.map((f, i) => {
        if (f.kind !== "floor" || !f.thickness) return null;
        const fx1 = f.center[0] - f.size[0] / 2;
        const fx2 = f.center[0] + f.size[0] / 2;
        const fz1 = f.center[2] - f.size[1] / 2;
        const fz2 = f.center[2] + f.size[1] / 2;
        const under = f.center[1] - f.thickness;
        if (f.surface === "bar") return <Counter key={i} x1={fx1} z1={fz1} x2={fx2} z2={fz2} top={under} />;
        return <Legs key={i} x1={fx1} z1={fz1} x2={fx2} z2={fz2} top={under} />;
      })}
    </>
  );
}

function HoleFour() {
  return (
    <group>
      {/* Behind the bar to the west: the back bar and its mirror. */}
      <ScaledBackBar x1={-11} x2={11} z={0} faceZ={1} rotation={Math.PI / 2} at={[-15, 0, -1]} />
      {/* (She stands where the third stool would be, fanning herself.) */}
      {[-5.5, -1.5, 6.5].map((z) => (
        <Stool key={z} at={[5.2, 0, z]} height={7.4} />
      ))}
      <Elbow at={[2.9, BAR_Y + 0.02, -10.2]} rotation={Math.PI * 0.62} />
      <Crisps at={[-1.25, BAR_Y + 0.02, 5.6]} rotation={0.4} />
      <Crisps at={[1.5, BAR_Y - 0.02, -1.0]} rotation={-0.8} colour="#c0392b" />
    </group>
  );
}

function HoleFive() {
  return (
    <group>
      {/* The barman works the north side: the back bar behind him. */}
      <ScaledBackBar x1={-9} x2={10} z={0} faceZ={1} at={[0, 0, -12.5]} />
      {[-3.5, 1.0].map((z) => (
        <Stool key={z} at={[-1.8, 0, z]} height={7.4} />
      ))}
      <Stool at={[-3.0, 0, -0.9]} height={7.4} />
      <Crisps at={[3.6, BAR_Y + 0.02, 4.4]} rotation={1.2} />
      <Elbow at={[-8.6, BAR_Y + 0.02, -5.4]} rotation={0} />
    </group>
  );
}

function HoleSix() {
  return (
    <group>
      <ScaledBackBar x1={-9} x2={9} z={0} faceZ={-1} at={[0, 0, 13.5]} />
      <HideInOverview>
        <CardPlayer at={[8.6, 0, -4.6]} rotation={-Math.PI / 2} look={{ shirt: "#4a6fa5", legs: "#3a3a40", skin: SKIN[0], hair: "#d8d0c0" }} />
        <CardPlayer at={[2.4, 0, -11.2]} rotation={0} look={{ shirt: "#6a4a2a", legs: "#2a2f4f", skin: SKIN[2], hair: "#1b120a" }} />
      </HideInOverview>
      <SleepingDog at={[2.2, 0, -4.6]} rotation={0.3} scale={1.1} />
      <Chalkboard at={[-11, 0, -2]} rotation={Math.PI / 2} text={"Today\nPie & mash £9\nPloughman's £8\nQuiz Thurs!"} scale={1.2} />
      <CoatHooks x1={-10} x2={3} z={-15} />
      {/* The bench's high back. */}
      <mesh position={[-5.0, BENCH_BACK / 2, -1.8]} material={toon("#3e160a")} castShadow>
        <boxGeometry args={[0.5, BENCH_BACK, 6.8]} />
      </mesh>
    </group>
  );
}
const BENCH_BACK = 12;

export default function BarDressing({ hole }: DressingProps) {
  return (
    <group>
      <Furniture hole={hole} />
      {hole.number === 4 && <HoleFour />}
      {hole.number === 5 && <HoleFive />}
      {hole.number === 6 && <HoleSix />}
    </group>
  );
}
