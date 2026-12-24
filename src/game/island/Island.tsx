"use client";

// Mulligan's Island itself: the sea, the shore, the jungle and the volcano, and
// what's out in the bay. All of it is where holes/island/plan.ts puts it,
// whichever hole you're on.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GROUND_Y } from "../constants";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { useGame } from "../store";
import { holeBox } from "../Course";
import { COAST, LAGOON, RIVER, RIVER_WIDTH, VOLCANO } from "../holes/island/plan";
import { ISLAND } from "../holes/island";
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import { plankTexture, repeated, waterTexture } from "../textures";
import { drawnBack } from "./clock";
import { watching } from "../online/role";
import { islandFx, islandLive } from "./fx";
import type { IslandLook } from "./look";
import { Bit, Blob, Log, Palm, Rock, Tube, canopyFar, leafyMaterial, sprig } from "./parts";
import { SKIM, atSea, inPoly } from "./rules";
import { driftwoodTexture, lavaRockTexture, riverbedTexture } from "./textures";

const still = { noCam: true, noFade: true };
/** The sea's level (the course is at 0). */
const SEA = -0.13;

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Strips running outward from (or, for a hole in the ground, into) an outline: each ring is a distance out and a height, with a colour and how solid it is. */
function skirt(line: Vec2[], rings: { out: number; y: number; c: THREE.Color; a: number }[], inward = false) {
  let area = 0;
  line.forEach(([x, z], i) => {
    const [x2, z2] = line[(i + 1) % line.length];
    area += x * z2 - x2 * z;
  });
  const s = (Math.sign(area) || 1) * (inward ? -1 : 1);
  const n = line.length;
  const v: number[] = [];
  const col: number[] = [];
  const ix: number[] = [];
  line.forEach((p, i) => {
    const a = line[(i - 1 + n) % n];
    const b = line[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (s * (b[1] - a[1])) / l;
    const nz = (-s * (b[0] - a[0])) / l;
    for (const r of rings) {
      v.push(p[0] + nx * r.out, r.y, p[1] + nz * r.out);
      col.push(r.c.r, r.c.g, r.c.b, r.a);
    }
  });
  const m = rings.length;
  for (let i = 0; i < n; i++)
    for (let k = 0; k + 1 < m; k++) {
      const a = i * m + k;
      const b = ((i + 1) % n) * m + k;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** The bit of sea with the shallows painted on. */
const NEAR = { x: -170, z: -312, size: 390 };
/** A sheet of sea with the island cut out of it (or it'd show in the bottom of the cups). */
function seaSheet(x: number, z: number, size: number) {
  const shape = new THREE.Shape([[x, z], [x + size, z], [x + size, z + size], [x, z + size]].map(([a, b]) => new THREE.Vector2(a, -b)));
  shape.holes.push(new THREE.Path(COAST.map(([a, b]) => new THREE.Vector2(Math.max(x + 0.1, Math.min(x + size - 0.1, a)), -Math.max(z + 0.1, Math.min(z + size - 0.1, b))))));
  const g = new THREE.ShapeGeometry(shape);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x) / size, 1 - (-uv.getY(i) - z) / size);
  g.rotateX(-Math.PI / 2);
  return g;
}
/** How see-through the shallows are: strongest at the shore, fading out to sea. */
function shallowsMap() {
  const n = 1536;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d")!;
  const k = n / NEAR.size;
  g.beginPath();
  COAST.forEach(([x, z]) => g.lineTo((x - NEAR.x) * k, (z - NEAR.z) * k));
  g.closePath();
  g.lineJoin = "round";
  g.strokeStyle = "rgba(255,255,255,0.055)";
  for (let w = 26; w > 0.5; w -= 1) {
    g.lineWidth = w * 2 * k;
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function Sea({ look }: { look: IslandLook }) {
  const level = useRef<THREE.Group>(null);
  const { wide, close, bed, pool, deep, ripples, sand, soft, foam, foamMat } = useMemo(() => {
    const shore = new THREE.Color("#d9ab6c");
    const under = new THREE.Color("#a98a62");
    const map = repeated(waterTexture(), 1 / 7, 1 / 7);
    const white = new THREE.Color("#ffffff");
    return {
      wide: seaSheet(-410, -430, 900),
      close: seaSheet(NEAR.x, NEAR.z, NEAR.size),
      bed: [
        skirt(COAST, [{ out: -0.02, y: GROUND_Y, c: shore, a: 1 }, { out: 0.2, y: GROUND_Y - 0.07, c: shore, a: 1 }, { out: 5, y: -0.55, c: shore, a: 1 }, { out: 16, y: -2.4, c: under, a: 1 }]),
        skirt(LAGOON, [{ out: -0.02, y: GROUND_Y, c: shore, a: 1 }, { out: 0.3, y: GROUND_Y - 0.12, c: shore, a: 1 }, { out: 4.4, y: -1, c: new THREE.Color("#5b87a0"), a: 1 }], true),
      ],
      pool: new THREE.ShapeGeometry(new THREE.Shape(LAGOON.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2),
      foam: [skirt(COAST, [{ out: -0.1, y: 0, c: white, a: 0.85 }, { out: 0.35, y: 0, c: white, a: 0.5 }, { out: 0.8, y: 0, c: white, a: 0 }]), skirt(LAGOON, [{ out: -0.1, y: 0, c: white, a: 0.75 }, { out: 0.4, y: 0, c: white, a: 0 }], true)],
      foamMat: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      deep: new THREE.MeshBasicMaterial({ color: look.deep, transparent: true, opacity: 0.8, depthWrite: false }),
      ripples: new THREE.MeshBasicMaterial({ map, color: "#ffffff", transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending }),
      sand: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      soft: new THREE.MeshBasicMaterial({ map: shallowsMap(), color: look.shallows, transparent: true, depthWrite: false }),
    };
  }, [look]);
  const lagoon = useMemo(() => new THREE.MeshBasicMaterial({ color: look.shallows, transparent: true, opacity: 0.8, depthWrite: false }), [look]);
  useEffect(() => () => [...bed, ...foam, wide, close, pool, deep, ripples, sand, soft, foamMat, lagoon].forEach((x) => x.dispose()), [wide, close, bed, foam, pool, deep, ripples, sand, soft, foamMat, lagoon]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ripples.map!.offset.set(t * 0.012, Math.sin(t * 0.25) * 0.05);
    // Out it goes, before the big one.
    if (level.current) level.current.position.y = SEA - drawnBack(gameRefs.physTime) * 0.16 + Math.sin(t * 0.9) * 0.008;
  });
  return (
    <group userData={still}>
      {bed.map((g, i) => (
        <mesh key={i} geometry={g} material={sand} />
      ))}
      <mesh geometry={wide} position={[0, -1, 0]} material={toon("#5b87a0")} />
      <group ref={level} position={[0, SEA, 0]}>
        <mesh geometry={wide} material={deep} renderOrder={-1} />
        <mesh geometry={close} material={soft} position={[0, 0.006, 0]} />
        <mesh geometry={wide} position={[0, 0.012, 0]} material={ripples} renderOrder={1} />
        <mesh geometry={foam[0]} material={foamMat} position={[0, 0.02, 0]} renderOrder={1} />
      </group>
      <mesh geometry={pool} material={lagoon} position={[0, SEA + 0.03, 0]} />
      <mesh geometry={foam[1]} material={foamMat} position={[0, SEA + 0.04, 0]} renderOrder={1} />
    </group>
  );
}

/** Rings where something's gone in, or skipped. */
function Splashes() {
  const rings = useRef<(THREE.Group | null)[]>([]);
  const m = useMemo(() => Array.from({ length: 6 }, () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, side: THREE.DoubleSide })), []);
  useFrame(() => {
    for (let i = 0; i < 6; i++) {
      const g = rings.current[i];
      const s = islandFx.splashes[i];
      const t = s ? gameRefs.physTime - s.t : 9;
      if (!g) continue;
      g.visible = t >= 0 && t < 1.1;
      if (!g.visible || !s) continue;
      const k = (0.25 + t * 1.3) * (s.big ? 1.6 : 1);
      g.position.set(s.x, SEA + 0.09, s.z);
      g.scale.set(k, 1, k);
      m[i].opacity = 0.9 * (1 - t / 1.1);
      g.children.slice(1).forEach((d, j) => d.position.set(Math.cos(j * 1.05) * 0.5, Math.max(-0.2, 3.2 * t - 8 * t * t) * (s.big ? 1.4 : 0.8), Math.sin(j * 1.05) * 0.5));
    }
  });
  return (
    <>
      {m.map((mm, i) => (
        <group key={i} ref={(g) => void (rings.current[i] = g)} visible={false} userData={still}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={mm} renderOrder={5}>
            <ringGeometry args={[0.42, 0.52, 28]} />
          </mesh>
          {Array.from({ length: 6 }, (_, j) => (
            <mesh key={j} material={mm}>
              <sphereGeometry args={[0.05, 6, 5]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

/** Now and then a pebble goes skipping across the lagoon all by itself, just the way a ball would. */
function Pebble() {
  const g = useRef<THREE.Mesh>(null);
  const last = useRef(-1);
  const hops = useMemo(() => [[41.4, 24.1], [45.2, 26.5], [48.4, 28.5], [50.8, 30.1]] as Vec2[], []);
  useFrame(() => {
    if (!g.current) return;
    const t = (gameRefs.physTime + 6) % 11;
    const u = t / 0.34;
    const i = Math.floor(u);
    g.current.visible = i < hops.length - 1;
    if (i !== last.current && i < hops.length) {
      if (i > 0 && useGameQuiet()) islandFx.splashes = [...islandFx.splashes.slice(-5), { x: hops[i][0], z: hops[i][1], t: gameRefs.physTime, big: false }];
      last.current = i;
    }
    if (i >= hops.length - 1) return;
    const k = u - i;
    const [a, b] = [hops[i], hops[i + 1]];
    g.current.position.set(a[0] + (b[0] - a[0]) * k, SEA + 0.1 + Math.sin(k * Math.PI) * 0.3, a[1] + (b[1] - a[1]) * k);
  });
  return (
    <mesh ref={g} scale={[1, 0.45, 1]} material={toon("#5f6b73")} userData={still}>
      <sphereGeometry args={[0.1, 8, 6]} />
    </mesh>
  );
}
/** (Not while a ball's skipping itself.) */
const useGameQuiet = () => {
  const v = gameRefs.ball?.linvel();
  return !v || Math.hypot(v.x, v.z) < SKIM.min * 0.5;
};

/** The fin. Round and round. */
function Fin() {
  const g = useRef<THREE.Group>(null);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.3, 0);
    s.quadraticCurveTo(-0.05, 0.42, 0.26, 0.55);
    s.quadraticCurveTo(0.14, 0.25, 0.26, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 1 });
    e.translate(0, 0, -0.025);
    return e;
  }, []);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const a = clock.elapsedTime * 0.55;
    g.current.position.set(45.6 + Math.cos(a) * 3.3, SEA - 0.06, 27 + Math.sin(a) * 4.2);
    g.current.rotation.y = Math.atan2(-Math.cos(a) * 4.2, -Math.sin(a) * 3.3) + Math.PI;
  });
  return (
    <group ref={g} userData={still}>
      <mesh geometry={shape} material={toon("#6b7f8c")} castShadow />
      <mesh position={[0.1, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#e9fbf8")}>
        <ringGeometry args={[0.32, 0.38, 20]} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ inland

/** The volcano, with the jungle climbing its skirts. */
function Volcano() {
  const puffs = useRef<THREE.Group>(null);
  const smoke = useMemo(() => new THREE.MeshLambertMaterial({ color: "#e9dcd8", transparent: true, opacity: 0.85, fog: false }), []);
  const body = useMemo(() => {
    const g = new THREE.LatheGeometry([[0, 47], [6, 46], [8.5, 51], [10.5, 50], [15, 41], [23, 28], [36, 14], [54, 3], [64, -2]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = 1 + 0.07 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + 1);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + Math.sin(a * 5) * (p.getY(i) > 40 ? 0.8 : 0), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(({ clock }) => {
    puffs.current?.children.forEach((c, i) => {
      const u = (clock.elapsedTime * 0.03 + i / 7) % 1;
      c.position.set(u * 22 + Math.sin(u * 9 + i) * 2, 48 + u * 34, 0);
      c.scale.setScalar(3 + u * 9 * (1 - u * 0.55));
    });
  });
  return (
    <group position={[VOLCANO.x, 0, VOLCANO.z]} userData={still}>
      <mesh geometry={body} material={toonMap(repeated(lavaRockTexture(), 8, 1))} />
      <mesh position={[0, 47.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7, 20]} />
        <meshBasicMaterial color="#ff7a3a" />
      </mesh>
      <group ref={puffs}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} material={smoke}>
            <sphereGeometry args={[1, 12, 9]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const HOLES = ISLAND.map(holeBox);
const onHole = (x: number, z: number, m: number) => HOLES.some((b) => x > b.x1 - m && x < b.x2 + m && z > b.z1 - m && z < b.z2 + m);

/** Within reach of anything that's part of a hole. */
const onLane = (x: number, z: number) =>
  ISLAND.slice(6).some((h) =>
    h.pieces.some((p) => {
      if (p.kind === "floor" && p.shape) return inPoly(p.shape, x, z) || p.shape.some(([a, b], i) => near(x, z, a, b, ...p.shape![(i + 1) % p.shape!.length], 0.9));
      if (p.kind === "strip") return near(x, z, p.from[0], p.from[2], p.to[0], p.to[2], 3);
      if (p.kind === "python") return p.body.some(([a, b], i) => near(x, z, a, b, ...p.body[Math.min(i + 1, p.body.length - 1)], 1.2));
      return "at" in p && typeof p.at[0] === "number" && p.at.length === 3 && Math.hypot(x - p.at[0], z - (p.at as Vec3)[2]) < 1.6;
    }),
  );
const near = (x: number, z: number, ax: number, az: number, bx: number, bz: number, m: number) => {
  const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
  const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
  return Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u) < m;
};

/** On the river (with a margin). */
const onRiver = (x: number, z: number, m: number) => RIVER.some(([a, b], i) => near(x, z, a, b, ...RIVER[Math.min(i + 1, RIVER.length - 1)], RIVER_WIDTH / 2 + m));

/** The river, down from the volcano and out to sea. (Where it's played across, that hole draws the water itself, over the top of this.) */
function Brook() {
  const { bed, stones, water, foam, bedMat, stoneMat, waterMat, foamMat } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
    const strip = (from: number, to: number, y: number) => {
      const n = 80;
      const v: number[] = [];
      const uv: number[] = [];
      const ix: number[] = [];
      for (let i = 0; i <= n; i++) {
        const p = curve.getPointAt(i / n);
        const t = curve.getTangentAt(i / n);
        for (const o of [from, to]) {
          v.push(p.x + t.z * o, y, p.z - t.x * o);
          uv.push((i / n) * 12, o / 8);
        }
        if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      return g;
    };
    const h = RIVER_WIDTH / 2;
    return {
      bed: strip(-h - 0.9, h + 0.9, -0.05),
      water: strip(-h, h, -0.032),
      foam: [strip(-h - 0.05, -h + 0.22, -0.02), strip(h - 0.22, h + 0.05, -0.02)],
      stones: strip(-h, h, -0.04),
      stoneMat: new THREE.MeshBasicMaterial({ map: repeated(riverbedTexture(), 1.7, 1), color: "#d8d8d8", side: THREE.DoubleSide }),
      bedMat: new THREE.MeshBasicMaterial({ color: "#b98957", side: THREE.DoubleSide }),
      waterMat: new THREE.MeshBasicMaterial({ map: repeated(waterTexture(), 1, 1), color: "#4fc3c4", transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
      foamMat: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }),
    };
  }, []);
  useEffect(() => () => [bed, stones, water, ...foam, bedMat, stoneMat, waterMat, foamMat].forEach((x) => x.dispose()), [bed, stones, water, foam, bedMat, stoneMat, waterMat, foamMat]);
  useFrame(({ clock }) => void waterMat.map!.offset.set(-clock.elapsedTime * 0.35, 0));
  return (
    <group userData={still}>
      <mesh geometry={bed} material={bedMat} />
      <mesh geometry={stones} material={stoneMat} />
      <mesh geometry={water} material={waterMat} />
      {foam.map((g, i) => (
        <mesh key={i} geometry={g} material={foamMat} />
      ))}
    </group>
  );
}

/** How high the volcano's skirts are, this far out from the middle. (See Volcano.) */
const skirts = (d: number) => {
  const line = [[23, 28], [36, 14], [54, 3], [64, -2]];
  for (let i = 0; i < 3; i++) {
    const [[a, h], [b, k]] = [line[i], line[i + 1]];
    if (d < b) return Math.max(0, h + ((k - h) * (d - a)) / (b - a));
  }
  return 0;
};

const GREENS = ["#4a9f5e", "#5bb765", "#7cc96c", "#3f8f58"];
/** Treetops and bushes, all in one mesh. */
function tops(spots: { x: number; y?: number; z: number; s: number }[]) {
  const m = new THREE.Object3D();
  const c = new THREE.Color();
  const mesh = new THREE.InstancedMesh(canopyFar, leafyMaterial(), spots.length);
  spots.forEach((p, i) => {
    m.position.set(p.x, (p.y ?? 0) + p.s * 0.45, p.z);
    m.scale.set(p.s, p.s * (0.85 + ((i * 7) % 5) * 0.12), p.s * (0.9 + ((i * 3) % 4) * 0.08));
    m.rotation.set(0, i, 0);
    m.updateMatrix();
    mesh.setMatrixAt(i, m.matrix);
    mesh.setColorAt(i, c.set(GREENS[i % 4]));
  });
  mesh.computeBoundingSphere();
  return mesh;
}

/** The jungle: a wall of green behind the beach, thicker the further in you look, and up the sides of the volcano. */
function Jungle() {
  const meshes = useMemo(() => {
    const r = rng(271);
    const spots: { x: number; y: number; z: number; s: number }[] = [];
    for (let i = 0; i < 5200 && spots.length < 900; i++) {
      // Behind the beach, round the jungle holes, and everywhere else.
      const near = i % 4 > 0;
      const deep = i % 4 > 1;
      const x = deep ? 88 + r() * 58 : near ? -40 + r() * 130 : -70 + r() * 220;
      const z = deep ? -14 - r() * 112 : near ? -9 - r() * r() * 40 : -20 - r() * 150;
      const s = deep ? 1.3 + r() * 1.7 : 1.6 + r() * 2.2 + (near ? 0 : 1.6);
      if (atSea(x, z + 5) || atSea(x + 5, z) || atSea(x - 5, z) || onHole(x, z, s + 1.6) || onRiver(x, z, s + 1)) continue;
      const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
      if (d < 34) continue;
      spots.push({ x, y: skirts(d), z, s });
    }
    // In squares, so the ones behind you aren't drawn.
    const squares = new Map<string, typeof spots>();
    for (const p of spots) {
      const k = `${Math.floor(p.x / 55)}:${Math.floor(p.z / 60)}`;
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k)!.push(p);
    }
    return [...squares.values()].map(tops);
  }, []);
  return (
    <group userData={still}>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <Undergrowth />
    </group>
  );
}

const FLOWERS = ["#ff7f9f", "#ffd34d", "#fff3e0", "#c98cff"];
/** What's growing round the hole you're on, inland: trees further back, then bushes, ferns, flowers and stones up to the walls. */
function Thicket({ hole }: { hole: HoleDef }) {
  const made = useMemo(() => {
    const b = holeBox(hole);
    const r = rng(1 + hole.number * 97);
    const trees: { x: number; y: number; z: number; s: number }[] = [];
    const ferns: { x: number; z: number; s: number; a: number }[] = [];
    const heads: { x: number; z: number; s: number; k: number }[] = [];
    const stones: { x: number; z: number; s: number }[] = [];
    const dry = (x: number, z: number, m: number) => z < -9 && !atSea(x, z) && !atSea(x + m, z) && !atSea(x - m, z) && !atSea(x, z + m) && !atSea(x, z - m) && !onRiver(x, z, m) && Math.hypot(x - VOLCANO.x, z - VOLCANO.z) > 52;
    // (Clear of the scenery a hole brings along itself: the cliffs, the falls and so on.)
    const taken = hole.pieces.flatMap((p) => ("at" in p && Array.isArray(p.at) && p.at.length === 3 ? [p.at as Vec3] : []));
    const W = b.x2 - b.x1;
    const D = b.z2 - b.z1;
    for (let i = 0; i < 1500; i++) {
      const x = b.x1 - 20 + r() * (W + 40);
      const z = b.z1 - 20 + r() * (D + 40);
      const kind = r();
      const size = r();
      const out = Math.max(b.x1 - x, x - b.x2, b.z1 - z, z - b.z2);
      if (kind < 0.45) {
        const s = out > 9 ? 1.4 + size * 1.9 : 0.5 + size * 0.6;
        if (trees.length > 170 || out < (s > 1.3 ? 6 : 2) + s || onHole(x, z, s + 1.2) || !dry(x, z, s + 1)) continue;
        trees.push({ x, y: 0, z, s });
        continue;
      }
      if (!dry(x, z, 0.8) || onLane(x, z) || taken.some((p) => Math.hypot(p[0] - x, p[2] - z) < 2)) continue;
      if (kind < 0.7) ferns.length < 130 && ferns.push({ x, z, s: 0.3 + size * 0.5, a: r() * 7 });
      else if (kind < 0.9) for (let k = 0; k < 4; k++) heads.push({ x: x + (r() - 0.5) * 0.9, z: z + (r() - 0.5) * 0.9, s: 0.05 + r() * 0.05, k: i });
      else stones.push({ x, z, s: 0.12 + size * size * 0.5 });
    }
    const m = new THREE.Object3D();
    const c = new THREE.Color();
    const frill = new THREE.InstancedMesh(sprig, toon("#55ab54"), ferns.length * 6);
    ferns.forEach((p, i) => {
      for (let j = 0; j < 6; j++) {
        m.position.set(p.x, GROUND_Y - 0.02, p.z);
        m.rotation.set(-0.7, p.a + (j / 6) * Math.PI * 2, 0, "YXZ");
        m.scale.set(p.s * 0.8, p.s, p.s * 0.55);
        m.updateMatrix();
        frill.setMatrixAt(i * 6 + j, m.matrix);
      }
    });
    const dot = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshToonMaterial({ gradientMap: toonGradient() }), heads.length);
    m.rotation.set(0, 0, 0);
    heads.forEach((p, i) => {
      m.position.set(p.x, GROUND_Y + 0.1 + p.s, p.z);
      m.scale.set(p.s, p.s * 0.6, p.s);
      m.updateMatrix();
      dot.setMatrixAt(i, m.matrix);
      dot.setColorAt(i, c.set(FLOWERS[p.k % 4]));
    });
    const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), toon("#9b8b84"), stones.length);
    stones.forEach((p, i) => {
      m.position.set(p.x, GROUND_Y + p.s * 0.2, p.z);
      m.rotation.set(0.2, i, 0.1);
      m.scale.set(p.s, p.s * 0.7, p.s);
      m.updateMatrix();
      rubble.setMatrixAt(i, m.matrix);
    });
    const all = [tops(trees), frill, dot, rubble];
    all.forEach((x) => {
      if (x !== dot) x.castShadow = x.receiveShadow = true;
      x.computeBoundingSphere();
    });
    return { all, dot, rubble };
  }, [hole]);
  useEffect(
    () => () => {
      made.all.forEach((x) => x.dispose());
      made.dot.geometry.dispose();
      (made.dot.material as THREE.Material).dispose();
      made.rubble.geometry.dispose();
    },
    [made],
  );
  return (
    <group userData={still}>
      {made.all.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </group>
  );
}

/** Ferns and grass between the trees, wherever it's green. */
function Undergrowth() {
  const meshes = useMemo(() => {
    const r = rng(613);
    const m = new THREE.Object3D();
    const spots: { x: number; z: number; s: number; a: number }[] = [];
    for (let i = 0; i < 2400 && spots.length < 420; i++) {
      const x = 84 + r() * 60;
      const z = -10 - r() * 112;
      if (atSea(x, z) || onRiver(x, z, 1.4)) continue;
      // (Tucked in between the lanes, but never on them.)
      if (onLane(x, z)) continue;
      spots.push({ x, z, s: 0.35 + r() * 0.5, a: r() * 7 });
    }
    return ["#3f9a4c", "#6cc05a"].map((c, k) => {
      const mine = spots.filter((_, i) => i % 2 === k);
      const mesh = new THREE.InstancedMesh(sprig, toon(c), mine.length * 6);
      mine.forEach((p, i) => {
        for (let j = 0; j < 6; j++) {
          m.position.set(p.x, GROUND_Y - 0.02, p.z);
          m.rotation.set(-0.7, p.a + (j / 6) * Math.PI * 2, 0, "YXZ");
          m.scale.set(p.s * 0.8, p.s, p.s * 0.55);
          m.updateMatrix();
          mesh.setMatrixAt(i * 6 + j, m.matrix);
        }
      });
      mesh.computeBoundingSphere();
      return mesh;
    });
  }, []);
  return meshes.map((m, i) => <primitive key={i} object={m} />);
}

// x, z, height, lean, which way it leans
const PALMS: [number, number, number, number, number][] = [
  [4.6, 2.2, 5.2, 0.7, -0.4], [-3.2, 3.6, 6, 0.5, 3.6], [27.6, 3.4, 5.4, 0.7, 2.6], [23.8, -3.2, 6.4, 0.4, 1], [10, -4, 6.6, 0.5, 2],
  [40.2, 13.2, 5, 0.6, -0.8], [57.6, 4, 5.8, 0.6, -0.5], [51, 14.2, 5.4, 0.7, 0.6], [26.2, -5.4, 6.6, 0.4, 2.2], [47.4, -6.4, 6, 0.4, 1.4],
  [58.6, 22, 5.6, 0.8, 0.3], [45, 18, 4.8, 0.7, 2.4], [55.4, 17.6, 6.2, 0.5, 1], [34.4, -8, 7, 0.3, 0], [-9, -4, 7, 0.5, 2.2], [64.4, 9, 6.4, 0.6, 5.6], [70, 1, 7, 0.4, 0],
  [77, 14.5, 5.4, 0.6, -1.2], [86.6, 14, 6, 0.5, -0.6], [84.6, 5.4, 6.6, 0.5, 2], [100, 24.6, 5.6, 0.7, -1.4], [111, 25.4, 6.2, 0.6, -1.7], [125.4, 9, 6, 0.6, -0.4], [128, -3, 6.8, 0.5, -0.2],
  // In the jungle, tall.
  [97.6, -22, 8.6, 0.3, 1], [112, -26.6, 9, 0.2, 3], [131, -20, 8.4, 0.3, 5], [96.6, -36, 9, 0.2, 2], [132, -44, 8.8, 0.25, 0.6], [97, -58, 9, 0.2, 4], [131, -60, 9, 0.3, 1], [96, -78, 8.6, 0.2, 0], [127, -84, 9, 0.3, 2], [92, -88, 8.4, 0.3, 5], [108, -110, 9.4, 0.2, 3],
];

function Shore({ hole }: { hole: HoleDef }) {
  const box = useMemo(() => holeBox(hole), [hole]);
  const close = (x: number, z: number) => x > box.x1 - 7 && x < box.x2 + 7 && z > box.z1 - 5 && z < box.z2 + 8;
  const palm = ([x, z, h, l, a]: (typeof PALMS)[number]) => <Palm key={`${x}:${z}`} at={[x, GROUND_Y, z]} h={h} lean={l} turn={a} />;
  // (One material, so they all melt down into one mesh.)
  const stick = useMemo(() => toonMap(driftwoodTexture()), []);
  const bits = useMemo(() => {
    const r = rng(83);
    const out: { x: number; z: number; r: number; k: number }[] = [];
    for (let i = 0; i < 900 && out.length < 90; i++) {
      const x = -16 + r() * 146;
      const z = -7 + r() * 46;
      if (atSea(x, z) || onHole(x, z, 0.9)) continue;
      out.push({ x, z, r: 0.12 + r() * r() * 0.5, k: i });
    }
    return out;
  }, []);
  return (
    <>
      <group userData={still}>
        <Static>{PALMS.filter(([x, z]) => !close(x, z)).map(palm)}</Static>
        <Static>
          {bits.map((b) => (b.k % 4 ? <Rock key={b.k} at={[b.x, GROUND_Y + b.r * 0.2, b.z]} r={b.r} turn={b.k} c={b.k % 3 ? "#9b8b84" : "#b4a396"} /> : <Tube key={b.k} at={[b.x, GROUND_Y + 0.07, b.z]} r={0.08 + b.r * 0.1} h={0.7 + b.r * 2} rot={[Math.PI / 2, 0, b.k]} c={stick} n={8} />))}
          {/* Black rocks off the point. */}
          {([[30, 26.5, 1], [28.6, 29.5, 1.5], [62.5, 34, 1.3], [66, 30, 1.8], [-9, 19, 1.4], [27.4, 32, 0.7]] as const).map(([x, z, s]) => (
            <Rock key={x} at={[x, -0.3, z]} r={s} c="#5f5a66" scale={[1, 0.9, 1]} turn={x} />
          ))}
        </Static>
      </group>
      {PALMS.filter(([x, z]) => close(x, z)).map((p) => (
        <group key={`${p[0]}:${p[1]}`} userData={{ fade: true, noCam: true }}>
          <Static>{palm(p)}</Static>
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ out in the bay

/** Next to where you wake up: somebody's half-built raft (the eighteenth ends on it). */
function Raft() {
  return (
    <group position={[-4.4, -0.02, 13.4]} rotation={[0, 0.35, 0]} userData={still}>
      <Static>
        {[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((z) => (
          <Log key={z} at={[0, 0.05, z]} r={0.18} l={3 + Math.sin(z * 9) * 0.25} />
        ))}
        {[-0.9, 0.9].map((x) => (
          <Bit key={x} at={[x, 0.27, 0]} size={[0.16, 0.1, 2.3]} c="#d8c08a" />
        ))}
        <Tube at={[0, 1.2, 0]} r={0.05} r2={0.07} h={2.2} c="#9a6c42" n={7} />
        <Bit at={[0.32, 2, 0]} size={[0.62, 0.42, 0.03]} c="#ff6a5a" />
      </Static>
    </group>
  );
}

function Gulls() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((b, i) => {
      const a = clock.elapsedTime * (0.16 + i * 0.02) + i * 1.9;
      const R = 9 + i * 2;
      b.position.set(56 + Math.cos(a) * R, 6 + i * 0.9 + Math.sin(a * 3) * 0.8, 52 + Math.sin(a) * R);
      b.rotation.y = -a;
      const flap = Math.sin(clock.elapsedTime * 7 + i * 2) * 0.35 * (Math.sin(a * 5) > 0 ? 1 : 0.15);
      b.children[1].rotation.z = 0.25 + flap;
      b.children[2].rotation.z = -0.25 - flap;
    });
  });
  const wing = (k: number) => (
    <group>
      <mesh position={[k * 0.48, 0, 0]} material={toon("#eef2f5")}>
        <boxGeometry args={[0.95, 0.04, 0.28]} />
      </mesh>
    </group>
  );
  return (
    <group ref={g} userData={still}>
      {Array.from({ length: 5 }, (_, i) => (
        <group key={i}>
          <Blob at={[0, 0, 0]} r={0.2} c="#ffffff" scale={[0.7, 0.7, 1.9]} />
          {wing(1)}
          {wing(-1)}
        </group>
      ))}
    </group>
  );
}

/** The sun, where the look puts it, and the shine round it. */
function Sun({ look }: { look: IslandLook }) {
  const [disc, glow] = useMemo(() => {
    const paint = (stops: [number, string][]) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d")!;
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      stops.forEach(([k, s]) => g.addColorStop(k, s));
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    };
    const opts = { transparent: true, fog: false, depthWrite: false, toneMapped: false } as const;
    return [
      new THREE.SpriteMaterial({ map: paint([[0, "#fff"], [0.9, "#fff"], [1, "rgba(255,255,255,0)"]]), color: look.disc.colour, ...opts }),
      new THREE.SpriteMaterial({ map: paint([[0, "rgba(255,255,255,0.6)"], [0.4, "rgba(255,255,255,0.18)"], [1, "rgba(255,255,255,0)"]]), color: look.horizon, blending: THREE.AdditiveBlending, ...opts }),
    ];
  }, [look]);
  const at = look.disc.at as Vec3;
  return (
    <group userData={still}>
      <sprite position={at} scale={[look.disc.size * 5, look.disc.size * 5, 1]} material={glow} renderOrder={-1} />
      <sprite position={at} scale={[look.disc.size, look.disc.size, 1]} material={disc} renderOrder={-1} />
    </group>
  );
}

/** A new hole: nobody's awake, nothing's dug, and there's a new map. */
function useFreshHole(hole: HoleDef) {
  const turn = useGame((s) => s.turnId);
  const reset = useGame((s) => s.resetId);
  useLayoutEffect(() => {
    // (Online, whoever's turn it is picks for everybody.)
    if (watching(useGame.getState())) return;
    islandLive.digs = [];
    islandLive.python = islandLive.croc = islandLive.block = -1;
    islandLive.fallen = [];
    islandLive.spot = Math.floor(Math.random() * 3);
    islandFx.event = null;
    islandFx.knocks = {};
  }, [hole, reset]);
  useLayoutEffect(() => void (islandLive.turn = turn), [turn]);
}

export default function Island({ hole, look }: { hole: HoleDef; look: IslandLook }) {
  useFreshHole(hole);
  return (
    <group>
      <Sun look={look} />
      <Sea look={look} />
      <Splashes />
      <Volcano />
      <Jungle />
      <Thicket key={`thicket:${hole.id}`} hole={hole} />
      <Brook />
      <Shore key={hole.id} hole={hole} />
      <Pebble />
      <Fin />
      <Raft />
      <Gulls />
    </group>
  );
}
