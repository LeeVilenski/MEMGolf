"use client";

// The theatre's own set pieces: the carpet, the till, the chandelier, and everything that stands about.
import { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useBeforePhysicsStep } from "@react-three/rapier";
import type { CarpetPiece, ChandelierPiece, HousePropPiece, TheatrePiece, TillPiece, TripodPiece } from "../holes/theatreTypes";
import { CIRCLE, FOYER } from "../holes/theatre/plan";
import type { MoverPiece, SpinnerPiece, Vec3 } from "../holes/types";
import { CUP_RADIUS } from "../constants";
import { Flames, Halo, LightPool, shining } from "../haunted/Glow";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { watching } from "../online/role";
import { gameRefs } from "../refs";
import { ShowcaseContext } from "../showcase";
import { Static } from "../Static";
import { useGame } from "../store";
import { faceOf } from "../faces";
import { shuttle } from "../west/rules";
import { canvasTexture, repeated } from "../textures";
import { carpetAt, drawerAt, ringAt, rollRadius } from "./clock";
import { sinceCarried, sinceKnocked, theatreFx } from "./fx";
import { openDrawer } from "./mess";
import { stripRise } from "../ballRules";
import { RIDE, carpetSpares, rideAt, risers } from "./rules";
import { boardTexture, redCarpetTexture } from "./textures";
import { Person } from "./People";
import { ActPieceView, LinkingRings, actMover, actProp, onFoot } from "./Acts";

const GOLD = "#e6b450";
const still = { noCam: true, noFade: true };

// ------------------------------------------------------------------ the red carpet

const groundUnder = (p: CarpetPiece, z: number) => (z >= p.foot ? p.low : z <= p.top ? p.high : p.low + ((p.foot - z) / (p.foot - p.top)) * (p.high - p.low));

