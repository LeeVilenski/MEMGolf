"use client";

// Hole 11's set pieces: the one-armed bandit (a towering fruit machine with a
// coin ramp up to its slot) and the jukebox whose bass thumps shove balls
// away. What they do to the ball lives in ./rules.ts.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { toon } from "../../materials";
import { OBSTACLE_GROUPS } from "../../groups";
import { gameRefs } from "../../refs";
import { signTexture } from "../../textures";
import { chuteCurve, PAYOUT, paidOutAt, REEL, reelAt, thumpAt } from "./rules";
import { cornerFx } from "./state";
import type { FruitMachinePiece, JukeboxPiece, ReelSymbol } from "../../holes/pubCornerTypes";

function drawSymbol(g: CanvasRenderingContext2D, s: ReelSymbol, cx: number, cy: number, u: number) {
  g.save();
  g.translate(cx, cy);
  if (s === "cherries") {
    g.strokeStyle = "#2e7d32";
    g.lineWidth = u * 0.06;
    g.beginPath();
    g.moveTo(-u * 0.18, u * 0.12);
    g.quadraticCurveTo(-u * 0.1, -u * 0.25, u * 0.12, -u * 0.32);
    g.moveTo(u * 0.2, u * 0.1);
    g.quadraticCurveTo(u * 0.18, -u * 0.15, u * 0.12, -u * 0.32);
    g.stroke();
    g.fillStyle = "#d81b2a";
    for (const [x, y] of [
      [-u * 0.2, u * 0.2],
      [u * 0.2, u * 0.18],
    ]) {
      g.beginPath();
      g.arc(x, y, u * 0.17, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,0.7)";
    g.beginPath();
    g.arc(-u * 0.25, u * 0.14, u * 0.04, 0, Math.PI * 2);
    g.fill();
  } else if (s === "lemons") {
    g.fillStyle = "#f6d52b";
    g.beginPath();
    g.ellipse(0, 0, u * 0.34, u * 0.24, -0.25, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e0b81f";
    g.beginPath();
    g.arc(u * 0.32, -u * 0.09, u * 0.06, 0, Math.PI * 2);
    g.arc(-u * 0.32, u * 0.09, u * 0.06, 0, Math.PI * 2);
    g.fill();
  } else if (s === "bars") {
    g.fillStyle = "#151515";
    g.fillRect(-u * 0.38, -u * 0.17, u * 0.76, u * 0.34);
    g.fillStyle = "#f4f1e8";
    g.font = `bold ${Math.round(u * 0.26)}px Arial, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("BAR", 0, u * 0.01);
  } else {
    g.fillStyle = "#e8b02a";
    g.beginPath();
    g.moveTo(-u * 0.3, u * 0.2);
    g.quadraticCurveTo(-u * 0.26, -u * 0.32, 0, -u * 0.32);
    g.quadraticCurveTo(u * 0.26, -u * 0.32, u * 0.3, u * 0.2);
    g.closePath();
    g.fill();
    g.fillRect(-u * 0.36, u * 0.16, u * 0.72, u * 0.08);
    g.fillStyle = "#a8701a";
    g.beginPath();
    g.arc(0, u * 0.3, u * 0.07, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

let reelTex: THREE.CanvasTexture | null = null;
/** The reel strip: every symbol of REEL in a column, top to bottom. */
function reelTexture() {
  if (reelTex) return reelTex;
  const u = 128;
  const c = document.createElement("canvas");
  c.width = u;
  c.height = u * REEL.length;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf7ea";
  g.fillRect(0, 0, c.width, c.height);
  REEL.forEach((s, i) => {
    g.fillStyle = i % 2 ? "#f3ecd6" : "#fbf7ea";
    g.fillRect(0, i * u, u, u);
    drawSymbol(g, s, u / 2, i * u + u / 2, u);
  });
  reelTex = new THREE.CanvasTexture(c);
  reelTex.colorSpace = THREE.SRGBColorSpace;
  reelTex.wrapT = THREE.RepeatWrapping;
  return reelTex;
}

const symbolTexCache = new Map<ReelSymbol, THREE.CanvasTexture>();
function symbolTexture(s: ReelSymbol) {
  let t = symbolTexCache.get(s);
  if (t) return t;
  const u = 128;
  const c = document.createElement("canvas");
  c.width = c.height = u;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1b0f2a";
  g.fillRect(0, 0, u, u);
  drawSymbol(g, s, u / 2, u / 2, u * 0.95);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  symbolTexCache.set(s, t);
  return t;
}

/**
 * A reel: a drum whose strip faces out. Symbol i sits at the front (facing +z)
 * when the drum is turned to angle i·2π/N.
 */
function Reel({ radius, width, angle }: { radius: number; width: number; angle: React.RefObject<number> }) {
  const drum = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: reelTexture() }), []);
  useFrame(() => {
    if (drum.current) drum.current.rotation.x = angle.current ?? 0;
  });
  // A cylinder's UV u runs round it; we want the strip running round, so lay it on its side
  // and turn the texture a quarter: easier to map v round by using a custom geometry.
  const geo = useMemo(() => {
    const n = REEL.length * 4;
    const g = new THREE.CylinderGeometry(radius, radius, width, n, 1, true);
    // Cylinder UV: u = around (0..1), v = along the axis. Swap so the strip (v) runs round.
    const uv = g.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, v, u);
    }
    g.rotateZ(Math.PI / 2);
    return g;
  }, [radius, width]);
  return <mesh ref={drum} geometry={geo} material={mat} />;
}

export function FruitMachine({ piece }: { piece: FruitMachinePiece }) {
  const [w, h, d] = piece.size;
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  const mats = useMemo(
    () => ({
      body: toon("#5b2a86"),
      bodyDark: toon("#3b1a5a"),
      chrome: new THREE.MeshStandardMaterial({ color: "#e4e6ea", metalness: 0.4, roughness: 0.18 }),
      glass: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.12 }),
      gold: new THREE.MeshStandardMaterial({ color: "#f2c14e", metalness: 0.7, roughness: 0.3, emissive: "#6b4a10", emissiveIntensity: 0.4 }),
      knob: toon("#d32f2f"),
      bin: new THREE.MeshStandardMaterial({ color: "#9aa0a6", metalness: 0.4, roughness: 0.35 }),
      slot: toon("#101010"),
      marquee: new THREE.MeshBasicMaterial({ map: signTexture("JACKPOT", "pub") }),
      bulbOn: new THREE.MeshBasicMaterial({ color: "#fff1a8" }),
      bulbOff: new THREE.MeshBasicMaterial({ color: "#6b5a2a" }),
      next: new THREE.MeshBasicMaterial({ map: symbolTexture("lemons") }),
      win: new THREE.MeshBasicMaterial({ color: "#ff4fd8", transparent: true, opacity: 0 }),
    }),
    [],
  );
  const reelAngles = [useRef(0), useRef(0), useRef(0)];
  const arm = useRef<THREE.Group>(null);
  const bulbs = useRef<THREE.Mesh[]>([]);
  const lastNext = useRef<ReelSymbol | null>(null);
  const N = REEL.length;
  useFrame(({ clock }) => {
    const t = gameRefs.physTime;
    const { index, frac } = reelAt(piece, t);
    const since = t - cornerFx.slotAt;
    const spinning = since >= 0 && since < 1.1;
    // The middle reel clicks round one symbol per step, with a little overshoot.
    const ease = frac < 0.18 ? frac / 0.18 : 1;
    const snap = 1 - Math.pow(1 - ease, 3) + Math.sin(Math.min(1, ease) * Math.PI) * 0.05;
    const base = ((index - 1 + snap) / N) * Math.PI * 2;
    reelAngles[1].current = spinning ? base + (1 - since / 1.1) ** 2 * 18 : base;
    // The side reels drift on their own (they're only for show), and line up on a win.
    const showWin = spinning || since < 4.5;
    const sym = cornerFx.symbol;
    const win = showWin && (sym === "cherries" || sym === "bell") ? (REEL.indexOf(sym) / N) * Math.PI * 2 : null;
    reelAngles[0].current = win !== null ? win + (spinning ? (1 - since / 1.1) ** 2 * 12 : 0) : clock.elapsedTime * 0.35;
    reelAngles[2].current = win !== null ? win + (spinning ? (1 - since / 1.1) ** 2 * 24 : 0) : -clock.elapsedTime * 0.27 + 2;
    // The "nudge" lights show what's coming up next on the middle reel.
    const nxt = REEL[(index + 1) % N];
    if (nxt !== lastNext.current) {
      lastNext.current = nxt;
      mats.next.map = symbolTexture(nxt);
      mats.next.needsUpdate = true;
    }
    // Chasing bulbs round the marquee (faster after a win).
    const chase = Math.floor(clock.elapsedTime * (showWin ? 14 : 5));
    bulbs.current.forEach((b, i) => b && (b.material = (i + chase) % 3 === 0 ? mats.bulbOn : mats.bulbOff));
    if (arm.current) arm.current.rotation.x = since >= 0 && since < 0.6 ? Math.sin((since / 0.6) * Math.PI) * 0.9 : 0;
    mats.win.opacity = showWin && sym !== "bars" ? 0.35 + 0.3 * Math.sin(clock.elapsedTime * 20) : 0;
  });

  // Coin ramp up the front to the slot.
  const local = (p: [number, number, number]) => {
    const dx = p[0] - piece.at[0];
    const dz = p[2] - piece.at[2];
    const c = Math.cos(-yaw);
    const s = Math.sin(-yaw);
    return [dx * c + dz * s, p[1] - piece.at[1], -dx * s + dz * c] as [number, number, number];
  };
  const slot = local(piece.slot);
  const reelY = h * 0.55;
  const bulbN = 18;
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={piece.at} rotation={[0, yaw, 0]} friction={0.1} restitution={0.6}>
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      <group position={piece.at} rotation={[0, yaw, 0]}>
        {/* cabinet */}
        <mesh position={[0, h * 0.42, 0]} material={mats.body} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.84, d]} />
        </mesh>
        <mesh position={[0, h * 0.92, -d * 0.08]} material={mats.bodyDark} castShadow>
          <boxGeometry args={[w * 1.02, h * 0.16, d * 0.84]} />
        </mesh>
        {/* plinth */}
        <mesh position={[0, 0.12, 0.04]} material={mats.chrome}>
          <boxGeometry args={[w + 0.1, 0.24, d + 0.1]} />
        </mesh>
        {/* marquee */}
        <mesh position={[0, h * 0.92, d * 0.34 + 0.01]} material={mats.marquee}>
          <planeGeometry args={[w * 0.8, h * 0.1]} />
        </mesh>
        {Array.from({ length: bulbN }, (_, i) => {
          const a = (i / bulbN) * Math.PI * 2;
          return (
            <mesh
              key={i}
              ref={(m) => {
                if (m) bulbs.current[i] = m;
              }}
              position={[Math.cos(a) * w * 0.46, h * 0.92 + Math.sin(a) * h * 0.065, d * 0.34 + 0.03]}
              material={mats.bulbOff}
            >
              <sphereGeometry args={[0.09, 8, 6]} />
            </mesh>
          );
        })}
        {/* reel window: three reels behind glass, with a payline */}
        <mesh position={[0, reelY, d / 2 + 0.005]} material={mats.bodyDark}>
          <planeGeometry args={[w * 0.86, h * 0.17]} />
        </mesh>
        {[-1, 0, 1].map((k) => (
          <group key={k} position={[k * w * 0.27, reelY, d / 2 - 0.45]}>
            <Reel radius={0.52} width={w * 0.22} angle={reelAngles[k + 1]} />
          </group>
        ))}
        <mesh position={[0, reelY, d / 2 + 0.02]} material={mats.glass}>
          <planeGeometry args={[w * 0.84, h * 0.15]} />
        </mesh>
        <mesh position={[0, reelY, d / 2 + 0.03]} material={mats.win}>
          <planeGeometry args={[w * 0.84, 0.05]} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * w * 0.43, reelY, d / 2 + 0.04]} material={mats.gold}>
            <coneGeometry args={[0.14, 0.3, 3]} />
          </mesh>
        ))}
        {/* "next up" nudge lights, above the reels */}
        <mesh position={[0, reelY + h * 0.13, d / 2 + 0.02]} material={mats.next}>
          <planeGeometry args={[0.9, 0.9]} />
        </mesh>
        <mesh position={[-0.95, reelY + h * 0.13, d / 2 + 0.02]} material={new THREE.MeshBasicMaterial({ map: signTexture("NEXT", "pub") })}>
          <planeGeometry args={[1.1, 0.4]} />
        </mesh>
        {/* button deck */}
        <mesh position={[0, h * 0.4, d / 2 + 0.3]} rotation={[0.5, 0, 0]} material={mats.chrome}>
          <boxGeometry args={[w * 0.9, 0.12, 0.8]} />
        </mesh>
        {[-0.3, -0.1, 0.1, 0.3].map((x, i) => (
          <mesh key={x} position={[x * w, h * 0.4 + 0.12, d / 2 + 0.34]} material={toon(["#e53935", "#fdd835", "#43a047", "#1e88e5"][i])}>
            <cylinderGeometry args={[0.16, 0.16, 0.1, 12]} />
          </mesh>
        ))}
        {/* the one arm */}
        <group ref={arm} position={[w / 2 + 0.2, h * 0.5, 0]}>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
            <cylinderGeometry args={[0.25, 0.25, 0.3, 14]} />
          </mesh>
          <mesh position={[0.25, h * 0.14, 0]} material={mats.chrome} castShadow>
            <cylinderGeometry args={[0.07, 0.07, h * 0.28, 8]} />
          </mesh>
          <mesh position={[0.25, h * 0.29, 0]} material={mats.knob} castShadow>
            <sphereGeometry args={[0.32, 14, 10]} />
          </mesh>
        </group>
        {/* coin slot at the top of the ramp, and the ramp's chrome rails */}
        <mesh position={[slot[0], slot[1] + 0.32, d / 2 + 0.01]} material={mats.chrome}>
          <boxGeometry args={[0.9, 0.7, 0.04]} />
        </mesh>
        <mesh position={[slot[0], slot[1] + 0.2, d / 2 + 0.03]} material={mats.slot}>
          <boxGeometry args={[0.5, 0.38, 0.04]} />
        </mesh>
        {/* payout chute on the right (lemons) and bin chute on the left (bars) */}
        <mesh position={[w / 2 + 0.25, 0.5, d * 0.25]} rotation={[0, 0, -0.5]} material={mats.chrome}>
          <boxGeometry args={[0.7, 0.1, 0.7]} />
        </mesh>
        <mesh position={[-w / 2 - 0.3, 1.3, 0]} rotation={[0, 0, 0.6]} material={mats.chrome}>
          <boxGeometry args={[0.9, 0.1, 0.7]} />
        </mesh>
        {/* "WIN" sticker and a pound-coin graphic */}
        <mesh position={[0, h * 0.2, d / 2 + 0.01]} material={new THREE.MeshBasicMaterial({ map: signTexture("£100 JACKPOT", "pub") })}>
          <planeGeometry args={[w * 0.7, 0.6]} />
        </mesh>
      </group>
      {/* the bin the bars dump you in */}
      <group position={piece.bin}>
        <mesh position={[0, 1.3, 0]} material={mats.bin} castShadow>
          <cylinderGeometry args={[1.0, 0.85, 2.6, 20]} />
        </mesh>
        <mesh position={[0, 2.65, 0]} material={mats.bin}>
          <cylinderGeometry args={[1.06, 1.06, 0.12, 20]} />
        </mesh>
        <mesh position={[0, 2.72, 0]} material={toon("#2b2b2b")}>
          <cylinderGeometry args={[0.95, 0.95, 0.02, 20]} />
        </mesh>
      </group>
      <RigidBody type="fixed" colliders={false} position={piece.bin}>
        <CylinderCollider args={[1.3, 1.0]} position={[0, 1.3, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      <PayoutChute piece={piece} />
    </>
  );
}

/** What cherries are paid out down: a brass gutter on brackets along the back wall, with a light on each that comes on as the ball goes by. */
function PayoutChute({ piece }: { piece: FruitMachinePiece }) {
  const bulbs = useRef<(THREE.Mesh | null)[]>([]);
  const { trough, rims, brackets, mats, mouth } = useMemo(() => {
    const curve = chuteCurve(piece);
    const n = 72;
    // A gutter swept along it, level from side to side, and shallow enough that you can see what's rolling down it.
    const R = 0.13;
    const around = 8;
    const v: number[] = [];
    const idx: number[] = [];
    const edges: [THREE.Vector3[], THREE.Vector3[]] = [[], []];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n);
      const t = curve.getTangentAt(i / n);
      const l = Math.hypot(t.x, t.z) || 1;
      const [sx, sz] = [-t.z / l, t.x / l];
      for (let j = 0; j <= around; j++) {
        const a = Math.PI * (0.16 + 0.68 * (j / around));
        const q = new THREE.Vector3(p.x + sx * Math.cos(a) * R, p.y + R - Math.sin(a) * R, p.z + sz * Math.cos(a) * R);
        v.push(q.x, q.y, q.z);
        if (j === 0) edges[0].push(q);
        if (j === around) edges[1].push(q);
      }
      if (i < n)
        for (let j = 0; j < around; j++) {
          const a = i * (around + 1) + j;
          const b = a + around + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const trough = new THREE.BufferGeometry();
    trough.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    trough.setIndex(idx);
    trough.computeVertexNormals();
    const rims = edges.map((e) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(e), n, 0.018, 6));
    const brackets = [0.12, 0.26, 0.4, 0.54, 0.68].map((u) => ({ u, at: curve.getPointAt(u) }));
    return {
      trough,
      rims,
      brackets,
      mouth: curve.getPointAt(0),
      mats: {
        brass: new THREE.MeshToonMaterial({ color: "#c9973a", side: THREE.DoubleSide, gradientMap: toon("#fff").gradientMap }),
        rim: toon("#f2c14e"),
        iron: toon("#2b2420"),
        hole: toon("#101010"),
        on: new THREE.MeshBasicMaterial({ color: "#fff1a8" }),
        off: new THREE.MeshBasicMaterial({ color: "#8a6a2a" }),
        sign: new THREE.MeshBasicMaterial({ map: signTexture("JACKPOT", "pub") }),
      },
    };
  }, [piece]);
  useEffect(
    () => () => {
      trough.dispose();
      for (const g of rims) g.dispose();
    },
    [trough, rims],
  );
  useFrame(() => {
    const since = gameRefs.physTime - cornerFx.slotAt - PAYOUT.hold;
    const win = cornerFx.symbol === "cherries" && since >= 0 && since < 6;
    const x = win ? paidOutAt(piece, since, { x: 1e3, y: 0, z: 0 }, 0).x : -1e3;
    bulbs.current.forEach((b, i) => {
      if (b) b.material = x >= brackets[i].at.x ? mats.on : mats.off;
    });
  });
  // (The back wall's skirting, which the brackets stand on.)
  const wallZ = piece.at[2] - piece.size[2] / 2;
  const side = piece.at[0] + piece.size[0] / 2;
  return (
    <group>
      <mesh geometry={trough} material={mats.brass} castShadow receiveShadow />
      {rims.map((g, i) => (
        <mesh key={i} geometry={g} material={mats.rim} />
      ))}
      {/* Where it comes out of the cabinet. (Flat, so they're not in the way when the camera's looking through it from behind.) */}
      <mesh position={[side + 0.01, mouth.y + 0.17, mouth.z]} rotation={[0, Math.PI / 2, 0]} material={mats.rim}>
        <planeGeometry args={[0.52, 0.52]} />
      </mesh>
      <mesh position={[side + 0.02, mouth.y + 0.17, mouth.z]} rotation={[0, Math.PI / 2, 0]} material={mats.hole}>
        <planeGeometry args={[0.38, 0.38]} />
      </mesh>
      {brackets.map(({ at }, i) => (
        <group key={i}>
          <mesh position={[at.x, (at.y + 0.2) / 2 + 0.2, wallZ]} material={mats.iron} castShadow>
            <boxGeometry args={[0.07, at.y + 0.2, 0.06]} />
          </mesh>
          <mesh position={[at.x, at.y - 0.03, (at.z + wallZ) / 2]} material={mats.iron}>
            <boxGeometry args={[0.06, 0.04, Math.abs(at.z - wallZ) + 0.12]} />
          </mesh>
          <mesh
            ref={(m) => {
              bulbs.current[i] = m;
            }}
            position={[at.x, at.y + 0.46, wallZ]}
            material={mats.off}
          >
            <sphereGeometry args={[0.07, 12, 8]} />
          </mesh>
        </group>
      ))}
      {/* A sign hung off the front of it. */}
      <mesh position={[(brackets[2].at.x + brackets[3].at.x) / 2, (brackets[2].at.y + brackets[3].at.y) / 2 - 0.08, brackets[2].at.z + 0.17]} material={mats.sign}>
        <planeGeometry args={[1.1, 0.26]} />
      </mesh>
    </group>
  );
}

/** The jukebox: a glowing arched cabinet. Its thumps ripple out across the floor. */
export function Jukebox({ piece }: { piece: JukeboxPiece }) {
  const [w, d, h] = piece.size;
  const rot = piece.rotation ?? 0;
  const ripple = useRef<THREE.Mesh>(null);
  const tubes = useRef<THREE.MeshBasicMaterial[]>([]);
  const cone = useRef<THREE.Mesh[]>([]);
  const mats = useMemo(
    () => ({
      wood: toon("#7a3b1c"),
      woodLight: toon("#b5652e"),
      chrome: new THREE.MeshStandardMaterial({ color: "#e8e8ec", metalness: 0.4, roughness: 0.2 }),
      grille: toon("#1d1410"),
      dome: new THREE.MeshBasicMaterial({ color: "#ffe9b0", transparent: true, opacity: 0.85 }),
      ripple: new THREE.MeshBasicMaterial({ color: "#ff7ad9", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      record: toon("#111"),
      label: toon("#e53935"),
    }),
    [],
  );
  const tubeMats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#ff3b3b" })), []);
  tubes.current = tubeMats;
  useFrame(({ clock }) => {
    const t = gameRefs.physTime;
    const u = ((t / piece.beat) % 1 + 1) % 1;
    if (ripple.current) {
      const r = 0.3 + u * piece.reach * 1.6;
      ripple.current.scale.setScalar(Math.min(piece.reach, r));
      mats.ripple.opacity = r < piece.reach ? 0.45 * (1 - r / piece.reach) : 0;
    }
    const k = thumpAt(piece, t);
    tubes.current.forEach((m, i) => m.color.setHSL((clock.elapsedTime * 0.08 + i * 0.18) % 1, 0.9, 0.55 + k * 0.25));
    cone.current.forEach((c) => c && c.scale.setScalar(1 + k * 0.25));
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={piece.at} rotation={[0, rot, 0]} friction={0.1} restitution={0.7}>
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      {/* (Solid from the tee: it only fades, all of it together, when it's between the camera and the ball.) */}
      <group position={piece.at} rotation={[0, rot, 0]} userData={{ fadeWhole: true }}>
        <mesh position={[0, h * 0.35, 0]} material={mats.wood} castShadow receiveShadow>
          <boxGeometry args={[w, h * 0.7, d]} />
        </mesh>
        {/* arched top */}
        <mesh position={[0, h * 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.woodLight} castShadow>
          <cylinderGeometry args={[w / 2, w / 2, d, 32, 1, false, Math.PI / 2, Math.PI]} />
        </mesh>
        {/* glowing bubble tubes up both sides and round the arch */}
        {[-1, 1].map((s, i) => (
          <mesh key={s} position={[s * (w / 2 - 0.25), h * 0.42, d / 2 + 0.05]} material={tubeMats[i]}>
            <cylinderGeometry args={[0.16, 0.16, h * 0.62, 10]} />
          </mesh>
        ))}
        <mesh position={[0, h * 0.7, d / 2 + 0.05]} material={tubeMats[2]}>
          <torusGeometry args={[w / 2 - 0.25, 0.16, 8, 32, Math.PI]} />
        </mesh>
        {/* window onto the record deck */}
        <mesh position={[0, h * 0.72, d / 2 + 0.02]} material={mats.dome}>
          <circleGeometry args={[w * 0.34, 32, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, h * 0.74, d / 2 - 0.2]} rotation={[-1.2, 0, 0]} material={mats.record}>
          <cylinderGeometry args={[w * 0.22, w * 0.22, 0.05, 24]} />
        </mesh>
        {/* selector strip and grille */}
        <mesh position={[0, h * 0.5, d / 2 + 0.02]} material={mats.chrome}>
          <boxGeometry args={[w * 0.7, h * 0.08, 0.05]} />
        </mesh>
        <mesh position={[0, h * 0.24, d / 2 + 0.02]} material={mats.grille}>
          <planeGeometry args={[w * 0.66, h * 0.28]} />
        </mesh>
        {[-1, 1].map((s, i) => (
          <mesh
            key={s}
            ref={(m) => {
              if (m) cone.current[i] = m;
            }}
            position={[s * w * 0.17, h * 0.24, d / 2 + 0.04]}
            material={mats.chrome}
          >
            <torusGeometry args={[w * 0.11, 0.05, 6, 20]} />
          </mesh>
        ))}
      </group>
      {/* the thump rippling out across the floor */}
      <mesh ref={ripple} position={[piece.at[0], piece.at[1] + 0.012, piece.at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={mats.ripple}>
        <ringGeometry args={[0.92, 1, 64]} />
      </mesh>
      {/* the edge of its reach, chalked on the floor */}
      <mesh position={[piece.at[0], piece.at[1] + 0.008, piece.at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={new THREE.MeshBasicMaterial({ color: "#f0e0ff", transparent: true, opacity: 0.25, depthWrite: false })}>
        <ringGeometry args={[piece.reach - 0.05, piece.reach, 72]} />
      </mesh>
    </>
  );
}
