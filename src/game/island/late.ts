// What the back nine's rules share.
import type { HoleDef, Piece, Vec3 } from "../holes/types";
import type { HauntScript, Leg } from "../haunted/rules";
import type { RuleBody } from "../ballRules";

export const find = <K extends Piece["kind"]>(hole: HoleDef, kind: K) => hole.pieces.find((p) => p.kind === kind) as Extract<Piece, { kind: K }>;
export const inBox = ([x1, z1, x2, z2]: [number, number, number, number], x: number, z: number, m = 0) => x > x1 - m && x < x2 + m && z > z1 - m && z < z2 + m;
export const cupOf = (hole: HoleDef, r: number): Vec3 => [hole.cup[0], hole.cup[1] + r * 0.2, hole.cup[2]];
export const teeOf = (hole: HoleDef, r: number): Vec3 => [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];

/** Send a ball off at a new speed, all at once. */
export function send(b: RuleBody, vx: number, vz: number, r: number, vy?: number) {
  b.setLinvel({ x: vx, y: vy ?? b.linvel().y, z: vz }, true);
  b.setAngvel({ x: vz / r, y: 0, z: -vx / r }, true);
}

/** The last corner a ball at `here` came round: where whatever knocks it back leaves it. */
export function cornerBehind(hole: HoleDef, here: Vec3, r: number): Vec3 {
  const way = [hole.tee, ...(hole.flyover ?? [])];
  let near = 0;
  let best = Infinity;
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i], way[i + 1]];
    const l = (b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2 || 1;
    const u = Math.max(0, Math.min(1, ((here[0] - a[0]) * (b[0] - a[0]) + (here[2] - a[2]) * (b[2] - a[2])) / l));
    const d = Math.hypot(here[0] - a[0] - (b[0] - a[0]) * u, here[2] - a[2] - (b[2] - a[2]) * u) + Math.abs(here[1] - r - a[1] - (b[1] - a[1]) * u);
    // (Only just past a corner, it's the one before.)
    if (d < best - 0.01) [best, near] = [d, u * Math.sqrt(l) < 1.5 ? Math.max(0, i - 1) : i];
  }
  const [x, y, z] = way[near];
  // (Not all on the same spot.)
  return [x + ((Math.abs(here[0]) * 7) % 0.6) - 0.3, y + r + 0.02, z + ((Math.abs(here[2]) * 7) % 0.6) - 0.3];
}
/** Thrown back there through the air. */
export const thrownBack = (hole: HoleDef, here: Vec3, r: number, toast: string, sound: Leg["sound"], arc = 2.4): HauntScript => ({
  legs: [{ dur: 1.3, to: cornerBehind(hole, here, r), arc, toast, sound, shake: 0.08 }],
  end: [0, 0],
});
