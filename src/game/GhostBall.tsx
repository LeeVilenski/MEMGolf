"use client";

// Your best go at this hole, played alongside you (ghosts.ts): it takes its
// first shot when you take yours, and waits where that finished for your next.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { counted } from "./badges";
import { BALL_RADIUS, SLOW_MO } from "./constants";
import { ghostAt, ghostOf, useGhosts } from "./ghosts";
import { useGame } from "./store";

export default function GhostBall() {
  const hole = useGame((s) => s.hole);
  const resetId = useGame((s) => s.resetId);
  const playing = useGame((s) => s.phase !== "menu" && !s.twist && (s.practice ? s.players.length === 1 : counted(s) >= 0));
  const on = useGhosts((s) => s.on);
  // (Read afresh each time you tee off: a better go replaces it.)
  const ghost = useMemo(() => (on && playing && resetId ? ghostOf(hole) : null), [on, playing, hole, resetId]);
  return ghost ? <Ghost key={resetId} shots={ghost.shots} /> : null;
}

const TAIL = 7;

function Ghost({ shots }: { shots: number[][] }) {
  const ball = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const run = useRef({ shot: -1, t: 0, rolling: false });
  const at = useMemo(() => new THREE.Vector3(), []);
  const mats = useMemo(
    () => ({
      skin: new THREE.MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.4, depthWrite: false }),
      ring: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
      tail: Array.from({ length: TAIL }, (_, i) => new THREE.MeshBasicMaterial({ color: "#dff1ff", transparent: true, opacity: 0.26 * (1 - i / TAIL), depthWrite: false })),
    }),
    [],
  );
  useFrame((_, dt) => {
    const g = useGame.getState();
    const o = ball.current;
    if (!o) return;
    const r = run.current;
    const me = Math.max(0, g.players.findIndex((p) => !p.cpu));
    const rolling = g.current === me && (g.phase === "rolling" || g.phase === "holeDone");
    if (rolling && !r.rolling && g.phase === "rolling") {
      r.shot++;
      r.t = 0;
    }
    r.rolling = rolling;
    r.t += Math.min(dt, 0.1) * (g.slowMo ? SLOW_MO : 1);
    const s = shots[Math.min(r.shot, shots.length - 1)];
    const done = r.shot >= shots.length || (r.shot === shots.length - 1 && r.t * 100 > s[s.length - 4] + 60);
    // On the tee before the first, the real one's in the way of it.
    o.visible = r.shot >= 0 && !done && !g.replaying && !g.flyover;
    if (tail.current) tail.current.visible = o.visible;
    if (!o.visible) return;
    const moving = ghostAt(s, r.t, at);
    o.position.copy(at);
    tail.current?.children.forEach((c, i) => {
      c.visible = moving && r.t > (i + 1) * 0.045;
      if (c.visible) ghostAt(s, r.t - (i + 1) * 0.045, c.position);
    });
  });
  return (
    <group userData={{ noFade: true, noCam: true }}>
      <group ref={ball} visible={false}>
        <mesh material={mats.skin} renderOrder={3} raycast={() => null}>
          <sphereGeometry args={[BALL_RADIUS, 20, 14]} />
        </mesh>
        <mesh material={mats.ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -BALL_RADIUS + 0.012, 0]} renderOrder={3} raycast={() => null}>
          <ringGeometry args={[BALL_RADIUS * 1.35, BALL_RADIUS * 1.6, 28]} />
        </mesh>
      </group>
      <group ref={tail} visible={false}>
        {mats.tail.map((m, i) => (
          <mesh key={i} material={m} renderOrder={3} raycast={() => null}>
            <sphereGeometry args={[BALL_RADIUS * (0.8 - i * 0.07), 10, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
