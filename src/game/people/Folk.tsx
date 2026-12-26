"use client";

// What everybody in the game is made of (all but the golfers): one cartoon head
// (with its hair, hats and whiskers), torso, hand and shoe. Each of them only
// has to say how they stand and what their arms are doing. (Somebody ordinary,
// standing up? Person.tsx does the lot.)
//
// None of these parts moves inside itself, so each is melted down to one mesh
// (Static.tsx).
import { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import { toon } from "../materials";
import { asStatic } from "../Static";

type V3 = [number, number, number];

const INK = "#24160f";

/** `a` with some of `b` stirred in. */
export const mix = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** Set round anybody only seen from across the room: built from far fewer triangles. */
export const FarOff = createContext(false);

const BALL = new THREE.SphereGeometry(1, 18, 12);
/** For lumps up to about half a head across. */
const LUMP = new THREE.SphereGeometry(1, 12, 8);
const BEAD = new THREE.SphereGeometry(1, 8, 6);
const FAR_BALL = new THREE.SphereGeometry(1, 11, 7);
const FAR_BEAD = new THREE.SphereGeometry(1, 6, 4);
/** The top half of a ball: flat underneath. */
const DOME = new THREE.SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
/** A head of hair: tipped back, its edge runs over the brow, past the ears and down to the nape. */
const SCALP = new THREE.SphereGeometry(1.07, 18, 7, 0, Math.PI * 2, 0, Math.PI * 0.51);
/** What's left on a bald man: a band round the back, ear to ear. */
const FRINGE = new THREE.SphereGeometry(1.06, 14, 4, Math.PI * 0.97, Math.PI * 1.06, Math.PI * 0.36, Math.PI * 0.3);
const FAR = new Map<THREE.BufferGeometry, THREE.BufferGeometry>([
  [DOME, new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)],
  [SCALP, new THREE.SphereGeometry(1.07, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.51)],
  [FRINGE, new THREE.SphereGeometry(1.06, 10, 3, Math.PI * 0.97, Math.PI * 1.06, Math.PI * 0.36, Math.PI * 0.3)],
]);
const LID = new THREE.SphereGeometry(1, 10, 3, 0, Math.PI * 2, 0, Math.PI * 0.33);

export function Lump({ at, s, c, turn, g }: { at: V3; s: V3 | number; c: string; turn?: V3; g?: THREE.BufferGeometry }) {
  const far = useContext(FarOff);
  const size = Math.max(...[s].flat());
  // (The little ones are eyes, toes and beaks: nobody will count their corners.)
  const ball = far ? (size > 0.55 && g !== BEAD ? FAR_BALL : FAR_BEAD) : size > 0.55 ? BALL : size >= 0.19 ? LUMP : size > 0.045 ? FAR_BALL : FAR_BEAD;
  return <mesh geometry={g && !(far && g === BEAD) ? ((far && FAR.get(g)) || g) : ball} position={at} scale={s} rotation={turn} material={toon(c)} castShadow />;
}

export type HairStyle = "short" | "parted" | "quiff" | "curly" | "bald" | "bob" | "bun";

/** Somebody's face. All of it is optional but the skin and hair. */
export interface Face {
  skin: string;
  hair: string;
  style?: HairStyle;
  beard?: boolean;
  moustache?: boolean;
  glasses?: boolean;
  /** A flat cap, in this colour. */
  cap?: string;
  /** Some other hat, in `hatColour`. */
  hat?: "top" | "bowler" | "pillbox" | "stetson" | "helmet";
  hatColour?: string;
  /** A chef's hat. */
  toque?: boolean;
  mood?: "smile" | "grin" | "asleep";
}

/**
 * A head about one unit in radius, its middle at the origin, looking along +z.
 * Big close-set eyes under heavy lids, a good nose, brows and a mouth: a
 * cartoon's face, rather than a doll's.
 */
