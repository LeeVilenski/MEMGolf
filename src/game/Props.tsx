"use client";

// Frontier set dressing: livestock, townsfolk and odds and ends that sit around
// the holes. Purely visual (no colliders), chunky low-poly toon models.

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PALETTE, toon, toonMap } from "./materials";
import { boardsTexture, furTexture, hideTexture, wantedTexture, type WantedFace } from "./textures";
import { useGame } from "./store";
import { CPU_PLAYERS } from "./players";
import { BackBar, BrokenBottles, BrokenChair, Cards, LostHat, ToppledChair, UpturnedTable } from "./Brawl";

type V3 = [number, number, number];
interface PropProps {
  at: V3;
  rotation?: number;
  scale?: number;
}

/** Deterministic per-prop phase so herds don't move in lockstep. */
const phase = (at: V3) => (at[0] * 1.7 + at[2] * 2.3) % 6.28;

/** A tapered cylinder between two points (radius r at a, r2 at b). */
function Limb({ a, b, r, r2, mat }: { a: V3; b: V3; r: number; r2?: number; mat: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: va.add(vb).multiplyScalar(0.5), quat, len };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...a, ...b]);
  return (
    <mesh position={pos} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 12]} />
    </mesh>
  );
}

export function Cow({ at, rotation = 0, scale = 1 }: PropProps) {
  const head = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const ph = phase(at);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + ph;
    // Grazing: head dips down to the grass now and then; tail swishes.
    if (head.current) head.current.rotation.x = 0.15 + Math.max(0, Math.sin(t * 0.4)) * 0.6;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 2.2) * 0.35;
  });
  const hide = useMemo(() => toonMap(hideTexture()), []);
  const white = toon("#f4efe6");
  const black = toon("#2a2522");
  const pink = toon("#eaa6a0");
  const horn = toon("#efe2c0");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {/* barrel-shaped body with a hip and shoulder */}
      <mesh position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]} material={hide} castShadow>
        <capsuleGeometry args={[0.34, 0.78, 8, 18]} />
      </mesh>
      <mesh position={[0, 1.02, -0.45]} scale={[1, 0.85, 1]} material={hide} castShadow>
        <sphereGeometry args={[0.33, 16, 12]} />
      </mesh>
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => (
          <group key={`${x}${z}`} position={[x * 0.22, 0, z * 0.52]}>
            <Limb a={[0, 0.85, 0]} b={[0, 0.42, z * 0.02]} r={0.11} r2={0.075} mat={white} />
            <mesh position={[0, 0.42, z * 0.02]} material={white}>
              <sphereGeometry args={[0.078, 10, 8]} />
            </mesh>
            <Limb a={[0, 0.42, z * 0.02]} b={[0, 0.08, 0]} r={0.072} r2={0.062} mat={white} />
            <mesh position={[0, 0.05, 0.01]} material={black} castShadow>
              <cylinderGeometry args={[0.07, 0.085, 0.1, 10]} />
            </mesh>
          </group>
        )),
      )}
      {/* udder */}
      <mesh position={[0, 0.63, -0.32]} scale={[1, 0.75, 1.1]} material={pink}>
        <sphereGeometry args={[0.15, 12, 10]} />
      </mesh>
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => (
          <mesh key={`t${x}${z}`} position={[x * 0.06, 0.53, -0.32 + z * 0.06]} material={pink}>
            <cylinderGeometry args={[0.018, 0.014, 0.07, 6]} />
          </mesh>
        )),
      )}
      {/* neck and head */}
      <mesh position={[0, 1.08, 0.66]} scale={[0.85, 0.9, 1]} material={hide} castShadow>
        <sphereGeometry args={[0.27, 14, 10]} />
      </mesh>
      <group ref={head} position={[0, 1.15, 0.78]}>
        <mesh position={[0, 0, 0.2]} scale={[1, 1.05, 1.35]} material={white} castShadow>
          <sphereGeometry args={[0.19, 16, 12]} />
        </mesh>
        {/* a black patch over one eye */}
        <mesh position={[0.07, 0.06, 0.28]} scale={[1, 1, 1.1]} material={black}>
          <sphereGeometry args={[0.14, 12, 10, 0, Math.PI, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, -0.08, 0.45]} scale={[1.15, 0.85, 0.85]} material={pink} castShadow>
          <sphereGeometry args={[0.16, 14, 10]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.06, -0.05, 0.585]} material={black}>
              <sphereGeometry args={[0.025, 8, 6]} />
            </mesh>
            <mesh position={[s * 0.25, 0.06, 0.12]} rotation={[0, s * 0.3, s * -0.5]} scale={[1.7, 0.45, 1]} material={white}>
              <sphereGeometry args={[0.08, 10, 8]} />
            </mesh>
            <mesh position={[s * 0.27, 0.06, 0.14]} rotation={[0, s * 0.3, s * -0.5]} scale={[1.3, 0.3, 0.7]} material={pink}>
              <sphereGeometry args={[0.07, 10, 8]} />
            </mesh>
            <mesh position={[s * 0.14, 0.21, 0.1]} rotation={[0.2, 0, s * -0.9]} material={horn}>
              <coneGeometry args={[0.035, 0.18, 8]} />
            </mesh>
            <mesh position={[s * 0.13, 0.07, 0.36]} material={toon("#ffffff")}>
              <sphereGeometry args={[0.04, 10, 8]} />
            </mesh>
            <mesh position={[s * 0.14, 0.07, 0.385]} material={black}>
              <sphereGeometry args={[0.024, 8, 6]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={tail} position={[0, 1.2, -0.82]}>
        <Limb a={[0, 0, 0]} b={[0, -0.6, -0.05]} r={0.028} r2={0.02} mat={white} />
        <mesh position={[0, -0.64, -0.05]} scale={[1, 1.7, 1]} material={black}>
          <sphereGeometry args={[0.05, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
}

export function Horse({ at, rotation = 0, scale = 1, colour = "#7a4a26" }: PropProps & { colour?: string }) {
  const neck = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const ph = phase(at);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + ph;
    if (neck.current) neck.current.rotation.x = 0.55 + Math.sin(t * 0.7) * 0.08;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 1.6) * 0.25;
  });
  const coat = useMemo(() => toonMap(furTexture(), colour), [colour]);
  const leg = toon(colour);
  const sock = toon("#efe6d6");
  const mane = toon("#2b1a0e");
  const hoof = toon("#3a2a1e");
  const saddle = toon("#4a2c16");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 1.25, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 1, 1]} material={coat} castShadow>
        <capsuleGeometry args={[0.3, 0.9, 8, 18]} />
      </mesh>
      {/* chest and rump */}
      <mesh position={[0, 1.24, 0.48]} scale={[0.9, 1, 1]} material={coat} castShadow>
        <sphereGeometry args={[0.31, 16, 12]} />
      </mesh>
      <mesh position={[0, 1.3, -0.5]} scale={[0.95, 0.95, 1]} material={coat} castShadow>
        <sphereGeometry args={[0.32, 16, 12]} />
      </mesh>
      {[-1, 1].map((x) =>
        [-1, 1].map((z) => (
          <group key={`${x}${z}`} position={[x * 0.16, 0, z * 0.52]}>
            <Limb a={[0, 1.1, 0]} b={[0, 0.62, z * -0.03]} r={0.1} r2={0.06} mat={leg} />
            <mesh position={[0, 0.62, z * -0.03]} material={leg}>
              <sphereGeometry args={[0.062, 10, 8]} />
            </mesh>
            <Limb a={[0, 0.62, z * -0.03]} b={[0, 0.16, 0]} r={0.052} r2={0.045} mat={leg} />
            {/* white socks on the back legs */}
            <mesh position={[0, 0.16, 0]} material={z < 0 ? sock : leg}>
              <sphereGeometry args={[0.062, 10, 8]} />
            </mesh>
            <mesh position={[0, 0.06, 0.01]} material={hoof} castShadow>
              <cylinderGeometry args={[0.06, 0.075, 0.12, 10]} />
            </mesh>
          </group>
        )),
      )}
      {/* saddle, blanket, stirrups */}
      <mesh position={[0, 1.55, 0.05]} material={toon("#b03a2e")}>
        <boxGeometry args={[0.5, 0.03, 0.62]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.27, 1.45, 0.05]} rotation={[0, 0, s * 1.15]} material={toon("#b03a2e")}>
            <boxGeometry args={[0.24, 0.03, 0.62]} />
          </mesh>
          <mesh position={[s * 0.3, 1.18, 0.12]} rotation={[0, 0, s * 0.05]} material={saddle}>
            <boxGeometry args={[0.015, 0.4, 0.03]} />
          </mesh>
          <mesh position={[s * 0.31, 0.97, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={toon("#9a9aa0")}>
            <torusGeometry args={[0.05, 0.012, 5, 12]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.6, 0.05]} scale={[0.22, 0.08, 0.27]} material={saddle} castShadow>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <mesh position={[0, 1.66, -0.2]} scale={[0.18, 0.08, 0.06]} material={saddle}>
        <sphereGeometry args={[1, 12, 8]} />
      </mesh>
      <mesh position={[0, 1.7, 0.27]} material={saddle}>
        <cylinderGeometry args={[0.04, 0.05, 0.14, 8]} />
      </mesh>
      <group ref={neck} position={[0, 1.4, 0.62]}>
        <Limb a={[0, -0.05, 0]} b={[0, 0.78, 0.04]} r={0.21} r2={0.13} mat={coat} />
        {/* mane down the back of the neck */}
        <mesh position={[0, 0.42, -0.15]} scale={[0.45, 4.2, 1]} material={mane}>
          <sphereGeometry args={[0.1, 8, 10]} />
        </mesh>
        <group position={[0, 0.8, 0.05]} rotation={[1.55, 0, 0]}>
          <mesh position={[0, 0.17, 0]} scale={[0.9, 1, 1]} material={coat} castShadow>
            <capsuleGeometry args={[0.13, 0.34, 6, 14]} />
          </mesh>
          <mesh position={[0, 0.44, 0.02]} scale={[0.95, 0.85, 0.95]} material={coat} castShadow>
            <sphereGeometry args={[0.13, 14, 10]} />
          </mesh>
          {/* white blaze down the face */}
          <mesh position={[0, 0.22, -0.115]} scale={[0.3, 2.2, 0.25]} material={sock}>
            <sphereGeometry args={[0.06, 8, 8]} />
          </mesh>
          {/* bridle */}
          <mesh position={[0, 0.38, 0.01]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]} material={saddle}>
            <torusGeometry args={[0.135, 0.014, 5, 16]} />
          </mesh>
          {/* forelock */}
          <mesh position={[0, -0.05, -0.12]} scale={[0.6, 1.2, 0.5]} material={mane}>
            <sphereGeometry args={[0.08, 8, 6]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 0.08, -0.1, -0.1]} rotation={[-0.5, 0, s * -0.2]} material={coat}>
                <coneGeometry args={[0.04, 0.15, 8]} />
              </mesh>
              <mesh position={[s * 0.11, 0.04, -0.06]} material={toon("#1b120a")}>
                <sphereGeometry args={[0.028, 8, 6]} />
              </mesh>
              <mesh position={[s * 0.05, 0.54, -0.06]} material={toon("#2b1a0e")}>
                <sphereGeometry args={[0.018, 6, 5]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      <group ref={tail} position={[0, 1.42, -0.8]}>
        {[-0.04, 0, 0.04].map((x, i) => (
          <mesh key={i} position={[x, -0.33, -0.12 - i * 0.01]} rotation={[Math.PI + 0.35, 0, x * 2]} material={mane} castShadow>
            <coneGeometry args={[0.075, 0.8, 8]} />
          </mesh>
        ))}
        <mesh position={[0, -0.02, -0.02]} material={mane}>
          <sphereGeometry args={[0.065, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
}

/** A prospector swinging his pickaxe at a rock. */
export function Miner({ at, rotation = 0, scale = 1 }: PropProps) {
  const arms = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const ph = phase(at);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime + ph) % 1.6;
    // Slow wind-up, fast strike, short rest.
    const k = t < 0.9 ? t / 0.9 : t < 1.05 ? 1 - (t - 0.9) / 0.15 : 0;
    if (arms.current) arms.current.rotation.x = -2.4 * k + 0.5;
    if (body.current) body.current.rotation.x = 0.15 - k * 0.15;
  });
  const shirt = toon("#a8382c");
  const pants = toon("#3b4a6b");
  const skin = toon("#e9b98f");
  const beard = toon("#8a8278");
  const hat = toon("#e0b23a");
  const iron = toon("#6e7378");
  const wood = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {[-0.11, 0.11].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.38, 0]} material={pants} castShadow>
            <boxGeometry args={[0.16, 0.76, 0.18]} />
          </mesh>
          <mesh position={[x, 0.05, 0.05]} material={toon("#3a2414")}>
            <boxGeometry args={[0.18, 0.1, 0.28]} />
          </mesh>
        </group>
      ))}
      <group ref={body} position={[0, 0.76, 0]}>
        <mesh position={[0, 0.32, 0]} material={shirt} castShadow>
          <boxGeometry args={[0.44, 0.64, 0.26]} />
        </mesh>
        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, 0.32, 0.135]} material={toon("#3a2414")}>
            <boxGeometry args={[0.05, 0.64, 0.01]} />
          </mesh>
        ))}
        <mesh position={[0, 0.8, 0]} material={skin} castShadow>
          <boxGeometry args={[0.3, 0.32, 0.3]} />
        </mesh>
        <mesh position={[0, 0.68, 0.12]} material={beard}>
          <boxGeometry args={[0.3, 0.22, 0.1]} />
        </mesh>
        <mesh position={[0, 0.84, 0.155]} material={toon("#c98a6a")}>
          <boxGeometry args={[0.07, 0.08, 0.04]} />
        </mesh>
        {/* hard hat with candle lamp */}
        <mesh position={[0, 0.99, 0]} material={hat}>
          <cylinderGeometry args={[0.2, 0.22, 0.12, 10]} />
        </mesh>
        <mesh position={[0, 0.93, 0]} material={hat}>
          <cylinderGeometry args={[0.27, 0.27, 0.03, 12]} />
        </mesh>
        <mesh position={[0, 1.02, 0.2]} material={toon("#fff1a8")}>
          <sphereGeometry args={[0.045, 6, 5]} />
        </mesh>
        {/* arms + pickaxe, swinging from the shoulders */}
        <group ref={arms} position={[0, 0.56, 0.05]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.2, 0, 0.25]} rotation={[Math.PI / 2, 0, -s * 0.35]} material={shirt}>
              <boxGeometry args={[0.12, 0.5, 0.12]} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.5]} material={skin}>
            <boxGeometry args={[0.14, 0.12, 0.12]} />
          </mesh>
          <mesh position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]} material={wood}>
            <cylinderGeometry args={[0.03, 0.03, 0.75, 6]} />
          </mesh>
          <mesh position={[0, 0, 1.1]} rotation={[0, 0, 0]} material={iron}>
            <boxGeometry args={[0.06, 0.5, 0.06]} />
          </mesh>
        </group>
      </group>
      {/* the rock he's working */}
      <mesh position={[0, 0.2, 1.15]} material={toon("#8a7d6e")} castShadow>
        <dodecahedronGeometry args={[0.32, 0]} />
      </mesh>
      <mesh position={[0.18, 0.08, 1.35]} material={toon("#e0b23a")}>
        <dodecahedronGeometry args={[0.07, 0]} />
      </mesh>
    </group>
  );
}