/** All of it laid flat, with the part that isn't there just now (and the cup) left out as it's drawn. */
function carpetCloth(p: CarpetPiece, cup: Vec3) {
  const n = 90;
  const v: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= n; i++) {
    const z = p.from + ((p.to - p.from) * i) / n;
    const y = groundUnder(p, z) + 0.014;
    v.push(p.x - p.width / 2, y, z, p.x + p.width / 2, y, z);
    uv.push(0, i / 5, 1, i / 5);
    if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const span = { value: new THREE.Vector2() };
  const m = new THREE.MeshToonMaterial({ map: redCarpetTexture(), gradientMap: toonGradient(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSpan = span;
    s.uniforms.uCup = { value: new THREE.Vector3(cup[0], cup[2], CUP_RADIUS + 0.03) };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLaid;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLaid = position.xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vLaid;\nuniform vec2 uSpan;\nuniform vec3 uCup;")
      .replace("void main() {", "void main() {\nif (vLaid.y < uSpan.x || vLaid.y > uSpan.y || distance(vLaid, uCup.xy) < uCup.z) discard;");
  };
  return { g, m, span };
}

function RedCarpet({ piece: p }: { piece: CarpetPiece }) {
  const showcase = useContext(ShowcaseContext);
  const hole = useGame((s) => s.hole);
  const cup = hole.id === "theatre-1" ? hole.cup : ([p.x, p.high, 3.5] as Vec3);
  const cloth = useMemo(() => carpetCloth(p, cup), [p, cup]);
  useEffect(() => () => (cloth.g.dispose(), cloth.m.dispose()), [cloth]);
  const roll = useRef<THREE.Mesh>(null);
  const boys = useRef<(THREE.Group | null)[]>([]);
  const zs = useRef(p.from + 0.6);
  const mats = useMemo(() => [toonMap(repeated(redCarpetTexture(), 1, 3)), toon("#f2c34e"), toon("#f2c34e")], []);
  const hop = useRef(0);
  useFrame((_, dt) => {
    const c = carpetAt(p, gameRefs.physTime);
    cloth.span.value.set(c.front, c.tail);
    const R = rollRadius(c);
    // Balls lying in its way are lifted over, not moved: it's nobody's turn to lose their place.
    let over = 0;
    if (!showcase && (c.phase === "roll" || c.phase === "unroll"))
      for (const rt of gameRefs.balls.values()) {
        const b = rt.body?.isEnabled() ? rt.body.translation() : null;
        if (!b || Math.abs(b.x - p.x) > p.width / 2 + 0.1 || (rt.moving && !carpetSpares(p, c, b.z, Math.hypot(rt.body!.linvel().x, rt.body!.linvel().z)))) continue;
        over = Math.max(over, 1 - THREE.MathUtils.smoothstep(Math.abs(b.z - c.at), R * 0.8, R + 0.9));
      }
    hop.current = over * 0.3;
    if (roll.current) {
      const lift = c.phase === "carry" ? Math.sin(Math.min(1, c.u) * Math.PI) * 0.5 + 0.25 * Math.sin(c.u * Math.PI) : hop.current;
      roll.current.position.set(p.x, groundUnder(p, c.at) + R + 0.01 + lift, c.at);
      roll.current.scale.set(R, 1, R);
      roll.current.rotation.set(c.phase === "carry" ? 0 : c.at * 3, 0, Math.PI / 2, "ZXY");
    }
    // The page boys: at the street end to kick it, behind the roll coming up, one at each end of it going down.
    const want = c.phase === "roll" ? c.at + R + 0.35 : c.phase === "carry" ? c.at : p.from + 0.6;
    zs.current += (want - zs.current) * (1 - Math.exp(-dt * 9));
    const t = gameRefs.physTime;
    boys.current.forEach((g, i) => {
      if (!g) return;
      const s = i ? 1 : -1;
      const z = zs.current;
      const back = c.phase === "wait" ? c.u : 0;
      const kick = c.phase === "unroll" ? Math.max(0, 1 - c.u * 4) : 0;
      const walking = c.phase === "roll" || c.phase === "carry";
      g.position.set(p.x + s * (p.width / 2 + 0.22), groundUnder(p, z) + (walking ? Math.abs(Math.sin(t * 9 + i)) * 0.05 : 0), z + back * 0.35);
      g.rotation.set(-0.42 * back + 0.5 * kick + (c.phase === "roll" ? 0.35 : 0), c.phase === "carry" ? 0 : Math.PI - s * 0.35, 0, "YXZ");
    });
  });
  const w = p.stepsWidth;
  return (
    <>
      <Static>
        {risers(p).map((z, i, all) => {
          const deep = all[0] - all[1];
          const h = i ? groundUnder(p, z) - p.low : 0.035;
          return (
            <group key={z}>
              <Bit at={[p.x, p.low + h / 2 - 0.02, z - deep / 2]} size={[w, h + 0.04, deep]} c={i % 2 ? "#e6d2b0" : "#dcc7a4"} />
              <Bit at={[p.x, p.low + h - 0.015, z - 0.02]} size={[w, 0.03, 0.05]} c="#b3946a" />
            </group>
          );
        })}
      </Static>
      <mesh geometry={cloth.g} material={cloth.m} receiveShadow frustumCulled={false} />
      <mesh ref={roll} material={mats} castShadow userData={still}>
        <cylinderGeometry args={[1, 1, p.width, 20]} />
      </mesh>
      {[0, 1].map((i) => (
        <group key={i} ref={(g) => void (boys.current[i] = g)} userData={still}>
          <Static>
            <Person coat="#c9243c" legs="#23213a" hat="pillbox" reach={0.5} skin={i ? "#8a5a3c" : "#f0b48c"} />
            {[0.8, 0.92, 1.04].map((y) => <Blob key={y} at={[0, y, 0.19]} r={0.02} c={GOLD} />)}
          </Static>
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the till

function Till({ piece: p }: { piece: TillPiece }) {
  const showcase = useContext(ShowcaseContext);
  const hole = useGame((s) => s.hole);
  const drawer = useRef<THREE.Group>(null);
  const flag = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const key = useRef<THREE.Group>(null);
  const went = useRef(-1);
  useBeforePhysicsStep(() => {
    if (showcase || watching(useGame.getState())) return;
    const at = theatreFx.knocks.rang?.t;
    if (at === undefined || went.current === at || gameRefs.physTime < at + p.delay) return;
    went.current = at;
    if (gameRefs.physTime < at + p.delay + 0.2) openDrawer(hole);
  });
  useFrame(() => {
    const since = sinceKnocked("rang", gameRefs.physTime);
    const out = drawerAt(since - p.delay);
    if (drawer.current) drawer.current.position.x = out * p.reach;
    if (flag.current) flag.current.position.y = 3.05 + 0.75 * Math.min(1, since * 6) * (since < p.delay + 2 ? 1 : 0);
    if (key.current) key.current.position.z = since < 0.35 ? -0.1 : 0;
    // It works itself up to it.
    const shake = since < p.delay ? (since / p.delay) ** 2 * 0.045 : 0;
    if (body.current) body.current.rotation.set(Math.sin(since * 47) * shake, 0, Math.sin(since * 39) * shake * 0.6);
  });
  const [x, y, z] = p.at;
  const mid = (p.key.x1 + p.key.x2) / 2;
  const armX = x - 0.62;
  const armZ = p.key.z - 0.75;
  return (
    <>
      <group ref={body} position={[x - 1.75, y - 0.06, z]} userData={still}>
        <Static>
          <Bit at={[0, 0.5, 0]} size={[3, 1.1, 3]} c="#b9812f" />
          <Bit at={[0, 1.09, 0]} size={[3.15, 0.1, 3.15]} c={GOLD} />
          <Bit at={[0.35, 1.7, 0]} size={[1.9, 1.1, 2.7]} c="#c9923a" rot={[0, 0, -0.42]} />
          <Bit at={[-0.75, 2, 0]} size={[1.1, 1.9, 2.8]} c="#b9812f" />
          <Bit at={[-0.75, 2.98, 0]} size={[1.3, 0.14, 3]} c={GOLD} />
          <Blob at={[-0.75, 3.1, 1.2]} r={0.16} c={GOLD} />
          <Blob at={[-0.75, 3.1, -1.2]} r={0.16} c={GOLD} />
          {Array.from({ length: 20 }, (_, i) => {
            const [r, k] = [Math.floor(i / 5), i % 5];
            return <Tube key={i} at={[0.28 + r * 0.3, 2.34 - r * 0.15, -1 + k * 0.5]} r={0.13} h={0.12} rot={[0, 0, -0.42]} c={i === 7 ? "#d11f36" : "#fff6ea"} n={12} />;
          })}
          {/* The scroll work down its sides. */}
          {[-1, 1].map((s) => [0, 1, 2].map((k) => <mesh key={`${s}${k}`} position={[-0.8 + k * 0.8, 0.55, s * 1.52]} material={toon(GOLD)}><torusGeometry args={[0.27, 0.05, 6, 18]} /></mesh>))}
        </Static>
        <group ref={flag} position={[-0.75, 3.05, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]} position={[0.1, 0, 0]} material={shining(boardTexture(["NO SALE"], "#fff6ea", "#8e1a32", 384, 128))}>
            <planeGeometry args={[1.9, 0.62]} />
          </mesh>
        </group>
      </group>
      {/* The drawer: its front is the wall at that end of the lane. */}
      <group ref={drawer}>
        <group position={[x - 0.02, y, z]}>
          <Static>
            <Bit at={[0, 0.24, 0]} size={[0.14, 0.56, p.half * 2]} c="#8a4a22" />
            <Bit at={[0.075, 0.26, 0]} size={[0.02, 0.4, p.half * 2 - 0.2]} c="#a35c2c" />
            <mesh position={[0.12, 0.28, 0]} rotation={[0, Math.PI / 2, 0]} material={toon(GOLD)}><torusGeometry args={[0.15, 0.035, 6, 16, Math.PI]} /></mesh>
            {[-1, 1].map((s) => <Bit key={s} at={[-1.5, 0.2, s * (p.half - 0.05)]} size={[3, 0.4, 0.08]} c="#8a4a22" />)}
            <Bit at={[-1.5, 0.04, 0]} size={[3, 0.06, p.half * 2 - 0.1]} c="#5d2f16" />
            {Array.from({ length: 16 }, (_, i) => <Tube key={i} at={[-0.35 - (i % 4) * 0.55, 0.14, -0.9 + Math.floor(i / 4) * 0.6]} r={0.17} h={0.12} c={i % 3 ? GOLD : "#d8dbe6"} n={14} />)}
          </Static>
        </group>
      </group>
      {/* The key, on the end of a long brass arm that runs back round the corner to the till. */}
      <Static>
        <Tube at={[armX, y + 0.62, (z - 1.5 + armZ) / 2]} r={0.05} h={z - 1.5 - armZ} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={8} />
        <Tube at={[(armX + mid) / 2, y + 0.62, armZ]} r={0.05} h={mid - armX} rot={[0, 0, Math.PI / 2]} c={GOLD} n={8} />
        <Blob at={[armX, y + 0.62, armZ]} r={0.09} c={GOLD} />
        <Blob at={[mid, y + 0.62, armZ]} r={0.09} c={GOLD} />
        {[0.25, 0.5, 0.75].map((k) => <Tube key={k} at={[armX, y + 0.27, armZ + (z - 1.5 - armZ) * k]} r={0.035} h={0.7} c="#b9812f" n={6} />)}
      </Static>
      <group ref={key}>
        <Static>
          <Tube at={[mid, y + 0.62, armZ + 0.24]} r={0.05} h={0.5} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={8} />
          <Bit at={[mid, y + 0.36, p.key.z - 0.13]} size={[1, 0.84, 0.24]} c="#fff6ea" />
          <Bit at={[mid, y + 0.36, p.key.z - 0.15]} size={[1.08, 0.92, 0.2]} c={GOLD} />
          <mesh position={[mid, y + 0.36, p.key.z - 0.004]} material={toonMap(boardTexture(["NO", "SALE"], "#fff6ea", "#8e1a32", 256, 220))}>
            <planeGeometry args={[0.96, 0.8]} />
          </mesh>
        </Static>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the chandelier

const DROP = 0.22;
/** How far the lowest candles hang above the platform: a ball rolls about under them. */
const CLEAR = 1.75;
/** The three chains (none of them on the way in from the tee, or on the side it tips a ball off). */
const CHAINS = [Math.PI / 2, (Math.PI * 7) / 6, -Math.PI / 6];

const liftTexture = () =>
  canvasTexture("theatre:lift", 256, 256, (c) => {
    c.fillStyle = "#3a1420";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#e6b450";
    c.lineWidth = 10;
    c.setLineDash([26, 16]);
    c.beginPath();
    c.arc(128, 128, 112, 0, 7);
    c.stroke();
    c.fillStyle = "#e6b450";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `64px ${faceOf("theatre")}`;
    c.fillText("LIFT", 128, 168);
    c.beginPath();
    c.moveTo(128, 46);
    c.lineTo(172, 100);
    c.lineTo(142, 100);
    c.lineTo(142, 126);
    c.lineTo(114, 126);
    c.lineTo(114, 100);
    c.lineTo(84, 100);
    c.fill();
  });

function Chandelier({ piece: p }: { piece: ChandelierPiece }) {
  const g = useRef<THREE.Group>(null);
  const crank = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const now = gameRefs.physTime;
    const ride = sinceCarried("winched", now);
    const cranked = sinceKnocked("cranked", now);
    let at: Vec3 = [p.at[0], p.at[1] + ringAt(p, now).h, p.at[2]];
    const whole = RIDE.up + RIDE.over + RIDE.off;
    const back = 1.4;
    const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    if (ride < whole) at = rideAt(p, ride);
    else if (ride < whole + back) at = mix(rideAt(p, whole), at, (ride - whole) / back);
    else if (cranked < DROP) at = mix(at, p.at, (cranked / DROP) ** 2);
    else if (cranked < 1.4) at = p.at;
    else if (cranked < 2.8) at = mix(p.at, at, (cranked - 1.4) / 1.4);
    g.current.position.set(...at);
    const tip = ride > RIDE.up + RIDE.over - 0.15 && ride < whole + 0.3 ? 0.3 : 0;
    g.current.rotation.x += (-tip - g.current.rotation.x) * 0.2;
    if (crank.current) crank.current.rotation.x = cranked < 1.2 ? cranked * 22 : ringAt(p, now).h * 2.2;
  });
  const R = p.radius + 0.25;
  const candle = (r: number, y: number, n: number, off = 0) => Array.from({ length: n }, (_, i): Vec3 => [Math.cos(((i + off) * 2 * Math.PI) / n) * r, y, Math.sin(((i + off) * 2 * Math.PI) / n) * r]);
  const [low, mid, high] = [candle(R, 0.36, 12), candle(R * 0.66, 1.5, 8, 0.5), candle(R * 0.36, 2.4, 5)];
  const [hx, hy, hz] = p.handle;
  const flat = (r: number, y: number, m: THREE.Material, key?: number) => (
    <mesh key={key} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={m} receiveShadow>
      <circleGeometry args={[r, 40]} />
    </mesh>
  );
  return (
    <>
      {/* The brass-rimmed place in the floor that it sits in: a low boss, so nothing stays on it. */}
      <Static>
        <group position={p.at}>
          {flat(p.radius + 0.14, 0.003, toon(GOLD))}
          {flat(p.radius + 0.03, 0.005, toonMap(liftTexture()))}
        </group>
      </Static>
      <group ref={g} position={p.at} userData={still}>
        <Static>
          {/* The platform: the middle of the foyer's mosaic. */}
          <Tube at={[0, -0.09, 0]} r={p.radius} r2={p.radius * 0.94} h={0.18} c={GOLD} n={40} />
          {([[p.radius, "#e6b450"], [p.radius * 0.95, "#8e1a32"], [p.radius * 0.8, "#efe4d2"], [p.radius * 0.72, "#2f6d74"]] as const).map(([r, c], i) => flat(r, 0.007 + i * 0.0025, toon(c), i))}
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, (i * Math.PI) / 6]} position={[0, 0.018, 0]} material={toon(i % 2 ? "#e6b450" : "#fbe08c")} receiveShadow>
              <shapeGeometry args={[ray(p.radius * (i % 2 ? 0.66 : 0.5))]} />
            </mesh>
          ))}
          {/* What it hangs by. */}
          {CHAINS.map((a) => {
            const [x, z] = [Math.cos(a), Math.sin(a)];
            const r = p.radius - 0.07;
            return (
              <group key={a}>
                <Tube at={[x * r, 0.05, z * r]} r={0.07} h={0.08} c="#fbe08c" n={10} />
                {Array.from({ length: 13 }, (_, i) => (
                  <mesh key={i} position={[x * (r + (0.32 * i) / 13), 0.13 + i * 0.14, z * (r + (0.32 * i) / 13)]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]} scale={[1, 1.5, 1]} material={toon(GOLD)}>
                    <torusGeometry args={[0.045, 0.014, 5, 10]} />
                  </mesh>
                ))}
              </group>
            );
          })}
          <Tube at={[0, 17.5 + CLEAR, 0]} r={0.035} h={28} c="#8a6a34" n={6} />
          <group position={[0, CLEAR, 0]}>
            {([[R, 0.13], [R * 0.66, 1.28], [R * 0.36, 2.18]] as const).map(([r, y]) => (
              <mesh key={r} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(GOLD)} castShadow>
                <torusGeometry args={[r, 0.07, 8, 40]} />
              </mesh>
            ))}
            {candle(1, 0, 6).map(([cx, , cz], i) => {
              const [r1, y1, r2, y2] = [R, 0.13, 0.06, 3.3];
              return (
                <group key={i} rotation={[0, -Math.atan2(cz, cx), 0]}>
                  <Tube at={[(r1 + r2) / 2, (y1 + y2) / 2, 0]} r={0.03} h={Math.hypot(r1 - r2, y2 - y1)} rot={[0, 0, Math.atan2(r1 - r2, y2 - y1)]} c="#c9923a" n={6} />
                </group>
              );
            })}
            {[...low, ...mid, ...high].map((q, i) => <Tube key={i} at={[q[0], q[1] - 0.12, q[2]]} r={0.05} h={0.24} c="#fff6ea" n={7} />)}
            {candle(R, 0, 24, 0.25).map((q, i) => (
              <mesh key={i} position={[q[0], 0.02 - (i % 2) * 0.07, q[2]]} scale={[0.05, 0.1, 0.05]} material={toon(i % 2 ? "#d8f0ff" : "#ffffff")}><octahedronGeometry args={[1, 0]} /></mesh>
            ))}
            <Blob at={[0, 3.3, 0]} r={0.16} c={GOLD} />
          </group>
        </Static>
        <group position={[0, CLEAR, 0]}>
          <Flames at={[...low, ...mid, ...high]} size={0.17} />
          <Halo at={[0, 1.3, 0]} size={8} strength={0.42} />
        </group>
      </group>
      <LightPool at={[p.at[0], p.at[1] + 0.025, p.at[2]]} size={9} strength={0.28} />
      {/* Told plainly, on the wall behind. */}
      <Static>
        <group position={[p.at[0] + 3.3, p.at[1], p.at[2] - 3.5]} userData={still}>
          {[-1, 1].map((s) => <Tube key={s} at={[s * 0.95, 0.8, 0]} r={0.05} h={1.6} c={GOLD} n={8} />)}
          <mesh position={[0, 1.45, 0.06]} material={toonMap(boardTexture(["LIFT TO CIRCLE", "Stop on platform"], "#8e1a32", "#ffe39a", 512, 230))}><planeGeometry args={[2.3, 1.03]} /></mesh>
          <Bit at={[0, 1.45, 0]} size={[2.4, 1.13, 0.09]} c={GOLD} />
        </group>
      </Static>
      {/* The winch, and the man who minds it. */}
      <Static>
        <Bit at={[hx, hy + 0.5, hz]} size={[0.44, 1, 0.44]} c="#4a4a66" />
        <Tube at={[hx, hy + 1.05, hz]} r={0.2} h={0.5} rot={[0, 0, Math.PI / 2]} c="#b98b52" n={14} />
        {[-0.27, 0.27].map((o) => <Tube key={o} at={[hx + o, hy + 1.05, hz]} r={0.27} h={0.05} rot={[0, 0, Math.PI / 2]} c={GOLD} n={16} />)}
        <Tube at={[hx, hy + 9, hz]} r={0.025} h={16} c="#8a6a34" n={5} />
      </Static>
      <group ref={crank} position={[hx - 0.34, hy + 1.05, hz]}>
        <Bit at={[0, 0.18, 0]} size={[0.05, 0.4, 0.07]} c="#2b2a3a" />
        <Tube at={[-0.12, 0.36, 0]} r={0.045} h={0.22} rot={[0, 0, Math.PI / 2]} c="#d11f36" n={8} />
      </group>
    </>
  );
}
function ray(r: number) {
  const s = new THREE.Shape();
  s.moveTo(0, r);
  s.lineTo(0.15, 0.14);
  s.lineTo(-0.15, 0.14);
  s.closePath();
  return s;
}

