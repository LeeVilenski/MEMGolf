"use client";

// Bits shared by the menu's screens.
import { COURSES, COURSE_ORDER, type CourseId } from "./holes/courses";
import type { HoleDef } from "./holes/types";
import { starsToGo } from "./keys";

/** A hole that wants more stars before it'll open. */
export function LockedHole({ hole, stars }: { hole: HoleDef; stars: number }) {
  return (
    <button className="mhole locked" disabled>
      <span className="mhole-n">{hole.number}</span>
      <span className="mhole-name">{hole.name}</span>
      <span className="mhole-par">🗝️ {starsToGo(hole, stars)}</span>
    </button>
  );
}

/** One of a row of options. */
export function Choice<T extends string | number>({
  options,
  value,
  onPick,
  label,
  disabled,
}: {
  options: { v: T; label: string }[];
  value: T;
  onPick: (v: T) => void;
  label: (v: T) => string;
  disabled?: boolean;
}) {
  return (
    <div className="mchoice" role="radiogroup">
      {options.map((o) => (
        <button
          key={String(o.v)}
          role="radio"
          aria-checked={o.v === value}
          aria-label={label(o.v)}
          className={`mchoice-opt ${o.v === value ? "on" : ""}`}
          disabled={disabled}
          onClick={() => onPick(o.v)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Pick a course. `note`: a line under each name. */
export function CourseTabs({ value, onPick, note }: { value: CourseId; onPick: (id: CourseId) => void; note?: (id: CourseId) => string }) {
  return (
    <div className="mcourse" role="radiogroup" aria-label="Course">
      {COURSE_ORDER.filter((id) => COURSES[id].holes.length).map((id) => (
        <button
          key={id}
          role="radio"
          aria-checked={id === value}
          className={`mcourse-btn lettering-${id} ${id === value ? "on" : ""}`}
          onClick={() => onPick(id)}
        >
          {COURSES[id].name}
          {note && <small>{note(id)}</small>}
        </button>
      ))}
    </div>
  );
}
