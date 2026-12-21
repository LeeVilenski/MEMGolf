"use client";

// The games room's moving parts and furniture: pool and snooker tables (their
// woodwork, pockets and lamps), heavy pool balls, the regular with his cue,
// the pub dog and its sweeping tail, and the odds and ends around them.
// Chunky toon models like the rest of the game. Anything that's in the way
// of the ball has a collider; the rest is set dressing.

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import type { ChutePiece, CuePiece, DogPiece, PocketPiece, PoolBallPiece, TableCushion, TablePiece } from "../holes/pubTypes";
import type { Vec2 } from "../holes/types";
import { toon } from "../materials";
import { LOOSE_GROUPS, OBSTACLE_GROUPS } from "../groups";
import { PHYSICS_STEP } from "../constants";
import { CUE_ZONE, CUE_ZONE_AHEAD, cueAt } from "./rules";
import { gameRefs } from "../refs";
import { useKinematicTrack } from "../kinematics";
import { useGame } from "../store";

type V3 = [number, number, number];

export const CLOTH = { pool: "#1f7a4a", snooker: "#18683d" };
const MAHOGANY = "#5a2a17";
const MAHOGANY_DARK = "#3e1c0f";
const BRASS = "#d9a93a";
const LEATHER = "#2a1810";
/** An English pub table's body: dark wood laminate. */
const POOL_BODY = "#4a2413";
const CHROME = "#c9ccd2";

/** Two-sided toon materials (for the inside of a pocket's drop), cached by colour. */
const doubleCache = new Map<string, THREE.Material>();
function toon2(colour: string, overGlow = false) {
  const key = `${colour}${overGlow}`;
  let m = doubleCache.get(key);
  if (!m) {
    // overGlow: drawn after the lamp's additive pool of light (see Lampshade), so a pocket stays black.
    m = new THREE.MeshToonMaterial({ color: colour, side: THREE.DoubleSide, gradientMap: toon("#fff").gradientMap, transparent: overGlow });
    doubleCache.set(key, m);
  }
  return m;
}

/** Cushion face colour (a shade darker than the cloth, so the edges read). */
export const CUSHION_COLOUR = "#16613a";

/**
 * A pool table cushion (the wall's visual): a cloth-covered rubber nose,
 * sloping in towards the ball, on a wall of the given size.
 */
export function CushionRail({ thickness, height, len }: { thickness: number; height: number; len: number }) {
  const geo = useMemo(() => {
    // Wedge profile across the wall (x), full height at the back, a rounded nose at ball height.
    const s = new THREE.Shape();
    const t = thickness / 2;
    const h = height / 2;
    s.moveTo(-t, -h);
    s.lineTo(t, -h);
    s.lineTo(t, h);
    s.lineTo(-t * 0.2, h);
    s.quadraticCurveTo(-t, h, -t, -h * 0.1);
    s.lineTo(-t, -h);
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, -len / 2);
    return g;
  }, [thickness, height, len]);
  const geo2 = useMemo(() => {
    // Mirror image, so either face could be the playing side: the wall is symmetric in its collider,
    // so draw a nose on both faces (cheap, and right whichever way the wall was given).
    const g = geo.clone();
    g.scale(-1, 1, 1);
    return g;
  }, [geo]);
  return (
    <>
      <mesh geometry={geo} material={toon(CUSHION_COLOUR)} castShadow receiveShadow />
      <mesh geometry={geo2} material={toon(CUSHION_COLOUR)} castShadow receiveShadow />
    </>
  );
}

/** A pocket piece: only the lit ring round an open pocket (the table draws the pocket itself). */
export function Pocket({ piece }: { piece: PocketPiece }) {
  if (!piece.lit) return null;
  const [x, y, z] = piece.at;
  const r = piece.radius;
  return (
    <mesh position={[x, y + 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r * 0.96, r * 1.18, 32]} />
      <meshBasicMaterial color="#ffd86b" transparent opacity={0.85} />
    </mesh>
  );
}

