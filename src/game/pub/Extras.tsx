"use client";

// The Pub's finishing touches: the small things on each hole that move, glow
// or speak up. Nothing here is solid and nothing here is a rule: it only
// shows (or gives a moment's warning of) what the hole is really doing, on
// the same physics clock the rules use.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BarrelMesh } from "../Contraptions";
import { useFrame } from "@react-three/fiber";
import type { HoleDef, Vec3 } from "../holes/types";
import type { PubPiece } from "../holes/pubTypes";
import { canvasTexture } from "../textures";
import { toon } from "../materials";
import { CUP_RADIUS } from "../constants";
import { gameRefs } from "../refs";
import { useGame } from "../store";
import { play } from "../sfx";
import { currentFlowing, windAt } from "../ballRules";
import { flapAngle } from "./rules";
import { dimAt, shutterDown } from "./clock";
import { cornerFx } from "./corner/state";
import { PAYOUT, paidOutAt, reelAt, thumpAt } from "./corner/rules";
import type { FruitMachinePiece, JukeboxPiece, ReelSymbol } from "../holes/pubCornerTypes";
import { LampPool } from "./Shade";
import { HideInOverview } from "./Props";

type V3 = [number, number, number];
const FLAT: V3 = [-Math.PI / 2, 0, 0];

function pieceOf<K extends PubPiece["kind"]>(hole: HoleDef, kind: K) {
  return hole.pieces.find((p) => p.kind === kind) as Extract<PubPiece, { kind: K }> | undefined;
}
const ballAt = () => (gameRefs.ball?.isEnabled() ? gameRefs.ball.translation() : null);
/** Has the ball just played been holed in one? Its drop's number if so. */
const useAce = () => useGame((s) => (s.lastHoled?.strokes === 1 ? s.lastHoled.id : 0));

/** Somebody saying something: a card that pops up over their head, shown while `when()` is true. */
function Says({ at, text, size = 1, when }: { at: Vec3; text: string; size?: number; when: () => boolean }) {
  const s = useRef<THREE.Sprite>(null);
  const k = useRef(0);
  const mat = useMemo(() => {
    const map = canvasTexture(`pub-says:${text}`, 512, 160, (c) => {
      c.clearRect(0, 0, 512, 160);
      c.fillStyle = "#fffaf0";
      c.strokeStyle = "#2b170b";
      c.lineWidth = 7;
      c.beginPath();
      c.roundRect(8, 8, 496, 112, 44);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(225, 116);
      c.lineTo(250, 154);
      c.lineTo(285, 116);
      c.fill();
      c.stroke();
      c.fillRect(230, 104, 50, 13);
      c.fillStyle = "#2b170b";
      c.textAlign = "center";
      c.textBaseline = "middle";
      let px = 62;
      do c.font = `800 ${px}px Georgia, serif`;
      while (c.measureText(text).width > 450 && (px -= 4) > 20);
      c.fillText(text, 256, 66);
    });
    return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false });
  }, [text]);
  useFrame((_, dt) => {
    const g = useGame.getState();
    const on = g.phase !== "menu" && !g.overview && when();
    k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 12);
    if (!s.current) return;
    s.current.visible = k.current > 0.03;
    s.current.scale.set(3.2 * size * k.current, size * k.current, 1);
  });
  return <sprite ref={s} position={at} material={mat} visible={false} />;
}

/** Things drifting up and fading: steam, embers, bubbles, dust. */
function Drift({ at, spread, rise, n, colour, size, speed = 0.25, glow = false, strength = () => 1 }: { at: Vec3; spread: [number, number]; rise: number; n: number; colour: string; size: number; speed?: number; glow?: boolean; strength?: () => number }) {
  const pts = useRef<THREE.Points>(null);
  const seeds = useMemo(() => Array.from({ length: n }, (_, i) => [((i * 0.618) % 1) * 2 - 1, ((i * 0.367 + 0.2) % 1) * 2 - 1, (i * 0.777) % 1, 0.7 + ((i * 0.53) % 1) * 0.6]), [n]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    return g;
  }, [n]);
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size,
        color: colour,
        map: canvasTexture("pub-puff", 64, 64, (c) => {
          const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, "rgba(255,255,255,1)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.clearRect(0, 0, 64, 64);
          c.fillStyle = g;
          c.fillRect(0, 0, 64, 64);
        }),
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    [size, colour, glow],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    const c = geo.getAttribute("color") as THREE.BufferAttribute;
    const s = strength();
    seeds.forEach(([x, z, ph, v], i) => {
      const u = (t * speed * v + ph) % 1;
      p.setXYZ(i, x * spread[0] + Math.sin(t * 1.3 + i * 2.1) * 0.12 * rise * u, u * rise, z * spread[1] + Math.cos(t * 1.1 + i) * 0.1 * rise * u);
      c.setXYZW(i, 1, 1, 1, s * Math.sin(u * Math.PI) * (glow ? 1 : 0.4));
    });
    p.needsUpdate = c.needsUpdate = true;
  });
  return <points ref={pts} geometry={geo} material={mat} position={at} frustumCulled={false} />;
}

