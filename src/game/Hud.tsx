"use client";

import { COURSES, roundName } from "./holes/courses";
import { introOf, LIFT_STOPS, roomOf } from "./holes/intros";
import { CHALLENGES, fullName, isClean } from "./challenges";
import { useGame, type Toast, scoreName, scoreTone } from "./store";
import { OOB } from "./misses";
import Menu from "./Menu";
import { useEffect, useRef, useState } from "react";
import { gameRefs, replayState } from "./refs";
import { MAX_PER_TURN, POWER_UPS } from "./powerups";
import { medalFor, saveBest } from "./players";
import { DAILY_NAME, saveDaily } from "./daily";
import { FIND_NAME, foundOf, foundOn, loadFinds } from "./finds";
import { useGhosts } from "./ghosts";
import { FINDS_A_HOLE } from "./spots";
import { breezeOf, gravityOf, twistText } from "./twists";
import { useNotices } from "./badges";
import { loadRecords } from "./records";
import { canTarget, springJump } from "./powerFx";
import { FREEZE_RUSH } from "./constants";
import { SPIKED_CAP } from "./west/rules";
import { keysBusy, tabbedTo } from "./KeyAim";
import { handsOff, role, watching } from "./online/role";
import { TURN_NAME, nextTurn, useTurn } from "./turning";
import { hostSteps, useOnline } from "./online/session";
import { OnlineStatus } from "./online/Status";
import { isAmbienceOn, isMuted, play, setAmbienceOn, onMuteChange, setMuted, unlockAudio } from "./sfx";

/** How long the "X's turn" banner stays up before play carries on by itself. */
const TURN_BANNER_MS = 750;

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
      <text x="60" y="70" textAnchor="middle" className="dial-strokes">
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
  const online = role.on;
  const guest = online && role.me !== 0;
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
        <div className="sc-title">{done ? "Round complete!" : "Scorecard"} · {roundName(course)}</div>
        {done && players.length > 1 && (
          <div className="sc-winner">
            {ranking[0].pl.name} wins with {ranking[0].total} ({vsPar(ranking[0].diff)})
          </div>
        )}
        {done && <RoundMedal />}
        {Array.from({ length: Math.ceil(course.length / 9) }, (_, k) => k * 9).map((from) => (
          <table key={from}>
            <tbody>
              <tr>
                <th>Hole</th>
                {half(from).map((h, i) => (
                  <th key={i}>
                    <button className="sc-hole" disabled={online} title={h.name} onClick={() => goToHole(from + i)}>
                      {from + i + 1}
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
              {!guest && (
                <button className="btn primary" onClick={restartCourse}>
                  Play again
                </button>
              )}
            </>
          ) : (
            <>
              <button className="btn" onClick={backToMenu}>
                {online ? "Leave game" : "Quit to menu"}
              </button>
              <button className="btn" onClick={() => setScorecard(false)}>
                Close
              </button>
            </>
          )}
        </div>
        {!done && !online && <div className="sc-tip">Tap a hole number to jump to it</div>}
      </div>
    </div>
  );
}

/** Medal (and new best) for the human player in a solo round. */
function RoundMedal() {
  const players = useGame((s) => s.players);
  const totals = useTotals();
  const practice = useGame((s) => s.practice || !!s.twist);
  const daily = useGame((s) => s.daily);
  const humans = players.map((p, i) => ({ p, i })).filter((x) => !x.p.cpu);
  const [isBest] = useState(() => {
    if (humans.length !== 1 || practice) return false;
    const t = totals[humans[0].i];
    // Only a whole round can be the best one (you can jump about, or start from a challenge).
    if (t.played < useGame.getState().course.length) return false;
    const { courseId } = useGame.getState();
    return !!courseId && saveBest(courseId, t.total, t.diff);
  });
  const [today] = useState(() => {
    const t = humans.length === 1 ? totals[humans[0].i] : null;
    return daily && t && t.played >= useGame.getState().course.length ? saveDaily(daily, t.diff) : null;
  });
  if (humans.length !== 1) return null;
  if (today)
    return (
      <div className="sc-medal">
        Today&apos;s challenge · {vsPar(totals[humans[0].i].diff)}
        {today.beat ? <span className="new-best"> · Best today!</span> : ` · Best ${vsPar(today.best)}`}
        <div>{today.streak > 1 ? `🔥 ${today.streak} days running` : "Back tomorrow for another"}</div>
      </div>
    );
  const me = totals[humans[0].i];
  if (me.played < useGame.getState().course.length) return null;
  const m = medalFor(me.diff, me.played);
  const cpuBeaten = players.every((p, i) => !p.cpu || totals[i].total > me.total);
  const hasCpus = players.some((p) => p.cpu);
  return (
    <div className="sc-medal">
      <span className={`medal ${m.name.toLowerCase()}`}>{m.name}</span> medal · {me.total} ({vsPar(me.diff)})
      {isBest && <span className="new-best"> · New best!</span>}
      {hasCpus && <div>{cpuBeaten ? "You beat the CPUs!" : "The CPUs got you this time."}</div>}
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
  const seats = useOnline((s) => s.seats);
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
            {seats[p] && !seats[p].here && <span className="chip-away">{players[p].gone ? "Left" : "Offline"}</span>}
            <StatusBadges player={p} carried />
            <span className="chip-strokes">{status}</span>
            <span className="chip-total">{vsPar(totals[p].diff)}</span>
          </div>
        );
      })}
    </div>
  );
}

