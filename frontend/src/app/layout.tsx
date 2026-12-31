import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import { Providers } from "@/components/providers";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { AIConciergeDrawer } from "@/components/ai/AIConciergeDrawer";
import { STORE_CONFIG } from "@/config/store";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${STORE_CONFIG.storeName} — Bicycles, Spares & Workshop in ${STORE_CONFIG.city}`,
    template: `%s | ${STORE_CONFIG.storeName}`,
  },
  description: `Bicycles, spares, apparel and accessories at ${STORE_CONFIG.storeName}, ${STORE_CONFIG.city} (since ${STORE_CONFIG.establishedYear}). Free ready-to-ride pickup in Pollachi and pan-India shipping.`,
  keywords: [
    "bicycles",
    "cycle shop Pollachi",
    "Maharaja Cycle Stores",
    "Hero Cycles",
    "Hercules",
    "Montra",
    "Firefox",
    "Phoenix",
    "mountain bikes",
    "road bikes",
    "hybrid bikes",
    "electric bikes",
    "kids bikes",
    "cycling accessories",
  ],
  applicationName: STORE_CONFIG.storeName,
  authors: [{ name: STORE_CONFIG.storeName }],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: STORE_CONFIG.storeName,
    title: `${STORE_CONFIG.storeName} — Bicycles, Spares & Workshop in ${STORE_CONFIG.city}`,
    description: `${STORE_CONFIG.tagline} Serving riders in ${STORE_CONFIG.city} and across India since ${STORE_CONFIG.establishedYear}.`,
    images: [{ url: "/images/banners/og-cover.jpg", width: 1376, height: 768, alt: "Cyclist on a mountain ridge" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${STORE_CONFIG.storeName} — Bicycles, Spares & Workshop in ${STORE_CONFIG.city}`,
    description: `${STORE_CONFIG.tagline} Serving riders since ${STORE_CONFIG.establishedYear}.`,
    images: ["/images/banners/og-cover.jpg"],
  },
  icons: {
    icon: [{ url: "/icons/favicon.svg", type: "image/svg+xml" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0B0F0E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          Skip to content
        </a>
        <Providers>
          <CartDrawer />
          <AIConciergeDrawer />
          {children}
        </Providers>
      </body>
    </html>
  );
}
