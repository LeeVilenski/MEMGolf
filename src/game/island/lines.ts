import type { Vec3 } from "../holes/types";
import type { RuleBody } from "../ballRules";

/** Along a line of points at a steady pace, corners rounded off. */
export function alongLine(pts: Vec3[]) {
  let line = pts;
  for (let pass = 0; pass < 3; pass++)
    line = [line[0], ...line.slice(1).flatMap((b, i): Vec3[] => [0.25, 0.75].map((k) => [0, 1, 2].map((c) => line[i][c] + (b[c] - line[i][c]) * k) as Vec3)), line[line.length - 1]];
  const d = [0];
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
  return (u: number): Vec3 => {
    const at = Math.max(0, Math.min(1, u)) * d[d.length - 1];
    let i = 1;
    while (i < line.length - 1 && d[i] < at) i++;
    const k = (at - d[i - 1]) / (d[i] - d[i - 1] || 1);
    return [0, 1, 2].map((c) => line[i - 1][c] + (line[i][c] - line[i - 1][c]) * k) as Vec3;
  };
}

/**
 * Push a ball to a new ground speed, with its spin changing to go with it.
 * (Not setting the spin outright: done every step, that would brake the ball.)
 */
export function push(b: RuleBody, vx: number, vz: number, r: number) {
  const v = b.linvel();
  const w = b.angvel();
  b.setLinvel({ x: vx, y: v.y, z: vz }, true);
  b.setAngvel({ x: w.x + (vz - v.z) / r, y: w.y, z: w.z - (vx - v.x) / r }, true);
}
