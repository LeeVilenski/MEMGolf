"use client";

// Draws the Pub games corner's pieces (holes 10 to 12; see holes/pubCornerTypes.ts).
import { useContext } from "react";
import type { CornerPiece } from "../../holes/pubCornerTypes";
import { ShowcaseContext } from "../../showcase";
import { Dartboard, DartThrow, WireLip } from "./Darts";
import { FruitMachine, Jukebox } from "./Bandit";
import { SkittleBowl, Skittles } from "./Skittles";
import { PubProp } from "./CornerProps";

export const CORNER_KINDS = new Set<string>(["dartboard", "wirelip", "dartthrow", "fruitmachine", "jukebox", "skittles", "skittlebowl", "pubprop"]);

export function CornerPieceView({ piece }: { piece: CornerPiece }) {
  // A neighbouring hole seen from this one shows its course, not its room dressing.
  const showcase = useContext(ShowcaseContext);
  if (showcase && piece.kind === "pubprop") return null;
  switch (piece.kind) {
    case "dartboard":
      return <Dartboard piece={piece} />;
    case "wirelip":
      return <WireLip piece={piece} />;
    case "dartthrow":
      return <DartThrow piece={piece} />;
    case "fruitmachine":
      return <FruitMachine piece={piece} />;
    case "jukebox":
      return <Jukebox piece={piece} />;
    case "skittles":
      return <Skittles piece={piece} />;
    case "skittlebowl":
      return <SkittleBowl piece={piece} />;
    case "pubprop":
      return <PubProp piece={piece} />;
  }
}
