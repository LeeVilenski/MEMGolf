"use client";

// A hole-in-one, and the place goes mad: what goes off is the course's own. It
// all happens round the cup (or over it), because that's where the camera is.
// Nothing here at all the rest of the time, and nothing solid.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { burst, splash } from "./bursts";
import type { CourseId } from "./holes/courses";
import type { Vec3 } from "./holes/types";
import { toon } from "./materials";
import { addShake, play } from "./sfx";
import { useGame } from "./store";

/** Seconds the whole thing takes. */
const LONG = 5.5;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (u: number) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;

/** Run `at(t)` every frame, and each of `cues` once as its time comes. */
function useShow(at: (t: number, dt: number) => void, cues: [number, () => void][] = []) {
  const run = useRef({ t: 0, next: 0 });
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const r = run.current;
    r.t += dt;
    while (r.next < cues.length && cues[r.next][0] <= r.t) cues[r.next++][1]();
    at(r.t, dt);
  });
}

/** The volcano has been waiting for this: lava bombs over the green, and embers coming down all round. */
function Eruption() {
  const cues = useMemo(() => {
    const out: [number, () => void][] = [[0, () => (play("rumble"), addShake(0.35))], [0.5, () => (play("bang", 0.8), addShake(0.3))]];
    for (let i = 0; i < 16; i++) {
      const [a, d] = [i * 2.4, rand(0.9, 3.2)];
      out.push([0.4 + i * 0.22, () => (burst("ember", at(Math.cos(a) * d, 0.08, Math.sin(a) * d), 16, 1.5, { x: 0, y: 2.1, z: 0 }, 1.6), i % 4 === 1 && play("bang", 0.3))]);
    }
    return out;
  }, []);
  const bombs = useRef<THREE.Group>(null);
  const paths = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ from: rand(0, 6.3), off: 0.3 + i * 0.32, reach: rand(1.4, 3.6), high: rand(3, 5) })), []);
  const hot = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ff8a2a", toneMapped: false }), []);
  const cup = useShift();
  const all = useMemo(() => shifted(cues, cup), [cues, cup]);
  useShow((t) => {
    bombs.current?.children.forEach((c, i) => {
      const p = paths[i];
      const u = (t - p.off) / 1.5;
      c.visible = u > 0 && u < 1;
      // In over your head from a long way off, down beyond the cup.
      const far = -9 + (9 + p.reach) * u;
      c.position.set(Math.cos(p.from) * far, 4 * p.high * u * (1 - u) + (1 - u) * 2, Math.sin(p.from) * far);
      c.rotation.set(t * 7, t * 5, 0);
    });
  }, all);
  return (
    <group ref={bombs}>
      {paths.map((_, i) => (
        <mesh key={i} material={hot} visible={false}>
          <dodecahedronGeometry args={[0.13, 0]} />
        </mesh>
      ))}
    </group>
  );
}

/** Bursts are asked for by where they are in the world; a show is laid out round the cup. */
const useShift = () => useGame.getState().hole.cup;
let base: Vec3 = [0, 0, 0];
const shifted = (cues: [number, () => void][], cup: Vec3): [number, () => void][] => cues.map(([t, f]) => [t, () => ((base = cup), f())]);
const at = (x: number, y: number, z: number) => ({ x: base[0] + x, y: base[1] + y, z: base[2] + z });

