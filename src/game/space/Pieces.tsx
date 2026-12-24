"use client";

// How the station's own pieces look. What they do to a ball is in rules.ts, and
// when they do it in clock.ts: everything that moves here goes by the same clock.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { AirlockPiece, ButtonPiece, CarouselPiece, GravityPiece, SpacePiece, SpacePropPiece } from "../holes/spaceTypes";
import type { Vec3 } from "../holes/types";
import { toon, toonGradient, toonMap } from "../materials";
import { gameRefs } from "../refs";
import { Static } from "../Static";
import { repeated } from "../textures";
import { CASE, CASES, HALT, airlockAt, beltPoint, beltTime, caseAt, chuteAt, contentsOf, hatchAt, xrayAt } from "./clock";
import { firstPutt } from "./first";
import { sinceSpace, sinceSpaceKnock, spaceLive } from "./fx";
import { Bit, Blob, Case, Plant, Tube } from "./parts";
import { beltTexture, hazardTexture, hullTexture, panelTexture, platingTexture, unlit, xrayStrip } from "./textures";

const GREEN = "#4dff9a";
const RED = "#ff4a5e";
const AMBER = "#ffc23d";
const glow = (c = "#ffffff") => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const ease = (now: number, want: number, dt: number, k = 12) => now + (want - now) * (1 - Math.exp(-dt * k));

// ------------------------------------------------------------------ the airlock

const DOOR_H = 0.95;
function Airlock({ piece }: { piece: AirlockPiece }) {
  const [x1, z1, x2, z2] = piece.room;
  const w = x2 - x1;
  const mid = (x1 + x2) / 2;
  const leaves = useRef<(THREE.Group | null)[]>([]);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const lamps = useMemo(() => [glow(), glow()], []);
  const gap = useRef([0, 0]);
  const board = useMemo(() => ["GATE OPEN", "GATE CLOSED"].map((s) => unlit(panelTexture(s, 512, 128, [{ text: s, size: 74, colour: s === "GATE OPEN" ? GREEN : RED }]))), []);
  const sign = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const s = airlockAt(piece, t);
    const boarding = firstPutt();
    // Somebody's leant on the button: both at once.
    const both = sinceSpaceKnock("called", t) < 0.9;
    const throwing = sinceSpaceKnock("obstructed", t) < 1.2;
    [0, 1].forEach((k) => {
      const mine = k === 0 ? "near" : "far";
      const open = both || (k === 0 && throwing) || (s.open === mine && (k === 1 || boarding));
      gap.current[k] = ease(gap.current[k], open ? 1 : 0, dt, 16);
      for (const side of [0, 1]) {
        const g = leaves.current[k * 2 + side];
        if (g) g.position.x = (side ? 1 : -1) * (w / 4 + gap.current[k] * (w / 2 - 0.12));
      }
      const soon = s.open === "shut" ? s.next === mine : s.open === mine && s.left < 1;
      const c = k === 0 && !boarding ? RED : soon && Math.floor(t * 6) % 2 ? AMBER : open ? GREEN : RED;
      lamps[k].color.set(c);
      // How long it's got left.
      const bar = bars.current[k];
      if (bar) bar.scale.x = Math.max(0.001, open && s.open === mine ? s.left / piece.open : 0);
    });
    if (sign.current) sign.current.material = board[boarding ? 0 : 1];
  });
  return (
    <group>
      {[z2, z1].map((z, k) => (
        <group key={k} position={[mid, 0, z]}>
          <Static>
            {[-1, 1].map((s) => (
              <Bit key={s} at={[s * (w / 2 + 0.14), 0.8, 0]} size={[0.28, 1.7, 0.36]} c="#eef2fb" />
            ))}
            <Bit at={[0, 1.68, 0]} size={[w + 0.56, 0.32, 0.4]} c="#eef2fb" />
            <Bit at={[0, 0.006, 0]} size={[w, 0.012, 0.24]} c={toonMap(hazardTexture())} />
          </Static>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (w / 2 + 0.14), 1.92, 0]} material={lamps[k]}>
              <sphereGeometry args={[0.13, 14, 10]} />
            </mesh>
          ))}
          {[1, -1].map((f) => (
            <mesh key={f} ref={(m) => void (f > 0 && (bars.current[k] = m))} position={[0, 1.68, f * 0.21]} material={lamps[k]} scale={[f > 0 ? 1 : 0.001, 1, 1]}>
              <boxGeometry args={[w * 0.8, 0.1, 0.02]} />
            </mesh>
          ))}
          {[0, 1].map((side) => (
            <group key={side} ref={(g) => void (leaves.current[k * 2 + side] = g)} position={[(side ? 1 : -1) * (w / 4), 0, 0]}>
              <Bit at={[0, DOOR_H / 2 + 0.02, 0]} size={[w / 2, DOOR_H, 0.12]} c="#9fb0d8" />
              <Bit at={[(side ? -1 : 1) * (w / 4 - 0.07), DOOR_H / 2 + 0.02, 0]} size={[0.14, DOOR_H, 0.14]} c={toonMap(hazardTexture())} />
              <Bit at={[0, 0.66, 0]} size={[w / 4, 0.28, 0.135]} c="#40507e" />
            </group>
          ))}
        </group>
      ))}
      <mesh ref={sign} position={[mid, 2.28, z2]} material={board[0]}>
        <planeGeometry args={[1.9, 0.48]} />
      </mesh>
      <Bit at={[mid, 2.28, z2 - 0.05]} size={[2, 0.56, 0.08]} c="#eef2fb" />
    </group>
  );
}

