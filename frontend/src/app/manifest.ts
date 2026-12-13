import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cadence Cycles",
    short_name: "Cadence",
    description: "Bicycles for every kind of ride.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F4EE",
    theme_color: "#0B0F0E",
    icons: [{ src: "/icons/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
