// The connection for an online game: up to four devices, joined up directly
// (WebRTC, by way of PeerJS). The host's device is in the middle: everybody
// else connects to it, and it passes on what each one sends to the others.
//
// A small public server (PeerJS's own, unless NEXT_PUBLIC_PEER_SERVER names
// another) is only used to find each other by the game's code. The game itself
// doesn't go through it.
//
// Phones lose touch all the time (locked, or switched to another app), so
// each device has a token that gets it its place back, and keeps trying.
import { create } from "zustand";
import type { DataConnection, Peer, PeerOptions } from "peerjs";
import { useGame } from "../store";
import { layoutOf } from "../savedRound";
import { ALL_HOLES, holesById } from "../holes/courses";
import { DEFAULT_PLAYERS, HAIR_STYLES, PLAYER_COLOURS, type Player } from "../players";
import { STYLES } from "../avatar/styles";
import { PRIZES, wear, wearing } from "../challenges";
import { driver, role, watching } from "./role";
import { aheadOf, applySnapshot, beginSync, pending, receive, snapshot, startSync, stepIn, type Frame, type Patch, type Snap } from "./sync";

export const MAX_PLAYERS = PLAYER_COLOURS.length;
export const CODE_LENGTH = 4;
/** No vowels (so no words), and nothing easily mistaken for something else. */
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
const PREFIX = "memgolf-";
/** Change this if what's sent changes, so that an old page and a new one don't try to play each other. */
const PROTOCOL = 5;

const PING_MS = 2000;
/** Not a word for this long: they've lost touch. */
const SILENT_MS = 9000;
/** How long to give each go at getting back in touch. */
const RETRY_MS = 7000;

export interface SeatInfo {
  name: string;
  colour: string;
  here: boolean;
}

interface OnlineState {
  /** "opening": making a game, or getting through to one. */
  stage: "off" | "opening" | "lobby" | "playing";
  host: boolean;
  me: number;
  code: string;
  seats: SeatInfo[];
  /** What's going to be played, in order (hole ids). */
  holes: string[];
  /** A guest that's lost touch with the host (and is trying to get back). */
  lost: boolean;
  /** What went wrong, for the menu. */
  notice: string | null;
}
const OFF: OnlineState = { stage: "off", host: false, me: 0, code: "", seats: [], holes: [], lost: false, notice: null };
export const useOnline = create<OnlineState>(() => OFF);
const set = useOnline.setState;
const get = useOnline.getState;

// ---------------------------------------------------------------- what's said

type ToHost =
  | { k: "hello"; v: string; token: string; player: Player }
  | Patch
  | Frame
  /** Back in touch, and further on than the host knows. */
  | { k: "ahead"; snap: Snap }
  | { k: "ping" }
  | { k: "bye"; left: boolean };
type ToGuest =
  | { k: "lobby"; you: number; seats: SeatInfo[]; holes: string[]; playing: boolean }
  | { k: "snap"; snap: Snap }
  | { k: "via"; from: number; m: Patch | Frame }
  /** To whoever's running the game: play on without this player, or let them back in. */
  | { k: "gone"; player: number; gone: boolean }
  | { k: "no"; why: string }
  | { k: "ping" }
  | { k: "bye" };

/** The same game at both ends? (The holes themselves are part of it.) */
let versionText = "";
const version = () => (versionText ||= `${PROTOCOL}-${layoutOf({ id: "all", tee: [0, 0, 0], cup: [0, 0, 0], pieces: ALL_HOLES.map(layoutOf) } as never)}`);

/** Their name, told apart from anybody else's. */
function nameFor(asked: unknown, otherwise: string, taken: string[]) {
  const wanted = (typeof asked === "string" ? asked.trim().slice(0, 12) : "") || otherwise;
  let name = wanted;
  for (let n = 2; taken.includes(name); n++) name = `${wanted.slice(0, 10)} ${n}`;
  return name;
}

/** Somebody else's golfer, with anything that isn't one put right. */
function tidyPlayer(p: unknown, seat: number, taken: string[]): Player {
  const from = (p ?? {}) as Partial<Player>;
  const base = DEFAULT_PLAYERS[seat];
  // (Golfers nobody's dressed would all look the same: they get this place's clothes.)
  const undressed = JSON.stringify(from.look) === JSON.stringify(DEFAULT_PLAYERS[0].look);
  const look = { ...base.look };
  for (const k of ["skin", "hair", "shirt", "sleeve", "trousers", "shoes", "belt"] as const) {
    if (undressed) break;
    const c = from.look?.[k];
    if (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) look[k] = c;
  }
  const l = from.look;
  if (l && !undressed && HAIR_STYLES.includes(l.hairStyle)) look.hairStyle = l.hairStyle;
  if (l?.character && Object.prototype.hasOwnProperty.call(STYLES, l.character)) look.character = l.character;
  const plain: Player = { name: nameFor(from.name, base.name, taken), colour: PLAYER_COLOURS[seat], look };
  // Anything they've unlocked and put on, as long as it's something there is.
  const dressed = { ...plain, ...from, look: l ?? look };
  return PRIZES.filter((r) => wearing(dressed, r.kind) === r.id).reduce((p, r) => wear(p, r.kind, r.id), plain);
}

