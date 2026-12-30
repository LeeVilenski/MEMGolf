// Twists: a round with the rules bent. One comes with each day's challenge
// (daily.ts), and any round without CPUs can have one. (The CPUs work out their
// putts by the ordinary rules, so they'd be lost.) Nothing done with a twist on
// goes down in the records.
import { BALL_RADIUS } from "./constants";
import type { HoleDef } from "./holes/types";
import { POWER_UPS, type PowerUpId } from "./powerups";

export type TwistId = "moon" | "breeze" | "slick" | "souper" | "beachball" | "crates";

export interface Twist {
  id: TwistId;
  /** For `breeze`: which way it starts out blowing. For `crates`: what's in them. */
  seed: number;
}

export const TWISTS: Record<TwistId, { name: string; icon: string; blurb: string }> = {
  moon: { name: "Moon boots", icon: "🌙", blurb: "Half the gravity: everything that jumps, soars" },
  breeze: { name: "Stiff breeze", icon: "🌬️", blurb: "It pushes the ball along, a different way on every hole" },
  slick: { name: "Greased lightning", icon: "🧈", blurb: "Fast greens: go easy, it rolls for ever" },
  souper: { name: "Pea souper", icon: "🌫️", blurb: "Thick fog: you can't see far" },
  beachball: { name: "Beach ball", icon: "🏐", blurb: "A ball half as big again. It does fit in the cup" },
  crates: { name: "Job lot", icon: "📦", blurb: "The same power-up in every crate" },
};
export const TWIST_ORDER = Object.keys(TWISTS) as TwistId[];
export const isTwist = (s: unknown): s is TwistId => typeof s === "string" && Object.hasOwn(TWISTS, s);

/** Gravity on this hole, against the usual. (Out in space it's the hole's own business, and some of them float already.) */
export const gravityOf = (t: Twist | null, hole: HoleDef) => (t?.id === "moon" && hole.course !== "space" && !throws(hole) ? 0.5 : 1);

/** Is there something here that throws the ball, and is aimed for the ordinary gravity? With half as much it'd go clean over where it's meant to land. */
const throws = (hole: HoleDef) => hole.pieces.some((p) => p.kind === "cannon" || p.kind === "jumppad" || "toss" in p || "loft" in p || "lift" in p);

/** The ball's size on this round, against the usual. */
export const ballOf = (t: Twist | null) => (t?.id === "beachball" ? 1.45 : 1);
export const ballRadius = (t: Twist | null) => BALL_RADIUS * ballOf(t);

/** What there can be a whole round of: worth having on your own as well as in company. */
const LOTS: PowerUpId[] = ["spring", "ghost", "magnet", "ballgrow", "rewind"];
export const lotOf = (t: Twist | null): PowerUpId | null => (t?.id === "crates" ? LOTS[t.seed % LOTS.length] : null);

/** Which way the wind blows on this hole of the round (radians, 0 along +x). */
const windAngle = (t: Twist, holeIndex: number) => ((t.seed * 0.37 + holeIndex * 0.6180339887) % 1) * Math.PI * 2;
/** Units/s²: less than a rolling ball is slowed by, so it always stops. */
const BREEZE = 0.62;
export function breezeOf(t: Twist | null, holeIndex: number): { x: number; z: number } | null {
  if (t?.id !== "breeze") return null;
  const a = windAngle(t, holeIndex);
  return { x: Math.cos(a) * BREEZE, z: Math.sin(a) * BREEZE };
}
/** `slick`: how much of what slows a rolling ball is made up for (units/s²). */
export const SLICK = 0.42;
/** Neither does anything to a ball going slower than this, so that it comes to rest. */
export const TWIST_FROM = 0.3;

/** What to put on the screen, with the one power-up named. */
export function twistText(t: Twist) {
  const lot = lotOf(t);
  const { name, icon, blurb } = TWISTS[t.id];
  return { name, icon, blurb: lot ? `Every crate holds a ${POWER_UPS[lot].name}` : blurb };
}
