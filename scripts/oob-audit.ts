// Out-of-bounds audit: makes sure a ball can only be played from the course.
//
//   npx tsx scripts/oob-audit.ts
//
// Raised floors are drawn as solid plinths down to the desert, but only their
// top is solid, so a ball can end up inside one (on the desert, "under" the
// green), and a ball can come to rest on top of a wall or a building, "over"
// it. Both must count as out of bounds, while every real lie on the course
// (felt, ramps, planks, gullies, bunkers, the tee, the crates...) must not.
//
// For every hole this checks:
//   1. Every course surface, flat or sloped, is a fair lie for a resting ball.
//   2. The tee, crates, tunnel exits and minecart drop-offs are on the course.
//   3. Every spot on the desert or in a ravine underneath the course is out.
//   4. Every wall top a ball could sit on is out.
//   5. A ball dropping into the cup is never out on the way down (the felt
//      doesn't know about the hole, so it looks like there's nothing under it).
// Exits with 1 if anything fails.
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { COURSES, isCourseId, type CourseId } from "../src/game/holes/courses";
import { courseBelow, fellOff, hasGround, inCup, inPit, onCourseSurface, surfaceOf } from "../src/game/ballRules";
import { BALL_RADIUS, CUP_DEPTH, CUP_RADIUS, DESERT_Y, GROUND_Y } from "../src/game/constants";
import type { HoleDef, Piece } from "../src/game/holes/types";

const SAMPLE = 0.05;
const r = BALL_RADIUS;

const surfaces = (h: HoleDef) => h.pieces.filter((p) => p.kind === "floor" || p.kind === "strip" || p.kind === "path" || p.kind === "wirelip");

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
      add(Math.min(p.from[0], p.to[0]) - p.width, Math.min(p.from[2], p.to[2]) - p.width);
      add(Math.max(p.from[0], p.to[0]) + p.width, Math.max(p.from[2], p.to[2]) + p.width);
    }
    if (p.kind === "path") for (const q of p.points) add(q[0] - p.width, q[2] - p.width), add(q[0] + p.width, q[2] + p.width);
  }
  return { x1, x2, z1, z2 };
}

/** Where a ball resting on the top surface at (x, z) has its centre (lifted for the slope). */
function restingCentre(h: HoleDef, x: number, z: number, top: number) {
  const e = 0.02;
  const gx = (courseBelow(h, x + e, z, top + 0.05) ?? top) - (courseBelow(h, x - e, z, top + 0.05) ?? top);
  const gz = (courseBelow(h, x, z + e, top + 0.05) ?? top) - (courseBelow(h, x, z - e, top + 0.05) ?? top);
  const grad = Math.hypot(gx, gz) / (2 * e);
  // Ignore the cliff at a floor's edge: that's two surfaces, not a slope.
  return top + r * Math.sqrt(1 + Math.min(grad, 1) ** 2);
}

function highest(h: HoleDef, x: number, z: number) {
  let y: number | null = null;
  for (const p of surfaces(h)) {
    const s = surfaceOf(p, x, z);
    if (s !== null && (y === null || s > y)) y = s;
  }
  return y;
}

/** Could a ball rest at (x, z) on the desert or a ravine floor: out of bounds? */
function outAt(h: HoleDef, x: number, z: number, floorY: number) {
  const pos = { x, y: floorY + r, z };
  if (fellOff(h, x, pos.y, z, r)) return true;
  // The desert rule (see stepBallRules), then the at-rest rule.
  if (hasGround(h) && !inPit(h, x, z) && !onCourseSurface(h, pos, r)) return true;
  return !onCourseSurface(h, pos, r);
}

let problems = 0;
const fail = (h: HoleDef, msg: string) => {
  console.log(`  FAIL Hole ${h.number} ${h.name}: ${msg}`);
  problems++;
};

