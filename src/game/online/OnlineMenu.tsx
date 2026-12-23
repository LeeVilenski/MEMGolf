"use client";

import { useEffect, useState } from "react";
import { COURSES, COURSE_ORDER, type CourseId } from "../holes/courses";
import type { Player } from "../players";
import { CODE_LENGTH, MAX_PLAYERS, chooseCourse, clearNotice, hostGame, joinGame, startOnline, tidyCode, useOnline } from "./session";

/** Send the code to somebody, however this device does that. */
async function invite(code: string) {
  const url = `${window.location.origin}${window.location.pathname}?join=${code}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: "MEM Mini-Golf", text: `Play me at mini-golf! The code's ${code}`, url });
    } catch {
      /* thought better of it */
    }
    return false;
  }
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

/** The Online screen: host a game or join one, then wait in the lobby. */
export default function OnlineMenu({
  me,
  invited,
  onRename,
  onReady,
  courseId,
  onCourse,
}: {
  me: Player;
  /** The code from an invitation link, if that's how they got here. */
  invited: string;
  onRename: (name: string) => void;
  onReady: () => void;
  courseId: CourseId;
  onCourse: (id: CourseId) => void;
}) {
  const { stage, host, me: seat, code, seats, course, lost, notice } = useOnline();
  const [typed, setTyped] = useState(invited);
  const [name, setName] = useState(me.name);
  const [copied, setCopied] = useState(false);
  useEffect(() => setName(me.name), [me.name]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  useEffect(() => () => clearNotice(), []);

  const golfer = { ...me, name: name.trim() || me.name };
  const ready = () => {
    onRename(golfer.name);
    onReady();
  };
  const join = () => {
    if (typed.length !== CODE_LENGTH) return;
    ready();
    void joinGame(golfer, typed);
  };

  if (stage === "opening") return <div className="mhint center online-wait">{host ? "Setting up your game…" : `Joining ${code}…`}</div>;

  if (stage === "off")
    return (
      <>
        {notice && (
          <div className="online-notice" role="alert">
            {notice}
          </div>
        )}
        <div className="mfield">
          <span className="mlabel">Your name</span>
          <div className="mroster-row">
            <input className="mname" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
          </div>
        </div>
        <form
          className="mfield"
          onSubmit={(e) => {
            e.preventDefault();
            join();
          }}
        >
          <span className="mlabel">Join a game</span>
          <div className="mroster-row">
            <input
              className="mname online-code-in"
              value={typed}
              placeholder="CODE"
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setTyped(tidyCode(e.target.value))}
              aria-label="Game code"
            />
            <button type="submit" className="mmini" disabled={typed.length !== CODE_LENGTH}>
              Join
            </button>
          </div>
        </form>
        <div className="mhint center">or</div>
        <button
          className="mgo blue"
          onClick={() => {
            ready();
            void hostGame(golfer, courseId);
          }}
        >
          Host a game
        </button>
        <div className="mhint center">Up to {MAX_PLAYERS} players, each on their own phone or computer.</div>
      </>
    );

  return (
    <>
      <div className="mfield online-code-box">
        <span className="mlabel">Game code</span>
        <div className="online-code" aria-label={code.split("").join(" ")}>
          {code}
        </div>
        <button className="mmini" onClick={async () => setCopied(await invite(code))}>
          {copied ? "Link copied" : "Send invite"}
        </button>
      </div>
      <div className="mfield">
        <span className="mlabel">
          Players · {seats.length}/{MAX_PLAYERS}
        </span>
        <div className="mroster">
          {seats.map((s, i) => (
            <div key={i} className="mroster-row">
              <span className="mplayer-av small" style={{ background: s.colour }}>
                {i + 1}
              </span>
              <span className="online-name">{s.name}</span>
              <span className="mhint">
                {i === 0 ? "Host" : ""}
                {i === 0 && i === seat ? " · " : ""}
                {i === seat ? "You" : ""}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="mfield">
        <span className="mlabel">Course</span>
        {host ? (
          <div className="mchoice" role="radiogroup" aria-label="Course">
            {COURSE_ORDER.filter((id) => COURSES[id].holes.length).map((id) => (
              <button
                key={id}
                role="radio"
                aria-checked={id === course}
                className={`mchoice-opt online-course ${id === course ? "on" : ""}`}
                onClick={() => {
                  chooseCourse(id);
                  onCourse(id);
                }}
              >
                {COURSES[id].name}
              </button>
            ))}
          </div>
        ) : (
          <span className="mvalue">
            {COURSES[course].name} · {COURSES[course].holes.length} holes
          </span>
        )}
      </div>
      {host ? (
        <button className="mgo blue" disabled={seats.length < 2} onClick={startOnline}>
          {seats.length < 2 ? "Waiting for players…" : "Tee off"}
        </button>
      ) : (
        <div className="mhint center online-wait">{lost ? "Lost touch with the host. Trying to get back…" : `Waiting for ${seats[0]?.name ?? "the host"} to tee off…`}</div>
      )}
      {host && <div className="mhint center">Keep this page open: the game runs through your device.</div>}
    </>
  );
}
