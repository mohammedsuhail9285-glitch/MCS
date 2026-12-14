import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1320px" },
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B0F0E",
          50: "#F4F6F5",
          100: "#E4E8E6",
          200: "#C8D0CD",
          300: "#9FACA7",
          400: "#6E7F79",
          500: "#53635D",
          600: "#3F4C47",
          700: "#303A36",
          800: "#202824",
          900: "#0B0F0E",
        },
        paper: "#FFFFFF",
        lime: {
          DEFAULT: "#D8FF3E",
          50: "#F7FFE1",
          100: "#EDFFB8",
          200: "#E1FF83",
          300: "#D8FF3E",
          400: "#C2E62B",
          500: "#A5C21B",
        },
        flame: {
          DEFAULT: "#FF5C35",
          50: "#FFF1ED",
          100: "#FFE0D6",
          500: "#FF5C35",
          600: "#E8431C",
        },
        ruby: {
          DEFAULT: "#E01F26",
          600: "#C41A20",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-space)", "var(--font-inter)", "ui-sans-serif", "sans-serif"],
      },
      letterSpacing: {
        tightest: "-0.045em",
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,15,14,0.04), 0 12px 32px -16px rgba(11,15,14,0.18)",
        lift: "0 24px 60px -28px rgba(11,15,14,0.35)",
        halo: "0 0 0 1px rgba(11,15,14,0.08)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease both",
        marquee: "marquee 28s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
