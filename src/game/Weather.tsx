"use client";

// What's in the air: desert dust, motes in the light, fireflies, embers off the
// mountain; shafts of light where there are windows; a glow round the lamps;
// birds; and now and then a squall of sand or rain blowing through. It's all
// for looking at (nothing here moves a ball), it's all worked out in the
// shaders from the time, and there's one thing to draw for each, thinned out
// as Quality.tsx steps the picture down.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { HoleDef } from "./holes/types";
import { gfx } from "./gfx";
import { gameRefs } from "./refs";
import { Birds, isNight } from "./Scenery";
import { play } from "./sfx";
import { useGame } from "./store";
import { outside } from "./theatre/look";
import type { SkyLook } from "./timeOfDay";
import { runWater } from "./water";

interface Air {
  colour: string;
  n: number;
  /** Units across. */
  size: number;
  /** Units a second. */
  drift: readonly [number, number, number];
  /** How far each wanders about its way. */
  stray: number;
  /** How solid, at most; and how much it comes and goes (1: right out, like a firefly). */
  solid: number;
  blink: number;
  /** It gives off its own light. */
  glows?: boolean;
  /** How high up it goes. */
  high: number;
}

const DUST: Air = { colour: "#f0d7a8", n: 170, size: 0.05, drift: [0.9, 0.05, 0.35], stray: 0.5, solid: 0.5, blink: 0.5, high: 4 };
const MOTES: Air = { colour: "#fff0cc", n: 150, size: 0.028, drift: [0.06, -0.03, 0.04], stray: 0.5, solid: 0.55, blink: 0.7, glows: true, high: 4.5 };
const POLLEN: Air = { colour: "#fffbe0", n: 90, size: 0.04, drift: [0.25, 0.04, 0.12], stray: 0.6, solid: 0.6, blink: 0.4, high: 4 };
const FIREFLIES: Air = { colour: "#d8ff6a", n: 80, size: 0.1, drift: [0.03, 0.01, 0.03], stray: 1.1, solid: 1, blink: 1, glows: true, high: 2.4 };
const WISPS: Air = { ...FIREFLIES, colour: "#9dffcf", n: 45, size: 0.085 };
const EMBERS: Air = { colour: "#ff8a30", n: 130, size: 0.06, drift: [0.25, 0.75, 0.1], stray: 0.5, solid: 1, blink: 0.6, glows: true, high: 6 };

/** Is it a hole with the sky over it? */
const openAir = (h: HoleDef) =>
  h.course === "wild-west" ? h.setting !== "mine" : h.course === "pub" ? !!h.outdoors : h.course === "haunted" ? h.setting !== "manor" || !!h.outdoors : h.course === "island" ? h.number !== 15 : h.course === "theatre" ? outside(h) : h.course === "hotel" ? [1, 14, 17].includes(h.number) : false;

function airOf(h: HoleDef): Air | null {
  const n = h.number;
  if (h.course === "wild-west") return h.setting === "mine" ? MOTES : DUST;
  if (h.course === "haunted") return openAir(h) ? WISPS : { ...MOTES, colour: "#cfd8ff" };
  if (h.course === "island") return n < 7 ? POLLEN : n < 13 || n === 15 ? FIREFLIES : EMBERS;
  // (There's no air on the Moon, or the hull, or the asteroid.)
  if (h.course === "space") return (n > 6 && n < 13) || n === 16 ? null : { ...MOTES, colour: "#cfe6ff", n: 70 };
  return openAir(h) ? POLLEN : MOTES;
}

/** What blows through now and then. */
const squallOf = (h: HoleDef): "sand" | "rain" | null =>
  h.course === "wild-west" && h.number > 6 && h.setting !== "mine" ? "sand" : h.course === "island" && ((h.number > 6 && h.number < 11) || h.number === 4) ? "rain" : h.course === "haunted" && openAir(h) && h.number < 4 ? "rain" : null;

/** Seconds from one squall to the next, when in that it comes, and how long it lasts. */
const EVERY = 110;
const COMES = 45;
const LASTS = 15;
/** (Test hook: window.__squall = true keeps one blowing.) */
const squallAt = (t: number) => {
  if ((window as unknown as { __squall?: boolean }).__squall) return 1;
  const u = (t % EVERY) - COMES;
  return THREE.MathUtils.smoothstep(u, 0, 3) * (1 - THREE.MathUtils.smoothstep(u, LASTS - 4, LASTS));
};

