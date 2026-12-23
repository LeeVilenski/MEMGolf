"use client";

import { introOf } from "./holes/intros";
import { CHALLENGES, isClean, rewardKind } from "./challenges";
import { useGame, type Toast, scoreName } from "./store";
import { OOB } from "./misses";
import Menu from "./Menu";
import { useEffect, useRef, useState } from "react";
import { gameRefs, replayState } from "./refs";
import { MAX_PER_TURN, POWER_UPS } from "./powerups";
import { medalFor, saveBest } from "./players";
import { loadRecords } from "./records";
import { canTarget, springJump } from "./powerFx";
import { FREEZE_CAP } from "./constants";
import { SPIKED_CAP } from "./west/rules";
import { keysBusy, tabbedTo } from "./KeyAim";
import { isAmbienceOn, isMuted, setAmbienceOn, onMuteChange, setMuted, unlockAudio } from "./sfx";

/** How long the "X's turn" banner stays up before play carries on by itself. */
const TURN_BANNER_MS = 750;

const COURSE_NAMES = {
  "wild-west": "Wild West",
  pub: "The Pub",
  haunted: "Haunted Mansion",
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

/** Power + strokes dial: the needle sweeps green → red as you build power. */
function DialFace({ strokes, power, cap = 1, dim = false }: { strokes: number; power: number; cap?: number; dim?: boolean }) {
  const start = -135;
  const end = 135;
  const needle = start + (end - start) * power;
  const capAngle = start + (end - start) * cap;
  const [nx, ny] = polar(60, 60, 50, needle);
  const segs = [
    { from: -135, to: -60, c: "#46c94b" },
    { from: -60, to: 10, c: "#c5e03a" },
    { from: 10, to: 75, c: "#ffb020" },
    { from: 75, to: 135, c: "#f0412f" },
  ];
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" style={dim ? { filter: "grayscale(1) brightness(0.75)" } : undefined}>
      <circle cx="60" cy="60" r="57" fill="rgba(20,30,60,0.55)" />
      {segs.map((s) => (
        <path key={s.from} d={arc(60, 60, 48, s.from, s.to)} stroke={s.c} strokeWidth="10" fill="none" />
      ))}
      {cap < 1 && <path d={arc(60, 60, 48, capAngle, end)} stroke="#bfefff" strokeWidth="12" fill="none" />}
      {power > 0 && (
        <path d={arc(60, 60, 48, start, needle)} stroke="#ffffff" strokeOpacity="0.55" strokeWidth="4" fill="none" />
      )}
      <circle cx="60" cy="60" r="30" fill="#fbfaf4" stroke="#d6d2c4" strokeWidth="2" />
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
  );
}

function vsPar(diff: number) {
  return diff === 0 ? "E" : diff > 0 ? `+${diff}` : `${diff}`;
}

/** Totals so far for one player. */
function useTotals() {
  const course = useGame((s) => s.course);
  const scores = useGame((s) => s.scores);
  return scores.map((row) => {
    let total = 0;
    let par = 0;
    let played = 0;
    row.forEach((sc, i) => {
      if (sc === null) return;
      total += sc;
      par += course[i].par;
      played++;
    });
    return { total, diff: total - par, played };
  });
}

