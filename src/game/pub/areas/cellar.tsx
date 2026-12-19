"use client";

// Dressing for holes 13-15: the cellar under the bar and the kitchen behind
// it. They're rooms of their own (PubRoom leaves them to us), so this draws
// the room as well as the props round the course.
import type { DressingProps } from "./index";
import { CELLAR_DRESSING } from "../../holes/pub/cellar";
import { CellarProp } from "../CellarProps";
import { HideInOverview } from "../Props";

/** Tall things that would get in the way of the overview camera. */
const TALL = new Set(["landlordlegs", "bulb", "chefhat", "barcounter", "heatlamps", "tickets"]);

export default function CellarDressing({ hole }: DressingProps) {
  const specs = CELLAR_DRESSING[hole.number] ?? [];
  return (
    <group>
      {specs.map((p, i) =>
        TALL.has(p.item) ? (
          <HideInOverview key={i}>
            <CellarProp piece={p} />
          </HideInOverview>
        ) : (
          <CellarProp key={i} piece={p} />
        ),
      )}
    </group>
  );
}
