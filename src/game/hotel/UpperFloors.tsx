"use client";

// Round holes 13 to 15: the landing between 12 and 14 with the corridor along from it,
// and the outside of the hotel by the window of room 14. (What can be played on is in holes/hotel/upper.ts.)
import { GROUND_Y } from "../constants";
import { AT, FRONTAGE, LANDING, WING } from "../holes/hotel/plan";
import { SKY } from "../holes/hotel/upper";
import { Bit, Blob, Tube } from "../island/parts";
import { Person } from "../people/Person";
import { Static } from "../Static";
import { BRASS, CORAL, CREAM, MAHOGANY, Notice } from "./bits";
import { lamp } from "./lamp";
import { Room, type Decor } from "./Room";
import { Hut, RoomDoor, Sconce, Umbrella } from "./rooms";
import { facadeTexture, laid, sandyTexture, seaTexture, skirtingTexture, stripesTexture, wallpaperTexture } from "./textures";

const G = GROUND_Y;
const glow = lamp("#ffe2a0");

/** A dust sheet over whatever it is. */
const Sheeted = ({ at, s, turn = 0 }: { at: [number, number]; s: [number, number, number]; turn?: number }) => (
  <group position={[at[0], G, at[1]]} rotation={[0, turn, 0]}>
    <Bit at={[0, s[1] / 2, 0]} size={s} c="#dfe3df" />
    <Blob at={[0, s[1], 0]} r={0.5} scale={[s[0] * 0.95, 0.5, s[2] * 0.95]} c="#eceeea" />
    <Bit at={[0, 0.12, 0]} size={[s[0] + 0.24, 0.24, s[2] + 0.24]} c="#cdd3cf" />
  </group>
);

/** Number 13: the floor that isn't there. */
export function Landing() {
  const [ox, oz] = AT[13];
  const [[, n]] = LANDING;
  const look: Decor = { paper: laid(wallpaperTexture("#7f9aa4", "#879fa9", "#a9bfc6", "damask")), dado: laid(skirtingTexture()), view: "night", curtain: ["#dfe3df", "#a9b4b0"], ceiling: "#c9d3d2" };
  return (
    <>
      <Room room={LANDING} look={look} inner="e" bare="n" sides={{ e: [{ at: 409, kind: "shut", label: "NO WAY UP", c: "#b4342a" }] }}>
        {/* The lift that doesn't stop here, and the doors either side. */}
        <group position={[ox + 21.5, G, n]}>
          <Bit at={[0, 2.2, 0.12]} size={[4.4, 4.4, 0.24]} c={CREAM} />
          {[-0.92, 0.92].map((x) => <Bit key={x} at={[x, 2, 0.24]} size={[1.76, 3.9, 0.12]} c={BRASS} />)}
          <Notice at={[0, 4.95, 0.26]} w={3.4} h={0.9} k="dial13" lines={[{ text: "11 · 12 ·  · 14 · 15", size: 78, colour: "#ffd98a" }]} />
        </group>
        <RoomDoor x={ox + 3} z={n} n="1201" />
        <RoomDoor x={ox + 10} z={n} n="1202" />
        <RoomDoor x={ox + 28.4} z={n} n="1401" />
        {[6.5, 13.8, 25.4].map((x) => <Sconce key={x} at={[ox + x, 4.6, n + 0.2]} />)}
      </Room>
      <Static>
        {/* What's between: a floor nobody's dusted since 1931. */}
        <Sheeted at={[ox + 19.2, oz + 11.4]} s={[2.2, 1.5, 1.6]} turn={0.3} />
        <Sheeted at={[ox + 19, oz + 19.6]} s={[1.5, 2.4, 1.2]} turn={-0.2} />
        <Sheeted at={[ox + 28, oz + 12]} s={[2.8, 1.2, 1.8]} turn={0.9} />
        <Sheeted at={[ox + 28.6, oz + 19]} s={[1.6, 1.9, 1.6]} />
        <Notice at={[ox + 18.4, 1.5, oz + 8.2]} w={3} h={1.5} k="nofloor" turn={-0.1} lines={[{ text: "THERE IS NO", size: 60 }, { text: "THIRTEENTH FLOOR", size: 60, colour: "#ffd98a" }]} />
        {[1.14, 1.86].map((y, i) => <Bit key={y} at={[ox + 18.4, i ? 0.35 : 0.35, oz + 8.2]} size={[0.14, 0.9, 0.1]} c={BRASS} />)}
        {/* The chandelier's come down at some point. */}
        <group position={[ox + 4, G, oz + 7]}>
          <mesh position={[0, 0.5, 0]} rotation={[1.2, 0, 0.3]} material={laid(stripesTexture(BRASS, "#c9973f"), 9, 1)} castShadow><torusGeometry args={[1.5, 0.1, 8, 30]} /></mesh>
          {Array.from({ length: 8 }, (_, i, a = i * 0.785) => <Tube key={i} at={[Math.cos(a) * 1.5, 0.6 + Math.sin(a) * 0.4, Math.sin(a) * 0.9]} r={0.09} h={0.4} c={CREAM} n={8} />)}
        </group>
        <group position={[ox + 4.6, G, oz + 31.4]} rotation={[0, Math.PI, 0]} scale={1.35}><Person coat="#6fa8dc" dress apron="#ffffff" hat="bun" /></group>
      </Static>
    </>
  );
}

