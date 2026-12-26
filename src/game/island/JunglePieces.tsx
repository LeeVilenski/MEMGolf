"use client";

// The set pieces on holes 7 to 9: the see-saw, the monkeys, the python and the
// river. What they do to a ball is in jungle.ts.
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { BananaPiece, IslandPropPiece, PythonPiece, RiverPiece, SeesawPiece } from "../holes/islandTypes";
import type { Vec2, Vec3 } from "../holes/types";
import { paintedToon, toon, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { loft, once } from "../beasts/loft";
import { Lump } from "../people/Folk";
import { Static } from "../Static";
import { useGame } from "../store";
import { plankTexture, repeated, waterTexture } from "../textures";
import { alongPython, flowAt, yawn } from "./clock";
import { islandLive, sinceIsland, sinceKnock } from "./fx";
import { GULP } from "./jungle";
import { Bit, Blob, Fern, Log, Palm, Rock, Tube, canopy, leaves } from "./parts";
import { pythonTexture } from "./textures";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const scenery = { noCam: true, noFade: true };
const fades = { fade: true, noCam: true };

// ------------------------------------------------------------------ the camp

/** A monkey, facing +z, sitting down. */
export function Monkey({ scale = 1 }: { scale?: number }) {
  const fur = "#8a5a38";
  const face = "#ffd6a8";
  return (
    <group scale={scale}>
      <Lump at={[0, 0.34, 0]} s={[0.27, 0.34, 0.25]} c={fur} />
      <Lump at={[0, 0.32, 0.15]} s={[0.18, 0.23, 0.135]} c={face} />
      <Lump at={[0, 0.88, 0.02]} s={[0.29, 0.28, 0.27]} c={fur} />
      {/* A heart of bare face, and a big round muzzle. */}
      {[-1, 1].map((k) => <Lump key={k} at={[k * 0.095, 0.93, 0.18]} s={[0.125, 0.13, 0.115]} c={face} />)}
      <Lump at={[0, 0.79, 0.2]} s={[0.19, 0.13, 0.145]} c={face} />
      <Lump at={[0, 0.865, 0.33]} s={[0.045, 0.026, 0.03]} c="#7a4a34" />
      {/* A tuft. */}
      {[-0.35, 0, 0.35].map((a) => <Lump key={a} at={[a * 0.12, 1.17, 0.03]} s={[0.03, 0.08, 0.03]} turn={[-0.3, 0, -a]} c={fur} />)}
      {[-1, 1].map((k) => (
        <group key={k}>
          <Lump at={[k * 0.3, 0.9, 0]} s={[0.075, 0.12, 0.1]} c={fur} />
          <Lump at={[k * 0.318, 0.9, 0.025]} s={[0.062, 0.088, 0.085]} c={face} />
          <Lump at={[k * 0.092, 0.945, 0.268]} s={[0.058, 0.068, 0.04]} c="#ffffff" />
          <Lump at={[k * 0.088, 0.94, 0.3]} s={[0.032, 0.042, 0.02]} c="#241812" />
          <Lump at={[k * 0.088 + 0.012, 0.957, 0.317]} s={0.01} c="#ffffff" />
          <Lump at={[k * 0.095, 1.035, 0.25]} s={[0.06, 0.017, 0.03]} turn={[0, 0, k * 0.12]} c={fur} />
          <mesh position={[k * 0.33, 0.4, 0.14]} rotation={[-0.7, 0, k * 0.35]} material={toon(fur)} castShadow>
            <capsuleGeometry args={[0.062, 0.42, 4, 12]} />
          </mesh>
          <Lump at={[k * 0.38, 0.19, 0.34]} s={[0.07, 0.06, 0.09]} c={face} />
          {/* Knees up, soles out. */}
          <Lump at={[k * 0.2, 0.13, 0.2]} s={[0.12, 0.12, 0.22]} turn={[0, k * 0.25, 0]} c={fur} />
          <Lump at={[k * 0.25, 0.11, 0.42]} s={[0.075, 0.1, 0.06]} turn={[0, k * 0.2, 0]} c={face} />
        </group>
      ))}
      <mesh position={[0, 0.775, 0.325]} rotation={[0.25, 0, Math.PI]} material={toon("#7a3a30")}>
        <torusGeometry args={[0.075, 0.013, 6, 14, Math.PI]} />
      </mesh>
      <mesh position={[0, 0.4, -0.42]} rotation={[0, Math.PI / 2, 0]} material={toon(fur)} castShadow>
        <torusGeometry args={[0.24, 0.045, 6, 18, 4.4]} />
      </mesh>
    </group>
  );
}

export function Seesaw({ piece }: { piece: SeesawPiece }) {
  const palm = useRef<THREE.Group>(null);
  const plank = useRef<THREE.Group>(null);
  const nut = useRef<THREE.Group>(null);
  const [lx, , z] = piece.low;
  const [hx] = piece.high;
  const l = hx - lx + 0.8;
  const tilt = Math.atan2(0.34, l);
  const top: Vec3 = [piece.palm[0] + 5, 5.4, z];
  useFrame(() => {
    const t = sinceKnock("shaken", gameRefs.physTime);
    if (palm.current) palm.current.rotation.z = t < 2 ? Math.sin(t * 24) * 0.05 * Math.exp(-t * 2) : 0;
    const down = t - piece.fall;
    if (plank.current) plank.current.rotation.z = down < 0 || down > 60 ? tilt : down < 0.12 ? tilt - (down / 0.12) * tilt * 2 : down < 3 ? -tilt : -tilt + clamp((down - 3) / 0.6) * tilt * 2;
    if (nut.current) {
      // Off the top, on to the high end, and away into the bushes.
      const u = clamp(t / piece.fall);
      if (t > piece.fall + 1.4) nut.current.visible = t > 60;
      else nut.current.visible = true;
      if (t > 60) nut.current.position.set(...top);
      else if (u < 1) nut.current.position.set(top[0] + (hx - top[0]) * u, top[1] + (0.4 - top[1]) * u * u, top[2]);
      else {
        const b = clamp(down / 1.4);
        nut.current.position.set(hx + b * 2.4, 0.3 + Math.sin(b * Math.PI) * 1.5, z + b * 3);
      }
      nut.current.rotation.z = -t * 3;
    }
  });
  const wood = toonMap(plankTexture(), "#ffd9a0");
  return (
    <>
      <group position={piece.palm} userData={fades}>
        <group ref={palm}>
          <Static>
            {/* Right over the see-saw, it leans. */}
            {Array.from({ length: 9 }, (_, i) => {
              const at = (u: number): Vec3 => [5 * u * u * 0.98 + u * 0.1, 0.2 + 5.6 * u, (z - piece.palm[2]) * u];
              const [a, b] = [at(i / 9), at((i + 1) / 9)];
              return <Tube key={i} at={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} r={0.24 - i * 0.012} r2={0.3 - i * 0.013} h={Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.05} rot={[0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])]} c={i % 2 ? "#a97b52" : "#94683f"} n={9} />;
            })}
            {/* A great fat foot to it. */}
            <Tube at={[0, 0.3, 0]} r={0.42} r2={0.8} h={0.75} c="#94683f" n={16} />
            <Tube at={[0, 0.74, 0]} r={0.3} r2={0.44} h={0.3} c="#a97b52" n={14} />
            {[0.6, 1.9, 3.2, 4.5, 5.7].map((a) => (
              <Blob key={a} at={[Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62]} r={0.2} c="#a97b52" scale={[1, 0.8, 1]} />
            ))}
            <group position={[5.05, 1.4, z - piece.palm[2]]}>
              <Palm at={[0, 3.9, 0]} h={0.5} lean={0} />
            </group>
            <group position={[2.6, 4.3, 0]} rotation={[0, 0.9, 0]}>
              <Monkey scale={0.85} />
            </group>
          </Static>
        </group>
      </group>
      <group userData={scenery}>
        <Static>
          <Log at={[(lx + hx) / 2, 0.12, z]} r={0.13} l={1.1} turn={Math.PI / 2} />
        </Static>
        <group ref={plank} position={[(lx + hx) / 2, 0.2, z]} rotation={[0, 0, tilt]}>
          <Static>
            <Bit at={[0, 0, 0]} size={[l, 0.06, 1.4]} c={wood} />
            <Tube at={[-l / 2 + 0.55, 0.035, 0]} r={0.36} h={0.02} c="#ffd34d" n={22} />
            <Tube at={[-l / 2 + 0.55, 0.045, 0]} r={0.2} h={0.02} c="#ff6a5a" n={22} />
            {[-1, 1].map((k) => (
              <Bit key={k} at={[l / 2 - 0.45, 0.045, k * 0.2]} size={[0.5, 0.02, 0.08]} rot={[0, k * 0.785, 0]} c="#7d5a3a" />
            ))}
          </Static>
        </group>
        <group ref={nut} position={top}>
          <Blob at={[0, 0, 0]} r={0.24} c="#7a4f2c" />
          <Blob at={[0.08, 0.12, 0.16]} r={0.05} c="#3a2418" />
        </group>
      </group>
    </>
  );
}

