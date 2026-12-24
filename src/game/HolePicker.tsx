"use client";

// Choosing what to play: a whole course, a mix dealt at random, or your own
// pick from any of the courses, in any order.
import { useState } from "react";
import { COURSES, holesById, type CourseId } from "./holes/courses";
import { MAX_DEAL, MIXES, MIX_ORDER, deal, resize, shuffle, type MixId } from "./holes/mixes";
import type { HoleDef } from "./holes/types";
import type { HolePick } from "./holePick";
import { Choice, CourseTabs } from "./MenuParts";

const COUNTS = [3, 6, 9, 18];
const idsOf = (holes: HoleDef[]) => holes.map((h) => h.id);
const parOf = (holes: HoleDef[]) => holes.reduce((a, h) => a + h.par, 0);

/** The round, hole by hole: move them up and down, drop them, shuffle them. */
function RunningOrder({ holes, least, onChange }: { holes: HoleDef[]; least: number; onChange: (holes: HoleDef[]) => void }) {
  const move = (i: number, by: number) => {
    const next = holes.slice();
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <div className="mfield">
      <div className="morder-head">
        <span className="mlabel">Running order</span>
        <button className="mmini" disabled={holes.length < 2} onClick={() => onChange(shuffle(holes))}>
          Shuffle
        </button>
        {least === 0 && (
          <button className="mmini" onClick={() => onChange([])}>
            Clear
          </button>
        )}
      </div>
      <ol className="morder">
        {holes.map((h, i) => (
          <li key={h.id} className="morder-row">
            <span className="morder-n">{i + 1}</span>
            <span className="morder-text">
              <b>{h.name}</b>
              <small>
                Par {h.par} · {COURSES[h.course].name} {h.number}
              </small>
            </span>
            <button disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Play ${h.name} earlier`}>
              ▲
            </button>
            <button disabled={i === holes.length - 1} onClick={() => move(i, 1)} aria-label={`Play ${h.name} later`}>
              ▼
            </button>
            <button disabled={holes.length <= least} onClick={() => onChange(holes.filter((x) => x !== h))} aria-label={`Take out ${h.name}`}>
              ✕
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HolePicker({
  pick,
  onPick,
  courseId,
  onCourse,
  note,
}: {
  pick: HolePick;
  onPick: (p: HolePick) => void;
  courseId: CourseId;
  onCourse: (id: CourseId) => void;
  /** Your best on a course, if there is one. */
  note: (id: CourseId) => string;
}) {
  /** Which course's holes are being looked through. */
  const [from, setFrom] = useState(courseId);
  const change = (p: Partial<HolePick>) => onPick({ ...pick, ...p });
  const dealt = holesById(pick.dealt);
  const own = holesById(pick.own);

  const dealMix = (mix: MixId) => change({ mix, dealt: idsOf(deal(mix, pick.count)) });
  const setCount = (n: number) => {
    const count = Math.max(1, Math.min(MAX_DEAL, n));
    change({ count, dealt: pick.mix ? idsOf(resize(pick.mix, dealt, count)) : [] });
  };
  const toggle = (h: HoleDef) => change({ own: pick.own.includes(h.id) ? pick.own.filter((id) => id !== h.id) : [...pick.own, h.id] });
  const all = COURSES[from].holes;
  const hasAll = all.every((h) => pick.own.includes(h.id));

  return (
    <>
      <Choice
        options={[
          { v: "course", label: "Full course" },
          { v: "mix", label: "Random" },
          { v: "own", label: "Pick my own" },
        ]}
        value={pick.how}
        onPick={(how) => change({ how })}
        label={(how) => ({ course: "Full course", mix: "Random", own: "Pick my own" })[how]}
      />

      {pick.how === "course" && (
        <CourseTabs
          value={courseId}
          onPick={onCourse}
          note={(id) => [`${COURSES[id].holes.length} holes`, `Par ${parOf(COURSES[id].holes)}`, note(id)].filter(Boolean).join(" · ")}
        />
      )}

      {pick.how === "mix" && (
        <>
          <div className="mfield">
            <span className="mlabel">How many holes?</span>
            <div className="mcount">
              <button className="mmini" disabled={pick.count <= 1} onClick={() => setCount(pick.count - 1)} aria-label="One hole fewer">
                −
              </button>
              <output aria-label="Holes">{pick.count}</output>
              <button className="mmini" disabled={pick.count >= MAX_DEAL} onClick={() => setCount(pick.count + 1)} aria-label="One hole more">
                +
              </button>
              <Choice options={COUNTS.map((v) => ({ v, label: String(v) }))} value={pick.count} onPick={setCount} label={(n) => `${n} holes`} />
            </div>
          </div>
          <div className="mfield">
            <span className="mlabel">What sort?</span>
            <div className="mmixes">
              {MIX_ORDER.map((id) => (
                <button key={id} className={`mmix ${id === pick.mix ? "on" : ""}`} aria-pressed={id === pick.mix} onClick={() => dealMix(id)}>
                  <b>{MIXES[id].name}</b>
                  <small>{MIXES[id].blurb}</small>
                </button>
              ))}
            </div>
            <span className="mhint">{pick.mix ? "Tap it again for a different lot." : "Tap one to deal your holes."}</span>
          </div>
          {dealt.length > 0 && (
            <RunningOrder holes={dealt} least={1} onChange={(holes) => change({ dealt: idsOf(holes), count: holes.length })} />
          )}
        </>
      )}

      {pick.how === "own" && (
        <>
          <CourseTabs
            value={from}
            onPick={setFrom}
            note={(id) => `${COURSES[id].holes.filter((h) => pick.own.includes(h.id)).length} picked`}
          />
          <div className="morder-head">
            <span className="mhint">Tap holes in the order you want to play them.</span>
            <button
              className="mmini"
              onClick={() =>
                change({ own: hasAll ? pick.own.filter((id) => !all.some((h) => h.id === id)) : [...new Set([...pick.own, ...idsOf(all)])] })
              }
            >
              {hasAll ? "Remove all" : `Add all ${all.length}`}
            </button>
          </div>
          <div className="mholes">
            {all.map((h) => {
              const at = pick.own.indexOf(h.id);
              return (
                <button key={h.id} className={`mhole pick ${at >= 0 ? "on" : ""}`} aria-pressed={at >= 0} onClick={() => toggle(h)}>
                  <span className="mhole-n">{h.number}</span>
                  <span className="mhole-name">{h.name}</span>
                  <span className="mhole-par">Par {h.par}</span>
                  {at >= 0 && <span className="mhole-at">{at + 1}</span>}
                </button>
              );
            })}
          </div>
          {own.length > 0 && <RunningOrder holes={own} least={0} onChange={(holes) => change({ own: idsOf(holes) })} />}
        </>
      )}
    </>
  );
}
