"use client";

// How the ring's machinery looks: the canteen's bubble and hatch, the corn and
// the freezer pod. (What they do is in rules.ts, and when in clock.ts.)
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BubblePiece, CropsPiece, GatePiece, PodPiece, SpillPiece } from "../holes/spaceTypes";
import { landRise } from "../holes/contours";
import type { LieOfLand, Vec3 } from "../holes/types";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { AMBER, GREEN, RED, clear, ease, glow } from "./bits";
import { BOARD, TRODDEN, bubbleAt, bubbleTrip, facesOf, gateOpen, offLine, podOpen, trodden } from "./clock";
import { sinceSpace, sinceSpaceKnock, spaceFx, spaceLive } from "./fx";
import { Bit, Blob, Tube } from "./parts";
import { BUBBLE, spaceScript } from "./rules";
import { hazardTexture, panelTexture, unlit } from "./textures";

const mod = (a: number, n: number) => ((a % n) + n) % n;

// ------------------------------------------------------------------ 4. the canteen

export function Gate({ piece }: { piece: GatePiece }) {
  const door = useRef<THREE.Group>(null);
  const lamp = useMemo(() => glow(RED), []);
  const [dx, dz] = [piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]];
  const w = Math.hypot(dx, dz);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const open = gateOpen(piece, t);
    const soon = piece.period - mod(t, piece.period) < 1;
    if (door.current) door.current.position.y = ease(door.current.position.y, open ? 0.98 : 0, dt, 14);
    lamp.color.set(open ? GREEN : soon && Math.floor(t * 6) % 2 ? AMBER : RED);
  });
  return (
    <group position={[(piece.from[0] + piece.to[0]) / 2, 0, (piece.from[1] + piece.to[1]) / 2]} rotation={[0, Math.atan2(-dz, dx), 0]}>
      <Static>
        {[-1, 1].map((s) => (
          <Bit key={s} at={[s * (w / 2 + 0.08), 1, 0]} size={[0.2, 2.1, 0.3]} c="#eef2fb" />
        ))}
        <Bit at={[0, 2, 0]} size={[w + 0.36, 0.26, 0.36]} c="#ff8a3d" />
      </Static>
      <group ref={door}>
        <Bit at={[0, 0.48, 0]} size={[w, 0.92, 0.1]} c={toonMap(hazardTexture())} />
      </group>
      <mesh position={[0, 2.28, 0]} material={lamp}>
        <sphereGeometry args={[0.13, 14, 10]} />
      </mesh>
      {[0, Math.PI].map((r) => (
        <mesh key={r} rotation={[0, r, 0]} position={[0, 2, Math.cos(r) * 0.19]} material={unlit(panelTexture("hatch", 512, 96, [{ text: "SERVING HATCH", size: 56 }]))}>
          <planeGeometry args={[w * 0.95, 0.22]} />
        </mesh>
      ))}
    </group>
  );
}

