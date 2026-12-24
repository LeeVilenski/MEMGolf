"use client";

// Furniture and odds and ends for the Pub course, drawn from simple shapes.
// Sizes are in game units (roughly 1 unit = 12 cm of real pub), so an
// armchair is a cliff and a pint glass is a tower next to the ball.
// Everything here is visual only: give it walls/posts in the hole if the
// ball should hit it.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { toon, toonMap } from "../materials";
import { canvasTexture } from "../textures";
import { brassTexture, oakTexture } from "./textures";
import { useGame } from "../store";
import { SoftShadow } from "./Shade";
import { Static, asStatic } from "../Static";

type V3 = [number, number, number];

/** Text in chalk on a little blackboard (cached per text). */
function chalkTexture(text: string) {
  return canvasTexture(`pub:chalk:${text}`, 256, 320, (ctx) => {
    ctx.fillStyle = "#1f2b26";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 67) % 240, (i * 43) % 300, 40, 6);
    ctx.fillStyle = "#f4f1e6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = text.split("\n");
    const size = lines.length > 2 ? 40 : 56;
    ctx.font = `bold ${size}px "Comic Sans MS", "Chalkboard SE", cursive`;
    lines.forEach((l, i) => ctx.fillText(l, 128, 160 + (i - (lines.length - 1) / 2) * size * 1.2));
    ctx.strokeStyle = "rgba(244,241,230,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 280);
    ctx.quadraticCurveTo(128, 296, 216, 276);
    ctx.stroke();
  });
}

