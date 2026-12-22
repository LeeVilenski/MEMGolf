"use client";

// Dressing for holes 7 to 9: the games room on a lazy afternoon. A pool table
// mid-game, a full-size snooker table with a little crowd on stools, and the
// dusty floor underneath it all, where the pub dog sleeps.
import { useMemo } from "react";
import type { DressingProps } from "./index";
import { toon, toonMap } from "../../materials";
import { canvasTexture } from "../../textures";
import { Chalkboard, HideInOverview, Pint, PubTable, Regular, Stool } from "../Props";
import { oakTexture } from "../textures";
import { GAMES_PROPS, POOL_TABLE, SNOOKER_TABLE } from "../../holes/pub/games";
import { realRailMid, realRailTop } from "../../holes/pub/realTable";
import { asStatic } from "../../Static";

type V3 = [number, number, number];

/** A cube of blue cue chalk. */
function ChalkView({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.2, 0]} material={toon("#2f6fb0")} castShadow>
        <boxGeometry args={[0.42, 0.4, 0.42]} />
      </mesh>
      <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#7fb2e6")}>
        <circleGeometry args={[0.13, 10]} />
      </mesh>
    </group>
  );
}

/** A coin lying flat (a 50p booking the next game, a lost pound). */
function Coin({ at, gold = false, r = 0.55, tilt = 0 }: { at: V3; gold?: boolean; r?: number; tilt?: number }) {
  return (
    <mesh position={at} rotation={[tilt, 0, 0]} material={toon(gold ? "#d8b240" : "#c9ccd2")} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, 0.09, gold ? 12 : 7]} />
    </mesh>
  );
}

/** Cues standing in a rack (a free-standing floor rack, as tall as a man). */
function CueRackView({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  const wood = toonMap(oakTexture());
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.3, 0]} material={wood} castShadow>
        <boxGeometry args={[6, 0.6, 1.4]} />
      </mesh>
      <mesh position={[0, 9.5, -0.3]} material={wood} castShadow>
        <boxGeometry args={[6, 0.5, 0.8]} />
      </mesh>
      {[-2.8, 2.8].map((x) => (
        <mesh key={x} position={[x, 5, -0.5]} material={wood} castShadow>
          <boxGeometry args={[0.4, 10, 0.4]} />
        </mesh>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[-2.2 + i * 0.73, 6.2, 0]} rotation={[0.04 * ((i % 3) - 1), 0, 0.02 * (i - 3)]} material={toon(i % 2 ? "#d9b77a" : "#c8a060")} castShadow>
          <cylinderGeometry args={[0.07, 0.17, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
}

/** The snooker scoreboard on its stand: two rows of beads and sliding pointers. */
function ScoreboardView({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  const face = useMemo(
    () =>
      toonMap(
        canvasTexture("pub:scoreboard", 256, 160, (ctx) => {
          ctx.fillStyle = "#3a1d0e";
          ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = "#efe2bf";
          ctx.font = "bold 22px Georgia, serif";
          ctx.textAlign = "center";
          ctx.fillText("SNOOKER", 128, 26);
          for (let row = 0; row < 2; row++) {
            ctx.fillStyle = "#1c0e06";
            ctx.fillRect(18, 52 + row * 52, 220, 10);
            for (let i = 0; i < 20; i++) {
              ctx.fillStyle = i < (row ? 7 : 12) ? "#e6d3a2" : "#8a5a32";
              ctx.beginPath();
              ctx.arc(26 + i * 10.8, 57 + row * 52, 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = "#e2b33c";
            ctx.fillRect(30 + (row ? 96 : 140), 70 + row * 52, 18, 8);
          }
        }),
      ),
    [],
  );
  const wood = toon("#2b170b");
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 5, 0]} material={wood} castShadow>
          <boxGeometry args={[0.4, 10, 0.4]} />
        </mesh>
      ))}
      <mesh position={[0, 11, 0]} castShadow>
        <boxGeometry args={[6.6, 4.2, 0.46]} />
        <meshToonMaterial attach="material-0" color="#3a1d0e" />
        <meshToonMaterial attach="material-1" color="#3a1d0e" />
        <meshToonMaterial attach="material-2" color="#3a1d0e" />
        <meshToonMaterial attach="material-3" color="#3a1d0e" />
        <primitive object={face} attach="material-4" />
        <meshToonMaterial attach="material-5" color="#3a1d0e" />
      </mesh>
    </group>
  );
}

