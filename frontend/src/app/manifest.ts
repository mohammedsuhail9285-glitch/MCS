import type { MetadataRoute } from "next";
import { STORE_CONFIG } from "@/config/store";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: STORE_CONFIG.storeName,
    short_name: STORE_CONFIG.shortName,
    description: `${STORE_CONFIG.tagline} — Bicycles, Components, Accessories & Workshop in ${STORE_CONFIG.city}.`,
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#0B0F0E",
    icons: [{ src: "/icons/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
