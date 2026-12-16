import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BUMSONTHESADDLE",
    short_name: "Bumsonthesaddle",
    description: "Bicycles for every kind of ride.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#0B0F0E",
    icons: [{ src: "/icons/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
