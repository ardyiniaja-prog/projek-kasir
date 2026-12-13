import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          950: "#081A13",
          900: "#0D241B",
          800: "#123227",
          700: "#173F30",
          600: "#1E5340",
          500: "#286A52",
          400: "#3C8A6C",
          300: "#6DAE92",
          200: "#A9CFBE",
          100: "#D7E9DF",
          50: "#EFF6F1",
        },
        cream: "#FBF8F1",
        sand: "#F3EBDD",
        beige: "#E6D8BF",
        ink: "#1B1C19",
        charcoal: "#232420",
        muted: "#7A7B71",
        gold: "#C9A05A",
        ember: "#B4552F",
      },
      fontFamily: {
        sans: ["var(--font-pjs)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "14px",
        "2xl": "20px",
        "3xl": "28px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(18,50,39,0.04), 0 8px 24px -12px rgba(18,50,39,0.18)",
        lift: "0 18px 40px -24px rgba(8,26,19,0.45)",
        insetline: "inset 0 0 0 1px rgba(18,50,39,0.08)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(48px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pop: {
          "0%": { transform: "scale(0.86)", opacity: "0" },
          "60%": { transform: "scale(1.03)", opacity: "1" },
          "100%": { transform: "scale(1)" },
        },
        breathe: {
          "0%,100%": { opacity: "0.5", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.03)" },
        },
        marquee: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-50%)" },
        },
        kenburns: {
          "0%": { transform: "scale(1.02) translate3d(0,0,0)" },
          "100%": { transform: "scale(1.12) translate3d(-1.5%, -1%, 0)" },
        },
      },
      animation: {
        rise: "rise 380ms cubic-bezier(0.22,1,0.36,1) both",
        slideUp: "slideUp 600ms cubic-bezier(0.22,1,0.36,1) both",
        pop: "pop 420ms cubic-bezier(0.22,1,0.36,1) both",
        breathe: "breathe 6s ease-in-out infinite",
        kenburns: "kenburns 26s ease-out alternate infinite",
      },
    },
  },
  plugins: [],
};

export default config;
