"use client";

// How the hotel's own pieces look. What they do to a ball is in rules.ts, and
// when they do it in clock.ts: everything that moves here goes by the same clock.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CurledCat } from "../beasts/Cat";
import type { BayDoorPiece, DryerPiece, DumbWaiterPiece, HotelPiece, HotelPropPiece, PestPiece, SudsPiece } from "../holes/hotelTypes";
import { landRise } from "../holes/contours";
import type { Vec3 } from "../holes/types";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonGradient, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { ease } from "../space/bits";
import { firstPutt } from "../space/first";
import { Static } from "../Static";
import { useGame } from "../store";
import { repeated } from "../textures";
import { BEEPS, FISH, FLOORS, beepAt, plateAt, plateLong, shutterUp, tillPing, vanBack } from "./clock";
import { BRASS, CREAM, TEAL } from "./bits";
import { AirPost, Butter, LobbyBankTop, LobbyPest, LobbyProp, Revolving, Syrup, Toaster } from "./LobbyPieces";
import { LiftDoors, OpenProp, Parade, Peepers, Susan } from "./ParadePieces";
import { Beds, GuestRoom, Minibar, RoomBankTop, RoomPest, RoomProp } from "./RoomPieces";
import { Helipad, Laundry, Security, TopBankTop, TopPest, TopProp } from "./TopPieces";
import { Drill, Missing, UpperOutside, UpperPest, UpperProp } from "./UpperPieces";
import { Dancefloor, Flume, LeisureBankTop, LeisurePest, LeisureProp, Massage, Towelled } from "./LeisurePieces";
import { useCue } from "./cue";
import { lamp } from "./lamp";
import { hotelFx, hotelLive, sinceHotel, sinceHotelKnock } from "./fx";
import { LIFT } from "./rules";
import { play } from "../sfx";
import { noticeTexture, slatsTexture, stripesTexture, sudsTexture, unlit } from "./textures";

const RED = "#ff5a48";
const GREEN = "#5fe08a";

// ------------------------------------------------------------------ the loading bay