/** What a player's under, and (with `carried`) what they've got up their sleeve. */
function StatusBadges({ player, carried = false }: { player: number; carried?: boolean }) {
  const fx = useGame((s) => s.effects[player]);
  const inv = useGame((s) => s.inventory[player]);
  if (!fx) return null;
  return (
    <span className="badges">
      {fx.shield && <span>Shield</span>}
      {fx.frozen && <span>Frozen</span>}
      {fx.spiked && <span>Spiked</span>}
      {fx.fogged && <span>Fogged</span>}
      {fx.fire && <span>On fire</span>}
      {fx.glue && <span>Glue</span>}
      {carried &&
        inv?.map((k, i) => (
          <span key={i} className="carried">
            {POWER_UPS[k].name}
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
        Jump!
      </button>
    ) : null;
  const replaying = useGame((s) => s.replaying);
  const away = useGame(handsOff);
  if (away || replaying) return null;
  if (!(phase === "ready" || rolling) || holed || (inv.length === 0 && !jump)) return jump;

  const tap = (slot: number) => {
    const kind = inv[slot];
    const def = POWER_UPS[kind];
    if (def.needsTarget) {
      const targets = players.map((_, p) => p).filter((p) => canTarget(kind, current, p));
      if (targets.length === 0) return showToast(kind === "swap" ? "No one close enough to swap with" : "No one to use it on yet");
      if (targets.length === 1) return void usePowerUp(slot, targets[0]);
      return setPicking(slot);
    }
    if (kind === "rewind" && !useGame.getState().prevShot[current]) return showToast("Nothing to rewind yet");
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
            <span className={`power-name ${POWER_UPS[k].attack ? "attack" : ""}`}>{POWER_UPS[k].name}</span>
            <kbd className="for-keys">{i + 1}</kbd>
          </button>
        ))}
        {used && <div className="power-used">Used this turn</div>}
      </div>
      {picking !== null && (
        <div className="handover" onClick={() => setPicking(null)}>
          <div className="handover-card target-card" onClick={(e) => e.stopPropagation()}>
            <div className="handover-hole">
              {POWER_UPS[inv[picking]].name} — who&apos;s getting it?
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
                    {useGame.getState().effects[p]?.shield ? " (shielded)" : ""}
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
  const holeIndex = useGame((s) => s.holeIndex);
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
  const lift = roomOf(hole);
  return (
    <div className="flyover" onPointerDown={endFlyover} role="button" aria-label="Skip the flyover">
      <div className="flyover-card">
        {lift && (
          <div className="lift-dial" aria-label={lift.room}>
            {/* (The needle starts from wherever the last hole was.) */}
            <div className="lift-stops" style={{ "--n": LIFT_STOPS.length, "--from": LIFT_STOPS.indexOf(lift.from), "--to": LIFT_STOPS.indexOf(lift.stop) } as React.CSSProperties}>
              {LIFT_STOPS.map((s) => <span key={s} className={s === lift.stop ? "here" : undefined}>{s === "13" && s !== lift.stop ? "·" : s}</span>)}
            </div>
            <div className="lift-room">{lift.room}</div>
          </div>
        )}
        <div className="flyover-hole">Hole {holeIndex + 1}</div>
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
  const holeIndex = useGame((s) => s.holeIndex);
  const player = useGame((s) => s.players[s.current]);
  const ball = useGame((s) => s.balls[s.current]);
  const hole = useGame((s) => s.hole);
  const turnId = useGame((s) => s.turnId);
  const beginTurn = useGame((s) => s.beginTurn);
  const firstOfHole = useGame((s) => s.balls.every((b) => b.strokes === 0));
  const theirs = useGame(watching);
  /** Watching: the banner's been up long enough (they may still be loading). */
  const [seen, setSeen] = useState(-1);
  useEffect(() => {
    const t = setTimeout(() => {
      const g = useGame.getState();
      if (g.phase === "handover" && !watching(g)) beginTurn();
      else setSeen(turnId);
    }, TURN_BANNER_MS);
    return () => clearTimeout(t);
  }, [turnId, beginTurn, theirs]);
  if (theirs && seen === turnId) return null;
  return (
    <div className="handover turn-flash">
      <div className="handover-card" style={{ borderColor: player.colour }}>
        {firstOfHole && (
          <div className="handover-hole">
            Hole {holeIndex + 1}: {hole.name} · Par {hole.par}
          </div>
        )}
        <div className="handover-name" style={{ color: player.colour }}>
          {role.on && !theirs ? "Your turn" : player.name}
        </div>
        <div className="handover-sub">
          {theirs
            ? ball.strokes === 0
              ? "is teeing off"
              : `is up next · ${ball.strokes} stroke${ball.strokes === 1 ? "" : "s"} so far`
            : ball.strokes === 0
              ? "You're up — tee off"
              : `${role.on ? "" : "Your turn · "}${ball.strokes} stroke${ball.strokes === 1 ? "" : "s"} so far`}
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
  // (Against the CPUs, unlocks are announced as they happen: badges.ts.)
  const solo = useGame((s) => s.players.length === 1);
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
      {solo && news.unlocked.map((r) => (
        <div key={`${r.kind}-${r.id}`} className="unlock-line">
          <b>{fullName(r)}</b> unlocked! Put it on from Golfer on the menu.
        </div>
      ))}
      {solo && news.keys.map((h) => (
        <div key={h.id} className="unlock-line">
          🗝️ You&apos;ve a key! <b>{h.name}</b> is open at {COURSES[h.course].name}.
        </div>
      ))}
    </>
  );
}

/** How long each notice stays up (ms): longer if there's more to read. */
const noticeTime = (text?: string) => (text ? 3500 + 45 * text.length : 2500);

/** A badge just earned, dropping in at the top: one at a time, tap to put it away. */
function Notices() {
  const notice = useNotices((s) => s.queue[0]);
  const next = useNotices((s) => s.next);
  const id = notice?.id;
  const time = noticeTime(notice?.text);
  useEffect(() => {
    if (id === undefined) return;
    play("pickup");
    const t = setTimeout(next, time);
    return () => clearTimeout(t);
  }, [id, next, time]);
  if (!notice) return null;
  return (
    <button key={notice.id} className={`notice-card ${notice.text ? "" : "small"}`} onClick={next}>
      <span className="badge-icon">{notice.icon}</span>
      <span role="status">
        <b>{notice.title}</b>
        {notice.text && <small>{notice.text}</small>}
        {notice.prize && <small className="notice-prize">Prize: {notice.prize}</small>}
      </span>
    </button>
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
  if (news.assisted) return <div className="record-line">In one, with a Magnet&apos;s help: not one for the ace collection</div>;
  return (
    <div className="record-line">
      {beat !== undefined && <b>New hole best! (was {beat})</b>}
      {beat !== undefined && aces > 0 && " · "}
      {aces > 0 ? `Aced ${aces === 1 ? "once" : `${aces} times`}` : beat === undefined && `Your best here: ${best}`}
    </div>
  );
}

/** How many of the things hidden on this hole have been found. */
function FindsLine() {
  const hole = useGame((s) => s.hole);
  const counts = useGame((s) => !s.practice && !s.twist && s.players.filter((p) => !p.cpu).length === 1);
  const course = COURSES[hole.course].holes;
  const [{ n, all }] = useState(() => {
    const finds = loadFinds();
    return { n: foundOn(finds, hole), all: foundOf(finds, course) };
  });
  if (!counts) return null;
  const { icon, many } = FIND_NAME[hole.course];
  return (
    <div className="record-line">
      {icon} {n === FINDS_A_HOLE ? `All ${n} ${many} found` : `${n} of ${FINDS_A_HOLE} hidden ${many} found`} · {all}/{course.length * FINDS_A_HOLE} on the course
    </div>
  );
}

/** What's different about this round; and, if it's the wind, which way it's blowing as you look. */
function TwistChip() {
  const twist = useGame((s) => s.twist);
  const holeIndex = useGame((s) => s.holeIndex);
  // What it does, spelt out until you've had your first putt (unless it makes no difference on this hole).
  const spell = useGame((s) => s.balls[s.current]?.strokes === 0 && (s.phase === "ready" || s.phase === "aiming") && !(s.twist?.id === "moon" && gravityOf(s.twist, s.hole) === 1));
  const arrow = useRef<HTMLElement>(null);
  const wind = breezeOf(twist, holeIndex);
  const blowing = !!wind;
  useEffect(() => {
    if (!blowing) return;
    let id = 0;
    const turn = () => {
      const w = breezeOf(twist, holeIndex);
      const d = gameRefs.aimDir;
      // Up the screen is the way you're facing.
      if (w && arrow.current) arrow.current.style.transform = `rotate(${Math.atan2(d.x * w.z - d.z * w.x, d.x * w.x + d.z * w.z)}rad)`;
      id = requestAnimationFrame(turn);
    };
    turn();
    return () => cancelAnimationFrame(id);
  }, [blowing, twist, holeIndex]);
  if (!twist) return null;
  const { icon, name, blurb } = twistText(twist);
  return (
    <div className="twist-chip" title={blurb}>
      {icon} {name}
      {wind && (
        <i ref={arrow} aria-hidden>
          ↑
        </i>
      )}
      {spell && <small>{blurb}</small>}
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
  const setScorecard = useGame((s) => s.setScorecard);
  // Online, it's the host who moves everybody on.
  const guest = role.on && role.me !== 0;
  const lastHole = holeIndex + 1 >= courseLength;
  const on = guest ? () => lastHole && setScorecard(true) : nextHole;
  useEnter(on);
  return (
    <div className="banner board">
      {solo ? (
        <>
          <div className={`title score ${scoreTone(mine, hole.par)} lettering-${hole.course}`}>
            <span className="words">{scoreName(mine, hole.par)}</span>
          </div>
          <div className="detail">
            {mine} stroke{mine === 1 ? "" : "s"} · Par {hole.par} · Round {vsPar(totals[0].diff)}
          </div>
        </>
      ) : (
        <div className="summary">
          <div className="summary-title">Hole {holeIndex + 1} complete</div>
          {players
            .map((pl, p) => ({ pl, p, sc: scores[p][holeIndex] ?? 0 }))
            .sort((a, b) => a.sc - b.sc)
            .map(({ pl, p, sc }) => (
              <div key={p} className="summary-row">
                <span className="dot" style={{ background: pl.colour }} />
                <span className="summary-name">{pl.name}</span>
                <span className="summary-score">
                  {sc} · <b className={`score-name ${scoreTone(sc, hole.par)} lettering-${hole.course}`}>{scoreName(sc, hole.par)}</b>
                </span>
                <span className="summary-total">{vsPar(totals[p].diff)}</span>
              </div>
            ))}
        </div>
      )}
      <RecordLine />
      <ChallengeLine />
      <FindsLine />
      <div className="banner-buttons">
        {!guest && (
          <button className="btn" onClick={restartHole}>
            Replay
          </button>
        )}
        {guest && !lastHole ? (
          <div className="summary-wait">Waiting for {players[0].name} to start hole {holeIndex + 2}…</div>
        ) : (
          <button className="btn primary" onClick={on}>
            {lastHole ? "Final card" : `Hole ${holeIndex + 2} ▶`}
          </button>
        )}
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
 * let go to putt at whatever it shows (frozen, it races). Slide off and let go to cancel (or Esc).
 */
function PowerDial({ cap, frozen }: { cap: number; frozen: boolean }) {
  const phase = useGame((s) => s.phase);
  const away = useGame(handsOff);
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
  /** Which tenth of the dial was last clicked past. */
  const notch = useRef(0);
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

  const canHold = !away && !overview && !flyover && !replaying && (phase === "ready" || phase === "aiming");
  const canHoldNow = useRef(canHold);
  canHoldNow.current = canHold;
  const aiming = phase === "aiming";
  // (Read as it runs: the key listeners below keep the first render's functions.)
  const meter = useRef({ cap, rush: 1 });
  meter.current = { cap, rush: frozen ? FREEZE_RUSH : 1 };

  /** The meter while held: up to full, back down, up again... */
  const tick = () => {
    if (active.current === null) return;
    const t = ((performance.now() - started.current) / 1000 / POWER_RISE) * meter.current.rush;
    const wave = t % 2 < 1 ? t % 2 : 2 - (t % 2);
    const p = Math.max(0.02, wave) * meter.current.cap;
    const d = gameRefs.aimDir;
    gameRefs.aim = { x: d.x, z: d.z, power: cancelRef.current ? 0 : p };
    useGame.getState().setPower(cancelRef.current ? 0 : p);
    // A click for every tenth it goes past.
    const n = cancelRef.current ? 0 : Math.min(10, Math.round(wave * 10));
    if (n && n !== notch.current) play("notch", 1, n / 10);
    notch.current = n;
    raf.current = requestAnimationFrame(tick);
  };

  /** Start the meter, held by this pointer (or by the space bar). */
  const begin = (by: number) => {
    const g = useGame.getState();
    if (!canHoldNow.current || g.phase !== "ready" || active.current !== null) return false;
    active.current = by;
    started.current = performance.now();
    notch.current = 0;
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
      if (g.phase === "rolling" && !handsOff(g) && g.effects[g.current]?.spring) {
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
      {aiming && !away && <span className={`cancel-tip ${cancel ? "live" : ""}`}>{cancel ? "Let go to cancel" : "Slide off to cancel"}</span>}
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
      <span className="replay-rec">● Replay</span>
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
  const ghosts = useGhosts();
  const { turn, can: canTurn } = useTurn();
  const cpuTurn = useGame((s) => !!s.players[s.current]?.cpu);
  const toggleOverview = useGame((s) => s.toggleOverview);
  const playFlyover = useGame((s) => s.playFlyover);
  const flyover = useGame((s) => s.flyover);
  const restart = useGame((s) => s.restartHole);
  const restartHole = () => (role.on ? hostSteps(restart) : restart());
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

  const canFly = !cpuTurn && (phase === "ready" || phase === "holeDone");
  const canReplay = hasReplay && canFly;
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
            {/* (What can't be done just now is greyed out, not left out, so nothing moves about.) */}
            <button role="menuitem" disabled={!canReplay} onClick={pick(() => setReplaying(true))}>
              Replay last shot
            </button>
            <button role="menuitem" onClick={pick(toggleOverview)}>
              {overview ? "Back to ball" : "Overview"}
            </button>
            <button role="menuitem" disabled={!canFly} onClick={pick(playFlyover)}>
              Fly over the hole
            </button>
            <button role="menuitem" onClick={pick(() => setScorecard(true))}>
              Scorecard
            </button>
            {!(role.on && role.me !== 0) && (
              <button role="menuitem" onClick={pick(restartHole)}>
                Restart hole{role.on ? " for everyone" : ""}
              </button>
            )}
            <button
              role="menuitem"
              onClick={() => {
                unlockAudio();
                setMuted(!muted);
              }}
            >
              Sound {muted ? "off" : "on"}
            </button>
            <button
              role="menuitem"
              disabled={muted}
              onClick={() => {
                setAmbienceOn(!ambience);
                setA(!ambience);
              }}
            >
              Background {ambience ? "on" : "off"}
            </button>
            {!role.on && (
              <button role="menuitem" onClick={() => ghosts.set(!ghosts.on)}>
                Ghost of your best {ghosts.on ? "on" : "off"}
              </button>
            )}
            {canTurn && (
              <button role="menuitem" onClick={nextTurn}>
                Screen: {TURN_NAME[turn]}
              </button>
            )}
            <button role="menuitem" onClick={pick(backToMenu)}>
              {role.on ? (role.me === 0 ? "End game" : "Leave game") : "Main menu"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** What's just happened, in the lettering it deserves. */
function Callout({ toast, ace, course }: { toast: Toast; ace: boolean; course: string }) {
  const words = toast.text;
  if (toast.style === "score")
    return (
      <div className={`toast callout score ${toast.tone} ${ace ? "ace-board" : ""} lettering-${course}`} role="status">
        {toast.whose && <span className="whose">{toast.whose}</span>}
        <span className="words">{words}</span>
        <span className="tally">{toast.strokes === 1 ? "in one stroke" : `in ${toast.strokes} strokes`}</span>
      </div>
    );
  // (Anything long enough to need reading goes on a board, in the plainer hand.)
  if (!toast.style && words.length > 34) return <div className="toast notice">{words}</div>;
  if (toast.style !== "miss")
    return (
      <div className={`toast callout event lettering-${course}`}>
        <span className="words">{words}</span>
      </div>
    );
  const oob = toast.text === OOB;
  return (
    <div className={`toast callout miss ${oob ? "oob" : ""} lettering-${course}`} role="status">
      {toast.whose && <span className="whose">{toast.whose}</span>}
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
  const clean = useGame((s) => s.players.length === 1 && !s.practice && !s.twist && s.phase !== "holeDone" && s.balls[0].strokes > 0 && isClean(s.hole, s.balls[0]));
  const daily = useGame((s) => s.daily);
  const flyover = useGame((s) => s.flyover);
  const theirs = useGame(watching);
  // (Which hole it is in the round, not on its own course: the two differ in a mixed round.)
  const holeIndex = useGame((s) => s.holeIndex);
  const mixed = useGame((s) => s.courseId === null);

  if (phase === "menu") return <Menu />;

  return (
    <div className={`hud lettering-${hole.course}`}>
      <div className={`hole-title ${flyover ? "hidden" : ""}`}>
        <div className="hole-name">
          Hole {holeIndex + 1}: {hole.name}
        </div>
        <div className="hole-course">
          {practice ? "Practice · " : daily ? `${DAILY_NAME} · ` : ""}
          {COURSES[hole.course].name}
          {mixed && ` ${hole.number}`} · Par {hole.par}
          {solo && !practice ? ` · Round ${vsPar(totals[0].diff)}` : ""}
          {clean && <span className="still-clean"> · ★ No walls yet</span>}
        </div>
        <TwistChip />
        {!solo && phase !== "holeDone" && (
          <div className="turn-chip" style={{ background: player.colour }}>
            {player.cpu && phase === "ready" ? `${player.name} is thinking…` : role.on && !theirs ? "Your turn" : `${player.name}'s turn`}
          </div>
        )}
      </div>

      <OptionsMenu />

      {fogged && !theirs && (phase === "ready" || phase === "aiming" || phase === "swinging" || phase === "rolling") && (
        <div className="fog-overlay">
          <div className="fog-layer a" />
          <div className="fog-layer b" />
          <span>Fogged in!</span>
        </div>
      )}
      {frozen && !theirs && (phase === "ready" || phase === "aiming") && (
        <div className="frost-overlay">
          <span>Frozen — the power meter races!</span>
        </div>
      )}
      {!flyover && <PowerDial cap={spiked ? SPIKED_CAP : 1} frozen={frozen} />}
      <PlayerStrip />
      {solo && (
        <div className="solo-badges">
          <StatusBadges player={0} />
        </div>
      )}
      {!flyover && <PowerTray />}
      <ReplayBar />

      {toast && phase !== "holeDone" && (
        <Callout key={toast.id} toast={toast} ace={toast.style === "score" && toast.strokes === 1} course={hole.course} />
      )}

      {phase === "handover" && !showScorecard && !flyover && <Handover />}
      {flyover && !showScorecard && <Flyover />}
      {phase === "holeDone" && !showScorecard && !replaying && <HoleSummary />}
      {showScorecard && <Scorecard />}
      <Notices />
      <OnlineStatus />
    </div>
  );
}
