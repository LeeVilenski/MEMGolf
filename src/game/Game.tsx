"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Physics, useRapier } from "@react-three/rapier";
import Course, { holeBox } from "./Course";
import { neighbourLayout, type Neighbour } from "./neighbours";
import Ball, { TurnReferee } from "./Ball";
import { Crates, PowerFx } from "./PowerFx";
import CpuController from "./ai/CpuController";
import Extras from "./Extras";
import AceShow from "./AceShow";
import Bursts from "./Bursts";
import Confetti from "./Confetti";
import { loadSavedPlayers } from "./players";
import { readTestLink } from "./testLink";
import { sceneFor } from "./ambience";
import { KeyAim } from "./KeyAim";
import { watchBadges } from "./badges";
import { watchRound } from "./savedRound";
import CameraRig, { CameraShake, SeeThrough } from "./CameraRig";
import Quality from "./Quality";
import { StillLife } from "./Static";
import Hud from "./Hud";
import Golfer from "./Golfer";
import { Clouds, SkyDome, isNight, type SkyExtras } from "./Scenery";
import { AimArrow, AimControls } from "./AimControls";
import { LastLine, ReplayBalls, ReplayRecorder } from "./Replay";
import { useGame } from "./store";
import { watching } from "./online/role";
import { gameRefs } from "./refs";
import type { HoleDef } from "./holes/types";
import Edges from "./Edges";
import Weather from "./Weather";
import GhostBall from "./GhostBall";
import { watchGhosts } from "./ghosts";
import { gravityOf } from "./twists";
import { GRAVITY, PHYSICS_STEP, SLOW_MO } from "./constants";
import { skyLook, type SkyLook } from "./timeOfDay";
import { addShake, buzz, play, setPlace } from "./sfx";
import RollSound from "./RollSound";
import PubRoom from "./pub/PubRoom";
import PubExtras from "./pub/Extras";
import { BeerGarden } from "./pub/areas/garden";
import Estate from "./haunted/Estate";
import Rooms from "./haunted/Rooms";
import Below from "./haunted/Below";
import Hidden from "./haunted/Hidden";
import { dawn } from "./haunted/fx";
import High from "./haunted/High";
import { hauntLook } from "./haunted/look";
import { Heel } from "./island/Heel";
import Island from "./island/Island";
import { islandLive } from "./island/fx";
import { islandLook } from "./island/look";
import Theatre from "./theatre/Theatre";
import { theatreFx } from "./theatre/fx";
import { outside, theatreLook } from "./theatre/look";
import Hotel from "./hotel/Hotel";
import { hotelLive } from "./hotel/fx";
import { hotelLook } from "./hotel/look";
import Station from "./space/Station";
import { spaceLive } from "./space/fx";
import { spaceLook } from "./space/look";
import { pubLook, type PubLook } from "./pub/time";
import { COURSES } from "./holes/courses";

/**
 * In slow motion the physics' own stepping is paused and this steps it instead,
 * at SLOW_MO of the time that has passed.
 */
function SlowMoStepper() {
  const { step } = useRapier();
  useFrame((_, dt) => {
    if (useGame.getState().slowMo) step(Math.min(dt, 0.1) * SLOW_MO);
  });
  return null;
}

/** Sun that keeps the current hole inside its shadow camera. */
function SunLight({ dim = false, look }: { dim?: boolean; look: SkyLook }) {
  const hole = useGame((s) => s.hole);
  const light = useRef<THREE.DirectionalLight>(null);
  const box = useMemo(() => holeBox(hole), [hole]);
  const cx = (box.x1 + box.x2) / 2;
  const cz = (box.z1 + box.z2) / 2;
  const half = Math.max(box.x2 - box.x1, box.z2 - box.z1) / 2 + 6;
  useEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(cx, 0, cz);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.updateProjectionMatrix();
  }, [cx, cz, half]);
  return (
    <directionalLight
      ref={light}
      position={dim ? [cx + 18, 26, cz + 10] : [cx + look.sunOffset[0], look.sunOffset[1], cz + look.sunOffset[2]]}
      color={dim ? "#ffffff" : look.sun}
      intensity={dim ? 0.9 : look.sunIntensity}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-near={1}
      shadow-camera-far={90}
      shadow-bias={-0.0005}
    />
  );
}

/**
 * Thick fog rolls in around a fogged player's ball: the course a few steps
 * away disappears, so they have to remember the line.
 */
