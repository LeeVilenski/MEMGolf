"use client";

// The grounds of Bogey Manor: everything round the holes that isn't a hole. The
// sky, the gates, the drive, the churchyard and the trees are all where plan.ts
// puts them, whichever hole you're on.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { toon, toonMap } from "../materials";
import { Static } from "../Static";
import { holeBox } from "../Course";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { FRONT_Z, GATE, GROUNDS, HOUSE_X } from "../holes/haunted/plan";
import { driveTexture, gateNameTexture, glowTexture, graveyardTexture, mistTexture, slateTexture, tiled } from "./textures";
import { Flame, Halo, LightPool, shining } from "./Glow";
import { IRON, IronGate, Railings } from "./IronGate";
import { Headstone } from "./Pieces";
import House from "./House";
import { dawn } from "./fx";
import { hauntLook, type HauntLook } from "./look";

const still = { noCam: true, noFade: true };

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ------------------------------------------------------------------ the sky

export function Sky({ look }: { look: HauntLook }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(look.top) },
          horizon: { value: new THREE.Color(look.horizon) },
          glow: { value: new THREE.Color(look.glow) },
          fogc: { value: new THREE.Color(look.fog) },
          flash: { value: 0 },
          way: { value: new THREE.Vector2(...(look.glowFrom ?? [0, -1])).normalize() },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 glow; uniform vec3 fogc; uniform float flash; uniform vec2 way; varying vec3 vPos;
          void main(){
            vec3 d = normalize(vPos);
            float h = clamp(d.y * 1.5, 0.0, 1.0);
            vec3 c = mix(horizon, top, pow(h, 0.62));
            // The last of the light, low in the north behind the house.
            float n = pow(clamp(dot(d.xz, way) * 0.5 + 0.5, 0.0, 1.0), 2.5);
            c = mix(c, glow, n * exp(-max(d.y, 0.0) * 6.5) * 0.9);
            c = mix(fogc, c, smoothstep(0.0, 0.1, d.y + 0.02));
            c += vec3(0.5, 0.52, 0.75) * flash * (0.35 + 0.65 * clamp(d.x * 0.6 - d.z * 0.7, 0.0, 1.0));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [look],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const stars = useMemo(() => {
    const r = rng(99);
    const v: number[] = [];
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2;
      const y = 0.12 + r() * 0.88;
      const k = Math.sqrt(1 - y * y);
      v.push(Math.cos(a) * k * 305, y * 305, Math.sin(a) * k * 305);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, []);
  const starMat = useMemo(() => new THREE.PointsMaterial({ color: "#e6e9ff", size: 1.7, sizeAttenuation: true, transparent: true, opacity: look.stars, fog: false, depthWrite: false }), [look]);
  const flashLight = useRef<THREE.DirectionalLight>(null);
  const turns = useMemo(() => look.dawn && (["top", "horizon", "glow", "fog"] as const).map((k) => ({ u: k === "fog" ? "fogc" : k, a: new THREE.Color(look[k]), b: new THREE.Color(look.dawn![k]) })), [look]);
  useFrame(({ clock }) => {
    if (turns) {
      for (const t of turns) mat.uniforms[t.u].value.lerpColors(t.a, t.b, dawn.k);
      starMat.opacity = look.stars * (1 - dawn.k);
    }
    if (!look.lightning) return;
    // Sheet lightning a long way off: a slow glow and a second, never a strobe.
    const t = clock.elapsedTime % look.lightning;
    const f = Math.max(0, Math.sin(Math.min(1, t / 0.45) * Math.PI)) * 0.5 + Math.max(0, Math.sin(Math.min(1, Math.max(0, t - 0.55) / 0.8) * Math.PI)) * 0.85;
    mat.uniforms.flash.value = f * 0.6;
    if (flashLight.current) flashLight.current.intensity = f * 1.1;
  });
  return (
    <group userData={still}>
      <mesh material={mat} renderOrder={-3}>
        <sphereGeometry args={[320, 32, 20]} />
      </mesh>
      <points geometry={stars} material={starMat} renderOrder={-2} />
      {look.lightning > 0 && <directionalLight ref={flashLight} position={[30, 40, -60]} color="#c5ccff" intensity={0} />}
      <Moon />
    </group>
  );
}

/** A big low moon, off the house's west shoulder. */
function Moon() {
  const at: Vec3 = [-118, 104, -245];
  const disc = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff6dc";
    x.beginPath();
    x.arc(64, 64, 62, 0, 7);
    x.fill();
    x.fillStyle = "rgba(196,186,190,0.55)";
    for (const [a, b, r] of [[42, 44, 15], [80, 38, 9], [74, 78, 19], [36, 86, 8], [98, 66, 7], [58, 26, 6]]) {
      x.beginPath();
      x.arc(a, b, r, 0, 7);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, toneMapped: false });
  }, []);
  const glow = useMemo(() => new THREE.SpriteMaterial({ map: glowTexture(), color: "#cfd6ff", opacity: 0.5, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  return (
    <>
      <sprite position={at} scale={[125, 125, 1]} material={glow} renderOrder={-2} />
      <sprite position={at} scale={[33, 33, 1]} material={disc} renderOrder={-1} />
    </>
  );
}

/** Long flat clouds that slide across the moon. */
export function Clouds({ look }: { look: HauntLook }) {
  const g = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: mistTexture(), color: look.cloud, opacity: 0.95, transparent: true, fog: false, depthWrite: false }), [look]);
  const at = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 16 }, () => {
      const a = r() * Math.PI * 2;
      const d = 200 + r() * 40;
      return { p: [Math.cos(a) * d, 46 + r() * 70, Math.sin(a) * d] as Vec3, s: [90 + r() * 90, 15 + r() * 18, 1] as Vec3 };
    });
  }, []);
  useFrame((_, dt) => void (g.current && (g.current.rotation.y += dt * 0.006)));
  return (
    <group ref={g} userData={still}>
      {at.map((c, i) => (
        <sprite key={i} position={c.p} scale={c.s} material={mat} renderOrder={-1} />
      ))}
    </group>
  );
}