/** A bunch of bananas on a stalk, and whoever's minding them. */
export function Bananas({ piece }: { piece: BananaPiece }) {
  const thief = useRef<THREE.Group>(null);
  const sat = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = sinceKnock("bananaed", gameRefs.physTime);
    const got = t < 2.6 ? [...gameRefs.balls.values()].find((b) => b.haunt?.script.legs[0].toast === "Pinched by a monkey!") : undefined;
    const at = got?.body?.translation();
    if (thief.current) {
      thief.current.visible = !!at;
      // (The ball's held over his head.)
      if (at) {
        const last = thief.current.position;
        const dx = at.x - last.x;
        const dz = at.z - last.z;
        if (Math.hypot(dx, dz) > 0.01) thief.current.rotation.y = Math.atan2(dx, dz);
        thief.current.position.set(at.x, at.y - 1, at.z);
      }
    }
    if (sat.current) {
      sat.current.visible = !at;
      sat.current.position.y = 1.95 + (t < 1 ? Math.abs(Math.sin(t * 12)) * 0.25 : 0);
    }
  });
  return (
    <>
      <group position={piece.at} userData={fades}>
        <Static>
          <Tube at={[0, 0.95, 0]} r={piece.radius * 0.75} r2={piece.radius} h={2} c="#a8b45c" n={12} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = i * 0.62;
            return <Blob key={i} at={[Math.cos(a) * 0.32, 1.5 - Math.floor(i / 6) * 0.28, Math.sin(a) * 0.32]} r={0.1} c="#ffd93d" scale={[0.7, 1.9, 0.7]} rot={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]} />;
          })}
          {[0.4, 2.2, 4.1, 5.4].map((a) => (
            <Blob key={a} at={[Math.cos(a) * 0.75, 1.95, Math.sin(a) * 0.75]} r={0.5} c="#58b356" scale={[1.5, 0.1, 0.55]} rot={[0, -a, 0]} />
          ))}
        </Static>
        <group ref={sat} position={[0, 1.95, 0]} rotation={[0, -0.6, 0]}>
          <Static>
            <Monkey scale={0.8} />
          </Static>
        </group>
      </group>
      <group ref={thief} visible={false} userData={scenery}>
        <Static>
          <Monkey scale={0.8} />
        </Static>
      </group>
    </>
  );
}

