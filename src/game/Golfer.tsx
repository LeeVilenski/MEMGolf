"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useGame } from "./store";
import { watching } from "./online/role";
import { remote } from "./online/sync";
import { gameRefs } from "./refs";
import { BALL_RADIUS } from "./constants";
import { buildGolfer } from "./avatar/golfer";
import { address, BALL_AT, CELEBRATIONS, pickCelebration, PUTTER, type CelebrationName } from "./avatar/golfPoses";
import { golfGrips } from "./avatar/hand";
import { toon } from "./materials";
import type { HoleDef } from "./holes/types";

/**
 * The golfer: one of the table tennis game's characters (or a look of the player's own,
 * built the same way), posed for golf (avatar/golfRig.ts, avatar/golfPoses.ts).
 *
 * Course space: the golfer turns to `heading`, so that the target is on their left (+x
 * of the heading frame) and the ball in front (+z) for a right-hander; a left-hander
 * stands on the other side of the ball, facing the other way.
 */

export type { GolferLook } from "./players";
import type { GolferLook } from "./players";
import { DEFAULT_PLAYERS, type PutterId } from "./players";

export const DEFAULT_LOOK: GolferLook = DEFAULT_PLAYERS[0].look;

/** Course units per metre of the character (a 1.75 m character stands about 3 units, as the old golfer did). */
const SCALE = 1.75;
/** How much of the swing angle (the old golfer's pendulum, −1 to +1) the putter swings (rad). */
const SWING = 0.6;

/** How solid the golfer is while you take aim. */
const AIM_FADE = 0.38;
/** How solid they are standing in front of something the hole wants kept in sight from the tee. */
const SIGHT_FADE = 0.45;

/** The tallest thing they'll put a foot up on (course units). */
const STEP_MAX = 0.62;

/** How far above `y` the top of a wall is under a foot at (x, z): what the golfer has to stand on when the ball's up against one. */
function stepAt(hole: HoleDef, x: number, y: number, z: number) {
  let up = 0;
  for (const p of hole.pieces) {
    if (p.kind !== "wall") continue;
    const dx = p.to[0] - p.from[0];
    const dz = p.to[1] - p.from[1];
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - p.from[0]) * dx + (z - p.from[1]) * dz) / l2));
    if (Math.hypot(x - p.from[0] - dx * t, z - p.from[1] - dz * t) > (p.thickness ?? 0.34) / 2 + 0.16) continue;
    const base = (p.y ?? 0) + ((p.y2 ?? p.y ?? 0) - (p.y ?? 0)) * t;
    const top = base + (p.height ?? 0.45) + 0.05 - y;
    if (base < y + 0.3 && top > up && top < STEP_MAX) up = top;
  }
  return up;
}

function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * The characters' own materials (skin and cloth with a sheen, glossy eyes) turned into the
 * course's toon shading, keeping their colours and painted textures (faces, shirts, hair).
 */
function toToon(m: THREE.Material): THREE.Material {
  if (!(m instanceof THREE.MeshStandardMaterial)) return m;
  const t = new THREE.MeshToonMaterial({
    color: m.color.clone(),
    map: m.map,
    alphaMap: m.alphaMap,
    transparent: m.transparent,
    opacity: m.opacity,
    alphaTest: m.alphaTest,
    side: m.side,
    depthWrite: m.depthWrite,
    vertexColors: m.vertexColors,
    gradientMap: toon("#ffffff").gradientMap,
  });
  if (m.metalness > 0.5) t.emissive = m.color.clone().multiplyScalar(0.25);
  return t;
}

interface PutterLook {
  grip: string;
  shaft: string;
  head: string;
  face: string;
  trim: string;
  /** Bands of this colour down the shaft. */
  bands?: string;
  /** Shiny all over. */
  metal?: boolean;
  /** A thicker shaft (1 = the usual steel). */
  thick?: number;
}
const PUTTER_LOOK: PutterLook = { grip: "#222228", shaft: "#aeb6c2", head: "#4a5364", face: "#dfe4ea", trim: "#e0b040" };
/** Unlocked ones (challenges.ts). */
const PUTTERS: Record<PutterId, PutterLook> = {
  hickory: { grip: "#5a3418", shaft: "#b98146", head: "#7b858f", face: "#c9d0d6", trim: "#3a2416", thick: 1.35 },
  candy: { grip: "#c8202f", shaft: "#ffffff", head: "#c8202f", face: "#ffffff", trim: "#2f9a4a", bands: "#d8243a", thick: 1.5 },
  neon: { grip: "#17131f", shaft: "#39ffb0", head: "#ff3fa4", face: "#fff36b", trim: "#36d6ff", thick: 1.3 },
  gold: { grip: "#ffffff", shaft: "#f4c430", head: "#f7b412", face: "#ffe58a", trim: "#d0243a", metal: true, thick: 1.2 },
  cue: { grip: "#1d1a20", shaft: "#d9ad6c", head: "#6b3a1c", face: "#2f7fd6", trim: "#f6f1e4", thick: 1.5 },
  copper: { grip: "#3a2416", shaft: "#c9743c", head: "#b8622e", face: "#f0b184", trim: "#3f8f7c", metal: true, thick: 1.15 },
  rosegold: { grip: "#fff1ec", shaft: "#eeb0a0", head: "#e59a8c", face: "#ffd9cf", trim: "#ffffff", metal: true, thick: 1.15 },
};

