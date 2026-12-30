"use client";

// Putting the game on the home screen, and keeping a copy of it for playing
// offline (public/sw.js does the keeping).
import { create } from "zustand";

/** Chrome's and Edge's offer to install (not in TypeScript's own list of events). */
interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

/**
 * How this device installs it: "ask" puts up the browser's own question, "ios"
 * has to be done by hand from the Share menu. Null if it's installed already,
 * or can't be.
 */
export type InstallWay = "ask" | "ios" | null;

export const useInstall = create<{ way: InstallWay }>(() => ({ way: null }));

let offer: InstallPrompt | null = null;

export async function askToInstall() {
  const o = offer;
  // It can only be put up once. If they say no, the browser decides when to offer again.
  offer = null;
  useInstall.setState({ way: null });
  await o?.prompt();
}

export function isInstalled() {
  return (
    window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** (An iPad says it's a Mac, but no Mac has a touch screen.) */
function isIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function keepACopy() {
  if (!("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") {
    // One left over from trying a build on this address would serve up old code.
    navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  // Not for the testing links (testLink.ts): the audits open hundreds of them, each on a new device.
  const q = new URLSearchParams(window.location.search);
  if (["course", "hole", "players", "cpus", "cpu", "flyover"].some((k) => q.has(k))) return;
  const register = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

// As soon as the page is up, not when the menu is: the browser's offer can come before that.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e as InstallPrompt;
    useInstall.setState({ way: "ask" });
  });
  window.addEventListener("appinstalled", () => {
    offer = null;
    useInstall.setState({ way: null });
  });
  if (isInstalled()) {
    // Ask for the stars, badges and golfers not to be cleared out when space runs low.
    navigator.storage?.persist?.().catch(() => {});
  } else if (isIos()) {
    useInstall.setState({ way: "ios" });
  }
  keepACopy();
}
