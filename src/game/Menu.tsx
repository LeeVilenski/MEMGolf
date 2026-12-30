"use client";

import { CHARACTERS } from "./avatar/golfer";
import GolferPreview from "./GolferPreview";
import HolePicker from "./HolePicker";
import { Choice, CourseTabs, LockedHole } from "./MenuParts";
import { isOpen, nextKey, openHoles, starsToGo } from "./keys";
import { DEFAULT_PICK, loadPick, pickedHoles, savePick, type HolePick } from "./holePick";
import { dailyFor, loadDaily, streakNow } from "./daily";
import { FIND_NAME, foundOf, foundOn, loadFinds } from "./finds";
import { KNACKS, KNACKS_ON } from "./knacks";
import { FINDS_A_HOLE } from "./spots";
import { TWISTS, TWIST_ORDER, twistText, type TwistId } from "./twists";
import { askToInstall, useInstall } from "./install";
import { TURN_NAME, nextTurn, useTurn } from "./turning";
import OnlineMenu from "./online/OnlineMenu";
import { leave, tidyCode, useOnline } from "./online/session";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { loadRound, roundHoles, type SavedRound } from "./savedRound";
import { ALL_HOLES, COURSES, COURSE_ORDER, OPEN_COURSES, courseOf, isCourseId, roundName, type CourseId } from "./holes/courses";
import { useGame } from "./store";
import { holesAced, progress as progressFrom, type HoleRecords } from "./records";
import { ACE_REWARDS, CHALLENGES, HALF_REWARDS, PRIZES, REWARDS, earned, fullName, holeStars, wear, wearing, type ItemKind, type Progress, type Reward } from "./challenges";
import { BADGES, BADGE_GROUPS, badgePrize, findsFor, knacksFor, prizesWon, rewardHow, rewardPrice, whereYouStand } from "./badges";
import {
  CPU_PLAYERS,
  DEFAULT_PLAYERS,
  loadBest,
  medalFor,
  type CpuLevel,
  HAIR_COLOURS,
  HAIR_STYLES,
  SKIN_TONES,
  loadSavedPlayers,
  savePlayers,
  type Player,
} from "./players";

const HAIR_LABEL = { quiff: "Quiff", spiky: "Spiky", bun: "Bun" } as const;
const SHIRTS = ["#e23b3b", "#2f7fd6", "#f2b81f", "#8e44c9", "#2bb673", "#ff7a2f", "#222831", "#f4f1e8"];
const TRAINERS = ["#e6463a", "#f4f1e8", "#2bb673", "#222831", "#2f7fd6", "#f2b81f"];
const SLEEVES = ["#f4f1e8", ...SHIRTS.filter((c) => c !== "#f4f1e8")];
const TROUSERS = ["#33364a", "#222831", "#4a6a8a", "#8a6d47", "#e9dcc0", "#5a6b3c", "#7a2f3a", "#f4f1e8"];

/** How long each hole shows behind the menu before the next one. */
const PREVIEW_SECONDS = 12;

const NO_RECORDS: HoleRecords = {};
const NO_PROGRESS = progressFrom(NO_RECORDS);

/** "holes": choosing what to play, after "single" or "pass". */
type Screen = "home" | "single" | "pass" | "holes" | "practice" | "challenges" | "golfer" | "howto" | "install" | "online" | "daily";

/* ---------- Icons (simple line drawings, drawn in currentColor) ---------- */

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const ICONS = {
  sun: icon(
    <>
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
      <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
    </>,
  ),
  play: icon(<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />),
  flag: icon(
    <>
      <path d="M7 21V3.5" />
      <path d="M7 4h10l-2.5 3.5L17 11H7" fill="currentColor" stroke="none" />
      <ellipse cx="9.5" cy="21" rx="5" ry="1.2" />
    </>,
  ),
  target: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    </>,
  ),
  people: icon(
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16.5 14c2.6.1 4.1 2 4.5 4.5" />
    </>,
  ),
  star: icon(<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />),
  globe: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 2.6 4 5.6 4 9s-1 6.4-4 9c-3-2.6-4-5.6-4-9s1-6.4 4-9z" />
    </>,
  ),
  lock: icon(
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>,
  ),
  person: icon(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 21c.8-4.2 3.8-6.8 7.5-6.8s6.7 2.6 7.5 6.8" />
    </>,
  ),
  help: icon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.6 2.6 0 0 1 5 1c0 1.8-2.5 2.2-2.5 4" />
      <circle cx="12" cy="17.6" r="0.6" fill="currentColor" />
    </>,
  ),
  turn: icon(
    <>
      <rect x="8" y="5.5" width="8" height="13" rx="1.5" />
      <path d="M3.5 9.5v-3a3 3 0 0 1 3-3M20.5 14.5v3a3 3 0 0 1-3 3" />
    </>,
  ),
  install: icon(
    <>
      <path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5" />
      <path d="M4 16.5v4h16v-4" />
    </>,
  ),
  share: icon(
    <>
      <path d="M12 14.5v-11M8.5 6.5L12 3l3.5 3.5" />
      <path d="M8 10H5.5v11h13V10H16" />
    </>,
  ),
  back: icon(<path d="M15 5l-7 7 7 7" />),
};

/* ---------- Building blocks ---------- */

