// Badges: things to do besides the stars (challenges.ts), some with a prize.
// Most are worked out from what's kept already (the hole records, the best
// rounds); the rest from a few tallies kept here as you play. Like the
// records, only games with one person playing count, and not practice.
import { create } from "zustand";
import { BADGE_REWARDS, PRIZES, earned, fullName, holeStars, type Progress, type Reward } from "./challenges";
import { ALL_HOLES, COURSES, COURSE_ORDER, OPEN_COURSES, type CourseId } from "./holes/courses";
import { loadBest, maxStrokes, medalFor } from "./players";
import { POWER_UPS, type PowerUpId } from "./powerups";
import { FIND_NAME, foundOf, loadFinds, type Finds } from "./finds";
import { KNACKS, type KnackId } from "./knacks";
import { FINDS_A_HOLE } from "./spots";
import { holesAced, loadRecords, progress, type HoleRecords } from "./records";
import { role } from "./online/role";
import { useGame } from "./store";

type State = ReturnType<typeof useGame.getState>;

/** The one-off feats: done or not. */
type Feat = "buses" | "scramble" | "pinball" | "never" | "big-finish" | "phantom" | "no-bogeys" | "beat-hard";

interface Stats {
  /** Holes finished. */
  holes: number;
  penalties: number;
  /** Holes in a row: aces, under par, par or better (now, and the longest). */
  aces: number;
  under: number;
  par: number;
  longestUnder: number;
  longestPar: number;
  used: PowerUpId[];
  /** Which kinds of knick-knack have been knocked into. */
  knacks: KnackId[];
  feats: Feat[];
  /** What's been explained: a course's hidden things, or a kind of knick-knack. */
  told: (CourseId | KnackId)[];
  /** The best finished round on each whole course, against par. */
  rounds: Partial<Record<CourseId, number>>;
}
const NONE: Stats = { holes: 0, penalties: 0, aces: 0, under: 0, par: 0, longestUnder: 0, longestPar: 0, used: [], knacks: [], feats: [], told: [], rounds: {} };

/** Bounces it takes on the way to the cup for the Pinball badge. */
const PINBALL = 12;
/** A round has to be at least this long to count for No bogeys and beating the CPUs. */
const PROPER_ROUND = 9;

/** All a badge can go by. */
interface Facts {
  records: HoleRecords;
  finds: Finds;
  stats: Stats;
}

export interface Badge {
  id: BadgeId;
  icon: string;
  name: string;
  how: string;
  /** Kept quiet about until it's earned: only this is given away. */
  hint?: string;
  /** How far along: earned when `have` reaches `of`. */
  count: (f: Facts) => { have: number; of: number };
}

export type BadgeId =
  | "first-ace" | "aces-10" | "aces-36" | "party-piece" | "buses"
  | "full-marks" | "full-marks-27" | "hot-streak" | "steady" | "scramble"
  | "tour" | "every-hole" | "holes-100" | "holes-500" | `all-${CourseId}`
  | "round" | "round-all" | "gold" | "gold-all" | "no-bogeys" | "beat-hard"
  | "finds-25" | "finds-course" | "finds-all" | "knacks"
  | "full-kit" | "big-finish" | "phantom" | "splash" | "pinball" | "never";

const feat = (id: Feat) => (f: Facts) => ({ have: f.stats.feats.includes(id) ? 1 : 0, of: 1 });
const played = (f: Facts, id: CourseId) => COURSES[id].holes.filter((h) => f.records[h.id]).length;
const threeStars = (f: Facts) => ALL_HOLES.filter((h) => holeStars(f.records[h.id], h).every(Boolean)).length;
const isGold = (id: CourseId, diff: number | undefined) => diff !== undefined && medalFor(diff, COURSES[id].holes.length).name === "Gold";
const rounds = (f: Facts, ok: (id: CourseId, diff: number | undefined) => boolean) => OPEN_COURSES.filter((id) => ok(id, f.stats.rounds[id])).length;
/** Finished holes: those from before anybody was counting are at least the ones in the records. */
const holes = (f: Facts) => Math.max(f.stats.holes, ALL_HOLES.filter((h) => f.records[h.id]).length);

const COURSE_BADGES: Record<CourseId, { icon: string; name: string }> = {
  "wild-west": { icon: "🤠", name: "Pardner" },
  pub: { icon: "🍺", name: "Regular" },
  haunted: { icon: "🕯️", name: "House guest" },
  island: { icon: "🏝️", name: "Castaway" },
  theatre: { icon: "🎭", name: "Season ticket" },
  space: { icon: "🚀", name: "Crew member" },
  hotel: { icon: "🛎️", name: "Resident" },
};

