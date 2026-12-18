import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MEM Mini-Golf",
    short_name: "MEM Mini-Golf",
    description: "Arcade 3D minigolf with power-ups.",
    start_url: "/",
    display: "fullscreen",
    orientation: "landscape",
    background_color: "#2b1a0e",
    theme_color: "#2b1a0e",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
