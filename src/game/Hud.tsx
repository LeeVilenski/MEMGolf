"use client";

import { useGame, scoreName } from "./store";

const COURSE_NAMES = {
  "wild-west": "Wild West",
  pub: "The Pub",
  "space-station": "Space Station",
} as const;

export default function Hud() {
  const hole = useGame((s) => s.hole);
  const strokes = useGame((s) => s.strokes);
  const phase = useGame((s) => s.phase);
  const power = useGame((s) => s.power);
  const toast = useGame((s) => s.toast);
  const overview = useGame((s) => s.overview);
  const toggleOverview = useGame((s) => s.toggleOverview);
  const restartHole = useGame((s) => s.restartHole);

  const powerColour = `hsl(${Math.round(110 - power * 110)}, 85%, 55%)`;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="plate">
          <h1>
            {COURSE_NAMES[hole.course]} · Hole {hole.number}
          </h1>
          <div className="sub">
            {hole.name} · Par {hole.par}
          </div>
        </div>
        <div className="plate score">
          <div className="sub">Strokes</div>
          <div className="big">{strokes}</div>
        </div>
      </div>

      <div className="power" aria-label="Shot power">
        <div className="power-fill" style={{ height: `${power * 100}%`, background: powerColour }} />
      </div>

      {phase === "ready" && !overview && strokes === 0 && (
        <div className="hint">
          Drag back from the ball to aim · let go to putt
          {hole.shortcutHint ? <div style={{ opacity: 0.75, fontSize: 12 }}>💀 {hole.shortcutHint}</div> : null}
        </div>
      )}

      {phase !== "sunk" && (
        <div className="hud-buttons">
          <button className="btn" onClick={toggleOverview}>
            {overview ? "Back" : "Overview"}
          </button>
          <button className="btn" onClick={restartHole}>
            Restart
          </button>
        </div>
      )}

      {toast && phase !== "sunk" && (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      )}

      {phase === "sunk" && (
        <div className="banner">
          <div className="title">{scoreName(strokes, hole.par)}</div>
          <div className="detail">
            {strokes} stroke{strokes === 1 ? "" : "s"} · Par {hole.par}
          </div>
          <button className="btn primary" onClick={restartHole}>
            Play again
          </button>
        </div>
      )}
    </div>
  );
}
