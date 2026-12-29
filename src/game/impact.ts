// What did the ball just hit? Works out what the nearest thing to it on the
// hole is made of, so a pint glass rings, a brass rail pings, a cushion thumps
// and a sleeping dog goes "whumph" (and bursts.ts knows what flies off it).
// Nothing here affects play.
import type { HoleDef, Piece, WallStyle } from "./holes/types";
import { bunkerDip, surfaceOf } from "./ballRules";
import type { Sfx } from "./sfx";

/** How far past touching something can be and still count as what was hit. */
const REACH = 0.25;

const WALLS: Record<WallStyle, Sfx> = {
  sandstone: "stone",
  adobe: "stone",
  stone: "stone",
  brick: "stone",
  logs: "wood",
  planks: "wood",
  sleepers: "wood",
  oak: "wood",
  iron: "metal",
  brass: "metal",
  cushion: "cushion",
  spring: "cushion",
  hedge: "soft",
  graveyard: "stone",
  ebony: "wood",
  shield: "metal",
  driftwood: "wood",
  gilt: "wood",
  hull: "metal",
  kerb: "stone",
  tiles: "stone", lobby: "wood", dado: "wood",
};

type Style<K extends Piece["kind"]> = NonNullable<Extract<Piece, { kind: K }> extends { style?: infer S } ? S : never>;

const POSTS: Record<Style<"post">, Sfx> = {
  cactus: "soft",
  pricklypear: "soft",
  barrelcactus: "soft",
  hay: "soft",
  tyre: "cushion",
  table: "wood",
  beermat: "soft",
  barrel: "wood",
  post: "wood",
  bumper: "cushion",
  rock: "stone",
  tombstone: "stone",
  pint: "glass",
  peanuts: "glass",
  pump: "metal",
  till: "metal",
};

const MOVERS: Record<Style<"mover">, Sfx> = {
  minecart: "metal",
  clapper: "metal",
  stagecoach: "wood",
  hearse: "wood",
  barrel: "wood",
  pintarm: "glass",
  whiskey: "glass",
  tumbleweed: "soft",
  scorpion: "soft",
  snake: "soft",
  cow: "soft",
  dog: "soft",
  cat: "soft",
  mouse: "soft",
  barcloth: "soft",
  landlord: "soft",
  porter: "wood",
  sweeper: "soft",
  paperboy: "soft",
  latecomer: "soft",
  carpetroll: "soft",
  usher: "soft",
  icecream: "wood",
  champagne: "glass",
  bow: "wood",
  panto: "soft",
  bowsprit: "wood",
  cards: "soft",
  bishop: "soft",
  barrelman: "wood",
  costumes: "soft",
  press: "metal",
  painter: "soft",
  sandbags: "soft",
  net: "soft",
  mirrorball: "glass",
  lightstairs: "wood",
  sandbag: "soft",
  flown: "wood",
  rainbox: "wood",
  cradle: "metal",
  weight: "metal",
  company: "soft",
  waves: "wood",
  curtain: "soft",
};

type P3 = { x: number; y: number; z: number };

/** Distance on the ground from p to the line a→b. */
function toLine(p: P3, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - ax - dx * t, p.z - az - dz * t);
}

