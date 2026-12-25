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
import { CASE, CASES, airlockAt, beltPoint, caseAt, chuteAt, contentsOf, hatchAt, testLeft, xrayAt } from "./clock";
import { firstPutt } from "./first";
import { useGame } from "../store";
import { AMBER, GREEN, RED, ease, glow } from "./bits";
import { Mirrors, Radar, Tether } from "./HullPieces";
import { Across, BankTop, Buffer, FarGate, FarSpill } from "./FarProps";
import { Cloak, Deflector, Lander, Leap, Roamer, Rocket } from "./MoonPieces";
import { Alarm, Core, Raft, Well } from "./TroublePieces";
import { Abductor, Invaders, Tune } from "./VisitorPieces";
import { Bubble, Crops, Gate, Pod, Spill } from "./RingPieces";
import { sinceSpace, sinceSpaceKnock, spaceFx, spaceLive } from "./fx";
import { Bit, Blob, Case, Plant, Tube } from "./parts";
import { BAG_FLIGHT, CHUTE, ON_MARK } from "./rules";
import { beltTexture, footprintsTexture, hazardTexture, panelTexture, platingTexture, unlit, xrayStrip } from "./textures";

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
  const feet = useMemo(() => new THREE.MeshToonMaterial({ map: footprintsTexture(), gradientMap: toonGradient(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), []);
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
      {/* Where to stand. */}
      <mesh position={[piece.mark[0], 0.02, piece.mark[1]]} renderOrder={1} rotation={[-Math.PI / 2, 0, 0]} material={feet}>
        <planeGeometry args={[ON_MARK * 2, ON_MARK * 2]} />
      </mesh>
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
  const bag = useRef<THREE.Group>(null);
  const lamp = useMemo(() => glow(GREEN), []);
  const chute = beltPoint(piece, chuteAt(piece)).at;
  const slope = Math.atan2(CHUTE.up, CHUTE.foot - CHUTE.top);
  const slide = Math.hypot(CHUTE.up, CHUTE.foot - CHUTE.top);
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
    const run = t * piece.speed;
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
    // The bag somebody's sent, on its way.
    const thrown = sinceSpaceKnock("sent", t);
    if (bag.current) {
      const u = Math.min(1, thrown / BAG_FLIGHT);
      bag.current.visible = thrown < 1.6 && spaceFx.hit[0] !== 0;
      const [bx, , bz] = spaceFx.hit;
      bag.current.position.set(chute[0] + (bx - chute[0]) * u, Math.sin(Math.PI * u) * 2.4 + (1 - u) * 0.4 - Math.max(0, thrown - 1.1) * 2, chute[1] + (bz - chute[1]) * u);
      bag.current.rotation.set(u * 6.28, 0.4, 0);
    }
    if (screen.current) {
      const m = xray[spaceLive.empty % CASES];
      screen.current.material = m;
      const gap = (((x2 - x1) + (z2 - z1)) * 2) / CASES;
      m.map!.offset.x = (caseAt(piece, 0, t) - xrayAt(piece)) / gap / CASES;
    }
  });
  // (They cross at the corners: one pair lies a hair over the other.)
  const side = (k: number, x: number, z: number, l: number, yaw: number) => (
    <mesh key={`${x},${z}`} position={[x, 0.085 + k * 0.006, z]} rotation={[-Math.PI / 2, 0, yaw]} material={belts[k].m} receiveShadow>
      <planeGeometry args={[BELT_W, l + BELT_W]} />
    </mesh>
  );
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
        <Bit at={[at.at[0], 1.25, at.at[1]]} size={[1.98, 0.22, 1.52]} c="#ff8a3d" />
        <Bit at={[at.at[0], 1.43, at.at[1]]} size={[1.2, 0.14, 0.9]} c="#eef2fb" />
        {/* The drop at the end of it, down to the cup. */}
        <group position={[chute[0] + (CHUTE.top + CHUTE.foot) / 2, CHUTE.up / 2, chute[1]]} rotation={[0, 0, -slope]}>
          <Bit at={[0, -0.03, 0]} size={[slide, 0.07, 0.74]} c="#c3ccdf" />
          {[-1, 1].map((s) => (
            <Bit key={s} at={[0, 0.07, s * 0.38]} size={[slide, 0.24, 0.08]} c={toonMap(repeated(hazardTexture(), 2, 1))} />
          ))}
        </group>
        {[-1, 1].map((s) => (
          <Bit key={s} at={[chute[0] + 1.1, 0.16, chute[1] + s * 0.38]} size={[0.1, 0.32, 0.08]} c="#eef2fb" />
        ))}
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
      <mesh position={[at.at[0], 1.58, at.at[1]]} material={lamp}>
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
      <group ref={bag} visible={false}>
        <Case at={[0, 0, 0]} c="#ff4d4d" s={0.8} />
      </group>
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
  const board = useRef<THREE.Mesh>(null);
  const lights = useRef<(THREE.Mesh | null)[]>([]);
  const [lit, trial, dark] = useMemo(() => [glow(AMBER), glow("#6ee2e0"), toon("#5b6690")], []);
  // On, then off with 1 to 5 seconds to go, then the same for a test.
  const boards = useMemo(
    () => [
      unlit(panelTexture("grav-on", 512, 256, [{ text: "GRAVITY", size: 78 }, { text: "ON", size: 104, colour: GREEN }])),
      ...[1, 2, 3, 4, 5].map((n) => unlit(panelTexture(`grav-off-${n}`, 512, 256, [{ text: "BACK ON IN", size: 58, colour: AMBER }, { text: String(n), size: 128, colour: RED }]))),
      ...[1, 2, 3, 4, 5].map((n) => unlit(panelTexture(`grav-test-${n}`, 512, 256, [{ text: "LUGGAGE TEST", size: 50, colour: "#6ee2e0" }, { text: String(n), size: 128 }]))),
    ],
    [],
  );
  const spots = useMemo(() => {
    const [cx, cz] = [0, 1].map((k) => piece.shaft.reduce((a, p) => a + p[k], 0) / piece.shaft.length);
    // (Starting nearest the switch, and going out one by one.)
    return Array.from({ length: 16 }, (_, i) => {
      const a = ((i + 0.5) / 16) * Math.PI * 2;
      const r = 5 / Math.cos(a - Math.round(a / (Math.PI / 4)) * (Math.PI / 4));
      return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] as const;
    });
  }, [piece.shaft]);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = Math.max(0, piece.secs - sinceSpaceKnock("unswitched", t));
    const off = left > 0;
    const test = off ? 0 : testLeft(piece.secs, t);
    // How long there is to go: on the board, and in lights round the shaft.
    const n = Math.ceil(left || test);
    if (board.current) board.current.material = boards[n ? (off ? n : n + 5) : 0];
    lights.current.forEach((l, i) => {
      if (l) l.material = (left || test) > (i / 16) * piece.secs ? (off ? lit : trial) : dark;
    });
    if (lever.current) lever.current.rotation.z = ease(lever.current.rotation.z, off ? -0.7 : 0.7, dt, 14);
    lamp.color.set(off ? (Math.floor(t * 5) % 2 ? RED : AMBER) : GREEN);
  });
  return (
    <>
    {spots.map(([x, z], i) => (
      <mesh key={i} ref={(m) => void (lights.current[i] = m)} position={[x, 0.52, z]} material={dark}>
        <sphereGeometry args={[0.13, 12, 8]} />
      </mesh>
    ))}
    <group position={piece.at}>
      <mesh ref={board} position={[0.09, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]} material={boards[0]}>
        <planeGeometry args={[2.2, 1.1]} />
      </mesh>
      <Bit at={[0.18, 2.5, 0]} size={[0.14, 1.24, 2.34]} c="#eef2fb" />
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
      <mesh position={[0.26, 3.25, 0]} material={lamp}>
        <sphereGeometry args={[0.15, 14, 10]} />
      </mesh>
    </group>
    </>
  );
}

