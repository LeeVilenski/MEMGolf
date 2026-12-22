"use client";

// Scenery that never moves, drawn cheaply. A pint, a chair or a wall of bottles
// is built from many little meshes, and each one drawn separately costs the
// phone a draw call. <Static> builds its children once, melts them down into as
// few meshes as it can (one per material; every plain toon colour shares a
// single one, painted into its vertices) and draws those instead.
//
// Only for things that stay put: nothing inside may animate, change or use a
// ref after it is first drawn. (The whole <Static> can be moved about, by a
// group around it.)
import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { isPlainToon, paintedToon } from "./materials";

const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();

/** One mesh's triangles, moved into the baked group's space with a colour per vertex if `paint`. */
interface Part {
  g: THREE.BufferGeometry;
  m: THREE.Matrix4;
  paint: THREE.Color | null;
}

function merge(parts: Part[], painted: boolean) {
  let verts = 0;
  let tris = 0;
  for (const { g } of parts) {
    verts += g.attributes.position.count;
    tris += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(verts * 3);
  const nor = new Float32Array(verts * 3);
  const uv = painted ? null : new Float32Array(verts * 2);
  const col = painted ? new Float32Array(verts * 3) : null;
  const idx = verts > 65535 ? new Uint32Array(tris) : new Uint16Array(tris);
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let vo = 0;
  let io = 0;
  for (const { g, m, paint } of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const t = g.attributes.uv;
    nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(pos, (vo + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(nor, (vo + i) * 3);
      if (uv && t) {
        uv[(vo + i) * 2] = t.getX(i);
        uv[(vo + i) * 2 + 1] = t.getY(i);
      }
      if (col && paint) paint.toArray(col, (vo + i) * 3);
    }
    // A mirrored piece (negative scale) needs its triangles turned back the right way round.
    const flip = m.determinant() < 0;
    const count = g.index ? g.index.count : p.count;
    for (let i = 0; i < count; i++) {
      const k = flip ? i - (i % 3) + (2 - (i % 3)) : i;
      idx[io + i] = vo + (g.index ? g.index.getX(k) : k);
    }
    vo += p.count;
    io += count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  if (uv) out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

/** Can this mesh be melted in with others? (See-through ones must stay separate, to be drawn back to front; flat pictures on the floor needn't.) */
function meltable(o: THREE.Mesh) {
  if ((o as THREE.SkinnedMesh).isSkinnedMesh || (o as unknown as THREE.InstancedMesh).isInstancedMesh) return false;
  if (Array.isArray(o.material) || o.renderOrder) return false;
  const m = o.material;
  if ((m.transparent && !m.userData.decal) || m.vertexColors || (m as THREE.ShaderMaterial).isShaderMaterial) return false;
  const { index, drawRange, morphAttributes, attributes } = o.geometry;
  return !Object.keys(morphAttributes).length && drawRange.start === 0 && drawRange.count === Infinity && !!attributes.position && (index ?? attributes.position).count % 3 === 0;
}

/** Everything drawn under `root`, melted down. Lights are kept only if asked for. */
function bake(root: THREE.Object3D, lights: boolean) {
  root.updateWorldMatrix(true, true);
  _inv.copy(root.matrixWorld).invert();
  const out = new THREE.Group();
  const batches = new Map<string, { parts: Part[]; mat: THREE.Material; cast: boolean; receive: boolean; painted: boolean }>();
  const keep = (o: THREE.Object3D) => {
    const c = o.clone(false);
    _m.multiplyMatrices(_inv, o.matrixWorld).decompose(c.position, c.quaternion, c.scale);
    out.add(c);
  };
  const walk = (o: THREE.Object3D) => {
    if (!o.visible && o !== root) return;
    // Something placed nowhere (a divide by zero) can't be drawn, and mustn't spoil the rest.
    if (!Number.isFinite(o.matrixWorld.determinant())) return;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      if (!meltable(mesh)) keep(mesh);
      else {
        const mat = mesh.material as THREE.Material;
        const painted = isPlainToon(mat);
        const key = `${painted ? "painted" : mat.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`;
        let b = batches.get(key);
        if (!b) batches.set(key, (b = { parts: [], mat: painted ? paintedToon() : mat, cast: mesh.castShadow, receive: mesh.receiveShadow, painted }));
        b.parts.push({ g: mesh.geometry, m: new THREE.Matrix4().multiplyMatrices(_inv, mesh.matrixWorld), paint: painted ? (mat as THREE.MeshToonMaterial).color : null });
      }
    } else if ((o as THREE.Light).isLight ? lights : (o as THREE.Sprite).isSprite || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) keep(o);
    for (const c of o.children) walk(c);
  };
  walk(root);
  const made: THREE.BufferGeometry[] = [];
  for (const b of batches.values()) {
    const g = merge(b.parts, b.painted);
    made.push(g);
    const mesh = new THREE.Mesh(g, b.mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    out.add(mesh);
  }
  for (const c of out.children) {
    c.matrixAutoUpdate = false;
    c.updateMatrix();
  }
  return { group: out, free: () => made.forEach((g) => g.dispose()) };
}

type Baked = ReturnType<typeof bake>;

export function Static({ children }: { children: ReactNode }) {
  const root = useRef<THREE.Group>(null);
  const [baked, setBaked] = useState<Baked | null>(null);
  // Before the first paint, so the loose pieces are never drawn at all.
  useLayoutEffect(() => {
    if (!baked && root.current) setBaked(bake(root.current, true));
  }, [baked]);
  useLayoutEffect(() => baked?.free, [baked]);
  return baked ? <primitive object={baked.group} /> : <group ref={root}>{children}</group>;
}

/** A component whose every use is <Static>. Its props must be plain data: it is built again if they change. */
export function asStatic<P extends object>(View: ComponentType<P>) {
  return function StaticView(props: P) {
    return (
      <Static key={JSON.stringify(props)}>
        <View {...props} />
      </Static>
    );
  };
}

/**
 * A still picture of something live: built unseen, given a few frames for its
 * parts to find their places, then baked and thrown away, so none of its
 * animation, physics or lights go on costing anything.
 */
export function StillLife({ children }: { children: ReactNode }) {
  const root = useRef<THREE.Group>(null);
  const frames = useRef(0);
  const [baked, setBaked] = useState<Baked | null>(null);
  useFrame(() => {
    if (!baked && root.current && ++frames.current > 3) setBaked(bake(root.current, false));
  });
  useLayoutEffect(() => baked?.free, [baked]);
  return baked ? (
    <primitive object={baked.group} />
  ) : (
    <group ref={root} visible={false}>
      {children}
    </group>
  );
}