/** A-frame pavement chalkboard: the Pub's par sign. */
function ChalkboardView({ at, rotation = 0, text, scale = 1 }: { at: V3; rotation?: number; text: string; scale?: number }) {
  const face = useMemo(() => toonMap(chalkTexture(text)), [text]);
  const frame = toon("#5a3519");
  const lean = 0.2;
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {/* Two leaves, feet apart and tops meeting (an A, not a V). */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, 0, s * 0.36]} rotation={[-s * lean, s === 1 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 0.95, 0.04]} material={frame} castShadow>
            <boxGeometry args={[1.3, 1.9, 0.07]} />
          </mesh>
          <mesh position={[0, 1.0, 0.08]} material={face}>
            <planeGeometry args={[1.1, 1.4]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Wingback armchair in worn red leather with brass studs. */
function ArmchairView({ at, rotation = 0, scale = 1, colour = "#7a2e22" }: { at: V3; rotation?: number; scale?: number; colour?: string }) {
  const leather = toon(colour);
  const dark = toon("#3a1a10");
  const legs = toon("#2b170b");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <SoftShadow size={[8.4, 8]} />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 2.3, 0.5, sz * 2.1]} material={legs} castShadow>
            <cylinderGeometry args={[0.22, 0.16, 1, 8]} />
          </mesh>
        )),
      )}
      {/* Seat base and cushion. */}
      <mesh position={[0, 2, 0.2]} material={leather} castShadow receiveShadow>
        <boxGeometry args={[5.4, 2, 5]} />
      </mesh>
      <mesh position={[0, 3.25, 0.5]} material={toon("#8a3628")} castShadow receiveShadow>
        <boxGeometry args={[4, 0.6, 4]} />
      </mesh>
      {/* Back with wings. */}
      <mesh position={[0, 5.5, -2.1]} material={leather} castShadow receiveShadow>
        <boxGeometry args={[5.4, 7, 0.9]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 2.45, 3.9, 0.2]} material={leather} castShadow>
            <boxGeometry args={[0.7, 1.8, 4.8]} />
          </mesh>
          <mesh position={[s * 2.45, 4.85, 0.25]} rotation={[Math.PI / 2, 0, 0]} material={dark} castShadow>
            <cylinderGeometry args={[0.45, 0.45, 4.9, 10]} />
          </mesh>
          <mesh position={[s * 2.4, 6.6, -1.2]} material={leather} castShadow>
            <boxGeometry args={[0.7, 4, 2.2]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A "Z" for a snorer, drawn once. */
function zTexture() {
  return canvasTexture("pub-snore-z", 64, 64, (c) => {
    c.clearRect(0, 0, 64, 64);
    c.font = "bold 54px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 6;
    c.strokeStyle = "#2a2a3a";
    c.strokeText("Z", 32, 34);
    c.fillStyle = "#ffffff";
    c.fillText("Z", 32, 34);
  });
}

/**
 * An old regular asleep in his armchair (sits in an Armchair at the same spot,
 * same turn and scale): tweed jacket over a round belly, arms folded on it,
 * chin on his chest under a flat cap, mouth open, snoring Zs drifting up.
 */
export function SnoozingRegular({ at, rotation = 0, scale = 1 }: { at: V3; rotation?: number; scale?: number }) {
  const belly = useRef<THREE.Mesh>(null);
  const zs = useRef<THREE.Group>(null);
  const tweed = toon("#6d6a4a");
  const tweedDark = toon("#55523a");
  const shirt = toon("#e8e2cf");
  const skin = toon("#e2b59a");
  const trousers = toon("#3d3a2e");
  const shoe = toon("#2a1a10");
  const zMat = useMemo(() => new THREE.MeshBasicMaterial({ map: zTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const breath = Math.sin(t * 1.3);
    if (belly.current) belly.current.scale.set(1.25 + breath * 0.05, 1, 1.05 + breath * 0.07);
    zs.current?.children.forEach((z, i) => {
      const u = ((t * 0.35 + i / 3) % 1 + 1) % 1;
      z.position.set(0.6 + u * 1.2 + Math.sin(u * 6 + i) * 0.25, 8.6 + u * 3.2, 0.6);
      z.scale.setScalar(0.5 + u * 0.7);
      (z as THREE.Mesh).visible = u < 0.95;
    });
  });
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {/* Torso leaning back into the chair. */}
      <mesh position={[0, 5.4, -0.9]} rotation={[-0.22, 0, 0]} material={tweed} castShadow>
        <cylinderGeometry args={[1.5, 1.6, 3.4, 14]} />
      </mesh>
      {/* Shirt front and tie down the middle. */}
      <mesh position={[0, 6.2, 0.55]} rotation={[-0.22, 0, 0]} material={shirt}>
        <boxGeometry args={[0.9, 1.6, 0.1]} />
      </mesh>
      <mesh position={[0, 6.0, 0.62]} rotation={[-0.22, 0, 0]} material={toon("#7a2a2a")}>
        <boxGeometry args={[0.3, 1.3, 0.08]} />
      </mesh>
      {/* The belly, rising and falling. */}
      <mesh ref={belly} position={[0, 4.6, 0.2]} material={tweed} castShadow>
        <sphereGeometry args={[1.25, 14, 10]} />
      </mesh>
      {/* Shoulders. */}
      <mesh position={[0, 6.9, -1.2]} scale={[1.9, 0.75, 1.1]} material={tweed} castShadow>
        <sphereGeometry args={[1, 14, 8]} />
      </mesh>
      {/* Arms hanging, then folded across the belly, hands clasped. */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <mesh position={[k * 1.85, 5.6, -0.8]} rotation={[0.25, 0, k * 0.12]} material={tweedDark} castShadow>
            <cylinderGeometry args={[0.42, 0.38, 2.6, 8]} />
          </mesh>
          <mesh position={[k * 0.95, 4.55, 1.2]} rotation={[0, 0, Math.PI / 2 + k * 0.35]} material={tweedDark} castShadow>
            <cylinderGeometry args={[0.36, 0.34, 2.1, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.6, 1.45]} scale={[1.3, 0.8, 0.9]} material={skin}>
        <sphereGeometry args={[0.42, 10, 8]} />
      </mesh>
      {/* Head drooped forward onto his chest. */}
      <group position={[0, 7.6, -0.3]} rotation={[0.45, 0, 0.12]}>
        <mesh material={skin} castShadow>
          <sphereGeometry args={[1.05, 16, 12]} />
        </mesh>
        <mesh position={[0, -0.05, 1.0]} material={toon("#d98a78")}>
          <sphereGeometry args={[0.26, 10, 8]} />
        </mesh>
        {/* Shut eyes. */}
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, 0.2, 0.93]} rotation={[0, 0, 0]} material={toon("#3a2418")}>
            <boxGeometry args={[0.32, 0.06, 0.06]} />
          </mesh>
        ))}
        {/* Bushy white moustache, mouth open in a snore. */}
        <mesh position={[0, -0.35, 0.95]} scale={[1, 0.45, 0.5]} material={toon("#f0ece0")}>
          <sphereGeometry args={[0.45, 10, 6]} />
        </mesh>
        <mesh position={[0, -0.62, 0.9]} scale={[1, 0.75, 0.4]} material={toon("#4a1a1a")}>
          <sphereGeometry args={[0.2, 8, 6]} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 1.02, 0, 0]} scale={[0.4, 0.7, 0.5]} material={skin}>
            <sphereGeometry args={[0.35, 8, 6]} />
          </mesh>
        ))}
        {/* Flat cap, peak tipped down over his eyes. */}
        <mesh position={[0, 0.72, -0.05]} rotation={[0.12, 0, 0]} material={toon("#4b4a3a")} castShadow>
          <cylinderGeometry args={[1.0, 1.12, 0.42, 16]} />
        </mesh>
        <mesh position={[0, 0.55, 1.1]} rotation={[0.35, 0, 0]} material={toon("#3f3e30")}>
          <boxGeometry args={[1.5, 0.1, 0.7]} />
        </mesh>
      </group>
      {/* Thighs along the seat, shins down to the floor, big brown shoes. */}
      {[-0.8, 0.8].map((x) => (
        <group key={x}>
          <mesh position={[x, 3.95, 1.3]} rotation={[Math.PI / 2, 0, 0]} material={trousers} castShadow>
            <cylinderGeometry args={[0.6, 0.55, 3.0, 10]} />
          </mesh>
          <mesh position={[x * 1.1, 2.0, 2.95]} rotation={[-0.15, 0, 0]} material={trousers} castShadow>
            <cylinderGeometry args={[0.5, 0.45, 3.6, 10]} />
          </mesh>
          <mesh position={[x * 1.15, 0.3, 3.4]} scale={[1, 0.7, 1.6]} material={shoe} castShadow>
            <sphereGeometry args={[0.5, 10, 8]} />
          </mesh>
        </group>
      ))}
      {/* Zzz. */}
      <group ref={zs}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} material={zMat}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Bentwood coat stand: a turned pole on three splayed feet, curled hooks at the top, a coat and a flat cap hung on it. */