function Button({ piece }: { piece: ButtonPiece }) {
  const knob = useRef<THREE.Mesh>(null);
  const others = useGame((s) => s.players.length > 1);
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const down = sinceSpaceKnock(piece.does, t) < 0.6;
    if (knob.current) knob.current.position.z = ease(knob.current.position.z, down ? 0 : 0.09, dt, 20);
  });
  const yaw = Math.atan2(piece.facing[0], piece.facing[1]);
  if (!others) return null;
  return (
    <group position={piece.at} rotation={[0, yaw, 0]}>
      <Bit at={[0, 0.24, 0]} size={[1.05, 0.44, 0.05]} c={toonMap(hazardTexture())} />
      <mesh ref={knob} position={[0, 0.24, 0.09]} rotation={[Math.PI / 2, 0, 0]} material={toon(piece.colour)} castShadow>
        <cylinderGeometry args={[0.17, 0.19, 0.12, 20]} />
      </mesh>
      <mesh position={[0, 0.78, -0.02]} material={unlit(panelTexture(`button-${piece.text}`, 256, 112, [{ text: piece.text, size: piece.text.length > 6 ? 40 : 68 }]))}>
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
        {(piece.look === "rocks" || piece.look === "aliens" || piece.look === "bridge") && <BankTop look={piece.look} on={on} />}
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
        {piece.look === "tins" && (
          <>
            {([[0.12, 0.12, "#ff6b5e"], [0.3, 0.12, "#3fa7e0"], [0.12, 0.3, "#f2a33a"], [0.48, 0.1, "#46b983"], [0.1, 0.48, "#e56aa8"], [0.3, 0.3, "#8d63d6"]] as const).map(([x, z, c]) => (
              <group key={c} position={on(x, z)}>
                <Tube at={[0, 0.45, 0]} r={0.36} h={0.9} c={c} n={18} />
                <Tube at={[0, 0.45, 0]} r={0.37} h={0.4} c="#fff3dc" n={18} />
              </group>
            ))}
            <Tube at={[-a * 0.2, 1.8, -b * 0.2]} r={0.36} h={0.9} c="#ff8a3d" n={18} />
          </>
        )}
        {piece.look === "sacks" && (
          <>
            {([[0.14, 0.14, 0.6], [0.36, 0.12, 0.5], [0.12, 0.38, 0.52], [0.32, 0.32, 0.4]] as const).map(([x, z, r], i) => (
              <group key={i} position={on(x, z)}>
                <Blob at={[0, r * 0.75, 0]} r={r} c={i % 2 ? "#d8b67a" : "#c9a263"} scale={[1, 0.95, 0.85]} />
                <Blob at={[0, r * 1.6, 0]} r={r * 0.3} c="#a57f45" />
              </group>
            ))}
            <Tube at={[-a * 0.5, 1.05, -b * 0.16]} r={0.05} h={1.5} rot={[0, 0, 0.35]} c="#8a5a35" n={8} />
            <Bit at={[-a * 0.56, 0.55, -b * 0.16]} size={[0.42, 0.5, 0.07]} rot={[0, 0, 0.35]} c="#c3ccdf" />
          </>
        )}
        {piece.look === "frost" && (
          <>
            {([[0.14, 0.14, 1.5], [0.32, 0.12, 0.95], [0.12, 0.34, 1.1], [0.3, 0.3, 0.6], [0.5, 0.1, 0.55], [0.1, 0.52, 0.6]] as const).map(([x, z, h], i) => (
              <Tube key={i} at={[-a * x, 0.46 + h / 2, -b * z]} r={0.02} r2={0.18 + h * 0.18} h={h} rot={[0.1 * (i % 3) - 0.1, 0, 0.12 * (i % 2)]} c={i % 2 ? "#a8e2ff" : "#d6f4ff"} n={6} />
            ))}
          </>
        )}
        {piece.look === "tools" && (
          <>
            <Bit at={[-a * 0.17, 0.86, -b * 0.17]} size={[1.3, 0.8, 0.9]} rot={[0, 0.5, 0]} c="#ff4d4d" />
            <Bit at={[-a * 0.17, 1.3, -b * 0.17]} size={[0.8, 0.12, 0.12]} rot={[0, 0.5, 0]} c="#dfe5f2" />
            <Tube at={[-a * 0.45, 0.86, -b * 0.13]} r={0.28} h={0.8} c="#3fa7e0" n={16} />
            <Blob at={[-a * 0.45, 1.26, -b * 0.13]} r={0.28} c="#3fa7e0" />
            <Tube at={[-a * 0.12, 0.76, -b * 0.48]} r={0.42} h={0.6} rot={[0, 0, 0]} c="#ffd23f" n={20} />
            <Tube at={[-a * 0.12, 0.76, -b * 0.48]} r={0.16} h={0.64} c="#3b3550" n={12} />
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
        {piece.look === "lunch" ? (
          <>
            <Bit at={[0, 0.62, 0]} size={[0.62, 0.05, 0.86]} c="#c3ccdf" />
            <Blob at={[0, 0.66, 0.16]} r={0.26} c="#dfe5f2" scale={[1, 0.8, 1]} />
            <Tube at={[-0.14, 0.75, -0.24]} r={0.07} r2={0.1} h={0.26} c="#ff3b3b" n={10} />
            <Tube at={[0.12, 0.72, -0.24]} r={0.09} h={0.18} c="#ffffff" n={12} />
            <Blob at={[0, 0.34, 0]} r={0.24} c="#ffe9a8" scale={[1.1, 0.7, 1.4]} />
          </>
        ) : (
          <>
            <Case at={[0, 0.2, 0.02]} c="#e56aa8" turn={Math.PI / 2} s={0.62} />
            <Case at={[0, 0.63, 0]} c="#3fa7e0" turn={Math.PI / 2 + 0.2} s={0.5} />
          </>
        )}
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

/** A trough of something hardy, `size` long. */
function Planter({ piece }: { piece: SpacePropPiece }) {
  const l = piece.size ?? 2;
  const n = Math.max(2, Math.round(l / 0.55));
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <Bit at={[0, 0.24, 0]} size={[0.5, 0.48, l + 0.5]} c="#eef2fb" />
        <Bit at={[0, 0.28, 0]} size={[0.53, 0.1, l + 0.53]} c="#ff8a3d" />
        {Array.from({ length: n }, (_, i) => {
          const z = ((i + 0.5) / n - 0.5) * l;
          return (
            <group key={i}>
              <Blob at={[0, 0.62, z]} r={0.27} c={i % 2 ? "#3fae6c" : "#58c77f"} />
              <Blob at={[0.1 * (i % 2 ? 1 : -1), 0.88, z]} r={0.08} c={["#ff8fc0", "#ffd23f", "#ffffff"][i % 3]} />
            </group>
          );
        })}
      </Static>
    </group>
  );
}

/** The wedge on the second's left-hand wall (its two faces are hidden walls: see arrivals.ts). */
function Wedge({ piece }: { piece: SpacePropPiece }) {
  const g = useMemo(() => {
    const s = new THREE.Shape(([[0, 9.47], [0.13, 9.43], [1.04, 7.86], [1, 7.72], [0, 7.2]] as const).map(([x, z]) => new THREE.Vector2(x, -z)));
    return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }).rotateX(-Math.PI / 2);
  }, []);
  return (
    <group position={piece.at}>
      <Static>
        <mesh geometry={g} material={toon("#ff8a3d")} castShadow receiveShadow />
        <group position={[0.59, 0.25, 8.64]} rotation={[0, Math.atan2(0.9, -1.56), 0]}>
          <Bit at={[0, 0, 0]} size={[0.02, 0.44, 1.75]} c={toonMap(hazardTexture())} />
        </group>
        <Case at={[0.36, 0.5, 8.1]} c="#3fa7e0" turn={1} s={0.55} />
      </Static>
    </group>
  );
}