/** A box this wide goes along with the ball, and whatever drifts out of one side of it comes in at the other. */
const WIDE = 26;

function seeds(n: number, each = 1) {
  let s = 77;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out = new Float32Array(n * each * 3);
  for (let i = 0; i < n; i++) {
    const v = [r(), r(), r()];
    for (let k = 0; k < each; k++) out.set(v, (i * each + k) * 3);
  }
  return new THREE.BufferAttribute(out, 3);
}

const WRAP = /* glsl */ `
  uniform float t; uniform vec3 mid, drift; uniform float stray, high;
  vec3 where(vec3 s){
    vec3 box = vec3(${WIDE.toFixed(1)}, high, ${WIDE.toFixed(1)});
    vec3 p = s * box + drift * t * (0.6 + 0.8 * s.yzx) + stray * vec3(sin(t * 0.5 + s.x * 40.0), 0.4 * sin(t * 0.37 + s.y * 50.0), cos(t * 0.43 + s.z * 60.0));
    vec3 low = mid - vec3(box.x * 0.5, 0.0, box.z * 0.5);
    return low + mod(p - low, box);
  }`;

/** Where everything is centred: on whatever's being looked at. */
function centre(out: THREE.Vector3, hole: HoleDef) {
  const b = gameRefs.ball;
  if (b?.isEnabled()) out.copy(b.translation());
  else out.fromArray(hole.cup);
  // (The box stands still up and down, unless the ball's gone to another floor.)
  out.y = Math.round(out.y / 1.5) * 1.5 - 0.2;
}

function Motes({ air, hole, storm }: { air: Air; hole: HoleDef; storm?: boolean }) {
  const me = useRef<THREE.Points>(null);
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", seeds(air.n));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: air.glows ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        t: { value: 0 },
        mid: { value: new THREE.Vector3() },
        drift: { value: new THREE.Vector3(...air.drift) },
        stray: { value: air.stray },
        high: { value: air.high },
        size: { value: air.size },
        tall: { value: 800 },
        colour: { value: new THREE.Color(air.colour) },
        solid: { value: air.solid },
        blink: { value: air.blink },
      },
      vertexShader: `${WRAP} uniform float size, tall, blink; varying float vK;
        void main(){
          vec3 p = where(position);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float px = size * (0.6 + 0.8 * position.x) * tall / max(-mv.z, 0.1);
          gl_PointSize = clamp(px, 1.5, 26.0);
          vec3 d = abs(p - mid - vec3(0.0, high * 0.5, 0.0)) / vec3(${(WIDE / 2).toFixed(1)}, high * 0.5, ${(WIDE / 2).toFixed(1)});
          float edge = 1.0 - smoothstep(0.7, 1.0, max(d.x, max(d.y, d.z)));
          vK = edge * mix(1.0, smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(t * (0.8 + position.y * 1.6) + position.z * 60.0)), blink) * min(1.0, px / 1.5) * smoothstep(0.8, 2.5, -mv.z);
        }`,
      fragmentShader: `uniform vec3 colour; uniform float solid; varying float vK;
        void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(colour, a * (0.5 + 0.5 * a) * solid * vK); }`,
    });
    return { geo, mat };
  }, [air]);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame(({ clock, gl, size }) => {
    const o = me.current;
    if (!o) return;
    const k = storm ? squallAt(clock.elapsedTime) : 1;
    o.visible = gfx.lots > 0 && k > 0.01;
    if (!o.visible) return;
    geo.setDrawRange(0, Math.round(air.n * gfx.lots));
    mat.uniforms.t.value = clock.elapsedTime;
    mat.uniforms.solid.value = air.solid * k;
    mat.uniforms.tall.value = size.height * gl.getPixelRatio();
    centre(mat.uniforms.mid.value, hole);
  });
  return <points ref={me} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} renderOrder={6} />;
}

const STORM: Air = { colour: "#e6c48c", n: 420, size: 0.11, drift: [9, 0.3, 3.2], stray: 0.5, solid: 0.55, blink: 0.2, high: 5 };

