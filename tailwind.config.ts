import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#0B1020",
        surface: "#141B30",
        text: "#EEF1FA",
        muted: "#9AA4C0",
        brand: "#4F7CFF",
        success: "#2FD6A8",
      },
      borderRadius: { brand: "12px" },
    },
  },
  plugins: [],
} satisfies Config;
