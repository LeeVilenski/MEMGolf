"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame, type FxEvent } from "./store";
import { gameRefs } from "./refs";
import { toon } from "./materials";
import { BOMB_RANGE, LIGHTNING_RANGE, POWER_UPS, crateKind, type PowerUpId } from "./powerups";
import { MAX_PATCHES, TRAIL_FADE, TRAIL_RADIUS, trails } from "./powerFx";

// ---------------------------------------------------------------- crates

const crateTex = new Map<string, THREE.CanvasTexture>();
/** A wooden crate stencilled with what's inside. */
function crateTexture(kind: PowerUpId) {
  const hit = crateTex.get(kind);
  if (hit) return hit;
  const t = drawCrate(POWER_UPS[kind].icon);
  crateTex.set(kind, t);
  return t;
}

function drawCrate(icon: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  // Planks
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ["#b0773c", "#a56c34", "#b97f42", "#a8703a"][i];
    ctx.fillRect(0, i * 32, 128, 32);
    ctx.fillStyle = "rgba(60,30,10,0.25)";
    for (let k = 0; k < 5; k++) ctx.fillRect(Math.random() * 128, i * 32 + 4 + Math.random() * 24, 20 + Math.random() * 30, 1.5);
    ctx.fillStyle = "rgba(40,20,5,0.6)";
    ctx.fillRect(0, i * 32 + 30, 128, 2);
  }
  // Frame + nails
  ctx.strokeStyle = "#5c3515";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = "#2b2b2b";
  for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) {
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Painted badge with the power-up
  ctx.fillStyle = "#f4e2b8";
  ctx.beginPath();
  ctx.arc(64, 64, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.font = "50px system-ui, 'Noto Color Emoji', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Spinning "?" crates sitting on the course. Rolling over one gives you a power-up. */
export function Crates() {
  const crates = useGame((s) => s.crates);
  const solo = useGame((s) => s.players.length === 1);
  const mats = useMemo(() => new Map<PowerUpId, THREE.Material>(), []);
  const matFor = (k: PowerUpId) => {
    let m = mats.get(k);
    if (!m) mats.set(k, (m = new THREE.MeshToonMaterial({ map: crateTexture(k) })));
    return m;
  };
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.y = clock.elapsedTime * 1.6 + i;
      // Local to the crate's spot (which already sits at floor height).
      g.position.y = 0.34 + Math.sin(clock.elapsedTime * 2.5 + i) * 0.06;
    });
  });
  return (
    <>
      {crates.map((c, i) =>
        c.available ? (
          <group key={i} position={[c.at[0], c.at[1], c.at[2]]}>
            <group ref={(el) => void (refs.current[i] = el)} position={[0, 0.34, 0]}>
              <mesh material={matFor(crateKind(c.kind, solo, c.keep))} castShadow rotation={[0.25, 0, 0.25]}>
                <boxGeometry args={[0.32, 0.32, 0.32]} />
              </mesh>
            </group>
            {/* glowing pad underneath */}
            <mesh rotation={[-Math.PI / 2 + (c.tilt ?? 0), 0, 0]} position={[0, c.tilt ? 0.02 : 0.006, 0]}>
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

/**
 * Lightning charge and armed bombs ride along with the current ball: a crackling
 * ring shows the zap range (and zaps anyone inside), a ticking ring the blast.
 */
function Auras() {
  const current = useGame((s) => s.current);
  const charged = useGame((s) => s.effects[s.current]?.charged ?? false);
  const bomb = useGame((s) => s.effects[s.current]?.bomb ?? false);
  const zap = useRef<THREE.Group>(null);
  const blast = useRef<THREE.Mesh>(null);
  const zapMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffe066", transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  const blastMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ff5a2a", transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  useFrame(({ clock }) => {
    const p = ballPos(current);
    const t = clock.elapsedTime;
    if (zap.current) {
      zap.current.visible = charged && !!p;
      if (p) zap.current.position.set(p.x, p.y - 0.06, p.z);
      zap.current.rotation.y = t * 2;
      zapMat.opacity = 0.35 + (Math.sin(t * 40) > 0.6 ? 0.4 : 0);
    }
    if (blast.current) {
      blast.current.visible = bomb && !!p;
      if (p) blast.current.position.set(p.x, p.y - 0.06, p.z);
      blastMat.opacity = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 9));
    }
    if (charged) useGame.getState().zapNearby();
  });
  return (
    <>
      <group ref={zap} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={zapMat}>
          <ringGeometry args={[LIGHTNING_RANGE - 0.08, LIGHTNING_RANGE, 64]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={zapMat}>
          <ringGeometry args={[0.16, 0.22, 24]} />
        </mesh>
      </group>
      <mesh ref={blast} rotation={[-Math.PI / 2, 0, 0]} material={blastMat} visible={false}>
        <ringGeometry args={[BOMB_RANGE - 0.1, BOMB_RANGE, 48]} />
      </mesh>
    </>
  );
}

const MAX_DRAWN = MAX_PATCHES;

/**
 * Fire and glue trails left on the ground: flickering flames over a scorched
 * patch, or glossy amber puddles. Both shrink away as they run out.
 */
function Trails() {
  const flames = useRef<THREE.InstancedMesh>(null);
  const cores = useRef<THREE.InstancedMesh>(null);
  const scorch = useRef<THREE.InstancedMesh>(null);
  const glue = useRef<THREE.InstancedMesh>(null);
  const flameGeo = useMemo(() => new THREE.ConeGeometry(0.075, 0.3, 6, 1, true).translate(0, 0.15, 0), []);
  const coreGeo = useMemo(() => new THREE.ConeGeometry(0.04, 0.17, 5, 1, true).translate(0, 0.085, 0), []);
  const discGeo = useMemo(() => new THREE.CircleGeometry(TRAIL_RADIUS.fire, 14).rotateX(-Math.PI / 2), []);
  /** A squashed dome: a glossy blob of glue. */
  const blobGeo = useMemo(() => new THREE.SphereGeometry(TRAIL_RADIUS.glue * 1.1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1), []);
  const flameMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ff6a1a", transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    [],
  );
  const coreMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    [],
  );
  const scorchMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#2a1306", transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    [],
  );
  const glueMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#d8dde2",
        emissiveIntensity: 0.25,
        roughness: 0.12,
        metalness: 0,
        transparent: true,
        opacity: 0.95,
      }),
    [],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const scl = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const now = gameRefs.physTime;
    const t = clock.elapsedTime;
    let nf = 0;
    let ng = 0;
    for (let i = 0; i < trails.length; i++) {
      const p = trails[i];
      const age = now - p.born;
      if (age < 0 || now > p.dies) continue;
      // Pop in, hold, then shrink away at the end.
      const life = Math.min(1, age / 0.12, (p.dies - now) / TRAIL_FADE);
      const seed = (p.x * 13.7 + p.z * 7.3) % 6.283;
      if (p.kind === "fire" && nf < MAX_DRAWN) {
        const flick = 0.75 + 0.35 * Math.sin(t * 22 + seed * 5) + 0.15 * Math.sin(t * 37 + seed * 11);
        e.set(Math.sin(t * 9 + seed) * 0.18, seed, Math.cos(t * 11 + seed) * 0.18);
        q.setFromEuler(e);
        pos.set(p.x, p.y + 0.004, p.z);
        scl.set(life, life * flick, life);
        m.compose(pos, q, scl);
        flames.current?.setMatrixAt(nf, m);
        scl.set(life, life * (0.8 + 0.4 * Math.sin(t * 29 + seed * 3)), life);
        m.compose(pos, q, scl);
        cores.current?.setMatrixAt(nf, m);
        e.set(0, seed, 0);
        q.setFromEuler(e);
        pos.set(p.x, p.y + 0.003, p.z);
        scl.setScalar(Math.max(0.01, life * 1.1));
        m.compose(pos, q, scl);
        scorch.current?.setMatrixAt(nf, m);
        nf++;
      } else if (p.kind === "glue" && ng < MAX_DRAWN) {
        e.set(0, seed, 0);
        q.setFromEuler(e);
        pos.set(p.x, p.y - 0.004, p.z);
        const wobble = 1 + 0.05 * Math.sin(t * 3 + seed * 4);
        scl.set(life * wobble * (0.9 + 0.2 * Math.abs(Math.sin(seed * 3))), 1, life * wobble);
        m.compose(pos, q, scl);
        glue.current?.setMatrixAt(ng, m);
        ng++;
      }
    }
    for (const [mesh, n] of [
      [flames.current, nf],
      [cores.current, nf],
      [scorch.current, nf],
      [glue.current, ng],
    ] as const) {
      if (!mesh) continue;
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh ref={scorch} args={[discGeo, scorchMat, MAX_DRAWN]} count={0} frustumCulled={false} renderOrder={1} />
      <instancedMesh ref={glue} args={[blobGeo, glueMat, MAX_DRAWN]} count={0} frustumCulled={false} renderOrder={1} />
      <instancedMesh ref={flames} args={[flameGeo, flameMat, MAX_DRAWN]} count={0} frustumCulled={false} renderOrder={2} />
      <instancedMesh ref={cores} args={[coreGeo, coreMat, MAX_DRAWN]} count={0} frustumCulled={false} renderOrder={3} />
    </>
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
      <Auras />
      <Trails />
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