// ------------------------------------------------------------------ the carousel

const BELT_W = 0.84;
const CASE_COLOURS = ["#ff6b5e", "#3fa7e0", "#8d63d6", "#46b983", "#f2a33a", "#e56aa8"];
function Carousel({ piece }: { piece: CarouselPiece }) {
  const [x1, z1, x2, z2] = piece.loop;
  const [cx, cz] = [(x1 + x2) / 2, (z1 + z2) / 2];
  const cases = useRef<(THREE.Group | null)[]>([]);
  const lids = useRef<(THREE.Group | null)[]>([]);
  const shutter = useRef<THREE.Group>(null);
  const stop = useMemo(() => glow(GREEN), []);
  const screen = useRef<THREE.Mesh>(null);
  const xray = useMemo(
    () =>
      Array.from({ length: CASES }, (_, i) => {
        const t = repeated(xrayStrip(i), 1 / CASES, 1);
        t.wrapS = THREE.RepeatWrapping;
        return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
      }),
    [],
  );
  // One belt texture a side, so they can all run the right way round.
  const belts = useMemo(() => {
    const [w, h] = [x2 - x1, z2 - z1];
    return [w, h].map((l) => {
      const t = repeated(beltTexture(), 1, l / 0.6);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return { t, m: new THREE.MeshToonMaterial({ map: t, gradientMap: toonGradient() }) };
    });
  }, [x1, z1, x2, z2]);
  const at = beltPoint(piece, xrayAt(piece));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const run = beltTime(t) * piece.speed;
    for (const b of belts) b.t.offset.y = -((run / 0.6) % 1);
    const riding = sinceSpace("packed", t);
    for (let i = 0; i < CASES; i++) {
      const g = cases.current[i];
      const d = caseAt(piece, i, t);
      if (g) {
        // (Turned gradually at the corners, not all at once.)
        const a = beltPoint(piece, d - 0.45);
        const b = beltPoint(piece, d + 0.45);
        const m = beltPoint(piece, d).at;
        g.position.set((a.at[0] + b.at[0] + m[0] * 2) / 4, 0.1, (a.at[1] + b.at[1] + m[1] * 2) / 4);
        g.rotation.y = Math.atan2(b.at[0] - a.at[0], b.at[1] - a.at[1]);
      }
      // The empty one's lid is up while there's a ball in it.
      const lid = lids.current[i];
      if (lid) lid.rotation.z = ease(lid.rotation.z, contentsOf(i) === 0 && riding < 8 ? 1.9 : 0, dt);
    }
    if (shutter.current) shutter.current.position.y = ease(shutter.current.position.y, firstPutt() ? 1.02 : 0, dt, 7);
    stop.color.set(t - spaceLive.haltAt < HALT ? RED : GREEN);
    if (screen.current) {
      const m = xray[spaceLive.empty % CASES];
      screen.current.material = m;
      const gap = (((x2 - x1) + (z2 - z1)) * 2) / CASES;
      m.map!.offset.x = (caseAt(piece, 0, t) - xrayAt(piece)) / gap / CASES;
    }
  });
  const side = (k: number, x: number, z: number, l: number, yaw: number) => (
    <mesh key={`${x},${z}`} position={[x, 0.085, z]} rotation={[-Math.PI / 2, 0, yaw]} material={belts[k].m} receiveShadow>
      <planeGeometry args={[BELT_W, l + BELT_W]} />
    </mesh>
  );
  const chute = beltPoint(piece, chuteAt(piece)).at;
  return (
    <group>
      <Static>
        {/* The bed it runs on, and the island in the middle. */}
        <Bit at={[cx, 0.02, cz]} size={[x2 - x1 + BELT_W + 0.24, 0.12, z2 - z1 + BELT_W + 0.24]} c="#dfe5f2" />
        <Bit at={[cx, 0.3, cz]} size={[x2 - x1 - BELT_W, 0.5, z2 - z1 - BELT_W]} c={toonMap(repeated(platingTexture(), 3, 3))} />
        <Plant at={[cx - 1.6, 0.55, cz + 0.9]} s={0.7} />
        <Plant at={[cx + 1.6, 0.55, cz + 0.5]} s={0.7} />
        {/* The X-ray it all goes through. */}
        {[-1, 1].map((s) => (
          <Bit key={s} at={[at.at[0], 0.6, at.at[1] + s * 0.62]} size={[1.9, 1.2, 0.2]} c="#eef2fb" />
        ))}
        <Bit at={[at.at[0], 1.25, at.at[1]]} size={[1.9, 0.22, 1.44]} c="#ff8a3d" />
        <Bit at={[at.at[0], 1.43, at.at[1]]} size={[1.2, 0.14, 0.9]} c="#eef2fb" />
        {/* The drop at the end of it, down to the cup. */}
        <Bit at={[chute[0] + 0.72, 0.42, chute[1]]} size={[0.7, 0.08, 0.8]} rot={[0, 0, -0.3]} c={toonMap(hazardTexture())} />
        {/* The hood over the hatch. */}
        {[-1, 1].map((s) => (
          <Bit key={s} at={[(piece.edge + piece.hatch[0]) / 2 - 0.2, 0.55, piece.hatch[1] + s * (piece.width / 2 + 0.08)]} size={[1.1, 1.1, 0.16]} c="#eef2fb" />
        ))}
        <Bit at={[(piece.edge + piece.hatch[0]) / 2 - 0.2, 1.16, piece.hatch[1]]} size={[1.2, 0.14, piece.width + 0.32]} c="#ff8a3d" />
      </Static>
      <group position={[cx, 1, cz + 1.1]} scale={0.85}>
        {[0, Math.PI].map((r) => (
          <mesh key={r} rotation={[0, r, 0]} position={[0, 0, Math.cos(r) * 0.09]} material={unlit(panelTexture("reclaim", 512, 192, [{ text: "RECLAIM 1", size: 84 }, { text: "Yours is always last", size: 40, colour: AMBER }]))}>
            <planeGeometry args={[2.4, 0.9]} />
          </mesh>
        ))}
        <Bit at={[0, 0, 0]} size={[2.5, 1, 0.14]} c="#2a3260" />
      </group>
      <mesh position={[at.at[0], 1.58, at.at[1]]} material={stop}>
        <sphereGeometry args={[0.13, 12, 8]} />
      </mesh>
      {side(1, x1, cz, z2 - z1, 0)}
      {side(0, cx, z1, x2 - x1, -Math.PI / 2)}
      {side(1, x2, cz, z2 - z1, Math.PI)}
      {side(0, cx, z2, x2 - x1, Math.PI / 2)}
      {CASE_COLOURS.map((c, i) => (
        <group key={i} ref={(g) => void (cases.current[i] = g)}>
          <Bit at={[0, 0.2, 0]} size={[0.62, 0.36, CASE]} c={c} />
          {[-0.45, 0.45].map((z) => (
            <Bit key={z} at={[0, 0.2, z]} size={[0.65, 0.38, 0.09]} c="#fff3dc" />
          ))}
          <Tube at={[0.33, 0.24, 0]} r={0.035} h={0.4} rot={[Math.PI / 2, 0, 0]} c="#3b3550" n={6} />
          <group ref={(g) => void (lids.current[i] = g)} position={[-0.31, 0.38, 0]}>
            <Bit at={[0.31, 0.07, 0]} size={[0.62, 0.14, CASE]} c={c} />
          </group>
        </group>
      ))}
      <group ref={shutter} position={[0, 1.02, 0]}>
        <Bit at={[piece.edge - 0.12, 0.5, piece.hatch[1]]} size={[0.1, 1, piece.width - 0.02]} c={toonMap(hazardTexture())} />
      </group>
      <mesh position={[piece.edge - 0.35, 1.5, piece.hatch[1]]} rotation={[0, -Math.PI / 2, 0]} material={unlit(panelTexture("drop", 512, 160, [{ text: "BAG DROP", size: 92, colour: AMBER }]))}>
        <planeGeometry args={[1.7, 0.53]} />
      </mesh>
      {/* What the X-ray can see. */}
      <group position={piece.screen} rotation={[0, piece.facing, 0]}>
        <Static>
          <Bit at={[0, 0, -0.07]} size={[2.5, 1.95, 0.12]} c="#eef2fb" />
          <Tube at={[0, -1.4, -0.1]} r={0.1} h={1.4} c="#c3ccdf" />
          <Tube at={[0, -1.95, -0.1]} r={0.5} h={0.12} c="#c3ccdf" n={16} />
        </Static>
        <mesh ref={screen} position={[0, -0.12, 0]} material={xray[0]}>
          <planeGeometry args={[2.2, 1.55]} />
        </mesh>
        <mesh position={[0, 0.8, 0]} material={unlit(panelTexture("xray", 512, 64, [{ text: "X-RAY · LIVE", size: 40, colour: GREEN }]))}>
          <planeGeometry args={[2.2, 0.26]} />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the gravity switch, and buttons

function Gravity({ piece }: { piece: GravityPiece }) {
  const lever = useRef<THREE.Group>(null);
  const lamp = useMemo(() => glow(GREEN), []);
  useFrame((_, dt) => {
    const off = sinceSpaceKnock("unswitched", gameRefs.physTime) < piece.secs;
    if (lever.current) lever.current.rotation.z = ease(lever.current.rotation.z, off ? -0.7 : 0.7, dt, 14);
    lamp.color.set(off ? (Math.floor(gameRefs.physTime * 5) % 2 ? RED : AMBER) : GREEN);
  });
  return (
    <group position={piece.at}>
      <Static>
        <Bit at={[0.02, 0.24, 0]} size={[0.06, 0.46, piece.width]} c={toonMap(hazardTexture())} />
        <Bit at={[0.26, 1.15, 0]} size={[0.3, 1.5, piece.width]} c="#eef2fb" />
        <Bit at={[0.09, 0.78, 0]} size={[0.06, 0.5, 0.36]} c="#2a3260" />
      </Static>
      <mesh position={[0.1, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]} material={unlit(panelTexture("gravity", 512, 192, [{ text: "GRAVITY", size: 92 }, { text: "DO NOT TOUCH", size: 46, colour: AMBER }]))}>
        <planeGeometry args={[piece.width - 0.1, 0.62]} />
      </mesh>
      <group ref={lever} position={[0.06, 0.78, 0]}>
        <Tube at={[-0.05, 0.2, 0]} r={0.045} h={0.44} c="#c3ccdf" n={8} />
        <Blob at={[-0.05, 0.44, 0]} r={0.1} c="#ff4d4d" />
      </group>
      <mesh position={[0.26, 2, 0]} material={lamp}>
        <sphereGeometry args={[0.15, 14, 10]} />
      </mesh>
    </group>
  );
}

function Button({ piece }: { piece: ButtonPiece }) {
  const knob = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const down = Math.min(sinceSpaceKnock("called", t), sinceSpaceKnock("halted", t)) < 0.6;
    if (knob.current) knob.current.position.z = ease(knob.current.position.z, down ? 0 : 0.09, dt, 20);
  });
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  return (
    <group position={piece.at} rotation={[0, yaw, 0]}>
      <Bit at={[0, 0.24, 0]} size={[1.05, 0.44, 0.05]} c={toonMap(hazardTexture())} />
      <mesh ref={knob} position={[0, 0.24, 0.09]} rotation={[Math.PI / 2, 0, 0]} material={toon(piece.colour)} castShadow>
        <cylinderGeometry args={[0.17, 0.19, 0.12, 20]} />
      </mesh>
      <mesh position={[0, 0.78, -0.02]} material={unlit(panelTexture(`button-${piece.text}`, 256, 112, [{ text: piece.text, size: 68 }]))}>
        <planeGeometry args={[0.95, 0.42]} />
      </mesh>
      <Bit at={[0, 0.66, -0.06]} size={[1.02, 0.72, 0.06]} c="#eef2fb" />
    </group>
  );
}

