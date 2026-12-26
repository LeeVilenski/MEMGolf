// Smooth bodies for animals: a skin stretched over a row of ovals.
import * as THREE from "three";

/** An oval on the way along: how high and how far forward its middle is, half its width and half its depth. */
export type Oval = [y: number, z: number, w: number, h: number];

/**
 * A skin over `ovals`, tail to nose (or top to bottom). The spine runs in the
 * y-z plane and each oval is square on to it, so it does for necks, legs and
 * curled tails as well as for bodies. `paint` gives each point its colour (use
 * it with paintedToon()): `along` is 0..1, `up` is -1 underneath to 1 on top.
 */
export function loft(ovals: Oval[], { long = 24, round = 14, paint }: { long?: number; round?: number; paint?: (along: number, up: number, side: number) => THREE.Color } = {}) {
  const spine = new THREE.CatmullRomCurve3(ovals.map(([y, z]) => new THREE.Vector3(0, y, z)));
  const size = new THREE.CatmullRomCurve3(ovals.map(([, , w, h]) => new THREE.Vector3(w, h, 0)));
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= long; i++) {
    const u = i / long;
    const p = spine.getPoint(u);
    const t = spine.getTangent(u);
    const s = size.getPoint(u);
    const [w, h] = [Math.max(0.0005, s.x), Math.max(0.0005, s.y)];
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const [c, k] = [Math.cos(a), Math.sin(a)];
      pos.push(c * w, p.y + k * h * t.z, p.z - k * h * t.y);
      uv.push(j / round, u);
      paint?.(u, k, c).toArray(col, col.length);
      if (i < long && j < round) {
        const q = i * (round + 1) + j;
        idx.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (paint) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // The seam's two edges are lit alike.
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i <= long; i++) {
    const [a, b] = [i * (round + 1), i * (round + 1) + round];
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

const made = new Map<string, THREE.BufferGeometry>();
/** Built the first time it's asked for, and shared from then on. */
export function once(key: string, make: () => THREE.BufferGeometry) {
  let g = made.get(key);
  if (!g) made.set(key, (g = make()));
  return g;
}
