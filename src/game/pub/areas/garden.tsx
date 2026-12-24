"use client";

// Dressing for holes 16 to 18. Out of the back door into the beer garden at
// dusk (fairy lights, the duck pond, the pub's glowing back windows), then
// back inside for the lock-in (chairs up, the landlord mopping, the shutter
// coming down) and the long last hole home to the doormat by the front door.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { DressingProps } from "./index";
import type { HoleDef } from "../../holes/types";
import type { PubLook } from "../time";
import { toon, toonMap } from "../../materials";
import { repeated } from "../../textures";
import { Chalkboard, HideInOverview, Pint, Regular, SleepingDog, SnoozingRegular } from "../Props";
import { Fire } from "../PubRoom";
import { brassTexture, flagstoneTexture, matTexture, oakTexture, wainscotTexture } from "../textures";
import { brickTexture, hedgeTexture, limewashTexture } from "../gardenTextures";
import { CRATE17, GARDEN_PROPS, GATE17 } from "../../holes/pub/garden";
import { DESERT_Y, GROUND_Y } from "../../constants";
import { gameRefs } from "../../refs";
import { dimAt } from "../clock";
import { Static, asStatic } from "../../Static";

type V3 = [number, number, number];

/** Seeded random for scattering scenery the same way every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ================================================================ hole 16: outdoors

/** The sky at dusk: deep blue overhead, a last orange glow low in the west, stars coming out. */
function DuskSky() {
  const { geom, mat, stars, starMat } = useMemo(() => {
    const geom = new THREE.SphereGeometry(190, 32, 20);
    const top = new THREE.Color("#0c1233");
    const mid = new THREE.Color("#2a2d63");
    const low = new THREE.Color("#a5566a");
    const glow = new THREE.Color("#f09a52");
    const pos = geom.attributes.position;
    const cols: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 190;
      const x = pos.getX(i) / 190;
      if (y > 0.35) c.copy(mid).lerp(top, Math.min(1, (y - 0.35) / 0.5));
      else if (y > 0.05) c.copy(low).lerp(mid, (y - 0.05) / 0.3);
      else c.copy(low);
      // The sunset glow, strongest in the west.
      const west = Math.max(0, -x) * Math.max(0, 1 - Math.abs(y - 0.06) / 0.25);
      c.lerp(glow, west * 0.85);
      cols.push(c.r, c.g, c.b);
    }
    geom.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    const r = rng(5);
    const sp: number[] = [];
    for (let i = 0; i < 500; i++) {
      const a = r() * Math.PI * 2;
      const y = 0.25 + r() * 0.75;
      const h = Math.sqrt(1 - y * y);
      sp.push(Math.cos(a) * h * 180, y * 180, Math.sin(a) * h * 180);
    }
    const stars = new THREE.BufferGeometry();
    stars.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    const starMat = new THREE.PointsMaterial({ color: "#fff8e0", size: 1.1, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.85 });
    return { geom, mat, stars, starMat };
  }, []);
  return (
    <group renderOrder={-1}>
      <mesh geometry={geom} material={mat} renderOrder={-1} />
      <points geometry={stars} material={starMat} />
      {/* A rising moon over the trees. */}
      <mesh position={[70, 60, -140]}>
        <sphereGeometry args={[7, 24, 16]} />
        <meshBasicMaterial color="#f6efd2" fog={false} />
      </mesh>
      <mesh position={[70, 60, -141]}>
        <sphereGeometry args={[11, 24, 16]} />
        <meshBasicMaterial color="#f6efd2" fog={false} transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The back of the pub: old brick, limewashed upper storey, glowing windows, the back door open. */
function PubBack({ z }: { z: number }) {
  const brick = useMemo(() => toonMap(repeated(brickTexture(), 9, 2.2)), []);
  const lime = useMemo(() => toonMap(repeated(limewashTexture(), 4, 1)), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffc66e", fog: false }), []);
  const glowDim = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e89a4a", fog: false }), []);
  const frame = toon("#2b1a10");
  const downstairs = [-22, -12, 9, 19, 29];
  const upstairs = [-24, -12, 0, 12, 24];
  return (
    <group position={[0, 0, z]}>
      <HideInOverview>
        <Static>
          <mesh position={[0, 7, 3]} material={brick} castShadow receiveShadow>
            <boxGeometry args={[80, 14, 6]} />
          </mesh>
          <mesh position={[0, 21, 3]} material={lime} castShadow receiveShadow>
            <boxGeometry args={[80, 14, 6]} />
          </mesh>
          {/* Thatched-looking roof slope. */}
          <mesh position={[0, 31, 6]} rotation={[-0.75, 0, 0]} material={toon("#5a4630")} castShadow>
            <boxGeometry args={[84, 1.4, 16]} />
          </mesh>
          {/* Chimney. */}
          <mesh position={[22, 36, 9]} material={brick}>
            <boxGeometry args={[5, 14, 5]} />
          </mesh>
          {downstairs.map((x, i) => (
            <group key={x} position={[x, 6.5, -0.05]}>
              <mesh material={i % 2 ? glow : glowDim}>
                <planeGeometry args={[5.4, 6.4]} />
              </mesh>
              {/* Leaded panes. */}
              {[-1.35, 0, 1.35].map((dx) => (
                <mesh key={dx} position={[dx, 0, 0.02]} material={frame}>
                  <boxGeometry args={[0.14, 6.4, 0.1]} />
                </mesh>
              ))}
              {[-1.6, 0, 1.6].map((dy) => (
                <mesh key={`h${dy}`} position={[0, dy, 0.02]} material={frame}>
                  <boxGeometry args={[5.4, 0.14, 0.1]} />
                </mesh>
              ))}
              <mesh position={[0, -3.5, -0.3]} material={toon("#d9cdb4")}>
                <boxGeometry args={[6.2, 0.5, 1]} />
              </mesh>
              {/* A window box of flowers. */}
              <mesh position={[0, -4.2, -0.8]} material={toon("#3c2a1a")}>
                <boxGeometry args={[5.6, 0.9, 1]} />
              </mesh>
              {Array.from({ length: 7 }, (_, k) => (
                <mesh key={k} position={[-2.4 + k * 0.8, -3.6, -0.9]} material={toon(["#d8406a", "#f2d24a", "#f6f0e8", "#a04ad8"][(k + i) % 4])}>
                  <icosahedronGeometry args={[0.42, 0]} />
                </mesh>
              ))}
            </group>
          ))}
          {upstairs.map((x, i) => (
            <group key={x} position={[x, 21, -0.05]}>
              <mesh material={i === 1 || i === 3 ? glow : toon("#1b2140")}>
                <planeGeometry args={[4, 5]} />
              </mesh>
              <mesh position={[0, 0, 0.02]} material={frame}>
                <boxGeometry args={[0.16, 5, 0.1]} />
              </mesh>
            </group>
          ))}
          {/* The back door, standing open, the bar's warm light spilling out. */}
          <group position={[-2.1, 0, -0.06]}>
            <mesh position={[0, 5.5, 0]} material={glow}>
              <planeGeometry args={[6, 11]} />
            </mesh>
            {[-3.3, 3.3].map((x) => (
              <mesh key={x} position={[x, 5.6, -0.1]} material={frame} castShadow>
                <boxGeometry args={[0.7, 11.4, 0.7]} />
              </mesh>
            ))}
            <mesh position={[0, 11.5, -0.1]} material={frame}>
              <boxGeometry args={[7.4, 0.8, 0.8]} />
            </mesh>
            <mesh position={[-6.6, 5.4, -0.9]} rotation={[0, 0.2, 0]} material={toon("#3d5a3a")} castShadow>
              <boxGeometry args={[6, 10.8, 0.4]} />
            </mesh>
            {/* The lamp over the door. */}
            <mesh position={[0, 13.2, -0.8]} material={toon("#1a1a1a")}>
              <boxGeometry args={[1.1, 1.6, 1.1]} />
            </mesh>
            <mesh position={[0, 13.1, -1.4]}>
              <sphereGeometry args={[0.45, 10, 8]} />
              <meshBasicMaterial color="#ffe0a0" fog={false} />
            </mesh>
            <pointLight position={[0, 12, -3]} color="#ffbe6a" intensity={90} distance={40} decay={1.4} />
          </group>
          {/* Hanging baskets between the windows. */}
          {[-17, 4, 24].map((x) => (
            <HangingBasket key={x} at={[x, 11.5, -1.6]} />
          ))}
        </Static>
</HideInOverview>
      {/* A bench against the wall, and a sign for the garden. */}
      <Chalkboard at={[5.5, 0, -2.2]} rotation={0.3} text={"BEER\nGARDEN\nOPEN"} scale={1.3} />
    </group>
  );
}

function HangingBasketView({ at, scale = 1 }: { at: V3; scale?: number }) {
  const cols = ["#d8406a", "#f2d24a", "#ffffff", "#5a9a3a", "#a04ad8", "#ff7a3a", "#3a7a2a"];
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, 2, 0]} material={toon("#1a1a1a")}>
        <cylinderGeometry args={[0.05, 0.05, 4, 4]} />
      </mesh>
      <mesh material={toon("#4a3a2a")}>
        <sphereGeometry args={[1.4, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      </mesh>
      {Array.from({ length: 11 }, (_, k) => {
        const a = k * 2.4;
        const r = 0.6 + (k % 3) * 0.35;
        return (
          <mesh key={k} position={[Math.cos(a) * r, 0.25 - (k % 4) * 0.35, Math.sin(a) * r]} material={toon(cols[k % cols.length])}>
            <icosahedronGeometry args={[0.45, 0]} />
          </mesh>
        );
      })}
    </group>
  );
}

const BULB_COLOURS = ["#fff2c4", "#ffcf5a", "#ff6a5a", "#7ad86a", "#6ab0ff", "#ffcf5a"];

/** Strings of fairy lights sagging between the pub wall and the posts at the end of the garden. */
function FairyLights({ strings }: { strings: [V3, V3][] }) {
  const group = useRef<THREE.Group>(null);
  const bulbs = useMemo(() => {
    const out: { p: THREE.Vector3; c: string; i: number }[] = [];
    strings.forEach(([a, b], s) => {
      const A = new THREE.Vector3(...a);
      const B = new THREE.Vector3(...b);
      const n = Math.round(A.distanceTo(B) / 1.6);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = A.clone().lerp(B, t);
        p.y -= Math.sin(t * Math.PI) * 3.2;
        out.push({ p, c: BULB_COLOURS[(i + s) % BULB_COLOURS.length], i: out.length });
      }
    });
    return out;
  }, [strings]);
  const mats = useMemo(() => BULB_COLOURS.map((c) => new THREE.MeshBasicMaterial({ color: c, fog: false })), []);
  const wire = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    strings.forEach(([a, b]) => {
      const A = new THREE.Vector3(...a);
      const B = new THREE.Vector3(...b);
      for (let i = 0; i < 24; i++) {
        for (const t of [i / 24, (i + 1) / 24]) {
          const p = A.clone().lerp(B, t);
          p.y -= Math.sin(t * Math.PI) * 3.2 - 0.25;
          pts.push(p);
        }
      }
    });
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [strings]);
  // A gentle twinkle.
  useFrame(({ clock, camera }) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((m, i) => {
      const k = 0.85 + Math.sin(t * 2.3 + i * 1.7) * 0.15;
      m.scale.setScalar(k);
      // Not right in front of the camera.
      m.visible = m.position.distanceToSquared(camera.position) > 70;
    });
  });
  return (
    <HideInOverview>
      <lineSegments geometry={wire}>
        <lineBasicMaterial color="#1a1a1a" />
      </lineSegments>
      <group ref={group}>
        {bulbs.map((b) => (
          <mesh key={b.i} position={b.p} material={mats[BULB_COLOURS.indexOf(b.c)]}>
            <sphereGeometry args={[0.28, 8, 6]} />
          </mesh>
        ))}
      </group>
      {/* A few warm pools of light from the strings. */}
      {[0.3, 0.7].flatMap((t) =>
        strings.slice(0, 2).map(([a, b], s) => {
          const p = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t);
          return <pointLight key={`${t}${s}`} position={[p.x, p.y - 3, p.z]} color="#ffd08a" intensity={28} distance={26} decay={1.5} />;
        }),
      )}
    </HideInOverview>
  );
}