function CoatStandView({ at, scale = 1 }: { at: V3; scale?: number }) {
  const wood = toon("#3a2010");
  const coat = toon("#3c4a5c");
  return (
    <group position={at} scale={scale}>
      <SoftShadow size={[6, 6]} />
      <mesh position={[0, 7, 0]} material={wood} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 14, 10]} />
      </mesh>
      <mesh position={[0, 14.1, 0]} material={wood}>
        <sphereGeometry args={[0.38, 10, 8]} />
      </mesh>
      {/* Three feet curving out to the floor. */}
      {[0, 1, 2].map((k) => {
        const a = (k * Math.PI * 2) / 3;
        return (
          <group key={k} rotation={[0, a, 0]}>
            <mesh position={[0.9, 0.9, 0]} rotation={[0, 0, 0.9]} material={wood} castShadow>
              <cylinderGeometry args={[0.13, 0.16, 2.3, 8]} />
            </mesh>
            <mesh position={[1.85, 0.12, 0]} material={wood}>
              <sphereGeometry args={[0.2, 8, 6]} />
            </mesh>
          </group>
        );
      })}
      {/* Four curled hooks near the top. */}
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2 + 0.4, 0]} position={[0, 13, 0]}>
          <mesh position={[0.55, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} material={wood}>
            <torusGeometry args={[0.45, 0.09, 6, 12, Math.PI * 1.3]} />
          </mesh>
        </group>
      ))}
      {/* A greatcoat hanging off one hook: shoulders, body and a sleeve. */}
      <group position={[0.95, 0, 0.35]}>
        <mesh position={[0, 12.2, 0]} scale={[1, 0.5, 0.75]} material={coat} castShadow>
          <sphereGeometry args={[1.1, 12, 8]} />
        </mesh>
        <mesh position={[0, 9.4, 0]} material={coat} castShadow>
          <cylinderGeometry args={[1.05, 1.35, 5.6, 12]} />
        </mesh>
        <mesh position={[-0.9, 9.8, 0.35]} rotation={[0.1, 0, 0.12]} material={coat} castShadow>
          <cylinderGeometry args={[0.32, 0.4, 4.2, 8]} />
        </mesh>
        <mesh position={[0, 11.9, 0.62]} rotation={[0.3, 0, 0]} material={toon("#2c3644")}>
          <boxGeometry args={[0.9, 1.2, 0.1]} />
        </mesh>
      </group>
      {/* Flat cap on another hook. */}
      <group position={[-0.75, 13.35, -0.3]} rotation={[0.25, 0, 0.35]}>
        <mesh material={toon("#5d5240")} castShadow>
          <cylinderGeometry args={[0.75, 0.85, 0.32, 14]} />
        </mesh>
        <mesh position={[0, -0.12, 0.75]} material={toon("#4e4434")}>
          <boxGeometry args={[1.2, 0.08, 0.5]} />
        </mesh>
      </group>
    </group>
  );
}