// ------------------------------------------------------------------ props

function BankProp({ piece }: { piece: SpacePropPiece }) {
  const a = piece.size ?? 4;
  const b = piece.side ?? a;
  const { top, l, yaw } = useMemo(() => {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-a, 0), new THREE.Vector2(0, b)]);
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    return { top: g, l: Math.hypot(a, b), yaw: Math.atan2(a, -b) };
  }, [a, b]);
  /** `u` along each leg from the corner. */
  const on = (x: number, z: number): Vec3 => [-a * x, 0.46, -b * z];
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <mesh geometry={top} position={[0, 0.46, 0]} material={toonMap(repeated(platingTexture(), 0.5, 0.5))} receiveShadow />
        <group position={[-a / 2, 0.25, -b / 2]} rotation={[0, yaw, 0]}>
          <Bit at={[0, 0, 0]} size={[0.2, 0.5, l]} c={toonMap(repeated(hazardTexture(), 1, 1))} />
          <Bit at={[0, 0.27, 0]} size={[0.26, 0.06, l]} c="#eef2fb" />
        </group>
        {piece.look === "luggage" && (
          <>
            <Case at={on(0.12, 0.42)} c="#3fa7e0" turn={0.3} />
            <Case at={on(0.42, 0.14)} c="#ff6b5e" turn={1.3} />
            <Case at={on(0.14, 0.14)} c="#8d63d6" turn={0.8} s={1.4} />
            <Case at={[-a * 0.14, 0.46 + 0.98, -b * 0.14]} c="#f2a33a" turn={0.5} s={0.9} />
            <Case at={on(0.3, 0.32)} c="#46b983" turn={-0.6} s={0.7} />
          </>
        )}
        {piece.look === "plants" && (
          <>
            <Plant at={on(0.14, 0.14)} s={1.7} />
            <Plant at={on(0.44, 0.12)} s={1} />
            <Plant at={on(0.12, 0.46)} s={1.2} />
            <Plant at={on(0.32, 0.3)} s={0.7} />
          </>
        )}
        {piece.look === "crates" && (
          <>
            {([[0.16, 0.16, 1.1, 0.1, "#f2a33a"], [0.44, 0.14, 0.75, 0.5, "#46b983"], [0.14, 0.46, 0.8, -0.3, "#3fa7e0"]] as const).map(([x, z, s, r, c]) => (
              <group key={c} position={on(x, z)} rotation={[0, r, 0]}>
                <Bit at={[0, s / 2, 0]} size={[s, s, s]} c={c} />
                {[-1, 1].map((k) => (
                  <Bit key={k} at={[k * s * 0.45, s / 2, 0]} size={[s * 0.12, s * 1.04, s * 1.04]} c="#fff3dc" />
                ))}
              </group>
            ))}
            <Tube at={[-a * 0.31, 0.46 + 0.35, -b * 0.33]} r={0.3} h={0.7} c="#ff6b5e" n={14} />
          </>
        )}
        {piece.look === "lost" && (
          <>
            {/* Lost property: a space helmet, a cone, one boot, a trombone case and a duck. */}
            <Blob at={[-a * 0.16, 1, -b * 0.16]} r={0.56} c="#f4f6fc" />
            <Blob at={[-a * 0.2, 1.02, -b * 0.2]} r={0.48} c="#3b4a80" />
            <Tube at={[-a * 0.46, 0.8, -b * 0.13]} r={0.04} r2={0.26} h={0.68} c="#ff8a3d" n={14} />
            <Case at={on(0.13, 0.5)} c="#5d4a3a" turn={0.1} />
            <group position={on(0.34, 0.3)} rotation={[0, 0.9, 0]}>
              <Blob at={[0, 0.24, 0]} r={0.28} c="#ffd23f" scale={[1.25, 0.85, 1]} />
              <Blob at={[-0.22, 0.52, 0]} r={0.17} c="#ffd23f" />
              <Bit at={[-0.41, 0.5, 0]} size={[0.14, 0.06, 0.14]} c="#ff8a3d" />
            </group>
          </>
        )}
      </Static>
    </group>
  );
}

