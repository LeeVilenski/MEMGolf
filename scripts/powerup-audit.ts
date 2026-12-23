// What the power-up crates hold in a game with more than one player: per
// course and overall, against each power-up's weight.
import { ALL_HOLES, COURSES } from "../src/game/holes/courses";
import { POWER_UPS, cratesFor, type PowerUpId } from "../src/game/powerups";

const ids = Object.keys(POWER_UPS) as PowerUpId[];
const cols = Object.values(COURSES).map((c) => c.holes);
const count = (holes: typeof ALL_HOLES, id: PowerUpId) => holes.reduce((n, h) => n + cratesFor(h).filter((c) => c.kind === id).length, 0);
const crates = ALL_HOLES.reduce((n, h) => n + cratesFor(h).length, 0);
const weights = ids.reduce((n, id) => n + POWER_UPS[id].weight, 0);

console.log(["power-up".padEnd(10), ...Object.keys(COURSES).map((c) => c.padStart(8)), "total".padStart(8), "share".padStart(8), "weight".padStart(8)].join(""));
for (const id of ids) {
  const n = count(ALL_HOLES, id);
  const pct = (x: number) => `${(x * 100).toFixed(0)}%`.padStart(8);
  console.log([id.padEnd(10), ...cols.map((h) => String(count(h, id)).padStart(8)), String(n).padStart(8), pct(n / crates), pct(POWER_UPS[id].weight / weights)].join(""));
}
if (process.argv.includes("--holes"))
  for (const h of ALL_HOLES) console.log(`${h.course} ${h.number} ${h.name}: ${cratesFor(h).map((c) => c.kind).join(", ") || "-"}`);