// ---------------------------------------------------------------- joining up

interface Seat {
  token: string;
  player: Player;
  conn: DataConnection | null;
  /** Left on purpose, or being played on without. */
  left: boolean;
}

let peer: Peer | null = null;
/** Bumped whenever a game's left, so that anything still going on for the last one stops. */
let run = 0;
/** Host: who's sitting where (the host first). */
let seats: Seat[] = [];
/** Guest: the line to the host. */
let line: DataConnection | null = null;
let mine: Player = DEFAULT_PLAYERS[0];
const heard = new Map<DataConnection, number>();
let stops: (() => void)[] = [];

function token() {
  const KEY = "memgolf.online.token";
  try {
    const old = sessionStorage.getItem(KEY);
    if (old) return old;
  } catch {
    /* private mode etc. */
  }
  const t = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    sessionStorage.setItem(KEY, t);
  } catch {
    /* ditto */
  }
  return t;
}

function peerOptions(): PeerOptions {
  const own = process.env.NEXT_PUBLIC_PEER_SERVER;
  if (!own) return {};
  const u = new URL(own);
  const secure = u.protocol === "https:";
  return { host: u.hostname, port: Number(u.port) || (secure ? 443 : 80), path: u.pathname, secure };
}

async function newPeer(id?: string): Promise<Peer> {
  const { Peer } = await import("peerjs");
  return id ? new Peer(id, peerOptions()) : new Peer(peerOptions());
}

const tell = (c: DataConnection | null, m: ToHost | ToGuest) => {
  if (c?.open) void c.send(m);
};
const tellAll = (m: ToGuest, but = -1) => seats.forEach((s, i) => i !== but && tell(s.conn, m));

/** Things both ends do for as long as the game's on. */
function begin() {
  leaveQuietly();
  const id = ++run;
  let lastTick = Date.now();
  const timer = setInterval(() => {
    const t = Date.now();
    // Just been asleep (the phone locked, say): don't take that for the others' silence.
    if (t - lastTick > PING_MS * 2) heard.forEach((_, c) => heard.set(c, t));
    lastTick = t;
    for (const [c, at] of heard) {
      tell(c, { k: "ping" });
      if (t - at > SILENT_MS) dropped(c);
    }
    if (get().host) lookAfterSeats();
  }, PING_MS);
  const hide = () => {
    // Going to another page (or closing this one): say so, but keep the place.
    if (get().host) tellAll({ k: "bye" });
    else tell(line, { k: "bye", left: false });
  };
  window.addEventListener("pagehide", hide);
  // Back to the menu is out of the game.
  const unwatch = useGame.subscribe((s, was) => {
    if (s.phase === "menu" && was.phase !== "menu" && role.on) leave();
  });
  stops = [() => clearInterval(timer), () => window.removeEventListener("pagehide", hide), unwatch];
  return id;
}

function leaveQuietly() {
  run++;
  stops.forEach((f) => f());
  stops = [];
  heard.clear();
  role.on = false;
  const old = peer;
  peer = null;
  line = null;
  seats = [];
  // (Give a goodbye time to get there.)
  if (old) setTimeout(() => old.destroy(), 400);
}

/** Leave the game (for the host, that's the end of it for everybody). */
export function leave(notice: string | null = null) {
  if (get().stage === "off") return;
  if (get().host) tellAll({ k: "bye" });
  else tell(line, { k: "bye", left: true });
  leaveQuietly();
  set({ ...OFF, notice });
  if (useGame.getState().phase !== "menu") useGame.getState().backToMenu();
}

export const clearNotice = () => set({ notice: null });

function dropped(c: DataConnection) {
  if (!heard.delete(c)) return;
  c.close();
  if (get().host) {
    const seat = seats.findIndex((s) => s.conn === c);
    if (seat < 0) return;
    seats[seat].conn = null;
    if (get().stage === "lobby") seats.splice(seat, 1);
    showSeats();
  } else if (c === line) {
    line = null;
    if (get().stage === "lobby" || get().stage === "playing") getBack(run);
  }
}

const CANT_REACH = "Couldn't get online. Check your connection and try again.";

// ---------------------------------------------------------------- the host