/** A putter in the bat hand's frame: grip, shaft and a blade head. */
function makePutter(batHand: 1 | -1, id?: PutterId) {
  const look = (id && PUTTERS[id]) || PUTTER_LOOK;
  const shine = look.metal ? 0.7 : 0.3;
  const thick = 0.008 * (look.thick ?? 1);
  const g = new THREE.Group();
  const grip = golfGrips().low;
  // The middle of the lower hand's grip, in the hand joint's frame (as body.ts places the hand round a bat's handle).
  g.position.set(-batHand * grip.wrist.x, -grip.wrist.y, -grip.wrist.z);
  const mat = (color: string, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.35 : 0.8, metalness: metal });
  const gripMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.28, 12), mat(look.grip));
  gripMesh.position.y = -PUTTER.top + 0.14;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, PUTTER.low - 0.05, 8), mat(look.shaft, shine));
  shaft.position.y = 0.06 + (PUTTER.low - 0.05) / 2 - 0.03;
  // The head: a rounded blade out from the shaft at its heel to its toe, away from the golfer
  // (the putter's +x, or −x for a left-hander), its face toward +z; turned so its sole lies flat at address.
  const head = new THREE.Group();
  head.position.y = PUTTER.low;
  head.rotation.z = batHand * PUTTER.lie;
  const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, PUTTER.head, 8, 18).rotateZ(Math.PI / 2), mat(look.head, shine));
  blade.scale.set(1, 1, 0.8);
  const line = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.005, 0.032), mat("#ffffff"));
  // On top (the putter's y runs down the shaft), at the middle of the blade, pointing at the target.
  line.position.y = -0.025;
  blade.position.x = line.position.x = batHand * PUTTER.heel;
  // A pale milled face, and brass where the shaft goes in and at the end of the grip.
  const face = new THREE.Mesh(new THREE.BoxGeometry(PUTTER.head * 0.8, 0.03, 0.004), mat(look.face, 0.3));
  face.position.set(batHand * PUTTER.heel, 0, 0.0205);
  head.add(blade, line, face);
  const brass = mat(look.trim, 0.2);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(thick + 0.0035, thick + 0.0035, 0.035, 12), brass);
  ferrule.position.y = PUTTER.low - 0.045;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.012, 12), brass);
  collar.position.y = -PUTTER.top + 0.285;
  g.add(gripMesh, shaft, ferrule, collar, head);
  if (look.bands) {
    const paint = mat(look.bands);
    for (let y = 0.16; y < PUTTER.low - 0.08; y += 0.07) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(thick * 1.06, thick * 1.06, 0.03, 10), paint);
      band.position.y = y;
      g.add(band);
    }
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** A golfer in the course's toon shading, putter in hand; freed when the look changes or whatever draws it goes. */
export function useToonGolfer(look: GolferLook) {
  const golfer = useMemo(() => {
    const g = buildGolfer(look, 1);
    const putter = makePutter(g.rig.batHand, look.putter);
    g.rig.arm.hand.add(putter);
    const real = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("shading") === "real";
    const swapped = new Map<THREE.Material, THREE.Material>();
    const swap = (m: THREE.Material) => {
      if (real) return m;
      if (!swapped.has(m)) swapped.set(m, toToon(m));
      return swapped.get(m)!;
    };
    g.avatar.group.traverse((o) => {
      o.castShadow = true;
      o.frustumCulled = false;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
    });
    // Materials made here (the toon copies and the putter's), freed with the golfer.
    const own = [...swapped.values()];
    putter.traverse((o) => (o as THREE.Mesh).isMesh && own.push((o as THREE.Mesh).material as THREE.Material));
    // See-through while you take aim, so the golfer never stands in the way of the line.
    const clothed = own.map((m) => ({ m, transparent: m.transparent, opacity: m.opacity }));
    let faded = 1;
    const fade = (k: number) => {
      if (Math.abs(k - faded) < 0.004) return;
      const was = faded < 0.999;
      faded = k;
      for (const c of clothed) {
        c.m.opacity = c.opacity * k;
        if (was !== k < 0.999) {
          c.m.transparent = c.transparent || k < 0.999;
          c.m.needsUpdate = true;
        }
      }
    };
    return { ...g, fade, dispose: () => own.forEach((m) => m.dispose()) };
  }, [look]);
  useEffect(
    () => () => {
      golfer.avatar.dispose();
      golfer.dispose();
    },
    [golfer],
  );
  return golfer;
}

