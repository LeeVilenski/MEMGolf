"use client";

import dynamic from "next/dynamic";
import { loadFaces } from "@/game/faces";
import "@/game/install";
import "@/game/turning";

const Game = dynamic(() => Promise.all([import("@/game/Game"), loadFaces()]).then(([game]) => game), {
  ssr: false,
  loading: () => <div className="loading lettering-wild-west">Loading MEM Mini-Golf…</div>,
});

export default function Page() {
  return <Game />;
}
