// How a ball comes off the station's own faces, and other sums the rules share.
import type { HoleDef, Vec2, Vec3 } from "../holes/types";
import type { RuleBody } from "../ballRules";
import { send } from "../island/late";
import { FACE, type Face } from "./clock";

export const inside = ([x1, z1, x2, z2]: readonly [number, number, number, number], x: number, z: number) => x > x1 && x < x2 && z > z1 && z < z2;

/** Off a flat face, at a fraction of the pace. */
export function bounceBack(b: RuleBody, r: number, nx: number, nz: number, keep = 0.45) {
  const v = b.linvel();
  const into = v.x * nx + v.z * nz;
  if (into >= 0) return;
  send(b, v.x - nx * into * (1 + keep), v.z - nz * into * (1 + keep), r);
}

/** Off a face that looks along `n`, giving back this much of the pace straight on and along it. */
export function turnOff(b: RuleBody, r: number, n: Vec2, off: number, along: number, towards?: Vec2, dish = DISHED) {
  const v = b.linvel();
  const into = v.x * n[0] + v.z * n[1];
  let x = along * (v.x - into * n[0]) - off * into * n[0];
  let z = along * (v.z - into * n[1]) - off * into * n[1];
  if (towards) {
    // (Dished, just a little: a ball that's nearly right comes off nearer still. Below 0 it's bowed the other way, and comes off further out.)
    const l = Math.hypot(x, z);
    const d = Math.hypot(...towards) || 1;
    const gap = Math.atan2((x * towards[1] - z * towards[0]) / (l * d), (x * towards[0] + z * towards[1]) / (l * d));
    if (Math.abs(gap) < 0.12) {
      const [c, s] = [Math.cos(gap * dish), Math.sin(gap * dish)];
      [x, z] = [x * c - z * s, x * s + z * c];
    }
  }
  send(b, x, z, r);
}
const DISHED = 0.25;
/** Has the ball come up against this face, `half` either side of its middle? If so it's off again. */
export function offFace(b: RuleBody, r: number, pos: { x: number; y: number; z: number }, f: Face, half: number, dt: number, keep: number, next?: Vec2, both = false, dish = DISHED) {
  const v = b.linvel();
  const [dx, dz] = [pos.x - f.at[0], pos.z - f.at[1]];
  let n = f.n;
  let d = dx * n[0] + dz * n[1];
  // (The back of it's `BACK` behind the front, as far as the middle of a ball's concerned.)
  if (both && d < -BACK / 2) {
    n = [-n[0], -n[1]];
    d = -d - BACK;
  }
  const into = v.x * n[0] + v.z * n[1];
  if (into >= 0 || d < -0.25 || d + into * dt > 0 || Math.abs(dx * n[1] - dz * n[0]) > half + r) return false;
  turnOff(b, r, n, keep, FACE.along, next && n === f.n ? [next[0] - pos.x, next[1] - pos.z] : undefined, dish);
  return true;
}
const BACK = 0.27;

/** Where a ball at (x, z) would be, `d` feet back the way it came. (Never past the tee.) */
export function backAlong(hole: HoleDef, x: number, z: number, d: number, r: number): Vec3 {
  const way = [hole.tee, ...(hole.flyover ?? []), hole.cup];
  let at = 0;
  let near = 0;
  let best = Infinity;
  const legs = way.slice(1).map((b, i) => {
    const a = way[i];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const u = Math.max(0, Math.min(l, ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) / l));
    const off = Math.hypot(x - a[0] - ((b[0] - a[0]) * u) / l, z - a[2] - ((b[2] - a[2]) * u) / l);
    if (off < best) [best, near] = [off, at + u];
    at += l;
    return { a, b, l };
  });
  let left = Math.max(0.8, near - d);
  for (const { a, b, l } of legs) {
    if (left > l) {
      left -= l;
      continue;
    }
    const k = left / l;
    // (A bit to one side, so they don't all end up on the same spot.)
    return [a[0] + (b[0] - a[0]) * k + ((Math.abs(x) * 7) % 0.8) - 0.4, a[1] + r + 0.02, a[2] + (b[2] - a[2]) * k + ((Math.abs(z) * 7) % 0.8) - 0.4];
  }
  return [hole.tee[0], hole.tee[1] + r + 0.02, hole.tee[2]];
}

