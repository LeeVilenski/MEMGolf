"use client";

// Furniture and regulars for the Pub's games corner. Everything is at pub
// scale (1 unit is about 12 cm): a regular stands about 14 units tall, so
// close to the course you mostly see shoes and trouser legs.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { toon } from "../../materials";
import { signTexture } from "../../textures";
import { DartMesh } from "./Darts";
import { CoatStand, Pint, PubTable, Stool } from "../Props";
import type { PubPropPiece } from "../../holes/pubCornerTypes";

type V3 = [number, number, number];

/** How tall a regular is. */
export const PERSON = 14;

const chalkCache = new Map<string, THREE.CanvasTexture>();
/** A chalkboard: white chalk lines of text on slate. */
function chalkTexture(text: string) {
  let t = chalkCache.get(text);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const g = c.getContext("2d")!;
  g.fillStyle = "#23302a";
  g.fillRect(0, 0, c.width, c.height);
  // smudges
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 384, 30 + Math.random() * 60, 10 + Math.random() * 20, Math.random(), 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#f3f1e8";
  g.font = "bold 38px 'Comic Sans MS', 'Chalkboard', cursive";
  g.textAlign = "left";
  g.textBaseline = "top";
  text.split("|").forEach((line, i) => g.fillText(line, 28, 22 + i * 46));
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  chalkCache.set(text, t);
  return t;
}

