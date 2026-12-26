// Lists chamfered corners per hole and any short diagonal wall that looks like
// a chamfer but didn't square off a floor (felt would poke out past it).
import { WILD_WEST } from "../src/game/holes/wildWest";
import { PUB } from "../src/game/holes/pub";
import { HAUNTED } from "../src/game/holes/haunted";
import { ISLAND } from "../src/game/holes/island";
import { THEATRE } from "../src/game/holes/theatre";
import { SPACE } from "../src/game/holes/space";
import { HOTEL } from "../src/game/holes/hotel";
import type { FloorPiece, WallPiece } from "../src/game/holes/types";

for (const h of [...WILD_WEST, ...PUB, ...HAUNTED, ...ISLAND, ...THEATRE, ...SPACE, ...HOTEL]) {
  const floors = h.pieces.filter((p): p is FloorPiece => p.kind === "floor");
  const squared = floors.filter((f) => f.squared);
  const cuts = squared.reduce((n, f) => n + (f.shape!.length - 4), 0);
  const walls = h.pieces.filter((p): p is WallPiece => p.kind === "wall");
  const missed: string[] = [];
  for (const w of walls) {
    const dx = w.to[0] - w.from[0];
    const dz = w.to[1] - w.from[1];
    const l = Math.hypot(dx, dz);
    const diag = Math.abs(Math.abs(dx) - Math.abs(dz)) < 0.05 * l;
    if (!diag || l > 2.6) continue;
    // Is the wall's mid-point on an edge of a squared outline?
    const mx = (w.from[0] + w.to[0]) / 2;
    const mz = (w.from[1] + w.to[1]) / 2;
    const hit = floors.some((f) => {
      const s = f.shape;
      if (!s) return false;
      return s.some((a, i) => {
        const b = s[(i + 1) % s.length];
        const ex = b[0] - a[0], ez = b[1] - a[1];
        const L = Math.hypot(ex, ez);
        const off = Math.abs((mx - a[0]) * ez - (mz - a[1]) * ex) / L;
        const t = ((mx - a[0]) * ex + (mz - a[1]) * ez) / L;
        return off < 0.05 && t > 0 && t < L;
      });
    });
    if (!hit) missed.push(`(${w.from.map((v) => v.toFixed(2))})→(${w.to.map((v) => v.toFixed(2))}) y=${w.y ?? 0}`);
  }
  console.log(`${h.number}`.padStart(2), `corners squared: ${cuts}`, missed.length ? `\n     unmatched diagonals: ${missed.join("; ")}` : "");
}