/** The duck pond: dark water with lily pads, reeds round the edge and two ducks paddling. */
function DuckPond({ at, r }: { at: [number, number]; r: number }) {
  const ducks = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const d = ducks.current;
    if (!d) return;
    const t = clock.elapsedTime * 0.25;
    d.children.forEach((c, i) => {
      const a = t * (i ? -1 : 1) + i * 2.4;
      const rr = r * (0.45 + i * 0.15);
      c.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      c.rotation.y = -a + (i ? 0 : Math.PI);
      c.position.y = Math.sin(clock.elapsedTime * 2 + i) * 0.02;
    });
  });
  const water = useMemo(() => new THREE.MeshPhongMaterial({ color: "#1d3a4a", shininess: 80, specular: "#88aacc", transparent: true, opacity: 0.92 }), []);
  const reeds = useMemo(() => {
    const out: { x: number; z: number; h: number; lean: number }[] = [];
    const rr = rng(3);
    for (let i = 0; i < 40; i++) {
      const a = rr() * Math.PI * 2;
      const d = r * (0.88 + rr() * 0.2);
      out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h: 0.8 + rr() * 1.4, lean: (rr() - 0.5) * 0.4 });
    }
    // Keep the reeds off the lawn side where the ball can roll in.
    return out.filter((q) => q.x < -r * 0.2 || Math.abs(q.z) > r * 0.85);
  }, [r]);
  const y = GROUND_Y - 0.28;
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={water} receiveShadow>
        <circleGeometry args={[r + 0.05, 40]} />
      </mesh>
      {[
        [0.8, 1.1, 0.4],
        [-0.6, -1.4, 0.32],
        [1.6, -0.6, 0.28],
        [-1.8, 0.6, 0.36],
      ].map(([x, z, s], i) => (
        <mesh key={i} position={[x, y + 0.01, z]} rotation={[-Math.PI / 2, 0, i]} material={toon("#4d8a3a")}>
          <circleGeometry args={[s, 12, 0.4, Math.PI * 2 - 0.5]} />
        </mesh>
      ))}
      {reeds.map((q, i) => (
        <mesh key={i} position={[q.x, GROUND_Y + q.h / 2 - 0.2, q.z]} rotation={[q.lean, 0, -q.lean]} material={toon(i % 3 ? "#5a7a32" : "#7a6a3a")}>
          <cylinderGeometry args={[0.03, 0.05, q.h, 4]} />
        </mesh>
      ))}
      <group ref={ducks} position={[0, y, 0]}>
        {[0, 1].map((i) => (
          <group key={i} scale={0.5}>
            <mesh position={[0, 0.25, 0]} scale={[1.4, 0.8, 0.9]} material={toon(i ? "#7a5a3a" : "#8a6a4a")}>
              <sphereGeometry args={[0.45, 12, 8]} />
            </mesh>
            <mesh position={[0.55, 0.65, 0]} material={toon(i ? "#7a5a3a" : "#2e6a3a")}>
              <sphereGeometry args={[0.24, 10, 8]} />
            </mesh>
            <mesh position={[0.82, 0.6, 0]} rotation={[0, 0, -Math.PI / 2]} material={toon("#e8a23a")}>
              <coneGeometry args={[0.08, 0.24, 6]} />
            </mesh>
            {!i && (
              <mesh position={[0.48, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} material={toon("#f0f0f0")}>
                <torusGeometry args={[0.14, 0.03, 4, 10]} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

/** A picnic table at course scale: slatted top and benches on A-frame legs. */
function PicnicTable({ at, rotation, top = 0.74, bench = 0.42, parasol = false }: { at: [number, number]; rotation: number; top?: number; bench?: number; parasol?: boolean }) {
  const oak = toonMap(oakTexture());
  const leg = toon("#5c3a1e");
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, rotation, 0]}>
      {/* Slats along the top and the benches (the playable surfaces are drawn by their floors). */}
      {[-0.51, -0.17, 0.17, 0.51].map((x) => (
        <mesh key={x} position={[x, top + 0.004, 0]} material={toon("#6e4628")}>
          <boxGeometry args={[0.02, 0.005, 5.4]} />
        </mesh>
      ))}
      {[-1, 1].flatMap((s) =>
        [-2.0, 2.0].map((z) => (
          <group key={`${s}${z}`} position={[s * 0.36, 0, z]}>
            <mesh position={[0, top / 2, 0]} rotation={[0, 0, -s * 0.35]} material={leg} castShadow>
              <boxGeometry args={[0.1, top / Math.cos(0.35), 0.12]} />
            </mesh>
          </group>
        )),
      )}
      {[-2.0, 2.0].map((z) => (
        <mesh key={z} position={[0, bench - 0.06, z]} material={leg}>
          <boxGeometry args={[2.4, 0.08, 0.12]} />
        </mesh>
      ))}
      {/* Pints left on the table, one with a wasp after it. */}
      <Pint at={[0.25, top, 1.6]} scale={0.12} full={0.35} />
      <Pint at={[-0.3, top, -1.9]} scale={0.12} full={0.7} />
      <Wasp at={[0.25, top + 0.45, 1.6]} />
      {parasol && (
        <HideInOverview>
          <mesh position={[0, top + 1.2, 0]} material={toon("#d8d0c0")}>
            <cylinderGeometry args={[0.04, 0.04, 2.4, 6]} />
          </mesh>
          <mesh position={[0, top + 2.3, 0]} material={toon("#b23a32")} castShadow>
            <coneGeometry args={[2.1, 0.7, 8, 1, true]} />
          </mesh>
        </HideInOverview>
      )}
      {void oak}
    </group>
  );
}

/** A wasp circling a pint. */
function Wasp({ at }: { at: V3 }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!g.current) return;
    g.current.position.set(at[0] + Math.cos(t * 3.1) * 0.25, at[1] + Math.sin(t * 7) * 0.06, at[2] + Math.sin(t * 3.1) * 0.25);
    g.current.rotation.y = -t * 3.1;
  });
  return (
    <group ref={g}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={toon("#e8c020")}>
        <capsuleGeometry args={[0.025, 0.05, 4, 6]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} material={new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5 })}>
        <boxGeometry args={[0.02, 0.005, 0.09]} />
      </mesh>
    </group>
  );
}