function Tile({
  colour,
  ic,
  title,
  sub,
  onClick,
  wide,
  hero,
  locked,
}: {
  colour: string;
  ic: ReactNode;
  title: string;
  sub: string;
  onClick?: () => void;
  wide?: boolean;
  hero?: boolean;
  locked?: boolean;
}) {
  return (
    <button
      className={`mtile ${colour} ${wide ? "wide" : ""} ${hero ? "hero" : ""} ${locked ? "locked" : ""}`}
      onClick={onClick}
      disabled={locked}
      aria-disabled={locked}
    >
      <span className="mtile-icon">{ic}</span>
      <span className="mtile-text">
        <span className="mtile-title">{title}</span>
        <span className="mtile-sub">{sub}</span>
      </span>
    </button>
  );
}

function Swatches({ colours, value, onPick }: { colours: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="swatches">
      {colours.map((c) => (
        <button
          key={c}
          className={`swatch ${c === value ? "on" : ""}`}
          style={{ background: c }}
          onClick={() => onPick(c)}
          aria-label={c}
        />
      ))}
    </div>
  );
}

/** Each thing for one slot: plain, then what there is to unlock. Tapping a locked one only tries it on in the preview. */
function Unlocks({
  label,
  kind,
  plain,
  player,
  progress,
  trying,
  extra,
  onPick,
  onTry,
}: {
  label: string;
  kind: ItemKind;
  /** What it's called with nothing picked. */
  plain: string;
  player: Player;
  progress: Progress;
  trying: Reward | null;
  /** One more that's always there. */
  extra?: { id: string; name: string };
  onPick: (kind: ItemKind, id: string | null) => void;
  onTry: (r: Reward) => void;
}) {
  const on = wearing(player, kind);
  const all = PRIZES.filter((r) => r.kind === kind);
  const [yours, locked] = [all.filter((r) => earned(r, progress)), all.filter((r) => !earned(r, progress))];
  const free: { id: string | null; name: string }[] = [{ id: null, name: plain }, ...(extra ? [extra] : [])];
  return (
    <div className="look-row">
      <span>
        {label}
        <small>
          {yours.length}/{all.length}
        </small>
      </span>
      <div className="mchoice small look-who">
        {[...free, ...yours].map((o) => (
          <button key={o.id ?? "plain"} className={`mchoice-opt ${(on ?? null) === o.id ? "on" : ""}`} aria-pressed={(on ?? null) === o.id} onClick={() => onPick(kind, o.id)}>
            {o.name}
          </button>
        ))}
        {locked.map((r) => (
          <button key={r.id} className={`mchoice-opt locked ${trying === r ? "trying" : ""}`} aria-label={`Try ${r.name}. Locked: ${rewardHow(r, progress)}`} onClick={() => onTry(r)}>
            {r.name} · {rewardPrice(r)}
          </button>
        ))}
      </div>
    </div>
  );
}

type LookTab = "golfer" | "clothes" | "extras" | "kit";
const LOOK_TABS: { v: LookTab; label: string }[] = [
  { v: "golfer", label: "Golfer" },
  { v: "clothes", label: "Clothes" },
  { v: "extras", label: "Hats" },
  { v: "kit", label: "Kit" },
];