export function Outhouse({ at, rotation = 0, scale = 1 }: PropProps) {
  const planks = toonMap(boardsTexture());
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 1.0, 0]} material={planks} castShadow>
        <boxGeometry args={[1.0, 2.0, 1.0]} />
      </mesh>
      <mesh position={[0, 2.08, -0.05]} rotation={[-0.18, 0, 0]} material={toon("#4a2c16")} castShadow>
        <boxGeometry args={[1.2, 0.08, 1.25]} />
      </mesh>
      <mesh position={[0, 0.9, 0.51]} material={toon("#7a4a26")}>
        <boxGeometry args={[0.7, 1.7, 0.03]} />
      </mesh>
      {/* the moon */}
      <mesh position={[0, 1.5, 0.53]} material={toon("#1d120a")}>
        <circleGeometry args={[0.09, 12, 0.6, 4.4]} />
      </mesh>
    </group>
  );
}

export function Well({ at, rotation = 0, scale = 1 }: PropProps) {
  const stone = toon("#9c8f80");
  const wood = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.4, 0]} material={stone} castShadow>
        <cylinderGeometry args={[0.7, 0.75, 0.8, 12, 1, true]} />
      </mesh>
      <mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#7d7064")}>
        <torusGeometry args={[0.7, 0.08, 6, 16]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#1c2a33")}>
        <circleGeometry args={[0.66, 16]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.68, 1.15, 0]} material={wood} castShadow>
          <boxGeometry args={[0.1, 1.5, 0.1]} />
        </mesh>
      ))}
      <mesh position={[0, 1.7, 0]} rotation={[0, 0, Math.PI / 4]} material={toon("#5a3a22")} castShadow>
        <boxGeometry args={[0.95, 0.95, 1.2]} />
      </mesh>
      <mesh position={[0, 1.4, 0]} rotation={[0, 0, Math.PI / 2]} material={wood}>
        <cylinderGeometry args={[0.06, 0.06, 1.4, 6]} />
      </mesh>
      <mesh position={[0, 1.05, 0]} material={toon("#8c5a2b")}>
        <cylinderGeometry args={[0.13, 0.11, 0.22, 8]} />
      </mesh>
    </group>
  );
}