/** A terracotta tub of geraniums (the post that stops the ball is hidden in it). */
function FlowerTubView({ at, r }: { at: V3; r: number }) {
  const cols = ["#e03a4a", "#f2f0e8", "#e86a9a", "#d8406a"];
  return (
    <group position={at}>
      <mesh position={[0, 0.25, 0]} material={toon("#b8613a")} castShadow>
        <cylinderGeometry args={[r, r * 0.8, 0.5, 16]} />
      </mesh>
      <mesh position={[0, 0.47, 0]} material={toon("#c97048")}>
        <torusGeometry args={[r, 0.04, 6, 18]} />
      </mesh>
      <mesh position={[0, 0.5, 0]} material={toon("#3a6a2a")}>
        <sphereGeometry args={[r * 0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {Array.from({ length: 9 }, (_, k) => {
        const a = k * 2.3;
        const d = (k % 3) * r * 0.3;
        return (
          <mesh key={k} position={[Math.cos(a) * d, 0.55 + r * 0.5 - d * 0.4, Math.sin(a) * d]} material={toon(cols[k % cols.length])}>
            <icosahedronGeometry args={[0.1, 0]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A sunken bed of roses: dark soil below the lawn, bushes in full flower. (Out of bounds: nothing in it is solid.) */
function RoseBedView({ outline }: { outline: [number, number][] }) {
  const xs = outline.map((p) => p[0]);
  const [z1, z2] = [outline[2][1], outline[0][1]];
  const [x1, x2] = [Math.max(outline[0][0], outline[3][0]), Math.min(outline[1][0], outline[2][0])];
  const cols = ["#e8344a", "#ff8fb0", "#fff0e0", "#e8344a", "#ffc23a"];
  const nx = Math.max(1, Math.round((x2 - x1) / 0.55));
  return (
    <group>
      <mesh position={[(Math.min(...xs) + Math.max(...xs)) / 2, -0.32, (z1 + z2) / 2]} material={toon("#4a2c1a")} receiveShadow>
        <boxGeometry args={[Math.max(...xs) - Math.min(...xs), 0.1, z2 - z1]} />
      </mesh>
      {Array.from({ length: nx * 4 }, (_, k) => {
        const i = k % nx;
        const j = Math.floor(k / nx);
        const x = x1 + ((i + 0.5) * (x2 - x1)) / nx;
        const z = z1 + ((j + 0.5) * (z2 - z1)) / 4;
        return (
          <group key={k} position={[x, -0.18, z]}>
            <mesh material={toon("#2f6a2c")} castShadow>
              <icosahedronGeometry args={[0.2, 1]} />
            </mesh>
            {[0, 2.1, 4.2].map((a, m) => (
              <mesh key={a} position={[Math.cos(a + k) * 0.11, 0.15 + m * 0.02, Math.sin(a + k) * 0.11]} material={toon(cols[(k + m) % cols.length])}>
                <icosahedronGeometry args={[0.065, 0]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

/** Trees and the garden's far hedge and wall, dark against the dusk. */
function GardenEdge() {
  const trees = useMemo(() => {
    const r = rng(17);
    const out: { x: number; z: number; s: number; kind: number }[] = [];
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + r() * Math.PI; // north half
      const d = 30 + r() * 40;
      out.push({ x: Math.cos(a) * d * 1.3, z: Math.sin(a) * d - 6, s: 0.8 + r() * 0.8, kind: i % 3 });
    }
    return out;
  }, []);
  const hedge = useMemo(() => toonMap(repeated(hedgeTexture(), 10, 1)), []);
  const brick = useMemo(() => toonMap(repeated(brickTexture(), 14, 1)), []);
  return (
    <HideInOverview>
      <Static>
        {/* The garden's back wall and a tall hedge either side. */}
        <mesh position={[0, 3, -24]} material={brick} castShadow receiveShadow>
          <boxGeometry args={[70, 6, 1.2]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 24, 4, -6]} material={hedge} castShadow receiveShadow>
            <boxGeometry args={[3, 8, 36]} />
          </mesh>
        ))}
        {trees.map((t, i) => (
          <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
            <mesh position={[0, 5, 0]} material={toon("#3a2a1e")}>
              <cylinderGeometry args={[0.6, 0.9, 10, 6]} />
            </mesh>
            {t.kind === 0 ? (
              <mesh position={[0, 15, 0]} material={toon("#1f3a26")}>
                <coneGeometry args={[6, 16, 8]} />
              </mesh>
            ) : (
              <>
                <mesh position={[0, 13, 0]} material={toon(t.kind === 1 ? "#24452a" : "#2c4a24")}>
                  <icosahedronGeometry args={[6.5, 1]} />
                </mesh>
                <mesh position={[3, 11, 2]} material={toon("#24452a")}>
                  <icosahedronGeometry args={[4, 1]} />
                </mesh>
              </>
            )}
          </group>
        ))}
      </Static>
</HideInOverview>
  );
}

/** A smoking shelter: a lean-to on posts with a bucket of sand for the dog ends. */
function SmokingShelter({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  const wood = toon("#4a3020");
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <HideInOverview>
        {[
          [-3, -2],
          [3, -2],
          [-3, 2],
          [3, 2],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 3.5 + (z < 0 ? 0.6 : 0), z]} material={wood} castShadow>
            <boxGeometry args={[0.4, 7 + (z < 0 ? 1.2 : 0), 0.4]} />
          </mesh>
        ))}
        <mesh position={[0, 7.6, 0]} rotation={[-0.15, 0, 0]} material={toon("#6a6e72")} castShadow>
          <boxGeometry args={[7.4, 0.25, 5.2]} />
        </mesh>
        <mesh position={[0, 3, -2.06]} material={toonMap(oakTexture())}>
          <boxGeometry args={[6.2, 6, 0.2]} />
        </mesh>
        <Regular at={[1, 0, 0]} rotation={-0.4} scale={0.42} coat="#5a3a3a" seed={2} />
      </HideInOverview>
      <mesh position={[-2, 0.6, 1]} material={toon("#b0201a")}>
        <cylinderGeometry args={[0.5, 0.45, 1.2, 12]} />
      </mesh>
    </group>
  );
}

/** Where the back of the pub stands: well clear of the camera behind the tee. */
const PUB_Z = 17;

/** Hole 16: everything round the beer garden. Played outdoors, so this replaces the pub room. */
export function BeerGarden({ hole, look }: { hole: HoleDef; look: PubLook }) {
  const P = GARDEN_PROPS.hole16;
  void look;
  void hole;
  const paving = useMemo(() => toonMap(repeated(flagstoneTexture(), 8, 1.4)), []);
  return (
    <group>
      <DuskSky />
      <PubBack z={PUB_Z} />
      {/* The paved yard between the back door and the patio. */}
      <mesh position={[0, -0.02, (12.1 + PUB_Z) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={paving} receiveShadow>
        <planeGeometry args={[30, PUB_Z - 12.1]} />
      </mesh>
      <GardenEdge />
      <FairyLights
        strings={[
          [
            [-14, 16, PUB_Z - 0.2],
            [-10, 11, -20],
          ],
          [
            [6, 16, PUB_Z - 0.2],
            [-2, 11, -20],
          ],
          [
            [18, 16, PUB_Z - 0.2],
            [12, 11, -20],
          ],
          [
            [-14, 11, -8],
            [16, 11, -8],
          ],
        ]}
      />
      {/* Posts holding up the far end of the fairy lights. */}
      <HideInOverview>
        {[-10, -2, 12].map((x) => (
          <mesh key={x} position={[x, 5.5, -20]} material={toon("#3a2a1e")} castShadow>
            <cylinderGeometry args={[0.25, 0.3, 11, 6]} />
          </mesh>
        ))}
        {[-14, 16].map((x) => (
          <mesh key={x} position={[x, 5.5, -8]} material={toon("#3a2a1e")} castShadow>
            <cylinderGeometry args={[0.25, 0.3, 11, 6]} />
          </mesh>
        ))}
      </HideInOverview>
      <DuckPond at={P.pond.at} r={P.pond.r} />
      {P.beds.map((b, i) => (
        <RoseBed key={i} outline={b} />
      ))}
      <PicnicTable at={P.table.at} rotation={P.table.rotation} />
      <PicnicTable at={P.table2.at} rotation={P.table2.rotation} top={0.75} parasol />
      {/* The second table's top and benches, drawn (it isn't part of the course). */}
      <group position={[P.table2.at[0], 0, P.table2.at[1]]} rotation={[0, P.table2.rotation, 0]}>
        <mesh position={[0, 0.72, 0]} material={toonMap(oakTexture())} castShadow receiveShadow>
          <boxGeometry args={[1.24, 0.06, 2.5]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.0, 0.4, 0]} material={toonMap(oakTexture())} castShadow>
            <boxGeometry args={[0.44, 0.05, 2.5]} />
          </mesh>
        ))}
      </group>
      {P.tubs.map(([x, z, r], i) => (
        <FlowerTub key={i} at={[x, 0, z]} r={r} />
      ))}
      <SmokingShelter at={[14, 0, 6]} rotation={-Math.PI / 2} />
      {/* Patio pots and a stack of folded chairs by the wall. */}
      <FlowerTub at={[-6.2, 0, 11.3]} r={0.38} />
      <FlowerTub at={[6.2, 0, 11.3]} r={0.38} />
      {/* The dog's water bowl by the back door. */}
      <mesh position={[-4.8, 0.06, 13.4]} material={toon("#b23a32")}>
        <cylinderGeometry args={[0.24, 0.2, 0.12, 14]} />
      </mesh>
    </group>
  );
}

// ================================================================ hole 17: the lock-in

/** A high-backed oak settle: a panelled back and a seat, as long as `len`, its back along local x. */
function SettleView({ len, height = 1.15, depth = 0.42 }: { len: number; height?: number; depth?: number }) {
  const oak = useMemo(() => toonMap(repeated(wainscotTexture(), len / 6, 0.4)), [len]);
  const dark = toon("#2b170b");
  return (
    <group>
      <mesh position={[0, height / 2, 0]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[len, height, depth]} />
      </mesh>
      {/* Capping rail and the seat cushions along both sides. */}
      <mesh position={[0, height + 0.03, 0]} material={dark}>
        <boxGeometry args={[len + 0.06, 0.06, depth + 0.08]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.46, (s * depth) / 2]} material={toon("#6e2a22")}>
          <boxGeometry args={[len - 0.1, 0.08, 0.04]} />
        </mesh>
      ))}
      {/* End posts. */}
      {[-1, 1].map((s) => (
        <mesh key={`e${s}`} position={[(s * len) / 2, height / 2 + 0.06, 0]} material={dark} castShadow>
          <boxGeometry args={[0.1, height + 0.12, depth + 0.1]} />
        </mesh>
      ))}
    </group>
  );
}

/** A little pub table with two chairs upside down on top of it (last orders). */
function TableChairsUpView({ at, seed = 0 }: { at: [number, number]; seed?: number }) {
  const oak = toonMap(oakTexture());
  const leg = toon("#2b170b");
  const chair = (rot: number, dx: number) => (
    <group position={[dx, 0.78, 0]} rotation={[Math.PI, rot, 0]}>
      {/* seat (now upside down), legs pointing up, back hanging down */}
      <mesh position={[0, 0, 0]} material={oak}>
        <boxGeometry args={[0.5, 0.05, 0.5]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.2, -0.24, sz * 0.2]} material={leg}>
            <cylinderGeometry args={[0.02, 0.02, 0.46, 5]} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.28, -0.23]} material={oak}>
        <boxGeometry args={[0.48, 0.5, 0.04]} />
      </mesh>
    </group>
  );
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, seed * 0.7, 0]}>
      <mesh position={[0, 0.72, 0]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.06, 1.6]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.68, 0.35, sz * 0.68]} material={leg} castShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.7, 6]} />
          </mesh>
        )),
      )}
      {chair(0.2, -0.35)}
      {chair(Math.PI - 0.15, 0.35)}
    </group>
  );
}

