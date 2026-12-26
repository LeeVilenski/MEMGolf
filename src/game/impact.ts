// What did the ball just hit? Works out what the nearest thing to it on the
// hole is made of, so a pint glass rings, a brass rail pings, a cushion thumps
// and a sleeping dog goes "whumph". Sounds only: nothing here affects play.
import type { HoleDef, Piece, WallStyle } from "./holes/types";
import { surfaceOf } from "./ballRules";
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

/** The sound of a ball of radius r at p bouncing off whatever it's against. */
export function impactSound(hole: HoleDef, p: P3, r: number): Sfx {
  let best: Sfx = "wood";
  let near = Infinity;
  for (const q of hole.pieces) {
    const h = hitOn(q, hole, p);
    if (!h || h[0] > r + REACH) continue;
    const d = ROUGH.has(q.kind) ? Math.max(h[0], r + 0.06) : Math.abs(h[0]);
    if (d < near) {
      near = d;
      best = h[1];
    }
  }
  return best;
}

/** The sound of a ball coming down on the course at p (null: nothing worth hearing). */
export function landingSound(hole: HoleDef, p: P3, r: number): Sfx | null {
  let top = -Infinity;
  let on: Piece | null = null;
  for (const q of hole.pieces) {
    const y = surfaceOf(q, p.x, p.z);
    if (y !== null && y > top && y < p.y + r) {
      top = y;
      on = q;
    }
  }
  if (!on || p.y - r - top > 0.3) return null;
  if (on.kind === "floor") {
    switch (on.surface) {
      case "oak":
      case "boards":
      case "bar":
      case "maple":
      case "porch":
      case "parquet":
        return "wood";
      case "airlock":
        return "metal";
      case "stone":
      case "drive":
      case "flags":
        return "stone";
      case "steel":
      case "driptray":
        return "metal";
      default:
        return "soft";
    }
  }
  if (on.kind === "stairs") return "wood";
  if (on.kind === "strip" || on.kind === "path") {
    const s = on.style ?? "felt";
    return s === "felt" || s === "runner" || s === "hidden" ? "soft" : s === "rock" ? "stone" : s === "rail" || s === "brass" || s === "steel" ? "metal" : "wood";
  }
  return "soft";
}