export function Hay({ at, rotation = 0, scale = 1 }: PropProps) {
  const hay = toon("#e2c065");
  const band = toon("#8a6a2a");
  const bales: V3[] = [
    [0, 0.25, 0],
    [0.95, 0.25, 0.1],
    [0.45, 0.75, 0.05],
  ];
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {bales.map((p, i) => (
        <group key={i} position={p} rotation={[0, (i - 1) * 0.12, 0]}>
          <mesh material={hay} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.5, 0.55]} />
          </mesh>
          {[-0.22, 0.22].map((x) => (
            <mesh key={x} position={[x, 0, 0]} material={band}>
              <boxGeometry args={[0.03, 0.51, 0.56]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Campfire({ at, rotation = 0, scale = 1 }: PropProps) {
  const flame = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (flame.current) {
      flame.current.scale.set(1 + Math.sin(t * 13) * 0.08, 1 + Math.sin(t * 9 + 1) * 0.18, 1 + Math.cos(t * 11) * 0.08);
      flame.current.rotation.y = t * 0.8;
    }
  });
  const stone = toon("#7d7064");
  const log = toon("#5c3515");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45]} material={stone} castShadow>
            <dodecahedronGeometry args={[0.12, 0]} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.1, 0]} rotation={[0.25, (i * Math.PI * 2) / 3, Math.PI / 2]} material={log}>
          <cylinderGeometry args={[0.06, 0.06, 0.6, 6]} />
        </mesh>
      ))}
      <group ref={flame} position={[0, 0.15, 0]}>
        <mesh position={[0, 0.2, 0]}>
          <coneGeometry args={[0.2, 0.5, 7]} />
          <meshBasicMaterial color="#ff8a1f" />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <coneGeometry args={[0.11, 0.32, 6]} />
          <meshBasicMaterial color="#ffe066" />
        </mesh>
      </group>
      {/* spit and pot */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.5, 0.4, 0]} material={log}>
          <boxGeometry args={[0.05, 0.8, 0.05]} />
        </mesh>
      ))}
      <mesh position={[0, 0.78, 0]} rotation={[0, 0, Math.PI / 2]} material={log}>
        <cylinderGeometry args={[0.025, 0.025, 1.1, 5]} />
      </mesh>
      <mesh position={[0, 0.6, 0]} material={toon("#2e2e2e")}>
        <sphereGeometry args={[0.15, 8, 6, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7]} />
      </mesh>
    </group>
  );
}