/** Brass umbrella stand with a couple of furled brollies standing in it. */
function UmbrellaStandView({ at, scale = 1 }: { at: V3; scale?: number }) {
  const brass = useMemo(() => {
    // Open-topped, so the inside shows too.
    const m = toonMap(brassTexture()).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, []);
  const rim = toonMap(brassTexture());
  return (
    <group position={at} scale={scale}>
      <SoftShadow size={[4.4, 4.4]} />
      <mesh position={[0, 2.2, 0]} material={brass} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.05, 4.4, 20, 1, true]} />
      </mesh>
      {/* Rolled rim, a band round the middle, and the base. */}
      <mesh position={[0, 4.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={rim}>
        <torusGeometry args={[1.2, 0.1, 6, 24]} />
      </mesh>
      <mesh position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={rim}>
        <torusGeometry args={[1.14, 0.07, 6, 24]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={toon("#4a3418")}>
        <cylinderGeometry args={[1.08, 1.1, 0.12, 20]} />
      </mesh>
      {[
        ["#203a6a", 0.4, 0.15, -0.06],
        ["#6a1f2a", -0.35, -0.2, 0.07],
      ].map(([c, x, z, tilt], i) => (
        <group key={i} position={[x as number, 0.15, z as number]} rotation={[0, 0, tilt as number]}>
          {/* Furled canopy: a slim cone on its ferrule, tied with a strap. */}
          <mesh position={[0, 3.6, 0]} material={toon(c as string)} castShadow>
            <cylinderGeometry args={[0.42, 0.08, 4.6, 10]} />
          </mesh>
          <mesh position={[0, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#141414")}>
            <torusGeometry args={[0.36, 0.06, 5, 12]} />
          </mesh>
          <mesh position={[0, 6.4, 0]} material={toon("#3a2010")}>
            <cylinderGeometry args={[0.09, 0.09, 1.4, 6]} />
          </mesh>
          {/* Crook handle. */}
          <mesh position={[0.3, 7.1, 0]} rotation={[0, 0, 0]} material={toon("#3a2010")}>
            <torusGeometry args={[0.3, 0.1, 6, 12, Math.PI]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Old oak table on turned legs. `size` = [width, height, depth]. */
function PubTableView({ at, rotation = 0, size = [12, 6, 8] }: { at: V3; rotation?: number; size?: V3 }) {
  const top = toonMap(oakTexture());
  const legs = toon("#2b170b");
  const [w, h, d] = size;
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <SoftShadow size={[size[0] * 1.35, size[2] * 1.35]} />
      <mesh position={[0, h - 0.3, 0]} material={top} castShadow receiveShadow>
        <boxGeometry args={[w, 0.6, d]} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.7), (h - 0.6) / 2, sz * (d / 2 - 0.7)]} material={legs} castShadow>
            <cylinderGeometry args={[0.35, 0.28, h - 0.6, 8]} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** Three-legged wooden stool. */
function StoolView({ at, rotation = 0, height = 6 }: { at: V3; rotation?: number; height?: number }) {
  const wood = toon("#5a3519");
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <SoftShadow size={[5.2, 5.2]} />
      <mesh position={[0, height - 0.25, 0]} material={wood} castShadow receiveShadow>
        <cylinderGeometry args={[1.8, 1.8, 0.5, 16]} />
      </mesh>
      {[0, 1, 2].map((k) => {
        const a = (k * Math.PI * 2) / 3;
        return (
          <mesh key={k} position={[Math.cos(a) * 1.1, (height - 0.5) / 2, Math.sin(a) * 1.1]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} material={toon("#3a2010")} castShadow>
            <cylinderGeometry args={[0.18, 0.22, height - 0.5, 6]} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A pint of bitter (glass, beer and a head of froth). `full` = how much is left. */
function PintView({ at, scale = 1, full = 0.8 }: { at: V3; scale?: number; full?: number }) {
  const glass = useMemo(() => new THREE.MeshPhongMaterial({ color: "#e8f2f4", transparent: true, opacity: 0.32, shininess: 90, depthWrite: false }), []);
  const h = 2.6;
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, (h * full) / 2, 0]} material={toon("#b0631c")}>
        <cylinderGeometry args={[0.66, 0.58, h * full, 16]} />
      </mesh>
      <mesh position={[0, h * full + 0.08, 0]} material={toon("#f6ecd6")}>
        <cylinderGeometry args={[0.67, 0.66, 0.18, 16]} />
      </mesh>
      <mesh position={[0, h / 2, 0]} material={glass}>
        <cylinderGeometry args={[0.72, 0.62, h, 16, 1, true]} />
      </mesh>
    </group>
  );
}

/** A horse brass (decoration on a beam or a wall). */
function HorseBrassView({ at, rotation = 0, scale = 1 }: { at: V3; rotation?: number; scale?: number }) {
  const brass = toonMap(brassTexture());
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={brass}>
        <torusGeometry args={[0.8, 0.14, 8, 20]} />
      </mesh>
      <mesh material={brass}>
        <cylinderGeometry args={[0.45, 0.45, 0.1, 14]} />
      </mesh>
      <mesh position={[0, 1.1, 0]} material={toon("#2a1a10")}>
        <boxGeometry args={[0.4, 0.8, 0.1]} />
      </mesh>
    </group>
  );
}

/** A big pub dog asleep (scenery: holes that need it to move use a mover). */
export function SleepingDog({ at, rotation = 0, scale = 1, colour = "#8a5a2e" }: { at: V3; rotation?: number; scale?: number; colour?: string }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.1) * 0.04;
  });
  const fur = toon(colour);
  const dark = toon("#4a2e16");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <mesh ref={body} position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.85]} material={fur} castShadow>
        <capsuleGeometry args={[1.15, 2.8, 4, 12]} />
      </mesh>
      <mesh position={[2.6, 0.9, 0.5]} material={fur} castShadow>
        <sphereGeometry args={[0.95, 14, 10]} />
      </mesh>
      <mesh position={[3.4, 0.7, 0.6]} material={fur} castShadow>
        <boxGeometry args={[0.9, 0.6, 0.7]} />
      </mesh>
      <mesh position={[3.85, 0.75, 0.6]} material={dark}>
        <sphereGeometry args={[0.18, 8, 6]} />
      </mesh>
      {[0.1, 1.0].map((z) => (
        <mesh key={z} position={[2.4, 1.3, z]} rotation={[0.4, 0, -0.6]} material={dark} castShadow>
          <boxGeometry args={[0.25, 0.9, 0.55]} />
        </mesh>
      ))}
      <mesh position={[-2.6, 0.5, -0.4]} rotation={[0, 0.6, 1.3]} material={fur} castShadow>
        <capsuleGeometry args={[0.25, 1.6, 4, 6]} />
      </mesh>
    </group>
  );
}

/** A cat curled up (scenery). */
function CatView({ at, rotation = 0, scale = 1, colour = "#2e2a28" }: { at: V3; rotation?: number; scale?: number; colour?: string }) {
  const fur = toon(colour);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <SoftShadow size={[3.6, 3.6]} />
      <mesh position={[0, 0.7, 0]} scale={[1.4, 0.8, 1]} material={fur} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      <mesh position={[1.2, 1.0, 0.3]} material={fur} castShadow>
        <sphereGeometry args={[0.6, 12, 8]} />
      </mesh>
      {[0.05, 0.55].map((z) => (
        <mesh key={z} position={[1.3, 1.55, z]} material={fur}>
          <coneGeometry args={[0.18, 0.4, 4]} />
        </mesh>
      ))}
      <mesh position={[-0.2, 0.35, 1.0]} rotation={[Math.PI / 2, 0, 0]} material={fur}>
        <torusGeometry args={[0.9, 0.16, 6, 14, Math.PI]} />
      </mesh>
    </group>
  );
}

/** Log basket full of split logs. */
function LogBasketView({ at, rotation = 0, scale = 1 }: { at: V3; rotation?: number; scale?: number }) {
  const wicker = toon("#9a7040");
  const wickerTwoSided = useMemo(() => {
    const m = wicker.clone();
    m.side = THREE.DoubleSide;
    return m;
  }, [wicker]);
  const bark = toon("#5a3a20");
  const cut = toon("#d8b27a");
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      <SoftShadow size={[7, 7]} />
      <mesh position={[0, 1.3, 0]} material={wickerTwoSided} castShadow receiveShadow>
        <cylinderGeometry args={[2.2, 1.9, 2.6, 18, 1, true]} />
      </mesh>
      {/* Rim, handles and a base, so it reads as a basket all the way round. */}
      <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#7a5430")}>
        <torusGeometry args={[2.2, 0.14, 6, 24]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={toon("#6a4a2a")}>
        <cylinderGeometry args={[1.9, 1.9, 0.12, 18]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 2.2, 2.9, 0]} rotation={[0, Math.PI / 2, 0]} material={toon("#7a5430")}>
          <torusGeometry args={[0.45, 0.1, 6, 12, Math.PI]} />
        </mesh>
      ))}
      {[-0.8, 0, 0.8].flatMap((x, i) =>
        [-0.5, 0.5].map((z, j) => (
          <group key={`${i}${j}`} position={[x, 2.4 + j * 0.4, z]} rotation={[0, 0, Math.PI / 2 + (i - 1) * 0.15]}>
            <mesh material={bark} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 3.6, 8]} />
            </mesh>
            <mesh position={[0, 1.81, 0]} material={cut}>
              <cylinderGeometry args={[0.4, 0.4, 0.02, 8]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

/** A standing regular with a pint: background crowd (simple, cheap shapes). */
export function Regular({ at, rotation = 0, scale = 1, coat = "#3c4a5c", seed = 0 }: { at: V3; rotation?: number; scale?: number; coat?: string; seed?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + seed) * 0.025;
  });
  const skin = toon(["#e2b59a", "#c98e6c", "#8d5a3c", "#f0c8ad"][seed % 4]);
  const hair = toon(["#4a2f1c", "#b9b2a8", "#1f1814", "#a8642c"][(seed * 3 + 1) % 4]);
  const cloth = toon(coat);
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale} userData={{ fadeWhole: true }}>
      <SoftShadow size={[6.5, 5]} />
      <group ref={g}>
        <Static>
          {[-0.8, 0.8].map((x) => (
            <group key={x}>
              <mesh position={[x, 3.8, 0]} material={toon("#2c2a30")} castShadow>
                <cylinderGeometry args={[0.72, 0.58, 7, 12]} />
              </mesh>
              <mesh position={[x, 0.32, 0.35]} scale={[0.68, 0.42, 1.15]} material={toon("#1d130d")} castShadow>
                <sphereGeometry args={[1, 12, 8]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 9.4, 0]} scale={[1, 1, 0.8]} material={cloth} castShadow>
            <capsuleGeometry args={[1.85, 3.2, 6, 16]} />
          </mesh>
          <mesh position={[0, 12.9, 0]} material={skin}>
            <cylinderGeometry args={[0.6, 0.68, 1, 12]} />
          </mesh>
          <mesh position={[0, 14.2, 0]} scale={[0.95, 1.08, 1]} material={skin} castShadow>
            <sphereGeometry args={[1.35, 18, 14]} />
          </mesh>
          <mesh position={[0, 14.6, -0.16]} rotation={[-0.35, 0, 0]} scale={[0.98, 1, 1]} material={hair} castShadow>
            <sphereGeometry args={[1.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          {[-0.42, 0.42].map((x) => (
            <mesh key={x} position={[x, 14.3, 1.26]} material={toon("#1b120a")}>
              <sphereGeometry args={[0.13, 8, 6]} />
            </mesh>
          ))}
          <mesh position={[0, 13.95, 1.38]} material={skin}>
            <sphereGeometry args={[0.24, 8, 6]} />
          </mesh>
          {/* One arm down, one up with the pint. */}
          <Bone a={[-1.75, 11.2, 0]} b={[-2.3, 8.8, 0.1]} r={0.56} m={cloth} />
          <Bone a={[-2.3, 8.8, 0.1]} b={[-2.15, 6.7, 0.7]} r={0.46} m={cloth} />
          <mesh position={[-2.12, 6.3, 0.82]} material={skin} castShadow>
            <sphereGeometry args={[0.52, 10, 8]} />
          </mesh>
          <Bone a={[1.75, 11.2, 0]} b={[2.4, 8.9, 0.2]} r={0.56} m={cloth} />
          <Bone a={[2.4, 8.9, 0.2]} b={[2.25, 9.9, 1.9]} r={0.46} m={cloth} />
          <mesh position={[2.2, 10.1, 2.15]} material={skin} castShadow>
            <sphereGeometry args={[0.52, 10, 8]} />
          </mesh>
        </Static>
        <Pint at={[2.2, 9.4, 2.9]} scale={0.8} />
      </group>
    </group>
  );
}

/** A bit of an arm, round at both ends. */
function Bone({ a, b, r, m }: { a: V3; b: V3; r: number; m: THREE.Material }) {
  const { q, l } = useMemo(() => {
    const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const l = d.length();
    return { l, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [a, b]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} material={m} castShadow>
      <capsuleGeometry args={[r, l, 4, 10]} />
    </mesh>
  );
}

/**
 * Tall scenery near the course (a partition, a chimney breast, a window)
 * that would block the bird's-eye overview: hidden while it's open.
 */
export function HideInOverview({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.visible = !useGame.getState().overview;
  });
  // (Hidden from the very first frame, when a hole opens on its overview.)
  return (
    <group ref={g} visible={!useGame.getState().overview}>
      {children}
    </group>
  );
}

/**
 * A ginger tom on the prowl (local +x is the way he walks): long body, legs
 * that step, pointed ears, green eyes, whiskers and a tail held up in a hook.
 * About 2.6 long and 1.6 to the ear tips at scale 1.
 */
export function WalkingCat({ at, rotation = 0, scale = 1, colour = "#c9822e" }: { at: V3; rotation?: number; scale?: number; colour?: string }) {
  const fur = toon(colour);
  const stripe = toon("#9a5a1c");
  const pale = toon("#f3dcc0");
  const pink = toon("#e88a9a");
  const eye = toon("#7ad040");
  const pupil = toon("#101010");
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 7;
    legs.current.forEach((l, i) => {
      // Diagonal pairs step together.
      if (l) l.rotation.z = Math.sin(t + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45;
    });
    if (tail.current) tail.current.rotation.x = Math.sin(clock.elapsedTime * 2.2) * 0.35;
    if (head.current) head.current.rotation.y = Math.sin(clock.elapsedTime * 0.9) * 0.25;
  });
  const legAt: [number, number][] = [
    [0.75, 0.3],
    [0.75, -0.3],
    [-0.75, 0.3],
    [-0.75, -0.3],
  ];
  return (
    <group position={at} rotation={[0, rotation, 0]} scale={scale}>
      {/* body */}
      <mesh position={[0, 0.95, 0]} scale={[1.25, 0.42, 0.42]} material={fur} castShadow>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      {/* tabby stripes over the back */}
      {[-0.6, -0.2, 0.2, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]} material={stripe}>
          <torusGeometry args={[0.36, 0.05, 4, 12, Math.PI]} />
        </mesh>
      ))}
      {/* pale chest */}
      <mesh position={[1.0, 0.85, 0]} scale={[0.3, 0.32, 0.3]} material={pale}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      {/* legs, pivoting at the hip */}
      {legAt.map(([x, z], i) => (
        <group key={i} position={[x, 0.85, z]} ref={(g) => void (legs.current[i] = g)}>
          <mesh position={[0, -0.42, 0]} material={fur} castShadow>
            <cylinderGeometry args={[0.11, 0.09, 0.85, 8]} />
          </mesh>
          <mesh position={[0.04, -0.84, 0]} scale={[1.3, 0.6, 1]} material={pale}>
            <sphereGeometry args={[0.11, 8, 6]} />
          </mesh>
        </group>
      ))}
      {/* head */}
      <group ref={head} position={[1.35, 1.3, 0]}>
        <mesh scale={[0.42, 0.38, 0.45]} material={fur} castShadow>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
        {/* muzzle and nose */}
        <mesh position={[0.32, -0.1, 0]} scale={[0.16, 0.13, 0.22]} material={pale}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
        <mesh position={[0.46, -0.04, 0]} material={pink}>
          <sphereGeometry args={[0.05, 6, 5]} />
        </mesh>
        {/* ears */}
        {[-1, 1].map((k) => (
          <group key={k} position={[0.02, 0.34, k * 0.22]} rotation={[k * -0.25, 0, -0.1]}>
            <mesh material={fur}>
              <coneGeometry args={[0.14, 0.3, 4]} />
            </mesh>
            <mesh position={[0.04, -0.02, 0]} scale={[0.6, 0.7, 0.6]} material={pink}>
              <coneGeometry args={[0.14, 0.3, 4]} />
            </mesh>
          </group>
        ))}
        {/* eyes */}
        {[-1, 1].map((k) => (
          <group key={k} position={[0.33, 0.08, k * 0.17]}>
            <mesh scale={[0.5, 1, 1]} material={eye}>
              <sphereGeometry args={[0.085, 8, 6]} />
            </mesh>
            <mesh position={[0.035, 0, 0]} scale={[0.4, 1, 0.35]} material={pupil}>
              <sphereGeometry args={[0.07, 6, 5]} />
            </mesh>
          </group>
        ))}
        {/* whiskers */}
        {[-1, 1].flatMap((k) =>
          [-0.05, 0.05].map((dy) => (
            <mesh key={`${k}${dy}`} position={[0.4, -0.1 + dy, k * 0.25]} rotation={[k * 0.25 + dy * 3, k * 1.4, 0]} material={pale}>
              <cylinderGeometry args={[0.008, 0.008, 0.4, 3]} />
            </mesh>
          )),
        )}
      </group>
      {/* tail: up from the rump and hooked over at the tip */}
      <group ref={tail} position={[-1.15, 1.05, 0]}>
        <mesh position={[-0.15, 0.45, 0]} rotation={[0, 0, 0.35]} material={fur} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.95, 8]} />
        </mesh>
        <mesh position={[-0.12, 1.0, 0]} rotation={[0, 0, -0.9]} material={stripe}>
          <cylinderGeometry args={[0.06, 0.07, 0.4, 8]} />
        </mesh>
      </group>
    </group>
  );
}

// Furniture that never moves (see Static.tsx).
export const Chalkboard = asStatic(ChalkboardView);
export const Armchair = asStatic(ArmchairView);
export const CoatStand = asStatic(CoatStandView);
export const UmbrellaStand = asStatic(UmbrellaStandView);
export const PubTable = asStatic(PubTableView);
export const Stool = asStatic(StoolView);
export const Pint = asStatic(PintView);
export const HorseBrass = asStatic(HorseBrassView);
export const Cat = asStatic(CatView);
export const LogBasket = asStatic(LogBasketView);
