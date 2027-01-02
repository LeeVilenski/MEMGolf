"use client";

// The menu's Achievements screen: stars, badges and things found, a tab each.
// Every tab starts with how far along it all is, and keeps the details of any
// one thing until it's tapped.
import { Fragment, useState } from "react";
import { BADGES, BADGE_GROUPS, badgePrize, prizesWon, rewardHow, type Badge, type BadgeId, type whereYouStand } from "./badges";
import { ACE_REWARDS, CHALLENGES, HALF_REWARDS, PRIZES, REWARDS, fullName, hasAce, holeStars } from "./challenges";
import { FIND_NAME, foundOf, foundOn } from "./finds";
import { ALL_HOLES, COURSES, COURSE_ORDER, type CourseId } from "./holes/courses";
import { isOpen, nextKey, starsToGo } from "./keys";
import { KNACKS, KNACKS_ON } from "./knacks";
import { Choice, CourseTabs, LockedHole } from "./MenuParts";
import { holesAced } from "./records";
import { FINDS_A_HOLE } from "./spots";

type Stand = ReturnType<typeof whereYouStand>;
type Tab = "stars" | "badges" | "finds";
const TABS: { v: Tab; label: string }[] = [
  { v: "stars", label: "Stars" },
  { v: "badges", label: "Badges" },
  { v: "finds", label: "Finds" },
];

interface Props {
  stand: Stand;
  courseId: CourseId;
  onCourse: (id: CourseId) => void;
  /** Play this hole of this course, on your own. */
  onPlay: (course: CourseId, hole: number) => void;
}

export default function ChallengeScreen(props: Props) {
  const [tab, setTab] = useState<Tab>("stars");
  return (
    <>
      <Choice options={TABS} value={tab} onPick={setTab} label={(t) => TABS.find((x) => x.v === t)!.label} />
      {tab === "stars" && <Stars {...props} />}
      {tab === "badges" && <Badges stand={props.stand} />}
      {tab === "finds" && <Finds {...props} />}
    </>
  );
}

/** How many so far, over a bar. `to`: what the bar fills towards, if that's sooner than all of them. */
function Tally({ icon, have, of, to = of, note }: { icon: string; have: number; of: number; to?: number; note?: string }) {
  return (
    <div className="mstars">
      <b>
        {icon} {have}/{of}
      </b>
      <span>{note}</span>
      <i style={{ width: `${(100 * Math.min(have, to)) / to}%` }} />
    </div>
  );
}

/** Something to aim for, and what it wins. */
function Goal({ what, have, of, wins }: { what: string; have: number; of: number; wins?: string }) {
  const done = have >= of;
  return (
    <div className={`mgoal ${done ? "done" : ""}`}>
      <span>{what}</span>
      <b>{done ? "✓" : `${have}/${of}`}</b>
      {done && <span className="sr-only">Done</span>}
      <em>{wins}</em>
    </div>
  );
}

