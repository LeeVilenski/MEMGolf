"use client";

// Where things meet the ground: a soft darkening of the floor along the foot of
// every wall and round every post, and tufts of grass growing up outside. Each
// is one mesh for the whole hole, made from the layout when it loads, and
// neither is solid.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { courseBelow, pointInPoly, terrainY } from "./ballRules";
import { GROUND_Y } from "./constants";
import { gfx } from "./gfx";
import { COAST, LAGOON } from "./holes/island/plan";
import type { HoleDef, Vec2, WallPiece } from "./holes/types";
import { toonGradient } from "./materials";

/** How far out from a wall it's dark, and how dark right at the foot of it. */
const REACH = 0.34;
const DARK = 0.42;

function shadeOf(hole: HoleDef) {
  const v: number[] = [];
  const a: number[] = [];
  /** Four corners on the floor (the first two against the wall), if there is floor there at about the wall's height. */
  const patch = (foot: number, near1: Vec2, near2: Vec2, far1: Vec2, far2: Vec2) => {
    const ys = [near1, near2, far1, far2].map(([x, z]) => courseBelow(hole, x, z, foot + 0.3));
    if (ys.some((y) => y === null || Math.abs(y - foot) > 0.32)) return;
    const [p, q, r, s] = [near1, near2, far1, far2].map(([x, z], i) => [x, ys[i]! + 0.007, z]);
    v.push(...p, ...q, ...r, ...q, ...s, ...r);
    a.push(1, 1, 0, 1, 0, 0);
  };
  for (const w of hole.pieces) {
    if (w.kind === "wall" && !w.hidden) {
      const [dx, dz] = [w.to[0] - w.from[0], w.to[1] - w.from[1]];
      const l = Math.hypot(dx, dz);
      if (l < 0.05) continue;
      const half = (w.thickness ?? 0.34) / 2;
      const n = Math.max(1, Math.ceil(l / 0.6));
      const y = w.y ?? 0;
      const rise = (w.y2 ?? y) - y;
      for (const side of [-1, 1]) {
        const [nx, nz] = [(-dz / l) * side, (dx / l) * side];
        const at = (t: number, out: number): Vec2 => [w.from[0] + dx * t + nx * out, w.from[1] + dz * t + nz * out];
        for (let i = 0; i < n; i++) {
          const [t1, t2] = [i / n, (i + 1) / n];
          patch(y + rise * ((t1 + t2) / 2), at(t1, half + 0.004), at(t2, half + 0.004), at(t1, half + REACH), at(t2, half + REACH));
        }
      }
    } else if (w.kind === "post" && !w.hidden) {
      const [x, y, z] = w.at;
      const out = w.radius + REACH * 0.8;
      for (let i = 0; i < 14; i++) {
        const [b, c] = [(i / 14) * Math.PI * 2, ((i + 1) / 14) * Math.PI * 2];
        const on = (t: number, r: number): Vec2 => [x + Math.cos(t) * r, z + Math.sin(t) * r];
        patch(y, on(b, w.radius * 0.9), on(c, w.radius * 0.9), on(b, out), on(c, out));
      }
    }
  }
  if (!v.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("dark", new THREE.Float32BufferAttribute(a, 1));
  return g;
}

function Shade({ hole }: { hole: HoleDef }) {
  const geo = useMemo(() => shadeOf(hole), [hole]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        // (It goes with the fog, or it'd be left as dark streaks hanging in it.)
        fog: true,
        uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        vertexShader: `attribute float dark; varying float vD, vFar; void main(){ vD = dark; vec4 v = modelViewMatrix * vec4(position, 1.0); vFar = -v.z; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float fogNear, fogFar; varying float vD, vFar; void main(){ gl_FragColor = vec4(0.05, 0.03, 0.08, vD * vD * ${DARK} * (1.0 - smoothstep(fogNear, fogFar, vFar))); }`,
      }),
    [],
  );
  useEffect(() => () => geo?.dispose(), [geo]);
  useEffect(() => () => mat.dispose(), [mat]);
  // (It never moves, so it's no trouble even on the slowest.)
  return geo && <mesh geometry={geo} material={mat} raycast={() => null} />;
}

/** What grows round the walls, by hole: the colours of it, how tall, and how thick (tufts to a unit of wall). */
function grassOf({ course, number: n, setting }: HoleDef): { colours: string[]; tall: number; thick: number } | null {
  if (course === "wild-west" && setting !== "mine") return { colours: ["#8fa548", "#c2a653", "#a3b255", "#d3b765"], tall: 0.26, thick: 4 };
  if (course === "haunted" && n < 4) return { colours: ["#3e5a3c", "#55704a", "#4a5f58"], tall: 0.32, thick: 3.5 };
  if (course === "island" && (n < 4 || n === 5)) return { colours: ["#a9b75a", "#c8c06c", "#8dab52"], tall: 0.34, thick: 1.8 };
  if (course === "island" && n > 6 && n < 12) return { colours: ["#4f9a3c", "#68b346", "#3f8536"], tall: 0.34, thick: 2.2 };
  return null;
}
const MOST = 700;