/** Number 15: the corridor along to the back stairs. */
export function Wing() {
  const [px, pz] = AT[15];
  const [[, n]] = WING;
  const look: Decor = { paper: laid(wallpaperTexture("#9a86ae", "#a18db5", "#c6b6d4", "stripe")), dado: laid(skirtingTexture()), view: "night", curtain: ["#ffe0cc", CORAL], ceiling: "#ded4ea" };
  return (
    <>
      <Room room={WING} look={look} inner="w" bare="n" sides={{ e: [{ at: 414, kind: "lift", label: "NOT IN A FIRE" }], w: [{ at: 409, kind: "shut", label: "NOT THIS WAY", c: "#b4342a" }] }}>
        <RoomDoor x={px + 4} z={n} n="1501" />
        <RoomDoor x={px + 12} z={n} n="1502" />
        <RoomDoor x={px + 20} z={n} n="1503" />
        <RoomDoor x={px + 28} z={n} n="1504" />
        {[8, 16, 24].map((x) => <Sconce key={x} at={[px + x, 4.6, n + 0.2]} />)}
      </Room>
      <Static>
        {/* This way, everybody. */}
        {[[20, 9.4, 0], [26.4, 19.4, 2]].map(([x, z, k]) => (
          <group key={x} position={[px + x, G, z + pz]}>
            <Tube at={[0, 0.8, 0]} r={0.07} h={1.6} c={BRASS} n={8} />
            <Notice at={[0, 1.8, 0]} w={2.3} h={0.8} k={`way${k}`} back="#1f7a4c" lines={[{ text: k ? "ASSEMBLY →" : "THIS WAY →", size: 52 }]} />
          </group>
        ))}
        {/* The guests, assembled. */}
        {([[26.4, 21.6, "#ffffff", 0], [28.6, 22.4, "#ffc4d6", 1], [30.4, 21.4, "#8fb8f0", 0], [27.6, 25, "#ffd25a", 1], [30, 25.4, "#bfeee2", 0], [26.2, 27.8, "#d9b8f0", 1]] as const).map(([x, z, c, d], i) => (
          <group key={i} position={[px + x, G, pz + z]} rotation={[0, -1.4 + (i % 3) * 0.3, 0]} scale={1.3}><Person coat={c} legs={c} dress={!!d} hat={i === 1 ? "bun" : i === 4 ? "cap" : undefined} hatColour={c} hair={["#6b4a3a", "#d9a35a", "#8a8a94", "#2a1a14"][i % 4]} /></group>
        ))}
      </Static>
    </>
  );
}

