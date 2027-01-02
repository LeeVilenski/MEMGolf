// "How far is it to the cup from here, going round the walls?" — a distance map
// over the hole, used by CPU players to judge where a putt leaves them.
import type { HoleDef, Vec3 } from "../holes/types";
import { BALL_RADIUS } from "../constants";
import { tileAt } from "../island/temple";
import { surfaceOf } from "../ballRules";

const CELL = 0.25;
/** Each unit along a bare plank "feels" this long to the CPU. */
const PLANK_COST = 3;
/** Any narrower than this, with no lips, and a path isn't a way to count on. */
const LEDGE = 0.4;

export interface NavField {
  /** Distance to the cup by the walkable route, or Infinity if off the course. */
  distAt: (x: number, z: number) => number;
  /** A point a short way along the best route from (x, z) — used to pick an aim line. */
  lookAhead: (x: number, z: number, maxDist: number) => Vec3 | null;
  /** The whole best route from (x, z) to the cup, cell by cell (x, z; y is 0), or [] if there is none. */
  route: (x: number, z: number) => [number, number][];
  /** Can a ball stand right here? And can it get here from the tee without a ride? */
  walkable: (x: number, z: number) => boolean;
  onFoot: (x: number, z: number) => boolean;
}

export interface NavOptions {
  /** Leave out the shortcuts that carry the ball (mine shafts, ride-on carts): the route on foot. */
  noLinks?: boolean;
  /** For a ball of some other size. */
  radius?: number;
}

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function buildNavField(hole: HoleDef, opts: NavOptions = {}): NavField {
  const R = opts.radius ?? BALL_RADIUS;
  // Bounds
  let x1 = Infinity;
  let z1 = Infinity;
  let x2 = -Infinity;
  let z2 = -Infinity;
  for (const p of hole.pieces) {
    if (p.kind === "floor") {
      x1 = Math.min(x1, p.center[0] - p.size[0] / 2);
      x2 = Math.max(x2, p.center[0] + p.size[0] / 2);
      z1 = Math.min(z1, p.center[2] - p.size[1] / 2);
      z2 = Math.max(z2, p.center[2] + p.size[1] / 2);
    } else if (p.kind === "strip" || p.kind === "path" || p.kind === "stairs") {
      for (const q of p.kind !== "path" ? [p.from, p.to] : p.points) {
        x1 = Math.min(x1, q[0] - 1);
        x2 = Math.max(x2, q[0] + 1);
        z1 = Math.min(z1, q[2] - 1);
        z2 = Math.max(z2, q[2] + 1);
      }
    }
  }
  x1 -= 1;
  z1 -= 1;
  x2 += 1;
  z2 += 1;
  const nx = Math.ceil((x2 - x1) / CELL);
  const nz = Math.ceil((z2 - z1) / CELL);
  const idx = (i: number, j: number) => j * nx + i;
  const cx = (i: number) => x1 + (i + 0.5) * CELL;
  const cz = (j: number) => z1 + (j + 0.5) * CELL;

  const onFloor = (x: number, z: number) => hole.pieces.some((p) => p.kind === "floor" && surfaceOf(p, x, z) !== null);

  // Walkable cells: on a floor or plank/ramp, not inside a wall or post.
  const walk = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = cx(i);
      const z = cz(j);
      let ok = false;
      let plankCell = false;
      for (const p of hole.pieces) {
        if (p.kind === "floor" || p.kind === "stairs") {
          if (surfaceOf(p, x, z) !== null) {
            ok = true;
            if (p.kind === "floor" && p.risky) plankCell = true;
          }
        } else if (p.kind === "strip") {
          if (!p.risky && segDist(x, z, p.from[0], p.from[2], p.to[0], p.to[2]) <= p.width / 2 - 0.02) {
            ok = true;
            // Narrow railless planks are risky: count them as a longer way round.
            if ((p.style === "plank" || p.style === "brass" || p.style === "stick") && !onFloor(x, z)) plankCell = true;
          }
        } else if (p.kind === "path") {
          // (Not one that's only there now and then.)
          if (!p.invisible && surfaceOf(p, x, z) !== null) {
            const bare = !p.lip && !onFloor(x, z);
            // (Nor a ledge hardly wider than the ball. Count on that, and a CPU keeps lining up for it instead of going round.)
            if (bare && p.width < LEDGE) continue;
            ok = true;
            if (bare) plankCell = true;
          }
        }
        if (ok && !plankCell) break;
      }
      if (!ok) continue;
      for (const p of hole.pieces) {
        if (p.kind === "wall") {
          const t = (p.thickness ?? 0.34) / 2 + R;
          if (segDist(x, z, p.from[0], p.from[1], p.to[0], p.to[1]) < t) {
            // (One with a lip up to it can be hopped, at a price.)
            if (p.step) continue;
            if (p.hop) plankCell = true;
            else ok = false;
          }
        } else if (p.kind === "post") {
          if (Math.hypot(x - p.at[0], z - p.at[2]) < p.radius + R) ok = false;
        } else if (p.kind === "bookdoor") {
          // Shut, bar a few seconds now and then. Count on it, and a CPU sits in front of it for ever.
          const way = p.flip ? -1 : 1;
          if (segDist(x, z, p.hinge[0], p.hinge[2], p.hinge[0] + way * p.length, p.hinge[2]) < 0.2 + R) ok = false;
        }
        if (p.kind === "rows" && p.rows.some((q) => Math.abs(z - q.z) < 0.35 && x > q.x1 - 0.1 && x < q.x2 + 0.1)) ok = false; // (Sat down, nearly all the time.)
        if (p.kind === "limelight" && Math.abs(z - p.line.z) < 0.4 && x > p.line.x1 && x < p.line.x2) ok = false; // (They only part for a star.)
        if (p.kind === "bridges" && p.ways.some((q) => z < q.from[2] + 0.2 && z > q.to[2] - 0.2 && Math.abs(x - q.from[0] - ((q.to[0] - q.from[0]) * (z - q.from[2])) / (q.to[2] - q.from[2])) < p.width)) ok = false; // (Two in three are painted.)
        // (The treadmills only go one way, and it isn't this one.)
        if (p.kind === "chariots" && x > p.belt.x1 && x < p.belt.x2 && z > p.belt.z1 && z < p.belt.z2) ok = false;
        if (p.kind === "traps" && p.at.some((q) => Math.abs(x - q[0]) < p.half[0] + 0.2 && Math.abs(z - q[2]) < p.half[1] + 0.15)) ok = false;
        if (p.kind === "glasses" && Math.hypot(x - p.at[0], z - p.at[2]) < 1.2) ok = false;
        if (p.kind === "boulder" && Math.abs(x - p.door) < 0.3 && z > p.hall[1] && z < p.hall[3]) ok = false; // (Shut, all but once.)
        if (p.kind === "tiles") {
          // The temple's floor: most of it drops from under a ball. The way round is the way to count on.
          const i = tileAt(p, x, z);
          if (i >= 0 && p.marks[i] !== 3) ok = false;
        }
        // (The station's airlock and baggage hatch, and the hotel's machinery: open for a first putt, and no way to count on.)
        if (p.kind === "dryer" && x > p.body[0] && x < p.body[2] && z > p.body[1] && z < p.door.z) ok = false;
        if (p.kind === "airpost" && x > p.ramp.foot - 0.4 && x < p.ramp.end + 0.3 && Math.abs(z - p.ramp.z) < p.ramp.half + 0.3) ok = false;
        if (p.kind === "revolving" && Math.hypot(x - p.at[0], z - p.at[1]) < p.radius + 0.3) ok = false;
        if (p.kind === "toaster" && x > p.slot.x && x < p.body[2] && z > p.body[1] && z < p.body[3]) ok = false;
        if (p.kind === "guestroom" && x > p.door.x1 && x < p.door.x2 && Math.abs(z - p.door.z) < 0.4) ok = false;
        if (p.kind === "beds" && x > p.ramp.x - 0.1 && x < p.ramp.x + 1.3 && z > p.ramp.z1 && z < p.ramp.z2) ok = false;
        if (p.kind === "minibar" && x > p.door.x1 && x < p.door.x2 && Math.abs(z - p.door.z) < 0.4) ok = false;
        if (p.kind === "flume" && x > p.mouth.x1 - 0.1 && x < p.mouth.x2 + 0.8 && z > p.mouth.z - 0.1 && z < p.mouth.z + 1) ok = false;
        if (p.kind === "laundry" && x > p.mouth.x1 - 0.1 && x < p.mouth.x2 + 0.8 && z > p.mouth.z - 0.1 && z < p.mouth.z + 1) ok = false;
        if (p.kind === "laundry" && x < p.desk.x + 0.2 && z > p.desk.z1 - 0.2) ok = false;
        const shut = p.kind === "missing" ? [p.wall, p.far] : p.kind === "outside" ? [p.window, p.balcony] : p.kind === "drill" ? [p.top, p.exit] : p.kind === "security" ? [p.way] : p.kind === "helipad" ? [p.way] : [];
        if (shut.some((q) => ("z" in q ? x > q.x1 - 0.1 && x < q.x2 + 0.1 && Math.abs(z - q.z) < 0.4 : z > q.z1 - 0.1 && z < q.z2 + 0.1 && Math.abs(x - q.x) < 0.4))) ok = false;
        if (p.kind === "massage" && p.hands.some((q) => x > q.x1 && x < q.x2 && Math.abs(z - q.z) < 0.4)) ok = false;
        if (p.kind === "dancefloor" && (Math.hypot(x - p.at[0], z - p.at[1]) < p.radius || [p.way, p.out].some((q) => x > q.x1 && x < q.x2 && Math.abs(z - q.z) < 0.4))) ok = false;
        if (p.kind === "butter" && x > p.from[0] && x < p.to[0] && Math.abs(z - p.from[1]) < 0.4) ok = false;
        if (p.kind === "airlock" && x > p.room[0] && x < p.room[2] && z > p.room[1] && z < p.room[3]) ok = false;
        if (p.kind === "carousel" && x > p.edge && x < p.hatch[0] + 1 && Math.abs(z - p.hatch[1]) < p.width / 2) ok = false;
        // (The door on the fourteenth only opens for the tune: nobody gets round that way.)
        if (p.kind === "tune") {
          const [[ax, az], [bx, bz]] = p.door;
          const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
          if (Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u) < 0.4) ok = false;
        }
        if (!ok) break;
      }
      if (ok) walk[idx(i, j)] = plankCell ? 3 : 1;
    }
  }

  const cellOf = (x: number, z: number) => {
    const i = Math.floor((x - x1) / CELL);
    const j = Math.floor((z - z1) / CELL);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return -1;
    return idx(i, j);
  };
  /** Nearest walkable cell to a point (within a small radius), of the ones `among` allows. */
  const nearestWalk = (x: number, z: number, among: (n: number) => boolean = () => true) => {
    const c = cellOf(x, z);
    if (c >= 0 && walk[c] && among(c)) return c;
    const i0 = Math.floor((x - x1) / CELL);
    const j0 = Math.floor((z - z1) / CELL);
    let best = -1;
    let bd = Infinity;
    for (let dj = -3; dj <= 3; dj++)
      for (let di = -3; di <= 3; di++) {
        const i = i0 + di;
        const j = j0 + dj;
        if (i < 0 || j < 0 || i >= nx || j >= nz || !walk[idx(i, j)] || !among(idx(i, j))) continue;
        const d = di * di + dj * dj;
        if (d < bd) {
          bd = d;
          best = idx(i, j);
        }
      }
    return best;
  };

  // Shortcuts that teleport the ball: mine shafts, and ride-on carts.
  const links: { from: number; to: number; cost: number }[] = [];
  for (const p of opts.noLinks ? [] : hole.pieces) {
    if (p.kind === "tunnel") {
      const a = nearestWalk(p.entrance[0], p.entrance[2]);
      const b = nearestWalk(p.exit[0] + p.exitDir[0] * 0.5, p.exit[2] + p.exitDir[1] * 0.5);
      if (a >= 0 && b >= 0) links.push({ from: a, to: b, cost: 0.5 });
    } else if (p.kind === "ridecart") {
      // The cart's pick-up spot is "walkable" and leads to the drop-off ledge.
      const pick = cellOf(p.from[0], p.from[2]);
      if (pick >= 0) {
        walk[pick] = 2;
        const drop = nearestWalk(p.to[0] + p.dumpDir[0] * 1.0, p.to[2] + p.dumpDir[1] * 1.0);
        if (drop >= 0) links.push({ from: pick, to: drop, cost: 1 });
      }
    }
  }

  // Dijkstra outwards from the cup.
  const dist = new Float32Array(nx * nz).fill(Infinity);
  // (From the course's side of any wall: a cup tight up against a pool table's cushion isn't
  // to be reached from behind it. Everywhere the tee leads to on foot is on the course.)
  const onFoot = new Uint8Array(nx * nz);
  const todo = [nearestWalk(hole.tee[0], hole.tee[2])];
  for (let n; (n = todo.pop()) !== undefined; ) {
    if (n < 0 || onFoot[n] || !walk[n]) continue;
    onFoot[n] = 1;
    const i = n % nx;
    if (i > 0) todo.push(n - 1);
    if (i < nx - 1) todo.push(n + 1);
    if (n >= nx) todo.push(n - nx);
    if (n < nx * (nz - 1)) todo.push(n + nx);
  }
  const near = nearestWalk(hole.cup[0], hole.cup[2], (n) => !!onFoot[n]);
  const start = near >= 0 ? near : nearestWalk(hole.cup[0], hole.cup[2]);
  // No way round on foot at all: then the edge nearest a waiting cart is the way to it.
  if (near < 0 && !opts.noLinks)
    for (const p of hole.pieces) {
      if (p.kind !== "ridecart") continue;
      const pick = cellOf(p.from[0], p.from[2]);
      const edge = nearestWalk(p.from[0], p.from[2], (n) => !!onFoot[n]);
      if (pick >= 0 && edge >= 0) links.push({ from: edge, to: pick, cost: 0.6 });
    }
  // On a pool table, forget the strip behind the cushions altogether: a ball resting on one is on the cloth's side.
  if (near >= 0 && hole.pieces.some((p) => p.kind === "realtable")) for (let n = 0; n < walk.length; n++) if (!onFoot[n]) walk[n] = 0;
  if (start >= 0) {
    dist[start] = 0;
    // Simple binary heap.
    const heap: number[] = [start];
    const push = (n: number) => {
      heap.push(n);
      let k = heap.length - 1;
      while (k > 0) {
        const pk = (k - 1) >> 1;
        if (dist[heap[pk]] <= dist[heap[k]]) break;
        [heap[pk], heap[k]] = [heap[k], heap[pk]];
        k = pk;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          const r = l + 1;
          let m = k;
          if (l < heap.length && dist[heap[l]] < dist[heap[m]]) m = l;
          if (r < heap.length && dist[heap[r]] < dist[heap[m]]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    const seen = new Uint8Array(nx * nz);
    const D = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, Math.SQRT2],
      [1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2],
      [-1, -1, Math.SQRT2],
    ];
    while (heap.length) {
      const n = pop();
      if (seen[n]) continue;
      seen[n] = 1;
      const i = n % nx;
      const j = (n - i) / nx;
      for (const [di, dj, c] of D) {
        const a = i + di;
        const b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const m = idx(a, b);
        if (!walk[m]) continue;
        const nd = dist[n] + c * CELL * (walk[m] === 3 ? PLANK_COST : 1);
        if (nd < dist[m]) {
          dist[m] = nd;
          push(m);
        }
      }
      // Reverse links: reaching the link's exit means its entrance is that close too.
      for (const l of links) {
        if (l.to === n && dist[n] + l.cost < dist[l.from]) {
          dist[l.from] = dist[n] + l.cost;
          push(l.from);
        }
      }
    }
  }

  const distAt = (x: number, z: number) => {
    const c = cellOf(x, z);
    if (c >= 0 && walk[c]) return dist[c];
    const n = nearestWalk(x, z);
    return n >= 0 ? dist[n] + 0.1 : Infinity;
  };

  const lookAhead = (x: number, z: number, maxDist: number): Vec3 | null => {
    let c = nearestWalk(x, z);
    if (c < 0 || !isFinite(dist[c])) return null;
    const sx = x;
    const sz = z;
    let last: Vec3 | null = null;
    for (let step = 0; step < 400; step++) {
      const i = c % nx;
      const j = (c - i) / nx;
      // Walk downhill on the distance map.
      let best = c;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const a = i + di;
          const b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
          const m = idx(a, b);
          if (walk[m] && dist[m] < dist[best]) best = m;
        }
      if (best === c) break;
      c = best;
      const bi = c % nx;
      const bj = (c - bi) / nx;
      const px = cx(bi);
      const pz = cz(bj);
      if (Math.hypot(px - sx, pz - sz) > maxDist) break;
      // Stop once the straight line from the ball would cut through a wall.
      if (!clearLine(sx, sz, px, pz)) break;
      last = [px, 0, pz];
    }
    return last;
  };

  const route = (x: number, z: number) => {
    let c = nearestWalk(x, z);
    const out: [number, number][] = [];
    if (c < 0 || !isFinite(dist[c])) return out;
    for (let step = 0; step < 20000; step++) {
      const i = c % nx;
      const j = (c - i) / nx;
      out.push([cx(i), cz(j)]);
      if (dist[c] === 0) break;
      let best = c;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const a = i + di;
          const b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
          const m = idx(a, b);
          if (walk[m] && dist[m] < dist[best]) best = m;
        }
      // A shortcut's entrance: carry on from where it comes out.
      const link = links.find((l) => l.from === c && dist[l.to] + l.cost <= dist[c] + 1e-4);
      if (link && (best === c || dist[link.to] < dist[best])) best = link.to;
      if (best === c) break;
      c = best;
    }
    return out;
  };

  const clearLine = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.5));
    for (let k = 1; k <= n; k++) {
      const c = cellOf(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
      if (c < 0 || !walk[c]) return false;
    }
    return true;
  };

  const walkable = (x: number, z: number) => {
    const c = cellOf(x, z);
    return c >= 0 && !!walk[c];
  };
  const onFootAt = (x: number, z: number) => {
    const c = cellOf(x, z);
    return c >= 0 && !!onFoot[c];
  };
  return { distAt, lookAhead, route, walkable, onFoot: onFootAt };
}