export default function Golfer({ look = DEFAULT_LOOK }: { look?: GolferLook }) {
  const root = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);

  const golfer = useToonGolfer(look);
  // Test hook: the golfer's avatar and rig, for tests that look at the joints.
  useEffect(() => {
    (window as unknown as { __golfer?: unknown }).__golfer = golfer;
  }, [golfer]);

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
    routine: "salute" as CelebrationName,
    fade: 1,
    /** How far up each foot is standing (m). */
    steps: [0, 0] as [number, number],
  });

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

  const tmp = useMemo(() => ({ gaze: new THREE.Vector3(), ground: new THREE.Vector3() }), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const a = anim.current;
    const g = useGame.getState();
    const b = gameRefs.ball;
    if (!root.current || !turn.current) return;
    const { avatar, rig } = golfer;
    const s = rig.batHand;
    const k = SCALE * avatar.group.scale.x;

    // --- Where to stand and which way to face ---
    if (b && b.isEnabled() && (g.phase === "ready" || g.phase === "aiming" || g.phase === "handover" || g.phase === "effect")) {
      const t = b.translation();
      a.anchored.set(t.x, t.y - BALL_RADIUS, t.z);
      if (a.mode !== "address") {
        a.mode = "address";
        a.appear = 0;
      }
      // Aim direction: the drag while aiming, otherwise where the camera looks.
      const dx = gameRefs.aim ? gameRefs.aim.x : gameRefs.aimDir.x;
      const dz = gameRefs.aim ? gameRefs.aim.z : gameRefs.aimDir.z;
      // The heading frame's +x must point along the aim.
      const want = Math.atan2(-dz, dx);
      let diff = want - a.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      a.heading += diff * (1 - Math.exp(-dt * 14));
    }

    const holedNow = g.lastHoled && g.lastHoled.player === g.current && g.lastHoled.id !== a.celebratedId;
    if (holedNow && g.lastHoled) {
      a.celebratedId = g.lastHoled.id;
      a.routine = pickCelebration(g.lastHoled.strokes, g.hole.par);
      // Pop up behind the cup, facing the camera, to celebrate.
      a.mode = "celebrate";
      a.timer = 0;
      a.appear = 0;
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

    // Visibility: vanish shortly after the hit, reappear at the ball.
    if (a.mode === "follow") a.timer += dt;
    const visible = a.mode !== "follow" || a.timer < 0.45;
    root.current.visible = visible;
    const popIn = a.mode === "address" || a.mode === "celebrate" ? Math.min(1, a.appear + dt * 5) : 1;
    a.appear = visible ? popIn : 0;
    root.current.scale.setScalar(SCALE * (0.6 + 0.4 * easeOutBack(a.appear)));

    // Fades back as you draw the club, and is solid again for the hit.
    const aiming = a.mode === "address" && (g.phase === "aiming" || (g.phase === "ready" && !!gameRefs.aim));
    let solid = aiming ? AIM_FADE : 1;
    // (And fainter while they're stood in front of the cup or the short cut, on the tee.)
    if (!aiming && a.mode === "address" && g.phase === "ready" && g.hole.inSight && (g.balls[g.current]?.strokes ?? 0) === 0) {
      const [cx, cz] = [camera.position.x, camera.position.z];
      const [gx, gz] = [root.current.position.x - cx, root.current.position.z - cz];
      const near = Math.hypot(gx, gz);
      for (const [x, , z] of g.hole.inSight) {
        const [dx, dz] = [x - cx, z - cz];
        const l = Math.hypot(dx, dz) || 1;
        // How far to one side of them you're looking past.
        if (l > near && (gx * dx + gz * dz) / l > 0 && Math.abs(gx * dz - gz * dx) / l < 0.75) solid = SIGHT_FADE;
      }
    }
    a.fade += (solid - a.fade) * (1 - Math.exp(-dt * 9));
    if (solid === 1 && a.fade > 0.99) a.fade = 1;
    golfer.fade(a.fade);

    // --- Swing ---
    // Somebody else's putt online: the same swing, but the ball's theirs to hit.
    if (a.mode === "address" && g.phase === "swinging" && watching(g)) {
      a.shot = { ...gameRefs.aimDir, power: remote.shot };
      a.fired = true;
      a.mode = "downswing";
    }
    let target = a.angle;
    let rate = 12;
    if (a.mode === "address") {
      target = g.phase === "aiming" ? -(0.12 + (gameRefs.aim?.power ?? 0) * 0.95) : 0;
      rate = 10;
    } else if (a.mode === "downswing" && a.shot) {
      // Accelerate through the ball.
      a.angle += dt * (6 + a.shot.power * 10);
      if (!a.fired && a.angle >= 0) {
        if (b?.isEnabled() && gameRefs.shoot) {
          a.fired = true;
          gameRefs.shoot(a.shot.x, a.shot.z, a.shot.power);
          // A shot that didn't come off hands the turn back, rather than leaving it stuck mid-swing.
          if (useGame.getState().phase === "swinging") useGame.getState().setPhase("ready");
        } else a.angle = 0; // The ball is still loading in: wait for it, or the shot would be lost.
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

    // Test hook: window.__golferPose = { swing } holds the stroke at an angle, { routine, t } a celebration at a moment,
    // { heading } the way the golfer faces (rad; window.__golferHeading reads it back).
    const w = window as unknown as { __golferPose?: { swing?: number; routine?: CelebrationName; t?: number; heading?: number }; __golferHeading?: number };
    const hold = w.__golferPose;
    if (hold?.swing !== undefined) a.angle = hold.swing;
    if (hold?.heading !== undefined) a.heading = hold.heading;
    if (hold?.routine) {
      a.mode = "celebrate";
      a.routine = hold.routine;
      a.timer = (hold.t ?? 0) - dt;
      a.appear = 1;
      a.anchored.set(g.hole.cup[0], g.hole.cup[1], g.hole.cup[2]);
      a.heading = hold.heading ?? Math.atan2(camera.position.x - g.hole.cup[0], camera.position.z - g.hole.cup[2]);
    }
    if (hold) w.__golferHeading = a.heading;

    // --- Pose ---
    const celebrating = a.mode === "celebrate";
    // A left-hander addresses the ball from the other side, facing the other way.
    const flip = !celebrating && s < 0;
    root.current.rotation.y = a.heading;
    let spin = 0;
    if (celebrating) {
      a.timer += dt;
      tmp.gaze.copy(camera.position);
      tmp.ground.set(0, 0, -1.2).applyMatrix4(avatar.group.matrixWorld);
      const r = CELEBRATIONS[a.routine](a.timer, tmp.gaze, tmp.ground);
      rig.pose(r.pose, dt);
      spin = r.spin;
    } else {
      // Watch the ball: at address and as it rolls away.
      const gaze = b ? tmp.gaze.set(b.translation().x, b.translation().y, b.translation().z) : null;
      // With the ball up against a wall, a foot goes up on it rather than into it.
      const back = -BALL_AT.z * k * (flip ? -1 : 1) - 0.12 * (flip ? -1 : 1);
      for (const i of [0, 1] as const) {
        const along = (i ? 0.21 : -0.21) * k * (flip ? 1 : -1);
        const x = a.anchored.x - Math.sin(a.heading) * back + Math.cos(a.heading) * along;
        const z = a.anchored.z - Math.cos(a.heading) * back - Math.sin(a.heading) * along;
        const want = rig.seated ? 0 : stepAt(g.hole, x, a.anchored.y, z) / k;
        a.steps[i] += (want - a.steps[i]) * (1 - Math.exp(-dt * 14));
      }
      rig.pose(address(a.angle * SWING, BALL_RADIUS / k, gaze, rig.seated, a.steps), dt);
    }
    turn.current.rotation.y = (flip ? 0 : Math.PI) + spin;
    // The ball (or the cup) sits in front of the feet.
    const ahead = -BALL_AT.z * k * (flip ? -1 : 1);
    const fx = Math.sin(a.heading);
    const fz = Math.cos(a.heading);
    root.current.position.set(a.anchored.x - fx * ahead, a.anchored.y, a.anchored.z - fz * ahead);
    avatar.posed();
  });

  return (
    <group ref={root} userData={{ noCam: true }}>
      <group ref={turn}>
        <primitive object={golfer.avatar.group} />
      </group>
    </group>
  );
}