export const BADGE_GROUPS: { name: string; badges: Badge[] }[] = [
  {
    name: "Scoring",
    badges: [
      { id: "first-ace", icon: "⛳", name: "In one", how: "Get a hole in one (no Magnet)", count: (f) => ({ have: holesAced(f.records, ALL_HOLES), of: 1 }) },
      { id: "aces-10", icon: "🎯", name: "Sharpshooter", how: "Ace 10 different holes", count: (f) => ({ have: holesAced(f.records, ALL_HOLES), of: 10 }) },
      { id: "aces-36", icon: "💫", name: "Ace collector", how: "Ace 36 different holes", count: (f) => ({ have: holesAced(f.records, ALL_HOLES), of: 36 }) },
      { id: "party-piece", icon: "🎩", name: "Party piece", how: "Ace the same hole three times", count: (f) => ({ have: Math.max(0, ...ALL_HOLES.map((h) => f.records[h.id]?.aces ?? 0)), of: 3 }) },
      { id: "buses", icon: "🚌", name: "Like buses", how: "Two aces, one hole after another", count: feat("buses") },
      { id: "full-marks", icon: "💯", name: "Full marks", how: "All three stars on a hole", count: (f) => ({ have: threeStars(f), of: 1 }) },
      { id: "full-marks-27", icon: "🎓", name: "Star pupil", how: "All three stars on 27 holes", count: (f) => ({ have: threeStars(f), of: 27 }) },
      { id: "hot-streak", icon: "🔥", name: "Hot streak", how: "Under par three holes running", count: (f) => ({ have: f.stats.longestUnder, of: 3 }) },
      { id: "steady", icon: "🧘", name: "Steady hands", how: "Par or better nine holes running", count: (f) => ({ have: f.stats.longestPar, of: 9 }) },
      { id: "scramble", icon: "🛟", name: "Great escape", how: "Par or better, penalty and all", count: feat("scramble") },
    ],
  },
  {
    name: "Out and about",
    badges: [
      { id: "tour", icon: "🗺️", name: "Grand tour", how: "Finish a hole on every course", count: (f) => ({ have: OPEN_COURSES.filter((id) => played(f, id)).length, of: OPEN_COURSES.length }) },
      ...COURSE_ORDER.map(
        (id): Badge => ({ id: `all-${id}`, ...COURSE_BADGES[id], how: `Finish every hole: ${COURSES[id].name}`, count: (f) => ({ have: played(f, id), of: COURSES[id].holes.length }) }),
      ),
      { id: "every-hole", icon: "🌍", name: "Seen it all", how: "Finish every hole there is", count: (f) => ({ have: OPEN_COURSES.reduce((n, id) => n + played(f, id), 0), of: OPEN_COURSES.reduce((n, id) => n + COURSES[id].holes.length, 0) }) },
      { id: "holes-100", icon: "👟", name: "Worn-in shoes", how: "Finish 100 holes, repeats and all", count: (f) => ({ have: holes(f), of: 100 }) },
      { id: "holes-500", icon: "🥾", name: "Worn-out shoes", how: "Finish 500 holes, repeats and all", count: (f) => ({ have: holes(f), of: 500 }) },
    ],
  },
  {
    name: "Rounds",
    badges: [
      { id: "round", icon: "📝", name: "Signed card", how: "Finish a round of a whole course", count: (f) => ({ have: rounds(f, (_, d) => d !== undefined), of: 1 }) },
      { id: "round-all", icon: "🗂️", name: "Full set", how: "Finish a round of every course", count: (f) => ({ have: rounds(f, (_, d) => d !== undefined), of: OPEN_COURSES.length }) },
      { id: "gold", icon: "🥇", name: "Going for gold", how: "Win a gold medal on a whole course", count: (f) => ({ have: rounds(f, isGold), of: 1 }) },
      { id: "gold-all", icon: "🏆", name: "Grand slam", how: "Win a gold medal on every course", count: (f) => ({ have: rounds(f, isGold), of: OPEN_COURSES.length }) },
      { id: "no-bogeys", icon: "🧼", name: "Clean card", how: `A round of ${PROPER_ROUND} holes or more, none over par`, count: feat("no-bogeys") },
      { id: "beat-hard", icon: "🤖", name: "Out of order", how: `Beat three Hard CPUs over ${PROPER_ROUND} holes or more`, count: feat("beat-hard") },
    ],
  },
  {
    name: "Finds",
    badges: [
      { id: "finds-25", icon: "🔎", name: "Sharp eyes", how: "Find 25 of the things hidden on the holes, three to each", count: (f) => ({ have: foundOf(f.finds, ALL_HOLES), of: 25 }) },
      { id: "finds-course", icon: "🧲", name: "Magpie", how: "Find everything hidden on one course", count: (f) => ({ have: Math.max(...COURSE_ORDER.map((id) => foundOf(f.finds, COURSES[id].holes))), of: Math.min(...COURSE_ORDER.map((id) => COURSES[id].holes.length)) * FINDS_A_HOLE }) },
      { id: "finds-all", icon: "🏛️", name: "Curator", how: "Find everything hidden on every course", count: (f) => ({ have: OPEN_COURSES.reduce((n, id) => n + foundOf(f.finds, COURSES[id].holes), 0), of: OPEN_COURSES.reduce((n, id) => n + COURSES[id].holes.length * FINDS_A_HOLE, 0) }) },
      { id: "knacks", icon: "🐂", name: "Bull in a china shop", how: "Roll into every kind of knick-knack, two to a course", count: (f) => ({ have: f.stats.knacks.length, of: Object.keys(KNACKS).length }) },
    ],
  },
  {
    name: "Odds and ends",
    badges: [
      { id: "full-kit", icon: "🎒", name: "Full kit", how: "Use every power-up (the nasty ones need a CPU to play)", count: (f) => ({ have: f.stats.used.length, of: Object.keys(POWER_UPS).length }) },
      { id: "big-finish", icon: "🎈", name: "Big finish", how: "Hole out with a giant ball", count: feat("big-finish") },
      { id: "phantom", icon: "👻", name: "Phantom putt", how: "Hole out as a Ghost", count: feat("phantom") },
      { id: "splash", icon: "🦆", name: "Lost property", how: "Take 25 penalties", count: (f) => ({ have: f.stats.penalties, of: 25 }) },
      { id: "pinball", icon: "🪩", name: "Pinball", how: `Hole out after ${PINBALL} bounces or more`, hint: "Take the scenic route", count: feat("pinball") },
      { id: "never", icon: "🐢", name: "Never give up", how: "Hole out with the very last stroke you're allowed", hint: "It's not over until it's over", count: feat("never") },
    ],
  },
];
export const BADGES: Badge[] = BADGE_GROUPS.flatMap((g) => g.badges);

