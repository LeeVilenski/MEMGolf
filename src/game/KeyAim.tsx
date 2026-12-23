"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { gameRefs } from "./refs";
import { handsOff } from "./online/role";

/** Turning (radians a second): gentle at first, to line a putt up, then quicker while the key's held. */
const TURN_SLOW = 0.22;
const TURN_FAST = 1.5;
const TURN_BUILD = 1.1;
/** Tilting the view up and down (radians a second), and how far it goes. */
const TILT = 0.7;
const TILT_MIN = 0.5;
const TILT_MAX = Math.PI * 0.46;

const KEYS: Record<string, "left" | "right" | "up" | "down"> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
};

type Orbit = THREE.EventDispatcher<{ start: object; end: object }> & { target: THREE.Vector3 };

/** The button picked out with the Tab key, if any: Space and Enter press that. */
export function tabbedTo() {
  const at = document.activeElement;
  return at instanceof HTMLButtonElement && !at.disabled && at.matches(":focus-visible") ? at : null;
}

/** Is somebody typing, or is a menu or card open over the game? */
export function keysBusy(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return true;
  const g = useGame.getState();
  return g.phase === "menu" || g.showScorecard || g.flyover || g.replaying || !!document.querySelector(".options-menu, .target-card");
}

/**
 * Lining up from the keyboard: left and right turn the shot (the view goes
 * round with it, as it does for a swipe), up and down tilt the view. Hold
 * Shift to go slowly.
 */
export function KeyAim() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Orbit | null;
  const held = useRef(new Set<string>());
  const slow = useRef(false);
  const time = useRef(0);
  const turning = useRef(false);
  const off = useMemo(() => new THREE.Vector3(), []);
  const ball = useMemo(() => new THREE.Spherical(), []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      slow.current = e.shiftKey;
      const k = KEYS[e.code];
      if (!k || keysBusy(e)) return;
      e.preventDefault();
      if (!held.current.size) time.current = 0;
      held.current.add(k);
    };
    const up = (e: KeyboardEvent) => {
      slow.current = e.shiftKey;
      const k = KEYS[e.code];
      if (k) held.current.delete(k);
    };
    const drop = () => held.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
    };
  }, []);

  useFrame((_, dtRaw) => {
    const g = useGame.getState();
    const h = held.current;
    const can = h.size > 0 && controls && !g.overview && !g.flyover && !handsOff(g) && (g.phase === "ready" || g.phase === "aiming");
    if (!can) {
      if (turning.current) controls?.dispatchEvent({ type: "end" });
      turning.current = false;
      return;
    }
    const dt = Math.min(dtRaw, 1 / 20);
    time.current += dt;
    const rate = slow.current ? TURN_SLOW / 2 : TURN_SLOW + (TURN_FAST - TURN_SLOW) * Math.min(1, time.current / TURN_BUILD) ** 2;
    const turn = ((h.has("left") ? 1 : 0) - (h.has("right") ? 1 : 0)) * rate * dt;
    const tilt = ((h.has("down") ? 1 : 0) - (h.has("up") ? 1 : 0)) * TILT * dt;
    // Pointed by dragging from the ball: turn that line, and leave the view be.
    const lock = gameRefs.aimLock;
    if (lock && turn) {
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      gameRefs.aimLock = { x: lock.x * c + lock.z * s, z: lock.z * c - lock.x * s };
      if (!tilt) return;
    }
    // Otherwise it's the same as a swipe, camera and all.
    if (!turning.current) {
      const keep = gameRefs.aimLock;
      controls.dispatchEvent({ type: "start" });
      gameRefs.aimLock = keep;
      turning.current = true;
    }
    off.copy(camera.position).sub(controls.target);
    ball.setFromVector3(off);
    if (!lock) ball.theta += turn;
    ball.phi = Math.min(Math.max(ball.phi + tilt, Math.min(ball.phi, TILT_MIN)), TILT_MAX);
    camera.position.copy(controls.target).add(off.setFromSpherical(ball));
    camera.lookAt(controls.target);
  });

  return null;
}