/** A little steam locomotive and tender on a stretch of track. */
export function Train({ at, rotation = 0, scale = 1 }: PropProps) {
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!smoke.current) return;
    smoke.current.children.forEach((c, i) => {
      const k = (clock.elapsedTime * 0.5 + i / 3) % 1;
      c.position.set(0, k * 1.6, -k * 0.6);
      c.scale.setScalar(0.4 + k * 1.2);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
    });
  });
  const black = toon("#25262a");
  const red = toon("#a8382c");
  const brass = toon("#d4a640");
  const wood = toon(PALETTE.woodDark);
  const smokeMats = useMemo(
    () => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#d8d2c8", transparent: true, depthWrite: false })),
    [],
  );
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {/* track */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[0, 0.04, -4 + i * 0.8]} material={wood}>
          <boxGeometry args={[1.6, 0.08, 0.25]} />
        </mesh>
      ))}
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.11, 0]} material={toon("#8b8f94")}>
          <boxGeometry args={[0.07, 0.07, 8.4]} />
        </mesh>
      ))}
      {/* boiler */}
      <mesh position={[0, 1.15, 0.9]} rotation={[Math.PI / 2, 0, 0]} material={black} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 2.2, 14]} />
      </mesh>
      {[0.2, 1.0, 1.8].map((z) => (
        <mesh key={z} position={[0, 1.15, z]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
          <cylinderGeometry args={[0.57, 0.57, 0.06, 14]} />
        </mesh>
      ))}
      <mesh position={[0, 2.0, 1.6]} material={black} castShadow>
        <cylinderGeometry args={[0.28, 0.15, 0.8, 10]} />
      </mesh>
      <mesh position={[0, 1.8, 0.7]} material={brass}>
        <sphereGeometry args={[0.18, 8, 6]} />
      </mesh>
      {/* cowcatcher */}
      <mesh position={[0, 0.45, 2.2]} rotation={[0.5, 0, 0]} material={red} castShadow>
        <coneGeometry args={[0.6, 0.6, 4]} />
      </mesh>
      <mesh position={[0, 1.35, 2.05]} material={toon("#fff1a8")}>
        <boxGeometry args={[0.3, 0.3, 0.2]} />
      </mesh>
      {/* cab */}
      <mesh position={[0, 1.4, -0.65]} material={red} castShadow>
        <boxGeometry args={[1.3, 1.5, 1.0]} />
      </mesh>
      <mesh position={[0, 2.2, -0.65]} material={black} castShadow>
        <boxGeometry args={[1.5, 0.1, 1.3]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.66, 1.6, -0.65]} material={toon("#2c3e55")}>
          <boxGeometry args={[0.02, 0.45, 0.5]} />
        </mesh>
      ))}
      {/* wheels */}
      {[-0.55, 0.55].map((x) =>
        [-0.6, 0.5, 1.5].map((z, i) => (
          <mesh key={`${x}${z}`} position={[x, i === 0 ? 0.55 : 0.4, z]} rotation={[0, 0, Math.PI / 2]} material={red} castShadow>
            <cylinderGeometry args={[i === 0 ? 0.45 : 0.32, i === 0 ? 0.45 : 0.32, 0.1, 14]} />
          </mesh>
        )),
      )}
      {/* tender */}
      <mesh position={[0, 0.9, -2.35]} material={black} castShadow>
        <boxGeometry args={[1.3, 1.0, 1.9]} />
      </mesh>
      <mesh position={[0, 1.45, -2.35]} material={toon("#1a1a1a")}>
        <dodecahedronGeometry args={[0.6, 0]} />
      </mesh>
      {[-0.55, 0.55].map((x) =>
        [-2.95, -1.75].map((z) => (
          <mesh key={`t${x}${z}`} position={[x, 0.35, z]} rotation={[0, 0, Math.PI / 2]} material={red}>
            <cylinderGeometry args={[0.28, 0.28, 0.1, 12]} />
          </mesh>
        )),
      )}
      <group ref={smoke} position={[0, 2.4, 1.6]}>
        {smokeMats.map((m, i) => (
          <mesh key={i} material={m}>
            <icosahedronGeometry args={[0.3, 0]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Anvil({ at, rotation = 0, scale = 1 }: PropProps) {
  const iron = toon("#4a4d52");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.25, 0]} material={toon("#6b4a30")} castShadow>
        <cylinderGeometry args={[0.28, 0.32, 0.5, 10]} />
      </mesh>
      <mesh position={[0, 0.58, 0]} material={iron} castShadow>
        <boxGeometry args={[0.2, 0.16, 0.3]} />
      </mesh>
      <mesh position={[0, 0.72, 0]} material={iron} castShadow>
        <boxGeometry args={[0.28, 0.14, 0.55]} />
      </mesh>
      <mesh position={[0, 0.72, 0.38]} rotation={[-Math.PI / 2, 0, 0]} material={iron}>
        <coneGeometry args={[0.07, 0.25, 6]} />
      </mesh>
      <mesh position={[0.25, 0.82, -0.1]} rotation={[0, 0, 0.3]} material={toon(PALETTE.woodDark)}>
        <cylinderGeometry args={[0.02, 0.02, 0.4, 5]} />
      </mesh>
    </group>
  );
}

const CRIMES = [
  "FOR CHEATING AT CARDS",
  "FOR RUSTLING CATTLE",
  "FOR ROBBING THE STAGECOACH",
  "FOR JUMPING A CLAIM",
  "FOR MOVING THEIR BALL",
  "FOR SANDBAGGING",
];

/**
 * Who a poster is after: in a game with rivals, whoever is leading (once
 * someone is in front); otherwise one of the golfers in the game, or on the
 * menu one of the CPU outlaws. Each poster picks its own by where it stands.
 */
function useOutlaw(at: V3): WantedFace {
  const phase = useGame((s) => s.phase);
  const players = useGame((s) => s.players);
  const scores = useGame((s) => s.scores);
  const course = useGame((s) => s.course);
  const [ax, , az] = at;
  return useMemo(() => {
    const seed = Math.abs(Math.round(ax * 7 + az * 13));
    const pool = phase === "menu" || players.length === 0 ? CPU_PLAYERS : players;
    let who = pool[seed % pool.length];
    let crime = CRIMES[seed % CRIMES.length];
    if (phase !== "menu" && players.length > 1) {
      const rel = players.map((_, i) => (scores[i] ?? []).reduce<number>((t, v, h) => (v == null ? t : t + v - course[h].par), 0));
      const played = scores.some((r) => r.some((v) => v != null));
      const best = Math.min(...rel);
      const leaders = rel.flatMap((r, i) => (r === best ? [i] : []));
      if (played && leaders.length === 1) {
        who = players[leaders[0]];
        crime = "FOR STEALING THE LEAD";
      }
    }
    return {
      name: who.name,
      skin: who.look.skin,
      hair: who.look.hair,
      hairStyle: who.look.hairStyle,
      shirt: who.look.shirt,
      crime,
      reward: `$${(2 + (seed % 8)) * 100} REWARD`,
    };
  }, [phase, players, scores, course, ax, az]);
}

/** A wanted poster on a post, with a portrait of whoever is wanted. */
export function Wanted({ at, rotation = 0, scale = 1 }: PropProps) {
  const face = useOutlaw(at);
  const poster = useMemo(() => toonMap(wantedTexture(face)), [face]);
  const wood = toon(PALETTE.woodDark);
  const board = useMemo(() => toonMap(boardsTexture()), []);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.95, 0]} material={wood} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 1.9, 8]} />
      </mesh>
      <mesh position={[0, 1.42, 0.07]} material={board} castShadow>
        <boxGeometry args={[0.86, 1.08, 0.04]} />
      </mesh>
      {/* the poster, a touch crooked, pinned at the top corners */}
      <mesh position={[0, 1.41, 0.093]} rotation={[0, 0, 0.03]} material={poster}>
        <planeGeometry args={[0.72, 0.945]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.31, 1.83 + s * 0.01, 0.1]} material={toon("#9a9aa0")}>
          <sphereGeometry args={[0.018, 6, 5]} />
        </mesh>
      ))}
    </group>
  );
}

