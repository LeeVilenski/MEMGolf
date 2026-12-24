"use client";

// Which way the green falls: when you're lining up near the cup, little drops
// (round end first, trailing a tail) drift downhill over the slopes, quicker where it's steeper. (Level ground has none.)
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { BALL_RADIUS, CUP_RADIUS } from "./constants";
import { courseBelow, surfaceOf } from "./ballRules";
import type { HoleDef } from "./holes/types";

/** They show from this near the cup (units)... */
const NEAR = 7;
/** ...this far round it, and this far either side of the way there. */
const ROUND_CUP = 2.2;
const EITHER_SIDE = 1.1;
const SPACING = 0.42;
/** Slopes gentler than this don't matter; steeper ones are ramps, which you can see. */
const LEAST = 0.007;
const MOST = 0.15;
const MAX = 320;
/** How far a dot drifts before it fades, and how fast on a slope of 1 (units a second). */
const DRIFT = 0.36;
const PACE = 9;

interface Dot {
  x: number;
  z: number;
  /** Downhill (a unit vector), and how steep. */
  dx: number;
  dz: number;
  slope: number;
  /** Ground height in the middle of its drift. */
  y: number;
  phase: number;
}

/** Is this spot on a floor with some shape to it? */
const shaped = (hole: HoleDef, x: number, y: number, z: number) =>
  hole.pieces.some((p) => p.kind === "floor" && (p.land || p.camber) && Math.abs((surfaceOf(p, x, z) ?? Infinity) - y) < 0.005);

/** Dots over the ground round the cup and between it and the ball. */
function lay(hole: HoleDef, bx: number, by: number, bz: number): Dot[] {
  const [cx, cy, cz] = hole.cup;
  const l = Math.hypot(cx - bx, cz - bz);
  if (l > NEAR || !hole.pieces.some((p) => p.kind === "floor" && (p.land || p.camber))) return [];
  const top = Math.max(by, cy) + 0.3;
  const out: Dot[] = [];
  const e = 0.06;
  const from = (a: number) => Math.floor(a / SPACING);
  for (let i = from(Math.min(bx, cx) - ROUND_CUP); i <= from(Math.max(bx, cx) + ROUND_CUP); i++)
    for (let j = from(Math.min(bz, cz) - ROUND_CUP); j <= from(Math.max(bz, cz) + ROUND_CUP); j++) {
      // (Every other row half a step along, so they don't line up into a grid.)
      const x = (i + (j % 2 ? 0.5 : 0)) * SPACING;
      const z = j * SPACING;
      const d = Math.hypot(x - cx, z - cz);
      const t = Math.min(1, Math.max(0, ((x - bx) * (cx - bx) + (z - bz) * (cz - bz)) / (l * l || 1)));
      const off = Math.hypot(x - bx - (cx - bx) * t, z - bz - (cz - bz) * t);
      if (d < CUP_RADIUS * 2 || (d > ROUND_CUP && off > EITHER_SIDE)) continue;
      const y = courseBelow(hole, x, z, top);
      if (y === null || !shaped(hole, x, y, z)) continue;
      const [e1, e2, s1, s2] = [courseBelow(hole, x + e, z, top), courseBelow(hole, x - e, z, top), courseBelow(hole, x, z + e, top), courseBelow(hole, x, z - e, top)];
      if (e1 === null || e2 === null || s1 === null || s2 === null) continue;
      const gx = (e2 - e1) / (2 * e);
      const gz = (s2 - s1) / (2 * e);
      const slope = Math.hypot(gx, gz);
      if (slope < LEAST || slope > MOST) continue;
      out.push({ x, z, dx: gx / slope, dz: gz / slope, slope, y, phase: (((i * 0.618 + j * 0.755) % 1) + 1) % 1 });
    }
  // Too many to draw: the ones nearest the cup.
  return out.sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, MAX);
}

export function SlopeDots() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  // Heading along +z, face up.
  const geom = useMemo(() => {
    const r = 0.036;
    const s = new THREE.Shape();
    s.absarc(0, 0, r, Math.PI, Math.PI * 2, false);
    s.lineTo(0, r * 4.5);
    s.closePath();
    return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2);
  }, []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#c4f3ff", transparent: true, opacity: 0.95, depthWrite: false }), []);
  const laid = useRef<{ hole: HoleDef | null; x: number; z: number; dots: Dot[] }>({ hole: null, x: 0, z: 0, dots: [] });
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const size = useMemo(() => new THREE.Vector3(), []);
  const clock = useRef(0);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    m.visible = false;
    const st = useGame.getState();
    const b = gameRefs.ball;
    if (!b || st.phase !== "ready" || st.overview || st.replaying || st.players[st.current]?.cpu || st.effects[st.current]?.fogged) return;
    const p = b.translation();
    const was = laid.current;
    if (was.hole !== st.hole || Math.hypot(p.x - was.x, p.z - was.z) > 0.02) laid.current = { hole: st.hole, x: p.x, z: p.z, dots: lay(st.hole, p.x, p.y - BALL_RADIUS, p.z) };
    const { dots } = laid.current;
    if (!dots.length) return;
    m.visible = true;
    clock.current += Math.min(dt, 0.1);
    dots.forEach((d, i) => {
      const t = (clock.current * ((d.slope * PACE) / DRIFT) + d.phase) % 1;
      const s = (t - 0.5) * DRIFT;
      const x = d.x + d.dx * s;
      const z = d.z + d.dz * s;
      // Swelling out of nothing, and away to nothing.
      const k = Math.sin(Math.PI * t) * (0.7 + Math.min(1, d.slope / 0.05) * 0.5);
      m4.makeRotationY(Math.atan2(d.dx, d.dz)).scale(size.setScalar(k)).setPosition(x, d.y - s * d.slope + 0.012, z);
      m.setMatrixAt(i, m4);
    });
    m.count = dots.length;
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geom, mat, MAX]} visible={false} frustumCulled={false} renderOrder={2} userData={{ noFade: true }} />;
}