function Rain({ hole }: { hole: HoleDef }) {
  const me = useRef<THREE.LineSegments>(null);
  const N = 420;
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", seeds(N, 2));
    geo.setAttribute("end", new THREE.BufferAttribute(new Float32Array(Array.from({ length: N * 2 }, (_, i) => i % 2)), 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, mid: { value: new THREE.Vector3() }, drift: { value: new THREE.Vector3(1.2, -11, 0.4) }, stray: { value: 0 }, high: { value: 8 }, solid: { value: 0 } },
      vertexShader: `${WRAP} attribute float end; void main(){ vec3 p = where(position) + normalize(drift) * end * 0.42; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float solid; void main(){ gl_FragColor = vec4(0.86, 0.94, 1.0, 0.42 * solid); }`,
    });
    return { geo, mat };
  }, []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame(({ clock }) => {
    const o = me.current;
    if (!o) return;
    const k = squallAt(clock.elapsedTime);
    o.visible = gfx.lots > 0 && k > 0.01;
    if (!o.visible) return;
    geo.setDrawRange(0, Math.round(N * gfx.lots) * 2);
    mat.uniforms.t.value = clock.elapsedTime;
    mat.uniforms.solid.value = k;
    centre(mat.uniforms.mid.value, hole);
  });
  return <lineSegments ref={me} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} renderOrder={6} />;
}

/** Light coming in at an angle, with the edges soft. Wide and faint, so as not to get in the way of a putt. */
function Shafts({ hole, look, strength }: { hole: HoleDef; look: SkyLook; strength: number }) {
  const me = useRef<THREE.Mesh>(null);
  const { geo, mat } = useMemo(() => {
    const box = new THREE.Box3();
    for (const p of hole.pieces) if (p.kind === "floor") box.expandByPoint(new THREE.Vector3(...p.center));
    box.expandByPoint(new THREE.Vector3(...hole.tee)).expandByPoint(new THREE.Vector3(...hole.cup));
    const lean = new THREE.Vector3(look.sunOffset[0], 0, look.sunOffset[2]).normalize().multiplyScalar(3.4);
    const across = new THREE.Vector3(-lean.z, 0, lean.x).normalize();
    const v: number[] = [];
    const uv: number[] = [];
    const way = [0.16, 0.42, 0.66, 0.9];
    way.forEach((u, i) => {
      const foot = new THREE.Vector3(box.min.x + (box.max.x - box.min.x) * u, box.min.y, box.min.z + (box.max.z - box.min.z) * (0.25 + ((i * 0.382) % 0.6)));
      // Three sheets to a shaft, a little apart, so there's some body to it from any side.
      for (const k of [-1, 0, 1]) {
        const turn = across.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.9).multiplyScalar(0.9 + (i % 2) * 0.35);
        const a = foot.clone().sub(turn);
        const b = foot.clone().add(turn);
        const up = lean.clone().setY(5.2);
        const quad = [a, b, b.clone().add(up), a, b.clone().add(up), a.clone().add(up)];
        quad.forEach((p, j) => (v.push(p.x, p.y, p.z), uv.push([0, 1, 1, 0, 1, 0][j], [0, 0, 1, 0, 1, 1][j])));
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { colour: { value: new THREE.Color(look.sun) }, t: { value: 0 }, k: { value: strength } },
      vertexShader: `varying vec2 vUv; varying vec3 vAt; void main(){ vUv = uv; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 colour; uniform float t, k; varying vec2 vUv; varying vec3 vAt;
        void main(){
          float side = smoothstep(0.0, 0.4, vUv.x) * smoothstep(1.0, 0.6, vUv.x);
          float streak = 0.75 + 0.25 * sin(vUv.x * 19.0 + sin(t * 0.25) * 2.0);
          float close = smoothstep(1.0, 4.0, distance(cameraPosition, vAt));
          // (From above you'd only see the thin edge of it.)
          float level = 1.0 - smoothstep(0.5, 0.8, abs(normalize(cameraPosition - vAt).y));
          gl_FragColor = vec4(colour, level * side * streak * close * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y) * k);
        }`,
    });
    return { geo, mat };
  }, [hole, look, strength]);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame(({ clock }) => {
    if (me.current) me.current.visible = gfx.level < 3;
    mat.uniforms.t.value = clock.elapsedTime;
  });
  return <mesh ref={me} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} renderOrder={6} />;
}

/** The most lamps there'll be a glow round, and the furthest a light can reach and still be a lamp (the rest are only there to light a room). */
const LAMPS = 12;
const LAMP = 13;