export function Hitch({ at, rotation = 0, scale = 1 }: PropProps) {
  const wood = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1, 0.5, 0]} material={wood} castShadow>
          <boxGeometry args={[0.12, 1, 0.12]} />
        </mesh>
      ))}
      <mesh position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} material={toon(PALETTE.wood)} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 2.2, 6]} />
      </mesh>
      <mesh position={[0, 0.25, 0.6]} material={toon("#8c5a2b")} castShadow>
        <boxGeometry args={[0.9, 0.3, 0.35]} />
      </mesh>
      <mesh position={[0, 0.39, 0.6]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#4a8bb5")}>
        <planeGeometry args={[0.8, 0.26]} />
      </mesh>
    </group>
  );
}

export function Chicken({ at, rotation = 0, scale = 1 }: PropProps) {
  const body = useRef<THREE.Group>(null);
  const ph = phase(at);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + ph;
    // Peck, peck, look about.
    if (body.current) {
      const peck = Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.7) > 0 ? 1 : 0);
      body.current.rotation.x = peck * 0.7;
      body.current.rotation.y = Math.sin(t * 0.5) * 0.8;
    }
  });
  const white = toon("#f6f1e6");
  const cream = toon("#e9dfc8");
  const red = toon("#d33a2c");
  const yellow = toon("#e0a030");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {[-0.04, 0.04].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.08, 0]} material={yellow}>
            <cylinderGeometry args={[0.009, 0.011, 0.15, 6]} />
          </mesh>
          {[-0.6, 0, 0.6].map((a) => (
            <mesh key={a} position={[Math.sin(a) * 0.025, 0.006, Math.cos(a) * 0.025]} rotation={[Math.PI / 2, 0, -a]} material={yellow}>
              <cylinderGeometry args={[0.006, 0.006, 0.05, 5]} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={body} position={[0, 0.14, 0]}>
        <mesh position={[0, 0.1, -0.01]} scale={[0.9, 0.85, 1.15]} material={white} castShadow>
          <sphereGeometry args={[0.12, 14, 10]} />
        </mesh>
        {/* fanned tail feathers */}
        {[-0.35, 0, 0.35].map((a) => (
          <mesh key={a} position={[a * 0.06, 0.2, -0.12]} rotation={[-0.5, 0, a]} scale={[1, 1, 0.4]} material={a === 0 ? white : cream}>
            <coneGeometry args={[0.04, 0.16, 8]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.1, 0.11, -0.02]} rotation={[0.3, 0, 0]} scale={[0.3, 0.6, 1]} material={cream}>
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 0.24, 0.09]} material={white} castShadow>
          <sphereGeometry args={[0.065, 12, 10]} />
        </mesh>
        {/* comb, wattle, beak, eyes */}
        {[-0.02, 0.01, 0.04].map((z, i) => (
          <mesh key={z} position={[0, 0.305 + (i === 1 ? 0.012 : 0), 0.08 + z]} material={red}>
            <sphereGeometry args={[0.022, 8, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.19, 0.15]} scale={[0.7, 1.3, 0.7]} material={red}>
          <sphereGeometry args={[0.02, 8, 6]} />
        </mesh>
        <mesh position={[0, 0.235, 0.165]} rotation={[Math.PI / 2, 0, 0]} material={yellow}>
          <coneGeometry args={[0.02, 0.055, 8]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.05, 0.25, 0.13]} material={toon("#1b1b22")}>
            <sphereGeometry args={[0.01, 6, 5]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A stretch of raised boardwalk with a rail. */
export function Boardwalk({ at, rotation = 0, scale = 1 }: PropProps) {
  const boards = useMemo(() => {
    const t = boardsTexture().clone();
    t.repeat.set(1, 4);
    t.needsUpdate = true;
    return toonMap(t);
  }, []);
  const wood = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.15, 0]} material={boards} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.12, 5]} />
      </mesh>
      {[-2.4, -0.8, 0.8, 2.4].map((z) => (
        <mesh key={z} position={[0.65, 0.5, z]} material={wood}>
          <boxGeometry args={[0.08, 0.7, 0.08]} />
        </mesh>
      ))}
      <mesh position={[0.65, 0.82, 0]} material={wood}>
        <boxGeometry args={[0.06, 0.06, 5]} />
      </mesh>
    </group>
  );
}

/** An ore cart parked on a short spur of rails. */
export function OreCart({ at, rotation = 0, scale = 1 }: PropProps) {
  const iron = toon("#5d6066");
  const wood = toon(PALETTE.woodDark);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[0, 0.03, -1.6 + i * 0.8]} material={wood}>
          <boxGeometry args={[1.1, 0.06, 0.18]} />
        </mesh>
      ))}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.09, 0]} material={toon("#8b8f94")}>
          <boxGeometry args={[0.05, 0.05, 3.4]} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0]} material={iron} castShadow>
        <cylinderGeometry args={[0.55, 0.42, 0.55, 4, 1, false, Math.PI / 4]} />
      </mesh>
      <mesh position={[0, 0.85, 0]} material={toon("#7d6a55")}>
        <dodecahedronGeometry args={[0.36, 0]} />
      </mesh>
      <mesh position={[0.15, 0.98, 0.1]} material={toon("#e0b23a")}>
        <dodecahedronGeometry args={[0.1, 0]} />
      </mesh>
      {[-0.35, 0.35].map((x) =>
        [-0.3, 0.3].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.2, z]} rotation={[0, 0, Math.PI / 2]} material={toon("#2e2e2e")}>
            <cylinderGeometry args={[0.13, 0.13, 0.06, 10]} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** A pickaxe left stuck in a rock. */