/** Hills and black woods, all the way round. */
export function Woods() {
  const g = useMemo(() => {
    const r = rng(4);
    const v: number[] = [];
    const idx: number[] = [];
    const ring = (R: number, lo: number, hi: number, n: number) => {
      const base = v.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const spike = i % 2 ? hi * (0.6 + r() * 0.6) : lo * (0.7 + r() * 0.5);
        const y = i === n ? v[base * 3 + 4] : spike + Math.sin(a * 3) * 3;
        v.push(HOUSE_X + Math.cos(a) * R, -1, -14 + Math.sin(a) * R, HOUSE_X + Math.cos(a) * R, y, -14 + Math.sin(a) * R);
        if (i < n) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
      }
    };
    ring(92, 4, 10, 150);
    ring(118, 8, 15, 130);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#191a33", side: THREE.DoubleSide }), []);
  return <mesh geometry={g} material={mat} userData={still} />;
}

// ------------------------------------------------------------------ the grounds

/** A flat patch of the drive's gravel, just on top of the grass. */
export function Gravel({ outline }: { outline: Vec2[] }) {
  const g = useMemo(() => {
    const s = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    g.translate(0, GROUND_Y + 0.012, 0);
    return g;
  }, [outline]);
  return <mesh geometry={g} material={toonMap(tiled(driveTexture(false), 0.5, 0.5), "#9d93a6")} receiveShadow />;
}

export const DRIVE: Vec2[] = [
  [9.3, 9.6], [9.1, 0], [9.6, -9], [11.4, -16], [12.3, -19.7], [17.7, -19.7], [16.6, -15], [14.9, -9], [14.4, 0], [14.7, 9.6],
];
export const ROAD: Vec2[] = [
  [9.4, 22.4], [8.9, 28], [4, 34], [-60, 40], [-60, 47], [70, 47], [70, 40], [21, 34], [15.4, 28], [14.6, 22.4],
];

const branchGeo = new THREE.CylinderGeometry(0.55, 1, 1, 5, 1, true).translate(0, 0.5, 0);
/** A dead tree, all elbows. */
export function DeadTree({ at, h = 7, seed = 1, twist = 0 }: { at: Vec3; h?: number; seed?: number; twist?: number }) {
  const limbs = useMemo(() => {
    const r = rng(seed * 7919 + 13);
    const out: THREE.Matrix4[] = [];
    const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, w: number, depth: number) => {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      out.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(w, len * 1.04, w)));
      const end = p.clone().addScaledVector(d, len);
      if (depth <= 0) return;
      const n = depth > 2 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        const bend = 0.45 + r() * 0.6;
        const nd = d.clone().add(new THREE.Vector3(Math.cos(a) * bend, (r() - 0.25) * 0.35, Math.sin(a) * bend)).normalize();
        if (nd.y < -0.1) nd.y = 0.1;
        grow(end, nd.normalize(), len * (0.62 + r() * 0.22), w * 0.58, depth - 1);
      }
    };
    grow(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3(Math.sin(twist) * 0.22, 1, 0.08).normalize(), h * 0.36, h * 0.052, 4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + r();
      const d = new THREE.Vector3(Math.cos(a), 0.75, Math.sin(a)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().multiplyScalar(-1).setY(0.8).normalize());
      out.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * h * 0.09, -0.12, Math.sin(a) * h * 0.09), q, new THREE.Vector3(h * 0.03, h * 0.12, h * 0.03)));
    }
    return out;
  }, [h, seed, twist]);
  return (
    <group position={at}>
      {limbs.map((m, i) => (
        <mesh key={i} geometry={branchGeo} material={toon(i % 3 ? "#3a2f45" : "#463a50")} matrixAutoUpdate={false} matrix={m} castShadow />
      ))}
    </group>
  );
}

