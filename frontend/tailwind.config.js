/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Newsreader", "Georgia", "Cambria", "serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        paper: {
          50: "#FFFDF2",
          100: "#FFFBE6",
          200: "#FFF2B8",
          300: "#F0E095",
          400: "#DFC868",
        },
        ink: {
          DEFAULT: "#1C1917",
          muted: "#57534E",
          subtle: "#78716C",
        },
        accent: {
          50: "#FFFDE7",
          100: "#FFF7B2",
          200: "#FFEE6E",
          300: "#FFE338",
          400: "#FFD60A",
          500: "#F5C400",
          600: "#D4A100",
          700: "#A17100",
          800: "#7A5200",
        },
        obsidian: {
          950: "#0D0C08",
          900: "#14120C",
          850: "#1B1810",
          800: "#221E14",
          700: "#312B1C",
          600: "#463D27",
        },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(28, 25, 23, 0.04), 0 4px 16px rgba(212, 161, 0, 0.08)",
        composer:
          "0 1px 3px rgba(28, 25, 23, 0.05), 0 12px 32px -8px rgba(212, 161, 0, 0.16)",
        "composer-dark":
          "0 1px 3px rgba(0, 0, 0, 0.4), 0 16px 36px -10px rgba(0, 0, 0, 0.6)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
      },
      animation: {
        "fade-up": "fade-up 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "pulse-dot": "pulse-dot 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
