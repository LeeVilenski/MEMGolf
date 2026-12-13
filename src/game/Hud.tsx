"use client";

import { Fragment } from "react";
import { useGame, scoreName } from "./store";
import { WILD_WEST } from "./holes/wildWest";
import { HAUNTED_MANSION } from "./holes/hauntedMansion";

const COURSE_NAMES = {
  "wild-west": "Wild West",
  pub: "The Pub",
  "space-station": "Space Station",
  "haunted-mansion": "Haunted Mansion",
} as const;

/** Polar point on the dial. Angles in degrees, 0 = up, clockwise. */
function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

/** Power + strokes dial: the needle sweeps green → red as you pull back. */
function StrokeDial({ strokes, power }: { strokes: number; power: number }) {
  const start = -135;
  const end = 135;
  const needle = start + (end - start) * power;
  const [nx, ny] = polar(60, 60, 50, needle);
  const segs = [
    { from: -135, to: -60, c: "#46c94b" },
    { from: -60, to: 10, c: "#c5e03a" },
    { from: 10, to: 75, c: "#ffb020" },
    { from: 75, to: 135, c: "#f0412f" },
  ];
  return (
    <div className="dial">
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <circle cx="60" cy="60" r="57" fill="rgba(20,30,60,0.55)" />
        {segs.map((s) => (
          <path key={s.from} d={arc(60, 60, 48, s.from, s.to)} stroke={s.c} strokeWidth="10" fill="none" />
        ))}
        {power > 0 && (
          <path d={arc(60, 60, 48, start, needle)} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="4" fill="none" />
        )}
        <circle cx="60" cy="60" r="30" fill="#fbfaf4" stroke="#d6d2c4" strokeWidth="2" />
        {/* dimples */}
        {[
          [48, 48],
          [60, 44],
          [72, 48],
          [46, 62],
          [74, 62],
          [52, 74],
          [68, 74],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.4" fill="#e6e2d6" />
        ))}
        <line x1="60" y1="60" x2={nx} y2={ny} stroke="#3a6fd8" strokeWidth="4" strokeLinecap="round" />
        <text x="60" y="70" textAnchor="middle" fontSize="28" fontWeight="900" fill="#2e8b3a">
          {strokes}
        </text>
      </svg>
      <div className="dial-label">Strokes</div>
    </div>
  );
}

function Scorecard() {
  const course = useGame((s) => s.course);
  const scores = useGame((s) => s.scores);
  const holeIndex = useGame((s) => s.holeIndex);
  const setScorecard = useGame((s) => s.setScorecard);
  const goToHole = useGame((s) => s.goToHole);
  const restartCourse = useGame((s) => s.restartCourse);
  const done = scores.every((x) => x !== null);
  const played = scores.filter((x): x is number => x !== null);
  const total = played.reduce((a, b) => a + b, 0);
  const parPlayed = course.reduce((a, h, i) => a + (scores[i] !== null ? h.par : 0), 0);
  const diff = total - parPlayed;
  const half = (from: number) => course.slice(from, from + 9);
  const cell = (i: number) => {
    const sc = scores[i];
    const par = course[i].par;
    const cls = sc === null ? "" : sc === 1 ? "ace" : sc < par ? "under" : sc > par ? "over" : "";
    return <td className={`${cls} ${i === holeIndex ? "current" : ""}`}>{sc ?? "–"}</td>;
  };
  return (
    <div className="scorecard-wrap" onClick={() => !done && setScorecard(false)}>
      <div className="scorecard" onClick={(e) => e.stopPropagation()}>
        <div className="sc-title">{done ? "Round complete!" : "Scorecard"} · {COURSE_NAMES[course[0].course]}</div>
        {[0, 9].map((from) => (
          <table key={from}>
            <tbody>
              <tr>
                <th>Hole</th>
                {half(from).map((h, i) => (
                  <th key={i}>
                    <button className="sc-hole" onClick={() => goToHole(from + i)}>
                      {h.number}
                    </button>
                  </th>
                ))}
              </tr>
              <tr>
                <th>Par</th>
                {half(from).map((h, i) => (
                  <td key={i}>{h.par}</td>
                ))}
              </tr>
              <tr>
                <th>You</th>
                {half(from).map((_, i) => (
                  <Fragment key={i}>{cell(from + i)}</Fragment>
                ))}
              </tr>
            </tbody>
          </table>
        ))}
        <div className="sc-total">
          Total {total} · {diff === 0 ? "Level par" : diff > 0 ? `+${diff}` : diff} {played.length < course.length && `(${played.length} holes)`}
        </div>
        <div className="sc-buttons">
          {done ? (
            <button className="btn primary" onClick={restartCourse}>
              Play again
            </button>
          ) : (
            <button className="btn" onClick={() => setScorecard(false)}>
              Close
            </button>
          )}
        </div>
        {!done && <div className="sc-tip">Tap a hole number to jump to it</div>}
      </div>
    </div>
  );
}

export default function Hud() {
  const hole = useGame((s) => s.hole);
  const strokes = useGame((s) => s.strokes);
  const phase = useGame((s) => s.phase);
  const power = useGame((s) => s.power);
  const toast = useGame((s) => s.toast);
  const overview = useGame((s) => s.overview);
  const toggleOverview = useGame((s) => s.toggleOverview);
  const restartHole = useGame((s) => s.restartHole);
  const nextHole = useGame((s) => s.nextHole);
  const showScorecard = useGame((s) => s.showScorecard);
  const setScorecard = useGame((s) => s.setScorecard);
  const holeIndex = useGame((s) => s.holeIndex);
  const courseLength = useGame((s) => s.course.length);
  const selectCourse = useGame((s) => s.selectCourse);
  const scores = useGame((s) => s.scores);
  const total = scores.reduce<number>((a, b) => a + (b ?? 0), 0);
  const parSoFar = useGame((s) => s.course.reduce((a, h, i) => a + (s.scores[i] !== null ? h.par : 0), 0));
  const diff = total - parSoFar;

  return (
    <div className="hud">
      <div className="hole-title">
        <div className="hole-name">
          Hole {hole.number}: {hole.name}
        </div>
        <div className="hole-course">
          {COURSE_NAMES[hole.course]} · Par {hole.par} · Round {diff === 0 ? "E" : diff > 0 ? `+${diff}` : diff}
        </div>
      </div>

      <div className="hud-buttons">
        <button className="btn" onClick={toggleOverview} aria-label="Overview">
          {overview ? "Back" : "Overview"}
        </button>
        <button className="btn" onClick={restartHole} aria-label="Restart hole">
          Restart
        </button>
        <button className="btn" onClick={() => setScorecard(true)} aria-label="Scorecard">
          Card
        </button>
        <button className="btn" onClick={() => selectCourse(hole.course === "wild-west" ? HAUNTED_MANSION : WILD_WEST)} aria-label="Switch course">
          {hole.course === "wild-west" ? "Haunted Mansion" : "Wild West"}
        </button>
      </div>

      <StrokeDial strokes={strokes} power={power} />

      {phase === "ready" && !overview && strokes === 0 && (
        <div className="hint">
          Drag back from the ball to aim · let go to putt
          {hole.shortcutHint ? <div className="hint-sub">💀 {hole.shortcutHint}</div> : null}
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
          <div className="banner-buttons">
            <button className="btn" onClick={restartHole}>
              Replay
            </button>
            <button className="btn primary" onClick={nextHole}>
              {holeIndex + 1 < courseLength ? `Hole ${holeIndex + 2} ▶` : "Final card"}
            </button>
          </div>
        </div>
      )}

      {showScorecard && <Scorecard />}
    </div>
  );
}
