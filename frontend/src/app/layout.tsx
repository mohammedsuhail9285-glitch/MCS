import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import { Providers } from "@/components/providers";
import { CartDrawer } from "@/components/layout/CartDrawer";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Cadence Cycles — Find your rhythm",
    template: "%s · Cadence Cycles",
  },
  description:
    "Cadence Cycles is an independent bicycle shop for mountain, road, hybrid, city, kids' and electric bikes. Built for every kind of ride.",
  keywords: [
    "bicycles",
    "mountain bikes",
    "road bikes",
    "hybrid bikes",
    "electric bikes",
    "kids bikes",
    "cycle shop",
    "Cadence Cycles",
  ],
  applicationName: "Cadence Cycles",
  authors: [{ name: "Cadence Cycles" }],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Cadence Cycles",
    title: "Cadence Cycles — Find your rhythm",
    description:
      "Mountain, road, hybrid, city, kids' and electric bicycles, assembled and checked by our workshop.",
    images: [{ url: "/images/banners/og-cover.jpg", width: 1376, height: 768, alt: "Cyclist on a mountain ridge" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Cadence Cycles — Find your rhythm",
    description: "Bicycles for every kind of ride.",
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
          {children}
        </Providers>
      </body>
    </html>
  );
}
