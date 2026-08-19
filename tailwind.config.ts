import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0B1F24",
          900: "#123038",
          800: "#1A4450",
          700: "#2A5A68",
        },
        brass: {
          400: "#D4B36A",
          500: "#C4A35A",
          600: "#A8883F",
        },
        paper: {
          50: "#FBF8F3",
          100: "#F3EEE6",
          200: "#E6DFD4",
        },
      },
      fontFamily: {
        sans: ["var(--font-source-sans)", "Segoe UI", "sans-serif"],
        display: ["var(--font-source-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11, 31, 36, 0.06), 0 8px 24px rgba(11, 31, 36, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
