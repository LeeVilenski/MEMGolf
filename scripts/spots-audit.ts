// The hidden things and knick-knacks on every hole (src/game/spots.ts): there
// have to be three to find on each, all of them somewhere a ball can lie.
import { ALL_HOLES } from "../src/game/holes/courses";
import { FINDS_A_HOLE, spotsFor } from "../src/game/spots";
import { onCourseSurface } from "../src/game/ballRules";
import { BALL_RADIUS } from "../src/game/constants";

let bad = 0;
const say = (text: string) => (bad++, console.log(text));
let slowest = 0;
for (const h of ALL_HOLES) {
  const t = performance.now();
  const { finds, knacks } = spotsFor(h);
  slowest = Math.max(slowest, performance.now() - t);
  if (process.argv.includes("--holes")) console.log(h.id, "finds", JSON.stringify(finds.map((p) => p.map((v) => +v.toFixed(2)))), "knacks", knacks.length);
  if (finds.length !== FINDS_A_HOLE) say(`${h.id} ${h.name}: ${finds.length} to find`);
  if (knacks.length < 2) say(`${h.id} ${h.name}: ${knacks.length} knick-knacks`);
  for (const [x, y, z] of [...finds, ...knacks]) if (!onCourseSurface(h, { x, y: y + BALL_RADIUS, z }, BALL_RADIUS)) say(`${h.id} ${h.name}: one at ${x}, ${z} isn't on the course`);
}
console.log(`${ALL_HOLES.length} holes, ${bad} problem${bad === 1 ? "" : "s"} (slowest ${slowest.toFixed(0)} ms)`);
process.exitCode = bad ? 1 : 0;
