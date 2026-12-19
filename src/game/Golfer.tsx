"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { toon, toonMap } from "./materials";
import { knitTexture, twillTexture } from "./textures";
import { BALL_RADIUS } from "./constants";

/**
 * MEMGolf's cartoon golfer, built from simple shapes so it can be recoloured
 * per player. Lanky, big head, big trainers — in the spirit of the original's
 * characters, but our own design.
 *
 * Local space (before scaling): feet at y=0, golfer faces +z (towards the
 * ball), and the target is on the golfer's left (+x). Height ≈ 1.85.
 */

export type { GolferLook } from "./players";
import type { GolferLook } from "./players";
import { DEFAULT_PLAYERS } from "./players";

export const DEFAULT_LOOK: GolferLook = DEFAULT_PLAYERS[0].look;

const SCALE = 1.65;

function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
/** How far in front of the golfer's feet the ball sits (local units). */
const BALL_Z = 0.62;
const BEND = 0.4; // forward lean at the hips
const PIVOT = new THREE.Vector3(0, 0.95 + 0.48 * Math.cos(BEND), -0.02 + 0.48 * Math.sin(BEND));

/** A cylinder stretched between two points. */
function Limb({ a, b, r, mat, r2 }: { a: THREE.Vector3Tuple; b: THREE.Vector3Tuple; r: number; r2?: number; mat: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: va.add(vb).multiplyScalar(0.5), quat, len };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} material={mat} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 16]} />
    </mesh>
  );
}

