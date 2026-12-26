"use client";

// How the things outside look: the mirrors, the astronaut and the dish. (What
// they do is in rules.ts, and when in clock.ts.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { MirrorsPiece, RadarPiece, TetherPiece } from "../holes/spaceTypes";
import type { Vec3 } from "../holes/types";
import { toon, toonGradient } from "../materials";
import { gameRefs } from "../refs";
import { Lump } from "../people/Folk";
import { Static } from "../Static";
import { useGame } from "../store";
import { AMBER, GREEN, RED, clear, glow } from "./bits";
import { BOARD, facesOf, mirrorTurn, onTether, radarCurve, radarTurn, sinceDawn, tetherAngle } from "./clock";
import { sinceSpace, spaceLive } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { CLIP } from "./rules";
import { mirrorTexture, panelTexture, unlit } from "./textures";

// ------------------------------------------------------------------ 7. the mirrors

export function Mirrors({ piece }: { piece: MirrorsPiece }) {
  const faces = useMemo(() => facesOf(piece.line), [piece.line]);
  const turns = useRef<(THREE.Group | null)[]>([]);
  const beams = useRef<THREE.Group>(null);
  const spot = useRef<THREE.Mesh>(null);
  const bar = useRef<THREE.Mesh>(null);
  const [light, glass, lamp] = useMemo(() => [clear("#fff0a0", 0.6), new THREE.MeshBasicMaterial({ map: mirrorTexture(), toneMapped: false }), glow(AMBER)], []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const s = sinceDawn(piece, t);
    faces.forEach((f, i) => {
      const g = turns.current[i];
      if (g) g.rotation.y = Math.atan2(f.n[0], f.n[1]) - mirrorTurn(piece, i, t);
    });
    const k = s < piece.light ? Math.min(1, s / 0.25, (piece.light - s) / 0.5) : 0;
    light.opacity = 0.65 * k;
    if (beams.current) beams.current.visible = k > 0;
    if (spot.current) spot.current.visible = k > 0;
    // How long till the next one.
    const left = s < piece.light ? 0 : (piece.period - s) / (piece.period - piece.light);
    if (bar.current) {
      bar.current.scale.x = Math.max(0.001, 1 - left);
      bar.current.position.x = -1.05 * left;
    }
    lamp.color.set(k > 0 ? "#fff0a0" : AMBER);
  });
  const tee = piece.line[0];
  return (
    <group>
      {faces.map((f, i) => (
        <group key={i} ref={(g) => void (turns.current[i] = g)} position={[f.at[0] - f.n[0] * 0.135, 0, f.at[1] - f.n[1] * 0.135]}>
          <Bit at={[0, 0.55, 0]} size={[BOARD.mirror * 2, 1.1, 0.1]} c="#ff8a3d" />
          {[0.056, -0.056].map((z) => (
            <mesh key={z} position={[0, 0.55, z]} rotation={[0, z < 0 ? Math.PI : 0, 0]} material={glass}>
              <planeGeometry args={[BOARD.mirror * 2 - 0.16, 0.94]} />
            </mesh>
          ))}
          <Tube at={[0, 0.04, 0]} r={0.3} h={0.06} c="#eef2fb" n={18} />
        </group>
      ))}
      <group ref={beams} visible={false}>
        {piece.line.slice(1).map((b, i) => {
          const a = piece.line[i];
          return (
            <mesh key={i} position={[(a[0] + b[0]) / 2, 0.3, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0]} material={light} renderOrder={2}>
              <boxGeometry args={[0.16, 0.05, Math.hypot(b[0] - a[0], b[1] - a[1])]} />
            </mesh>
          );
        })}
      </group>
      <mesh ref={spot} position={[tee[0], 0.02, tee[1]]} rotation={[-Math.PI / 2, 0, 0]} material={light} renderOrder={2} visible={false}>
        <circleGeometry args={[0.8, 28]} />
      </mesh>
      {/* The sunrise board. */}
      <group position={[tee[0] + 7.6, 1.5, tee[1] + 3.6]} rotation={[0, Math.PI + 0.35, 0]}>
        <Bit at={[0, 0, -0.08]} size={[2.7, 1.3, 0.14]} c="#eef2fb" />
        <mesh material={unlit(panelTexture("sunrise", 512, 240, [{ text: "NEXT SUNRISE", size: 66, colour: AMBER }, { text: " ", size: 90 }]))}>
          <planeGeometry args={[2.5, 1.12]} />
        </mesh>
        <mesh ref={bar} position={[0, -0.24, 0.02]} material={lamp}>
          <boxGeometry args={[2.1, 0.26, 0.02]} />
        </mesh>
        {[-0.9, 0.9].map((x) => (
          <Tube key={x} at={[x, -1.1, -0.1]} r={0.07} h={1} c="#c3ccdf" n={8} />
        ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ 8. the astronaut

export function Astronaut({ wave }: { wave?: React.RefObject<THREE.Group | null> }) {
  return (
    <group>
      <Static>
        <Blob at={[0, 0, 0]} r={0.42} c="#f4f6fc" scale={[0.95, 1.15, 0.85]} />
        <Blob at={[0, 0.66, 0]} r={0.36} c="#f4f6fc" />
        {/* His visor, in its rim. */}
        <Lump at={[0, 0.68, 0.18]} s={[0.29, 0.25, 0.2]} c="#c3ccdf" />
        <Lump at={[0, 0.68, 0.24]} s={[0.25, 0.21, 0.19]} c="#3b4a80" />
        <Lump at={[-0.09, 0.78, 0.405]} s={[0.06, 0.03, 0.02]} turn={[-0.4, -0.3, 0.4]} c="#ffffff" />
        <Bit at={[0, 0.12, -0.42]} size={[0.62, 0.78, 0.34]} c="#c3ccdf" />
        <Bit at={[0, 0.08, 0.36]} size={[0.34, 0.2, 0.08]} c="#ff8a3d" />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Tube at={[s * 0.2, -0.62, 0.05]} r={0.15} r2={0.17} h={0.6} rot={[0.25 * s, 0, s * 0.18]} c="#f4f6fc" n={12} />
            <Blob at={[s * 0.27, -0.94, 0.1 * s + 0.08]} r={0.18} c="#ff8a3d" scale={[1, 0.8, 1.3]} />
          </group>
        ))}
        <Tube at={[-0.48, -0.06, 0.1]} r={0.13} h={0.55} rot={[0.2, 0, -0.7]} c="#f4f6fc" n={12} />
        <Blob at={[-0.68, -0.28, 0.14]} r={0.14} c="#ff8a3d" />
      </Static>
      <group ref={wave} position={[0.36, 0.26, 0]}>
        <Static>
          <Tube at={[0.22, 0.24, 0]} r={0.13} h={0.55} rot={[0, 0, -0.75]} c="#f4f6fc" n={12} />
          <Blob at={[0.44, 0.48, 0]} r={0.14} c="#ff8a3d" />
        </Static>
      </group>
    </group>
  );
}

export function Tether({ piece }: { piece: TetherPiece }) {
  const him = useRef<THREE.Group>(null);
  const wave = useRef<THREE.Group>(null);
  const rope = useRef<THREE.Mesh>(null);
  const read = useRef<THREE.Mesh>(null);
  const top: Vec3 = [piece.mast[0], 2.9, piece.mast[1]];
  const meet = onTether(piece, piece.meet);
  // What the speed camera says: nothing, or 0 to 20 and whether that's any good.
  const says = useMemo(
    () => [
      unlit(panelTexture("speed-", 256, 256, [{ text: "YOUR SPEED", size: 40 }, { text: "- -", size: 110 }])),
      ...Array.from({ length: 21 }, (_, n) => {
        const how = n < piece.jog[0] ? -1 : n > piece.jog[1] ? 1 : 0;
        return unlit(panelTexture(`speed-${n}`, 256, 256, [{ text: "YOUR SPEED", size: 40 }, { text: String(n), size: 110, colour: how ? RED : GREEN }, { text: how < 0 ? "TOO SLOW" : how ? "TOO FAST" : "NICE JOG", size: 40, colour: how ? AMBER : GREEN }]));
      }),
    ],
    [piece.jog],
  );
  const clocked = useRef({ turn: -1, n: 0 });
  useFrame(() => {
    const t = gameRefs.physTime;
    const a = tetherAngle(piece, t);
    const [x, z] = onTether(piece, a);
    if (him.current) {
      him.current.position.set(x, 1.95 + Math.sin(t * 1.7) * 0.08, z);
      him.current.rotation.y = Math.PI / 2 - a + 0.2;
    }
    if (wave.current) wave.current.rotation.z = Math.sin(t * 5) * 0.35;
    if (rope.current) {
      const [dx, dy, dz] = [x - top[0], 2.1 - top[1], z - top[2]];
      rope.current.position.set(top[0] + dx / 2, top[1] + dy / 2, top[2] + dz / 2);
      rope.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    }
    // Clocked as it gets to the end of the jetty.
    const g = useGame.getState();
    const c = clocked.current;
    const b = g.phase === "rolling" ? gameRefs.balls.get(g.current)?.body : null;
    if (sinceSpace("hooked", t) < 8) c.n = Math.min(20, Math.round(spaceLive.pace)) + 1;
    else if (b) {
      const p = b.translation();
      if (Math.hypot(p.x - meet[0], p.z - meet[1]) < 1 && c.turn !== g.turnId) {
        c.turn = g.turnId;
        c.n = Math.min(20, Math.round(Math.hypot(b.linvel().x, b.linvel().z))) + 1;
      }
    }
    if (read.current) read.current.material = says[c.n];
  });
  return (
    <group>
      <Static>
        <Tube at={[top[0], 0.6, top[2]]} r={0.16} r2={0.24} h={4.6} c="#eef2fb" n={14} />
        <Tube at={[top[0], 2.5, top[2]]} r={0.3} h={0.24} c="#ff8a3d" n={16} />
        <Blob at={[top[0], 3, top[2]]} r={0.2} c="#ff4d4d" />
        <Bit at={[top[0], -1.6, top[2]]} size={[14, 0.24, 0.3]} c="#c3ccdf" />
      </Static>
      <mesh ref={rope} material={toon("#ffd23f")}>
        <cylinderGeometry args={[0.03, 0.03, piece.r + 0.1, 6]} />
      </mesh>
      <group ref={him}>
        <Astronaut wave={wave} />
        {/* The clip: magnetic, whatever a golf ball has to say about it. */}
        <Tube at={[0, -1.02, 0]} r={0.02} h={0.6} c="#ffd23f" n={5} />
        <Tube at={[0, CLIP - 1.95 + 0.16, 0]} r={0.2} h={0.14} c="#ff4d4d" n={16} />
        <Tube at={[0, CLIP - 1.95 + 0.07, 0]} r={0.2} h={0.05} c="#dfe5f2" n={16} />
      </group>
      <group position={[meet[0] + 1.35, 1.35, meet[1] + 1.05]} rotation={[0, -0.75, 0]}>
        <Bit at={[0, 0, -0.07]} size={[1.42, 1.42, 0.12]} c="#eef2fb" />
        <mesh ref={read} material={says[0]}>
          <planeGeometry args={[1.28, 1.28]} />
        </mesh>
        <Tube at={[0, -1.4, -0.1]} r={0.07} h={1.4} c="#c3ccdf" n={8} />
        <Bit at={[0, 0.92, -0.05]} size={[1.42, 0.34, 0.1]} c="#1c2348" />
        <mesh position={[0, 0.92, 0.005]} material={unlit(panelTexture("jog", 512, 120, [{ text: `JOGGING ONLY: ${Math.ceil(piece.jog[0])} TO ${Math.floor(piece.jog[1])}`, size: 50, colour: AMBER }]))}>
          <planeGeometry args={[1.36, 0.32]} />
        </mesh>
      </group>
      {/* Which way to go. */}
      {[1.6, 3.4, 5.2].map((d) => (
        <mesh key={d} position={[meet[0] - Math.sin(piece.meet) * d, 0.02, meet[1] + Math.cos(piece.meet) * d]} rotation={[-Math.PI / 2, 0, Math.PI / 2 - piece.meet]} material={toon(AMBER)}>
          <circleGeometry args={[0.32, 3]} />
        </mesh>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 9. the dish

export function Radar({ piece }: { piece: RadarPiece }) {
  const dish = useRef<THREE.Group>(null);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const lines = useRef<THREE.Group>(null);
  const [lit, dim, wave, note] = useMemo(() => [glow(GREEN), toon("#3b4a80"), clear("#7dffb0", 0.5), glow(GREEN)], []);
  const { wall, floor } = useMemo(() => {
    // (Set back by a ball's radius, which is where the ball touches it.)
    const n = 40;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const x = -piece.half + (i / n) * piece.half * 2;
      const slope = x / (2 * piece.focal);
      const l = Math.hypot(slope, 1);
      return [x + (slope / l) * 0.072, radarCurve(piece, x) - (1 / l) * 0.072] as const;
    });
    const v: number[] = [];
    const ix: number[] = [];
    pts.forEach(([x, z], i) => {
      v.push(x, 0, z, x * 1.05, 1.25, z - 0.35, x * 1.05, 1.25, z - 0.5, x, 0, z - 0.12);
      if (i) {
        const a = (i - 1) * 4;
        for (let k = 0; k < 3; k++) ix.push(a + k, a + k + 1, a + 4 + k, a + k + 1, a + 5 + k, a + 4 + k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    return { wall: g, floor: new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2) };
  }, [piece]);
  const mats = useMemo(() => [new THREE.MeshToonMaterial({ color: "#ff9d52", gradientMap: toonGradient(), side: THREE.DoubleSide }), clear("#ffffff", 0.35)], []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const a = radarTurn(piece, t);
    if (dish.current) dish.current.rotation.y = -a;
    const good = 1 - Math.min(1, Math.abs(a) / piece.swing);
    const n = Math.abs(a) < 0.03 ? 6 : Math.floor(good * 5.99);
    bars.current.forEach((b, i) => b && (b.material = i < n ? lit : dim));
    lit.color.set(n === 6 ? GREEN : n > 3 ? AMBER : RED);
    note.color.set(n === 6 ? GREEN : "#3b4a80");
    if (lines.current) {
      lines.current.visible = n === 6;
      lines.current.position.z = -((t * 5) % 2);
    }
    wave.opacity = 0.45;
  });
  const [fx, fz] = piece.at;
  return (
    <group>
      <group ref={dish} position={[fx, 0, fz]}>
        <mesh geometry={wall} material={mats[0]} castShadow receiveShadow />
        <mesh geometry={floor} position={[0, 0.012, 0]} material={mats[1]} renderOrder={1} />
        {/* Which way it's pointing. */}
        {[-5, 5].map((x) => (
          <Bit key={x} at={[x, 0.015, -0.6]} size={[0.07, 0.01, 2.6]} c="#ff8a3d" />
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            <Tube at={[s * 2.3, 1.7, -1.5]} r={0.05} h={5.2} rot={[0.5, 0, s * 1.05]} c="#c3ccdf" n={6} />
          </group>
        ))}
        <Blob at={[0, 3, -0.2]} r={0.34} c="#ff8a3d" />
        <Tube at={[0, 2.7, -0.2]} r={0.1} r2={0.3} h={0.4} c="#eef2fb" n={14} />
      </group>
      {/* It's pointing at you: in it comes. */}
      <group ref={lines} visible={false}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[fx + 4.75, 0.02, fz + 17.4 - i * 2]} rotation={[-Math.PI / 2, 0, 0]} material={wave} renderOrder={1}>
            <planeGeometry args={[3.4, 0.16]} />
          </mesh>
        ))}
      </group>
      {/* The signal meter, by the tee. */}
      <group position={[fx + 9.2, 1.6, fz + 17]} rotation={[0, -0.35, 0]}>
        <Bit at={[0, 0, -0.08]} size={[2.7, 1.7, 0.14]} c="#eef2fb" />
        <mesh material={unlit(panelTexture("signal", 512, 310, [{ text: "SIGNAL", size: 64, colour: "#8dfff0" }, { text: " ", size: 150 }]))}>
          <planeGeometry args={[2.5, 1.5]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} ref={(m) => void (bars.current[i] = m)} position={[-0.9 + i * 0.36, -0.5 + (0.16 + i * 0.12) / 2, 0.02]} material={dim}>
            <boxGeometry args={[0.24, 0.16 + i * 0.12, 0.03]} />
          </mesh>
        ))}
        <mesh position={[0, 1.02, 0]} material={note}>
          <sphereGeometry args={[0.15, 14, 10]} />
        </mesh>
        {[-0.9, 0.9].map((x) => (
          <Tube key={x} at={[x, -1.25, -0.1]} r={0.07} h={0.9} c="#c3ccdf" n={8} />
        ))}
      </group>
    </group>
  );
}
