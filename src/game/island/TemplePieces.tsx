"use client";

// The set pieces on holes 10 to 12: the floor of signs, the boulder and the
// sluice, and the temple round them. What they do to a ball is in temple.ts.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BoulderPiece, SluicePiece, TilesPiece } from "../holes/islandTypes";
import type { Vec3 } from "../holes/types";
import { toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { plankTexture, repeated, waterTexture } from "../textures";
import { islandLive, sinceIsland, sinceKnock } from "./fx";
import { Bit, Blob, Fern, Palm, Rock, Tube, blocks, stone, leaves } from "./parts";
import { FALL, FLOOD, ROLLING, boulderAt } from "./temple";
import { signTexture } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const scenery = { noCam: true, noFade: true };
const fades = { fade: true, noCam: true };

/** A fire in a bowl on a stand. */
export function Torch({ at, h = 1.7, c = "#a87c48", flame = "#ff9a2e" }: { at: Vec3; h?: number; c?: string; flame?: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 9 + at[0] * 3 + at[2];
    g.current?.scale.set(1 + Math.sin(t) * 0.1, 1 + Math.sin(t * 1.3) * 0.2, 1 + Math.cos(t) * 0.1);
  });
  return (
    <group position={at}>
      <Static>
        <Tube at={[0, h / 2, 0]} r={0.08} r2={0.14} h={h} c={c} n={7} />
        <Tube at={[0, h, 0]} r={0.27} r2={0.12} h={0.22} c={c} n={9} />
      </Static>
      <group ref={g} position={[0, h + 0.1, 0]}>
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.2, 0.62, 7]} />
          <meshBasicMaterial color={flame} />
        </mesh>
        <mesh position={[0, 0.14, 0]}>
          <coneGeometry args={[0.12, 0.42, 6]} />
          <meshBasicMaterial color="#ffe27a" />
        </mesh>
      </group>
    </group>
  );
}

/** A great carved face with its mouth open, looking along +z. */
function StoneFace({ s = 1 }: { s?: number }) {
  return (
    <group scale={s}>
      <Bit at={[0, 0.95, -0.3]} size={[2.1, 1.9, 0.6]} c={blocks(0.6, 0.6)} />
      <Bit at={[0, 1.98, -0.3]} size={[2.4, 0.28, 0.75]} c="#c99a5e" />
      <Bit at={[0, 0.42, 0]} size={[0.95, 0.62, 0.06]} c="#2b1c1a" />
      <Bit at={[0, 0.8, 0.06]} size={[1.25, 0.16, 0.24]} c="#e3bf88" />
      <Bit at={[0, 0.1, 0.06]} size={[1.25, 0.16, 0.24]} c="#e3bf88" />
      <Bit at={[0, 1.12, 0.1]} size={[0.3, 0.46, 0.28]} c="#e3bf88" />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Bit at={[k * 0.52, 1.36, 0.02]} size={[0.5, 0.32, 0.1]} c="#f6e6c0" />
          <Blob at={[k * 0.52, 1.36, 0.08]} r={0.11} c="#2f8f6a" />
          <Bit at={[k * 0.52, 1.6, 0.08]} size={[0.66, 0.12, 0.2]} rot={[0, 0, k * 0.16]} c="#c99a5e" />
          <Bit at={[k * 0.28, 0.66, 0.05]} size={[0.15, 0.16, 0.06]} c="#f6e6c0" />
          <Bit at={[k * 1.16, 1.2, -0.2]} size={[0.3, 0.8, 0.3]} c="#3f9d86" />
        </group>
      ))}
    </group>
  );
}

/** The sign to trust, whichever it is this round. */
function Sign({ at, size, turn = 0 }: { at: Vec3; size: number; turn?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => g.current?.children.forEach((m, i) => void (m.visible = i === islandLive.spot)));
  return (
    <group ref={g} position={at} rotation={[0, turn, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={toonMap(signTexture(i, true))}>
          <planeGeometry args={[size, size]} />
        </mesh>
      ))}
    </group>
  );
}