/** Rows of bottles on mirrored shelves behind the bar, with the optics and the till. */
function BackBar({ z, x1, x2 }: { z: number; x1: number; x2: number }) {
  const len = x2 - x1;
  const bottles = useMemo(() => {
    const r = rng(9);
    const out: { x: number; y: number; c: string; h: number }[] = [];
    for (const y of [1.05, 1.75, 2.45]) {
      for (let x = x1 + 0.3; x < x2 - 0.3; x += 0.32 + r() * 0.12) out.push({ x, y, c: ["#2f6a3a", "#7a3a1a", "#d8c8a0", "#3a4a8a", "#9a2a2a", "#e8e0c8"][Math.floor(r() * 6)], h: 0.3 + r() * 0.2 });
    }
    return out;
  }, [x1, x2]);
  const glass = useMemo(() => new THREE.MeshPhongMaterial({ color: "#9fb8c8", shininess: 120, specular: "#ffffff" }), []);
  return (
    <group position={[0, 0, z]}>
      <HideInOverview>
        <Static>
          <mesh position={[(x1 + x2) / 2, 1.6, -0.35]} material={glass}>
            <boxGeometry args={[len, 2.8, 0.05]} />
          </mesh>
          <mesh position={[(x1 + x2) / 2, 3.2, -0.2]} material={toonMap(oakTexture())} castShadow>
            <boxGeometry args={[len + 0.4, 0.4, 0.7]} />
          </mesh>
          {[1.05, 1.75, 2.45].map((y) => (
            <mesh key={y} position={[(x1 + x2) / 2, y - 0.03, -0.15]} material={toon("#3a2010")}>
              <boxGeometry args={[len, 0.05, 0.4]} />
            </mesh>
          ))}
          {bottles.map((b, i) => (
            <group key={i} position={[b.x, b.y, -0.15]}>
              <mesh position={[0, b.h / 2, 0]} material={toon(b.c)}>
                <cylinderGeometry args={[0.07, 0.08, b.h, 8]} />
              </mesh>
              <mesh position={[0, b.h + 0.06, 0]} material={toon(b.c)}>
                <cylinderGeometry args={[0.025, 0.05, 0.12, 6]} />
              </mesh>
            </group>
          ))}
        </Static>
</HideInOverview>
      {/* The low back counter, the till with its drawer hanging open, and a stack of glasses. */}
      <mesh position={[(x1 + x2) / 2, 0.38, -0.2]} material={toonMap(oakTexture())} castShadow receiveShadow>
        <boxGeometry args={[len, 0.76, 0.5]} />
      </mesh>
      <group position={[x1 + len * 0.7, 0.76, -0.2]}>
        <mesh position={[0, 0.2, 0]} material={toon("#3a3a3e")} castShadow>
          <boxGeometry args={[0.6, 0.4, 0.4]} />
        </mesh>
        <mesh position={[0, 0.06, 0.28]} material={toon("#55555a")}>
          <boxGeometry args={[0.5, 0.1, 0.3]} />
        </mesh>
      </group>
    </group>
  );
}

