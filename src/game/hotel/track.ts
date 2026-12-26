// A way through the air, corner by corner, with the corners rounded off: the
// glass tube at reception and the toaster's belt. The ball and the drawing both go by it.
import type { Vec3 } from "../holes/types";

const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export interface Track {
  pts: Vec3[];
  /** How far along each point is, and all of it. */
  far: number[];
  length: number;
}

const made = new WeakMap<Vec3[], Track>();
/** `r`: how far either side of a corner it starts to turn. */
export function track(corners: Vec3[], r = 0.9): Track {
  const had = made.get(corners);
  if (had) return had;
  const pts: Vec3[] = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]];
    const from = mix(b, a, Math.min(0.5, r / gap(a, b)));
    const to = mix(b, c, Math.min(0.5, r / gap(b, c)));
    for (let k = 0; k <= 6; k++) pts.push(mix(mix(from, b, k / 6), mix(b, to, k / 6), k / 6));
  }
  pts.push(corners[corners.length - 1]);
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + gap(pts[i - 1], pts[i]));
  const t = { pts, far, length: far[far.length - 1] };
  made.set(corners, t);
  return t;
}

/** Where it is, this much of the way along (0 to 1). */
export function along({ pts, far, length }: Track, u: number): Vec3 {
  const d = Math.max(0, Math.min(1, u)) * length;
  let i = 1;
  while (i < pts.length - 1 && far[i] < d) i++;
  return mix(pts[i - 1], pts[i], (d - far[i - 1]) / (far[i] - far[i - 1] || 1));
}