/** A wedge of stone against the wall with a star on it: the bank for the star's way across. */
function LeaningStone({ lean: [a, b] }: { lean: TilesPiece["lean"] }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]} userData={fades}>
      <Static>
        <Bit at={[0, 0.55, -0.12]} size={[l + 0.1, 1.1, 0.42]} c={blocks(0.8, 0.3)} />
        <Bit at={[0, 1.14, -0.14]} size={[l + 0.24, 0.14, 1]} c="#c99a5e" />
        {/* (And on top, to be seen from the tee.) */}
        <mesh position={[0, 1.22, -0.14]} rotation={[-Math.PI / 2, 0, -0.3]} material={toonMap(signTexture(2, true))}>
          <planeGeometry args={[0.9, 0.9]} />
        </mesh>
        {[-0.95, 0, 0.95].map((x) => (
          <mesh key={x} position={[x, 0.56, 0.1]} material={toonMap(signTexture(2, true))}>
            <planeGeometry args={[0.8, 0.8]} />
          </mesh>
        ))}
      </Static>
    </group>
  );
}

export function Tiles({ piece }: { piece: TilesPiece }) {
  const sets = useMemo(() => {
    const box = new THREE.BoxGeometry(piece.size - 0.05, 0.4, piece.size - 0.05);
    const side = toon("#a97b48");
    return [0, 1, 2, 3, 4, 5, 6].map((k) => {
      const mine = piece.marks.flatMap((m, i) => (m === k ? [i] : []));
      const top = k === 3 ? blocks(0.8, 1.6) : toonMap(signTexture(k));
      const mesh = new THREE.InstancedMesh(box, [side, side, top, side, side, side], mine.length);
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return { mesh, mine };
    });
  }, [piece]);
  useEffect(() => () => void (sets[0].mesh.geometry.dispose(), sets.forEach((s) => s.mesh.dispose())), [sets]);
  const gone = useRef(new Map<number, number>());
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const now = gameRefs.physTime;
    for (const i of islandLive.fallen) if (!gone.current.has(i)) gone.current.set(i, now);
    for (const i of gone.current.keys()) if (!islandLive.fallen.includes(i)) gone.current.delete(i);
    for (const { mesh, mine } of sets) {
      mine.forEach((i, n) => {
        const t = now - (gone.current.get(i) ?? now);
        o.position.set(piece.at[0] + ((i % piece.n) + 0.5) * piece.size, -0.202 - Math.min(9, t * t * 9), piece.at[1] + (Math.floor(i / piece.n) + 0.5) * piece.size);
        o.rotation.set(Math.min(1, t) * 0.8, 0, Math.min(1, t) * 0.5);
        o.updateMatrix();
        mesh.setMatrixAt(n, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  const puff = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = sinceIsland("tiled", gameRefs.physTime) - FALL.drop - FALL.under;
    if (puff.current) puff.current.position.z = t > -0.5 && t < 0.25 ? Math.sin((t + 0.5) * 30) * 0.03 : 0;
  });
  const [dx, dz] = piece.door;
  return (
    <>
      {sets.map(({ mesh }, k) => (
        <primitive key={k} object={mesh} />
      ))}
      {/* What's under them. */}
      <mesh position={[piece.at[0] + (piece.n * piece.size) / 2, -0.055, piece.at[1] + (piece.marks.length / piece.n) * piece.size * 0.5]} rotation={[-Math.PI / 2, 0, 0]} userData={scenery}>
        <planeGeometry args={[piece.n * piece.size, (piece.marks.length / piece.n) * piece.size]} />
        <meshBasicMaterial color="#2b1c1a" />
      </mesh>
      <group position={piece.mural} rotation={[0, 0.95, 0]} userData={fades}>
        <Static>
          <Bit at={[0, 1.1, -0.2]} size={[2.1, 2.5, 0.36]} c={blocks(0.7, 0.7)} />
          <Bit at={[0, 2.42, -0.2]} size={[2.4, 0.24, 0.5]} c="#c99a5e" />
        </Static>
        <Sign at={[0, 1.35, 0]} size={1.7} />
      </group>
      <LeaningStone lean={piece.lean} />
      <group position={piece.face} rotation={[0, Math.PI, 0]} userData={fades}>
        <group ref={puff}>
          <Static>
            <StoneFace s={0.75} />
          </Static>
        </group>
      </group>
      {/* The altar door, with the same sign over it. */}
      <group position={[dx, 0, dz - 0.3]} userData={fades}>
        <Static>
          {[-1, 1].map((k) => (
            <group key={k}>
              <Bit at={[k * 1.62, 1.3, 0]} size={[0.62, 2.6, 0.7]} c={blocks(0.3, 0.9)} />
              <Bit at={[k * 1.62, 0.12, 0.05]} size={[0.8, 0.24, 0.86]} c="#c99a5e" />
            </group>
          ))}
          <Bit at={[0, 2.85, 0]} size={[4.3, 0.55, 0.9]} c={blocks(1.4, 0.3)} />
          <Bit at={[0, 4.2, -0.05]} size={[2.1, 2.2, 0.4]} c="#c99a5e" />
        </Static>
        <Sign at={[0, 4.2, 0.17]} size={1.9} />
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the boulder

export function Boulder({ piece }: { piece: BoulderPiece }) {
  const ball = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  const [, z1, , z2] = piece.hall;
  const y = piece.plate[1];
  const mid = (z1 + z2) / 2;
  const w = z2 - z1;
  useFrame(() => {
    const t = sinceKnock("plated", gameRefs.physTime);
    const live = t < 6;
    // (It only opens for a first putt.)
    const opens = live && islandLive.doorTurn === islandLive.turn;
    if (plate.current) plate.current.position.y = live ? -0.05 : 0;
    if (door.current) {
      // Up with a bang, and grinding down: too low for a ball by the time it's shut on one.
      const k = !opens ? 1 : t < 0.2 ? 1 - t / 0.2 : clamp((t - 0.2) / (piece.shut - 0.05)) ** 1.6;
      door.current.position.y = y + 2.35 * (1 - k);
    }
    if (ball.current) {
      const x = live ? boulderAt(piece, t) : piece.from;
      const back = live && t > 4.5 ? clamp((t - 4.5) / 1.5) : 0;
      ball.current.position.set(x + (piece.from - x) * back, y + piece.radius * 1.5 + (live && t > ROLLING.wait && t < 2.6 ? Math.abs(Math.sin(t * 14)) * 0.05 : 0), mid);
      ball.current.rotation.z = (piece.from - ball.current.position.x) / -(piece.radius * 1.5) * -1;
    }
  });
  return (
    <>
      <group ref={plate} position={[piece.plate[0], y, piece.plate[2]]} userData={scenery}>
        <Static>
          <Bit at={[0, 0.012, 0]} size={[1.1, 0.05, piece.across - 0.1]} c="#c98a4a" />
          {[-0.42, 0.42].map((z) => (
            <Bit key={z} at={[0, 0.03, z]} size={[0.6, 0.03, 0.6]} rot={[0, Math.PI / 4, 0]} c="#3f9d86" />
          ))}
        </Static>
      </group>
      <group ref={door} position={[piece.door, y + 2.35, mid]} userData={fades}>
        <Static>
          <Bit at={[0, 1.05, 0]} size={[0.42, 2.1, w - 0.1]} c={blocks(1, 0.6)} />
          <Bit at={[0.23, 1.05, 0]} size={[0.05, 0.9, 0.9]} rot={[Math.PI / 4, 0, 0]} c="#3f9d86" />
          <Bit at={[0.26, 1.05, 0]} size={[0.05, 0.5, 0.5]} rot={[Math.PI / 4, 0, 0]} c="#ffc62e" />
        </Static>
      </group>
      <group ref={ball} userData={scenery}>
        <Static>
          <mesh material={stone("#e8d2b4")} castShadow>
            <icosahedronGeometry args={[piece.radius * 1.5, 2]} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Blob key={i} at={[Math.cos(i * 1.05) * 0.98, Math.sin(i * 1.05) * 0.98, ((i % 3) - 1) * 0.42]} r={0.2} c="#9c7a56" scale={[1, 1, 0.8]} />
          ))}
        </Static>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the sluice

export function Sluice({ piece }: { piece: SluicePiece }) {
  const wheel = useRef<THREE.Group>(null);
  const gate = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  const { geom, mat } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(piece.channel.map(([x, y, z]) => new THREE.Vector3(x, y + 0.13, z)), false, "centripetal");
    const v: number[] = [];
    const uv: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= 60; i++) {
      // (From the top gate, down both ways: it's the river, wherever it's let out.)
      const p = curve.getPointAt(i / 60);
      const t = curve.getTangentAt(i / 60);
      const l = Math.hypot(t.x, t.z) || 1;
      for (const o of [-1, 1]) {
        v.push(p.x + (t.z / l) * o * (piece.width / 2 - 0.04), p.y, p.z - (t.x / l) * o * (piece.width / 2 - 0.04));
        uv.push(o * 0.5, i / 8);
      }
      if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    return { geom: g, mat: new THREE.MeshBasicMaterial({ map: repeated(waterTexture(), 1, 1), color: "#8fe6f2", transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }) };
  }, [piece]);
  useEffect(() => () => void (geom.dispose(), mat.dispose()), [geom, mat]);
  useFrame((_, dt) => {
    const t = sinceKnock("sluiced", gameRefs.physTime);
    if (wheel.current) wheel.current.rotation.z = t < 8 ? 14 * (1 - Math.exp(-t * 0.7)) : 14;
    if (gate.current) gate.current.position.y = t < FLOOD.run ? clamp(t / 0.25) * 0.9 : 0.9 * (1 - clamp(t - FLOOD.run));
    if (water.current) {
      water.current.visible = t < FLOOD.run + 1.2;
      const n = 60 * 6;
      const head = clamp(t / 0.7);
      const tail = clamp((t - FLOOD.run) / 1.2);
      geom.setDrawRange(Math.floor((tail * n) / 6) * 6, Math.floor(((head - tail) * n) / 6) * 6);
    }
    mat.map!.offset.y -= dt * 1.4;
  });
  const { from, to } = piece.paddle;
  const mid: Vec3 = [(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2];
  const turn = -Math.atan2(to[1] - from[1], to[0] - from[0]);
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [gx, , gz] = piece.channel[0];
  return (
    <>
      <mesh ref={water} geometry={geom} material={mat} visible={false} userData={scenery} />
      <group position={mid} rotation={[0, turn, 0]} userData={fades}>
        <Static>
          {/* The paddle that's in reach, painted so you can't miss it. */}
          <Bit at={[0, 0.42, 0]} size={[l, 0.84, 0.14]} c="#ff5a3c" />
          <Bit at={[0, 0.42, 0.08]} size={[l * 0.55, 0.36, 0.03]} c="#ffd34d" />
        </Static>
        <group position={[0, 1.95, -0.5]}>
          <group ref={wheel}>
            <Static>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <group key={i} rotation={[0, 0, (i * Math.PI) / 4 + 0.39]}>
                  <Bit at={[0, 1, 0]} size={[0.12, 1.7, 0.1]} c="#8a5a34" />
                  <Bit at={[0, 1.72, 0]} size={[0.9, 0.1, 0.62]} c={toonMap(plankTexture(), "#ffd9a0")} />
                </group>
              ))}
              <mesh material={toon("#a8713e")} castShadow>
                <torusGeometry args={[1.5, 0.08, 6, 24]} />
              </mesh>
              <Tube at={[0, 0, 0]} r={0.24} h={0.8} rot={[Math.PI / 2, 0, 0]} c="#6b4a35" />
            </Static>
          </group>
          <Static>
            <Bit at={[0, -0.95, -0.55]} size={[0.4, 2.2, 0.3]} c={blocks(0.2, 0.7)} />
          </Static>
        </group>
      </group>
      {/* The little gate at the mouth of the channel. */}
      <group position={[gx - 0.75, 0, gz - 0.2]} rotation={[0, 0.35, 0]} userData={scenery}>
        <Static>
          {[-0.9, 0.9].map((z) => (
            <Bit key={z} at={[0, 0.65, z]} size={[0.24, 1.5, 0.24]} c="#c9a46c" />
          ))}
          <Bit at={[0, 1.45, 0]} size={[0.28, 0.2, 2.1]} c="#c9a46c" />
        </Static>
        <group ref={gate} position={[0, 0, 0]}>
          <Bit at={[0, 0.98, 0]} size={[0.08, 0.72, 1.56]} c={toonMap(plankTexture(), "#ffb27a")} />
        </group>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ round about

/** The temple, stepped, with its gold sun. */
export function Court() {
  return (
    <>
      <group userData={fades}>
        <Static>
          {([[27, 3.4, 9, 0], [20, 3.2, 6.6, 3.4], [13, 3, 4.4, 6.6]] as const).map(([w, h, d, y], i) => (
            <group key={i}>
              <Bit at={[15, y + h / 2, -5.2]} size={[w, h, d]} c={blocks(w / 5, h / 3.4)} />
              <Bit at={[15, y + h - 0.12, -5.2]} size={[w + 0.5, 0.3, d + 0.5]} c="#c99a5e" />
            </group>
          ))}
          {/* Steps up the front. */}
          {Array.from({ length: 12 }, (_, i) => (
            <Bit key={i} at={[15, i * 0.55 + 0.2, -0.2 - i * 0.3]} size={[3.4, 0.56, 0.5]} c={i % 2 ? "#e3c48e" : "#d6b27a"} />
          ))}
          {[-1, 1].map((k) => (
            <group key={k} position={[15 + k * 9, 0, -0.35]}>
              <StoneFace s={1.25} />
            </group>
          ))}
          <Tube at={[15, 11.4, -4.2]} r={1.7} h={0.4} rot={[Math.PI / 2, 0, 0]} c="#ffc62e" n={28} />
          {Array.from({ length: 12 }, (_, i) => (
            <Bit key={i} at={[15 + Math.cos(i * 0.5236) * 2.2, 11.4 + Math.sin(i * 0.5236) * 2.2, -4.2]} size={[0.34, 0.9, 0.24]} rot={[0, 0, i * 0.5236 - Math.PI / 2]} c="#f08a1c" />
          ))}
        </Static>
      </group>
      <group userData={fades}>
        <Static>
          <Palm at={[-3.5, 0, 14]} h={7} turn={2.6} />
          <Palm at={[27, 0, 24]} h={6.4} turn={0.4} />
          {[[-0.6, 11], [-0.4, 20], [23.4, 17], [23, 27.6]].map(([x, z], i) => (
            <group key={i} position={[x, 0, z]}>
              <Tube at={[0, 0.9 + (i % 2) * 0.6, 0]} r={0.42} r2={0.5} h={2 + (i % 2) * 1.2} c={blocks(1, 0.6)} n={10} />
              <Bit at={[0, 0, 0]} size={[1.3, 0.4, 1.3]} c="#c99a5e" />
              <Fern at={[0.7, 0, 0.5]} s={0.5} turn={i} />
            </group>
          ))}
          <Tube at={[25.6, 0.2, 20.6]} r={0.42} h={2.6} rot={[Math.PI / 2, 0, 0.6]} c={blocks(1, 0.6)} n={10} />
        </Static>
      </group>
      {[[8.7, 1], [21, 1], [33.2, 7]].map(([x, z]) => (
        <Torch key={x} at={[x, 0, z]} />
      ))}
    </>
  );
}

/** Inside: dark flags, pillars, statues along the wall and a fire here and there. No roof, or you'd see nothing. */
export function Halls() {
  const pillar = (x: number, z: number, h = 4.6) => (
    <group key={`${x}:${z}`} position={[x, 0, z]}>
      <Tube at={[0, h / 2, 0]} r={0.46} r2={0.54} h={h} c={blocks(1.4, 1.4)} n={12} />
      <Bit at={[0, h, 0]} size={[1.5, 0.36, 1.5]} c="#c99a5e" />
      <Bit at={[0, 0.3, 0]} size={[1.4, 0.6, 1.4]} c="#a87c48" />
    </group>
  );
  return (
    <>
      <group userData={scenery}>
        <Static>
          <Bit at={[17, -0.06, 14.5]} size={[42, 0.06, 36]} c={blocks(9, 8, "#8f7d86")} />
          {/* Where the boulder waits. */}
          <Bit at={[33.4, 0.26, 20]} size={[4, 0.5, 4]} c="#8a6a4a" />
        </Static>
      </group>
      <group userData={fades}>
        <Static>
          {/* The far walls, with painted panels. */}
          <Bit at={[17, 2.6, -3.2]} size={[41.9, 5.36, 0.8]} c={blocks(10, 1.4, "#c9b2b4")} />
          <Bit at={[-3.6, 2.6, 6]} size={[0.8, 5.3, 18]} c={blocks(4.5, 1.4, "#b9a2a8")} />
          <Bit at={[37.4, 2.6, 9]} size={[0.8, 5.3, 24]} c={blocks(6, 1.4, "#b9a2a8")} />
          {[3, 10, 17, 24, 31].map((x, i) => (
            <mesh key={x} position={[x, 2.9, -2.78]} material={toonMap(signTexture(i % 3, true))}>
              <planeGeometry args={[2.6, 2.6]} />
            </mesh>
          ))}
          {[[12, 8.4], [21.4, 15], [33, 12], [-1.4, 10], [32.6, 26.6], [13.4, 14.6]].map(([x, z]) => pillar(x, z))}
          {/* Arch the boulder comes out of. */}
          {[-1, 1].map((k) => (
            <Bit key={k} at={[31.4, 1.6, 20 + k * 2.6]} size={[1, 3.3, 0.9]} c={blocks(0.3, 1)} />
          ))}
          <Bit at={[31.4, 3.5, 20]} size={[1.2, 0.7, 6.4]} c="#c99a5e" />
          {/* And the door frame. */}
          {[-1, 1].map((k) => (
            <Bit key={k} at={[8.7, 2, 20 + k * 2.62]} size={[0.7, 4.8, 0.6]} c={blocks(0.2, 1.4)} />
          ))}
        </Static>
      </group>
      <group position={[8.2, 0, 1.2]} userData={fades}>
        <Static>
          <StoneFace />
        </Static>
      </group>
      <group position={[29.4, 0, 6]} rotation={[0, -Math.PI / 2, 0]} userData={fades}>
        <Static>
          <StoneFace />
        </Static>
      </group>
      {/* What's outside the window, if you're too quick. */}
      {[[9.6, 23.6], [22.6, 16.4], [14.8, 9.2], [23.8, 1], [1.6, 13.4], [25, 23.6]].map(([x, z]) => (
        <Torch key={`${x}:${z}`} at={[x, 0, z]} h={2} flame="#ffb03a" />
      ))}
    </>
  );
}

/** The falls, the cliff they come over and the pool under them. */
export function Falls() {
  const { fall, pool, mist } = useMemo(
    () => ({
      fall: new THREE.MeshBasicMaterial({ map: repeated(waterTexture(), 1.4, 2.4), color: "#c4f3fa", transparent: true, opacity: 0.9, depthWrite: false }),
      pool: new THREE.MeshBasicMaterial({ map: repeated(waterTexture(), 1.4, 2.4), color: "#59cfd8", transparent: true, opacity: 0.6, depthWrite: false }),
      mist: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false }),
    }),
    [],
  );
  useEffect(() => () => void (fall.dispose(), pool.dispose(), mist.dispose()), [fall, pool, mist]);
  const puffs = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    fall.map!.offset.y += dt * 1.1;
    pool.map!.offset.y += dt * 0.35;
    puffs.current?.children.forEach((c, i) => {
      const u = (clock.elapsedTime * 0.35 + i / 7) % 1;
      c.position.set(-3 + (i % 4) * 2, 0.2 + u * 1.6, 0.4 + (i % 3) * 0.4);
      c.scale.setScalar(0.35 + u * 0.7);
      c.visible = u < 0.92;
    });
  });
  const grey = "#a99a86";
  return (
    <>
      <group userData={fades}>
        <Static>
          {/* The cliff, heaped up either side of the water. */}
          {([[8.6, 5.4, 3.6, 6], [13.6, 5.8, 3.4, 8], [27.4, 5.6, 3.8, 9], [32.4, 7.6, 3.6, 7], [3.4, 6.6, 3, 4.6], [20, 2.6, 5, 12], [36.6, 11.8, 2.8, 4.4]] as const).map(([x, z, r, h], i) => (
            <group key={i}>
              <Tube at={[x, h / 2 - 0.2, z - 1]} r={r * 0.72} r2={r} h={h} c={stone(i % 2 ? "#e2d2ba" : "#cfbfa8")} n={9} />
              <Blob at={[x, h - 0.4, z - 1]} r={r * 0.75} c={leaves(i % 2 ? "#7cc96c" : "#5bb765")} scale={[1.1, 0.34, 1.1]} />
              <Fern at={[x + r * 0.5, h - 0.3, z + r * 0.2]} s={1.1} turn={i} />
            </group>
          ))}
          {[[17.2, 8.2, 0.8], [23.6, 8.6, 0.9], [24.8, 11, 0.7], [6.4, 26.8, 0.4], [14.2, 14, 0.4], [6.4, 14, 0.45]].map(([x, z, r], i) => (
            <Rock key={i} at={[x, r * 0.3, z]} r={r} c={i % 2 ? grey : "#93877a"} turn={i} />
          ))}
          {[[27.4, 14.4], [28.4, 29.8], [10.6, 31.8], [1, 21], [1.2, 9.6], [20.4, 26.4]].map(([x, z], i) => (
            <Fern key={i} at={[x, 0, z]} s={1} turn={i * 2} />
          ))}
          {/* What holds the channel up. */}
          {[[24.6, 18.4, 1.1], [24.6, 16.6, 1], [25, 21.6, 0.9]].map(([x, z, h], i) => (
            <Bit key={i} at={[x, h / 2 - 0.1, z]} size={[1.7, h, 0.5]} c={blocks(0.4, 0.3)} />
          ))}
        </Static>
      </group>
      <group position={[20.3, 0, 7.2]} userData={fades}>
        <mesh position={[0, 5.6, 0]} material={fall}>
          <planeGeometry args={[5.4, 11.6]} />
        </mesh>
        <mesh position={[0, 11.5, -1.4]} rotation={[-Math.PI / 2, 0, 0]} material={fall}>
          <planeGeometry args={[5.4, 3]} />
        </mesh>
        <mesh position={[0, 0.01, 0.8]} rotation={[-Math.PI / 2, 0, 0]} material={pool}>
          <planeGeometry args={[6.4, 2.2]} />
        </mesh>
        <group ref={puffs}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} material={mist}>
              <sphereGeometry args={[1, 9, 7]} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh position={[10.3, 0.035, 20.2]} rotation={[-Math.PI / 2, 0, 0]} material={pool} userData={scenery}>
        <planeGeometry args={[6.8, 11.8]} />
      </mesh>
    </>
  );
}