// ------------------------------------------------------------------ the photographer

function Tripod({ piece: p }: { piece: TripodPiece }) {
  const flash = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!flash.current) return;
    const t = sinceKnocked("flashed", gameRefs.physTime);
    flash.current.visible = t < 0.45;
    flash.current.scale.setScalar(Math.max(0.01, 1 + t * 3) * (1 - t / 0.45));
  });
  return (
    <group position={p.at}>
      <Static>
        {[0, 2.1, 4.2].map((a) => <Tube key={a} at={[Math.cos(a) * 0.24, 0.52, Math.sin(a) * 0.24]} r={0.03} h={1.1} rot={[Math.sin(a) * -0.42, 0, Math.cos(a) * 0.42]} c="#7a4a26" n={6} />)}
        <Bit at={[0, 1.22, 0]} size={[0.42, 0.42, 0.34]} c="#7a4a26" />
        <Bit at={[0, 1.22, 0.24]} size={[0.32, 0.32, 0.2]} c="#2b2333" />
        <Tube at={[0, 1.22, 0.42]} r={0.1} h={0.2} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={14} />
        <Blob at={[0, 1.24, -0.32]} r={0.3} c="#2b2333" scale={[1, 0.95, 1.1]} />
        <group position={[0.1, 0, -0.75]}><Person coat="#4a4458" reach={0.75} hat="bowler" /></group>
        <Tube at={[-0.42, 1.45, -0.3]} r={0.02} h={0.8} c="#8a8da4" n={6} />
        <Bit at={[-0.42, 1.86, -0.3]} size={[0.42, 0.05, 0.16]} c="#c8cbda" />
      </Static>
      <group ref={flash} position={[-0.42, 2, -0.3]} visible={false}>
        <Halo at={[0, 0, 0]} size={7} colour="#ffffff" strength={1} />
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ everything that just stands there

/** For a corner whose walls run off along -x and -z: brass, on a bead of gold, with an orange-red back. */
function Bank({ size }: { size: number }) {
  const l = size * Math.SQRT2;
  const wedge = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(-size, 0);
    s.lineTo(0, size);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }).rotateX(-Math.PI / 2);
  }, [size]);
  useEffect(() => () => wedge.dispose(), [wedge]);
  return (
    <Static>
      <mesh geometry={wedge} material={toon("#8e1a32")} castShadow receiveShadow />
      <group position={[-size / 2, 0, -size / 2]} rotation={[0, Math.PI / 4, 0]}>
        <Bit at={[0, 0.24, 0]} size={[l, 0.48, 0.2]} c={GOLD} />
        <Bit at={[0, 0.5, 0]} size={[l + 0.06, 0.07, 0.26]} c="#fbe08c" />
        <Bit at={[0, 0.24, -0.105]} size={[l - 0.3, 0.22, 0.02]} c="#fbe08c" />
        {[-1, 1].map((s) => <Blob key={s} at={[(s * l) / 2, 0.58, 0]} r={0.11} c={GOLD} />)}
      </group>
    </Static>
  );
}