/** A soft glow round every lamp that's lit: found by looking for them, so a new one gets its own. */
function Halos({ hole }: { hole: HoleDef }) {
  const scene = useThree((s) => s.scene);
  const me = useRef<THREE.Points>(null);
  const lamps = useRef<{ look: number; found: THREE.PointLight[] }>({ look: 0, found: [] });
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(LAMPS * 3), 3));
    geo.setAttribute("colour", new THREE.BufferAttribute(new Float32Array(LAMPS * 3), 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { tall: { value: 800 } },
      // (Brought forward a bit, or the lamp itself would cut it in half.)
      vertexShader: `attribute vec3 colour; uniform float tall; varying vec3 vC; void main(){ vC = colour; vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz *= 1.0 - 0.35 / max(-mv.z, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(1.7 * tall / max(-mv.z, 0.3), tall * 0.5); }`,
      fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.2); gl_FragColor = vec4(vC, a * 0.5); }`,
    });
    return { geo, mat };
  }, []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useEffect(() => void (lamps.current = { look: 0, found: [] }), [hole]);
  const at = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock, gl, size }) => {
    const L = lamps.current;
    const t = clock.elapsedTime;
    if (t > L.look) {
      // (Often at first, while the place is being built; then only now and then.)
      L.look = t + (L.look ? 4 : 0.6);
      L.found = [];
      scene.traverseVisible((o) => {
        const l = o as THREE.PointLight;
        if (l.isPointLight && l.distance > 0 && l.distance <= LAMP && L.found.length < LAMPS) L.found.push(l);
      });
    }
    if (me.current) me.current.visible = L.found.length > 0 && gfx.level < 4;
    if (!L.found.length) return geo.setDrawRange(0, 0);
    const p = geo.attributes.position as THREE.BufferAttribute;
    const c = geo.attributes.colour as THREE.BufferAttribute;
    L.found.forEach((l, i) => {
      l.getWorldPosition(at);
      p.setXYZ(i, at.x, at.y, at.z);
      const k = Math.min(1, l.intensity / 3);
      c.setXYZ(i, l.color.r * k, l.color.g * k, l.color.b * k);
    });
    p.needsUpdate = c.needsUpdate = true;
    geo.setDrawRange(0, L.found.length);
    mat.uniforms.tall.value = size.height * gl.getPixelRatio();
  });
  return <points ref={me} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} renderOrder={6} />;
}

/** The noise of a squall getting up. */
function Gusts() {
  const was = useRef(0);
  useFrame(({ clock }) => {
    const k = squallAt(clock.elapsedTime);
    if (k > 0.05 && was.current <= 0.05 && useGame.getState().phase !== "menu") play("whoosh", 0.35);
    was.current = k;
  });
  return null;
}

const BIRDS: Partial<Record<HoleDef["course"], { colour: string; size: number; count: number }>> = {
  "wild-west": { colour: "#3a2a26", size: 1.25, count: 6 },
  island: { colour: "#f7f4ee", size: 0.9, count: 9 },
  hotel: { colour: "#f4f1ec", size: 0.85, count: 7 },
  pub: { colour: "#40343a", size: 0.5, count: 9 },
};

/** Whether this hole gets shafts of light, and how strong. */
const shaftsOn = (h: HoleDef) => (h.course === "pub" && !h.outdoors ? (h.number > 12 && h.number < 15 ? 0.05 : 0.075) : h.course === "haunted" && h.setting === "manor" && !h.outdoors ? 0.07 : h.course === "hotel" && ((h.number > 3 && h.number < 7) || h.number === 10) ? 0.06 : 0);

export default function Weather({ look }: { look: SkyLook }) {
  const hole = useGame((s) => s.hole);
  const still = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const air = useMemo(() => airOf(hole), [hole]);
  const squall = still ? null : squallOf(hole);
  const birds = openAir(hole) && !isNight(look.top) ? BIRDS[hole.course] : undefined;
  const strength = shaftsOn(hole);
  const middle = useMemo(() => [(hole.tee[0] + hole.cup[0]) / 2, 0, (hole.tee[2] + hole.cup[2]) / 2] as const, [hole]);
  useFrame(({ clock }) => runWater(clock.elapsedTime), -1);
  return (
    <group userData={{ noCam: true, noFade: true }}>
      {air && !still && <Motes key={`air-${hole.id}`} air={air} hole={hole} />}
      {squall === "sand" && <Motes key={`storm-${hole.id}`} air={STORM} hole={hole} storm />}
      {squall === "rain" && <Rain key={`rain-${hole.id}`} hole={hole} />}
      {squall && <Gusts />}
      {strength > 0 && <Shafts key={`shafts-${hole.id}`} hole={hole} look={look} strength={strength} />}
      <Halos hole={hole} />
      {birds && <Birds at={middle} {...birds} />}
    </group>
  );
}
