"use client";

// What's going about in the hotel, and gets in a ball's way: the conga, the
// taxi, the fire drill, the washing, the toy train, guests looking out of
// their doors, the lift, and the lazy Susan. (Where they are: parade.ts.)
import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { HotelPropPiece, LiftDoorsPiece, ParadePiece, PeepersPiece, SusanPiece } from "../holes/hotelTypes";
import { Bit, Blob, Tube } from "../island/parts";
import { toon, toonMap } from "../materials";
import { Person } from "../people/Person";
import { gameRefs } from "../refs";
import { play } from "../online/role";
import { Static } from "../Static";
import { BRASS, CORAL, CREAM, MAHOGANY, TEAL } from "./bits";
import { liftOpen } from "./clock";
import { useCue } from "./cue";
import { lamp } from "./lamp";
import { marcherAt, peepAt, spread, wayOf } from "./parade";
import { noticeTexture, stripesTexture, unlit } from "./textures";

const DANCERS = ["#ff8fb0", "#5a4a8a", "#58b3ad", "#ffb43a", "#b4342a", "#6fa8dc", "#8ecb5a", "#c98fe0"];
const HAIR = ["#d9a35a", "#2a1a14", "#6b4a3a", "#b4562a", "#8a8a94"];

const Dancer = ({ i }: { i: number }) => (
  <group scale={1.2}>
    <Person coat={DANCERS[i % DANCERS.length]} legs="#3a3460" dress={i % 2 === 0} hat={i % 3 === 1 ? "bowler" : undefined} hatColour="#ffd25a" reach={0.85} hair={HAIR[i % HAIR.length]} />
  </group>
);

const PYJAMAS = ["#8fc4e8", "#ffb0b8", "#ffe0a0", "#a8dcb0", "#c9b0e8", "#ffffff"];
/** Out of bed, and not best pleased. */
const Evacuee = ({ i }: { i: number }) => (
  <group scale={1.25}>
    <Person coat={PYJAMAS[i % PYJAMAS.length]} legs={PYJAMAS[i % PYJAMAS.length]} dress={i % 3 === 1} hat={i % 3 === 1 ? "bun" : undefined} hair={HAIR[(i * 2) % HAIR.length]} reach={i % 2 ? 0.7 : 0.1} />
    {i % 3 !== 1 && <mesh position={[0, 1.72, -0.04]} rotation={[-0.4, 0, 0]} material={toon(CREAM)} castShadow><coneGeometry args={[0.17, 0.42, 14]} /></mesh>}
    {i % 2 === 1 && <Blob at={[0, 1.02, 0.42]} r={0.2} scale={[1, 1.2, 0.8]} c={["#d19a5a", "#ffd25a", "#e2503e"][i % 3]} />}
    {i % 4 === 2 && <Bit at={[0.42, 0.3, 0]} size={[0.24, 0.5, 0.66]} c="#c98f55" />}
  </group>
);

function Taxi() {
  return (
    <group>
      <Bit at={[0, 0.5, 0]} size={[1.24, 0.56, 2.7]} c="#2a2d38" />
      <Bit at={[0, 0.98, -0.12]} size={[1.12, 0.56, 1.5]} c="#a8e0ec" />
      <Bit at={[0, 1.3, -0.12]} size={[1.18, 0.1, 1.6]} c="#2a2d38" />
      <Bit at={[0, 1.44, -0.12]} size={[0.62, 0.22, 0.26]} c={lamp("#ffd25a")} />
      <Bit at={[0, 0.5, 0]} size={[1.27, 0.12, 2.72]} c="#ffd25a" />
      {[-0.86, 0.86].flatMap((z) => [-0.6, 0.6].map((x) => <Tube key={`${x}${z}`} at={[x, 0.27, z]} r={0.27} h={0.2} rot={[0, 0, Math.PI / 2]} c="#17191f" n={18} />))}
      {[-0.42, 0.42].map((x) => <Tube key={x} at={[x, 0.6, 1.37]} r={0.13} h={0.06} rot={[Math.PI / 2, 0, 0]} c="#fff3c8" n={14} />)}
      {[-0.44, 0.44].map((x) => <Bit key={x} at={[x, 0.6, -1.36]} size={[0.18, 0.14, 0.05]} c="#e2503e" />)}
      <Bit at={[0, 0.5, 1.37]} size={[0.5, 0.3, 0.05]} c="#d5dee8" />
      {/* The driver, who knows a quicker way. */}
      <Blob at={[0.26, 1.02, 0.2]} r={0.17} c="#f0b48c" />
      <Blob at={[0.26, 1.15, 0.22]} r={0.18} scale={[1, 0.5, 1.2]} c="#6b5a4a" />
    </group>
  );
}

