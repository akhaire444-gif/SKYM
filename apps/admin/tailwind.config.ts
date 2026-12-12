import type { Config } from "tailwindcss";

/**
 * SKYM TECH SOLUTIONS — Admin Operations Console Design Tokens
 * Strictly isolated from apps/web ("Spec-Sheet Editorial"):
 * - Cool slate neutrals (#F1F4F8 light / #0F141C dark) instead of warm paper
 * - Restrained slate-navy accent (#163A63) with zero brand orange
 * - DM Sans + JetBrains Mono instead of Barlow Condensed + IBM Plex Sans
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cool operational slate surfaces (light & dark tokens via CSS vars / classes)
        console: {
          bg: "#F1F4F8",
          panel: "#FFFFFF",
          subtle: "#E8EDF3",
          border: "#D8E0EA",
          borderStrong: "#B8C4D4",
          darkBg: "#0F141C",
          darkPanel: "#161D28",
          darkSubtle: "#1E2736",
          darkBorder: "#293548",
        },
        // Compatibility aliases so existing R1 components stay green until R5 rebuild
        canvas: {
          DEFAULT: "#F1F4F8",
          well: "#E8EDF3",
          surface: "#FFFFFF",
        },
        rule: {
          DEFAULT: "#D8E0EA",
          strong: "#B8C4D4",
        },
        ink: {
          DEFAULT: "#151E29",
          muted: "#526071",
          subtle: "#687789",
        },
        // Restrained primary operational accent (slate-navy)
        navy: {
          DEFAULT: "#163A63",
          950: "#0B1E35",
          900: "#163A63",
          800: "#1E4B7E",
          700: "#285E99",
          600: "#3574B8",
        },
        // Alias orange -> restrained navy in admin so zero orange leaks into Operations Console
        orange: {
          DEFAULT: "#163A63",
          500: "#163A63",
          600: "#1E4B7E",
          700: "#0B1E35",
          50: "#EAF0F7",
        },
        // Semantic statuses only
        status: {
          successBg: "#E6F4EA",
          successInk: "#0F766E",
          infoBg: "#E8F0FE",
          infoInk: "#1D4ED8",
          warnBg: "#FEF3C7",
          warnInk: "#B45309",
          dangerBg: "#FEE2E2",
          dangerInk: "#B91C1C",
        },
      },
      fontFamily: {
        display: ["var(--font-dm-sans)", "sans-serif"],
        sans: ["var(--font-dm-sans)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      fontSize: {
        "console-title": ["1.375rem", { lineHeight: "1.25", fontWeight: "700" }],
        "console-h2": ["1rem", { lineHeight: "1.35", fontWeight: "600" }],
        "console-body": ["0.875rem", { lineHeight: "1.45" }],
        "console-dense": ["0.8125rem", { lineHeight: "1.38" }],
        "console-mono": ["0.75rem", { lineHeight: "1.35", fontWeight: "500" }],
      },
      borderRadius: {
        none: "0px",
        xs: "2px",
        sm: "4px",
        DEFAULT: "4px",
        md: "6px",
        lg: "6px",
        full: "9999px",
      },
      boxShadow: {
        none: "none",
        panel: "0 1px 2px rgba(15, 20, 28, 0.04)",
        drawer: "-8px 0 24px rgba(15, 20, 28, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
