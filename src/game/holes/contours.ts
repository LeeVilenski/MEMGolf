// Lie of the land: hills, hollows and slopes built into a hole's floors, so putts climb, run down and swing round them.
// A hole lists them (`contours`), and `contoured` fits the hole's pieces to them.
import type { Contour, FloorPiece, HoleDef, LieOfLand, Piece, Vec2, Vec3 } from "./types";

/** Round the cup it's level this far out (so the rim is true)... */
const COLLAR = 0.19;
/** ...then the slope comes in over this much... */
const EASE = 0.26;
/** ...and makes up the height it lost by here (a touch steeper than it would have been). */
const MADE_UP = 2.05;
const CATCH_UP = MADE_UP / (MADE_UP - COLLAR - EASE / 2);

/** A smooth round hill (or, with a rise below 0, a hollow): where its middle is, how far out it reaches in x and z, and how high it is. */
export const hill = (at: Vec2, radii: Vec2, rise: number): Contour => ({ shape: "mound", at, radii, rise });

function height(c: Contour, x: number, z: number) {
  if (c.shape === "bank") {
    const dx = c.to[0] - c.from[0];
    const dz = c.to[1] - c.from[1];
    const t = ((x - c.from[0]) * dx + (z - c.from[1]) * dz) / (dx * dx + dz * dz);
    // Level at both ends, a steady slope between.
    const b = 0.25;
    const u = Math.min(1, Math.max(0, t));
    const m = 1 / (1 - b);
    return c.rise * (u < b ? (m * u * u) / (2 * b) : u > 1 - b ? 1 - (m * (1 - u) ** 2) / (2 * b) : m * (u - b / 2));
  }
  const d = Math.hypot((x - c.at[0]) / c.radii[0], (z - c.at[1]) / c.radii[1]);
  return d >= 1 ? 0 : (c.rise * (1 + Math.cos(Math.PI * d))) / 2;
}

/** How far the ground at (x, z) is above (or, below 0, under) the floor's own level. */
export function landRise(land: LieOfLand | undefined, x: number, z: number): number {
  if (!land) return 0;
  const [cx, cz] = land.cup;
  const d = Math.hypot(x - cx, z - cz);
  if (d < MADE_UP) {
    // Read the height nearer the cup than we are: level at the rim, without a crease.
    const t = d - COLLAR;
    const g = t <= 0 ? 0 : CATCH_UP * (t < EASE ? (t * t) / (2 * EASE) : t - EASE / 2);
    const k = d > 1e-6 ? g / d : 0;
    x = cx + (x - cx) * k;
    z = cz + (z - cz) * k;
  }
  let y = 0;
  for (const c of land.contours) y += height(c, x, z);
  return y;
}

/** Fit a hole's pieces to its contours: floors and bunkers bend, what stands on them goes up and down, walls reach the ground. */
export function contoured(hole: HoleDef): HoleDef {
  if (!hole.contours) return hole;
  const { y, shapes, tilted } = hole.contours;
  const land: LieOfLand = { contours: shapes, cup: [hole.cup[0], hole.cup[2]], tilted };
  const rise = (x: number, z: number) => landRise(land, x, z);
  /** Moved with the ground, if it stands on it (or within `over` of it). */
  const put = (p: Vec3, over = 0.02): Vec3 => (Math.abs(p[1] - y) <= over ? [p[0], p[1] + rise(p[0], p[2]), p[2]] : p);
  /** Does any of this floor go up or down? (The rest can stay a plain flat slab.) */
  const bends = ({ center: [cx, , cz], size: [w, d] }: FloorPiece) => {
    const [nx, nz] = [Math.ceil(w / 0.5), Math.ceil(d / 0.5)];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (Math.abs(rise(cx + w * (i / nx - 0.5), cz + d * (j / nz - 0.5))) > 0.0005) return true;
    return false;
  };
  const fit = (p: Piece): Piece => {
    switch (p.kind) {
      case "floor":
        return Math.abs(p.center[1] - y) < 0.01 && bends(p) ? { ...p, land } : p;
      case "sand":
        return Math.abs(p.at[1] - y) < 0.01 ? { ...p, land } : p;
      case "chaser":
        return Math.abs(p.home[1] - y) < 0.01 ? { ...p, land } : p;
      case "wave":
        return Math.abs(y) < 0.01 ? { ...p, land } : p;
      case "post":
      case "decor":
      case "slick":
      case "cobweb":
      case "coffin":
      case "isleprop":
      case "houseprop":
      case "spaceprop":
      case "hotelprop":
      case "prompt":
        return { ...p, at: put(p.at) };
      case "baron":
        return { ...p, at: put(p.at), land };
      case "west":
        return { ...p, at: put(p.at), ...(p.points ? { points: p.points.map((q) => put(q)) } : {}) };
      case "mover":
        return Math.abs(p.from[1] - y) < 0.02 && Math.abs(p.to[1] - y) < 0.02 ? { ...p, land } : p;
      case "wall": {
        if (Math.abs((p.y ?? 0) - y) > 0.01 || (p.y2 !== undefined && p.y2 !== p.y)) return p;
        // Carry it down to the lowest ground along it, so nothing rolls underneath.
        // (And up with the highest, so nothing hops over it.)
        let low = 0;
        let high = 0;
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const r = rise(p.from[0] + (p.to[0] - p.from[0]) * t, p.from[1] + (p.to[1] - p.from[1]) * t);
          low = Math.min(low, r);
          high = Math.max(high, r);
        }
        if (low > -0.005) return high < 0.005 ? p : { ...p, height: (p.height ?? 0.45) + high };
        return { ...p, y: y + low - 0.01, height: (p.height ?? 0.45) + high - low + 0.01 };
      }
      default:
        return p;
    }
  };
  return { ...hole, cup: put(hole.cup), pieces: hole.pieces.map(fit), fixedPowerups: hole.fixedPowerups?.map((f) => ({ ...f, at: put(f.at) })) };
}
