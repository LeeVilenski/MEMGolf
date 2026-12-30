// Hills check: how far each hole's hills lift its tee, cup, risky floors and special
// pieces (all best left level), how high they go, and how steep they get (rise over run).
// Space and The Grand Bogey only.
//
//   npx tsx scripts/hills-check.ts
import { SPACE } from "../src/game/holes/space";
import { HOTEL } from "../src/game/holes/hotel";
import { landRise } from "../src/game/holes/contours";
const OK = new Set(["floor","wall","post","spaceprop","hotelprop","button","pest","spill","suds"]);
for (const h of [...SPACE, ...HOTEL]) {
  const lands = [h.contours ?? []].flat();
  if (!lands.length) { console.log(h.id, "no slopes"); continue; }
  for (const c of lands) {
    const land = { contours: c.shapes, cup: [h.cup[0], h.cup[2]] as [number, number] };
    const r = (x: number, z: number) => landRise(land, x, z);
    const say = (w: string, v: number) => Math.abs(v) > 0.01 && console.log(" ", h.id, w, v.toFixed(2));
    if (Math.abs(h.tee[1] - c.y) < 0.01) say("tee", r(h.tee[0], h.tee[2]));
    say("cup", h.cup[1] - (Math.abs(h.cup[1]-c.y)<0.5 ? c.y : h.cup[1]));
    let steep = 0, risky = 0, high = 0;
    for (const p of h.pieces) {
      if (p.kind === "floor" && p.land) {
        const [w, d] = p.size;
        const inn = (x: number, z: number) => { let ok = false; const q = p.shape!; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > z !== q[j][1] > z && x < ((q[j][0]-q[i][0])*(z-q[i][1]))/(q[j][1]-q[i][1])+q[i][0]) ok = !ok; return ok; };
        for (let i = 0; i <= w / 0.1; i++) for (let j = 0; j <= d / 0.1; j++) {
          const [x, z] = [p.center[0] - w/2 + i*0.1, p.center[2] - d/2 + j*0.1];
          if (!inn(x, z)) continue;
          high = Math.max(high, r(x, z));
          if (p.risky) risky = Math.max(risky, r(x, z));
          steep = Math.max(steep, Math.hypot(r(x+0.02,z)-r(x-0.02,z), r(x,z+0.02)-r(x,z-0.02))/0.04);
        }
      } else if (!OK.has(p.kind)) {
        // Anywhere this piece has a point on it.
        const walk = (v: unknown, k: string) => {
          if (Array.isArray(v) && typeof v[0] === "number") { if (v.length === 2) say(`${p.kind}.${k}`, r(v[0], v[1])); else if (v.length === 3 && Math.abs(v[1]-c.y)<1) say(`${p.kind}.${k}`, r(v[0], v[2])); }
          else if (Array.isArray(v)) v.forEach((q) => walk(q, k));
        };
        for (const [k, v] of Object.entries(p)) if (k !== "land") walk(v, k);
      }
    }
    say("ON THE WAY TO THE ACE", risky);
    console.log(h.id, "high", high.toFixed(2), "steepest", steep.toFixed(2));
  }
}