export function Pickaxe({ at, rotation = 0, scale = 1 }: PropProps) {
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.2, 0]} material={toon("#8a7d6e")} castShadow>
        <dodecahedronGeometry args={[0.35, 0]} />
      </mesh>
      <group position={[0.1, 0.45, 0]} rotation={[0, 0, -0.5]}>
        <mesh position={[0, 0.35, 0]} material={toon(PALETTE.woodDark)} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.8, 6]} />
        </mesh>
        <mesh position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#6e7378")} castShadow>
          <coneGeometry args={[0.05, 0.6, 5]} />
        </mesh>
      </group>
    </group>
  );
}

/** Prospector's gold pan and a sluice box by the water. */
export function GoldPan({ at, rotation = 0, scale = 1 }: PropProps) {
  const wood = toon(PALETTE.wood);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh position={[0, 0.06, 0]} material={toon("#6e7378")} castShadow>
        <cylinderGeometry args={[0.3, 0.2, 0.1, 14]} />
      </mesh>
      <mesh position={[0.05, 0.11, 0.03]} material={toon("#e0b23a")}>
        <dodecahedronGeometry args={[0.04, 0]} />
      </mesh>
      <group position={[0.9, 0.25, 0]} rotation={[0, 0, 0.15]}>
        <mesh material={wood} castShadow>
          <boxGeometry args={[1.4, 0.06, 0.4]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.1, s * 0.2]} material={wood}>
            <boxGeometry args={[1.4, 0.2, 0.04]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A stack of supply crates and a sack. */
export function Crates({ at, rotation = 0, scale = 1 }: PropProps) {
  const planks = toonMap(boardsTexture());
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {(
        [
          [0, 0.3, 0, 0.6, 0],
          [0.65, 0.25, 0.1, 0.5, 0.3],
          [0.15, 0.85, 0.05, 0.5, -0.2],
        ] as const
      ).map(([x, y, z, s, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, r, 0]} material={planks} castShadow receiveShadow>
          <boxGeometry args={[s, s, s]} />
        </mesh>
      ))}
      <mesh position={[-0.6, 0.25, 0.2]} scale={[1, 1.3, 0.9]} material={toon("#c8b48a")} castShadow>
        <sphereGeometry args={[0.25, 8, 6]} />
      </mesh>
    </group>
  );
}