function Scorecard() {
  const course = useGame((s) => s.course);
  const scores = useGame((s) => s.scores);
  const players = useGame((s) => s.players);
  const holeIndex = useGame((s) => s.holeIndex);
  const setScorecard = useGame((s) => s.setScorecard);
  const goToHole = useGame((s) => s.goToHole);
  const restartCourse = useGame((s) => s.restartCourse);
  const backToMenu = useGame((s) => s.backToMenu);
  const totals = useTotals();
  const done = scores.every((row) => row.every((x) => x !== null));
  const half = (from: number) => course.slice(from, from + 9);
  const cell = (p: number, i: number) => {
    const sc = scores[p][i];
    const par = course[i].par;
    const cls = sc === null ? "" : sc === 1 ? "ace" : sc < par ? "under" : sc > par ? "over" : "";
    return (
      <td key={i} className={`${cls} ${i === holeIndex ? "current" : ""}`}>
        {sc ?? "–"}
      </td>
    );
  };
  // Final standings (lowest total wins).
  const oneHuman = players.filter((p) => !p.cpu).length === 1;
  const [records] = useState(loadRecords);
  const ranking = players.map((pl, i) => ({ pl, i, ...totals[i] })).sort((a, b) => a.total - b.total);
  return (
    <div className="scorecard-wrap" onClick={() => !done && setScorecard(false)}>
      <div className="scorecard" onClick={(e) => e.stopPropagation()}>
        <div className="sc-title">{done ? "Round complete!" : "Scorecard"} · {COURSE_NAMES[course[0]?.course ?? "wild-west"]}</div>
        {done && players.length > 1 && (
          <div className="sc-winner">
            🏆 {ranking[0].pl.name} wins with {ranking[0].total} ({vsPar(ranking[0].diff)})
          </div>
        )}
        {done && <RoundMedal />}
        {[0, 9].filter((from) => from < course.length).map((from) => (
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
              {players.map((pl, p) => (
                <tr key={p}>
                  <th className="sc-name">
                    <span className="dot" style={{ background: pl.colour }} />
                    {pl.name}
                  </th>
                  {half(from).map((_, i) => cell(p, from + i))}
                </tr>
              ))}
              {oneHuman && (
                <tr className="sc-best">
                  <th>Your best</th>
                  {half(from).map((h, i) => (
                    <td key={i} className={records[h.id]?.best === 1 ? "ace" : ""}>
                      {records[h.id]?.best ?? "–"}
                    </td>
                  ))}
                </tr>
              )}
            </tbody>
          </table>
        ))}
        <div className="sc-totals">
          {players.map((pl, p) => (
            <span key={p} className="sc-total">
              <span className="dot" style={{ background: pl.colour }} />
              {pl.name}: {totals[p].total} ({vsPar(totals[p].diff)})
            </span>
          ))}
        </div>
        <div className="sc-buttons">
          {done ? (
            <>
              <button className="btn" onClick={backToMenu}>
                Menu
              </button>
              <button className="btn primary" onClick={restartCourse}>
                Play again
              </button>
            </>
          ) : (
            <>
              <button className="btn" onClick={backToMenu}>
                Quit to menu
              </button>
              <button className="btn" onClick={() => setScorecard(false)}>
                Close
              </button>
            </>
          )}
        </div>
        {!done && <div className="sc-tip">Tap a hole number to jump to it</div>}
      </div>
    </div>
  );
}

/** Medal (and new best) for the human player in a solo round. */
function RoundMedal() {
  const players = useGame((s) => s.players);
  const totals = useTotals();
  const practice = useGame((s) => s.practice);
  const humans = players.map((p, i) => ({ p, i })).filter((x) => !x.p.cpu);
  const [isBest] = useState(() => {
    if (humans.length !== 1 || practice) return false;
    const t = totals[humans[0].i];
    // Only a whole round can be the best one (you can jump about, or start from a challenge).
    if (t.played < useGame.getState().course.length) return false;
    return saveBest(useGame.getState().courseId, t.total, t.diff);
  });
  if (humans.length !== 1) return null;
  const me = totals[humans[0].i];
  if (me.played < useGame.getState().course.length) return null;
  const m = medalFor(me.diff);
  const cpuBeaten = players.every((p, i) => !p.cpu || totals[i].total > me.total);
  const hasCpus = players.some((p) => p.cpu);
  return (
    <div className="sc-medal">
      <span className="medal-icon">{m.icon}</span> {m.name} medal · {me.total} ({vsPar(me.diff)})
      {isBest && <span className="new-best"> · New best!</span>}
      {hasCpus && <div>{cpuBeaten ? "You beat the CPUs! 🤠" : "The CPUs got you this time."}</div>}
    </div>
  );
}

/** Chips along the bottom-left: who's playing, strokes this hole, whose turn. */
function PlayerStrip() {
  const players = useGame((s) => s.players);
  const balls = useGame((s) => s.balls);
  const current = useGame((s) => s.current);
  const order = useGame((s) => s.order);
  const totals = useTotals();
  if (players.length < 2) return null;
  return (
    <div className="player-strip">
      {order.map((p) => {
        const b = balls[p];
        const status = b.holed ? "✓" : b.pickedUp ? "×" : b.teed ? `${b.strokes}` : "–";
        return (
          <div key={p} className={`chip ${p === current ? "active" : ""} ${b.holed || b.pickedUp ? "done" : ""}`}>
            <span className="dot" style={{ background: players[p].colour }} />
            <span className="chip-name">{players[p].name}</span>
            <StatusBadges player={p} />
            <span className="chip-strokes">{status}</span>
            <span className="chip-total">{vsPar(totals[p].diff)}</span>
          </div>
        );
      })}
    </div>
  );
}

