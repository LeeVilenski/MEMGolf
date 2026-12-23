"use client";

import { useGame } from "../store";
import { driver } from "./role";
import { leave, playOnWithout, useOnline } from "./session";

/** Online: a strip along the top when somebody's lost touch, and what can be done about it. */
export function OnlineStatus() {
  const { stage, host, lost, seats, me } = useOnline();
  const players = useGame((s) => s.players);
  const running = useGame(driver);
  if (stage !== "playing") return null;

  if (lost)
    return (
      <div className="online-status" role="status">
        <span>{running === me ? "Lost touch with the others. You can carry on with your shot while we get back to them…" : "Lost touch with the host. Trying to get back…"}</span>
        <button className="btn small" onClick={() => leave()}>
          Leave
        </button>
      </div>
    );

  const away = seats.map((s, i) => ({ ...s, i })).filter((s) => !s.here && !players[s.i]?.gone);
  // Whoever's holding things up comes first.
  const who = away.find((s) => s.i === running) ?? away[0];
  if (!who) return null;
  return (
    <div className="online-status" role="status">
      <span>
        {who.name} has lost touch{who.i === running ? ". Waiting for them to come back…" : ""}
      </span>
      {host && (
        <button className="btn small" onClick={() => playOnWithout(who.i)}>
          Play on without {who.name}
        </button>
      )}
    </div>
  );
}