/** The house in the tree: posts under it, a thatch over the back of it, and the tree. */
function TreeHouse() {
  const y = -3.4;
  return (
    <>
      <Static>
        {[[-2.7, -1.8], [-2.7, 1.6], [2.6, -2.6], [2.6, 2.6], [0, 2.9]].map(([x, z], i) => (
          <Tube key={i} at={[x, y / 2 - 0.15, z]} r={0.16} r2={0.2} h={-y + 0.1} rot={[z * 0.02, 0, -x * 0.02]} c={i % 2 ? "#8a6442" : "#7d5a3a"} n={8} />
        ))}
        <Tube at={[0, y / 2 - 0.1, 0]} r={0.75} r2={1.15} h={-y - 0.1} c="#8a6442" n={12} />
        <Tube at={[-0.4, 1.2, -4.2]} r={0.55} r2={0.9} h={9.6} c="#7d5a3a" n={12} />
        {/* Tins and a lamp along the rail. */}
        {[[-2.9, 1.2, "#ff6a5a"], [-1.4, 2.6, "#ffd34d"], [2.6, -2.7, "#4fb0a8"]].map(([x, z, c], i) => (
          <group key={i} position={[x as number, 0.45, z as number]}>
            <Tube at={[0, 0.14, 0]} r={0.13} h={0.28} c={c as string} n={12} />
          </group>
        ))}
      </Static>
      <group userData={fades}>
        <Static>
          {([[-0.4, 6.6, -4.2, 2.6], [-2.6, 6, -4.8, 1.9], [1.8, 6.1, -4.6, 2], [-0.8, 7.9, -5, 1.8]] as const).map(([x, yy, z, r], i) => (
            <mesh key={i} position={[x, yy, z]} geometry={canopy} scale={r} rotation={[0, i, 0]} material={leaves(["#5bb765", "#7cc96c", "#4a9f5e"][i % 3])} castShadow />
          ))}
          {/* Half a roof. */}
          {[-2.4, 2.4].map((x) => (
            <Tube key={x} at={[x, 1.3, -2.9]} r={0.09} h={2.6} c="#8a6442" n={7} />
          ))}
          <Bit at={[0, 2.75, -2.6]} size={[5.8, 0.22, 2.2]} rot={[0.4, 0, 0]} c="#e8b85f" />
          <Bit at={[0, 2.62, -2.6]} size={[5.9, 0.1, 2.35]} rot={[0.4, 0, 0]} c="#c98f3f" />
        </Static>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the python

/** How thick he is. */
const GIRTH = 0.44;

export function Python({ piece }: { piece: PythonPiece }) {
  const showcase = useContext(ShowcaseContext);
  const jaw = useRef<THREE.Group>(null);
  const chin = useRef<THREE.Group>(null);
  const lump = useRef<THREE.Mesh>(null);
  const loop = useRef<THREE.Group>(null);
  const lids = useRef<THREE.Group>(null);
  const zeds = useRef<THREE.Group>(null);
  const stalks = useRef<(THREE.Group | null)[]>([]);
  const skin = useMemo(() => toonMap(repeated(pythonTexture(), 14, 1)), []);
  const { body, coil, zed } = useMemo(() => {
    const pts = alongPython(piece).map(([x, z], i, all) => new THREE.Vector3(x, i === all.length - 1 ? 0.3 : GIRTH * 0.86, z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    // (Thinner towards the tail.)
    const g = new THREE.TubeGeometry(curve, 90, 1, 14, false);
    const p = g.attributes.position;
    const ring = 15;
    for (let i = 0; i <= 90; i++) {
      const u = i / 90;
      const r = GIRTH * (u < 0.08 ? 0.86 + u * 1.75 : 1 - clamp((u - 0.6) / 0.4) * 0.42);
      const c = curve.getPointAt(u);
      for (let k = 0; k < ring; k++) {
        const n = i * ring + k;
        p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r);
      }
    }
    g.computeVertexNormals();
    const [x, z1, z2] = piece.across;
    const over = new THREE.CatmullRomCurve3([[x + 0.6, 0.2, z1 - 2], [x + 0.2, 0.3, z1 - 0.4], [x, 0.36, (z1 + z2) / 2], [x, 0.36, z2 - 0.2], [x - 0.35, 0.34, z2 + 0.1]].map((q) => new THREE.Vector3(...(q as Vec3))));
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.font = "900 54px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#2c5a4a";
    ctx.strokeText("Z", 32, 34);
    ctx.fillStyle = "#fff";
    ctx.fillText("Z", 32, 34);
    return { body: g, coil: new THREE.TubeGeometry(over, 40, GIRTH * 0.86, 14, false), zed: new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }) };
  }, [piece]);
  useEffect(() => () => [body, coil, zed].forEach((g) => g.dispose()), [body, coil, zed]);
  useFrame(({ clock }) => {
    const t = gameRefs.physTime;
    const gulped = showcase ? 1e6 : sinceIsland("gulped", t);
    const shut = Math.min(gulped < 5 ? gulped : 1e6, showcase ? 1e6 : sinceIsland("flicked", t) < 1.5 ? 0 : 1e6);
    const open = shut < 1e6 ? (gulped < GULP.in ? 1 - gulped / GULP.in : 0) : yawn(showcase ? 0.8 : t);
    if (jaw.current) jaw.current.rotation.x = -open * 0.95;
    if (chin.current) chin.current.rotation.x = open * 0.12;
    const up = !showcase && islandLive.python === islandLive.turn;
    if (loop.current) loop.current.visible = up;
    if (lids.current) lids.current.visible = !up;
    zeds.current?.children.forEach((z, i) => {
      const u = (clock.elapsedTime * 0.3 + i / 3) % 1;
      z.visible = !up && open < 0.1 && !showcase && gulped > 5;
      z.position.set(piece.mouth[0] + 0.5 + u * 0.9, 1.2 + u * 1.7, piece.mouth[2] - 0.7);
      z.scale.setScalar(0.2 + u * 0.35);
    });
    if (lump.current) {
      const on = gulped > GULP.in * 0.6 && gulped < GULP.in + GULP.down;
      const at = gameRefs.ball?.translation();
      lump.current.visible = on && !!at;
      if (at) lump.current.position.set(at.x, GIRTH * 0.9, at.z);
      lump.current.scale.setScalar(on ? Math.min(1, (GULP.in + GULP.down - gulped) * 4) : 1);
    }
    const r = sinceKnock("rattled", t);
    const w = Math.min(r, sinceKnock("woken", t));
    stalks.current.forEach((g, i) => g && (g.rotation.z = w < 1.2 ? Math.sin(w * 34 + i) * 0.07 * Math.exp(-w * 3) : Math.sin(t * 0.9 + i) * 0.01));
  });
  const green = "#6fb04a";
  const pale = "#dff0a0";
  return (
    <>
      <group userData={scenery}>
        <mesh geometry={body} material={skin} castShadow receiveShadow />
        <mesh ref={lump} visible={false} material={skin} castShadow>
          <sphereGeometry args={[GIRTH * 1.5, 18, 12]} />
        </mesh>
        <group ref={loop} visible={false}>
          <mesh geometry={coil} material={skin} castShadow receiveShadow />
        </group>
        {/* His head: he's lying with his chin on the path. */}
        <group position={[piece.mouth[0], 0, piece.mouth[2] - 0.72]}>
          <group ref={chin} position={[0, 0.13, 0]}>
            <Static>
              <Blob at={[0, -0.02, 0.4]} r={0.62} c={green} scale={[1.12, 0.2, 1.15]} />
              <Blob at={[0, 0.05, 0.42]} r={0.54} c="#ff8a9a" scale={[1.1, 0.16, 1.1]} />
              <Bit at={[0, 0.13, 0.85]} size={[0.07, 0.02, 0.6]} c="#e0344a" />
              {[-1, 1].map((k) => (
                <Bit key={k} at={[k * 0.06, 0.13, 1.2]} size={[0.05, 0.02, 0.22]} rot={[0, k * 0.5, 0]} c="#e0344a" />
              ))}
            </Static>
          </group>
          <group ref={jaw} position={[0, 0.26, -0.1]}>
            <Static>
              <Blob at={[0, 0.13, 0.42]} r={0.66} c={green} scale={[1.12, 0.42, 1.2]} />
              <Blob at={[0, 0.02, 0.44]} r={0.58} c="#b8455a" scale={[1.08, 0.2, 1.12]} />
              <Blob at={[0, 0.34, 0.2]} r={0.4} c="#4f8f3a" scale={[1, 0.3, 1.2]} />
              {[-1, 1].map((k) => (
                <group key={k}>
                  <Blob at={[k * 0.4, 0.36, 0.42]} r={0.17} c="#ffe45a" />
                  <Blob at={[k * 0.45, 0.38, 0.55]} r={0.06} c="#20180f" scale={[0.6, 1.6, 0.8]} />
                  <Blob at={[k * 0.14, 0.24, 1.13]} r={0.04} c="#2c4a20" />
                  <Tube at={[k * 0.3, -0.12, 0.98]} r={0.01} r2={0.05} h={0.24} rot={[Math.PI, 0, 0]} c="#fffaf0" n={6} />
                </group>
              ))}
            </Static>
            <group ref={lids}>
              <Static>
                {[-1, 1].map((k) => (
                  <Blob key={k} at={[k * 0.4, 0.37, 0.42]} r={0.19} c={green} />
                ))}
                {[-1, 1].map((k) => (
                  <Bit key={k} at={[k * 0.44, 0.33, 0.6]} size={[0.2, 0.025, 0.03]} rot={[0, k * 0.25, 0]} c="#2c4a20" />
                ))}
              </Static>
            </group>
          </group>
        </group>
        <Static>
          <Blob at={[piece.body.at(-1)![0], 0.3, piece.body.at(-1)![1]]} r={GIRTH * 0.62} c={pale} />
        </Static>
        <group ref={zeds}>
          {[0, 1, 2].map((i) => (
            <sprite key={i} material={zed} visible={false} />
          ))}
        </group>
      </group>
      <group userData={fades}>
        {piece.bamboo.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]} ref={(g) => void (stalks.current[i] = g)}>
            <Static>
              <Stalk h={4.4 + (i % 3) * 0.7} r={0.13} />
            </Static>
          </group>
        ))}
      </group>
    </>
  );
}