function HouseProp({ piece: p }: { piece: HousePropPiece }) {
  const size = p.size ?? 1;
  const act = actProp(p);
  const inner =
    act ? (
      act
    ) : p.item === "bank" ? (
      <Bank size={size} />
    ) : p.item === "playbill" ? (
      <Static>
        <Bit at={[0, 0.72, 0]} size={[0.14, 1.36, 1.5]} c={GOLD} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.076, 0.74, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={toonMap(boardTexture(["TONIGHT!", "THE ROYAL", "ALBATROSS", "18 ACTS"], "#fff0cf", "#8e1a32", 384, 340))}>
            <planeGeometry args={[1.4, 1.24]} />
          </mesh>
        ))}
        <Bit at={[0, 0.05, 0]} size={[0.3, 0.1, 1.56]} c="#7a4a26" />
      </Static>
    ) : p.item === "kickplate" ? (
      <Static>
        <Bit at={[0, 0.2, 0]} size={[0.38, 0.52, size]} c={GOLD} />
        <Bit at={[0, 0.48, 0]} size={[0.44, 0.06, size + 0.06]} c="#fbe08c" />
        {[-0.4, -0.2, 0, 0.2, 0.4].map((k) => <Blob key={k} at={[-0.2, 0.24, k * size]} r={0.045} c="#b9812f" />)}
      </Static>
    ) : p.item === "bollard" ? (
      <Static>
        <Tube at={[0, 0.06, 0]} r={0.45} h={0.12} c="#b9812f" n={20} />
        <Tube at={[0, 0.42, 0]} r={0.36} r2={0.43} h={0.7} c={GOLD} n={18} />
        <Tube at={[0, 0.8, 0]} r={0.42} h={0.08} c="#fbe08c" n={18} />
        <Blob at={[0, 0.98, 0]} r={0.27} c={GOLD} />
        <Tube at={[0, 0.5, 0]} r={0.4} h={0.12} c="#8e1a32" n={18} />
      </Static>
    ) : p.item === "popcorn" ? (
      <Popcorn />
    ) : p.item === "stairs" ? (
      <StairRods />
    ) : p.item === "bust" ? (
      <Static>
        <Tube at={[0, 0.12, 0]} r={1.2} h={0.24} c="#cfc4b4" n={28} />
        <Tube at={[0, 0.85, 0]} r={0.8} r2={0.95} h={1.3} c="#e4dac9" n={24} />
        <Tube at={[0, 1.54, 0]} r={0.98} h={0.12} c="#cfc4b4" n={24} />
        {/* The founder: whiskers, a bow tie and an albatross on his head. */}
        <Blob at={[0, 2, 0]} r={0.62} c="#efe8dc" scale={[1.15, 0.62, 0.7]} />
        <Blob at={[0, 2.68, 0]} r={0.42} c="#efe8dc" scale={[0.9, 1.1, 0.95]} />
        <Blob at={[0, 2.6, 0.4]} r={0.09} c="#e4dac9" scale={[0.8, 1.2, 1]} />
        {[-1, 1].map((s) => <Blob key={s} at={[s * 0.18, 2.47, 0.38]} r={0.17} c="#d6ccba" scale={[1.2, 0.5, 0.6]} rot={[0, 0, s * -0.4]} />)}
        {[-1, 1].map((s) => <Blob key={s} at={[s * 0.32, 2.5, 0.14]} r={0.18} c="#d6ccba" scale={[0.6, 1.3, 0.8]} />)}
        <Blob at={[0, 3.24, 0]} r={0.22} c="#ffffff" scale={[0.9, 0.8, 1.4]} />
        {[-1, 1].map((s) => <Blob key={s} at={[s * 0.42, 3.3, -0.05]} r={0.36} c="#ffffff" scale={[1.2, 0.14, 0.4]} rot={[0, 0, s * 0.35]} />)}
        <Blob at={[0, 3.42, 0.28]} r={0.13} c="#ffffff" />
        <Tube at={[0, 3.4, 0.46]} r={0.02} r2={0.05} h={0.24} rot={[Math.PI / 2, 0, 0]} c="#f2a83c" n={8} />
        <mesh position={[0, 0.95, 0.93]} material={toonMap(boardTexture(["OUR FOUNDER", "never missed a putt"], "#c9923a", "#4a0a1c", 384, 160))}><planeGeometry args={[0.9, 0.4]} /></mesh>
      </Static>
    ) : (
      <Static>
        {/* The ice cream tricycle. */}
        <Bit at={[0, 0.72, 0.1]} size={[0.9, 0.62, 0.72]} c="#ff9db0" />
        <Bit at={[0, 1.06, 0.1]} size={[0.98, 0.08, 0.8]} c="#fff6ea" />
        <mesh position={[0, 0.74, 0.465]} material={toonMap(boardTexture(["ICES 1d"], "#fff6ea", "#c9243c", 256, 128))}><planeGeometry args={[0.74, 0.42]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.5, 0.34, 0.1]} rotation={[0, Math.PI / 2, 0]} material={toon("#2b2333")}><torusGeometry args={[0.3, 0.04, 6, 20]} /></mesh>)}
        <mesh position={[0, 0.28, -0.85]} rotation={[0, Math.PI / 2, 0]} material={toon("#2b2333")}><torusGeometry args={[0.25, 0.04, 6, 20]} /></mesh>
        <Bit at={[0, 0.5, -0.5]} size={[0.07, 0.07, 0.9]} c="#c9243c" />
        <Tube at={[0, 1.75, 0.1]} r={0.03} h={1.4} c="#fff6ea" n={6} />
        <Tube at={[0, 2.5, 0.1]} r={0.02} r2={0.95} h={0.42} c="#ff9db0" n={10} />
        <Tube at={[0, 2.3, 0.1]} r={0.95} r2={0.95} h={0.05} c="#fff6ea" n={10} />
        {([["#ffe39a", -0.2], ["#ff9db0", 0], ["#8a4a22", 0.2]] as const).map(([c, x]) => <Blob key={c} at={[x, 1.18, 0.1]} r={0.12} c={c} />)}
        <group position={[-0.1, 0, -1.25]}><Person coat="#fff6ea" legs="#4a6aa0" hat="cap" hatColour="#ff9db0" reach={0.6} tie /></group>
      </Static>
    );
  return (
    <group position={p.at} rotation={[0, p.rotation ?? 0, 0]}>
      {inner}
    </group>
  );
}

