import type { Config } from "tailwindcss";

/**
 * SKYM TECH SOLUTIONS — Public Website ("Spec-Sheet Editorial") Design Tokens
 * Completely isolated from apps/admin ("Operations Console").
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm paper surfaces & flat product plates (zero drop shadows)
        paper: {
          DEFAULT: "#F6F4EF",
          surface: "#FBF9F4",
          plate: "#ECEAE3",
          inset: "#E4E1D8",
        },
        // Compatibility aliases for R1 -> R4 transition
        canvas: {
          DEFAULT: "#F6F4EF",
          well: "#ECEAE3",
          surface: "#FBF9F4",
        },
        // 1px engineering hairline rules
        rule: {
          DEFAULT: "#D6D2C7",
          strong: "#B8B2A4",
          ink: "#07223F",
        },
        // Ink & Editorial Typography
        ink: {
          DEFAULT: "#11161F",
          muted: "#4D5663",
          subtle: "#5F6875",
        },
        // Brand Navy: reserved for headings, links, and spec table headers
        navy: {
          DEFAULT: "#07223F",
          950: "#04162A",
          900: "#07223F",
          800: "#0D3158",
          700: "#174676",
          600: "#245C94",
        },
        // Brand Orange: strictly for the single primary action per screen
        orange: {
          DEFAULT: "#EE682B",
          500: "#EE682B",
          600: "#D8571D",
          700: "#BA4512",
          50: "#FDF2EC",
        },
        // Semantic status tones (used strictly for enquiry timeline & verification flags)
        status: {
          successBg: "#E6F2EA",
          successInk: "#165C32",
          infoBg: "#E9EFF8",
          infoInk: "#07223F",
          warnBg: "#FBF1D9",
          warnInk: "#7D4A06",
          dangerBg: "#FCE9E8",
          dangerInk: "#A61B1B",
        },
      },
      fontFamily: {
        display: ["var(--font-barlow-condensed)", "sans-serif"],
        sans: ["var(--font-ibm-plex-sans)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      fontSize: {
        "editorial-hero": [
          "3rem",
          { lineHeight: "1.02", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "editorial-h1": [
          "2.25rem",
          { lineHeight: "1.08", letterSpacing: "-0.015em", fontWeight: "700" },
        ],
        "editorial-h2": [
          "1.5rem",
          { lineHeight: "1.18", letterSpacing: "-0.01em", fontWeight: "700" },
        ],
        "editorial-h3": [
          "1.125rem",
          { lineHeight: "1.30", fontWeight: "600" },
        ],
        "body-lg": ["1rem", { lineHeight: "1.55" }],
        "body-md": ["0.9375rem", { lineHeight: "1.50" }],
        "body-sm": ["0.8125rem", { lineHeight: "1.45" }],
        "spec-label": [
          "0.6875rem",
          { lineHeight: "1.30", letterSpacing: "0.08em", fontWeight: "600" },
        ],
        "spec-num": [
          "0.8125rem",
          { lineHeight: "1.35", letterSpacing: "0em", fontWeight: "500" },
        ],
      },
      spacing: {
        "container-max": "1380px",
        "rail-width": "264px",
        gutter: "24px",
        "section-y": "64px",
      },
      borderRadius: {
        none: "0px",
        xs: "2px",
        sm: "4px",
        DEFAULT: "2px",
        md: "4px",
        lg: "4px",
        full: "9999px",
      },
      boxShadow: {
        none: "none",
        hairline: "0 0 0 1px #D6D2C7",
      },
    },
  },
  plugins: [],
};

export default config;
