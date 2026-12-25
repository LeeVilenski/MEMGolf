"use client";

// The golfer and their ball on a little turntable, for the menu's look editor:
// a small picture of its own over the menu, so changes show as you tap them.
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useToonGolfer } from "./Golfer";
import { CELEBRATIONS } from "./avatar/golfPoses";
import { ballMaterial } from "./ballDesigns";
import BallTrail from "./BallTrail";
import type { BallDesign, GolferLook, TrailId } from "./players";
import { toon } from "./materials";

/** The ball is shown bigger than life, so its design can be seen. */
const BALL = 0.17;
/** How far out it rolls round them. */
const ROUND = 0.8;
/** The golfer faces the camera, a little side-on, and sways round this far each way (rad). */
const SWAY = 0.75;

function Figure({ look, drag }: { look: GolferLook; drag: React.RefObject<{ turn: number; held: boolean }> }) {
  const golfer = useToonGolfer(look);
  const turn = useRef<THREE.Group>(null);
  const t = useRef(0);
  const clock = useRef(0);
  const camera = useThree((s) => s.camera);
  // A new look: they show it off with a salute.
  useEffect(() => {
    t.current = 0;
  }, [golfer]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    t.current += dt;
    if (!drag.current.held) clock.current += dt;
    if (turn.current) turn.current.rotation.y = Math.PI + drag.current.turn + Math.sin(clock.current * 0.6) * SWAY;
    golfer.rig.pose(CELEBRATIONS.salute(t.current, camera.position, null).pose, dt);
    golfer.avatar.posed();
  });
  return (
    <group ref={turn}>
      <primitive object={golfer.avatar.group} />
    </group>
  );
}

/** Turning on the spot; or, with a trail to show, rolling round the golfer. */
function ShowBall({ colour, design, trail }: { colour: string; design?: BallDesign; trail?: TrailId }) {
  const mat = useMemo(() => ballMaterial(colour, design), [colour, design]);
  useEffect(() => () => mat.dispose(), [mat]);
  const ref = useRef<THREE.Mesh>(null);
  const round = useRef(0.5);
  const axis = useMemo(() => new THREE.Vector3(), []);
  const where = useCallback((at: THREE.Vector3) => !!ref.current && !!at.copy(ref.current.position), []);
  useFrame((_, dt) => {
    const m = ref.current;
    if (!m) return;
    const step = Math.min(dt, 0.05);
    if (!trail) {
      m.position.set(0.62, BALL, 0.3);
      m.rotateY(step * 0.9);
      return;
    }
    const a = (round.current += step * 1.7);
    m.position.set(0.12 + Math.cos(a) * ROUND, BALL, 0.05 + Math.sin(a) * ROUND);
    // Rolling the way it's going, so far as it goes.
    axis.set(Math.cos(a), 0, Math.sin(a));
    m.rotateOnWorldAxis(axis, (-step * 1.7 * ROUND) / BALL);
  });
  return (
    <>
      <mesh ref={ref} material={mat} position={[0.62, BALL, 0.3]} rotation={[0.45, 0, 0.2]} castShadow>
        <sphereGeometry args={[BALL, 40, 24]} />
      </mesh>
      {trail && <BallTrail trail={trail} radius={BALL * 0.6} where={where} />}
    </>
  );
}

/** What to look at: all of them, their head and shoulders (for hats and glasses), or a little nearer the ball. */
export type View = "all" | "head" | "ball";
const VIEWS: Record<View, { fov: number; at: [number, number, number] }> = {
  all: { fov: 26, at: [0.12, 1.06, 0] },
  head: { fov: 9, at: [0, 1.62, 0] },
  ball: { fov: 20, at: [0.2, 0.86, 0] },
};
function Frame({ view }: { view: View }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    camera.fov = VIEWS[view].fov;
    camera.updateProjectionMatrix();
    camera.lookAt(...VIEWS[view].at);
  }, [camera, view]);
  return null;
}

export default function GolferPreview({ look, colour, ball, trail, caption, view = "all" }: { view?: View; look: GolferLook; colour: string; ball?: BallDesign; trail?: TrailId; caption?: string }) {
  const drag = useRef({ turn: 0, held: false });
  const from = useRef(0);
  return (
    <div
      className="look-preview"
      role="img"
      aria-label="How your golfer and ball look"
      onPointerDown={(e) => {
        drag.current.held = true;
        from.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current.held) return;
        drag.current.turn += (e.clientX - from.current) * 0.012;
        from.current = e.clientX;
      }}
      onPointerUp={() => (drag.current.held = false)}
      onPointerCancel={() => (drag.current.held = false)}
    >
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }} camera={{ fov: 26, near: 0.1, far: 30, position: [0.12, 1.5, 5.5] }}>
        <Frame view={view} />
        <hemisphereLight args={["#e4f1ff", "#b49778", 0.95]} />
        <directionalLight
          position={[-2.5, 4, 3.5]}
          intensity={2}
          color="#fff4e2"
          castShadow
          shadow-mapSize={[512, 512]}
          shadow-camera-left={-1.6}
          shadow-camera-right={1.6}
          shadow-camera-top={2.4}
          shadow-camera-bottom={-1.6}
        />
        <Figure look={look} drag={drag} />
        <ShowBall colour={colour} design={ball} trail={trail} />
        <mesh position={[0.12, -0.04, 0.05]} material={toon("#4fa833")} receiveShadow>
          <cylinderGeometry args={[1.02, 1.06, 0.08, 48]} />
        </mesh>
      </Canvas>
      {caption && <div className={`look-caption ${view === "ball" ? "top" : ""}`}>{caption}</div>}
    </div>
  );
}