function Sausage({ at, turn }: { at: Vec3; turn: number }) {
  return (
    <group position={at} rotation={[0.3, turn, 0.2]}>
      {[-0.32, -0.12, 0.12, 0.32].map((x) => (
        <Blob key={x} at={[x, -x * x * 0.9, 0]} r={0.2} c="#c9583a" scale={[1.1, 0.95, 0.95]} />
      ))}
    </group>
  );
}
/** Lunch, wherever it's got to. */
function Food({ galley: [x1, z1, x2, z2] }: { galley: BubblePiece["galley"] }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = gameRefs.physTime * 0.22;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const a = t * (i % 2 ? 1 : -0.8) + i * 1.9;
      g.position.set((x1 + x2) / 2 + Math.cos(a) * (x2 - x1) * (0.2 + (i % 3) * 0.13), 1 + (i % 4) * 0.35 + Math.sin(a * 2.3) * 0.25, (z1 + z2) / 2 + Math.sin(a) * (z2 - z1) * (0.2 + (i % 2) * 0.22));
      g.rotation.set(a * 0.7, a, a * 0.5);
    });
  });
  const lunch = [
    <Sausage key="a" at={[0, 0, 0]} turn={0} />,
    // A trifle, still in its bowl. Mostly.
    <group key="b">
      <Tube at={[0, 0, 0]} r={0.42} r2={0.26} h={0.42} c="#ffd9e8" n={18} />
      <Tube at={[0, 0.24, 0]} r={0.42} h={0.1} c="#fff3c4" n={18} />
      <Blob at={[0, 0.36, 0]} r={0.24} c="#ffffff" scale={[1.2, 0.7, 1.2]} />
      <Blob at={[0, 0.55, 0]} r={0.09} c="#ff3b4f" />
    </group>,
    <Sausage key="c" at={[0, 0, 0]} turn={1} />,
    <group key="d">
      {[[0, 0, 0], [0.3, 0.12, 0.1], [-0.2, 0.25, 0.2], [0.12, -0.24, -0.2], [-0.32, -0.1, -0.12]].map((p, i) => (
        <Blob key={i} at={p as Vec3} r={0.11} c="#5fcf5a" />
      ))}
    </group>,
    // Toast, buttered side whichever.
    <group key="e">
      <Bit at={[0, 0, 0]} size={[0.62, 0.1, 0.62]} c="#c98a45" />
      <Bit at={[0, 0.06, 0]} size={[0.5, 0.03, 0.5]} c="#ffe27a" />
    </group>,
    <group key="f">
      <Tube at={[0, 0, 0]} r={0.19} h={0.44} c="#ffffff" n={16} />
      <Tube at={[0, 0.2, 0]} r={0.16} h={0.06} c="#8a4b2a" n={16} />
    </group>,
    <Sausage key="g" at={[0, 0, 0]} turn={2} />,
  ];
  return (
    <>
      {lunch.map((l, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <Static>{l}</Static>
        </group>
      ))}
    </>
  );
}

export function Bubble({ piece, cup }: { piece: BubblePiece; cup: Vec3 }) {
  const ball = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [skin, shine, wet] = useMemo(() => [clear("#6fcdf5", 0.42), clear("#ffffff", 0.75), clear("#3fa7e0", 0.5)], []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const g = ball.current;
    if (!g) return;
    const riding = sinceSpace("bubbled", t);
    const total = BUBBLE.sink + BUBBLE.ride;
    const wob = Math.sin(t * 5.3) * 0.07;
    let s = 1;
    if (riding < total) {
      // It's got a ball in it: that says where it goes.
      const [, y, z] = spaceFx.from;
      const hole = useGame.getState().hole;
      const legs = spaceScript(hole, "bubbled", { x: spaceFx.from[0], y, z }, 0.072, spaceFx.at).legs;
      const u = Math.max(0, (riding - BUBBLE.sink) / BUBBLE.ride);
      const p = legs[1].path!(u);
      g.position.set(p[0], p[1], p[2]);
    } else {
      const p = bubbleAt(piece, t);
      g.position.set(p[0], p[1], p[2]);
      // (Burst. There's another one along in a bit.)
      s = riding < total + 1.5 ? 0.001 : Math.min(1, (riding - total - 1.5) / 0.8);
    }
    g.scale.set(s * (1 + wob), s * (1 - wob), s * (1 + Math.cos(t * 4.1) * 0.06));
    if (ring.current) {
      const down = bubbleTrip(piece, t) === 0;
      const soon = piece.period - mod(t, piece.period);
      ring.current.scale.setScalar(down ? 1 : soon < 1.5 ? 1 - soon / 3 : 0.45);
    }
  });
  return (
    <group>
      <Food galley={piece.galley} />
      {/* The wet patch where it comes down. */}
      <mesh ref={ring} position={[piece.dip[0], 0.016, piece.dip[1]]} rotation={[-Math.PI / 2, 0, 0]} material={wet} renderOrder={1}>
        <circleGeometry args={[0.42, 28]} />
      </mesh>
      <group ref={ball}>
        <mesh material={skin} renderOrder={3}>
          <sphereGeometry args={[0.56, 28, 20]} />
        </mesh>
        <mesh position={[-0.2, 0.26, 0.36]} material={shine} renderOrder={4}>
          <sphereGeometry args={[0.09, 12, 8]} />
        </mesh>
        <mesh position={[0.24, -0.2, 0.4]} material={shine} renderOrder={4}>
          <sphereGeometry args={[0.045, 10, 8]} />
        </mesh>
      </group>
      {/* A fork on a string, over the cup. */}
      <group position={[cup[0], 2.35, cup[2] - 0.05]}>
        <Static>
          <Tube at={[0, 1.5, 0]} r={0.02} h={2.2} c="#ffffff" n={5} />
          <Bit at={[0, 0.12, 0]} size={[0.09, 0.7, 0.05]} c="#c3ccdf" />
          <Bit at={[0, -0.27, 0]} size={[0.36, 0.1, 0.05]} c="#c3ccdf" />
          {[-0.14, -0.047, 0.047, 0.14].map((x) => (
            <Bit key={x} at={[x, -0.46, 0]} size={[0.045, 0.34, 0.045]} c="#c3ccdf" />
          ))}
          <Bit at={[0, 2.6, 0]} size={[0.3, 0.12, 6.2]} c="#eef2fb" />
          {[-3, 3].map((z) => (
            <Bit key={z} at={[0, 0.2, z]} size={[0.2, 4.9, 0.2]} c="#eef2fb" />
          ))}
        </Static>
      </group>
    </group>
  );
}