export async function hostGame(player: Player, holes: string[]) {
  const id = begin();
  mine = tidyPlayer(player, 0, []);
  seats = [{ token: token(), player: mine, conn: null, left: false }];
  set({ ...OFF, stage: "opening", host: true, holes });
  await openRoom(id, 0);
}

async function openRoom(id: number, tries: number) {
  const code = Array.from(crypto.getRandomValues(new Uint32Array(CODE_LENGTH)), (n) => LETTERS[n % LETTERS.length]).join("");
  let p: Peer;
  try {
    p = await newPeer(PREFIX + code);
  } catch {
    if (id === run) leave(CANT_REACH);
    return;
  }
  if (id !== run) return p.destroy();
  peer = p;
  p.on("open", () => {
    if (id !== run || get().stage !== "opening") return;
    set({ stage: "lobby", code });
    showSeats();
  });
  p.on("connection", (c) => {
    if (id !== run) return c.close();
    c.on("data", (m) => id === run && fromGuest(c, m as ToHost));
    c.on("close", () => dropped(c));
    c.on("error", () => dropped(c));
  });
  // Lost the server that finds people: the game's not affected, but nobody can (re)join until it's back.
  p.on("disconnected", () => setTimeout(() => id === run && !p.destroyed && p.disconnected && p.reconnect(), 1500));
  p.on("error", (e) => {
    if (id !== run || get().stage !== "opening") return;
    p.destroy();
    // Somebody else has that code: try another.
    if (e.type === "unavailable-id" && tries < 5) void openRoom(id, tries + 1);
    else leave(CANT_REACH);
  });
}

function showSeats() {
  // (Somebody may have left the lobby: close up the gap.)
  if (get().stage === "lobby") seats.forEach((s, i) => (s.player = { ...s.player, colour: PLAYER_COLOURS[i] }));
  const list = seats.map((s, i) => ({ name: s.player.name, colour: s.player.colour, here: i === 0 || !!s.conn }));
  set({ seats: list });
  seats.forEach((s, i) => tell(s.conn, { k: "lobby", you: i, seats: list, holes: get().holes, playing: get().stage === "playing" }));
}

function fromGuest(c: DataConnection, m: ToHost) {
  if (m.k === "hello") return welcome(c, m);
  const seat = seats.findIndex((s) => s.conn === c);
  if (seat < 0) return;
  heard.set(c, Date.now());
  if (m.k === "bye") {
    seats[seat].left = m.left;
    dropped(c);
    if (m.left) lookAfterSeats();
  } else if (m.k === "s" || m.k === "f") {
    tellAll({ k: "via", from: seat, m }, seat);
    receive(seat, m);
  } else if (m.k === "ahead" && get().stage === "playing" && driver(useGame.getState()) === seat) {
    applySnapshot(m.snap);
    tellAll({ k: "snap", snap: m.snap }, seat);
  }
}

function welcome(c: DataConnection, m: Extract<ToHost, { k: "hello" }>) {
  const no = (why: string) => {
    tell(c, { k: "no", why });
    setTimeout(() => c.close(), 500);
  };
  if (m.v !== version()) return no("You and the host have different versions of the game. Both refresh the page, then try again.");
  const playing = get().stage === "playing";
  let seat = seats.findIndex((s, i) => i > 0 && s.token === m.token);
  // Closed the page and came back to it: the empty place with their name on it.
  if (seat < 0 && playing) seat = seats.findIndex((s, i) => i > 0 && !s.conn && s.player.name === String(m.player?.name).trim().slice(0, 12));
  if (seat < 0) {
    if (playing) return no("That game has already started.");
    if (seats.length >= MAX_PLAYERS) return no("That game is full.");
    seat = seats.length;
    seats.push({ token: m.token, player: tidyPlayer(m.player, seat, seats.map((s) => s.player.name)), conn: null, left: false });
  }
  const s = seats[seat];
  const old = s.conn;
  s.conn = c;
  s.token = m.token;
  s.left = false;
  heard.set(c, Date.now());
  if (old && old !== c) {
    heard.delete(old);
    old.close();
  }
  showSeats();
  if (playing) {
    tell(c, { k: "snap", snap: snapshot() });
    for (const q of pending()) if (q.from !== seat) tell(c, { k: "via", from: q.from, m: q.m });
  }
}

export function chooseHoles(holes: string[]) {
  if (!get().host || get().stage !== "lobby") return;
  set({ holes });
  showSeats();
}