function Grass({ hole }: { hole: HoleDef }) {
  const me = useRef<THREE.InstancedMesh>(null);
  const kind = useMemo(() => grassOf(hole), [hole]);
  const tufts = useMemo(() => {
    if (!kind) return [];
    let s = 31 + hole.number;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const out: { at: [number, number, number]; size: number; turn: number; c: string }[] = [];
    const walls = hole.pieces.filter((p): p is WallPiece => p.kind === "wall" && !p.hidden && (p.y ?? 0) < 0.2 && (p.y2 ?? p.y ?? 0) < 0.2);
    for (const w of walls) {
      const [dx, dz] = [w.to[0] - w.from[0], w.to[1] - w.from[1]];
      const l = Math.hypot(dx, dz) || 1;
      for (const side of [-1, 1])
        for (let i = 0; i < l * kind.thick; i++) {
          const t = r();
          const off = side * ((w.thickness ?? 0.34) / 2 + 0.05 + r() ** 2 * 0.5);
          const [x, z] = [w.from[0] + dx * t - (dz / l) * off, w.from[1] + dz * t + (dx / l) * off];
          const [turn, big, c] = [r() * 6.28, 0.6 + r() * 0.7, kind.colours[Math.floor(r() * kind.colours.length)]];
          // It comes up in patches; and only out in the rough, on the level.
          if (Math.sin(x * 0.9 + 1.3) + Math.sin(z * 1.1) + Math.sin((x + z) * 0.37) < -0.5) continue;
          if ([[0, 0], [0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]].some(([a, b]) => courseBelow(hole, x + a, z + b, 99) !== null)) continue;
          if (hole.course === "island" && (!pointInPoly(COAST, x, z) || pointInPoly(LAGOON, x, z))) continue;
          const y = terrainY(hole, x, z);
          if (Math.abs(y - GROUND_Y) > 0.4) continue;
          out.push({ at: [x, y - 0.01, z], size: big, turn, c });
        }
    }
    // (Too many? Thin them evenly.)
    return out.length > MOST ? out.filter((_, i) => i % Math.ceil(out.length / MOST) === 0) : out;
  }, [hole, kind]);
  const { geo, mat, time } = useMemo(() => {
    const v: number[] = [];
    const n: number[] = [];
    const blades = 9;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2 + (i % 2) * 0.4;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const [out, up, w] = [0.12 + (i % 3) * 0.06, 0.75 + ((i * 7) % 5) * 0.08, 0.042];
      // Bent in the middle.
      const [mx, my] = [0.03 + out * 0.35, up * 0.6];
      const p = (o: number, y: number, k: number) => [c * o - s * k, y, s * o + c * k];
      const [b1, b2, m1, m2, top] = [p(0.02, 0, -w), p(0.02, 0, w), p(mx, my, -w * 0.8), p(mx, my, w * 0.8), p(out, up, 0)];
      v.push(...b1, ...b2, ...m2, ...b1, ...m2, ...m1, ...m1, ...m2, ...top);
      // (Lit as if it were the ground it's growing in, or it would be all black and white.)
      for (let k = 0; k < 9; k++) n.push(c * 0.35, 0.93, s * 0.35);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    const time = { value: 0 };
    const mat = new THREE.MeshToonMaterial({ gradientMap: toonGradient(), side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.sway = time;
      sh.vertexShader = sh.vertexShader
        .replace("void main() {", "uniform float sway;\nvarying float vUp;\nvoid main() {")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUp = position.y;\n#ifdef USE_INSTANCING\nfloat bend = position.y * position.y * ( 0.09 * sin( sway * 1.7 + instanceMatrix[3].x * 0.8 + instanceMatrix[3].z * 0.6 ) + 0.03 * sin( sway * 5.0 + instanceMatrix[3].x * 5.0 ) );\ntransformed.xz += vec2( bend, bend * 0.6 );\n#endif");
      // Darker down where it comes out of the ground.
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying float vUp;\nvoid main() {").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 0.55 + 0.55 * vUp;");
    };
    return { geo, mat, time };
  }, []);
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat]);
  useEffect(() => {
    const m = me.current;
    if (!m || !kind) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    tufts.forEach((t, i) => {
      o.position.set(...t.at);
      o.rotation.y = t.turn;
      o.scale.set(t.size * kind.tall * 1.3, t.size * kind.tall, t.size * kind.tall * 1.3);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(t.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [tufts, kind]);
  useFrame(({ clock }) => {
    time.value = clock.elapsedTime;
    if (me.current) me.current.count = Math.round(tufts.length * gfx.lots);
  });
  if (!kind || !tufts.length) return null;
  return <instancedMesh key={tufts.length} ref={me} args={[geo, mat, tufts.length]} receiveShadow raycast={() => null} />;
}

export default function Edges({ hole }: { hole: HoleDef }) {
  return (
    <group userData={{ noCam: true, noFade: true }}>
      <Shade hole={hole} />
      <Grass key={hole.id} hole={hole} />
    </group>
  );
}