function Carriage({ i }: { i: number }) {
  const c = ["#e2503e", "#3f8fd0", "#ffc23d", "#58b36a"][i % 4];
  return (
    <group>
      {i === 0 ? (
        <>
          <Tube at={[0, 0.5, 0.18]} r={0.3} h={0.9} rot={[Math.PI / 2, 0, 0]} c={c} n={18} />
          <Tube at={[0, 0.5, 0.65]} r={0.32} h={0.08} rot={[Math.PI / 2, 0, 0]} c={BRASS} n={18} />
          <Tube at={[0, 0.92, 0.42]} r={0.13} r2={0.08} h={0.34} c="#2a2d38" n={12} />
          <Bit at={[0, 0.66, -0.4]} size={[0.66, 0.8, 0.44]} c="#2f6fa8" />
          <Bit at={[0, 1.1, -0.4]} size={[0.78, 0.1, 0.58]} c={c} />
        </>
      ) : (
        <>
          <Bit at={[0, 0.44, 0]} size={[0.66, 0.42, 1]} c={c} />
          {i === 1 && <><Blob at={[0, 0.86, 0.1]} r={0.28} c="#d19a5a" /><Blob at={[0, 1.2, 0.1]} r={0.2} c="#d19a5a" />{[-0.14, 0.14].map((x) => <Blob key={x} at={[x, 1.36, 0.1]} r={0.08} c="#d19a5a" />)}</>}
          {i === 2 && [[-0.12, 0.2], [0.14, -0.1], [0, -0.3]].map(([x, z], k) => <Bit key={k} at={[x, 0.76, z]} size={[0.3, 0.3, 0.3]} rot={[0, k, 0]} c={["#ff8fb0", "#8ecb5a", "#6fa8dc"][k]} />)}
          {i > 2 && <Blob at={[0, 0.78, 0]} r={0.3} scale={[1, 0.8, 1.3]} c="#ffffff" />}
        </>
      )}
      {[-0.34, 0.34].flatMap((z) => [-0.32, 0.32].map((x) => <Tube key={`${x}${z}`} at={[x, 0.17, z]} r={0.17} h={0.1} rot={[0, 0, Math.PI / 2]} c="#2a2d38" n={14} />))}
    </group>
  );
}

const LINEN = ["#ffffff", "#ffd3df", "#cfe9f7", "#fff0b8", "#d8f0d0"];
/** Pegged out along +z, half its width each way, and near enough brushing the floor. */
function Sheet({ i, half }: { i: number; half: number }) {
  return (
    <group>
      <Bit at={[0, 1.42, 0]} size={[0.06, 2.72, half * 2]} c={i % 3 === 1 ? toonMap(stripesTexture("#ffffff", "#8fc4e8")) : LINEN[i % LINEN.length]} />
      <Bit at={[0, 0.16, 0]} size={[0.08, 0.1, half * 2]} c="#ffffff" />
      {[-0.8, 0, 0.8].map((k) => <Bit key={k} at={[0, 2.82, k * half]} size={[0.1, 0.26, 0.09]} c="#c98f55" />)}
    </group>
  );
}