function StatusBadges({ player }: { player: number }) {
  const fx = useGame((s) => s.effects[player]);
  const inv = useGame((s) => s.inventory[player]);
  if (!fx) return null;
  return (
    <span className="badges">
      {fx.shield && <span title="Shield">🛡️</span>}
      {fx.frozen && <span title="Frozen">🧊</span>}
      {fx.spiked && <span title="Stuck on a cactus">🌵</span>}
      {fx.fogged && <span title="Fogged">🌫️</span>}
      {fx.fire && <span title="Leaving a fire trail">🔥</span>}
      {fx.glue && <span title="Leaving a glue trail">🧴</span>}
      {inv?.map((k, i) => (
        <span key={i} className="carried" title={POWER_UPS[k].name}>
          {POWER_UPS[k].icon}
        </span>
      ))}
    </span>
  );
}

/** 1 and 2 use the power-ups you're carrying. */
function PowerKeys({ use, cancel }: { use: (slot: number) => void; cancel: () => void }) {
  const now = useRef({ use, cancel });
  now.current = { use, cancel };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const slot = ["1", "2"].indexOf(e.key);
      if (slot >= 0 && !e.repeat && !keysBusy(e)) now.current.use(slot);
      if (e.key === "Escape") now.current.cancel();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  return null;
}