/** A pool of light that comes and goes. */
function LivePool({ at, radius, colour, k }: { at: Vec3; radius: number; colour: string; k: (t: number) => number }) {
  const m = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: colour,
        map: canvasTexture("pub-live-pool", 128, 128, (c) => {
          const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
          g.addColorStop(0, "rgba(255,255,255,0.8)");
          g.addColorStop(0.6, "rgba(255,255,255,0.3)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.clearRect(0, 0, 128, 128);
          c.fillStyle = g;
          c.fillRect(0, 0, 128, 128);
        }),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
    [colour],
  );
  useFrame(({ clock }) => {
    m.opacity = k(clock.elapsedTime);
  });
  return (
    <mesh position={at} rotation={FLAT} material={m}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  );
}

/** Big letters across the hole for an ace that deserves them. */
function Shout({ at, text, size = 1 }: { at: Vec3; text: string; size?: number }) {
  const ace = useAce();
  const from = useRef({ id: 0, t: 0 });
  useEffect(() => {
    if (ace && from.current.id !== ace) from.current = { id: ace, t: performance.now() };
  }, [ace]);
  return <Says at={at} text={text} size={size} when={() => ace > 0 && from.current.id === ace && performance.now() - from.current.t < 3500} />;
}

// ---------------------------------------------------------------- by hole

/** 1: the light of the bar through the cat flap, and somebody's wet shoes. */
function Hole1({ hole }: { hole: HoleDef }) {
  const flap = pieceOf(hole, "catflap");
  if (!flap) return null;
  const print = toon("#3b2f28");
  return (
    <>
      <LivePool at={[flap.at[0], 0.02, flap.at[2] + 0.75]} radius={1} colour="#ffb45a" k={() => 0.12 + Math.min(1, Math.abs(flapAngle(flap, gameRefs.physTime))) * 0.8} />
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[-0.95 + (i % 2) * 0.32 + i * 0.03, 0.014, 7.2 - i * 0.62]} rotation={[0, 0.1, 0]}>
          <mesh rotation={FLAT} scale={[0.1, 0.17, 1]} material={print}>
            <circleGeometry args={[1, 14]} />
          </mesh>
          <mesh rotation={FLAT} position={[0, 0, 0.25]} scale={[0.08, 0.08, 1]} material={print}>
            <circleGeometry args={[1, 12]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** 2: the fire breathing, and a shower of sparks when a ball goes into the ash. */
function Hole2() {
  const burst = useRef(-10);
  const flick = (t: number) => 0.8 + Math.sin(t * 9) * 0.1 + Math.sin(t * 14.3) * 0.1;
  useFrame(() => {
    const p = ballAt();
    if (p && p.y < -0.15 && p.x > -1.4 && p.z > -2.6 && p.z < 8.4 && gameRefs.physTime - burst.current > 2) burst.current = gameRefs.physTime;
  });
  return (
    <>
      <LivePool at={[2.6, -0.35, 3.2]} radius={4.6} colour="#ff7a2a" k={(t) => 0.5 * flick(t)} />
      <LivePool at={[-3.2, 0.03, 2.2]} radius={3.6} colour="#ff9a4a" k={(t) => 0.17 * flick(t)} />
      <Drift at={[3, 0, 3.2]} spread={[2, 2.6]} rise={4} n={14} colour="#ffb04a" size={0.16} glow />
      <Drift at={[1.4, -0.3, 2]} spread={[1.8, 3]} rise={3} n={46} colour="#ffc04a" size={0.24} speed={0.9} glow strength={() => Math.max(0, 1 - (gameRefs.physTime - burst.current) / 1.6)} />
    </>
  );
}

/** 4: rings running up the spilt beer while her fan's going. */
function Hole4({ hole }: { hole: HoleDef }) {
  const wind = hole.pieces.find((p) => p.kind === "wind");
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useMemo(() => [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: "#fff3cf", transparent: true, opacity: 0, depthWrite: false })), []);
  useFrame(() => {
    if (!wind || wind.kind !== "wind") return;
    const t = gameRefs.physTime;
    const gust = windAt(wind, t).gust;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const u = (t * 0.55 + i / 4) % 1;
      m.position.set(1.15 + (-1.3 - 1.15) * u, wind.from[1] + 0.015, -6.6 * u + 0.6 * (1 - u));
      m.scale.setScalar(0.5 + u * 0.4);
      mats[i].opacity = gust * 0.55 * Math.sin(u * Math.PI);
    });
  });
  return (
    <>
      {mats.map((m, i) => (
        <mesh key={i} ref={(r) => void (rings.current[i] = r)} rotation={FLAT} material={m} renderOrder={3}>
          <ringGeometry args={[0.36, 0.42, 24]} />
        </mesh>
      ))}
    </>
  );
}