/** The canteen's counter: tray rail, tea urn and yesterday's cakes. */
function Counter({ piece }: { piece: SpacePropPiece }) {
  const l = (piece.size ?? 2) + 0.5;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <Bit at={[0, 0.4, 0]} size={[0.5, 0.8, l]} c="#ff8a3d" />
        <Bit at={[0, 0.84, 0]} size={[0.6, 0.08, l + 0.06]} c="#fff3dc" />
        <Tube at={[0, 1.12, -l * 0.33]} r={0.2} h={0.5} c="#c3ccdf" n={16} />
        <Blob at={[0, 1.38, -l * 0.33]} r={0.2} c="#c3ccdf" scale={[1, 0.6, 1]} />
        {[-0.02, 0.18, 0.38].map((u, i) => (
          <group key={u} position={[0, 0.88, l * u]}>
            <Tube at={[0, 0.03, 0]} r={0.21} h={0.04} c="#ffffff" n={16} />
            <Tube at={[0, 0.13, 0]} r={0.14} r2={0.11} h={0.18} c={["#ff8fc0", "#8a4b2a", "#ffe27a"][i]} n={12} />
            <Blob at={[0, 0.25, 0]} r={0.06} c="#ff3b4f" />
          </group>
        ))}
      </Static>
    </group>
  );
}

