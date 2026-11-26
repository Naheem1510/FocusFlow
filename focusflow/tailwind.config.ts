import type { Config } from "tailwindcss";

/**
 * Every colour is a CSS variable of RGB channels (see app/globals.css), so the
 * same class works in light, dark and Vault themes, and opacity modifiers like
 * `bg-accent-primary/15` still compose. A token may carry a default alpha
 * (`--x-a`): `bg-background-secondary` is the translucent sheet material, while
 * `bg-background-secondary/90` overrides it.
 */
// Tailwind 3 accepts colour functions at runtime; its types only admit strings.
const v = (name: string) =>
  (({ opacityValue }: { opacityValue?: string | number }) =>
    // No modifier (Tailwind passes its own --tw-*-opacity var) → the token's default alpha.
    opacityValue === undefined || String(opacityValue).startsWith("var(--tw-")
      ? `rgb(var(--${name}) / var(--${name}-a, 1))`
      : `rgb(var(--${name}) / ${opacityValue})`) as unknown as string;

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: v("bg"), // page ground under the wallpaper
          secondary: v("sheet"), // content sheet (translucent)
          tertiary: v("fill"), // control fill on any material
          vault: v("sheet-strong"), // thicker sheet for sidebars / panels
          base: v("base"), // transparent: lets the wallpaper through
        },
        accent: {
          terracotta: v("danger"),
          ember: v("accent-hover"),
          teal: v("teal"),
          sage: v("success"),
          ochre: v("warning"),
          primary: v("accent"),
          hover: v("accent-hover"),
          soft: v("accent-soft"),
        },
        text: {
          parchment: v("label"),
          bone: v("label-2"),
          stone: v("label-3"),
        },
        "on-accent": v("on-accent"),
        border: {
          ash: v("hairline"),
          accent: v("accent"),
        },
      },
      fontFamily: {
        // One system family for display, body and captions — SF Pro on Apple
        // devices, Segoe UI Variable on Windows. No webfont download.
        display: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"Segoe UI Variable Display"',
          '"Segoe UI"',
          "system-ui",
          "Roboto",
          "sans-serif",
        ],
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"Segoe UI Variable Text"',
          '"Segoe UI"',
          "system-ui",
          "Roboto",
          "sans-serif",
        ],
        mono: ['"SF Mono"', "ui-monospace", '"Cascadia Code"', "Menlo", "Consolas", "monospace"],
      },
      // Continuous, generous corners: pills for controls, 22px sheets.
      borderRadius: {
        sm: "0.5rem",
        DEFAULT: "0.75rem",
        md: "0.875rem",
        lg: "1.125rem",
        xl: "1.375rem",
        "2xl": "1.75rem",
        "3xl": "2rem",
        vault: "0.75rem",
        "vault-lg": "1.25rem",
      },
      spacing: {
        gutter: "20px",
      },
      // Soft, layered elevation — a tight contact shadow plus a wide ambient one.
      boxShadow: {
        sm: "0 1px 2px rgb(0 0 0 / 0.12)",
        lg: "0 1px 2px rgb(0 0 0 / 0.08), 0 8px 24px -8px rgb(var(--shadow) / 0.28)",
        xl: "0 1px 3px rgb(0 0 0 / 0.1), 0 16px 40px -12px rgb(var(--shadow) / 0.34)",
        "2xl": "0 2px 4px rgb(0 0 0 / 0.1), 0 28px 64px -18px rgb(var(--shadow) / 0.42)",
      },
      // iOS-style motion: quick start, long soft settle.
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.32, 0.72, 0, 1)",
        spring: "cubic-bezier(0.34, 1.4, 0.64, 1)",
      },
      transitionDuration: {
        DEFAULT: "220ms",
      },
      transitionProperty: {
        colors:
          "color, background-color, border-color, text-decoration-color, fill, stroke, box-shadow, scale",
        DEFAULT:
          "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, scale",
        all: "all",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.4" },
        },
      },
      animation: {
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
