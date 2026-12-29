"use client";

// Hole 6's powder keg and Hole 8's wind fans. What they do to the ball lives
// in the ball rules (ballRules.ts / Ball.tsx), timed off the physics clock;
// this is the show.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { KegPiece, WindPiece } from "./holes/types";
import { GROUND_Y } from "./constants";
import { PALETTE, toon, toonMap } from "./materials";
import { KEG_GONE, gameRefs } from "./refs";
import { windAt } from "./ballRules";
import { signTexture, staveTexture, barrelHeadTexture } from "./textures";

const STAVES = 8;

/** Barrel profile: radius at height fraction f (bulging in the middle, like a real cask). */
const barrelR = (radius: number, f: number) => radius * (0.84 + 0.2 * Math.sin(Math.PI * f));

/**
 * A wooden cask: bulging staves, four iron hoops that hug the bulge, and a
 * recessed head with a bung. `powder` paints it red with a warning label.
 */
export function BarrelMesh({ radius, height, seed = 0, powder = false }: { radius: number; height: number; seed?: number; powder?: boolean }) {
  const { body, hoops } = useMemo(() => {
    const prof: THREE.Vector2[] = [];
    const n = 12;
    // Chime: the staves stand a little proud of the head.
    prof.push(new THREE.Vector2(barrelR(radius, 0) * 0.9, 0.02));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      prof.push(new THREE.Vector2(barrelR(radius, f), f * height));
    }
    prof.push(new THREE.Vector2(barrelR(radius, 1) * 0.9, height - 0.02));
    const body = new THREE.LatheGeometry(prof, 24);
    const hoops = [0.07, 0.24, 0.76, 0.93].map((f) => {
      const h = 0.045;
      const r0 = barrelR(radius, f - h / height / 2) + 0.008;
      const r1 = barrelR(radius, f + h / height / 2) + 0.008;
      return { y: f * height, g: new THREE.CylinderGeometry(r1, r0, h, 24, 1, true) };
    });
    return { body, hoops };
  }, [radius, height]);
  const staves = useMemo(() => {
    const m = new THREE.MeshToonMaterial({
      map: staveTexture(),
      color: powder ? "#d8483a" : "#ffffff",
      gradientMap: (toon("#fff") as THREE.MeshToonMaterial).gradientMap,
      side: THREE.DoubleSide,
    });
    return m;
  }, [powder]);
  const head = useMemo(
    () => toonMap(barrelHeadTexture(), powder ? "#e0a090" : "#ffffff"),
    [powder],
  );
  const iron = toon("#2f2f35");
  const label = useMemo(() => (powder ? toonMap(signTexture("TNT")) : null), [powder]);
  return (
    <group rotation={[0, seed % (Math.PI * 2), 0]}>
      <mesh geometry={body} material={staves} castShadow receiveShadow />
      {hoops.map((h) => (
        <mesh key={h.y} geometry={h.g} position={[0, h.y, 0]} material={iron} castShadow />
      ))}
      <mesh position={[0, height - 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} material={head}>
        <circleGeometry args={[barrelR(radius, 1) * 0.92, 20]} />
      </mesh>
      {label && (
        <mesh position={[0, height * 0.5, barrelR(radius, 0.5) + 0.012]} material={label}>
          <planeGeometry args={[radius * 1.1, radius * 0.55]} />
        </mesh>
      )}
    </group>
  );
}



