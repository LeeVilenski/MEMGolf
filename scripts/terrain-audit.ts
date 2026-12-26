// Terrain audit: finds small, unintended steps where one course surface meets
// another (a plank ending a little above or below the felt, a path still
// banked where it reaches a floor, a ramp that doesn't meet its tier...).
// A ball rolling over a step like that gets kicked up or stopped dead.
//
//   npx tsx scripts/terrain-audit.ts [course] [1,2,3]
//
// Steps bigger than STEP_MAX are treated as deliberate (tiers, kicker lips,
// drops into a ravine) and are not reported. Exits with 1 if anything is found.
import { WILD_WEST } from "../src/game/holes/wildWest";
import { PUB } from "../src/game/holes/pub";
import { HAUNTED } from "../src/game/holes/haunted";
import { ISLAND } from "../src/game/holes/island";
import { THEATRE } from "../src/game/holes/theatre";
import { SPACE } from "../src/game/holes/space";
import { HOTEL } from "../src/game/holes/hotel";
import { surfaceOf } from "../src/game/ballRules";
import type { HoleDef } from "../src/game/holes/types";

const SAMPLE = 0.04;
const STEP_MIN = 0.004;
const STEP_MAX = 0.15;

function bounds(h: HoleDef) {
  let x1 = Infinity;
  let x2 = -Infinity;
  let z1 = Infinity;
  let z2 = -Infinity;
  const add = (x: number, z: number) => {
    x1 = Math.min(x1, x);
    x2 = Math.max(x2, x);
    z1 = Math.min(z1, z);
    z2 = Math.max(z2, z);
  };
  for (const p of h.pieces) {
    if (p.kind === "floor") {
      add(p.center[0] - p.size[0] / 2, p.center[2] - p.size[1] / 2);
      add(p.center[0] + p.size[0] / 2, p.center[2] + p.size[1] / 2);
    }
    if (p.kind === "strip") {
      add(p.from[0] - p.width, p.from[2] - p.width);
      add(p.to[0] + p.width, p.to[2] + p.width);
    }
    if (p.kind === "path") for (const q of p.points) add(q[0], q[2]);
  }
  return { x1, x2, z1, z2 };
}

/** Is there a wall (or a kicker's walled side) along the line between two samples? */
function walled(h: HoleDef, ax: number, az: number, bx: number, bz: number, owners: string[]) {
  if (owners.some((o) => o.split("+").some((i) => { const p = h.pieces[Number(i)]; return p.kind === "strip" && (p.launch || p.sided); }))) return true;
  const mx = (ax + bx) / 2;
  const mz = (az + bz) / 2;
  // The lips along the sides of a lipped path wall it in (but not its open ends).
  const lippedSide = h.pieces.some((p) => {
    if (p.kind !== "path" || !(p.lip ?? 0)) return false;
    if ((surfaceOf(p, ax, az) === null) === (surfaceOf(p, bx, bz) === null)) return false;
    const ends = [p.points[0], p.points[p.points.length - 1]];
    return ends.every((e) => Math.hypot(mx - e[0], mz - e[2]) > p.width);
  });
  if (lippedSide) return true;
  return h.pieces.some((p) => {
    if (p.kind !== "wall") return false;
    const dx = p.to[0] - p.from[0];
    const dz = p.to[1] - p.from[1];
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((mx - p.from[0]) * dx + (mz - p.from[1]) * dz) / l2));
    const d = Math.hypot(mx - p.from[0] - dx * t, mz - p.from[1] - dz * t);
    return d < (p.thickness ?? 0.34) / 2 + SAMPLE;
  });
}

/** The top surface at (x, z) and which pieces it belongs to. */
const boxes = new WeakMap<HoleDef, ([number, number, number, number] | null)[]>();
/** Roughly where each piece is, so that the rest needn't be asked. */
function boxesOf(h: HoleDef) {
  let all = boxes.get(h);
  if (!all)
    boxes.set(
      h,
      (all = h.pieces.map((p) => {
        if (p.kind !== "floor" && p.kind !== "strip" && p.kind !== "path") return null;
        const pts: (readonly [number, number])[] =
          p.kind === "floor"
            ? [...(p.shape ?? []), [p.center[0] - p.size[0] / 2, p.center[2] - p.size[1] / 2], [p.center[0] + p.size[0] / 2, p.center[2] + p.size[1] / 2]]
            : (p.kind === "strip" ? [p.from, p.to] : p.points).map((q) => [q[0], q[2]] as const);
        // (Room for a path to swing wide between its points.)
        const room = p.kind === "floor" ? 0.1 : p.kind === "strip" ? p.width + 1 : Math.max(p.width, ...(p.widths ?? [])) + 3;
        const [xs, zs] = [pts.map((q) => q[0]), pts.map((q) => q[1])];
        return [Math.min(...xs) - room, Math.max(...xs) + room, Math.min(...zs) - room, Math.max(...zs) + room];
      })),
    );
  return all;
}