function HeadView({ skin, hair, style = "short", beard, moustache, glasses, cap, hat, hatColour = "#1b1826", toque, mood = "smile" }: Face) {
  const ruddy = mix(skin, "#d0452e", 0.24);
  const lid = mix(skin, "#8a3a20", 0.12);
  const far = useContext(FarOff);
  const covered = !!cap || !!toque || (!!hat && hat !== "pillbox");
  const asleep = mood === "asleep";
  return (
    <group>
      <Lump at={[0, 0.02, 0]} s={[0.93, 1.03, 0.95]} c={skin} />
      {/* Jaw and chin. */}
      <Lump at={[0, -0.46, 0.16]} s={[0.7, 0.6, 0.66]} c={skin} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Lump at={[k * 0.94, -0.02, -0.04]} s={[0.13, 0.25, 0.19]} turn={[0, k * -0.35, 0]} c={skin} />
          {!far && <Lump g={BEAD} at={[k * 1.02, -0.02, 0.02]} s={[0.07, 0.15, 0.1]} c={ruddy} />}
          {asleep ? (
            <mesh position={[k * 0.31, 0.12, 0.86]} rotation={[0, k * 0.3, Math.PI]} material={toon(INK)}>
              <torusGeometry args={[0.14, 0.03, 6, 12, Math.PI]} />
            </mesh>
          ) : (
            <>
              <Lump at={[k * 0.27, 0.13, 0.8]} s={[0.2, 0.235, 0.17]} c="#fffaf0" />
              <Lump g={BEAD} at={[k * 0.245, 0.12, 0.935]} s={[0.092, 0.11, 0.055]} c={INK} />
              {!far && <Lump g={BEAD} at={[k * 0.245 + 0.035, 0.165, 0.978]} s={0.028} c="#ffffff" />}
              <Lump g={LID} at={[k * 0.27, 0.13, 0.8]} s={[0.222, 0.258, 0.2]} turn={[0.2, 0, k * 0.1]} c={lid} />
            </>
          )}
          {/* Brow. */}
          <mesh position={[k * 0.31, 0.5, 0.83]} rotation={[-0.3, k * 0.32, Math.PI / 2 - k * 0.04]} material={toon(mix(hair, INK, 0.25))} castShadow>
            <capsuleGeometry args={[0.055, 0.26, far ? 1 : 2, far ? 5 : 7]} />
          </mesh>
          {moustache && <Lump at={[k * 0.17, -0.29, 0.93]} s={[0.24, 0.1, 0.12]} turn={[0, k * 0.35, k * -0.3]} c={hair} />}
          {glasses && (
            <>
              <mesh position={[k * 0.29, 0.12, 1.0]} rotation={[0, k * 0.18, 0]} material={toon("#3a2a20")}>
                <torusGeometry args={[0.25, 0.028, 5, 18]} />
              </mesh>
              <mesh position={[k * 0.75, 0.14, 0.5]} rotation={[Math.PI / 2, 0, k * 0.42]} material={toon("#3a2a20")}>
                <cylinderGeometry args={[0.024, 0.024, 0.98, 6]} />
              </mesh>
            </>
          )}
        </group>
      ))}
      <Lump at={[0, -0.1, 0.99]} s={[0.17, 0.155, 0.2]} c={ruddy} />
      {beard && <Lump at={[0, -0.52, 0.14]} s={[0.79, 0.62, 0.74]} c={hair} />}
      {mood === "smile" && (
        <mesh position={[0, beard ? -0.4 : -0.34, beard ? 0.9 : 0.855]} rotation={[0.12, 0, Math.PI + 0.35]} material={toon(beard ? mix(skin, "#8a2a20", 0.5) : "#7a2f22")}>
          <torusGeometry args={[0.24, 0.032, 5, 12, Math.PI - 0.7]} />
        </mesh>
      )}
      {mood === "grin" && (
        // An open cheer: a dark mouth with the top teeth showing.
        <>
          <Lump at={[0, -0.46, 0.74]} s={[0.29, 0.2, 0.14]} c="#6e1f1a" />
          <Lump at={[0, -0.375, 0.79]} s={[0.21, 0.065, 0.1]} c="#fffaf0" />
        </>
      )}
      {asleep && <Lump g={BEAD} at={[0, -0.5, 0.78]} s={[0.15, 0.13, 0.08]} c="#5a1c1a" />}

      {/* Hair. Under a hat, only what shows below it. */}
      {(covered || style === "bald") && (
        <mesh geometry={far ? FAR.get(FRINGE) : FRINGE} scale={[0.95, 1.02, 0.97]} rotation={[-0.1, 0, 0]} material={toon(hair)} castShadow />
      )}
      {!covered && style !== "bald" && <mesh geometry={far ? FAR.get(SCALP) : SCALP} position={[0, 0.02, -0.02]} scale={[0.95, 1.05, 0.97]} rotation={[-0.62, 0, 0]} material={toon(hair)} castShadow />}
      {!covered && (style === "short" || style === "parted" || style === "quiff") && [-1, 1].map((k) => <Lump key={k} at={[k * 0.88, 0.08, 0.2]} s={[0.1, 0.27, 0.14]} c={hair} />)}
      {!covered && style === "short" && [-0.42, -0.14, 0.14, 0.42].map((x, i) => <Lump key={x} at={[x, 0.8 - x * x * 0.5, 0.56]} s={[0.24, 0.2, 0.27]} turn={[0.5, x, i % 2 ? 0.3 : -0.2]} c={hair} />)}
      {!covered && style === "parted" && (
        <>
          <Lump at={[0.24, 0.84, 0.4]} s={[0.66, 0.24, 0.48]} turn={[0.4, 0.2, -0.3]} c={hair} />
          <Lump at={[-0.52, 0.78, 0.32]} s={[0.32, 0.2, 0.42]} turn={[0.3, -0.2, 0.6]} c={hair} />
        </>
      )}
      {!covered && style === "quiff" && (
        <>
          <Lump at={[0, 0.84, 0.36]} s={[0.76, 0.34, 0.6]} turn={[-0.1, 0, 0.06]} c={hair} />
          <Lump at={[0.1, 0.92, 0.66]} s={[0.56, 0.25, 0.32]} turn={[-0.4, 0.1, -0.12]} c={hair} />
        </>
      )}
      {!covered &&
        style === "curly" &&
        // Rings of curls from the crown down, left off the face.
        [0, 1, 2, 3].flatMap((ring) => {
          const down = [0, 0.6, 1.1, 1.62][ring];
          const n = [1, 6, 10, 12][ring];
          return Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 + ring * 0.3;
            const z = Math.cos(a) * Math.sin(down);
            if (ring === 3 && z > 0.35) return null;
            return <Lump key={`${ring}${i}`} g={BEAD} at={[Math.sin(a) * Math.sin(down) * 0.98, 0.08 + Math.cos(down) * 1.03, z * 0.98 - 0.06]} s={0.3} c={hair} />;
          });
        })}
      {!covered && (style === "bob" || style === "bun") && (
        <>
          {/* Swept across the brow from a side parting. */}
          <Lump at={[0.36, 0.7, 0.52]} s={[0.5, 0.24, 0.36]} turn={[0.5, 0.45, -0.55]} c={hair} />
          <Lump at={[-0.46, 0.72, 0.46]} s={[0.38, 0.2, 0.36]} turn={[0.5, -0.45, 0.6]} c={hair} />
        </>
      )}
      {style === "bob" && (
        <>
          {[-1, 1].map((k) => <Lump key={k} at={[k * 0.88, -0.2, -0.02]} s={[0.24, 0.66, 0.42]} turn={[0, 0, k * 0.08]} c={hair} />)}
          <Lump at={[0, -0.28, -0.52]} s={[0.92, 0.62, 0.5]} c={hair} />
        </>
      )}
      {!covered && style === "bun" && (
        <>
          <Lump at={[0, 1.2, -0.38]} s={[0.4, 0.36, 0.4]} c={hair} />
          {[-1, 1].map((k) => <Lump key={k} g={BEAD} at={[k * 1.0, -0.36, 0.06]} s={0.07} c="#e8c04a" />)}
        </>
      )}
      {cap && (
        <>
          <Lump at={[0, 0.62, -0.06]} s={[1.08, 0.54, 1.12]} turn={[0.14, 0, 0]} c={cap} />
          <Lump g={DOME} at={[0, 0.5, 0.74]} s={[0.76, 0.12, 0.62]} turn={[0.24, 0, 0]} c={mix(cap, INK, 0.3)} />
          <Lump g={BEAD} at={[0, 1.15, 0.02]} s={[0.1, 0.05, 0.1]} c={mix(cap, INK, 0.3)} />
        </>
      )}
      {hat && <Hat kind={hat} c={hatColour} />}
      {toque && (
        <>
          <mesh position={[0, 0.92, 0]} material={toon("#f7f7f4")} castShadow>
            <cylinderGeometry args={[1.0, 0.92, 0.85, 18]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => <Lump key={i} at={[Math.cos(i * 1.256) * 0.52, 1.62, Math.sin(i * 1.256) * 0.52]} s={[0.7, 0.6, 0.7]} c="#f7f7f4" />)}
        </>
      )}
    </group>
  );
}
export const Head = asStatic(HeadView, true);

