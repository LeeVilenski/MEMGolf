"use client";

// Replay: every shot is recorded (every ball's position, ~30 times a second)
// and the last one can be watched again from any angle. Playback is purely
// visual: stand-in balls follow the recording while the real ones are hidden.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGame, type Phase } from "./store";
import { gameRefs, replayPose, replayState } from "./refs";
import { ballMaterial } from "./ballDesigns";
import { BALL_RADIUS, SLOW_MO } from "./constants";

const FRAME_GAP = 1 / 30;
/** Longest shot we keep (seconds), so a ball stuck in a current can't fill memory. */
const MAX_LENGTH = 40;
/** Pause at the end before the replay loops. */
const END_HOLD = 1.2;
const MAX_TRAIL = 700;

/** Records the shot in progress and hands it to the replay once everything has stopped. */
export function ReplayRecorder() {
  const prev = useRef<Phase>("ready");
  const rec = useRef({ on: false, t: 0, since: 0, shooter: -1 });
  useFrame((_, dt) => {
    const g = useGame.getState();
    const r = rec.current;
    const shooting = g.phase === "rolling" || g.phase === "effect";
    if (shooting && !r.on && (prev.current === "aiming" || prev.current === "swinging")) {
      r.on = true;
      r.t = 0;
      r.since = FRAME_GAP;
      r.shooter = g.current;
      replayState.recording = [];
    }
    prev.current = g.phase;
    if (!r.on) return;
    if (!shooting) {
      // Shot over: this is now the one to replay.
      r.on = false;
      snap(r.t);
      replayState.frames = replayState.recording;
      replayState.recording = [];
      replayState.shooter = r.shooter;
      replayState.hole = g.hole.id;
      g.shotRecorded();
      return;
    }
    // Game time, not wall time: slow motion plays back at normal speed.
    const step = Math.min(dt, 0.1) * (g.slowMo ? SLOW_MO : 1);
    r.t += step;
    r.since += step;
    if (r.since >= FRAME_GAP && r.t < MAX_LENGTH) {
      r.since = 0;
      snap(r.t);
    }
  });
  return null;
}

function snap(t: number) {
  const balls: [number, number, number, number][] = [];
  for (const [p, rt] of gameRefs.balls) {
    const b = rt.body;
    if (!b || !b.isEnabled()) continue;
    const q = b.translation();
    if (q.y < -10) continue;
    balls.push([p, q.x, q.y, q.z]);
  }
  replayState.recording.push({ t, balls });
}

/** Stand-in balls that play the recording back, looping. */
export function ReplayBalls() {
  const players = useGame((s) => s.players);
  const replaying = useGame((s) => s.replaying);
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => players.map((p) => ballMaterial(p.colour, p.ball)),
    [players],
  );
  const trailMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }), []);
  const trail = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    g.visible = replaying;
    if (!replaying) return;
    const f = replayState.frames;
    const length = f.length ? f[f.length - 1].t : 0;
    replayState.t += Math.min(dt, 0.1) * replayState.speed;
    if (replayState.t > length + END_HOLD) replayState.t = 0;
    const pose = replayPose(Math.min(replayState.t, length));
    g.children.forEach((c) => {
      const p = c.userData.player as number | undefined;
      if (p === undefined) return;
      const at = pose.get(p);
      c.visible = !!at;
      if (at) c.position.set(at.x, at.y, at.z);
    });
    // A dotted trail behind the shooter's ball.
    const tm = trail.current;
    if (tm) {
      let n = 0;
      for (let i = 0; i < f.length && f[i].t <= replayState.t && n < MAX_TRAIL; i += 2) {
        const e = f[i].balls.find((b) => b[0] === replayState.shooter);
        if (!e) continue;
        dummy.position.set(e[1], e[2] - BALL_RADIUS * 0.6, e[3]);
        dummy.updateMatrix();
        tm.setMatrixAt(n++, dummy.matrix);
      }
      tm.count = n;
      tm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group} visible={false}>
      {players.map((_, p) => (
        <mesh key={p} userData={{ player: p }} material={mats[p]} castShadow>
          <sphereGeometry args={[BALL_RADIUS, 24, 16]} />
        </mesh>
      ))}
      <instancedMesh ref={trail} args={[undefined, undefined, MAX_TRAIL]} material={trailMat} frustumCulled={false}>
        <sphereGeometry args={[BALL_RADIUS * 0.35, 6, 4]} />
      </instancedMesh>
    </group>
  );
}

/** Putting from the same spot again counts as within this far of where the last shot began. */
const SAME_SPOT = 0.75;
const MAX_LINE = 260;

/**
 * The line your last putt took, faintly on the course while you line up from
 * the same spot again (sent back to the tee, or the hole restarted): something
 * to correct, instead of starting from scratch.
 */
export function LastLine() {
  const dots = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff6d8", transparent: true, opacity: 0.42, depthWrite: false }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drawn = useRef<unknown>(null);
  useFrame(() => {
    const m = dots.current;
    if (!m) return;
    const g = useGame.getState();
    const f = replayState.frames;
    const b = gameRefs.ball;
    let show = (g.phase === "ready" || g.phase === "aiming") && !g.replaying && !g.flyover && replayState.hole === g.hole.id && replayState.shooter === g.current && f.length > 2;
    if (show && (g.effects[g.current]?.fogged || g.players[g.current]?.cpu || !b?.isEnabled())) show = false;
    const start = show ? f[0].balls.find((q) => q[0] === g.current) : undefined;
    if (!start || !b) show = false;
    else {
      const t = b.translation();
      show = Math.hypot(t.x - start[1], t.z - start[3]) < SAME_SPOT;
    }
    m.visible = show;
    if (!show || drawn.current === f) return;
    drawn.current = f;
    let n = 0;
    let last: [number, number, number, number] | null = null;
    for (const frame of f) {
      const e = frame.balls.find((q) => q[0] === g.current);
      if (!e || n >= MAX_LINE) continue;
      if (last) {
        const d = Math.hypot(e[1] - last[1], e[2] - last[2], e[3] - last[3]);
        // (Put back on the tee: that's the end of it.)
        if (d > 3) break;
        if (d < 0.32) continue;
      }
      last = e;
      dummy.position.set(e[1], e[2] - BALL_RADIUS * 0.7, e[3]);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      m.setMatrixAt(n++, dummy.matrix);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={dots} args={[undefined, undefined, MAX_LINE]} material={mat} frustumCulled={false} visible={false} userData={{ noCam: true }}>
      <sphereGeometry args={[BALL_RADIUS * 0.42, 6, 4]} />
    </instancedMesh>
  );
}

/** The shooter's ball in the replay right now (for the camera). */
export function replayFocus() {
  const pose = replayPose(Math.min(replayState.t, replayState.frames.at(-1)?.t ?? 0));
  return pose.get(replayState.shooter) ?? null;
}
