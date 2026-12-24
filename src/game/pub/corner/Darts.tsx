"use client";

// Hole 10's dartboard (a giant board lying flat as a raised green) and the
// darts team, who keep throwing: after each putt a shadow marks the next spot
// and a dart thuds into the board there, staying put as a post.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CylinderCollider, RigidBody, TrimeshCollider } from "@react-three/rapier";
import { toon } from "../../materials";
import { OBSTACLE_GROUPS, SURFACE_GROUPS } from "../../groups";
import { gameRefs } from "../../refs";
import { useGame } from "../../store";
import { addShake, play } from "../../sfx";
import { CUP_RADIUS } from "../../constants";
import { BOARD, lipHeight, type DartboardPiece, type DartThrowPiece, type WireLipPiece } from "../../holes/pubCornerTypes";
import type { Vec3 } from "../../holes/types";

const NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

let boardTex: THREE.CanvasTexture | null = null;
function dartboardTexture() {
  if (boardTex) return boardTex;
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const R = S / 2;
  g.translate(R, R);
  // Numbers ring.
  g.fillStyle = "#151515";
  g.beginPath();
  g.arc(0, 0, R, 0, Math.PI * 2);
  g.fill();
  const seg = (Math.PI * 2) / 20;
  // 20 at the far side of the board (away from the tee): canvas -y maps to world -z.
  const a0 = -Math.PI / 2 - seg / 2;
  const ring = (r0: number, r1: number, colour: (i: number) => string) => {
    for (let i = 0; i < 20; i++) {
      g.fillStyle = colour(i);
      g.beginPath();
      g.arc(0, 0, r1 * R, a0 + i * seg, a0 + (i + 1) * seg);
      g.arc(0, 0, r0 * R, a0 + (i + 1) * seg, a0 + i * seg, true);
      g.closePath();
      g.fill();
    }
  };
  const black = "#1c1a17";
  const cream = "#efe3c2";
  const red = "#c3282d";
  const green = "#1d7a45";
  ring(BOARD.outerBull, BOARD.double[0], (i) => (i % 2 ? cream : black));
  ring(BOARD.double[0], BOARD.double[1], (i) => (i % 2 ? green : red));
  ring(BOARD.treble[0], BOARD.treble[1], (i) => (i % 2 ? green : red));
  g.fillStyle = green;
  g.beginPath();
  g.arc(0, 0, BOARD.outerBull * R, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = red;
  g.beginPath();
  g.arc(0, 0, BOARD.bull * R, 0, Math.PI * 2);
  g.fill();
  // Worn sisal: speckle, and a scatter of old dart holes.
  for (let k = 0; k < 9000; k++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * BOARD.double[1] * R;
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,240,210"},${0.05 + Math.random() * 0.08})`;
    g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2);
  }
  for (let k = 0; k < 260; k++) {
    // Most of them round the treble 20 and the bull, like a real board.
    const aim = Math.random();
    const a = aim < 0.4 ? -Math.PI / 2 + (Math.random() - 0.5) * 0.5 : Math.random() * Math.PI * 2;
    const r = (aim < 0.4 ? 0.45 + Math.random() * 0.12 : aim < 0.6 ? Math.random() * 0.18 : Math.random() * 0.86) * R;
    g.fillStyle = "rgba(20,10,0,0.45)";
    g.beginPath();
    g.arc(Math.cos(a) * r, Math.sin(a) * r, 1.6, 0, Math.PI * 2);
    g.fill();
  }
  // Numbers, upright to someone standing at the board's centre looking out.
  g.fillStyle = "#f4efe2";
  g.font = `bold ${Math.round(R * 0.085)}px Georgia, serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  NUMBERS.forEach((n, i) => {
    const a = -Math.PI / 2 + i * seg;
    g.save();
    g.rotate(a + Math.PI / 2);
    g.fillText(String(n), 0, -R * 0.93);
    g.restore();
  });
  boardTex = new THREE.CanvasTexture(c);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.anisotropy = 8;
  return boardTex;
}

/** A thin bent-wire arc (torus segment) lying on the board. */
function WireArc({ r, a0, a1, y, h, mat }: { r: number; a0: number; a1: number; y: number; h: number; mat: THREE.Material }) {
  // A low fence: a wire on top with a thin web below it (what the ball hits).
  const geo = useMemo(() => {
    const g = new THREE.TorusGeometry(r, 0.05, 6, Math.max(6, Math.round(((a1 - a0) * r) / 0.15)), a1 - a0);
    return g;
  }, [r, a0, a1]);
  const web = useMemo(() => new THREE.CylinderGeometry(r, r, h, Math.max(8, Math.round(((a1 - a0) * r) / 0.15)), 1, true, 0, a1 - a0), [r, a0, a1, h]);
  return (
    <group position={[0, y, 0]}>
      {/* Torus lies in its own xy-plane, sweeping from +x towards +y: turn it flat so +y becomes +z. */}
      <mesh geometry={geo} rotation={[Math.PI / 2, 0, a0]} position={[0, h, 0]} material={mat} castShadow />
      {/* Cylinder segments sweep from +z towards +x: rotate so they start at angle a0. */}
      <mesh geometry={web} rotation={[0, Math.PI / 2 - a1, 0]} position={[0, h / 2, 0]} material={mat} castShadow />
    </group>
  );
}

export function Dartboard({ piece }: { piece: DartboardPiece }) {
  const [x, y, z] = piece.at;
  const R = piece.radius;
  const mats = useMemo(() => {
    const tex = dartboardTexture();
    return {
      face: new THREE.MeshToonMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      wire: new THREE.MeshStandardMaterial({ color: "#eef0f4", metalness: 0.7, roughness: 0.25, emissive: "#555a60", emissiveIntensity: 0.4 }),
      spoke: new THREE.MeshStandardMaterial({ color: "#c9cacf", metalness: 0.4, roughness: 0.35 }),
      rim: toon("#2a2522"),
    };
  }, []);
  const arcs = useMemo(() => {
    const out: { r: number; a0: number; a1: number }[] = [];
    for (const w of piece.wires) {
      const gaps = [...w.gaps].sort((a, b) => a[0] - b[0]);
      if (!gaps.length) {
        out.push({ r: w.radius, a0: 0, a1: Math.PI * 2 });
        continue;
      }
      for (let i = 0; i < gaps.length; i++) {
        const end = gaps[i][0] + gaps[i][1] / 2;
        const next = gaps[(i + 1) % gaps.length];
        let start = next[0] - next[1] / 2;
        if (start <= end) start += Math.PI * 2;
        out.push({ r: w.radius, a0: end, a1: start });
      }
    }
    return out;
  }, [piece.wires]);
  // Spokes: painted-on wires between the bull and the double (flat, no fence).
  const spokes = useMemo(() => {
    const seg = (Math.PI * 2) / 20;
    return Array.from({ length: 20 }, (_, i) => -Math.PI / 2 - seg / 2 + i * seg);
  }, []);
  return (
    <group position={[x, y, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} material={mats.face} receiveShadow>
        {/* (The cup's in the bull: leave it open.) */}
        <ringGeometry args={[CUP_RADIUS, R, 96]} />
      </mesh>
      {arcs.map((a, i) => (
        <WireArc key={i} r={a.r} a0={a.a0} a1={a.a1} y={0} h={piece.wireHeight} mat={mats.wire} />
      ))}
      {/* Fine painted rings where there's no fence. */}
      {[BOARD.double[1], BOARD.treble[1]].map((f) => (
        <mesh key={f} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} material={mats.spoke}>
          <ringGeometry args={[f * R - 0.015, f * R + 0.015, 96]} />
        </mesh>
      ))}
      {spokes.map((a) => {
        const r0 = BOARD.outerBull * R;
        const r1 = BOARD.double[1] * R;
        const m = (r0 + r1) / 2;
        return (
          <mesh key={a} position={[Math.cos(a) * m, 0.007, Math.sin(a) * m]} rotation={[-Math.PI / 2, 0, -a]} material={mats.spoke}>
            <planeGeometry args={[r1 - r0, 0.03]} />
          </mesh>
        );
      })}
      {/* The board's rim and a hint of the bracket it used to hang from. */}
      <mesh position={[0, -(y + 0.08) / 2 + 0.01, 0]} material={mats.rim} receiveShadow>
        <cylinderGeometry args={[R + 0.04, R + 0.06, y + 0.1, 96, 1, true]} />
      </mesh>
    </group>
  );
}

/** A lip up to one of the wires: the board swelling up to a steel crest over it (the same surface is drawn and played on). */
export function WireLip({ piece }: { piece: WireLipPiece }) {
  const { args, geo, mats } = useMemo(() => {
    const span = piece.a1 - piece.a0;
    const n = Math.max(6, Math.ceil((span * piece.outer) / 0.2));
    // (Angles closer together where it fades in, so the ends start just where they should.)
    const angles = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (span * i) / n), piece.fade, span - piece.fade])].sort((a, b) => a - b);
    const radii = [0, 0.25, 0.5, 0.75, 1].map((t) => piece.outer + (piece.crest - piece.outer) * t).concat(piece.inner);
    const across = radii.length - 1;
    const v: number[] = [];
    const uv: number[] = [];
    const slope: number[] = [];
    const crest: number[] = [];
    for (const along of angles)
      for (let j = 0; j <= across; j++) {
        const r = radii[j];
        const h = lipHeight(piece, r, along) ?? 0;
        const x = Math.cos(piece.a0 + along) * r;
        const z = Math.sin(piece.a0 + along) * r;
        v.push(piece.at[0] + x, piece.at[1] + h, piece.at[2] + z);
        uv.push(0.5 + x / piece.board / 2, 0.5 - z / piece.board / 2);
      }
    for (let i = 0; i + 1 < angles.length; i++)
      for (let j = 0; j < across; j++) {
        const a = i * (across + 1) + j;
        const b = a + across + 1;
        (j === across - 1 ? crest : slope).push(a, a + 1, b, a + 1, b + 1, b);
      }
    const idx = [...slope, ...crest];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.addGroup(0, slope.length, 0);
    geo.addGroup(slope.length, crest.length, 1);
    geo.computeVertexNormals();
    // (Drawn over the board's face, which it fades down to.)
    const look = { gradientMap: toon("#fff").gradientMap, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 };
    const mats = [
      new THREE.MeshToonMaterial({ ...look, map: dartboardTexture(), emissive: "#ffffff", emissiveMap: dartboardTexture(), emissiveIntensity: 0.12 }),
      new THREE.MeshToonMaterial({ ...look, color: "#e4e8ee", emissive: "#555a60", emissiveIntensity: 0.4 }),
    ];
    // (144: smooth over the edges between triangles, as every other surface is.)
    return { args: [Float32Array.from(v), Uint32Array.from(idx), 144] as unknown as [Float32Array, Uint32Array], geo, mats };
  }, [piece]);
  useEffect(
    () => () => {
      geo.dispose();
      for (const m of mats) m.dispose();
    },
    [geo, mats],
  );
  return (
    <RigidBody type="fixed" colliders={false} friction={0.8} restitution={0.05}>
      <TrimeshCollider args={args} collisionGroups={SURFACE_GROUPS} />
      <mesh geometry={geo} material={mats} receiveShadow castShadow />
    </RigidBody>
  );
}

/** A giant dart, tip at the origin, pointing down its local -y axis into the board. */
export function DartMesh({ flight = "#c0392b", trim = "#f2d14a", length = 5 }: { flight?: string; trim?: string; length?: number }) {
  const k = length / 5;
  const mats = useMemo(
    () => ({
      steel: new THREE.MeshStandardMaterial({ color: "#cfd3d8", metalness: 0.4, roughness: 0.25 }),
      barrel: new THREE.MeshStandardMaterial({ color: "#8d9096", metalness: 0.4, roughness: 0.4 }),
      grip: new THREE.MeshStandardMaterial({ color: "#5f6268", metalness: 0.4, roughness: 0.5 }),
      shaft: toon("#202226"),
      flight: new THREE.MeshToonMaterial({ color: flight, side: THREE.DoubleSide }),
      trim: new THREE.MeshToonMaterial({ color: trim, side: THREE.DoubleSide }),
    }),
    [flight, trim],
  );
  const flightShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.62, 0.35);
    s.lineTo(0.66, 1.25);
    s.lineTo(0, 1.4);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  return (
    <group scale={k}>
      {/* point */}
      <mesh position={[0, 0.45, 0]} material={mats.steel} castShadow>
        <cylinderGeometry args={[0.05, 0.008, 0.9, 8]} />
      </mesh>
      {/* barrel with knurled grip rings */}
      <mesh position={[0, 1.55, 0]} material={mats.barrel} castShadow>
        <cylinderGeometry args={[0.14, 0.11, 1.3, 14]} />
      </mesh>
      {[1.15, 1.35, 1.55, 1.75, 1.95].map((h) => (
        <mesh key={h} position={[0, h, 0]} material={mats.grip}>
          <cylinderGeometry args={[0.15, 0.15, 0.06, 14]} />
        </mesh>
      ))}
      {/* shaft */}
      <mesh position={[0, 2.85, 0]} material={mats.shaft} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 1.3, 8]} />
      </mesh>
      {/* four flights */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0, 3.45, 0]} rotation={[0, (i * Math.PI) / 2, 0]}>
          <mesh geometry={flightShape} material={mats.flight} castShadow />
          <mesh position={[0.3, 0.75, 0.002]} material={mats.trim}>
            <circleGeometry args={[0.14, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Lean of a dart stuck in the board (radians from upright, and which way), the same every time for a spot. */
function lean(at: Vec3): [number, number] {
  const s = Math.sin(at[0] * 12.9898 + at[2] * 78.233) * 43758.5453;
  const f = s - Math.floor(s);
  return [0.22 + f * 0.25, Math.PI / 2 + (f - 0.5) * 1.4];
}

const TEAM = [
  ["#c0392b", "#f2d14a"],
  ["#1f5fa8", "#f4f4f4"],
];

function StuckDart({ at, radius, colour, drop }: { at: Vec3; radius: number; colour: string[]; drop?: { t0: number } }) {
  const g = useRef<THREE.Group>(null);
  const [tilt, dir] = lean(at);
  // Lean the dart back towards the oche (the tee side), with its tail up.
  const q = useMemo(() => {
    const axis = new THREE.Vector3(Math.sin(dir), 0, -Math.cos(dir));
    return new THREE.Quaternion().setFromAxisAngle(axis, tilt);
  }, [tilt, dir]);
  useFrame(() => {
    if (!g.current || !drop) return;
    // Falls in from high above along its own line, and quivers once it lands.
    const k = (gameRefs.physTime - drop.t0) / 0.28;
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (k < 1) {
      const d = (1 - k) * (1 - k) * 18;
      g.current.position.set(at[0] + up.x * d, at[1] + up.y * d, at[2] + up.z * d);
      g.current.quaternion.copy(q);
    } else {
      g.current.position.set(at[0], at[1], at[2]);
      const wob = Math.exp(-(k - 1) * 0.9) * Math.sin((k - 1) * 9) * 0.06;
      g.current.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(wob, 0, wob * 0.6)));
    }
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={at} friction={0.1} restitution={0.6}>
        <CylinderCollider args={[0.25, radius]} position={[0, 0.25, 0]} collisionGroups={OBSTACLE_GROUPS} />
      </RigidBody>
      <group ref={g} position={at} quaternion={q}>
        <DartMesh flight={colour[0]} trim={colour[1]} />
      </group>
      {/* a little puff of sisal dust where it went in */}
      <mesh position={[at[0], at[1] + 0.008, at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#3b2a1c")}>
        <circleGeometry args={[radius * 1.3, 10]} />
      </mesh>
    </>
  );
}

/** Seconds from a putt coming to rest to the next dart landing (the shadow shows meanwhile). */
const SHADOW_TIME = 1.1;

export function DartThrow({ piece }: { piece: DartThrowPiece }) {
  const [landed, setLanded] = useState<{ at: Vec3; t0: number; team: number }[]>([]);
  const pending = useRef<{ at: Vec3; land: number } | null>(null);
  const next = useRef(0);
  const shadow = useRef<THREE.Mesh>(null);
  const shadowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, depthWrite: false }), []);
  const clear = piece.clearance ?? 0.45;

  useEffect(() => {
    // A dart is thrown each time the balls have all come to rest after a putt.
    let wasRolling = useGame.getState().phase === "rolling";
    let reset = useGame.getState().resetId;
    return useGame.subscribe((s) => {
      // Restarting the hole: the darts team pulls their darts out of the board.
      if (s.resetId !== reset) {
        reset = s.resetId;
        pending.current = null;
        next.current = 0;
        setLanded([]);
      }
      const rolling = s.phase === "rolling";
      if (wasRolling && !rolling && s.phase !== "holeDone" && s.phase !== "menu" && !pending.current) {
        // Next free spot: not under a ball.
        const balls = [...gameRefs.balls.values()].map((b) => b.body?.translation()).filter((p): p is NonNullable<typeof p> => !!p);
        while (next.current < piece.spots.length) {
          const sp = piece.spots[next.current++];
          if (balls.every((b) => Math.hypot(b.x - sp[0], b.z - sp[2]) > clear + 0.15)) {
            pending.current = { at: sp, land: gameRefs.physTime + SHADOW_TIME };
            break;
          }
        }
      }
      wasRolling = rolling;
    });
  }, [piece.spots, clear]);

  useFrame(() => {
    const p = pending.current;
    if (shadow.current) {
      if (p) {
        const left = p.land - gameRefs.physTime;
        const k = Math.max(0, Math.min(1, 1 - left / SHADOW_TIME));
        shadow.current.visible = true;
        shadow.current.position.set(p.at[0], p.at[1] + 0.01, p.at[2]);
        shadow.current.scale.setScalar(1.6 - k * 1.1);
        shadowMat.opacity = 0.15 + 0.35 * k;
      } else shadow.current.visible = false;
    }
    if (p && gameRefs.physTime >= p.land - 0.28) {
      pending.current = null;
      const t0 = gameRefs.physTime;
      setLanded((l) => [...l, { at: p.at, t0, team: l.length % 2 }]);
      // Thud. A ball sitting too close is shoved clear.
      setTimeout(() => {
        play("thud", 1);
        addShake(0.1);
        for (const b of gameRefs.balls.values()) {
          const q = b.body?.translation();
          if (!b.body || !q) continue;
          const dx = q.x - p.at[0];
          const dz = q.z - p.at[2];
          const d = Math.hypot(dx, dz);
          if (d < clear) {
            const k = (clear + 0.05) / (d || 1);
            b.body.setTranslation({ x: p.at[0] + (d ? dx * k : clear), y: q.y, z: p.at[2] + (d ? dz * k : 0) }, true);
          }
        }
      }, 280);
      if (next.current === 1) useGame.getState().showToast("The darts team throws again...");
    }
  });

  return (
    <>
      {piece.stuck.map((at, i) => (
        <StuckDart key={`s${i}`} at={at} radius={piece.radius} colour={TEAM[i % 2]} />
      ))}
      {landed.map((d, i) => (
        <StuckDart key={`l${i}`} at={d.at} radius={piece.radius} colour={TEAM[d.team]} drop={{ t0: d.t0 }} />
      ))}
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} material={shadowMat} visible={false}>
        <circleGeometry args={[0.5, 24]} />
      </mesh>
    </>
  );
}