function Trolley({ piece }: { piece: SpacePropPiece }) {
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <Bit at={[0, 0.16, 0]} size={[0.62, 0.07, 0.86]} c="#c3ccdf" />
        {[[-0.24, -0.34], [0.24, -0.34], [0, 0.34]].map(([x, z]) => (
          <Tube key={x} at={[x, 0.07, z]} r={0.07} h={0.07} rot={[0, 0, Math.PI / 2]} c="#3b3550" n={10} />
        ))}
        {[-0.26, 0.26].map((x) => (
          <Tube key={x} at={[x, 0.55, -0.42]} r={0.03} h={0.85} c="#c3ccdf" n={6} />
        ))}
        <Tube at={[0, 0.97, -0.42]} r={0.045} h={0.6} rot={[0, 0, Math.PI / 2]} c="#ff8a3d" n={8} />
        <Case at={[0, 0.2, 0.02]} c="#e56aa8" turn={Math.PI / 2} s={0.62} />
        <Case at={[0, 0.63, 0]} c="#3fa7e0" turn={Math.PI / 2 + 0.2} s={0.5} />
      </Static>
    </group>
  );
}

function Stanchion({ piece }: { piece: SpacePropPiece }) {
  return (
    <group position={piece.at}>
      <Static>
        <Tube at={[0, 0.05, 0]} r={0.33} r2={0.35} h={0.1} c="#3b4a80" n={20} />
        <Tube at={[0, 0.5, 0]} r={0.05} h={0.9} c="#e4e9f5" n={10} />
        <Blob at={[0, 0.98, 0]} r={0.1} c="#ff8a3d" />
        <Bit at={[0, 1.24, 0]} size={[0.06, 0.4, 0.06]} c="#e4e9f5" />
      </Static>
      <Bit at={[0, 1.55, 0]} size={[0.86, 0.52, 0.06]} c="#eef2fb" />
      <mesh position={[0, 1.55, 0.035]} material={unlit(panelTexture("queue", 256, 144, [{ text: "QUEUE", size: 60 }, { text: "HERE", size: 48, colour: AMBER }]))}>
        <planeGeometry args={[0.8, 0.46]} />
      </mesh>
    </group>
  );
}

export function SpacePieceView({ piece }: { piece: SpacePiece }) {
  switch (piece.kind) {
    case "airlock":
      return <Airlock piece={piece} />;
    case "carousel":
      return <Carousel piece={piece} />;
    case "gravity":
      return <Gravity piece={piece} />;
    case "button":
      return <Button piece={piece} />;
    default:
      if (piece.item === "bank") return <BankProp piece={piece} />;
      if (piece.item === "trolley") return <Trolley piece={piece} />;
      if (piece.item === "stanchion") return <Stanchion piece={piece} />;
      return (
        <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
          <Bit at={[0, 1, 0]} size={[0.12, 2, 0.12]} c={toonMap(hullTexture())} />
        </group>
      );
  }
}