/** A gas lamp on a bent post. */
export function LampPost({ at, light = false, lean = 0 }: { at: Vec3; light?: boolean; lean?: number }) {
  const iron = toon(IRON);
  return (
    <group position={at} rotation={[0, 0, lean]}>
      <Static>
        <mesh position={[0, 0.2, 0]} material={iron} castShadow>
          <cylinderGeometry args={[0.16, 0.24, 0.5, 8]} />
        </mesh>
        <mesh position={[0, 1.75, 0]} material={iron} castShadow>
          <cylinderGeometry args={[0.055, 0.085, 3.2, 8]} />
        </mesh>
        <mesh position={[0, 2.9, 0]} rotation={[0, 0, Math.PI / 2]} material={iron}>
          <cylinderGeometry args={[0.03, 0.03, 0.75, 6]} />
        </mesh>
        <mesh position={[0, 3.62, 0]} material={shining("#ffd58a")}>
          <cylinderGeometry args={[0.27, 0.17, 0.56, 6]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.225, 3.62, Math.cos(a) * 0.225]} rotation={[0.17 * Math.cos(a), 0, -0.17 * Math.sin(a)]} material={iron}>
              <boxGeometry args={[0.035, 0.58, 0.035]} />
            </mesh>
          );
        })}
        <mesh position={[0, 4.03, 0]} material={iron} castShadow>
          <coneGeometry args={[0.36, 0.3, 6]} />
        </mesh>
        <mesh position={[0, 4.24, 0]} material={iron}>
          <sphereGeometry args={[0.06, 8, 6]} />
        </mesh>
      </Static>
      <Halo at={[0, 3.62, 0]} size={3.2} />
      <LightPool at={[0, GROUND_Y + 0.02, 0]} size={7} strength={0.34} />
      {light && <pointLight position={[0, 3.5, 0]} color="#ffb060" intensity={22} distance={11} decay={1.6} />}
    </group>
  );
}

