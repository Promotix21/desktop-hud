import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // AURA Design System — Sci-fi HUD palette
        "electric-blue": "#0A84FF",
        "cyan-green": "#00D4AA",
        "deep-navy": "#1A1A2E",
        "warm-orange": "#FF6B35",
        "crimson-red": "#FF3B30",
        "ghost-white": "#E8E8ED",
        "dim-gray": "#6B7280",
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', '"Cascadia Code"', "monospace"],
        sans: ['"Inter"', '"Segoe UI"', "system-ui", "sans-serif"],
      },
      backdropBlur: {
        xs: "2px",
        hud: "12px",
      },
      boxShadow: {
        "glow-blue": "0 0 8px 2px rgba(10, 132, 255, 0.4)",
        "glow-cyan": "0 0 8px 2px rgba(0, 212, 170, 0.4)",
        "glow-orange": "0 0 8px 2px rgba(255, 107, 53, 0.4)",
        "glow-red": "0 0 8px 2px rgba(255, 59, 48, 0.4)",
        "panel": "0 4px 32px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
      },
      animation: {
        "glow-pulse": "glow-pulse 2s ease-in-out infinite",
        "scan-line": "scan-line 3s linear infinite",
        "float-particle": "float-particle 8s ease-in-out infinite",
        "counter-flip": "counter-flip 0.3s ease-out",
      },
      keyframes: {
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 0px rgba(10, 132, 255, 0)" },
          "50%": { boxShadow: "0 0 8px 4px rgba(10, 132, 255, 0.5)" },
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        "float-particle": {
          "0%, 100%": { transform: "translateY(0px) translateX(0px)" },
          "33%": { transform: "translateY(-8px) translateX(4px)" },
          "66%": { transform: "translateY(4px) translateX(-6px)" },
        },
        "counter-flip": {
          "0%": { transform: "rotateX(90deg)", opacity: "0" },
          "100%": { transform: "rotateX(0deg)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