/** How far p is from this piece's side, and what it sounds like (null: it can't be what was hit). */
function hitOn(q: Piece, hole: HoleDef, p: P3): [number, Sfx] | null {
  const level = (y: number, h: number) => p.y > y - 0.15 && p.y < y + h + 0.15;
  const round = (at: readonly [number, number, number], r: number) => Math.hypot(p.x - at[0], p.z - at[2]) - r;
  switch (q.kind) {
    case "wall": {
      const y = q.y ?? 0;
      const y2 = q.y2 ?? y;
      if (!level(Math.min(y, y2), Math.abs(y2 - y) + (q.height ?? 0.45))) return null;
      // (The dartboard's wires are fences of hidden walls no higher than this.)
      const wire = q.hidden && (q.height ?? 0.45) <= 0.12 && hole.pieces.some((b) => b.kind === "dartboard");
      return [toLine(p, q.from[0], q.from[1], q.to[0], q.to[1]) - (q.thickness ?? 0.34) / 2, wire ? "metal" : hole.course === "island" && q.style === "shield" ? "wood" : WALLS[q.style ?? hole.wallStyle ?? "sandstone"]];
    }
    case "post":
      return level(q.at[1], q.height) ? [round(q.at, q.radius), POSTS[q.style ?? "cactus"]] : null;
    case "axe":
      return level(q.at[1], 1) ? [toLine(p, q.at[0] - 3, q.at[2], q.at[0] + 3, q.at[2]) - 0.1, "metal"] : null;
    case "bookdoor":
      return [round(q.hinge, q.length), "wood"];
    case "train":
      return [round(q.at, q.rx) , "metal"];
    case "hauntmover":
      return [toLine(p, q.from[0], q.from[2], q.to[0], q.to[2]) - 0.42, q.item === "plates" ? "glass" : "wood"];
    case "poolball":
      return level(q.at[1] - q.radius, q.radius * 2) ? [round(q.at, q.radius), "knock"] : null;
    case "popper":
      return [round(q.at, q.radius), q.style === "cat" ? "soft" : "metal"];
    case "spinner":
      return [round(q.at, q.radius), "wood"];
    case "door":
      return [round(q.hinge, q.length), q.style === "vault" || q.style === "iron" ? "metal" : "wood"];
    case "shutter":
      return [toLine(p, q.from[0], q.from[1], q.to[0], q.to[1]), "metal"];
    case "fruitmachine":
    case "jukebox":
      return [round(q.at, Math.max(q.size[0], q.size[2]) / 2), "metal"];
    case "skittles":
      return [Math.min(...q.spots.map((s) => round(s, q.radius))), "wood"];
    case "dartthrow":
      return [Math.min(Infinity, ...[...q.stuck, ...q.spots].map((s) => round(s, q.radius))), "metal"];
    case "dog": {
      return [round(q.at, 3 * (q.scale ?? 1)), "soft"];
    }
    case "mover": {
      // It could be anywhere along its run: count it as a little further off than a wall right here.
      const reach = q.size ? Math.min(q.size[0], q.size[2]) / 2 : 0.4;
      return [toLine(p, q.from[0], q.from[2], q.to[0], q.to[2]) - reach, MOVERS[q.style ?? "minecart"]];
    }
    case "ridecart":
      return [toLine(p, q.from[0], q.from[2], q.to[0], q.to[2]) - 0.5, q.style === "tray" ? "metal" : "wood"];
    default:
      return null;
  }
}

/** Things that only might be there (they move, or their reach is a rough circle). */
const ROUGH = new Set<Piece["kind"]>(["mover", "ridecart", "dog", "door", "spinner", "hauntmover", "axe", "bookdoor", "train", "fruitmachine", "jukebox"]);

/** What a ball of radius r at p is bouncing off (its place in the hole's pieces, or -1), and the sound of it. */
export function whatHit(hole: HoleDef, p: P3, r: number): { sound: Sfx; piece: number } {
  let best: Sfx = "wood";
  let piece = -1;
  let near = Infinity;
  for (let i = 0; i < hole.pieces.length; i++) {
    const q = hole.pieces[i];
    const h = hitOn(q, hole, p);
    if (!h || h[0] > r + REACH) continue;
    const d = ROUGH.has(q.kind) ? Math.max(h[0], r + 0.06) : Math.abs(h[0]);
    if (d < near) {
      near = d;
      best = h[1];
      piece = i;
    }
  }
  return { sound: best, piece };
}

/** What a ball can be rolling on, as far as anyone can hear. */
export type Ground = "soft" | "wood" | "stone" | "metal" | "glass" | "grit" | "wet";