/** A pub regular. `pose`: standing, throwing a dart, or sitting on a bench. */
export function Regular({
  at,
  rotation = 0,
  shirt = "#c0392b",
  trousers = "#2d3440",
  skin = "#e2b192",
  hair = "#3b2a1e",
  pose = "stand",
  pint = false,
  cap = false,
  name,
}: {
  at: V3;
  rotation?: number;
  shirt?: string;
  trousers?: string;
  skin?: string;
  hair?: string;
  pose?: "stand" | "throw" | "sit" | "cheer";
  pint?: boolean;
  cap?: boolean;
  name?: string;
}) {
  const H = PERSON;
  const arm = useRef<THREE.Group>(null);
  const other = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const seed = useMemo(() => (at[0] * 7.1 + at[2] * 3.3) % 6.28, [at]);
  const m = useMemo(
    () => ({
      shirt: toon(shirt),
      trousers: toon(trousers),
      skin: toon(skin),
      hair: toon(hair),
      shoe: toon("#1b1411"),
      sole: toon("#5a4636"),
      glass: new THREE.MeshStandardMaterial({ color: "#fff7e0", transparent: true, opacity: 0.35, roughness: 0.05 }),
      beer: toon("#c47a1c"),
      head: toon("#fbf3dc"),
      name: name ? new THREE.MeshBasicMaterial({ map: signTexture(name, "pub"), transparent: true }) : null,
    }),
    [shirt, trousers, skin, hair, name],
  );
  const sit = pose === "sit";
  const legH = H * 0.47;
  const hipY = sit ? H * 0.27 : legH;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    if (torso.current) torso.current.rotation.z = Math.sin(t * 0.6) * 0.02;
    if (arm.current) {
      if (pose === "throw") {
        // Wind up and let fly every few seconds.
        const u = (t % 4.5) / 4.5;
        arm.current.rotation.x = u < 0.7 ? -2.2 - Math.sin(u * 9) * 0.15 : -2.2 + Math.sin(((u - 0.7) / 0.3) * Math.PI) * 1.4;
      } else if (pose === "cheer") arm.current.rotation.x = -2.8 + Math.sin(t * 5) * 0.25;
      else arm.current.rotation.x = pint ? -0.9 + Math.max(0, Math.sin(t * 0.4)) ** 8 * -0.9 : Math.sin(t * 0.8) * 0.05;
    }
    if (other.current && pose === "cheer") other.current.rotation.x = -2.8 + Math.sin(t * 5 + 1) * 0.25;
  });
  const leg = (x: number) =>
    sit ? (
      <group key={x} position={[x, hipY, 0]}>
        <mesh position={[0, 0, H * 0.12]} rotation={[Math.PI / 2, 0, 0]} material={m.trousers} castShadow>
          <cylinderGeometry args={[H * 0.055, H * 0.05, H * 0.24, 10]} />
        </mesh>
        <mesh position={[0, -H * 0.13, H * 0.24]} material={m.trousers} castShadow>
          <cylinderGeometry args={[H * 0.045, H * 0.04, H * 0.26, 10]} />
        </mesh>
        <mesh position={[0, -H * 0.26 + H * 0.02, H * 0.27]} material={m.shoe} castShadow>
          <boxGeometry args={[H * 0.08, H * 0.05, H * 0.15]} />
        </mesh>
      </group>
    ) : (
      <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, legH * 0.5 + H * 0.03, 0]} material={m.trousers} castShadow>
          <cylinderGeometry args={[H * 0.058, H * 0.045, legH - H * 0.03, 16]} />
        </mesh>
        {/* shoes: what the ball mostly sees */}
        <mesh position={[0, H * 0.025, H * 0.03]} material={m.shoe} castShadow receiveShadow>
          <boxGeometry args={[H * 0.085, H * 0.05, H * 0.17]} />
        </mesh>
        <mesh position={[0, H * 0.004, H * 0.03]} material={m.sole}>
          <boxGeometry args={[H * 0.09, H * 0.008, H * 0.175]} />
        </mesh>
      </group>
    );
  return (
    // (All of him or none of him turns see-through in front of the camera, never just his top half.)
    <group position={at} rotation={[0, rotation, 0]} userData={{ fadeWhole: true }}>
      {leg(-H * 0.065)}
      {leg(H * 0.065)}
      <group ref={torso} position={[0, hipY, 0]}>
        <mesh position={[0, H * 0.03, 0]} scale={[1, 0.62, 0.66]} material={m.trousers} castShadow>
          <sphereGeometry args={[H * 0.122, 18, 12]} />
        </mesh>
        <mesh position={[0, H * 0.2, 0]} scale={[1, 1, 0.66]} material={m.shirt} castShadow>
          <capsuleGeometry args={[H * 0.13, H * 0.1, 8, 20]} />
        </mesh>
        <mesh position={[0, H * 0.33, 0]} material={m.skin}>
          <cylinderGeometry args={[H * 0.038, H * 0.044, H * 0.06, 12]} />
        </mesh>
        {/* a bit of a belly */}
        <mesh position={[0, H * 0.13, H * 0.06]} material={m.shirt} castShadow>
          <sphereGeometry args={[H * 0.11, 12, 10]} />
        </mesh>
        {m.name && (
          <mesh position={[0, H * 0.25, -H * 0.089]} rotation={[0, Math.PI, 0]} material={m.name}>
            <planeGeometry args={[H * 0.2, H * 0.06]} />
          </mesh>
        )}
        {/* head */}
        <mesh position={[0, H * 0.42, 0]} material={m.skin} castShadow>
          <sphereGeometry args={[H * 0.085, 22, 16]} />
        </mesh>
        <mesh position={[0, H * 0.465, -H * 0.01]} material={cap ? toon("#4a4a3a") : m.hair}>
          <sphereGeometry args={[H * 0.088, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {cap && (
          <mesh position={[0, H * 0.47, H * 0.07]} rotation={[0.2, 0, 0]} material={toon("#4a4a3a")}>
            <boxGeometry args={[H * 0.15, H * 0.012, H * 0.08]} />
          </mesh>
        )}
        <mesh position={[0, H * 0.4, H * 0.085]} material={toon("#c98a6e")}>
          <sphereGeometry args={[H * 0.018, 8, 6]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * H * 0.03, H * 0.425, H * 0.079]} material={toon("#1b120a")}>
            <sphereGeometry args={[H * 0.008, 8, 6]} />
          </mesh>
        ))}
        {/* arms: the right one throws / holds the pint */}
        <group ref={arm} position={[H * 0.145, H * 0.31, 0]}>
          <mesh position={[0, -H * 0.13, 0]} material={m.shirt} castShadow>
            <capsuleGeometry args={[H * 0.038, H * 0.2, 6, 14]} />
          </mesh>
          <mesh position={[0, -H * 0.28, 0]} material={m.skin}>
            <sphereGeometry args={[H * 0.035, 10, 8]} />
          </mesh>
          {pint && (
            <group position={[0, -H * 0.3, H * 0.04]}>
              <mesh position={[0, 0, 0]} material={m.beer}>
                <cylinderGeometry args={[H * 0.03, H * 0.026, H * 0.1, 12]} />
              </mesh>
              <mesh position={[0, H * 0.055, 0]} material={m.head}>
                <cylinderGeometry args={[H * 0.031, H * 0.031, H * 0.014, 12]} />
              </mesh>
            </group>
          )}
          {pose === "throw" && (
            <group position={[0, -H * 0.31, H * 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={0.6}>
              <DartMesh flight="#c0392b" trim="#f2d14a" />
            </group>
          )}
        </group>
        <group ref={other} position={[-H * 0.145, H * 0.31, 0]} rotation={[pose === "throw" ? -0.4 : 0, 0, 0.08]}>
          <mesh position={[0, -H * 0.13, 0]} material={m.shirt} castShadow>
            <capsuleGeometry args={[H * 0.038, H * 0.2, 6, 14]} />
          </mesh>
          <mesh position={[0, -H * 0.28, 0]} material={m.skin}>
            <sphereGeometry args={[H * 0.035, 10, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function PubProp({ piece }: { piece: PubPropPiece }) {
  const { item, at, rotation = 0, scale = 1, text, colour } = piece;
  const wood = toon("#6b3b1f");
  const woodDark = toon("#432313");
  switch (item) {
    case "dartsplayer":
      return <Regular at={at} rotation={rotation} shirt={colour ?? "#c0392b"} pose={text === "throw" ? "throw" : text === "cheer" ? "cheer" : "stand"} pint={text === "pint"} name="DOG & DUCK" />;
    case "skittlebench": {
      // The skittle team on their bench, cheering (or groaning).
      const L = 16 * scale;
      const seat = PERSON * 0.27;
      return (
        <group position={at} rotation={[0, rotation, 0]}>
          <mesh position={[0, seat - 0.3, -0.6]} material={wood} castShadow receiveShadow>
            <boxGeometry args={[L, 0.6, 3]} />
          </mesh>
          {[-L / 2 + 1, L / 2 - 1].map((x) => (
            <mesh key={x} position={[x, (seat - 0.6) / 2, -0.6]} material={woodDark} castShadow>
              <boxGeometry args={[0.6, seat - 0.6, 2.5]} />
            </mesh>
          ))}
          {[-0.35, -0.12, 0.12, 0.35].map((f, i) => (
            <Regular
              key={f}
              at={[f * L, 0, -0.6]}
              pose={i % 2 ? "cheer" : "sit"}
              shirt={["#2e6b3a", "#2e6b3a", "#2e6b3a", "#2e6b3a"][i]}
              trousers={i === 2 ? "#5b4a3a" : "#2d3440"}
              hair={["#3b2a1e", "#9a9a9a", "#c9a24a", "#1a1a1a"][i]}
              pint={i === 0}
            />
          ))}
        </group>
      );
    }
    case "stickerup":
      return <Regular at={at} rotation={rotation} shirt="#e8dcc0" trousers="#4a3b2c" cap pose={text === "cheer" ? "cheer" : "stand"} />;
    case "chalkboard": {
      const tex = chalkTexture(text ?? "DARTS");
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0, 0]} material={woodDark} castShadow>
            <boxGeometry args={[12.6, 9.6, 0.5]} />
          </mesh>
          <mesh position={[0, 0, 0.27]} material={new THREE.MeshBasicMaterial({ map: tex })}>
            <planeGeometry args={[12, 9]} />
          </mesh>
        </group>
      );
    }
    case "dartcabinet":
      // The empty cabinet on the wall, doors open, where the board used to hang.
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0, -0.6]} material={wood} castShadow receiveShadow>
            <boxGeometry args={[18, 18, 1.2]} />
          </mesh>
          <mesh position={[0, 0, 0.05]} material={toon("#1d1712")}>
            <boxGeometry args={[16, 16, 0.2]} />
          </mesh>
          {/* the pale patch and the bracket where the board was */}
          <mesh position={[0, 0, 0.17]} material={toon("#3a2d22")}>
            <circleGeometry args={[7.2, 40]} />
          </mesh>
          <mesh position={[0, 0, 0.3]} material={new THREE.MeshStandardMaterial({ color: "#9a9a9a", metalness: 0.4 })}>
            <boxGeometry args={[1.2, 1.2, 0.4]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 9, 0, 0]} rotation={[0, s * 2.1, 0]}>
              <mesh position={[-s * 4.5, 0, 0]} material={wood} castShadow>
                <boxGeometry args={[9, 18, 0.6]} />
              </mesh>
              <mesh position={[-s * 4.5, 0, 0.32]} material={new THREE.MeshBasicMaterial({ map: chalkTexture(s < 0 ? "301|D&D  ·  RED LION|180  |  140|100  |   60|45   |   85" : "SCORES|180! (Bert)|T20 D16|Dbl top to win") })}>
                <planeGeometry args={[7.4, 14]} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case "oche":
      return (
        <group position={at} rotation={[0, rotation, 0]}>
          <mesh position={[0, 0.25, 0]} material={new THREE.MeshStandardMaterial({ color: "#c9a14a", metalness: 0.4, roughness: 0.3 })} castShadow>
            <boxGeometry args={[12 * scale, 0.5, 0.8]} />
          </mesh>
        </group>
      );
    case "tankards":
      // A shelf of the team's own tankards.
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh material={wood} castShadow receiveShadow>
            <boxGeometry args={[12, 0.5, 2.4]} />
          </mesh>
          {[-4.5, -1.5, 1.5, 4.5].map((x, i) => (
            <Pint key={x} at={[x, 0.25, 0]} scale={1.1} full={[0.85, 0.3, 0.6, 0.95][i]} />
          ))}
        </group>
      );
    case "pintglass":
      return <Pint at={at} scale={scale} full={text ? Number(text) : 0.7} />;
    case "quizmachine": {
      const glow = new THREE.MeshBasicMaterial({ map: signTexture("QUIZ NIGHT", "pub") });
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 7, 0]} material={toon("#1f4f8a")} castShadow receiveShadow>
            <boxGeometry args={[6.5, 14, 4.5]} />
          </mesh>
          <mesh position={[0, 9, 2.26]} material={new THREE.MeshBasicMaterial({ color: "#7ad1ff" })}>
            <planeGeometry args={[5, 4]} />
          </mesh>
          <mesh position={[0, 12.6, 2.27]} material={glow}>
            <planeGeometry args={[5.6, 1.4]} />
          </mesh>
          {[-1.8, -0.6, 0.6, 1.8].map((x, i) => (
            <mesh key={x} position={[x, 6, 2.4]} material={toon(["#e53935", "#fdd835", "#43a047", "#1e88e5"][i])}>
              <cylinderGeometry args={[0.42, 0.42, 0.3, 12]} />
            </mesh>
          ))}
        </group>
      );
    }
    case "poster":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh material={new THREE.MeshBasicMaterial({ map: chalkTexture(text ?? "QUIZ NIGHT|Thursdays 8pm|£1 a head") })}>
            <planeGeometry args={[7, 5.2]} />
          </mesh>
        </group>
      );
    case "coatpile":
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          {/* a stool buried under coats */}
          {[
            [-1.6, 0, -1.6],
            [1.6, 0, -1.6],
            [-1.6, 0, 1.6],
            [1.6, 0, 1.6],
          ].map((p, i) => (
            <mesh key={i} position={[p[0], 5, p[2]]} material={woodDark} castShadow>
              <cylinderGeometry args={[0.35, 0.4, 10, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 10.5, 0]} material={toon("#3d4a5c")} castShadow>
            <sphereGeometry args={[4, 12, 8]} />
          </mesh>
          <mesh position={[1.4, 12, 0.8]} rotation={[0.3, 0, 0.4]} material={toon("#8a5a2b")} castShadow>
            <sphereGeometry args={[3, 12, 8]} />
          </mesh>
          <mesh position={[-1, 9, 2.6]} rotation={[0.9, 0, 0]} material={toon("#7d2a2a")} castShadow>
            <boxGeometry args={[5, 6, 0.6]} />
          </mesh>
        </group>
      );
    case "coatstand":
      return <CoatStand at={at} scale={scale} />;
    case "stool":
      return <Stool at={at} rotation={rotation} height={6 * scale} />;
    case "table":
      return (
        <group>
          <PubTable at={at} rotation={rotation} size={[12 * scale, 6 * scale, 8 * scale]} />
          <Pint at={[at[0] + 2 * scale, at[1] + 6 * scale, at[2] + 1]} full={0.4} />
          <Pint at={[at[0] - 2.5 * scale, at[1] + 6 * scale, at[2] - 1.5]} full={0.9} />
        </group>
      );
    case "speaker":
      // A floor speaker grille set into the boards.
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#1d1410")}>
            <circleGeometry args={[0.55, 24]} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ color: "#d8d8dc", metalness: 0.4, roughness: 0.3 })}>
            <ringGeometry args={[0.5, 0.6, 24]} />
          </mesh>
        </group>
      );
    case "lamp":
      // A low brass lamp hanging over the alley.
      return (
        <group position={at} scale={scale}>
          <mesh position={[0, 6, 0]} material={toon("#2a2a2a")}>
            <cylinderGeometry args={[0.08, 0.08, 12, 4]} />
          </mesh>
          <mesh position={[0, 0, 0]} material={new THREE.MeshStandardMaterial({ color: "#c9a14a", metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide })}>
            <coneGeometry args={[2.2, 1.8, 20, 1, true]} />
          </mesh>
          <mesh position={[0, -0.5, 0]} material={new THREE.MeshBasicMaterial({ color: "#fff1c2" })}>
            <sphereGeometry args={[0.6, 12, 8]} />
          </mesh>
          <pointLight position={[0, -1.2, 0]} intensity={14} distance={22} decay={1.6} color="#ffd9a0" />
        </group>
      );
    case "hatch":
      // The serving hatch through to the bar, a warm glow behind it.
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0, -0.3]} material={woodDark}>
            <boxGeometry args={[16, 11, 0.6]} />
          </mesh>
          <mesh position={[0, 0, 0.02]} material={new THREE.MeshBasicMaterial({ color: "#ffcf86" })}>
            <planeGeometry args={[13, 8]} />
          </mesh>
          <mesh position={[0, -4.6, 1.2]} material={wood} castShadow>
            <boxGeometry args={[15, 0.8, 3]} />
          </mesh>
          <Pint at={[-3, -4.2, 1.2]} scale={1.2} full={0.9} />
          <Pint at={[2.5, -4.2, 1.4]} scale={1.2} full={0.95} />
        </group>
      );
    case "bowlreturn":
      // The trapdoor at the end of the alley the regular's ball drops through.
      return (
        <group position={at} rotation={[0, rotation, 0]} scale={scale}>
          <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#120c08")}>
            <planeGeometry args={[1.3, 1.1]} />
          </mesh>
          <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshStandardMaterial({ color: "#a88a4a", metalness: 0.7, roughness: 0.4 })}>
            <ringGeometry args={[0.62, 0.7, 4, 1, Math.PI / 4]} />
          </mesh>
        </group>
      );
    case "dartlying": {
      // A dart stuck in at a shallow angle: tip at `at`, pointing (rotation = heading, scale = climb angle).
      const pitch = piece.scale ?? 0.25;
      const dir = new THREE.Vector3(Math.sin(rotation) * Math.cos(pitch), Math.sin(pitch), Math.cos(rotation) * Math.cos(pitch));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return (
        <group position={at} quaternion={q}>
          <DartMesh flight={colour ?? "#1f5fa8"} trim="#f4f4f4" length={Number(text ?? 5)} />
        </group>
      );
    }
    case "panelwall": {
      // A stretch of the pub's wall: dark panelling to the dado rail, nicotine-cream plaster above.
      const W = 20 * scale;
      return (
        <group position={at} rotation={[0, rotation, 0]}>
          <mesh position={[0, 4.5, 0]} material={woodDark} receiveShadow>
            <boxGeometry args={[W - 0.04, 9, 1]} />
          </mesh>
          {Array.from({ length: Math.round(W / 5) }, (_, i) => (
            <mesh key={i} position={[-W / 2 + 2.5 + i * 5, 4.5, 0.52]} material={wood}>
              <boxGeometry args={[4, 6.5, 0.1]} />
            </mesh>
          ))}
          <mesh position={[0, 9.2, 0.3]} material={wood}>
            <boxGeometry args={[W, 0.6, 1.4]} />
          </mesh>
          <mesh position={[0, 19.5, -0.2]} material={toon("#e6d3a3")} receiveShadow>
            <boxGeometry args={[W - 0.08, 20.9, 0.56]} />
          </mesh>
          {/* timber framing */}
          {Array.from({ length: Math.round(W / 10) + 1 }, (_, i) => (
            <mesh key={`b${i}`} position={[-W / 2 + (i * W) / Math.round(W / 10), 19.5, 0.15]} material={woodDark}>
              <boxGeometry args={[0.9, 20.9, 0.5]} />
            </mesh>
          ))}
          <mesh position={[0, 29.6, 0.3]} material={woodDark}>
            <boxGeometry args={[W + 0.04, 0.76, 1.6]} />
          </mesh>
        </group>
      );
    }
    case "bin":
      return null;
  }
}
