import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MEM Mini-Golf",
    short_name: "MEM Mini-Golf",
    description: "Arcade 3D minigolf with power-ups.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "fullscreen",
    orientation: "landscape",
    background_color: "#2b1a0e",
    theme_color: "#2b1a0e",
    categories: ["games"],
    // (The PNGs are drawn from the SVG: npm run icons.)
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