/** The referee's white gloves, left on the rail. */
function GlovesView({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      {[0, 0.9].map((z, i) => (
        <group key={i} position={[i * 0.3, 0.08 + i * 0.12, z]} rotation={[0, i * 0.5, 0]}>
          <mesh material={toon("#f6f4ee")} castShadow>
            <boxGeometry args={[1.1, 0.16, 0.7]} />
          </mesh>
          {[0, 1, 2, 3].map((f) => (
            <mesh key={f} position={[0.75, 0, -0.27 + f * 0.18]} material={toon("#f6f4ee")}>
              <boxGeometry args={[0.45, 0.14, 0.13]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** A long cue case leaning on the wall. */
function CueCaseView({ at, rotation = 0, colour = "#1c1c22" }: { at: V3; rotation?: number; colour?: string }) {
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      <mesh position={[0, 6, 0.9]} rotation={[0.15, 0, 0]} material={toon(colour)} castShadow>
        <cylinderGeometry args={[0.45, 0.55, 12.2, 10]} />
      </mesh>
      <mesh position={[0, 12.05, 0]} rotation={[0.15, 0, 0]} material={toon("#c9a640")}>
        <cylinderGeometry args={[0.47, 0.47, 0.3, 10]} />
      </mesh>
    </group>
  );
}

/**
 * A plastic beer crate: four walls with hand-holes and ribs, a brewery panel on
 * the side. Upturned (the kicker): its solid base on top, with drain holes.
 * Upright (empties): open, with dividers and the necks of the empties showing.
 */
function CrateView({ at, size, rotation = 0, colour = "#b8342a", upturned = false }: { at: V3; size: V3; rotation?: number; colour?: string; upturned?: boolean }) {
  const [w, h, d] = size;
  const body = toon(colour);
  const dark = toon("#1a0a08");
  const wall = 0.07;
  const label = useMemo(
    () =>
      canvasTexture(`crate:${colour}`, 256, 96, (ctx) => {
        ctx.fillStyle = "#f1e6c8";
        ctx.fillRect(0, 0, 256, 96);
        ctx.fillStyle = colour;
        ctx.font = "bold 38px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("PHEASANT", 128, 52);
        ctx.font = "bold 22px Georgia, serif";
        ctx.fillText("ALES · EST. 1781", 128, 84);
      }),
    [colour],
  );
  const bottles = upturned ? [] : Array.from({ length: 12 }, (_, i) => [((i % 4) - 1.5) * (w / 4), (Math.floor(i / 4) - 1) * (d / 3)] as const);
  return (
    <group position={at} rotation={[0, rotation, 0]}>
      {/* the four walls */}
      {[-1, 1].map((k) => (
        <group key={`x${k}`}>
          <mesh position={[0, h / 2, (k * (d - wall)) / 2]} material={body} castShadow receiveShadow>
            <boxGeometry args={[w, h, wall]} />
          </mesh>
          <mesh position={[(k * (w - wall)) / 2, h / 2, 0]} material={body} castShadow receiveShadow>
            <boxGeometry args={[wall, h, d - wall * 2]} />
          </mesh>
          {/* hand-holes near the top of the short ends (the bottom, upturned) */}
          <mesh position={[(k * w) / 2 + k * 0.006, upturned ? h * 0.22 : h * 0.78, 0]} material={dark}>
            <boxGeometry args={[0.02, h * 0.13, d * 0.38]} />
          </mesh>
          {/* the brewery's panel on the long sides */}
          <mesh position={[0, h * 0.48, (k * d) / 2 + k * 0.01]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[w * 0.62, h * 0.3]} />
            <meshBasicMaterial map={label} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* ribs round the outside */}
      {[0.06, 0.94].map((k) => (
        <mesh key={k} position={[0, h * k, 0]} material={body}>
          <boxGeometry args={[w + 0.06, 0.1, d + 0.06]} />
        </mesh>
      ))}
      {[-0.25, 0.25].map((k) => (
        <mesh key={k} position={[w * k, h / 2, 0]} material={body}>
          <boxGeometry args={[0.07, h * 0.86, d + 0.04]} />
        </mesh>
      ))}
      {upturned ? (
        <group position={[0, h - 0.04, 0]}>
          {/* the base, now on top, with its grid of drain holes */}
          <mesh material={body} receiveShadow>
            <boxGeometry args={[w - 0.02, 0.08, d - 0.02]} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[((i % 4) - 1.5) * (w / 4.4), 0.045, (Math.floor(i / 4) - 1) * (d / 3.4)]} rotation={[-Math.PI / 2, 0, 0]} material={dark}>
              <planeGeometry args={[w * 0.12, d * 0.13]} />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          <mesh position={[0, 0.04, 0]} material={body}>
            <boxGeometry args={[w - 0.02, 0.08, d - 0.02]} />
          </mesh>
          {/* dividers */}
          {[-0.25, 0, 0.25].map((k) => (
            <mesh key={`dx${k}`} position={[w * k, h * 0.4, 0]} material={body}>
              <boxGeometry args={[0.04, h * 0.7, d - 0.1]} />
            </mesh>
          ))}
          {[-1 / 6, 1 / 6].map((k) => (
            <mesh key={`dz${k}`} position={[0, h * 0.4, d * k]} material={body}>
              <boxGeometry args={[w - 0.1, h * 0.7, 0.04]} />
            </mesh>
          ))}
          {/* the empties: brown bottles, necks up */}
          {bottles.map(([bx, bz], i) => (
            <group key={i} position={[bx, 0, bz]}>
              <mesh position={[0, h * 0.5, 0]} material={toon(i % 5 === 2 ? "#2f5a2a" : "#5a2f12")}>
                <cylinderGeometry args={[w * 0.09, w * 0.09, h * 0.9, 10]} />
              </mesh>
              <mesh position={[0, h * 1.02, 0]} material={toon(i % 5 === 2 ? "#2f5a2a" : "#5a2f12")}>
                <cylinderGeometry args={[w * 0.035, w * 0.08, h * 0.25, 8]} />
              </mesh>
              <mesh position={[0, h * 1.17, 0]} material={toon("#c9a13a")}>
                <cylinderGeometry args={[w * 0.04, w * 0.04, h * 0.05, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

/** A stack of three chairs, upside down on each other, as at closing time. */
function StackedChairsView({ x1, x2, z }: { x1: number; x2: number; z: number }) {
  const wood = toon("#4a2a14");
  const cx = (x1 + x2) / 2;
  const w = x2 - x1;
  return (
    <group position={[cx, 0, z]}>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[0, k * 1.7, 0]} rotation={[0, (k - 1) * 0.08, 0]}>
          <mesh position={[0, 1.2, 0]} material={wood} castShadow>
            <boxGeometry args={[w, 0.25, 1.3]} />
          </mesh>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.15), 0.6, sz * 0.5]} material={wood}>
                <boxGeometry args={[0.18, 1.2, 0.18]} />
              </mesh>
            )),
          )}
          <mesh position={[0, 2.5, -0.55]} material={wood} castShadow>
            <boxGeometry args={[w, 2.4, 0.18]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A dropped crisp: a curled, golden flake. */
function Crisp({ at, rotation = 0 }: { at: V3; rotation?: number }) {
  return (
    <mesh position={at} rotation={[0.2, rotation, 0.35]} scale={[1, 0.25, 0.75]} material={toon("#e9c25a")} castShadow>
      <sphereGeometry args={[0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
    </mesh>
  );
}

/** Chalk dust trodden into the boards. */
function Dust({ at, r }: { at: V3; r: number }) {
  return (
    <mesh position={[at[0], at[1] + 0.012, at[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[r, 14]} />
      <meshBasicMaterial color="#8fb8e6" transparent opacity={0.13} depthWrite={false} />
    </mesh>
  );
}

/** A little crowd on stools watching the snooker, pints in hand. */
function Onlookers({ spots }: { spots: { at: V3; face: number; coat: string }[] }) {
  return (
    <HideInOverview>
      {spots.map((s, i) => (
        <group key={i}>
          <Stool at={s.at} rotation={s.face} />
          <Regular at={[s.at[0], s.at[1] + 1.2, s.at[2]]} rotation={s.face} scale={0.95} coat={s.coat} seed={i + 3} />
        </group>
      ))}
    </HideInOverview>
  );
}

function PoolHole() {
  // On the rails of the shared table.
  const y = POOL_TABLE.at[1] + realRailTop(POOL_TABLE);
  return (
    <group>
      <Chalk at={[2.95, y, 6.75]} rotation={0.4} />
      <Pint at={[-3.5, y, 6.75]} scale={0.45} full={0.55} />
      <Coin at={[3.5, y + 0.05, -2.6]} />
      <Coin at={[3.5, y + 0.14, -2.4]} />
      <CueRack at={[-11, 0, -4]} rotation={Math.PI / 2} />
      <Chalkboard at={[9.5, 0, 6]} rotation={-0.5} text={"POOL\n50p\nwinner\nstays on"} scale={1.4} />
      <PubTable at={[11, 0, -9]} size={[7, 9, 7]} />
      <Pint at={[10, 9, -8.5]} scale={0.9} full={0.3} />
      <Pint at={[12, 9, -10]} scale={0.9} full={0.9} />
      <Onlookers
        spots={[
          { at: [13, 0, -3], face: -Math.PI / 2, coat: "#5c3c2c" },
          { at: [-14, 0, 5], face: Math.PI / 2, coat: "#2f4a3c" },
        ]}
      />
    </group>
  );
}

function SnookerHole() {
  // On the rails of the shared table.
  const y = SNOOKER_TABLE.at[1] + realRailTop(SNOOKER_TABLE);
  const rail = realRailMid(SNOOKER_TABLE);
  return (
    <group>
      <Gloves at={[rail, y, 1.5]} rotation={0.3} />
      <Chalk at={[-rail, y, -6]} />
      <Scoreboard at={[12, 0, -3]} rotation={-Math.PI / 2} />
      <CueCase at={[-11, 0, -9]} rotation={0.3} />
      <CueCase at={[-11.8, 0, -7.6]} rotation={0.2} colour="#5a1a1a" />
      <Onlookers
        spots={[
          { at: [14, 0, 7], face: -Math.PI / 2, coat: "#3c4a5c" },
          { at: [14, 0, 13], face: -Math.PI / 2 - 0.3, coat: "#6a4a2a" },
          { at: [-14, 0, -1], face: Math.PI / 2, coat: "#4a2e3c" },
          { at: [-12, 0, -16], face: Math.PI / 2 + 0.4, coat: "#2c3c2c" },
        ]}
      />
      <PubTable at={[-15, 0, 9]} size={[6, 9, 6]} />
      <Pint at={[-15, 9, 9]} scale={0.9} full={0.6} />
    </group>
  );
}

function FloorHole() {
  const p = GAMES_PROPS.hole9;
  const c = p.crates;
  const e = p.empties;
  const ex = (e.x1 + 6.4) / 2;
  return (
    <group>
      {/* the upturned crate the springy lid sits on (the plank itself is the course's strip) */}
      <Crate at={[c.pad[0], 0, c.pad[1] + 0.05]} size={[1.62, c.h - 0.01, 1.62]} rotation={c.yaw} upturned />
      {/* crates of empties against the right-hand wall, two high */}
      {[0, 1].map((k) => (
        <Crate key={k} at={[ex + k * 0.06, k * 1.27, e.z + k * 0.05]} size={[1.7, 1.25, e.d - 0.05]} rotation={k * 0.05} colour={k ? "#2f5a8a" : "#b8342a"} />
      ))}
      <StackedChairs x1={p.chairs.x1} x2={p.chairs.x2} z={p.chairs.z} />
      <HideInOverview>
        <Stool at={p.stool} rotation={0.4} />
      </HideInOverview>
      <Coin at={[-4.6, 0.05, 6.5]} gold r={0.6} />
      <Crisp at={[2.4, 0.08, 9.6]} rotation={0.6} />
      <Crisp at={[-1.9, 0.08, -7.6]} rotation={2.1} />
      <Dust at={[0.4, 0, 6.2]} r={0.9} />
      <Dust at={[-3.5, 0, -6.9]} r={1.2} />
      <Dust at={[3.2, 0, 10.8]} r={0.7} />
      <CueRack at={[-9.5, 0, 7]} rotation={Math.PI / 2} />
      <Onlookers spots={[{ at: [12.5, 0, 9], face: -Math.PI / 2 - 0.4, coat: "#5c2c2c" }]} />
    </group>
  );
}

export default function GamesDressing({ hole }: DressingProps) {
  if (hole.number === 7) return <PoolHole />;
  if (hole.number === 8) return <SnookerHole />;
  if (hole.number === 9) return <FloorHole />;
  return null;
}

// Furniture that never moves (see Static.tsx).
const Chalk = asStatic(ChalkView);
const CueRack = asStatic(CueRackView);
const Scoreboard = asStatic(ScoreboardView);
const Gloves = asStatic(GlovesView);
const CueCase = asStatic(CueCaseView);
const Crate = asStatic(CrateView);
const StackedChairs = asStatic(StackedChairsView);