/** Up the side of the hotel: rooms behind and either side, and a very long way down, the front. */
export function Outside() {
  const [ox, oz] = AT[14];
  const [[w, n], , [e, s]] = FRONTAGE;
  const face = (x: number, y: number) => laid(facadeTexture(), x, y);
  const paper: Decor = { paper: laid(wallpaperTexture("#f3cdd8", "#efc2d0", "#d98fa6", "sprig")), dado: laid(skirtingTexture()), view: "sea", curtain: ["#ffffff", "#8fc9c4"], ceiling: "#fff4f0", h: 7.5 };
  return (
    <>
      {/* Room 14: in the door behind the bed, and out by the window (or the French doors, on to the balcony). */}
      <Room room={[[ox + 0.75, oz + 17], [ox + 20.25, oz + 17], [ox + 20.25, oz + 30.3], [ox + 0.75, oz + 30.3]]} look={paper} y={SKY} bare="new" sides={{
        n: [{ at: ox + 17.25, kind: "gap", half: 2.8 }, { at: ox + 4, kind: "print" }, { at: ox + 7.5, kind: "lamp" }, { at: ox + 11, kind: "print" }],
        e: [{ at: oz + 24.7, kind: "gap", half: 1.4 }, { at: oz + 20, kind: "print" }, { at: oz + 28.4, kind: "lamp" }],
        w: [{ at: oz + 20.6, kind: "shut", label: "1401", c: "#1f7a72" }, { at: oz + 26.6, kind: "print" }],
      }} />
      <Static>
        {/* The rest of the hotel, going on up behind. */}
        <mesh position={[ox + 9, 13, oz - 5]} material={[face(1, 5), face(1, 5), laid(stripesTexture("#3f9c96", "#4aa9a2"), 9, 1), face(1, 1), face(9, 6), face(9, 6)]} castShadow receiveShadow><boxGeometry args={[44, 26, 8]} /></mesh>
        <Bit at={[ox + 9, 26.2, oz - 5]} size={[45, 0.6, 9]} c={BRASS} />
        {[SKY - 0.4, SKY + 7.4].map((y) => <Bit key={y} at={[ox + 9, y, oz - 0.9]} size={[44.4, 0.4, 0.5]} c={CREAM} />)}
        {[4, 11, 18, 25].map((x) => (
          <group key={x} position={[ox + x, SKY, oz - 0.8]}>
            <Bit at={[0, 3.6, 0]} size={[2.6, 3.6, 0.2]} c={CREAM} />
            <Bit at={[0, 3.6, 0.08]} size={[2.1, 3.1, 0.16]} c={glow} />
            {[-0.95, 0.95].map((k) => <Bit key={k} at={[k, 3.6, 0.2]} size={[0.6, 3.4, 0.14]} c={laid(stripesTexture("#8fc9c4", "#74b5b0"), 3, 1)} />)}
          </group>
        ))}
        {/* What's holding the balcony's end up, and the cornice below the ledge. */}
        {[[24.7, 25], [24, 21.5], [24, 18.6], [24, 12.4], [24, 8.4]].map(([x, z]) => <Bit key={z} at={[ox + x - (x === 24 ? 0 : 0.6), SKY - 1.1, oz + z]} size={[0.7, 0.9, 0.7]} c="#d9c79f" />)}
        {[[19.98, 18.8, 11.4]].map(([x, z, l]) => <Bit key={x} at={[ox + x, SKY - 2, oz + z]} size={[0.3, 0.4, l]} c={CREAM} />)}
        {/* The room: his bed, and the view he's paid for. */}
        <group position={[ox + 10.6, SKY, oz + 20.6]}>
          <Bit at={[-3.05, -0.42, -0.38]} size={[13.9, 0.4, 6.56]} c={laid(stripesTexture("#a57a94", "#b0869f"), 8, 1)} />
          <Bit at={[-1, 0.3, 0]} size={[6, 1.4, 4.6]} c={MAHOGANY} />
          <Bit at={[-1, 1.1, 0]} size={[5.8, 0.4, 4.4]} c="#ffffff" />
          <Bit at={[-0.2, 1.2, 0]} size={[4.2, 0.34, 4.6]} c={laid(stripesTexture("#ffc4d6", "#ffffff"), 5, 1)} />
          <Bit at={[-4.1, 1.5, 0]} size={[0.3, 3, 4.8]} c={MAHOGANY} />
          {[-1.1, 1.1].map((z) => <Blob key={z} at={[-3.2, 1.5, z]} r={0.7} scale={[0.8, 0.4, 1.2]} c="#ffffff" />)}
        </group>
      </Static>
      <Static>
        {/* Down there: the promenade, the huts, and the sea. */}
        <mesh position={[(w + e) / 2 + 20, G + 0.03, (n + s) / 2 + 20]} rotation={[-Math.PI / 2, 0, 0]} material={laid(sandyTexture(), 24, 12)} receiveShadow><planeGeometry args={[150, 72]} /></mesh>
        <mesh position={[(w + e) / 2 + 20, G + 0.05, s + 44]} rotation={[-Math.PI / 2, 0, 0]} material={laid(seaTexture(), 36, 14)}><planeGeometry args={[190, 70]} /></mesh>
        <mesh position={[e + 58, G + 0.05, (n + s) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={laid(seaTexture(), 14, 18)}><planeGeometry args={[70, 90]} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => <Hut key={i} at={[e - 3, G, n + 8 + i * 4.6]} c={["#ef8a6a", "#49b8cf", "#ffd25a", "#7a5ac8", "#5fae5a", "#ff8fb0"][i]} />)}
        {Array.from({ length: 11 }, (_, i) => <Umbrella key={i} at={[ox + 23 + ((i * 7.3) % 15), G, oz + 6 + ((i * 11.7) % 31)]} c={["#ef8a6a", "#49b8cf", "#ffd25a", "#ff8fb0"][i % 4]} />)}
        {/* (Somebody looking up.) */}
        {[[29, 14], [31, 19.4], [28.2, 8]].map(([x, z], i) => <group key={z} position={[ox + x, G, oz + z]} rotation={[0, -1.6, 0]} scale={1.2}><Person coat={["#ffd25a", "#ef8a6a", "#8fb8f0"][i]} dress={i === 1} reach={0.9} /></group>)}
      </Static>
    </>
  );
}