function Stars({ stand, courseId, onCourse, onPlay }: Props) {
  const { facts, progress } = stand;
  const { stars } = progress;
  const course = COURSES[courseId].holes;
  const nextUp = REWARDS.find((r) => r.stars > stars);
  const half = HALF_REWARDS.find((r) => r.half === courseId);
  const aces = ACE_REWARDS.find((r) => r.aces === courseId);
  const own = progress.courseStars(courseId);
  const locked = nextKey(course, stars);
  return (
    <>
      <Tally
        icon="★"
        have={stars}
        of={ALL_HOLES.length * CHALLENGES.length}
        to={nextUp?.stars}
        note={nextUp ? `${fullName(nextUp)} in ${rewardHow(nextUp, progress)}` : "Every star there is!"}
      />
      <CourseTabs value={courseId} onPick={onCourse} />
      <div className="mgoals">
        {half && <Goal what="Half its stars" have={own.have} of={own.half} wins={fullName(half)} />}
        {aces && <Goal what="Ace every hole" have={holesAced(facts.records, course)} of={course.length} wins={fullName(aces)} />}
      </div>
      <div className="mhint">
        {locked
          ? `🗝️ ${starsToGo(locked, stars)}, from any course, opens ${locked.name}.`
          : "A star each for par or better, under par, and no walls or penalties."}
      </div>
      <div className="mholes">
        {course.map((h, i) => {
          if (!isOpen(h, stars)) return <LockedHole key={h.id} hole={h} stars={stars} />;
          const got = holeStars(facts.records[h.id], h);
          const aced = hasAce(facts.records[h.id]);
          return (
            <button key={h.id} className="mhole purple" onClick={() => onPlay(courseId, i)}>
              <span className={`mhole-n ${aced ? "aced" : ""}`} title={aced ? "Aced" : undefined}>
                {h.number}
              </span>
              <span className="mhole-name">{h.name}</span>
              <span className="mhole-stars" aria-label={`${got.filter(Boolean).length} of ${got.length} stars`}>
                {got.map((s, k) => (
                  <i key={k} className={s ? "on" : ""} title={CHALLENGES[k].label(h)}>
                    ★
                  </i>
                ))}
                <small>Par {h.par}</small>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** Every badge, grey until it's won. Tap one for how, how far along it is, and what comes with it. */
function Badges({ stand }: { stand: Stand }) {
  const { facts, badges, progress } = stand;
  const [open, setOpen] = useState<BadgeId | null>(null);
  return (
    <div className="mbadges">
      <Tally icon="🏅" have={badges.size} of={BADGES.length} note={`${prizesWon(progress)} of ${PRIZES.length} prizes won`} />
      <div className="mhint">Tap a badge to see how it&apos;s won. 🎁 means it comes with a prize.</div>
      {BADGE_GROUPS.map((g) => (
        <section key={g.name}>
          <h3 className="mlabel">
            {g.name}{" "}
            <small>
              {g.badges.filter((b) => badges.has(b.id)).length}/{g.badges.length}
            </small>
          </h3>
          <div className="mbadge-grid">
            {g.badges.map((b) => {
              const won = badges.has(b.id);
              const { have, of } = b.count(facts);
              return (
                <Fragment key={b.id}>
                  <button
                    className={`mbadge ${won ? "won" : ""} ${open === b.id ? "on" : ""}`}
                    aria-expanded={open === b.id}
                    onClick={() => setOpen(open === b.id ? null : b.id)}
                  >
                    <span className="badge-icon" aria-hidden="true">
                      {!won && b.hint ? "?" : b.icon}
                    </span>
                    {!won && badgePrize(b.id) && (
                      <span className="mbadge-gift" role="img" aria-label="Comes with a prize">
                        🎁
                      </span>
                    )}
                    <b>{b.name}</b>
                    {won && <span className="sr-only">Earned</span>}
                    {!won && of > 1 && (
                      <span className="mbadge-bar" aria-hidden="true">
                        <i style={{ width: `${(100 * Math.min(have, of)) / of}%` }} />
                      </span>
                    )}
                  </button>
                  {open === b.id && <BadgeDetail badge={b} won={won} have={have} of={of} />}
                </Fragment>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function BadgeDetail({ badge, won, have, of }: { badge: Badge; won: boolean; have: number; of: number }) {
  const prize = badgePrize(badge.id);
  return (
    <div className="mbadge-detail">
      <span>{!won && badge.hint ? `Secret: “${badge.hint}”` : badge.how}</span>
      {!won && of > 1 && (
        <b>
          {Math.min(have, of)}/{of}
        </b>
      )}
      {prize && (
        <em>
          🎁 {fullName(prize)}
          {won && " (yours)"}
        </em>
      )}
    </div>
  );
}

/** What a badge for collecting things wins. */
const winnings = (id: BadgeId) => {
  const prize = badgePrize(id);
  return prize ? fullName(prize) : `“${BADGES.find((b) => b.id === id)!.name}” badge`;
};

/** The things hidden on each course, and its two knick-knacks. Tap a course for which holes still have some. */
function Finds({ stand, courseId, onPlay }: Props) {
  const { facts, badges, progress } = stand;
  const { finds, stats } = facts;
  const [open, setOpen] = useState<CourseId | null>(courseId);
  // Once one course is cleared, the next thing to go for is all of them.
  const next: BadgeId = badges.has("finds-course") ? "finds-all" : "finds-course";
  const count = (id: BadgeId) => (badges.has(id) ? { have: 1, of: 1 } : BADGES.find((b) => b.id === id)!.count(facts));
  return (
    <>
      <Tally icon="🔎" have={foundOf(finds, ALL_HOLES)} of={ALL_HOLES.length * FINDS_A_HOLE} note="hidden things found" />
      <div className="mgoals">
        <Goal what={next === "finds-all" ? "Every course" : "All on one course"} {...count(next)} wins={winnings(next)} />
        <Goal what="Every knick-knack" {...count("knacks")} wins={winnings("knacks")} />
      </div>
      <div className="mhint">Three things are hidden on every hole. Knick-knacks stand by the walls. Roll into either to collect it.</div>
      <div className="mfinds">
        {COURSE_ORDER.map((id) => {
          const { holes, name } = COURSES[id];
          const { icon, many } = FIND_NAME[id];
          return (
            <div key={id} className="mfind">
              <button className="mfind-head" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
                <b>{name}</b>
                <span>
                  {icon} {foundOf(finds, holes)}/{holes.length * FINDS_A_HOLE}
                </span>
                <span className="mfind-arrow" aria-hidden="true">
                  ▾
                </span>
              </button>
              {open === id && (
                <div className="mfind-body">
                  <div className="mfind-knacks">
                    {KNACKS_ON[id].map((k) => {
                      const had = stats.knacks.includes(k);
                      return (
                        <span key={k} className={had ? "had" : ""}>
                          {KNACKS[k].icon} {KNACKS[k].name} {had && "✓"}
                          <span className="sr-only">{had ? "(got it)" : "(not yet)"}</span>
                        </span>
                      );
                    })}
                  </div>
                  <div className="mfind-holes">
                    {holes.map((h, i) => {
                      const n = foundOn(finds, h);
                      const shut = !isOpen(h, progress.stars);
                      return (
                        <button
                          key={h.id}
                          className={n === FINDS_A_HOLE ? "all" : ""}
                          disabled={shut}
                          aria-label={`Play hole ${h.number}, ${h.name}: ${shut ? "locked" : `${n} of ${FINDS_A_HOLE} ${many} found`}`}
                          onClick={() => onPlay(id, i)}
                        >
                          <b>{h.number}</b>
                          <small>{shut ? "🗝️" : `${n}/${FINDS_A_HOLE}`}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
