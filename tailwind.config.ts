import type { Config } from "tailwindcss";

// Every colour resolves to a CSS variable defined in src/styles/tokens.css.
// Components use SEMANTIC names (surface, ink, brand…); raw palette names exist
// for illustration and data-viz only.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1.25rem", md: "2rem" }, screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        // Palette (brand foundation)
        canopy: v("canopy"), forest: v("forest"), moss: v("moss"), leaf: v("leaf"),
        teal: v("teal"), lime: v("lime"), sand: v("sand"), ivory: v("ivory"), graphite: v("graphite"),
        // Semantic
        brand: { primary: v("brand-primary"), secondary: v("brand-secondary"), accent: v("brand-accent") },
        surface: { DEFAULT: v("surface-primary"), secondary: v("surface-secondary"), elevated: v("surface-elevated"), inverse: v("surface-inverse") },
        ink: { DEFAULT: v("text-primary"), secondary: v("text-secondary"), inverse: v("text-inverse"), "inverse-muted": v("text-inverse-muted") },
        line: { subtle: v("border-subtle"), strong: v("border-strong"), inverse: v("border-inverse") },
        status: { success: v("status-success"), warning: v("status-warning"), error: v("status-error"), info: v("status-info") },
        data: { climate: v("data-climate"), water: v("data-water"), vegetation: v("data-vegetation") },
        "teal-ink": v("teal-ink"), "moss-ink": v("moss-ink"),
      },
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", '"Noto Sans Arabic Variable"', "system-ui", "sans-serif"],
        display: ['"Manrope Variable"', "Manrope", '"Inter Variable"', '"Noto Sans Arabic Variable"', "system-ui", "sans-serif"],
        serif: ['"Source Serif 4 Variable"', '"Source Serif 4"', '"Noto Sans Arabic Variable"', "Georgia", "serif"],
        arabic: ['"Noto Sans Arabic Variable"', "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        // Type scale: display / h1 / h2 / h3 / body / small / caption / meta
        // Monumental hero title (home only)
        "hero": ["clamp(2.25rem, 1.2rem + 3.4vw, 4.25rem)", { lineHeight: "1.02", letterSpacing: "-0.035em", fontWeight: "680" }],
        "display": ["clamp(2.25rem, 1.6rem + 2.6vw, 3.75rem)", { lineHeight: "1.05", letterSpacing: "-0.03em", fontWeight: "650" }],
        "h1": ["clamp(1.875rem, 1.5rem + 1.5vw, 2.75rem)", { lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "650" }],
        "h2": ["clamp(1.5rem, 1.3rem + 0.8vw, 2rem)", { lineHeight: "1.2", letterSpacing: "-0.02em", fontWeight: "650" }],
        "h3": ["1.125rem", { lineHeight: "1.4", letterSpacing: "-0.01em", fontWeight: "600" }],
        "body-lg": ["1.125rem", { lineHeight: "1.65" }],
        "body": ["1rem", { lineHeight: "1.65" }],
        "small": ["0.875rem", { lineHeight: "1.55" }],
        "caption": ["0.8125rem", { lineHeight: "1.45" }],
        "meta": ["0.75rem", { lineHeight: "1.4", letterSpacing: "0.06em" }],
      },
      maxWidth: { prose: "68ch", measure: "42rem" },
      borderRadius: { sm: "4px", DEFAULT: "6px", md: "8px", lg: "12px", xl: "16px" },
      boxShadow: {
        sm: "0 1px 2px rgb(23 34 28 / 0.06)",
        DEFAULT: "0 1px 3px rgb(23 34 28 / 0.08), 0 1px 2px rgb(23 34 28 / 0.04)",
        lg: "0 12px 32px -12px rgb(23 34 28 / 0.18)",
      },
      transitionTimingFunction: { out: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
    },
  },
  plugins: [],
} satisfies Config;