const FLOORS: Record<NonNullable<Extract<Piece, { kind: "floor" }>["surface"]>, Ground> = {
  felt: "soft", water: "wet", boards: "wood", dirt: "grit",
  // The Pub
  carpet: "soft", rug: "soft", cushion: "soft", mat: "soft", stone: "stone", oak: "wood", slick: "wet", bar: "wood", driptray: "metal", towel: "soft", baize: "soft", maple: "wood", steel: "metal", lawn: "soft",
  // Haunted Mansion
  drive: "grit", moss: "soft", porch: "wood", hall: "soft", flags: "stone", cloth: "soft", parquet: "wood", study: "soft", playroom: "soft", tombs: "stone", lab: "stone", attic: "wood", aisle: "stone", slates: "stone",
  // Mulligan's Island
  beach: "grit", wetsand: "grit", trail: "grit", mud: "wet", riverbed: "wet", deck: "wood", temple: "stone", ledge: "stone", basalt: "stone", crust: "stone",
  // The Royal Albatross
  paving: "stone", terrace: "stone", plush: "soft", marble: "stone", counter: "wood", circle: "soft", pitboards: "wood", stage: "wood", forest: "soft", quay: "wood", stars: "soft", corridor: "stone", lino: "stone", shopfloor: "wood", cellar: "stone", coir: "soft", arena: "soft", treadmill: "soft", blackglass: "glass", catwalk: "metal", wetblue: "wet", wetred: "wet",
  // One Small Putt
  lounge: "stone", baggage: "metal", gravdeck: "metal", airlock: "metal", grip: "soft", matting: "soft", compost: "grit", canteen: "stone", farm: "soft", soil: "grit", cryo: "stone", hullplate: "metal", solar: "glass", regolith: "grit", dust: "grit", pasture: "soft", saucer: "metal", disco: "glass", arcade: "soft", goo: "wet", asteroid: "stone", walkway: "metal", warp: "glass", flightdeck: "metal",
  // The Grand Bogey
  setts: "stone", washroom: "stone", quarry: "stone", pass: "metal", dock: "wood", drum: "metal", foyer: "stone", forecourt: "stone", dining: "wood", runner: "soft", creaky: "wood", bedside: "soft", shagpile: "soft", frosted: "glass", sundeck: "wood", poolside: "stone", warmstone: "stone", couch: "soft", ballroom: "wood", dancefloor: "wood",
  landing: "soft", forgotten: "soft", suite: "soft", cornice: "stone", evacuation: "soft", stairwell: "stone", redcarpet: "soft", seal: "soft", roofing: "stone", helipad: "stone", topfloor: "soft", treads: "soft", grandhall: "stone", frontdesk: "wood",
};

function madeOf(q: Piece): Ground {
  if (q.kind === "floor") return FLOORS[q.surface ?? "felt"] ?? "soft";
  if (q.kind === "stairs") return "wood";
  if (q.kind === "strip" || q.kind === "path") {
    const s = q.style ?? "felt";
    return s === "felt" || s === "runner" || s === "hidden" ? "soft" : s === "rock" ? "stone" : s === "rail" || s === "brass" || s === "steel" ? "metal" : "wood";
  }
  return "soft";
}

/** What's under a ball at p, if it's no further than `gap` off it. */
function groundUnder(hole: HoleDef, p: P3, r: number, gap: number): Ground | null {
  let top = -Infinity;
  let on: Piece | null = null;
  for (const q of hole.pieces) {
    const y = surfaceOf(q, p.x, p.z);
    if (y !== null && y > top && y < p.y + r) {
      top = y;
      on = q;
    }
  }
  if (!on) return null;
  // In a bunker? (Those are dug into the floor.)
  if (on.kind === "floor")
    for (const q of hole.pieces) {
      if (q.kind !== "sand" || Math.abs(q.at[1] - (on.land ? on.center[1] : top)) > 0.02) continue;
      const dip = bunkerDip(q, p.x, p.z);
      if (dip > 0) return p.y - r - (top - dip) > gap ? null : "grit";
    }
  return p.y - r - top > gap ? null : madeOf(on);
}

/** What a ball at p is rolling on (null: it's in the air). */
export const rollingOn = (hole: HoleDef, p: P3, r: number) => groundUnder(hole, p, r, 0.05);

const LANDING: Record<Ground, Sfx> = { soft: "soft", wood: "wood", stone: "stone", metal: "metal", glass: "glass", grit: "soft", wet: "soft" };

/** What a ball at p has just come down on (null: nothing worth hearing), and the sound of it. */
export function landedOn(hole: HoleDef, p: P3, r: number): { ground: Ground; sound: Sfx } | null {
  const ground = groundUnder(hole, p, r, 0.3);
  return ground && { ground, sound: LANDING[ground] };
}