/** A heavy pool ball: fixed (far too heavy to shift) and quivers when hit, or loose (snooker), nudged a little way. */
export function PoolBall({ piece }: { piece: PoolBallPiece }) {
  const [x, y, z] = piece.at;
  const r = piece.radius;
  const wobble = useRef(0);
  const mesh = useRef<THREE.Group>(null);
  const body = useRef<RapierRigidBody>(null);
  const spin = useMemo(() => new THREE.Euler((x * 3.1) % 1.2, (z * 2.3) % 6.28, (x * 1.3 + z) % 0.9), [x, z]);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    wobble.current = Math.max(0, wobble.current - dt * 3);
    const w = piece.loose ? 0 : wobble.current;
    const t = performance.now() / 1000;
    mesh.current.position.set(Math.sin(t * 40) * 0.012 * w, 0, Math.cos(t * 37) * 0.012 * w);
    // A loose ball knocked off the table is gone (potted, or on the floor): park it out of the way.
    const b = body.current;
    if (piece.loose && b && b.isEnabled() && b.translation().y < y - 1.2) {
      b.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.setEnabled(false);
      mesh.current.visible = false;
    }
  });
  const shiny = useMemo(
    () => new THREE.MeshToonMaterial({ color: piece.stripe ? "#f6f1e4" : piece.colour, gradientMap: toon("#fff").gradientMap }),
    [piece.colour, piece.stripe],
  );
  const looks = (
    <group ref={mesh}>
      <group rotation={spin}>
        <mesh material={shiny} castShadow receiveShadow>
          <sphereGeometry args={[r, 24, 16]} />
        </mesh>
        {piece.stripe && (
          <mesh material={toon(piece.colour)}>
            <sphereGeometry args={[r * 1.005, 24, 8, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.36]} />
          </mesh>
        )}
        {piece.number !== undefined && (
          <mesh position={[0, 0, r * 0.93]} material={toon("#f8f4ea")}>
            <circleGeometry args={[r * 0.36, 16]} />
          </mesh>
        )}
      </group>
      {/* a glint from the lamp */}
      <mesh position={[-r * 0.35, r * 0.62, r * 0.35]}>
        <sphereGeometry args={[r * 0.14, 8, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
      </mesh>
    </group>
  );
  if (piece.loose)
    return (
      // Heavy (nine times a golf ball's weight), and the cloth soon stops it: a firm hit moves it a ball or two.
      <RigidBody ref={body} type="dynamic" colliders={false} position={[x, y, z]} linearDamping={1.8} angularDamping={1.2} canSleep ccd>
        <BallCollider args={[r]} density={2} friction={0.2} restitution={0.6} collisionGroups={LOOSE_GROUPS} />
        {looks}
      </RigidBody>
    );
  return (
    <RigidBody
      type="fixed"
      colliders={false}
      position={[x, y, z]}
      friction={0.1}
      restitution={0.55}
      onCollisionEnter={() => {
        wobble.current = 1;
      }}
    >
      <BallCollider args={[r]} collisionGroups={OBSTACLE_GROUPS} />
      {looks}
    </RigidBody>
  );
}

/** Cushion cross-section: (depth in from the cloth's edge, height above the cloth). */
const CUSHION_PROFILE: [number, number][] = [
  [0, 0],
  [0, 0.2],
  [0.35, 0.165],
  [0.82, 0.14],
  [1, 0.105],
  [1, 0.06],
  [0.82, 0],
];

/** A cushion's geometry, in table coordinates (cloth at y = 0): rubber nose, cloth-covered, its ends cut back to the pockets' jaws. */
function cushionGeometry(c: TableCushion, depth: number) {
  const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]);
  const ux = (c.b[0] - c.a[0]) / l;
  const uz = (c.b[1] - c.a[1]) / l;
  const [nx, nz] = c.inward;
  const prof = CUSHION_PROFILE.map(([n, h]) => [n * depth, h] as const);
  // Along the cushion at depth n: a jaw end is cut back the deeper you go (and starts a touch proud at the back).
  const span = (n: number) => {
    const k = n / depth;
    const s0 = c.jawA ? -0.04 + 0.17 * k : 0;
    const s1 = c.jawB ? l + 0.04 - 0.17 * k : l;
    return [s0, s1] as const;
  };
  const P = (n: number, h: number, s: number) => [c.a[0] + ux * s + nx * n, h, c.a[1] + uz * s + nz * n];
  const pos: number[] = [];
  // Keep the faces outward whichever way round the cushion was given.
  const flip = ux * nz - uz * nx < 0;
  const tri = (p: number[], q: number[], r: number[]) => (flip ? pos.push(...p, ...r, ...q) : pos.push(...p, ...q, ...r));
  for (let i = 0; i < prof.length; i++) {
    const [n0, h0] = prof[i];
    const [n1, h1] = prof[(i + 1) % prof.length];
    const [a0, b0] = span(n0);
    const [a1, b1] = span(n1);
    const p00 = P(n0, h0, a0);
    const p01 = P(n0, h0, b0);
    const p10 = P(n1, h1, a1);
    const p11 = P(n1, h1, b1);
    tri(p00, p10, p11);
    tri(p00, p11, p01);
  }
  // End caps (the profile is convex: fan from its first point).
  for (let i = 1; i < prof.length - 1; i++) {
    const [n0, h0] = prof[0];
    const [n1, h1] = prof[i];
    const [n2, h2] = prof[i + 1];
    tri(P(n0, h0, span(n0)[0]), P(n2, h2, span(n2)[0]), P(n1, h1, span(n1)[0]));
    tri(P(n0, h0, span(n0)[1]), P(n1, h1, span(n1)[1]), P(n2, h2, span(n2)[1]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Which way is out of the table from a pocket (unit x, z), and is it a corner pocket? */
function pocketOutward(rect: TablePiece["rect"], p: Vec2) {
  const [x1, z1, x2, z2] = rect;
  const ox = p[0] < x1 + 0.5 ? -1 : p[0] > x2 - 0.5 ? 1 : 0;
  const oz = p[1] < z1 + 0.5 ? -1 : p[1] > z2 - 0.5 ? 1 : 0;
  const l = Math.hypot(ox, oz) || 1;
  return { ox: ox / l, oz: oz / l, corner: ox !== 0 && oz !== 0 };
}

/** A string-net pocket bag (snooker), as a see-through texture. */
function netTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.strokeStyle = "rgba(235,225,200,0.95)";
  ctx.lineWidth = 3;
  for (let i = -64; i < 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.moveTo(i + 64, 0);
    ctx.lineTo(i, 64);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}

/**
 * The woodwork round a table's cloth: a mahogany rail cut away round each
 * pocket, rubber-nosed cushions with angled jaws, the pockets' drops (black
 * rubber on pool, leather and nets on snooker), the markings, and the body on
 * its legs: an English pub table's deep box on four square legs, or a snooker
 * table's apron on six turned legs.
 */
export function Table({ piece }: { piece: TablePiece }) {
  const [x1, z1, x2, z2] = piece.rect;
  const { y, rail, floorY, pocketR: pr } = piece;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const w = x2 - x1;
  const d = z2 - z1;
  const sn = piece.style === "snooker";
  const railTop = 0.3;
  const railDrop = 0.3;
  const notch = pr + 0.04;
  const railGeo = useMemo(() => {
    const s = new THREE.Shape();
    const ox = w / 2 + rail;
    const oz = d / 2 + rail;
    const rr = rail * 0.45;
    s.moveTo(-ox + rr, -oz);
    s.lineTo(ox - rr, -oz);
    s.quadraticCurveTo(ox, -oz, ox, -oz + rr);
    s.lineTo(ox, oz - rr);
    s.quadraticCurveTo(ox, oz, ox - rr, oz);
    s.lineTo(-ox + rr, oz);
    s.quadraticCurveTo(-ox, oz, -ox, oz - rr);
    s.lineTo(-ox, -oz + rr);
    s.quadraticCurveTo(-ox, -oz, -ox + rr, -oz);
    // The inner edge runs along the cloth's edge, cut back round each pocket.
    // (Shape coordinates: x, and -z.)
    const ix = w / 2 - 0.02;
    const iz = d / 2 - 0.02;
    const circles = piece.pockets.map(([px, pz]) => [px - cx, pz - cz] as const);
    const pts: THREE.Vector2[] = [];
    const corners: [number, number][] = [
      [-ix, -iz],
      [ix, -iz],
      [ix, iz],
      [-ix, iz],
    ];
    const step = 0.03;
    // Each edge point inside a pocket's circle is pushed straight out (into the
    // rail) onto the circle; round a corner pocket, the arc between is filled in.
    let lastOn = -1;
    let lastA = 0;
    const out = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]; // outward (x, z) for each edge, in the order walked below
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k];
      const [bx, bz] = corners[(k + 1) % 4];
      const [nx, nz] = out[k];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / step);
      for (let i = 0; i < n; i++) {
        let px = ax + ((bx - ax) * i) / n;
        let pz = az + ((bz - az) * i) / n;
        let on = -1;
        for (let c = 0; c < circles.length; c++) {
          const [qx, qz] = circles[c];
          // Distance along the outward normal to the circle.
          const ex = px - qx;
          const ez = pz - qz;
          const b = ex * nx + ez * nz;
          const cc = ex * ex + ez * ez - notch * notch;
          if (cc >= 0) continue;
          const t = -b + Math.sqrt(b * b - cc);
          px += nx * t;
          pz += nz * t;
          on = c;
          break;
        }
        const ang = on >= 0 ? Math.atan2(pz - circles[on][1], px - circles[on][0]) : 0;
        if (on >= 0 && on === lastOn) {
          let da = ang - lastA;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const m = Math.floor(Math.abs(da) / 0.12);
          for (let j = 1; j <= m; j++) {
            const a2 = lastA + (da * j) / (m + 1);
            pts.push(new THREE.Vector2(circles[on][0] + Math.cos(a2) * notch, -(circles[on][1] + Math.sin(a2) * notch)));
          }
        }
        lastOn = on;
        lastA = ang;
        pts.push(new THREE.Vector2(px, -pz));
      }
    }
    s.holes.push(new THREE.Path(pts.reverse()));
    const g = new THREE.ExtrudeGeometry(s, { depth: railTop + railDrop, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -railDrop, 0);
    return g;
  }, [w, d, rail, cx, cz, notch, piece.pockets]);
  const cushionGeo = useMemo(() => {
    const parts = piece.cushions.map((c) => cushionGeometry(c, piece.cushionDepth));
    return parts;
  }, [piece.cushions, piece.cushionDepth]);
  const clothMat = toon(CUSHION_COLOUR);
  const bodyTop = y - railDrop;
  const bodyBottom = y - piece.body;
  const bodyH = bodyTop - bodyBottom;
  const legH = bodyBottom - floorY;
  const wood = sn ? MAHOGANY : POOL_BODY;
  const bodyMat = useMemo(
    () => new THREE.MeshToonMaterial({ color: wood, gradientMap: toon("#fff").gradientMap, transparent: !!piece.seeThrough }),
    [wood, piece.seeThrough],
  );
  const fade = useRef(1);
  useFrame((_, dt) => {
    if (!piece.seeThrough) return;
    // See-through while a ball is inside the table (rolling down the ball return).
    let inside = false;
    for (const [, rt] of gameRefs.balls) {
      const b = rt.body;
      if (!b || !b.isEnabled()) continue;
      const p = b.translation();
      if (p.x > x1 - rail && p.x < x2 + rail && p.z > z1 - rail && p.z < z2 + rail && p.y < y - 0.1 && p.y > bodyBottom - 0.5) inside = true;
    }
    fade.current += ((inside ? 0.18 : 1) - fade.current) * Math.min(1, dt * 6);
    bodyMat.opacity = fade.current;
    bodyMat.depthWrite = fade.current > 0.95;
  });
  const net = useMemo(() => (sn ? netTexture() : null), [sn]);
  const lampY = piece.lamp ? y + piece.lamp : 0;
  // The ball-return window and coin slide on the body's end (pool).
  const slot = piece.slot ?? ([cx, z1] as Vec2);
  const slotFace = slot[1] < cz ? z1 - rail + 0.05 : z2 + rail - 0.05;
  const slotOut = slot[1] < cz ? -1 : 1;
  return (
    <group>
      {piece.lamp &&
        (sn ? [-0.25, 0.25] : [0]).map((k) => <Lampshade key={k} at={[cx, lampY, cz + d * k]} cloth={y} length={sn ? 1.2 : 1.6} />)}
      <mesh geometry={railGeo} position={[cx, y, cz]} material={toon(MAHOGANY)} castShadow receiveShadow />
      <group position={[0, y, 0]}>
        {cushionGeo.map((g, i) => (
          <mesh key={i} geometry={g} material={clothMat} castShadow receiveShadow />
        ))}
      </group>
      {/* Pockets: the drop below the hole in the cloth, the cut in the rail lined to match, and the trim on top. */}
      {piece.pockets.map((p, i) => {
        const { ox, oz, corner } = pocketOutward(piece.rect, p);
        const span = corner ? Math.PI * 1.25 : Math.PI * 1.05;
        const ringStart = Math.atan2(-oz, ox) - span / 2;
        const cylStart = Math.atan2(ox, oz) - span / 2;
        return (
          <group key={i} position={[p[0], y, p[1]]}>
            <mesh position={[0, -0.135, 0]} material={toon2("#050505", true)} renderOrder={3}>
              <cylinderGeometry args={[pr * 1.01, pr * 0.95, 0.27, 24, 1, true]} />
            </mesh>
            <mesh position={[0, -0.27, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon2("#020202", true)} renderOrder={3}>
              <circleGeometry args={[pr * 0.96, 20]} />
            </mesh>
            {/* lining of the cut in the rail */}
            <mesh position={[0, railTop / 2 + 0.01, 0]} material={toon2(sn ? LEATHER : "#111111")}>
              <cylinderGeometry args={[notch + 0.005, notch + 0.005, railTop + 0.02, 24, 1, true, cylStart, span]} />
            </mesh>
            {/* trim on the rail round the pocket: black rubber (pool), leather with a brass edge (snooker) */}
            <mesh position={[0, railTop + 0.046, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(sn ? LEATHER : "#151515")}>
              <ringGeometry args={[notch, notch + 0.17, 24, 1, ringStart, span]} />
            </mesh>
            {sn && (
              <mesh position={[0, railTop + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(BRASS)}>
                <ringGeometry args={[notch + 0.15, notch + 0.2, 24, 1, ringStart, span]} />
              </mesh>
            )}
            {/* a little rounded lip where the trim meets the drop */}
            <mesh position={[0, railTop + 0.03, 0]} rotation={[Math.PI / 2, 0, cylStart - Math.PI / 2]} material={toon(sn ? LEATHER : "#151515")}>
              <torusGeometry args={[notch + 0.01, 0.035, 6, 24, span]} />
            </mesh>
            {sn && net && (
              // The string net hanging under the pocket.
              <mesh position={[ox * 0.12, -piece.body - 0.25, oz * 0.12]}>
                <sphereGeometry args={[pr * 1.1, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65]} />
                <meshBasicMaterial map={net} transparent alphaTest={0.3} side={THREE.DoubleSide} color="#e8dcc0" />
              </mesh>
            )}
          </group>
        );
      })}
      {/* Diamonds (sights) along the rails. */}
      {Array.from({ length: 3 }, (_, i) => {
        const t = (i + 1) / 4;
        return [
          [x1 + w * t, z1 - rail / 2],
          [x1 + w * t, z2 + rail / 2],
        ].map(([sx, sz], k) => (
          <mesh key={`${i}${k}`} position={[sx, y + railTop + 0.045, sz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} material={toon("#efe3c0")}>
            <planeGeometry args={[0.1, 0.1]} />
          </mesh>
        ));
      })}
      {[1, 2, 3, 5, 6, 7].map((i) => {
        const t = i / 8;
        return [
          [x1 - rail / 2, z1 + d * t],
          [x2 + rail / 2, z1 + d * t],
        ].map(([sx, sz], k) => (
          <mesh key={`v${i}${k}`} position={[sx, y + railTop + 0.045, sz]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} material={toon("#efe3c0")}>
            <planeGeometry args={[0.1, 0.1]} />
          </mesh>
        ));
      })}
      <Markings piece={piece} />
      {/* The body. */}
      <mesh position={[cx, bodyBottom + bodyH / 2, cz]} material={bodyMat} castShadow={!piece.seeThrough} receiveShadow>
        <boxGeometry args={[w + rail * 2 - 0.12, bodyH, d + rail * 2 - 0.12]} />
      </mesh>
      {/* a moulding round the bottom of the body */}
      <mesh position={[cx, bodyBottom + 0.08, cz]} material={toon(MAHOGANY_DARK)}>
        <boxGeometry args={[w + rail * 2 - 0.02, 0.16, d + rail * 2 - 0.02]} />
      </mesh>
      {!sn && (
        // Ball-return window (balls you pot come back here) and the coin slide.
        <group position={[slot[0], 0, slotFace]}>
          <mesh position={[0, bodyBottom + bodyH * 0.42, slotOut * 0.01]} material={toon("#0b0908")}>
            <boxGeometry args={[1.5, 0.6, 0.04]} />
          </mesh>
          <mesh position={[0, bodyBottom + bodyH * 0.42 + 0.34, slotOut * 0.03]} material={toon(CHROME)}>
            <boxGeometry args={[1.7, 0.08, 0.06]} />
          </mesh>
          <mesh position={[0, bodyBottom + bodyH * 0.42 - 0.34, slotOut * 0.06]} material={toon(CHROME)}>
            <boxGeometry args={[1.7, 0.08, 0.14]} />
          </mesh>
          <group position={[slot[0] < cx ? 1.9 : -1.9, bodyBottom + bodyH * 0.6, 0]}>
            <mesh position={[0, 0, slotOut * 0.03]} material={toon(CHROME)}>
              <boxGeometry args={[1.1, 0.7, 0.06]} />
            </mesh>
            {[-0.22, 0.22].map((k) => (
              <mesh key={k} position={[k, 0.08, slotOut * 0.07]} material={toon("#222")}>
                <boxGeometry args={[0.07, 0.3, 0.04]} />
              </mesh>
            ))}
            <mesh position={[0, -0.18, slotOut * 0.12]} material={toon("#8f8f95")}>
              <boxGeometry args={[0.8, 0.14, 0.2]} />
            </mesh>
          </group>
        </group>
      )}
      {piece.legs.at.map(([lx, lz], i) => (
        <group key={i} position={[lx, floorY, lz]}>{sn ? <TurnedLeg h={legH} size={piece.legs.size} /> : <SquareLeg h={legH} size={piece.legs.size} />}</group>
      ))}
    </group>
  );
}

/** An English pub table's leg: a chunky square post, tapering a little, on a black leveller foot. */
function SquareLeg({ h, size }: { h: number; size: number }) {
  const r = size / Math.SQRT2;
  return (
    <group>
      <mesh position={[0, h / 2 + 0.15, 0]} rotation={[0, Math.PI / 4, 0]} material={toon(POOL_BODY)} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 0.82, h - 0.3, 4]} />
      </mesh>
      <mesh position={[0, h - 0.2, 0]} rotation={[0, Math.PI / 4, 0]} material={toon(MAHOGANY_DARK)}>
        <cylinderGeometry args={[r * 1.08, r * 1.08, 0.14, 4]} />
      </mesh>
      <mesh position={[0, 0.08, 0]} material={toon("#141414")}>
        <cylinderGeometry args={[size * 0.42, size * 0.48, 0.16, 12]} />
      </mesh>
    </group>
  );
}

/** A snooker table's leg: big and turned, with bulbs and rings. */
function TurnedLeg({ h, size }: { h: number; size: number }) {
  const geo = useMemo(() => {
    const r = size / 2;
    const prof: [number, number][] = [
      [0, 0],
      [r * 1.05, 0],
      [r * 1.05, 0.25],
      [r * 0.75, 0.35],
      [r * 0.8, 0.12 * h],
      [r * 1.15, 0.24 * h],
      [r * 0.8, 0.36 * h],
      [r * 0.6, 0.42 * h],
      [r * 0.68, 0.7 * h],
      [r * 0.95, 0.8 * h],
      [r * 0.7, 0.86 * h],
      [r * 1.0, 0.9 * h],
      [r * 1.0, h],
      [0, h],
    ];
    return new THREE.LatheGeometry(
      prof.map(([a, b]) => new THREE.Vector2(a, b)),
      14,
    );
  }, [h, size]);
  return <mesh geometry={geo} material={toon(MAHOGANY)} castShadow receiveShadow />;
}

/** The lines and spots on the cloth. Snooker: baulk line, the D (on the baulk side) and the colours' spots. English pool: baulk line and the black spot. */
function Markings({ piece }: { piece: TablePiece }) {
  const [x1, z1, x2, z2] = piece.rect;
  const cx = (x1 + x2) / 2;
  const w = x2 - x1;
  const d = z2 - z1;
  const sn = piece.style === "snooker";
  // The baulk end is the south end (z2), where you tee off.
  const baulk = z2 - d * (sn ? 0.206 : 0.2);
  const dR = w * 0.164;
  const line = (
    <meshBasicMaterial color="#eef4e6" transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
  );
  const spots: Vec2[] = sn
    ? [
        [cx, baulk],
        [cx - dR, baulk],
        [cx + dR, baulk],
        [cx, (z1 + z2) / 2],
        [cx, z1 + d / 4],
        [cx, z1 + d * 0.091],
      ]
    : [[cx, z1 + d / 4]];
  return (
    <group position={[0, piece.y + 0.006, 0]}>
      <mesh position={[cx, 0, baulk]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w - 0.1, 0.035]} />
        {line}
      </mesh>
      {sn && (
        // The D: a half circle behind the baulk line, bulging towards the baulk cushion.
        <mesh position={[cx, 0, baulk]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[dR - 0.0175, dR + 0.0175, 40, 1, Math.PI, Math.PI]} />
          {line}
        </mesh>
      )}
      {spots.map(([sx, sz], i) => (
        <mesh key={i} position={[sx, 0.001, sz]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[sn ? 0.05 : 0.07, 12]} />
          {line}
        </mesh>
      ))}
    </group>
  );
}

/**
 * The ball return inside a pool table: a smoked-plastic gutter from the
 * pocket to the window in the body's end. Inside the body you only see it
 * when the body turns see-through (a ball riding it), and the ball shows
 * through it.
 */
export function BallReturn({ piece }: { piece: ChutePiece }) {
  const geo = useMemo(() => {
    const pts = piece.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    return new THREE.TubeGeometry(curve, 64, 0.11, 10, false);
  }, [piece]);
  return (
    <mesh geometry={geo}>
      <meshToonMaterial color="#3a3f48" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} gradientMap={toon("#fff").gradientMap} />
    </mesh>
  );
}