/** A beer pump: a tall handle with a clip on the front. */
function BeerPumpView({ at, clip }: { at: V3; clip: string }) {
  const brass = toonMap(brassTexture());
  return (
    <group position={at}>
      <mesh position={[0, 0.06, 0]} material={brass}>
        <cylinderGeometry args={[0.08, 0.1, 0.12, 10]} />
      </mesh>
      <mesh position={[0, 0.42, 0]} rotation={[-0.2, 0, 0]} material={toon("#2b170b")} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.62, 8]} />
      </mesh>
      <mesh position={[0, 0.58, 0.05]} rotation={[-0.2, 0, 0]} material={toon(clip)}>
        <boxGeometry args={[0.14, 0.18, 0.02]} />
      </mesh>
    </group>
  );
}

/** The last-orders bell on its bracket: it swings (and the lights go down) when it rings. */
function LastOrdersBell({ at, dim }: { at: V3; dim?: { period: number; length: number; phase?: number } }) {
  const bell = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!bell.current) return;
    const k = dim ? dimAt({ kind: "dim", ...dim }, gameRefs.physTime) : 0;
    bell.current.rotation.z = k > 0.05 ? Math.sin(clock.elapsedTime * 18) * 0.5 * k : 0;
  });
  const brass = toonMap(brassTexture());
  return (
    <group position={at}>
      <mesh position={[0, 0.5, 0]} material={toon("#1a1a1a")}>
        <boxGeometry args={[0.08, 0.08, 0.7]} />
      </mesh>
      <group ref={bell} position={[0, 0.45, 0.3]}>
        <mesh position={[0, -0.25, 0]} material={brass} castShadow>
          <cylinderGeometry args={[0.12, 0.26, 0.36, 14, 1, true]} />
        </mesh>
        <mesh position={[0, -0.05, 0]} material={brass}>
          <sphereGeometry args={[0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, -0.95, 0]} material={toon("#b8a070")}>
          <cylinderGeometry args={[0.012, 0.012, 0.9, 4]} />
        </mesh>
      </group>
    </group>
  );
}