/** 5: a wave of froth running down the gutter at the front of each flood. */
function Hole5({ hole }: { hole: HoleDef }) {
  const surge = hole.pieces.find((p) => p.kind === "current");
  const wave = useRef<THREE.Group>(null);
  const since = useRef(9);
  useFrame((_, dt) => {
    if (!surge || surge.kind !== "current" || !wave.current) return;
    since.current = currentFlowing(surge, gameRefs.physTime) ? since.current + dt : 0;
    const x = Math.max(surge.from[0], surge.to[0]) - since.current * 4.2;
    wave.current.visible = since.current > 0 && x > Math.min(surge.from[0], surge.to[0]);
    wave.current.position.set(x, surge.y - Math.max(0, 0.9 - x) * 0.067, (surge.from[1] + surge.to[1]) / 2);
  });
  return (
    <>
      <group ref={wave} visible={false}>
        {[-0.45, -0.22, 0, 0.22, 0.45].map((z, i) => (
          <mesh key={z} position={[-0.12 + Math.abs(z) * 0.5, 0.05, z]} scale={[1, 0.6, 1]} material={toon("#fff6dc")}>
            <sphereGeometry args={[0.13 + (i % 2) * 0.04, 8, 6]} />
          </mesh>
        ))}
      </group>
      <Says at={[7.6, 13.4, -6.4]} text="Whoa... whoa!" size={1.3} when={() => !!surge && surge.kind === "current" && !currentFlowing(surge, gameRefs.physTime) && currentFlowing(surge, gameRefs.physTime + 1.4)} />
    </>
  );
}