/** A green glass lampshade hanging over a table, with its pool of light on the cloth. */
export function Lampshade({ at, cloth, length = 0, glow = 1 }: { at: V3; cloth: number; length?: number; glow?: number }) {
  const [x, y, z] = at;
  const poolTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(255,236,170,0.55)");
    g.addColorStop(0.6, "rgba(255,226,150,0.18)");
    g.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  const shade = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.25, 0.9),
      new THREE.Vector2(0.45, 0.75),
      new THREE.Vector2(1.1, 0.15),
      new THREE.Vector2(1.25, 0),
    ];
    return new THREE.LatheGeometry(pts, 20);
  }, []);
  const drop = y - cloth;
  // Fade the shade out when the camera's up level with it (looking down on the table).
  const shadeMat = useMemo(() => new THREE.MeshToonMaterial({ color: "#1f6b3f", side: THREE.DoubleSide, transparent: true, gradientMap: toon("#fff").gradientMap }), []);
  const shadeGroup = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const k = Math.min(1, Math.max(0, (y - 1.5 - camera.position.y) / 3));
    shadeMat.opacity = 0.12 + 0.88 * k;
    shadeMat.depthWrite = k > 0.95;
    if (shadeGroup.current) shadeGroup.current.visible = !useGame.getState().overview;
  });
  return (
    <group ref={shadeGroup}>
      {/* the flex up to the ceiling */}
      <mesh position={[x, y + 4, z]} material={toon("#222")}>
        <cylinderGeometry args={[0.02, 0.02, 8, 4]} />
      </mesh>
      <group position={[x, y, z]} scale={[1 + length, 1, 1]}>
        <mesh geometry={shade} material={shadeMat} />
        <mesh position={[0, 0.9, 0]} material={toon(BRASS)}>
          <cylinderGeometry args={[0.12, 0.25, 0.12, 10]} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <sphereGeometry args={[0.3, 12, 8]} />
          <meshBasicMaterial color="#fff2c4" />
        </mesh>
      </group>
      <mesh position={[x, cloth + 0.015, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[(drop * 1.3 + 2) * (1 + length), drop * 1.3 + 2]} />
        <meshBasicMaterial map={poolTex} transparent opacity={glow} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

// ——— the regular and his cue ———

/** A tapered cylinder from a to b. */
function Limb({ a, b, r, r2, mat }: { a: THREE.Vector3; b: THREE.Vector3; r: number; r2?: number; mat: THREE.Material }) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 10]} />
    </mesh>
  );
}

