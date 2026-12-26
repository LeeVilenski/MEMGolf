"use client";

// Dressing for holes 1 to 3: the front door, the inglenook and the window seat
// in the snug. Daylight through leaded windows, the fire lit, one old regular
// asleep in his armchair.
import { useMemo } from "react";
import * as THREE from "three";
import type { DressingProps } from "./index";
import { toon, toonMap } from "../../materials";
import { canvasTexture, repeated } from "../../textures";
import { Armchair, Cat, Chalkboard, CoatStand, HideInOverview, HorseBrass, LogBasket, Pint, SnoozingRegular, UmbrellaStand } from "../Props";
import { Fire, LeadedWindow } from "../PubRoom";
import { brassTexture, flagstoneTexture, oakTexture, wainscotTexture } from "../textures";
import { DOOR_END, FRONT_PROPS, FRONT_WALL_Z } from "../../holes/pub/front";
import { DESERT_Y } from "../../constants";
import { asStatic } from "../../Static";

/** A tall panelled partition (local: runs along x from 0 to len, faces +z). */
function PartitionView({ len, height, holes = [] }: { len: number; height: number; holes?: { x: number; w: number; h: number }[] }) {
  const geom = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(len, 0), new THREE.Vector2(len, height), new THREE.Vector2(0, height)]);
    for (const o of holes)
      s.holes.push(new THREE.Path([new THREE.Vector2(o.x - o.w / 2, 0.02), new THREE.Vector2(o.x + o.w / 2, 0.02), new THREE.Vector2(o.x + o.w / 2, o.h), new THREE.Vector2(o.x - o.w / 2, o.h)]));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
    g.translate(0, 0, -0.15);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 2.2);
    return g;
  }, [len, height, holes]);
  const mat = useMemo(() => toonMap(repeated(wainscotTexture(), 1, 1)), []);
  return <mesh geometry={geom} material={mat} castShadow receiveShadow />;
}

/** The view out of the front door: the village green on a sunny lunchtime. */
function villageView() {
  return canvasTexture("pub-village-view", 768, 600, (c) => {
    const W = 768;
    const H = 600;
    const sky = c.createLinearGradient(0, 0, 0, H * 0.6);
    sky.addColorStop(0, "#8fc4f2");
    sky.addColorStop(1, "#e4f1fb");
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    // Clouds.
    c.fillStyle = "rgba(255,255,255,0.9)";
    for (const [x, y, r] of [[120, 90, 34], [160, 80, 44], [205, 95, 30], [520, 60, 30], [560, 52, 40], [600, 66, 28]])
      c.beginPath(), c.arc(x, y, r, 0, Math.PI * 2), c.fill();
    // Rolling hills far off.
    c.fillStyle = "#9cc07a";
    c.beginPath();
    c.moveTo(0, 300);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, 290 - Math.sin(x / 120) * 26 - Math.sin(x / 47) * 8);
    c.lineTo(W, H);
    c.lineTo(0, H);
    c.fill();
    // The church tower.
    c.fillStyle = "#b8ab92";
    c.fillRect(560, 170, 54, 140);
    c.beginPath();
    c.moveTo(552, 172);
    c.lineTo(587, 120);
    c.lineTo(622, 172);
    c.fillStyle = "#6b5a48";
    c.fill();
    // Cottages across the green: whitewash, black timbers, thatch or tile.
    const cottage = (x: number, w: number, roof: string) => {
      const y = 300;
      const h = 90;
      c.fillStyle = "#f4efe2";
      c.fillRect(x, y, w, h);
      c.strokeStyle = "#2a2018";
      c.lineWidth = 5;
      for (let k = x + 18; k < x + w; k += 36) c.beginPath(), c.moveTo(k, y), c.lineTo(k, y + h), c.stroke();
      c.beginPath(), c.moveTo(x, y + 45), c.lineTo(x + w, y + 45), c.stroke();
      c.fillStyle = roof;
      c.beginPath();
      c.moveTo(x - 12, y + 4);
      c.lineTo(x + w / 2, y - 60);
      c.lineTo(x + w + 12, y + 4);
      c.fill();
      c.fillStyle = "#3a5a78";
      for (let k = x + 26; k < x + w - 20; k += 54) c.fillRect(k, y + 56, 20, 22);
      c.fillStyle = "#5a3220";
      c.fillRect(x + w / 2 - 11, y + 52, 22, 38);
    };
    cottage(40, 170, "#c9a45a");
    cottage(250, 130, "#8a3a2a");
    cottage(410, 120, "#c9a45a");
    cottage(640, 140, "#8a3a2a");
    // The green, a hedge and the lane in front.
    c.fillStyle = "#6fae4a";
    c.fillRect(0, 390, W, 120);
    c.fillStyle = "#3e7a34";
    for (let x = -10; x < W; x += 28) c.beginPath(), c.arc(x, 392, 22, Math.PI, 0), c.fill();
    c.fillStyle = "#b9ad97";
    c.fillRect(0, 510, W, 90);
    // An oak on the green.
    c.fillStyle = "#5a3a22";
    c.fillRect(330, 330, 16, 90);
    c.fillStyle = "#4f8a3a";
    c.beginPath(), c.arc(338, 315, 52, 0, Math.PI * 2), c.fill();
  });
}