// ---------------------------------------------------------------- keeping them

const STATS_KEY = "memgolf.stats.v1";
const BADGES_KEY = "memgolf.badges.v1";

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function keep(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* no room, or private browsing: just don't keep it */
  }
}

function loadStats(): Stats {
  const kept = load(STATS_KEY);
  const s: Stats = { ...NONE, ...(kept && typeof kept === "object" ? kept : {}) };
  // Rounds finished before badges came along are in the best rounds.
  const best = { ...s.rounds };
  for (const id of COURSE_ORDER) {
    const b = loadBest(id);
    if (b) best[id] = Math.min(best[id] ?? b.diff, b.diff);
  }
  return { ...s, rounds: best };
}

export const loadFacts = (): Facts => ({ records: loadRecords(), finds: loadFinds(), stats: loadStats() });

/**
 * Bring the badges up to date. They're kept once earned, so a course that grows
 * doesn't take any back. `fresh`: the ones earned since last time.
 */
export function checkBadges(f = loadFacts()): { badges: Set<BadgeId>; fresh: Badge[] } {
  const kept = load(BADGES_KEY);
  const badges = new Set<BadgeId>(Array.isArray(kept) ? kept : []);
  const fresh = BADGES.filter((b) => {
    if (badges.has(b.id)) return false;
    const { have, of } = b.count(f);
    return have >= of;
  });
  fresh.forEach((b) => badges.add(b.id));
  if (fresh.length) keep(BADGES_KEY, [...badges]);
  return { badges, fresh };
}

// ---------------------------------------------------------------- how to get what

const course = (id: CourseId) => COURSES[id].name;
const badgeOf = (r: Reward) => BADGES.find((b) => b.id === r.badge);

/** What a reward takes, in a word or two. */
export function rewardPrice(r: Reward) {
  if (r.aces) return "all aces";
  if (r.half) return "course stars";
  return r.badge ? "badge" : `${r.stars}★`;
}

