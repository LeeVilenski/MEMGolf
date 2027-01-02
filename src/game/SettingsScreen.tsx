"use client";

// The menu's Settings screen: your golfer, the sound, and how the game's shown.
// (The sound, the ghost and the screen can be changed mid-hole too, from ☰.)
import { useEffect, useState, type ReactNode } from "react";
import { useGhosts } from "./ghosts";
import { Choice } from "./MenuParts";
import type { Player } from "./players";
import { isAmbienceOn, isMuted, onMuteChange, setAmbienceOn, setMuted, unlockAudio } from "./sfx";
import { setTurn, useTurn, type Turn } from "./turning";

const ON_OFF = [
  { v: "on", label: "On" },
  { v: "off", label: "Off" },
];
const TURNS: { v: Turn; label: string }[] = [
  { v: "any", label: "Auto" },
  { v: "portrait", label: "Portrait" },
  { v: "landscape", label: "Landscape" },
];

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="mset">
      <span className="mlabel">{name}</span>
      {children}
    </div>
  );
}

function OnOff({ name, on, onSet, disabled }: { name: string; on: boolean; onSet: (on: boolean) => void; disabled?: boolean }) {
  return (
    <Row name={name}>
      <Choice options={ON_OFF} value={on ? "on" : "off"} onPick={(v) => onSet(v === "on")} label={(v) => `${name} ${v}`} disabled={disabled} />
    </Row>
  );
}

export default function SettingsScreen({ me, onGolfer, children }: { me: Player; onGolfer: () => void; /** The buttons at the bottom. */ children: ReactNode }) {
  const [muted, setM] = useState(isMuted);
  const [ambience, setA] = useState(isAmbienceOn);
  const ghosts = useGhosts();
  const { turn, can: canTurn } = useTurn();
  useEffect(() => onMuteChange(setM), []);
  const name = me.name.trim() || "Player 1";
  return (
    <>
      <button className="mplayer" onClick={onGolfer}>
        <span className="mplayer-av" style={{ background: me.colour }}>
          {name[0].toUpperCase()}
        </span>
        <span className="mplayer-text">
          <span className="mplayer-name">{name}</span>
          <span className="mplayer-sub">Name, looks and gear</span>
        </span>
        <span className="mplayer-change">Change ›</span>
      </button>
      <OnOff
        name="Sound"
        on={!muted}
        onSet={(on) => {
          unlockAudio();
          setMuted(!on);
        }}
      />
      <OnOff
        name="Background sound"
        on={ambience}
        disabled={muted}
        onSet={(on) => {
          setAmbienceOn(on);
          setA(on);
        }}
      />
      <OnOff name="Ghost of your best" on={ghosts.on} onSet={ghosts.set} />
      {canTurn && (
        <Row name="Screen">
          <Choice options={TURNS} value={turn} onPick={setTurn} label={(t) => (t === "any" ? "Screen turns with phone" : `Screen ${t}`)} />
        </Row>
      )}
      <div className="mfoot">{children}</div>
    </>
  );
}
