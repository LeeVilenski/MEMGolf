import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

/** Rounded, chunky face for the menus (matches the other MEM games). */
const menuFont = Nunito({ subsets: ["latin"], variable: "--font-menu", display: "swap" });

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
    <html lang="en-GB" className={menuFont.variable}>
      <body>{children}</body>
    </html>
  );
}