/**
 * The regular (a giant, to a golf ball) bent over the table, lining up a long
 * pot. His elbow draws back before each strike, the tell.
 */
export function Cue({ piece }: { piece: CuePiece }) {
  const l = Math.hypot(piece.dir[0], piece.dir[1]) || 1;
  const ux = piece.dir[0] / l;
  const uz = piece.dir[1] / l;
  const [sx, sy, sz] = piece.spot;
  const cue = useRef<THREE.Group>(null);
  const forearm = useRef<THREE.Group>(null);
  const flash = useRef<THREE.MeshBasicMaterial>(null);
  const yaw = Math.atan2(ux, uz);
  // Where he stands, and the line of the cue.
  const [fx, fz] = piece.stand;
  const fy = piece.floorY;
  const shirt = toon("#4a3c5c");
  const skin = toon("#e3b08a");
  const trousers = toon("#3a3026");
  useFrame(() => {
    const { draw } = cueAt(piece, gameRefs.physTime);
    // Draw back up to 0.7 units, then punch through 0.35 past the mark.
    const off = draw >= 0 ? -0.15 - draw * 0.7 : -0.15 + -draw * 0.5;
    if (cue.current) cue.current.position.set(sx + ux * off, sy + 0.1, sz + uz * off);
    if (forearm.current) forearm.current.position.set(ux * off, 0, uz * off);
    if (flash.current) flash.current.opacity = draw > 0.6 ? 0.35 + 0.35 * Math.sin(performance.now() / 60) : draw > 0 ? 0.15 : 0;
  });
  // Body geometry in world space (he doesn't move apart from his cue arm).
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const back = (k: number) => [sx - ux * k, sz - uz * k] as const;
  const [hx, hz] = back(7.2); // back hand on the butt
  const [bx, bz] = back(1.1); // bridge hand
  const side = [-uz, ux] as const; // to his left (looking along the cue)
  const hip = v(fx, fy + 7.2, fz);
  const shoulder = v(bx - ux * 3.4, sy + 2.9, bz - uz * 3.4);
  const head = shoulder.clone().add(v(ux * 1.6, 1.3, uz * 1.6));
  const lShoulder = shoulder.clone().add(v(side[0] * 1.3, 0, side[1] * 1.3));
  const rShoulder = shoulder.clone().add(v(-side[0] * 1.3, 0, -side[1] * 1.3));
  const elbow = v(hx - side[0] * 1.3 + ux * 1.6, sy + 3.6, hz - side[1] * 1.3 + uz * 1.6);
  const hand = v(hx, sy + 0.95, hz);
  // The bridge hand's frame: f along the cue, l to the side his bridge arm is on, h up off the cloth.
  const H = (f: number, l: number, h: number) => v(bx + ux * f + side[0] * l, sy + h, bz + uz * f + side[1] * l);
  const handQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, yaw, 0, "YXZ"));
  return (
    <group>
      {/* legs, standing on the pub floor */}
      <Limb a={v(fx + side[0] * 0.55, fy, fz + side[1] * 0.55)} b={hip.clone().add(v(side[0] * 0.5, 0, side[1] * 0.5))} r={0.55} r2={0.65} mat={trousers} />
      <Limb a={v(fx - side[0] * 0.55, fy, fz - side[1] * 0.55)} b={hip.clone().add(v(-side[0] * 0.5, 0, -side[1] * 0.5))} r={0.55} r2={0.65} mat={trousers} />
      {[1, -1].map((k) => (
        <mesh key={k} position={[fx + side[0] * 0.55 * k + ux * 0.35, fy + 0.18, fz + side[1] * 0.55 * k + uz * 0.35]} rotation={[0, yaw, 0]} material={toon("#1d1510")}>
          <boxGeometry args={[0.9, 0.5, 1.9]} />
        </mesh>
      ))}
      {/* torso, bent over the table */}
      <Limb a={hip} b={shoulder} r={1.5} r2={1.8} mat={shirt} />
      <mesh position={hip} material={trousers}>
        <sphereGeometry args={[1.5, 12, 8]} />
      </mesh>
      <mesh position={shoulder} material={shirt}>
        <sphereGeometry args={[1.8, 12, 8]} />
      </mesh>
      {/* head, chin down the cue */}
      <mesh position={head} material={skin} castShadow>
        <sphereGeometry args={[1.25, 14, 10]} />
      </mesh>
      <mesh position={head.clone().add(v(0, 0.6, 0))} material={toon("#6b6b6b")}>
        <sphereGeometry args={[1.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
      </mesh>
      <mesh position={head.clone().add(v(ux * 1.15, -0.15, uz * 1.15))} material={toon("#c98a6a")}>
        <sphereGeometry args={[0.28, 8, 6]} />
      </mesh>
      {/* bridge arm and hand: an open bridge, palm and spread fingers flat on the cloth, thumb cocked up so the cue runs in the V by the knuckle */}
      <Limb a={lShoulder} b={H(-0.85, 0.45, 0.32)} r={0.5} r2={0.55} mat={shirt} />
      <Limb a={H(-0.95, 0.45, 0.34)} b={H(-0.45, 0.4, 0.2)} r={0.24} r2={0.28} mat={skin} />
      <mesh position={H(-0.32, 0.38, 0.15)} quaternion={handQ} scale={[0.4, 0.13, 0.46]} material={skin} castShadow>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      {[
        [0.06, 0.1, 0.2, 0.66, 0.02, 0.05],
        [0.08, 0.32, 0.12, 0.72, 0.36, 0.05],
        [0.04, 0.52, 0.11, 0.64, 0.66, 0.05],
        [-0.04, 0.68, 0.1, 0.46, 0.9, 0.05],
      ].map(([f0, l0, h0, f1, l1, h1], i) => (
        <group key={i}>
          <Limb a={H(f0, l0, h0)} b={H(f1, l1, h1)} r={0.075} r2={0.065} mat={skin} />
          <mesh position={H(f1, l1, h1)} material={skin}>
            <sphereGeometry args={[0.065, 8, 6]} />
          </mesh>
          <mesh position={H(f0, l0, h0)} material={skin}>
            <sphereGeometry args={[0.085, 8, 6]} />
          </mesh>
        </group>
      ))}
      <Limb a={H(-0.3, 0.12, 0.13)} b={H(0.04, -0.09, 0.2)} r={0.085} r2={0.075} mat={skin} />
      <mesh position={H(0.04, -0.09, 0.2)} material={skin}>
        <sphereGeometry args={[0.075, 8, 6]} />
      </mesh>
      {/* cue arm: upper arm fixed, forearm slides with the cue */}
      <Limb a={rShoulder} b={elbow} r={0.5} r2={0.55} mat={shirt} />
      <group ref={forearm}>
        <Limb a={elbow} b={hand} r={0.4} r2={0.45} mat={skin} />
        <mesh position={hand} material={skin}>
          <sphereGeometry args={[0.5, 10, 8]} />
        </mesh>
      </group>
      {/* the cue itself: tip at the group's origin, butt back along the line */}
      <group ref={cue} position={[sx, sy + 0.1, sz]} rotation={[0, yaw, 0]}>
        <group rotation={[Math.atan2(0.85, 7.6), 0, 0]}>
          <SnookerCue />
        </group>
      </group>
      {/* chalk mark on the cloth (where he'll strike a ball), glowing as he's about to */}
      <mesh position={[sx + ux * CUE_ZONE_AHEAD, sy + 0.006, sz + uz * CUE_ZONE_AHEAD]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[CUE_ZONE, 28]} />
        <meshBasicMaterial color="#9fd0ff" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh position={[sx + ux * CUE_ZONE_AHEAD, sy + 0.008, sz + uz * CUE_ZONE_AHEAD]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[CUE_ZONE - 0.05, CUE_ZONE + 0.04, 32]} />
        <meshBasicMaterial ref={flash} color="#ffffff" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The ash and ebony of a snooker cue's butt: light ash, with four ebony points spliced in towards the tip. */
function spliceTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e6cc94";
  ctx.fillRect(0, 0, 256, 512);
  // A little grain in the ash.
  ctx.strokeStyle = "rgba(150,110,60,0.25)";
  for (let i = 0; i < 40; i++) {
    const x = (i * 53) % 256;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 6, 512);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a0f0a";
  // The canvas's top is the tip end: points reach up from the solid ebony butt.
  ctx.fillRect(0, 330, 256, 182);
  for (let k = 0; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(k * 64, 335);
    ctx.lineTo(k * 64 + 32, 70);
    ctx.lineTo(k * 64 + 64, 335);
    ctx.fill();
  }
  ctx.fillStyle = "#c9a227";
  ctx.fillRect(0, 470, 256, 8);
  return new THREE.CanvasTexture(c);
}

/** A one-piece snooker cue, tip at the origin, pointing along +z: blue-chalked leather tip, brass ferrule, tapered ash shaft, spliced ebony butt. */
function SnookerCue() {
  const splice = useMemo(() => {
    const m = new THREE.MeshToonMaterial({ map: spliceTexture(), gradientMap: toon("#fff").gradientMap });
    return m;
  }, []);
  // (Cylinders lie along z with their top towards the tip.)
  const along = (z: number, len: number) => ({ position: [0, 0, z - len / 2] as V3, rotation: [Math.PI / 2, 0, 0] as V3 });
  return (
    <group>
      <mesh {...along(0, 0.06)} material={toon("#2a6fd6")}>
        <cylinderGeometry args={[0.044, 0.046, 0.06, 12]} />
      </mesh>
      <mesh {...along(-0.06, 0.12)} material={toon("#d8c27a")}>
        <cylinderGeometry args={[0.047, 0.048, 0.12, 12]} />
      </mesh>
      <mesh {...along(-0.18, 4.6)} material={toon("#ecd6a2")} castShadow>
        <cylinderGeometry args={[0.048, 0.085, 4.6, 12]} />
      </mesh>
      <mesh {...along(-4.78, 3.2)} material={splice} castShadow>
        <cylinderGeometry args={[0.085, 0.12, 3.2, 16]} />
      </mesh>
      <mesh {...along(-7.98, 0.08)} material={toon("#111")}>
        <cylinderGeometry args={[0.12, 0.11, 0.08, 14]} />
      </mesh>
    </group>
  );
}

// ——— the pub dog ———

/** The pub dog, lying down, its tail sweeping across the floor. */
export function Dog({ piece }: { piece: DogPiece }) {
  const s = piece.scale ?? 1;
  const [x, y, z] = piece.at;
  const tail = useRef<RapierRigidBody>(null);
  const time = useRef(0);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  // Rump: behind the body (the nose points along `facing`).
  const fx = -Math.sin(piece.facing);
  const fz = -Math.cos(piece.facing);
  const rump: V3 = [x - fx * 2.4 * s, y, z - fz * 2.4 * s];
  const angleAt = (t: number) => {
    const u = t / piece.period + (piece.phase ?? 0);
    return piece.facing + (piece.tailBase ?? Math.PI) + piece.sweep * Math.sin(u * Math.PI * 2);
  };
  useBeforePhysicsStep(() => {
    if (!tail.current) return;
    time.current += PHYSICS_STEP;
    e.set(0, angleAt(time.current), 0);
    q.setFromEuler(e);
    tail.current.setNextKinematicRotation(q);
  });
  useKinematicTrack(tail, time, (t) => {
    const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angleAt(t), 0));
    return { q: { x: r.x, y: r.y, z: r.z, w: r.w } };
  });
  const coat = toon("#c89a62");
  const dark = toon("#8a5f35");
  const holed = useGame((g) => g.balls[g.current]?.holed);
  const blink = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!blink.current) return;
    // Breathing.
    blink.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.4) * 0.03;
  });
  return (
    <group>
      <RigidBody type="fixed" colliders={false} position={[x, y, z]} rotation={[0, piece.facing, 0]} friction={0.2} restitution={0.4}>
        <CuboidCollider args={[1.0 * s, 0.7 * s, 2.6 * s]} position={[0, 0.7 * s, 0]} collisionGroups={OBSTACLE_GROUPS} />
        <CylinderCollider args={[0.6 * s, 0.9 * s]} position={[0, 0.6 * s, -3.0 * s]} collisionGroups={OBSTACLE_GROUPS} />
        <group ref={blink}>
          {/* body */}
          <mesh position={[0, 0.85 * s, 0]} scale={[1.15 * s, 0.85 * s, 2.7 * s]} material={coat} castShadow receiveShadow>
            <sphereGeometry args={[1, 18, 12]} />
          </mesh>
          {/* paws out in front */}
          {[-0.55, 0.55].map((k) => (
            <mesh key={k} position={[k * s, 0.25 * s, -2.6 * s]} scale={[0.35 * s, 0.25 * s, 1.0 * s]} material={coat} castShadow>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
          {/* back legs tucked */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.95 * s, 0.5 * s, 1.4 * s]} scale={[0.4 * s, 0.5 * s, 0.9 * s]} material={coat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
          ))}
          {/* head resting on the paws */}
          <group position={[0, 0.85 * s, -3.0 * s]}>
            <mesh scale={[0.8 * s, 0.7 * s, 0.9 * s]} material={coat} castShadow>
              <sphereGeometry args={[1, 14, 10]} />
            </mesh>
            <mesh position={[0, -0.15 * s, -0.85 * s]} scale={[0.45 * s, 0.38 * s, 0.6 * s]} material={coat}>
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <mesh position={[0, -0.05 * s, -1.42 * s]} material={toon("#1a1010")}>
              <sphereGeometry args={[0.14 * s, 8, 6]} />
            </mesh>
            {[-1, 1].map((k) => (
              <group key={k}>
                {/* floppy ears */}
                <mesh position={[k * 0.72 * s, -0.1 * s, 0.1 * s]} rotation={[0, 0, k * 0.4]} scale={[0.18 * s, 0.6 * s, 0.4 * s]} material={dark}>
                  <sphereGeometry args={[1, 8, 6]} />
                </mesh>
                {/* eyes: shut (a line), open (a dot) once you've holed out */}
                {holed ? (
                  <mesh position={[k * 0.32 * s, 0.22 * s, -0.72 * s]} material={toon("#120a06")}>
                    <sphereGeometry args={[0.1 * s, 8, 6]} />
                  </mesh>
                ) : (
                  <mesh position={[k * 0.32 * s, 0.22 * s, -0.74 * s]} rotation={[0, 0, 0]} material={toon("#4a2e18")}>
                    <boxGeometry args={[0.24 * s, 0.035 * s, 0.05 * s]} />
                  </mesh>
                )}
              </group>
            ))}
          </group>
          {/* collar */}
          <mesh position={[0, 0.95 * s, -2.25 * s]} rotation={[Math.PI / 2 - 0.3, 0, 0]} material={toon("#b0262a")}>
            <torusGeometry args={[0.72 * s, 0.09 * s, 6, 16]} />
          </mesh>
          <mesh position={[0, 0.35 * s, -2.55 * s]} material={toon("#e6c040")}>
            <sphereGeometry args={[0.13 * s, 8, 6]} />
          </mesh>
        </group>
      </RigidBody>
      {/* the tail: a kinematic sweeper along the floor */}
      <RigidBody ref={tail} type="kinematicPosition" colliders={false} position={rump} rotation={[0, angleAt(0), 0]} friction={0.1} restitution={0.85}>
        <CuboidCollider args={[0.14 * s, 0.16 * s, piece.tail / 2]} position={[0, 0.16 * s, -piece.tail / 2]} collisionGroups={OBSTACLE_GROUPS} />
        <mesh position={[0, 0.2 * s, -piece.tail / 2]} rotation={[Math.PI / 2, 0, 0]} material={coat} castShadow>
          <cylinderGeometry args={[0.2 * s, 0.09 * s, piece.tail, 10]} />
        </mesh>
        <mesh position={[0, 0.2 * s, -piece.tail]} material={toon("#f0e0c0")}>
          <sphereGeometry args={[0.13 * s, 8, 6]} />
        </mesh>
      </RigidBody>
    </group>
  );
}