/** A red powder keg with a lit fuse. Touch it and it goes up, then a fresh one appears. */
export function Keg({ piece }: { piece: KegPiece }) {
  const keg = useRef<THREE.Group>(null);
  const blast = useRef<THREE.Mesh>(null);
  const smoke = useRef<THREE.Group>(null);
  const staves = useRef<THREE.Group>(null);
  const spark = useRef<THREE.Mesh>(null);
  const h = 0.62;
  const blastMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb020", transparent: true, depthWrite: false }), []);
  const smokeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5a5048", transparent: true, depthWrite: false }), []);
  const sparkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffe066" }), []);
  // Where each flying stave heads.
  const flyDirs = useMemo(
    () =>
      Array.from({ length: STAVES }, (_, i) => {
        const a = (i / STAVES) * Math.PI * 2 + 0.3;
        return new THREE.Vector3(Math.cos(a) * 2.4, 3.2 + (i % 3) * 0.8, Math.sin(a) * 2.4);
      }),
    [],
  );
  useFrame(({ clock }) => {
    const since = gameRefs.physTime - gameRefs.kegBlown;
    const gone = since >= 0 && since < KEG_GONE;
    if (keg.current) {
      keg.current.visible = !gone;
      // A fresh keg drops back into place.
      const back = since - KEG_GONE;
      const pop = back >= 0 && back < 0.35 ? 1 - (1 - back / 0.35) ** 2 : 1;
      keg.current.scale.set(1, pop, 1);
    }
    if (spark.current) {
      spark.current.visible = !gone;
      spark.current.scale.setScalar(0.7 + Math.abs(Math.sin(clock.elapsedTime * 23)) * 0.6);
    }
    if (blast.current) {
      const on = since >= 0 && since < 0.45;
      blast.current.visible = on;
      if (on) {
        blast.current.scale.setScalar(0.4 + since * 5);
        blastMat.opacity = 0.9 * (1 - since / 0.45);
      }
    }
    if (smoke.current) {
      const on = since >= 0 && since < 2.2;
      smoke.current.visible = on;
      if (on) {
        smoke.current.children.forEach((c, i) => {
          const k = since / 2.2;
          c.position.set(Math.cos(i * 2.1) * (0.2 + k * 0.6), 0.3 + k * (1.4 + i * 0.25), Math.sin(i * 2.1) * (0.2 + k * 0.6));
          c.scale.setScalar(0.4 + k * 1.3);
        });
        smokeMat.opacity = 0.6 * (1 - since / 2.2);
      }
    }
    if (staves.current) {
      const on = since >= 0 && since < 1.4;
      staves.current.visible = on;
      if (on)
        staves.current.children.forEach((c, i) => {
          const d = flyDirs[i];
          c.position.set(d.x * since, 0.3 + d.y * since - 11 * since * since, d.z * since);
          c.rotation.set(since * (5 + i), since * 3, since * (4 - i));
        });
    }
  });
  const wood = toon("#8a3328");
  return (
    <group position={piece.at}>
      <group ref={keg}>
        <BarrelMesh radius={piece.radius} height={h} seed={1.3} powder />
        {/* fuse */}
        <mesh position={[0.06, h + 0.07, 0.02]} rotation={[0.2, 0, -0.5]} material={toon("#2b2118")}>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 5]} />
        </mesh>
      </group>
      <mesh ref={spark} position={[0.1, h + 0.14, 0.04]} material={sparkMat}>
        <icosahedronGeometry args={[0.035, 0]} />
      </mesh>
      <mesh ref={blast} position={[0, 0.35, 0]} material={blastMat} visible={false}>
        <icosahedronGeometry args={[0.6, 1]} />
      </mesh>
      <group ref={smoke} visible={false}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} material={smokeMat}>
            <icosahedronGeometry args={[0.35, 1]} />
          </mesh>
        ))}
      </group>
      <group ref={staves} visible={false}>
        {flyDirs.map((_, i) => (
          <mesh key={i} material={wood}>
            <boxGeometry args={[0.06, 0.32, 0.03]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A big wooden fan on a trestle, blowing along +z (local). */
function Fan({ spin }: { spin: React.Ref<THREE.Group> }) {
  const wood = toon(PALETTE.wood);
  const dark = toon(PALETTE.woodDark);
  const iron = toon("#3b3b42");
  return (
    <group>
      {/* trestle legs */}
      {[-0.35, 0.35].map((x) => (
        <mesh key={x} position={[x, 0.55, -0.2]} rotation={[0, 0, x > 0 ? -0.18 : 0.18]} material={dark} castShadow>
          <boxGeometry args={[0.1, 1.15, 0.1]} />
        </mesh>
      ))}
      {/* the motor housing: a riveted drum, belt and flywheel */}
      <mesh position={[0, 1.1, -0.35]} rotation={[Math.PI / 2, 0, 0]} material={iron} castShadow>
        <cylinderGeometry args={[0.2, 0.22, 0.45, 12]} />
      </mesh>
      <mesh position={[0.26, 1.1, -0.45]} rotation={[0, 0, Math.PI / 2]} material={toon("#6b6b73")}>
        <cylinderGeometry args={[0.16, 0.16, 0.06, 14]} />
      </mesh>
      {/* the guard ring */}
      <mesh position={[0, 1.1, -0.06]} material={iron}>
        <torusGeometry args={[0.72, 0.03, 6, 28]} />
      </mesh>
      {/* blades */}
      <group ref={spin} position={[0, 1.1, -0.05]}>
        <mesh material={iron}>
          <sphereGeometry args={[0.1, 8, 6]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
            <mesh position={[0, 0.36, 0]} rotation={[0, 0.45, 0]} material={wood} castShadow>
              <boxGeometry args={[0.24, 0.62, 0.03]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const STREAKS = 7;

/** The fans at each end of a gusty lane, and dust streaks showing the wind. */
export function WindFans({ piece }: { piece: WindPiece }) {
  const spinA = useRef<THREE.Group>(null);
  const spinB = useRef<THREE.Group>(null);
  const streaks = useRef<THREE.Group>(null);
  const dir = useMemo(() => {
    const d = new THREE.Vector3(piece.to[0] - piece.from[0], 0, piece.to[2] - piece.from[2]);
    const len = d.length();
    return { u: d.normalize(), len, yaw: Math.atan2(d.x, d.z) };
  }, [piece.from, piece.to]);
  const streakMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#f3e3c3", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    [],
  );
  const angle = useRef([0, 0]);
  const flow = useRef(0);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const w = windAt(piece, gameRefs.physTime);
    // The fan behind the wind runs flat out; the other idles down.
    const a = angle.current;
    // (A lone on/off fan winds right down between gusts, so you can see when it's off.)
    a[0] += dt * (piece.pulse ? 0.3 + w.gust * 25 : w.sign > 0 ? 3 + w.gust * 22 : 0.6);
    a[1] += dt * (w.sign < 0 ? 3 + w.gust * 22 : 0.6);
    if (spinA.current) spinA.current.rotation.z = a[0];
    if (spinB.current) spinB.current.rotation.z = a[1];
    flow.current += dt * w.sign * (1 + w.gust * 7);
    streakMat.opacity = 0.55 * w.gust;
    const span = dir.len + 2 * (piece.overhang ?? 1.3);
    if (streaks.current)
      streaks.current.children.forEach((c, i) => {
        const k = ((((flow.current / span + i / STREAKS) % 1) + 1) % 1) * span - (piece.overhang ?? 1.3);
        const side = ((i * 0.37) % 1 - 0.5) * piece.width * 0.8;
        c.position.set(k, 0.12 + (i % 3) * 0.12, side);
      });
  });
  return (
    <>
      {piece.look !== "rotor" && piece.fans.map((f, i) => (
        // Each fan faces down the lane, towards the other end.
        <group key={i} position={[f[0], GROUND_Y, f[2]]} rotation={[0, dir.yaw + (i === 0 ? 0 : Math.PI), 0]}>
          {/* Up on a stone plinth, level with its lane. */}
          {f[1] - GROUND_Y > 0.05 && (
            <mesh position={[0, (f[1] - GROUND_Y) / 2, -0.2]} material={toon("#9a8a78")} castShadow receiveShadow>
              <boxGeometry args={[1.0, f[1] - GROUND_Y, 0.8]} />
            </mesh>
          )}
          <group position={[0, Math.max(0, f[1] - GROUND_Y), 0]} scale={1.3}>
            <Fan spin={i === 0 ? spinA : spinB} />
          </group>
        </group>
      ))}
      <group position={[piece.from[0], Math.max(piece.from[1], piece.to[1]), piece.from[2]]} rotation={[0, dir.yaw - Math.PI / 2, 0]}>
        <group ref={streaks}>
          {Array.from({ length: STREAKS }, (_, i) => (
            <mesh key={i} material={streakMat} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.9, 0.035]} />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}
