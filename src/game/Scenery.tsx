"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { gfx } from "./gfx";

/** What a sky wants besides its two colours. */
export interface SkyExtras {
  /** Which way the sun is (needn't be a unit long), and its colour. Left out: no sun to be seen. */
  sun?: readonly [number, number, number];
  glare?: string;
  /** High, thin cloud: its colour. */
  wisps?: string;
  /** How many stars are out, 0 to 1. */
  stars?: number;
  /** Deep space: clouds of gas, and the Milky Way. */
  deep?: boolean;
  /** Far-off hills round the bottom of it, this colour. */
  hills?: string;
}

export const NOISE = /* glsl */ `
  float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }`;

const SKY = /* glsl */ `
  uniform vec3 top, horizon, glare, wisps, hills, sun;
  uniform float t, sunny, wispy, starry, deep, hilly, plain;
  varying vec3 vPos;
  ${NOISE}
  void main(){
    vec3 d = normalize(vPos);
    float h = clamp(d.y * 1.6, 0.0, 1.0);
    vec3 c = mix(horizon, top, pow(h, 0.7));
    float s = max(dot(d, sun), 0.0);
    float low = 1.0 - smoothstep(0.0, 0.45, d.y);
    if (plain < 0.5) {
      if (deep > 0.0) {
        // Two colours of gas, thickest along the Milky Way.
        float band = exp(-pow(dot(d, normalize(vec3(0.52, 0.72, -0.46))) * 3.2, 2.0));
        float g = fbm(d * 2.6 + 3.0), k = fbm(d * 5.5 - 2.0);
        c += vec3(0.30, 0.12, 0.42) * smoothstep(0.42, 0.8, g) * (0.35 + band) * deep;
        c += vec3(0.05, 0.26, 0.36) * smoothstep(0.45, 0.85, k) * (0.25 + band) * deep;
        c += vec3(0.42, 0.38, 0.46) * band * smoothstep(0.35, 0.9, k * 0.6 + g * 0.55) * 0.5 * deep;
      }
      if (starry > 0.0) {
        vec3 p = d * 90.0; vec3 i = floor(p); float r = hash(i);
        float w = length(fract(p) - 0.5 - (vec3(hash(i + 3.0), hash(i + 5.0), hash(i + 9.0)) - 0.5) * 0.6);
        c += vec3(0.95, 0.96, 1.0) * step(0.955, r) * smoothstep(0.16, 0.0, w) * (0.65 + 0.35 * sin(t * (1.0 + r * 3.0) + r * 90.0)) * smoothstep(0.05, 0.4, d.y) * starry;
      }
      if (wispy > 0.0 && d.y > 0.01) {
        // Two sheets of it, one above the other, laid flat overhead and drawn out by the wind.
        vec2 q = d.xz / (d.y + 0.16);
        float a = fbm(vec3(q.x * 0.7 + t * 0.006, q.y * 2.1, 1.0));
        float b = fbm(vec3(q.x * 1.7 + t * 0.011, q.y * 1.1 + 4.0, 6.0));
        float m = smoothstep(0.5, 0.86, a) * 0.6 + smoothstep(0.56, 0.9, b) * 0.4;
        c = mix(c, mix(wisps, glare, pow(s, 6.0) * 0.6), m * wispy * smoothstep(0.02, 0.24, d.y));
      }
    }
    // The sun, the shine round it, and the haze it lights up along the horizon.
    c += glare * sunny * (pow(s, 5.0) * 0.10 + pow(s, 60.0) * 0.28 + pow(s, 3.0) * low * 0.16);
    c = mix(c, glare * 1.25 + 0.1, sunny * smoothstep(0.99905, 0.9994, s));
    if (hilly > 0.0) {
      // Two ranges, the nearer the darker. (By angle, so they don't stretch.)
      float far = 0.020 + 0.034 * noise(vec3(d.xz * 5.0, 2.0)) + 0.010 * noise(vec3(d.xz * 17.0, 4.0));
      float near = 0.006 + 0.024 * noise(vec3(d.xz * 8.0 + 9.0, 7.0)) + 0.007 * noise(vec3(d.xz * 26.0, 1.0));
      // Haze lies along the foot of them, or they'd float over the end of the desert.
      float haze = 0.75 * (1.0 - smoothstep(-0.004, 0.03, d.y));
      c = mix(c, mix(hills, horizon, max(haze, 0.62)), hilly * smoothstep(0.0015, -0.0015, d.y - far));
      c = mix(c, mix(hills, horizon, max(haze * 1.25, 0.38)), hilly * smoothstep(0.0015, -0.0015, d.y - near));
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

/** The sky: a dome that goes wherever the camera does, so you never get any nearer to it. */
export function SkyDome({ top = "#2f86dd", horizon = "#bfe6ff", sun, glare = "#fff4dc", wisps, stars = 0, deep = false, hills }: { top?: string; horizon?: string } & SkyExtras) {
  const dome = useRef<THREE.Mesh>(null);
  const [sx, sy, sz] = sun ?? [0, 0, 0];
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(top) },
          horizon: { value: new THREE.Color(horizon) },
          glare: { value: new THREE.Color(glare) },
          wisps: { value: new THREE.Color(wisps ?? "#ffffff") },
          hills: { value: new THREE.Color(hills ?? "#000000") },
          sun: { value: new THREE.Vector3(sx, sy, sz).normalize() },
          t: { value: 0 },
          sunny: { value: sx || sy || sz ? 1 : 0 },
          wispy: { value: wisps ? 0.75 : 0 },
          starry: { value: stars },
          deep: { value: deep ? 1 : 0 },
          hilly: { value: hills ? 1 : 0 },
          plain: { value: 0 },
        },
        vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: SKY,
      }),
    [top, horizon, glare, wisps, hills, stars, deep, sx, sy, sz],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ camera, clock }) => {
    const o = dome.current;
    if (!o) return;
    mat.uniforms.t.value = clock.elapsedTime;
    // (The struggling phones get the plain one.)
    mat.uniforms.plain.value = gfx.level >= 3 ? 1 : 0;
    o.position.copy(camera.position);
    o.parent?.worldToLocal(o.position);
  });
  return (
    <mesh ref={dome} material={mat} renderOrder={-3} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[320, 32, 20]} />
    </mesh>
  );
}

/** Is it dark out, under a sky this colour? */
export const isNight = (top: string) => {
  const c = new THREE.Color(top);
  return c.r + c.g * 1.5 + c.b * 0.5 < 0.13;
};

/** Big soft heaps of cloud, going slowly round. All one mesh. */
export function Clouds({ count = 14, colour = "#ffffff", glow = "#dfeeff" }: { count?: number; colour?: string; glow?: string }) {
  const group = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () => new THREE.MeshLambertMaterial({ color: colour, emissive: glow, emissiveIntensity: 0.55, fog: false }),
    [colour, glow],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const heaps = useMemo(() => {
    // Deterministic pseudo-random so every device sees the same sky.
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const place = new THREE.Object3D();
    const puff = new THREE.Object3D();
    place.add(puff);
    const parts: THREE.BufferGeometry[] = [];
    for (let c = 0; c < count; c++) {
      const a = rnd() * Math.PI * 2;
      const r = 140 + rnd() * 60;
      place.position.set(Math.cos(a) * r, 35 + rnd() * 35, Math.sin(a) * r);
      place.scale.setScalar(6 + rnd() * 7);
      place.lookAt(0, place.position.y, 0);
      const n = 5 + Math.floor(rnd() * 4);
      for (let i = 0; i < n; i++) {
        // Biggest in the middle, flat along the bottom.
        const mid = 1 - Math.abs(i - (n - 1) / 2) / (n / 2);
        const s = 0.55 + mid * 0.6 + rnd() * 0.35;
        puff.position.set((i - (n - 1) / 2) * 0.95 + rnd() * 0.4, s * 0.45 + rnd() * 0.25 * mid, rnd() * 0.8);
        puff.scale.set(s, s * 0.78, s);
        place.updateMatrixWorld(true);
        const g = new THREE.IcosahedronGeometry(1, 2);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) if (p.getY(k) < -0.35) p.setY(k, -0.35 + (p.getY(k) + 0.35) * 0.2);
        parts.push(g.applyMatrix4(puff.matrixWorld));
      }
    }
    const all = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    return all;
  }, [count]);
  useEffect(() => () => heaps.dispose(), [heaps]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.004;
  });

  return <mesh ref={group} geometry={heaps} material={mat} frustumCulled={false} raycast={() => null} />;
}

/** Birds wheeling about, high up over the hole: all of them in one go, with their wings beating in the shader. */
export function Birds({ at, colour = "#3b2c26", count = 9, size = 1 }: { at: readonly [number, number, number]; colour?: string; count?: number; size?: number }) {
  const { geo, mat } = useMemo(() => {
    const wing = (k: number) => [0, 0, 0.18, k * 0.55, 0, 0.1, 0, 0, -0.16, k * 0.55, 0, 0.1, k * 1.15, 0, -0.16, 0, 0, -0.16];
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...wing(1), ...wing(-1), 0, 0.02, 0.34, 0.07, 0, -0.1, -0.07, 0, -0.1, 0.05, 0, -0.1, 0.1, 0, -0.36, -0.1, 0, -0.36, 0.05, 0, -0.1, -0.1, 0, -0.36, -0.05, 0, -0.1], 3));
    g.setAttribute("who", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => i)), 1));
    g.instanceCount = count;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, colour: { value: new THREE.Color(colour) }, size: { value: size } },
      vertexShader: `attribute float who; uniform float t, size;
        void main(){
          float flock = mod(who, 3.0);
          float r = 16.0 + who * 3.0 + flock * 9.0;
          float way = flock > 1.5 ? -1.0 : 1.0;
          float a = t * way * (2.4 / r) + who * 2.4;
          vec3 p = position * size * 1.7;
          // A few beats, then a glide.
          float beat = sin(t * 9.0 + who * 1.9) * smoothstep(-0.2, 0.5, sin(t * 0.7 + who * 1.3));
          p.y += abs(position.x) * (0.16 + beat * 0.5) * size * 1.7;
          float f = way > 0.0 ? -a : -a + 3.14159;
          vec3 q = vec3(p.x * cos(f) + p.z * sin(f), p.y - p.x * 0.3 * way, -p.x * sin(f) + p.z * cos(f));
          q += vec3(cos(a) * r, 27.0 + who * 1.1 + sin(t * 0.3 + who) * 1.5, sin(a) * r);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
        }`,
      fragmentShader: `uniform vec3 colour; void main(){ gl_FragColor = vec4(colour, 1.0); }`,
    });
    return { geo: g, mat };
  }, [count, colour, size]);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useFrame(({ clock }) => void (mat.uniforms.t.value = clock.elapsedTime));
  return <mesh position={at as [number, number, number]} geometry={geo} material={mat} frustumCulled={false} raycast={() => null} userData={{ noCam: true, noFade: true }} />;
}