/** Your power-ups: tap to use (one per turn, before you putt). */
function PowerTray() {
  const phase = useGame((s) => s.phase);
  const current = useGame((s) => s.current);
  const inv = useGame((s) => s.inventory[s.current] ?? []);
  const used = useGame((s) => s.usedThisTurn >= MAX_PER_TURN);
  const players = useGame((s) => s.players);
  const fx = useGame((s) => s.effects[s.current]);
  const usePowerUp = useGame((s) => s.usePowerUp);
  const showToast = useGame((s) => s.showToast);
  const [picking, setPicking] = useState<number | null>(null);

  const holed = useGame((s) => s.balls[s.current]?.holed);
  const rolling = phase === "rolling";
  // An armed Spring gives a JUMP button while the ball rolls.
  const jump =
    rolling && fx?.spring ? (
      <button
        className="jump-btn"
        onPointerDown={(e) => {
          e.stopPropagation();
          springJump(current);
          useGame.getState().setEffect(current, { spring: false });
        }}
      >
        🦘 JUMP!
      </button>
    ) : null;
  const replaying = useGame((s) => s.replaying);
  if (players[current]?.cpu || replaying) return null;
  if (!(phase === "ready" || rolling) || holed || (inv.length === 0 && !jump)) return jump;

  const tap = (slot: number) => {
    const kind = inv[slot];
    const def = POWER_UPS[kind];
    if (def.needsTarget) {
      const targets = players.map((_, p) => p).filter((p) => canTarget(kind, current, p));
      if (targets.length === 0) return showToast(`${def.icon} No one to use it on yet`);
      if (targets.length === 1) return void usePowerUp(slot, targets[0]);
      return setPicking(slot);
    }
    if (kind === "rewind" && !useGame.getState().prevShot[current]) return showToast("⏪ Nothing to rewind yet");
    usePowerUp(slot);
  };

  return (
    <>
      <PowerKeys use={(slot) => !used && slot < inv.length && tap(slot)} cancel={() => setPicking(null)} />
      {jump}
      <div className={`power-tray ${rolling && !used ? "live" : ""}`}>
        {rolling && !used && inv.length > 0 && <div className="power-live">Use it now?</div>}
        {inv.map((k, i) => (
          <button
            key={i}
            className="power-btn"
            disabled={used}
            onPointerDown={(e) => {
              // Fire instantly mid-roll (a click waits for the finger to lift).
              e.stopPropagation();
              if (rolling) tap(i);
            }}
            onClick={() => !rolling && tap(i)}
          >
            <span className="power-icon">{POWER_UPS[k].icon}</span>
            <span className="power-name">{POWER_UPS[k].name}</span>
            <kbd className="for-keys">{i + 1}</kbd>
          </button>
        ))}
        {used && <div className="power-used">Used this turn</div>}
      </div>
      {picking !== null && (
        <div className="handover" onClick={() => setPicking(null)}>
          <div className="handover-card target-card" onClick={(e) => e.stopPropagation()}>
            <div className="handover-hole">
              {POWER_UPS[inv[picking]].icon} {POWER_UPS[inv[picking]].name} — who&apos;s getting it?
            </div>
            <div className="target-list">
              {players.map((pl, p) =>
                canTarget(inv[picking], current, p) ? (
                  <button
                    key={p}
                    // (So arrows aren't needed: Tab along them, Enter to choose.)
                    autoFocus={p === players.findIndex((_, q) => canTarget(inv[picking], current, q))}
                    className="btn target-btn"
                    style={{ background: pl.colour }}
                    onClick={() => {
                      usePowerUp(picking, p);
                      setPicking(null);
                    }}
                  >
                    {pl.name}
                    {useGame.getState().effects[p]?.shield ? " 🛡️" : ""}
                  </button>
                ) : null,
              )}
            </div>
            <button className="btn small" onClick={() => setPicking(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * The flyover at the start of a hole: the hole's name and par, over the view.
 * A tap or a key (Space, Enter, Escape) skips it.
 */
function Flyover() {
  const hole = useGame((s) => s.hole);
  const endFlyover = useGame((s) => s.endFlyover);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        endFlyover();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [endFlyover]);
  return (
    <div className="flyover" onPointerDown={endFlyover} role="button" aria-label="Skip the flyover">
      <div className="flyover-card">
        <div className="flyover-hole">Hole {hole.number}</div>
        <div className="flyover-name">{hole.name}</div>
        <div className="flyover-par">Par {hole.par}</div>
        <div className="flyover-line">{introOf(hole)}</div>
      </div>
      <div className="flyover-skip">Tap to skip</div>
    </div>
  );
}

/** "Pass the phone" flash between turns: shows for a moment, then play carries on. */
function Handover() {
  const player = useGame((s) => s.players[s.current]);
  const ball = useGame((s) => s.balls[s.current]);
  const hole = useGame((s) => s.hole);
  const turnId = useGame((s) => s.turnId);
  const beginTurn = useGame((s) => s.beginTurn);
  const firstOfHole = useGame((s) => s.balls.every((b) => b.strokes === 0));
  useEffect(() => {
    const t = setTimeout(() => {
      if (useGame.getState().phase === "handover") beginTurn();
    }, TURN_BANNER_MS);
    return () => clearTimeout(t);
  }, [turnId, beginTurn]);
  return (
    <div className="handover turn-flash">
      <div className="handover-card" style={{ borderColor: player.colour }}>
        {firstOfHole && (
          <div className="handover-hole">
            Hole {hole.number}: {hole.name} · Par {hole.par}
          </div>
        )}
        <div className="handover-name" style={{ color: player.colour }}>
          {player.name}
        </div>
        <div className="handover-sub">
          {ball.strokes === 0 ? "You're up — tee off" : `Your turn · ${ball.strokes} stroke${ball.strokes === 1 ? "" : "s"} so far`}
        </div>
        <div className="turn-flash-bar" style={{ background: player.colour, animationDuration: `${TURN_BANNER_MS}ms` }} />
      </div>
    </div>
  );
}

/** The hole's three challenges: which are done, which were done just now, and anything they unlocked. */
function ChallengeLine() {
  const news = useGame((s) => s.lastHoled?.news);
  const hole = useGame((s) => s.hole);
  if (!news) return null;
  return (
    <>
      <div className="challenge-line">
        {CHALLENGES.map((c, i) => (
          <span key={c.id} className={`challenge ${news.stars[i] ? "done" : ""} ${news.fresh[i] ? "fresh" : ""}`}>
            <i>{news.stars[i] ? "★" : "☆"}</i> {c.label(hole)}
          </span>
        ))}
      </div>
      {news.unlocked.map((r) => (
        <div key={r.name} className="unlock-line">
          {r.icon} <b>{r.name}</b> {rewardKind(r)} unlocked! Put it on from Golfer on the menu.
        </div>
      ))}
    </>
  );
}

/** Under the score: a new record on this hole, or the one to beat. */
function RecordLine() {
  const news = useGame((s) => s.lastHoled?.news);
  if (!news) return null;
  const { best, beat, aces } = news;
  if (news.firstAce)
    return (
      <div className="record-line">
        <b>
          ⭐ Ace collected: {news.firstAce.have} of {news.firstAce.of}
        </b>
      </div>
    );
  if (news.assisted) return <div className="record-line">🧲 In one, with a Magnet&apos;s help: not one for the ace collection</div>;
  return (
    <div className="record-line">
      {beat !== undefined && <b>New hole best! (was {beat})</b>}
      {beat !== undefined && aces > 0 && " · "}
      {aces > 0 ? `Aced ${aces === 1 ? "once" : `${aces} times`}` : beat === undefined && `Your best here: ${best}`}
    </div>
  );
}

/** Enter does whatever the main button does. */
function useEnter(go: () => void) {
  const now = useRef(go);
  now.current = go;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      // (A button that has the focus is pressed by Enter anyway.)
      if (e.key !== "Enter" || e.repeat || keysBusy(e) || tabbedTo()) return;
      e.preventDefault();
      now.current();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
}

/** Everyone has finished the hole. */
function HoleSummary() {
  const players = useGame((s) => s.players);
  const scores = useGame((s) => s.scores);
  const holeIndex = useGame((s) => s.holeIndex);
  const hole = useGame((s) => s.hole);
  const courseLength = useGame((s) => s.course.length);
  const nextHole = useGame((s) => s.nextHole);
  const restartHole = useGame((s) => s.restartHole);
  const totals = useTotals();
  const solo = players.length === 1;
  const mine = scores[0][holeIndex] ?? 0;
  useEnter(nextHole);
  return (
    <div className={`banner board-${hole.course}`}>
      {solo ? (
        <>
          <div className="title">{scoreName(mine, hole.par)}</div>
          <div className="detail">
            {mine} stroke{mine === 1 ? "" : "s"} · Par {hole.par} · Round {vsPar(totals[0].diff)}
          </div>
        </>
      ) : (
        <div className="summary">
          <div className="summary-title">Hole {hole.number} complete</div>
          {players
            .map((pl, p) => ({ pl, p, sc: scores[p][holeIndex] ?? 0 }))
            .sort((a, b) => a.sc - b.sc)
            .map(({ pl, p, sc }) => (
              <div key={p} className="summary-row">
                <span className="dot" style={{ background: pl.colour }} />
                <span className="summary-name">{pl.name}</span>
                <span className="summary-score">
                  {sc} · {scoreName(sc, hole.par)}
                </span>
                <span className="summary-total">{vsPar(totals[p].diff)}</span>
              </div>
            ))}
        </div>
      )}
      <RecordLine />
      <ChallengeLine />
      <div className="banner-buttons">
        <button className="btn" onClick={restartHole}>
          Replay
        </button>
        <button className="btn primary" onClick={nextHole}>
          {holeIndex + 1 < courseLength ? `Hole ${holeIndex + 2} ▶` : "Final card"}
        </button>
      </div>
    </div>
  );
}

/** "Held by" the space bar (pointers have ids of their own, never negative two). */
const KEYBOARD = -2;

/** Seconds for the power to climb from nothing to full while the button is held (then it falls back). */
const POWER_RISE = 1.3;

/**
 * The one shot control: the dial shows strokes in the middle and power round
 * the rim. Hold it and the power climbs to full, falls back and climbs again;
 * let go to putt at whatever it shows. Slide off and let go to cancel (or Esc).
 */
function PowerDial({ cap }: { cap: number }) {
  const phase = useGame((s) => s.phase);
  const cpu = useGame((s) => !!s.players[s.current]?.cpu);
  const overview = useGame((s) => s.overview);
  const flyover = useGame((s) => s.flyover);
  const replaying = useGame((s) => s.replaying);
  const power = useGame((s) => s.power);
  const strokes = useGame((s) => s.balls[s.current]?.strokes ?? 0);
  const btn = useRef<HTMLButtonElement>(null);
  const active = useRef<number | null>(null);
  const started = useRef(0);
  const raf = useRef(0);
  const cancelRef = useRef(false);
  const [cancel, setCancel] = useState(false);

  const stop = (fire: boolean) => {
    active.current = null;
    cancelAnimationFrame(raf.current);
    const g = useGame.getState();
    const aim = gameRefs.aim;
    gameRefs.aim = null;
    g.setPower(0);
    setCancel(false);
    cancelRef.current = false;
    const hit = gameRefs.swing ?? gameRefs.shoot;
    if (fire && aim && aim.power > 0.03 && hit && g.phase === "aiming") hit(aim.x, aim.z, aim.power);
    else if (g.phase === "aiming") g.setPhase("ready");
  };

  const canHold = !cpu && !overview && !flyover && !replaying && (phase === "ready" || phase === "aiming");
  const canHoldNow = useRef(canHold);
  canHoldNow.current = canHold;
  const aiming = phase === "aiming";

  /** The meter while held: up to full, back down, up again... */
  const tick = () => {
    if (active.current === null) return;
    const t = (performance.now() - started.current) / 1000 / POWER_RISE;
    const wave = t % 2 < 1 ? t % 2 : 2 - (t % 2);
    const p = Math.max(0.02, wave) * cap;
    const d = gameRefs.aimDir;
    gameRefs.aim = { x: d.x, z: d.z, power: cancelRef.current ? 0 : p };
    useGame.getState().setPower(cancelRef.current ? 0 : p);
    raf.current = requestAnimationFrame(tick);
  };

  /** Start the meter, held by this pointer (or by the space bar). */
  const begin = (by: number) => {
    const g = useGame.getState();
    if (!canHoldNow.current || g.phase !== "ready" || active.current !== null) return false;
    active.current = by;
    started.current = performance.now();
    cancelRef.current = false;
    g.setPhase("aiming");
    tick();
    return true;
  };

  // Holding the space bar is the same as holding the button. Escape cancels
  // either; never leave the meter running if we go away.
  useEffect(() => {
    /** On a button reached with Tab, the space bar presses that button. */
    const onAnother = () => {
      const at = tabbedTo();
      return !!at && at !== btn.current;
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape" && active.current !== null) return stop(false);
      if (e.code !== "Space" || keysBusy(e) || onAnother()) return;
      e.preventDefault();
      if (e.repeat) return;
      const g = useGame.getState();
      // Mid-roll with a Spring armed: jump.
      if (g.phase === "rolling" && !g.players[g.current]?.cpu && g.effects[g.current]?.spring) {
        springJump(g.current);
        g.setEffect(g.current, { spring: false });
        return;
      }
      begin(KEYBOARD);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      if (active.current === KEYBOARD) {
        e.preventDefault();
        stop(true);
      } else if (!onAnother() && !keysBusy(e)) e.preventDefault();
    };
    const away = () => {
      if (active.current === KEYBOARD) stop(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", away);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", away);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const offButton = (e: React.PointerEvent) => {
    const r = btn.current!.getBoundingClientRect();
    const m = 40;
    return e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m;
  };

  const label = !canHold ? "Strokes" : aiming ? (cancel ? "Cancel" : `${Math.round(power * 100)}%`) : "Hold to putt";

  return (
    <button
      ref={btn}
      className={`dial ${canHold ? "live" : ""} ${aiming ? "held" : ""} ${cancel ? "cancel" : ""}`}
      disabled={!canHold}
      aria-label={canHold ? "Hold to build power, let go to putt" : `Strokes: ${strokes}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (begin(e.pointerId)) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== active.current) return;
        const off = offButton(e);
        if (off !== cancelRef.current) {
          cancelRef.current = off;
          setCancel(off);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerId === active.current) stop(!cancelRef.current);
      }}
      onPointerCancel={(e) => {
        if (e.pointerId === active.current) stop(false);
      }}
    >
      <DialFace strokes={strokes} power={power} cap={cap} dim={cancel} />
      <span className="dial-label">
        {label}
        {canHold && !aiming && <kbd className="for-keys">Space</kbd>}
      </span>
      {aiming && <span className={`cancel-tip ${cancel ? "live" : ""}`}>{cancel ? "Let go to cancel" : "Slide off to cancel"}</span>}
    </button>
  );
}

/** While a replay runs: what's playing, slow motion, and the way out. */
function ReplayBar() {
  const replaying = useGame((s) => s.replaying);
  const setReplaying = useGame((s) => s.setReplaying);
  const players = useGame((s) => s.players);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    replayState.speed = slow ? 0.35 : 1;
  }, [slow]);
  useEffect(() => {
    if (!replaying) setSlow(false);
  }, [replaying]);
  if (!replaying) return null;
  const who = replayState.shooter >= 0 && players.length > 1 ? `${players[replayState.shooter]?.name}'s shot` : "Last shot";
  return (
    <div className="replay-bar">
      <span className="replay-rec">● REPLAY</span>
      <span className="replay-who">{who} · drag to look around</span>
      <button className="btn" onClick={() => (replayState.t = 0)}>
        Restart
      </button>
      <button className={`btn ${slow ? "primary" : ""}`} onClick={() => setSlow((v) => !v)}>
        Slow-mo
      </button>
      <button className="btn primary" onClick={() => setReplaying(false)}>
        Done
      </button>
    </div>
  );
}

/** Everything that isn't the shot itself, tucked behind one button. */
function OptionsMenu() {
  const [open, setOpen] = useState(false);
  const [muted, setM] = useState(false);
  const [ambience, setA] = useState(true);
  const phase = useGame((s) => s.phase);
  const overview = useGame((s) => s.overview);
  const replaying = useGame((s) => s.replaying);
  const hasReplay = useGame((s) => s.replayId > 0);
  const cpuTurn = useGame((s) => !!s.players[s.current]?.cpu);
  const toggleOverview = useGame((s) => s.toggleOverview);
  const playFlyover = useGame((s) => s.playFlyover);
  const flyover = useGame((s) => s.flyover);
  const restartHole = useGame((s) => s.restartHole);
  const setScorecard = useGame((s) => s.setScorecard);
  const setReplaying = useGame((s) => s.setReplaying);
  const backToMenu = useGame((s) => s.backToMenu);
  useEffect(() => {
    setM(isMuted());
    setA(isAmbienceOn());
    return onMuteChange(setM);
  }, []);
  // Close if a putt starts or a replay takes over.
  useEffect(() => {
    if (phase === "aiming" || replaying) setOpen(false);
  }, [phase, replaying]);
  // O: overview. C: scorecard. Escape: back out of whatever's open.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const g = useGame.getState();
      if (e.repeat) return;
      if (e.key === "Escape") {
        if (g.showScorecard) {
          if (!g.scores.every((r) => r.every((x) => x !== null))) g.setScorecard(false);
        } else if (g.replaying) g.setReplaying(false);
        else if (document.querySelector(".options-menu")) setOpen(false);
        else if (g.overview) g.toggleOverview();
        return;
      }
      if (e.code === "KeyC" && g.showScorecard && !g.scores.every((r) => r.every((x) => x !== null))) return g.setScorecard(false);
      if (keysBusy(e) || g.phase === "aiming" || g.phase === "swinging") return;
      if (e.code === "KeyO") g.toggleOverview();
      if (e.code === "KeyC") g.setScorecard(true);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  if (replaying || flyover) return null;

  const canReplay = hasReplay && !cpuTurn && (phase === "ready" || phase === "holeDone");
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div className="hud-buttons">
      {overview && (
        <button className="btn" onClick={toggleOverview}>
          Back
        </button>
      )}
      <button className={`btn menu-btn ${open ? "open" : ""}`} onClick={() => setOpen((v) => !v)} aria-label="Options" aria-expanded={open}>
        <span className="menu-icon" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </button>
      {open && (
        <>
          <div className="options-backdrop" onPointerDown={() => setOpen(false)} />
          <div className="options-menu" role="menu">
            {canReplay && (
              <button role="menuitem" onClick={pick(() => setReplaying(true))}>
                <span>⟲</span> Replay last shot
              </button>
            )}
            <button role="menuitem" onClick={pick(toggleOverview)}>
              <span>🗺️</span> {overview ? "Back to ball" : "Overview"}
            </button>
            {(phase === "ready" || phase === "holeDone") && !cpuTurn && (
              <button role="menuitem" onClick={pick(playFlyover)}>
                <span>🦅</span> Fly over the hole
              </button>
            )}
            <button role="menuitem" onClick={pick(() => setScorecard(true))}>
              <span>📋</span> Scorecard
            </button>
            <button role="menuitem" onClick={pick(restartHole)}>
              <span>↺</span> Restart hole
            </button>
            <button
              role="menuitem"
              onClick={() => {
                unlockAudio();
                setMuted(!muted);
              }}
            >
              <span>{muted ? "🔇" : "🔊"}</span> Sound {muted ? "off" : "on"}
            </button>
            {!muted && (
              <button
                role="menuitem"
                onClick={() => {
                  setAmbienceOn(!ambience);
                  setA(!ambience);
                }}
              >
                <span>{ambience ? "🍃" : "🤫"}</span> Background {ambience ? "on" : "off"}
              </button>
            )}
            <button role="menuitem" onClick={pick(backToMenu)}>
              <span>🏠</span> Main menu
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** What's just happened, in the lettering it deserves. */
function Callout({ toast, ace, course }: { toast: Toast; ace: boolean; course: string }) {
  if (!toast.style) return <div className={`toast ${ace ? "ace" : ""}`}>{toast.text}</div>;
  const [, icon, words] = /^(\p{Extended_Pictographic}\uFE0F?)?\s*(.*)$/u.exec(toast.text) ?? ["", "", "", toast.text];
  // Holed: chalked up (or painted) on a board, so it reads over the golfer and the confetti.
  if (toast.style === "score")
    return (
      <div className={`toast callout score ${ace ? "ace-board" : ""} lettering-${course}`} role="status">
        {toast.whose && <span className="whose">{toast.whose}</span>}
        <span className="words">{toast.text}</span>
        <span className="tally">{toast.strokes === 1 ? "in one stroke" : `in ${toast.strokes} strokes`}</span>
      </div>
    );
  if (toast.style === "event")
    return (
      <div className={`toast callout event lettering-${course}`}>
        {icon && <span className="icon">{icon}</span>}
        <span className="words">{words}</span>
      </div>
    );
  const oob = toast.text === OOB;
  return (
    <div className={`toast callout miss ${oob ? "oob" : ""} lettering-${course}`} role="status">
      {toast.whose && <span className="whose">{toast.whose}</span>}
      {icon && <span className="icon">{icon}</span>}
      <span className="words">{words}</span>
      <span className="cost">
        {oob && "Out of bounds · "}+{toast.strokes} stroke{toast.strokes === 1 ? "" : "s"}
      </span>
    </div>
  );
}

export default function Hud() {
  const hole = useGame((s) => s.hole);
  const phase = useGame((s) => s.phase);
  const toast = useGame((s) => s.toast);
  const lastHoled = useGame((s) => s.lastHoled);
  const showScorecard = useGame((s) => s.showScorecard);
  const player = useGame((s) => s.players[s.current]);
  const solo = useGame((s) => s.players.length === 1);
  const fogged = useGame((s) => !!s.effects[s.current]?.fogged);
  const frozen = useGame((s) => !!s.effects[s.current]?.frozen);
  const spiked = useGame((s) => !!s.effects[s.current]?.spiked);
  const totals = useTotals();
  const replaying = useGame((s) => s.replaying);
  const practice = useGame((s) => s.practice);
  // Still on for the "no walls" star (once there's been a putt to spoil it).
  const clean = useGame((s) => s.players.length === 1 && !s.practice && s.phase !== "holeDone" && s.balls[0].strokes > 0 && isClean(s.hole, s.balls[0]));
  const flyover = useGame((s) => s.flyover);

  if (phase === "menu") return <Menu />;

  return (
    <div className="hud">
      <div className={`hole-title ${flyover ? "hidden" : ""}`}>
        <div className="hole-name">
          Hole {hole.number}: {hole.name}
        </div>
        <div className="hole-course">
          {practice ? "Practice · " : ""}
          {COURSE_NAMES[hole.course]} · Par {hole.par}
          {solo && !practice ? ` · Round ${vsPar(totals[0].diff)}` : ""}
          {clean && <span className="still-clean"> · ★ No walls yet</span>}
        </div>
        {!solo && phase !== "holeDone" && (
          <div className="turn-chip" style={{ background: player.colour }}>
            {player.cpu && phase === "ready" ? `${player.name} is thinking…` : `${player.name}'s turn`}
          </div>
        )}
      </div>

      <OptionsMenu />

      {fogged && (phase === "ready" || phase === "aiming" || phase === "swinging" || phase === "rolling") && (
        <div className="fog-overlay">
          <div className="fog-layer a" />
          <div className="fog-layer b" />
          <span>🌫️ Fogged in!</span>
        </div>
      )}
      {frozen && (phase === "ready" || phase === "aiming") && (
        <div className="frost-overlay">
          <span>🧊 FROZEN — max {Math.round(FREEZE_CAP * 100)}% power</span>
        </div>
      )}
      {!flyover && <PowerDial cap={Math.min(frozen ? FREEZE_CAP : 1, spiked ? SPIKED_CAP : 1)} />}
      <PlayerStrip />
      {solo && (
        <div className="solo-badges">
          <StatusBadges player={0} />
        </div>
      )}
      {!flyover && <PowerTray />}
      <ReplayBar />

      {toast && phase !== "holeDone" && (
        <Callout key={toast.id} toast={toast} ace={toast.style === "score" && lastHoled?.strokes === 1} course={hole.course} />
      )}

      {phase === "handover" && !showScorecard && !flyover && <Handover />}
      {flyover && !showScorecard && <Flyover />}
      {phase === "holeDone" && !showScorecard && !replaying && <HoleSummary />}
      {showScorecard && <Scorecard />}
    </div>
  );
}