/** Checks every hole of a course, one after another. */
function auditCourse(course: string) {
  for (const h of COURSES[course as CourseId].holes) {
    const { x1, x2, z1, z2 } = bounds(h);
    let lies = 0;
    let badLies = 0;
    let firstBad = "";
    let under = 0;
    let underBad = 0;
    let firstUnder = "";

    for (let x = x1; x <= x2; x += SAMPLE)
      for (let z = z1; z <= z2; z += SAMPLE) {
        const top = highest(h, x, z);
        if (top === null) continue;

        // 1. A ball resting on the top surface here is on the course.
        // (Skip right at the cup: that ball is holed, not lying.)
        if (Math.hypot(x - h.cup[0], z - h.cup[2]) > 0.25) {
          const dip = courseBelow(h, x, z, top + 0.001) ?? top; // in a bunker
          const pos = { x, y: restingCentre(h, x, z, dip), z };
          lies++;
          if (!onCourseSurface(h, pos, r)) {
            badLies++;
            firstBad ||= `(${x.toFixed(2)}, ${z.toFixed(2)})`;
          }
        }

        // 3. The desert (or ravine floor) underneath any course surface that's
        // clear above it is out. A surface down at desert level isn't "over" it.
        const floorY = hasGround(h) && !inPit(h, x, z) ? GROUND_Y : DESERT_Y;
        const lowest = Math.min(...surfaces(h).map((p) => surfaceOf(p, x, z) ?? Infinity));
        if (lowest > floorY + 2 * r + 0.02) {
          under++;
          if (!outAt(h, x, z, floorY)) {
            underBad++;
            firstUnder ||= `(${x.toFixed(2)}, ${z.toFixed(2)})`;
          }
        }
      }

    if (badLies) fail(h, `${badLies} of ${lies} spots on the course would count as out of bounds, first at ${firstBad}`);
    if (underBad) fail(h, `${underBad} of ${under} spots under the course could be played from, first at ${firstUnder}`);

    // 2. The places the game puts a ball.
    const placed: [string, number, number, number][] = [["tee", ...h.tee]];
    for (const c of h.powerups ?? []) placed.push(["crate", ...c]);
    for (const c of h.fixedPowerups ?? []) placed.push(["crate", ...c.at]);
    for (const p of h.pieces as Piece[]) {
      if (p.kind === "tunnel") placed.push(["tunnel exit", p.exit[0] + p.exitDir[0] * 0.3, p.exit[1], p.exit[2] + p.exitDir[1] * 0.3]);
      if (p.kind === "ridecart") placed.push(["minecart drop-off", p.to[0] + p.dumpDir[0] * 0.9, p.to[1], p.to[2] + p.dumpDir[1] * 0.9]);
    }
    for (const [what, x, y, z] of placed) {
      const g = courseBelow(h, x, z, y + 0.05);
      if (g === null || !onCourseSurface(h, { x, y: g + r, z }, r)) fail(h, `the ${what} at (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) isn't on the course`);
    }

    // 4. Wall tops.
    let tops = 0;
    let topsBad = 0;
    for (const p of h.pieces) {
      if (p.kind !== "wall") continue;
      const len = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]);
      for (let t = 0; t <= len; t += SAMPLE) {
        const u = len ? t / len : 0;
        const x = p.from[0] + (p.to[0] - p.from[0]) * u;
        const z = p.from[1] + (p.to[1] - p.from[1]) * u;
        const base = (p.y ?? 0) + ((p.y2 ?? p.y ?? 0) - (p.y ?? 0)) * u;
        const top = base + (p.height ?? 0.45);
        // A wall propping up a raised plank (the bar top on Saloon Brawl) has the course right on top of it.
        const above = courseBelow(h, x, z, top + 0.1);
        if (above !== null && above >= top - 0.03) continue;
        const pos = { x, y: top + r, z };
        tops++;
        if (onCourseSurface(h, pos, r)) topsBad++;
      }
    }
    if (topsBad) fail(h, `${topsBad} of ${tops} spots on top of walls could be played from`);

    // 5. Dropping into the cup: from resting on the rim down until it's holed,
    // straight down at the centre and near the cup's side.
    const [cx, cy, cz] = h.cup;
    let drops = 0;
    for (const off of [0, (CUP_RADIUS - r) / 2, CUP_RADIUS - r - 0.005])
      for (let a = 0; a < 8; a++) {
        const x = cx + Math.cos((a * Math.PI) / 4) * off;
        const z = cz + Math.sin((a * Math.PI) / 4) * off;
        for (let y = cy + r; y > cy - CUP_DEPTH; y -= 0.002) {
          const pos = { x, y, z };
          if (inCup(h, pos)) break;
          // The desert rule (see stepBallRules), falling off, and the at-rest rule.
          const desert = hasGround(h) && y - r < GROUND_Y + 0.04 && !inPit(h, x, z) && !onCourseSurface(h, pos, r);
          if (desert || fellOff(h, x, y, z, r) || !onCourseSurface(h, pos, r)) {
            fail(h, `a ball dropping into the cup counts as out of bounds at (${x.toFixed(2)}, ${y.toFixed(3)}, ${z.toFixed(2)})`);
            a = 8;
            break;
          }
        }
        drops++;
      }

    console.log(
      `Hole ${String(h.number).padStart(2)} ${h.name.padEnd(20)} ${lies} lies checked, ${under} spots under the course, ${tops} wall-top spots, ${placed.length} placements, ${drops} drops into the cup`,
    );
  }
}

/** Checks a course in a process of its own: whether it passed, and what it had to say. */
function auditApart(course: string) {
  return new Promise<{ ok: boolean; said: string }>((done) => {
    // (execArgv is what lets the new process read TypeScript too.)
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1], course], { stdio: ["ignore", "pipe", "pipe"] });
    let said = "";
    child.stdout.on("data", (d) => (said += d));
    child.stderr.on("data", (d) => (said += d));
    child.on("error", (e) => done({ ok: false, said: `${said}${e.message}\n` }));
    child.on("close", (code) => done({ ok: code === 0, said }));
  });
}

async function main() {
  const only = process.argv[2];
  // Just one course: npx tsx scripts/oob-audit.ts pub
  if (only) {
    if (!isCourseId(only)) throw new Error(`there's no course called "${only}"`);
    auditCourse(only);
    console.log(problems ? `\n${problems} problem(s) on ${only}.` : `\nEvery hole on ${only}: balls can only be played from the course.`);
    process.exitCode = problems ? 1 : 0;
    return;
  }
  // All of them, side by side: it's minutes of arithmetic, so give every processor core a course.
  const queue = Object.keys(COURSES);
  const failed: string[] = [];
  await Promise.all(
    Array.from({ length: availableParallelism() }, async () => {
      for (let course; (course = queue.shift()); ) {
        const { ok, said } = await auditApart(course);
        if (!ok) failed.push(course);
        console.log(said);
      }
    }),
  );
  console.log(failed.length ? `Something to look at on: ${failed.join(", ")}.` : "Every course: balls can only be played from the course.");
  process.exitCode = failed.length ? 1 : 0;
}

void main();
