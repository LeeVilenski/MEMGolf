// Which holes an audit in the browser plays. The holes come from the game's own
// courses, so a new one is tested as soon as it's playable.
import { COURSES } from "../src/game/holes/courses";

/**
 * The tests to run, from the command line:
 *   (nothing)       every hole, and any `extras`
 *   pub:7,pub:9     just these
 *   part=2/5        the second of five even shares of everything (GitHub runs
 *                   each share on its own machine)
 */
export function holesToPlay(arg, extras = []) {
  const all = [...Object.entries(COURSES).flatMap(([course, { holes }]) => holes.map((_, i) => `${course}:${i + 1}`)), ...extras];
  if (!arg) return all;
  if (!arg.startsWith("part=")) return arg.split(",");
  const [part, parts] = arg.slice(5).split("/").map(Number);
  if (!(Number.isInteger(part) && Number.isInteger(parts) && part >= 1 && part <= parts)) throw new Error(`"${arg}" should be like part=2/5`);
  // Dealt out in turn, so that each share gets some of every course: some courses are much slower than others.
  return all.filter((_, i) => i % parts === part - 1);
}
