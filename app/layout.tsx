import type { Metadata, Viewport } from "next";
import { Abril_Fatface, Arvo, Chango, Creepster, Exo_2, Grandstander, Limelight, Josefin_Sans, Jost, Grenze, Lobster, Merienda, Nunito, Righteous, Rye } from "next/font/google";
import "./globals.css";

/** Rounded, chunky face for the menus (matches the other MEM games). */
const menuFont = Nunito({ subsets: ["latin"], variable: "--font-menu", display: "swap" });

/** Each course's own lettering, for the things that happen on it. */
const hauntedFont = Creepster({ subsets: ["latin"], weight: "400", variable: "--font-haunted", display: "swap", preload: false });
const islandFont = Chango({ subsets: ["latin"], weight: "400", variable: "--font-island", display: "swap", preload: false });
const theatreFont = Limelight({ subsets: ["latin"], weight: "400", variable: "--font-theatre", display: "swap", preload: false });
const spaceFont = Righteous({ subsets: ["latin"], weight: "400", variable: "--font-space", display: "swap", preload: false });
const hotelFont = Abril_Fatface({ subsets: ["latin"], weight: "400", variable: "--font-hotel", display: "swap", preload: false });
const westFont = Rye({ subsets: ["latin"], weight: "400", variable: "--font-west", display: "swap", preload: false });
const pubFont = Lobster({ subsets: ["latin"], weight: "400", variable: "--font-pub", display: "swap", preload: false });

/** And a plainer hand to go with each, for anything small or long enough to need reading. */
const hauntedText = Grenze({ subsets: ["latin"], weight: "700", variable: "--font-haunted-text", display: "swap", preload: false });
const islandText = Grandstander({ subsets: ["latin"], variable: "--font-island-text", display: "swap", preload: false });
const theatreText = Josefin_Sans({ subsets: ["latin"], weight: "700", variable: "--font-theatre-text", display: "swap", preload: false });
const spaceText = Exo_2({ subsets: ["latin"], variable: "--font-space-text", display: "swap", preload: false });
const hotelText = Jost({ subsets: ["latin"], variable: "--font-hotel-text", display: "swap", preload: false });
const westText = Arvo({ subsets: ["latin"], weight: "700", variable: "--font-west-text", display: "swap", preload: false });
const pubText = Merienda({ subsets: ["latin"], variable: "--font-pub-text", display: "swap", preload: false });

const FONTS = [menuFont, hauntedFont, westFont, pubFont, islandFont, hauntedText, westText, pubText, islandText, theatreFont, theatreText, spaceFont, spaceText, hotelFont, hotelText];

export const metadata: Metadata = {
  title: "MEM Mini-Golf",
  description: "Arcade 3D minigolf with power-ups — solo, pass-and-play and online.",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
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
    <html lang="en-GB" className={FONTS.map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