/** Dispatch by decor item name (null if it isn't one of these). */
export function Prop({ item, ...p }: PropProps & { item: string; text?: string }) {
  switch (item) {
    case "cow":
      return <Cow {...p} />;
    case "horse":
      return <Horse {...p} />;
    case "miner":
      return <Miner {...p} />;
    case "outhouse":
      return <Outhouse {...p} />;
    case "well":
      return <Well {...p} />;
    case "hay":
      return <Hay {...p} />;
    case "campfire":
      return <Campfire {...p} />;
    case "train":
      return <Train {...p} />;
    case "anvil":
      return <Anvil {...p} />;
    case "wanted":
      return <Wanted {...p} />;
    case "hitch":
      return <Hitch {...p} />;
    case "chicken":
      return <Chicken {...p} />;
    case "boardwalk":
      return <Boardwalk {...p} />;
    case "minecartdecor":
      return <OreCart {...p} />;
    case "pickaxe":
      return <Pickaxe {...p} />;
    case "goldpan":
      return <GoldPan {...p} />;
    case "crates":
      return <Crates {...p} />;
    case "upturnedtable":
      return <UpturnedTable {...p} />;
    case "chair":
      return <ToppledChair {...p} />;
    case "brokenchair":
      return <BrokenChair {...p} />;
    case "bottles":
      return <BrokenBottles {...p} />;
    case "hat":
      return <LostHat {...p} />;
    case "cards":
      return <Cards {...p} />;
    case "backbar":
      return <BackBar {...p} />;
  }
  return null;
}
