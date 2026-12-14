"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame, type FxEvent } from "./store";
import { gameRefs } from "./refs";
import { toon } from "./materials";
import { BOMB_RANGE, LIGHTNING_RANGE } from "./powerups";

// ---------------------------------------------------------------- crates

function crateTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#f2c230";
  ctx.fillRect(0, 54, 128, 20);
  ctx.fillRect(54, 0, 20, 128);
  ctx.strokeStyle = "#7a1d1d";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.font = "bold 76px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#2b1a0e";
  ctx.strokeText("?", 64, 68);
  ctx.fillStyle = "#fff8ec";
  ctx.fillText("?", 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Spinning "?" crates sitting on the course. Rolling over one gives you a power-up. */
export function Crates() {
  const crates = useGame((s) => s.crates);
  const mat = useMemo(() => new THREE.MeshToonMaterial({ map: crateTexture() }), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.y = clock.elapsedTime * 1.6 + i;
      g.position.y = crates[i].at[1] + 0.34 + Math.sin(clock.elapsedTime * 2.5 + i) * 0.06;
    });
  });
  return (
    <>
      {crates.map((c, i) =>
        c.available ? (
          <group key={i} position={[c.at[0], c.at[1], c.at[2]]}>
            <group ref={(el) => void (refs.current[i] = el)} position={[0, 0.34, 0]}>
              <mesh material={mat} castShadow rotation={[0.25, 0, 0.25]}>
                <boxGeometry args={[0.32, 0.32, 0.32]} />
              </mesh>
            </group>
            {/* glowing pad underneath */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
              <ringGeometry args={[0.24, 0.32, 24]} />
              <meshBasicMaterial color="#ffd23a" transparent opacity={0.7} />
            </mesh>
          </group>
        ) : null,
      )}
    </>
  );
}

// ---------------------------------------------------------------- effects

function ballPos(p: number) {
  const b = gameRefs.balls.get(p)?.body;
  if (!b || !b.isEnabled()) return null;
  const t = b.translation();
  return new THREE.Vector3(t.x, t.y, t.z);
}

/** Jagged bolt between two points, as a thin glowing tube. */
function boltGeometry(a: THREE.Vector3, b: THREE.Vector3, jag = 0.35) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const n = 9;
  let prev = a.clone();
  for (let i = 1; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    if (i < n) p.add(new THREE.Vector3((Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag, (Math.random() - 0.5) * jag));
    path.add(new THREE.LineCurve3(prev, p));
    prev = p;
  }
  return new THREE.TubeGeometry(path, n * 2, 0.035, 5, false);
}

function Lightning({ fx, onDone }: { fx: FxEvent; onDone: () => void }) {
  const t = useRef(0);
  const group = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fffbd0", transparent: true }), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffd23a", transparent: true, opacity: 0.35, depthWrite: false }), []);
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffe066", transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  const parts = useMemo(() => {
    const me = ballPos(fx.from);
    if (!me) return null;
    const sky = me.clone().add(new THREE.Vector3(0.6, 9, -0.4));
    const bolts = [boltGeometry(sky, me, 0.9)];
    for (const p of fx.targets) {
      const q = ballPos(p);
      if (q) bolts.push(boltGeometry(me.clone().add(new THREE.Vector3(0, 0.1, 0)), q, 0.4));
    }
    return { me, bolts };
  }, [fx]);
  useFrame((_, dt) => {
    t.current += dt;
    const k = t.current;
    mat.opacity = k < 0.5 ? (Math.sin(k * 60) > -0.3 ? 1 : 0.2) : Math.max(0, 1 - (k - 0.5) * 3);
    glow.opacity = mat.opacity * 0.35;
    ringMat.opacity = Math.max(0, 0.6 - k);
    if (group.current) {
      const ring = group.current.getObjectByName("ring");
      if (ring) ring.scale.setScalar(0.2 + Math.min(1, k * 3));
    }
    if (k > 0.9) onDone();
  });
  if (!parts) return null;
  return (
    <group ref={group}>
      {parts.bolts.map((g, i) => (
        <group key={i}>
          <mesh geometry={g} material={mat} />
          <mesh geometry={g} material={glow} scale={[1, 1, 1]} />
        </group>
      ))}
      <mesh name="ring" position={[parts.me.x, parts.me.y - 0.08, parts.me.z]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
        <ringGeometry args={[LIGHTNING_RANGE - 0.15, LIGHTNING_RANGE, 48]} />
      </mesh>
      <pointLight position={[parts.me.x, parts.me.y + 1, parts.me.z]} color="#fff3a0" intensity={30} distance={10} />
    </group>
  );
}