/** Hole 17's kicker: a beer crate tipped back on a wedge, bottles still in it, a bar towel up the slope. */
function TippedCrateView() {
  const P = GARDEN_PROPS.hole17;
  const [run, rise] = CRATE17[CRATE17.length - 1];
  const red = toon("#c0392b");
  const slope = Math.atan2(rise, run);
  return (
    <group position={P.crate} rotation={[0, Math.atan2(P.crateDir[0], P.crateDir[1]), 0]}>
      {/* The sides, slatted, following the slope up. */}
      {[-1, 1].flatMap((s) =>
        [0.05, 0.26].map((d) => (
          <mesh key={`${s}${d}`} position={[s * 0.49, rise / 2 - d + 0.06, run / 2]} rotation={[-slope, 0, 0]} material={red} castShadow>
            <boxGeometry args={[0.06, 0.13, Math.hypot(run, rise)]} />
          </mesh>
        )),
      )}
      {/* The high end, the handle slot in it, and the bottles showing through. */}
      <mesh position={[0, rise / 2 - 0.05, run + 0.03]} material={red} castShadow>
        <boxGeometry args={[1.04, rise - 0.06, 0.07]} />
      </mesh>
      <mesh position={[0, rise * 0.72, run + 0.07]} material={toon("#3a0f0a")}>
        <boxGeometry args={[0.36, 0.11, 0.02]} />
      </mesh>
      {[-0.3, 0, 0.3].map((x) => (
        <mesh key={x} position={[x, rise * 0.3, run - 0.25]} material={toon("#6b3a14")}>
          <cylinderGeometry args={[0.1, 0.1, rise * 0.55, 10]} />
        </mesh>
      ))}
    </group>
  );
}