/** A jack-o'-lantern, turned by `yaw`, pleased about something. */
function Pumpkin({ at, yaw = 0, s = 1 }: { at: Vec3; yaw?: number; s?: number }) {
  const lit = shining("#ffdf6e");
  const tri = useMemo(() => new THREE.CircleGeometry(0.1, 3, Math.PI / 2), []);
  const grin = useMemo(() => {
    const g = new THREE.Shape();
    g.moveTo(-0.24, 0.06);
    for (const [x, y] of [[-0.14, -0.04], [-0.09, 0.02], [-0.03, -0.07], [0.04, -0.01], [0.1, -0.07], [0.15, 0], [0.24, 0.06], [0.13, -0.13], [0, -0.17], [-0.13, -0.13]]) g.lineTo(x, y);
    return new THREE.ShapeGeometry(g);
  }, []);
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={s}>
      <Static>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[Math.sin((i * Math.PI) / 4) * 0.13, 0.3, Math.cos((i * Math.PI) / 4) * 0.13]} scale={[0.72, 0.95, 0.72]} material={toon(i % 2 ? "#d96a1e" : "#e67d2a")} castShadow>
            <sphereGeometry args={[0.33, 12, 9]} />
          </mesh>
        ))}
        <mesh position={[0.03, 0.66, 0]} rotation={[0, 0, -0.3]} material={toon("#4c6b34")}>
          <cylinderGeometry args={[0.035, 0.06, 0.2, 6]} />
        </mesh>
        <mesh geometry={tri} position={[-0.13, 0.39, 0.375]} rotation={[-0.2, -0.25, 0]} material={lit} />
        <mesh geometry={tri} position={[0.13, 0.39, 0.375]} rotation={[-0.2, 0.25, 0]} material={lit} />
        <mesh geometry={grin} position={[0, 0.23, 0.385]} material={lit} />
      </Static>
      <Halo at={[0, 0.32, 0.42]} size={1.5} strength={0.42} colour="#ff9a2e" />
      <LightPool at={[0, 0.005, 0.7]} size={1.9} strength={0.42} colour="#ff8a24" />
    </group>
  );
}

/** Something on a gatepost: it looks at you, then away. */
export function Crow({ at }: { at: Vec3 }) {
  const head = useRef<THREE.Group>(null);
  const me = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) head.current.rotation.y = [0.7, -0.4, 0.1, 1.2, -0.9][Math.floor(t / 1.9) % 5];
    if (me.current) me.current.position.y = at[1] + (t % 9 < 0.25 ? 0.12 * Math.sin(((t % 9) / 0.25) * Math.PI) : 0);
  });
  const black = toon("#1c1a2c");
  return (
    <group ref={me} position={at} scale={1.25}>
      <mesh position={[0, 0.24, -0.02]} rotation={[0.55, 0, 0]} scale={[0.8, 0.85, 1.5]} material={black} castShadow>
        <sphereGeometry args={[0.17, 12, 8]} />
      </mesh>
      <mesh position={[0, 0.16, -0.32]} rotation={[-1.25, 0, 0]} scale={[1, 1, 0.3]} material={black}>
        <coneGeometry args={[0.09, 0.32, 5]} />
      </mesh>
      {[-0.05, 0.05].map((x) => (
        <mesh key={x} position={[x, 0.05, 0.02]} material={toon("#5c5470")}>
          <cylinderGeometry args={[0.012, 0.012, 0.14, 4]} />
        </mesh>
      ))}
      <group ref={head} position={[0, 0.44, 0.13]}>
        <mesh material={black} castShadow>
          <sphereGeometry args={[0.115, 12, 8]} />
        </mesh>
        <mesh position={[0, -0.01, 0.16]} rotation={[Math.PI / 2, 0, 0]} material={toon("#6b6478")}>
          <coneGeometry args={[0.04, 0.18, 5]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.085, 0.035, 0.065]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshBasicMaterial color="#ffd23f" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Bats() {
  const n = 11;
  const refs = useRef<(THREE.Group | null)[]>([]);
  const wing = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.12);
    for (const [x, y] of [[0.35, 0.24], [0.95, 0.1], [0.8, -0.16], [0.55, -0.08], [0.32, -0.24], [0, -0.14]]) s.lineTo(x, y);
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#15132a", side: THREE.DoubleSide }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((b, i) => {
      if (!b) return;
      const s = 0.5 + (i % 4) * 0.12;
      const a = t * s + i * 2.1;
      const r = 5 + (i % 5) * 2.2 + Math.sin(t * 0.4 + i) * 2;
      const low = i > 7;
      b.position.set((low ? 6 : HOUSE_X + 13) + Math.cos(a) * r * (low ? 1.6 : 1), (low ? 9 : 25) + Math.sin(t * 0.9 + i * 1.3) * 2.6 + (i % 3), (low ? -8 : FRONT_Z) + Math.sin(a) * r);
      b.rotation.set(0, -a, 0.25);
      const f = Math.sin(t * 13 + i) * 0.75;
      b.children[0].rotation.z = f;
      b.children[1].rotation.z = -f;
    });
  });
  return (
    <group userData={still}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <mesh geometry={wing} material={mat} />
          <mesh geometry={wing} material={mat} scale={[-1, 1, 1]} />
        </group>
      ))}
    </group>
  );
}