/** What there's still to do for it. */
export function rewardHow(r: Reward, p: Progress) {
  const more = (n: number) => `${n} more star${n === 1 ? "" : "s"}`;
  if (r.aces) return `ace every ${course(r.aces)} hole`;
  if (r.half) return `${more(p.courseStars(r.half).half - p.courseStars(r.half).have)} on ${course(r.half)}`;
  const b = badgeOf(r);
  if (b) return `“${b.name}” badge, ${(b.hint ?? b.how).replace(/^./, (c) => c.toLowerCase())}`;
  return more(r.stars - p.stars);
}

export const badgePrize = (id: BadgeId) => BADGE_REWARDS.find((r) => r.badge === id);

/** How many of the prizes are yours. */
export const prizesWon = (p: Progress) => PRIZES.filter((r) => earned(r, p)).length;

/** Where everything stands, badges and all. */
export function whereYouStand() {
  const facts = loadFacts();
  const { badges } = checkBadges(facts);
  return { facts, badges, progress: progress(facts.records, badges) };
}

// ---------------------------------------------------------------- as you play

export interface Notice {
  id: number;
  icon: string;
  title: string;
  text: string;
  prize?: string;
}

/** Badges (and, against the CPUs, unlocks) waiting to be announced, one at a time. */
export const useNotices = create<{ queue: Notice[]; next: () => void }>((set) => ({
  queue: [],
  next: () => set((s) => ({ queue: s.queue.slice(1) })),
}));
let noticeCounter = 0;
const announce = (n: Omit<Notice, "id">) => useNotices.setState((s) => ({ queue: [...s.queue, { ...n, id: ++noticeCounter }] }));

function say(b: Badge) {
  const prize = badgePrize(b.id);
  announce({ icon: b.icon, title: `Badge: ${b.name}`, text: b.how, prize: prize && fullName(prize) });
}

/** What the badge for a set of things wins, for saying what they're for. */
const winsYou = (id: BadgeId) => {
  const prize = badgePrize(id);
  return prize ? `win the ${fullName(prize)}` : `earn the “${BADGES.find((b) => b.id === id)?.name}” badge`;
};

/** What a course's hidden things are for. */
export function findsFor(id: CourseId, badges: ReadonlySet<BadgeId>) {
  if (badges.has("finds-all")) return "You've found every one there is.";
  return badges.has("finds-course")
    ? `Find everything hidden on every course to ${winsYou("finds-all")}.`
    : `Find all ${COURSES[id].holes.length * FINDS_A_HOLE} on this course to ${winsYou("finds-course")}.`;
}
/** What knick-knacks are for. */
export const knacksFor = () => `Roll into all ${Object.keys(KNACKS).length} kinds, two to a course, to ${winsYou("knacks")}.`;

/** Something hidden has been found (finds.ts keeps which). The first on each course comes with what it's for. */
export function noteFind(id: CourseId) {
  const { badges, fresh } = checkBadges();
  const stats = loadStats();
  if (!stats.told.includes(id)) {
    keep(STATS_KEY, { ...stats, told: [...stats.told, id] });
    const { icon, one } = FIND_NAME[id];
    const all = COURSES[id].holes;
    announce({ icon, title: `${one}: ${foundOf(loadFinds(), all)} of ${all.length * FINDS_A_HOLE}`, text: `Three are hidden on every hole. ${findsFor(id, badges)}` });
  }
  fresh.forEach(say);
}

/** Rolled into one of these. The first of each kind says what it counts towards, until they've all been had. */
export function noteKnack(id: KnackId) {
  const stats = loadStats();
  if (stats.knacks.includes(id) && stats.told.includes(id)) return;
  const knacks = [...new Set([...stats.knacks, id])];
  keep(STATS_KEY, { ...stats, knacks, told: [...new Set([...stats.told, id])] });
  const { badges, fresh } = checkBadges();
  if (!badges.has("knacks")) {
    const { icon, name } = KNACKS[id];
    announce({ icon, title: `${name}: ${knacks.length} of ${Object.keys(KNACKS).length} knick-knacks`, text: knacksFor() });
  }
  fresh.forEach(say);
}

let toldUncounted = false;
/** Rolled over something in a game that doesn't count: say why nothing came of it (once is enough). */
export function noteUncounted(s: State, player: number) {
  if (toldUncounted || s.players[player]?.cpu || (role.on && player !== role.me)) return;
  toldUncounted = true;
  const why = s.practice ? "in practice" : s.twist ? "in a round with a twist" : "with more than one person playing";
  announce({ icon: "🔎", title: "Not counted this time", text: `Hidden things and knick-knacks don't count ${why}. Play on your own, or against the CPUs, to collect them.` });
}