/** The grand stairs, going north from their foot: marble either side of the carpet, a shadow under every tread, and a brass rod to hold it down. */
function StairRods() {
  const n = 20;
  const [run, rise] = [12, CIRCLE - FOYER];
  // (The flight eases in and out: see stripRise.)
  const flight = { kind: "strip" as const, from: [0, 0, 0] as Vec3, to: [0, rise, -run] as Vec3, width: 4 };
  const at = (k: number): [number, number] => [rise * stripRise(flight, k / n), (-run * k) / n];
  return (
    <Static>
      {Array.from({ length: n }, (_, i) => {
        const [y1, z1] = at(i);
        const [y2, z2] = at(i + 1);
        const tilt = Math.atan2(y2 - y1, z1 - z2);
        return (
          <group key={i} position={[0, (y1 + y2) / 2, (z1 + z2) / 2]} rotation={[tilt, 0, 0]}>
            {[-1, 1].map((s) => <Bit key={s} at={[s * 1.68, 0.008, 0]} size={[0.34, 0.012, Math.hypot(y2 - y1, z2 - z1)]} c="#efe4d2" />)}
            <Bit at={[0, 0.008, 0.07]} size={[3.7, 0.014, 0.14]} c="#5c0c1e" />
            <Bit at={[0, 0.014, 0]} size={[3.2, 0.018, 0.05]} c={GOLD} />
          </group>
        );
      })}
    </Static>
  );
}