function LockIn({ hole }: { hole: HoleDef }) {
  const P = GARDEN_PROPS.hole17;
  const dim = hole.pieces.find((p) => p.kind === "dim");
  const oak = toonMap(oakTexture());
  return (
    <group>
      {/* The two settles (their colliders are hidden walls). */}
      {/* (The first in two lengths, with the swinging end panel between them.) */}
      {[
        [-3.4, GATE17.x1],
        [GATE17.x2, 8.1],
      ].map(([a, b]) => (
        <group key={a} position={[(a + b) / 2, 0, 6.2]}>
          <Settle len={b - a} />
        </group>
      ))}
      <group position={[(-8.1 + 3.4) / 2, 0, 0.6]}>
        <Settle len={11.5} />
      </group>
      {/* A regular who never went home, asleep on the settle. */}
      <SnoozingRegular at={[4.2, 0.45, 6.5]} rotation={0} scale={0.12} />
      {P.tables.map((t, i) => (
        <TableChairsUp key={i} at={t} seed={i} />
      ))}
      {/* The counter's panelled front, pumps at the flap end, and the back bar. */}
      <mesh position={[(-8.1 + 5.4) / 2, P.counterY / 2, -4.42]} material={useMemo(() => toonMap(repeated(wainscotTexture(), 2, 0.3)), [])} receiveShadow>
        <planeGeometry args={[13.5, P.counterY]} />
      </mesh>
      <mesh position={[(-8.1 + 5.4) / 2, P.counterY + 0.02, -4.38]} material={toonMap(brassTexture())}>
        <cylinderGeometry args={[0.03, 0.03, 13.5, 6]} />
      </mesh>
      {[3.6, 4.2, 4.8].map((x, i) => (
        <BeerPump key={x} at={[x, P.counterY, -4.75]} clip={["#c0392b", "#2a6a3a", "#e0b030"][i]} />
      ))}
      <BackBar z={-8.1} x1={-8.1} x2={8.1} />
      {P.kegs.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.35, 0]} material={toon("#9aa0a8")} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.7, 16]} />
          </mesh>
          {[0.12, 0.58].map((y) => (
            <mesh key={y} position={[0, y, 0]} material={toon("#6a6e74")}>
              <torusGeometry args={[0.32, 0.025, 6, 18]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* The tipped-up beer crate that's the kicker. */}
      <TippedCrate />
      {dim && dim.kind === "dim" && <LastOrdersBell at={P.bell} dim={dim} />}
      {/* The dog in its basket in the corner, a "Time please" chalkboard, and the fruit machine switched off. */}
      <group position={[9.6, 0, 10.4]}>
        <mesh position={[0, 0.2, 0]} material={toon("#9a7a4a")} castShadow>
          <cylinderGeometry args={[1.1, 1.0, 0.4, 18, 1, true]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#7a2a2a")}>
          <circleGeometry args={[1.0, 18]} />
        </mesh>
        <SleepingDog at={[0, 0.05, 0]} rotation={0.6} scale={0.28} colour="#b07a45" />
      </group>
      <Chalkboard at={[-9.6, 0, 9.5]} rotation={0.5} text={"TIME\nPLEASE!"} scale={1.2} />
      <HideInOverview>
        <group position={[-10.2, 0, 3]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 1.4, 0]} material={toon("#3a1a4a")} castShadow>
            <boxGeometry args={[1.6, 2.8, 1]} />
          </mesh>
          <mesh position={[0, 1.9, 0.51]} material={toon("#1a1420")}>
            <planeGeometry args={[1.2, 0.8]} />
          </mesh>
        </group>
      </HideInOverview>
      <mesh visible={false} material={oak} />
    </group>
  );
}

// ================================================================ hole 18: time, gentlemen

/** A stack of plastic beer crates with bottle tops showing (the steps down off the bar). */
function CrateStackView({ x1, z1, x2, z2, top }: { x1: number; z1: number; x2: number; z2: number; top: number }) {
  const n = Math.max(1, Math.round((x2 - x1) / 0.9));
  const w = (x2 - x1) / n;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[x1 + w * (i + 0.5), 0, (z1 + z2) / 2]}>
          <mesh position={[0, top / 2, 0]} material={toon(i % 2 ? "#2a6a3a" : "#c0392b")} castShadow receiveShadow>
            <boxGeometry args={[w - 0.04, top - 0.01, z2 - z1 - 0.04]} />
          </mesh>
          {Array.from({ length: 6 }, (_, k) => (
            <mesh key={k} position={[((k % 3) - 1) * w * 0.28, top - 0.05, (Math.floor(k / 3) - 0.5) * 0.45]} material={toon("#d8b23a")}>
              <cylinderGeometry args={[0.05, 0.05, 0.04, 8]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** A pool table at course scale: baize top, cushions, pockets and the last frame's balls. */
function PoolTableView({ at }: { at: [number, number] }) {
  const oak = toonMap(oakTexture());
  const balls = ["#e8c020", "#1a3aa0", "#c0302a", "#5a2a8a", "#e8702a", "#1a7a3a", "#7a1a1a", "#111111", "#f4f0e6"];
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh position={[0, 0.55, 0]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.5, 3.6]} />
      </mesh>
      <mesh position={[0, 0.81, 0]} material={toon("#1f6a3a")} receiveShadow>
        <boxGeometry args={[4.9, 0.02, 3.1]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 0, 1].map((k) => (
          <mesh key={`${sx}${k}`} position={[k * 2.4, 0.82, sx * 1.52]} material={toon("#111111")}>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 10]} />
          </mesh>
        )),
      )}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 2.3, 0.15, sz * 1.4]} material={toon("#2b170b")}>
            <cylinderGeometry args={[0.18, 0.14, 0.3, 8]} />
          </mesh>
        )),
      )}
      {balls.map((c, i) => (
        <mesh key={i} position={[-1.6 + (i % 4) * 0.9 + (i > 3 ? 0.4 : 0), 0.88, -0.8 + Math.floor(i / 4) * 0.7]} material={toon(c)}>
          <sphereGeometry args={[0.07, 10, 8]} />
        </mesh>
      ))}
      <mesh position={[0.4, 0.9, 1.0]} rotation={[0, 0.3, Math.PI / 2 - 0.02]} material={toon("#c8a070")}>
        <cylinderGeometry args={[0.015, 0.03, 3.6, 6]} />
      </mesh>
    </group>
  );
}