/** Explosion on the player's ball (the blast itself is applied in the store). */
function Bomb({ fx, onDone }: { fx: FxEvent; onDone: () => void }) {
  const t = useRef(0);
  const boom = useRef<THREE.Mesh>(null);
  const smoke = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const boomMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff8a1f", transparent: true, depthWrite: false }), []);
  const coreMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff1a8", transparent: true, depthWrite: false }), []);
  const smokeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5a4a3a", transparent: true, depthWrite: false }), []);
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ff8a1f", transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  const at = useMemo(() => new THREE.Vector3(...(fx.at ?? [0, -50, 0])), [fx.at]);

  useFrame((_, dt) => {
    t.current += dt;
    const e = t.current;
    if (boom.current) {
      boom.current.visible = e < 0.45;
      boom.current.scale.setScalar(0.3 + e * 5);
      boomMat.opacity = Math.max(0, 1 - e * 2.3);
      coreMat.opacity = Math.max(0, 1 - e * 4);
    }
    if (smoke.current) {
      smoke.current.visible = e < 1.4;
      smoke.current.scale.setScalar(0.6 + e * 2);
      smoke.current.position.y = at.y + 0.3 + e * 0.9;
      smokeMat.opacity = Math.max(0, 0.6 - e * 0.45);
    }
    if (ring.current) {
      ring.current.scale.setScalar(0.2 + Math.min(1, e * 4));
      ringMat.opacity = Math.max(0, 0.8 - e * 1.3);
    }
    if (e > 1.5) onDone();
  });

  return (
    <group>
      <mesh ref={boom} position={at} material={boomMat}>
        <icosahedronGeometry args={[0.5, 1]} />
        <mesh material={coreMat} scale={0.6}>
          <icosahedronGeometry args={[0.5, 1]} />
        </mesh>
      </mesh>
      <mesh ref={smoke} position={at} material={smokeMat}>
        <icosahedronGeometry args={[0.5, 1]} />
      </mesh>
      <mesh ref={ring} position={[at.x, at.y - 0.07, at.z]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
        <ringGeometry args={[BOMB_RANGE - 0.12, BOMB_RANGE, 40]} />
      </mesh>
      <pointLight position={[at.x, at.y + 0.6, at.z]} color="#ff9a3a" intensity={25} distance={8} />
    </group>
  );
}

/** Quick expanding ring (pickups, swaps, rewinds, blocked attacks). */
function Ring({ at, colour, onDone }: { at: THREE.Vector3; colour: string; onDone: () => void }) {
  const t = useRef(0);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: colour, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    [colour],
  );
  useFrame((_, dt) => {
    t.current += dt;
    if (mesh.current) mesh.current.scale.setScalar(0.3 + t.current * 2.5);
    mat.opacity = Math.max(0, 1 - t.current * 1.6);
    if (t.current > 0.7) onDone();
  });
  return (
    <mesh ref={mesh} position={[at.x, at.y + 0.05, at.z]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <ringGeometry args={[0.35, 0.45, 32]} />
    </mesh>
  );
}

export function PowerFx() {
  const fx = useGame((s) => s.fx);
  const [active, setActive] = useState<FxEvent[]>([]);
  const seen = useRef(-1);
  useEffect(() => {
    if (fx && fx.id !== seen.current) {
      seen.current = fx.id;
      setActive((a) => [...a, fx]);
    }
  }, [fx]);
  const done = (id: number) => setActive((a) => a.filter((f) => f.id !== id));

  return (
    <>
      {active.map((f) => {
        if (f.kind === "lightning") return <Lightning key={f.id} fx={f} onDone={() => done(f.id)} />;
        if (f.kind === "bomb") return <Bomb key={f.id} fx={f} onDone={() => done(f.id)} />;
        const spots: THREE.Vector3[] = [];
        if (f.kind === "pickup" && f.at) spots.push(new THREE.Vector3(...f.at));
        else for (const p of [f.from, ...f.targets]) {
          const q = ballPos(p);
          if (q) spots.push(q);
        }
        const colour =
          f.kind === "blocked" ? "#7fd3ff" : f.kind === "pickup" ? "#ffd23a" : f.kind === "freeze" ? "#9fe4ff" : f.kind === "fog" ? "#c9cfd6" : "#ffffff";
        return spots.map((at, i) => <Ring key={`${f.id}-${i}`} at={at} colour={colour} onDone={() => i === 0 && done(f.id)} />);
      })}
    </>
  );
}
