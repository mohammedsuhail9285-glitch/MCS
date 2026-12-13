import localFont from "next/font/local";

export const inter = localFont({
  src: [{ path: "../../public/fonts/Inter-Variable.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const spaceGrotesk = localFont({
  src: [{ path: "../../public/fonts/SpaceGrotesk-Variable.woff2", weight: "400 700", style: "normal" }],
  variable: "--font-space",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});