/** A tool locker bolted to the hull. */
function Locker({ piece }: { piece: SpacePropPiece }) {
  const l = (piece.size ?? 2) + 0.5;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <Bit at={[0, 0.36, 0]} size={[0.5, 0.72, l]} c="#eef2fb" />
        <Bit at={[0, 0.76, 0]} size={[0.54, 0.09, l + 0.04]} c="#ff8a3d" />
        {[-0.3, 0, 0.3].map((u) => (
          <Bit key={u} at={[0, 0.38, l * u]} size={[0.53, 0.42, l * 0.24]} c="#9fb0d8" />
        ))}
        <Tube at={[0, 1.1, l * 0.36]} r={0.03} h={0.7} c="#c3ccdf" n={6} />
        <Blob at={[0, 1.46, l * 0.36]} r={0.08} c="#ff4d4d" />
      </Static>
    </group>
  );
}

export function SpacePieceView({ piece, cup }: { piece: SpacePiece; cup: Vec3 }) {
  switch (piece.kind) {
    case "airlock":
      return <Airlock piece={piece} />;
    case "carousel":
      return <Carousel piece={piece} />;
    case "gravity":
      return <Gravity piece={piece} />;
    case "button":
      return <Button piece={piece} />;
    case "gate":
      return piece.look ? <FarGate piece={{ ...piece, look: piece.look }} /> : <Gate piece={piece} />;
    case "bubble":
      return <Bubble piece={piece} cup={cup} />;
    case "crops":
      return <Crops piece={piece} />;
    case "pod":
      return <Pod piece={piece} />;
    case "mirrors":
      return <Mirrors piece={piece} />;
    case "tether":
      return <Tether piece={piece} />;
    case "radar":
      return <Radar piece={piece} />;
    case "spill":
      return piece.what ? <FarSpill piece={{ ...piece, what: piece.what }} /> : <Spill piece={piece} />;
    case "leap":
      return <Leap piece={piece} />;
    case "lander":
      return <Lander piece={piece} />;
    case "deflector":
      return <Deflector piece={piece} />;
    case "rocket":
      return <Rocket piece={piece} cup={cup} />;
    case "cloak":
      return <Cloak piece={piece} cup={cup} />;
    case "roamer":
      return <Roamer piece={piece} />;
    case "abductor":
      return <Abductor piece={piece} />;
    case "tune":
      return <Tune piece={piece} />;
    case "invaders":
      return <Invaders piece={piece} />;
    case "core":
      return <Core piece={piece} cup={cup} />;
    case "raft":
      return <Raft piece={piece} />;
    case "well":
      return <Well piece={piece} />;
    case "alarm":
      return <Alarm piece={piece} />;
    case "spaceprop":
      if (piece.item === "buffer") return <Buffer piece={piece} />;
      if (piece.item === "boulders" || piece.item === "probe" || piece.item === "console") return <Across piece={piece} />;
      if (piece.item === "counter") return <Counter piece={piece} />;
      if (piece.item === "locker") return <Locker piece={piece} />;
      if (piece.item === "bank") return <BankProp piece={piece} />;
      if (piece.item === "trolley") return <Trolley piece={piece} />;
      if (piece.item === "stanchion") return <Stanchion piece={piece} />;
      return piece.item === "wedge" ? <Wedge piece={piece} /> : <Planter piece={piece} />;
  }
}