const DOOR_H = 1.7;
/** How far the van backs up. (Its tail stops just short of the bay.) */
const BACKS = 2.5;
const PUFFS = 4;
function BayDoor({ piece }: { piece: BayDoorPiece }) {
  const [x1, z] = piece.from;
  const x2 = piece.to[0];
  const w = x2 - x1;
  const mid = (x1 + x2) / 2;
  const door = useRef<THREE.Group>(null);
  const van = useRef<THREE.Group>(null);
  const cat = useRef<THREE.Group>(null);
  const lamps = useMemo(() => Array.from({ length: BEEPS }, () => lamp()), []);
  const tails = useMemo(() => lamp(), []);
  const slats = useMemo(() => toonMap(repeated(slatsTexture(), 1, 1)), []);
  const beacon = useMemo(() => lamp(), []);
  const puffs = useRef<(THREE.Group | null)[]>([]);
  // Beep, beep, BEEP; up it rattles, and down with a bang. (Every so often the driver has something to say about it.)
  const cue = useCue("hotel-1", (n) => {
    if (n === 9) play("rollUp", 0.8);
    else if (n === 8) play("rollDown", 0.8);
    else if (n === 7) play("honk", 0.45);
    else if (n > 0) play("reverse", 0.6, n === 1 ? 1175 : 988);
  });
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const up = shutterUp(piece, t);
    const beep = beepAt(piece, t);
    const since = (t % piece.period) - piece.open;
    const honks = Math.floor(t / piece.period) % 3 === 1;
    cue(up ? 9 : beep || (since < 0.7 ? 8 : honks && since < 1.2 ? 7 : 0));
    const back = vanBack(piece, t);
    if (door.current) door.current.position.y = ease(door.current.position.y, up ? DOOR_H - 0.3 : 0, dt, up ? 26 : 34);
    // One more lamp for every beep, and all of them green when it's up.
    lamps.forEach((m, i) => m.color.set(up ? GREEN : beep && BEEPS - beep >= i ? "#ffb43a" : "#4a3a30"));
    tails.color.set(beep && (t % 1) < 0.5 ? "#ffffff" : "#ff7a5a");
    beacon.color.set(up ? GREEN : beep && (t % 1) < 0.5 ? "#ffc23d" : "#8a5a20");
    if (van.current) {
      van.current.position.x = piece.van[0] - back * BACKS;
      // The engine, shaking it about: more so when it's off somewhere.
      const goes = back > 0 && back < 1;
      van.current.position.y = piece.van[1] + Math.abs(Math.sin(t * 19)) * (goes ? 0.035 : 0.012);
      van.current.rotation.z = goes ? Math.sin(t * 9) * 0.012 : 0;
    }
    puffs.current.forEach((g, i) => {
      if (!g) return;
      const u = (t * 0.8 + i / PUFFS) % 1;
      g.position.set(-1.75 - u * 0.7, 0.4 + u * 1.3, 0.75 + Math.sin(i * 2 + u * 3) * 0.12);
      g.scale.setScalar(0.35 + Math.sin(Math.PI * u) * 0.75);
      g.visible = u < 0.95;
    });
    if (cat.current) {
      cat.current.visible = hotelLive.jinxed;
      cat.current.scale.y = 1 + Math.sin(t * 2) * 0.03;
    }
  });
  return (
    <group>
      <Static>
        {[x1 - 0.16, x2 + 0.16].map((x) => (
          <group key={x} position={[x, 0, z]}>
            <Bit at={[0, 1.05, 0]} size={[0.3, 2.1, 0.34]} c="#fdf1dc" />
            <Bit at={[0, 0.3, 0]} size={[0.36, 0.6, 0.4]} c={toonMap(stripesTexture("#ffc23d", "#2a2d38"))} />
          </group>
        ))}
        <Bit at={[mid, 2.2, z]} size={[w + 0.7, 0.44, 0.5]} c={TEAL} />
        <Bit at={[mid, 2.45, z]} size={[w + 0.86, 0.08, 0.62]} c={BRASS} />
        <mesh position={[mid, 2.88, z + 0.1]} material={unlit(noticeTexture("deliveries", 512, 160, [{ text: "DELIVERIES", size: 88 }]))}>
          <planeGeometry args={[2.3, 0.72]} />
        </mesh>
        <Bit at={[mid, 2.88, z + 0.05]} size={[2.4, 0.8, 0.06]} c={BRASS} />
      </Static>
      {/* And one on top that flashes with the beeps, for seeing from the tee. */}
      <mesh position={[mid, 3.3, z + 0.05]} material={beacon}>
        <sphereGeometry args={[0.24, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {lamps.map((m, i) => (
        <mesh key={i} position={[mid + (i - 1) * 0.55, 2.2, z + 0.27]} material={m}>
          <sphereGeometry args={[0.16, 14, 10]} />
        </mesh>
      ))}
      <group ref={door} position={[mid, 0, z]}>
        <mesh position={[0, DOOR_H / 2, 0]} material={slats} castShadow>
          <boxGeometry args={[w, DOOR_H, 0.1]} />
        </mesh>
        <Bit at={[0, 0.06, 0]} size={[w, 0.12, 0.16]} c="#ffc23d" />
      </group>
      <group ref={cat} position={[mid, 0, z + 0.75]} rotation={[0, 0.5, 0]} visible={false} scale={0.62}>
        <CurledCat fur="#e8913a" />
      </group>
      {/* The bread van, which has been trying to park since six. */}
      <group ref={van} position={piece.van}>
        <Static>
          <Bit at={[0.4, 1.55, 0]} size={[4, 2.1, 2.5]} c={CREAM} />
          <Bit at={[0.4, 2.64, 0]} size={[4.15, 0.12, 2.65]} c={RED} />
          <Bit at={[0.4, 0.66, 0]} size={[4.05, 0.3, 2.56]} c={RED} />
          <Bit at={[3, 1.05, 0]} size={[1.3, 1.1, 2.3]} c={RED} />
          <Bit at={[2.72, 1.95, 0]} size={[0.75, 0.75, 2.2]} c="#a8e0ec" />
          <Bit at={[2.7, 2.36, 0]} size={[0.95, 0.12, 2.35]} c={RED} />
          {[-1.1, 2.7].flatMap((x) => [-1.18, 1.18].map((s) => (
            <group key={`${x}${s}`} position={[x, 0.45, s]}>
              <Tube at={[0, 0, 0]} r={0.45} h={0.26} rot={[Math.PI / 2, 0, 0]} c="#2a2d38" n={20} />
              <Tube at={[0, 0, Math.sign(s) * 0.05]} r={0.2} h={0.24} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={14} />
            </group>
          )))}
          {[1.27, -1.27].map((s) => (
            <mesh key={s} position={[0.4, 1.7, s]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={unlit(noticeTexture("bread", 640, 256, [{ text: "Crumb & Sons", size: 88, colour: "#b4342a" }, { text: "Late since 1931", size: 52, colour: "#7a4a2a" }], CREAM, CREAM))}>
              <planeGeometry args={[3.5, 1.4]} />
            </mesh>
          ))}
        </Static>
        {/* The driver, leaning out of the window to look behind; and the exhaust. */}
        <Static>
          <Blob at={[2.62, 1.98, 1.28]} r={0.27} c="#f0b48c" />
          <Tube at={[2.62, 2.2, 1.28]} r={0.29} h={0.14} c="#5a6472" n={16} />
          <Bit at={[2.4, 2.16, 1.28]} size={[0.3, 0.05, 0.4]} c="#5a6472" />
          <Bit at={[2.62, 1.6, 1.26]} size={[0.5, 0.16, 0.3]} c="#6fa8dc" />
          {[-0.75, 0.75].map((s) => <Tube key={s} at={[3.68, 1, s]} r={0.2} h={0.1} rot={[0, 0, Math.PI / 2]} c="#fff0b8" n={16} />)}
        </Static>
        {Array.from({ length: PUFFS }, (_, i) => (
          <group key={i} ref={(g) => void (puffs.current[i] = g)}><Blob at={[0, 0, 0]} r={0.24} c="#e6e9ee" /></group>
        ))}
        {[-0.95, 0.95].map((s) => (
          <mesh key={s} position={[-1.62, 0.85, s]} material={tails}>
            <boxGeometry args={[0.08, 0.26, 0.3]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the dryer

const LAUNDRY_COLOURS = ["#ff7a6b", "#ffd25a", "#6fc3f0", "#ffffff", "#f29ac0"];
function Dryer({ piece }: { piece: DryerPiece }) {
  const [x1, z1, x2, z2] = piece.body;
  const { z, x1: d1, x2: d2 } = piece.door;
  const mid = (x1 + x2) / 2;
  const w = x2 - x1;
  const d = z2 - z1;
  const H = 4.6;
  const R = 1.95;
  const drum = useRef<THREE.Group>(null);
  const door = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Mesh>(null);
  const flap = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const ping = useMemo(() => lamp(), []);
  const ticks = useMemo(() => Array.from({ length: 8 }, () => lamp()), []);
  const glass = useMemo(() => new THREE.MeshToonMaterial({ color: "#bfeaf5", transparent: true, opacity: 0.35, gradientMap: toonGradient(), depthWrite: false }), []);
  // (A tick for each of the last three seconds, then the ping.)
  const cue = useCue("hotel-2", (n) => n === 9 ? play("bell", 0.45, 1047) : n > 0 && play("blip", 0.45, [990, 784, 660][n - 1]));
  useFrame((_, dt) => {
    const t = gameRefs.physTime;
    const left = tillPing(piece, t);
    cue(piece.period - left < 0.5 ? 9 : left <= 3 ? Math.ceil(left) : 0);
    const fresh = piece.period - left;
    if (drum.current) drum.current.rotation.z = -t * Math.PI * 1.35;
    if (hand.current) hand.current.rotation.z = (left / piece.period) * Math.PI * 2;
    ping.color.set(fresh < 0.7 ? "#fff6b0" : left <= piece.last[1] ? GREEN : left < 3 ? "#ffb43a" : "#5a4a3a");
    ticks.forEach((m, i) => m.color.set(i < Math.ceil(left) ? (left < 3 ? "#ffb43a" : GREEN) : "#33505a"));
    // (It's locked once the first putt's gone.)
    const shut = !firstPutt();
    if (door.current) door.current.rotation.y = ease(door.current.rotation.y, shut ? 0 : -1.9, dt, 9);
    if (flap.current) flap.current.rotation.x = ease(flap.current.rotation.x, fresh < 0.8 ? 1.2 : 0, dt, 18);
    if (body.current) body.current.position.x = Math.sin(t * 46) * (left < 2 || sinceHotel("dizzied", t) < 2 ? 0.02 : 0.006);
  });
  return (
    <group>
      <group ref={body}>
        <Static>
          <Bit at={[mid, H / 2, (z1 + z2) / 2 - 0.4]} size={[w, H, d - 0.8]} c={CREAM} />
          {/* The front of it, round the porthole. */}
          <Bit at={[mid, H - 0.3, z2 - 0.4]} size={[w, 0.6, 0.8]} c={CREAM} />
          {[x1 + (w / 2 - R) / 2, x2 - (w / 2 - R) / 2].map((x) => <Bit key={x} at={[x, H / 2, z2 - 0.4]} size={[w / 2 - R, H, 0.8]} c={CREAM} />)}
          <Bit at={[mid, H + 0.08, (z1 + z2) / 2]} size={[w + 0.2, 0.16, d + 0.2]} c={BRASS} />
          <Bit at={[mid, 0.14, (z1 + z2) / 2]} size={[w + 0.16, 0.28, d + 0.12]} c={TEAL} />
          {/* Louvres at the back and sides, pipes on top, and somebody's ironing left up there. */}
          {[x1 + 1.3, x2 - 1.3].flatMap((x) => [1.6, 2.05, 2.5, 2.95, 3.4].map((y) => <Bit key={`${x}${y}`} at={[x, y, z1 - 0.03]} size={[1.7, 0.24, 0.12]} rot={[0.35, 0, 0]} c={TEAL} />))}
          {[x1, x2].flatMap((x) => [1.6, 2.05, 2.5, 2.95, 3.4].map((y) => <Bit key={`${x}${y}`} at={[x, y, (z1 + z2) / 2]} size={[0.12, 0.24, d - 3]} c={TEAL} />))}
          <Tube at={[x1 + 1.4, H + 0.75, z1 + 1.5]} r={0.42} h={1.3} c="#c9d3de" n={20} />
          <Tube at={[x1 + 1.4, H + 1.45, z1 + 1.5]} r={0.6} h={0.14} c="#9fb0c0" n={20} />
          {[0, 1, 2, 3, 4].map((k) => <Bit key={k} at={[mid + 1 + (k % 2) * 0.08, H + 0.3 + k * 0.24, z1 + 2.6]} size={[2, 0.22, 1.5]} c={["#ffffff", "#bfe2f7", "#ffd3df", "#ffffff", "#fff0b8"][k]} />)}
          <mesh position={[mid, 2.2, z2 + 0.03]} material={toon(BRASS)} castShadow>
            <torusGeometry args={[R, 0.16, 12, 40]} />
          </mesh>
          <mesh position={[mid, 2.2, z2 - 0.76]} material={toon("#4c5a6c")}>
            <circleGeometry args={[R + 0.05, 36]} />
          </mesh>
          {/* The glass door into it, at floor level. */}
          {[d1 - 0.09, d2 + 0.09].map((x) => <Bit key={x} at={[x, 0.62, z + 0.03]} size={[0.18, 1.24, 0.26]} c={BRASS} />)}
          <Bit at={[(d1 + d2) / 2, 1.28, z + 0.03]} size={[d2 - d1 + 0.44, 0.18, 0.3]} c={BRASS} />
          {[d1 - 0.12, d2 + 0.12].map((x) => <Bit key={x} at={[x, 0.66, (z + z2) / 2]} size={[0.16, 1.32, z - z2]} c={CREAM} />)}
          <Bit at={[(d1 + d2) / 2, 1.36, (z + z2) / 2]} size={[d2 - d1 + 0.3, 0.1, z - z2]} c={CREAM} />
          <mesh position={[x2 - 1.5, H + 0.95, z2 - 0.2]} material={unlit(noticeTexture("dryer", 512, 256, [{ text: "The Typhoon", size: 78 }, { text: "Mind your fingers", size: 44, colour: "#ffd98a" }]))}>
            <planeGeometry args={[2.9, 1.45]} />
          </mesh>
          <Bit at={[x2 - 1.5, H + 0.95, z2 - 0.27]} size={[3.04, 1.6, 0.1]} c={BRASS} />
        </Static>
        <group ref={drum} position={[mid, 2.2, z2 - 0.42]}>
          {LAUNDRY_COLOURS.map((c, i) => (
            <Blob key={c} at={[Math.cos(i * 1.26) * (1.05 + (i % 2) * 0.2), Math.sin(i * 1.26) * 1.15, 0]} r={0.52} scale={[1.25, 0.75, 0.55]} rot={[0, 0, i * 2]} c={c} />
          ))}
          {[0, 1, 2].map((i) => <Bit key={i} at={[Math.cos(i * 2.09 + 0.5) * 1.72, Math.sin(i * 2.09 + 0.5) * 1.72, 0]} size={[0.42, 0.16, 0.6]} rot={[0, 0, i * 2.09 + 0.5]} c="#c9d3de" />)}
        </group>
        <mesh position={[mid, 2.2, z2 - 0.02]} material={glass}>
          <circleGeometry args={[R, 36]} />
        </mesh>
        {/* The timer: a hand that goes round to the ping, and a light for every second left. */}
        <group position={[x1 + 1.35, H + 1.05, z2 - 0.2]}>
          <Static>
            <Tube at={[0, 0, -0.06]} r={1.02} h={0.14} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={32} />
            <Tube at={[0, 0, 0]} r={0.88} h={0.1} rot={[Math.PI / 2, 0, 0]} c="#fffaf0" n={32} />
          </Static>
          <mesh ref={hand} position={[0, 0, 0.09]}>
            <group position={[0, 0.28, 0]}><Bit at={[0, 0, 0]} size={[0.11, 0.62, 0.05]} c="#b4342a" /></group>
          </mesh>
          {ticks.map((m, i) => (
            <mesh key={i} position={[Math.sin(((i + 1) / 8) * -Math.PI * 2) * 0.7, Math.cos(((i + 1) / 8) * Math.PI * 2) * 0.7, 0.09]} material={m}>
              <sphereGeometry args={[0.075, 10, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 1.18, 0]} material={ping}>
            <sphereGeometry args={[0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      </group>
      <group ref={door} position={[d1, 0, z + 0.12]}>
        <mesh position={[(d2 - d1) / 2, 0.6, 0]} material={glass}>
          <boxGeometry args={[d2 - d1, 1.05, 0.05]} />
        </mesh>
        {[0.1, 1.12].map((y) => <Bit key={y} at={[(d2 - d1) / 2, y, 0]} size={[d2 - d1, 0.1, 0.08]} c={BRASS} />)}
        <Bit at={[d2 - d1 - 0.05, 0.6, 0]} size={[0.1, 1.1, 0.08]} c={BRASS} />
      </group>
      {/* The flap at the back, and the chute under it. */}
      <Bit at={[piece.out[0], 1.3, z1 - 0.06]} size={[1.7, 0.16, 0.24]} c={BRASS} />
      <mesh ref={flap} position={[piece.out[0], 1.22, z1 - 0.1]}>
        <group position={[0, -0.5, 0]}><Bit at={[0, 0, 0]} size={[1.4, 1, 0.07]} c={TEAL} /></group>
      </mesh>
    </group>
  );
}

function Suds({ piece }: { piece: SudsPiece }) {
  const [x1, z1, x2, z2] = piece.over;
  const all = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: repeated(sudsTexture(), (x2 - x1) / 4, (z2 - z1) / 4), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3 }), [x1, x2, z1, z2]);
  const heaps = useMemo(() => Array.from({ length: 9 }, (_, i) => [x1 + 0.5 + ((x2 - x1 - 1) * i) / 8, i % 2 ? z1 + 0.25 : z2 - 0.3, 0.24 + (i % 3) * 0.08] as const), [x1, x2, z1, z2]);
  useFrame((_, dt) => {
    mat.opacity = ease(mat.opacity, hotelLive.jinxed ? 0.85 : 0, dt, 6);
    if (all.current) {
      all.current.visible = mat.opacity > 0.02;
      all.current.scale.y = 0.05 + mat.opacity;
    }
  });
  const sheet = useMemo(() => {
    const [w, d] = [x2 - x1, z2 - z1];
    const g = new THREE.PlaneGeometry(w, d, Math.ceil(w / 0.3), Math.ceil(d / 0.3)).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0.012, (z1 + z2) / 2);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + landRise(piece.land, p.getX(i), p.getZ(i)));
    return g;
  }, [x1, x2, z1, z2, piece.land]);
  return (
    <group ref={all} visible={false}>
      <mesh geometry={sheet} material={mat} />
      {heaps.map(([x, z, r]) => [0, 1, 2].map((k) => <Blob key={`${x}${k}`} at={[x + (k - 1) * r, landRise(piece.land, x, z) + r * 0.4, z]} r={r * (k === 1 ? 1.1 : 0.7)} c="#f4fcff" />))}
    </group>
  );
}

// ------------------------------------------------------------------ the dumb waiter

const LAMPS: Record<(typeof FLOORS)[number], string> = { soup: "#ff9a3d", fish: "#5fd0ff", pudding: "#ff8ab8" };
function DumbWaiter({ piece }: { piece: DumbWaiterPiece }) {
  const [x1, z1, x2, z2] = piece.over;
  const cx = (x1 + x2) / 2;
  const w = x2 - x1 - 0.42;
  const long = plateLong(piece);
  const H = piece.top[1] + 1.9;
  const plates = useRef<(THREE.Group | null)[]>([]);
  const lamps = useMemo(() => FLOORS.map(() => lamp()), []);
  const boards = useMemo(() => FLOORS.map((f) => unlit(noticeTexture(`bell:${f}`, 256, 96, [{ text: f.toUpperCase(), size: f === "fish" ? 66 : 54 }]))), []);
  const names = useMemo(() => FLOORS.map((f) => unlit(noticeTexture(`plate:${f}`, 320, 96, [{ text: f.toUpperCase(), size: 68, colour: "#ffffff" }], "#2a3446", LAMPS[f]))), []);
  useFrame(() => {
    const t = gameRefs.physTime;
    const [up, back] = [sinceHotel("hoisted", t), sinceHotel("returned", t)];
    const gone = Math.min(up, back);
    const on = gone < 6 ? plateAt(piece, hotelFx.from[2]) : -1;
    FLOORS.forEach((f, i) => {
      // The one with the ball on it goes where the ball goes, and comes down again after.
      const s = gone - LIFT.wait;
      const rise = up < back ? LIFT.up : LIFT.up * 0.7;
      const u = i !== on || s < 0 ? 0 : s < rise ? s / rise : Math.max(0, 1 - (s - rise - (up < back ? LIFT.tipping : 0)) / rise);
      const p = plates.current[i];
      if (p) p.position.y = Math.min(1, u) * (piece.top[1] + 0.55);
      // The fish is on order. (Nobody knows what's on order once the chef's been shouted at.)
      const lit = on >= 0 ? i === on : hotelLive.jinxed || sinceHotelKnock("shouted", t) < 2 ? Math.floor(t * 7) % FLOORS.length === i : i === FISH && t % 1.4 < 1;
      lamps[i].color.set(lit ? LAMPS[f] : "#3a4250");
    });
  });
  return (
    <group>
      <Static>
        {/* A frame over them for the ropes: open at the top and the sides, so you can see where you are. */}
        {[x1, x2].flatMap((x) => [z1 - 0.1, z2 + 0.2].map((z) => <Bit key={`${x}${z}`} at={[x, H / 2, z]} size={[0.16, H, 0.16]} c={TEAL} />))}
        {[x1, x2].map((x) => <Bit key={x} at={[x, H, (z1 + z2) / 2]} size={[0.2, 0.18, z2 - z1 + 0.6]} c={BRASS} />)}
        {FLOORS.flatMap((_, i) => [x1, x2].map((x) => <Tube key={`${i}${x}`} at={[x, H - 0.2, z1 + (i + 0.5) * long]} r={0.2} h={0.12} rot={[0, 0, Math.PI / 2]} c={TEAL} n={16} />))}
        {/* The flour. */}
        {[-0.72, 0, 0.72].map((x, i) => (
          <group key={x} position={[cx + x, 0, z2 + 0.22]}>
            <Blob at={[0, 0.4, 0]} r={0.42} scale={[0.95, 1, 0.55]} c={i % 2 ? "#fffaf0" : "#efe6d4"} />
            <Blob at={[0, 0.82, 0]} r={0.13} c="#d9c9a4" />
          </group>
        ))}
        {/* The tray it's tipped out on to. */}
        <Bit at={[piece.top[0] - 0.55, piece.top[1] + 0.5, piece.top[2] + 1.5]} size={[1.5, 0.08, 0.7]} rot={[0.35, 0.3, 0]} c="#c9d3de" />
        <Bit at={[piece.board[0], piece.board[1] / 2, piece.board[2]]} size={[0.16, piece.board[1], 0.16]} c={BRASS} />
      </Static>
      {FLOORS.map((f, i) => (
        <group key={f} ref={(g) => void (plates.current[i] = g)} position={[cx, 0, z1 + (i + 0.5) * long]}>
          <Static>
            {/* (Flush with the floor: a ball rolls over them as if they weren't there.) */}
            <Bit at={[0, -0.03, 0]} size={[w, 0.08, long - 0.1]} c="#5a6472" />
            <Tube at={[0, 0.008, 0]} r={0.72} h={0.012} c="#ffffff" n={40} />
            <Tube at={[0, 0.011, 0]} r={0.6} h={0.012} c={LAMPS[f]} n={40} />
            <Tube at={[0, 0.014, 0]} r={0.36} h={0.012} c="#ffffff" n={32} />
            <Tube at={[0, 0.017, 0]} r={0.14} h={0.012} c={LAMPS[f]} n={24} />
            {[-1, 1].map((s) => <Tube key={s} at={[s * (w / 2 + 0.1), H / 2, 0]} r={0.02} h={H} c="#8a7a60" n={6} />)}
          </Static>
          <mesh position={[-w / 2 - 0.02, 0.62, 0]} rotation={[0, Math.PI / 2, 0]} material={names[i]}>
            <planeGeometry args={[1.1, 0.33]} />
          </mesh>
          <mesh position={[w / 2 + 0.02, 0.62, 0]} rotation={[0, -Math.PI / 2, 0]} material={names[i]}>
            <planeGeometry args={[1.1, 0.33]} />
          </mesh>
        </group>
      ))}
      <group position={piece.board} rotation={[0, piece.facing, 0]}>
        <Bit at={[0, 0, 0]} size={[2.3, 2.1, 0.16]} c={TEAL} />
        <Bit at={[0, 1.1, 0]} size={[2.45, 0.12, 0.24]} c={BRASS} />
        <Bit at={[0, -1.1, 0]} size={[2.45, 0.12, 0.24]} c={BRASS} />
        {FLOORS.map((f, i) => (
          <group key={f} position={[0, 0.65 - i * 0.65, 0.1]}>
            <mesh position={[-0.78, 0, 0.04]} material={lamps[i]}>
              <sphereGeometry args={[0.2, 16, 12]} />
            </mesh>
            <mesh position={[0.28, 0, 0]} material={boards[i]}>
              <planeGeometry args={[1.45, 0.54]} />
            </mesh>
            {/* (And on the back, for once you're past it.) */}
            <mesh position={[0.78, 0, -0.24]} material={lamps[i]}>
              <sphereGeometry args={[0.2, 16, 12]} />
            </mesh>
            <mesh position={[-0.28, 0, -0.2]} rotation={[0, Math.PI, 0]} material={boards[i]}>
              <planeGeometry args={[1.45, 0.54]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ for upsetting people with

function Pest({ piece }: { piece: PestPiece }) {
  const thing = useRef<THREE.Group>(null);
  const others = useGame((s) => s.players.length > 1);
  useFrame(() => {
    const s = sinceHotelKnock(piece.does, gameRefs.physTime);
    if (thing.current) thing.current.rotation.z = s < 1.2 ? Math.sin(s * 30) * 0.3 * (1 - s / 1.2) : 0;
  });
  if (!others) return null;
  return (
    <group position={piece.at} rotation={[0, Math.atan2(piece.facing[0], piece.facing[1]), 0]}>
      <Bit at={[0, 0.36, -0.12]} size={[0.96, 0.08, 0.36]} c={BRASS} />
      <Bit at={[0, 0.17, -0.1]} size={[0.8, 0.32, 0.14]} c={TEAL} />
      <group ref={thing} position={[0, 0.4, -0.1]}>
        {piece.item === "saucer" && (
          <>
            <Tube at={[0, 0.05, 0]} r={0.34} r2={0.2} h={0.1} c="#ffffff" n={22} />
            <Tube at={[0, 0.095, 0]} r={0.29} h={0.03} c="#fffbe8" n={22} />
            <Bit at={[0, 0.5, -0.04]} size={[0.9, 0.36, 0.05]} c="#6fc3f0" />
            <mesh position={[0, 0.5, 0]} material={unlit(noticeTexture("puss", 256, 96, [{ text: "PUSS", size: 66 }], "#b4342a"))}>
              <planeGeometry args={[0.86, 0.32]} />
            </mesh>
          </>
        )}
        {piece.item === "powder" && (
          <>
            <Bit at={[0, 0.46, 0]} size={[0.66, 0.9, 0.26]} c="#ff7a3d" />
            <mesh position={[0, 0.48, 0.14]} material={unlit(noticeTexture("suds", 256, 340, [{ text: "SUDSO", size: 70 }, { text: "Far too many", size: 32 }, { text: "bubbles", size: 32 }], "#2f6fd0", "#ffd25a"))}>
              <planeGeometry args={[0.6, 0.8]} />
            </mesh>
          </>
        )}
        {piece.item === "bell" && (
          <>
            <Tube at={[0, 0.05, 0]} r={0.36} h={0.1} c="#2a2d38" n={22} />
            <Blob at={[0, 0.1, 0]} r={0.31} scale={[1, 0.85, 1]} c={BRASS} />
            <Tube at={[0, 0.41, 0]} r={0.05} h={0.12} c="#b4342a" />
          </>
        )}
        <LobbyPest item={piece.item} />
        <RoomPest item={piece.item} />
        <LeisurePest item={piece.item} />
        <UpperPest item={piece.item} />
        <TopPest item={piece.item} />
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ props

const gingham = () => toonMap(repeated(stripesTexture("#ffffff", "#f07a6b"), 3, 1));

/** What's piled up on each bank. `on`: that far along each leg from the corner. */
function BankTop({ look, on }: { look: HotelPropPiece["look"]; on: (x: number, z: number) => Vec3 }) {
  const spread = [[0.13, 0.13], [0.4, 0.12], [0.12, 0.42], [0.32, 0.32]] as const;
  if (look === "sacks") return spread.map(([x, z], i) => (
    <group key={i} position={on(x, z)}>
      <Blob at={[0, 0.42 - i * 0.03, 0]} r={0.62 - i * 0.06} scale={[1, 0.85, 0.85]} c={i % 2 ? "#e9d3a4" : "#d8b67a"} />
      <Blob at={[0, 0.98 - i * 0.1, 0]} r={0.17} c="#b98f55" />
    </group>
  ));
  if (look === "parcels") return spread.map(([x, z], i) => {
    const s = [1.15, 0.8, 0.85, 0.55][i];
    return (
      <group key={i} position={on(x, z)} rotation={[0, i * 0.5, 0]}>
        <Bit at={[0, s * 0.4, 0]} size={[s, s * 0.8, s]} c={["#c98f55", "#6fc3f0", "#ff7a6b", "#ffd25a"][i]} />
        <Bit at={[0, s * 0.4, 0]} size={[s * 0.12, s * 0.82, s * 1.02]} c={CREAM} />
        <Bit at={[0, s * 0.4, 0]} size={[s * 1.02, s * 0.82, s * 0.12]} c={CREAM} />
      </group>
    );
  });
  if (look === "sheets") return spread.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 0.35, 0]}>
      {Array.from({ length: 6 - i }, (_, k) => <Bit key={k} at={[0, 0.1 + k * 0.2, 0]} size={[1.1 - (k % 2) * 0.05, 0.17, 0.85]} c={["#ffffff", "#bfe2f7", "#ffffff", "#ffd3df", "#ffffff", "#fff0b8"][(k + i) % 6]} />)}
    </group>
  ));
  if (look === "baskets") return spread.slice(0, 3).map(([x, z], i) => (
    <group key={i} position={on(x, z)} scale={i ? 0.8 : 1}>
      <Tube at={[0, 0.36, 0]} r={0.62} r2={0.48} h={0.72} c="#d9a860" n={18} />
      <Tube at={[0, 0.72, 0]} r={0.66} h={0.1} c="#b98449" n={18} />
      {[0, 1, 2].map((k) => <Blob key={k} at={[Math.cos(k * 2.1) * 0.26, 0.82, Math.sin(k * 2.1) * 0.26]} r={0.32} scale={[1, 0.6, 1]} c={LAUNDRY_COLOURS[(k + i) % 5]} />)}
    </group>
  ));
  if (look === "pans") return spread.map(([x, z], i) => (
    <group key={i} position={on(x, z)} rotation={[0, i * 1.4 + 0.4, 0]} scale={[1.1, 0.85, 0.8, 0.6][i]}>
      <Tube at={[0, 0.34, 0]} r={0.6} h={0.68} c="#e08a4a" n={22} />
      <Tube at={[0, 0.7, 0]} r={0.64} h={0.07} c="#f4b27a" n={22} />
      <Tube at={[0, 0.735, 0]} r={0.52} h={0.03} c="#7a4a2a" n={22} />
      <Bit at={[0.98, 0.56, 0]} size={[0.85, 0.1, 0.14]} c="#4a5260" />
    </group>
  ));
  if (look === "rings" || look === "towels" || look === "pebbles" || look === "presents" || look === "chairs") return <LeisureBankTop look={look} on={on} />;
  if (look === "hats" || look === "gifts" || look === "ducts" || look === "pigeons") return <TopBankTop look={look} on={on} />;
  if (look === "toys" || look === "snacks") return <RoomBankTop look={look} on={on} />;
  if (look !== "veg") return <LobbyBankTop look={look} on={on} />;
  return (
    <>
      {[[0.16, 0.3, "#ff7a3d"], [0.36, 0.12, "#8ecb5a"], [0.12, 0.12, "#c95aa0"]].map(([x, z, c], i) => (
        <group key={i} position={on(x as number, z as number)} rotation={[0, i * 0.7, 0]}>
          <Bit at={[0, 0.22, 0]} size={[1.05, 0.44, 0.8]} c="#c98f55" />
          {[-1, 0, 1].flatMap((k) => [-1, 1].map((j) => <Blob key={`${k}${j}`} at={[k * 0.3, 0.5, j * 0.18]} r={0.21} c={c as string} />))}
        </group>
      ))}
    </>
  );
}

function Bank({ piece }: { piece: HotelPropPiece }) {
  const s = piece.size ?? 4;
  const top = useMemo(() => {
    const g = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-s, 0), new THREE.Vector2(0, s)]));
    g.rotateX(-Math.PI / 2);
    return g;
  }, [s]);
  const l = s * Math.SQRT2;
  const on = (x: number, z: number): Vec3 => [-s * x, 0.46, -s * z];
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        <mesh geometry={top} position={[0, 0.46, 0]} material={toon("#c98f55")} receiveShadow />
        <group position={[-s / 2, 0.25, -s / 2]} rotation={[0, Math.PI * 0.75, 0]}>
          <Bit at={[0, 0, 0]} size={[0.2, 0.5, l]} c={toonMap(repeated(stripesTexture("#ffffff", TEAL), 6, 1))} />
          <Bit at={[0, 0.27, 0]} size={[0.26, 0.06, l]} c={BRASS} />
        </group>
        <BankTop look={piece.look} on={on} />
      </Static>
    </group>
  );
}

function Prop({ piece }: { piece: HotelPropPiece }) {
  if (piece.item === "bank") return <Bank piece={piece} />;
  const l = piece.size ?? 1;
  return (
    <group position={piece.at} rotation={[0, piece.rotation ?? 0, 0]}>
      <Static>
        {piece.item === "buffer" && (
          <>
            <Bit at={[0, 0.2, 0]} size={[0.2, 0.4, l]} c="#b4342a" />
            {[-0.36, -0.12, 0.12, 0.36].map((k) => <Blob key={k} at={[0, 0.22, k * l]} r={0.24} scale={[0.6, 0.8, 1.05]} c="#d0453a" />)}
            <Bit at={[0, 0.42, 0]} size={[0.26, 0.05, l + 0.06]} c={BRASS} />
          </>
        )}
        {piece.item === "crates" && Array.from({ length: Math.round(l / 0.86) }, (_, i, n = Math.round(l / 0.86)) => (
          <group key={i} position={[0, 0, ((i + 0.5) / n - 0.5) * l]}>
            {Array.from({ length: i % 2 ? 1 : 2 }, (_, k) => (
              <group key={k} position={[0, k * 0.72, 0]} rotation={[0, k * 0.12, 0]}>
                <Bit at={[0, 0.08, 0]} size={[0.62, 0.1, l / n - 0.05]} c="#b98449" />
                {[0.24, 0.42].map((y) => [-0.29, 0.29].map((x) => <Bit key={`${x}${y}`} at={[x, y, 0]} size={[0.05, 0.11, l / n - 0.05]} c="#d9a860" />))}
                {[-0.18, 0.18].flatMap((x) => [-0.24, 0, 0.24].map((z) => (
                  <group key={`${x}${z}`} position={[x, 0.1, z]}>
                    <Tube at={[0, 0.22, 0]} r={0.105} h={0.42} c="#ffffff" n={10} />
                    <Tube at={[0, 0.48, 0]} r={0.055} r2={0.1} h={0.14} c="#ffffff" n={10} />
                    <Tube at={[0, 0.57, 0]} r={0.062} h={0.05} c={i % 2 ? "#6fc3f0" : "#ff7a6b"} n={10} />
                  </group>
                )))}
              </group>
            ))}
          </group>
        ))}
        {piece.item === "ironing" && (
          <>
            <Bit at={[0, 0.8, -0.1]} size={[0.62, 0.12, l - 0.5]} c={gingham()} />
            <Tube at={[0, 0.8, l / 2 - 0.35]} r={0.31} h={0.12} c={gingham()} n={18} />
            {[-1, 1].map((s) => <Bit key={s} at={[0, 0.39, 0]} size={[0.5, 0.07, 1.9]} rot={[s * 0.4, 0, 0]} c="#c9d3de" />)}
            {/* A skirt of sheets, so it's plain nothing gets under. */}
            <Bit at={[0, 0.34, 0]} size={[0.44, 0.68, l]} c="#ffffff" />
            <Bit at={[0, 0.12, 0]} size={[0.47, 0.1, l + 0.02]} c="#6fc3f0" />
            <group position={[0, 0.88, -l / 2 + 0.7]}>
              <Bit at={[0, 0.09, 0]} size={[0.32, 0.16, 0.56]} c="#5a6472" />
              <Bit at={[0, 0.3, -0.03]} size={[0.09, 0.09, 0.42]} c="#b4342a" />
              {[-0.2, 0.14].map((z) => <Bit key={z} at={[0, 0.21, z]} size={[0.07, 0.14, 0.07]} c="#b4342a" />)}
            </group>
          </>
        )}
        {piece.item === "mills" && Array.from({ length: Math.round(l / 0.55) }, (_, i, n = Math.round(l / 0.55)) => (
          <group key={i} position={[0, 0, ((i + 0.5) / n - 0.5) * l]} scale={[1, 1 + (i % 3) * 0.18, 1]}>
            <Tube at={[0, 0.32, 0]} r={0.17} r2={0.26} h={0.64} c={i % 2 ? CREAM : "#8a4a2a"} n={16} />
            <Blob at={[0, 0.74, 0]} r={0.21} c={i % 2 ? CREAM : "#8a4a2a"} />
            <Tube at={[0, 0.62, 0]} r={0.19} h={0.05} c={BRASS} n={16} />
            <Blob at={[0, 0.98, 0]} r={0.06} c={BRASS} />
          </group>
        ))}
        {piece.item === "bins" && [[-0.26, 0.1, 1], [0.3, -0.14, 0.9]].map(([x, z, s]) => (
          <group key={x} position={[x, 0, z]} scale={s}>
            <Tube at={[0, 0.5, 0]} r={0.4} r2={0.34} h={1} c="#a7b4c2" n={18} />
            {[0.25, 0.7].map((y) => <Tube key={y} at={[0, y, 0]} r={0.405} h={0.05} c="#8492a2" n={18} />)}
            <Tube at={[0, 1.04, 0]} r={0.45} h={0.1} c="#c3ced9" n={18} />
            <Bit at={[0, 1.14, 0]} size={[0.24, 0.08, 0.06]} c="#8492a2" />
            {x > 0 && <Blob at={[0.1, 1.16, 0.15]} r={0.13} scale={[1.6, 0.5, 1]} c="#8ecb5a" />}
          </group>
        ))}
        {piece.item === "porter" && (
          <>
            <group scale={1.25}><Person coat="#b4342a" legs="#2a2d48" hat="pillbox" hatColour="#b4342a" reach={0.75} far={false} /></group>
            {[0, 1, 2].map((k) => <Bit key={k} at={[(k - 1) * 0.04, 0.86 + k * 0.36, 0.62]} size={[0.8 - k * 0.12, 0.34, 0.5]} rot={[0, k * 0.15, 0]} c={["#c98f55", "#2f7f86", "#ffd25a"][k]} />)}
          </>
        )}
        {piece.item === "basket" && (
          <>
            <Bit at={[0, 0.58, 0]} size={[1, 0.72, 1]} c="#d9a860" />
            {[0.34, 0.58, 0.82].map((y) => <Bit key={y} at={[0, y, 0]} size={[1.03, 0.05, 1.03]} c="#b98449" />)}
            {LAUNDRY_COLOURS.map((c, i) => <Blob key={c} at={[Math.cos(i * 1.26) * 0.26, 0.98, Math.sin(i * 1.26) * 0.26]} r={0.32} scale={[1, 0.6, 1]} c={c} />)}
            {[-0.4, 0.4].flatMap((x) => [-0.4, 0.4].map((z) => <Tube key={`${x}${z}`} at={[x, 0.1, z]} r={0.1} h={0.08} rot={[0, 0, Math.PI / 2]} c="#2a2d38" n={12} />))}
          </>
        )}
        {piece.item === "pillows" && [0, 1, 2, 3].map((k) => <Blob key={k} at={[(k % 2) * 0.1 - 0.05, 0.2 + k * 0.28, 0]} r={0.62 - k * 0.04} scale={[1, 0.34, 0.78]} rot={[0, k * 0.8, 0.06]} c={["#ffffff", "#bfe2f7", "#ffffff", "#ffd3df"][k]} />)}
        {piece.item === "stockpot" && (
          <>
            <Tube at={[0, 0.62, 0]} r={0.74} h={1.24} c="#e08a4a" n={28} />
            <Tube at={[0, 1.26, 0]} r={0.79} h={0.09} c="#f4b27a" n={28} />
            <Tube at={[0, 1.27, 0]} r={0.66} h={0.09} c="#ffc23d" n={28} />
            {[[0.2, 0.2, "#ff7a3d"], [-0.3, 0.1, "#8ecb5a"], [0.05, -0.32, "#ff7a3d"]].map(([x, z, c]) => <Blob key={`${x}`} at={[x as number, 1.31, z as number]} r={0.12} c={c as string} />)}
            {[-1, 1].map((s) => <Bit key={s} at={[s * 0.86, 0.95, 0]} size={[0.24, 0.1, 0.36]} c="#7a4a2a" />)}
            <Tube at={[0.35, 1.65, -0.2]} r={0.04} h={1} rot={[0, 0, -0.5]} c="#b98449" n={8} />
          </>
        )}
        <LobbyProp item={piece.item} l={l} />
        <RoomProp item={piece.item} />
        <LeisureProp item={piece.item} l={l} />
        <UpperProp item={piece.item} l={l} />
        <TopProp item={piece.item} l={l} />
        <OpenProp item={piece.item} l={l} />
      </Static>
    </group>
  );
}

export function HotelPieceView({ piece }: { piece: HotelPiece }) {
  switch (piece.kind) {
    case "baydoor":
      return <BayDoor piece={piece} />;
    case "dryer":
      return <Dryer piece={piece} />;
    case "suds":
      return <Suds piece={piece} />;
    case "dumbwaiter":
      return <DumbWaiter piece={piece} />;
    case "airpost":
      return <AirPost piece={piece} />;
    case "revolving":
      return <Revolving piece={piece} />;
    case "toaster":
      return <Toaster piece={piece} />;
    case "butter":
      return <Butter piece={piece} />;
    case "syrup":
      return <Syrup piece={piece} />;
    case "guestroom":
      return <GuestRoom piece={piece} />;
    case "beds":
      return <Beds piece={piece} />;
    case "minibar":
      return <Minibar piece={piece} />;
    case "flume":
      return <Flume piece={piece} />;
    case "towelled":
      return <Towelled piece={piece} />;
    case "massage":
      return <Massage piece={piece} />;
    case "dancefloor":
      return <Dancefloor piece={piece} />;
    case "missing":
      return <Missing piece={piece} />;
    case "outside":
      return <UpperOutside piece={piece} />;
    case "drill":
      return <Drill piece={piece} />;
    case "security":
      return <Security piece={piece} />;
    case "helipad":
      return <Helipad piece={piece} />;
    case "laundry":
      return <Laundry piece={piece} />;
    case "pest":
      return <Pest piece={piece} />;
    case "parade":
      return <Parade piece={piece} />;
    case "peepers":
      return <Peepers piece={piece} />;
    case "liftdoors":
      return <LiftDoors piece={piece} />;
    case "susan":
      return <Susan piece={piece} />;
    case "hotelprop":
      return <Prop piece={piece} />;
  }
}