export function Parade({ piece }: { piece: ParadePiece }) {
  const all = useRef<THREE.Group>(null);
  const { who } = piece;
  // (A rail or a rope to show the way they go.)
  const line = useMemo(() => {
    if (who !== "train" && who !== "sheets") return null;
    const pts = wayOf(piece).pts;
    if (who === "sheets") return [new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(pts[0][0], 2.86, pts[0][1]), new THREE.Vector3(pts[pts.length - 1][0], 2.86, pts[pts.length - 1][1])), 2, 0.03, 6)];
    return [-0.3, 0.3].map((s) => {
      const side = pts.slice(0, piece.loop ? -1 : undefined).map(([x, z], i, a) => {
        const [q, w] = [a[(i + 1) % a.length], a[(i - 1 + a.length) % a.length]];
        const [dx, dz] = [q[0] - w[0], q[1] - w[1]];
        const l = Math.hypot(dx, dz) || 1;
        return new THREE.Vector3(x - (dz / l) * s, 0, z + (dx / l) * s);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side, piece.loop), 160, 0.035, 5, piece.loop);
    });
  }, [piece, who]);
  useFrame(() => {
    const t = gameRefs.physTime;
    all.current?.children.forEach((g, i) => {
      const m = marcherAt(piece, i, t);
      g.position.set(m.x, piece.y ?? 0, m.z);
      g.rotation.set(0, m.yaw, 0);
      // (In at a door and out at a door.)
      if (who === "evacuees") g.scale.setScalar(Math.max(0.01, Math.min(1, m.u * 40, (1 - m.u) * 40)));
      const [it] = g.children;
      if (who === "conga") {
        // One, two, three, KICK.
        const beat = (t * 2.2 + i * 0.06) % 4;
        const k = Math.abs(Math.sin(t * 2.2 * Math.PI));
        it.position.y = k * 0.1;
        it.rotation.z = beat > 3 ? Math.sin((beat - 3) * Math.PI) * (i % 2 ? 0.34 : -0.34) : Math.sin(t * 2.2 * Math.PI) * 0.09;
      } else if (who === "evacuees") {
        it.position.y = Math.abs(Math.sin(t * 4 + i)) * 0.05;
        it.rotation.z = Math.sin(t * 4 + i) * 0.05;
      } else if (who === "sheets") {
        it.rotation.z = Math.sin(t * 1.7 + i * 1.3) * 0.045;
        it.scale.z = Math.max(0.02, spread(piece, m.u));
      }
      else it.position.y = Math.abs(Math.sin(t * 11 + i)) * 0.015;
    });
  });
  const one = (i: number): ReactNode => (who === "conga" ? <Dancer i={i} /> : who === "taxi" ? <Taxi /> : who === "evacuees" ? <Evacuee i={i} /> : who === "train" ? <Carriage i={i} /> : <Sheet i={i} half={piece.half ?? 1} />);
  return (
    <>
      <group ref={all}>
        {piece.at.map((_, i) => <group key={i}><group><Static>{one(i)}</Static></group></group>)}
      </group>
      {line?.map((g, i) => <mesh key={i} geometry={g} position={[0, piece.y ?? 0, 0]} material={toon(who === "train" ? "#8492a2" : "#e8e0d0")} />)}
    </>
  );
}

