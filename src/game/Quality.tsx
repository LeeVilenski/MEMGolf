"use client";

// Keeps the game smooth on whatever it's running on: watches how long frames
// take and, if the phone can't keep up, draws at a lower resolution with
// lighter shadows (and tries stepping back up once things have been smooth for
// a good while). The shadows are only redrawn every other frame in any case:
// the ball's own shadow doesn't use them, and nobody can tell on a swaying dog.
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { setGfx } from "./gfx";

/** Resolution (device pixels per CSS pixel) and how many frames each shadow lasts, best first. */
const LEVELS = [
  { dpr: 2, shadowEvery: 2 },
  { dpr: 1.5, shadowEvery: 2 },
  { dpr: 1.2, shadowEvery: 3 },
  { dpr: 1, shadowEvery: 4 },
  { dpr: 0.75, shadowEvery: 6 },
];
/** Frames slower than this on average (ms, about 48 a second) mean stepping down... */
const TOO_SLOW = 21;
/** ...and faster than this for `CALM` seconds means trying a step up. */
const SMOOTH = 17.5;
const CALM = 20;
/** Seconds each judgement is made over, and to wait after a new hole or a change before judging. */
const WINDOW = 1.5;
const SETTLE = 2;

export default function Quality({ hole }: { hole: string }) {
  const gl = useThree((s) => s.gl);
  const setDpr = useThree((s) => s.setDpr);
  const s = useRef({ level: 0, wait: SETTLE, time: 0, frames: 0, calm: 0, best: 0, tried: false, tick: 0, from: null as { level: number; ms: number } | null, noUse: false });

  const apply = (level: number) => {
    s.current.level = level;
    setGfx(level);
    s.current.wait = 0.5;
    s.current.time = s.current.frames = s.current.calm = 0;
    setDpr(Math.min(window.devicePixelRatio || 1, LEVELS[level].dpr));
  };

  useEffect(() => {
    // Phones and tablets start a notch down: 1.5 on a small screen is as sharp as anyone can see.
    apply(window.matchMedia("(pointer: coarse)").matches ? 1 : 0);
    // Test hook: window.__quality = 0..4 holds a level.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  // A new hole takes a moment to build: don't judge it by that.
  useEffect(() => {
    const q = s.current;
    q.wait = SETTLE;
    q.time = q.frames = q.calm = 0;
    q.from = null;
    q.noUse = false;
  }, [hole]);

  useFrame((_, dt) => {
    const q = s.current;
    if (++q.tick % LEVELS[q.level].shadowEvery === 0) gl.shadowMap.needsUpdate = true;
    const hold = (window as unknown as { __quality?: number }).__quality;
    if (hold !== undefined) {
      if (LEVELS[hold] && hold !== q.level) apply(hold);
      return;
    }
    // A long gap is a tab coming back or something loading, not a slow phone.
    if (dt > 0.25) return;
    if (q.wait > 0) {
      q.wait -= dt;
      return;
    }
    q.time += dt;
    q.frames++;
    if (q.time < WINDOW) return;
    const ms = (q.time / q.frames) * 1000;
    const took = q.time;
    q.time = q.frames = 0;
    if (ms > TOO_SLOW) {
      if (q.noUse) return;
      q.from ??= { level: q.level, ms };
      // Two steps down and no quicker: it isn't the drawing that's slow (a phone
      // saving its battery runs everything at 30 frames a second, say), so have
      // the sharp picture back and leave it alone until the next hole.
      if (q.level - q.from.level >= 2 && ms > q.from.ms * 0.9) {
        apply(q.from.level);
        q.noUse = true;
        q.tried = false;
        return;
      }
      // Stepped up and it couldn't cope: don't keep trying.
      if (q.tried) q.best = q.level + 1;
      if (q.level < LEVELS.length - 1) apply(q.level + 1);
      q.tried = false;
      return;
    }
    q.from = null;
    q.calm = ms < SMOOTH ? q.calm + took : 0;
    if (q.calm > CALM && q.level > q.best) {
      // Pointless if the screen has no more pixels to give.
      if (LEVELS[q.level].dpr >= (window.devicePixelRatio || 1)) return;
      apply(q.level - 1);
      q.tried = true;
    }
  });
  return null;
}