/** Ground mist: big soft sheets sliding about just over the grass, and below the tops of the walls. */
function Mist({ look }: { look: HauntLook }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: mistTexture(), color: look.mist, transparent: true, opacity: look.mistiness, depthWrite: false, fog: true }),
    [look],
  );
  const at = useMemo(() => {
    const r = rng(17);
    const spots: Vec2[] = [[4, 6], [27, 6], [36, -4], [38, -14], [22, -4], [12, -5], [5, -12], [26, -20], [46, -8], [-6, -2], [3, -22], [33, -24], [24, -13]];
    return spots.map(([x, z]) => ({ x, z, w: 11 + r() * 9, d: 6 + r() * 5, p: r() * 6, y: 0.2 + r() * 0.2 }));
  }, []);
  const g = useMemo(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.1;
    refs.current.forEach((m, i) => {
      const a = at[i];
      if (m) m.position.set(a.x + Math.sin(t + a.p) * 3.4, a.y, a.z + Math.cos(t * 0.8 + a.p * 2) * 1.6);
    });
  });
  return (
    <group userData={still}>
      {at.map((a, i) => (
        <mesh key={i} ref={(m) => void (refs.current[i] = m)} geometry={g} material={mat} scale={[a.w, 1, a.d]} position={[a.x, a.y, a.z]} renderOrder={3} />
      ))}
    </group>
  );
}