/** Guests opening up to see what the noise is. */
export function Peepers({ piece }: { piece: PeepersPiece }) {
  const doors = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = gameRefs.physTime;
    doors.current?.children.forEach((g, i) => {
      const { way, swing } = piece.doors[i];
      const k = peepAt(piece, i, t);
      const a = Math.atan2(way[1], way[0]) + k * swing;
      g.children[0].rotation.y = -a;
      // Out they lean.
      const [head] = g.children[1].children;
      head.position.x = -0.9 + k * 0.62;
      head.visible = k > 0.03;
    });
  });
  const L = piece.length;
  return (
    <group ref={doors}>
      {piece.doors.map((d, i) => {
        // (Into the room: away from where it opens.)
        const turn = Math.atan2(d.way[1], d.way[0]) + d.swing;
        const [ix, iz] = [-Math.cos(turn), -Math.sin(turn)];
        const mid = [d.hinge[0] + d.way[0] * L * 0.55, d.hinge[1] + d.way[1] * L * 0.55];
        return (
          <group key={i}>
            <group position={[d.hinge[0], 0, d.hinge[1]]}>
              <Static>
                <Bit at={[L / 2, 1.3, 0]} size={[L, 2.6, 0.14]} c={MAHOGANY} />
                {[0.75, 1.95].map((y) => <Bit key={y} at={[L / 2, y, 0]} size={[L - 0.5, y > 1 ? 0.9 : 0.85, 0.17]} c="#a4553a" />)}
                <Blob at={[L - 0.2, 1.25, 0.14]} r={0.09} c={BRASS} />
                <Blob at={[L - 0.2, 1.25, -0.14]} r={0.09} c={BRASS} />
              </Static>
            </group>
            <group position={[d.hinge[0], 0, d.hinge[1]]} rotation={[0, -Math.atan2(d.way[1], d.way[0]), 0]}>
              <Static>
                {[-0.12, L + 0.12].map((x) => <Bit key={x} at={[x, 1.4, 0]} size={[0.2, 2.8, 0.3]} c={CREAM} />)}
                <Bit at={[L / 2, 2.8, 0]} size={[L + 0.6, 0.24, 0.36]} c={CREAM} />
                <mesh position={[L / 2, 2.8, 0.19]} material={unlit(noticeTexture(`peep:${i}`, 96, 40, [{ text: ["6", "4", "8", "10"][i % 4], size: 34, colour: "#ffd98a" }], TEAL))}><planeGeometry args={[0.5, 0.21]} /></mesh>
              </Static>
            </group>
            <group position={[mid[0], 0, mid[1]]} rotation={[0, -Math.atan2(-iz, -ix), 0]}>
              <group visible={false} position={[-0.9, 0, 0]}>
                <group rotation={[0, Math.PI / 2, -0.12]} scale={1.3}>
                  <Static><Person coat={PYJAMAS[(i * 2 + 1) % PYJAMAS.length]} legs={CREAM} dress={i % 2 === 1} hat={i % 2 ? "bun" : undefined} hair={HAIR[i % HAIR.length]} face={i % 2 ? undefined : { style: "short", moustache: true }} /></Static>
                </group>
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
}

/** The lift's doors, and the arrow over them. */
export function LiftDoors({ piece }: { piece: LiftDoorsPiece }) {
  const pair = useRef<THREE.Group>(null);
  const arrow = useRef<THREE.Group>(null);
  const light = useMemo(() => lamp("#4a3a34"), []);
  const { gate: g, y } = piece;
  const [x1, x2] = "z" in g ? [g.x1, g.x2] : [g.z1, g.z2];
  const mid = (x1 + x2) / 2;
  const half = (x2 - x1) / 2;
  const ding = useCue("hotel-18", (n) => n > 0 && play("bell", 0.5, 1047));
  useFrame(() => {
    const t = gameRefs.physTime;
    const k = liftOpen(piece, t);
    const s = ((t % piece.period) + piece.period) % piece.period;
    pair.current?.children.forEach((g, i) => {
      g.position.x = (i ? 1 : -1) * half * (0.5 + k * 0.94);
      g.scale.x = 1 - k * 0.9;
    });
    // The arrow comes round to the top as they're about to open.
    if (arrow.current) arrow.current.rotation.z = s < piece.open ? 0 : Math.PI / 2 - ((s - piece.open) / (piece.period - piece.open)) * (Math.PI / 2);
    const soon = s > piece.period - 0.9;
    light.color.set(k > 0 ? "#8ef0a0" : soon ? "#ffd25a" : "#4a3a34");
    ding(soon ? 1 : 0);
  });
  return (
    <group position={"z" in g ? [mid, 0, g.z] : [g.x, 0, mid]} rotation={[0, "z" in g ? 0 : Math.PI / 2, 0]}>
      <group ref={pair}>
        {[0, 1].map((i) => (
          <group key={i} position={[0, y, 0]}>
            <Static>
              <Bit at={[0, 1.35, 0]} size={[half, 2.7, 0.14]} c={BRASS} />
              {[0.6, 1.35, 2.1].map((h) => <Bit key={h} at={[0, h, 0]} size={[half * 0.72, 0.5, 0.18]} c="#c99a3e" />)}
            </Static>
          </group>
        ))}
      </group>
      <group position={[0, y, 0]}>
        <Static>
          {[-1, 1].map((s) => <Bit key={s} at={[s * (half + 0.2), 1.6, 0]} size={[0.4, 3.2, 0.5]} c={MAHOGANY} />)}
          <Bit at={[0, 3.3, 0]} size={[half * 2 + 1.1, 1.1, 0.5]} c={MAHOGANY} />
          {[-1, 1].map((s) => <Tube key={s} at={[0, 3.02, s * 0.27]} r={0.62} h={0.06} rot={[Math.PI / 2, 0, 0]} c={CREAM} n={30} />)}
        </Static>
        <group ref={arrow} position={[0, 3.02, 0]}>{[-1, 1].map((s) => <Bit key={s} at={[0, 0.28, s * 0.33]} size={[0.07, 0.6, 0.03]} c="#b4342a" />)}</group>
        {[-1, 1].map((s) => <mesh key={s} position={[0, 3.62, s * 0.27]} material={light}><sphereGeometry args={[0.1, 12, 8]} /></mesh>)}
      </group>
    </group>
  );
}

/** A lazy Susan as big as a dance floor. */
export function Susan({ piece }: { piece: SusanPiece }) {
  const it = useRef<THREE.Group>(null);
  const R = piece.r;
  useFrame(() => {
    if (it.current) it.current.rotation.y = -piece.dir * piece.speed * gameRefs.physTime;
  });
  return (
    <group position={piece.at}>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#6a3a28")} receiveShadow><circleGeometry args={[R + 0.12, 48]} /></mesh>
      <group ref={it}>
        <Static>
          <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#c98f55")} receiveShadow><circleGeometry args={[R, 48]} /></mesh>
          {[0.98, 0.62].map((k) => <mesh key={k} position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#a86f3c")} receiveShadow><ringGeometry args={[R * k - 0.08, R * k, 48]} /></mesh>)}
          {/* Everybody's leftovers, painted on, so you can see it going round. */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            const at: [number, number] = [Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8];
            return (
              <group key={i} position={[at[0], 0, at[1]]}>
                <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#ffffff")} receiveShadow><circleGeometry args={[0.44, 24]} /></mesh>
                <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(["#8ecb5a", "#ffc23d", "#e2503e", "#c98fe0", "#ff9a3d", "#6fc3f0"][i])} receiveShadow><circleGeometry args={[0.28, 20]} /></mesh>
              </group>
            );
          })}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon(BRASS)} receiveShadow><circleGeometry args={[0.4, 24]} /></mesh>
        </Static>
      </group>
    </group>
  );
}

/** What the open rooms are full of. `l`: how long, for a rope. */
export function OpenProp({ item, l }: { item: HotelPropPiece["item"]; l: number }) {
  switch (item) {
    case "queuerope":
      return (
        <>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, (s * l) / 2]}>
              <Tube at={[0, 0.04, 0]} r={0.17} h={0.08} c={BRASS} n={18} />
              <Tube at={[0, 0.5, 0]} r={0.05} h={0.96} c={BRASS} n={10} />
              <Blob at={[0, 1.02, 0]} r={0.1} c={BRASS} />
            </group>
          ))}
          {Array.from({ length: 9 }, (_, i, k = i / 8 - 0.5) => <Bit key={i} at={[0, 0.6 + k * k * 1.2, k * (l - 0.1)]} size={[0.12, 0.12, l / 8]} rot={[-k * 2.4 / l, 0, 0]} c="#b4342a" />)}
          <Bit at={[0, 0.24, 0]} size={[0.1, 0.4, l - 0.1]} c={TEAL} />
          <Bit at={[0, 0.45, 0]} size={[0.15, 0.05, l - 0.1]} c={BRASS} />
        </>
      );
    case "queuer":
      return (
        <>
          <group scale={1.3}><Person coat="#c98f55" legs="#4a5260" hat="bowler" hatColour="#6b4a3a" face={{ style: "short", moustache: true }} belly={0.6} /></group>
          <Bit at={[0.42, 0.34, 0]} size={[0.26, 0.6, 0.8]} c="#2f7f86" />
          <Bit at={[0.42, 0.7, 0]} size={[0.08, 0.1, 0.24]} c={BRASS} />
        </>
      );
    case "weddingtable":
    case "salestable": {
      const wed = item === "weddingtable";
      return (
        <>
          <Tube at={[0, 0.52, 0]} r={1.12} r2={1.25} h={1.04} c={wed ? "#ffffff" : "#8fa9cf"} n={30} />
          <Tube at={[0, 1.06, 0]} r={1.14} h={0.05} c={wed ? "#ffd3df" : "#ffffff"} n={30} />
          {wed ? (
            <>
              <Tube at={[0, 1.36, 0]} r={0.1} r2={0.18} h={0.56} c={BRASS} n={14} />
              {[0, 1.26, 2.5, 3.8, 5].map((a, i) => <Blob key={a} at={[Math.cos(a) * 0.18, 1.72, Math.sin(a) * 0.18]} r={0.17} c={i % 2 ? "#ffffff" : "#ff8fb0"} />)}
            </>
          ) : (
            <>
              <Bit at={[0, 1.4, 0]} size={[0.9, 0.5, 0.06]} rot={[-0.2, 0.3, 0]} c="#ffffff" />
              <Bit at={[-0.2, 1.36, 0.06]} size={[0.12, 0.2, 0.05]} rot={[-0.2, 0.3, 0]} c="#2f6fd0" />
              <Bit at={[0.08, 1.42, 0]} size={[0.12, 0.34, 0.05]} rot={[-0.2, 0.3, 0]} c="#b4342a" />
            </>
          )}
          {[0.6, 1.9, 3.2, 4.4, 5.6].map((a) => (
            <group key={a} position={[Math.cos(a) * 0.76, 1.1, Math.sin(a) * 0.76]}>
              <Tube at={[0, 0, 0]} r={0.23} h={0.03} c="#eaf6f2" n={18} />
              <Tube at={[0.26, 0.12, 0.1]} r={0.06} r2={0.03} h={0.24} c="#d8f0f8" n={10} />
            </group>
          ))}
        </>
      );
    }
    case "fountain":
      return (
        <>
          <Tube at={[0, 0.16, 0]} r={2.8} h={0.32} c="#d8cfc0" n={44} />
          <Tube at={[0, 0.36, 0]} r={2.62} h={0.1} c="#8ecb5a" n={44} />
          {Array.from({ length: 14 }, (_, i, a = (i / 14) * Math.PI * 2) => <Blob key={i} at={[Math.cos(a) * 2.3, 0.5, Math.sin(a) * 2.3]} r={0.22} scale={[1, 0.8, 1]} c={["#ff8fb0", "#ffd25a", "#ffffff"][i % 3]} />)}
          <Tube at={[0, 0.7, 0]} r={1.7} r2={1.55} h={0.7} c="#f2ead9" n={36} />
          <Tube at={[0, 1.02, 0]} r={1.5} h={0.1} c="#7fd0ea" n={36} />
          <Tube at={[0, 1.6, 0]} r={0.2} r2={0.34} h={1.3} c="#f2ead9" n={16} />
          <Tube at={[0, 2.2, 0]} r={0.86} r2={0.3} h={0.3} c="#f2ead9" n={26} />
          <Tube at={[0, 2.34, 0]} r={0.76} h={0.06} c="#7fd0ea" n={26} />
          {/* The founder, having holed out. */}
          <group position={[0, 2.3, 0]} scale={0.95}><Person coat="#e2b355" legs="#c99a3e" skin="#e2b355" hair="#c99a3e" reach={1} /></group>
          {[0, 1.05, 2.1, 3.14, 4.2, 5.24].map((a) => <Tube key={a} at={[Math.cos(a) * 0.98, 1.6, Math.sin(a) * 0.98]} r={0.04} h={1.2} c="#c8f0fa" n={8} />)}
        </>
      );
    case "toybox":
      return (
        <>
          <Bit at={[0, 0.42, 0]} size={[1.5, 0.84, 1]} c="#e2503e" />
          <Bit at={[0, 0.86, 0]} size={[1.58, 0.08, 1.08]} c="#ffd25a" />
          <Bit at={[0, 1.3, -0.5]} size={[1.58, 0.9, 0.1]} rot={[-0.2, 0, 0]} c="#e2503e" />
          {[[-0.4, "#6fa8dc"], [0.05, "#8ecb5a"], [0.46, "#ff8fb0"]].map(([x, c]) => <Blob key={`${x}`} at={[x as number, 1.0, 0]} r={0.27} c={c as string} />)}
          {["#ffd25a", "#3f8fd0", "#58b36a"].map((c, i) => <Bit key={c} at={[-0.45 + i * 0.45, 0.42, 0.51]} size={[0.3, 0.3, 0.04]} rot={[0, 0, i * 0.4]} c={c} />)}
        </>
      );
    case "blocks":
      return (
        <>
          {([[-0.3, 0.27, -0.2, 0.2, "#e2503e"], [0.32, 0.27, -0.1, -0.3, "#3f8fd0"], [-0.02, 0.27, 0.42, 0.6, "#58b36a"], [0.02, 0.81, 0.02, 0.1, "#ffc23d"], [0.04, 1.35, 0.02, 0.8, "#c98fe0"]] as const).map(([x, y, z, a, c], i) => (
            <group key={c} position={[x, y, z]} rotation={[0, a, 0]}>
              <Bit at={[0, 0, 0]} size={[0.54, 0.54, 0.54]} c={c} />
              <mesh position={[0, 0, 0.275]} material={unlit(noticeTexture(`block:${i}`, 64, 64, [{ text: "PUTTS"[i], size: 48, colour: c }], "#fffaf0", "#fffaf0"))}><planeGeometry args={[0.4, 0.4]} /></mesh>
            </group>
          ))}
        </>
      );
    case "bigball":
      return (
        <>
          <Blob at={[0, 0.72, 0]} r={0.72} c="#ffffff" />
          {[0, 1.05, 2.1].map((a, i) => <mesh key={a} position={[0, 0.72, 0]} rotation={[0, a, 0]} scale={[0.34, 1.01, 1.01]} material={toon(["#e2503e", "#3f8fd0", "#ffc23d"][i])} castShadow><sphereGeometry args={[0.72, 24, 16]} /></mesh>)}
        </>
      );
    case "boulder":
      return (
        <>
          {[[0.86, 0.34, 0.5, "#6f7f8a"], [0.64, 0.9, 0.46, "#8495a0"], [0.44, 1.38, 0.42, "#98a8b2"]].map(([r, y, k, c], i) => <Blob key={i} at={[(i % 2) * 0.08, y as number, 0]} r={r as number} scale={[1, k as number, 0.94]} c={c as string} />)}
          <Blob at={[0.02, 1.66, 0]} r={0.12} scale={[1.6, 0.4, 0.8]} c="#8ecb5a" />
        </>
      );
    case "plunge":
      return (
        <>
          <Tube at={[0, 0.42, 0]} r={0.92} r2={0.86} h={0.84} c="#c98f55" n={26} />
          {[0.2, 0.66].map((y) => <Tube key={y} at={[0, y, 0]} r={0.95} r2={0.92} h={0.07} c={BRASS} n={26} />)}
          <Tube at={[0, 0.82, 0]} r={0.82} h={0.06} c="#8fdcf0" n={26} />
          {/* Up to the neck, and saying it's lovely once you're in. */}
          <Blob at={[0, 1.04, 0]} r={0.26} c="#f0b48c" />
          <Tube at={[0, 1.27, 0]} r={0.27} r2={0.29} h={0.2} c="#ffffff" n={16} />
          {[-0.09, 0.09].map((x) => <Blob key={x} at={[x, 1.08, 0.24]} r={0.035} c="#2a2d38" />)}
        </>
      );
    case "gnome":
      return (
        <>
          <Blob at={[0, 0.4, 0]} r={0.36} scale={[1, 1.1, 0.9]} c="#3f8fd0" />
          <Blob at={[0, 0.86, 0.02]} r={0.24} c="#f0b48c" />
          <Blob at={[0, 0.7, 0.16]} r={0.22} scale={[1, 1.1, 0.7]} c="#ffffff" />
          <Tube at={[0, 1.24, 0]} r={0.02} r2={0.27} h={0.6} c="#e2503e" n={18} />
          <Blob at={[0, 0.86, 0.27]} r={0.06} c="#f09a7a" />
          {[-0.17, 0.17].map((x) => <Blob key={x} at={[x, 0.08, 0.14]} r={0.14} scale={[0.9, 0.7, 1.5]} c="#2a2d38" />)}
        </>
      );
    case "washtub":
      return (
        <>
          <Tube at={[0, 0.4, 0]} r={0.78} r2={0.64} h={0.8} c="#a7b4c2" n={26} />
          <Tube at={[0, 0.8, 0]} r={0.82} h={0.07} c="#c3ced9" n={26} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <Blob key={i} at={[Math.cos(i * 0.9) * 0.44, 0.92 + (i % 3) * 0.08, Math.sin(i * 0.9) * 0.44]} r={0.26} c="#ffffff" />)}
          <Bit at={[0.1, 1.08, 0]} size={[0.6, 0.9, 0.08]} rot={[-0.3, 0.3, 0]} c="#c98f55" />
          {[0.94, 1.1, 1.26].map((y) => <Bit key={y} at={[0.1, y, 0.07 - (y - 1.08) * 0.3]} size={[0.5, 0.05, 0.06]} rot={[-0.3, 0.3, 0]} c="#d5dee8" />)}
        </>
      );
    case "deckchair":
      return (
        <>
          <Bit at={[0, 0.62, 0]} size={[0.94, 0.07, 1.5]} rot={[0.6, 0, 0]} c={toonMap(stripesTexture("#ffffff", CORAL))} />
          {[-0.48, 0.48].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <Bit at={[0, 0.6, 0]} size={[0.08, 0.1, 1.6]} rot={[0.6, 0, 0]} c="#c98f55" />
              <Bit at={[0, 0.45, 0]} size={[0.08, 0.1, 1.3]} rot={[-0.62, 0, 0]} c="#b98449" />
            </group>
          ))}
        </>
      );
    default:
      return null;
  }
}