/** What somebody dropped on the way in. */
function Popcorn() {
  const bits = useMemo(() => {
    let s = 91;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 80 }, () => {
      const a = rnd() * 6.3;
      const k = Math.sqrt(rnd());
      return { at: [Math.cos(a) * k * 0.92, 0.04, Math.sin(a) * k * 0.72] as Vec3, r: 0.045 + rnd() * 0.03, c: rnd() > 0.3 ? "#fff3cf" : "#ffd98a" };
    });
  }, []);
  return (
    <Static>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[0.95, 0.75, 1]} material={toon("#d9a441")} receiveShadow><circleGeometry args={[1, 28]} /></mesh>
      {bits.map((b, i) => <mesh key={i} position={b.at} material={toon(b.c)}><icosahedronGeometry args={[b.r, 0]} /></mesh>)}
      <group position={[0.75, 0.24, 0.62]} rotation={[0, 0.7, Math.PI / 2 - 0.15]}>
        <Tube at={[0, 0, 0]} r={0.3} r2={0.22} h={0.62} c="#fff6ea" n={12} />
        {[0, 1, 2, 3, 4, 5].map((i) => <Bit key={i} at={[Math.cos(i * 1.047) * 0.262, 0, Math.sin(i * 1.047) * 0.262]} size={[0.03, 0.6, 0.11]} rot={[0, -i * 1.047, 0]} c="#d11f36" />)}
      </group>
    </Static>
  );
}