function SceneFog({ colour, indoor = false, near, far, sunrise }: { colour: string; sunrise?: string; indoor?: boolean; near?: number; far?: number }) {
  const scene = useThree((s) => s.scene);
  const open = useMemo(() => ({ near: near ?? (indoor ? 45 : 70), far: far ?? (indoor ? 190 : 220), colour: new THREE.Color(colour) }), [colour, indoor, near, far]);
  // Underground: the dark closes in a little way off.
  const mine = useMemo(() => ({ near: 14, far: 48, colour: new THREE.Color(MINE_DARK) }), []);
  const thick = useMemo(() => ({ near: 3.5, far: 9, colour: new THREE.Color("#dfe4ea") }), []);
  const gold = useMemo(() => (sunrise ? new THREE.Color(sunrise) : null), [sunrise]);
  const k = useRef(0);
  useFrame((_, dt) => {
    const fog = scene.fog as THREE.Fog | null;
    if (!fog) return;
    const g = useGame.getState();
    const clear = g.hole.setting === "mine" ? mine : open;
    const want = (g.effects[g.current]?.fogged || g.twist?.id === "souper") && !watching(g) && !g.overview && !g.flyover && g.phase !== "holeDone" && g.phase !== "menu" ? 1 : 0;
    k.current += (want - k.current) * (1 - Math.exp(-dt * 3));
    const e = k.current;
    // Interpolate in log space so the wall of fog closes in smoothly.
    // (All the way round, it has to be thin enough to play in.)
    const { near: tn, far: tf } = g.effects[g.current]?.fogged ? thick : { near: 4, far: 15 };
    fog.near = Math.exp(Math.log(clear.near) * (1 - e) + Math.log(tn) * e);
    fog.far = Math.exp(Math.log(clear.far) * (1 - e) + Math.log(tf) * e);
    fog.color.copy(clear.colour);
    // (On the last hole it goes gold with the sky.)
    if (gold) fog.color.lerp(gold, dawn.k);
    fog.color.lerp(thick.colour, e);
  });
  return null;
}

const MINE_DARK = "#1d140e";

/** Sounds, buzzes and shakes for the power-ups (the store announces each one as an `fx`). */
function SfxEvents() {
  useEffect(
    () =>
      useGame.subscribe((s, prev) => {
        const f = s.fx;
        if (!f || f === prev.fx) return;
        switch (f.kind) {
          case "bomb":
            play("bang");
            addShake(0.35);
            buzz([60, 40, 90]);
            break;
          case "lightning":
            play("zap");
            addShake(0.12);
            buzz([20, 30, 20]);
            break;
          case "pickup":
            play("pickup");
            buzz(15);
            break;
          case "blocked":
            play("knock", 0.6);
            break;
          default:
            // Swap, rewind, freeze, fog.
            play("whoosh");
            buzz(12);
        }
      }),
    [],
  );
  return null;
}

/**
 * The holes either side, as scenery. They get a paused physics world of their
 * own while they're built, so their walls and floors can never touch a ball,
 * and are then baked into a few still meshes (and cost next to nothing).
 */
function NeighbourHoles({ around }: { around: Neighbour[] }) {
  if (around.length === 0) return null;
  return (
    <StillLife>
      <Physics paused>
        {around.map((n) => (
          <group key={n.hole.id} position={n.offset}>
            <Course hole={n.hole} showcase />
          </group>
        ))}
      </Physics>
    </StillLife>
  );
}

/** What's up in the sky over this hole. */
function heavens(hole: HoleDef, sky: SkyLook): SkyExtras {
  if (hole.course === "space") return { deep: true };
  const night = isNight(sky.top);
  return {
    // (The island has a sun of its own, and there isn't one at night.)
    sun: night || hole.course === "island" ? undefined : sky.sunOffset,
    glare: sky.sun,
    wisps: sky.cloud,
    stars: night ? 1 : 0,
    hills: hole.course === "wild-west" ? (sky.time === "sunset" ? "#6a3c5e" : "#a8644a") : undefined,
  };
}