/** Bright daylight outside the front door: the lane, a low wall and the pub sign swinging. */
function Outside() {
  const W = FRONT_WALL_Z;
  const sky = useMemo(() => new THREE.MeshBasicMaterial({ map: villageView(), fog: false }), []);
  const cobbles = useMemo(() => {
    // Worn, rain-darkened setts: the lane shouldn't glare like a white slab behind the tee.
    return toonMap(repeated(flagstoneTexture(), 6, 2), "#6f675c");
  }, []);
  const verge = useMemo(() => toon("#4f7f3a"), []);
  return (
    <group>
      {/* The lane outside, below the step and beyond the front wall. */}
      <mesh position={[0, DESERT_Y + 0.01, W + 3.6]} rotation={[-Math.PI / 2, 0, 0]} material={cobbles} receiveShadow>
        <planeGeometry args={[30, 8]} />
      </mesh>
      {/* The grass verge across the lane. */}
      <mesh position={[0, DESERT_Y + 0.02, W + 7.9]} rotation={[-Math.PI / 2, 0, 0]} material={verge} receiveShadow>
        <planeGeometry args={[40, 2]} />
      </mesh>
      {/* The village green beyond, seen only through the open street door. */}
      <mesh position={[0, 8, W + 9]} rotation={[0, Math.PI, 0]} material={sky}>
        <planeGeometry args={[44, 26]} />
      </mesh>
      {/* The door frame in the front wall, and the street door swung back inside against it. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 9.7, 7, W]} material={toon("#24130a")} castShadow>
          <boxGeometry args={[0.8, 14.8, 1.4]} />
        </mesh>
      ))}
      <mesh position={[0, 14.4, W]} material={toon("#24130a")}>
        <boxGeometry args={[20.2, 1.4, 1.4]} />
      </mesh>
      <HideInOverview>
        <mesh position={[-13.6, 6.8, W - 0.6]} material={toonMap(oakTexture())} castShadow>
          <boxGeometry args={[7.6, 13.4, 0.5]} />
        </mesh>
        <mesh position={[-10.6, 6.6, W - 1]} material={toon("#d6a83e")}>
          <sphereGeometry args={[0.35, 10, 8]} />
        </mesh>
      </HideInOverview>
      {/* A muddy welly and a boot scraper by the step. */}
      <group position={[4.4, 0, 6.2]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 1.4, 0]} material={toon("#24402a")} castShadow>
          <cylinderGeometry args={[0.6, 0.65, 2.8, 12]} />
        </mesh>
        <mesh position={[0.5, 0.3, 0]} material={toon("#24402a")} castShadow>
          <boxGeometry args={[1.6, 0.6, 1.1]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={toon("#5a3a20")}>
          <cylinderGeometry args={[0.7, 0.72, 0.3, 12]} />
        </mesh>
      </group>
      <group position={[-4.3, 0, 7.8]}>
        {[-0.8, 0.8].map((x) => (
          <mesh key={x} position={[x, 0.6, 0]} material={toon("#1a1a1a")}>
            <boxGeometry args={[0.15, 1.2, 0.15]} />
          </mesh>
        ))}
        <mesh position={[0, 1.15, 0]} material={toon("#1a1a1a")}>
          <boxGeometry args={[1.75, 0.12, 0.12]} />
        </mesh>
      </group>
      {/* The chalkboard on the step. */}
      <Chalkboard at={[-6.8, 0, 3]} rotation={0.6} text={"SUNDAY\nROAST\n£12"} scale={1.6} />
      {/* Hanging baskets either side of the door. */}
      {[-12, 12].map((x) => (
        <group key={x} position={[x, 10, W + 1.4]}>
          <mesh material={toon("#4a3a2a")}>
            <sphereGeometry args={[1.2, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[Math.cos(k * 1.3) * 0.9, 0.2, Math.sin(k * 1.3) * 0.9]} material={toon(["#d8406a", "#f2d24a", "#ffffff", "#5a9a3a", "#a04ad8"][k])}>
              <icosahedronGeometry args={[0.45, 0]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function HoleOne() {
  const { umbrella, coatStand, bucket } = FRONT_PROPS.hole1;
  return (
    <group>
      <HideInOverview>
      {/* The inner door's partition, with the cat flap low on the left (the flap is drawn by its piece). */}
      <group position={[-4.8, 0, 0]}>
        <Partition len={6.9} height={8} holes={[{ x: 3.6, w: 0.64, h: 0.62 }]} />
      </group>
      {/* A brass lamp on it over the cat flap, which is out of the daylight. */}
      <group position={[-1.2, 2.5, 0.15]}>
        <mesh position={[0, 0.1, 0.16]} material={toonMap(brassTexture())}>
          <boxGeometry args={[0.1, 0.1, 0.34]} />
        </mesh>
        <mesh position={[0, 0, 0.36]} material={toonMap(brassTexture())}>
          <coneGeometry args={[0.32, 0.3, 16, 1, true]} />
        </mesh>
        <mesh position={[0, -0.13, 0.36]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshBasicMaterial color="#ffe6a8" />
        </mesh>
        <pointLight position={[0, -0.5, 1]} color="#ffcf8a" intensity={26} distance={9} decay={1.4} />
      </group>
      {/* Lintel over the open doorway and the wall beyond it. */}
      <mesh position={[3.9, 7.5, 0]} material={toon("#2b170b")} castShadow>
        <boxGeometry args={[3.8, 1, 0.4]} />
      </mesh>
      {/* The inner door, standing open: its leaf is the short wall along x = 2.1. */}
      <group position={[2.1, 0, 0]} rotation={[0, Math.atan2(DOOR_END[0] - 2.1, DOOR_END[1]) , 0]}>
        <mesh position={[0, 3.6, 1.65]} rotation={[0, Math.PI / 2, 0]} material={toonMap(oakTexture())} castShadow>
          <boxGeometry args={[3.3, 7, 0.18]} />
        </mesh>
        <mesh position={[-0.2, 3.4, 3]} material={toon("#d6a83e")}>
          <sphereGeometry args={[0.16, 8, 6]} />
        </mesh>
      </group>
      </HideInOverview>
      {/* (See-through while it's between the tee and the cat flap.) */}
      <group userData={{ fadeAhead: true }}>
        <UmbrellaStand at={umbrella} scale={0.8} />
      </group>
      <CoatStand at={coatStand} scale={0.75} />
      {/* The red fire bucket, full of sand. */}
      <group position={bucket} scale={[0.68, 0.78, 0.68]}>
        <mesh position={[0, 0.35, 0]} material={toon("#c8261c")} castShadow>
          <cylinderGeometry args={[0.38, 0.28, 0.7, 16]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon("#e8dcc8")}>
          <torusGeometry args={[0.38, 0.03, 6, 20]} />
        </mesh>
        <mesh position={[0, 0.66, 0]} material={toon("#d9b56e")}>
          <cylinderGeometry args={[0.35, 0.35, 0.06, 16]} />
        </mesh>
      </group>
      {/* The panelled wall at the back of the lobby, with the coat hooks on it. */}
      <HideInOverview>
        <group position={[-4.95, 0, -8.15]}>
          <Partition len={10.8} height={8} />
        </group>
      </HideInOverview>
      {/* Coat hooks on the wall by the cup. */}
      <mesh position={[-2, 3.4, -7.85]} material={toonMap(oakTexture())}>
        <boxGeometry args={[5, 0.5, 0.2]} />
      </mesh>
      {[-3.6, -2.4, -1.2, 0].map((x) => (
        <mesh key={x} position={[x, 3.2, -7.65]} material={toonMap(brassTexture())}>
          <sphereGeometry args={[0.12, 6, 5]} />
        </mesh>
      ))}
      <mesh position={[-3, 2.3, -7.55]} material={toon("#6a3a2a")} castShadow>
        <capsuleGeometry args={[0.5, 1.4, 4, 8]} />
      </mesh>
      <Outside />
    </group>
  );
}

/** Concentric braids for an oval rag rug (drawn on a disc, so the rings follow its edge). */
function braidTexture() {
  return canvasTexture("pub-braided-rug", 256, 256, (c) => {
    const colours = ["#6a2a22", "#b0703a", "#3e4a6a", "#8a3a2a", "#c9a45a", "#4a5a3a", "#7a3428"];
    c.fillStyle = "#5a2420";
    c.fillRect(0, 0, 256, 256);
    for (let r = 128, k = 0; r > 4; r -= 9, k++) {
      c.beginPath();
      c.arc(128, 128, r, 0, Math.PI * 2);
      c.fillStyle = colours[k % colours.length];
      c.fill();
      // The plait: little slanted ticks round each ring.
      c.strokeStyle = "rgba(0,0,0,0.25)";
      c.lineWidth = 1.5;
      const n = Math.max(8, Math.round(r * 0.9));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        c.beginPath();
        c.moveTo(128 + Math.cos(a) * (r - 7), 128 + Math.sin(a) * (r - 7));
        c.lineTo(128 + Math.cos(a + 0.06) * (r - 1), 128 + Math.sin(a + 0.06) * (r - 1));
        c.stroke();
      }
    }
  });
}

function BraidedRug({ at, radii }: { at: [number, number, number]; radii: [number, number] }) {
  const mat = useMemo(() => new THREE.MeshToonMaterial({ map: braidTexture(), polygonOffset: true, polygonOffsetFactor: -3 }), []);
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} scale={[radii[0], radii[1], 1]} material={mat} receiveShadow>
      <circleGeometry args={[1, 40]} />
    </mesh>
  );
}

function HoleTwo({ fire }: { fire: number }) {
  const { chairs, basket } = FRONT_PROPS.hole2;
  const stone = toon("#7d7266");
  return (
    <group>
      {/* The armchairs straddle the fairway: from above they'd hide it, so they step aside for the overview. */}
      <HideInOverview>
        {chairs.map((c, i) => (
          <group key={i} userData={{ fadeAhead: true }}>
            <Armchair at={c.at} rotation={c.rotation} scale={c.scale} colour={i ? "#5a2a20" : "#7a2e22"} />
          </group>
        ))}
      </HideInOverview>
      {/* The far armchair, and its snoring regular. */}
      <Armchair at={[-10.5, 0, -4.5]} rotation={Math.PI / 2 + 0.3} scale={0.8} colour="#4a3a5a" />
      <SnoozingRegular at={[-10.5, 0, -4.5]} rotation={Math.PI / 2 + 0.3} scale={0.8} />
      <LogBasket at={basket} scale={0.32} />
      {/* The hearth rug: a braided oval rag rug (it's slow going: the rug floor under it). */}
      <BraidedRug at={[0.1, 0.009, -5.6]} radii={[2.7, 1.55]} />
      <HideInOverview>
      {/* The inglenook: stone chimney breast and cheeks round the fire, the beam over it. */}
      <mesh position={[8.2, 10, 2.8]} material={stone} castShadow receiveShadow>
        <boxGeometry args={[3.6, 22.4, 12.6]} />
      </mesh>
      {/* The cheeks either side of the hearth. The near one is cut back so the fender runs clear past it onto the green. */}
      <mesh position={[4.98, 4.5, -2.2]} material={stone} castShadow receiveShadow>
        <boxGeometry args={[3.2, 11.4, 1.2]} />
      </mesh>
      <mesh position={[4.58, 4.5, 8.9]} material={stone} castShadow receiveShadow>
        <boxGeometry args={[4, 11.4, 1.2]} />
      </mesh>
      <mesh position={[3.4, 10.4, 2.8]} material={toonMap(oakTexture())} castShadow>
        <boxGeometry args={[6.4, 1.6, 13]} />
      </mesh>
      {[-1, 2, 5, 8].map((z) => (
        <HorseBrass key={z} at={[0.15, 9.4, z - 1]} rotation={-Math.PI / 2} scale={0.7} />
      ))}
      </HideInOverview>
      {/* Inside the fender: the ash pan and the fire. */}
      <mesh position={[0, DESERT_Y + 0.02, 2.8]} rotation={[-Math.PI / 2, 0, 0]} material={toon("#2a2522")}>
        <planeGeometry args={[3, 11]} />
      </mesh>
      <Fire at={[4.2, DESERT_Y, 3.2]} strength={fire} scale={0.9} />
      {/* Fire irons and a copper kettle on the hearth. */}
      <group position={[5.6, DESERT_Y, -1.6]}>
        {[0, 0.3, 0.6].map((x) => (
          <mesh key={x} position={[x, 2, 0]} rotation={[0, 0, (x - 0.3) * 0.2]} material={toon("#2a2a2a")}>
            <cylinderGeometry args={[0.06, 0.06, 4, 5]} />
          </mesh>
        ))}
      </group>
      <mesh position={[5.4, DESERT_Y + 0.9, 7.6]} material={toon("#c0703a")} castShadow>
        <sphereGeometry args={[0.9, 12, 10]} />
      </mesh>
      {/* A stuffed pheasant on the beam. */}
      <HideInOverview>
      <group position={[3.2, 11.4, 6]} rotation={[0, -0.8, 0]}>
        <mesh scale={[1.4, 0.8, 0.8]} material={toon("#8a4a20")} castShadow>
          <sphereGeometry args={[0.8, 10, 8]} />
        </mesh>
        <mesh position={[1, 0.6, 0]} material={toon("#2a5a3a")}>
          <sphereGeometry args={[0.35, 8, 6]} />
        </mesh>
        <mesh position={[1.1, 0.6, 0]} material={toon("#c02a2a")}>
          <sphereGeometry args={[0.18, 6, 5]} />
        </mesh>
        <mesh position={[-1.6, 0.3, 0]} rotation={[0, 0, 0.3]} material={toon("#6a3a1a")}>
          <boxGeometry args={[2.2, 0.12, 0.3]} />
        </mesh>
      </group>
      </HideInOverview>
    </group>
  );
}

function HoleThree({ glass }: { glass: DressingProps["look"] }) {
  const { pint } = FRONT_PROPS.hole3;
  const oak = toonMap(oakTexture());
  return (
    <group>
      {/* The window seat's tall panelled front, the settle ends and the window above. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 5.75, 1.8, -4.5]} material={oak} castShadow receiveShadow>
          <boxGeometry args={[0.5, 3.6 - 0 + 0, 6.4]} />
        </mesh>
      ))}
      <HideInOverview>
      <group position={[0, 0, -9.25]}>
        <mesh position={[0, 4.6, 0]} material={oak}>
          <boxGeometry args={[12.4, 0.5, 0.5]} />
        </mesh>
        <group position={[0, 7.4, 0.2]}>
          <LeadedWindow w={10} h={5} look={glass} />
        </group>
        <mesh position={[0, 11, 0]} material={oak}>
          <boxGeometry args={[12.4, 1, 0.6]} />
        </mesh>
      </group>
      </HideInOverview>
      <Pint at={pint} scale={0.3} full={0.55} />
      {/* Dried hops strung along the beam above the seat. */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-5.6 + i * 0.86, 9.6 - Math.sin((i / 13) * Math.PI) * 0.9, -8]} material={toon(i % 2 ? "#a8b45a" : "#c9c27a")}>
          <icosahedronGeometry args={[0.34, 0]} />
        </mesh>
      ))}
      {/* A folded newspaper and a box of dominoes on the seat, out at the far end. */}
      <mesh position={[-4.4, SEAT_TOP + 0.02, -6.8]} rotation={[-Math.PI / 2, 0, 0.3]} material={toon("#e8e4d8")}>
        <planeGeometry args={[1.2, 0.8]} />
      </mesh>
      <mesh position={[-4.6, SEAT_TOP + 0.25, -5.6]} material={toon("#2a1a10")}>
        <boxGeometry args={[0.9, 0.5, 0.4]} />
      </mesh>
      <Cat at={[7.6, 0, 6]} rotation={2.4} scale={0.6} colour="#2e2a28" />
    </group>
  );
}

const SEAT_TOP = 0.75;

export default function FrontDressing({ hole, look }: DressingProps) {
  if (hole.number === 1) return <HoleOne />;
  if (hole.number === 2) return <HoleTwo fire={look.fire} />;
  if (hole.number === 3) return <HoleThree glass={look} />;
  return null;
}

// Furniture that never moves (see Static.tsx).
const Partition = asStatic(PartitionView);
