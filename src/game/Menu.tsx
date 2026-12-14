"use client";

import { useEffect, useState } from "react";
import { useGame } from "./store";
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

/** Setup screen: solo or pass-and-play, players, names and golfer looks. */
export default function Menu() {
  const startGame = useGame((s) => s.startGame);
  const [mode, setMode] = useState<"solo" | "local">("solo");
  const [count, setCount] = useState(2);
  const [roster, setRoster] = useState<Player[]>(DEFAULT_PLAYERS);
  const [editing, setEditing] = useState<number | null>(null);
  const [cpus, setCpus] = useState(0);
  const [level, setLevel] = useState<CpuLevel>("medium");
  const [best, setBest] = useState<{ total: number; diff: number } | null>(null);

  useEffect(() => {
    setBest(loadBest("wild-west"));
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
      const merged = DEFAULT_PLAYERS.map((d, i) => saved[i] ?? d);
      setRoster(merged);
      if (saved.length > 1) {
        setMode("local");
        setCount(saved.length);
      }
    }
  }, []);

  const n = mode === "solo" ? 1 : count;
  const active = roster.slice(0, n);

  const update = (i: number, patch: Partial<Player> | ((p: Player) => Player)) =>
    setRoster((r) => r.map((p, k) => (k === i ? (typeof patch === "function" ? patch(p) : { ...p, ...patch }) : p)));

  const start = () => {
    const players = active.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}` }));
    savePlayers(players);
    if (mode === "solo") {
      for (let i = 0; i < cpus; i++) players.push({ ...CPU_PLAYERS[i], cpu: level });
      try {
        localStorage.setItem("memgolf.cpu.v1", JSON.stringify({ cpus, level }));
      } catch {
        /* ignore */
      }
    }
    startGame(players);
  };

  return (
    <div className="menu">
      <div className="menu-panel">
        <div className="menu-title">
          MEM<span>Golf</span>
        </div>
        <div className="menu-sub">
          Wild West · 18 holes · Par 55
          {best && (
            <span className="menu-best">
              {" "}
              · Best {best.total} ({best.diff === 0 ? "E" : best.diff > 0 ? `+${best.diff}` : best.diff}) {medalFor(best.diff).icon}
            </span>
          )}
        </div>

        <div className="menu-row">
          <button className={`seg ${mode === "solo" ? "on" : ""}`} onClick={() => setMode("solo")}>
            Solo
          </button>
          <button className={`seg ${mode === "local" ? "on" : ""}`} onClick={() => setMode("local")}>
            Pass &amp; Play
          </button>
          <button className="seg" disabled title="Coming soon">
            Online <small>soon</small>
          </button>
        </div>

        {mode === "solo" && (
          <>
            <div className="menu-row">
              <span className="menu-label">CPU opponents</span>
              {[0, 1, 2, 3].map((k) => (
                <button key={k} className={`seg small ${cpus === k ? "on" : ""}`} onClick={() => setCpus(k)}>
                  {k === 0 ? "None" : k}
                </button>
              ))}
            </div>
            {cpus > 0 && (
              <div className="menu-row">
                <span className="menu-label">Difficulty</span>
                {(["easy", "medium", "hard"] as CpuLevel[]).map((l) => (
                  <button key={l} className={`seg small ${level === l ? "on" : ""}`} onClick={() => setLevel(l)}>
                    {l[0].toUpperCase() + l.slice(1)}
                  </button>
                ))}
                <span className="menu-cpus">vs {CPU_PLAYERS.slice(0, cpus).map((c) => c.name).join(", ")}</span>
              </div>
            )}
          </>
        )}

        {mode === "local" && (
          <div className="menu-row">
            <span className="menu-label">Players</span>
            {[2, 3, 4].map((k) => (
              <button key={k} className={`seg small ${count === k ? "on" : ""}`} onClick={() => setCount(k)}>
                {k}
              </button>
            ))}
          </div>
        )}

        <div className="roster">
          {active.map((p, i) => (
            <div key={i} className="roster-row">
              <span className="dot big" style={{ background: p.colour }} />
              <input
                className="name-input"
                value={p.name}
                maxLength={12}
                onChange={(e) => update(i, { name: e.target.value })}
                aria-label={`Player ${i + 1} name`}
              />
              <button className="btn small" onClick={() => setEditing(editing === i ? null : i)}>
                {editing === i ? "Done" : "Look"}
              </button>
              {editing === i && (
                <div className="look-editor">
                  <div className="look-row">
                    <span>Shirt</span>
                    <Swatches
                      colours={["#e23b3b", "#2f7fd6", "#f2b81f", "#8e44c9", "#2bb673", "#ff7a2f", "#222831", "#f4f1e8"]}
                      value={p.look.shirt}
                      onPick={(c) => update(i, (pl) => ({ ...pl, look: { ...pl.look, shirt: c } }))}
                    />
                  </div>
                  <div className="look-row">
                    <span>Skin</span>
                    <Swatches
                      colours={SKIN_TONES}
                      value={p.look.skin}
                      onPick={(c) => update(i, (pl) => ({ ...pl, look: { ...pl.look, skin: c } }))}
                    />
                  </div>
                  <div className="look-row">
                    <span>Hair</span>
                    <Swatches
                      colours={HAIR_COLOURS}
                      value={p.look.hair}
                      onPick={(c) => update(i, (pl) => ({ ...pl, look: { ...pl.look, hair: c } }))}
                    />
                    {HAIR_STYLES.map((h) => (
                      <button
                        key={h}
                        className={`seg small ${p.look.hairStyle === h ? "on" : ""}`}
                        onClick={() => update(i, (pl) => ({ ...pl, look: { ...pl.look, hairStyle: h } }))}
                      >
                        {HAIR_LABEL[h]}
                      </button>
                    ))}
                  </div>
                  <div className="look-row">
                    <span>Trainers</span>
                    <Swatches
                      colours={["#e6463a", "#f4f1e8", "#2bb673", "#222831", "#2f7fd6", "#f2b81f"]}
                      value={p.look.shoes}
                      onPick={(c) => update(i, (pl) => ({ ...pl, look: { ...pl.look, shoes: c } }))}
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <button className="btn primary big" onClick={start}>
          Tee off ▶
        </button>
        {mode === "local" && <div className="menu-tip">Take turns shot by shot — pass the phone when it says so.</div>}
      </div>
    </div>
  );
}