export default function Game() {
  const hole = useGame((s) => s.hole);
  const slowMo = useGame((s) => s.slowMo);
  const twist = useGame((s) => s.twist);
  // (What's next door is what's there on its own course, whatever order the holes are being played in.)
  const around = useMemo(() => {
    const home = COURSES[hole.course].holes;
    return neighbourLayout(home, home.indexOf(hole));
  }, [hole]);
  const mine = hole.setting === "mine";
  // (Aboard ship it's everything else that rolls.)
  const afloat = hole.pieces.some((p) => p.kind === "shipdeck");

  const playerCount = useGame((s) => s.players.length);
  const look = useGame((s) => s.players[s.current]?.look);
  const pub = hole.course === "pub";
  const haunted = hole.course === "haunted" ? hauntLook(hole) : null;
  const island = hole.course === "island" ? islandLook(hole) : null;
  const theatre = hole.course === "theatre" ? theatreLook(hole) : null;
  const space = hole.course === "space" ? spaceLook(hole) : null;
  const hotel = hole.course === "hotel" ? hotelLook(hole) : null;
  const sky: SkyLook = hotel ?? theatre ?? space ?? island ?? haunted ?? (pub ? pubLook(hole.number) : skyLook(hole.number));

  useEffect(watchRound, []);
  useEffect(watchBadges, []);
  useEffect(watchGhosts, []);
  useEffect(() => setPlace(sceneFor(hole), hole.course), [hole]);

  // Handy hooks for testing: ?hole=N jumps straight into a hole, ?players=N with N players (see testLink.ts).
  useEffect(() => {
    const link = readTestLink(window.location.search, loadSavedPlayers());
    if (link.course) useGame.getState().setCourse(link.course);
    if (link.players) {
      useGame.getState().startGame(link.players);
      if (link.hole) useGame.getState().goToHole(link.hole - 1);
    }
    (window as unknown as { __memgolf: unknown }).__memgolf = { refs: gameRefs, store: useGame, isle: islandLive, house: theatreFx, space: spaceLive, hotel: hotelLive };
  }, []);

  return (
    <div className="game-root">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 55, near: 0.1, far: 400, position: [0, 6, 16] }}
        gl={{ antialias: true }}
        onCreated={({ gl, scene, camera }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          // For scripts/perf-audit.mjs.
          (window as unknown as { __memgolfGl: unknown }).__memgolfGl = { gl, scene, camera };
        }}
      >
        <color attach="background" args={[mine ? MINE_DARK : sky.fog]} />
        <fog attach="fog" args={[sky.fog, 70, 220]} />
        <SceneFog colour={sky.fog} indoor={pub} near={(haunted ?? theatre)?.fogNear} far={(haunted ?? theatre)?.fogFar} sunrise={haunted?.dawn?.fog} />
        {!mine && !pub && !haunted && (!theatre || outside(hole)) && (
          <Heel on={afloat}>
            <SkyDome top={sky.top} horizon={sky.horizon} {...heavens(hole, sky)} />
          </Heel>
        )}
        {!mine && !pub && !haunted && (!theatre || outside(hole)) && !space && <Clouds colour={sky.cloud} glow={sky.cloudGlow} />}
        {haunted && hole.setting !== "manor" && <Estate key={`estate-${hole.id}`} hole={hole} />}
        {haunted && hole.throughRoom && hole.number < 10 && <Rooms key={`rooms-${hole.id}`} hole={hole} />}
        {haunted && hole.throughRoom && hole.storey === -1 && <Below key={`below-${hole.id}`} hole={hole} />}
        {haunted && hole.throughRoom && hole.number > 12 && hole.number < 16 && <Hidden key={`hidden-${hole.id}`} hole={hole} />}
        {haunted && hole.throughRoom && hole.number > 15 && <High key={`high-${hole.id}`} hole={hole} />}
        {island && (
          <Heel on={afloat}>
            <Island hole={hole} look={island} />
          </Heel>
        )}
        {theatre && <Theatre key={`theatre-${hole.id}`} hole={hole} />}
        {space && <Station hole={hole} />}
        {hotel && <Hotel hole={hole} />}
        {pub && !hole.outdoors && <PubRoom key={hole.id} hole={hole} look={sky as PubLook} />}
        {pub && <PubExtras key={`x${hole.id}`} hole={hole} />}
        {pub && hole.outdoors && <BeerGarden key={hole.id} hole={hole} look={sky as PubLook} />}
        <hemisphereLight
          key={mine ? "mine" : haunted || island || theatre || space || hotel ? `sun-${hole.id}` : sky.time}
          args={mine ? ["#ffd9a8", "#3a2516", 0.55] : [sky.hemiSky, sky.hemiGround, sky.hemiIntensity]}
        />
        <SunLight dim={mine} look={sky} />
        <SfxEvents />
        <RollSound />

        <Suspense fallback={null}>
          <Physics gravity={[0, GRAVITY * gravityOf(twist, hole), 0]} timeStep={PHYSICS_STEP} interpolate paused={slowMo}>
            <SlowMoStepper />
            <Course key={hole.id} hole={hole} around={around} />
            {Array.from({ length: playerCount }, (_, i) => (
              <Ball key={i} player={i} />
            ))}
            <TurnReferee />
            <Crates />
            <Extras />
            <CpuController />
            <PowerFx />
          </Physics>
          <Heel key={`heel-${hole.id}`} on={afloat}>
            <NeighbourHoles key={hole.id} around={around} />
          </Heel>
        </Suspense>

        <Golfer look={look} />
        <Confetti />
        <Bursts />
        <AceShow />
        <GhostBall />
        <Edges hole={hole} />
        <Weather look={sky} />
        <AimArrow />
        <ReplayRecorder />
        <ReplayBalls />
        <LastLine />
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={3}
          maxDistance={28}
          maxPolarAngle={Math.PI * 0.46}
          touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        />
        <KeyAim />
        <CameraRig />
        <Quality hole={hole.id} />
        <CameraShake />
        <SeeThrough />
        <AimControls />
      </Canvas>
      <Hud />
    </div>
  );
}