export function startOnline() {
  if (!get().host || get().stage !== "lobby" || seats.length < 2) return;
  const holes = holesById(get().holes);
  if (!holes.length) return;
  role.on = false;
  useGame.getState().startGame(seats.map((s) => s.player), { holes });
  role.me = 0;
  role.on = true;
  set({ stage: "playing", me: 0 });
  stops.push(startSync((m) => tellAll({ k: "via", from: 0, m })));
  showSeats();
  tellAll({ k: "snap", snap: beginSync() });
}

/** The host does something to the game that isn't theirs to do just now (restart the hole, play on without somebody). */
export function hostSteps(change: () => void) {
  if (!get().host || get().stage !== "playing") return;
  tellAll({ k: "snap", snap: stepIn(change) });
}

export function playOnWithout(player: number) {
  const s = seats[player];
  if (!s || s.conn) return;
  s.left = true;
  lookAfterSeats();
}

/** See that whoever's left is played on without, and whoever's back is let in. Asked until it's done. */
function lookAfterSeats() {
  const g = useGame.getState();
  if (get().stage !== "playing" || g.phase === "menu") return;
  seats.forEach((s, p) => {
    const gone = s.left && !s.conn;
    if (!p || gone === !!g.players[p]?.gone) return;
    const running = driver(g);
    const change = () => (gone ? useGame.getState().playWithout(p) : useGame.getState().welcomeBack(p));
    if (!watching(g)) change();
    else if (running === p && gone) hostSteps(change);
    else tell(seats[running].conn, { k: "gone", player: p, gone });
  });
}

// ---------------------------------------------------------------- a guest

export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);

export async function joinGame(player: Player, code: string) {
  const id = begin();
  mine = player;
  set({ ...OFF, stage: "opening", code });
  const go = () => {
    if (id !== run || get().stage !== "opening") return;
    void ring(id);
    setTimeout(go, RETRY_MS);
  };
  go();
  setTimeout(() => {
    if (id === run && get().stage === "opening") leave("Couldn't get through to that game. Check the code, and that the host still has it open.");
  }, 20000);
}

/** Try to get through to the host. */
async function ring(id: number) {
  const { code } = get();
  let p = peer;
  try {
    if (!p || p.destroyed) p = await newPeer();
  } catch {
    if (id === run && get().stage === "opening") leave(CANT_REACH);
    return;
  }
  if (id !== run) return p.destroy();
  const call = () => {
    if (id !== run || line?.open) return;
    if (line) {
      heard.delete(line);
      line.close();
    }
    const c = p.connect(PREFIX + code, { reliable: true, serialization: "json" });
    if (!c) return;
    line = c;
    c.on("open", () => {
      heard.set(c, Date.now());
      tell(c, { k: "hello", v: version(), token: token(), player: mine });
    });
    c.on("data", (m) => {
      if (id !== run || c !== line) return;
      heard.set(c, Date.now());
      fromHost(m as ToGuest);
    });
    c.on("close", () => dropped(c));
    c.on("error", () => dropped(c));
  };
  if (p !== peer) {
    peer = p;
    p.on("open", call);
    p.on("error", (e) => {
      if (id !== run || get().stage !== "opening") return;
      leave(e.type === "peer-unavailable" ? `There's no game with the code ${code}.` : CANT_REACH);
    });
  } else if (p.disconnected) p.reconnect(); // ("open" calls.)
  else call();
}

/** Lost the host: keep trying until they're back, or this player gives up. */
function getBack(id: number) {
  set({ lost: true });
  const go = () => {
    if (id !== run || !get().lost) return;
    if (!line?.open) void ring(id);
    setTimeout(go, RETRY_MS);
  };
  setTimeout(go, 500);
}

function fromHost(m: ToGuest) {
  switch (m.k) {
    case "lobby": {
      if (!Array.isArray(m.holes)) return;
      const holes = holesById(m.holes);
      set({ seats: m.seats, holes: holes.map((h) => h.id), me: m.you, lost: false, stage: get().stage === "playing" ? "playing" : "lobby" });
      role.me = m.you;
      const g = useGame.getState();
      if (!m.playing && g.phase === "menu" && holes.length) g.setCourse(holes[0].course);
      return;
    }
    case "snap": {
      // Played on while out of touch? Then it's this device that knows how things stand.
      if (role.on && aheadOf(m.snap)) return tell(line, { k: "ahead", snap: snapshot() });
      if (get().stage !== "playing") stops.push(startSync((s) => tell(line, s)));
      role.on = true;
      set({ stage: "playing" });
      return applySnapshot(m.snap);
    }
    case "via":
      return receive(m.from, m.m);
    case "gone": {
      const g = useGame.getState();
      if (watching(g)) return;
      return m.gone ? g.playWithout(m.player) : g.welcomeBack(m.player);
    }
    case "no":
      return leave(m.why);
    case "bye":
      return leave("The host has ended the game.");
  }
}