/** The gates themselves, wedged open, with the house framed under the arch. */
export function Gates() {
  const stone = toonMap(tiled(graveyardTexture(), 0.55, 6));
  const name = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: gateNameTexture("BOGEY MANOR"), color: "#ffe2a0", fog: false, transparent: true, side: THREE.DoubleSide, alphaTest: 0.35 });
    return m;
  }, []);
  // Bent to follow the arch, midway between its two rails.
  const banner = useMemo(() => {
    const g = new THREE.PlaneGeometry(5.9, 0.9, 24, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.8 * (1 - (p.getX(i) / (GATE.half + 0.45)) ** 2));
    return g;
  }, []);
  const iron = toon(IRON);
  const R = GATE.half + 0.45;
  return (
    <group position={[GATE.x, 0, GATE.z]}>
      <Static>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * R, 0, 0]} rotation={[0, 0, s * -0.025]}>
            <mesh position={[0, 2.1, 0]} material={stone} castShadow receiveShadow>
              <boxGeometry args={[0.95, 4.6, 0.95]} />
            </mesh>
            <mesh position={[0, 0.15, 0]} material={toon("#6d7083")} castShadow>
              <boxGeometry args={[1.25, 0.6, 1.25]} />
            </mesh>
            <mesh position={[0, 4.5, 0]} material={toon("#8b8fa2")} castShadow>
              <boxGeometry args={[1.35, 0.26, 1.35]} />
            </mesh>
            <mesh position={[0, 4.72, 0]} material={toon("#7a7e90")} castShadow>
              <boxGeometry args={[1, 0.2, 1]} />
            </mesh>
            {/* The gate, folded right back along the fence: never between you and the ball. */}
            <group position={[s * 0.4, 0, 0.5]} rotation={[0, s * (Math.PI / 2 - 0.12), 0]} userData={{ noFade: true, noCam: true }}>
              <IronGate h={3.4} length={2.9} />
            </group>
          </group>
        ))}
        {/* The overthrow. */}
        {[0, 1.02].map((dy) => (
          <group key={dy}>
            {Array.from({ length: 12 }, (_, i) => {
              const f = (k: number) => new THREE.Vector3(-R + (k / 12) * R * 2, 4.85 + dy + 0.8 * (1 - ((k / 12) * 2 - 1) ** 2), 0);
              const a = f(i);
              const b = f(i + 1);
              return (
                <mesh key={i} position={a.clone().add(b).multiplyScalar(0.5)} rotation={[0, 0, Math.atan2(b.y - a.y, b.x - a.x)]} material={iron} castShadow>
                  <boxGeometry args={[a.distanceTo(b) + 0.03, 0.09, 0.09]} />
                </mesh>
              );
            })}
          </group>
        ))}
        {Array.from({ length: 9 }, (_, i) => {
          const u = (i - 4) / 4;
          return (
            <mesh key={i} position={[u * 3.1, 6.05 + 0.8 * (1 - (u * 0.87) ** 2), 0]} material={toon("#4a4a66")}>
              <coneGeometry args={[0.07, i === 4 ? 0.95 : 0.42, 4]} />
            </mesh>
          );
        })}
        <mesh geometry={banner} position={[0, 5.36, 0.02]} material={name} />
      </Static>
      {/* Lanterns on the posts. */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * R + s * -0.02, 3.3, 0.72]}>
          <Static>
            <mesh material={shining("#ffd58a")}>
              <cylinderGeometry args={[0.15, 0.11, 0.38, 6]} />
            </mesh>
            <mesh position={[0, 0.27, 0]} material={iron}>
              <coneGeometry args={[0.22, 0.2, 6]} />
            </mesh>
            <mesh position={[0, 0.3, -0.16]} material={iron}>
              <boxGeometry args={[0.05, 0.05, 0.42]} />
            </mesh>
          </Static>
          <Halo at={[0, 0, 0.05]} size={2.8} />
        </group>
      ))}
      <Crow at={[-R, 4.8, 0]} />
      <LightPool at={[0, 0, 1.4]} size={[8.5, 6]} strength={0.3} />
    </group>
  );
}

const NAMES = ["Percival", "Aunt Mildred", "Rev. Snodgrass", "Tibbles", "Colonel Fogg", "Nell", "The Twins", "Barnaby"];
const LINES = ["Told you so", "Gone out", "Mind the step", "Nine lives", "Tactical error", "Three putts", "Halves", "Over par"];

/** The rest of the churchyard: stones every which way, a mausoleum with somebody in. */
export function Churchyard() {
  const stones = useMemo(() => {
    const r = rng(31);
    const out: { x: number; z: number; kind: number; yaw: number; lean: number; s: number; n: number }[] = [];
    const clear = (x: number, z: number) => {
      // Off hole 2 (with room for a camera), the drive and the porch.
      if (x > 13.5 && x < 34 && z > -18.6 && z < 2.2) {
        const line = -10.5 + ((x - 15.5) / 12) * 11;
        if (!(x < 26 && z > line + 1.6 && x > 18)) return false;
      }
      return !(x < 17.8 || (z < -19 && x < 32) || z < -30);
    };
    for (let row = 0; row < 9; row++)
      for (let c = 0; c < 13; c++) {
        const x = 18.4 + c * 2.9 + (r() - 0.5) * 1.1;
        const z = 0.6 - row * 3.1 + (r() - 0.5) * 0.9;
        if (!clear(x, z) || r() < 0.2 || Math.hypot(x - 42, z + 12) < 5.4 || x > 56) continue;
        out.push({ x, z, kind: Math.floor(r() * 4), yaw: 0.47 + (r() - 0.5) * 0.35, lean: (r() - 0.5) * 0.3, s: 0.85 + r() * 0.5, n: out.length });
      }
    return out;
  }, []);
  const stone = toon("#777b8d");
  return (
    <>
      <Static>
        {stones.map((p) => (
          <group key={p.n} position={[p.x, GROUND_Y, p.z]} rotation={[p.lean * 0.4, p.yaw, p.lean]} scale={p.s}>
            {p.kind === 0 ? (
              <>
                <mesh position={[0, 0.8, 0]} material={stone} castShadow>
                  <boxGeometry args={[0.2, 1.7, 0.18]} />
                </mesh>
                <mesh position={[0, 1.12, 0]} material={stone} castShadow>
                  <boxGeometry args={[0.85, 0.2, 0.18]} />
                </mesh>
                <mesh position={[0, 1.12, 0]} material={stone}>
                  <torusGeometry args={[0.27, 0.05, 6, 16]} />
                </mesh>
              </>
            ) : p.kind === 1 ? (
              <>
                <mesh position={[0, 0.2, 0]} material={toon("#6a6e80")} castShadow>
                  <boxGeometry args={[0.8, 0.45, 0.8]} />
                </mesh>
                <mesh position={[0, 1.2, 0]} material={stone} castShadow>
                  <cylinderGeometry args={[0.1, 0.27, 1.7, 4]} />
                </mesh>
              </>
            ) : p.n < 24 ? (
              <Headstone name={NAMES[p.n % 8]} line={LINES[p.n % 8]} w={0.9} h={1.2} d={0.16} />
            ) : (
              <mesh position={[0, 0.55, 0]} material={stone} castShadow>
                <boxGeometry args={[0.8, 1.15, 0.17]} />
              </mesh>
            )}
          </group>
        ))}
        <Mausoleum />
      </Static>
      <Halo at={[42 - 1.6, 1.8, -12 + 2.6]} size={5} colour="#7dffb0" strength={0.32} />
      <LightPool at={[41, GROUND_Y + 0.02, -8.7]} size={6} colour="#4fdc92" strength={0.28} />
    </>
  );
}