function LookEditor({ player, progress, onChange: change }: { progress: Progress; player: Player; onChange: (f: (p: Player) => Player) => void }) {
  const [tab, setTab] = useState<LookTab>("golfer");
  // Something locked being tried on: shown in the preview, never kept.
  const [trying, setTrying] = useState<Reward | null>(null);
  const onChange = (f: (p: Player) => Player) => {
    setTrying(null);
    change(f);
  };
  const shown = useMemo(() => (trying ? wear(player, trying.kind, trying.id) : player), [player, trying]);
  const look = (patch: Partial<Player["look"]>) => onChange((pl) => ({ ...pl, look: { ...pl.look, ...patch } }));
  const own = !player.look.character;
  const slot = { player, progress, trying, onTry: setTrying, onPick: (kind: ItemKind, id: string | null) => onChange((pl) => wear(pl, kind, id)) };
  return (
    <div className="look-editor">
      <GolferPreview
        look={shown.look}
        colour={shown.colour}
        ball={shown.ball}
        trail={shown.trail}
        view={tab === "extras" ? "head" : tab === "kit" ? "ball" : "all"}
        caption={trying ? `${fullName(trying)}: ${rewardHow(trying, progress)}` : undefined}
      />
      <Choice
        options={LOOK_TABS}
        value={tab}
        onPick={(t) => {
          setTab(t);
          setTrying(null);
        }}
        label={(t) => LOOK_TABS.find((x) => x.v === t)!.label}
      />
      {tab === "golfer" && (
        <>
          <div className="look-row">
            <span>Golfer</span>
            <div className="mchoice small look-who">
              <button className={`mchoice-opt ${own ? "on" : ""}`} onClick={() => look({ character: undefined })}>
                My look
              </button>
              {CHARACTERS.map((c) => (
                <button key={c.id} className={`mchoice-opt ${player.look.character === c.id ? "on" : ""}`} onClick={() => look({ character: c.id })}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          {own && (
            <>
              <div className="look-row">
                <span>Skin</span>
                <Swatches colours={SKIN_TONES} value={player.look.skin} onPick={(c) => look({ skin: c })} />
              </div>
              <div className="look-row">
                <span>Hair</span>
                <Swatches colours={HAIR_COLOURS} value={player.look.hair} onPick={(c) => look({ hair: c })} />
              </div>
              <div className="look-row">
                <span>Style</span>
                <div className="mchoice small">
                  {HAIR_STYLES.map((h) => (
                    <button key={h} className={`mchoice-opt ${player.look.hairStyle === h ? "on" : ""}`} onClick={() => look({ hairStyle: h })}>
                      {HAIR_LABEL[h]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}
      {tab === "clothes" && (
        <>
          <Unlocks {...slot} label="Outfit" kind="outfit" plain="Own clothes" />
          {own && !shown.look.outfit && (
            <>
              <div className="look-row">
                <span>Shirt</span>
                <Swatches colours={SHIRTS} value={player.look.shirt} onPick={(c) => look({ shirt: c })} />
              </div>
              <div className="look-row">
                <span>Sleeves</span>
                <Swatches colours={SLEEVES} value={player.look.sleeve} onPick={(c) => look({ sleeve: c })} />
              </div>
              <div className="look-row">
                <span>Trousers</span>
                <Swatches colours={TROUSERS} value={player.look.trousers} onPick={(c) => look({ trousers: c })} />
              </div>
              <div className="look-row">
                <span>Trainers</span>
                <Swatches colours={TRAINERS} value={player.look.shoes} onPick={(c) => look({ shoes: c })} />
              </div>
            </>
          )}
        </>
      )}
      {tab === "extras" && (
        <>
          <Unlocks {...slot} label="Hat" kind="hat" plain={player.look.outfit ? "Outfit's own" : "Own"} extra={{ id: "bare", name: "None" }} />
          <Unlocks {...slot} label="Glasses" kind="specs" plain="Own" />
        </>
      )}
      {tab === "kit" && (
        <>
          <Unlocks {...slot} label="Ball" kind="ball" plain="Plain" />
          <Unlocks {...slot} label="Trail" kind="trail" plain="None" />
          <Unlocks {...slot} label="Putter" kind="putter" plain="Steel" />
        </>
      )}
    </div>
  );
}

function Sheet({ title, colour, onBack, children }: { title: string; colour: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="msheet">
      <div className={`msheet-head ${colour}`}>
        <button className="msheet-back" onClick={onBack} aria-label="Back">
          {ICONS.back}
        </button>
        <span className="msheet-title">{title}</span>
      </div>
      <div className="msheet-body">{children}</div>
    </div>
  );
}

/** Every badge, how far along it is, and what comes with it. */
/** What there is to collect on each course, and what's been had: its hidden things, and its two knick-knacks. */
function Collection({ facts }: { facts: ReturnType<typeof whereYouStand>["facts"] }) {
  return (
    <div className="mcollect">
      <div className="mhint">
        Hidden things are for rolling over, and tucked away. Knick-knacks (bells, bottles, bats) stand by the walls. {knacksFor()}
      </div>
      {COURSE_ORDER.map((id) => {
        const { holes, name } = COURSES[id];
        const { icon, many } = FIND_NAME[id];
        return (
          <div key={id} className="mcollect-row">
            <b>{name}</b>
            <span>
              {icon} {foundOf(facts.finds, holes)}/{holes.length * FINDS_A_HOLE} {many}
            </span>
            {KNACKS_ON[id].map((k) => {
              const had = facts.stats.knacks.includes(k);
              return (
                <span key={k} className={had ? "had" : "not-yet"}>
                  {KNACKS[k].icon} {KNACKS[k].name} {had ? "✓" : ""}
                  <span className="sr-only">{had ? "(got it)" : "(not yet)"}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function BadgeList({ stand }: { stand: ReturnType<typeof whereYouStand> }) {
  const { facts, badges, progress } = stand;
  return (
    <div className="mbadges">
      <div className="mhint">
        {prizesWon(progress)} of {PRIZES.length} prizes won, from stars, aces and badges. Playing on your own or against the CPUs counts; practice doesn&apos;t.
      </div>
      {BADGE_GROUPS.map((g) => (
        <section key={g.name}>
          <h3 className="mlabel">{g.name}</h3>
          <div className="mbadge-grid">
            {g.badges.map((b) => {
              const won = badges.has(b.id);
              const { have, of } = b.count(facts);
              const prize = badgePrize(b.id);
              const secret = !won && !!b.hint;
              return (
                <div key={b.id} className={`mbadge ${won ? "won" : ""}`}>
                  <span className="badge-icon" aria-hidden="true">
                    {secret ? "?" : b.icon}
                  </span>
                  <span className="mbadge-text">
                    <b>{b.name}</b>
                    <span>{secret ? `Secret: “${b.hint}”` : b.how}</span>
                    {prize && <span className="mbadge-prize">Prize: {fullName(prize)}</span>}
                    {!won && of > 1 && (
                      <span className="mbadge-bar">
                        <i style={{ width: `${(100 * Math.min(have, of)) / of}%` }} />
                        <em>
                          {Math.min(have, of)}/{of}
                        </em>
                      </span>
                    )}
                    {won && <span className="sr-only">Earned</span>}
                  </span>
                </div>
              );
            })}
          </div>
          {g.name === "Finds" && <Collection facts={facts} />}
        </section>
      ))}
    </div>
  );
}

/* ---------- Backdrop: cycle the course's holes behind the menu ---------- */

function HolePreview() {
  const holeIndex = useGame((s) => s.holeIndex);
  const hole = useGame((s) => s.hole);
  const previewHole = useGame((s) => s.previewHole);
  const [fading, setFading] = useState(false);
  const idx = useRef(holeIndex);
  idx.current = holeIndex;

  useEffect(() => {
    let swap: ReturnType<typeof setTimeout> | undefined;
    const tick = setInterval(() => {
      setFading(true);
      swap = setTimeout(() => {
        previewHole(idx.current + 1);
        setTimeout(() => setFading(false), 120);
      }, 450);
    }, PREVIEW_SECONDS * 1000);
    return () => {
      clearInterval(tick);
      if (swap) clearTimeout(swap);
    };
  }, [previewHole]);

  return (
    <>
      <div className={`mfade ${fading ? "on" : ""}`} />
      <div className={`mhole-chip ${fading ? "hide" : ""}`}>
        <span className="mhole-num">{hole.number}</span>
        <span>
          <b>{hole.name}</b>
          <small>
            {COURSES[hole.course].name} · Par {hole.par}
          </small>
        </span>
      </div>
    </>
  );
}

/** Where a saved round got to: "The Pub · Hole 7 of 18 · +2", or who's playing. */
function whereLeft(r: SavedRound) {
  const holes = roundHoles(r);
  const over = r.balls.every((b) => b.holed || b.pickedUp);
  const hole = Math.min(holes.length, r.holeIndex + (over ? 2 : 1));
  const diff = r.scores[0].reduce<number>((a, sc, i) => a + (sc === null ? 0 : sc - holes[i].par), 0);
  const how = r.players.length > 1 ? `${r.players.length} players` : diff === 0 ? "level par" : `${diff > 0 ? "+" : ""}${diff}`;
  return { hole, text: `${roundName(holes)} · Hole ${hole} of ${holes.length} · ${how}` };
}

/** Starting a new round lets go of the one that was left. */
function ReplacesNote({ hole }: { hole: number }) {
  return <span className="mhint">This replaces the round you left on hole {hole}.</span>;
}

/* ---------- Menu ---------- */

/** Main menu: single player, practice, pass and play, online, over a flyby of the course. */
export default function Menu() {
  const startGame = useGame((s) => s.startGame);
  const resumeRound = useGame((s) => s.resumeRound);
  // (Straight after a mixed round there's no one course: it's put back to the last one picked, below.)
  const courseId = useGame((s) => s.courseId) ?? COURSE_ORDER[0];
  const setCourse = useGame((s) => s.setCourse);
  const course = COURSES[courseId].holes;
  // Somebody's sent a link to their game, or one's just come to an end: straight to Online.
  const [invited] = useState(() => tidyCode(new URLSearchParams(window.location.search).get("join") ?? ""));
  const [screen, setScreen] = useState<Screen>(() => (invited || useOnline.getState().notice ? "online" : "home"));
  const [count, setCount] = useState(2);
  const [roster, setRoster] = useState<Player[]>(DEFAULT_PLAYERS);
  const [editing, setEditing] = useState<number | null>(null);
  /** Your golfer while being changed: only kept on Save. */
  const [draft, setDraft] = useState<Player | null>(null);
  const [cpus, setCpus] = useState(0);
  const [level, setLevel] = useState<CpuLevel>("medium");
  /** What's going to be played, and who by: the screen "holes" goes back to. */
  const [pick, setPick] = useState<HolePick>(DEFAULT_PICK);
  const [mode, setMode] = useState<"single" | "pass">("single");
  const [twist, setTwist] = useState<TwistId | null>(null);
  /** (The CPUs only know the ordinary rules.) */
  const canTwist = mode === "pass" || cpus === 0;
  const bent = () => (canTwist && twist ? { id: twist, seed: Math.floor(Math.random() * 1000) } : null);
  const installWay = useInstall((s) => s.way);
  const { turn, can: canTurn } = useTurn();
  const changePick = (p: HolePick) => {
    setPick(p);
    savePick(p);
  };

  // (Read once the page is up: there's no knowing what's on the device before then.)
  const [stand, setStand] = useState<ReturnType<typeof whereYouStand> | null>(null);
  useEffect(() => setStand(whereYouStand()), []);
  const records = stand?.facts.records ?? NO_RECORDS;
  const progress = stand?.progress ?? NO_PROGRESS;
  const { stars } = progress;
  const holes = useMemo(() => pickedHoles(pick, courseId, stars), [pick, courseId, stars]);
  /** The ones on this course that are open, and the next that isn't. (Keys come in order, so the open ones are the first so many.) */
  const ready = openHoles(course, stars);
  const locked = nextKey(course, stars);
  const [tab, setTab] = useState<"stars" | "badges">("stars");
  /** A round left part way through. */
  const [left, setLeft] = useState<SavedRound | null>(null);
  useEffect(() => setLeft(loadRound()), []);

  useEffect(() => {
    let last: string | null = null;
    try {
      last = localStorage.getItem("memgolf.course.v1");
    } catch {
      /* ignore */
    }
    setCourse(isCourseId(last) ? last : (useGame.getState().courseId ?? COURSE_ORDER[0]));
    setPick(loadPick());
    try {
      const c = JSON.parse(localStorage.getItem("memgolf.cpu.v1") ?? "null");
      if (c) {
        setCpus(c.cpus ?? 0);
        setLevel(c.level ?? "medium");
      }
    } catch {
      /* ignore */
    }
    const saved = loadSavedPlayers();
    if (saved) {
      setRoster(DEFAULT_PLAYERS.map((d, i) => saved[i] ?? d));
      if (saved.length > 1) setCount(saved.length);
    }
  }, []);

  const me = roster[0];
  const update = (i: number, f: (p: Player) => Player) => setRoster((r) => r.map((p, k) => (k === i ? f(p) : p)));
  const named = (list: Player[]) => list.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}` }));
  /** Keep the saved roster in step (so the pass-and-play line-up survives a solo round). */
  const remember = (n: number, list = roster) => savePlayers(named(list.slice(0, Math.max(1, n))));

  const go = (to: Screen) => {
    setEditing(null);
    setDraft(to === "golfer" ? me : null);
    setScreen(to);
  };
  const change = (f: (p: Player) => Player) => setDraft((d) => d && f(d));
  const saveGolfer = () => {
    if (!draft) return;
    const next = roster.map((p, i) => (i === 0 ? draft : p));
    setRoster(next);
    remember(count, next);
    go("home");
  };

  const pickCourse = (id: CourseId) => {
    setCourse(id);
    try {
      localStorage.setItem("memgolf.course.v1", id);
    } catch {
      /* ignore */
    }
  };

  const startSingle = () => {
    const players = named([me]);
    remember(count);
    for (let i = 0; i < cpus; i++) players.push({ ...CPU_PLAYERS[i], cpu: level });
    try {
      localStorage.setItem("memgolf.cpu.v1", JSON.stringify({ cpus, level }));
    } catch {
      /* ignore */
    }
    startGame(players, { holes, round: true, twist: bent() });
  };
  const startPass = () => {
    const players = named(roster.slice(0, count));
    savePlayers(players);
    startGame(players, { holes, round: true, twist: bent() });
  };
  const startPractice = (hole: number) => {
    remember(count);
    startGame(named([me]), { holes: ready, practice: true, hole });
  };

  /** Today's (daily.ts), and how you've got on with it. (Not known until the page is up, like the records.) */
  const [daily, setDaily] = useState<{ d: ReturnType<typeof dailyFor>; best?: number; streak: number } | null>(null);
  useEffect(() => {
    const d = dailyFor();
    const card = loadDaily();
    setDaily({ d, best: card.best[d.date], streak: streakNow(card) });
  }, []);
  const startDaily = () => {
    if (!daily) return;
    remember(count);
    startGame(named([me]), { holes: daily.d.holes, twist: daily.d.twist, daily: daily.d.date, round: true });
  };
  const [finds, setFinds] = useState<ReturnType<typeof loadFinds>>({});
  useEffect(() => setFinds(loadFinds()), []);

  /** One hole on your own, counting towards your records (and carrying on from there). */
  const startChallenge = (hole: number) => {
    remember(count);
    startGame(named([me]), { holes: ready, hole });
  };
  const starsMax = ALL_HOLES.length * CHALLENGES.length;
  const nextUp = REWARDS.find((r) => r.stars > stars);
  const badgesWon = progress.badges.size;
  /** This course's own prizes: for half its stars, and for all its aces. */
  const half = HALF_REWARDS.find((r) => r.half === courseId);
  const acePrize = ACE_REWARDS.find((r) => r.aces === courseId);

  const carryOn = () => {
    if (!left) return;
    // Keep the menu on the course being played, for when they're back.
    const id = courseOf(roundHoles(left));
    try {
      if (id) localStorage.setItem("memgolf.course.v1", id);
    } catch {
      /* ignore */
    }
    resumeRound(left);
  };
  const leftAt = left && whereLeft(left);

  const aced = holesAced(records, course);
  const bestOn = (id: CourseId) => {
    const best = loadBest(id);
    return best ? `Best ${best.total} (${best.diff === 0 ? "E" : best.diff > 0 ? `+${best.diff}` : best.diff}) · ${medalFor(best.diff).name}` : "";
  };
  const chooseHolesFor = (m: "single" | "pass") => {
    setMode(m);
    go("holes");
  };

  return (
    <div className="mmenu">
      <HolePreview />
      <div className="mcol">
        <div className="mbrand">
          <span className="mbrand-mem">MEM</span>
          <span className="mbrand-tag">MINI-GOLF</span>
        </div>

        {screen === "home" && (
          <>
            <button className="mplayer" onClick={() => go("golfer")}>
              <span className="mplayer-av" style={{ background: me.colour }}>
                {(me.name.trim()[0] ?? "P").toUpperCase()}
              </span>
              <span className="mplayer-text">
                <span className="mplayer-name">{me.name.trim() || "Player 1"}</span>
                <span className="mplayer-sub">{stars}/{starsMax} stars · {holesAced(records, ALL_HOLES)}/{ALL_HOLES.length} holes aced</span>
              </span>
              <span className="mplayer-change">Change ›</span>
            </button>

            <div className="mgrid">
              {left && leftAt && <Tile colour="yellow" wide hero ic={ICONS.play} title="Carry on" sub={leftAt.text} onClick={carryOn} />}
              <Tile colour="blue" wide hero ic={ICONS.play} title="Single player" sub="Just you, or against the CPUs" onClick={() => go("single")} />
              {daily && (
                <Tile
                  colour="red"
                  wide
                  ic={ICONS.sun}
                  title="Today's challenge"
                  sub={`${twistText(daily.d.twist).icon} ${twistText(daily.d.twist).name} · ${daily.d.holes.length} holes${daily.best === undefined ? "" : ` · Best ${daily.best === 0 ? "E" : daily.best > 0 ? `+${daily.best}` : daily.best}`}${daily.streak > 1 ? ` · 🔥 ${daily.streak} days` : ""}`}
                  onClick={() => go("daily")}
                />
              )}
              <Tile colour="orange" ic={ICONS.people} title="Pass & Play" sub="2–4 players, one phone" onClick={() => go("pass")} />
              <Tile colour="green" ic={ICONS.target} title="Practice" sub="Any hole, no score" onClick={() => go("practice")} />
              <Tile colour="purple" ic={ICONS.star} title="Challenges" sub={`${stars}/${starsMax} stars · ${badgesWon}/${BADGES.length} badges`} onClick={() => go("challenges")} />
              <Tile colour="blue" ic={ICONS.globe} title="Online" sub="2–4 players, a phone each" onClick={() => go("online")} />
            </div>

            <div className="mfoot">
              <button className="mfoot-btn" onClick={() => go("golfer")}>
                {ICONS.person} Golfer
              </button>
              <button className="mfoot-btn" onClick={() => go("howto")}>
                {ICONS.help} How to play
              </button>
              {installWay && (
                <button className="mfoot-btn wide" onClick={() => (installWay === "ask" ? askToInstall() : go("install"))}>
                  {ICONS.install} Install the app
                </button>
              )}
              {canTurn && (
                <button className="mfoot-btn wide" onClick={nextTurn}>
                  {ICONS.turn} Screen: {TURN_NAME[turn]}
                </button>
              )}
            </div>
            <div className="mnote">
              {COURSE_ORDER.length} courses · {ALL_HOLES.length} holes{COURSE_ORDER.length > OPEN_COURSES.length ? ", and a hotel to unlock" : ", in any order you like"}
            </div>
          </>
        )}

        {screen === "single" && (
          <Sheet title="Single player" colour="blue" onBack={() => go("home")}>
            <div className="mfield">
              <span className="mlabel">CPU opponents</span>
              <Choice
                options={[0, 1, 2, 3].map((k) => ({ v: k, label: k === 0 ? "None" : String(k) }))}
                value={cpus}
                onPick={setCpus}
                label={(k) => `${k} CPU opponents`}
              />
            </div>
            {cpus > 0 && (
              <div className="mfield">
                <span className="mlabel">Difficulty</span>
                <Choice
                  options={(["easy", "medium", "hard"] as CpuLevel[]).map((l) => ({ v: l, label: l[0].toUpperCase() + l.slice(1) }))}
                  value={level}
                  onPick={setLevel}
                  label={(l) => `${l} difficulty`}
                />
                <span className="mhint">vs {CPU_PLAYERS.slice(0, cpus).map((c) => c.name).join(", ")}</span>
              </div>
            )}
            <button className="mgo blue" onClick={() => chooseHolesFor("single")}>
              Choose holes ›
            </button>
          </Sheet>
        )}

        {screen === "pass" && (
          <Sheet title="Pass & Play" colour="orange" onBack={() => go("home")}>
            <div className="mfield">
              <span className="mlabel">Players</span>
              <Choice
                options={[2, 3, 4].map((k) => ({ v: k, label: String(k) }))}
                value={count}
                onPick={(k) => {
                  setCount(k);
                  setEditing(null);
                }}
                label={(k) => `${k} players`}
              />
            </div>
            <div className="mroster">
              {roster.slice(0, count).map((p, i) => (
                <div key={i} className="mroster-row">
                  <span className="mplayer-av small" style={{ background: p.colour }}>
                    {i + 1}
                  </span>
                  <input
                    className="mname"
                    value={p.name}
                    maxLength={12}
                    onChange={(e) => update(i, (pl) => ({ ...pl, name: e.target.value }))}
                    aria-label={`Player ${i + 1} name`}
                  />
                  <button className="mmini" onClick={() => setEditing(editing === i ? null : i)}>
                    {editing === i ? "Done" : "Look"}
                  </button>
                  {editing === i && <LookEditor player={p} progress={progress} onChange={(f) => update(i, f)} />}
                </div>
              ))}
            </div>
            <button className="mgo orange" onClick={() => chooseHolesFor("pass")}>
              Choose holes ›
            </button>
            <div className="mhint center">Take turns shot by shot — pass the phone when it says so.</div>
          </Sheet>
        )}

        {screen === "holes" && (
          <Sheet title="Choose holes" colour={mode === "single" ? "blue" : "orange"} onBack={() => go(mode)}>
            <HolePicker pick={pick} onPick={changePick} courseId={courseId} onCourse={pickCourse} note={bestOn} stars={stars} />
            {canTwist && (
              <div className="mfield">
                <span className="mlabel">Twist</span>
                <div className="mmixes">
                  {[null, ...TWIST_ORDER].map((id) => (
                    <button key={id ?? "none"} className={`mmix ${id === twist ? "on" : ""}`} aria-pressed={id === twist} onClick={() => setTwist(id)}>
                      <b>{id ? `${TWISTS[id].icon} ${TWISTS[id].name}` : "None"}</b>
                      <small>{id ? TWISTS[id].blurb : "The game as it's meant to be"}</small>
                    </button>
                  ))}
                </div>
                {twist && <span className="mhint">Just for fun: a round with a twist doesn&apos;t count towards records, stars or badges.</span>}
              </div>
            )}
            <div className="mgo-bar">
              {leftAt && <ReplacesNote hole={leftAt.hole} />}
              <button className={`mgo ${mode === "single" ? "blue" : "orange"}`} disabled={!holes.length} onClick={mode === "single" ? startSingle : startPass}>
                {ICONS.play} Tee off
                <small>{holes.length ? `${holes.length} hole${holes.length === 1 ? "" : "s"} · Par ${holes.reduce((a, h) => a + h.par, 0)}` : locked && pick.how === "course" ? `${starsToGo(locked, stars)} to open it` : "Pick a hole first"}</small>
              </button>
            </div>
          </Sheet>
        )}

        {screen === "daily" && daily && (
          <Sheet title="Today's challenge" colour="red" onBack={() => go("home")}>
            <div className="mhint">The same {daily.d.holes.length} holes and the same twist for everybody, and new ones tomorrow. Have as many goes as you like.</div>
            <div className="mtwist">
              <span>{twistText(daily.d.twist).icon}</span>
              <div>
                <b>{twistText(daily.d.twist).name}</b>
                <small>{twistText(daily.d.twist).blurb}</small>
              </div>
            </div>
            <ol className="morder">
              {daily.d.holes.map((h, i) => (
                <li key={h.id} className="morder-row">
                  <span className="morder-n">{i + 1}</span>
                  <span className="morder-text">
                    <b>{h.name}</b>
                    <small>
                      Par {h.par} · {COURSES[h.course].name} {h.number}
                    </small>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mgo-bar">
              {leftAt && <ReplacesNote hole={leftAt.hole} />}
              <button className="mgo red" onClick={startDaily}>
                {ICONS.play} Tee off
                <small>
                  Par {daily.d.holes.reduce((a, h) => a + h.par, 0)}
                  {daily.best !== undefined && ` · Best today ${daily.best === 0 ? "E" : daily.best > 0 ? `+${daily.best}` : daily.best}`}
                </small>
              </button>
            </div>
          </Sheet>
        )}

        {screen === "online" && (
          <Sheet
            title="Online"
            colour="blue"
            onBack={() => {
              leave();
              go("home");
            }}
          >
            <OnlineMenu
              me={named([me])[0]}
              invited={invited}
              onRename={(name) => update(0, (pl) => ({ ...pl, name }))}
              onReady={() => remember(count)}
              holes={holes}
              picker={<HolePicker pick={pick} onPick={changePick} courseId={courseId} onCourse={pickCourse} note={bestOn} stars={stars} />}
            />
          </Sheet>
        )}

        {screen === "practice" && (
          <Sheet title="Practice" colour="green" onBack={() => go("home")}>
            <div className="mhint">Pick a hole. Play it as often as you like — nothing counts towards your records.</div>
            <CourseTabs value={courseId} onPick={pickCourse} />
            <div className="mholes">
              {course.map((h, i) => !isOpen(h, stars) ? <LockedHole key={h.id} hole={h} stars={stars} /> : (
                <button key={h.id} className="mhole" onClick={() => startPractice(i)}>
                  <span className="mhole-n">{h.number}</span>
                  <span className="mhole-name">{h.name}</span>
                  <span className="mhole-par">
                    Par {h.par}
                    {records[h.id] && ` · Best ${records[h.id]!.best}`}
                    {!!records[h.id]?.aces && " · Aced"}
                  </span>
                </button>
              ))}
            </div>
          </Sheet>
        )}

        {screen === "challenges" && (
          <Sheet title="Challenges" colour="purple" onBack={() => go("home")}>
            <Choice
              options={[
                { v: "stars", label: "Stars" },
                { v: "badges", label: `Badges ${badgesWon}/${BADGES.length}` },
              ]}
              value={tab}
              onPick={setTab}
              label={(t) => (t === "stars" ? "Stars" : "Badges")}
            />
            {tab === "badges" && stand && <BadgeList stand={stand} />}
            {tab === "stars" && (
              <>
                <div className="mstars">
                  <b>
                    ★ {stars}/{starsMax}
                  </b>
                  <span>
                    {nextUp
                      ? `${fullName(nextUp)} in ${rewardHow(nextUp, progress)}`
                      : "Every star there is!"}
                  </span>
                  <i style={{ width: `${(100 * stars) / (nextUp?.stars ?? starsMax)}%` }} />
                </div>
                <CourseTabs value={courseId} onPick={pickCourse} />
                <div className="mhint">
                  Three stars a hole: par or better, under par, and no walls or penalties. They needn&apos;t be in one go. A gold ring means you&apos;ve aced it
                  {" "}({aced}/{course.length}
                  {acePrize && `; ace them all for the ${fullName(acePrize)}`}).
                  {half &&
                    (earned(half, progress)
                      ? ` Half this course's stars won you: ${fullName(half)}.`
                      : ` Half this course's stars (${progress.courseStars(courseId).have}/${progress.courseStars(courseId).half}) wins: ${fullName(half)}.`)}
                </div>
                <div className="mhint">
                  {FIND_NAME[courseId].icon} {foundOf(finds, course)} of the {course.length * FINDS_A_HOLE} {FIND_NAME[courseId].many} hidden on this course found, {FINDS_A_HOLE} to a hole. {findsFor(courseId, progress.badges)}
                </div>
                {locked && (
                  <div className="mhint">
                    🗝️ Every hole here wants its own key. {starsToGo(locked, stars)}, from any course, opens {locked.name}.
                  </div>
                )}
                <div className="mholes">
                  {course.map((h, i) => !isOpen(h, stars) ? <LockedHole key={h.id} hole={h} stars={stars} /> : (
                    <button key={h.id} className="mhole purple" onClick={() => startChallenge(i)}>
                      <span className={`mhole-n ${records[h.id]?.aces ? "aced" : ""}`} title={records[h.id]?.aces ? "Aced" : undefined}>
                        {h.number}
                      </span>
                      <span className="mhole-name">{h.name}</span>
                      <span className="mhole-stars" aria-label={`${holeStars(records[h.id], h).filter(Boolean).length} of 3 stars`}>
                        {holeStars(records[h.id], h).map((s, k) => (
                          <i key={k} className={s ? "on" : ""} title={CHALLENGES[k].label(h)}>
                            ★
                          </i>
                        ))}
                        <small>
                          Par {h.par} · {FIND_NAME[h.course].icon} {foundOn(finds, h)}/{FINDS_A_HOLE}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </Sheet>
        )}

        {screen === "golfer" && draft && (
          <Sheet title="Your golfer" colour="navy" onBack={() => go("home")}>
            <div className="mroster-row">
              <span className="mplayer-av small" style={{ background: draft.colour }}>
                {(draft.name.trim()[0] ?? "P").toUpperCase()}
              </span>
              <input
                className="mname"
                value={draft.name}
                maxLength={12}
                onChange={(e) => change((pl) => ({ ...pl, name: e.target.value }))}
                aria-label="Your name"
              />
            </div>
            <LookEditor player={draft} progress={progress} onChange={change} />
            <button className="mgo navy" onClick={saveGolfer}>
              Save
            </button>
          </Sheet>
        )}

        {screen === "install" && (
          <Sheet title="Install the app" colour="navy" onBack={() => go("home")}>
            <div className="mhint">Put the game on your home screen: it fills the whole screen, and plays without a connection.</div>
            <ol className="mhow">
              <li>
                In Safari, tap <b>Share</b> <span className="mhow-icon">{ICONS.share}</span> (it may be behind the <b>•••</b> button).
              </li>
              <li>
                Choose <b>Add to Home Screen</b> (scroll down, or tap <b>More</b>, if you can&apos;t see it).
              </li>
              <li>
                Tap <b>Add</b>, then open the game from its new icon.
              </li>
            </ol>
            <div className="mhint">The app keeps its own stars, badges and golfers, so it starts afresh. What you&apos;ve earned here stays here.</div>
          </Sheet>
        )}

        {screen === "howto" && (
          <Sheet title="How to play" colour="navy" onBack={() => go("home")}>
            <ul className="mhow">
              <li>
                <b>Aim</b> — turn the view, or drag out from the ball. The arrow shows your line.
              </li>
              <li>
                <b>Power</b> — hold <i>HOLD</i>: the meter climbs, then falls back. Let go to putt. Slide off the button to cancel.
              </li>
              <li className="for-keys">
                <b>Keyboard</b> — <kbd>←</kbd> <kbd>→</kbd> turn your shot (<kbd>Shift</kbd> to go slowly), <kbd>↑</kbd> <kbd>↓</kbd> tilt the view, hold <kbd>Space</kbd> to putt and{" "}
                <kbd>Esc</kbd> to cancel. <kbd>1</kbd> <kbd>2</kbd> use power-ups, <kbd>O</kbd> overview, <kbd>C</kbd> scorecard, <kbd>Enter</kbd> next hole.
              </li>
              <li>
                <b>Power-ups</b> — roll through a crate to pick one up, then use it from the tray on your turn.
              </li>
              <li>
                <b>Overview</b> — see the whole hole before you commit. <b>Restart</b> tees the hole up again.
              </li>
              <li>
                <b>Pass &amp; Play</b> — everyone takes a shot in turn; pass the phone when your name comes up.
              </li>
              <li>
                <b>Online</b> — one of you hosts and sends the others the code. Watch each other&apos;s shots as they happen, wherever you are.
              </li>
              <li>
                <b>Challenges</b> — three stars on every hole. And <b>badges</b> for all sorts. They unlock outfits, hats, putters, balls and trails: put them on under <b>Golfer</b>.
              </li>
              <li>
                <b>Hidden things</b> — three on every hole, in places you&apos;d never putt on purpose. Roll over them to keep them: all of one course&apos;s win a prize. A pale one is one you&apos;ve already got.
              </li>
              <li>
                <b>Knick-knacks</b> — the bells, bottles, bats and so on by the walls. {knacksFor()} What you&apos;ve had is under <b>Challenges</b>, <b>Badges</b>.
              </li>
              <li>
                <b>Your ghost</b> — the pale ball is your best go at the hole, playing along with you. Turn it off in the ☰ menu.
              </li>
              <li>
                <b>Today&apos;s challenge</b> — five holes and a twist, the same for everybody, new every day. Any round without CPUs can have a twist too.
              </li>
              <li>
                <b>Holes</b> — play a whole course, have a mix dealt out for you, or pick your own holes from any course and put them in any order.
              </li>
              <li>
                Medals for finishing a round: par or better for silver, 6 under for gold (3 under for 9 holes, and so on). Your best on each full course is kept on this device.
              </li>
            </ul>
          </Sheet>
        )}
      </div>
    </div>
  );
}