/** A round puddle that follows the slope of the ground it's on. */
export function puddle(land: LieOfLand | undefined, x: number, z: number, r: number, turn: number) {
  const g = new THREE.CircleGeometry(r, 20).rotateZ(turn).scale(1.2, 0.85, 1).rotateX(-Math.PI / 2);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, landRise(land, x + p.getX(i), z + p.getZ(i)));
  return g;
}

export function Spill({ piece }: { piece: SpillPiece }) {
  const g = useRef<THREE.Group>(null);
  const [x1, z1, x2, z2] = piece.over;
  const m = useMemo(() => clear(piece.wet ? "#3fa7e0" : "#ff2f35", piece.wet ? 0.5 : 0.85), [piece.wet]);
  const blobs = useMemo(
    () => Array.from({ length: 16 }, (_, i) => [x1 + 0.7 + ((i * 0.618) % 1) * (x2 - x1 - 1.4), z1 + 0.7 + ((i * 0.381 + 0.2) % 1) * (z2 - z1 - 1.4), 0.45 + ((i * 0.27) % 1) * 0.55] as const).map(([x, z, r], i) => ({ x, z, y: landRise(piece.land, x, z), shape: puddle(piece.land, x, z, r, i) })),
    [x1, z1, x2, z2, piece.land],
  );
  const drops = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    if (g.current) g.current.visible = spaceLive.jinxed;
    if (piece.wet && spaceLive.jinxed) drops.current.forEach((d, i) => d && (d.position.y = blobs[i].y + 2.6 - ((clock.elapsedTime * 3 + i * 0.37) % 2.6)));
  });
  return (
    <group ref={g} visible={false}>
      {blobs.map(({ x, z, shape }, i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={shape} position={[0, 0.018 + i * 0.0006, 0]} material={m} renderOrder={1} />
          {piece.wet && (
            <mesh ref={(d) => void (drops.current[i] = d)} material={m}>
              <boxGeometry args={[0.04, 0.3, 0.04]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ 5. the corn

const HIGH = 1.05;
const stalkShape = () => {
  // A stalk, two leaves and a cob, in one.
  const v: number[] = [];
  const c: number[] = [];
  const ix: number[] = [];
  const box = (w: number, h: number, y: number, x: number, lean: number, col: string) => {
    const g = new THREE.BoxGeometry(w, h, w * 0.7).rotateZ(lean).translate(x, y, 0);
    const n = v.length / 3;
    v.push(...(g.attributes.position.array as Float32Array));
    const k = new THREE.Color(col);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
    ix.push(...Array.from(g.index!.array, (i) => i + n));
  };
  box(0.09, HIGH, HIGH / 2, 0, 0, "#5aa83e");
  box(0.1, 0.55, 0.62, 0.17, -0.75, "#7bc653");
  box(0.1, 0.55, 0.5, -0.17, 0.75, "#69b648");
  box(0.17, 0.34, 0.86, 0.05, -0.15, "#ffd23f");
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};

/** Rings somebody's flattened as well, to be thorough. */
const RINGS = [[0.24, 0.24, 1.15], [0.72, 0.72, 1.25]] as const;

export function Crops({ piece }: { piece: CropsPiece }) {
  const [x1, z1, x2, z2] = piece.field;
  const [crop, setCrop] = useState(spaceLive.crop);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const boom = useRef<THREE.Group>(null);
  const shape = useMemo(stalkShape, []);
  const mat = useMemo(() => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }), []);
  const spots = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let x = x1 + 0.2, i = 0; x < x2; x += 0.36, i++) for (let z = z1 + 0.2, k = 0; z < z2; z += 0.36, k++) out.push([x + Math.sin(i * 7 + k * 3) * 0.07, z + Math.cos(i * 5 + k * 11) * 0.07, i * 2.4 + k]);
    return out;
  }, [x1, z1, x2, z2]);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const d = new THREE.Object3D();
    const line = piece.lines[crop % piece.lines.length];
    spots.forEach(([x, z, a], i) => {
      // (Flattened just wide enough to see where it goes. The rings are only for show, but they're flat too.)
      const way = offLine(line, x, z) < TRODDEN + 0.1;
      const tall = way ? 0.001 : RINGS.some(([u, w, r]) => Math.abs(Math.hypot(x - x1 - (x2 - x1) * u, z - z1 - (z2 - z1) * w) - r) < 0.28) ? 0.42 : 1;
      d.position.set(x, 0, z);
      d.rotation.set(0, a, 0);
      d.scale.set(tall < 0.1 ? 0.001 : 1, tall * (0.92 + (i % 5) * 0.045), tall < 0.1 ? 0.001 : 1);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [spots, crop, piece.lines, x1, x2, z1, z2]);
  useFrame(() => {
    if (spaceLive.crop !== crop) setCrop(spaceLive.crop);
    if (boom.current) boom.current.position.z = (z1 + z2) / 2 + Math.sin(gameRefs.physTime * 0.25) * (z2 - z1) * 0.44;
  });
  const faces = facesOf(piece.lines[crop % piece.lines.length] ?? trodden(piece));
  return (
    <group>
      <instancedMesh ref={mesh} args={[shape, mat, spots.length]} castShadow receiveShadow />
      {faces.map((f, i) => (
        <group key={`${crop}${i}`} position={[f.at[0] - f.n[0] * 0.17, 0, f.at[1] - f.n[1] * 0.17]} rotation={[0, Math.atan2(f.n[0], f.n[1]), 0]}>
          <Static>
            <Bit at={[0, 0.36, 0]} size={[BOARD.crops * 2, 0.72, 0.18]} c={i % 2 ? "#8fe3ff" : "#ff8a3d"} />
            <Bit at={[0, 0.36, 0.095]} size={[BOARD.crops * 2 - 0.1, 0.2, 0.01]} c={toonMap(hazardTexture())} />
            {[-1, 1].map((s) => (
              <Bit key={s} at={[s * (BOARD.crops - 0.05), 0.6, -0.02]} size={[0.14, 1.2, 0.14]} c="#eef2fb" />
            ))}
          </Static>
        </group>
      ))}
      {/* The irrigation boom, going up and down all day. */}
      <group ref={boom}>
        <Static>
          <Bit at={[(x1 + x2) / 2, 1.55, 0]} size={[x2 - x1 - 0.2, 0.12, 0.12]} c="#eef2fb" />
          {Array.from({ length: 7 }, (_, i) => (
            <Tube key={i} at={[x1 + ((i + 0.5) / 7) * (x2 - x1), 1.42, 0]} r={0.05} r2={0.12} h={0.2} c="#3fa7e0" n={8} />
          ))}
          {[x1 + 0.16, x2 - 0.16].map((x) => (
            <group key={x}>
              <Bit at={[x, 0.85, 0]} size={[0.12, 1.4, 0.12]} c="#eef2fb" />
              <Bit at={[x, 0.2, 0]} size={[0.14, 0.1, 1]} c="#eef2fb" />
              {[-0.42, 0.42].map((z) => (
                <Tube key={z} at={[x, 0.17, z]} r={0.17} h={0.16} rot={[0, 0, Math.PI / 2]} c="#3b3550" n={14} />
              ))}
            </group>
          ))}
        </Static>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ 6. the freezer

export function Pod({ piece }: { piece: PodPiece }) {
  const [x1, z1, x2, z2] = piece.room;
  const [cx, cz] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const lid = useRef<THREE.Group>(null);
  const puff = useRef<THREE.Group>(null);
  const coat = useRef<THREE.Group>(null);
  const [lamp, mist, ice, heat] = useMemo(() => [glow(RED), clear("#eafaff", 0.5), clear("#bff0ff", 0.55), clear("#ff9a3d", 0.16)], []);
  const [lx1, lz1, lx2, lz2] = piece.lamp;
  const [hx, hz] = [(lx1 + lx2) / 2, (lz1 + lz2) / 2];
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const open = podOpen(piece, t);
    const soon = piece.period - mod(t, piece.period) < 1;
    if (lid.current) lid.current.rotation.z = ease(lid.current.rotation.z, open ? 1.25 : 0, dt, 10);
    lamp.color.set(open ? GREEN : soon && Math.floor(t * 6) % 2 ? AMBER : RED);
    const iced = sinceSpaceKnock("iced", t);
    if (puff.current) {
      puff.current.visible = iced < 0.9;
      puff.current.scale.setScalar(0.5 + iced * 2);
      mist.opacity = Math.max(0, 0.55 - iced * 0.6);
    }
    // Whoever's ball it is, it's in a lump of ice.
    if (coat.current) {
      const g = useGame.getState();
      const frozen = iced < Math.min(17, sinceSpaceKnock("thawed", t));
      const b = frozen && g.phase === "rolling" ? gameRefs.balls.get(g.current)?.body : null;
      coat.current.visible = !!b;
      if (b) {
        const p = b.translation();
        coat.current.position.set(p.x, p.y + 0.02, p.z);
        coat.current.rotation.y = Math.atan2(b.linvel().x, b.linvel().z);
      }
    }
    heat.opacity = 0.15 + Math.sin(t * 3) * 0.03;
  });
  return (
    <group>
      <group position={[cx, 0, cz]}>
        <Static>
          {[-1, 1].map((s) => (
            <Bit key={s} at={[s * 1.07, 0.45, 0]} size={[0.2, 0.9, z2 - z1 + 0.6]} c="#eef2fb" />
          ))}
          {[-1, 1].map((s) => (
            <Bit key={s} at={[s * 1.18, 0.4, 0]} size={[0.05, 0.16, z2 - z1 + 0.6]} c="#3fa7e0" />
          ))}
          <Bit at={[0, 0.006, 0]} size={[2, 0.012, z2 - z1]} c="#7fd0f5" />
        </Static>
        <group ref={lid} position={[1.05, 0.92, 0]}>
          <Bit at={[-1.05, 0.06, 0]} size={[2.3, 0.16, z2 - z1 + 0.6]} c="#8fd8f7" />
          <Bit at={[-1.05, 0.16, 0]} size={[1.5, 0.08, z2 - z1]} c="#dff6ff" />
          <mesh position={[-1.05, 0.3, 0.6]} material={lamp}>
            <sphereGeometry args={[0.12, 12, 8]} />
          </mesh>
        </group>
        <group ref={puff} visible={false} position={[0, 0.5, 0]}>
          {[[-0.5, 0, 0.3], [0.5, 0.2, -0.2], [0, 0.4, 0.1], [0.2, 0, 0.6]].map((p, i) => (
            <mesh key={i} position={p as Vec3} material={mist}>
              <sphereGeometry args={[0.4, 12, 8]} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh position={[x1 - 0.5, 1.55, z2 + 0.4]} rotation={[0, Math.PI, 0]} material={unlit(panelTexture("pod", 512, 192, [{ text: "POD 7", size: 80 }, { text: "Vacant. Bring a jumper", size: 40, colour: "#8dfff0" }]))}>
        <planeGeometry args={[1.5, 0.56]} />
      </mesh>
      <group ref={coat} visible={false}>
        <mesh material={ice} renderOrder={3}>
          <boxGeometry args={[0.24, 0.2, 0.24]} />
        </mesh>
      </group>
      {/* The heat lamp. */}
      <Static>
        <Tube at={[hx, 2.9, hz]} r={0.25} r2={0.8} h={0.5} c="#ff6b3d" n={20} />
        <Bit at={[hx, 3.3, hz - 1.8]} size={[0.12, 0.12, 3.6]} c="#c3ccdf" />
        <Bit at={[hx, 1.6, lz1 - 0.35]} size={[0.16, 3.5, 0.16]} c="#c3ccdf" />
      </Static>
      <mesh position={[hx, 1.42, hz]} material={heat} renderOrder={2}>
        <cylinderGeometry args={[0.75, 2.1, 2.7, 28, 1, true]} />
      </mesh>
      <mesh position={[hx, 0.014, hz]} rotation={[-Math.PI / 2, 0, 0]} material={heat} renderOrder={1}>
        <circleGeometry args={[2.1, 32]} />
      </mesh>
    </group>
  );
}