function Hair({ style, mat }: { style: GolferLook["hairStyle"]; mat: THREE.Material }) {
  return (
    <group>
      {/* Cap of hair over the top/back of the head */}
      <mesh position={[0, 0.2, -0.012]} scale={[1.06, 1.22, 1.1]} material={mat} castShadow>
        <sphereGeometry args={[0.165, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>
      <mesh position={[0, 0.16, -0.05]} scale={[1.05, 1.1, 0.95]} material={mat}>
        <sphereGeometry args={[0.165, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.4]} />
      </mesh>
      {style === "quiff" && (
        <>
          <mesh position={[0.02, 0.41, 0.09]} rotation={[0.9, 0, -0.15]} material={mat} castShadow>
            <coneGeometry args={[0.09, 0.26, 7]} />
          </mesh>
          <mesh position={[-0.06, 0.39, 0.05]} rotation={[0.6, 0, 0.35]} material={mat}>
            <coneGeometry args={[0.07, 0.2, 7]} />
          </mesh>
        </>
      )}
      {style === "spiky" &&
        [-0.09, -0.03, 0.03, 0.09].map((x, i) => (
          <mesh key={i} position={[x, 0.41, 0.02 - i * 0.01]} rotation={[0.25, 0, -x * 3]} material={mat} castShadow>
            <coneGeometry args={[0.05, 0.2, 6]} />
          </mesh>
        ))}
      {style === "bun" && (
        <mesh position={[0, 0.39, -0.1]} material={mat} castShadow>
          <sphereGeometry args={[0.08, 12, 10]} />
        </mesh>
      )}
    </group>
  );
}

export default function Golfer({ look = DEFAULT_LOOK }: { look?: GolferLook }) {
  const root = useRef<THREE.Group>(null);
  const pelvis = useRef<THREE.Group>(null);
  const swing = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);

  const anim = useRef({
    angle: 0, // current swing angle (negative = backswing)
    heading: 0, // current facing (radians)
    mode: "address" as "address" | "downswing" | "follow" | "celebrate",
    shot: null as null | { x: number; z: number; power: number },
    fired: false,
    timer: 0,
    anchored: new THREE.Vector3(),
    appear: 1,
    celebratedId: -1,
    celebrateStrokes: 0,
  });

  const m = useMemo(
    () => ({
      skin: toon(look.skin),
      hair: toon(look.hair),
      shirt: toonMap(knitTexture(), look.shirt),
      sleeve: toonMap(knitTexture(), look.sleeve),
      trousers: toonMap(twillTexture(), look.trousers),
      glove: toon("#fbfaf5"),
      shine: toon("#ffffff"),
      shoes: toon(look.shoes),
      sole: toon("#fbfaf5"),
      belt: toon(look.belt),
      buckle: toon("#e8c35a"),
      eye: toon("#ffffff"),
      pupil: toon("#1b1b22"),
      mouth: toon("#7a2a22"),
      shaft: toon("#c9ccd4"),
      grip: toon("#222228"),
      head: toon("#9aa0ab"),
    }),
    [look],
  );

  // Let the aim controls hand shots to the golfer, who swings and *then* hits.
  useEffect(() => {
    gameRefs.swing = (x, z, power) => {
      if (useGame.getState().phase !== "aiming") return;
      const a = anim.current;
      a.shot = { x, z, power };
      a.fired = false;
      a.mode = "downswing";
      useGame.getState().setPhase("swinging");
    };
    return () => {
      gameRefs.swing = null;
    };
  }, []);

  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const a = anim.current;
    const g = useGame.getState();
    const b = gameRefs.ball;
    if (!root.current || !swing.current || !pelvis.current) return;

    // --- Where to stand and which way to face ---
    if (b && b.isEnabled() && (g.phase === "ready" || g.phase === "aiming" || g.phase === "handover" || g.phase === "effect")) {
      const t = b.translation();
      a.anchored.set(t.x, t.y - BALL_RADIUS, t.z);
      if (a.mode !== "address") {
        a.mode = "address";
        a.appear = 0;
      }

      // Aim direction: the drag while aiming, otherwise where the camera looks.
      let dx: number;
      let dz: number;
      if (gameRefs.aim) {
        dx = gameRefs.aim.x;
        dz = gameRefs.aim.z;
      } else {
        dx = gameRefs.aimDir.x;
        dz = gameRefs.aimDir.z;
      }
      // Local +x (target side) must point along the aim.
      const want = Math.atan2(-dz, dx);
      let diff = want - a.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      a.heading += diff * (1 - Math.exp(-dt * 14));
    }

    const holedNow = g.lastHoled && g.lastHoled.player === g.current && g.lastHoled.id !== a.celebratedId;
    if (holedNow && g.lastHoled) {
      a.celebratedId = g.lastHoled.id;
      a.celebrateStrokes = g.lastHoled.strokes;
      // Pop up behind the cup, facing the camera, to celebrate.
      a.mode = "celebrate";
      a.timer = 0;
      a.anchored.set(g.hole.cup[0], g.hole.cup[1], g.hole.cup[2]);
      const cx = camera.position.x - g.hole.cup[0];
      const cz = camera.position.z - g.hole.cup[2];
      a.heading = Math.atan2(cx, cz);
    }
    // Hidden on the setup screen and while a turn is being handed over.
    if (g.phase === "menu" || (g.phase === "handover" && a.mode !== "address")) {
      root.current.visible = false;
      return;
    }

    // Visibility: vanish shortly after the hit (like the original), reappear at the ball.
    if (a.mode === "follow") a.timer += dt;
    const visible = a.mode !== "follow" || a.timer < 0.45;
    root.current.visible = visible;
    const popIn = a.mode === "address" || a.mode === "celebrate" ? Math.min(1, a.appear + dt * 5) : 1;
    a.appear = visible ? popIn : 0;
    const sc = SCALE * (0.6 + 0.4 * easeOutBack(a.appear));
    root.current.scale.setScalar(sc);

    // Place the golfer so the ball sits just in front of their feet.
    const facingX = Math.sin(a.heading);
    const facingZ = Math.cos(a.heading);
    root.current.rotation.y = a.heading;
    root.current.position.set(
      a.anchored.x - facingX * BALL_Z * SCALE,
      a.anchored.y,
      a.anchored.z - facingZ * BALL_Z * SCALE,
    );

    // --- Swing ---
    let target = a.angle;
    let rate = 12;
    if (a.mode === "address") {
      target = g.phase === "aiming" ? -(0.12 + (gameRefs.aim?.power ?? 0) * 0.95) : 0;
      rate = 10;
    } else if (a.mode === "downswing" && a.shot) {
      // Accelerate through the ball.
      a.angle += dt * (6 + a.shot.power * 10);
      if (!a.fired && a.angle >= 0) {
        a.fired = true;
        gameRefs.shoot?.(a.shot.x, a.shot.z, a.shot.power);
      }
      if (a.angle >= 0.2 + a.shot.power * 0.7) {
        a.mode = "follow";
        a.timer = 0;
      }
      target = a.angle;
      rate = 0;
    } else if (a.mode === "follow") {
      target = 0.2 + (a.shot?.power ?? 0.3) * 0.7;
      rate = 3;
    }
    if (rate > 0) a.angle += (target - a.angle) * (1 - Math.exp(-dt * rate));
    swing.current.rotation.z = a.angle;

    // --- Body language ---
    const t = clock.elapsedTime;
    let hop = 0;
    if (a.mode === "celebrate") {
      a.timer += dt;
      const hops = a.celebrateStrokes === 1 ? 5 : a.celebrateStrokes <= g.hole.par ? 3 : 1;
      if (a.timer < hops * 0.45) hop = Math.abs(Math.sin((a.timer / 0.45) * Math.PI)) * 0.35;
      swing.current.rotation.z += (1.2 - swing.current.rotation.z) * (1 - Math.exp(-dt * 6));
    }
    root.current.position.y += hop * SCALE;
    pelvis.current.rotation.x = (a.mode === "celebrate" ? BEND * 0.3 : BEND) + Math.sin(t * 2.2) * 0.015;
    // Keep the arms hanging straight down whatever the lean is.
    const armsBase = swing.current.parent;
    if (armsBase) armsBase.rotation.x = -pelvis.current.rotation.x;
    if (headRef.current) {
      headRef.current.rotation.x = a.mode === "celebrate" ? -0.2 : 0.42;
      // Watch the ball roll away a little during the follow-through.
      headRef.current.rotation.y = a.mode === "follow" ? 0.35 : 0;
    }
    void tmp;
  });

  // Putter geometry in the swing frame (origin at the shoulders' pivot).
  const groundY = -PIVOT.y;
  const headPos: THREE.Vector3Tuple = [-(BALL_RADIUS / SCALE + 0.035), groundY + 0.035, BALL_Z - PIVOT.z];
  const grip: THREE.Vector3Tuple = [0, -0.52, 0.2];
  const hands: THREE.Vector3Tuple = [0, -0.6, 0.21];

  return (
    <group ref={root} userData={{ noCam: true }} scale={SCALE}>
      {/* Legs */}
      <Limb a={[0.11, 0.95, -0.02]} b={[0.14, 0.5, 0.07]} r={0.062} r2={0.072} mat={m.trousers} />
      <Limb a={[0.14, 0.5, 0.07]} b={[0.16, 0.1, 0]} r={0.055} r2={0.062} mat={m.trousers} />
      <mesh position={[0.14, 0.5, 0.07]} material={m.trousers}>
        <sphereGeometry args={[0.064, 14, 10]} />
      </mesh>
      <Limb a={[-0.11, 0.95, -0.02]} b={[-0.14, 0.5, 0.07]} r={0.062} r2={0.072} mat={m.trousers} />
      <Limb a={[-0.14, 0.5, 0.07]} b={[-0.16, 0.1, 0]} r={0.055} r2={0.062} mat={m.trousers} />
      <mesh position={[-0.14, 0.5, 0.07]} material={m.trousers}>
        <sphereGeometry args={[0.064, 14, 10]} />
      </mesh>

      {/* Big trainers */}
      {[0.17, -0.17].map((x) => (
        <group key={x} position={[x, 0, 0.05]} rotation={[0, x > 0 ? 0.2 : -0.2, 0]}>
          {/* rounded rubber sole */}
          <mesh position={[0, 0.032, 0.01]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.42]} material={m.sole} castShadow>
            <capsuleGeometry args={[0.09, 0.18, 6, 16]} />
          </mesh>
          <mesh position={[0, 0.1, -0.02]} scale={[1, 0.75, 1.6]} material={m.shoes} castShadow>
            <sphereGeometry args={[0.095, 16, 12]} />
          </mesh>
          <mesh position={[0, 0.07, 0.13]} scale={[1, 0.6, 1]} material={m.sole}>
            <sphereGeometry args={[0.085, 14, 10]} />
          </mesh>
          {/* laces */}
          {[0.02, 0.06].map((z) => (
            <mesh key={z} position={[0, 0.165 - z * 0.35, z]} rotation={[0.5, 0, Math.PI / 2]} material={m.sole}>
              <cylinderGeometry args={[0.008, 0.008, 0.09, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Upper body leans at the hips */}
      <group ref={pelvis} position={[0, 0.95, -0.02]} rotation={[BEND, 0, 0]}>
        <mesh position={[0, 0.02, 0]} scale={[1, 1, 0.75]} material={m.trousers} castShadow>
          <cylinderGeometry args={[0.15, 0.14, 0.14, 20]} />
        </mesh>
        <mesh position={[0, 0.1, 0]} scale={[1, 1, 0.75]} material={m.belt}>
          <cylinderGeometry args={[0.155, 0.155, 0.05, 20]} />
        </mesh>
        <mesh position={[0, 0.1, 0.118]} material={m.buckle}>
          <boxGeometry args={[0.06, 0.045, 0.02]} />
        </mesh>
        {/* T-shirt torso */}
        <mesh position={[0, 0.35, 0]} scale={[1, 1, 0.72]} material={m.shirt} castShadow>
          <cylinderGeometry args={[0.2, 0.155, 0.48, 20]} />
        </mesh>
        <mesh position={[0, 0.59, 0]} scale={[1, 0.45, 0.72]} material={m.shirt} castShadow>
          <sphereGeometry args={[0.2, 20, 12]} />
        </mesh>
        {/* polo collar and buttons */}
        <mesh position={[0, 0.635, 0.005]} rotation={[Math.PI / 2 - 0.25, 0, 0]} scale={[1, 0.85, 1]} material={m.shirt}>
          <torusGeometry args={[0.07, 0.022, 8, 18]} />
        </mesh>
        {[0.57, 0.52].map((y) => (
          <mesh key={y} position={[0, y, 0.15 - (0.6 - y) * 0.15]} material={m.shine}>
            <sphereGeometry args={[0.011, 8, 6]} />
          </mesh>
        ))}
        {/* Neck + head */}
        <mesh position={[0, 0.66, 0]} material={m.skin}>
          <cylinderGeometry args={[0.045, 0.05, 0.12, 8]} />
        </mesh>
        <group ref={headRef} position={[0, 0.7, 0.01]}>
          <mesh position={[0, 0.19, 0]} scale={[1, 1.18, 1.05]} material={m.skin} castShadow>
            <sphereGeometry args={[0.16, 18, 14]} />
          </mesh>
          {/* Jaw */}
          <mesh position={[0, 0.1, 0.03]} scale={[0.85, 0.6, 0.9]} material={m.skin}>
            <sphereGeometry args={[0.15, 14, 10]} />
          </mesh>
          {/* Eyes */}
          {[0.062, -0.062].map((x) => (
            <group key={x} position={[x, 0.22, 0.14]}>
              <mesh scale={[1, 1.3, 0.7]} material={m.eye}>
                <sphereGeometry args={[0.04, 12, 10]} />
              </mesh>
              <mesh position={[-x * 0.12, -0.008, 0.026]} material={m.pupil}>
                <sphereGeometry args={[0.019, 10, 8]} />
              </mesh>
              <mesh position={[-x * 0.12 + 0.007, 0.0, 0.043]} material={m.shine}>
                <sphereGeometry args={[0.006, 6, 5]} />
              </mesh>
              <mesh position={[0, 0.072, 0.01]} rotation={[0, 0, x > 0 ? -0.15 : 0.15]} material={m.hair}>
                <boxGeometry args={[0.07, 0.016, 0.02]} />
              </mesh>
            </group>
          ))}
          {/* Nose, ears, mouth */}
          <mesh position={[0, 0.16, 0.17]} scale={[0.8, 0.9, 1.3]} material={m.skin}>
            <sphereGeometry args={[0.032, 10, 8]} />
          </mesh>
          {[0.165, -0.165].map((x) => (
            <mesh key={x} position={[x, 0.18, 0]} scale={[0.6, 1, 0.8]} material={m.skin}>
              <sphereGeometry args={[0.04, 8, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 0.095, 0.145]} rotation={[0.3, 0, 0]} scale={[1, 0.5, 0.5]} material={m.mouth}>
            <sphereGeometry args={[0.03, 10, 8]} />
          </mesh>
          <Hair style={look.hairStyle} mat={m.hair} />
        </group>

        {/* Arms + putter. armsBase cancels the lean so the pendulum hangs straight down. */}
        <group position={[0, 0.48, 0.02]} rotation={[-BEND, 0, 0]}>
          <group ref={swing}>
            {[1, -1].map((s) => (
              <group key={s}>
                <mesh position={[0.2 * s, 0, -0.01]} material={m.sleeve} castShadow>
                  <sphereGeometry args={[0.08, 10, 8]} />
                </mesh>
                <Limb a={[0.2 * s, -0.02, 0]} b={[0.13 * s, -0.17, 0.05]} r={0.062} r2={0.072} mat={m.sleeve} />
                <Limb a={[0.14 * s, -0.12, 0.03]} b={[0.1 * s, -0.32, 0.11]} r={0.042} mat={m.skin} />
                <mesh position={[0.1 * s, -0.32, 0.11]} material={m.skin}>
                  <sphereGeometry args={[0.042, 12, 8]} />
                </mesh>
                <Limb a={[0.1 * s, -0.32, 0.11]} b={[0.025 * s, -0.58, 0.2]} r={0.038} r2={0.034} mat={m.skin} />
              </group>
            ))}
            {/* top hand in a white golf glove, lower hand bare */}
            <mesh position={[hands[0], hands[1] + 0.03, hands[2] - 0.005]} scale={[1.25, 0.9, 1]} material={m.glove} castShadow>
              <sphereGeometry args={[0.05, 14, 10]} />
            </mesh>
            <mesh position={[hands[0], hands[1] - 0.035, hands[2] + 0.008]} scale={[1.2, 0.9, 1]} material={m.skin} castShadow>
              <sphereGeometry args={[0.048, 14, 10]} />
            </mesh>
            {/* Putter */}
            <Limb a={[0, -0.42, 0.18]} b={grip} r={0.028} mat={m.grip} />
            <Limb a={grip} b={[headPos[0] + 0.01, headPos[1] + 0.03, headPos[2]]} r={0.014} mat={m.shaft} />
            {/* blade putter: rounded head with a sight line */}
            <mesh position={headPos} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]} material={m.head} castShadow>
              <capsuleGeometry args={[0.03, 0.16, 6, 12]} />
            </mesh>
            <mesh position={[headPos[0], headPos[1] + 0.028, headPos[2]]} material={m.shine}>
              <boxGeometry args={[0.012, 0.004, 0.05]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
