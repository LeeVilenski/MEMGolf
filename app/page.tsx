"use client";

import dynamic from "next/dynamic";

const Game = dynamic(() => import("@/game/Game"), {
  ssr: false,
  loading: () => <div className="loading">Loading MEM Mini-Golf…</div>,
});

export default function Page() {
  return <Game />;
}
