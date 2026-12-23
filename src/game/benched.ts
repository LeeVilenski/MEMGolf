import type { RapierRigidBody } from "@react-three/rapier";
import type { Vec3 } from "./holes/types";

const O = { x: 0, y: 0, z: 0 };
const fitted = new WeakSet<RapierRigidBody>();

/**
 * Taking a loose body (a golf ball, a skittle...) out of play.
 *
 * Switching one off in Rapier (0.19) now and then upsets how the *others* move
 * from then on: a putt loses its pace and pulls to one side. So this swaps the
 * body's own on/off switch for one that leaves it on in the engine, and sets it
 * aside instead, well below the course with nothing pulling on it. Everything
 * else goes on using setEnabled and isEnabled as usual.
 *
 * `aside` must be its own spot, so that things set aside never touch.
 */
export function benchable(body: RapierRigidBody, aside: Vec3) {
  if (fitted.has(body)) return;
  fitted.add(body);
  let on = true;
  body.isEnabled = () => on;
  body.setEnabled = (want: boolean) => {
    if (want === on && on) return;
    on = want;
    body.setGravityScale(on ? 1 : 0, true);
    if (on) return;
    // (Even if it's off already: something may have moved it.)
    body.setTranslation({ x: aside[0], y: aside[1], z: aside[2] }, true);
    body.setLinvel(O, true);
    body.setAngvel(O, true);
  };
}