/** The front of the pub from the inside: the door wide open onto the dark lane, the pub sign outside. */
function FrontDoorOut() {
  const night = useMemo(() => new THREE.MeshBasicMaterial({ color: "#0d1430", fog: false }), []);
  const cobbles = useMemo(() => toonMap(repeated(flagstoneTexture(), 2, 1)), []);
  const wall = useMemo(() => toonMap(repeated(wainscotTexture(), 6, 1.2)), []);
  const sign = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (sign.current) sign.current.rotation.x = Math.sin(clock.elapsedTime * 1.4) * 0.12;
  });
  return (
    <group>
      <HideInOverview>
        {/* The front wall, either side of the doorway. */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[5 + s * (1.4 + 25), 7, 13.0]} material={wall} castShadow receiveShadow>
            <boxGeometry args={[50, 14, 0.6]} />
          </mesh>
        ))}
        <mesh position={[5, 10.5, 13.0]} material={wall}>
          <boxGeometry args={[2.8, 7, 0.6]} />
        </mesh>
        {/* The door itself swung back against the wall. */}
        <mesh position={[3.4, 3.5, 13.0 - 1.6]} rotation={[0, Math.PI / 2, 0]} material={toonMap(oakTexture())} castShadow>
          <boxGeometry args={[3, 7, 0.2]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`f${s}`} position={[5 + s * 1.45, 3.5, 12.8]} material={toon("#24130a")} castShadow>
            <boxGeometry args={[0.3, 7, 0.4]} />
          </mesh>
        ))}
      </HideInOverview>
      {/* The lane outside: cobbles, the night beyond, a street lamp and the swinging sign. */}
      <mesh position={[5, DESERT_Y + 0.01, 16]} rotation={[-Math.PI / 2, 0, 0]} material={cobbles} receiveShadow>
        <planeGeometry args={[14, 6]} />
      </mesh>
      <mesh position={[5, 6, 19]} rotation={[0, Math.PI, 0]} material={night}>
        <planeGeometry args={[30, 16]} />
      </mesh>
      <group position={[9, 0, 17]}>
        <mesh position={[0, 4, 0]} material={toon("#1a1a1a")}>
          <cylinderGeometry args={[0.15, 0.2, 8, 8]} />
        </mesh>
        <mesh position={[0, 8.3, 0]}>
          <boxGeometry args={[0.7, 0.9, 0.7]} />
          <meshBasicMaterial color="#ffd890" fog={false} />
        </mesh>
        <pointLight position={[0, 7.6, -1]} color="#ffd890" intensity={40} distance={20} decay={1.5} />
      </group>
      <group position={[1.5, 9, 14.2]}>
        <mesh position={[0, 0.6, 0]} material={toon("#1a1a1a")}>
          <boxGeometry args={[0.1, 0.1, 2.2]} />
        </mesh>
        <group ref={sign} position={[0, 0.55, 1]}>
          <mesh position={[0, -1.1, 0]} material={toon("#2a3a5a")} castShadow>
            <boxGeometry args={[0.12, 2, 1.6]} />
          </mesh>
          <mesh position={[0.07, -1.1, 0]} rotation={[0, Math.PI / 2, 0]} material={toon("#c08a3a")}>
            <circleGeometry args={[0.5, 14]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Regulars putting their coats on and heading for the door. */
function LeavingRegulars() {
  return (
    <group>
      <Regular at={[10.5, 0, 8.5]} rotation={-2.6} scale={0.13} coat="#5a4a3a" seed={1} />
      <Regular at={[11.2, 0, 6.8]} rotation={-2.2} scale={0.13} coat="#3c4a5c" seed={3} />
      <Regular at={[-10.4, 0, -4]} rotation={1.2} scale={0.13} coat="#6a2a2a" seed={2} />
    </group>
  );
}

function TimeGentlemen({ look }: { look: PubLook }) {
  const P = GARDEN_PROPS.hole18;
  const mat = useMemo(() => toonMap(repeated(matTexture(), 1, 1)), []);
  void mat;
  return (
    <group>
      {/* The bar's panelled front under the bar top, the pumps beyond the tee, and the back bar behind. */}
      <mesh position={[(-8.4 + 6.2) / 2, P.barY / 2, -8.58]} material={useMemo(() => toonMap(repeated(wainscotTexture(), 2, 0.3)), [])} receiveShadow>
        <planeGeometry args={[14.6, P.barY]} />
      </mesh>
      {[-5.2, -4.6, -4.0, 2.4, 3.0].map((x, i) => (
        <BeerPump key={x} at={[x, P.barY, -10.55]} clip={["#c0392b", "#2a6a3a", "#e0b030", "#3a4a8a", "#c0392b"][i]} />
      ))}
      <BackBar z={-12.6} x1={-8.4} x2={6.2} />
      {/* The bell over the bar: its clapper (the moving piece) swings from here. */}
      <LastOrdersBell at={[P.bell[0], P.barY + 1.45, -9.7]} />
      <CrateStack x1={4.6} z1={-8.6} x2={7.4} z2={-7.4} top={0.6} />
      <CrateStack x1={4.6} z1={-7.4} x2={7.4} z2={-6.2} top={0.3} />
      <PoolTable at={P.pool} />
      {/* The dying fire in the hearth, behind its fender. */}
      <group position={[P.fire[0], 0, P.fire[1]]}>
        <mesh position={[0, 0.25, 0]} material={toon("#4a4440")} receiveShadow>
          <boxGeometry args={[1.4, 0.5, 5.8]} />
        </mesh>
        <mesh position={[0.72, 0.6, 0]} material={toonMap(brassTexture())}>
          <boxGeometry args={[0.06, 0.2, 5.6]} />
        </mesh>
        <Fire at={[-0.2, 0.5, 0]} strength={look.fire} scale={0.35} />
      </group>
      {/* Chairs stacked up for the night. */}
      <group position={[P.chairs[0], 0, P.chairs[1]]}>
        {[0, 1, 2, 3].map((k) => (
          <group key={k} position={[0, k * 0.18, 0]} rotation={[0, k * 0.05, 0]}>
            <mesh position={[0, 0.45, 0]} material={toonMap(oakTexture())} castShadow>
              <boxGeometry args={[2.0, 0.06, 1.8]} />
            </mesh>
            <mesh position={[0, 0.85, -0.85]} material={toonMap(oakTexture())} castShadow>
              <boxGeometry args={[2.0, 0.8, 0.06]} />
            </mesh>
          </group>
        ))}
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 0.9, 0.22, sz * 0.8]} material={toon("#2b170b")}>
              <cylinderGeometry args={[0.04, 0.04, 0.44, 5]} />
            </mesh>
          )),
        )}
      </group>
      <SleepingDog at={[P.dog[0], 0, P.dog[1]]} rotation={0.4} scale={0.22} colour="#b07a45" />
      <FrontDoorOut />
      <LeavingRegulars />
      <Chalkboard at={[0.4, 0, 11.6]} rotation={-0.2} text={"THANK\nYOU!\nNIGHT"} scale={1.1} />
    </group>
  );
}

export default function GardenDressing({ hole, look }: DressingProps) {
  if (hole.number === 17) return <LockIn hole={hole} />;
  if (hole.number === 18) return <TimeGentlemen look={look} />;
  return null;
}

// Furniture that never moves (see Static.tsx).
const HangingBasket = asStatic(HangingBasketView);
const FlowerTub = asStatic(FlowerTubView);
const RoseBed = asStatic(RoseBedView);
const Settle = asStatic(SettleView);
const TippedCrate = asStatic(TippedCrateView);
const TableChairsUp = asStatic(TableChairsUpView);
const BeerPump = asStatic(BeerPumpView);
const CrateStack = asStatic(CrateStackView);
const PoolTable = asStatic(PoolTableView);