// ------------------------------------------------------------------ things that move about

/** Inside a mover: local x is the way it goes, and its middle's half its height up. */
export function TheatreMoverMesh({ piece }: { piece: MoverPiece }) {
  const g = useRef<THREE.Group>(null);
  const [w, h, d] = piece.size ?? [1, 1, 1];
  const kind = piece.style;
  useFrame(() => {
    if (!g.current) return;
    const t = gameRefs.physTime;
    if (kind === "paperboy" || kind === "latecomer" || onFoot(kind)) {
      const k = kind === "latecomer" ? 13 : onFoot(kind) ? 6 : 9;
      g.current.position.y = -h / 2 + Math.abs(Math.sin(t * k)) * 0.07;
      g.current.rotation.x = Math.sin(t * k) * 0.06;
    }
  });
  if (kind === "carpetroll")
    return (
      <Static>
        <Tube at={[0, 0.06, 0]} r={w / 2 + 0.05} h={d} rot={[Math.PI / 2, 0, 0]} c="#b3243c" n={20} />
        {[-1, 1].map((s) => <Tube key={s} at={[0, 0.06, (s * d) / 2]} r={w / 2 - 0.05} h={0.03} rot={[Math.PI / 2, 0, 0]} c="#f2c34e" n={20} />)}
        {[-1, 1].map((s) => <Tube key={s} at={[0, 0.06, (s * d) / 2 + s * 0.01]} r={0.12} h={0.04} rot={[Math.PI / 2, 0, 0]} c="#8e1a32" n={12} />)}
      </Static>
    );
  if (kind === "porter") return <Porter piece={piece} h={h} />;
  const act = actMover(piece);
  if (act) return <group ref={g} position={[0, -h / 2, 0]}>{act}</group>;
  return (
    <group ref={g} position={[0, -h / 2, 0]}>
      <Static>
        {/* (Movers go along their own x; people face +z.) */}
        <group rotation={[0, -Math.PI / 2, 0]}>
          {kind === "paperboy" ? (
            <>
              <Person coat="#7a6a4c" legs="#4a4458" hat="cap" reach={0.55} />
              <Bit at={[0.27, 0.78, 0.05]} size={[0.14, 0.34, 0.4]} c="#fff6ea" />
              <mesh position={[0, 0.85, 0.42]} material={toonMap(boardTexture(["EXTRA!"], "#fff6ea", "#23213a", 256, 128))}><planeGeometry args={[0.5, 0.28]} /></mesh>
            </>
          ) : (
            <>
              <Person coat="#1f1d33" legs="#1f1d33" hat="top" tie reach={0.5} />
              <Bit at={[0.1, 0.95, 0.45]} size={[0.2, 0.012, 0.1]} c="#ffe39a" />
              <Blob at={[0, 1.0, -0.18]} r={0.2} c="#8e1a32" scale={[1.1, 1.9, 0.4]} />
            </>
          )}
        </group>
      </Static>
    </group>
  );
}
/** A hansom cab, with its horse (which faces -x). */
export function Cab() {
  return (
    <group>
      <Bit at={[0.55, 1.05, 0]} size={[1.5, 1.05, 1.15]} c="#2b2333" />
      <Bit at={[0.55, 1.62, 0]} size={[1.62, 0.1, 1.28]} c="#1b1826" />
      <Bit at={[0.55, 0.62, 0]} size={[1.55, 0.12, 1.2]} c={GOLD} />
      <Bit at={[1.31, 1.2, 0]} size={[0.03, 0.4, 0.7]} c="#ffe39a" />
      {[-1, 1].map((s) => <Bit key={s} at={[0.5, 1.2, s * 0.585]} size={[0.6, 0.4, 0.03]} c="#ffe39a" />)}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.35, 0.62, s * 0.72]}>
          <mesh material={toon("#c9243c")}><torusGeometry args={[0.58, 0.05, 6, 28]} /></mesh>
          {[0, 1, 2, 3].map((k) => <Bit key={k} at={[0, 0, 0]} size={[1.1, 0.04, 0.04]} rot={[0, 0, (k * Math.PI) / 4]} c={GOLD} />)}
        </group>
      ))}
      {[-1, 1].map((s) => <Bit key={s} at={[-1.5, 0.75, s * 0.4]} size={[3, 0.06, 0.06]} c="#7a4a26" rot={[0, 0, -0.04]} />)}
      {[-1, 1].map((s) => <Blob key={s} at={[-0.3, 1.25, s * 0.68]} r={0.1} c="#ffe39a" />)}
      <group position={[1.42, 1.05, 0]} rotation={[0, -Math.PI / 2, 0]}><Person coat="#2f3f5c" hat="top" reach={0.6} /></group>
      <group position={[-2.4, 0, 0]}><CabHorse /></group>
    </group>
  );
}