function Mausoleum() {
  const stone = toonMap(tiled(graveyardTexture(), 1.6, 3));
  const roof = toonMap(tiled(slateTexture(), 1.5, 1));
  return (
    <group position={[42, GROUND_Y, -12]} rotation={[0, -0.45, 0]}>
      <mesh position={[0, 0.15, 0]} material={toon("#6a6e80")} receiveShadow>
        <boxGeometry args={[6, 0.4, 6.6]} />
      </mesh>
      <mesh position={[0, 2, -0.3]} material={stone} castShadow>
        <boxGeometry args={[4.6, 3.5, 5]} />
      </mesh>
      {[-1.9, -0.95, 0.95, 1.9].map((x) => (
        <mesh key={x} position={[x, 1.95, 2.75]} material={toon("#9296a8")} castShadow>
          <cylinderGeometry args={[0.19, 0.23, 3.2, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 3.75, 0.2]} material={toon("#8b8fa2")} castShadow>
        <boxGeometry args={[5.2, 0.45, 6]} />
      </mesh>
      <mesh position={[0, 4.62, 0.2]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1.12]} material={roof} castShadow>
        <coneGeometry args={[3.6, 1.6, 4]} />
      </mesh>
      <mesh position={[0, 1.55, 2.24]} material={shining("#63d99a")}>
        <planeGeometry args={[1.3, 2.5]} />
      </mesh>
      {[-0.5, -0.25, 0, 0.25, 0.5].map((x) => (
        <mesh key={x} position={[x, 1.55, 2.3]} material={toon(IRON)}>
          <boxGeometry args={[0.07, 2.5, 0.05]} />
        </mesh>
      ))}
    </group>
  );
}

const TREES: [number, number, number, number][] = [
  // x, z, height, seed. The first few frame the view from the gates.
  [2.6, 13.4, 9.5, 3], [25.5, 10.6, 8.5, 8], [5.2, -3.4, 8, 5], [-4, -16, 12, 11], [36.5, 3.6, 9, 21], [38.4, -20.5, 11, 14],
  [-12, 5, 11, 9], [-14, -26, 14, 31], [47, -26, 13, 18], [50, 2, 11, 27], [-20, -8, 12, 40], [30, 12.5, 7, 44], [54, -14, 12, 52], [-8, 24, 10, 61], [27, 27, 9, 66],
];

export default function Estate({ hole }: { hole: HoleDef }) {
  const look = hauntLook(hole);
  const box = useMemo(() => holeBox(hole), [hole]);
  /** Close enough to a hole's camera to need to fade on its own. */
  const close = (x: number, z: number) => x > box.x1 - 7 && x < box.x2 + 7 && z > box.z1 - 5 && z < box.z2 + 8;
  const n = hole.number;
  return (
    <group>
      <Sky look={look} />
      <Clouds look={look} />
      <group userData={still}>
        <Woods />
      </group>
      <Static>
        <Gravel outline={DRIVE} />
        <Gravel outline={ROAD} />
      </Static>
      <House hole={hole} look={look} />
      <group userData={still}>
        <Static>
          <Railings a={[GROUNDS.x1, GATE.z]} b={[GATE.x - GATE.half - 1, GATE.z]} h={2.5} />
          <Railings a={[GATE.x + GATE.half + 1, GATE.z]} b={[GROUNDS.x2, GATE.z]} h={2.5} />
          <Railings a={[GROUNDS.x2, GATE.z]} b={[GROUNDS.x2, GROUNDS.z1]} h={2.5} gap={0.9} />
          <Railings a={[GROUNDS.x1, GATE.z]} b={[GROUNDS.x1, GROUNDS.z1]} h={2.5} gap={0.9} />
        </Static>
        <Static>{TREES.filter(([x, z]) => !close(x, z)).map(([x, z, h, s]) => <DeadTree key={s} at={[x, GROUND_Y, z]} h={h} seed={s} twist={s} />)}</Static>
        <Gates />
        <Churchyard />
      </group>
      {TREES.filter(([x, z]) => close(x, z)).map(([x, z, h, s]) => (
        <group key={s} userData={{ fade: true, noCam: true }}>
          <Static>
            <DeadTree at={[x, GROUND_Y, z]} h={h} seed={s} twist={s} />
          </Static>
        </group>
      ))}
      {/* Gas lamps up the drive and round the churchyard wall. The nearest ones really light things. */}
      <group userData={still}>
        <Static>
        <LampPost at={[7.9, GROUND_Y, 11.2]} light={n === 1} lean={0.05} />
        <LampPost at={[24.3, GROUND_Y, 8.4]} light={n === 1} lean={-0.04} />
        <LampPost at={[7.6, GROUND_Y, -6]} lean={-0.05} />
        <LampPost at={[19.4, GROUND_Y, -4.8]} light={n === 2} lean={0.06} />
        <LampPost at={[33.9, GROUND_Y, -10.4]} light={n === 2} lean={-0.05} />
        <LampPost at={[10.2, GROUND_Y, -18.6]} light={n === 3} lean={0.03} />
        <LampPost at={[20.6, GROUND_Y, -20.6]} light={n === 3} lean={-0.05} />
      <Pumpkin at={[15.3, GROUND_Y, 7.9]} yaw={0.2} s={1.15} />
      <Pumpkin at={[8.7, GROUND_Y, 13.7]} yaw={0.7} />
      <Pumpkin at={[HOUSE_X - 3.7, GROUND_Y, FRONT_Z + 7.4]} yaw={0.25} s={1.35} />
      <Pumpkin at={[HOUSE_X + 3.6, GROUND_Y, FRONT_Z + 7.2]} yaw={-0.3} s={1.1} />
      <Pumpkin at={[HOUSE_X + 4.4, GROUND_Y, FRONT_Z + 7.8]} yaw={-0.1} s={0.75} />
        </Static>
      </group>
      {/* The porch lamp, by the door. */}
      <group position={[HOUSE_X, 0, FRONT_Z]} userData={still}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 2.6, 4.1, 0.5]}>
            <Flame at={[0, -0.14, 0]} size={0.3} />
            <Halo at={[0, 0, 0.1]} size={2.6} />
          </group>
        ))}
        <LightPool at={[0, 1.004, 2.3]} size={[13, 6]} strength={0.32} />
        {n === 3 && <pointLight position={[0, 4.6, 3]} color="#ffb060" intensity={30} distance={13} decay={1.6} />}
      </group>
      <Bats />
      <Mist look={look} />
    </group>
  );
}
