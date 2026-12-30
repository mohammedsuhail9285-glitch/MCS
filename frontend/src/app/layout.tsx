import type { Metadata, Viewport } from "next";
import { inter, spaceGrotesk } from "@/lib/fonts";
import { Providers } from "@/components/providers";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { AIConciergeDrawer } from "@/components/ai/AIConciergeDrawer";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Bicycles, Spares and Accessories for Indian Cyclists | BUMSONTHESADDLE",
    template: "%s | BUMSONTHESADDLE",
  },
  description:
    "Bicycles, spares, apparel and accessories for Indian cyclists. Road, mountain, hybrid, city, kids and electric bikes with free shipping over ₹1,499 and 30-day easy returns.",
  keywords: [
    "bicycles",
    "mountain bikes",
    "road bikes",
    "hybrid bikes",
    "electric bikes",
    "kids bikes",
    "cycle shop",
    "cycling accessories",
    "BUMSONTHESADDLE",
  ],
  applicationName: "BUMSONTHESADDLE",
  authors: [{ name: "BUMSONTHESADDLE" }],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "BUMSONTHESADDLE",
    title: "Bicycles, Spares and Accessories for Indian Cyclists | BUMSONTHESADDLE",
    description:
      "Bicycles, spares, apparel and accessories for Indian cyclists — riding with India since 2006.",
    images: [{ url: "/images/banners/og-cover.jpg", width: 1376, height: 768, alt: "Cyclist on a mountain ridge" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bicycles, Spares and Accessories for Indian Cyclists | BUMSONTHESADDLE",
    description: "Bicycles, spares and accessories for Indian cyclists.",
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