function top(h: HoleDef, x: number, z: number) {
  let y = -Infinity;
  let owners: number[] = [];
  const near = boxesOf(h);
  h.pieces.forEach((p, i) => {
    const box = near[i];
    if (!box || x < box[0] || x > box[1] || z < box[2] || z > box[3]) return;
    const s = surfaceOf(p, x, z);
    if (s === null) return;
    if (s > y + 1e-4) {
      y = s;
      owners = [i];
    } else if (Math.abs(s - y) <= 1e-4) owners.push(i);
  });
  return owners.length ? { y, owners: owners.join("+") } : null;
}

/** Steps in the game on purpose: "course hole", and the surfaces that meet there. */
const INTENDED: Record<string, string[]> = {
  // The side of the plank up the crate, seen from the floor beside it.
  "pub 9": ["floor/strip"],
  // The alley's gutters: rolling off the edge into them is the point.
  // The side of the banister where it comes down to the floor.
  "haunted 10": ["floor/path"],
  // The plank goes up over the vat at a slant, so one corner of it leaves the floor before the other.
  "haunted 13": ["floor/strip"],
  "pub 12": ["floor/floor", "floor/strip"],
  // The side of the see-saw, seen from the path beside it.
  "island 7": ["floor/strip"],
};

let problems = 0;
const [, , course, numbers] = process.argv;
for (const h of [...WILD_WEST, ...PUB, ...HAUNTED, ...ISLAND, ...THEATRE, ...SPACE, ...HOTEL]) {
  if ((course && h.course !== course) || (numbers && !numbers.split(",").includes(String(h.number)))) continue;
  const { x1, x2, z1, z2 } = bounds(h);
  const found = new Map<string, { n: number; max: number; at: string }>();
  for (let x = x1; x <= x2; x += SAMPLE)
    for (let z = z1; z <= z2; z += SAMPLE) {
      const a = top(h, x, z);
      if (!a) continue;
      for (const [ox, oz] of [
        [SAMPLE, 0],
        [0, SAMPLE],
      ]) {
        const b = top(h, x + ox, z + oz);
        if (!b || a.owners === b.owners) continue;
        // Both on the same piece: that's its own slope, not a step between two.
        const under = b.owners.split("+");
        if (a.owners.split("+").some((o) => under.includes(o))) continue;
        const d = Math.abs(a.y - b.y);
        if (d <= STEP_MIN || d >= STEP_MAX) continue;
        const kinds = [a, b].map((s) => h.pieces[Number(s.owners.split("+")[0])].kind).sort().join("/");
        if (INTENDED[`${h.course} ${h.number}`]?.includes(kinds)) continue;
        if (walled(h, x, z, x + ox, z + oz, [a.owners, b.owners])) continue;
        const key = [a.owners, b.owners].sort().join(" / ");
        const r = found.get(key) ?? { n: 0, max: 0, at: "" };
        r.n++;
        if (d > r.max) {
          r.max = d;
          r.at = `(${x.toFixed(2)}, ${z.toFixed(2)})`;
        }
        found.set(key, r);
      }
    }
  for (const [key, r] of found) {
    const names = key
      .split(" / ")
      .map((o) => o.split("+").map((i) => `#${i} ${h.pieces[Number(i)].kind}`).join("+"))
      .join(" and ");
    console.log(`Hole ${h.number} ${h.name}: ${(r.max * 1000).toFixed(0)} mm step between ${names} at ${r.at}`);
    problems++;
  }
}
console.log(problems ? `\n${problems} seam(s) to look at.` : "No unintended steps found.");
process.exit(problems ? 1 : 0);
