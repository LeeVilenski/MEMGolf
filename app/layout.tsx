import type { Metadata, Viewport } from "next";
import { Chango, Creepster, Lobster, Nunito, Rye } from "next/font/google";
import "./globals.css";

/** Rounded, chunky face for the menus (matches the other MEM games). */
const menuFont = Nunito({ subsets: ["latin"], variable: "--font-menu", display: "swap" });

/** Each course's own lettering, for the things that happen on it. */
const hauntedFont = Creepster({ subsets: ["latin"], weight: "400", variable: "--font-haunted", display: "swap", preload: false });
const islandFont = Chango({ subsets: ["latin"], weight: "400", variable: "--font-island", display: "swap", preload: false });
const westFont = Rye({ subsets: ["latin"], weight: "400", variable: "--font-west", display: "swap", preload: false });
const pubFont = Lobster({ subsets: ["latin"], weight: "400", variable: "--font-pub", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "MEM Mini-Golf",
  description: "Arcade 3D minigolf with power-ups — solo, pass-and-play and online.",
  appleWebApp: { capable: true, title: "MEM Mini-Golf", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#2b1a0e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={[menuFont, hauntedFont, westFont, pubFont, islandFont].map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