function Stalk({ h, r }: { h: number; r: number }) {
  return (
    <>
      <Tube at={[0, h / 2, 0]} r={r * 0.8} r2={r} h={h} c="#a8c95a" n={9} />
      {Array.from({ length: Math.floor(h / 0.7) }, (_, k) => (
        <Tube key={k} at={[0, 0.35 + k * 0.7, 0]} r={r * 1.12} h={0.06} c="#7f9f3c" n={9} />
      ))}
      {[0.4, 2.3, 4.4].map((a, k) => (
        <Blob key={a} at={[Math.cos(a) * 0.4, h - 0.25 - k * 0.3, Math.sin(a) * 0.4]} r={0.4} c={k % 2 ? "#6cc05a" : "#8fd06a"} scale={[1.2, 0.08, 0.32]} rot={[0, -a, -0.35]} />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the river

const crocBody = () =>
  once("croc", () => {
    const [back, belly] = [new THREE.Color("#5f8a4a"), new THREE.Color("#cfd89a")];
    return loft([[0.02, -0.15, 0.02, 0.02], [0.05, -0.05, 0.36, 0.24], [0.08, 0.4, 0.46, 0.32], [0.08, 1.1, 0.68, 0.38], [0.08, 1.8, 0.7, 0.4], [0.05, 2.5, 0.52, 0.34], [0.03, 3.2, 0.3, 0.25], [0.01, 4, 0.16, 0.19], [0, 4.6, 0.05, 0.1], [0, 4.7, 0.005, 0.01]], { long: 40, round: 18, paint: (_, up) => (up < -0.4 ? belly : back) }).rotateY(Math.PI / 2);
  });
/** Snout to the west: it faces up the river. */
function Croc({ jaw, scale = 1 }: { jaw: (g: THREE.Group | null) => void; scale?: number }) {
  const c = "#5f8a4a";
  const teeth = (y: number, up: number) =>
    [-1, 1].flatMap((k) => [0, 1, 2, 3, 4].map((i) => <Tube key={`${k}${i}`} at={[-0.35 - i * 0.36, y, k * (0.36 - i * 0.035)]} r={0.005} r2={0.055} h={0.16} rot={[up ? 0 : Math.PI, 0, 0]} c="#fffaf0" n={5} />));
  return (
    <group scale={scale}>
      <Static>
        <mesh geometry={crocBody()} material={paintedToon()} castShadow receiveShadow />
        {/* Two rows of plates that close up into one along the tail. */}
        {Array.from({ length: 13 }, (_, i) => {
          const x = 0.35 + i * 0.33;
          const y = [0.36, 0.42, 0.47, 0.5, 0.5, 0.47, 0.42, 0.36, 0.31, 0.27, 0.23, 0.19, 0.15][i];
          return (i < 7 ? [-0.2 + i * 0.012, 0.2 - i * 0.012] : [0]).map((z) => (
            <mesh key={`${i}${z}`} position={[x, y, z]} rotation={[z * 1.4, 0, -0.15]} scale={[1.3, 1, 0.6]} material={toon("#3f6a34")} castShadow>
              <coneGeometry args={[0.11, 0.2 + (i > 6 ? 0.06 : 0), 6]} />
            </mesh>
          ));
        })}
        {[[0.75, 1], [0.75, -1], [2.35, 1], [2.35, -1]].map(([x, k]) => (
          <group key={`${x}${k}`} position={[x, -0.05, k * 0.6]}>
            <Lump at={[0, 0, k * 0.08]} s={[0.27, 0.2, 0.24]} c={c} />
            <Lump at={[-0.08, -0.16, k * 0.24]} s={[0.13, 0.2, 0.13]} c={c} />
            {[-0.35, 0, 0.35].map((a) => <Lump key={a} at={[-0.24, -0.31, k * (0.27 + a * 0.3)]} s={[0.17, 0.05, 0.05]} turn={[0, k * a, 0]} c="#4c7440" />)}
          </group>
        ))}
        <Blob at={[-1, -0.1, 0]} r={0.42} c={c} scale={[3, 0.3, 1]} />
        <Blob at={[-0.9, -0.02, 0]} r={0.36} c="#ff9a9a" scale={[2.7, 0.2, 0.9]} />
        {teeth(0.08, 1)}
      </Static>
      <group ref={jaw} position={[0.25, 0.12, 0]}>
        <Static>
          <Blob at={[-1.2, 0.08, 0]} r={0.42} c={c} scale={[3, 0.32, 1]} />
          <Blob at={[-1.1, 0.02, 0]} r={0.36} c="#d86a72" scale={[2.7, 0.2, 0.9]} />
          <Blob at={[0.1, 0.22, 0]} r={0.45} c={c} scale={[1, 0.7, 1.05]} />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Blob at={[-0.02, 0.52, k * 0.25]} r={0.15} c="#ffe45a" />
              <Blob at={[-0.13, 0.55, k * 0.27]} r={0.055} c="#20180f" scale={[0.6, 1.6, 0.7]} />
              <Blob at={[-2.25, 0.2, k * 0.14]} r={0.08} c="#3f6a34" />
            </group>
          ))}
          {teeth(-0.04, 0)}
        </Static>
      </group>
    </group>
  );
}

const LEAVES = 11;
/** How far the middle of a crocodile's mouth is in front of him. */
const REACH = 1.2;
export function River({ piece }: { piece: RiverPiece }) {
  const showcase = useContext(ShowcaseContext);
  const hole = useGame((s) => s.hole);
  const [x1, z1, x2, z2] = piece.water;
  const cup = useMemo<Vec2>(() => [hole.cup[0], hole.cup[2]], [hole]);
  const { water, streak, streaks, eddy } = useMemo(() => {
    const map = repeated(waterTexture(), 1, 1);
    // Streaks of foam: quick ones up the middle and slower ones along the bank.
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const g = c.getContext("2d")!;
    let s = 5;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.lineCap = "round";
    for (let i = 0; i < 34; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`;
      g.lineWidth = 2 + r() * 3;
      const [x, y, l] = [r() * 512, r() * 256, 40 + r() * 90];
      for (const o of [-512, 0, 512]) {
        g.beginPath();
        g.moveTo(x + o, y);
        g.quadraticCurveTo(x + o + l / 2, y + 5, x + o + l, y);
        g.stroke();
      }
    }
    const line = () => {
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    return {
      water: new THREE.MeshBasicMaterial({ map, color: "#4fc3c4", transparent: true, opacity: 0.62, depthWrite: false }),
      streak: new THREE.MeshBasicMaterial({ map: line(), transparent: true, opacity: 0.75, depthWrite: false }),
      streaks: new THREE.MeshBasicMaterial({ map: line(), transparent: true, opacity: 0.5, depthWrite: false }),
      eddy: new THREE.MeshBasicMaterial({ color: "#c9fff4", transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
    };
  }, []);
  useEffect(() => () => [water, streak, streaks, eddy].forEach((m) => m.dispose()), [water, streak, streaks, eddy]);
  const leaves = useRef<(THREE.Group | null)[]>([]);
  const way = useRef(Array.from({ length: LEAVES }, (_, i) => ({ x: x1 + 0.6 + i * ((x2 - x1) / LEAVES), z: z1 + 0.8 + ((i * 0.37) % 1) * (z2 - z1 - 1.6) })));
  const croc = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const W = x2 - x1;
  const D = z2 - z1;
  const far = D * 0.34;
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    streak.map!.offset.x = -t * (5.6 / 12);
    streaks.map!.offset.x = -t * (2.8 / 12);
    water.map!.offset.x = -t * 0.5;
    leaves.current.forEach((g, i) => {
      if (!g) return;
      const p = way.current[i];
      // (They go where the water takes a ball.)
      const w = showcase ? null : flowAt(piece, p.x, p.z, cup);
      if (!w || p.x > piece.croc - 1) {
        if (!showcase) [p.x, p.z] = [x1 + 0.3, z1 + 0.7 + ((i * 0.37 + t * 0.13) % 1) * D * 0.86];
      } else {
        p.x += w.x * dt;
        p.z += w.z * dt;
      }
      g.position.set(p.x, 0.05, p.z);
      g.rotation.y = i + t * 0.6;
    });
    if (rings.current) rings.current.rotation.y = -t * 0.9;
    const called = !showcase && islandLive.croc === islandLive.turn;
    const bit = showcase ? 1e6 : sinceIsland("crocked", t);
    // A ball adrift: he swims across to meet it, wherever it's coming down, and if it's got past him he goes after it.
    let prey: { x: number; y: number; z: number } | null = null;
    if (!showcase)
      for (const b of gameRefs.balls.values()) {
        const p = b.body?.isEnabled() ? b.body.translation() : null;
        const caught = b.haunt?.script.lost === "Croc lunch!";
        if (p && (caught || (b.moving && !b.haunt && p.y < 0.2 && flowAt(piece, p.x, p.z, cup))) && (caught || !prey)) prey = p;
      }
    if (croc.current) {
      const g = croc.current.position;
      const post = called ? piece.across + 1.1 : piece.croc + 1.7;
      const want = prey && (bit < 1.5 || !called || prey.x > piece.across + 0.8 || prey.z < z1 + 3.2) ? prey.z : called ? z1 + 1.8 : z1 + D * 0.5;
      const eating = bit < 1.5 && prey;
      const passed = !!prey && called && prey.x > piece.across + 0.8;
      const x = eating ? prey!.x + REACH : passed ? Math.min(piece.croc + 1.7, prey!.x + 2.2) : post;
      const k = Math.min(1, dt * (eating ? 14 : prey ? 5 : 2.5));
      g.x += (x - g.x) * k;
      g.z += (Math.max(z1 + 0.6, Math.min(z2 - 0.6, want)) - g.z) * k;
      // Down he goes with it.
      g.y = 0.06 + Math.sin(t * 1.4) * 0.03 - (bit > 0.6 && bit < 2.4 ? Math.sin(((bit - 0.6) / 1.8) * Math.PI) * 0.45 : 0);
      croc.current.rotation.z = eating && bit < 0.35 ? 0.12 : 0;
    }
    if (jaw.current) jaw.current.rotation.z = -(bit > 0.35 && bit < 1.6 ? 0.02 : 0.52 + Math.sin(t * 1.4) * 0.06);
  });
  const pool = piece.pool;
  return (
    <group userData={scenery}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x1 + x2) / 2, 0.03, (z1 + z2) / 2]} material={water} renderOrder={1}>
        <planeGeometry args={[W, D]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x1 + x2) / 2, 0.036, z1 + far + (D - far) / 2]} material={streak} renderOrder={2}>
        <StreakPlane w={W} d={D - far} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x1 + pool.at[0] - 1) / 2, 0.036, z1 + far / 2]} material={streaks} renderOrder={2}>
        <StreakPlane w={pool.at[0] - 1 - x1} d={far} />
      </mesh>
      <group ref={rings} position={[pool.at[0], 0.04, pool.at[1]]}>
        {[0.55, 1.05, 1.55].map((r, i) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, i * 2]} material={eddy} renderOrder={3}>
            <ringGeometry args={[r, r + 0.07, 32, 1, 0, 4.6]} />
          </mesh>
        ))}
      </group>
      {Array.from({ length: LEAVES }, (_, i) => (
        <group key={i} ref={(g) => void (leaves.current[i] = g)} position={[way.current[i].x, 0.05, way.current[i].z]}>
          <Blob at={[0, 0, 0]} r={0.2} c={["#8fd06a", "#ffd34d", "#ff9d5a"][i % 3]} scale={[1.5, 0.1, 0.7]} />
        </group>
      ))}
      <group ref={croc} position={[piece.croc + 1.9, 0.06, z1 + D * 0.5]}>
        <Croc jaw={(g) => void (jaw.current = g)} />
      </group>
      <Static>
        {/* Lilies and reeds round the pool, stones along the banks, and dinner. */}
        {([[1.5, -0.6], [1.9, 0.5], [1.6, 1.5]] as const).map(([x, z], i) => (
          <group key={i} position={[pool.at[0] + x, 0.04, pool.at[1] + z]}>
            <Tube at={[0, 0.01, 0]} r={0.34 - i * 0.05} h={0.03} c="#5fae4e" n={14} />
            {i === 1 && <Blob at={[0, 0.1, 0]} r={0.12} c="#ff9ac0" scale={[1, 0.8, 1]} />}
          </group>
        ))}
        {[0.02, 0.98].flatMap((v) =>
          Array.from({ length: 9 }, (_, i) => {
            const x = x1 + ((i + 0.3 + v * 0.4) / 9) * W;
            return x > x1 + 5 && x < x2 - 5.8 ? null : <Rock key={`${v}${i}`} at={[x, 0, z1 + v * D]} r={0.3 + ((i * 7) % 3) * 0.09} c={i % 2 ? "#8b9a86" : "#a3a894"} turn={i} />;
          }),
        )}
        <group position={piece.bucket}>
          <Tube at={[0, 0.3, 0]} r={0.36} r2={0.28} h={0.6} c="#7fa0b0" n={16} />
          <Tube at={[0, 0.58, 0]} r={0.38} h={0.06} c="#5a7a8a" n={16} />
          {[0, 1, 2, 3].map((i) => (
            <group key={i} position={[Math.cos(i * 1.6) * 0.14, 0.72, Math.sin(i * 1.6) * 0.14]} rotation={[Math.sin(i * 1.6) * 0.4, 0, -Math.cos(i * 1.6) * 0.4]}>
              <Blob at={[0, 0, 0]} r={0.1} c={i % 2 ? "#ffb05c" : "#8fc6e0"} scale={[0.6, 1.9, 0.9]} />
              <Blob at={[0, 0.22, 0]} r={0.08} c={i % 2 ? "#ffb05c" : "#8fc6e0"} scale={[0.4, 0.7, 1.4]} />
            </group>
          ))}
        </group>
      </Static>
    </group>
  );
}
/** A plane whose streaks are always the same size. */
function StreakPlane({ w, d }: { w: number; d: number }) {
  const g = useMemo(() => {
    const p = new THREE.PlaneGeometry(w, d);
    const uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 12, (uv.getY(i) * d) / 6);
    return p;
  }, [w, d]);
  return <primitive object={g} attach="geometry" />;
}

// ------------------------------------------------------------------ odds and ends

export function JungleProp({ piece }: { piece: IslandPropPiece }) {
  if (piece.item === "treehouse") return <TreeHouse />;
  if (piece.item === "bamboo")
    return (
      <group userData={fades}>
        <Static>
          {Array.from({ length: 9 }, (_, i) => (
            <group key={i} position={[Math.cos(i * 2.4) * (0.3 + i * 0.12), 0, Math.sin(i * 2.4) * (0.3 + i * 0.12)]} rotation={[Math.sin(i) * 0.06, 0, Math.cos(i) * 0.06]}>
              <Stalk h={4.2 + (i % 4) * 0.6} r={0.11} />
            </group>
          ))}
        </Static>
      </group>
    );
  return (
    <group userData={scenery}>
      <Static>
        {piece.item === "ferns" && (
          <>
            <Fern at={[0, 0, 0]} s={1.1} />
            <Fern at={[0.9, 0, 0.5]} s={0.8} turn={1} />
            <Fern at={[-0.7, 0, 0.6]} s={0.7} turn={2} />
          </>
        )}
        {piece.item === "mossylog" && (
          <>
            <Log at={[0, 0.2, 0]} r={0.24} l={3.9} />
            {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x, i) => (
              <Blob key={x} at={[x, 0.33, i % 2 ? 0.06 : -0.04]} r={0.3} c={i % 2 ? "#7fc25a" : "#6bb04c"} scale={[1.35, 0.52, 0.85]} />
            ))}
          </>
        )}
        {piece.item === "fallenlog" && (
          <>
            {/* It came down right across, and somebody's planed the top flat. */}
            <Tube at={[0, -0.32, 0]} r={0.52} r2={0.6} h={10} rot={[Math.PI / 2, 0, 0]} c="#94683f" n={14} />
            {[-1, 1].map((k) => (
              <group key={k}>
                <Tube at={[k * 1.02, 0.12, 0]} r={0.09} h={7} rot={[Math.PI / 2, 0, 0]} c="#a97b52" n={8} />
                <Blob at={[k * 1.02, 0.2, k * 1.4]} r={0.24} c="#7fc25a" scale={[0.7, 0.5, 1.8]} />
              </group>
            ))}
            <Fern at={[-1.7, -0.1, 4.7]} s={0.7} />
            <Fern at={[1.8, -0.1, -4.6]} s={0.8} turn={1} />
          </>
        )}
      </Static>
    </group>
  );
}