/** Roses from the stalls, the circle and the gods, and a spotlight to stand in. */
function Roses() {
  const roses = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ a: rand(0, 6.3), r: rand(0.35, 2.1), off: 0.2 + i * 0.09, spin: rand(4, 9), high: rand(1, 2), lie: rand(0, 6.3) })), []);
  const group = useRef<THREE.Group>(null);
  const beam = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff1c4", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), []);
  useEffect(() => () => beam.dispose(), [beam]);
  const cup = useShift();
  const cues = useMemo(
    () =>
      shifted(
        [
          [0, () => play("applause", 1)],
          ...[0.7, 1.3, 1.9, 2.5, 3.1].map((t, i): [number, () => void] => [t, () => burst("rose", at(Math.cos(i * 2.2), 1.5, Math.sin(i * 2.2)), 14, 0.7, { x: 0, y: 0.6, z: 0 })]),
          [2.6, () => play("applause", 0.8)],
        ],
        cup,
      ),
    [cup],
  );
  useShow((t) => {
    beam.opacity = 0.2 * Math.min(1, t * 2, (LONG - t) * 1.5);
    group.current?.children.forEach((c, i) => {
      const p = roses[i];
      const u = Math.min(1, (t - p.off) / 1.1);
      c.visible = u > 0;
      const far = p.r + (1 - u) * 6;
      c.position.set(Math.cos(p.a) * far, 0.03 + 4 * p.high * u * (1 - u) + (1 - u) * 1.6, Math.sin(p.a) * far);
      if (u < 1) c.rotation.set(t * p.spin, p.lie, t * p.spin * 0.6);
      else c.rotation.set(0, p.lie, Math.PI / 2);
      c.scale.setScalar(Math.min(1, (LONG - t) / 0.4));
    });
  }, cues);
  return (
    <>
      <mesh position={[0, 2.5, 0]} material={beam} renderOrder={6}>
        <cylinderGeometry args={[0.35, 1.3, 5, 40, 1, true]} />
      </mesh>
      <group ref={group}>
        {roses.map((_, i) => (
          <group key={i} visible={false}>
            <mesh material={toon("#3f7a35")}>
              <cylinderGeometry args={[0.007, 0.007, 0.26, 5]} />
            </mesh>
            <mesh position={[0, 0.15, 0]} material={toon(i % 3 ? "#d81f3c" : "#ff5f7d")}>
              <dodecahedronGeometry args={[0.042, 0]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

/** They only get up for the good ones. */
function Ghosts() {
  const N = 7;
  const group = useRef<THREE.Group>(null);
  const sheet = useMemo(() => new THREE.MeshBasicMaterial({ color: "#d9f3ff", transparent: true, opacity: 0, depthWrite: false }), []);
  const dark = useMemo(() => new THREE.MeshBasicMaterial({ color: "#16202e", transparent: true, opacity: 0, depthWrite: false }), []);
  const shape = useMemo(() => new THREE.LatheGeometry([[0, 0.62], [0.1, 0.6], [0.17, 0.52], [0.19, 0.42], [0.18, 0.3], [0.22, 0.12], [0.3, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), []);
  useEffect(() => () => (sheet.dispose(), dark.dispose(), shape.dispose()), [sheet, dark, shape]);
  const cues = useMemo((): [number, () => void][] => [[0.1, () => play("groan", 1)], [0.7, () => play("groan", 0.6)], [1.2, () => play("whoosh", 0.7)], [3.2, () => play("whoosh", 0.6)]], []);
  useShow((t) => {
    sheet.opacity = 0.62 * Math.min(1, t, Math.max(0, (LONG - t) / 1.2));
    dark.opacity = sheet.opacity * 1.4;
    group.current?.children.forEach((c, i) => {
      const u = ease((t - i * 0.14) / 1.3);
      // Up out of the ground, round and round, and away.
      const a = (i / N) * Math.PI * 2 + t * 0.9;
      const away = Math.max(0, t - 3.4);
      const r = 1.45 + away * 0.5;
      c.position.set(Math.cos(a) * r, -0.8 + u * 1.0 + Math.sin(t * 3 + i * 1.9) * 0.09 + away * away * 0.9, Math.sin(a) * r);
      c.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), Math.sin(t * 4 + i) * 0.12);
    });
  }, cues);
  return (
    <group ref={group}>
      {Array.from({ length: N }, (_, i) => (
        <group key={i} position={[0, -2, 0]} scale={1.6}>
          <mesh geometry={shape} material={sheet} renderOrder={6} />
          {[-0.062, 0.062].map((x) => (
            <mesh key={x} position={[x, 0.46, 0.165]} scale={[1, 1.5, 0.5]} material={dark} renderOrder={7}>
              <sphereGeometry args={[0.028, 10, 8]} />
            </mesh>
          ))}
          <mesh position={[0, 0.35, 0.178]} scale={[1, 1.4, 0.4]} material={dark} renderOrder={7}>
            <sphereGeometry args={[0.036, 10, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** They've come a long way to see it. */
function Saucer() {
  const ship = useRef<THREE.Group>(null);
  const lamps = useRef<THREE.Group>(null);
  const beam = useMemo(() => new THREE.MeshBasicMaterial({ color: "#7dffb0", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), []);
  const lit = useMemo(() => ["#ff5ea8", "#ffd23f", "#4dffc0"].map((color) => new THREE.MeshBasicMaterial({ color, toneMapped: false })), []);
  useEffect(() => () => [beam, ...lit].forEach((m) => m.dispose()), [beam, lit]);
  const cup = useShift();
  const cues = useMemo(
    () =>
      shifted(
        [
          [0, () => play("beam")],
          ...[1.5, 1.75, 2, 2.25, 2.5, 2.75].map((t, i): [number, () => void] => [t, () => (play("blip", 0.8, [220, 277, 330, 440, 330, 440][i]), burst(i % 2 ? "slime" : "gold", at(Math.cos(i) * 0.5, 0.1, Math.sin(i) * 0.5), 12, 0.9, { x: 0, y: 1.8, z: 0 }))]),
          [3.7, () => play("whoosh", 1)],
        ],
        cup,
      ),
    [cup],
  );
  useShow((t) => {
    const o = ship.current;
    if (!o) return;
    const here = ease(t / 1.3);
    const off = Math.max(0, t - 3.7) ** 2 * 12;
    o.position.set((1 - here) * -14 + off, 1.95 + (1 - here) * 4 + Math.sin(t * 2.4) * 0.06 + off * 0.5, (1 - here) * -7);
    o.rotation.set(Math.sin(t * 2.1) * 0.07, 0, (1 - here) * 0.4 - Math.min(0.5, off * 0.2) + Math.cos(t * 2.6) * 0.06);
    if (lamps.current) lamps.current.rotation.y = t * 2.6;
    beam.opacity = 0.26 * Math.max(0, Math.min(1, (t - 1.2) * 3, (3.6 - t) * 4));
  }, cues);
  return (
    <group ref={ship} position={[0, 40, 0]}>
      <mesh scale={[1, 0.26, 1]} material={toon("#c3ccdf")} castShadow>
        <sphereGeometry args={[0.85, 32, 14]} />
      </mesh>
      <mesh position={[0, 0.14, 0]} material={toon("#8dffd0")}>
        <sphereGeometry args={[0.36, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 0.27, 0]} scale={[1, 1.2, 1]} material={toon("#4fae48")}>
        <sphereGeometry args={[0.13, 14, 10]} />
      </mesh>
      <group ref={lamps}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.698) * 0.74, -0.09, Math.sin(i * 0.698) * 0.74]} material={lit[i % 3]}>
            <sphereGeometry args={[0.055, 10, 8]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -1.05, 0]} material={beam} renderOrder={6}>
        <cylinderGeometry args={[0.3, 0.8, 1.8, 32, 1, true]} />
      </mesh>
    </group>
  );
}

/** Compliments of the management: a ring of fountains, playing higher and higher. */
function Fountains() {
  const N = 8;
  const jets = useRef<THREE.Group>(null);
  const water = useMemo(() => new THREE.MeshBasicMaterial({ color: "#d4f4ff", transparent: true, opacity: 0.85, depthWrite: false }), []);
  const jet = useMemo(() => new THREE.CylinderGeometry(0.05, 0.1, 1, 10, 1, true).translate(0, 0.5, 0), []);
  useEffect(() => () => (water.dispose(), jet.dispose()), [water, jet]);
  const high = (i: number, t: number) => {
    const swell = Math.min(1, t * 1.4, Math.max(0, (LONG - 0.7 - t) * 1.5));
    return swell * (0.7 + 0.45 * Math.sin(t * 3.4 + i * (t < 2.4 ? Math.PI : 0.785)) + Math.min(0.8, t * 0.2));
  };
  const cup = useShift();
  const cues = useMemo(() => {
    const out: [number, () => void][] = [[0, () => (play("fizz"), play("bell", 1, 1175))], [0.35, () => play("bell", 0.8, 1568)]];
    for (let k = 0; k < 13; k++)
      out.push([0.3 + k * 0.32, () => {
        for (const i of [k % N, (k + 4) % N]) burst("water", at(Math.cos((i / N) * 6.283) * 1.45, high(i, 0.3 + k * 0.32), Math.sin((i / N) * 6.283) * 1.45), 9, 0.5, { x: 0, y: 0.8, z: 0 }, 1.2);
        if (k % 3 === 0) splash(at(Math.cos((k % N / N) * 6.283) * 1.45, 0.02, Math.sin((k % N / N) * 6.283) * 1.45), 0.4);
      }]);
    out.push([1.6, () => play("splash", 0.4)], [3, () => play("splash", 0.4)]);
    return shifted(out, cup);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cup]);
  useShow((t) => {
    jets.current?.children.forEach((c, i) => {
      const h = Math.max(0.001, high(i, t));
      c.children[0].scale.set(1 + Math.sin(t * 30 + i) * 0.12, h, 1);
      c.children[1].position.y = h;
      c.children[1].scale.setScalar(Math.min(1, h * 2) * (1 + Math.sin(t * 22 + i * 2) * 0.15));
      c.visible = h > 0.02;
    });
  }, cues);
  return (
    <group ref={jets}>
      {Array.from({ length: N }, (_, i) => (
        <group key={i} position={[Math.cos((i / N) * 6.283) * 1.45, 0, Math.sin((i / N) * 6.283) * 1.45]}>
          <mesh material={water} renderOrder={6}>
            <primitive object={jet} attach="geometry" />
          </mesh>
          <mesh material={water} renderOrder={6} scale={0.01}>
            <icosahedronGeometry args={[0.17, 1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Fireworks over Main Street, and every hat in town in the air. */
function Fireworks() {
  const hats = useRef<THREE.Group>(null);
  const up = useMemo(() => Array.from({ length: 11 }, (_, i) => ({ a: i * 0.571 + rand(-0.2, 0.2), r: rand(0.8, 2.2), off: 0.1 + i * 0.07, high: rand(1.3, 2.3), spin: rand(5, 10) })), []);
  const cup = useShift();
  const cues = useMemo(() => {
    const out: [number, () => void][] = [[0, () => play("gunshot", 0.7)], [0.18, () => play("gunshot", 0.6)], [0.36, () => play("gunshot", 0.6)]];
    const kinds = ["gold", "ember", "rose", "paper", "gold", "ember", "paper", "gold", "rose"] as const;
    kinds.forEach((k, i) =>
      out.push([0.7 + i * 0.42, () => {
        const a = i * 2.4;
        burst(k, at(Math.cos(a) * 1.5, 1.7 + (i % 3) * 0.45, Math.sin(a) * 1.5), 30, 1.6, { x: 0, y: 0, z: 0 }, 1.5);
        play("bang", 0.35);
      }]),
    );
    return shifted(out, cup);
  }, [cup]);
  useShow((t) => {
    hats.current?.children.forEach((c, i) => {
      const p = up[i];
      const u = Math.min(1, (t - p.off) / 1.5);
      c.visible = u > 0;
      c.position.set(Math.cos(p.a) * p.r, 0.05 + 4 * p.high * u * (1 - u), Math.sin(p.a) * p.r);
      c.rotation.set(u < 1 ? u * p.spin : 0, p.a + u * 6, 0);
      c.scale.setScalar(Math.max(0, Math.min(1, (LONG - t) / 0.4)));
    });
  }, cues);
  return (
    <group ref={hats}>
      {up.map((_, i) => {
        const m = toon(["#7a4a25", "#c9a063", "#3b2b22", "#efe3cd"][i % 4]);
        return (
          <group key={i} visible={false}>
            <mesh material={m} scale={[1, 1, 0.78]}>
              <cylinderGeometry args={[0.19, 0.19, 0.016, 22]} />
            </mesh>
            <mesh material={m} position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.075, 0.095, 0.12, 16]} />
            </mesh>
            <mesh material={toon("#b3261e")} position={[0, 0.022, 0]}>
              <cylinderGeometry args={[0.097, 0.097, 0.022, 16]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Drinks all round: pints up on every side, and a cloud of beer mats. */
function Cheers() {
  const N = 6;
  const pints = useRef<THREE.Group>(null);
  const glass = useMemo(() => new THREE.MeshBasicMaterial({ color: "#e9f7fa", transparent: true, opacity: 0.3, depthWrite: false }), []);
  useEffect(() => () => glass.dispose(), [glass]);
  const cup = useShift();
  const cues = useMemo(
    () =>
      shifted(
        [
          [0.1, () => play("applause", 0.7)],
          ...[0.9, 1.7, 2.5, 3.3].map((t, k): [number, () => void] => [t, () => {
            play("glass", 0.8);
            for (let i = 0; i < N; i++) burst("fizz", at(Math.cos((i / N) * 6.283) * 0.75, 1.05, Math.sin((i / N) * 6.283) * 0.75), 7, 0.6);
            burst("paper", at(Math.cos(k * 2) * 0.6, 1.3, Math.sin(k * 2) * 0.6), 18, 1.1, { x: 0, y: 1.3, z: 0 }, 1.5);
          }]),
          [2.1, () => play("glug", 0.8)],
        ],
        cup,
      ),
    [cup],
  );
  useShow((t) => {
    const out = Math.max(0, Math.min(1, (LONG - t) / 0.6));
    // In to the middle for a clink, and back.
    const clink = Math.max(0, Math.cos(((t - 0.9) / 0.8) * Math.PI * 2)) ** 3;
    pints.current?.children.forEach((c, i) => {
      const a = (i / N) * Math.PI * 2;
      const r = 1.25 - clink * 0.45;
      c.position.set(Math.cos(a) * r, -0.5 + ease(t / 0.7 - i * 0.06) * 1.15 + clink * 0.12, Math.sin(a) * r);
      c.rotation.set(Math.sin(a) * -0.3 * clink, 0, Math.cos(a) * 0.3 * clink);
      c.scale.setScalar(out * Math.min(1, t * 3));
    });
  }, cues);
  return (
    <group ref={pints}>
      {Array.from({ length: N }, (_, i) => (
        <group key={i}>
          <mesh material={toon(i % 2 ? "#d9871f" : "#7a3d14")} position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.105, 0.078, 0.26, 18]} />
          </mesh>
          <mesh material={toon("#fff8e6")} position={[0, 0.285, 0]}>
            <cylinderGeometry args={[0.112, 0.107, 0.055, 18]} />
          </mesh>
          <mesh material={glass} position={[0, 0.17, 0]} renderOrder={6}>
            <cylinderGeometry args={[0.126, 0.09, 0.36, 18, 1, true]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const SHOWS: Record<CourseId, () => React.ReactNode> = {
  "wild-west": Fireworks,
  pub: Cheers,
  haunted: Ghosts,
  island: Eruption,
  theatre: Roses,
  space: Saucer,
  hotel: Fountains,
};

export default function AceShow() {
  const holed = useGame((s) => (s.lastHoled?.strokes === 1 && s.phase !== "menu" ? s.lastHoled.id : 0));
  const hole = useGame((s) => s.hole);
  const [on, setOn] = useState(0);
  useEffect(() => {
    if (!holed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setOn(0);
    setOn(holed);
    const id = setTimeout(() => setOn(0), LONG * 1000);
    return () => clearTimeout(id);
  }, [holed]);
  if (!on) return null;
  const Show = SHOWS[hole.course];
  return (
    <group key={on} position={hole.cup} userData={{ noFade: true, noCam: true }}>
      <Show />
    </group>
  );
}