const TRUNKS: [Vec3, Vec3, string][] = [
  [[-0.5, 0.52, 0], [0.95, 0.44, 0.72], "#8a4a22"],
  [[-0.58, 0.92, 0.04], [0.72, 0.36, 0.6], "#2f6d74"],
  [[-0.5, 1.2, -0.02], [0.5, 0.22, 0.42], "#c9923a"],
];
export const Trunk = ({ at, size: [w, h, d], c }: { at: Vec3; size: Vec3; c: string }) => (
  <group position={at}>
    <Bit at={[0, 0, 0]} size={[w, h, d]} c={c} />
    {[-0.3, 0.3].map((k) => <Bit key={k} at={[k * w, 0, 0]} size={[0.06, h + 0.02, d + 0.02]} c="#3a2418" />)}
    <Bit at={[0, h * 0.12, 0]} size={[w + 0.02, 0.03, d + 0.02]} c={GOLD} />
  </group>
);

/** A porter behind his trolley: piled up on the way to the ramp, empty on the way back. (Forwards is -x.) */
function Porter({ piece, h }: { piece: MoverPiece; h: number }) {
  const load = useRef<THREE.Group>(null);
  const man = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime;
    const { forward } = shuttle(piece, t);
    if (load.current) load.current.visible = forward;
    if (man.current) man.current.position.y = Math.abs(Math.sin(t * 8)) * 0.05;
  });
  return (
    <group position={[0, -h / 2, 0]}>
      <Static>
        <Bit at={[-0.42, 0.26, 0]} size={[1.24, 0.08, 0.86]} c="#c9923a" />
        {[-0.85, 0.02].map((x) => [-1, 1].map((s) => <Tube key={`${x}${s}`} at={[x, 0.13, s * 0.36]} r={0.13} h={0.07} rot={[Math.PI / 2, 0, 0]} c="#2b2333" n={14} />))}
        {[-1, 1].map((s) => <Tube key={s} at={[0.2, 0.62, s * 0.34]} r={0.03} h={0.75} rot={[0, 0, -0.12]} c={GOLD} n={6} />)}
        <Tube at={[0.25, 0.98, 0]} r={0.035} h={0.74} rot={[Math.PI / 2, 0, 0]} c={GOLD} n={6} />
      </Static>
      <group ref={load}>
        <Static>{TRUNKS.map(([at, size, c]) => <Trunk key={c} at={at} size={size} c={c} />)}</Static>
      </group>
      <group ref={man} position={[0.72, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <Static>
          <Person coat="#2f5f8a" legs="#23213a" hat="cap" hatColour="#c9243c" reach={0.85} />
        </Static>
      </group>
    </group>
  );
}

function CabHorse() {
  const c = "#7a4a2c";
  return (
    <group>
      <Blob at={[-0.1, 1.05, 0]} r={0.36} c={c} scale={[1.6, 0.95, 0.85]} />
      {[-0.5, 0.35].map((x) => [-1, 1].map((s) => <Tube key={`${x}${s}`} at={[x, 0.42, s * 0.17]} r={0.075} r2={0.055} h={0.86} c={c} n={7} />))}
      <Tube at={[-0.72, 1.45, 0]} r={0.12} r2={0.2} h={0.75} rot={[0, 0, 0.6]} c={c} n={9} />
      <Blob at={[-1.02, 1.74, 0]} r={0.18} c={c} scale={[1.6, 0.85, 0.8]} rot={[0, 0, 0.5]} />
      <Blob at={[-0.66, 1.62, 0]} r={0.2} c="#2b1a14" scale={[0.5, 1.7, 0.35]} rot={[0, 0, 0.6]} />
      <Tube at={[-0.84, 2.1, 0]} r={0.02} r2={0.05} h={0.4} c="#d11f36" n={6} />
      <Tube at={[0.52, 0.95, 0]} r={0.05} r2={0.1} h={0.7} rot={[0, 0, 0.2]} c="#2b1a14" n={7} />
    </group>
  );
}

/** The ticket wheel, standing in for the wagon wheel: brass arms that punch holes in anything. */
export function TicketWheel({ piece }: { piece: SpinnerPiece }) {
  if (piece.look && piece.look !== "tickets") return <LinkingRings piece={piece} />;
  const R = piece.radius;
  return (
    <Static>
      <Tube at={[0, 0.45, 0]} r={0.24} r2={0.3} h={0.9} c="#8e1a32" n={16} />
      <Tube at={[0, 0.94, 0]} r={0.62} h={0.34} c="#fff0cf" n={24} />
      <Tube at={[0, 0.94, 0]} r={0.63} h={0.07} c="#f2a83c" n={24} />
      <Tube at={[0, 1.14, 0]} r={0.2} h={0.12} c={GOLD} n={14} />
      {Array.from({ length: piece.arms }, (_, i) => (
        <group key={i} rotation={[0, (i / piece.arms) * Math.PI * 2, 0]}>
          <Bit at={[0, 0.2, R / 2]} size={[0.18, 0.32, R]} c={GOLD} />
          <Bit at={[0, 0.3, R - 0.16]} size={[0.3, 0.42, 0.32]} c="#c9923a" />
          <Bit at={[0, 0.2, R - 0.01]} size={[0.2, 0.05, 0.04]} c="#2b2333" />
        </group>
      ))}
    </Static>
  );
}

export function TheatrePieceView({ piece }: { piece: TheatrePiece }) {
  switch (piece.kind) {
    case "carpet":
      return <RedCarpet piece={piece} />;
    case "till":
      return <Till piece={piece} />;
    case "chandelier":
      return <Chandelier piece={piece} />;
    case "tripod":
      return <Tripod piece={piece} />;
    case "houseprop":
      return <HouseProp piece={piece} />;
    default:
      return <ActPieceView piece={piece} />;
  }
}