/** 7: the chalk where good players have found the angle, and the baulk line with its D. */
function Hole7({ hole }: { hole: HoleDef }) {
  const [tx, y, tz] = hole.tee;
  const chalk = useMemo(() => new THREE.MeshBasicMaterial({ color: "#eef4ea", transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), []);
  return (
    <>
      <mesh position={[tx, y + 0.012, tz]} rotation={FLAT} material={chalk}>
        <ringGeometry args={[0.2, 0.235, 28]} />
      </mesh>
      <mesh position={[tx, y + 0.012, tz]} rotation={[-Math.PI / 2, 0, 0]} material={chalk}>
        <ringGeometry args={[1.02, 1.05, 40, 1, 0, Math.PI]} />
      </mesh>
      {/* A smudge of blue dust on the cloth by the cushion everybody uses. */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[2.86 - i * 0.05, y + 0.012, 1.1 + i * 0.2]} rotation={FLAT} scale={[0.09, 0.2, 1]}>
          <circleGeometry args={[1, 12]} />
          <meshBasicMaterial color="#8fc4ff" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

/** 9: what you find under a pub table. */
function Hole9() {
  const shoe = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!shoe.current) return;
    const t = clock.elapsedTime;
    shoe.current.children.forEach((c, i) => {
      // A tapping foot, then a rest.
      c.rotation.x = Math.sin(t * 0.35 + i * 2) > 0.2 ? -Math.max(0, Math.sin(t * 7 + i)) * 0.16 : 0;
    });
  });
  const gum = ["#f29ab8", "#c9e0d0", "#e8e0c8"];
  return (
    <>
      {/* Gum trodden into the boards, and a beer mat or two that never made it back. */}
      {[[-2.6, 3.1], [2.9, -5.4], [-3.4, -3.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.02, z]} scale={[0.16, 0.03, 0.13]} material={toon(gum[i])}>
          <sphereGeometry args={[1, 10, 6]} />
        </mesh>
      ))}
      {[[-5.4, 11.8, 0.4], [4.9, 6.4, 1.1]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.025, z]} rotation={[-Math.PI / 2, 0, r]} material={toon(i ? "#b8342a" : "#d8c088")}>
          <planeGeometry args={[0.8, 0.8]} />
        </mesh>
      ))}
      {/* Somebody sat along the wall, foot tapping to the jukebox. */}
      <HideInOverview>
        <group ref={shoe}>
          {[-1.1, 0.5].map((z) => (
            <group key={z} position={[-8.4, 0, z - 2]} rotation={[0, 0, 0]}>
              <group rotation={[0, Math.PI / 2, 0]}>
                <mesh position={[0, 0.32, 0.5]} scale={[0.5, 0.36, 1.1]} material={toon("#4a2414")} castShadow>
                  <sphereGeometry args={[1, 14, 10]} />
                </mesh>
                <mesh position={[0, 0.07, 0.5]} material={toon("#1a1210")}>
                  <boxGeometry args={[0.95, 0.14, 2.2]} />
                </mesh>
                <mesh position={[0, 2.6, -0.2]} material={toon("#34405c")} castShadow>
                  <cylinderGeometry args={[0.6, 0.48, 4.4, 12]} />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      </HideInOverview>
    </>
  );
}

/** 10: a spotlight on the bull. */
function Hole10({ hole }: { hole: HoleDef }) {
  const [x, y, z] = hole.cup;
  return (
    <>
      <LampPool at={[x, y + 0.03, z]} radius={2.6} colour="#fff0c4" strength={0.8} />
      <Shout at={[x, y + 3.6, z - 1]} text="ONE HUNDRED AND EIGHTY!" size={1.7} />
    </>
  );
}

const SYMBOL: Record<ReelSymbol, string> = { cherries: "🍒", lemons: "🍋", bars: "BAR", bell: "🔔" };
function symbolCard(s: ReelSymbol) {
  return canvasTexture(`pub-slot-light:${s}`, 128, 128, (c) => {
    c.fillStyle = s === "cherries" ? "#ffe45e" : "#fff7e2";
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = s === "cherries" ? "#e53935" : "#5b2a86";
    c.lineWidth = 12;
    c.strokeRect(6, 6, 116, 116);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#1a1a1a";
    c.font = s === "bars" ? "900 46px Arial, sans-serif" : "72px serif";
    c.fillText(SYMBOL[s], 64, 68);
  });
}

/** 11: what the reel's showing, repeated by the slot where you can see it from the tee; coins on a win; the beat on the carpet. */
function Hole11({ hole }: { hole: HoleDef }) {
  const fm = pieceOf(hole, "fruitmachine") as FruitMachinePiece | undefined;
  const juke = pieceOf(hole, "jukebox") as JukeboxPiece | undefined;
  const cards = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ map: symbolCard("lemons"), fog: false })), []);
  const rings = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: "#ff7ad9", transparent: true, opacity: 0, depthWrite: false })), []);
  const coins = useRef<THREE.Group>(null);
  const paid = useRef(-100);
  useFrame(() => {
    const t = gameRefs.physTime;
    if (fm)
      cards.forEach((m, i) => {
        const map = symbolCard(reelAt(fm, t + i * fm.step).symbol);
        if (m.map !== map) m.map = map;
        m.color.setScalar(i ? 0.5 : 1);
      });
    if (juke) rings.forEach((m, i) => (m.opacity = 0.12 + thumpAt(juke, t - i * 0.07) * 0.55));
    const since = t - cornerFx.slotAt;
    const win = cornerFx.symbol === "cherries" && since >= 0 && since < 7;
    // (Chinking all the way down the chute.)
    if (win && since > PAYOUT.hold && since < PAYOUT.hold + PAYOUT.roll + 1 && t - paid.current > 0.16) {
      paid.current = t;
      play("chime", 0.35);
    }
    if (coins.current) {
      coins.current.visible = win;
      coins.current.children.forEach((c, i) => {
        // After the ball down the chute, and into a heap round the cup.
        const s = since - PAYOUT.hold - 0.22 - i * 0.07;
        const a = i * 2.4;
        const r = CUP_RADIUS + 0.16 + ((i * 0.37) % 1) * 0.3;
        const q = paidOutAt(fm!, s, { x: hole.cup[0] + Math.cos(a) * r, y: hole.cup[1] + 0.02 + (i % 3) * 0.012, z: hole.cup[2] + Math.sin(a) * r }, 0.05);
        c.position.set(q.x, q.y, q.z);
        const flat = s > PAYOUT.roll + PAYOUT.drop;
        c.rotation.set(flat ? 0 : Math.PI / 2, 0, flat ? 0.06 * (i % 3) : -s * 14);
        c.visible = s > 0;
      });
    }
  });
  if (!fm || !juke) return null;
  return (
    <>
      {/* The big one is up now; the small ones are next. */}
      {cards.map((m, i) => (
        <mesh key={i} position={[fm.slot[0] + (i ? 0.75 + i * 0.55 : 0), fm.slot[1] + (i ? 1.05 : 1.25), fm.slot[2] - 0.02]} material={m}>
          <planeGeometry args={i ? [0.5, 0.5] : [1.05, 1.05]} />
        </mesh>
      ))}
      {rings.map((m, i) => (
        <mesh key={i} position={[juke.at[0], 0.014, juke.at[2]]} rotation={FLAT} material={m}>
          <ringGeometry args={[juke.reach * (0.76 + i * 0.12) - 0.05, juke.reach * (0.76 + i * 0.12), 72]} />
        </mesh>
      ))}
      <group ref={coins} visible={false}>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} material={toon("#f2c14e")}>
            <cylinderGeometry args={[0.065, 0.065, 0.018, 14]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** 12: the padded pit behind the cup. */
function Hole12() {
  return (
    <group position={[0, -1.05, -10.1]}>
      <mesh rotation={FLAT} material={toon("#3a1518")} receiveShadow>
        <planeGeometry args={[7.8, 2.9]} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[-3.3 + i * 1.1, 0.14, -0.9]} scale={[0.52, 0.22, 0.5]} material={toon(i % 2 ? "#6e2a2a" : "#7e3430")}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/** The keg that can't hold its beer: it shudders, then blows its bung and floods the floor. */
function LeakyKeg({ hole }: { hole: HoleDef }) {
  const flood = hole.pieces.find((p) => p.kind === "current");
  const keg = useRef<THREE.Group>(null);
  const jet = useRef<THREE.Group>(null);
  const k = useRef(0);
  const beer = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e8a62c", transparent: true, opacity: 0.85, side: THREE.DoubleSide }), []);
  /** The arc from the bunghole down to the floor. */
  const arc = useMemo(() => {
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.45, 0.06, 0), new THREE.Vector3(0.8, -0.5, 0));
    return new THREE.TubeGeometry(c, 12, 0.075, 8);
  }, []);
  useFrame((_, dt) => {
    if (flood?.kind !== "current" || !keg.current || !jet.current) return;
    const t = gameRefs.physTime;
    const on = currentFlowing(flood, t);
    const soon = !on && currentFlowing(flood, t + 1.2);
    k.current += ((on ? 1 : soon ? 0.12 : 0) - k.current) * Math.min(1, dt * 9);
    keg.current.rotation.x = Math.sin(t * 47) * (soon ? 0.035 : on ? 0.015 : 0);
    jet.current.visible = k.current > 0.03;
    const w = k.current * (0.9 + 0.1 * Math.sin(t * 31));
    jet.current.scale.set(0.35 + 0.65 * k.current, 1, w);
  });
  if (flood?.kind !== "current") return null;
  const z = (flood.from[1] + flood.to[1]) / 2;
  const x = Math.min(flood.from[0], flood.to[0]) - 0.25;
  return (
    <group position={[x, 0, z]}>
      <group ref={keg} position={[0, 0.5, 0]}>
        {/* (Its head is to the front, where the beer comes out: a barrel's other end is open.) */}
        <group position={[-0.85, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <BarrelMesh radius={0.4} height={0.85} seed={3} />
        </group>
      </group>
      {/* The stillage it lies on. */}
      {[-0.2, -0.65].map((dx) => (
        <mesh key={dx} position={[dx, 0.06, 0]} material={toon("#4b3019")} castShadow>
          <boxGeometry args={[0.12, 0.14, 0.75]} />
        </mesh>
      ))}
      <group ref={jet} position={[0, 0.5, 0]} visible={false}>
        <mesh geometry={arc} material={beer} />
      </group>
    </group>
  );
}

/** 13: the landlord, not pleased to have company. */
function Hole13({ hole }: { hole: HoleDef }) {
  return (
    <>
      <LeakyKeg hole={hole} />
      <Says at={[-3.4, 4.1, 2.6]} text="Mind that lid!" size={1.1} when={() => (gameRefs.physTime + 4) % 21 < 2.4} />
      <Drift at={[3.6, 0.04, -1.5]} spread={[1.7, 0.7]} rise={0.35} n={12} colour="#ffe9b8" size={0.12} speed={0.5} />
    </>
  );
}

/** 14: a second spider that comes down for a look at whatever's just rolled underneath. */
function Hole14() {
  const g = useRef<THREE.Group>(null);
  const drop = useRef(0);
  const at: V3 = [1.2, 0, 0.4];
  useFrame(({ clock }, dt) => {
    const p = ballAt();
    const near = p && Math.hypot(p.x - at[0], p.z - at[2]) < 3.4;
    drop.current += ((near ? 1 : 0) - drop.current) * Math.min(1, dt * (near ? 5 : 1.2));
    if (g.current) g.current.position.y = 5.2 - drop.current * 3.9 + Math.sin(clock.elapsedTime * 2) * 0.05;
  });
  const black = toon("#1a1614");
  return (
    <group ref={g} position={at}>
      <mesh position={[0, 3, 0]} material={toon("#dddddd")}>
        <cylinderGeometry args={[0.007, 0.007, 6, 3]} />
      </mesh>
      <mesh scale={[1, 0.85, 1.2]} material={black} castShadow>
        <sphereGeometry args={[0.2, 12, 10]} />
      </mesh>
      {[-1, 1].flatMap((s) =>
        [0.2, 0.07, -0.07, -0.2].map((z) => (
          <mesh key={`${s}${z}`} position={[s * 0.26, 0.06, z * 1.6]} rotation={[0, 0, s * 1.1]} material={black}>
            <cylinderGeometry args={[0.014, 0.014, 0.42, 4]} />
          </mesh>
        )),
      )}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.06, 0.03, 0.22]} material={toon("#d23")}>
          <sphereGeometry args={[0.028, 6, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** 15: a kitchen at full tilt. */
function Hole15({ hole }: { hole: HoleDef }) {
  const wind = hole.pieces.find((p) => p.kind === "wind");
  const hob = wind && wind.kind === "wind" ? wind.fans[0] : null;
  const y = hole.cup[1];
  return (
    <>
      {hob && <Drift at={[hob[0], hob[1] + 0.3, hob[2]]} spread={[0.4, 0.4]} rise={3.4} n={16} colour="#ffffff" size={0.9} />}
      <Says at={[hole.cup[0], y + 3.6, hole.cup[2] - 1.4]} text="Service!" size={1.2} when={() => (gameRefs.physTime + 6) % 17 < 1.8} />
    </>
  );
}

/** 16: moths round the lights, and the lights in the pond. */
function Hole16() {
  const moths = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    moths.current?.children.forEach((m, i) => {
      const a = t * (1.4 + i * 0.17) + i * 2;
      m.position.set([-6, 0, 5][i % 3] + Math.cos(a) * (0.5 + (i % 2) * 0.4), 6 + Math.sin(a * 1.7) * 0.5, -8 + Math.sin(a) * 0.7);
      m.scale.x = 0.4 + Math.abs(Math.sin(t * 22 + i)) * 0.8;
    });
  });
  return (
    <>
      <LivePool at={[-7.4, 0.0, -6.6]} radius={1.8} colour="#ffb04a" k={(t) => 0.13 + Math.sin(t * 0.9) * 0.04} />
      <LivePool at={[2.2, 0.03, -8.6]} radius={2.4} colour="#ffd890" k={() => 0.28} />
      <group ref={moths}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}>
            <planeGeometry args={[0.16, 0.1]} />
            <meshBasicMaterial color="#f4ead0" side={THREE.DoubleSide} fog={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** 17: a glow to putt by while the lights are down, and everyone keeping it down. */
function Hole17({ hole }: { hole: HoleDef }) {
  const dim = pieceOf(hole, "dim");
  const shutter = pieceOf(hole, "shutter");
  const glow = useRef<THREE.Group>(null);
  const [cx, , cz] = hole.cup;
  const k = () => (dim ? dimAt(dim, gameRefs.physTime) : 0);
  const sheet = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#ffdf9a",
        map: canvasTexture("pub-lockin-glow", 64, 64, (c) => {
          const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, "rgba(255,255,255,0.9)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.clearRect(0, 0, 64, 64);
          c.fillStyle = g;
          c.fillRect(0, 0, 64, 64);
        }),
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );
  useFrame(() => {
    if (!glow.current) return;
    sheet.opacity = k() * 0.75;
    const p = ballAt();
    if (p) glow.current.children[1].position.set(p.x, p.y + 0.02, p.z);
  });
  return (
    <>
      {/* Drawn over the dark (renderOrder past the veil's), so the ball and the cup never get lost in it. */}
      <group ref={glow}>
        {[2.6, 1.5].map((s, i) => (
          <mesh key={i} position={[cx, 0.04, cz]} rotation={FLAT} material={sheet} renderOrder={1000}>
            <planeGeometry args={[s, s]} />
          </mesh>
        ))}
      </group>
      <Says at={[4.6, 2.9, 6.5]} text="Shh!" size={0.7} when={() => k() > 0.4 || (!!shutter && !!shutterDown(shutter, gameRefs.physTime) && gameRefs.physTime % 14 < 3)} />
    </>
  );
}

/** 18: the bell, and the whole pub, for an ace on the last. */
function Hole18({ hole }: { hole: HoleDef }) {
  const ace = useAce();
  const rung = useRef(0);
  useEffect(() => {
    if (!ace || rung.current === ace) return;
    rung.current = ace;
    const bells = [200, 900, 1600].map((ms) => window.setTimeout(() => play("bell", 0.7), ms));
    return () => bells.forEach((b) => window.clearTimeout(b));
  }, [ace]);
  return <Shout at={[hole.cup[0], 4.4, hole.cup[2] - 1.5]} text="SAME AGAIN TOMORROW!" size={1.4} />;
}

export default function PubExtras({ hole }: { hole: HoleDef }) {
  switch (hole.number) {
    case 1:
      return <Hole1 hole={hole} />;
    case 2:
      return <Hole2 />;
    case 4:
      return <Hole4 hole={hole} />;
    case 5:
      return <Hole5 hole={hole} />;
    case 6:
      return <Hole6 hole={hole} />;
    case 7:
      return <Hole7 hole={hole} />;
    case 9:
      return <Hole9 />;
    case 10:
      return <Hole10 hole={hole} />;
    case 11:
      return <Hole11 hole={hole} />;
    case 12:
      return <Hole12 />;
    case 13:
      return <Hole13 hole={hole} />;
    case 14:
      return <Hole14 />;
    case 15:
      return <Hole15 hole={hole} />;
    case 16:
      return <Hole16 />;
    case 17:
      return <Hole17 hole={hole} />;
    case 18:
      return <Hole18 hole={hole} />;
  }
  return null;
}

/** 6: a word from the barmaid as she carries you off. */
function Hole6({ hole }: { hole: HoleDef }) {
  const cart = hole.pieces.find((p) => p.kind === "ridecart");
  if (!cart || cart.kind !== "ridecart") return null;
  return (
    <Says
      at={[cart.from[0] - 0.4, cart.from[1] + 3.4, cart.from[2] - 2.6]}
      text="Mind your backs!"
      size={1.1}
      when={() => [...gameRefs.cartHolding.values()].some((v) => v >= 0)}
    />
  );
}