function Hat({ kind, c }: { kind: NonNullable<Face["hat"]>; c: string }) {
  const far = useContext(FarOff);
  const m = toon(c);
  const band = toon(kind === "top" ? "#8e1a32" : mix(c, INK, 0.55));
  const disc = (y: number, r1: number, r2: number, h: number, mat = m) => (
    <mesh position={[0, y, 0]} material={mat} castShadow>
      <cylinderGeometry args={[r1, r2, h, far ? 12 : 18]} />
    </mesh>
  );
  if (kind === "pillbox")
    return (
      <group position={[0, 0.05, -0.05]} rotation={[-0.05, 0, 0.12]}>
        {disc(1.06, 0.66, 0.68, 0.5)}
        {disc(0.86, 0.7, 0.7, 0.13, toon("#f2c34e"))}
        <Lump at={[0, 1.33, 0]} s={[0.1, 0.06, 0.1]} c="#f2c34e" />
      </group>
    );
  if (kind === "helmet")
    // A miner's, with a lamp on the front.
    return (
      <group rotation={[-0.08, 0, 0]}>
        <Lump g={DOME} at={[0, 0.5, 0]} s={[1.1, 0.88, 1.12]} c={c} />
        {disc(0.52, 1.36, 1.4, 0.09)}
        <Lump at={[0, 1.02, 0]} s={[0.14, 0.42, 1.0]} c={mix(c, "#ffffff", 0.25)} />
        <mesh position={[0, 0.86, 1.0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#8a8f98")} castShadow>
          <cylinderGeometry args={[0.27, 0.2, 0.26, 16]} />
        </mesh>
        <Lump at={[0, 0.86, 1.12]} s={[0.21, 0.21, 0.08]} c="#fff6c4" />
      </group>
    );
  if (kind === "bowler")
    return (
      <group rotation={[-0.06, 0, 0]}>
        <Lump g={DOME} at={[0, 0.62, 0]} s={[0.93, 0.88, 0.97]} c={c} />
        {disc(0.72, 0.96, 0.96, 0.18, band)}
        <mesh position={[0, 0.64, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.1, 0.6]} material={m} castShadow>
          <torusGeometry args={[1.12, 0.13, 8, 26]} />
        </mesh>
      </group>
    );
  if (kind === "stetson")
    // Brim rolled up at the sides, crown pinched along the top.
    return (
      <group rotation={[-0.08, 0, 0]}>
        <mesh geometry={brim()} position={[0, 0.58, 0]} material={m} castShadow />
        {disc(0.95, 0.72, 0.95, 0.78)}
        {disc(0.68, 0.96, 0.99, 0.17, band)}
        {[-1, 1].map((k) => <Lump key={k} at={[k * 0.34, 1.3, 0.02]} s={[0.36, 0.24, 0.7]} turn={[0.06, 0, k * -0.12]} c={c} />)}
      </group>
    );
  return (
    <group rotation={[-0.06, 0, 0]}>
      {disc(0.62, 1.34, 1.34, 0.09)}
      {disc(1.42, 0.98, 0.86, 1.5)}
      {disc(0.8, 0.9, 0.9, 0.28, band)}
    </group>
  );
}

let rolled: THREE.BufferGeometry | null = null;
/** A cowboy hat's brim: a flat ring with its sides curled up, seen from above and below. */
function brim() {
  if (rolled) return rolled;
  const g = new THREE.CylinderGeometry(1.75, 1.75, 0.08, 20, 1);
  const p = g.attributes.position;
  // (Its caps are fans from the middle: only the rim needs to move.)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, p.getY(i) + (Math.abs(x) / 1.75) ** 3 * 0.55 - (Math.abs(p.getZ(i)) / 1.75) ** 2 * 0.12);
  }
  g.computeVertexNormals();
  return (rolled = g);
}

// ---------------------------------------------------------------- torso

export interface Clothes {
  shirt: string;
  /** Worn open over a shirt in this colour. */
  over?: string;
  tie?: string;
  apron?: string;
  /** 0 trim, 1 a proper beer belly. */
  belly?: number;
  /** In at the waist. */
  waist?: boolean;
}

/** How far out the torso is at height y (0 the hips, 1 the neck), as a share of its half width. */
function outline(belly: number, waist: boolean) {
  const at: [number, number][] = [
    [0, 0.84],
    [0.12, 0.88 + belly * 0.12],
    [0.32, (waist ? 0.74 : 0.88) + belly * 0.2],
    [0.52, (waist ? 0.84 : 0.92) + belly * 0.1],
    [0.72, 0.97],
    [0.83, 0.9],
    [0.91, 0.66],
    [0.97, 0.4],
    [1, 0.3],
  ];
  return new THREE.SplineCurve(at.map(([y, r]) => new THREE.Vector2(r, y)));
}

/** Part of the torso's own skin, stood off it by `off`: from height y1 to y2, `wide` radians across the front (all round if left out). */
function wrap(belly: number, waist: boolean, off = 0, y1 = 0, y2 = 1, wide?: (y: number) => number, far = false) {
  const pts = outline(belly, waist).getPoints(far ? 10 : 16).filter((p) => p.y >= y1 - 0.001 && p.y <= y2 + 0.001);
  const line = pts.map((p) => new THREE.Vector2(p.x + off, p.y));
  if (!wide) return new THREE.LatheGeometry(line, far ? 12 : 20);
  const g = new THREE.LatheGeometry(line, far ? 5 : 8, -1, 2);
  // Pull each row in to its own width.
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    const a = Math.atan2(p.getX(i), p.getZ(i)) * wide(p.getY(i));
    p.setX(i, Math.sin(a) * r);
    p.setZ(i, Math.cos(a) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Where the torso is this deep, front to back, for its width. */
const DEEP = 0.74;

/**
 * Hips to neck, standing on the origin and facing +z: `w` is half its width at
 * the shoulders, `h` its height. The arms go on at about 0.83 h up.
 */
function TorsoView({ w, h, shirt, over, tie, apron, belly = 0, waist = false }: { w: number; h: number } & Clothes) {
  const far = useContext(FarOff);
  const geo = useMemo(
    () => ({
      body: wrap(belly, waist, 0, 0, 1, undefined, far),
      open: over ? wrap(belly, waist, 0.015, 0.36, 0.97, (y) => 0.04 + Math.max(0, y - 0.36) * 0.75, far) : null,
      apron: apron ? wrap(belly, waist, 0.05, 0, 0.74, (y) => (y < 0.4 ? 1.15 : 0.62)) : null,
    }),
    [over, apron, belly, waist, far],
  );
  const line = useMemo(() => outline(belly, waist), [belly, waist]);
  /** On the front, down the middle, at height y. */
  const front = (y: number, off = 0): V3 => {
    let best = line.getPoint(0);
    for (let i = 1; i <= 60; i++) {
      const p = line.getPoint(i / 60);
      if (Math.abs(p.y - y) < Math.abs(best.y - y)) best = p;
    }
    return [0, y * h, (best.x + off) * w * DEEP];
  };
  const collar = over ?? mix(shirt, "#ffffff", 0.35);
  const s: V3 = [w, h, w * DEEP];
  return (
    <group>
      <mesh geometry={geo.body} scale={s} material={toon(shirt)} castShadow />
      {geo.open && <mesh geometry={geo.open} scale={s} material={toon(over!)} castShadow />}
      {geo.apron && <mesh geometry={geo.apron} scale={s} material={toon(apron!)} castShadow />}
      {/* Collar, open at the throat. */}
      {[-1, 1].map((k) => (
        <Lump key={k} at={[k * w * 0.2, h * 0.955, w * DEEP * 0.3]} s={[w * 0.2, h * 0.032, w * 0.15]} turn={[0.75, k * 0.4, k * -0.5]} c={collar} />
      ))}
      <mesh position={[0, h * 0.965, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.85, 1]} material={toon(collar)} castShadow>
        <torusGeometry args={[w * 0.35, w * 0.075, far ? 4 : 6, far ? 9 : 16]} />
      </mesh>
      {tie && (
        <>
          <Lump g={BEAD} at={front(0.89, 0.06)} s={[w * 0.09, h * 0.03, w * 0.08]} c={tie} />
          <Lump at={front(0.7, 0.02)} s={[w * 0.11, h * 0.17, w * 0.06]} turn={[-0.12, 0, 0]} c={tie} />
        </>
      )}
      {!over && !apron && !tie && [0.36, 0.52, 0.68].map((y) => <Lump key={y} g={BEAD} at={front(y, 0.01)} s={w * 0.045} c={mix(shirt, INK, 0.45)} />)}
      {apron && (
        // Tied behind, and up round the neck.
        <>
          {[-1, 1].map((k) => <Lump key={k} g={BEAD} at={[k * w * 0.16, h * 0.4, -w * DEEP * (waist ? 0.86 : 0.96)]} s={[w * 0.17, h * 0.035, w * 0.06]} turn={[0, 0, k * 0.4]} c={apron} />)}
        </>
      )}
    </group>
  );
}
export const Torso = asStatic(TorsoView, true);

// ---------------------------------------------------------------- hands and feet

/** A loose fist about one unit across, at the end of an arm coming up from -y. `side`: 1 or -1, which way the thumb is. */
function HandView({ skin, side = 1 }: { skin: string; side?: number }) {
  const far = useContext(FarOff);
  const knuckle = mix(skin, "#b0503a", 0.1);
  return (
    <group>
      <Lump at={[0, 0, 0]} s={[0.92, 1, 0.72]} c={skin} />
      {!far && [-0.6, -0.2, 0.2, 0.6].map((x) => <Lump key={x} g={BEAD} at={[x, 0.62 - x * x * 0.3, 0.3]} s={[0.25, 0.5, 0.36]} turn={[0.5, 0, 0]} c={knuckle} />)}
      <Lump g={BEAD} at={[side * 0.78, 0.12, 0.42]} s={[0.26, 0.56, 0.28]} turn={[0.5, 0, side * -0.35]} c={skin} />
    </group>
  );
}
export const Hand = asStatic(HandView, true);

/** A shoe, flat on the ground at the origin, toe along +z: `l` long. */
function ShoeView({ l, c = "#2a1a12" }: { l: number; c?: string }) {
  const far = useContext(FarOff);
  return (
    <group>
      <mesh position={[0, l * 0.03, l * 0.1]} scale={[0.4, 1, 1]} material={toon(mix(c, "#c8a070", 0.35))} castShadow receiveShadow>
        <cylinderGeometry args={[l * 0.52, l * 0.52, l * 0.06, far ? 8 : 14]} />
      </mesh>
      <Lump g={DOME} at={[0, l * 0.05, l * 0.26]} s={[l * 0.2, l * 0.2, l * 0.33]} c={c} />
      <Lump g={DOME} at={[0, l * 0.05, -l * 0.08]} s={[l * 0.185, l * 0.34, l * 0.3]} c={c} />
    </group>
  );
}
export const Shoe = asStatic(ShoeView, true);