/** The one person playing, if this game counts; otherwise -1. */
export function counted(s: State) {
  if (s.practice || s.twist || s.phase === "menu") return -1;
  const people = s.players.flatMap((p, i) => (p.cpu ? [] : [i]));
  return people.length === 1 ? people[0] : -1;
}

/** What just happened, added to the tallies. Null if nothing did. */
function tally(s: State, was: State, me: number): Stats | null {
  let out: Stats | null = null;
  const edit = () => (out ??= structuredClone(loadStats()));
  const did = (f: Feat, yes = true) => {
    if (yes && !edit().feats.includes(f)) edit().feats.push(f);
  };
  const ball = s.balls[me];
  const before = was.balls[me];
  const sameHole = s.resetId === was.resetId;

  if (sameHole && before && ball.penalties > before.penalties) edit().penalties += ball.penalties - before.penalties;

  // Using a power-up takes it out of your pocket.
  if (sameHole && s.current === me && s.usedThisTurn > was.usedThisTurn) {
    const left = s.inventory[me];
    const kind = was.inventory[me]?.find((k, i) => k !== left[i]);
    if (kind && !edit().used.includes(kind)) edit().used.push(kind);
  }

  const news = s.lastHoled !== was.lastHoled && s.lastHoled?.player === me ? s.lastHoled.news : undefined;
  if (news) {
    const { strokes, penalties, walls } = ball;
    const { par } = s.hole;
    const t = edit();
    t.holes++;
    t.aces = strokes === 1 && !news.assisted ? t.aces + 1 : 0;
    t.under = strokes < par ? t.under + 1 : 0;
    t.par = strokes <= par ? t.par + 1 : 0;
    t.longestUnder = Math.max(t.longestUnder, t.under);
    t.longestPar = Math.max(t.longestPar, t.par);
    did("buses", t.aces >= 2);
    did("scramble", penalties > 0 && strokes <= par);
    did("pinball", walls >= PINBALL);
    did("never", strokes >= maxStrokes(s.hole));
    did("big-finish", s.effects[me].big);
    did("phantom", s.effects[me].ghost);
  } else if (sameHole && before && ball.pickedUp && !before.pickedUp) {
    Object.assign(edit(), { aces: 0, under: 0, par: 0 });
  }

  // The last hole of a round is done, and all the others were too.
  if (s.phase === "holeDone" && was.phase !== "holeDone" && s.scores.every((row) => row.every((x) => x !== null))) {
    const totals = s.scores.map((row) => row.reduce<number>((a, x) => a + (x ?? 0), 0));
    const diff = totals[me] - s.course.reduce((a, h) => a + h.par, 0);
    if (s.courseId) edit().rounds[s.courseId] = Math.min(edit().rounds[s.courseId] ?? diff, diff);
    if (s.course.length >= PROPER_ROUND) {
      did("no-bogeys", s.scores[me].every((x, i) => x! <= s.course[i].par));
      did("beat-hard", s.players.filter((p) => p.cpu === "hard").length === 3 && totals.every((t, i) => i === me || t > totals[me]));
    }
  }
  return out;
}

/** Keep the tallies as the game goes on, and announce what's earned. Returns how to stop. */
export function watchBadges() {
  // What's been earned already isn't news.
  checkBadges();
  return useGame.subscribe((s, was) => {
    if (s.balls === was.balls && s.phase === was.phase && s.usedThisTurn === was.usedThisTurn) return;
    const me = counted(s);
    if (me < 0) return;
    const stats = tally(s, was, me);
    if (!stats) return;
    keep(STATS_KEY, stats);
    for (const b of checkBadges({ records: loadRecords(), finds: loadFinds(), stats }).fresh) say(b);
    // (On your own these are on the board at the end of the hole. With CPUs still to finish, they'd be gone by then.)
    const news = s.lastHoled !== was.lastHoled && s.lastHoled?.player === me ? s.lastHoled.news : undefined;
    if (s.players.length > 1) for (const r of news?.unlocked ?? []) announce({ icon: "🎁", title: "Unlocked", text: "Put it on from Golfer on the menu", prize: fullName(r) });
    if (s.players.length > 1) for (const h of news?.keys ?? []) announce({ icon: "🗝️", title: `Key to hole ${h.number}`, text: `${h.name} is open at ${COURSES[h.course].name}` });
  });
}
